import { audioSettings, createPlayer } from '../present/index.js';
import type { AudioEvent, AudioPlan, PlayerContext } from '../present/index.js';

export function playback(
  plan: AudioPlan,
  context: () => AudioContext,
  onPoint: (index: number) => void,
  onFinish: () => void,
) {
  let scheduledAt = 0;
  // The player's scheduling clock is also the origin of the visual timeline.
  const player = createPlayer(plan, () => {
    const output = context();
    const clock: PlayerContext = {
      get currentTime() {
        const now = output.currentTime;
        scheduledAt = now + audioSettings.startDelay;
        return now;
      },
      get state() { return output.state; },
      destination: output.destination,
      sampleRate: output.sampleRate,
      resume: output.resume.bind(output),
      createOscillator: output.createOscillator.bind(output),
      createGain: output.createGain.bind(output),
      createStereoPanner: output.createStereoPanner.bind(output),
      createBuffer: output.createBuffer.bind(output),
      createBufferSource: output.createBufferSource.bind(output),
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

  async function play(index?: number) {
    stop();
    const request = revision;
    const single = index !== undefined && plan.status === 'ok';
    await (single ? player.playPoint(index) : player.play());
    if (request !== revision) return;
    const output = context();
    const events = single
      ? [{ ...plan.events[index], at: 0 }]
      : plan.events;
    let next = 0;
    function tick() {
      const timestamp = output.getOutputTimestamp?.();
      const clock = timestamp?.performanceTime && timestamp.contextTime !== undefined
        ? timestamp.contextTime + (performance.now() - timestamp.performanceTime) / 1000
        : output.currentTime - (output.outputLatency ?? 0);
      const elapsed = Math.min(clock, output.currentTime) - scheduledAt;
      // If the browser skips frames, show the last event reached by the audio clock.
      while (next < events.length && events[next].at <= elapsed) {
        if (index !== undefined || plan.status === 'ok') onPoint(index ?? next);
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
