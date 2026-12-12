/* Visual layer: 3D scenes, 2D figures, s-plane maps, block diagrams, image views, time scrubbers.
   Everything here draws; the maths stays in engine.js. Depends on RB, UI. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, f = RB.f, esc = UI.esc;
const VZ = {};
const COL = { x: '#ff6b6b', y: '#3ddc97', z: '#4fb0ff', link: '#dbe6f5', joint: '#ffd166', target: '#ff9f43', ghost: '#50637f', acc: '#3ea6ff', vel: '#c792ea', mute: '#93a5bf', grid: '#1a2a42', ink: '#e2eaf6', good: '#5fd68f', bad: '#ff8a80' };
VZ.COL = COL;
const PAL = ['#3ea6ff', '#ff9f43', '#3ddc97', '#c792ea', '#ff6b6b', '#ffd166', '#7fdbff', '#f78c6c'];
VZ.PAL = PAL;
const VIEW = {}; // remembered view / UI state per key (survives recomputes)
VZ.state = (key, init) => VIEW[key] || (VIEW[key] = init);
const D2R = Math.PI / 180;
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const colOf = (H, j) => [H[0][j], H[1][j], H[2][j]];
const fmt = (x, dp) => f(x, dp == null ? 3 : dp);

/* =========================================================== 3D scene */
function Scene() { this.items = []; }
Scene.prototype = {
  line(a, b, st) { this.items.push({ t: 'line', pts: [a, b], st: st || {} }); return this; },
  path(pts, st) { this.items.push({ t: 'path', pts, st: st || {} }); return this; },
  arrow(a, b, st) { this.items.push({ t: 'arrow', pts: [a, b], st: st || {} }); return this; },
  pt(p, st) { this.items.push({ t: 'pt', pts: [p], st: st || {} }); return this; },
  text(p, s, st) { this.items.push({ t: 'text', pts: [p], s, st: st || {} }); return this; },
  poly(pts, st) { this.items.push({ t: 'poly', pts, st: st || {} }); return this; },
  /* frame from a 4x4 H; size relative to scene radius (rel) or absolute (size) */
  frame(H, label, st) { this.items.push({ t: 'frame', H, label, pts: [colOf(H, 3)], st: st || {} }); return this; },
  joint(H, type, st) { this.items.push({ t: 'joint', H, type, pts: [colOf(H, 3)], st: st || {} }); return this; },
  arc(c, u, w, ang, st) { // arc around centre c starting along unit u, rotating towards unit w (u ⟂ w) by ang radians; radius rel
    this.items.push({ t: 'arc', c, u, w, ang, pts: [c], st: st || {} }); return this; },
  ground(st) { this.items.push({ t: 'ground', pts: [], st: st || {} }); return this; }
};
VZ.Scene = Scene;

VZ.scene = function (el, key, draw, opts) {
  opts = opts || {};
  const st = VZ.state('view:' + key, { yaw: opts.yaw != null ? opts.yaw : 40, pitch: opts.pitch != null ? opts.pitch : 24, zoom: 1, px: 0, py: 0 });
  el.classList.add('s3wrap');
  el.innerHTML = '<div class="s3bar"><button data-v="iso" title="3D view">3D</button><button data-v="xy" title="look down the z-axis">top x–y</button><button data-v="xz" title="look along y">front x–z</button><button data-v="yz" title="look along −x">side y–z</button><button data-v="in">＋</button><button data-v="out">－</button>' +
    '<span class="mute small">drag = rotate · shift-drag = pan</span></div><canvas class="s3"></canvas>' + (opts.legend ? '<div class="s3leg">' + opts.legend + '</div>' : '') + '<div class="s3below"></div>';
  const cv = el.querySelector('canvas');
  let S = new Scene();
  const api = { el, below: el.querySelector('.s3below'), redraw() { S = new Scene(); draw(S, api); render(); }, render: () => render() };
  function basis() {
    const y = st.yaw * D2R, p = st.pitch * D2R;
    const d = [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)];
    const r = [-Math.sin(y), Math.cos(y), 0];
    const u = [-Math.sin(p) * Math.cos(y), -Math.sin(p) * Math.sin(y), Math.cos(p)];
    return { d, r, u };
  }
  function render() {
    const dpr = G.devicePixelRatio || 1; const W = cv.clientWidth || 700, H = cv.clientHeight || 360;
    cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // bounds
    const fit = []; S.items.forEach(it => { if (!it.st.nofit) it.pts.forEach(p => fit.push(p)); });
    if (opts.fitExtra) opts.fitExtra.forEach(p => fit.push(p));
    if (!fit.length) fit.push([0, 0, 0]);
    const c = [0, 1, 2].map(k => (Math.min(...fit.map(p => p[k])) + Math.max(...fit.map(p => p[k]))) / 2);
    let rad = Math.max(...fit.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
    if (!(rad > 1e-9)) rad = opts.minRad || 1; rad = Math.max(rad, opts.minRad || 0);
    const { d, r, u } = basis(); const s = Math.min(W, H) * 0.43 / rad * st.zoom;
    const P = p => { const q = sub3(p, c); return [W / 2 + st.px + s * dot3(q, r), H / 2 + st.py - s * dot3(q, u), dot3(q, d)]; };
    // expand composite items
    const prim = [];
    const pushLine = (a, b, sty, extra) => prim.push(Object.assign({ k: 'line', a, b, z: (dot3(sub3(a, c), d) + dot3(sub3(b, c), d)) / 2, st: sty }, extra || {}));
    for (const it of S.items) {
      const sty = it.st;
      if (it.t === 'line') pushLine(it.pts[0], it.pts[1], sty);
      else if (it.t === 'path') for (let i = 1; i < it.pts.length; i++) pushLine(it.pts[i - 1], it.pts[i], sty);
      else if (it.t === 'arrow') { pushLine(it.pts[0], it.pts[1], sty, { head: true }); if (sty.label) prim.push({ k: 'text', p: it.pts[1], s: sty.label, z: dot3(sub3(it.pts[1], c), d) + 1e-3, st: { color: sty.color, dx: 6, dy: -4, size: sty.lsize } }); }
      else if (it.t === 'pt') prim.push({ k: 'pt', p: it.pts[0], z: dot3(sub3(it.pts[0], c), d), st: sty });
      else if (it.t === 'text') prim.push({ k: 'text', p: it.pts[0], s: it.s, z: dot3(sub3(it.pts[0], c), d) + 1e-3, st: sty });
      else if (it.t === 'poly') prim.push({ k: 'poly', pts: it.pts, z: it.pts.reduce((a, p) => a + dot3(sub3(p, c), d), 0) / it.pts.length - (sty.back ? rad : 0), st: sty });
      else if (it.t === 'frame') {
        const L = sty.size || rad * (sty.rel || 0.22); const o = colOf(it.H, 3);
        ['x', 'y', 'z'].forEach((ax, j) => { const e = add3(o, sc3(colOf(it.H, j), L)); pushLine(o, e, { color: COL[ax], w: sty.w || 2, alpha: sty.alpha, dash: sty.dash }, { head: true }); if (it.label != null && !sty.nolabel) prim.push({ k: 'text', p: e, s: ax + '<sub>' + it.label + '</sub>', z: dot3(sub3(e, c), d) + 1e-3, st: { color: COL[ax], alpha: sty.alpha, dx: 3, dy: -3, size: 11 } }); });
        if (sty.name) prim.push({ k: 'text', p: o, s: sty.name, z: dot3(sub3(o, c), d) + 2e-3, st: { color: sty.ncolor || COL.ink, dx: -8, dy: 14, size: 12, alpha: sty.alpha } });
      } else if (it.t === 'joint') {
        const L = rad * (sty.rel || 0.09); const o = colOf(it.H, 3), zx = colOf(it.H, 2), xx = colOf(it.H, 0), yy = colOf(it.H, 1);
        const col = sty.color || COL.joint, n = 14;
        if (it.type === 'R') {
          const ring = (h) => { const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; pts.push(add3(add3(o, sc3(zx, h)), add3(sc3(xx, L * 0.55 * Math.cos(a)), sc3(yy, L * 0.55 * Math.sin(a))))); } return pts; };
          const r1 = ring(-L * 0.7), r2 = ring(L * 0.7);
          for (let i = 1; i <= n; i++) { pushLine(r1[i - 1], r1[i], { color: col, w: 1.5, alpha: sty.alpha }); pushLine(r2[i - 1], r2[i], { color: col, w: 1.5, alpha: sty.alpha }); }
          for (let i = 0; i < n; i += Math.round(n / 4)) pushLine(r1[i], r2[i], { color: col, w: 1.2, alpha: sty.alpha });
          prim.push({ k: 'poly', pts: r2.slice(0, n), z: dot3(sub3(o, c), d), st: { fill: col, alpha: (sty.alpha || 1) * 0.25 } });
        } else {
          const sq = (h) => [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]].map(([a, b]) => add3(add3(o, sc3(zx, h)), add3(sc3(xx, L * 0.45 * a), sc3(yy, L * 0.45 * b))));
          const s1 = sq(-L * 0.9), s2 = sq(L * 0.9);
          for (let i = 1; i < 5; i++) { pushLine(s1[i - 1], s1[i], { color: col, w: 1.5, alpha: sty.alpha }); pushLine(s2[i - 1], s2[i], { color: col, w: 1.5, alpha: sty.alpha }); pushLine(s1[i], s2[i], { color: col, w: 1.2, alpha: sty.alpha }); }
          prim.push({ k: 'poly', pts: s2.slice(0, 4), z: dot3(sub3(o, c), d), st: { fill: col, alpha: (sty.alpha || 1) * 0.25 } });
        }
        if (sty.label) prim.push({ k: 'text', p: o, s: sty.label, z: dot3(sub3(o, c), d) + 2e-3, st: { color: col, dx: 8, dy: 12, size: 12 } });
      } else if (it.t === 'arc') {
        const R = rad * (sty.rel || 0.12); const n = Math.max(6, Math.ceil(Math.abs(it.ang) / 0.12)); const pts = [];
        for (let i = 0; i <= n; i++) { const a = it.ang * i / n; pts.push(add3(it.c, add3(sc3(it.u, R * Math.cos(a)), sc3(it.w, R * Math.sin(a))))); }
        for (let i = 1; i <= n; i++) pushLine(pts[i - 1], pts[i], { color: sty.color || COL.joint, w: 1.5 }, i === n && Math.abs(it.ang) > 0.05 ? { head: true, hs: 6 } : null);
        if (sty.label) { const m = pts[Math.floor(n / 2)]; prim.push({ k: 'text', p: m, s: sty.label, z: 1e9, st: { color: sty.color || COL.joint, dx: 4, dy: -4, size: 12 } }); }
      } else if (it.t === 'ground') {
        const g = sty.size || rad * 1.1, stp = sty.step || niceStep(g / 4); const z0 = sty.z || 0; const cx = Math.round(c[0] / stp) * stp, cy = Math.round(c[1] / stp) * stp;
        for (let k = -4; k <= 4; k++) { pushLine([cx + k * stp, cy - 4 * stp, z0], [cx + k * stp, cy + 4 * stp, z0], { color: COL.grid, w: 1, back: true }); pushLine([cx - 4 * stp, cy + k * stp, z0], [cx + 4 * stp, cy + k * stp, z0], { color: COL.grid, w: 1, back: true }); }
      }
    }
    prim.forEach(p => { if (p.st && p.st.back) p.z -= 1e6; if (p.st && p.st.front) p.z += 1e6; });
    prim.sort((a, b) => a.z - b.z);
    for (const p of prim) {
      const sty = p.st || {}; ctx.globalAlpha = sty.alpha == null ? 1 : sty.alpha;
      if (p.k === 'line') {
        const A = P(p.a), B = P(p.b); ctx.strokeStyle = sty.color || COL.link; ctx.lineWidth = sty.w || 2; ctx.lineCap = 'round'; ctx.setLineDash(sty.dash ? [6, 5] : []);
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); ctx.setLineDash([]);
        if (p.head) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L > 3) { const hs = Math.min(p.hs || 9, L * 0.45), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L; ctx.fillStyle = sty.color || COL.link; ctx.beginPath(); ctx.moveTo(B[0], B[1]); ctx.lineTo(B[0] - hs * ux - hs * 0.45 * uy, B[1] - hs * uy + hs * 0.45 * ux); ctx.lineTo(B[0] - hs * ux + hs * 0.45 * uy, B[1] - hs * uy - hs * 0.45 * ux); ctx.closePath(); ctx.fill(); } }
      } else if (p.k === 'pt') {
        const A = P(p.p); ctx.fillStyle = sty.color || COL.target; ctx.beginPath();
        if (sty.shape === 'x') { ctx.strokeStyle = sty.color || COL.target; ctx.lineWidth = 2.5; const r = sty.r || 6; ctx.moveTo(A[0] - r, A[1] - r); ctx.lineTo(A[0] + r, A[1] + r); ctx.moveTo(A[0] + r, A[1] - r); ctx.lineTo(A[0] - r, A[1] + r); ctx.stroke(); }
        else { ctx.arc(A[0], A[1], sty.r || 4.5, 0, 7); ctx.fill(); if (sty.ring) { ctx.strokeStyle = sty.ring; ctx.lineWidth = 2; ctx.stroke(); } }
        if (sty.label) drawLabel(ctx, sty.label, A[0] + (sty.dx != null ? sty.dx : 7), A[1] + (sty.dy != null ? sty.dy : -7), sty.lcolor || sty.color || COL.ink, sty.size || 12);
      } else if (p.k === 'text') { const A = P(p.p); drawLabel(ctx, p.s, A[0] + (sty.dx || 0), A[1] + (sty.dy || 0), sty.color || COL.ink, sty.size || 12, sty.align); }
      else if (p.k === 'poly') { const Q = p.pts.map(P); ctx.beginPath(); Q.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); if (sty.fill) { ctx.fillStyle = sty.fill; ctx.globalAlpha = (sty.alpha == null ? 0.25 : sty.alpha); ctx.fill(); } if (sty.stroke) { ctx.globalAlpha = 1; ctx.strokeStyle = sty.stroke; ctx.lineWidth = sty.w || 1.2; ctx.stroke(); } }
    }
    ctx.globalAlpha = 1;
    // little orientation gizmo
    const gx = 34, gy = H - 30, gl = 20;
    ['x', 'y', 'z'].forEach((ax, j) => { const e = [0, 0, 0]; e[j] = 1; const X = gx + gl * dot3(e, r), Y = gy - gl * dot3(e, u); ctx.strokeStyle = COL[ax]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(X, Y); ctx.stroke(); ctx.fillStyle = COL[ax]; ctx.font = '11px system-ui'; ctx.fillText(ax, X + 2, Y + 3); });
  }
  const VIEWS = { iso: [40, 24], xy: [-90, 90], xz: [-90, 0], yz: [0, 0] };
  el.querySelector('.s3bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const v = b.dataset.v;
    if (VIEWS[v]) { [st.yaw, st.pitch] = VIEWS[v]; st.px = st.py = 0; st.zoom = 1; } else if (v === 'in') st.zoom *= 1.25; else if (v === 'out') st.zoom /= 1.25; render(); });
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) { st.px += dx; st.py += dy; } else { st.yaw -= dx * 0.5; st.pitch = Math.max(-90, Math.min(90, st.pitch + dy * 0.5)); } render(); });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); st.zoom *= e.deltaY < 0 ? 1.12 : 1 / 1.12; render(); }, { passive: false });
  api.redraw();
  return api;
};
function niceStep(x) { const p = Math.pow(10, Math.floor(Math.log10(x))); const m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
VZ.niceStep = niceStep;
function drawLabel(ctx, s, x, y, color, size, align) {
  // supports <sub>..</sub> minimal markup
  ctx.font = (size || 12) + 'px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left';
  const parts = String(s).split(/(<sub>.*?<\/sub>|<sup>.*?<\/sup>)/).filter(x => x);
  const segs = parts.map(p => { const m = /^<(sub|sup)>(.*)<\/\1>$/.exec(p); return m ? { t: m[2], k: m[1] } : { t: p.replace(/<[^>]+>/g, ''), k: '' }; });
  const sz = k => k ? Math.round((size || 12) * 0.78) : (size || 12);
  let w = 0; segs.forEach(sg => { ctx.font = sz(sg.k) + 'px "Segoe UI", system-ui, sans-serif'; w += ctx.measureText(sg.t).width; });
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.lineJoin = 'round';
  for (const sg of segs) {
    ctx.font = sz(sg.k) + 'px "Segoe UI", system-ui, sans-serif'; const yy = y + (sg.k === 'sub' ? 4 : sg.k === 'sup' ? -5 : 0);
    ctx.strokeStyle = 'rgba(10,19,34,0.85)'; ctx.lineWidth = 3; ctx.strokeText(sg.t, cx, yy); ctx.fillStyle = color; ctx.fillText(sg.t, cx, yy); cx += ctx.measureText(sg.t).width;
  }
}

/* robot arm from DH rows (joint values already in the rows) */
VZ.drawArm = function (S, rows, st) {
  st = st || {}; const { Ts } = RB.fk(rows); const n = rows.length; const a = st.alpha;
  const lc = st.color || COL.link;
  if (!st.noBase) S.frame(Ts[0], '0', { rel: 0.2, alpha: a, name: st.ghost ? null : '' });
  for (let i = 0; i < n; i++) {
    const o0 = colOf(Ts[i], 3), z0 = colOf(Ts[i], 2), mid = add3(o0, sc3(z0, rows[i].d)), o1 = colOf(Ts[i + 1], 3);
    S.line(o0, mid, { color: lc, w: st.w || 5, alpha: a }); S.line(mid, o1, { color: lc, w: st.w || 5, alpha: a });
    S.joint(Ts[i], rows[i].type, { alpha: a, color: st.jcolor, label: st.ghost ? null : (rows[i].type === 'R' ? 'θ' : 'd') + '<sub>' + (i + 1) + '</sub>' });
  }
  if (!st.ghost) { for (let i = 1; i < n; i++) if (st.allFrames) S.frame(Ts[i], i, { rel: 0.12, alpha: 0.55, w: 1.5 }); S.frame(Ts[n], n, { rel: 0.17 }); S.pt(colOf(Ts[n], 3), { color: lc, r: 4, label: st.eeLabel || null }); }
  else S.pt(colOf(Ts[n], 3), { color: lc, r: 3.5, alpha: a });
  return Ts;
};

/* =========================================================== 2D figure (SVG) */
function Fig(opts) { this.items = []; this.pts = []; this.o = opts || {}; }
Fig.prototype = {
  _p(...ps) { ps.forEach(p => p && isFinite(p[0]) && isFinite(p[1]) && this.pts.push(p)); },
  line(a, b, st) { this.items.push(['line', a, b, st || {}]); if (!(st && st.nofit)) this._p(a, b); return this; },
  path(pts, st) { this.items.push(['path', pts, st || {}]); if (!(st && st.nofit)) this._p(...pts); return this; },
  arrow(a, b, st) { this.items.push(['arrow', a, b, st || {}]); if (!(st && st.nofit)) this._p(a, b); return this; },
  circle(c, r, st) { this.items.push(['circle', c, r, st || {}]); if (!(st && st.nofit)) this._p([c[0] - r, c[1] - r], [c[0] + r, c[1] + r]); return this; },
  dot(c, st) { this.items.push(['dot', c, st || {}]); this._p(c); return this; },
  text(p, s, st) { this.items.push(['text', p, s, st || {}]); if (st && st.fit) this._p(p); return this; },
  arc(c, rpx, a0, a1, st) { this.items.push(['arc', c, rpx, a0, a1, st || {}]); this._p(c); return this; },
  poly(pts, st) { this.items.push(['poly', pts, st || {}]); if (!(st && st.nofit)) this._p(...pts); return this; },
  dim(a, b, label, st) { this.items.push(['dim', a, b, label, st || {}]); this._p(a, b); return this; },
  render(W, H) {
    const o = this.o; W = W || o.W || 420; H = H || o.H || 300; const m = o.margin != null ? o.margin : 28;
    const pts = this.pts.concat(o.extra || []); if (!pts.length) pts.push([0, 0], [1, 1]);
    let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    if (x1 - x0 < 1e-9) { x0 -= 1; x1 += 1; } if (y1 - y0 < 1e-9) { y0 -= 0.5; y1 += 0.5; }
    let sx = (W - 2 * m) / (x1 - x0), sy = (H - 2 * m) / (y1 - y0);
    if (o.equal !== false) { const s = Math.min(sx, sy); sx = sy = s; }
    const ox = (W - (x1 - x0) * sx) / 2, oy = (H - (y1 - y0) * sy) / 2;
    const X = x => ox + (x - x0) * sx, Y = o.yDown ? (y => oy + (y - y0) * sy) : (y => H - oy - (y - y0) * sy);
    const P = p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1);
    const sty = s => 'stroke="' + (s.color || COL.link) + '" stroke-width="' + (s.w || 2) + '"' + (s.dash ? ' stroke-dasharray="' + (s.dash === true ? '6 5' : s.dash) + '"' : '') + (s.alpha != null ? ' opacity="' + s.alpha + '"' : '');
    const head = (ax, ay, bx, by, col, hs) => { const L = Math.hypot(bx - ax, by - ay); if (L < 2) return ''; hs = Math.min(hs || 9, L * 0.5); const ux = (bx - ax) / L, uy = (by - ay) / L; return '<polygon fill="' + col + '" points="' + bx.toFixed(1) + ',' + by.toFixed(1) + ' ' + (bx - hs * ux - hs * 0.45 * uy).toFixed(1) + ',' + (by - hs * uy + hs * 0.45 * ux).toFixed(1) + ' ' + (bx - hs * ux + hs * 0.45 * uy).toFixed(1) + ',' + (by - hs * uy - hs * 0.45 * ux).toFixed(1) + '"/>'; };
    const txt = (x, y, s, st) => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + (st.color || COL.ink) + '" font-size="' + (st.size || 12) + '" text-anchor="' + (st.anchor || 'start') + '"' + (st.bold ? ' font-weight="600"' : '') + (st.alpha != null ? ' opacity="' + st.alpha + '"' : '') + ' paint-order="stroke" stroke="#0a1322" stroke-width="3" stroke-linejoin="round">' + svgText(s) + '</text>';
    let out = '';
    if (o.grid) { const st = niceStep((x1 - x0) / 6); for (let v = Math.ceil(x0 / st) * st; v <= x1; v += st) out += '<line x1="' + X(v) + '" y1="' + Y(y0) + '" x2="' + X(v) + '" y2="' + Y(y1) + '" stroke="' + COL.grid + '"/>'; const sy2 = niceStep((y1 - y0) / 5); for (let v = Math.ceil(y0 / sy2) * sy2; v <= y1; v += sy2) out += '<line x1="' + X(x0) + '" y1="' + Y(v) + '" x2="' + X(x1) + '" y2="' + Y(v) + '" stroke="' + COL.grid + '"/>'; }
    for (const it of this.items) {
      const k = it[0];
      if (k === 'line') out += '<line x1="' + X(it[1][0]) + '" y1="' + Y(it[1][1]) + '" x2="' + X(it[2][0]) + '" y2="' + Y(it[2][1]) + '" ' + sty(it[3]) + ' stroke-linecap="round"/>';
      else if (k === 'path') out += '<polyline fill="none" points="' + it[1].map(P).join(' ') + '" ' + sty(it[2]) + ' stroke-linejoin="round" stroke-linecap="round"/>';
      else if (k === 'arrow') { const s = it[3]; out += '<line x1="' + X(it[1][0]) + '" y1="' + Y(it[1][1]) + '" x2="' + X(it[2][0]) + '" y2="' + Y(it[2][1]) + '" ' + sty(s) + '/>' + head(X(it[1][0]), Y(it[1][1]), X(it[2][0]), Y(it[2][1]), s.color || COL.link, s.hs); if (s.label) out += txt(X(it[2][0]) + (s.dx != null ? s.dx : 5), Y(it[2][1]) + (s.dy != null ? s.dy : -5), s.label, { color: s.lcolor || s.color, size: s.size, anchor: s.anchor }); }
      else if (k === 'circle') { const s = it[3]; out += '<ellipse cx="' + X(it[1][0]) + '" cy="' + Y(it[1][1]) + '" rx="' + (it[2] * sx).toFixed(1) + '" ry="' + (it[2] * sy).toFixed(1) + '" fill="' + (s.fill || 'none') + '"' + (s.fillAlpha != null ? ' fill-opacity="' + s.fillAlpha + '"' : '') + ' ' + sty(s) + '/>'; }
      else if (k === 'dot') { const s = it[2]; const x = X(it[1][0]), y = Y(it[1][1]); if (s.shape === 'x') { const r = s.r || 6; out += '<path d="M' + (x - r) + ',' + (y - r) + 'L' + (x + r) + ',' + (y + r) + 'M' + (x + r) + ',' + (y - r) + 'L' + (x - r) + ',' + (y + r) + '" stroke="' + (s.color || COL.target) + '" stroke-width="2.5"/>'; } else if (s.shape === 'o') out += '<circle cx="' + x + '" cy="' + y + '" r="' + (s.r || 5) + '" fill="none" stroke="' + (s.color || COL.target) + '" stroke-width="2"/>'; else out += '<circle cx="' + x + '" cy="' + y + '" r="' + (s.r || 4.5) + '" fill="' + (s.color || COL.target) + '"' + (s.ring ? ' stroke="' + s.ring + '" stroke-width="2"' : '') + '/>'; if (s.label) out += txt(x + (s.dx != null ? s.dx : 7), y + (s.dy != null ? s.dy : -7), s.label, { color: s.lcolor || s.color || COL.ink, size: s.size, anchor: s.anchor, bold: s.bold }); }
      else if (k === 'text') { const s = it[3]; out += txt(X(it[1][0]) + (s.dx || 0), Y(it[1][1]) + (s.dy || 0), it[2], s); }
      else if (k === 'arc') { const [, c, R, a0, a1, s] = it; const cx = X(c[0]), cy = Y(c[1]); const sgn = o.yDown ? 1 : -1; const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.08)); const ps = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; ps.push([cx + R * Math.cos(a), cy + sgn * R * Math.sin(a)]); }
        out += '<polyline fill="none" points="' + ps.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" stroke="' + (s.color || COL.joint) + '" stroke-width="' + (s.w || 1.8) + '"/>';
        if (Math.abs(a1 - a0) > 0.06 && !s.nohead) { const p1 = ps[ps.length - 2], p2 = ps[ps.length - 1]; out += head(p1[0] - (p2[0] - p1[0]) * 3, p1[1] - (p2[1] - p1[1]) * 3, p2[0], p2[1], s.color || COL.joint, 7); }
        if (s.label && (Math.abs(a1 - a0) > 0.035 || s.always)) { const am = (a0 + a1) / 2, rr = R + (s.lr || 14); out += txt(cx + rr * Math.cos(am), cy + sgn * rr * Math.sin(am) + 4, s.label, { color: s.color || COL.joint, size: s.size || 12, anchor: 'middle', bold: true }); } }
      else if (k === 'poly') { const s = it[2]; out += '<polygon points="' + it[1].map(P).join(' ') + '" fill="' + (s.fill || 'none') + '" fill-opacity="' + (s.fillAlpha != null ? s.fillAlpha : 0.2) + '" stroke="' + (s.color || 'none') + '" stroke-width="' + (s.w || 1) + '"' + (s.dash ? ' stroke-dasharray="5 4"' : '') + '/>'; }
      else if (k === 'dim') { const [, a, b, lab, s] = it; const ax = X(a[0]), ay = Y(a[1]), bx = X(b[0]), by = Y(b[1]); const L = Math.hypot(bx - ax, by - ay) || 1; const nx = -(by - ay) / L * (s.off || 14), ny = (bx - ax) / L * (s.off || 14); const col = s.color || COL.mute;
        out += '<line x1="' + (ax + nx) + '" y1="' + (ay + ny) + '" x2="' + (bx + nx) + '" y2="' + (by + ny) + '" stroke="' + col + '" stroke-width="1.2"/>' + head(bx + nx, by + ny, ax + nx, ay + ny, col, 6) + head(ax + nx, ay + ny, bx + nx, by + ny, col, 6) +
          '<line x1="' + ax + '" y1="' + ay + '" x2="' + (ax + nx * 1.3) + '" y2="' + (ay + ny * 1.3) + '" stroke="' + col + '" stroke-width="0.8" stroke-dasharray="2 2"/><line x1="' + bx + '" y1="' + by + '" x2="' + (bx + nx * 1.3) + '" y2="' + (by + ny * 1.3) + '" stroke="' + col + '" stroke-width="0.8" stroke-dasharray="2 2"/>' +
          txt((ax + bx) / 2 + nx * 1.9, (ay + by) / 2 + ny * 1.9 + 4, lab, { color: s.lcolor || col, size: s.size || 12, anchor: 'middle', bold: s.bold }); }
    }
    return '<svg class="fig" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + W + 'px">' + out + '</svg>';
  }
};
function svgText(s) { // allow <sub>/<sup>/<b> in labels
  return String(s).replace(/<sub>(.*?)<\/sub>/g, '<tspan dy="4" font-size="0.75em">$1</tspan><tspan dy="-4"></tspan>').replace(/<sup>(.*?)<\/sup>/g, '<tspan dy="-6" font-size="0.75em">$1</tspan><tspan dy="6"></tspan>').replace(/<\/?b>/g, '').replace(/&(?!amp;|lt;|gt;|#)/g, '&amp;');
}
VZ.Fig = Fig;
VZ.fig = opts => new Fig(opts);

/* planar arm into a Fig: joints at points P[0..n], with optional angle arcs */
VZ.arm2d = function (F, P, st) {
  st = st || {}; const col = st.color || COL.link;
  for (let i = 1; i < P.length; i++) F.line(P[i - 1], P[i], { color: col, w: st.w || 6, alpha: st.alpha });
  P.slice(0, -1).forEach((p, i) => F.dot(p, { color: i === 0 ? COL.mute : COL.joint, r: st.ghost ? 4 : 6, ring: st.ghost ? null : '#0a1322' }));
  F.dot(P[P.length - 1], { color: col, r: st.ghost ? 3 : 4.5 });
};

/* =========================================================== s-plane pole/zero map (canvas) */
VZ.pzmap = function (el, poles, zeros, opts) {
  opts = opts || {}; zeros = zeros || [];
  el.innerHTML = '<div class="vtitle">' + (opts.title || 's-plane: poles × and zeros ○') + '</div><canvas class="pz"></canvas>';
  const cv = el.querySelector('canvas');
  const draw = () => {
    const dpr = G.devicePixelRatio || 1, W = cv.clientWidth || 380, H = cv.clientHeight || 250; cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const all = poles.concat(zeros).filter(p => isFinite(p[0]) && isFinite(p[1]));
    let xr = Math.max(1e-3, ...all.map(p => Math.abs(p[0]))), yr = Math.max(...all.map(p => Math.abs(p[1])), 0);
    let x0 = Math.min(0, ...all.map(p => p[0])) - 0.15 * xr, x1 = Math.max(0, ...all.map(p => p[0])) + 0.15 * xr;
    if (x1 < 0.12 * (x1 - x0)) x1 = 0.12 * (x1 - x0);
    yr = Math.max(yr * 1.25, (x1 - x0) * 0.3); const y0 = -yr, y1 = yr;
    const L = 46, R = 10, T = 10, B = 26;
    const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
    ctx.fillStyle = 'rgba(61,220,151,0.07)'; ctx.fillRect(L, T, X(0) - L, H - T - B); ctx.fillStyle = 'rgba(255,107,107,0.08)'; ctx.fillRect(X(0), T, W - R - X(0), H - T - B);
    ctx.font = '11px system-ui'; ctx.fillStyle = '#5fd68f'; ctx.textAlign = 'left'; ctx.fillText('stable', L + 4, T + 12); ctx.fillStyle = '#ff8a80'; ctx.textAlign = 'right'; ctx.fillText('unstable', W - R - 3, T + 12);
    const tk = (a, b, n) => { const st = niceStep((b - a) / n); const o = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) o.push(+v.toPrecision(10)); return o; };
    ctx.strokeStyle = '#22344f'; ctx.lineWidth = 1; ctx.fillStyle = '#93a5bf';
    tk(x0, x1, 6).forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), T); ctx.lineTo(X(v), H - B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(f(v, 3), X(v), H - B + 14); });
    tk(y0, y1, 4).forEach(v => { ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(W - R, Y(v)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(f(v, 3), L - 4, Y(v) + 4); });
    ctx.strokeStyle = '#7b8fae'; ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(W - R, Y(0)); ctx.moveTo(X(0), T); ctx.lineTo(X(0), H - B); ctx.stroke();
    ctx.fillStyle = '#93a5bf'; ctx.textAlign = 'right'; ctx.fillText('Re', W - R - 2, Y(0) - 4); ctx.textAlign = 'left'; ctx.fillText('Im', X(0) + 4, T + 24);
    if (opts.zeta) { // constant damping ray
      const th = Math.acos(Math.min(1, opts.zeta)); ctx.strokeStyle = '#ffd16688'; ctx.setLineDash([4, 4]); const Rr = Math.hypot(x1 - x0, y1 - y0); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(-Rr * Math.cos(th)), Y(Rr * Math.sin(th))); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(-Rr * Math.cos(th)), Y(-Rr * Math.sin(th))); ctx.stroke(); ctx.setLineDash([]);
    }
    const lab = (p, i, arr) => arr.length <= 6;
    zeros.forEach(z => { ctx.strokeStyle = '#3ddc97'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(z[0]), Y(z[1]), 6, 0, 7); ctx.stroke(); });
    poles.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); ctx.strokeStyle = p[0] < -1e-9 ? '#ff9f43' : '#ff6b6b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke(); if (lab(p, i, poles) && p[1] >= -1e-9) drawLabel(ctx, RB.fc(p, 3), x + 8, y - 8, '#ffcf99', 11); });
  };
  draw(); return { draw };
};

/* =========================================================== block diagrams (SVG)
   main: [{k:'in'|'out', t}, {k:'sum', id, signs:{left:'+', bottom:'−', top:'+'}}, {k:'box', t}, {k:'lab', t} (signal name on the wire)]
   links: [{from: i (tap on the wire after node i), to: j (sum node), side:'below'|'above', lvl, box:'H', sign}]
   ins:   [{to: j, side:'above'|'below', t:'D', box:'G_d'}] */
VZ.diagram = function (main, links, ins) {
  links = links || []; ins = ins || [];
  const tw = s => Math.max(14, String(s).replace(/<[^>]+>/g, '').length * 7.9);
  const lvA = Math.max(0, ...links.filter(l => l.side === 'above').map(l => l.lvl || 1), ...ins.filter(i => i.side !== 'below').map(i => i.box ? 2 : 1));
  const lvB = Math.max(0, ...links.filter(l => l.side !== 'above').map(l => l.lvl || 1), ...ins.filter(i => i.side === 'below').map(i => i.box ? 2 : 1));
  const Y0 = 30 + 48 * lvA + (ins.some(i => i.side !== 'below') ? 6 : 0), BH = 30, R = 11;
  let x = 8; const nodes = [];
  for (const n of main) {
    if (n.k === 'in') { const w = tw(n.t) + 4; nodes.push({ n, x0: x, x1: x + w, cx: x + w / 2 }); x += w + 10; }
    else if (n.k === 'out') { x += 14; const w = tw(n.t) + 4; nodes.push({ n, x0: x, x1: x + w, cx: x + w / 2 }); x += w; }
    else if (n.k === 'sum') { x += 26; nodes.push({ n, x0: x, x1: x + 2 * R, cx: x + R }); x += 2 * R; }
    else if (n.k === 'box') { x += 28; const w = Math.min(230, tw(n.t) + 18); nodes.push({ n, x0: x, x1: x + w, cx: x + w / 2 }); x += w; }
    else if (n.k === 'lab') { const w = tw(n.t); x += 10; nodes.push({ n, x0: x, x1: x + w, cx: x + w / 2, lab: true }); x += w; }
  }
  const W = x + 10, H = Y0 + 48 * lvB + 28;
  let s = '';
  const ar = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; return '<polygon fill="#c9d6ea" points="' + x2 + ',' + y2 + ' ' + (x2 - 8 * ux - 4 * uy) + ',' + (y2 - 8 * uy + 4 * ux) + ' ' + (x2 - 8 * ux + 4 * uy) + ',' + (y2 - 8 * uy - 4 * ux) + '"/>'; };
  const wire = (pts, arrow) => '<polyline fill="none" stroke="#c9d6ea" stroke-width="1.6" points="' + pts.map(p => p.join(',')).join(' ') + '"/>' + (arrow ? ar(...pts[pts.length - 2], ...pts[pts.length - 1]) : '');
  const T = (x, y, t, st) => '<text x="' + x + '" y="' + y + '" fill="' + ((st && st.color) || COL.ink) + '" font-size="' + ((st && st.size) || 13) + '" text-anchor="' + ((st && st.anchor) || 'middle') + '" font-family="Consolas,Menlo,monospace">' + svgText(esc(t).replace(/&lt;(\/?)(sub|sup)&gt;/g, '<$1$2>')) + '</text>';
  // main wires
  for (let i = 1; i < nodes.length; i++) { const a = nodes[i - 1], b = nodes[i]; if (b.lab) continue; const from = nodes[i - 1].lab ? nodes[i - 2] : a; s += wire([[from.x1, Y0], [b.x0, Y0]], true); }
  nodes.forEach(nd => {
    const n = nd.n;
    if (n.k === 'in') s += T(nd.cx, Y0 + 5, n.t, { color: '#7cc4ff' });
    else if (n.k === 'out') s += T(nd.cx, Y0 + 5, n.t, { color: '#7cc4ff' });
    else if (n.k === 'box') s += '<rect x="' + nd.x0 + '" y="' + (Y0 - BH / 2) + '" width="' + (nd.x1 - nd.x0) + '" height="' + BH + '" rx="5" fill="#16314f" stroke="' + (n.color || '#3ea6ff') + '" stroke-width="1.5"/>' + T(nd.cx, Y0 + 5, n.t.length > 32 ? n.t.slice(0, 31) + '…' : n.t) + (n.cap ? T(nd.cx, Y0 - BH / 2 - 9, n.cap, { size: 11, color: COL.mute }) : '');
    else if (n.k === 'sum') { s += '<circle cx="' + nd.cx + '" cy="' + Y0 + '" r="' + R + '" fill="#0e1a2c" stroke="#c9d6ea" stroke-width="1.6"/><path d="M' + (nd.cx - 5) + ',' + Y0 + 'h10M' + nd.cx + ',' + (Y0 - 5) + 'v10" stroke="#c9d6ea" stroke-width="1.2"/>'; const sg = n.signs || {}; if (sg.left) s += T(nd.x0 - 6, Y0 - 6, sg.left, { size: 13, color: '#ffd166' }); }
    else if (n.k === 'lab') s += T(nd.cx, Y0 - 6, n.t, { size: 12, color: COL.mute });
  });
  const tapX = i => { let j = i + 1; while (nodes[j] && nodes[j].lab) j++; const a = nodes[i], b = nodes[j] || { x0: a.x1 + 20 }; return (a.x1 + b.x0) / 2; };
  for (const l of links) {
    const tx = tapX(l.from), sm = nodes[l.to], dir = l.side === 'above' ? -1 : 1, yy = Y0 + dir * 48 * (l.lvl || 1);
    s += '<circle cx="' + tx + '" cy="' + Y0 + '" r="3" fill="#c9d6ea"/>';
    const RR = sm.n.k === 'box' ? BH / 2 : R; const ex = l.dx || 0;
    if (l.box) { const w = Math.min(200, tw(l.box) + 18), bx = (tx + sm.cx) / 2 - w / 2; s += wire([[tx, Y0], [tx, yy], [bx + (tx > sm.cx ? w : 0), yy]], true) + '<rect x="' + bx + '" y="' + (yy - BH / 2) + '" width="' + w + '" height="' + BH + '" rx="5" fill="#16314f" stroke="' + (l.color || '#3ea6ff') + '" stroke-width="1.5"/>' + T(bx + w / 2, yy + 5, l.box) + wire([[bx + (tx > sm.cx ? 0 : w), yy], [sm.cx + ex, yy], [sm.cx + ex, Y0 + dir * RR]], true); }
    else s += wire([[tx, Y0], [tx, yy], [sm.cx + ex, yy], [sm.cx + ex, Y0 + dir * RR]], true);
    if (l.sign) s += T(sm.cx + 10, Y0 - dir * (R + 4) + (dir > 0 ? 9 : 0), l.sign, { size: 13, color: '#ffd166', anchor: 'start' });
    if (l.t) s += T((tx + sm.cx) / 2, yy + (dir > 0 ? 16 : -8) + (l.box ? dir * 14 : 0), l.t, { size: 11, color: COL.mute });
  }
  for (const d of ins) {
    const sm = nodes[d.to], dir = d.side === 'below' ? 1 : -1, ytop = Y0 + dir * (d.box ? 92 : 44);
    s += T(sm.cx, ytop + (dir < 0 ? -4 : 14), d.t, { color: '#7cc4ff' });
    const RR = sm.n.k === 'box' ? BH / 2 : R;
    if (d.box) { const w = Math.min(170, tw(d.box) + 16), yb = Y0 + dir * 46; s += '<rect x="' + (sm.cx - w / 2) + '" y="' + (yb - BH / 2) + '" width="' + w + '" height="' + BH + '" rx="5" fill="#16314f" stroke="#3ea6ff" stroke-width="1.5"/>' + T(sm.cx, yb + 5, d.box) + wire([[sm.cx, ytop + (dir < 0 ? 4 : -4)], [sm.cx, yb + dir * BH / 2]], true) + wire([[sm.cx, yb - dir * BH / 2], [sm.cx, Y0 + dir * RR]], true); }
    else s += wire([[sm.cx, ytop + (dir < 0 ? 4 : -4)], [sm.cx, Y0 + dir * RR]], true);
    if (d.sign) s += T(sm.cx + 10, Y0 + dir * (R + 6) + (dir > 0 ? 8 : 0), d.sign, { size: 13, color: '#ffd166', anchor: 'start' });
  }
  return '<svg class="diag" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + W + 'px">' + s + '</svg>';
};

/* =========================================================== image plane view
   cam {lambda, ax, ay, or, oc}; conv 'course' | 'plus'. Drawn as seen from behind the camera:
   camera x to the right, camera y down (so the r and c arrows show the sign convention). */
VZ.image = function (cam, items, opts) {
  opts = opts || {}; const conv = opts.conv || 'course', sg = conv === 'plus' ? 1 : -1;
  const uv = ([r, c]) => [sg * (r - cam.or) / cam.ax, sg * (c - cam.oc) / cam.ay]; // mm on the image plane
  const F = new Fig({ yDown: true, W: opts.W || 440, H: opts.H || 330, margin: 30 });
  const Wp = opts.size ? opts.size[0] : 2 * cam.or, Hp = opts.size ? opts.size[1] : 2 * cam.oc;
  const corners = [[0, 0], [Wp, 0], [Wp, Hp], [0, Hp]].map(uv);
  const nf = !!opts.crop;
  F.poly(corners, { fill: '#0e2138', fillAlpha: 1, color: '#2f4d75', w: 1.5, nofit: nf });
  // axes of pixel coordinates at pixel (0,0)
  const o = uv([0, 0]), er = uv([Math.min(Wp, Hp) * 0.3, 0]), ec = uv([0, Math.min(Wp, Hp) * 0.3]);
  if (!nf) { F.arrow(o, er, { color: '#ffd166', w: 2, label: 'r', size: 13 }); F.arrow(o, ec, { color: '#ffd166', w: 2, label: 'c', size: 13 });
  F.text(o, '(0, 0)', { color: COL.mute, size: 11, dx: -4, dy: -6, anchor: 'end' }); }
  else { const c0 = uv([cam.or, cam.oc]); const d = uv([cam.or + 12, cam.oc]), e = uv([cam.or, cam.oc + 12]); F.arrow(c0, [c0[0] + (d[0] - c0[0]) * 2, c0[1] + (d[1] - c0[1]) * 2], { color: '#ffd166', w: 2, label: 'r', size: 12, nofit: true }); F.arrow(c0, [c0[0] + (e[0] - c0[0]) * 2, c0[1] + (e[1] - c0[1]) * 2], { color: '#ffd166', w: 2, label: 'c', size: 12, nofit: true }); }
  // principal point and camera axes
  const len = Math.min(Wp / cam.ax, Hp / cam.ay) * 0.18;
  if (!nf) { F.arrow([0, 0], [len, 0], { color: COL.x, w: 1.6, label: 'x<sub>c</sub>', size: 11 }); F.arrow([0, 0], [0, len], { color: COL.y, w: 1.6, label: 'y<sub>c</sub>', size: 11 }); }
  F.dot([0, 0], { color: '#c9d6ea', r: 3, label: '(o<sub>r</sub>, o<sub>c</sub>)', size: 11, dx: -6, dy: -8, anchor: 'end', lcolor: COL.mute });
  for (const it of items) {
    if (it.k === 'pt') F.dot(uv(it.p), { color: it.color || COL.target, r: it.r || 4.5, label: it.label, size: 11.5, dx: it.dx, dy: it.dy, bold: it.bold });
    else if (it.k === 'seg') { F.line(uv(it.a), uv(it.b), { color: it.color || COL.target, w: it.w || 2.5, dash: it.dash }); if (it.label) { const m = uv([(it.a[0] + it.b[0]) / 2, (it.a[1] + it.b[1]) / 2]); F.text(m, it.label, { color: it.color || COL.target, size: 11.5, dx: 6, dy: -6 }); } }
    else if (it.k === 'arrow') F.arrow(uv(it.a), uv(it.b), { color: it.color || COL.target, w: it.w || 2, label: it.label });
    else if (it.k === 'poly') F.poly(it.pts.map(uv), { fill: it.fill, fillAlpha: it.fillAlpha, color: it.color, w: it.w || 1 });
    else if (it.k === 'text') F.text(uv(it.p), it.t, { color: it.color || COL.ink, size: it.size || 11, anchor: 'middle', dy: 4 });
  }
  return '<div class="vtitle">' + (opts.title || 'Image plane (seen from behind the camera, units mm)') + (nf ? ' <span class="mute small">(zoomed in on the points)</span>' : '') + '</div>' + F.render() + '<div class="vcap">' + (conv === 'plus' ? 'OpenCV convention: r = o<sub>r</sub> + α<sub>x</sub>u grows with x, c grows with y.' : 'Course convention: r = o<sub>r</sub> − α<sub>x</sub>u, so r grows to the left of x<sub>c</sub>, and c grows against y<sub>c</sub>.') + '</div>';
};

/* camera body for 3D scenes: pose Tc (4x4), image plane drawn at depth s */
VZ.camera = function (S, Tc, s, st) {
  st = st || {}; const o = colOf(Tc, 3), X = colOf(Tc, 0), Y = colOf(Tc, 1), Z = colOf(Tc, 2);
  const w = s * 0.7, h = s * 0.5;
  const C = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => add3(add3(o, sc3(Z, s)), add3(sc3(X, a), sc3(Y, b))));
  C.forEach(p => S.line(o, p, { color: st.color || '#7cc4ff', w: 1.2, alpha: 0.8 }));
  S.poly(C, { fill: st.color || '#7cc4ff', alpha: 0.12, stroke: st.color || '#7cc4ff' });
  S.frame(Tc, st.label || 'c', { size: s * 0.9, name: st.name });
  return { o, plane: C };
};

/* =========================================================== time scrubber: stacked plots + slider + side panel */
VZ.scrub = function (el, key, opts) {
  // opts: { t0, t1, panels:[{name, series:[{name, pts, color, dash}], ylabel, marks, bands}], side(t) -> html, read(t) -> html, play:true }
  const st = VZ.state('scrub:' + key, { t: null }); if (st.t == null || st.t < opts.t0 || st.t > opts.t1) st.t = opts.t0 + (opts.t1 - opts.t0) * (opts.start != null ? opts.start : 0.35);
  el.innerHTML = '<div class="scrubgrid' + (opts.side ? ' withside' : '') + '"><div class="scrubplots">' + opts.panels.map((p, i) => '<canvas class="plot small" data-i="' + i + '"></canvas>').join('') + '</div>' + (opts.side ? '<div class="scrubside"></div>' : '') + '</div>' +
    '<div class="scrubbar"><button class="play" title="play">▶</button><input type="range" min="0" max="1000" value="' + Math.round((st.t - opts.t0) / (opts.t1 - opts.t0) * 1000) + '"><span class="tread"></span></div><div class="scrubread"></div>';
  const cvs = [...el.querySelectorAll('canvas')], slider = el.querySelector('input'), side = el.querySelector('.scrubside'), read = el.querySelector('.scrubread'), tr = el.querySelector('.tread');
  const draw = () => {
    cvs.forEach((cv, i) => { const p = opts.panels[i]; UI.drawPlot(cv, p.series, { xlabel: i === cvs.length - 1 ? (opts.xlabel || 't') : '', ylabel: p.ylabel, cursor: st.t, marks: p.marks || opts.marks, bands: p.bands || opts.bands, yZero: p.yZero }); });
    tr.innerHTML = 't = ' + f(st.t, 4); if (side) side.innerHTML = opts.side(st.t); if (opts.read) read.innerHTML = opts.read(st.t);
  };
  slider.addEventListener('input', () => { st.t = opts.t0 + (opts.t1 - opts.t0) * slider.value / 1000; draw(); });
  let timer = null; const btn = el.querySelector('.play');
  btn.addEventListener('click', () => { if (timer) { clearInterval(timer); timer = null; btn.textContent = '▶'; return; } btn.textContent = '❚❚'; if (+slider.value >= 1000) slider.value = 0; timer = setInterval(() => { if (!document.body.contains(el)) { clearInterval(timer); return; } let v = +slider.value + 6; if (v > 1000) { v = 1000; clearInterval(timer); timer = null; btn.textContent = '▶'; } slider.value = v; slider.dispatchEvent(new Event('input')); }, 30); });
  draw(); return { draw };
};
/* value of a sampled series at t (linear interpolation) */
VZ.at = function (pts, t) { if (!pts.length) return NaN; if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (pts[i][0] >= t) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / ((b[0] - a[0]) || 1); } return pts[pts.length - 1][1]; };

/* a dial showing an angle (rad) with a reference angle */
VZ.dial = function (q, opts) {
  opts = opts || {}; const F = new Fig({ W: 200, H: 200, margin: 14, extra: [[-1.25, -1.25], [1.25, 1.25]] });
  F.circle([0, 0], 1, { color: '#253752', w: 1 });
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; F.line([0.92 * Math.cos(a), 0.92 * Math.sin(a)], [Math.cos(a), Math.sin(a)], { color: '#3a5070', w: 1 }); }
  F.line([0, 0], [1.1, 0], { color: '#3a5070', w: 1, dash: '3 3' });
  if (opts.ref != null) F.line([0, 0], [Math.cos(opts.ref), Math.sin(opts.ref)], { color: '#8796ad', w: 3, dash: '5 4' });
  F.line([0, 0], [Math.cos(q), Math.sin(q)], { color: opts.color || COL.acc, w: 6 });
  F.dot([0, 0], { color: COL.joint, r: 6 });
  F.arc([0, 0], 28, 0, q, { color: COL.joint, label: opts.label || 'q' });
  return F.render(200, 200);
};

/* =========================================================== small bars chart (SVG) */
VZ.bars = function (rows, opts) {
  opts = opts || {}; const W = opts.W || 420, bh = 22, H = rows.length * (bh + 8) + 26, L = opts.L || 90;
  const mx = Math.max(...rows.map(r => Math.abs(r[1])), 1e-12);
  return '<svg class="fig" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + W + 'px">' + rows.map((r, i) => { const y = 8 + i * (bh + 8), w = (W - L - 80) * Math.abs(r[1]) / mx; return '<text x="' + (L - 8) + '" y="' + (y + 15) + '" fill="#93a5bf" font-size="12" text-anchor="end">' + svgText(r[0]) + '</text><rect x="' + L + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + bh + '" rx="3" fill="' + (r[2] || COL.acc) + '"/><text x="' + (L + w + 6) + '" y="' + (y + 15) + '" fill="#e2eaf6" font-size="12">' + svgText(r[3] || f(r[1], 4)) + '</text>'; }).join('') + (opts.caption ? '<text x="' + L + '" y="' + (H - 4) + '" fill="#93a5bf" font-size="11">' + svgText(opts.caption) + '</text>' : '') + '</svg>';
};

/* =========================================================== step-through frame scene
   frames: [{H, label, desc, axis:{p, dir, ax:'x'|'y'|'z'|null, text}, trans:{a, b, text}}]  (frames[0] = start)
   opts: {all: show every frame fully, point:{p (in last frame), label}, size, extra(S, k)} */
VZ.stepScene = function (el, key, frames, opts) {
  opts = opts || {}; const n = frames.length - 1; const stt = VZ.state('step:' + key, { k: n, n });
  if (stt.n !== n) { stt.k = n; stt.n = n; }
  const ext = Math.max(1e-9, ...frames.map(F => Math.hypot(F.H[0][3], F.H[1][3], F.H[2][3])));
  const L = opts.size || Math.max(ext * 0.32, 1e-9 + (ext < 1e-6 ? 1 : 0));
  const box = []; [-1, 1].forEach(a => [-1, 1].forEach(b => [-1, 1].forEach(c => box.push([a * L * 0.72, b * L * 0.72, c * L * 0.72]))));
  const api = VZ.scene(el, key, (S) => {
    const k = stt.k;
    frames.forEach((F, i) => {
      if (i > k && !opts.all) return;
      const on = i === k, first = i === 0;
      S.frame(F.H, F.label, { size: L * (on ? 1 : first ? 0.85 : 0.7), alpha: opts.all ? (on ? 1 : 0.75) : (on ? 1 : first ? 0.5 : 0.28), w: on ? 2.6 : 1.6, nolabel: !(on || first || opts.all), name: on && !opts.all ? null : null });
    });
    for (let i = 1; i <= (opts.all ? n : k); i++) S.line(VZ.v3.col(frames[i - 1].H, 3), VZ.v3.col(frames[i].H, 3), { color: '#8796ad', w: 1.2, dash: true });
    const F = frames[k];
    if (F && F.axis) { const a = F.axis, d = RB.unit(a.dir); const c = { x: COL.x, y: COL.y, z: COL.z }[a.ax] || COL.joint;
      S.line(VZ.v3.sub(a.p, VZ.v3.sc(d, L * 1.5)), VZ.v3.add(a.p, VZ.v3.sc(d, L * 1.5)), { color: c, w: 1.4, dash: true, alpha: 0.9 });
      if (a.text) S.text(VZ.v3.add(a.p, VZ.v3.sc(d, L * 1.55)), a.text, { color: c, size: 12 });
      if (a.ang) { const prev = frames[k - 1].H; let u = null; for (let j = 0; j < 3 && !u; j++) { const cand = VZ.v3.col(prev, j); const pr = VZ.v3.sub(cand, VZ.v3.sc(d, VZ.v3.dot(cand, d))); if (RB.norm(pr) > 0.3) u = RB.unit(pr); } if (u) { const w = RB.cross(d, u); S.arc(VZ.v3.add(a.p, VZ.v3.sc(d, L * 0.15)), u, w, a.ang * Math.PI / 180, { color: c, label: a.angLabel, rel: 0.3 }); } } }
    if (F && F.trans) S.arrow(F.trans.a, F.trans.b, { color: COL.joint, w: 2.5, label: F.trans.text });
    if (opts.point && k === n) { const P = RB.mul(frames[n].H, [...opts.point.p, 1]).slice(0, 3); S.pt(P, { color: COL.target, label: opts.point.label }); S.line(VZ.v3.col(frames[n].H, 3), P, { color: COL.target, w: 1, dash: true }); }
    if (opts.extra) opts.extra(S, k);
  }, { fitExtra: box.concat(frames.map(F => VZ.v3.col(F.H, 3))) });
  if (n >= 1 && !opts.noslider) {
    api.below.innerHTML = '<div class="scrubbar"><button class="prev">◀</button><button class="next">▶</button><input type="range" min="0" max="' + n + '" step="1" value="' + stt.k + '"><span class="tread"></span></div><div class="stepdesc small"></div>';
    const rg = api.below.querySelector('input'), tr = api.below.querySelector('.tread'), ds = api.below.querySelector('.stepdesc');
    const upd = () => { tr.textContent = (opts.stepWord || 'step') + ' ' + stt.k + ' / ' + n; ds.innerHTML = frames[stt.k].desc || ''; api.redraw(); };
    rg.addEventListener('input', () => { stt.k = +rg.value; upd(); });
    api.below.querySelector('.prev').addEventListener('click', () => { stt.k = Math.max(0, stt.k - 1); rg.value = stt.k; upd(); });
    api.below.querySelector('.next').addEventListener('click', () => { stt.k = Math.min(n, stt.k + 1); rg.value = stt.k; upd(); });
    upd();
  }
  return api;
};

/* =========================================================== helpers for 3D vectors */
VZ.v3 = { add: add3, sub: sub3, sc: sc3, dot: dot3, col: colOf };
VZ.fmt = fmt;

G.VZ = VZ;
})(typeof globalThis !== 'undefined' ? globalThis : this);
