import { describe, expect, it } from 'vitest';
import {
  MASCOT_STATES,
  THEME_IDS,
  computePose,
  getStatusQuip,
  interpolatePose,
  lerpAngle,
  renderMascotSvg,
} from '../src/index.js';

describe('@antigravity/mascot-core', () => {
  it('computes finite valid slab transforms across all states and timestamps', () => {
    for (const state of MASCOT_STATES) {
      for (const t of [0, 0.25, 1.1, 3.7, 9.5]) {
        const pose = computePose(state, t, { gravity: 60 });
        expect(pose.slabs).toHaveLength(4);
        expect(pose.led.pixels).toHaveLength(80);
        for (const s of pose.slabs) {
          expect(Number.isFinite(s.x)).toBe(true);
          expect(Number.isFinite(s.y)).toBe(true);
          expect(Number.isFinite(s.rotation)).toBe(true);
          expect(s.fieldGlow).toBeGreaterThanOrEqual(0);
          expect(s.fieldGlow).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('rotates all 4 slabs radially during pinwheel sprint', () => {
    const p1 = computePose('pinwheel', 0.1);
    const p2 = computePose('pinwheel', 0.4);
    expect(p1.pinwheelTrailAlpha).toBeGreaterThan(0.5);
    // 4 slabs should be spaced 90 degrees apart
    const diff01 = Math.abs(((p1.slabs[1].rotation - p1.slabs[0].rotation) % 360 + 360) % 360);
    expect(diff01).toBeCloseTo(90, 2);
    // Continuous rotation over time
    expect(p2.slabs[0].rotation).not.toBeCloseTo(p1.slabs[0].rotation, 1);
  });

  it('expands slab separation during zero-G split peak and activates tethers', () => {
    const rest = computePose('idle', 0, { gravity: 50 });
    const restSpan = rest.slabs[3].x - rest.slabs[0].x;
    // Peak of sin((t*0.42)%1 * PI) occurs around t ≈ 1.19s
    const peak = computePose('zerog', 1.19, { gravity: 50 });
    const peakSpan = peak.slabs[3].x - peak.slabs[0].x;
    expect(peakSpan).toBeGreaterThan(restSpan + 25);
    expect(peak.tetherAlpha).toBeGreaterThan(0.5);
  });

  it('alternates outer slabs symmetrically during articulated walk', () => {
    const p = computePose('walk', 0.34); // sin(0.34 * 4.6) ≈ 1
    expect(p.slabs[0].rotation).toBeGreaterThan(10);
    expect(p.slabs[3].rotation).toBeLessThan(-10);
    expect(p.slabs[0].rotation).toBeCloseTo(-p.slabs[3].rotation, 3);
  });

  it('interpolates angles cleanly across the +-180 degree wraparound', () => {
    expect(lerpAngle(170, -170, 0.5)).toBeCloseTo(180, 4);
    expect(lerpAngle(-175, 175, 0.5)).toBeCloseTo(-180, 4);
    const a = computePose('idle', 0);
    const b = computePose('celebrate', 0.3);
    const mid = interpolatePose(a, b, 0.5);
    expect(mid.slabs[0].y).toBeCloseTo((a.slabs[0].y + b.slabs[0].y) / 2, 3);
  });

  it('renders well-formed SVG for both pixel and monolith styles across all themes', () => {
    for (const theme of THEME_IDS) {
      for (const style of ['pixel', 'monolith'] as const) {
        const pose = computePose('idle', 0.5);
        const svg = renderMascotSvg(pose, { name: 'LIFT', theme, style, size: 256 });
        expect(svg).toContain('<svg ');
        expect(svg).toContain('</svg>');
        expect(svg).toContain('viewBox="0 0 240 240"');
        if (style === 'pixel') {
          expect(svg).toContain('shape-rendering="crispEdges"');
        } else {
          expect(svg).toContain('LIFT');
        }
      }
    }
  });

  it('modulates TARS status quips by humor setting', () => {
    const dry = getStatusQuip('pinwheel', 10);
    const witty = getStatusQuip('pinwheel', 90);
    expect(dry).not.toBe(witty);
    expect(witty.toLowerCase()).toContain('necessary');
  });
});
