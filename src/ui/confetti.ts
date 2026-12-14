/**
 * Full-page confetti burst and audio fanfare for celebrations — ported from
 * learn-sql / learn-dvc (suite-wide celebration pattern). Dependency-free:
 * canvas confetti + a synthesized brass "ta-da" fanfare (WebAudio), both
 * silently skipped when unavailable (the confetti also honours
 * prefers-reduced-motion).
 */

export interface ConfettiHandle {
  stop: () => void;
}

const COLORS = ['#f5a524', '#3ddc97', '#5b8def', '#ff6b6b', '#c084fc', '#38bdf8', '#e8eef4'];

interface Piece {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  shape: 'rect' | 'tri' | 'ribbon';
}

export function launchConfetti(durationMs = 4500): ConfettiHandle | null {
  if (typeof document === 'undefined') return null;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (reduce) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  document.body.appendChild(canvas);

  const pieces: Piece[] = [];
  const spawn = (count: number, fromSides = false) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < count; i += 1) {
      const shape = (Math.random() < 0.35 ? 'ribbon' : Math.random() < 0.5 ? 'tri' : 'rect') as Piece['shape'];
      pieces.push({
        x: fromSides ? (Math.random() < 0.5 ? -20 : w + 20) : w * 0.2 + Math.random() * w * 0.6,
        y: fromSides ? h * 0.35 + Math.random() * h * 0.3 : -20 - Math.random() * h * 0.35,
        w: 6 + Math.random() * 8,
        h: 8 + Math.random() * 10,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
        vx: fromSides ? (Math.random() < 0.5 ? 2.4 : -2.4) + (Math.random() - 0.5) : (Math.random() - 0.5) * 2.4,
        vy: 2 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        shape,
      });
    }
  };

  spawn(70);
  spawn(40, true);

  const started = performance.now();
  let raf = 0;
  let rainTimer: number | undefined;
  rainTimer = window.setInterval(() => {
    if (performance.now() - started > durationMs - 1200) {
      window.clearInterval(rainTimer);
      rainTimer = undefined;
      return;
    }
    spawn(16);
  }, 300);

  const frame = (now: number) => {
    const t = now - started;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const p of pieces) {
      p.vy += 0.035;
      p.vx *= 0.995;
      p.x += p.vx + Math.sin((now + p.y) / 400) * 0.4;
      p.y += p.vy;
      p.rot += p.vr;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = t > durationMs - 600 ? Math.max(0, (durationMs - t) / 600) : 1;
      if (p.shape === 'tri') {
        ctx.beginPath();
        ctx.moveTo(0, -p.h / 2);
        ctx.lineTo(p.w / 2, p.h / 2);
        ctx.lineTo(-p.w / 2, p.h / 2);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.w / 2, -p.h / 6, p.w, p.h / 3);
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
      if (p.y > h + 40) {
        p.y = -20;
        p.x = Math.random() * window.innerWidth;
        p.vy = 2 + Math.random() * 2;
      }
    }

    if (t < durationMs) {
      raf = requestAnimationFrame(frame);
    } else {
      stop();
    }
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    if (rainTimer !== undefined) window.clearInterval(rainTimer);
    window.removeEventListener('resize', resize);
    canvas.remove();
  };

  raf = requestAnimationFrame(frame);
  window.setTimeout(stop, durationMs + 400);
  return { stop };
}

/**
 * Victory fanfare: a synthesized brass "ta-da!" — a short pickup note, then a
 * long, bright major chord with a little vibrato. Pure WebAudio (sawtooth
 * voices through an opening low-pass filter), no audio files.
 */
export function playFanfare(): void {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    const brass = (freq: number, start: number, dur: number, vol: number, vibrato: boolean): void => {
      const t0 = ctx.currentTime + start;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 3;
      filter.frequency.setValueAtTime(700, t0);
      filter.frequency.exponentialRampToValueAtTime(3400, t0 + 0.07);
      filter.frequency.exponentialRampToValueAtTime(2000, t0 + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.035);
      gain.gain.setValueAtTime(vol, t0 + dur * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      filter.connect(gain);
      gain.connect(master);

      for (const detune of [-6, 6]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        if (vibrato) {
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.frequency.value = 5.5;
          lfoGain.gain.setValueAtTime(0, t0);
          lfoGain.gain.linearRampToValueAtTime(14, t0 + 0.5);
          lfo.connect(lfoGain);
          lfoGain.connect(osc.detune);
          lfo.start(t0);
          lfo.stop(t0 + dur + 0.05);
        }
        osc.connect(filter);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      }
    };

    // "Ta" — quick pickup (G4 + C5).
    brass(392.0, 0, 0.14, 0.1, false);
    brass(523.25, 0, 0.14, 0.08, false);
    // "Daaa!" — long C-major chord (C5 E5 G5 C6).
    const daStart = 0.2;
    const daLen = 1.25;
    brass(523.25, daStart, daLen, 0.09, true);
    brass(659.25, daStart, daLen, 0.08, true);
    brass(783.99, daStart, daLen, 0.08, true);
    brass(1046.5, daStart, daLen, 0.06, true);

    window.setTimeout(() => void ctx.close().catch(() => undefined), 2200);
  } catch {
    // AudioContext unavailable or blocked — the fanfare is optional, so stay silent.
  }
}
