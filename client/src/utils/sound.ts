let audioCtx: AudioContext | null = null;
let muted = false;
let unlocked = false;

export function setSoundMuted(value: boolean): void {
  muted = value;
}

function createOrGetCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  return audioCtx;
}

export function unlockAudio(): void {
  const ctx = createOrGetCtx();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  if (!unlocked) {
    try {
      // Play a silent 1-sample buffer inside user gesture to unlock mobile iOS/Android audio
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      unlocked = true;
    } catch {
      // ignore
    }
  }
}

export function initAudioGestureUnlock(): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    unlockAudio();
  };
  window.addEventListener('pointerdown', handler, { passive: true });
  window.addEventListener('touchstart', handler, { passive: true });
  window.addEventListener('keydown', handler, { passive: true });
  return () => {
    window.removeEventListener('pointerdown', handler);
    window.removeEventListener('touchstart', handler);
    window.removeEventListener('keydown', handler);
  };
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.18,
  delaySec = 0
): void {
  if (muted) return;
  const ctx = createOrGetCtx();
  if (!ctx) return;

  const schedule = () => {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + durationSec + 0.03);
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(schedule).catch(() => {});
  } else {
    schedule();
  }
}

export const soundFx = {
  unmutePing(): void {
    unlockAudio();
    playTone(587.33, 0.1, 'triangle', 0.16, 0);
    playTone(880, 0.15, 'triangle', 0.16, 0.07);
  },
  cardFlip(): void {
    unlockAudio();
    playTone(440, 0.09, 'triangle', 0.16, 0);
    playTone(587.33, 0.12, 'triangle', 0.14, 0.05);
  },
  tap(): void {
    unlockAudio();
    playTone(523.25, 0.07, 'sine', 0.12, 0);
  },
  orderReveal(): void {
    playTone(440, 0.14, 'triangle', 0.16, 0);
    playTone(554.37, 0.14, 'triangle', 0.16, 0.08);
    playTone(659.25, 0.25, 'triangle', 0.18, 0.16);
  },
  yourTurn(): void {
    playTone(587.33, 0.12, 'triangle', 0.18, 0);
    playTone(880, 0.22, 'triangle', 0.18, 0.09);
  },
  tick(): void {
    playTone(740, 0.06, 'sine', 0.12, 0);
  },
  win(): void {
    playTone(523.25, 0.15, 'triangle', 0.18, 0);
    playTone(659.25, 0.15, 'triangle', 0.18, 0.1);
    playTone(783.99, 0.15, 'triangle', 0.18, 0.2);
    playTone(1046.5, 0.35, 'triangle', 0.2, 0.3);
  },
};
