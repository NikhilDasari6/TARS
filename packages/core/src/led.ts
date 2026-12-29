import type { LedFrame, MascotState } from './types.js';

const W = 16;
const H = 5;

function blank(): number[] {
  return new Array<number>(W * H).fill(0);
}

function setPx(buf: number[], x: number, y: number, val = 1): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix >= 0 && ix < W && iy >= 0 && iy < H) {
    buf[iy * W + ix] = Math.max(buf[iy * W + ix], Math.max(0, Math.min(1, val)));
  }
}

function fillRect(buf: number[], x: number, y: number, w: number, h: number, val = 1): void {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      setPx(buf, x + dx, y + dy, val);
    }
  }
}

/**
 * Generates an expressive 16x5 LED dot-matrix visor frame synchronized with state and time.
 */
export function computeLedFrame(state: MascotState, time: number): LedFrame {
  const pixels = blank();
  let tone: LedFrame['tone'] = 'default';

  switch (state) {
    case 'idle': {
      // Friendly blinking eyes + tiny calm mouth/status bar
      const blinkCycle = time % 4.4;
      const isBlinking = blinkCycle > 4.18 && blinkCycle < 4.34;
      const eyeShift = Math.round(Math.sin(time * 0.7) * 0.6);

      if (isBlinking) {
        fillRect(pixels, 3 + eyeShift, 2, 3, 1, 0.9);
        fillRect(pixels, 10 + eyeShift, 2, 3, 1, 0.9);
      } else {
        fillRect(pixels, 3 + eyeShift, 1, 3, 2, 1);
        fillRect(pixels, 10 + eyeShift, 1, 3, 2, 1);
      }
      // Subtle friendly smile/status bar
      fillRect(pixels, 6, 4, 4, 1, 0.8);
      break;
    }

    case 'walk': {
      // Focused eyes subtly tracking step cadence
      const step = Math.sin(time * 5.2);
      const shift = step > 0.35 ? 1 : step < -0.35 ? -1 : 0;
      fillRect(pixels, 3 + shift, 1, 3, 2, 1);
      fillRect(pixels, 10 + shift, 1, 3, 2, 1);
      // Cadence bar at bottom
      const barX = 5 + Math.round(((step + 1) / 2) * 3);
      fillRect(pixels, barX, 4, 3, 1, 0.9);
      break;
    }

    case 'pinwheel': {
      // High-speed rotating chevron / radar telemetry sweep
      const head = Math.floor(time * 20) % W;
      for (let i = 0; i < 6; i++) {
        const col = (head - i + W) % W;
        const intensity = 1 - i * 0.16;
        setPx(pixels, col, 2, intensity);
        setPx(pixels, (col - 1 + W) % W, 1, intensity * 0.7);
        setPx(pixels, (col - 1 + W) % W, 3, intensity * 0.7);
      }
      break;
    }

    case 'zerog': {
      // Wide curious eyes + cute surprised 'o' mouth when slabs detach into zero-G
      const pulse = 0.75 + 0.25 * Math.sin(time * 4.5);
      fillRect(pixels, 3, 1, 2, 2, 1);
      fillRect(pixels, 11, 1, 2, 2, 1);
      // Cute 'o' mouth
      setPx(pixels, 7, 3, pulse);
      setPx(pixels, 8, 3, pulse);
      setPx(pixels, 7, 4, pulse);
      setPx(pixels, 8, 4, pulse);
      // Corner telemetry sparks
      setPx(pixels, 0, 0, pulse * 0.5);
      setPx(pixels, 15, 0, pulse * 0.5);
      setPx(pixels, 0, 4, pulse * 0.5);
      setPx(pixels, 15, 4, pulse * 0.5);
      break;
    }

    case 'thinking': {
      // Smooth neural Knight-Rider scanner sweep across visor
      const pos = ((Math.sin(time * 3.4) + 1) / 2) * (W - 4);
      for (let x = 0; x < W; x++) {
        const dist = Math.abs(x - (pos + 1.5));
        if (dist < 4.2) {
          const v = Math.max(0, 1 - dist / 4.2);
          setPx(pixels, x, 2, v);
          setPx(pixels, x, 1, v * 0.55);
          setPx(pixels, x, 3, v * 0.55);
        }
      }
      // Faint corner thinking pips
      const pip = Math.floor(time * 4) % 3;
      setPx(pixels, 6 + pip * 2, 4, 0.85);
      break;
    }

    case 'working': {
      // Scrolling code lines + focused tiny eyes
      const tick = Math.floor(time * 8);
      // Code stream bars in upper/mid rows
      const lengths = [6, 9, 5, 11, 7];
      for (let row = 0; row < 3; row++) {
        const len = lengths[(row + tick) % lengths.length];
        const indent = ((row + tick) % 3) + 1;
        for (let c = 0; c < len; c++) {
          if ((c + tick + row) % 4 !== 0) {
            setPx(pixels, indent + c, row, row === 1 ? 0.95 : 0.65);
          }
        }
      }
      // Focused eyes at bottom row
      fillRect(pixels, 4, 3, 2, 2, 1);
      fillRect(pixels, 10, 3, 2, 2, 1);
      break;
    }

    case 'celebrate': {
      tone = 'success';
      // Happy arched '^ ^' eyes + wide joyful smile
      setPx(pixels, 2, 2, 1);
      setPx(pixels, 3, 1, 1);
      setPx(pixels, 4, 1, 1);
      setPx(pixels, 5, 2, 1);

      setPx(pixels, 10, 2, 1);
      setPx(pixels, 11, 1, 1);
      setPx(pixels, 12, 1, 1);
      setPx(pixels, 13, 2, 1);

      // Happy smile
      setPx(pixels, 6, 3, 0.9);
      fillRect(pixels, 7, 4, 2, 1, 1);
      setPx(pixels, 9, 3, 0.9);
      break;
    }

    case 'alert': {
      tone = 'alert';
      const flash = Math.sin(time * 14) > -0.2 ? 1 : 0.3;
      // Dual '!' exclamation glyphs
      fillRect(pixels, 4, 0, 2, 3, flash);
      fillRect(pixels, 4, 4, 2, 1, flash);

      fillRect(pixels, 10, 0, 2, 3, flash);
      fillRect(pixels, 10, 4, 2, 1, flash);

      // Warning border ticks
      setPx(pixels, 1, 2, flash * 0.7);
      setPx(pixels, 14, 2, flash * 0.7);
      break;
    }
  }

  return { width: 16, height: 5, pixels, tone };
}
