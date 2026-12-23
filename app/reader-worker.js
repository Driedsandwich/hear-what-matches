// src/reader/preprocess.ts
var patchSize = 16;
var patchWidth = 2 + patchSize * patchSize * 3;
function sampling(source, target, cubic) {
  const ratio = source / target;
  const scale = Math.max(1, ratio);
  const radius = (cubic ? 2 : 1) * scale;
  return Array.from({ length: target }, (_, i) => {
    const center = (i + 0.5) * ratio;
    const start = Math.max(0, Math.floor(center - radius + 0.5));
    const end = Math.min(source, Math.floor(center + radius + 0.5));
    const weights = [];
    let total = 0;
    for (let j = start; j < end; j++) {
      const x = Math.abs((j + 0.5 - center) / scale);
      const weight = cubic ? x < 1 ? (1.5 * x - 2.5) * x * x + 1 : x < 2 ? ((-0.5 * x + 2.5) * x - 4) * x + 2 : 0 : Math.max(0, 1 - x);
      weights.push(weight);
      total += weight;
    }
    return { start, coefficients: weights.map((weight) => weight / total) };
  });
}
function resizeRgb(data, width, height, targetWidth, targetHeight, cubic) {
  if (width === targetWidth && height === targetHeight) return data;
  const precision = 2 ** 22;
  const coefficients = (source, target) => sampling(source, target, cubic).map(
    ({ start, coefficients: coefficients2 }) => ({
      start,
      coefficients: cubic ? coefficients2.map((weight) => Math.trunc(weight * precision + (weight < 0 ? -0.5 : 0.5))) : coefficients2
    })
  );
  const clip = (sum) => Math.min(255, Math.max(0, Math.floor(sum / precision + 0.5)));
  let horizontal = data;
  if (width !== targetWidth) {
    const weights2 = coefficients(width, targetWidth);
    horizontal = cubic ? new Uint8Array(height * targetWidth * 3) : new Float32Array(height * targetWidth * 3);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < targetWidth; x++) {
        const { start, coefficients: coefficients2 } = weights2[x];
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let k = 0; k < coefficients2.length; k++) {
            sum += data[(y * width + start + k) * 3 + c] * coefficients2[k];
          }
          horizontal[(y * targetWidth + x) * 3 + c] = cubic ? clip(sum) : sum;
        }
      }
    }
  }
  if (height === targetHeight) return horizontal;
  const weights = coefficients(height, targetHeight);
  const stride = targetWidth * 3;
  const result = cubic ? new Uint8Array(targetHeight * stride) : new Float32Array(targetHeight * stride);
  for (let y = 0; y < targetHeight; y++) {
    const { start, coefficients: coefficients2 } = weights[y];
    for (let x = 0; x < stride; x++) {
      let sum = 0;
      for (let k = 0; k < coefficients2.length; k++) {
        sum += horizontal[(start + k) * stride + x] * coefficients2[k];
      }
      result[y * stride + x] = cubic ? clip(sum) : sum;
    }
  }
  return result;
}
function renderPrompt(image, bitmap) {
  const header = new DataView(bitmap.buffer, bitmap.byteOffset, bitmap.byteLength);
  const headerWidth = header.getUint16(0, true);
  const headerHeight = header.getUint16(2, true);
  if (!headerWidth || !headerHeight || bitmap.length !== 4 + headerWidth * headerHeight) {
    throw new Error("Invalid DePlot prompt bitmap");
  }
  const { width, height, data } = image;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || data.length !== width * height * 4) {
    throw new Error("Invalid RGBA image");
  }
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const alpha = data[i * 4 + 3] / 255;
    for (let channel = 0; channel < 3; channel++) {
      rgb[i * 3 + channel] = Math.round(data[i * 4 + channel] * alpha + 255 * (1 - alpha));
    }
  }
  const promptRgb = new Uint8Array(headerWidth * headerHeight * 3);
  for (let i = 4; i < bitmap.length; i++) {
    promptRgb.fill(bitmap[i], (i - 4) * 3, (i - 3) * 3);
  }
  const combinedWidth = Math.max(width, headerWidth);
  const promptHeight = Math.floor(headerHeight * (combinedWidth / headerWidth));
  const imageHeight = Math.floor(height * (combinedWidth / width));
  const combined = new Uint8Array(combinedWidth * (promptHeight + imageHeight) * 3);
  combined.set(resizeRgb(promptRgb, headerWidth, headerHeight, combinedWidth, promptHeight, true));
  combined.set(resizeRgb(rgb, width, height, combinedWidth, imageHeight, true), promptHeight * combinedWidth * 3);
  return { data: combined, width: combinedWidth, height: promptHeight + imageHeight };
}
function preprocess(image, bitmap, maxPatches = 2048, trimPadding = false) {
  if (!Number.isInteger(maxPatches) || maxPatches < 1 || maxPatches > 2048) {
    throw new RangeError("maxPatches must be an integer between 1 and 2048");
  }
  const { data, width, height } = renderPrompt(image, bitmap);
  const scale = Math.sqrt(maxPatches * (patchSize / height) * (patchSize / width));
  const grid = (size) => Math.max(1, Math.min(maxPatches, Math.floor(scale * size / patchSize)));
  const rows = grid(height);
  const cols = grid(width);
  const count = rows * cols;
  if (rows >= 2048 || cols >= 2048) throw new RangeError("Image aspect ratio exceeds DePlot position embeddings");
  let sum = 0;
  let squared = 0;
  for (const value of data) {
    sum += value;
    squared += value * value;
  }
  const mean = Math.fround(sum / data.length);
  const dev = Math.max(
    Math.sqrt(Math.max(0, squared / data.length - (sum / data.length) ** 2)),
    1 / Math.sqrt(data.length)
  );
  const normalized = Float32Array.from(data, (value) => Math.fround(value - mean) / Math.fround(dev));
  const stride = cols * patchSize * 3;
  const resized = resizeRgb(normalized, width, height, cols * patchSize, rows * patchSize, false);
  const slots = trimPadding ? count : maxPatches;
  const values = new Float32Array(slots * patchWidth);
  const mask = new Float32Array(slots);
  mask.fill(1, 0, count);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const offset = (row * cols + col) * patchWidth;
      values[offset] = row + 1;
      values[offset + 1] = col + 1;
      for (let y = 0; y < patchSize; y++) {
        const start = (row * patchSize + y) * stride + col * patchSize * 3;
        values.set(resized.subarray(start, start + patchSize * 3), offset + 2 + y * patchSize * 3);
      }
    }
  }
  return { values, mask, count };
}

// src/reader/decode.ts
var startToken = 0;
var eosToken = 1;
function decode(ids, pieces) {
  let text = "";
  let first = true;
  for (const id of ids) {
    const piece = pieces[id];
    if (!piece) continue;
    const decoded = piece.replaceAll("\u2581", " ");
    text += first && decoded.startsWith(" ") ? decoded.slice(1) : decoded;
    first = false;
  }
  return text;
}
function displayTable(text) {
  return text.replace(/[^\S\n]*<0x0A>[^\S\n]*/gu, "\n");
}

// src/reader/reader.ts
var DePlotReader = class _DePlotReader {
  constructor(ort, encoder, decoder, pieces) {
    this.ort = ort;
    this.encoder = encoder;
    this.decoder = decoder;
    this.pieces = pieces;
  }
  ort;
  encoder;
  decoder;
  pieces;
  static async create(ort, encoderSource, decoderSource, pieces, options) {
    const session = (source) => typeof source === "string" ? ort.InferenceSession.create(source, options) : ort.InferenceSession.create(source, options);
    const encoder = await session(encoderSource);
    try {
      const decoder = await session(decoderSource);
      return new _DePlotReader(ort, encoder, decoder, pieces);
    } catch (error) {
      await encoder.release();
      throw error;
    }
  }
  async read(patches, onLine, maxTokens = 256) {
    const { Tensor } = this.ort;
    const mask = new Tensor("float32", patches.mask, [1, patches.mask.length]);
    const pixels = new Tensor("float32", patches.values, [1, patches.mask.length, patchWidth]);
    const start = performance.now();
    const cross = await this.encoder.run({ patches: pixels, mask });
    const encoderMs = performance.now() - start;
    const empties = new Tensor("float32", new Float32Array(0), [1, 12, 0, 64]);
    const pastNames = this.decoder.inputNames.filter((name) => name.startsWith("past_"));
    let past = Object.fromEntries(pastNames.map((name) => [name, empties]));
    const ids = [];
    let id = startToken;
    let linesSent = 0;
    let text = "";
    try {
      for (let step = 0; step < maxTokens; step++) {
        const input = new Tensor("int64", BigInt64Array.of(BigInt(id)), [1, 1]);
        const result = await this.decoder.run({ token: input, mask, ...cross, ...past });
        const logits = result.logits;
        const scores = await logits.getData(true);
        id = 0;
        for (let i = 1; i < scores.length; i++) {
          if (scores[i] > scores[id]) id = i;
        }
        for (const value of new Set(Object.values(past))) value.dispose();
        past = Object.fromEntries(pastNames.map((name) => [
          name,
          result[name.replace(/^past_/, "present_")]
        ]));
        logits.dispose();
        input.dispose();
        ids.push(id);
        text = decode(ids, this.pieces);
        if (onLine) {
          const lines = displayTable(text).split("\n");
          const completeCount = lines.length - (id === eosToken ? 0 : 1);
          while (linesSent < completeCount) {
            const line = lines[linesSent++].trim();
            if (line) onLine(line);
          }
        }
        if (id === eosToken) break;
      }
      return { table: text, ids, complete: id === eosToken, encoderMs };
    } finally {
      mask.dispose();
      pixels.dispose();
      for (const value of /* @__PURE__ */ new Set([...Object.values(cross), ...Object.values(past)])) {
        value.dispose();
      }
    }
  }
  async release() {
    await Promise.all([this.encoder.release(), this.decoder.release()]);
  }
};

// src/engine/reader-worker.ts
var worker = self;
var reply = (message) => worker.postMessage(message);
var reader;
var prompt;
async function run(request) {
  if (request.type === "read") {
    const result = await reader.read(preprocess(request.raster, prompt), (line) => reply({ type: "line", line }));
    reply({ type: "result", table: result.table, complete: result.complete });
    return;
  }
  if (request.backend === "webgpu") {
    const navigator = worker.navigator;
    if (!await navigator.gpu?.requestAdapter()) throw new Error("WebGPU adapter unavailable");
  }
  const asset = (path) => new URL(path, request.assets).href;
  const module = request.backend === "webgpu" ? "ort.webgpu.min.mjs" : "ort.min.mjs";
  const ort = await import(asset(`ort/${module}`));
  ort.env.wasm.numThreads = worker.crossOriginIsolated ? request.threads : 1;
  ort.env.wasm.wasmPaths = asset("ort/");
  const fetchAsset = async (path) => {
    const response = await fetch(asset(path));
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response;
  };
  const [promptResponse, piecesResponse] = await Promise.all([
    fetchAsset("assets/prompt.raw"),
    fetchAsset("assets/pieces.json")
  ]);
  prompt = new Uint8Array(await promptResponse.arrayBuffer());
  const pieces = await piecesResponse.json();
  reader = await DePlotReader.create(ort, request.weights.encoder, request.weights.decoder, pieces, {
    executionProviders: [request.backend],
    enableCpuMemArena: true
  });
  reply({ type: "loaded", threads: ort.env.wasm.numThreads });
}
worker.onmessage = ({ data }) => {
  void run(data).catch((error) => reply({ type: "error", message: error instanceof Error ? error.message : String(error) }));
};
