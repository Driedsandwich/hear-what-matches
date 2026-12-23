import type { ChartEngine } from '../engine/index.js';
import { int4Weights } from '../engine/weights.js';
import { button, element, icon } from './dom.js';
import { originalImage, renderResult } from './result.js';
import type { ImageView } from './result.js';
import { progressNotice, stages, toChartView, transition } from './model.js';
import type { AppState, Notice, Sample, Stage } from './model.js';

export const APP_NAME = 'Hear What Matches';

interface AppOptions {
  engine: ChartEngine;
  initialSample?: string | null;
}

const defaultSample = 'm05';
const modelBytes = int4Weights.encoder.bytes + int4Weights.decoder.bytes;
const modelSize = `The model is about ${Math.round(modelBytes / 1_000_000)} MB. This browser can reuse the download for future charts.`;
const stageOrder = Object.keys(stages) as Stage[];
// A phone with 4 GB of memory closed the tab while the model loaded. Only Chromium reports this value.
const lowMemory = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
const memoryNote = 'This device may not have enough memory for the AI model, and the page may close. The sample charts work without it.';
const fileTypes = 'image/png,image/jpeg,.png,.jpg,.jpeg';
const mb = (bytes: number) => (bytes / 1_000_000).toFixed(1);

async function supported(blob: Blob) {
  const bytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  return png || (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255);
}

export async function createApp(
  root: HTMLElement, { engine, initialSample = defaultSample }: AppOptions,
): Promise<void> {
  const palette = new URLSearchParams(location.search).get('palette');
  document.documentElement.dataset.palette = palette === 'a' || palette === 'c' ? palette : 'b';
  document.title = APP_NAME;
  root.classList.add('app');

  const header = element('header', 'masthead');
  const brand = element('div', 'brand');
  const brandMark = element('span', 'brand-mark');
  brandMark.append(icon('wave'));
  brand.append(brandMark, element('h1', '', APP_NAME));
  const picker = element('label', 'sample-picker');
  const sampleSelect = element('select');
  sampleSelect.disabled = true;
  const placeholder = new Option('Choose a sample', '', true);
  placeholder.disabled = true;
  sampleSelect.append(placeholder);
  const selectWrap = element('span', 'select-wrap');
  selectWrap.append(sampleSelect, icon('down'));
  picker.append(element('span', '', 'Sample chart'), selectWrap);
  header.append(brand, picker);

  const main = element('main', 'workspace');
  const progressSlot = element('div', 'progress-slot');
  const listenSlot = element('div', 'listen-slot');
  const originalSlot = element('div', 'original-slot');
  const summarySlot = element('div', 'summary-slot');
  const upload = element('section', 'upload');
  const tableSlot = element('div', 'table-slot');

  const uploadTitle = element('h2', '', 'Add your own graph');
  const drop = element('div', 'drop');
  const fileLabel = element('label', 'button file-label');
  const file = element('input');
  file.type = 'file';
  file.accept = fileTypes;
  file.dataset.testid = 'file';
  file.setAttribute('aria-describedby', 'file-help');
  fileLabel.append(icon('up'), 'Choose image', file);
  const fileHelp = element('p', 'file-help', 'Or drop or paste a PNG or JPG here.');
  fileHelp.id = 'file-help';
  drop.append(fileLabel, fileHelp);
  upload.append(uploadTitle, drop,
    element('p', 'privacy', 'Your image stays in this browser. Free to use.'),
    element('p', 'method', 'We compare what the AI reads with a separate measurement from the image pixels.'));

  main.append(progressSlot, listenSlot, summarySlot, originalSlot, upload, tableSlot);
  const announcements = element('div', 'sr-only');
  announcements.setAttribute('role', 'status');
  root.replaceChildren(header, main, announcements);

  let state: AppState = { kind: 'empty' };
  let samples: Sample[] = [];
  let lastSample: Sample | undefined;
  let sampleLoadError = false;
  let image: ImageView | undefined;
  let imageUrl: string | undefined;
  let blob: Blob | undefined;
  let attempt: AbortController | undefined;
  let pending: Promise<void> = Promise.resolve();
  let allowModel: (() => void) | undefined;
  let stopSound: (() => void) | undefined;
  let audio: AudioContext | undefined;
  const pointSound = { enabled: true };
  let reading: {
    heading: HTMLElement;
    steps: HTMLLIElement[];
    rows: HTMLElement;
    download: HTMLElement;
    downloadText: HTMLElement;
    downloadBar: HTMLProgressElement;
  } | undefined;

  function activateImage(next?: ImageView) {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = next?.src.startsWith('blob:') ? next.src : undefined;
    image = next;
  }

  function focus(element?: HTMLElement) {
    if (element) {
      element.tabIndex = -1;
      element.focus();
    }
  }

  function updateStage(stage: Stage) {
    if (!reading) return;
    reading.heading.textContent = stages[stage];
    const current = stageOrder.indexOf(stage);
    for (const [i, item] of reading.steps.entries()) {
      item.classList.toggle('current', i === current);
      item.classList.toggle('complete', i < current);
      if (i === current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      const check = item.querySelector('svg');
      if (i < current && !check) item.prepend(icon('check'));
      else if (i >= current) check?.remove();
    }
  }

  function updateProgress() {
    if (state.kind !== 'reading' || !reading) return;
    const { rows, download, downloadText, downloadBar } = reading;
    rows.textContent = `${state.rows} ${state.rows === 1 ? 'row' : 'rows'} read`;
    const received = [...state.files.values()].reduce((sum, bytes) => sum + bytes, 0);
    download.hidden = state.stage !== 'model' || state.files.size === 0;
    if (!download.hidden) {
      downloadBar.value = received;
      downloadText.textContent = `${mb(received)} MB received · ${mb(modelBytes)} MB model`;
    }
  }

  function render(moveFocus = false) {
    root.dataset.appState = state.kind;
    stopSound?.();
    stopSound = undefined;
    reading = undefined;
    for (const slot of [progressSlot, listenSlot, originalSlot, summarySlot, tableSlot]) {
      slot.replaceChildren();
      slot.hidden = true;
    }

    if ('chart' in state) {
      const result = renderResult(state.chart, image, () => audio ??= new AudioContext(), pointSound);
      stopSound = result.stop;
      const blocks = [
        [progressSlot, result.progress], [listenSlot, result.pitch], [originalSlot, result.original],
        [summarySlot, result.summary], [tableSlot, result.table],
      ] as const;
      for (const [slot, content] of blocks) if (content) {
        slot.append(content);
        slot.hidden = false;
      }
      if (moveFocus) {
        const heading = result.resultHeading;
        heading.setAttribute('aria-label', `${heading.textContent}. ${result.outcome}`);
        focus(heading);
      }
      return result.outcome;
    }

    const panel = element('section', 'card activity');
    const heading = element('h2');
    panel.append(heading);
    listenSlot.append(panel);
    listenSlot.hidden = false;
    if (image) {
      originalSlot.append(originalImage(image).figure);
      originalSlot.hidden = false;
    }

    if (state.kind === 'reading' || state.kind === 'confirm') {
      const actions = element('div', 'activity-actions');
      const cancel = button('Cancel');
      cancel.addEventListener('click', cancelReading);
      if (state.kind === 'confirm') {
        heading.textContent = 'Download the AI model?';
        heading.id = 'model-consent-title';
        panel.setAttribute('aria-labelledby', heading.id);
        const size = element('p', '', modelSize);
        size.id = 'model-consent-size';
        panel.append(size);
        const described = [size.id];
        if (lowMemory) {
          const note = element('p', '', memoryNote);
          note.id = 'model-consent-memory';
          described.push(note.id);
          panel.append(note);
        }
        const start = button('Download and continue', 'button primary');
        start.dataset.testid = 'start';
        start.setAttribute('aria-describedby', described.join(' '));
        start.addEventListener('click', () => allowModel?.());
        actions.append(start, cancel);
      } else {
        // Stage changes are announced through status. Keep the focused heading's name stable.
        heading.setAttribute('aria-label', 'Reading the chart');
        const track = element('ol', 'stages');
        const steps = stageOrder.map(stage => element('li', '', stages[stage]));
        track.append(...steps);
        track.setAttribute('aria-label', 'Reading stages');
        const rows = element('p', 'read-rows');
        const download = element('div', 'download');
        const downloadText = element('p');
        const downloadBar = element('progress');
        downloadBar.setAttribute('aria-hidden', 'true');
        downloadBar.max = modelBytes;
        download.append(downloadText, downloadBar);
        actions.append(cancel);
        panel.append(track, rows, download);
        reading = { heading, steps, rows, download, downloadText, downloadBar };
        updateStage(state.stage);
        updateProgress();
      }
      panel.append(actions);
    } else if (state.kind === 'error') {
      heading.textContent = 'The chart could not be loaded';
      panel.append(element('p', '', state.message));
      if (moveFocus) heading.setAttribute('aria-label', `${heading.textContent}. ${state.message}`);
    } else if (state.kind === 'empty' && state.stopped) {
      heading.textContent = 'Reading stopped';
      panel.append(element('p', '', 'Try this image again, choose a sample, or add another graph.'));
    } else {
      heading.textContent = 'Choose a chart';
      panel.append(element('p', '', sampleLoadError
        ? 'The sample charts could not be loaded. Reload the page to try again, or add your own graph.'
        : 'Open a sample or add a chart image to listen to its verified points.'));
    }
    if (blob && (state.kind === 'empty' || state.kind === 'error')) {
      const retry = button('Try again', 'button primary');
      retry.addEventListener('click', () => { if (blob) startReading(blob); });
      panel.append(retry);
    }
    if (moveFocus) focus(heading);
    if (state.kind === 'error') return state.message;
  }

  function dispatch(notice: Notice, moveFocus = false) {
    const previous = state;
    state = transition(state, notice);
    if (state === previous) return;
    if (notice.type !== 'begin' && state.kind === 'reading' && previous.kind === 'reading') {
      if (state.stage !== previous.stage) {
        updateStage(state.stage);
        announcements.textContent = stages[state.stage];
      }
      updateProgress();
      return;
    }
    announcements.textContent = '';
    const outcome = render(moveFocus);
    if (notice.type === 'allow' && state.kind === 'reading') announcements.textContent = stages[state.stage];
    return outcome;
  }

  function finishReading(notice: Extract<Notice, { type: 'result' | 'error' }>) {
    const inside = listenSlot.contains(document.activeElement);
    const outcome = dispatch(notice, inside);
    if (!inside && outcome) announcements.textContent = outcome;
  }

  function interrupt() {
    attempt?.abort();
    attempt = undefined;
    allowModel = undefined;
  }

  function cancelReading() {
    if (state.kind === 'confirm' && lastSample) {
      const inside = listenSlot.contains(document.activeElement);
      openSample(lastSample);
      if (inside) sampleSelect.focus();
      announcements.textContent = `Download cancelled. Showing ${lastSample.title}.`;
      return;
    }
    interrupt();
    dispatch({ type: 'cancel' }, true);
  }

  function askForModel(signal: AbortSignal, stored: boolean): Promise<void> {
    if (stored && !lowMemory) return Promise.resolve();
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const onAbort = () => {
        allowModel = undefined;
        reject(signal.reason);
      };
      signal.addEventListener('abort', onAbort, { once: true });
      allowModel = () => {
        signal.removeEventListener('abort', onAbort);
        allowModel = undefined;
        dispatch({ type: 'allow' }, true);
        resolve();
      };
      const inside = listenSlot.contains(document.activeElement);
      dispatch({ type: 'ask' }, inside);
      if (!inside) announcements.textContent = `Download the AI model? ${modelSize}${lowMemory ? ` ${memoryNote}` : ''}`;
    });
  }

  function startReading(input: Blob) {
    interrupt();
    const controller = new AbortController();
    attempt = controller;
    const { signal } = controller;
    sampleSelect.value = '';
    blob = input;
    activateImage();
    dispatch({ type: 'begin' }, true);
    pending = pending.catch(() => {}).then(async () => {
      if (signal.aborted) return;
      try {
        if (!await supported(input)) {
          if (signal.aborted) return;
          blob = undefined;
          finishReading({ type: 'error', message: 'Choose a PNG or JPG image and try again.' });
          return;
        }
        if (signal.aborted) return;
        const previewImage = { src: URL.createObjectURL(input), title: 'Your chart image' };
        activateImage(previewImage);
        const preview = originalImage(previewImage);
        originalSlot.replaceChildren(preview.figure);
        originalSlot.hidden = false;
        const result = await engine.read(input, {
          signal, beforeModel: askForModel,
          onEvent(event) {
            if (signal.aborted) return;
            const notice = progressNotice(event);
            if (notice) dispatch(notice);
          },
        });
        if (signal.aborted) return;
        finishReading({ type: 'result', chart: toChartView(result.check) });
      } catch {
        if (signal.aborted) return;
        const stage = state.kind === 'reading' ? state.stage : undefined;
        const message = stage === 'model'
          ? 'The AI model could not be loaded. Check your connection and try again.'
          : 'Reading failed. Try again or choose a different image.';
        finishReading({ type: 'error', message });
      } finally {
        if (attempt === controller) attempt = undefined;
      }
    });
  }

  function openSample(sample: Sample, announce = false) {
    interrupt();
    blob = undefined;
    lastSample = sample;
    sampleSelect.value = sample.id;
    activateImage({ src: new URL(sample.image, import.meta.url).href, title: sample.title, valueAxisTitle: sample.valueAxisTitle });
    const outcome = dispatch({ type: 'result', chart: sample });
    if (announce && outcome) announcements.textContent = `${sample.title}. ${outcome}`;
  }

  sampleSelect.addEventListener('change', () => {
    const sample = samples.find(({ id }) => id === sampleSelect.value);
    if (sample) openSample(sample, true);
  });
  file.addEventListener('change', () => {
    const selected = file.files?.[0];
    file.value = '';
    if (selected) startReading(selected);
  });
  function hasFiles(event: DragEvent) {
    return event.dataTransfer?.types.includes('Files');
  }
  drop.addEventListener('dragover', event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    drop.classList.add('dragging');
  });
  drop.addEventListener('dragleave', event => {
    if (!(event.relatedTarget instanceof Node) || !drop.contains(event.relatedTarget)) drop.classList.remove('dragging');
  });
  drop.addEventListener('drop', event => {
    event.preventDefault();
    drop.classList.remove('dragging');
    const dropped = event.dataTransfer?.files[0];
    if (dropped) startReading(dropped);
  });
  document.addEventListener('paste', event => {
    const pasted = Array.from(event.clipboardData?.files ?? []).find(item => item.type.startsWith('image/'));
    if (pasted && root.isConnected) {
      event.preventDefault();
      startReading(pasted);
    }
  });

  render();
  try {
    const response = await fetch(new URL('./samples.json', import.meta.url));
    if (!response.ok) throw new Error('Sample data unavailable');
    samples = await response.json() as Sample[];
    for (const sample of samples) sampleSelect.append(new Option(sample.title, sample.id));
    sampleSelect.value = '';
    sampleSelect.disabled = samples.length === 0;
    const sample = samples.find(({ id }) => id === initialSample);
    if (sample && state.kind === 'empty' && !state.stopped) openSample(sample);
  } catch {
    sampleLoadError = true;
    if (state.kind === 'empty' && !state.stopped) render();
  }
}
