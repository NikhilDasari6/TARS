export type Rgb = [number, number, number];

export interface StyledCell {
  ch: string;
  fg?: string;
  bg?: string;
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function fgAnsi(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `\x1b[38;2;${r};${g};${b}m`;
}

export function bgAnsi(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `\x1b[48;2;${r};${g};${b}m`;
}

export const RESET = '\x1b[0m';
export const BOLD = '\x1b[1m';
export const DIM = '\x1b[2m';

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

export function stripAnsi(str: string): string {
  return str.replace(ANSI_REGEX, '');
}

export function supportsColor(noColorOverride?: boolean): boolean {
  if (noColorOverride) return false;
  if (typeof process === 'undefined') return true;
  if (process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== '') return false;
  if (process.env.TERM === 'dumb') return false;
  return true;
}

export function cellsToAnsiLines(rows: StyledCell[][], useColor = true): string[] {
  return rows.map((row) => {
    if (!useColor) {
      return row.map((c) => c.ch).join('');
    }
    let out = '';
    let lastFg: string | undefined;
    let lastBg: string | undefined;
    for (const cell of row) {
      const needReset = (lastFg && !cell.fg) || (lastBg && !cell.bg);
      if (needReset) {
        out += RESET;
        lastFg = undefined;
        lastBg = undefined;
      }
      if (cell.fg && cell.fg !== lastFg) {
        out += fgAnsi(cell.fg);
        lastFg = cell.fg;
      }
      if (cell.bg && cell.bg !== lastBg) {
        out += bgAnsi(cell.bg);
        lastBg = cell.bg;
      }
      out += cell.ch;
    }
    if (lastFg || lastBg) out += RESET;
    return out;
  });
}
