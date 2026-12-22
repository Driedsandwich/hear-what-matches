import { audioSettings } from '../present/index.js';
import type { AudioPlan, PresentedRow } from '../present/index.js';
import { element, icon, svg } from './dom.js';

export function pitchPlot(plan: AudioPlan, rows: readonly PresentedRow[]) {
  const plot = element('div', 'pitch-plot');
  plot.setAttribute('aria-hidden', 'true');
  const area = element('div', 'pitch-area');
  const lane = element('div', 'cue-lane');
  const ticks = element('div', 'pitch-ticks');
  const line = svg('svg');
  line.setAttribute('viewBox', '0 0 100 100');
  line.setAttribute('preserveAspectRatio', 'none');
  line.setAttribute('class', 'pitch-line');
  area.append(line);
  plot.append(element('span', 'high', 'High'), area, element('span', 'low', 'Low'), ticks);

  const events = plan.events;
  if (events.some(event => event.kind === 'unverified')) {
    plot.classList.add('has-cues');
    plot.append(element('span', 'cue-label', 'Unverified'), lane);
  }
  const showLabels = rows.length <= 8 && rows.every(({ label }) => /^[\p{L}\p{N}%.-]{1,4}$/u.test(label));
  const end = events.at(-1)?.at ?? 0;
  const positions = events.map(event => end ? event.at / end * 100 : 50);
  const logSpan = Math.log(audioSettings.maxFrequencyHz / audioSettings.minFrequencyHz);
  let previous: { x: number; y: number } | undefined;
  const marks = events.map((event, index) => {
    const x = positions[index];
    const mark = element('span', `pitch-mark ${event.kind}`);
    mark.style.left = `${x}%`;
    if (event.kind === 'tone') {
      const y = 100 * (1 - Math.log(event.frequencyHz / audioSettings.minFrequencyHz) / logSpan);
      mark.style.top = `${y}%`;
      if (previous) {
        const segment = svg('line');
        segment.setAttribute('x1', String(previous.x));
        segment.setAttribute('y1', String(previous.y));
        segment.setAttribute('x2', String(x));
        segment.setAttribute('y2', String(y));
        segment.setAttribute('vector-effect', 'non-scaling-stroke');
        line.append(segment);
      }
      previous = { x, y };
      area.append(mark);
    } else {
      previous = undefined;
      mark.append(icon('cross'));
      lane.append(mark);
    }
    if (plan.status === 'ok') {
      const tick = element('span', 'pitch-tick');
      tick.style.left = `${x}%`;
      if (showLabels) {
        tick.append(element('span', 'tick-word', rows[index].label), element('span', 'tick-number', String(index + 1)));
      } else if (events.length <= 8 || index === 0 || index === events.length - 1) {
        tick.textContent = String(index + 1);
      }
      ticks.append(tick);
    }
    return mark;
  });
  return {
    plot,
    select(index: number) {
      for (const [i, mark] of marks.entries()) mark.classList.toggle('selected', i === index);
    },
  };
}
