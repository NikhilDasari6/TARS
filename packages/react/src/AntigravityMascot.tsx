import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  renderMascotSvg,
  type MascotPose,
  type MascotState,
  type PointerOffset,
  type RenderStyle,
  type ThemeId,
} from '@antigravity/mascot-core';
import { useMascotPose } from './useMascotPose.js';

export interface AntigravityMascotProps {
  state?: MascotState;
  style?: RenderStyle;
  theme?: ThemeId;
  name?: string;
  size?: number;
  gravity?: number;
  speed?: number;
  paused?: boolean;
  time?: number;
  interactive?: boolean;
  reducedMotion?: boolean;
  showCallsign?: boolean;
  className?: string;
  onPoseFrame?: (pose: MascotPose) => void;
  onClick?: () => void;
}

/**
 * Interactive 60fps SVG component rendering the Zero-G Floating Monolith mascot
 * in either Chunky 8-Bit (Clawd-style) or Hi-Bit Monolith mode.
 */
export const AntigravityMascot: React.FC<AntigravityMascotProps> = ({
  state = 'idle',
  style = 'pixel',
  theme = 'antigravity',
  name = 'LIFT',
  size = 240,
  gravity = 55,
  speed = 1,
  paused = false,
  time,
  interactive = true,
  reducedMotion: reducedMotionProp,
  showCallsign,
  className,
  onPoseFrame,
  onClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pointer, setPointer] = useState<PointerOffset>({ x: 0, y: 0 });
  const [burstState, setBurstState] = useState<MascotState | null>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const effectiveState = burstState ?? state;
  const reducedMotion = reducedMotionProp ?? prefersReduced;

  const pose = useMascotPose({
    state: effectiveState,
    gravity,
    speed,
    paused,
    time,
    pointer: interactive ? pointer : undefined,
    reducedMotion,
  });

  useEffect(() => {
    onPoseFrame?.(pose);
  }, [pose, onPoseFrame]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      setPointer({ x: nx, y: ny });
    },
    [interactive],
  );

  const handlePointerLeave = useCallback(() => {
    if (!interactive) return;
    setPointer({ x: 0, y: 0 });
  }, [interactive]);

  const handleClick = useCallback(() => {
    if (onClick) {
      onClick();
      return;
    }
    if (!interactive) return;
    // Trigger a playful 1.1s zero-G or pinwheel burst on click
    const nextBurst: MascotState = state === 'zerog' ? 'pinwheel' : 'zerog';
    setBurstState(nextBurst);
    window.setTimeout(() => setBurstState(null), 1150);
  }, [interactive, onClick, state]);

  const svgMarkup = useMemo(
    () =>
      renderMascotSvg(pose, {
        name,
        theme,
        style,
        size,
        showCallsign,
      }),
    [pose, name, theme, style, size, showCallsign],
  );

  return (
    <div
      ref={containerRef}
      className={className}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        cursor: interactive ? 'pointer' : 'default',
        userSelect: 'none',
        touchAction: 'manipulation',
      }}
      title={interactive ? `${name} — click for Zero-G pulse` : name}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};
