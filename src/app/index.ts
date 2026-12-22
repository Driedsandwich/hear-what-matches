import type { ChartEngine } from '../engine/index.js';
import { int4Weights } from '../engine/weights.js';
import { button, element, icon } from './dom.js';
import { originalImage, renderResult } from './result.js';
import type { ImageView } from './result.js';
import { progressNotice, stages, toChartView, transition } from './model.js';
import type { AppState, Notice, Sample } from './model.js';

export const APP_NAME = 'Hear What Matches';

interface AppOptions {
  engine: ChartEngine;
  initialSample?: string | null;
}

const defaultSample = 'm05';
const modelBytes = int4Weights.encoder.bytes + int4Weights.decoder.bytes;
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
  document.documentElement.dataset.palette = palette === 'b' || palette === 'c' ? palette : 'a';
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
    element('p', 'privacy', 'Your image stays in this browser.'),
    element('p', 'method', 'We compare what the AI reads with a separate measurement from the image pixels.'));

  main.append(progressSlot, listenSlot, originalSlot, summarySlot, upload, tableSlot);
  const announcements = element('div', 'sr-only');
  announcements.setAttribute('role', 'status');
  root.replaceChildren(header, main, announcements);

  let state: AppState = { kind: 'empty' };
  let samples: Sample[] = [];
  let sampleLoadError = false;
  let image: ImageView | undefined;
  let imageUrl: string | undefined;
  let blob: Blob | undefined;
  let attempt: AbortController | undefined;
  let pending: Promise<void> = Promise.resolve();
  let allowModel: (() => void) | undefined;
  let stopSound: (() => void) | undefined;
  let audio: AudioContext | undefined;
  let readRows: HTMLElement | undefined;
  let download: HTMLElement | undefined;
  let downloadBar: HTMLProgressElement | undefined;

  function activateImage(src?: string, title?: string) {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = src?.startsWith('blob:') ? src : undefined;
    image = src && title ? { src, title } : undefined;
  }

  function focus(element?: HTMLElement) {
    if (element) {
      element.tabIndex = -1;
      element.focus();
    }
  }

  function updateProgress() {
    if (state.kind !== 'reading' || !readRows || !download || !downloadBar) return;
    readRows.textContent = `${state.rows} ${state.rows === 1 ? 'row' : 'rows'} read`;
    const received = [...state.files.values()].reduce((sum, bytes) => sum + bytes, 0);
    download.hidden = state.stage !== 'model' || state.files.size === 0;
    if (!download.hidden) {
      downloadBar.value = received;
      download.firstChild!.textContent = `${mb(received)} MB received · ${mb(modelBytes)} MB model`;
    }
  }

  function render(moveFocus = false) {
    root.dataset.appState = state.kind;
    stopSound?.();
    stopSound = undefined;
    readRows = download = downloadBar = undefined;
    for (const slot of [progressSlot, listenSlot, originalSlot, summarySlot, tableSlot]) {
      slot.replaceChildren();
      slot.hidden = true;
    }

    if ('chart' in state) {
      const result = renderResult(state.chart, image, () => audio ??= new AudioContext());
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
        const target = state.kind === 'ok' ? result.pitch : result.progress;
        focus(target.querySelector('h2') ?? undefined);
      }
      return;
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
        panel.append(element('p', '', `The model is about ${Math.round(modelBytes / 1_000_000)} MB. This browser can reuse the download for future charts.`));
        const start = button('Download and continue', 'button primary');
        start.dataset.testid = 'start';
        start.addEventListener('click', () => allowModel?.());
        actions.append(start, cancel);
      } else {
        heading.textContent = stages[state.stage];
        const track = element('ol', 'stages');
        const stageKeys = Object.keys(stages) as (keyof typeof stages)[];
        for (const [i, stage] of stageKeys.entries()) {
          const current = stage === state.stage;
          const complete = i < stageKeys.indexOf(state.stage);
          const item = element('li', current ? 'current' : complete ? 'complete' : '', stages[stage]);
          if (current) item.setAttribute('aria-current', 'step');
          if (complete) item.prepend(icon('check'));
          track.append(item);
        }
        track.setAttribute('aria-label', 'Reading stages');
        readRows = element('p', 'read-rows');
        download = element('div', 'download');
        downloadBar = element('progress');
        downloadBar.setAttribute('aria-hidden', 'true');
        downloadBar.max = modelBytes;
        download.append(element('p'), downloadBar);
        actions.append(cancel);
        panel.append(track, readRows, download);
        updateProgress();
      }
      panel.append(actions);
    } else if (state.kind === 'error') {
      heading.textContent = 'The chart could not be loaded';
      panel.append(element('p', '', state.message));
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
  }

  function dispatch(notice: Notice, moveFocus = false) {
    const previous = state;
    state = transition(state, notice);
    if (state === previous) return;
    if (notice.type !== 'begin' && state.kind === 'reading' && previous.kind === 'reading' && state.stage === previous.stage) {
      updateProgress();
      return;
    }
    // Keep the cancel button focused when a stage change replaces its panel.
    const keepCancel = previous.kind === 'reading' && listenSlot.contains(document.activeElement)
      && document.activeElement instanceof HTMLButtonElement;
    render(moveFocus);
    if (keepCancel && state.kind === 'reading' && !moveFocus) listenSlot.querySelector('button')?.focus();
    if (state.kind === 'reading' && !moveFocus) announcements.textContent = stages[state.stage];
    else if (state.kind !== 'reading') announcements.textContent = '';
  }

  function interrupt() {
    attempt?.abort();
    attempt = undefined;
    allowModel = undefined;
  }

  function cancelReading() {
    interrupt();
    dispatch({ type: 'cancel' }, true);
  }

  function askForModel(signal: AbortSignal): Promise<void> {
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
      dispatch({ type: 'ask' }, true);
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
          dispatch({ type: 'error', message: 'Choose a PNG or JPG image and try again.' }, true);
          return;
        }
        if (signal.aborted) return;
        const previewImage = { src: URL.createObjectURL(input), title: 'Your chart image' };
        activateImage(previewImage.src, previewImage.title);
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
        dispatch({ type: 'result', chart: toChartView(result.check) }, true);
      } catch {
        if (signal.aborted) return;
        const stage = state.kind === 'reading' ? state.stage : undefined;
        const message = stage === 'model'
          ? 'The AI model could not be loaded. Check your connection and try again.'
          : 'Reading failed. Try again or choose a different image.';
        dispatch({ type: 'error', message }, true);
      } finally {
        if (attempt === controller) attempt = undefined;
      }
    });
  }

  function openSample(sample: Sample) {
    interrupt();
    blob = undefined;
    sampleSelect.value = sample.id;
    activateImage(new URL(sample.image, import.meta.url).href, sample.title);
    dispatch({ type: 'result', chart: sample });
  }

  sampleSelect.addEventListener('change', () => {
    const sample = samples.find(({ id }) => id === sampleSelect.value);
    if (sample) openSample(sample);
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
