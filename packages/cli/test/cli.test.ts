import { describe, expect, it } from 'vitest';
import { computePose, MASCOT_STATES } from '@antigravity/mascot-core';
import {
  renderCompactFrame,
  renderKinematicFrame,
  renderMascotBanner,
  stripAnsi,
} from '../src/index.js';

describe('@antigravity/mascot-cli', () => {
  it('renders consistent 20x7 Clawd compact frames for all 8 states', () => {
    for (const state of MASCOT_STATES) {
      const colored = renderCompactFrame(state, 0, { theme: 'accretion', color: true });
      const plain = renderCompactFrame(state, 0, { theme: 'accretion', color: false });
      expect(colored).toHaveLength(7);
      expect(plain).toHaveLength(7);
      for (const line of plain) {
        expect(line).not.toContain('\x1b[');
        expect(line.length).toBe(20);
      }
      for (const line of colored) {
        expect(stripAnsi(line).length).toBe(20);
      }
    }
  });

  it('renders consistent HD kinematic half-block frames across states and strips ANSI cleanly', () => {
    for (const state of MASCOT_STATES) {
      const pose = computePose(state, 0.8);
      const colored = renderKinematicFrame(pose, { theme: 'doppler', color: true, cols: 34, rows: 17 });
      const plain = renderKinematicFrame(pose, { theme: 'doppler', color: false, cols: 34, rows: 17 });
      expect(colored).toHaveLength(17);
      expect(plain).toHaveLength(17);
      for (const line of plain) {
        expect(line).not.toContain('\x1b[');
        expect(line.length).toBe(34);
      }
      expect(colored.some((l) => l.includes('\x1b[38;2;'))).toBe(true);
    }
  });

  it('renders a Clawd-style welcome banner with callsign and TARS quip', () => {
    const banner = renderMascotBanner({ name: 'LIFT', state: 'pinwheel', humor: 90, color: false });
    expect(banner).toContain('ANTIGRAVITY');
    expect(banner).toContain('LIFT');
    expect(banner).toContain('Pinwheel Sprint');
    expect(banner).not.toContain('\x1b[');
  });
});
