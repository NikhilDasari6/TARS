import {
  computePose,
  getStatusQuip,
  getTheme,
  STATE_METADATA,
  type MascotState,
  type ThemeId,
} from '@antigravity/mascot-core';
import { BOLD, DIM, fgAnsi, RESET, supportsColor } from './ansi.js';
import { renderCompactFrame } from './compactRenderer.js';

export interface BannerOptions {
  name?: string;
  state?: MascotState;
  theme?: ThemeId;
  humor?: number;
  version?: string;
  color?: boolean;
}

/**
 * Renders a Clawd-style CLI welcome banner with the compact monolith mascot
 * side-by-side with callsign, status telemetry, and TARS humor quip.
 */
export function renderMascotBanner(options: BannerOptions = {}): string {
  const name = (options.name ?? 'LIFT').toUpperCase();
  const state = options.state ?? 'idle';
  const themeId = options.theme ?? 'antigravity';
  const humor = options.humor ?? 75;
  const version = options.version ?? 'v1.0.0';
  const useColor = options.color ?? supportsColor();
  const theme = getTheme(themeId);

  const sprite = renderCompactFrame(state, 0, { theme: themeId, color: useColor });
  const quip = getStatusQuip(state, humor);
  const meta = STATE_METADATA[state];

  const cAccent = useColor ? fgAnsi(theme.ledPrimary) : '';
  const cSeam = useColor ? fgAnsi(theme.seamRight) : '';
  const cBold = useColor ? BOLD : '';
  const cDim = useColor ? DIM : '';
  const cRst = useColor ? RESET : '';

  const infoLines = [
    '',
    `${cBold}${cAccent}ANTIGRAVITY${cRst}  ${cDim}${name} ${version}${cRst}`,
    `${cSeam}Zero-G Floating Monolith${cRst} ${cDim}· Theme: ${theme.label}${cRst}`,
    `${cDim}Mode:${cRst} ${meta.label}   ${cDim}Humor:${cRst} ${humor}%   ${cDim}Gravity:${cRst} 0.0g`,
    `${cAccent}“${quip}”${cRst}`,
    `${cDim}Keys: [1-8] animations · [m] HD/Compact · [t] theme${cRst}`,
    '',
  ];

  const lines = sprite.map((sLine, i) => `  ${sLine}   ${infoLines[i] ?? ''}`);
  const rule = `${cDim}${'─'.repeat(76)}${cRst}`;
  return [rule, ...lines, rule].join('\n');
}

export interface SpinnerHandle {
  updateText: (text: string) => void;
  setState: (state: MascotState) => void;
  succeed: (text?: string) => void;
  fail: (text?: string) => void;
  stop: () => void;
}

export interface SpinnerOptions {
  text?: string;
  state?: MascotState;
  name?: string;
  theme?: ThemeId;
  color?: boolean;
  stream?: NodeJS.WriteStream;
}

const BRAILLE_SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

/**
 * Lightweight Clawd-style live terminal spinner displaying the monolith
 * alongside an animated status line.
 */
export function createMascotSpinner(options: SpinnerOptions = {}): SpinnerHandle {
  const stream = options.stream ?? process.stdout;
  const name = (options.name ?? 'LIFT').toUpperCase();
  const themeId = options.theme ?? 'antigravity';
  const useColor = options.color ?? supportsColor();
  const theme = getTheme(themeId);

  let text = options.text ?? 'Working in zero gravity...';
  let state: MascotState = options.state ?? 'working';
  let tick = 0;
  let stopped = false;

  const isTTY = Boolean(stream.isTTY);
  const cAccent = useColor ? fgAnsi(theme.ledPrimary) : '';
  const cDim = useColor ? DIM : '';
  const cRst = useColor ? RESET : '';

  const draw = () => {
    const glyph = BRAILLE_SPIN[tick % BRAILLE_SPIN.length];
    const pose = computePose(state, tick * 0.14);
    const bar = pose.slabs.map((s) => (s.fieldGlow > 0.75 ? '┃' : '│')).join(' ');
    const line = `${cAccent}${glyph} [${name} ${bar}]${cRst} ${text} ${cDim}(${STATE_METADATA[state].shortLabel})${cRst}`;
    if (isTTY) {
      stream.write(`\r\x1b[2K${line}`);
    } else if (tick === 0) {
      stream.write(`${line}\n`);
    }
    tick++;
  };

  draw();
  const timer = setInterval(draw, 110);

  const finish = (finalState: MascotState, finalText?: string) => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    state = finalState;
    if (finalText) text = finalText;
    const icon = finalState === 'celebrate' ? '✔' : finalState === 'alert' ? '✖' : '●';
    const col =
      useColor
        ? fgAnsi(finalState === 'celebrate' ? theme.ledSuccess : finalState === 'alert' ? theme.ledAlert : theme.ledPrimary)
        : '';
    if (isTTY) {
      stream.write(`\r\x1b[2K${col}${icon} [${name}]${cRst} ${text}\n`);
    } else {
      stream.write(`${col}${icon} [${name}]${cRst} ${text}\n`);
    }
  };

  return {
    updateText: (next) => {
      text = next;
    },
    setState: (next) => {
      state = next;
    },
    succeed: (msg) => finish('celebrate', msg),
    fail: (msg) => finish('alert', msg),
    stop: () => finish('idle'),
  };
}
