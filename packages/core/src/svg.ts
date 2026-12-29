import { getTheme } from './themes.js';
import type { MascotPose, SlabTransform, SvgRenderOptions, ThemePalette } from './types.js';

const CX = 120;
const CY = 114;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slabTransformAttr(s: SlabTransform): string {
  const tx = CX + s.x;
  const ty = CY + s.y;
  const px = (s.pivot[0] - 0.5) * s.width;
  const py = (s.pivot[1] - 0.5) * s.height;
  return `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${s.rotation.toFixed(2)}) scale(${s.scaleX.toFixed(3)} ${s.scaleY.toFixed(3)}) translate(${(-px).toFixed(2)} ${(-py).toFixed(2)})`;
}

function getLedColor(pose: MascotPose, palette: ThemePalette): string {
  if (pose.led.tone === 'success') return palette.ledSuccess;
  if (pose.led.tone === 'alert') return palette.ledAlert;
  return palette.ledPrimary;
}

function renderLedDots(
  pose: MascotPose,
  palette: ThemePalette,
  isPixel: boolean,
  offsetX: number,
  offsetY: number,
  visorW: number,
  visorH: number,
): string {
  const color = getLedColor(pose, palette);
  const { width, height, pixels } = pose.led;
  const cellW = visorW / width;
  const cellH = visorH / height;
  const out: string[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = pixels[y * width + x];
      const rx = offsetX + x * cellW;
      const ry = offsetY + y * cellH;
      if (v > 0.05) {
        const pad = isPixel ? 0.35 : 0.65;
        const rw = Math.max(1, cellW - pad * 2);
        const rh = Math.max(1, cellH - pad * 2);
        out.push(
          `<rect x="${(rx + pad).toFixed(2)}" y="${(ry + pad).toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" rx="${isPixel ? 0 : 0.6}" fill="${color}" opacity="${v.toFixed(2)}" />`,
        );
      } else if (!isPixel) {
        out.push(
          `<rect x="${(rx + 0.85).toFixed(2)}" y="${(ry + 0.85).toFixed(2)}" width="${Math.max(0.8, cellW - 1.7).toFixed(2)}" height="${Math.max(0.8, cellH - 1.7).toFixed(2)}" fill="${palette.visorGrid}" opacity="0.55" />`,
        );
      }
    }
  }
  return out.join('');
}

/**
 * Renders the mascot pose as a crisp, self-contained SVG string.
 * Supports both `pixel` (chunky Clawd-style 8-bit flat pixels) and `monolith` (hi-bit beveled titanium).
 */
export function renderMascotSvg(pose: MascotPose, options: SvgRenderOptions = {}): string {
  const theme = getTheme(options.theme ?? 'antigravity');
  const style = options.style ?? 'pixel';
  const isPixel = style === 'pixel';
  const size = options.size ?? 240;
  const callsign = (options.name ?? 'LIFT').toUpperCase().slice(0, 6);
  const showCallsign = options.showCallsign ?? !isPixel;
  const uid = `ag_${theme.id}_${style}`;

  const [s0, s1, s2, s3] = pose.slabs;
  const ringRx = 42 + (1 - pose.hoverElevation) * 14;
  const ringRy = 7 + (1 - pose.hoverElevation) * 2.5;
  const ringOpacity = 0.55 + (1 - pose.hoverElevation) * 0.4;

  // Hover ring / bar beneath monolith
  const hoverRingSvg = isPixel
    ? `<g opacity="${ringOpacity.toFixed(2)}">
         <rect x="${(CX - ringRx).toFixed(1)}" y="196" width="${(ringRx).toFixed(1)}" height="5" fill="${theme.ringLeft}" />
         <rect x="${CX}" y="196" width="${(ringRx).toFixed(1)}" height="5" fill="${theme.ringRight}" />
         <rect x="${(CX - ringRx * 0.65).toFixed(1)}" y="201" width="${(ringRx * 0.65).toFixed(1)}" height="4" fill="${theme.seamLeftCore}" />
         <rect x="${CX}" y="201" width="${(ringRx * 0.65).toFixed(1)}" height="4" fill="${theme.seamRightCore}" />
       </g>`
    : `<g opacity="${ringOpacity.toFixed(2)}">
         <ellipse cx="${CX}" cy="198" rx="${(ringRx * 1.18).toFixed(1)}" ry="${(ringRy * 1.5).toFixed(1)}" fill="url(#${uid}_ringGlow)" opacity="0.55" />
         <ellipse cx="${CX}" cy="198" rx="${ringRx.toFixed(1)}" ry="${ringRy.toFixed(1)}" fill="none" stroke="url(#${uid}_ringStroke)" stroke-width="4" filter="url(#${uid}_glow)" />
         <ellipse cx="${CX}" cy="198" rx="${(ringRx * 0.88).toFixed(1)}" ry="${(ringRy * 0.82).toFixed(1)}" fill="none" stroke="${theme.spark}" stroke-width="1.2" opacity="0.7" />
       </g>`;

  // Pinwheel velocity motion arcs
  const pinwheelArcsSvg =
    pose.pinwheelTrailAlpha > 0.04
      ? (() => {
          const rot = (pose.time * 320) % 360;
          if (isPixel) {
            return `<g opacity="${pose.pinwheelTrailAlpha.toFixed(2)}" transform="translate(${CX} ${CY - 4}) rotate(${rot.toFixed(1)})">
              <rect x="-74" y="-12" width="6" height="24" fill="${theme.seamLeft}" />
              <rect x="68" y="-12" width="6" height="24" fill="${theme.seamRight}" />
              <rect x="-12" y="-74" width="24" height="6" fill="${theme.seamLeftCore}" />
              <rect x="-12" y="68" width="24" height="6" fill="${theme.seamRightCore}" />
              <rect x="-56" y="-56" width="8" height="8" fill="${theme.spark}" />
              <rect x="48" y="48" width="8" height="8" fill="${theme.spark}" />
              <rect x="48" y="-56" width="8" height="8" fill="${theme.seamLeft}" />
              <rect x="-56" y="48" width="8" height="8" fill="${theme.seamRight}" />
            </g>`;
          }
          return `<g opacity="${pose.pinwheelTrailAlpha.toFixed(2)}" transform="translate(${CX} ${CY - 4}) rotate(${rot.toFixed(1)})" filter="url(#${uid}_glow)">
            <circle cx="0" cy="0" r="70" fill="none" stroke="url(#${uid}_ringStroke)" stroke-width="3.5" stroke-dasharray="36 22 18 28" />
            <circle cx="0" cy="0" r="80" fill="none" stroke="${theme.seamLeftCore}" stroke-width="1.6" stroke-dasharray="18 44" opacity="0.7" />
          </g>`;
        })()
      : '';

  // Zero-G magnetic plasma tether arcs connecting outer slabs to inner torso
  const tetherSvg =
    pose.tetherAlpha > 0.04
      ? (() => {
          const x0 = CX + s0.x;
          const y0 = CY + s0.y;
          const x1 = CX + s1.x;
          const y1 = CY + s1.y;
          const x2 = CX + s2.x;
          const y2 = CY + s2.y;
          const x3 = CX + s3.x;
          const y3 = CY + s3.y;
          const mx0 = (x0 + x1) / 2;
          const my0 = (y0 + y1) / 2 - 8;
          const mx3 = (x2 + x3) / 2;
          const my3 = (y2 + y3) / 2 + 8;

          if (isPixel) {
            return `<g opacity="${pose.tetherAlpha.toFixed(2)}">
              <rect x="${(mx0 - 3).toFixed(1)}" y="${(my0 - 3).toFixed(1)}" width="6" height="6" fill="${theme.seamLeftCore}" />
              <rect x="${(mx0 - 9).toFixed(1)}" y="${(my0 + 7).toFixed(1)}" width="4" height="4" fill="${theme.seamLeft}" />
              <rect x="${(mx3 - 3).toFixed(1)}" y="${(my3 - 3).toFixed(1)}" width="6" height="6" fill="${theme.seamRightCore}" />
              <rect x="${(mx3 + 7).toFixed(1)}" y="${(my3 - 9).toFixed(1)}" width="4" height="4" fill="${theme.seamRight}" />
            </g>`;
          }
          return `<g opacity="${pose.tetherAlpha.toFixed(2)}" filter="url(#${uid}_glow)">
            <path d="M ${x0.toFixed(1)} ${(y0 - 14).toFixed(1)} Q ${mx0.toFixed(1)} ${my0.toFixed(1)} ${x1.toFixed(1)} ${(y1 - 10).toFixed(1)}" fill="none" stroke="${theme.seamLeft}" stroke-width="2.5" stroke-dasharray="6 4" />
            <path d="M ${x0.toFixed(1)} ${(y0 + 18).toFixed(1)} Q ${mx0.toFixed(1)} ${(my0 + 26).toFixed(1)} ${x1.toFixed(1)} ${(y1 + 14).toFixed(1)}" fill="none" stroke="${theme.seamLeftCore}" stroke-width="1.5" />
            <path d="M ${x2.toFixed(1)} ${(y2 - 12).toFixed(1)} Q ${mx3.toFixed(1)} ${(my3 - 18).toFixed(1)} ${x3.toFixed(1)} ${(y3 - 14).toFixed(1)}" fill="none" stroke="${theme.seamRight}" stroke-width="2.5" stroke-dasharray="6 4" />
            <path d="M ${x2.toFixed(1)} ${(y2 + 16).toFixed(1)} Q ${mx3.toFixed(1)} ${(my3 + 12).toFixed(1)} ${x3.toFixed(1)} ${(y3 + 16).toFixed(1)}" fill="none" stroke="${theme.seamRightCore}" stroke-width="1.5" />
          </g>`;
        })()
      : '';

  // Glowing antigravity plasma beams tucked into the seams between S0|S1 and S2|S3 (hidden during pinwheel)
  const seamGlowSvg =
    pose.pinwheelTrailAlpha < 0.35
      ? (() => {
          const leftSeamX = CX + (s0.x + s1.x) / 2;
          const leftSeamY = CY + (s0.y + s1.y) / 2;
          const rightSeamX = CX + (s2.x + s3.x) / 2;
          const rightSeamY = CY + (s2.y + s3.y) / 2;
          const midSeamX = CX + (s1.x + s2.x) / 2;
          const midSeamY = CY + (s1.y + s2.y) / 2;
          const gL = (s0.fieldGlow * (1 - pose.pinwheelTrailAlpha)).toFixed(2);
          const gR = (s3.fieldGlow * (1 - pose.pinwheelTrailAlpha)).toFixed(2);

          if (isPixel) {
            return `<g>
              <rect x="${(leftSeamX - 3).toFixed(1)}" y="${(leftSeamY - 46).toFixed(1)}" width="6" height="92" fill="${theme.seamLeft}" opacity="${gL}" />
              <rect x="${(leftSeamX - 1.5).toFixed(1)}" y="${(leftSeamY - 40).toFixed(1)}" width="3" height="80" fill="${theme.seamLeftCore}" opacity="${gL}" />
              <rect x="${(midSeamX - 1.5).toFixed(1)}" y="${(midSeamY - 44).toFixed(1)}" width="3" height="88" fill="${theme.seamLeft}" opacity="0.65" />
              <rect x="${(rightSeamX - 3).toFixed(1)}" y="${(rightSeamY - 46).toFixed(1)}" width="6" height="92" fill="${theme.seamRight}" opacity="${gR}" />
              <rect x="${(rightSeamX - 1.5).toFixed(1)}" y="${(rightSeamY - 40).toFixed(1)}" width="3" height="80" fill="${theme.seamRightCore}" opacity="${gR}" />
            </g>`;
          }
          const sparkDrift = ((pose.time * 24) % 72) - 36;
          return `<g filter="url(#${uid}_glow)">
            <rect x="${(leftSeamX - 4).toFixed(1)}" y="${(leftSeamY - 44).toFixed(1)}" width="8" height="88" rx="4" fill="${theme.seamLeft}" opacity="${gL}" />
            <rect x="${(leftSeamX - 1.5).toFixed(1)}" y="${(leftSeamY - 38).toFixed(1)}" width="3" height="76" rx="1.5" fill="${theme.seamLeftCore}" opacity="${gL}" />
            <rect x="${(rightSeamX - 4).toFixed(1)}" y="${(rightSeamY - 44).toFixed(1)}" width="8" height="88" rx="4" fill="${theme.seamRight}" opacity="${gR}" />
            <rect x="${(rightSeamX - 1.5).toFixed(1)}" y="${(rightSeamY - 38).toFixed(1)}" width="3" height="76" rx="1.5" fill="${theme.seamRightCore}" opacity="${gR}" />
            <rect x="${(leftSeamX - 3).toFixed(1)}" y="${(leftSeamY - sparkDrift).toFixed(1)}" width="3" height="3" fill="${theme.spark}" opacity="0.85" />
            <rect x="${(rightSeamX + 1).toFixed(1)}" y="${(rightSeamY + sparkDrift * 0.8).toFixed(1)}" width="3" height="3" fill="${theme.spark}" opacity="0.85" />
          </g>`;
        })()
      : '';

  // Render each of the 4 monolithic slabs
  const renderSlab = (s: SlabTransform): string => {
    const hw = s.width / 2;
    const hh = s.height / 2;
    const isOuter = s.id === 0 || s.id === 3;
    const isHorizon = theme.id === 'horizon';

    if (isPixel) {
      // Chunky 8-bit flat pixel monolith slab
      const outlineStroke = isHorizon ? theme.slabOutline : theme.slabOutline;
      const strokeW = isHorizon ? 2.5 : 1.5;
      return `<g transform="${slabTransformAttr(s)}">
        <rect x="${-hw}" y="${-hh}" width="${s.width}" height="${s.height}" fill="${theme.slabMid}" stroke="${outlineStroke}" stroke-width="${strokeW}" />
        <rect x="${-hw + 2}" y="${-hh + 2}" width="${s.width - 4}" height="6" fill="${theme.slabLight}" />
        <rect x="${-hw + 2}" y="${-hh + 2}" width="3" height="${s.height - 4}" fill="${theme.slabLight}" opacity="0.5" />
        <rect x="${hw - 5}" y="${-hh + 2}" width="3" height="${s.height - 4}" fill="${theme.slabDark}" opacity="0.7" />
        ${
          isOuter
            ? `<rect x="${-hw + 5}" y="${-hh + 13}" width="${s.width - 10}" height="3" fill="${theme.slabDark}" />
               <rect x="${-hw + 5}" y="${-hh + 19}" width="${s.width - 10}" height="3" fill="${theme.slabDark}" />
               <rect x="${-hw + 5}" y="${hh - 18}" width="${s.width - 10}" height="3" fill="${theme.slabDark}" />
               <rect x="${-hw + 5}" y="${hh - 12}" width="${s.width - 10}" height="3" fill="${theme.slabDark}" />`
            : `<rect x="${-hw + 4}" y="${hh - 16}" width="${s.width - 8}" height="3" fill="${theme.slabDark}" />`
        }
      </g>`;
    }

    // Hi-Bit detailed beveled titanium monolith slab
    const callsignSvg =
      showCallsign && s.id === 0
        ? `<text x="0" y="6" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="7.5" font-weight="700" letter-spacing="1.2" fill="${theme.callsign}" opacity="0.85" transform="rotate(-90 0 6)">${escapeXml(callsign)}</text>`
        : '';

    return `<g transform="${slabTransformAttr(s)}">
      <polygon points="${-hw},${-hh} ${-hw + 4},${-hh - 5} ${hw + 4},${-hh - 5} ${hw},${-hh}" fill="${theme.slabLight}" stroke="${theme.slabOutline}" stroke-width="0.8" />
      <polygon points="${hw},${-hh} ${hw + 4},${-hh - 5} ${hw + 4},${hh - 5} ${hw},${hh}" fill="${theme.slabDark}" stroke="${theme.slabOutline}" stroke-width="0.8" />
      <rect x="${-hw}" y="${-hh}" width="${s.width}" height="${s.height}" rx="1.5" fill="url(#${uid}_slabGrad)" stroke="${isHorizon ? theme.slabBevel : theme.slabOutline}" stroke-width="${isHorizon ? 1.8 : 1.1}" />
      <rect x="${-hw + 1.5}" y="${-hh + 1.5}" width="${s.width - 3}" height="2" fill="${theme.slabBevel}" opacity="0.65" />
      <line x1="${-hw + 2}" y1="${-hh + 26}" x2="${hw - 2}" y2="${-hh + 26}" stroke="${theme.slabDark}" stroke-width="1.2" />
      <line x1="${-hw + 2}" y1="${hh - 22}" x2="${hw - 2}" y2="${hh - 22}" stroke="${theme.slabDark}" stroke-width="1.2" />
      ${
        isOuter
          ? `<rect x="${-hw + 5}" y="${-hh + 10}" width="${s.width - 10}" height="2.2" fill="${theme.slabDark}" />
             <rect x="${-hw + 5}" y="${-hh + 14.5}" width="${s.width - 10}" height="2.2" fill="${theme.slabDark}" />
             <rect x="${-hw + 5}" y="${-hh + 19}" width="${s.width - 10}" height="2.2" fill="${theme.slabDark}" />
             <rect x="${-hw + 5}" y="${hh - 17}" width="${s.width - 10}" height="2.2" fill="${theme.slabDark}" />
             <rect x="${-hw + 5}" y="${hh - 12.5}" width="${s.width - 10}" height="2.2" fill="${theme.slabDark}" />`
          : `<rect x="${-hw + 4}" y="${-hh + 8}" width="4" height="4" fill="none" stroke="${theme.slabBevel}" stroke-width="1" opacity="0.45" />
             <rect x="${-hw + 4}" y="${hh - 12}" width="4" height="4" fill="none" stroke="${theme.slabBevel}" stroke-width="1" opacity="0.45" />`
      }
      ${callsignSvg}
    </g>`;
  };

  // Expressive LED dot-matrix visor anchored across inner torso slabs S1 + S2 (hidden only during high-speed pinwheel)
  const visorSvg =
    pose.pinwheelTrailAlpha < 0.4
      ? (() => {
          const vx = CX + (s1.x + s2.x) / 2;
          const vy = CY + (s1.y + s2.y) / 2 - 22;
          const vrot = (s1.rotation + s2.rotation) / 2;
          const vw = isPixel ? 54 : 50;
          const vh = isPixel ? 26 : 24;
          const innerPadX = 4;
          const innerPadY = 4;
          const visorStroke = theme.id === 'horizon' ? theme.slabBevel : theme.slabLight;
          return `<g transform="translate(${vx.toFixed(2)} ${vy.toFixed(2)}) rotate(${vrot.toFixed(2)})">
            <rect x="${(-vw / 2).toFixed(1)}" y="${(-vh / 2).toFixed(1)}" width="${vw}" height="${vh}" rx="${isPixel ? 0 : 2.5}" fill="${theme.visorBg}" stroke="${visorStroke}" stroke-width="${isPixel ? 2.2 : 1.4}" />
            <g ${isPixel ? '' : `filter="url(#${uid}_ledGlow)"`}>
              ${renderLedDots(
                pose,
                theme,
                isPixel,
                -vw / 2 + innerPadX,
                -vh / 2 + innerPadY,
                vw - innerPadX * 2,
                vh - innerPadY * 2,
              )}
            </g>
          </g>`;
        })()
      : (() => {
          // Center hub core during pinwheel sprint
          const hop = -Math.abs(Math.sin(pose.time * 7.5)) * 10 - 4;
          return `<g transform="translate(${CX} ${(CY + hop).toFixed(1)})">
            <rect x="-10" y="-10" width="20" height="20" rx="${isPixel ? 0 : 10}" fill="${theme.visorBg}" stroke="${theme.seamLeftCore}" stroke-width="2.5" />
            <rect x="-4" y="-4" width="8" height="8" rx="${isPixel ? 0 : 4}" fill="${theme.ledPrimary}" />
          </g>`;
        })();

  // Coding state holographic keyboard bar
  const keyboardSvg =
    pose.keyboardAlpha > 0.05
      ? `<g opacity="${pose.keyboardAlpha.toFixed(2)}">
          <rect x="${CX - 42}" y="166" width="84" height="9" rx="${isPixel ? 0 : 2}" fill="${theme.visorBg}" stroke="${theme.ledPrimary}" stroke-width="1.8" />
          <rect x="${CX - 36}" y="169" width="12" height="3" fill="${theme.seamLeftCore}" />
          <rect x="${CX - 20}" y="169" width="28" height="3" fill="${theme.ledPrimary}" />
          <rect x="${CX + 12}" y="169" width="24" height="3" fill="${theme.seamRightCore}" />
        </g>`
      : '';

  // Celebrate pixel '+' sparkles
  const sparkleSvg =
    pose.sparkleAlpha > 0.05
      ? `<g opacity="${pose.sparkleAlpha.toFixed(2)}">
          <g transform="translate(52 44)">
            <rect x="-1.5" y="-7" width="3" height="14" fill="${theme.ledPrimary}" />
            <rect x="-7" y="-1.5" width="14" height="3" fill="${theme.ledPrimary}" />
          </g>
          <g transform="translate(188 38)">
            <rect x="-1.5" y="-8" width="3" height="16" fill="${theme.spark}" />
            <rect x="-8" y="-1.5" width="16" height="3" fill="${theme.spark}" />
          </g>
          <g transform="translate(46 138)">
            <rect x="-1.5" y="-5" width="3" height="10" fill="${theme.ledSuccess}" />
            <rect x="-5" y="-1.5" width="10" height="3" fill="${theme.ledSuccess}" />
          </g>
          <g transform="translate(194 128)">
            <rect x="-1.5" y="-5" width="3" height="10" fill="${theme.seamRightCore}" />
            <rect x="-5" y="-1.5" width="10" height="3" fill="${theme.seamRightCore}" />
          </g>
        </g>`
      : '';

  const bgRect = options.background
    ? `<rect width="240" height="240" fill="${options.background}" />`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="${size}" height="${size}" role="img" aria-label="${escapeXml(callsign)} Antigravity Mascot (${pose.state})" shape-rendering="${isPixel ? 'crispEdges' : 'geometricPrecision'}">
  <defs>
    <linearGradient id="${uid}_slabGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.slabLight}" />
      <stop offset="45%" stop-color="${theme.slabMid}" />
      <stop offset="100%" stop-color="${theme.slabDark}" />
    </linearGradient>
    <linearGradient id="${uid}_ringStroke" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.ringLeft}" />
      <stop offset="50%" stop-color="${theme.spark}" />
      <stop offset="100%" stop-color="${theme.ringRight}" />
    </linearGradient>
    <radialGradient id="${uid}_ringGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${theme.ringRight}" stop-opacity="0.7" />
      <stop offset="100%" stop-color="${theme.ringLeft}" stop-opacity="0" />
    </radialGradient>
    <filter id="${uid}_glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="2.6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="${uid}_ledGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="1.6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  ${bgRect}
  ${hoverRingSvg}
  ${pinwheelArcsSvg}
  ${tetherSvg}
  ${seamGlowSvg}
  ${renderSlab(s0)}
  ${renderSlab(s1)}
  ${renderSlab(s2)}
  ${renderSlab(s3)}
  ${visorSvg}
  ${keyboardSvg}
  ${sparkleSvg}
</svg>`;
}
