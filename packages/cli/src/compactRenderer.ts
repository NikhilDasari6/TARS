import { getTheme, type MascotState, type ThemeId, type ThemePalette } from '@antigravity/mascot-core';
import { cellsToAnsiLines, type StyledCell } from './ansi.js';

export interface CompactRenderOptions {
  theme?: ThemeId;
  color?: boolean;
}

/**
 * Character Legend for 20x7 Clawd-style compact block art:
 *  ' ' = empty
 *  'S' = dark titanium slab body (█)
 *  'H' = slab top highlight bevel (▀)
 *  'B' = slab bottom bevel (▄)
 *  'L' = left antigravity seam glow (┃)
 *  'R' = right antigravity seam glow (┃)
 *  'M' = center micro-seam (│)
 *  'E' = LED visor eye/dot (■)
 *  'U' = LED smile/mouth (▬)
 *  'V' = dark visor bg (█)
 *  'G' = hover ring left (━)
 *  'F' = hover ring right (━)
 *  'K' = coding holo-keyboard (═)
 *  '+' = celebrate sparkle (✦)
 */
const COMPACT_FRAMES: Record<MascotState, string[][]> = {
  idle: [
    [
      '   HHH HHH HHH HHH  ',
      '   SSSLVVVMVVVRSSS  ',
      '   SSSLVEVMVEVRSSS  ',
      '   SSSLVVUMUVVRSSS  ',
      '   SSSLSSSMSSSRSSS  ',
      '   BBB BBB BBB BBB  ',
      '    GGGGGGFFFFFF    ',
    ],
    [
      '   HHH HHH HHH HHH  ',
      '   SSSLVVVMVVVRSSS  ',
      '   SSSLVUVMVUVRSSS  ',
      '   SSSLVVUMUVVRSSS  ',
      '   SSSLSSSMSSSRSSS  ',
      '   BBB BBB BBB BBB  ',
      '     GGGGGFFFFF     ',
    ],
  ],
  walk: [
    [
      '  HHH  HHH HHH  HHH ',
      '  SSSL VVV VVV RSSS ',
      '  SSSL VEV VEV RSSS ',
      ' SSS L VVU UVV R SSS',
      ' SSS   SSS SSS   SSS',
      ' BBB   BBB BBB   BBB',
      '    GGGGGGFFFFFF    ',
    ],
    [
      '   HHH HHH HHH HHH  ',
      '   SSSLVVV VVV RSSS ',
      '   SSSLVEV VEV RSSS ',
      '   SSSLVVU UVV RSSS ',
      '  SSS  SSS SSS  SSS ',
      '  BBB  BBB BBB  BBB ',
      '     GGGGGFFFFF     ',
    ],
  ],
  pinwheel: [
    [
      '    SS   +   SS     ',
      '     SS  L  SS      ',
      '      SSLEESS       ',
      '   +   LREER   +    ',
      '      SSREESS       ',
      '     SS  R  SS      ',
      '    GGGGGGFFFFFF    ',
    ],
    [
      '        SSS         ',
      '     +  SLS  +      ',
      '   SSSSLEERSSSS     ',
      '   SSSSLEERSSSS     ',
      '     +  SRS  +      ',
      '        SSS         ',
      '     GGGGGFFFFF     ',
    ],
  ],
  zerog: [
    [
      ' HHH   HHH HHH   HHH',
      ' SSS L VVV VVV R SSS',
      ' SSS + VEV VEV + SSS',
      ' BBB   VVO OVVR  BBB',
      '     L SSS SSS R    ',
      '       BBB BBB      ',
      '   GGGGGGGFFFFFFF   ',
    ],
    [
      '  HHH  HHH HHH  HHH ',
      '  SSSL VVV VVV RSSS ',
      '  SSSL VEV VEV RSSS ',
      '  SSSL VVU UVV RSSS ',
      '  BBBL SSS SSS RBBB ',
      '       BBB BBB      ',
      '    GGGGGGFFFFFF    ',
    ],
  ],
  thinking: [
    [
      '  HHH  HHH HHH  HHH ',
      '  SSSL VVV VVV RSSS ',
      '  SSSL EEV VVV RSSS ',
      '  SSSL VVV VVV RSSS ',
      '   SSSLSSSMSSSRSSS  ',
      '   BBB BBB BBB BBB  ',
      '    GGGGGGFFFFFF    ',
    ],
    [
      '  HHH  HHH HHH  HHH ',
      '  SSSL VVV VVV RSSS ',
      '  SSSL VVV VEE RSSS ',
      '  SSSL VVV VVV RSSS ',
      '   SSSLSSSMSSSRSSS  ',
      '   BBB BBB BBB BBB  ',
      '     GGGGGFFFFF     ',
    ],
  ],
  working: [
    [
      '   HHH HHH HHH HHH  ',
      '   SSSLVEE VEV RSSS ',
      '   SSSLVEV VEE RSSS ',
      '  SSSL VEV VEV RSSS ',
      '  SSS  SSS SSS  SSS ',
      '   KKKKKKKKKKKKKK   ',
      '    GGGGGGFFFFFF    ',
    ],
    [
      '   HHH HHH HHH HHH  ',
      '   SSSLVEV VEE RSSS ',
      '   SSSLVEE VEV RSSS ',
      '  SSSL VEV VEV RSSS ',
      '   SSS SSS SSS SSS  ',
      '   KKKKKKKKKKKKKK   ',
      '     GGGGGFFFFF     ',
    ],
  ],
  celebrate: [
    [
      ' + HHH HHH HHH HHH +',
      '  SSS L^V^ ^V^R SSS ',
      '  SSS LVVV VVV RSSS ',
      '   BBBLVUU UUV RBBB ',
      '   +   SSS SSS   +  ',
      '       BBB BBB      ',
      '     GGGGGFFFFF     ',
    ],
    [
      '+  HHH HHH HHH HHH  ',
      ' HHH  L^V^ ^V^R HHH+',
      ' SSS  LVVV VVV RSSS ',
      '  BBB LVUU UUV RBBB ',
      '       SSS SSS      ',
      '  +    BBB BBB   +  ',
      '    GGGGGGFFFFFF    ',
    ],
  ],
  alert: [
    [
      ' HHH   HHH HHH   HHH',
      ' SSS L !V! !V! R SSS',
      ' SSS L !V! !V! R SSS',
      ' SSS L VVV VVV R SSS',
      ' BBB L !S! !S! R BBB',
      '       BBB BBB      ',
      '    GGGGGGFFFFFF    ',
    ],
    [
      '  HHH  HHH HHH  HHH ',
      '  SSSL V!V V!V RSSS ',
      '  SSSL V!V V!V RSSS ',
      '  SSSL VVV VVV RSSS ',
      '  BBBL S!S S!S RBBB ',
      '       BBB BBB      ',
      '     GGGGGFFFFF     ',
    ],
  ],
};

function mapCell(ch: string, state: MascotState, theme: ThemePalette): StyledCell {
  const ledColor =
    state === 'celebrate'
      ? theme.ledSuccess
      : state === 'alert'
        ? theme.ledAlert
        : theme.ledPrimary;

  switch (ch) {
    case 'S':
      return { ch: '█', fg: theme.slabMid };
    case 'H':
      return { ch: '▄', fg: theme.slabLight };
    case 'B':
      return { ch: '▀', fg: theme.slabDark };
    case 'L':
      return { ch: '┃', fg: theme.seamLeftCore };
    case 'R':
      return { ch: '┃', fg: theme.seamRightCore };
    case 'M':
      return { ch: '│', fg: theme.seamLeft };
    case 'V':
      return { ch: '█', fg: theme.visorBg };
    case 'E':
      return { ch: '■', fg: ledColor, bg: theme.visorBg };
    case 'U':
      return { ch: '▬', fg: ledColor, bg: theme.visorBg };
    case 'O':
      return { ch: '●', fg: ledColor, bg: theme.visorBg };
    case '^':
      return { ch: '^', fg: ledColor, bg: theme.visorBg };
    case '!':
      return { ch: '!', fg: theme.ledAlert, bg: theme.visorBg };
    case 'G':
      return { ch: '━', fg: theme.ringLeft };
    case 'F':
      return { ch: '━', fg: theme.ringRight };
    case 'K':
      return { ch: '═', fg: theme.ledPrimary };
    case '+':
      return { ch: '✦', fg: theme.spark };
    default:
      return { ch: ' ' };
  }
}

export function renderCompactCells(
  state: MascotState,
  frameIndex: number,
  options: CompactRenderOptions = {},
): StyledCell[][] {
  const theme = getTheme(options.theme ?? 'antigravity');
  const frames = COMPACT_FRAMES[state];
  const raw = frames[Math.abs(frameIndex) % frames.length];
  return raw.map((line) =>
    line
      .padEnd(20, ' ')
      .slice(0, 20)
      .split('')
      .map((ch) => mapCell(ch, state, theme)),
  );
}

/**
 * Renders the Clawd-style compact 20x7 Unicode block-art mascot frame.
 */
export function renderCompactFrame(
  state: MascotState,
  frameIndex: number,
  options: CompactRenderOptions = {},
): string[] {
  const cells = renderCompactCells(state, frameIndex, options);
  return cellsToAnsiLines(cells, options.color ?? true);
}
