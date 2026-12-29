'use strict';

const vscode = require('vscode');

const STATUS_BADGES = {
  idle: '┃▪▪┃',
  walk: '╱▪▪╲',
  pinwheel: '✦✦',
  zerog: '┃·▪▪·┃',
  thinking: '┃⋯┃',
  working: '┃⌨┃',
  celebrate: '┃^^┃',
  alert: '┃!!┃',
};

function getConfig() {
  const cfg = vscode.workspace.getConfiguration('antigravityLift');
  return {
    callsign: String(cfg.get('callsign', 'LIFT')).toUpperCase().slice(0, 6),
    renderStyle: cfg.get('renderStyle', 'pixel') === 'monolith' ? 'monolith' : 'pixel',
    humor: Number(cfg.get('humor', 75)),
  };
}

class LiftSidebarProvider {
  constructor() {
    this._view = null;
    this._state = 'idle';
  }

  resolveWebviewView(webviewView) {
    this._view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    const cfg = getConfig();
    webviewView.webview.html = buildWebviewHtml(cfg);

    webviewView.webview.onDidReceiveMessage((msg) => {
      if (msg && msg.type === 'stateChange' && typeof msg.state === 'string') {
        this._state = msg.state;
        if (this._onUserState) this._onUserState(msg.state);
      }
    });

    this.postState(this._state);
  }

  postState(state) {
    this._state = state;
    if (this._view) {
      this._view.webview.postMessage({ type: 'setState', state, config: getConfig() });
    }
  }

  postConfig() {
    if (this._view) {
      this._view.webview.postMessage({ type: 'setConfig', config: getConfig() });
    }
  }
}

function buildWebviewHtml(cfg) {
  const initJson = JSON.stringify(cfg).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 10px;
    background: transparent;
    color: var(--vscode-foreground, #e2e8f0);
    font-family: var(--vscode-font-family, system-ui, sans-serif);
    font-size: 12px;
  }
  .stage {
    position: relative;
    border-radius: 12px;
    overflow: hidden;
    background: #000;
    border: 1px solid rgba(56, 189, 248, 0.25);
    height: 196px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #bg { position: absolute; inset: 0; width: 100%; height: 100%; }
  #mascot { position: relative; z-index: 2; cursor: pointer; width: 164px; height: 164px; }
  .hud {
    position: absolute; top: 8px; left: 8px; right: 8px; z-index: 3;
    display: flex; justify-content: space-between; align-items: center;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px;
    pointer-events: none;
  }
  .pill {
    padding: 2px 7px; border-radius: 999px;
    background: rgba(5, 9, 20, 0.8);
    border: 1px solid rgba(56, 189, 248, 0.3);
    color: #cffafe;
  }
  .quip {
    margin: 10px 0 8px;
    padding: 8px 10px;
    border-radius: 8px;
    background: rgba(56, 189, 248, 0.08);
    border: 1px solid rgba(56, 189, 248, 0.22);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    color: #cffafe;
    line-height: 1.35;
  }
  .grid {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
  }
  button {
    border: 1px solid rgba(148, 163, 184, 0.22);
    background: rgba(15, 23, 42, 0.7);
    color: #cbd5e1;
    border-radius: 7px;
    padding: 6px 4px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
  button.active {
    background: linear-gradient(135deg, #38bdf8, #818cf8);
    color: #050914;
    border-color: transparent;
  }
  .row {
    display: flex; gap: 6px; margin-top: 8px;
  }
  .row button { flex: 1; }
</style>
</head>
<body>
  <div class="stage">
    <canvas id="bg"></canvas>
    <div class="hud">
      <span class="pill" id="badge">LIFT · IDLE</span>
      <span class="pill">0.0g VOID</span>
    </div>
    <div id="mascot" title="Click for Zero-G / Pinwheel burst"></div>
  </div>

  <div class="quip" id="quip">“Floating at 0.0g. Cue light set to 100% smug.”</div>

  <div class="grid" id="btns">
    <button data-st="idle">Idle</button>
    <button data-st="walk">Walk</button>
    <button data-st="pinwheel">Pinwheel</button>
    <button data-st="zerog">Zero-G</button>
    <button data-st="working">Coding</button>
    <button data-st="celebrate">Celebrate</button>
  </div>

  <div class="row">
    <button id="stylePx">Chunky 8-Bit</button>
    <button id="styleMn">Hi-Bit</button>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const init = ${initJson};
    const app = { state: 'idle', burst: null, style: init.renderStyle || 'pixel', name: init.callsign || 'LIFT', humor: init.humor ?? 75, t: 0, pose: null };

    const TH = {
      slabDark: '#0F172A', slabMid: '#1E293B', slabLight: '#334155', slabBevel: '#64748B', slabOutline: '#070B16',
      visorBg: '#080E1C', seamLeft: '#38BDF8', seamLeftCore: '#CFFAFE', seamRight: '#818CF8', seamRightCore: '#E0E7FF',
      ledPrimary: '#67E8F9', ledSuccess: '#34D399', ledAlert: '#FB7185', ringLeft: '#38BDF8', ringRight: '#A78BFA', spark: '#A5F3FC', callsign: '#7DD3FC',
    };
    const QUIPS = {
      idle: 'Floating at 0.0g. Cue light set to 100% smug.',
      walk: 'Stepping through the workspace with zero friction.',
      pinwheel: "It's not possible. No, it's necessary. Miller's Planet mode.",
      zerog: 'Gravity is optional around here. Try not to lose slab #3.',
      thinking: 'Analyzing AST across 5 dimensions.',
      working: 'Typing with two 400-lb titanium monolith arms.',
      celebrate: 'Saved clean. Setting self-congratulation to 90%.',
      alert: 'Diagnostics alert. Honesty is 90%, check the Problems tab.',
    };

    const CX = 120, CY = 114, W = 24, H = 112;
    const lerp = (a, b, k) => a + (b - a) * k;
    const lerpAng = (a, b, k) => a + (((((b - a) % 360) + 540) % 360) - 180) * k;
    const mk = (id, x, y, r = 0, p = [0.5, 0.5], sx = 1, sy = 1, g = 0.7) => ({ id, x, y, rotation: r, pivot: p, scaleX: sx, scaleY: sy, fieldGlow: g, width: W, height: H });

    function computePose(st, t) {
      const bx = [-46, -13.5, 13.5, 46];
      let slabs, elev = 0.5, pin = 0, teth = 0, kb = 0, spk = 0;
      if (st === 'idle') {
        const gf = Math.sin(t * 1.8) * 5;
        slabs = [0,1,2,3].map(i => mk(i, bx[i], Math.sin(t*2.1+i*0.65)*3+gf, Math.sin(t*1.4+i*0.65)*1.8));
      } else if (st === 'walk') {
        const s = Math.sin(t*4.6), lf = Math.abs(s), ty = -lf*10+3;
        slabs = [mk(0,bx[0]-2+s*3,ty+Math.max(0,s)*-7,s*24,[0.5,0.16]), mk(1,bx[1],ty,-s*3.5), mk(2,bx[2],ty,-s*3.5), mk(3,bx[3]+2-s*3,ty+Math.max(0,-s)*-7,-s*24,[0.5,0.16])];
      } else if (st === 'pinwheel') {
        const sp = (t*320)%360, hop = -Math.abs(Math.sin(t*7.5))*10-4; pin = 0.9;
        slabs = [0,1,2,3].map(i => { const d = sp+i*90+45, r = d*Math.PI/180; return mk(i, Math.cos(r)*34, Math.sin(r)*34+hop, d+90, [0.5,0.5], 0.95, 0.74, 0.95); });
      } else if (st === 'zerog') {
        const sp = Math.pow(Math.sin(((t*0.42)%1)*Math.PI), 1.35); teth = sp;
        slabs = [mk(0,bx[0]-sp*26,-sp*22,-sp*24), mk(1,bx[1]-sp*5,-sp*6,-sp*4), mk(2,bx[2]+sp*5,sp*5,sp*4), mk(3,bx[3]+sp*26,sp*20,sp*22)];
      } else if (st === 'working') {
        const tL = Math.sin(t*16)*3.5, tR = Math.cos(t*16+0.6)*3.5; kb = 1;
        slabs = [mk(0,bx[0]+6,10+tL*0.7,-28+tL,[0.5,0.25],0.96,0.92), mk(1,bx[1],-3,0), mk(2,bx[2],-3,0), mk(3,bx[3]-6,10+tR*0.7,28-tR,[0.5,0.25],0.96,0.92)];
      } else if (st === 'celebrate') {
        const hp = Math.abs(Math.sin(t*4.8)), hy = -hp*20-4; spk = 0.9;
        slabs = [mk(0,bx[0]-10,hy-12,-(24+hp*12),[0.5,0.8],1,0.95,1), mk(1,bx[1],hy,-hp*2), mk(2,bx[2],hy,hp*2), mk(3,bx[3]+10,hy-12,24+hp*12,[0.5,0.8],1,0.95,1)];
      } else {
        const jx = Math.sin(t*42)*3.2;
        slabs = [mk(0,bx[0]-8+jx,-4,-16), mk(1,bx[1]+jx*0.7,0,-2), mk(2,bx[2]+jx*0.7,0,2), mk(3,bx[3]+8+jx,-4,16)];
      }
      return { state: st, time: t, slabs, elev, pin, teth, kb, spk };
    }

    function interp(a, b, k) {
      if (!a) return b;
      return {
        ...b,
        slabs: [0,1,2,3].map(i => ({ ...b.slabs[i], x: lerp(a.slabs[i].x, b.slabs[i].x, k), y: lerp(a.slabs[i].y, b.slabs[i].y, k), rotation: lerpAng(a.slabs[i].rotation, b.slabs[i].rotation, k) })),
        pin: lerp(a.pin, b.pin, k), teth: lerp(a.teth, b.teth, k), kb: lerp(a.kb, b.kb, k), spk: lerp(a.spk, b.spk, k),
      };
    }

    function renderSvg(pose) {
      const isPx = app.style === 'pixel';
      const [s0, s1, s2, s3] = pose.slabs;
      const led = pose.state === 'celebrate' ? TH.ledSuccess : pose.state === 'alert' ? TH.ledAlert : TH.ledPrimary;
      const tf = s => {
        const px = (s.pivot[0]-0.5)*s.width, py = (s.pivot[1]-0.5)*s.height;
        return \`translate(\${(CX+s.x).toFixed(1)} \${(CY+s.y).toFixed(1)}) translate(\${px.toFixed(1)} \${py.toFixed(1)}) rotate(\${s.rotation.toFixed(1)}) scale(\${s.scaleX} \${s.scaleY}) translate(\${(-px).toFixed(1)} \${(-py).toFixed(1)})\`;
      };
      const ring = isPx
        ? \`<rect x="72" y="196" width="48" height="5" fill="\${TH.ringLeft}"/><rect x="120" y="196" width="48" height="5" fill="\${TH.ringRight}"/>\`
        : \`<ellipse cx="120" cy="198" rx="48" ry="8" fill="none" stroke="\${TH.ringLeft}" stroke-width="3.5"/>\`;
      const seams = pose.pin < 0.35 ? \`<rect x="\${CX+(s0.x+s1.x)/2-3}" y="\${CY+(s0.y+s1.y)/2-42}" width="6" height="84" fill="\${TH.seamLeft}"/><rect x="\${CX+(s2.x+s3.x)/2-3}" y="\${CY+(s2.y+s3.y)/2-42}" width="6" height="84" fill="\${TH.seamRight}"/>\` : '';
      const slabs = pose.slabs.map(s => \`<g transform="\${tf(s)}"><rect x="-12" y="-56" width="24" height="112" fill="\${TH.slabMid}" stroke="\${TH.slabOutline}" stroke-width="1.5"/><rect x="-10" y="-54" width="20" height="6" fill="\${TH.slabLight}"/></g>\`).join('');
      const blink = (pose.time % 4.2) > 4.02;
      const eyes = pose.state === 'celebrate'
        ? \`<path d="M -16 2 L -10 -4 L -4 2 M 4 2 L 10 -4 L 16 2" fill="none" stroke="\${led}" stroke-width="3"/>\`
        : pose.state === 'alert'
          ? \`<rect x="-12" y="-7" width="4" height="9" fill="\${led}"/><rect x="-12" y="4" width="4" height="3" fill="\${led}"/><rect x="8" y="-7" width="4" height="9" fill="\${led}"/><rect x="8" y="4" width="4" height="3" fill="\${led}"/>\`
          : \`<rect x="-14" y="\${blink?-1:-5}" width="8" height="\${blink?3:8}" fill="\${led}"/><rect x="6" y="\${blink?-1:-5}" width="8" height="\${blink?3:8}" fill="\${led}"/><rect x="-6" y="6" width="12" height="2.5" fill="\${led}" opacity="0.85"/>\`;
      const visor = pose.pin < 0.4
        ? \`<g transform="translate(\${CX+(s1.x+s2.x)/2} \${CY+(s1.y+s2.y)/2-22})"><rect x="-27" y="-13" width="54" height="26" fill="\${TH.visorBg}" stroke="\${TH.slabLight}" stroke-width="2"/>\${eyes}</g>\`
        : \`<circle cx="120" cy="110" r="9" fill="\${TH.visorBg}" stroke="\${TH.ledPrimary}" stroke-width="2.5"/>\`;
      const kb = pose.kb > 0.2 ? \`<rect x="78" y="166" width="84" height="8" fill="\${TH.visorBg}" stroke="\${TH.ledPrimary}" stroke-width="1.8"/>\` : '';
      return \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="164" height="164" shape-rendering="\${isPx?'crispEdges':'geometricPrecision'}">\${ring}\${seams}\${slabs}\${visor}\${kb}</svg>\`;
    }

    function drawBg(t) {
      const c = document.getElementById('bg');
      const r = c.getBoundingClientRect();
      if (c.width !== Math.round(r.width) || c.height !== Math.round(r.height)) { c.width = Math.max(200, Math.round(r.width)); c.height = Math.max(150, Math.round(r.height)); }
      const ctx = c.getContext('2d'), w = c.width, h = c.height;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const gx = w * 0.78, gy = h * 0.52, bhR = Math.min(w, h) * 0.34;
      const g = ctx.createRadialGradient(gx, gy, bhR * 0.8, gx, gy, bhR * 2.4);
      g.addColorStop(0, 'rgba(224,242,254,0.4)'); g.addColorStop(0.35, 'rgba(56,189,248,0.24)'); g.addColorStop(0.7, 'rgba(79,70,229,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(-0.22);
      ctx.beginPath(); ctx.arc(0, 0, bhR * 1.12, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(186,230,253,0.75)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, bhR, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, bhR * 2.4, bhR * 0.24, 0, -0.2, Math.PI + 0.2); ctx.strokeStyle = 'rgba(56,189,248,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([28, 8]); ctx.lineDashOffset = -t * 30; ctx.stroke();
      ctx.restore();
    }

    function syncUi() {
      document.getElementById('badge').textContent = app.name + ' · ' + (app.burst || app.state).toUpperCase();
      document.getElementById('quip').textContent = '“' + (QUIPS[app.burst || app.state] || QUIPS.idle) + '”';
      document.querySelectorAll('#btns button').forEach(b => b.classList.toggle('active', b.dataset.st === app.state));
      document.getElementById('stylePx').classList.toggle('active', app.style === 'pixel');
      document.getElementById('styleMn').classList.toggle('active', app.style === 'monolith');
    }

    document.querySelectorAll('#btns button').forEach(b => b.onclick = () => {
      app.state = b.dataset.st; syncUi(); vscode.postMessage({ type: 'stateChange', state: app.state });
    });
    document.getElementById('stylePx').onclick = () => { app.style = 'pixel'; syncUi(); };
    document.getElementById('styleMn').onclick = () => { app.style = 'monolith'; syncUi(); };
    document.getElementById('mascot').onclick = () => {
      app.burst = app.state === 'pinwheel' ? 'zerog' : 'pinwheel'; syncUi();
      setTimeout(() => { app.burst = null; syncUi(); }, 1300);
    };

    window.addEventListener('message', e => {
      const m = e.data;
      if (m.type === 'setState') { app.state = m.state; if (m.config) { app.name = m.config.callsign; app.style = m.config.renderStyle; } syncUi(); }
      if (m.type === 'setConfig' && m.config) { app.name = m.config.callsign; app.style = m.config.renderStyle; syncUi(); }
    });

    syncUi();
    let last = null;
    function tick(now) {
      const dt = last === null ? 0.016 : Math.min(0.05, (now - last) / 1000);
      last = now; app.t += dt;
      const target = computePose(app.burst || app.state, app.t);
      app.pose = interp(app.pose, target, 1 - Math.exp(-dt * 10));
      document.getElementById('mascot').innerHTML = renderSvg(app.pose);
      drawBg(app.t);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  </script>
</body>
</html>`;
}

function activate(context) {
  const provider = new LiftSidebarProvider();
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'antigravityLift.openMascot';
  statusBar.tooltip = 'Antigravity LIFT Mascot — Click to open Zero-G companion';

  let resetTimer = null;

  const setMascotState = (state, revertMs = 0) => {
    const cfg = getConfig();
    const badge = STATUS_BADGES[state] || STATUS_BADGES.idle;
    statusBar.text = `${badge} ${cfg.callsign} · ${state.toUpperCase()}`;
    provider.postState(state);
    if (resetTimer) clearTimeout(resetTimer);
    if (revertMs > 0) {
      resetTimer = setTimeout(() => setMascotState('idle', 0), revertMs);
    }
  };

  provider._onUserState = (st) => {
    const cfg = getConfig();
    statusBar.text = `${STATUS_BADGES[st] || STATUS_BADGES.idle} ${cfg.callsign} · ${st.toUpperCase()}`;
  };

  setMascotState('idle');
  statusBar.show();

  context.subscriptions.push(
    statusBar,
    vscode.window.registerWebviewViewProvider('antigravity.liftView', provider),
    vscode.commands.registerCommand('antigravityLift.openMascot', () => {
      vscode.commands.executeCommand('workbench.view.extension.antigravity-lift');
    }),
    vscode.commands.registerCommand('antigravityLift.triggerPinwheel', () => {
      setMascotState('pinwheel', 3500);
    }),
    vscode.commands.registerCommand('antigravityLift.triggerZeroG', () => {
      setMascotState('zerog', 3500);
    }),
    vscode.commands.registerCommand('antigravityLift.toggleStyle', async () => {
      const cfg = vscode.workspace.getConfiguration('antigravityLift');
      const cur = cfg.get('renderStyle', 'pixel');
      await cfg.update('renderStyle', cur === 'pixel' ? 'monolith' : 'pixel', vscode.ConfigurationTarget.Global);
      provider.postConfig();
    }),
    vscode.workspace.onDidChangeTextDocument(() => {
      setMascotState('working', 2200);
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      const diags = vscode.languages.getDiagnostics(doc.uri);
      const hasError = diags.some((d) => d.severity === vscode.DiagnosticSeverity.Error);
      setMascotState(hasError ? 'alert' : 'celebrate', 2600);
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('antigravityLift')) {
        provider.postConfig();
      }
    }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
