import React, { useCallback, useEffect, useState } from 'react';
import {
  AntigravityMascot,
  computePose,
  getStatusQuip,
  MASCOT_STATES,
  renderMascotSvg,
  STATE_METADATA,
  THEME_IDS,
  THEMES,
  type MascotPose,
  type MascotState,
  type RenderStyle,
  type ThemeId,
} from '@antigravity/mascot-react';
import { TerminalPreview } from './TerminalPreview.js';

type BackdropId =
  | 'gargantua-blue-right'
  | 'gargantua-blue-left'
  | 'gargantua-right'
  | 'gargantua-left'
  | 'gargantua-pixel'
  | 'studio'
  | 'black';

const BACKDROPS: { id: BackdropId; label: string; src?: string; mascotPos: 'pos-left' | 'pos-right' | 'pos-center' }[] = [
  { id: 'gargantua-blue-right', label: '4K Blue Gargantua (Right)', src: '/gargantua-blue-4k-right.png', mascotPos: 'pos-left' },
  { id: 'gargantua-blue-left', label: '4K Blue Gargantua (Left)', src: '/gargantua-blue-4k-left.png', mascotPos: 'pos-right' },
  { id: 'gargantua-right', label: '4K Gold Gargantua (Right)', src: '/gargantua-4k-right.png', mascotPos: 'pos-left' },
  { id: 'gargantua-left', label: '4K Gold Gargantua (Left)', src: '/gargantua-4k-left.png', mascotPos: 'pos-right' },
  { id: 'gargantua-pixel', label: 'Pixel Gargantua', src: '/gargantua-pixel.jpg', mascotPos: 'pos-left' },
  { id: 'studio', label: 'Studio Grid', mascotPos: 'pos-center' },
  { id: 'black', label: 'OLED Black', mascotPos: 'pos-center' },
];

export const App: React.FC = () => {
  const [state, setState] = useState<MascotState>('idle');
  const [style, setStyle] = useState<RenderStyle>('pixel');
  const [theme, setTheme] = useState<ThemeId>('antigravity');
  const [backdrop, setBackdrop] = useState<BackdropId>('gargantua-blue-right');
  const [name, setName] = useState('LIFT');
  const [gravity, setGravity] = useState(55);
  const [humor, setHumor] = useState(75);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const [termMode, setTermMode] = useState<'compact' | 'hd'>('compact');
  const [includeMascotIn4k, setIncludeMascotIn4k] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [livePose, setLivePose] = useState<MascotPose>(() => computePose('idle', 0, { gravity: 55 }));

  const activeBackdrop = BACKDROPS.find((b) => b.id === backdrop) ?? BACKDROPS[0];

  // Keyboard shortcuts: 1-8 switch states, Space toggles pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < MASCOT_STATES.length) {
        setState(MASCOT_STATES[idx]);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flashToast = useCallback((msg: string) => {
    setCopiedMsg(msg);
    window.setTimeout(() => setCopiedMsg(null), 1900);
  }, []);

  const handleDownloadSvg = useCallback(() => {
    const svg = renderMascotSvg(livePose, { name, theme, style, size: 512 });
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase()}_${state}_${theme}_${style}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    flashToast('Downloaded transparent SVG!');
  }, [livePose, name, theme, style, state, flashToast]);

  const handleDownload4kWallpaper = useCallback(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 3840;
    canvas.height = 2160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 3840, 2160);

    if (activeBackdrop.src) {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        bgImg.onload = () => resolve();
        bgImg.onerror = () => resolve();
        bgImg.src = activeBackdrop.src!;
      });
      if (bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, 3840, 2160);
      }
    }

    if (includeMascotIn4k) {
      const svg = renderMascotSvg(livePose, { name, theme, style, size: 960 });
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const mImg = new Image();
      await new Promise<void>((resolve) => {
        mImg.onload = () => resolve();
        mImg.onerror = () => resolve();
        mImg.src = svgUrl;
      });
      const mx =
        activeBackdrop.mascotPos === 'pos-left'
          ? 380
          : activeBackdrop.mascotPos === 'pos-right'
            ? 3840 - 380 - 960
            : (3840 - 960) / 2;
      const my = (2160 - 960) / 2;
      ctx.drawImage(mImg, mx, my, 960, 960);
      URL.revokeObjectURL(svgUrl);
    }

    const link = document.createElement('a');
    link.download = `gargantua_4k_${backdrop}${includeMascotIn4k ? `_${name.toLowerCase()}` : ''}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    flashToast('Exported 3840×2160 4K PNG!');
  }, [activeBackdrop, backdrop, includeMascotIn4k, livePose, name, theme, style, flashToast]);

  const reactSnippet = `<AntigravityMascot\n  name="${name}"\n  state="${state}"\n  style="${style}"\n  theme="${theme}"\n  gravity={${gravity}}\n  size={240}\n  interactive\n/>`;

  const cliSnippet = `npx ag-mascot preview --state ${state} --theme ${theme} --mode ${termMode} --name ${name}`;

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    flashToast(`Copied ${label}`);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge">{name.slice(0, 4)}</div>
          <div>
            <h1>ANTIGRAVITY MASCOT STUDIO</h1>
            <p>Zero-G Floating Monolith · Inspired by TARS &amp; Clawd</p>
          </div>
        </div>

        <div className="topbar-actions">
          <div className="pill-toggle" role="group" aria-label="Render style">
            <button
              type="button"
              className={style === 'pixel' ? 'active' : ''}
              onClick={() => setStyle('pixel')}
            >
              Chunky 8-Bit
            </button>
            <button
              type="button"
              className={style === 'monolith' ? 'active' : ''}
              onClick={() => setStyle('monolith')}
            >
              Hi-Bit Monolith
            </button>
          </div>
          <button type="button" className="btn" onClick={() => setPaused((p) => !p)}>
            {paused ? '▶ Play' : '⏸ Pause'}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleDownloadSvg}>
            Export SVG
          </button>
        </div>
      </header>

      <main className="workspace-grid">
        <div>
          {/* Gargantua 4K Hero Homescreen Stage */}
          <section
            className="stage-card"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - r.left) / r.width - 0.5) * 14;
              const y = ((e.clientY - r.top) / r.height - 0.5) * 10;
              setParallax({ x, y });
            }}
            onPointerLeave={() => setParallax({ x: 0, y: 0 })}
          >
            <div
              className={`stage-bg ${backdrop === 'studio' ? 'studio-grid' : backdrop === 'black' ? 'pure-black' : ''}`}
              style={{
                backgroundImage: activeBackdrop.src ? `url(${activeBackdrop.src})` : undefined,
                transform: `translate3d(${(-parallax.x).toFixed(1)}px, ${(-parallax.y).toFixed(1)}px, 0) scale(1.04)`,
              }}
            />
            <div className="stage-vignette" />

            <div className="stage-hud-top">
              <div className="hud-chip">
                <span className="hud-dot" />
                <span>
                  {name} · {STATE_METADATA[state].shortLabel} · {THEMES[theme].label}
                </span>
              </div>
              <div className="hud-chip">
                {copiedMsg ?? 'Hover for magnetic tilt · Click mascot for Zero-G pulse'}
              </div>
            </div>

            <div className={`stage-mascot-wrap ${activeBackdrop.mascotPos}`}>
              <AntigravityMascot
                name={name}
                state={state}
                style={style}
                theme={theme}
                gravity={gravity}
                speed={speed}
                paused={paused}
                time={paused ? scrubTime : undefined}
                size={270}
                interactive
                onPoseFrame={setLivePose}
              />
            </div>

            <div className="stage-quip-bar">
              <span className="quip-text">“{getStatusQuip(state, humor)}”</span>
              <span className="quip-hint">Keys [1–8] states · [Space] pause</span>
            </div>
          </section>

          {/* State Deck */}
          <section className="panel" style={{ marginTop: 14 }}>
            <div className="panel-header">
              <h2 className="panel-title">Signature TARS &amp; Agent Animations</h2>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Smooth shortest-angle interpolation</span>
            </div>
            <div className="state-grid">
              {MASCOT_STATES.map((st) => {
                const meta = STATE_METADATA[st];
                return (
                  <button
                    key={st}
                    type="button"
                    className={`state-btn ${state === st ? 'active' : ''}`}
                    onClick={() => setState(st)}
                  >
                    <div className="state-btn-top">
                      <span>{meta.label}</span>
                      <span className="kbd">{meta.keyHint}</span>
                    </div>
                    <span className="state-desc">{meta.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Clawd-Style Terminal Emulator */}
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Live Terminal / CLI Mirror (Clawd Style)</h2>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Powered by @antigravity/mascot-cli</span>
            </div>
            <TerminalPreview
              pose={livePose}
              theme={theme}
              name={name}
              humor={humor}
              mode={termMode}
              onModeChange={setTermMode}
            />
          </section>
        </div>

        {/* Right Control & Export Rack */}
        <aside>
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Gargantua &amp; Void Colorways</h2>
            </div>
            <div className="theme-row">
              {THEME_IDS.map((tid) => {
                const pal = THEMES[tid];
                return (
                  <button
                    key={tid}
                    type="button"
                    className={`theme-btn ${theme === tid ? 'active' : ''}`}
                    onClick={() => setTheme(tid)}
                    title={pal.subtitle}
                  >
                    <span
                      className="swatch"
                      style={{
                        background: `linear-gradient(90deg, ${pal.seamLeft}, ${pal.ledPrimary}, ${pal.seamRight})`,
                      }}
                    />
                    <span>{pal.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Homescreen Backdrop</h2>
            </div>
            <div className="backdrop-row">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`btn ${backdrop === b.id ? 'btn-primary' : ''}`}
                  onClick={() => setBackdrop(b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">TARS Calibration Rack</h2>
            </div>

            <div className="input-row">
              <input
                type="text"
                maxLength={6}
                className="text-input"
                value={name}
                onChange={(e) => setName(e.target.value.toUpperCase() || 'LIFT')}
                aria-label="Mascot callsign"
              />
              {['LIFT', 'GRAV', 'ZERO'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="btn"
                  onClick={() => setName(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="control-row">
              <div className="control-label">
                <span>Zero-G Field Spacing</span>
                <strong>{gravity}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={gravity}
                onChange={(e) => setGravity(Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span>Humor Setting (TARS Dial)</span>
                <strong>{humor}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={humor}
                onChange={(e) => setHumor(Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span>Playback Speed</span>
                <strong>{speed.toFixed(1)}×</strong>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.4}
                step={0.1}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              />
            </div>

            {paused && (
              <div className="control-row">
                <div className="control-label">
                  <span>Frame Scrubber</span>
                  <strong>{scrubTime.toFixed(2)}s</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.02}
                  value={scrubTime}
                  onChange={(e) => setScrubTime(Number(e.target.value))}
                />
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Export &amp; Embed</h2>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                color: '#cbd5e1',
                marginBottom: 10,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={includeMascotIn4k}
                onChange={(e) => setIncludeMascotIn4k(e.target.checked)}
              />
              Overlay mascot onto exported 4K wallpaper (unchecked = pure Gargantua)
            </label>

            <div className="export-actions">
              <button type="button" className="btn btn-primary" onClick={handleDownload4kWallpaper}>
                Download 4K PNG (3840×2160)
              </button>
              <button type="button" className="btn" onClick={handleDownloadSvg}>
                Download SVG
              </button>
              <button type="button" className="btn" onClick={() => handleCopy('React JSX', reactSnippet)}>
                Copy React
              </button>
              <button type="button" className="btn" onClick={() => handleCopy('CLI command', cliSnippet)}>
                Copy CLI
              </button>
            </div>

            <pre className="code-snippet">{reactSnippet}</pre>
            <pre className="code-snippet">{cliSnippet}</pre>
          </section>
        </aside>
      </main>
    </div>
  );
};
