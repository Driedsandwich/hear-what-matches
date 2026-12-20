/** The fixed DePlot prompt is a Roboto bitmap shared by Node and browser. */
export const prompt = 'Generate underlying data table of the figure below:';
export const patchSize = 16;
export const patchWidth = 2 + patchSize * patchSize * 3;

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

export interface Patches {
  values: Float32Array;
  mask: Float32Array;
  count: number;
}

interface Weights {
  start: number;
  coefficients: number[];
}

function sampling(source: number, target: number, cubic: boolean): Weights[] {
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
      const weight = cubic
        ? (x < 1 ? ((1.5 * x - 2.5) * x) * x + 1
          : x < 2 ? ((-0.5 * x + 2.5) * x - 4) * x + 2 : 0)
        : Math.max(0, 1 - x);
      weights.push(weight);
      total += weight;
    }
    return { start, coefficients: weights.map(weight => weight / total) };
  });
}

/** Pillow uses fixed-point coefficients and clips each RGB bicubic pass. */
function resizeRgb(
  data: Uint8Array | Float32Array, width: number, height: number,
  targetWidth: number, targetHeight: number, cubic: boolean,
): Uint8Array | Float32Array {
  if (width === targetWidth && height === targetHeight) return data;
  const precision = 2 ** 22;
  const coefficients = (source: number, target: number) => sampling(source, target, cubic).map(
    ({ start, coefficients }) => ({
      start,
      coefficients: cubic ? coefficients.map(weight =>
        Math.trunc(weight * precision + (weight < 0 ? -0.5 : 0.5))) : coefficients,
    }),
  );
  const clip = (sum: number) => Math.min(255, Math.max(0, Math.floor(sum / precision + 0.5)));
  let horizontal = data;
  if (width !== targetWidth) {
    const weights = coefficients(width, targetWidth);
    horizontal = cubic ? new Uint8Array(height * targetWidth * 3) : new Float32Array(height * targetWidth * 3);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < targetWidth; x++) {
        const { start, coefficients } = weights[x];
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let k = 0; k < coefficients.length; k++) {
            sum += data[(y * width + start + k) * 3 + c] * coefficients[k];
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
    const { start, coefficients } = weights[y];
    for (let x = 0; x < stride; x++) {
      let sum = 0;
      for (let k = 0; k < coefficients.length; k++) {
        sum += horizontal[(start + k) * stride + x] * coefficients[k];
      }
      result[y * stride + x] = cubic ? clip(sum) : sum;
    }
  }
  return result;
}

export function renderPrompt(image: RgbaImage, bitmap: Uint8Array) {
  const header = new DataView(bitmap.buffer, bitmap.byteOffset, bitmap.byteLength);
  const headerWidth = header.getUint16(0, true);
  const headerHeight = header.getUint16(2, true);
  if (!headerWidth || !headerHeight || bitmap.length !== 4 + headerWidth * headerHeight) {
    throw new Error('Invalid DePlot prompt bitmap');
  }
  const { width, height, data } = image;
  if (!Number.isInteger(width) || !Number.isInteger(height)
      || width < 1 || height < 1 || data.length !== width * height * 4) {
    throw new Error('Invalid RGBA image');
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

export function preprocess(image: RgbaImage, bitmap: Uint8Array, maxPatches = 2048, trimPadding = false): Patches {
  if (!Number.isInteger(maxPatches) || maxPatches < 1 || maxPatches > 2048) {
    throw new RangeError('maxPatches must be an integer between 1 and 2048');
  }
  const { data, width, height } = renderPrompt(image, bitmap);
  const scale = Math.sqrt(maxPatches * (patchSize / height) * (patchSize / width));
  const grid = (size: number) => Math.max(1, Math.min(maxPatches, Math.floor(scale * size / patchSize)));
  const rows = grid(height);
  const cols = grid(width);
  const count = rows * cols;
  // The model's learned row/column embeddings have indices 0 through 4095.
  // Keep 0 reserved for padding on extreme aspect ratios.
  if (rows >= 2048 || cols >= 2048) throw new RangeError('Image aspect ratio exceeds DePlot position embeddings');

  let sum = 0;
  let squared = 0;
  for (const value of data) {
    sum += value;
    squared += value * value;
  }
  const mean = Math.fround(sum / data.length);
  const dev = Math.max(Math.sqrt(Math.max(0, squared / data.length - (sum / data.length) ** 2)),
    1 / Math.sqrt(data.length));
  const normalized = Float32Array.from(data, value => Math.fround(value - mean) / Math.fround(dev));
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
