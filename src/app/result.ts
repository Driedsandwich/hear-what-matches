import type { PresentedRow } from '../present/index.js';
import type { ChartView } from './model.js';
import { button, element, icon } from './dom.js';
import { pitchPlot } from './pitch.js';
import { playback } from './playback.js';

export interface ImageView {
  src: string;
  title: string;
  valueAxisTitle?: string;
}

const axisNote = 'This app does not read the axis title or its unit.';

export function originalImage(image: ImageView, marks: ChartView['marks'] = []) {
  const figure = element('figure', 'card original');
  const caption = element('figcaption', 'original-head');
  const title = element('div');
  title.append(element('h2', '', 'Original chart'), element('p', 'chart-title', image.title));
  caption.append(title);
  if (marks.length) {
    const legend = element('span', 'image-legend');
    legend.append(element('span', 'legend-ring'), 'Verified point');
    caption.append(legend);
  }
  const picture = element('div', 'picture');
  const img = element('img');
  // The adjacent caption already gives the chart title.
  img.alt = image.valueAxisTitle ? `Value axis: ${image.valueAxisTitle}.` : '';
  // Establish the overlay from the native image pixel dimensions.
  const dots = marks.map(() => element('span', 'image-mark'));
  const overlay = element('span', 'image-marks');
  overlay.setAttribute('aria-hidden', 'true');
  img.addEventListener('load', () => {
    const { naturalWidth, naturalHeight } = img;
    const layout = img.getBoundingClientRect();
    const displayRatio = layout.width / layout.height;
    const upright = naturalWidth / naturalHeight;
    // EXIF can swap natural dimensions even when CSS draws the raw pixels.
    const swapped = Math.abs(displayRatio - 1 / upright) < Math.abs(displayRatio - upright);
    const width = swapped ? naturalHeight : naturalWidth;
    const height = swapped ? naturalWidth : naturalHeight;
    for (const [i, { x, y }] of marks.entries()) {
      dots[i].style.left = `${100 * x / width}%`;
      dots[i].style.top = `${100 * y / height}%`;
    }
    overlay.replaceChildren(...dots);
  });
  img.addEventListener('error', () => {
    picture.replaceChildren(element('p', 'image-unavailable', 'The chart image could not be displayed.'));
  });
  img.src = image.src;
  picture.append(img, overlay);
  figure.append(caption, picture);
  if (image.valueAxisTitle) {
    const axis = element('p', 'image-axis', `Value axis: ${image.valueAxisTitle}`);
    axis.setAttribute('aria-hidden', 'true'); // Included in the image alternative.
    figure.append(axis);
  }
  return {
    figure,
    select(index: number) {
      for (const [i, mark] of marks.entries()) dots[i].classList.toggle('selected', mark.index === index);
    },
  };
}

export function summary(text: string, showTable: boolean, showAxisNote: boolean) {
  const section = element('section', 'summary');
  const body = element('p', '', text);
  body.dataset.testid = 'summary';
  const heading = element('h2', '', 'Summary');
  heading.id = 'summary';
  heading.tabIndex = -1;
  section.append(heading, body);
  if (showAxisNote) section.append(element('p', 'axis-note', axisNote));
  if (showTable) {
    const link = element('a', 'table-link');
    link.href = '#data-table';
    link.append(icon('table'), 'View data table', icon('right'));
    section.append(link);
  }
  return section;
}

function verification(row: PresentedRow) {
  const verified = row.status === 'match';
  const badge = element('span', `verification ${verified ? 'verified' : 'unverified'}`);
  badge.append(icon(verified ? 'check' : 'cross'), row.verification);
  return badge;
}

function renderTable(rows: readonly PresentedRow[], valueAxisTitle: string | undefined, showAxisNote: boolean) {
  const section = element('section', 'card table-card');
  const heading = element('h2', '', 'Data table');
  heading.id = 'data-table';
  heading.tabIndex = -1;
  const table = element('table');
  table.dataset.testid = 'table';
  table.createCaption().textContent = 'Chart items, verified values and reasons for gaps.';
  const columns = element('colgroup');
  columns.append(element('col', 'item-column'), element('col', 'value-column'), element('col'));
  table.append(columns);
  const header = table.createTHead().insertRow();
  for (const word of ['Item', valueAxisTitle ?? 'Value', 'Verification']) {
    const th = element('th', '', word);
    th.scope = 'col';
    header.append(th);
  }
  const tbody = table.createTBody();
  for (const row of rows) {
    const tr = tbody.insertRow();
    const name = element('th', '', row.label);
    name.scope = 'row';
    tr.append(name);
    const value = tr.insertCell();
    if (row.value === null) {
      const dash = element('span', '', '—');
      dash.setAttribute('aria-hidden', 'true');
      value.append(dash, element('span', 'sr-only', 'No verified value'));
    } else {
      value.textContent = row.value;
    }
    tr.insertCell().append(verification(row), element('p', 'reason', row.explanation));
  }
  section.append(heading);
  if (showAxisNote) section.append(element('p', 'axis-note', axisNote));
  section.append(table);
  const back = element('a', 'table-link', 'Back to summary');
  back.href = '#summary';
  section.append(back);
  return section;
}

export function renderResult(
  chart: ChartView, image: ImageView | undefined, context: () => AudioContext, pointSound: { enabled: boolean },
) {
  const { presentation, audio } = chart;
  const rows = presentation.rows;
  const verified = rows.filter(row => row.status === 'match').length;
  const points = rows.length === 1 ? 'point' : 'points';
  const refused = audio.status === 'refused';
  const outcome = refused ? presentation.summary
    : rows.length ? `${verified} of ${rows.length} ${points} verified.` : 'No points verified.';
  const progress = element('section', 'progress');
  const count = element('p', 'check-count');
  count.append(element('strong', '', `${verified} of ${rows.length}`), ` ${points} verified`);
  const resultHeading = element('h2', '', refused ? 'Chart declined' : 'Verification');
  progress.append(resultHeading);
  if (rows.length) {
    progress.append(count);
    const checks = element('div', 'checks');
    checks.setAttribute('aria-hidden', 'true');
    for (const row of rows) {
      const match = row.status === 'match';
      const stamp = element('span', `stamp ${match ? 'verified' : 'unverified'}`);
      stamp.append(icon(match ? 'check' : 'cross'));
      checks.append(stamp);
    }
    progress.append(checks);
  } else if (!refused) {
    progress.append(element('p', 'check-count', 'No points verified'));
  }

  const pitch = element('section', 'card listen');
  const header = element('div', 'listen-head');
  const play = button('', 'button primary');
  play.dataset.testid = 'play';
  const pitchTitle = element('h2', '', 'Pitch');
  header.append(pitchTitle, play);
  pitch.append(header);

  const original = image && originalImage(image, chart.marks);
  const plot = pitchPlot(audio, rows);
  const details = element('div', 'point-details');
  const pointCount = element('span', 'point-count');
  const pointData = element('strong', 'point-data');
  const pointTop = element('div', 'point-top');
  const pointStatus = element('div', 'point-status');
  const reason = element('p', 'reason');
  pointTop.append(pointCount, pointData, pointStatus);
  details.append(pointTop, reason);

  const navigation = element('div', 'point-nav');
  const prev = button('', 'button step');
  const next = button('', 'button step');
  prev.setAttribute('aria-label', 'Previous point');
  next.setAttribute('aria-label', 'Next point');
  prev.append(icon('left'));
  next.append(icon('right'));
  const range = element('input', 'point-range');
  range.type = 'range';
  range.dataset.testid = 'point';
  range.min = '1';
  range.max = String(rows.length);
  range.step = '1';
  const rangeHelp = element('p', 'range-help', 'Use arrow keys to explore points. Escape stops the sound.');
  rangeHelp.id = 'point-help';
  range.setAttribute('aria-label', 'Explore points');
  range.setAttribute('aria-describedby', rangeHelp.id);
  const pointAnnouncement = element('div', 'sr-only');
  pointAnnouncement.setAttribute('role', 'status');
  const toneToggle = element('label', 'tone-toggle');
  const tone = element('input');
  tone.type = 'checkbox';
  tone.checked = pointSound.enabled;
  toneToggle.append(tone, 'Play a tone with each point');
  navigation.append(rangeHelp, prev, range, next, toneToggle, pointAnnouncement);

  if (audio.status === 'ok') {
    pitch.append(plot.plot);
    if (audio.events.some(event => event.kind === 'unverified')) {
      const key = element('p', 'pitch-key');
      key.append(icon('cross'), 'Unverified point cue');
      pitch.append(key);
    }
  } else {
    pitch.append(element('p', 'no-pitch', audio.status === 'refused'
      ? 'This chart has a cue to tell you it was declined.'
      : 'A cue signals that no values could be verified.'));
  }
  if (rows.length) pitch.append(details, navigation);
  else pitch.append(element('p', 'range-help', 'Escape stops the sound.'));
  const soundError = element('p', 'sound-error');
  soundError.hidden = true;
  soundError.setAttribute('role', 'alert');
  pitch.append(soundError);

  const longestReason = rows.filter(row => row.value === null).map(row => row.explanation)
    .reduce((longest, text) => text.length > longest.length ? text : longest, '');
  let index = 0;
  let playing = false;
  let playbackRequest = 0;
  function setPlaying(value: boolean) {
    playing = value;
    const label = value ? 'Stop playback' : rows.length ? 'Play the graph' : 'Play the cue';
    // Keep the same button and keyboard focus between the two actions.
    play.replaceChildren(icon(value ? 'stop' : 'play'), label);
  }
  function select(nextIndex: number) {
    index = nextIndex;
    const row = rows[index];
    if (!row) return '';
    const count = `Point ${index + 1} of ${rows.length}`;
    const message = row.value !== null
      ? `${count}, ${row.label}, ${row.value}, verified`
      : `${count}, ${row.label}, could not verify, ${row.explanation}`;
    range.value = String(index + 1);
    range.setAttribute('aria-valuetext', message);
    prev.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === rows.length - 1));
    showPoint(index);
    return message;
  }

  /** Shows a point on screen. During playback the slider keeps the point the user chose. */
  function showPoint(position: number) {
    const row = rows[position];
    if (row) {
      pointCount.textContent = `Point ${position + 1} of ${rows.length}`;
      pointData.textContent = row.value === null ? row.label : `${row.label} · ${row.value}`;
      pointStatus.replaceChildren(verification(row));
      // An invisible longest reason keeps the card's height, so playback does not move the page.
      reason.textContent = row.value === null ? row.explanation : longestReason;
      reason.classList.toggle('reserved', row.value !== null);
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

  function start(point?: number) {
    const request = ++playbackRequest;
    soundError.hidden = true;
    setPlaying(point === undefined);
    void player.play(point).catch(() => {
      if (request !== playbackRequest) return;
      finishPlayback();
      soundError.textContent = 'Sound could not start. Try playing the graph again.';
      soundError.hidden = false;
    });
  }

  play.addEventListener('click', () => {
    if (playing) stop();
    else start();
  });
  pitch.addEventListener('keydown', event => {
    if (event.key === 'Escape') stop();
  });
  tone.addEventListener('change', () => {
    pointSound.enabled = tone.checked;
    if (!tone.checked && !playing) stop();
  });
  function previewPoint() {
    if (tone.checked) start(index);
    else stop();
  }
  range.addEventListener('input', () => {
    pointAnnouncement.textContent = '';
    select(range.valueAsNumber - 1);
    previewPoint();
  });
  function step(delta: number) {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    pointAnnouncement.textContent = select(target);
    previewPoint();
  }
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  select(0);
  setPlaying(false);

  const uploaded = presentation.title === null;
  return {
    progress, pitch, original: original?.figure, stop, resultHeading, outcome,
    summary: summary(presentation.summary, rows.length > 0, uploaded && !rows.length && audio.status !== 'refused'),
    table: rows.length ? renderTable(rows, image?.valueAxisTitle, uploaded) : undefined,
  };
}
