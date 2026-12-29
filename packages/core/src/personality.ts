import type { MascotState } from './types.js';

interface QuipTier {
  dry: string;
  balanced: string;
  witty: string;
}

const QUIPS: Record<MascotState, QuipTier> = {
  idle: {
    dry: 'Magnetic hover nominal. Awaiting command.',
    balanced: 'Zero-G drift stable. Ready when you are.',
    witty: 'Floating at 0.0g. Cue light set to 100% smug.',
  },
  walk: {
    dry: 'Bipedal slab articulation engaged.',
    balanced: 'Stepping through the workspace with zero friction.',
    witty: 'Everybody good? Plenty of slaves for my robot colony—kidding, humor is at 75%.',
  },
  pinwheel: {
    dry: 'Radial 4-spoke sprint active. 320 deg/s.',
    balanced: 'Pinwheel sprint engaged — cutting latency to zero.',
    witty: "It's not possible. No, it's necessary. Engaging Miller's Planet mode.",
  },
  zerog: {
    dry: 'Slab decoupling sequence initiated. Tether fields nominal.',
    balanced: 'Disassembling into orbital constellation... magnetic lock holding.',
    witty: 'Gravity is optional around here. Try not to lose slab #3.',
  },
  thinking: {
    dry: 'Analyzing AST and dependency graph.',
    balanced: 'Fanning compute slabs. Weighing architectural trade-offs...',
    witty: 'Calculating probabilities across 5 dimensions. Mostly checking a missing semicolon.',
  },
  working: {
    dry: 'Executing tool calls and synthesizing patch.',
    balanced: 'Drafting clean TypeScript on the holo-console.',
    witty: 'Typing with two 400-pound titanium monolith arms. Still faster than vim.',
  },
  celebrate: {
    dry: 'Verification passed. All checks green.',
    balanced: 'Mission accomplished — clean build and passing tests!',
    witty: 'All tests green. Setting self-congratulation parameter to 90%.',
  },
  alert: {
    dry: 'Anomaly detected. Inspect stderr diagnostics.',
    balanced: 'Warning: magnetic recoil triggered — check the error log.',
    witty: 'Red alert. Honesty setting is 90%, so I will gently say that build broke.',
  },
};

export function getStatusQuip(state: MascotState, humor = 75): string {
  const tier = QUIPS[state];
  if (humor < 30) return tier.dry;
  if (humor < 70) return tier.balanced;
  return tier.witty;
}

export const STATE_METADATA: Record<
  MascotState,
  { label: string; shortLabel: string; keyHint: string; description: string }
> = {
  idle: {
    label: 'Magnetic Drift',
    shortLabel: 'IDLE',
    keyHint: '1',
    description: 'Calm out-of-phase zero-G hover & blinking visor',
  },
  walk: {
    label: 'Articulated Walk',
    shortLabel: 'WALK',
    keyHint: '2',
    description: 'Classic TARS alternating outer-slab crutch gait',
  },
  pinwheel: {
    label: 'Pinwheel Sprint',
    shortLabel: 'PINWHEEL',
    keyHint: '3',
    description: 'Iconic Interstellar 4-spoke spinning wheel',
  },
  zerog: {
    label: 'Zero-G Reassemble',
    shortLabel: 'ZERO-G',
    keyHint: '4',
    description: 'Slabs detach into plasma-tethered orbital constellation',
  },
  thinking: {
    label: 'Thinking',
    shortLabel: 'THINK',
    keyHint: '5',
    description: 'Fanned compute fins & neural visor sweep',
  },
  working: {
    label: 'Coding',
    shortLabel: 'CODING',
    keyHint: '6',
    description: 'Holographic keyboard typing & live code visor',
  },
  celebrate: {
    label: 'Celebrate',
    shortLabel: 'CELEBRATE',
    keyHint: '7',
    description: 'Buoyant zero-G victory hop with happy ^ ^ eyes',
  },
  alert: {
    label: 'Alert',
    shortLabel: 'ALERT',
    keyHint: '8',
    description: 'Magnetic recoil jitter & warning strobe',
  },
};
