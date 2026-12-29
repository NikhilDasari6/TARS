import { computeLedFrame } from './led.js';
import type { MascotPose, MascotState, PoseOptions, SlabTransform } from './types.js';

const BASE_SLAB_W = 24;
const BASE_SLAB_H = 112;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Shortest-path angle interpolation in degrees across +-180 wraparound. */
export function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return a + diff * t;
}

function makeSlab(
  id: 0 | 1 | 2 | 3,
  x: number,
  y: number,
  rotation = 0,
  pivot: [number, number] = [0.5, 0.5],
  scaleX = 1,
  scaleY = 1,
  fieldGlow = 0.65,
  width = BASE_SLAB_W,
  height = BASE_SLAB_H,
): SlabTransform {
  return { id, x, y, rotation, pivot, scaleX, scaleY, fieldGlow: clamp(fieldGlow, 0, 1), width, height };
}

/**
 * Pure deterministic kinematic solver producing 4-slab transforms and FX cues
 * for every signature TARS x Antigravity state.
 */
export function computePose(
  state: MascotState,
  time: number,
  options: PoseOptions = {},
): MascotPose {
  const gravity = clamp(options.gravity ?? 55, 0, 100);
  const gFactor = gravity / 100; // 0 = tight monolith, 1 = wide floating zero-G
  const px = clamp(options.pointer?.x ?? 0, -1, 1);
  const py = clamp(options.pointer?.y ?? 0, -1, 1);

  // Base horizontal offsets for S0, S1, S2, S3 (inner gap tight, outer magnetic gaps modulated by gravity)
  const outerGap = 4 + gFactor * 8;
  const innerGap = 1.5 + gFactor * 3;
  const baseXs: [number, number, number, number] = [
    -(BASE_SLAB_W * 1.5 + innerGap * 0.5 + outerGap),
    -(BASE_SLAB_W * 0.5 + innerGap * 0.5),
    BASE_SLAB_W * 0.5 + innerGap * 0.5,
    BASE_SLAB_W * 1.5 + innerGap * 0.5 + outerGap,
  ];

  let slabs: [SlabTransform, SlabTransform, SlabTransform, SlabTransform];
  let hoverElevation = 0.5;
  let pinwheelTrailAlpha = 0;
  let tetherAlpha = 0;
  let keyboardAlpha = 0;
  let sparkleAlpha = 0;

  switch (state) {
    case 'idle': {
      // Magnetic Drift: harmonic out-of-phase levitation + subtle tilt
      const amp = 2.8 + gFactor * 4.5;
      const globalFloat = Math.sin(time * 1.8) * amp;
      hoverElevation = 0.45 + 0.25 * (Math.sin(time * 1.8) * 0.5 + 0.5);

      slabs = ([0, 1, 2, 3] as const).map((i) => {
        const phase = i * 0.65;
        const bob = Math.sin(time * 2.1 + phase) * (1.8 + gFactor * 2.2) + globalFloat;
        const tilt = Math.sin(time * 1.4 + phase) * (1.2 + gFactor * 1.4);
        const glow = 0.55 + 0.25 * Math.sin(time * 2.4 + phase);
        return makeSlab(i, baseXs[i], bob, tilt, [0.5, 0.5], 1, 1, glow);
      }) as [SlabTransform, SlabTransform, SlabTransform, SlabTransform];
      break;
    }

    case 'walk': {
      // Iconic TARS articulated crutch-walk stride
      const omega = 4.6;
      const stride = Math.sin(time * omega);
      const lift = Math.abs(Math.sin(time * omega));
      const torsoY = -lift * 10 + 3;
      hoverElevation = 0.35 + lift * 0.45;

      // Outer slabs swing opposite from shoulder pivot [0.5, 0.16]
      const leftSwing = stride * 24;
      const rightSwing = -stride * 24;
      const leftLift = Math.max(0, stride) * -7;
      const rightLift = Math.max(0, -stride) * -7;

      slabs = [
        makeSlab(0, baseXs[0] - 2 + stride * 3, torsoY + leftLift, leftSwing, [0.5, 0.16], 1, 1, 0.72),
        makeSlab(1, baseXs[1], torsoY, -stride * 3.5, [0.5, 0.5], 1, 1, 0.65),
        makeSlab(2, baseXs[2], torsoY, -stride * 3.5, [0.5, 0.5], 1, 1, 0.65),
        makeSlab(3, baseXs[3] + 2 - stride * 3, torsoY + rightLift, rightSwing, [0.5, 0.16], 1, 1, 0.72),
      ];
      break;
    }

    case 'pinwheel': {
      // Iconic Interstellar Miller's Planet 4-slab spinning asterisk/wheel!
      const spinDeg = (time * 320) % 360;
      const hop = -Math.abs(Math.sin(time * 7.5)) * 10 - 4;
      const spokeRadius = 31 + gFactor * 6;
      hoverElevation = 0.65 + 0.25 * Math.abs(Math.sin(time * 7.5));
      pinwheelTrailAlpha = 0.85 + 0.15 * Math.sin(time * 12);

      // Arrange 4 slabs at 45°, 135°, 225°, 315° radial spokes around monolith center
      slabs = ([0, 1, 2, 3] as const).map((i) => {
        const angleDeg = spinDeg + i * 90 + 45;
        const rad = (angleDeg * Math.PI) / 180;
        const sx = Math.cos(rad) * spokeRadius;
        const sy = Math.sin(rad) * spokeRadius + hop;
        // Slab long axis aligns radially outward (angleDeg + 90)
        return makeSlab(
          i,
          sx,
          sy,
          angleDeg + 90,
          [0.5, 0.5],
          0.95,
          0.74,
          0.95,
          BASE_SLAB_W,
          BASE_SLAB_H,
        );
      }) as [SlabTransform, SlabTransform, SlabTransform, SlabTransform];
      break;
    }

    case 'zerog': {
      // Zero-G Hover & Reassemble: slabs periodically split into a floating constellation, then snap back!
      const cycle = (time * 0.42) % 1; // ~2.4s smooth cycle
      // Smooth split envelope: 0 -> expand -> hold -> snap back
      const splitWave = Math.pow(Math.sin(cycle * Math.PI), 1.35);
      const split = splitWave * (0.75 + gFactor * 0.55);
      const drift = Math.sin(time * 2.2) * 5;
      hoverElevation = 0.55 + split * 0.35;
      tetherAlpha = clamp(split * 1.15, 0, 1);

      slabs = [
        makeSlab(
          0,
          baseXs[0] - split * 26,
          drift - split * 22 + Math.sin(time * 2.8) * 4,
          -split * 24 + Math.sin(time * 1.9) * 6,
          [0.5, 0.5],
          1 - split * 0.08,
          0.92,
          0.85 + split * 0.15,
        ),
        makeSlab(
          1,
          baseXs[1] - split * 5,
          drift * 0.6 - split * 6,
          -split * 4,
          [0.5, 0.5],
          1,
          1,
          0.8 + split * 0.2,
        ),
        makeSlab(
          2,
          baseXs[2] + split * 5,
          drift * 0.6 + split * 5,
          split * 4,
          [0.5, 0.5],
          1,
          1,
          0.8 + split * 0.2,
        ),
        makeSlab(
          3,
          baseXs[3] + split * 26,
          drift + split * 20 + Math.cos(time * 2.6) * 4,
          split * 22 + Math.cos(time * 2.1) * 6,
          [0.5, 0.5],
          1 - split * 0.08,
          0.92,
          0.85 + split * 0.15,
        ),
      ];
      break;
    }

    case 'thinking': {
      // Slabs fan gently like compute fins with calm harmonic ripple
      const wave = Math.sin(time * 2.6);
      hoverElevation = 0.55 + 0.15 * wave;
      slabs = [
        makeSlab(0, baseXs[0] - 5, Math.sin(time * 3.0) * 4 - 2, -10 + wave * 2.5, [0.5, 0.65], 1, 1, 0.8),
        makeSlab(1, baseXs[1] - 1, Math.sin(time * 3.0 + 0.8) * 3 - 4, -2, [0.5, 0.5], 1, 1, 0.72),
        makeSlab(2, baseXs[2] + 1, Math.sin(time * 3.0 + 1.6) * 3 - 4, 2, [0.5, 0.5], 1, 1, 0.72),
        makeSlab(3, baseXs[3] + 5, Math.sin(time * 3.0 + 2.4) * 4 - 2, 10 - wave * 2.5, [0.5, 0.65], 1, 1, 0.8),
      ];
      break;
    }

    case 'working': {
      // Coding / Tool Run: outer slabs angle forward like agile typing arms over holographic keyboard
      const tapL = Math.sin(time * 16) * 3.5;
      const tapR = Math.cos(time * 16 + 0.6) * 3.5;
      const focusBob = Math.sin(time * 3.2) * 1.8;
      hoverElevation = 0.48 + 0.08 * Math.sin(time * 3.2);
      keyboardAlpha = 1;

      slabs = [
        makeSlab(0, baseXs[0] + 6, focusBob + 10 + tapL * 0.7, -28 + tapL, [0.5, 0.25], 0.96, 0.92, 0.85),
        makeSlab(1, baseXs[1], focusBob - 3, 0, [0.5, 0.5], 1, 1, 0.78),
        makeSlab(2, baseXs[2], focusBob - 3, 0, [0.5, 0.5], 1, 1, 0.78),
        makeSlab(3, baseXs[3] - 6, focusBob + 10 + tapR * 0.7, 28 - tapR, [0.5, 0.25], 0.96, 0.92, 0.85),
      ];
      break;
    }

    case 'celebrate': {
      // Joyful high zero-G bounce + outer slabs raised high in victory + sparkles!
      const hopPhase = Math.abs(Math.sin(time * 4.8));
      const hopY = -hopPhase * 22 - 4;
      const cheerAngle = 24 + hopPhase * 12;
      hoverElevation = 0.6 + hopPhase * 0.35;
      sparkleAlpha = 0.65 + 0.35 * Math.abs(Math.sin(time * 6.5));

      slabs = [
        makeSlab(0, baseXs[0] - 10, hopY - 12, -cheerAngle, [0.5, 0.8], 1, 0.95, 1),
        makeSlab(1, baseXs[1], hopY, -hopPhase * 2, [0.5, 0.5], 1, 1, 0.92),
        makeSlab(2, baseXs[2], hopY, hopPhase * 2, [0.5, 0.5], 1, 1, 0.92),
        makeSlab(3, baseXs[3] + 10, hopY - 12, cheerAngle, [0.5, 0.8], 1, 0.95, 1),
      ];
      break;
    }

    case 'alert': {
      // Defensive magnetic recoil jitter + flared outer slabs
      const jitterX = Math.sin(time * 42) * 3.2;
      const jitterY = Math.cos(time * 37) * 2.0;
      const flare = 12 + Math.abs(Math.sin(time * 12)) * 8;
      hoverElevation = 0.55;

      slabs = [
        makeSlab(0, baseXs[0] - 8 + jitterX, jitterY - 4, -flare, [0.5, 0.5], 1, 1, 1),
        makeSlab(1, baseXs[1] + jitterX * 0.7, jitterY, -2, [0.5, 0.5], 1, 1, 0.95),
        makeSlab(2, baseXs[2] + jitterX * 0.7, jitterY, 2, [0.5, 0.5], 1, 1, 0.95),
        makeSlab(3, baseXs[3] + 8 + jitterX, jitterY - 4, flare, [0.5, 0.5], 1, 1, 1),
      ];
      break;
    }
  }

  // Apply subtle interactive pointer magnetism when pointer is active (not interrupting pinwheel rotation center)
  if ((px !== 0 || py !== 0) && state !== 'pinwheel') {
    slabs = slabs.map((s) => {
      const outerBoost = s.id === 0 || s.id === 3 ? 1.35 : 0.75;
      return {
        ...s,
        x: s.x + px * 5.5 * outerBoost,
        y: s.y + py * 4.5 * outerBoost,
        rotation: s.rotation + px * 4.2 * outerBoost,
      };
    }) as [SlabTransform, SlabTransform, SlabTransform, SlabTransform];
  }

  return {
    state,
    time,
    slabs,
    hoverElevation: clamp(hoverElevation, 0, 1),
    pinwheelTrailAlpha: clamp(pinwheelTrailAlpha, 0, 1),
    tetherAlpha: clamp(tetherAlpha, 0, 1),
    keyboardAlpha: clamp(keyboardAlpha, 0, 1),
    sparkleAlpha: clamp(sparkleAlpha, 0, 1),
    led: computeLedFrame(state, time),
  };
}

/**
 * Smoothly blends between two MascotPoses (using shortest-angle interpolation)
 * so transitions between walking, pinwheel sprint, and zero-G never snap.
 */
export function interpolatePose(from: MascotPose, to: MascotPose, alpha: number): MascotPose {
  const t = clamp(alpha, 0, 1);
  if (t <= 0) return from;
  if (t >= 1) return to;

  const slabs = ([0, 1, 2, 3] as const).map((i) => {
    const a = from.slabs[i];
    const b = to.slabs[i];
    return {
      id: i,
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      rotation: lerpAngle(a.rotation, b.rotation, t),
      pivot: [lerp(a.pivot[0], b.pivot[0], t), lerp(a.pivot[1], b.pivot[1], t)] as [number, number],
      scaleX: lerp(a.scaleX, b.scaleX, t),
      scaleY: lerp(a.scaleY, b.scaleY, t),
      fieldGlow: lerp(a.fieldGlow, b.fieldGlow, t),
      width: lerp(a.width, b.width, t),
      height: lerp(a.height, b.height, t),
    };
  }) as [SlabTransform, SlabTransform, SlabTransform, SlabTransform];

  return {
    state: to.state,
    time: to.time,
    slabs,
    hoverElevation: lerp(from.hoverElevation, to.hoverElevation, t),
    pinwheelTrailAlpha: lerp(from.pinwheelTrailAlpha, to.pinwheelTrailAlpha, t),
    tetherAlpha: lerp(from.tetherAlpha, to.tetherAlpha, t),
    keyboardAlpha: lerp(from.keyboardAlpha, to.keyboardAlpha, t),
    sparkleAlpha: lerp(from.sparkleAlpha, to.sparkleAlpha, t),
    led: t > 0.35 ? to.led : from.led,
  };
}
