import {
  getTheme,
  type MascotPose,
  type SlabTransform,
  type ThemeId,
} from '@antigravity/mascot-core';
import { cellsToAnsiLines, type StyledCell } from './ansi.js';

export interface KinematicRenderOptions {
  theme?: ThemeId;
  color?: boolean;
  /** Terminal width in columns (default 34) */
  cols?: number;
  /** Terminal height in rows (default 17 -> 34 subpixel rows) */
  rows?: number;
}

const CX = 120;
const CY = 114;

/**
 * Tests whether SVG point (wx, wy) falls inside a transformed slab and returns
 * normalized local coordinates (lx in [-w/2, w/2], ly in [-h/2, h/2]).
 */
function hitTestSlab(
  wx: number,
  wy: number,
  s: SlabTransform,
): { lx: number; ly: number } | null {
  const px = (s.pivot[0] - 0.5) * s.width;
  const py = (s.pivot[1] - 0.5) * s.height;
  // Invert: translate(CX+x, CY+y) -> translate(px,py) -> rotate(rot) -> scale(sx,sy) -> translate(-px,-py)
  const dx = wx - (CX + s.x) - px;
  const dy = wy - (CY + s.y) - py;
  const rad = (-s.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = (dx * cos - dy * sin) / (s.scaleX || 1);
  const ry = (dx * sin + dy * cos) / (s.scaleY || 1);
  const lx = rx + px;
  const ly = ry + py;

  if (Math.abs(lx) <= s.width / 2 && Math.abs(ly) <= s.height / 2) {
    return { lx, ly };
  }
  return null;
}

/**
 * Rasterizes the exact 4-slab MascotPose onto a high-res virtual subpixel buffer
 * and packs pairs of vertical pixels into Unicode half-block ('▀') StyledCells.
 */
export function renderKinematicCells(
  pose: MascotPose,
  options: KinematicRenderOptions = {},
): StyledCell[][] {
  const theme = getTheme(options.theme ?? 'antigravity');
  const cols = options.cols ?? 34;
  const rows = options.rows ?? 17;
  const subH = rows * 2;
  const buf: (string | null)[][] = Array.from({ length: subH }, () =>
    new Array<string | null>(cols).fill(null),
  );

  const [s0, s1, s2, s3] = pose.slabs;
  const ledColor =
    pose.led.tone === 'success'
      ? theme.ledSuccess
      : pose.led.tone === 'alert'
        ? theme.ledAlert
        : theme.ledPrimary;

  // Map subpixel (col, sy) -> SVG world (wx, wy) across [20..220] x [16..218]
  const minX = 18;
  const maxX = 222;
  const minY = 14;
  const maxY = 216;

  const ringRx = 42 + (1 - pose.hoverElevation) * 14;
  const ringRy = 8 + (1 - pose.hoverElevation) * 2.5;

  const visorCenterX = CX + (s1.x + s2.x) / 2;
  const visorCenterY = CY + (s1.y + s2.y) / 2 - 22;
  const visorW = 54;
  const visorH = 26;

  const leftSeamX = CX + (s0.x + s1.x) / 2;
  const leftSeamY = CY + (s0.y + s1.y) / 2;
  const rightSeamX = CX + (s2.x + s3.x) / 2;
  const rightSeamY = CY + (s2.y + s3.y) / 2;

  for (let sy = 0; sy < subH; sy++) {
    const wy = minY + ((sy + 0.5) / subH) * (maxY - minY);
    for (let cx = 0; cx < cols; cx++) {
      const wx = minX + ((cx + 0.5) / cols) * (maxX - minX);
      let color: string | null = null;

      // 1. Hover ring ellipse near y = 198
      const rxNorm = (wx - CX) / ringRx;
      const ryNorm = (wy - 198) / ringRy;
      const ringDist = rxNorm * rxNorm + ryNorm * ryNorm;
      if (ringDist >= 0.52 && ringDist <= 1.25) {
        color = wx < CX ? theme.ringLeft : theme.ringRight;
      }

      // 2. Pinwheel motion trail ring
      if (pose.pinwheelTrailAlpha > 0.25) {
        const pd = Math.hypot(wx - CX, wy - (CY - 4));
        if (pd >= 66 && pd <= 76) {
          const ang = ((Math.atan2(wy - (CY - 4), wx - CX) * 180) / Math.PI + 360 - pose.time * 320) % 90;
          if (ang < 38) {
            color = ang < 16 ? theme.spark : wx < CX ? theme.seamLeft : theme.seamRight;
          }
        }
      }

      // 3. Antigravity seam glow beams (when upright)
      if (pose.pinwheelTrailAlpha < 0.35) {
        if (Math.abs(wx - leftSeamX) <= 4.2 && Math.abs(wy - leftSeamY) <= 44) {
          color = Math.abs(wx - leftSeamX) <= 1.8 ? theme.seamLeftCore : theme.seamLeft;
        }
        if (Math.abs(wx - rightSeamX) <= 4.2 && Math.abs(wy - rightSeamY) <= 44) {
          color = Math.abs(wx - rightSeamX) <= 1.8 ? theme.seamRightCore : theme.seamRight;
        }
      }

      // 4. Zero-G plasma sparks between split slabs
      if (pose.tetherAlpha > 0.2) {
        const mx0 = CX + (s0.x + s1.x) / 2;
        const my0 = CY + (s0.y + s1.y) / 2;
        const mx3 = CX + (s2.x + s3.x) / 2;
        const my3 = CY + (s2.y + s3.y) / 2;
        if (Math.hypot(wx - mx0, wy - my0) < 6) color = theme.seamLeftCore;
        if (Math.hypot(wx - mx3, wy - my3) < 6) color = theme.seamRightCore;
      }

      // 5. Four rotated monolithic slabs
      for (const s of pose.slabs) {
        const hit = hitTestSlab(wx, wy, s);
        if (hit) {
          const nearTop = hit.ly < -s.height / 2 + 7;
          const nearEdge =
            Math.abs(hit.lx) > s.width / 2 - 2.6 || Math.abs(hit.ly) > s.height / 2 - 2.6;
          if (theme.id === 'horizon' && nearEdge) {
            color = theme.slabBevel;
          } else if (nearTop) {
            color = theme.slabLight;
          } else if (hit.lx > s.width / 2 - 4.5) {
            color = theme.slabDark;
          } else {
            color = theme.slabMid;
          }
        }
      }

      // 6. Center LED visor (when not in full pinwheel)
      if (pose.pinwheelTrailAlpha < 0.4) {
        const vx = wx - visorCenterX;
        const vy = wy - visorCenterY;
        if (Math.abs(vx) <= visorW / 2 && Math.abs(vy) <= visorH / 2) {
          color = theme.visorBg;
          const colIdx = Math.floor(((vx + visorW / 2 - 3) / (visorW - 6)) * 16);
          const rowIdx = Math.floor(((vy + visorH / 2 - 3) / (visorH - 6)) * 5);
          if (colIdx >= 0 && colIdx < 16 && rowIdx >= 0 && rowIdx < 5) {
            if (pose.led.pixels[rowIdx * 16 + colIdx] > 0.35) {
              color = ledColor;
            }
          }
        }
      } else {
        // Pinwheel glowing hub
        const hop = -Math.abs(Math.sin(pose.time * 7.5)) * 10 - 4;
        if (Math.hypot(wx - CX, wy - (CY + hop)) <= 9) {
          color = theme.ledPrimary;
        }
      }

      // 7. Coding holo-keyboard
      if (pose.keyboardAlpha > 0.3 && Math.abs(wx - CX) <= 40 && wy >= 165 && wy <= 174) {
        color = theme.ledPrimary;
      }

      // 8. Celebrate sparkles
      if (pose.sparkleAlpha > 0.35) {
        const pts: [number, number][] = [
          [52, 44],
          [188, 38],
          [46, 138],
          [194, 128],
        ];
        for (const [sx, syPt] of pts) {
          if (Math.abs(wx - sx) <= 4 && Math.abs(wy - syPt) <= 4) {
            color = theme.spark;
          }
        }
      }

      buf[sy][cx] = color;
    }
  }

  // Pack vertical pairs (top=2r, bottom=2r+1) into Unicode half-blocks
  const outRows: StyledCell[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowCells: StyledCell[] = [];
    for (let c = 0; c < cols; c++) {
      const top = buf[r * 2][c];
      const bot = buf[r * 2 + 1][c];
      if (!top && !bot) {
        rowCells.push({ ch: ' ' });
      } else if (top && bot) {
        if (top === bot) {
          rowCells.push({ ch: '█', fg: top });
        } else {
          rowCells.push({ ch: '▀', fg: top, bg: bot });
        }
      } else if (top) {
        rowCells.push({ ch: '▀', fg: top });
      } else {
        rowCells.push({ ch: '▄', fg: bot! });
      }
    }
    outRows.push(rowCells);
  }

  return outRows;
}

/**
 * Renders the HD kinematic mascot frame as TrueColor ANSI Unicode half-block lines.
 */
export function renderKinematicFrame(
  pose: MascotPose,
  options: KinematicRenderOptions = {},
): string[] {
  const cells = renderKinematicCells(pose, options);
  return cellsToAnsiLines(cells, options.color ?? true);
}
