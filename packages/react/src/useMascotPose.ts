import { useEffect, useRef, useState } from 'react';
import {
  computePose,
  interpolatePose,
  type MascotPose,
  type MascotState,
  type PointerOffset,
} from '@antigravity/mascot-core';

export interface UseMascotPoseOptions {
  state?: MascotState;
  gravity?: number;
  speed?: number;
  paused?: boolean;
  /** Deterministic time override (in seconds) when paused or scrubbing */
  time?: number;
  pointer?: PointerOffset;
  reducedMotion?: boolean;
}

/**
 * Drives a 60fps kinematic animation loop with smooth shortest-angle transitions
 * whenever the mascot switches between states.
 */
export function useMascotPose(options: UseMascotPoseOptions = {}): MascotPose {
  const {
    state = 'idle',
    gravity = 55,
    speed = 1,
    paused = false,
    time,
    pointer,
    reducedMotion = false,
  } = options;

  const [pose, setPose] = useState<MascotPose>(() =>
    computePose(state, time ?? 0, { gravity, pointer }),
  );

  const poseRef = useRef<MascotPose>(pose);
  const clockRef = useRef<number>(time ?? 0);
  const lastFrameRef = useRef<number | null>(null);
  const latestRef = useRef({ state, gravity, speed, paused, time, pointer, reducedMotion });
  latestRef.current = { state, gravity, speed, paused, time, pointer, reducedMotion };

  // When paused or reducedMotion with explicit time, snap cleanly
  useEffect(() => {
    if (paused || reducedMotion) {
      const targetTime = time ?? clockRef.current;
      clockRef.current = targetTime;
      const next = computePose(state, targetTime, { gravity, pointer });
      poseRef.current = next;
      setPose(next);
    }
  }, [state, gravity, paused, time, pointer?.x, pointer?.y, reducedMotion]);

  useEffect(() => {
    if (paused || reducedMotion) return;
    let rafId = 0;
    lastFrameRef.current = null;

    const tick = (now: number) => {
      const dt =
        lastFrameRef.current === null
          ? 0.016
          : Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const cur = latestRef.current;
      clockRef.current += dt * cur.speed;

      const target = computePose(cur.state, clockRef.current, {
        gravity: cur.gravity,
        pointer: cur.pointer,
      });

      // Exponential smoothing alpha (~10 rad/s) so state switches glide smoothly
      const blend = 1 - Math.exp(-dt * 10.5);
      const next = interpolatePose(poseRef.current, target, blend);
      poseRef.current = next;
      setPose(next);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, reducedMotion]);

  return pose;
}
