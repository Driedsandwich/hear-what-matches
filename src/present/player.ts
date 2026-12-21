import { audioForPoint, audioSettings } from './audio.js';
import type { AudioEvent, AudioPlan } from './audio.js';

export type PlayerContext = Pick<AudioContext,
  'currentTime' | 'state' | 'destination' | 'sampleRate' | 'resume' |
  'createOscillator' | 'createGain' | 'createStereoPanner' | 'createBuffer' | 'createBufferSource'>;
export type AudioContextFactory = () => PlayerContext;

export interface AudioPlayer {
  /** Resolves once playback has been scheduled. */
  play(): Promise<void>;
  /** Plays only the given zero-based table row. */
  playPoint(index: number): Promise<void>;
  stop(): void;
}

function makeCueBuffer(context: PlayerContext): AudioBuffer {
  const { duration, smoothing } = audioSettings.cue;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let seed = 42;
  let sample = 0;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 0x80000000 - 1;
    sample += (1 - smoothing) * (noise - sample);
    samples[i] = sample;
  }
  return buffer;
}

export function createPlayer(plan: AudioPlan, createContext: AudioContextFactory = () => new AudioContext()): AudioPlayer {
  let context: PlayerContext | undefined;
  let cueBuffer: AudioBuffer | undefined;
  let revision = 0;
  const active = new Map<AudioScheduledSourceNode, () => void>();

  function stop(): void {
    revision++;
    for (const [source, release] of active) {
      source.stop();
      release();
    }
  }

  function schedule(output: PlayerContext, event: AudioEvent, start: number): void {
    const at = start + event.at;
    const end = at + event.duration;
    const envelope = output.createGain();
    const panner = output.createStereoPanner();
    let source: AudioScheduledSourceNode;
    if (event.kind === 'tone') {
      const oscillator = output.createOscillator();
      oscillator.type = audioSettings.tone.waveform;
      oscillator.frequency.setValueAtTime(event.frequencyHz, at);
      source = oscillator;
    } else {
      const noise = output.createBufferSource();
      noise.buffer = cueBuffer ??= makeCueBuffer(output);
      source = noise;
    }
    const level = audioSettings[event.kind === 'tone' ? 'tone' : 'cue'].gain;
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

  async function playEvents(events: readonly AudioEvent[]): Promise<void> {
    if (!events.length) return;
    stop();
    const request = revision;
    try {
      const output = context ??= createContext();
      if (output.state !== 'running') await output.resume();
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
    playPoint: async index => {
      const event = audioForPoint(plan, index);
      if (event) await playEvents([event]);
    },
    stop,
  };
}
