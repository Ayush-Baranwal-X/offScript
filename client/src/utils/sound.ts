let audioCtx: AudioContext | null = null;
let muted = false;

export function setSoundMuted(value: boolean): void {
  muted = value;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export const soundFx = {
  cardFlip(): void {
    playTone(392, 0.09, 'triangle', 0.06, 0);
    playTone(523.25, 0.11, 'triangle', 0.05, 0.05);
  },
  orderReveal(): void {
    playTone(440, 0.14, 'sine', 0.07, 0);
    playTone(554.37, 0.14, 'sine', 0.07, 0.08);
    playTone(659.25, 0.24, 'sine', 0.08, 0.16);
  },
  yourTurn(): void {
    playTone(587.33, 0.12, 'triangle', 0.08, 0);
    playTone(783.99, 0.2, 'triangle', 0.08, 0.09);
  },
  tick(): void {
    playTone(660, 0.05, 'sine', 0.035, 0);
  },
  win(): void {
    playTone(523.25, 0.15, 'triangle', 0.08, 0);
    playTone(659.25, 0.15, 'triangle', 0.08, 0.1);
    playTone(783.99, 0.15, 'triangle', 0.08, 0.2);
    playTone(1046.5, 0.35, 'triangle', 0.09, 0.3);
  },
};
