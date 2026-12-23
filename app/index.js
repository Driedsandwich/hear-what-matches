// src/engine/weights.ts
var int4Weights = {
  encoder: {
    file: "encoder.onnx",
    bytes: 87729820,
    sha256: "3693a12440e7130c0cd8372e1be58f71d5f9b327914fd8b5c388ed8caff06041"
  },
  decoder: {
    file: "decoder.onnx",
    bytes: 240825948,
    sha256: "064c3388a4a9cfad12f81c08d189d02aba22e1fa52bdb09fabb61fefc0aab831"
  }
};

// src/app/dom.ts
function element(tag, className = "", text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== void 0) node.textContent = text;
  return node;
}
function button(text, className = "button") {
  const node = element("button", className, text);
  node.type = "button";
  return node;
}
var icons = {
  wave: "M2 12h2m3-5v10m5-14v18m5-14v10m3-5h2",
  play: "m8 5 12 7-12 7z",
  stop: "M7 7h10v10H7z",
  check: "m5 12 4 4L19 6",
  cross: "m6 6 12 12M18 6 6 18",
  left: "m14 6-6 6 6 6",
  right: "m10 6 6 6-6 6",
  up: "M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4",
  down: "m6 9 6 6 6-6",
  table: "M3 5h18v14H3zm0 5h18M9 10v9"
};
var svg = (name) => document.createElementNS("http://www.w3.org/2000/svg", name);
function icon(name) {
  const node = svg("svg");
  node.setAttribute("class", `icon icon-${name}`);
  node.setAttribute("aria-hidden", "true");
  node.setAttribute("viewBox", "0 0 24 24");
  const path = svg("path");
  path.setAttribute("d", icons[name]);
  node.append(path);
  return node;
}

// src/core/text.ts
function labelKey(label) {
  return label.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

// src/present/messages.ts
var englishRefusals = {
  refusals: {
    "no-plot-frame": {
      explanation: "The plot area could not be found.",
      nextStep: "Try an image that shows the whole chart and its axes."
    },
    "no-readable-text": {
      explanation: "The chart text could not be read.",
      nextStep: "Try a sharper image with larger labels."
    },
    "logarithmic-axis": {
      explanation: "The value axis uses a logarithmic scale.",
      nextStep: "Try a chart with a linear scale or ask for the data table."
    },
    "multiple-value-axes": {
      explanation: "The chart has more than one value axis.",
      nextStep: "Try a chart with one value axis."
    },
    "nonlinear-value-axis": {
      explanation: "The value labels and tick spacing do not fit a linear scale.",
      nextStep: "Try an image with a linear value axis or ask for the data table."
    },
    "insufficient-value-ticks": {
      explanation: "Too few tick numbers could be read.",
      nextStep: "Try a sharper image where the axis numbers are visible."
    },
    "stacked-or-multiple-series": {
      explanation: "The chart shows stacked marks or more than one set of data.",
      nextStep: "Try a chart showing one set of data at a time."
    },
    "unsupported-mark-layout": {
      explanation: "The arrangement of marks could not be checked.",
      nextStep: "Try a simple bar chart or a chart with one line."
    },
    "no-category-ticks": {
      explanation: "The item labels could not be found along the axis.",
      nextStep: "Try an image with clearly visible item labels."
    },
    "uncertain-calibration": {
      explanation: "The tick numbers could not be lined up with the plot.",
      nextStep: "Try a sharper image that includes the whole value axis."
    },
    "uncertain-marks": {
      explanation: "The positions of the bars or points could not be checked.",
      nextStep: "Try a sharper image with clearly drawn marks."
    },
    "clipped-mark": {
      explanation: "The chart cuts off its data marks.",
      nextStep: "Try an image that shows the full length of the bars or all the points."
    },
    "category-count-mismatch": {
      explanation: "The number of item labels and the number of data marks did not agree.",
      nextStep: "Try an image with one label for each bar or point."
    }
  },
  unknown: {
    explanation: "The chart could not be checked.",
    nextStep: "Try a clearer image or a different chart."
  }
};
function describeRefusal(reason, messages = englishRefusals) {
  const { explanation, nextStep } = reason ? messages.refusals[reason] : messages.unknown;
  return `${explanation} ${nextStep}`;
}
var rowReasons = {
  "label-at-different-position": "The item name did not agree with the label at this position.",
  "unknown-label": "The item name could not be found on the chart.",
  "ambiguous-label": "The item name could not be linked to a single label.",
  "invalid-value": "The reading did not give a usable number.",
  "mixed-percent-units": "The reading used inconsistent percentage units.",
  "ambiguous-mark": "More than one mark could belong to this item.",
  "mark-not-visible": "A mark for this item could not be seen.",
  "uncertain-mark": "The position of the mark could not be checked.",
  "value-outside-tolerance": "The reading and the mark on the chart did not agree."
};
function describeRow(row) {
  const { status, reason } = row;
  if (status === "match") return "The reading agreed with the chart.";
  if (reason && Object.hasOwn(englishRefusals.refusals, reason)) {
    return englishRefusals.refusals[reason].explanation;
  }
  if (reason) return rowReasons[reason];
  if (status === "differs") return rowReasons["value-outside-tolerance"];
  if (status === "label-differs") return rowReasons["label-at-different-position"];
  return "The reading could not be checked against the chart.";
}

// src/present/rows.ts
function readName(text) {
  return (text ?? "").replace(/^[\s|¦_~]+|[\s|¦_~]+$/gu, "");
}
function verifiedValue(row, axes) {
  const value = row.row.value;
  if (row.status !== "match" || !Number.isFinite(value)) return null;
  if (!axes?.value.percent || !row.claimedPoint) return value;
  const coordinate = axes.kind === "hbar" ? row.claimedPoint.x : row.claimedPoint.y;
  const projected = axes.value.a * coordinate + axes.value.b;
  return Math.abs(projected - value / 100) < Math.abs(projected - value) ? value / 100 : value;
}
function chartRows(result) {
  if (result.status === "refused") return [];
  const { axes } = result;
  const categories = [...axes?.categories ?? []].sort((a, b) => a.pixel - b.pixel);
  const categoryByPixel = new Map(categories.map((category, i) => [category.pixel, i]));
  const rows = result.rows.map((row, i) => {
    const shown = row.status === "match" ? row.row.label.trim() : readName(row.measuredLabel);
    const label = shown || `Item ${i + 1}`;
    const point = row.measuredPoint ?? row.claimedPoint;
    const key = labelKey(row.row.label);
    const byLabel = key ? categories.filter((category) => category.label !== null && labelKey(category.label) === key) : [];
    const pixel = (axes?.kind === "hbar" ? point?.y : point?.x) ?? (byLabel.length === 1 ? byLabel[0].pixel : void 0);
    const value = verifiedValue(row, axes);
    const explanation = row.status === "match" && value === null ? "The reading did not give a usable number." : describeRow(row);
    return {
      label,
      value,
      explanation,
      pixel,
      status: row.status === "match" && value === null ? "unreadable" : row.status,
      category: pixel === void 0 ? void 0 : categoryByPixel.get(pixel)
    };
  });
  const located = rows.flatMap((row) => row.pixel === void 0 ? [] : [row.pixel]);
  const bottomUp = axes?.kind === "hbar" && (located[0] ?? 0) > (located.at(-1) ?? 0);
  const entries = rows.map((row, i) => {
    const fallback = rows.length === categories.length ? categories[bottomUp ? rows.length - 1 - i : i].pixel : void 0;
    return { ...row, pixel: row.pixel ?? fallback };
  });
  for (const { category } of result.missing) {
    entries.push({
      label: readName(category.label) || "Unnamed chart item",
      status: "missing",
      explanation: "The checker found this item in the chart.",
      value: null,
      pixel: category.pixel,
      category: categoryByPixel.get(category.pixel)
    });
  }
  return entries.sort((a, b) => (a.pixel ?? Infinity) - (b.pixel ?? Infinity));
}

// src/present/audio.ts
var audioSettings = {
  minFrequencyHz: 220,
  maxFrequencyHz: 1760,
  stepDuration: 0.32,
  minStepDuration: 0.18,
  startDelay: 0.01,
  /** Below 1, so every point is audible in either ear alone. */
  maxPan: 0.6,
  tone: { duration: 0.15, waveform: "sine", gain: 0.17 },
  cue: { duration: 0.09, gain: 0.12, smoothing: 0 },
  // Zero gives white noise.
  envelope: { attack: 8e-3, release: 0.025 }
};
function cue(at, pan) {
  return { kind: "unverified", at, pan, duration: audioSettings.cue.duration };
}
function planAudio(result) {
  if (result.status === "refused") return { status: "refused", events: [cue(0, 0)] };
  const rows = chartRows(result);
  if (!rows.some((row) => row.value !== null)) return { status: "none-verified", events: [cue(0, 0)] };
  const axes = result.axes;
  const ticks = (axes?.value.ticks ?? []).map((tick) => tick.value).filter(Number.isFinite);
  const low = Math.min(...ticks);
  const high = Math.max(...ticks);
  const span = high - low;
  const { minFrequencyHz, maxFrequencyHz, stepDuration, minStepDuration, tone } = audioSettings;
  const gaps = rows.slice(1).map(({ pixel }, i) => {
    const previous = rows[i].pixel;
    return pixel === void 0 || previous === void 0 ? 0 : pixel - previous;
  });
  const measured = gaps.filter((gap) => gap > 0);
  const averageGap = measured.reduce((sum, gap) => sum + gap, 0) / measured.length;
  const secondsPerPixel = axes?.unevenCategories && measured.length ? Math.max(stepDuration / averageGap, minStepDuration / Math.min(...measured)) : 0;
  let at = 0;
  const events = rows.map(({ value }, i) => {
    if (i > 0) at += secondsPerPixel * gaps[i - 1] || stepDuration;
    const pan = rows.length === 1 ? 0 : audioSettings.maxPan * (2 * i / (rows.length - 1) - 1);
    if (value === null || span <= 0 || !Number.isFinite(span)) return cue(at, pan);
    const relativeValue = Math.max(0, Math.min(1, (value - low) / span));
    const frequencyHz = minFrequencyHz * (maxFrequencyHz / minFrequencyHz) ** relativeValue;
    return { kind: "tone", at, pan, duration: tone.duration, frequencyHz };
  });
  return { status: "ok", events };
}
function audioForPoint(plan, index) {
  const event = plan.status === "ok" && Number.isInteger(index) ? plan.events[index] : void 0;
  return event ? { ...event, at: 0 } : void 0;
}

// src/present/player.ts
function makeCueBuffer(context) {
  const { duration, smoothing } = audioSettings.cue;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let seed = 42;
  let sample = 0;
  for (let i = 0; i < samples.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    const noise = seed / 2147483648 - 1;
    sample += (1 - smoothing) * (noise - sample);
    samples[i] = sample;
  }
  return buffer;
}
function createPlayer(plan, createContext = () => new AudioContext()) {
  let context;
  let cueBuffer;
  let revision = 0;
  const active = /* @__PURE__ */ new Map();
  function stop() {
    revision++;
    for (const [source, release] of active) {
      source.stop();
      release();
    }
  }
  function schedule(output, event, start) {
    const at = start + event.at;
    const end = at + event.duration;
    const envelope = output.createGain();
    const panner = output.createStereoPanner();
    let source;
    if (event.kind === "tone") {
      const oscillator = output.createOscillator();
      oscillator.type = audioSettings.tone.waveform;
      oscillator.frequency.setValueAtTime(event.frequencyHz, at);
      source = oscillator;
    } else {
      const noise = output.createBufferSource();
      noise.buffer = cueBuffer ??= makeCueBuffer(output);
      source = noise;
    }
    const level = audioSettings[event.kind === "tone" ? "tone" : "cue"].gain;
    const { attack, release } = audioSettings.envelope;
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + Math.min(attack, event.duration / 2));
    envelope.gain.setValueAtTime(level, end - Math.min(release, event.duration / 2));
    envelope.gain.linearRampToValueAtTime(0, end);
    panner.pan.setValueAtTime(event.pan, at);
    source.connect(envelope);
    envelope.connect(panner);
    panner.connect(output.destination);
    const disconnect = () => {
      active.delete(source);
      source.onended = null;
      source.disconnect();
      envelope.disconnect();
      panner.disconnect();
    };
    source.onended = disconnect;
    try {
      source.start(at);
    } catch (error) {
      disconnect();
      throw error;
    }
    active.set(source, disconnect);
    source.stop(end);
  }
  async function playEvents(events) {
    if (!events.length) return;
    stop();
    const request = revision;
    try {
      const output = context ??= createContext();
      if (output.state !== "running") await output.resume();
      if (request !== revision) return;
      const start = output.currentTime + audioSettings.startDelay;
      for (const event of events) schedule(output, event, start);
    } catch (error) {
      if (request !== revision) return;
      stop();
      throw error;
    }
  }
  return {
    play: () => playEvents(plan.events),
    playPoint: async (index) => {
      const event = audioForPoint(plan, index);
      if (event) await playEvents([event]);
    },
    stop
  };
}

// src/present/presentation.ts
function valueFormatter(axis) {
  const scale = axis?.percent ? 100 : 1;
  const ticks = (axis?.ticks ?? []).map((tick) => tick.value * scale).filter(Number.isFinite).sort((a, b) => a - b);
  const gaps = ticks.slice(1).map((value, i) => value - ticks[i]).filter((gap2) => gap2 > 0);
  const gap = Math.min(...gaps);
  const digits = Number.isFinite(gap) ? Math.max(0, Math.ceil(2 - Math.log10(gap) - 1e-10)) : 2;
  return new Intl.NumberFormat("en", {
    style: axis?.percent ? "percent" : "decimal",
    maximumFractionDigits: Math.min(20, digits)
  });
}
function describeExtremes(rows, format, kind) {
  const place = kind === "line" ? "at" : "for";
  const values = rows.map((row) => row.value);
  const high = Math.max(...values);
  const low = Math.min(...values);
  if (high === low) return `All verified points had the same value, ${format.format(high)}.`;
  const labels = (value) => {
    const names = rows.filter((row) => row.value === value).map((row) => row.label);
    if (names.length > 2) return `${names[0]} and ${names.length - 1} other items`;
    return names.join(" and ");
  };
  return `Highest verified value: ${format.format(high)} ${place} ${labels(high)}. Lowest verified value: ${format.format(low)} ${place} ${labels(low)}.`;
}
function describeTrend(rows) {
  let best;
  let start = 0;
  let direction = 0;
  for (let end = 1; end < rows.length; end++) {
    const previous = rows[end - 1];
    const current = rows[end];
    const adjacent = previous.category !== void 0 && current.category === previous.category + 1;
    const change = adjacent && previous.value !== null && current.value !== null ? Math.sign(current.value - previous.value) : 0;
    if (change !== direction || change === 0) start = end - 1;
    direction = change;
    if (change && (!best || end - start > best.end - best.start)) best = { start, end, direction };
  }
  if (best) {
    const verb = best.direction > 0 ? "rose" : "fell";
    return `Verified values ${verb} from the point at ${rows[best.start].label} to the point at ${rows[best.end].label}.`;
  }
}
function describeNoneVerified(rows) {
  if (!rows.length) return "No points could be read from the chart. Try a sharper image, or try another chart.";
  const counts = /* @__PURE__ */ new Map();
  for (const row of rows) counts.set(row.explanation, (counts.get(row.explanation) ?? 0) + 1);
  const [common] = [...counts].sort((a, b) => b[1] - a[1])[0];
  const points = rows.length === 1 ? "the 1 point" : `the ${rows.length} points`;
  return `None of ${points} could be checked against the chart. Most often: ${common} Try a sharper image, or try another chart.`;
}
function presentChart(result, title) {
  const entries = chartRows(result);
  const format = valueFormatter(result.axes?.value);
  const rows = entries.map((row) => ({
    label: row.label,
    value: row.value === null ? null : format.format(row.value),
    status: row.status,
    verification: row.status === "match" ? "Verified" : row.status === "missing" ? "Not read by the AI" : "Could not verify",
    explanation: row.explanation
  }));
  const heading = title?.trim() || null;
  if (result.status === "refused") {
    return { status: result.status, title: heading, rows, summary: describeRefusal(result.reason) };
  }
  const checked = entries.filter((row) => row.value !== null);
  if (!checked.length) return { status: result.status, title: heading, rows, summary: describeNoneVerified(entries) };
  const sentences = [`Verified ${checked.length} of ${rows.length} ${rows.length === 1 ? "point" : "points"}.`];
  if (checked.length > 1) {
    sentences.push(describeExtremes(checked, format, result.axes?.kind));
    const open = rows.length - checked.length;
    if (open) sentences.push(`The ${open === 1 ? "unverified point" : `${open} unverified points`} may be higher or lower.`);
  }
  const trend = result.axes?.kind === "line" ? describeTrend(entries) : void 0;
  if (trend) sentences.push(trend);
  return { status: result.status, title: heading, rows, summary: sentences.join(" ") };
}

// src/app/pitch.ts
function pitchPlot(plan, rows) {
  const plot = element("div", "pitch-plot");
  plot.setAttribute("aria-hidden", "true");
  const area = element("div", "pitch-area");
  const lane = element("div", "cue-lane");
  const ticks = element("div", "pitch-ticks");
  const line = svg("svg");
  line.setAttribute("viewBox", "0 0 100 100");
  line.setAttribute("preserveAspectRatio", "none");
  line.setAttribute("class", "pitch-line");
  area.append(line);
  plot.append(element("span", "high", "High"), area, element("span", "low", "Low"), ticks);
  const events = plan.events;
  if (events.some((event) => event.kind === "unverified")) {
    plot.classList.add("has-cues");
    plot.append(element("span", "cue-label", "Unverified"), lane);
  }
  const showLabels = rows.length <= 8 && rows.every(({ label }) => /^[\p{L}\p{N}%.-]{1,4}$/u.test(label));
  const end = events.at(-1)?.at ?? 0;
  const positions = events.map((event) => end ? event.at / end * 100 : 50);
  const logSpan = Math.log(audioSettings.maxFrequencyHz / audioSettings.minFrequencyHz);
  let previous;
  const marks = events.map((event, index) => {
    const x = positions[index];
    const mark = element("span", `pitch-mark ${event.kind}`);
    mark.style.left = `${x}%`;
    if (event.kind === "tone") {
      const y = 100 * (1 - Math.log(event.frequencyHz / audioSettings.minFrequencyHz) / logSpan);
      mark.style.top = `${y}%`;
      if (previous) {
        const segment = svg("line");
        segment.setAttribute("x1", String(previous.x));
        segment.setAttribute("y1", String(previous.y));
        segment.setAttribute("x2", String(x));
        segment.setAttribute("y2", String(y));
        segment.setAttribute("vector-effect", "non-scaling-stroke");
        line.append(segment);
      }
      previous = { x, y };
      area.append(mark);
    } else {
      previous = void 0;
      mark.append(icon("cross"));
      lane.append(mark);
    }
    if (plan.status === "ok") {
      const tick = element("span", "pitch-tick");
      tick.style.left = `${x}%`;
      if (showLabels) {
        tick.append(element("span", "tick-word", rows[index].label), element("span", "tick-number", String(index + 1)));
      } else if (events.length <= 8 || index === 0 || index === events.length - 1) {
        tick.textContent = String(index + 1);
      }
      ticks.append(tick);
    }
    return mark;
  });
  return {
    plot,
    select(index) {
      for (const [i, mark] of marks.entries()) mark.classList.toggle("selected", i === index);
    }
  };
}

// src/app/playback.ts
function playback(plan, context, onPoint, onFinish) {
  let scheduledAt = 0;
  const player = createPlayer(plan, () => {
    const output = context();
    const clock = {
      get currentTime() {
        const now = output.currentTime;
        scheduledAt = now + audioSettings.startDelay;
        return now;
      },
      get state() {
        return output.state;
      },
      destination: output.destination,
      sampleRate: output.sampleRate,
      resume: output.resume.bind(output),
      createOscillator: output.createOscillator.bind(output),
      createGain: output.createGain.bind(output),
      createStereoPanner: output.createStereoPanner.bind(output),
      createBuffer: output.createBuffer.bind(output),
      createBufferSource: output.createBufferSource.bind(output)
    };
    return clock;
  });
  let frame = 0;
  let revision = 0;
  function stop() {
    revision++;
    cancelAnimationFrame(frame);
    player.stop();
  }
  async function play(index) {
    stop();
    const request = revision;
    const single = index !== void 0 && plan.status === "ok";
    await (single ? player.playPoint(index) : player.play());
    if (request !== revision) return;
    const output = context();
    const events = single ? [{ ...plan.events[index], at: 0 }] : plan.events;
    let next = 0;
    function tick() {
      const timestamp = output.getOutputTimestamp?.();
      const clock = timestamp?.performanceTime && timestamp.contextTime !== void 0 ? timestamp.contextTime + (performance.now() - timestamp.performanceTime) / 1e3 : output.currentTime - (output.outputLatency ?? 0);
      const elapsed = Math.min(clock, output.currentTime) - scheduledAt;
      while (next < events.length && events[next].at <= elapsed) {
        if (index !== void 0 || plan.status === "ok") onPoint(index ?? next);
        next++;
      }
      const last = events.at(-1);
      if (!last || elapsed >= last.at + last.duration) onFinish();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  return { play, stop };
}

// src/app/result.ts
var axisNote = "This app does not read the axis title or its unit.";
function originalImage(image, marks = []) {
  const figure = element("figure", "card original");
  const caption = element("figcaption", "original-head");
  const title = element("div");
  title.append(element("h2", "", "Original chart"), element("p", "chart-title", image.title));
  caption.append(title);
  if (marks.length) {
    const legend = element("span", "image-legend");
    legend.append(element("span", "legend-ring"), "Verified point");
    caption.append(legend);
  }
  const picture = element("div", "picture");
  const img = element("img");
  img.alt = image.valueAxisTitle ? `Value axis: ${image.valueAxisTitle}.` : "";
  const dots = marks.map(() => element("span", "image-mark"));
  const overlay = element("span", "image-marks");
  overlay.setAttribute("aria-hidden", "true");
  img.addEventListener("load", () => {
    const { naturalWidth, naturalHeight } = img;
    const layout = img.getBoundingClientRect();
    const displayRatio = layout.width / layout.height;
    const upright = naturalWidth / naturalHeight;
    const swapped = Math.abs(displayRatio - 1 / upright) < Math.abs(displayRatio - upright);
    const width = swapped ? naturalHeight : naturalWidth;
    const height = swapped ? naturalWidth : naturalHeight;
    for (const [i, { x, y }] of marks.entries()) {
      dots[i].style.left = `${100 * x / width}%`;
      dots[i].style.top = `${100 * y / height}%`;
    }
    overlay.replaceChildren(...dots);
  });
  img.addEventListener("error", () => {
    picture.replaceChildren(element("p", "image-unavailable", "The chart image could not be displayed."));
  });
  img.src = image.src;
  picture.append(img, overlay);
  figure.append(caption, picture);
  if (image.valueAxisTitle) {
    const axis = element("p", "image-axis", `Value axis: ${image.valueAxisTitle}`);
    axis.setAttribute("aria-hidden", "true");
    figure.append(axis);
  }
  return {
    figure,
    select(index) {
      for (const [i, mark] of marks.entries()) dots[i].classList.toggle("selected", mark.index === index);
    }
  };
}
function summary(text, showTable, showAxisNote) {
  const section = element("section", "summary");
  const body = element("p", "", text);
  body.dataset.testid = "summary";
  const heading = element("h2", "", "Summary");
  heading.id = "summary";
  heading.tabIndex = -1;
  section.append(heading, body);
  if (showAxisNote) section.append(element("p", "axis-note", axisNote));
  if (showTable) {
    const link = element("a", "table-link");
    link.href = "#data-table";
    link.append(icon("table"), "View data table", icon("right"));
    section.append(link);
  }
  return section;
}
function verification(row) {
  const verified = row.status === "match";
  const badge = element("span", `verification ${verified ? "verified" : "unverified"}`);
  badge.append(icon(verified ? "check" : "cross"), row.verification);
  return badge;
}
function renderTable(rows, valueAxisTitle, showAxisNote) {
  const section = element("section", "card table-card");
  const heading = element("h2", "", "Data table");
  heading.id = "data-table";
  heading.tabIndex = -1;
  const table = element("table");
  table.dataset.testid = "table";
  table.createCaption().textContent = "Chart items, verified values and reasons for gaps.";
  const columns = element("colgroup");
  columns.append(element("col", "item-column"), element("col", "value-column"), element("col"));
  table.append(columns);
  const header = table.createTHead().insertRow();
  for (const word of ["Item", valueAxisTitle ?? "Value", "Verification"]) {
    const th = element("th", "", word);
    th.scope = "col";
    header.append(th);
  }
  const tbody = table.createTBody();
  for (const row of rows) {
    const tr = tbody.insertRow();
    const name = element("th", "", row.label);
    name.scope = "row";
    tr.append(name);
    const value = tr.insertCell();
    if (row.value === null) {
      const dash = element("span", "", "\u2014");
      dash.setAttribute("aria-hidden", "true");
      value.append(dash, element("span", "sr-only", "No verified value"));
    } else {
      value.textContent = row.value;
    }
    tr.insertCell().append(verification(row), element("p", "reason", row.explanation));
  }
  section.append(heading);
  if (showAxisNote) section.append(element("p", "axis-note", axisNote));
  section.append(table);
  const back = element("a", "table-link", "Back to summary");
  back.href = "#summary";
  section.append(back);
  return section;
}
function renderResult(chart, image, context, pointSound) {
  const { presentation, audio } = chart;
  const rows = presentation.rows;
  const verified = rows.filter((row) => row.status === "match").length;
  const points = rows.length === 1 ? "point" : "points";
  const refused = audio.status === "refused";
  const outcome = refused ? presentation.summary : rows.length ? `${verified} of ${rows.length} ${points} verified.` : "No points verified.";
  const progress = element("section", "progress");
  const count = element("p", "check-count");
  count.append(element("strong", "", `${verified} of ${rows.length}`), ` ${points} verified`);
  const resultHeading = element("h2", "", refused ? "Chart declined" : "Verification");
  progress.append(resultHeading);
  if (rows.length) {
    progress.append(count);
    const checks = element("div", "checks");
    checks.setAttribute("aria-hidden", "true");
    for (const row of rows) {
      const match = row.status === "match";
      const stamp = element("span", `stamp ${match ? "verified" : "unverified"}`);
      stamp.append(icon(match ? "check" : "cross"));
      checks.append(stamp);
    }
    progress.append(checks);
  } else if (!refused) {
    progress.append(element("p", "check-count", "No points verified"));
  }
  const pitch = element("section", "card listen");
  const header = element("div", "listen-head");
  const play = button("", "button primary");
  play.dataset.testid = "play";
  const pitchTitle = element("h2", "", "Pitch");
  header.append(pitchTitle, play);
  pitch.append(header);
  const original = image && originalImage(image, chart.marks);
  const plot = pitchPlot(audio, rows);
  const details = element("div", "point-details");
  const pointCount = element("span", "point-count");
  const pointData = element("strong", "point-data");
  const pointTop = element("div", "point-top");
  const pointStatus = element("div", "point-status");
  const reason = element("p", "reason");
  pointTop.append(pointCount, pointData, pointStatus);
  details.append(pointTop, reason);
  const navigation = element("div", "point-nav");
  const prev = button("", "button step");
  const next = button("", "button step");
  prev.setAttribute("aria-label", "Previous point");
  next.setAttribute("aria-label", "Next point");
  prev.append(icon("left"));
  next.append(icon("right"));
  const range = element("input", "point-range");
  range.type = "range";
  range.dataset.testid = "point";
  range.min = "1";
  range.max = String(rows.length);
  range.step = "1";
  const rangeHelp = element("p", "range-help", "Use arrow keys to explore points. Escape stops the sound.");
  rangeHelp.id = "point-help";
  range.setAttribute("aria-label", "Explore points");
  range.setAttribute("aria-describedby", rangeHelp.id);
  const pointAnnouncement = element("div", "sr-only");
  pointAnnouncement.setAttribute("role", "status");
  const toneToggle = element("label", "tone-toggle");
  const tone = element("input");
  tone.type = "checkbox";
  tone.checked = pointSound.enabled;
  toneToggle.append(tone, "Play a tone with each point");
  navigation.append(rangeHelp, prev, range, next, toneToggle, pointAnnouncement);
  if (audio.status === "ok") {
    pitch.append(plot.plot);
    if (audio.events.some((event) => event.kind === "unverified")) {
      const key = element("p", "pitch-key");
      key.append(icon("cross"), "Unverified point cue");
      pitch.append(key);
    }
  } else {
    pitch.append(element("p", "no-pitch", audio.status === "refused" ? "This chart has a cue to tell you it was declined." : "A cue signals that no values could be verified."));
  }
  if (rows.length) pitch.append(details, navigation);
  else pitch.append(element("p", "range-help", "Escape stops the sound."));
  const soundError = element("p", "sound-error");
  soundError.hidden = true;
  soundError.setAttribute("role", "alert");
  pitch.append(soundError);
  const longestReason = rows.filter((row) => row.value === null).map((row) => row.explanation).reduce((longest, text) => text.length > longest.length ? text : longest, "");
  let index = 0;
  let playing = false;
  let playbackRequest = 0;
  function setPlaying(value) {
    playing = value;
    const label = value ? "Stop playback" : rows.length ? "Play the graph" : "Play the cue";
    play.replaceChildren(icon(value ? "stop" : "play"), label);
  }
  function select(nextIndex) {
    index = nextIndex;
    const row = rows[index];
    if (!row) return "";
    const count2 = `Point ${index + 1} of ${rows.length}`;
    const message = row.value !== null ? `${count2}, ${row.label}, ${row.value}, verified` : `${count2}, ${row.label}, could not verify, ${row.explanation}`;
    range.value = String(index + 1);
    range.setAttribute("aria-valuetext", message);
    prev.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === rows.length - 1));
    showPoint(index);
    return message;
  }
  function showPoint(position) {
    const row = rows[position];
    if (row) {
      pointCount.textContent = `Point ${position + 1} of ${rows.length}`;
      pointData.textContent = row.value === null ? row.label : `${row.label} \xB7 ${row.value}`;
      pointStatus.replaceChildren(verification(row));
      reason.textContent = row.value === null ? row.explanation : longestReason;
      reason.classList.toggle("reserved", row.value !== null);
      reason.hidden = !longestReason;
    }
    plot.select(position);
    original?.select(position);
  }
  function finishPlayback() {
    setPlaying(false);
    showPoint(index);
  }
  const player = playback(audio, context, showPoint, finishPlayback);
  function stop() {
    playbackRequest++;
    player.stop();
    finishPlayback();
  }
  function start(point) {
    const request = ++playbackRequest;
    soundError.hidden = true;
    setPlaying(point === void 0);
    void player.play(point).catch(() => {
      if (request !== playbackRequest) return;
      finishPlayback();
      soundError.textContent = "Sound could not start. Try playing the graph again.";
      soundError.hidden = false;
    });
  }
  play.addEventListener("click", () => {
    if (playing) stop();
    else start();
  });
  pitch.addEventListener("keydown", (event) => {
    if (event.key === "Escape") stop();
  });
  tone.addEventListener("change", () => {
    pointSound.enabled = tone.checked;
    if (!tone.checked && !playing) stop();
  });
  function previewPoint() {
    if (tone.checked) start(index);
    else stop();
  }
  range.addEventListener("input", () => {
    pointAnnouncement.textContent = "";
    select(range.valueAsNumber - 1);
    previewPoint();
  });
  function step(delta) {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    pointAnnouncement.textContent = select(target);
    previewPoint();
  }
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  select(0);
  setPlaying(false);
  const uploaded = presentation.title === null;
  return {
    progress,
    pitch,
    original: original?.figure,
    stop,
    resultHeading,
    outcome,
    summary: summary(presentation.summary, rows.length > 0, uploaded && !rows.length && audio.status !== "refused"),
    table: rows.length ? renderTable(rows, image?.valueAxisTitle, uploaded) : void 0
  };
}

// src/app/model.ts
function toChartView(check, title) {
  const presentation = presentChart(check, title);
  const audio = planAudio(check);
  const matched = /* @__PURE__ */ new Map();
  for (const [index, row] of presentation.rows.entries()) {
    if (row.status === "match") matched.set(row.label, index);
  }
  const marks = check.rows.flatMap((row) => {
    if (row.status !== "match" || !row.measuredPoint) return [];
    const presented = presentChart({ ...check, rows: [row], missing: [] }).rows[0];
    const index = presented && matched.get(presented.label);
    const { x, y } = row.measuredPoint;
    return index !== void 0 && Number.isFinite(x) && Number.isFinite(y) ? [{ index, x, y }] : [];
  });
  return { presentation, audio, marks };
}
var stages = {
  ocr: "Reading chart text",
  preflight: "Inspecting the chart",
  model: "Loading the AI model",
  ai: "AI is reading the chart",
  check: "Verifying points"
};
function progressNotice(event) {
  switch (event.type) {
    case "stage":
      return { type: "stage", stage: event.stage };
    case "backend":
      return { type: "stage", stage: "ai" };
    case "row":
      return { type: "rows", count: event.index + 1 };
    case "download":
      return { type: "download", file: event.file, received: event.received };
    case "fallback":
      return void 0;
  }
}
function transition(state, notice) {
  switch (notice.type) {
    case "begin":
      return { kind: "reading", stage: "ocr", rows: 0, files: /* @__PURE__ */ new Map() };
    case "cancel":
      return { kind: "empty", stopped: true };
    case "result":
      return { kind: notice.chart.audio.status, chart: notice.chart };
    case "error":
      return { kind: "error", message: notice.message };
  }
  if (state.kind === "confirm" && notice.type === "allow") {
    return { ...state, kind: "reading", stage: "model" };
  }
  if (state.kind !== "reading") return state;
  switch (notice.type) {
    case "ask":
      return { ...state, kind: "confirm" };
    case "stage":
      return state.stage === notice.stage ? state : { ...state, stage: notice.stage };
    case "rows":
      return { ...state, rows: Math.max(state.rows, notice.count) };
    case "download":
      return { ...state, files: new Map(state.files).set(notice.file, notice.received) };
    case "allow":
      return state;
  }
}

// src/app/index.ts
var APP_NAME = "Hear What Matches";
var defaultSample = "m05";
var modelBytes = int4Weights.encoder.bytes + int4Weights.decoder.bytes;
var modelSize = `The model is about ${Math.round(modelBytes / 1e6)} MB. This browser can reuse the download for future charts.`;
var stageOrder = Object.keys(stages);
var lowMemory = (navigator.deviceMemory ?? 8) <= 4;
var memoryNote = "This device may not have enough memory for the AI model, and the page may close. The sample charts work without it.";
var fileTypes = "image/png,image/jpeg,.png,.jpg,.jpeg";
var mb = (bytes) => (bytes / 1e6).toFixed(1);
async function supported(blob) {
  const bytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  return png || bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
}
async function createApp(root, { engine, initialSample = defaultSample }) {
  const palette = new URLSearchParams(location.search).get("palette");
  document.documentElement.dataset.palette = palette === "a" || palette === "c" ? palette : "b";
  document.title = APP_NAME;
  root.classList.add("app");
  const header = element("header", "masthead");
  const brand = element("div", "brand");
  const brandMark = element("span", "brand-mark");
  brandMark.append(icon("wave"));
  brand.append(brandMark, element("h1", "", APP_NAME));
  const picker = element("label", "sample-picker");
  const sampleSelect = element("select");
  sampleSelect.disabled = true;
  const placeholder = new Option("Choose a sample", "", true);
  placeholder.disabled = true;
  sampleSelect.append(placeholder);
  const selectWrap = element("span", "select-wrap");
  selectWrap.append(sampleSelect, icon("down"));
  picker.append(element("span", "", "Sample chart"), selectWrap);
  header.append(brand, picker);
  const main = element("main", "workspace");
  const progressSlot = element("div", "progress-slot");
  const listenSlot = element("div", "listen-slot");
  const originalSlot = element("div", "original-slot");
  const summarySlot = element("div", "summary-slot");
  const upload = element("section", "upload");
  const tableSlot = element("div", "table-slot");
  const uploadTitle = element("h2", "", "Add your own graph");
  const drop = element("div", "drop");
  const fileLabel = element("label", "button file-label");
  const file = element("input");
  file.type = "file";
  file.accept = fileTypes;
  file.dataset.testid = "file";
  file.setAttribute("aria-describedby", "file-help");
  fileLabel.append(icon("up"), "Choose image", file);
  const fileHelp = element("p", "file-help", "Or drop or paste a PNG or JPG here.");
  fileHelp.id = "file-help";
  drop.append(fileLabel, fileHelp);
  upload.append(
    uploadTitle,
    drop,
    element("p", "privacy", "Your image stays in this browser. Free to use."),
    element("p", "method", "We compare what the AI reads with a separate measurement from the image pixels.")
  );
  main.append(progressSlot, listenSlot, summarySlot, originalSlot, upload, tableSlot);
  const announcements = element("div", "sr-only");
  announcements.setAttribute("role", "status");
  root.replaceChildren(header, main, announcements);
  let state = { kind: "empty" };
  let samples = [];
  let lastSample;
  let sampleLoadError = false;
  let image;
  let imageUrl;
  let blob;
  let attempt;
  let pending = Promise.resolve();
  let allowModel;
  let stopSound;
  let audio;
  const pointSound = { enabled: true };
  let reading;
  function activateImage(next) {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = next?.src.startsWith("blob:") ? next.src : void 0;
    image = next;
  }
  function focus(element2) {
    if (element2) {
      element2.tabIndex = -1;
      element2.focus();
    }
  }
  function updateStage(stage) {
    if (!reading) return;
    reading.heading.textContent = stages[stage];
    const current = stageOrder.indexOf(stage);
    for (const [i, item] of reading.steps.entries()) {
      item.classList.toggle("current", i === current);
      item.classList.toggle("complete", i < current);
      if (i === current) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      const check = item.querySelector("svg");
      if (i < current && !check) item.prepend(icon("check"));
      else if (i >= current) check?.remove();
    }
  }
  function updateProgress() {
    if (state.kind !== "reading" || !reading) return;
    const { rows, download, downloadText, downloadBar } = reading;
    rows.textContent = `${state.rows} ${state.rows === 1 ? "row" : "rows"} read`;
    const received = [...state.files.values()].reduce((sum, bytes) => sum + bytes, 0);
    download.hidden = state.stage !== "model" || state.files.size === 0;
    if (!download.hidden) {
      downloadBar.value = received;
      downloadText.textContent = `${mb(received)} MB received \xB7 ${mb(modelBytes)} MB model`;
    }
  }
  function render(moveFocus = false) {
    root.dataset.appState = state.kind;
    stopSound?.();
    stopSound = void 0;
    reading = void 0;
    for (const slot of [progressSlot, listenSlot, originalSlot, summarySlot, tableSlot]) {
      slot.replaceChildren();
      slot.hidden = true;
    }
    if ("chart" in state) {
      const result = renderResult(state.chart, image, () => audio ??= new AudioContext(), pointSound);
      stopSound = result.stop;
      const blocks = [
        [progressSlot, result.progress],
        [listenSlot, result.pitch],
        [originalSlot, result.original],
        [summarySlot, result.summary],
        [tableSlot, result.table]
      ];
      for (const [slot, content] of blocks) if (content) {
        slot.append(content);
        slot.hidden = false;
      }
      if (moveFocus) {
        const heading2 = result.resultHeading;
        heading2.setAttribute("aria-label", `${heading2.textContent}. ${result.outcome}`);
        focus(heading2);
      }
      return result.outcome;
    }
    const panel = element("section", "card activity");
    const heading = element("h2");
    panel.append(heading);
    listenSlot.append(panel);
    listenSlot.hidden = false;
    if (image) {
      originalSlot.append(originalImage(image).figure);
      originalSlot.hidden = false;
    }
    if (state.kind === "reading" || state.kind === "confirm") {
      const actions = element("div", "activity-actions");
      const cancel = button("Cancel");
      cancel.addEventListener("click", cancelReading);
      if (state.kind === "confirm") {
        heading.textContent = "Download the AI model?";
        heading.id = "model-consent-title";
        panel.setAttribute("aria-labelledby", heading.id);
        const size = element("p", "", modelSize);
        size.id = "model-consent-size";
        panel.append(size);
        const described = [size.id];
        if (lowMemory) {
          const note = element("p", "", memoryNote);
          note.id = "model-consent-memory";
          described.push(note.id);
          panel.append(note);
        }
        const start = button("Download and continue", "button primary");
        start.dataset.testid = "start";
        start.setAttribute("aria-describedby", described.join(" "));
        start.addEventListener("click", () => allowModel?.());
        actions.append(start, cancel);
      } else {
        heading.setAttribute("aria-label", "Reading the chart");
        const track = element("ol", "stages");
        const steps = stageOrder.map((stage) => element("li", "", stages[stage]));
        track.append(...steps);
        track.setAttribute("aria-label", "Reading stages");
        const rows = element("p", "read-rows");
        const download = element("div", "download");
        const downloadText = element("p");
        const downloadBar = element("progress");
        downloadBar.setAttribute("aria-hidden", "true");
        downloadBar.max = modelBytes;
        download.append(downloadText, downloadBar);
        actions.append(cancel);
        panel.append(track, rows, download);
        reading = { heading, steps, rows, download, downloadText, downloadBar };
        updateStage(state.stage);
        updateProgress();
      }
      panel.append(actions);
    } else if (state.kind === "error") {
      heading.textContent = "The chart could not be loaded";
      panel.append(element("p", "", state.message));
      if (moveFocus) heading.setAttribute("aria-label", `${heading.textContent}. ${state.message}`);
    } else if (state.kind === "empty" && state.stopped) {
      heading.textContent = "Reading stopped";
      panel.append(element("p", "", "Try this image again, choose a sample, or add another graph."));
    } else {
      heading.textContent = "Choose a chart";
      panel.append(element("p", "", sampleLoadError ? "The sample charts could not be loaded. Reload the page to try again, or add your own graph." : "Open a sample or add a chart image to listen to its verified points."));
    }
    if (blob && (state.kind === "empty" || state.kind === "error")) {
      const retry = button("Try again", "button primary");
      retry.addEventListener("click", () => {
        if (blob) startReading(blob);
      });
      panel.append(retry);
    }
    if (moveFocus) focus(heading);
    if (state.kind === "error") return state.message;
  }
  function dispatch(notice, moveFocus = false) {
    const previous = state;
    state = transition(state, notice);
    if (state === previous) return;
    if (notice.type !== "begin" && state.kind === "reading" && previous.kind === "reading") {
      if (state.stage !== previous.stage) {
        updateStage(state.stage);
        announcements.textContent = stages[state.stage];
      }
      updateProgress();
      return;
    }
    announcements.textContent = "";
    const outcome = render(moveFocus);
    if (notice.type === "allow" && state.kind === "reading") announcements.textContent = stages[state.stage];
    return outcome;
  }
  function finishReading(notice) {
    const inside = listenSlot.contains(document.activeElement);
    const outcome = dispatch(notice, inside);
    if (!inside && outcome) announcements.textContent = outcome;
  }
  function interrupt() {
    attempt?.abort();
    attempt = void 0;
    allowModel = void 0;
  }
  function cancelReading() {
    if (state.kind === "confirm" && lastSample) {
      const inside = listenSlot.contains(document.activeElement);
      openSample(lastSample);
      if (inside) sampleSelect.focus();
      announcements.textContent = `Download cancelled. Showing ${lastSample.title}.`;
      return;
    }
    interrupt();
    dispatch({ type: "cancel" }, true);
  }
  function askForModel(signal, stored) {
    if (stored && !lowMemory) return Promise.resolve();
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const onAbort = () => {
        allowModel = void 0;
        reject(signal.reason);
      };
      signal.addEventListener("abort", onAbort, { once: true });
      allowModel = () => {
        signal.removeEventListener("abort", onAbort);
        allowModel = void 0;
        dispatch({ type: "allow" }, true);
        resolve();
      };
      const inside = listenSlot.contains(document.activeElement);
      dispatch({ type: "ask" }, inside);
      if (!inside) announcements.textContent = `Download the AI model? ${modelSize}${lowMemory ? ` ${memoryNote}` : ""}`;
    });
  }
  function startReading(input) {
    interrupt();
    const controller = new AbortController();
    attempt = controller;
    const { signal } = controller;
    sampleSelect.value = "";
    blob = input;
    activateImage();
    dispatch({ type: "begin" }, true);
    pending = pending.catch(() => {
    }).then(async () => {
      if (signal.aborted) return;
      try {
        if (!await supported(input)) {
          if (signal.aborted) return;
          blob = void 0;
          finishReading({ type: "error", message: "Choose a PNG or JPG image and try again." });
          return;
        }
        if (signal.aborted) return;
        const previewImage = { src: URL.createObjectURL(input), title: "Your chart image" };
        activateImage(previewImage);
        const preview = originalImage(previewImage);
        originalSlot.replaceChildren(preview.figure);
        originalSlot.hidden = false;
        const result = await engine.read(input, {
          signal,
          beforeModel: askForModel,
          onEvent(event) {
            if (signal.aborted) return;
            const notice = progressNotice(event);
            if (notice) dispatch(notice);
          }
        });
        if (signal.aborted) return;
        finishReading({ type: "result", chart: toChartView(result.check) });
      } catch {
        if (signal.aborted) return;
        const stage = state.kind === "reading" ? state.stage : void 0;
        const message = stage === "model" ? "The AI model could not be loaded. Check your connection and try again." : "Reading failed. Try again or choose a different image.";
        finishReading({ type: "error", message });
      } finally {
        if (attempt === controller) attempt = void 0;
      }
    });
  }
  function openSample(sample, announce = false) {
    interrupt();
    blob = void 0;
    lastSample = sample;
    sampleSelect.value = sample.id;
    activateImage({ src: new URL(sample.image, import.meta.url).href, title: sample.title, valueAxisTitle: sample.valueAxisTitle });
    const outcome = dispatch({ type: "result", chart: sample });
    if (announce && outcome) announcements.textContent = `${sample.title}. ${outcome}`;
  }
  sampleSelect.addEventListener("change", () => {
    const sample = samples.find(({ id }) => id === sampleSelect.value);
    if (sample) openSample(sample, true);
  });
  file.addEventListener("change", () => {
    const selected = file.files?.[0];
    file.value = "";
    if (selected) startReading(selected);
  });
  function hasFiles(event) {
    return event.dataTransfer?.types.includes("Files");
  }
  drop.addEventListener("dragover", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    drop.classList.add("dragging");
  });
  drop.addEventListener("dragleave", (event) => {
    if (!(event.relatedTarget instanceof Node) || !drop.contains(event.relatedTarget)) drop.classList.remove("dragging");
  });
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("dragging");
    const dropped = event.dataTransfer?.files[0];
    if (dropped) startReading(dropped);
  });
  document.addEventListener("paste", (event) => {
    const pasted = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
    if (pasted && root.isConnected) {
      event.preventDefault();
      startReading(pasted);
    }
  });
  render();
  try {
    const response = await fetch(new URL("./samples.json", import.meta.url));
    if (!response.ok) throw new Error("Sample data unavailable");
    samples = await response.json();
    for (const sample2 of samples) sampleSelect.append(new Option(sample2.title, sample2.id));
    sampleSelect.value = "";
    sampleSelect.disabled = samples.length === 0;
    const sample = samples.find(({ id }) => id === initialSample);
    if (sample && state.kind === "empty" && !state.stopped) openSample(sample);
  } catch {
    sampleLoadError = true;
    if (state.kind === "empty" && !state.stopped) render();
  }
}
export {
  APP_NAME,
  createApp
};
