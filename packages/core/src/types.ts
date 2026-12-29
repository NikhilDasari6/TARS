export type MascotState =
  | 'idle'
  | 'walk'
  | 'pinwheel'
  | 'zerog'
  | 'thinking'
  | 'working'
  | 'celebrate'
  | 'alert';

export const MASCOT_STATES: readonly MascotState[] = [
  'idle',
  'walk',
  'pinwheel',
  'zerog',
  'thinking',
  'working',
  'celebrate',
  'alert',
] as const;

export type ThemeId =
  | 'accretion'
  | 'doppler'
  | 'antigravity'
  | 'horizon'
  | 'tars';

export const THEME_IDS: readonly ThemeId[] = [
  'accretion',
  'doppler',
  'antigravity',
  'horizon',
  'tars',
] as const;

export type RenderStyle = 'pixel' | 'monolith';

export interface PointerOffset {
  /** Normalized horizontal pointer offset in [-1, 1] */
  x: number;
  /** Normalized vertical pointer offset in [-1, 1] */
  y: number;
}

export interface SlabTransform {
  id: 0 | 1 | 2 | 3;
  /** Horizontal offset from monolith center in SVG coordinate units (viewBox 240x240) */
  x: number;
  /** Vertical offset from monolith center in SVG coordinate units */
  y: number;
  /** Rotation in degrees around the slab's local pivot */
  rotation: number;
  /** Local pivot as [px, py] in [0..1] fraction of slab width/height */
  pivot: [number, number];
  /** Horizontal scale for subtle pseudo-3D foreshortening */
  scaleX: number;
  /** Vertical scale */
  scaleY: number;
  /** Antigravity energy seam glow intensity [0..1] */
  fieldGlow: number;
  /** Slab visual width in SVG units */
  width: number;
  /** Slab visual height in SVG units */
  height: number;
}

export interface LedFrame {
  /** 16 columns x 5 rows of pixel intensity values [0..1] */
  width: 16;
  height: 5;
  pixels: number[];
  /** Optional color override for status states like alert or celebrate */
  tone: 'default' | 'success' | 'alert';
}

export interface MascotPose {
  state: MascotState;
  time: number;
  slabs: [SlabTransform, SlabTransform, SlabTransform, SlabTransform];
  /** Elevation [0..1] controlling hover shadow width & opacity */
  hoverElevation: number;
  /** Pinwheel motion arc intensity [0..1] */
  pinwheelTrailAlpha: number;
  /** Zero-G plasma tether arc intensity [0..1] */
  tetherAlpha: number;
  /** Coding holographic keyboard visibility [0..1] */
  keyboardAlpha: number;
  /** Celebrate sparkle intensity [0..1] */
  sparkleAlpha: number;
  /** Current 16x5 LED dot-matrix visor state */
  led: LedFrame;
}

export interface PoseOptions {
  /** Gravity field setting 0..100 (higher = wider zero-G levitation gaps & float amplitude) */
  gravity?: number;
  /** Optional pointer offset [-1..1, -1..1] for interactive magnetic response */
  pointer?: PointerOffset;
}

export interface SvgRenderOptions {
  name?: string;
  theme?: ThemeId;
  style?: RenderStyle;
  size?: number;
  background?: string;
  showCallsign?: boolean;
}

export interface ThemePalette {
  id: ThemeId;
  label: string;
  subtitle: string;
  slabDark: string;
  slabMid: string;
  slabLight: string;
  slabBevel: string;
  slabOutline: string;
  visorBg: string;
  visorGrid: string;
  seamLeft: string;
  seamLeftCore: string;
  seamRight: string;
  seamRightCore: string;
  ledPrimary: string;
  ledGlow: string;
  ledSuccess: string;
  ledAlert: string;
  ringLeft: string;
  ringRight: string;
  spark: string;
  callsign: string;
}
