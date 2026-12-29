#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  computePose,
  getStatusQuip,
  MASCOT_STATES,
  renderMascotSvg,
  STATE_METADATA,
  THEME_IDS,
  type MascotState,
  type RenderStyle,
  type ThemeId,
} from '@antigravity/mascot-core';
import { supportsColor } from './ansi.js';
import { renderCompactFrame } from './compactRenderer.js';
import { renderKinematicFrame } from './kinematicRenderer.js';
import { createMascotSpinner, renderMascotBanner } from './spinner.js';

function parseArgs(argv: string[]) {
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }
  return { command: positional[0] ?? 'banner', flags };
}

function validState(v: unknown, fallback: MascotState = 'idle'): MascotState {
  return typeof v === 'string' && (MASCOT_STATES as readonly string[]).includes(v)
    ? (v as MascotState)
    : fallback;
}

function validTheme(v: unknown, fallback: ThemeId = 'antigravity'): ThemeId {
  return typeof v === 'string' && (THEME_IDS as readonly string[]).includes(v)
    ? (v as ThemeId)
    : fallback;
}

function validStyle(v: unknown, fallback: RenderStyle = 'pixel'): RenderStyle {
  return v === 'pixel' || v === 'monolith' ? v : fallback;
}

function printHelp() {
  console.log(`
ag-mascot — Antigravity Zero-G Floating Monolith CLI

Commands:
  banner      Print Clawd-style welcome header
  preview     Render a deterministic single frame (compact or hd)
  demo        Interactive keyboard-driven animation showcase (TTY)
  spinner     Run a live animated CLI spinner demo
  export-svg  Export standalone SVG files for all 8 poses

Options:
  --state <idle|walk|pinwheel|zerog|thinking|working|celebrate|alert>
  --theme <accretion|doppler|antigravity|horizon|tars>
  --style <pixel|monolith>
  --mode  <compact|hd>
  --name  <callsign>        (default: LIFT)
  --humor <0-100>           (default: 75)
  --frame <number>          (default: 0)
  --out   <dir>             (default: ./exports)
  --no-color                Disable ANSI colors
`);
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  const useColor = supportsColor(Boolean(flags['no-color']));
  const state = validState(flags.state, 'idle');
  const theme = validTheme(flags.theme, 'antigravity');
  const name = typeof flags.name === 'string' ? flags.name : 'LIFT';
  const humor = Number(flags.humor ?? 75);

  if (command === 'help' || flags.help) {
    printHelp();
    return;
  }

  if (command === 'banner') {
    console.log(renderMascotBanner({ name, state, theme, humor, color: useColor }));
    return;
  }

  if (command === 'preview') {
    const mode = flags.mode === 'compact' ? 'compact' : 'hd';
    const frame = Number(flags.frame ?? 0);
    if (mode === 'compact') {
      const lines = renderCompactFrame(state, frame, { theme, color: useColor });
      console.log(lines.join('\n'));
    } else {
      const pose = computePose(state, frame * 0.12, { gravity: 55 });
      const lines = renderKinematicFrame(pose, { theme, color: useColor });
      console.log(lines.join('\n'));
    }
    console.log(`  [${name}] ${STATE_METADATA[state].label} (${mode.toUpperCase()} · ${theme}) — ${getStatusQuip(state, humor)}`);
    return;
  }

  if (command === 'spinner') {
    const duration = Math.max(400, Number(flags.duration ?? 2200));
    const text = typeof flags.text === 'string' ? flags.text : 'Synthesizing zero-G patch...';
    const sp = createMascotSpinner({ state: validState(flags.state, 'working'), name, theme, text, color: useColor });
    await new Promise((r) => setTimeout(r, duration));
    sp.succeed('All checks green — ready for liftoff.');
    return;
  }

  if (command === 'export-svg') {
    const outDir = typeof flags.out === 'string' ? flags.out : './exports';
    const style = validStyle(flags.style, 'pixel');
    mkdirSync(outDir, { recursive: true });
    // Pick expressive peak timestamps for each state
    const peakTimes: Record<MascotState, number> = {
      idle: 0.4,
      walk: 0.34,
      pinwheel: 0.25,
      zerog: 1.19,
      thinking: 0.7,
      working: 0.5,
      celebrate: 0.32,
      alert: 0.15,
    };
    for (const st of MASCOT_STATES) {
      const pose = computePose(st, peakTimes[st], { gravity: 55 });
      const svg = renderMascotSvg(pose, { name, theme, style, size: 256 });
      const file = join(outDir, `${name.toLowerCase()}_${st}_${theme}_${style}.svg`);
      writeFileSync(file, svg, 'utf8');
    }
    console.log(`Exported ${MASCOT_STATES.length} SVGs (${theme} · ${style}) to ${outDir}`);
    return;
  }

  if (command === 'demo') {
    let curState: MascotState = state;
    let curThemeIdx = THEME_IDS.indexOf(theme);
    let mode: 'hd' | 'compact' = flags.mode === 'compact' ? 'compact' : 'hd';
    let t = 0;

    const renderFrame = () => {
      const curTheme = THEME_IDS[curThemeIdx];
      const lines =
        mode === 'compact'
          ? renderCompactFrame(curState, Math.floor(t * 2), { theme: curTheme, color: useColor })
          : renderKinematicFrame(computePose(curState, t, { gravity: 55 }), { theme: curTheme, color: useColor });
      process.stdout.write('\x1b[2J\x1b[H');
      console.log(lines.join('\n'));
      console.log('');
      console.log(`  [${name}] State: ${STATE_METADATA[curState].label} | Mode: ${mode.toUpperCase()} | Theme: ${curTheme}`);
      console.log(`  “${getStatusQuip(curState, humor)}”`);
      console.log('  Controls: [1-8] State  [m] HD/Compact  [t] Theme  [q] Quit');
    };

    const timer = setInterval(() => {
      t += 0.09;
      renderFrame();
    }, 90);

    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (key: string) => {
        if (key === 'q' || key === '\u0003') {
          clearInterval(timer);
          process.stdin.setRawMode(false);
          process.exit(0);
        }
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < MASCOT_STATES.length) {
          curState = MASCOT_STATES[idx];
        } else if (key === 'm') {
          mode = mode === 'hd' ? 'compact' : 'hd';
        } else if (key === 't') {
          curThemeIdx = (curThemeIdx + 1) % THEME_IDS.length;
        }
      });
    } else {
      clearInterval(timer);
      renderFrame();
    }
    return;
  }

  printHelp();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
