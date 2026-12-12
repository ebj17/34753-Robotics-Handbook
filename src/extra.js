/* Extra practice: NUS ME4245 quizzes, dynamics examples and exercises, Einar's notebook.
   New calculators, extra presets for existing calculators, finder entries and a guide page.
   Self-contained: only appends to CALCS / FINDER / GUIDE, so it does not touch the other source files. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, f = RB.f;
const CALCS = G.CALCS;
const VZq = () => G.VZ; // viz.js (loaded before this file in the browser)
const D2R = Math.PI / 180;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const add = c => CALCS.push(c);
const byId = id => CALCS.find(c => c.id === id);
const col = (H, j) => [H[0][j], H[1][j], H[2][j]];
const v3 = { add: (a, b) => a.map((x, i) => x + b[i]), sub: (a, b) => a.map((x, i) => x - b[i]), sc: (a, k) => a.map(x => x * k) };
const fv = (p, dp) => '(' + p.map(x => f(x, dp == null ? 4 : dp)).join(', ') + ')';
const hasViz = o => typeof o.viz === 'function' && G.VZ;

/* run a Matlab-like definitions script; 3-element row literals [a b c] become columns; returns env of 3-vectors and scalars */
function defs(src) {
  const s = String(src).split('\n').map(l => l.replace(/\[([^\[\];]*)\]/g, (m, inner) => { const t = RB.splitTop(inner.replace(/,/g, ' ').trim()); return t.length === 3 ? '[' + t.join('; ') + ']' : m; })).join('\n');
  const env = {}, order = [];
  for (const r of UI.mscript(s)) {
    if (r.error) throw new Error(r.src + ': ' + r.error);
    if (r.name && r.name !== 'ans') { if (!(r.name in env)) order.push(r.name); env[r.name] = r.value; }
  }
  const vec = v => Array.isArray(v) ? v.flat() : null;
  return { env, order, vec: name => { const v = vec(env[name]); if (!v || v.length !== 3) throw new Error('"' + name + '" is not a 3-vector'); return v; }, has: n => n in env };
}

/* ================================================================ 1. rigid-body (block) motions about arbitrary lines */
const opHelp = 'One motion per line, in the order they happen. <code>rot P Q 20</code> rotates about the line through the <i>current</i> P towards Q (right-hand rule, P→Q is the positive axis). <code>rot z 30</code> rotates about a fixed axis x, y or z of the reference frame through its origin. <code>rot [3 4 5] 20 at B</code> rotates about a fixed direction through point B. <code>trans P Q 2</code> translates 2 along the current edge P→Q (leave the distance out to move by the whole vector P→Q); <code>trans x 2</code>, <code>trans [1 0 0] 2</code> or <code>trans [dx dy dz]</code> translate along fixed directions. Points listed under “moving points” move with the body; any other name is fixed in space.';
function parseBodyOps(src, D, moving) {
  const ops = [];
  for (const raw of String(src).split('\n')) {
    const l = raw.replace(/%.*$|#.*$/, '').trim(); if (!l) continue;
    const toks = RB.splitTop(l.replace(/,/g, ' '));
    const kind = toks[0].toLowerCase();
    if (!/^(rot|r|trans|t|tr)$/.test(kind)) throw new Error('start with rot or trans: ' + l);
    const isRot = kind[0] === 'r';
    let i = 1, axis = null;
    const isNum = t => { try { RB.num(t); return true; } catch (e) { return false; } };
    const vecTok = t => t.startsWith('[') ? RB.vec(t) : null;
    const t1 = toks[1]; if (t1 == null) throw new Error('missing axis in: ' + l);
    if (/^[xyz]$/i.test(t1)) { axis = { kind: 'fixed', dir: { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[t1.toLowerCase()], name: t1.toLowerCase() + '-axis' }; i = 2; }
    else if (vecTok(t1)) { axis = { kind: 'fixed', dir: vecTok(t1), name: '[' + vecTok(t1).map(x => f(x)).join(', ') + ']' }; i = 2; }
    else if (D.has(t1) && toks[2] != null && D.has(toks[2]) && !isNum(toks[2])) { axis = { kind: 'line', P: t1, Q: toks[2], name: t1 + '→' + toks[2] }; i = 3; }
    else if (D.has(t1)) { axis = { kind: 'dirvar', v: t1, name: t1 }; i = 2; }
    else throw new Error('unknown axis "' + t1 + '" in: ' + l);
    let val = null; if (toks[i] != null && toks[i].toLowerCase() !== 'at') { val = RB.num(toks[i]); i++; }
    let at = null; if (toks[i] && toks[i].toLowerCase() === 'at') { at = toks[i + 1]; if (!at) throw new Error('missing point after "at": ' + l); }
    if (isRot && val == null) throw new Error('missing angle in: ' + l);
    ops.push({ isRot, axis, val, at, text: l });
  }
  return ops;
}
function bodyMotion(D, moving, ops) {
  let T = RB.eye(4); const steps = [];
  const cur = (name, Tm) => { const p = D.vec(name); return moving.includes(name) ? RB.mul(Tm, [...p, 1]).slice(0, 3) : p; };
  const atP = (op, Tm) => op.at ? (D.has(op.at) ? cur(op.at, Tm) : RB.vec(op.at)) : [0, 0, 0];
  for (const op of ops) {
    let dir, p0, M;
    if (op.axis.kind === 'line') { p0 = cur(op.axis.P, T); dir = v3.sub(cur(op.axis.Q, T), p0); }
    else if (op.axis.kind === 'dirvar') { dir = D.vec(op.axis.v); p0 = atP(op, T); }
    else { dir = op.axis.dir; p0 = atP(op, T); }
    if (op.isRot) {
      const R = RB.rodrigues(dir, op.val);
      M = RB.mul(RB.mul(RB.H(RB.eye(3), p0), RB.H(R)), RB.H(RB.eye(3), p0.map(x => -x)));
    } else {
      const d = op.val == null ? dir : v3.sc(RB.unit(dir), op.val);
      M = RB.H(RB.eye(3), d);
    }
    T = RB.mul(M, T);
    steps.push({ op, M, T, dir: RB.unit(dir), p0 });
  }
  return { T, steps };
}
function parseEdges(src, names) {
  const out = [];
  for (const t of String(src).replace(/,/g, ' ').trim().split(/\s+/).filter(x => x)) {
    if (t.includes('-')) { const [a, b] = t.split('-'); out.push([a, b]); continue; }
    // split into two known names (names may be several characters)
    let ok = false; for (let k = 1; k < t.length; k++) { const a = t.slice(0, k), b = t.slice(k); if (names.includes(a) && names.includes(b)) { out.push([a, b]); ok = true; break; } }
    if (!ok) throw new Error('edge "' + t + '": use two point names, e.g. AB or A1-B1');
  }
  return out;
}
function bodyScene(el, key, D, moving, edges, res, opts) {
  const VZ = G.VZ; opts = opts || {};
  const n = res.steps.length; const st = VZ.state('bm:' + key, { k: n }); if (st.k > n) st.k = n;
  const pos = (name, T) => moving.includes(name) ? RB.mul(T, [...D.vec(name), 1]).slice(0, 3) : D.vec(name);
  const all = moving.map(m => D.vec(m)); res.steps.forEach(s => moving.forEach(m => all.push(pos(m, s.T)))); all.push([0, 0, 0]);
  const api = VZ.scene(el, key, (S) => {
    const k = st.k, Tk = k ? res.steps[k - 1].T : RB.eye(4), Tp = k > 1 ? res.steps[k - 2].T : RB.eye(4);
    const ext = Math.max(...all.map(p => Math.hypot(...p)), 1);
    S.frame(RB.eye(4), opts.ref || 'U', { size: ext * 0.25, name: opts.ref || 'U' });
    // start pose (ghost) and previous pose
    edges.forEach(([a, b]) => S.line(pos(a, RB.eye(4)), pos(b, RB.eye(4)), { color: VZ.COL.ghost, w: 1.5, dash: true, alpha: 0.7 }));
    if (k > 1) edges.forEach(([a, b]) => S.line(pos(a, Tp), pos(b, Tp), { color: VZ.COL.ghost, w: 1.5, alpha: 0.6 }));
    edges.forEach(([a, b]) => S.line(pos(a, Tk), pos(b, Tk), { color: VZ.COL.link, w: 3 }));
    const hi = opts.hi || [];
    (opts.frames || []).forEach(F => { if (k) S.frame(F.T, F.name, { size: ext * 0.2, alpha: 0.35, w: 1.2, nolabel: true }); S.frame(RB.mul(Tk, F.T), F.name, { size: ext * 0.28, name: F.name }); });
    moving.forEach(m => S.pt(pos(m, Tk), { color: hi.includes(m) ? VZ.COL.target : VZ.COL.acc, r: hi.includes(m) ? 6 : 3.5, label: m }));
    if (k && hi.length) hi.forEach(m => S.path([pos(m, RB.eye(4)), ...res.steps.slice(0, k).map(s => pos(m, s.T))], { color: VZ.COL.target, w: 1.2, dash: true }));
    if (k) { const s = res.steps[k - 1]; const L = ext * 0.9; const c = VZ.COL.joint;
      if (s.op.isRot) { S.line(v3.sub(s.p0, v3.sc(s.dir, L * 0.4)), v3.add(s.p0, v3.sc(s.dir, L)), { color: c, w: 2, dash: true }); S.arrow(s.p0, v3.add(s.p0, v3.sc(s.dir, L * 0.6)), { color: c, w: 2.5, label: 'axis ' + s.op.axis.name });
        let u = RB.cross(s.dir, [0, 0, 1]); if (RB.norm(u) < 0.2) u = RB.cross(s.dir, [1, 0, 0]); u = RB.unit(u); const w = RB.cross(s.dir, u);
        S.arc(v3.add(s.p0, v3.sc(s.dir, L * 0.45)), u, w, s.op.val * D2R, { color: c, label: f(s.op.val) + '°', rel: 0.15 });
      } else { const pr = moving.length ? pos(moving[0], Tp) : [0, 0, 0]; S.arrow(pr, v3.add(pr, RB.pof(s.M)), { color: c, w: 3, label: 'translate ' + f(RB.norm(RB.pof(s.M))) }); }
    }
  }, { fitExtra: all });
  api.below.innerHTML = '<div class="scrubbar"><button class="prev">◀</button><button class="next">▶</button><input type="range" min="0" max="' + n + '" step="1" value="' + st.k + '"><span class="tread"></span></div><div class="stepdesc small"></div>';
  const rg = api.below.querySelector('input'), tr = api.below.querySelector('.tread'), ds = api.below.querySelector('.stepdesc');
  const upd = () => { tr.textContent = 'after motion ' + st.k + ' / ' + n; ds.innerHTML = st.k ? '<b>' + st.k + '.</b> <code>' + esc(res.steps[st.k - 1].op.text) + '</code>' + (opts.hi || []).map(m => ' · ' + m + ' = ' + fv(pos(m, res.steps[st.k - 1].T), 3)).join('') : 'start pose (dashed = start, thin = previous, thick = current)'; api.redraw(); };
  rg.addEventListener('input', () => { st.k = +rg.value; upd(); });
  api.below.querySelector('.prev').addEventListener('click', () => { st.k = Math.max(0, st.k - 1); rg.value = st.k; upd(); });
  api.below.querySelector('.next').addEventListener('click', () => { st.k = Math.min(n, st.k + 1); rg.value = st.k; upd(); });
  upd();
  return api;
}
add({
  id: 'bodymove', topic: 'rot', title: 'Block / rigid-body motions about arbitrary lines (corners before and after)',
  desc: 'For the NUS-style “the block rotates about edge BC, then about Z of frame U, then translates along BA” questions. Each motion about a line through point p with unit direction k is M = Trans(p)·Rot(k, θ)·Trans(−p); a motion of the body pre-multiplies: T ← M·T, and every corner moves as p<sub>new</sub> = T·p<sub>old</sub>. Lines named by corners (BC, EH) are the <b>current</b> edges, so they move with the block. ' + opHelp,
  inputs: [
    { id: 'pts', label: 'Points and vectors (Matlab-like, one per line; [a b c] is a point)', type: 'area', rows: 7, def: 'F = [0 4 8]\nE = [0 6 8]\nG = [2 4 8]\nH = [2 6 8]\nD = [0 6 6]\nB = [2 4 6]\nC = [2 6 6]\nA = [0 4 6]' },
    { id: 'mov', label: 'Moving points (attached to the body)', type: 'text', def: 'A B C D E F G H' },
    { id: 'edges', label: 'Edges to draw (optional)', type: 'text', def: 'AB BC CD DA EF FG GH HE AF BG CH DE' },
    { id: 'ops', label: 'Motions in order', type: 'area', rows: 4, def: 'rot z 30\nrot E H 40\ntrans B C 2' },
    { id: 'hi', label: 'Points asked for', type: 'text', def: 'F' },
    { id: 'fr', label: 'Frames attached to the body (optional; start pose): name | origin | axis = … | axis = …', type: 'area', rows: 2, def: '' }
  ],
  presets: [],
  run(v, o) {
    const D = defs(v.raw('pts'));
    const moving = v.raw('mov').trim().split(/[\s,]+/).filter(x => x);
    moving.forEach(m => D.vec(m));
    const ops = parseBodyOps(v.raw('ops'), D, moving);
    const res = bodyMotion(D, moving, ops);
    const hi = v.raw('hi').trim().split(/[\s,]+/).filter(x => x);
    o.steps(res.steps.map((s, i) => '<code>' + esc(s.op.text) + '</code>: ' + (s.op.isRot ? 'rotate ' + f(s.op.val) + '° about the line through ' + fv(s.p0, 4) + ' with direction k = ' + fv(s.dir, 4) + ' → M<sub>' + (i + 1) + '</sub> = Trans(p)·Rot(k, ' + f(s.op.val) + '°)·Trans(−p)' : 'translate by ' + fv(RB.pof(s.M), 4) + ' (|d| = ' + f(RB.norm(RB.pof(s.M)), 4) + ')') +
      (hi.length ? '<br><span class="mute">' + hi.map(m => m + ' = ' + fv(moving.includes(m) ? RB.mul(s.T, [...D.vec(m), 1]).slice(0, 3) : D.vec(m), 4)).join(', ') + '</span>' : '')));
    o.mat(res.T, 'T (new = T · old)');
    hi.forEach(m => o.answer(m + ' after all motions = <b>' + fv(RB.mul(res.T, [...D.vec(m), 1]).slice(0, 3), 4) + '</b> (start ' + fv(D.vec(m), 4) + ')'));
    o.h('<table class="grid"><tr><th>point</th><th>start</th><th>after all motions</th></tr>' + moving.map(m => '<tr><td>' + m + '</td><td>' + fv(D.vec(m), 3) + '</td><td>' + fv(RB.mul(res.T, [...D.vec(m), 1]).slice(0, 3), 4) + '</td></tr>').join('') + '</table>');
    const Fs = parseFrames(v.raw('fr'), D);
    Fs.forEach(F => { F.warn.forEach(w => o.warn(w)); o.mat(F.T, esc(F.name) + ' at the start'); const Tn = RB.mul(res.T, F.T); o.mat(Tn, esc(F.name) + ' after all motions = T · ' + esc(F.name)); o.answer(esc(F.name) + ' after all motions: origin <b>' + fv(RB.pof(Tn), 4) + '</b>, x = ' + fv(col(Tn, 0), 3) + ', y = ' + fv(col(Tn, 1), 3) + ', z = ' + fv(col(Tn, 2), 3)); });
    const extra = D.order.filter(n => !moving.includes(n) && Array.isArray(D.env[n]) && D.env[n].flat().length === 3);
    if (extra.length) o.p('<span class="mute">Fixed vectors / points: ' + extra.map(n => n + ' = ' + fv(D.vec(n), 4)).join(', ') + '</span>');
    if (hasViz(o)) { const edges = v.raw('edges').trim() ? parseEdges(v.raw('edges'), D.order) : []; o.viz((el, ctx) => bodyScene(el, ctx && ctx.key ? ctx.key : 'bodymove', D, moving, edges, res, { hi, frames: Fs })); }
  }
});

/* ================================================================ 1b. frames from points (axes along edges, right-hand rule) */
const lit = v => Array.isArray(v) ? '[' + v.map(r => (Array.isArray(r) ? r : [r]).map(x => String(+x)).join(' ')).join('; ') + ']' : String(+v);
function envLit(env, order) { return order.filter(n => n in env && n !== 'ans').map(n => n + ' = ' + lit(env[n])).join('\n'); }
function mEval(prefix, expr) {
  const res = UI.mscript(prefix + '\n__v = ' + expr);
  const last = res[res.length - 1]; if (!last || last.error || last.name !== '__v') throw new Error('cannot evaluate "' + expr + '"' + (last && last.error ? ': ' + last.error : ''));
  return last.value;
}
const frameHelp = 'One frame per line: <code>name | origin | x = C - B | y = D - B</code>. Give the origin and any <b>two</b> axes (x, y or z) as expressions in the points; they are normalised, the second is made perpendicular to the first (with a warning if it was not), and the third follows from the right-hand rule (x = y × z, y = z × x, z = x × y).';
function parseFrames(src, D) {
  const pre = envLit(D.env, D.order), out = [];
  for (const raw of String(src || '').split('\n')) {
    const l = raw.replace(/%.*$/, '').trim(); if (!l) continue;
    const parts = l.split('|').map(s => s.trim());
    if (parts.length !== 4) throw new Error('frame lines need 4 fields: name | origin | a = … | b = … → ' + l);
    const vec3 = e => { const v = mEval(pre, e); const fl = Array.isArray(v) ? v.flat() : null; if (!fl || fl.length !== 3) throw new Error('"' + e + '" is not a 3-vector'); return fl; };
    const p = vec3(parts[1]);
    const ax = parts.slice(2).map(s => { const m = s.match(/^([xyz])\s*=\s*(.+)$/i); if (!m) throw new Error('write an axis as x = …, y = … or z = …: ' + s); return { i: 'xyz'.indexOf(m[1].toLowerCase()), e: m[2], v: vec3(m[2]) }; });
    if (ax[0].i === ax[1].i) throw new Error(parts[0] + ': give two different axes');
    const e = [null, null, null], warn = [];
    const u1 = RB.unit(ax[0].v); const d = RB.dot(ax[1].v, u1);
    if (Math.abs(d) > 1e-6 * RB.norm(ax[1].v)) warn.push(parts[0] + ': ' + 'xyz'[ax[1].i] + ' was not perpendicular to ' + 'xyz'[ax[0].i] + ' (dot = ' + f(d) + '); its perpendicular part is used');
    const u2 = RB.unit(v3.sub(ax[1].v, v3.sc(u1, d)));
    e[ax[0].i] = u1; e[ax[1].i] = u2;
    const k = 3 - ax[0].i - ax[1].i; e[k] = RB.cross(e[(k + 1) % 3], e[(k + 2) % 3]);
    const R = [0, 1, 2].map(i => [e[0][i], e[1][i], e[2][i]]);
    out.push({ name: parts[0], p, R, T: RB.H(R, p), ax, k, warn, raw: ax.map(a => a.v) });
  }
  return out;
}
function frameRule(F) { const n = 'xyz'; const a = (F.k + 1) % 3, b = (F.k + 2) % 3; return n[F.k] + '<sub>' + esc(F.name) + '</sub> = ' + n[a] + ' × ' + n[b] + ' = ' + fv(F.R.map(r => r[F.k]), 4); }
add({
  id: 'framept', topic: 'rot', title: 'Frames from points: axes along edges, right-hand rule, ᵁT_B, inverses and points in other frames',
  desc: 'For “frame B is attached to the block with x<sub>B</sub> along BC and y<sub>B</sub> along BD; find ᵁT<sub>B</sub>, the position of U in B, point F in frame E …”. Points are written in the reference frame. ' + frameHelp + ' Then evaluate anything Matlab-like with the frames as 4×4 matrices; write a point as <code>[E;1]</code> to make it homogeneous, e.g. <code>inv(UTB)*[O;1]</code>.',
  inputs: [
    { id: 'pts', label: 'Points (Matlab-like, [a b c] is a point in the reference frame)', type: 'area', rows: 6, def: 'O = [0 0 0]\nB = [5 14 -2]\nC = [5 10 0]\nD = [0 14 -2]' },
    { id: 'fr', label: 'Frames: name | origin | axis = … | axis = …', type: 'area', rows: 3, def: 'UTB | B | x = C - B | y = D - B' },
    { id: 'eval', label: 'Evaluate (one per line, optional)', type: 'area', rows: 3, def: 'BPU = inv(UTB)*[O;1]' },
    { id: 'edges', label: 'Edges to draw (optional)', type: 'text', def: 'BC BD' }
  ],
  presets: [],
  run(v, o) {
    const D = defs(v.raw('pts'));
    const Fs = parseFrames(v.raw('fr'), D);
    if (!Fs.length) throw new Error('define at least one frame');
    Fs.forEach(F => {
      F.warn.forEach(w => o.warn(w));
      o.steps([
        'origin of ' + esc(F.name) + ' = ' + fv(F.p, 4),
        ...F.ax.map((a, j) => 'xyz'[a.i] + '<sub>' + esc(F.name) + '</sub> ∥ <code>' + esc(a.e) + '</code> = ' + fv(a.v, 4) + ' → unit ' + fv(F.R.map(r => r[a.i]), 4) + (j === 1 && F.warn.length ? ' (perpendicular part)' : '')),
        frameRule(F) + ' (right-hand rule; check det R = ' + f(RB.det ? RB.det(F.R) : 1) + ')'
      ]);
      o.mat(F.T, esc(F.name));
    });
    const env = Object.assign({}, D.env), order = D.order.slice();
    Fs.forEach(F => { env[F.name] = F.T; order.push(F.name); });
    const pre = envLit(env, order);
    const ev = v.raw('eval').split('\n').map(s => s.replace(/%.*$/, '').trim()).filter(s => s);
    if (ev.length) {
      const src = ev.map(l => l.replace(/\[\s*([A-Za-z_]\w*)\s*;\s*1\s*\]/g, (m, n) => { const x = env[n]; const fl = Array.isArray(x) ? x.flat() : null; return fl && fl.length === 3 ? '[' + fl.join('; ') + '; 1]' : m; })).join('\n');
      const n0 = UI.mscript(pre).length;
      const res = UI.mscript(pre + '\n' + src).slice(n0);
      res.forEach((r, i) => {
        if (r.error) { o.warn((ev[i] || r.src || '') + ': ' + r.error); return; }
        const val = r.value;
        if (Array.isArray(val)) { const fl = val.flat(); if (val[0] && val[0].length === 1) o.answer(esc(r.name || 'ans') + ' = <b>' + fv(fl, 4) + '</b>'); else o.mat(val, esc(r.name || 'ans')); }
        else o.answer(esc(r.name || 'ans') + ' = <b>' + f(val, 4) + '</b>');
      });
    }
    if (hasViz(o)) {
      const edges = v.raw('edges').trim() ? parseEdges(v.raw('edges'), D.order) : [];
      o.viz((el, ctx) => {
        const VZ = G.VZ, pts = D.order.filter(n => { const x = D.env[n]; return Array.isArray(x) && x.flat().length === 3; });
        const all = pts.map(n => D.vec(n)).concat([[0, 0, 0]]); Fs.forEach(F => all.push(F.p));
        const ext = Math.max(...all.map(p => Math.hypot(...p)), 1);
        VZ.scene(el, ctx && ctx.key ? ctx.key : 'framept', S => {
          S.frame(RB.eye(4), 'U', { size: ext * 0.22, name: 'ref' });
          edges.forEach(([a, b]) => S.line(D.vec(a), D.vec(b), { color: VZ.COL.link, w: 2.5 }));
          pts.forEach(n => S.pt(D.vec(n), { color: VZ.COL.acc, r: 3.5, label: n }));
          Fs.forEach(F => S.frame(F.T, F.name, { size: ext * 0.3, name: F.name }));
        }, { fitExtra: all });
      });
    }
  }
});

/* ================================================================ 2. Euler angles for any axis sequence */
function rotSeq(seq, a) { return RB.mul(RB.mul(RB.rot(seq[0], a[0]), RB.rot(seq[1], a[1])), RB.rot(seq[2], a[2])); }
function solveSeq(seq, R) {
  // multi-start Newton / Gauss-Newton on the 9 entries; collect distinct solutions in (-180, 180]
  const sols = [], err = a => { const M = rotSeq(seq, a); let s = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += (M[i][j] - R[i][j]) ** 2; return s; };
  const norm = x => { let y = ((x + 180) % 360 + 360) % 360 - 180; if (y <= -180 + 1e-9) y += 360; return y; };
  const starts = []; for (const a of [-150, -90, -30, 30, 90, 150]) for (const b of [-150, -90, -30, 30, 90, 150]) for (const c of [-120, 0, 120]) starts.push([a, b, c]);
  for (const s0 of starts) {
    let a = s0.slice();
    for (let it = 0; it < 60; it++) {
      const M = rotSeq(seq, a); const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(M[i][j] - R[i][j]);
      const J = r.map(() => [0, 0, 0]); const h = 1e-6;
      for (let k = 0; k < 3; k++) { const b = a.slice(); b[k] += h; const Mb = rotSeq(seq, b); let n = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { J[n][k] = (Mb[i][j] - M[i][j]) / h; n++; } }
      const JT = RB.T(J), A = RB.mul(JT, J); for (let k = 0; k < 3; k++) A[k][k] += 1e-9; let dx; try { dx = RB.mul(RB.inv(A), RB.mul(JT, r)); } catch (e) { break; }
      a = a.map((x, k) => x - Math.max(-30, Math.min(30, dx[k])));
      if (Math.hypot(...dx) < 1e-10) break;
    }
    if (err(a) < 1e-4) { const s = a.map(norm); if (!sols.some(t => t.every((x, k) => Math.abs(norm(x - s[k])) < 0.05))) sols.push(s); }
  }
  return sols;
}
add({
  id: 'eulerany', topic: 'rot', title: 'Angles of any 3-rotation sequence: R = Rot(a, q₁)·Rot(b, q₂)·Rot(c, q₃) → all solutions',
  desc: 'Pick the axis order (z x z, x y z, z y x, …), give the numeric rotation (3×3 or 4×4) and get every solution in (−180°, 180°], with the symbolic matrix so you can see which entries give each angle. Normally there are two solutions (q₂ and its mirror); when the middle rotation makes the first and last axes line up (cos or sin of q₂ = 0) only q₁ ± q₃ is fixed: the robot is in a singular orientation.',
  inputs: [
    { id: 'seq', label: 'Axis sequence (current axes, left to right)', type: 'select', opts: ['zxz', 'zyz', 'xyz', 'xyx', 'xzx', 'yxy', 'yzy', 'zxy', 'zyx', 'yxz', 'yzx', 'xzy'].map(s => [s, 'Rot(' + s[0] + ')·Rot(' + s[1] + ')·Rot(' + s[2] + ')']), def: 'zxz' },
    { id: 'R', label: 'Rotation matrix (3×3 or 4×4)', type: 'area', rows: 3, ed: 'mat', def: '-0.25 -0.866 0.433\n0.433 -0.5 -0.75\n0.866 0 0.5' }
  ],
  presets: [],
  run(v, o) {
    const seq = v.raw('seq'); let R = RB.mat(v.raw('R')); if (R.length === 4) R = RB.Rof(R);
    const dt = RB.det(R); if (Math.abs(dt - 1) > 0.02) o.warn('det R = ' + f(dt, 4) + ' (not a clean rotation; the solver finds the closest fit)');
    const Rn = R; const sols = solveSeq(seq, Rn);
    const C = { x: 0, y: 1, z: 2 };
    const sym = (() => { // symbolic product with c1 s1 ...
      // entries are lists of terms [sign, factor string]; '' = 1
      const T = (sg, x) => [[sg, x]], Z = [];
      const E = (ax, i) => { const c = 'c' + i, s = 's' + i; if (ax === 'x') return [[T(1, ''), Z, Z], [Z, T(1, c), T(-1, s)], [Z, T(1, s), T(1, c)]]; if (ax === 'y') return [[T(1, c), Z, T(1, s)], [Z, T(1, ''), Z], [T(-1, s), Z, T(1, c)]]; return [[T(1, c), T(-1, s), Z], [T(1, s), T(1, c), Z], [Z, Z, T(1, '')]]; };
      const mulS = (A, B) => A.map(r => B[0].map((_, j) => { const out = []; for (let k = 0; k < 3; k++) for (const [sa, xa] of r[k]) for (const [sb, xb] of B[k][j]) out.push([sa * sb, xa + xb]); return out; }));
      const str = M => M.map(r => r.map(ts => { if (!ts.length) return '0'; return ts.map(([sg, x], n) => (sg < 0 ? (n ? ' − ' : '−') : (n ? ' + ' : '')) + (x || '1')).join(''); }));
      return str(mulS(mulS(E(seq[0], 1), E(seq[1], 2)), E(seq[2], 3)));
    })();
    o.mat(sym, 'Rot(' + seq[0] + ',q₁)Rot(' + seq[1] + ',q₂)Rot(' + seq[2] + ',q₃)');
    if (!sols.length) { o.warn('No exact solution found: check the matrix.'); return; }
    const sing = sols.length > 2;
    o.answer(sing ? 'Singular: infinitely many solutions (first and last axes aligned). Examples: ' + sols.slice(0, 3).map(s => '(' + s.map(x => f(x, 3) + '°').join(', ') + ')').join(', ') : sols.map((s, i) => 'Solution ' + (i + 1) + ': q₁ = <b>' + f(s[0], 3) + '°</b>, q₂ = <b>' + f(s[1], 3) + '°</b>, q₃ = <b>' + f(s[2], 3) + '°</b>').join('<br>'));
    if (!sing) {
      // hint which entries determine q2
      let idx = null; for (let i = 0; i < 3 && !idx; i++) for (let j = 0; j < 3 && !idx; j++) if (/^(−?)(c2|s2)$/.test(sym[i][j])) idx = [i, j, sym[i][j]];
      if (idx) o.p('Start with entry (' + (idx[0] + 1) + ',' + (idx[1] + 1) + ') = ' + idx[2] + ' = ' + f(Rn[idx[0]][idx[1]], 4) + ' → two values of q₂ (± in the square root); then q₁ and q₃ from the remaining entries of that row and column with atan2, dividing by the same sign of ' + (idx[2].includes('c2') ? 's2' : 'c2') + '.');
    }
    o.kv(sols.slice(0, 2).map((s, i) => ['check ' + (i + 1), 'max |R(q) − R| = ' + f(Math.max(...rotSeq(seq, s).flat().map((x, k) => Math.abs(x - Rn.flat()[k]))), 2)]));
    if (hasViz(o) && sols.length) o.viz((el) => { const VZ = G.VZ; const s = sols[0];
      const Hs = [RB.eye(4), RB.H(RB.rot(seq[0], s[0])), RB.H(RB.mul(RB.rot(seq[0], s[0]), RB.rot(seq[1], s[1]))), RB.H(rotSeq(seq, s))];
      VZ.stepScene(el, 'eulerany', Hs.map((H, i) => ({ H, label: i ? String(i) : '0', desc: i === 0 ? 'start: frame 0' : 'rotate ' + f(s[i - 1], 2) + '° about the current ' + seq[i - 1] + '-axis', axis: i ? { p: [0, 0, 0], dir: col(Hs[i - 1], C[seq[i - 1]]), ax: seq[i - 1], ang: s[i - 1], angLabel: 'q' + i } : null })), { size: 1 });
    });
  }
});

/* ================================================================ 3. DH with base and tool transforms, Jacobian, task singularities */
const QV = ['q1', 'q2', 'q3', 'q4'];
function parseDHq(src) {
  const rows = [];
  for (const raw of String(src).split('\n')) {
    const l = raw.replace(/%.*$|#.*$/, '').trim(); if (!l) continue;
    const t = RB.splitTop(l.replace(/,/g, ' '));
    if (t.length !== 5) throw new Error('need "type θ d a α" in: ' + l);
    const type = t[0].toUpperCase(); if (type !== 'R' && type !== 'P') throw new Error('type must be R or P: ' + l);
    rows.push({ type, src: t.slice(1), fn: t.slice(1).map(x => RB.compile(x, QV)) });
  }
  if (!rows.length) throw new Error('empty DH table');
  return rows;
}
function fkq(rows, q, base, tool) {
  const Ts = [base || RB.eye(4)];
  rows.forEach((r, i) => { const [th, d, a, al] = r.fn.map(fn => fn(...q)); Ts.push(RB.mul(Ts[i], RB.dhA(th, d, a, al))); });
  const Tn = tool ? RB.mul(Ts[Ts.length - 1], tool) : Ts[Ts.length - 1];
  return { Ts, Tn };
}
function jacq(rows, q, base, tool) { // geometric Jacobian of the tool origin, columns from the DH z axes
  const { Ts, Tn } = fkq(rows, q, base, tool); const pe = RB.pof(Tn);
  const J = [[], [], [], [], [], []];
  rows.forEach((r, i) => { const z = col(Ts[i], 2), o = col(Ts[i], 3); const jv = r.type === 'R' ? RB.cross(z, v3.sub(pe, o)) : z; const jw = r.type === 'R' ? z : [0, 0, 0]; for (let k = 0; k < 3; k++) { J[k].push(jv[k]); J[k + 3].push(jw[k]); } });
  // a joint's variable may be scaled/offset (θ = q + c): scale columns by dθ/dq numerically
  rows.forEach((r, i) => { const qi = i; if (qi >= q.length) return; const h = 1e-6, qp = q.slice(); qp[qi] += h; const k = r.type === 'R' ? 1 : 3; const val = (r.fn[r.type === 'R' ? 0 : 1](...qp) - r.fn[r.type === 'R' ? 0 : 1](...q)) / h; const sc = r.type === 'R' ? val : val; for (let m = 0; m < 6; m++) J[m][i] *= sc; });
  return { J, Ts, Tn };
}
const TASK = { vx: 0, vy: 1, vz: 2, wx: 3, wy: 4, wz: 5, ux: 0, uy: 1, uz: 2 };
const taskRows = s => String(s).toLowerCase().replace(/ω/g, 'w').split(/[\s,]+/).filter(x => x).map(t => { if (!(t in TASK)) throw new Error('task rows: use vx vy vz wx wy wz'); return TASK[t]; });
const manip = (J, rows) => { const Jt = rows.map(r => J[r]); const A = Jt.length <= Jt[0].length ? RB.mul(Jt, RB.T(Jt)) : RB.mul(RB.T(Jt), Jt); return Math.sqrt(Math.max(0, RB.det(A))); };
add({
  id: 'dhbt', topic: 'dh', title: 'DH chain with base and tool frames: pose, Jacobian, singularities of a chosen task (with a singularity map)',
  desc: 'DH rows may use the joint variables q1…q4 in any field, e.g. <code>R q1-108.4 2 0.949 90</code> when the DH angle is offset from the joint coordinate (θ₁ = q₁ − 108.4°). Angles in degrees; for revolute joints q is in degrees, for prismatic joints q is a length. Pose: <sup>U</sup>T<sub>K</sub> = <sup>U</sup>T<sub>0</sub> · A₁ ⋯ A<sub>n</sub> · <sup>n</sup>T<sub>K</sub>. Jacobian columns: revolute z<sub>i−1</sub> × (p<sub>K</sub> − o<sub>i−1</sub>) over z<sub>i−1</sub>; prismatic z<sub>i−1</sub> over 0 (per radian / per unit length). A task uses only some rows (e.g. u<sub>x</sub>, u<sub>y</sub>, ω<sub>z</sub>): it is singular where the task Jacobian loses rank, i.e. det(J<sub>t</sub>J<sub>t</sub><sup>T</sup>) = 0 (square: det J<sub>t</sub> = 0).',
  inputs: [
    { id: 'tab', label: 'DH table (type θ d a α, may contain q1…q4)', type: 'area', rows: 4, def: 'R q1 0 3 0\nR q2 0 2 0\nP 0 q3 0 0' },
    { id: 'q', label: 'Joint values q1, q2, … (deg for R, length for P)', type: 'text', def: '30, 45, 0.5' },
    { id: 'base', label: 'Base transform ᵁT₀ (optional 4×4)', type: 'area', rows: 4, ed: 'mat', def: '' },
    { id: 'tool', label: 'Tool transform ⁿT_K (optional 4×4)', type: 'area', rows: 4, ed: 'mat', def: '' },
    { id: 'task', label: 'Task rows for the singularity check (vx vy vz wx wy wz)', type: 'text', def: 'vx vy wz' },
    { id: 'map', label: 'Singularity map over two joints (e.g. q1 q2, empty = none)', type: 'text', def: 'q1 q2' },
    { id: 'qd', label: 'Joint velocities q̇ (optional; deg/s for R)', type: 'text', def: '' },
    { id: 'ctx', label: 'Optional context for the 3D view: points (Matlab-like, in the base/U frame)', type: 'area', rows: 2, def: '' },
    { id: 'ctxe', label: 'Context edges (e.g. AB BC)', type: 'text', def: '' }
  ],
  presets: [],
  run(v, o) {
    const rows = parseDHq(v.raw('tab'));
    const CX = v.raw('ctx').trim() ? defs(v.raw('ctx')) : null; const CXp = CX ? CX.order.filter(n => Array.isArray(CX.env[n]) && CX.env[n].flat().length === 3) : []; const CXe = CX && v.raw('ctxe').trim() ? parseEdges(v.raw('ctxe'), CX.order) : [];
    const q = RB.vec(v.raw('q')); while (q.length < rows.length) q.push(0);
    const base = v.raw('base').trim() ? RB.mat(v.raw('base')) : null, tool = v.raw('tool').trim() ? RB.mat(v.raw('tool')) : null;
    const { J, Ts, Tn } = jacq(rows, q, base, tool);
    o.h('<table class="grid"><tr><th>i</th><th>type</th><th>θ</th><th>d</th><th>a</th><th>α</th></tr>' + rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + r.type + '</td>' + r.fn.map((fn, k) => '<td>' + esc(r.src[k]) + (/q\d/.test(r.src[k]) ? ' = ' + f(fn(...q), 4) : '') + '</td>').join('') + '</tr>').join('') + '</table>');
    o.mats(rows.map((r, i) => [RB.dhA(...r.fn.map(fn => fn(...q))), 'A' + (i + 1)]));
    o.mat(Tn, (base ? 'ᵁ' : '⁰') + 'T' + (tool ? '_K' : '<sub>' + rows.length + '</sub>'));
    o.answer('position p = <b>' + fv(RB.pof(Tn), 4) + '</b>');
    o.mat(J, 'J (rows vx vy vz ωx ωy ωz; columns per rad or per unit length)');
    const tr = v.raw('task').trim() ? taskRows(v.raw('task')) : [];
    if (tr.length) {
      const Jt = tr.map(r => J[r]); const m = manip(J, tr);
      o.kv([['task rows', v.raw('task')], ['rank of J<sub>t</sub>', String(RB.rank(Jt, 1e-9))], [Jt.length === Jt[0].length ? 'det J<sub>t</sub>' : Jt.length < Jt[0].length ? '√det(J<sub>t</sub>J<sub>t</sub><sup>T</sup>)' : '√det(J<sub>t</sub><sup>T</sup>J<sub>t</sub>) (more task rows than joints: singular = columns dependent)', f(Jt.length === Jt[0].length ? RB.det(Jt) : m, 6)], ['singular here?', m < 1e-6 ? '<b>yes</b>' : 'no']]);
    }
    const qd = v.raw('qd').trim() ? RB.vec(v.raw('qd')) : null;
    if (qd) { const qr = qd.map((x, i) => rows[i] && rows[i].type === 'R' ? x * D2R : x); o.answer('ξ = J q̇ = ' + fv(RB.mul(J, qr), 4) + ' (v then ω)'); }
    const mapv = v.raw('map').trim().toLowerCase().split(/[\s,]+/).filter(x => x);
    let grid = null;
    if (tr.length && mapv.length === 2) {
      const ia = QV.indexOf(mapv[0]), ib = QV.indexOf(mapv[1]); if (ia < 0 || ib < 0 || ia >= rows.length || ib >= rows.length) throw new Error('map: name two joints like q1 q2');
      const rng = i => rows[i].type === 'R' ? [-180, 180] : [Math.min(0, q[i] - 2), q[i] + 2];
      const N = 72, ra = rng(ia), rb = rng(ib); const Z = [];
      for (let i = 0; i <= N; i++) { const rowZ = []; for (let j = 0; j <= N; j++) { const qq = q.slice(); qq[ia] = ra[0] + (ra[1] - ra[0]) * i / N; qq[ib] = rb[0] + (rb[1] - rb[0]) * j / N; rowZ.push(manip(jacq(rows, qq, base, tool).J, tr)); } Z.push(rowZ); }
      const mx = Math.max(...Z.flat()) || 1;
      // singular points: local minima close to zero
      const sing = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) if (Z[i][j] < 0.02 * mx) sing.push([ra[0] + (ra[1] - ra[0]) * i / N, rb[0] + (rb[1] - rb[0]) * j / N]);
      const allSing = sing.length > 0.9 * (N + 1) * (N + 1);
      const thr = 0.02 * mx, A = i => ra[0] + (ra[1] - ra[0]) * i / N, Bv = j => rb[0] + (rb[1] - rb[0]) * j / N;
      const linesA = [], linesB = []; for (let i = 0; i <= N; i++) if (Z[i].every(z => z < thr)) linesA.push(A(i)); for (let j = 0; j <= N; j++) if (Z.every(r => r[j] < thr)) linesB.push(Bv(j));
      const pts = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const z = Z[i][j]; if (z >= thr || linesA.includes(A(i)) || linesB.includes(Bv(j))) continue; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const x = Z[i + a] && Z[i + a][j + b]; return x == null || x >= z; }); if (nb) pts.push([A(i), Bv(j)]); }
      const merge = L => L.filter((x, k) => k === 0 || Math.abs(x - L[k - 1]) > (ra[1] - ra[0]) / N * 1.5);
      const parts = []; if (linesA.length) parts.push(mapv[0] + ' ≈ ' + merge(linesA).map(x => f(x, 2)).join(', ') + ' (for every ' + mapv[1] + ')'); if (linesB.length) parts.push(mapv[1] + ' ≈ ' + merge(linesB).map(x => f(x, 2)).join(', ') + ' (for every ' + mapv[0] + ')');
      if (pts.length) parts.push('isolated points (' + mapv[0] + ', ' + mapv[1] + ') ≈ ' + pts.slice(0, 8).map(p => '(' + f(p[0], 1) + ', ' + f(p[1], 2) + ')').join(', ') + (pts.length > 8 ? ' …' : ''));
      o.p(allSing ? '<b>The task Jacobian is singular everywhere</b> (rank always lower than the task dimension): this robot can never do this task.' : parts.length ? 'Singular on the map grid: ' + parts.join('; ') + '. Read exact values from the determinant formula; the grid step is ' + f((ra[1] - ra[0]) / N, 3) + '.' : 'No singular configuration in this range.');
      grid = { Z, mx, ra, rb, ia, ib, names: mapv };
    }
    if (hasViz(o)) {
      const VZ = G.VZ;
      o.viz((el) => { VZ.scene(el, 'dhbt', S => {
        const ext = Math.max(1, ...Ts.map(T => Math.hypot(...RB.pof(T))), Math.hypot(...RB.pof(Tn)));
        S.frame(RB.eye(4), 'U', { size: ext * 0.22, name: base ? 'U' : '0' });
        if (base) S.frame(Ts[0], '0', { size: ext * 0.16, alpha: 0.8 });
        for (let i = 0; i < rows.length; i++) { const o0 = RB.pof(Ts[i]), z0 = col(Ts[i], 2), d = rows[i].fn[1](...q); const mid = v3.add(o0, v3.sc(z0, d)); S.line(o0, mid, { color: VZ.COL.link, w: 5 }); S.line(mid, RB.pof(Ts[i + 1]), { color: VZ.COL.link, w: 5 }); S.joint(Ts[i], rows[i].type, { label: (rows[i].type === 'R' ? 'q' : 'q') + '<sub>' + (i + 1) + '</sub>' }); S.frame(Ts[i + 1], String(i + 1), { size: ext * 0.13, alpha: 0.7, w: 1.6 }); }
        if (tool) { S.line(RB.pof(Ts[rows.length]), RB.pof(Tn), { color: VZ.COL.link, w: 4 }); S.frame(Tn, 'K', { size: ext * 0.2, name: 'K' }); }
        S.pt(RB.pof(Tn), { color: VZ.COL.target, r: 5 });
        CXe.forEach(([a, b]) => S.line(CX.vec(a), CX.vec(b), { color: VZ.COL.ghost, w: 1.5, alpha: 0.9 }));
        CXp.forEach(n => S.pt(CX.vec(n), { color: VZ.COL.mute, r: 3, label: n }));
      }, { fitExtra: CXp.map(n => CX.vec(n)) }); });
      if (grid) o.viz((el, vctx) => {
        const { Z, mx, ra, rb, names } = grid; const N = Z.length - 1;
        el.innerHTML = '<canvas width="360" height="360" style="width:360px;height:360px;max-width:100%;cursor:crosshair;border-radius:6px"></canvas><div class="small mute">Singularity map: √det(J<sub>t</sub>J<sub>t</sub><sup>T</sup>) over ' + names[0] + ' (→) and ' + names[1] + ' (↑). Dark = singular. Your configuration is the ring; hover to read values' + (true ? ', click to move the robot there' : '') + '.</div><div class="small hov"></div>';
        const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'); const W = 360, s = W / (N + 1);
        for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const t = Math.pow(Z[i][j] / mx, 0.5); const c = Math.round(20 + 200 * t); ctx.fillStyle = 'rgb(' + Math.round(c * 0.35) + ',' + Math.round(c * 0.65) + ',' + c + ')'; ctx.fillRect(i * s, W - (j + 1) * s, s + 0.5, s + 0.5); if (Z[i][j] < 0.02 * mx) { ctx.fillStyle = '#ff8a80'; ctx.fillRect(i * s, W - (j + 1) * s, s + 0.5, s + 0.5); } }
        const X = (q[grid.ia] - ra[0]) / (ra[1] - ra[0]) * W, Y = W - (q[grid.ib] - rb[0]) / (rb[1] - rb[0]) * W; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 7); ctx.stroke();
        ctx.fillStyle = '#e2eaf6'; ctx.font = '11px system-ui'; ctx.fillText(names[0] + ': ' + ra[0] + ' … ' + ra[1], 6, W - 6); ctx.save(); ctx.translate(12, W - 60); ctx.rotate(-Math.PI / 2); ctx.fillText(names[1] + ': ' + f(rb[0], 2) + ' … ' + f(rb[1], 2), 0, 0); ctx.restore();
        const hov = el.querySelector('.hov'); cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); const i = Math.min(N, Math.max(0, Math.floor((e.clientX - r.left) / r.width * (N + 1)))), j = Math.min(N, Math.max(0, Math.floor((1 - (e.clientY - r.top) / r.height) * (N + 1)))); hov.textContent = names[0] + ' = ' + f(ra[0] + (ra[1] - ra[0]) * i / N, 3) + ', ' + names[1] + ' = ' + f(rb[0] + (rb[1] - rb[0]) * j / N, 3) + ' → ' + f(Z[i][j], 4); });
        cv.addEventListener('click', e => { if (!vctx || !vctx.set || !vctx.card) return; const r = cv.getBoundingClientRect(); const qq = q.slice(); qq[grid.ia] = +(ra[0] + (ra[1] - ra[0]) * (e.clientX - r.left) / r.width).toFixed(1); qq[grid.ib] = +(rb[0] + (rb[1] - rb[0]) * (1 - (e.clientY - r.top) / r.height)).toFixed(rows[grid.ib].type === 'R' ? 1 : 3); vctx.set('q', qq.join(', ')); });
      });
    }
  }
});

/* ================================================================ 4. Euler-Lagrange dynamics from bodies (or from D(q), P(q) directly) */
function lagModel(spec) {
  // spec: n, bodies [{m, x, y, z?, phi?, I}] (expressions in q1..q3), or D (n×n exprs) + P (expr); g vector
  const n = spec.n, h = 1e-6, h2 = 1e-4;
  const V = QV.slice(0, n);
  let Dfun, Pfun, pos = null;
  if (spec.D) {
    const Dc = spec.D.map(r => r.map(e => RB.compile(e, V))); Dfun = q => Dc.map(r => r.map(fn => fn(...q)));
    const Pc = RB.compile(spec.P || '0', V); Pfun = q => Pc(...q);
  } else {
    const B = spec.bodies.map(b => ({ m: b.m, I: b.I || 0, p: [b.x, b.y, b.z || '0'].map(e => RB.compile(e, V)), phi: b.phi ? RB.compile(b.phi, V) : null }));
    pos = q => B.map(b => b.p.map(fn => fn(...q)));
    const jac = (fn, q) => V.map((_, k) => { const a = q.slice(), c = q.slice(); a[k] += h; c[k] -= h; return (fn(a) - fn(c)) / (2 * h); });
    Dfun = q => { const D = RB.zeros(n, n); B.forEach(b => { const Jv = [0, 1, 2].map(i => jac(qq => b.p[i](...qq), q)); const Jw = b.phi ? jac(qq => b.phi(...qq), q) : V.map(() => 0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < 3; k++) s += Jv[k][i] * Jv[k][j]; D[i][j] += b.m * s + b.I * Jw[i] * Jw[j]; } }); return D; };
    Pfun = q => B.reduce((s, b) => { const p = b.p.map(fn => fn(...q)); return s - b.m * RB.dot(spec.g, p); }, 0);
  }
  const dD = (q, k) => { const a = q.slice(), c = q.slice(); a[k] += h2; c[k] -= h2; const A = Dfun(a), Cm = Dfun(c); return A.map((r, i) => r.map((x, j) => cl((x - Cm[i][j]) / (2 * h2)))); };
  const cl = x => Math.abs(x) < 5e-6 ? 0 : x;
  const at = (q, dq, ddq) => {
    const D = Dfun(q).map(r => r.map(cl)); const dDk = V.map((_, k) => dD(q, k));
    const chr = []; // c[i][j][k] = ½(∂d_kj/∂q_i + ∂d_ki/∂q_j − ∂d_ij/∂q_k)
    for (let i = 0; i < n; i++) { chr.push([]); for (let j = 0; j < n; j++) { chr[i].push([]); for (let k = 0; k < n; k++) chr[i][j].push(cl(0.5 * (dDk[i][k][j] + dDk[j][k][i] - dDk[k][i][j]))); } }
    const C = RB.zeros(n, n); for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) { let s = 0; for (let i = 0; i < n; i++) s += chr[i][j][k] * dq[i]; C[k][j] = s; }
    const gv = V.map((_, k) => { const a = q.slice(), c = q.slice(); a[k] += h2; c[k] -= h2; return cl((Pfun(a) - Pfun(c)) / (2 * h2)); });
    const Dd = RB.zeros(n, n); for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Dd[i][j] += dDk[k][i][j] * dq[k];
    const N = Dd.map((r, i) => r.map((x, j) => x - 2 * C[i][j]));
    const Dq = RB.mul(D, ddq), Cq = RB.mul(C, dq);
    const tau = Dq.map((x, i) => x + Cq[i] + gv[i]);
    const K = 0.5 * RB.dot(dq, RB.mul(D, dq)), P = Pfun(q);
    // Fu–Lee–Gonzalez h_ikm = ∂d_ik/∂q_m − ½ ∂d_km/∂q_i
    const hF = []; for (let i = 0; i < n; i++) { hF.push([]); for (let k = 0; k < n; k++) { hF[i].push([]); for (let m = 0; m < n; m++) hF[i][k].push(cl(dDk[m][i][k] - 0.5 * dDk[i][k][m])); } }
    return { D, chr, C, g: gv, Dd, N, Dq, Cq, tau, K, P, hF };
  };
  return { at, pos, Dfun };
}
const qConv = (s, types) => RB.vec(s).map((x, i) => (types[i] || 'R') === 'R' ? x * D2R : x);
add({
  id: 'lagr', topic: 'dyn', title: 'Euler–Lagrange dynamics of any 1–3 joint arm from its bodies: K, P, D(q), Christoffel symbols, C, g, τ, Ḋ − 2C',
  desc: 'Describe each body by its mass, the position of its centre of mass as a function of q1, q2, q3 (angles in <b>radians</b> inside the formulas: use <code>cos(q1)</code>), its absolute angle φ(q) in the plane and its inertia I about the centre of mass (axis ⟂ to the plane; point mass: 0). The calculator builds D(q) = Σ m J<sub>v</sub><sup>T</sup>J<sub>v</sub> + I J<sub>ω</sub><sup>T</sup>J<sub>ω</sub>, P = −Σ m g·r<sub>c</sub>, the Christoffel symbols c<sub>ijk</sub> = ½(∂d<sub>kj</sub>/∂q<sub>i</sub> + ∂d<sub>ki</sub>/∂q<sub>j</sub> − ∂d<sub>ij</sub>/∂q<sub>k</sub>), C, g = ∂P/∂q and τ = D q̈ + C q̇ + g, all numerically at the state you give. Or switch the mode and type D(q) and P(q) directly (exercise “given the inertia matrix …”).',
  inputs: [
    { id: 'mode', label: 'Model from', type: 'select', opts: [['bodies', 'bodies (mass, centre of mass, angle, inertia)'], ['D', 'D(q) and P(q) typed directly']], def: 'bodies' },
    { id: 'types', label: 'Joint types (R or P, one per joint)', type: 'text', def: 'R R' },
    { id: 'bodies', label: 'Bodies: m | x_c(q) | y_c(q) | φ(q) | I_c  (one per line)', type: 'area', rows: 4, def: '1 | 0.5*cos(q1) | 0.5*sin(q1) | q1 | 1/12\n1 | cos(q1)+0.5*cos(q1+q2) | sin(q1)+0.5*sin(q1+q2) | q1+q2 | 1/12' },
    { id: 'Dq', label: 'D(q) (mode “typed”; rows with ; or new lines, entries with |)', type: 'area', rows: 2, def: '2 | 2*cos(q2-q1)\n2*cos(q2-q1) | 4' },
    { id: 'Pq', label: 'P(q) (mode “typed”, optional)', type: 'text', def: '0' },
    { id: 'g', label: 'Gravity vector g (x y z)', type: 'text', def: '0 -9.81 0' },
    { id: 'q', label: 'q (deg for R, m for P)', type: 'text', def: '30, 45' },
    { id: 'dq', label: 'q̇ (deg/s for R, m/s for P)', type: 'text', def: '20, 10' },
    { id: 'ddq', label: 'q̈ (deg/s² for R, m/s² for P)', type: 'text', def: '5, 0' },
    { id: 'draw', label: 'Optional drawing: points of the arm, x(q), y(q) per line (base first)', type: 'area', rows: 3, def: '0 | 0\ncos(q1) | sin(q1)\ncos(q1)+cos(q1+q2) | sin(q1)+sin(q1+q2)' }
  ],
  presets: [],
  run(v, o) {
    const types = v.raw('types').trim().toUpperCase().split(/[\s,]+/).filter(x => x); const n = types.length;
    if (n < 1 || n > 3) throw new Error('1 to 3 joints');
    const g = RB.vec(v.raw('g')); while (g.length < 3) g.push(0);
    let spec;
    const split = l => l.split('|').map(s => s.trim());
    if (v.raw('mode') === 'D') {
      const Dr = v.raw('Dq').split(/\n|;/).map(l => l.trim()).filter(l => l).map(split);
      if (Dr.length !== n || Dr.some(r => r.length !== n)) throw new Error('D(q) must be ' + n + '×' + n + ' (entries separated by |)');
      spec = { n, D: Dr, P: v.raw('Pq').trim() || '0', g };
    } else {
      const bodies = v.raw('bodies').split('\n').map(l => l.replace(/%.*$/, '').trim()).filter(l => l).map(l => { const p = split(l); if (p.length < 3) throw new Error('body needs at least m | x | y: ' + l); return { m: RB.num(p[0]), x: p[1], y: p[2], phi: p[3] && p[3] !== '-' ? p[3] : null, I: p[4] ? RB.num(p[4]) : 0, z: p[5] || '0' }; });
      spec = { n, bodies, g };
    }
    const q = qConv(v.raw('q'), types), dq = qConv(v.raw('dq'), types), ddq = qConv(v.raw('ddq'), types);
    [q, dq, ddq].forEach(a => { while (a.length < n) a.push(0); a.length = n; });
    const M = lagModel(spec); const r = M.at(q, dq, ddq);
    o.kv([['q (rad / m)', fv(q, 5)], ['q̇ (rad/s / m/s)', fv(dq, 5)], ['q̈', fv(ddq, 5)]]);
    o.kv([['kinetic energy K = ½q̇ᵀD q̇', '<b>' + f(r.K, 6) + ' J</b>'], ['potential energy P', '<b>' + f(r.P, 6) + ' J</b> (zero at the origin of the frame)'], ['Lagrangian L = K − P', f(r.K - r.P, 6)]]);
    o.mats([[r.D, 'D(q)'], [r.C, 'C(q, q̇)'], [r.g.map(x => [x]), 'g(q) = ∂P/∂q']]);
    const names = QV.slice(0, n).map(s => s.replace('q', ''));
    const chrRows = []; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = i; j < n; j++) chrRows.push(['c<sub>' + names[i] + names[j] + names[k] + '</sub>' + (i !== j ? ' = c<sub>' + names[j] + names[i] + names[k] + '</sub>' : ''), f(r.chr[i][j][k], 6)]);
    o.h('<details><summary>Christoffel symbols c<sub>ijk</sub> (course / Spong notation: τ<sub>k</sub> = Σ d<sub>kj</sub>q̈<sub>j</sub> + Σ c<sub>ijk</sub>q̇<sub>i</sub>q̇<sub>j</sub> + g<sub>k</sub>)</summary>' + UI.Out.prototype.kv.call({ h: x => x }, chrRows) + '</details>');
    const hRows = []; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) for (let m = 0; m < n; m++) hRows.push(['h<sub>' + names[i] + names[k] + names[m] + '</sub>', f(r.hF[i][k][m], 6)]);
    o.h('<details><summary>Fu–Lee–Gonzalez h<sub>ikm</sub> = ∂d<sub>ik</sub>/∂q<sub>m</sub> − ½∂d<sub>km</sub>/∂q<sub>i</sub> (the notation used in the NUS example sheets: h<sub>i</sub> = Σ h<sub>ikm</sub>q̇<sub>k</sub>q̇<sub>m</sub>)</summary>' + UI.Out.prototype.kv.call({ h: x => x }, hRows) + '</details>');
    o.answer('τ = D q̈ + C q̇ + g = ' + fv(r.Dq, 4) + ' + ' + fv(r.Cq, 4) + ' + ' + fv(r.g, 4) + ' = <b>' + fv(r.tau, 4) + '</b>' + (types.some(t => t === 'P') ? ' (N·m for revolute rows, N for prismatic rows)' : ' N·m'));
    const skew = Math.max(...r.N.map((row, i) => row.map((x, j) => Math.abs(x + r.N[j][i]))).flat());
    o.p('Ḋ − 2C at this state = ' + UI.matHTML(r.N, null, 4) + ' → N + Nᵀ max |entry| = ' + f(skew, 2) + (skew < 1e-5 ? ' ✓ skew-symmetric' : ''));
    if (n === 2) { const ev = (() => { const [[a, b], [, d]] = r.D; const tr = a + d, dt = a * d - b * b, s = Math.sqrt(Math.max(0, tr * tr / 4 - dt)); return [tr / 2 + s, tr / 2 - s]; })(); o.kv([['eigenvalues of D (axes of the torque ellipse for |q̈| = 1)', f(ev[0], 5) + ', ' + f(ev[1], 5)]]); }
    if (hasViz(o)) {
      const VZ = G.VZ; const drawL = v.raw('draw').split('\n').map(l => l.trim()).filter(l => l).map(l => split(l).map(e => RB.compile(e, QV.slice(0, n))));
      const pos = M.pos ? M.pos(q) : null;
      o.vizRow([{ fn: (el) => {
        const F = VZ.fig({ W: 360, H: 300 });
        const pts = drawL.map(p => [p[0](...q), p[1](...q)]);
        if (pts.length) { F.line([pts[0][0] - 0.3, pts[0][1]], [pts[0][0] + 0.3, pts[0][1]], { color: VZ.COL.mute, w: 3 }); F.path(pts, { color: VZ.COL.link, w: 6 }); pts.forEach((p, i) => i < pts.length - 1 && F.dot(p, { color: VZ.COL.joint, r: 6 })); }
        if (pos) pos.forEach((p, i) => F.dot([p[0], p[1]], { color: VZ.COL.target, r: 4 + 3 * Math.sqrt(spec.bodies[i].m / Math.max(...spec.bodies.map(b => b.m))), label: 'm' + (i + 1) }));
        const all = (pts.length ? pts : (pos || [[0, 0]]).map(p => [p[0], p[1]])); const cx = all.reduce((s, p) => s + p[0], 0) / all.length, ext = Math.max(0.5, ...all.map(p => Math.hypot(p[0] - all[0][0], p[1] - all[0][1])));
        const gn = Math.hypot(g[0], g[1]); if (gn > 0) { const a = [all[0][0] + ext * 0.9, all[0][1] + ext * 0.5]; F.arrow(a, [a[0] + g[0] / gn * ext * 0.35, a[1] + g[1] / gn * ext * 0.35], { color: VZ.COL.mute, w: 2, label: 'g' }); }
        el.innerHTML = F.render(360, 300) + '<div class="small mute">The arm at q = ' + fv(RB.vec(v.raw('q')), 3) + '. Orange dots: centres of mass.</div>';
      } }, { fn: (el) => {
        el.innerHTML = '<div class="small"><b>Where τ comes from</b></div>' + r.tau.map((t, i) => VZ.bars([['D q̈', r.Dq[i], VZ.COL.acc], ['C q̇', r.Cq[i], VZ.COL.vel], ['g', r.g[i], VZ.COL.target], ['τ' + (i + 1), t, VZ.COL.good]], { W: 340, L: 50 })).join('');
      } }, ...(n === 2 ? [{ fn: (el) => {
        // torque ellipse: τ = D a for unit joint accelerations a
        const F = VZ.fig({ W: 300, H: 300 }); const P = []; for (let k = 0; k <= 72; k++) { const a = [Math.cos(k * 5 * D2R), Math.sin(k * 5 * D2R)]; const t = RB.mul(r.D, a); P.push(t); }
        const R = Math.max(...P.map(p => Math.hypot(...p))); F.line([-R * 1.1, 0], [R * 1.1, 0], { color: VZ.COL.grid, w: 1 }); F.line([0, -R * 1.1], [0, R * 1.1], { color: VZ.COL.grid, w: 1 });
        F.path(P, { color: VZ.COL.acc, w: 2.5 }); F.text([R * 1.05, 0], 'τ₁', { color: VZ.COL.mute }); F.text([0, R * 1.05], 'τ₂', { color: VZ.COL.mute });
        el.innerHTML = F.render(300, 300) + '<div class="small mute">Torque ellipse: the τ = D(q) q̈ needed for every unit joint acceleration |q̈| = 1 (no gravity, at rest).</div>';
      } }] : [])]);
    }
  }
});

/* ================================================================ 5. computed-torque control design with a smooth trajectory (single link) */
function trajFn(kind, a0, a1, T) {
  const dA = a1 - a0;
  if (kind === 'quintic') { const c = [a0, 0, 0, 10 * dA / T ** 3, -15 * dA / T ** 4, 6 * dA / T ** 5]; return { c, p: t => { t = Math.min(Math.max(t, 0), T); return RB.polyval(c, t); }, v: t => t < 0 || t > T ? 0 : RB.polyval(RB.polyder(c), t), a: t => t < 0 || t > T ? 0 : RB.polyval(RB.polyder(RB.polyder(c)), t) }; }
  if (kind === 'cubic') { const c = [a0, 0, 3 * dA / T ** 2, -2 * dA / T ** 3]; return { c, p: t => { t = Math.min(Math.max(t, 0), T); return RB.polyval(c, t); }, v: t => t < 0 || t > T ? 0 : RB.polyval(RB.polyder(c), t), a: t => t < 0 || t > T ? 0 : RB.polyval(RB.polyder(RB.polyder(c)), t) }; }
  // bang-bang: constant acceleration then constant deceleration
  const acc = 4 * dA / T ** 2, h = T / 2;
  return { acc, p: t => { t = Math.min(Math.max(t, 0), T); return t <= h ? a0 + 0.5 * acc * t * t : a0 + dA / 2 + acc * h * (t - h) - 0.5 * acc * (t - h) ** 2; }, v: t => t < 0 || t > T ? 0 : t <= h ? acc * t : acc * (T - t), a: t => t < 0 || t > T ? 0 : t <= h ? acc : -acc };
}
add({
  id: 'ctdesign', topic: 'ctrl', title: 'Design a computed-torque controller and a smooth trajectory for one link (move α from A to B in T seconds without overshoot)',
  desc: 'Model T = ML²α̈ + MgL cos α + bα̇ (point mass M at distance L, viscous friction b). Control law u = D(α)v + H(α, α̇) with v = α̈<sub>d</sub> + K<sub>v</sub>(α̇<sub>d</sub> − α̇) + K<sub>p</sub>(α<sub>d</sub> − α) gives ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0. No overshoot ⇒ critically damped: K<sub>v</sub>² = 4K<sub>p</sub> (ζ = 1). Trajectory: quintic (zero velocity and acceleration at both ends), cubic (zero velocity) or constant acceleration then constant deceleration (bang-bang).',
  inputs: [
    { id: 'M', label: 'M (kg)', type: 'num', def: '1' }, { id: 'L', label: 'L (m)', type: 'num', def: '1' }, { id: 'g', label: 'g', type: 'num', def: '9.8' }, { id: 'b', label: 'viscous friction b (T has + bα̇)', type: 'num', def: '0' },
    { id: 'kind', label: 'Trajectory', type: 'select', opts: [['quintic', 'quintic (5th order): zero v and a at both ends'], ['cubic', 'cubic: zero v at both ends'], ['bang', 'constant +a then −a (bang-bang)']], def: 'quintic' },
    { id: 'a01', label: 'Start and end angle (deg)', type: 'text', def: '0, 90' }, { id: 'T', label: 'Duration T (s)', type: 'num', def: '1' },
    { id: 'wn', label: 'Error dynamics ω_n (rad/s); K_p = ω_n², K_v = 2ω_n', type: 'num', def: '10' },
    { id: 'e0', label: 'Initial error α_d(0) − α(0) (deg), to see the error decay', type: 'num', def: '5' },
    { id: 'mh', label: 'Model error: mass used by the controller (= M for a perfect model)', type: 'num', def: '1' }
  ],
  presets: [],
  run(v, o) {
    const M = v.n('M'), L = v.n('L'), g = v.n('g'), b = v.n('b'), T = v.n('T'), wn = v.n('wn'), mh = v.n('mh');
    const [A0, A1] = RB.vec(v.raw('a01')); const kind = v.raw('kind'); const tj = trajFn(kind, A0, A1, T);
    const Kp = wn * wn, Kv = 2 * wn;
    const lines = [];
    if (kind === 'quintic') lines.push('α<sub>d</sub>(t) = a₀ + a₃t³ + a₄t⁴ + a₅t⁵ with a₀ = ' + f(A0) + ', a₁ = a₂ = 0, a₃ = 10Δ/T³ = <b>' + f(tj.c[3], 6) + '</b>, a₄ = −15Δ/T⁴ = <b>' + f(tj.c[4], 6) + '</b>, a₅ = 6Δ/T⁵ = <b>' + f(tj.c[5], 6) + '</b> (deg)',
      'α̇<sub>d</sub>(t) = ' + f(3 * tj.c[3], 6) + 't² + ' + f(4 * tj.c[4], 6) + 't³ + ' + f(5 * tj.c[5], 6) + 't⁴ ; α̈<sub>d</sub>(t) = ' + f(6 * tj.c[3], 6) + 't + ' + f(12 * tj.c[4], 6) + 't² + ' + f(20 * tj.c[5], 6) + 't³ (deg/s, deg/s²)');
    else if (kind === 'cubic') lines.push('α<sub>d</sub>(t) = a₀ + a₂t² + a₃t³, a₂ = 3Δ/T² = <b>' + f(tj.c[2], 6) + '</b>, a₃ = −2Δ/T³ = <b>' + f(tj.c[3], 6) + '</b> (deg). Acceleration jumps at t = 0 and T.');
    else lines.push('Half the move with +a, half with −a: ½a(T/2)² = Δ/2 ⇒ a = 4Δ/T² = <b>' + f(tj.acc, 6) + ' deg/s²</b>, top speed aT/2 = ' + f(tj.acc * T / 2, 6) + ' deg/s.',
      'α<sub>d</sub>(t) = ' + f(A0) + ' + ' + f(tj.acc / 2, 6) + 't² for 0 ≤ t ≤ ' + f(T / 2) + '; = ' + f(A0 + (A1 - A0) / 2, 6) + ' + ' + f(tj.acc * T / 2, 6) + '(t − ' + f(T / 2) + ') − ' + f(tj.acc / 2, 6) + '(t − ' + f(T / 2) + ')² for ' + f(T / 2) + ' &lt; t ≤ ' + f(T) + '.');
    o.steps(['Model: D(α) = ML² = ' + f(M * L * L, 6) + ', H(α, α̇) = MgL cos α + bα̇ = ' + f(M * g * L, 6) + ' cos α' + (b ? ' + ' + f(b) + 'α̇' : '') + '.',
      'Control: u = D(α)v + H(α, α̇), v = r − K<sub>v</sub>α̇ − K<sub>p</sub>α with r = α̈<sub>d</sub> + K<sub>v</sub>α̇<sub>d</sub> + K<sub>p</sub>α<sub>d</sub> (α, α̇ measured).',
      'Closed loop: ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0, characteristic s² + K<sub>v</sub>s + K<sub>p</sub> = 0; no overshoot ⇒ critical damping K<sub>v</sub>² = 4K<sub>p</sub>. With ω<sub>n</sub> = ' + f(wn) + ': K<sub>p</sub> = <b>' + f(Kp, 6) + '</b>, K<sub>v</sub> = <b>' + f(Kv, 6) + '</b>, double pole at −' + f(wn) + '.', ...lines]);
    // simulate (radians)
    const N = 4000, Tend = T * 1.6, dt = Tend / N; const r2 = x => x * D2R;
    let x = [r2(A0 - v.n('e0')), 0]; const PA = [], PD = [], PE = [], PU = [];
    const fx = (t, x) => { const ad = r2(tj.p(t)), vd = r2(tj.v(t)), acd = r2(tj.a(t)); const vv = acd + Kv * (vd - x[1]) + Kp * (ad - x[0]); const u = mh * L * L * vv + mh * g * L * Math.cos(x[0]) + b * x[1]; return [x[1], (u - M * g * L * Math.cos(x[0]) - b * x[1]) / (M * L * L), u]; };
    let emax = 0, umax = 0;
    for (let i = 0; i <= N; i++) { const t = i * dt; const k1 = fx(t, x); PA.push([t, x[0] / D2R]); PD.push([t, tj.p(t)]); PE.push([t, tj.p(t) - x[0] / D2R]); PU.push([t, k1[2]]); umax = Math.max(umax, Math.abs(k1[2])); if (t > T * 0.5) emax = Math.max(emax, Math.abs(tj.p(t) - x[0] / D2R));
      const k2 = fx(t + dt / 2, [x[0] + dt / 2 * k1[0], x[1] + dt / 2 * k1[1]]), k3 = fx(t + dt / 2, [x[0] + dt / 2 * k2[0], x[1] + dt / 2 * k2[1]]), k4 = fx(t + dt, [x[0] + dt * k3[0], x[1] + dt * k3[1]]);
      x = [x[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; }
    const over = Math.max(...PA.map(p => p[1])) - A1;
    o.answer('K<sub>p</sub> = ' + f(Kp, 5) + ', K<sub>v</sub> = ' + f(Kv, 5) + '; reference r(t) = α̈<sub>d</sub> + K<sub>v</sub>α̇<sub>d</sub> + K<sub>p</sub>α<sub>d</sub>. Simulation: overshoot past ' + f(A1) + '° = ' + f(Math.max(0, over), 4) + '°, max |e| after T/2 = ' + f(emax, 4) + '°, peak torque ' + f(umax, 4) + ' N·m');
    if (hasViz(o)) {
      const VZ = G.VZ;
      o.viz((el) => VZ.scrub(el, 'ctdesign', { t0: 0, t1: Tend, xlabel: 't [s]', panels: [
        { name: 'angle', ylabel: 'deg', series: [{ name: 'α(t)', pts: PA }, { name: 'α_d(t)', pts: PD, dash: true, color: '#8796ad' }] },
        { name: 'error', ylabel: 'deg', series: [{ name: 'e = α_d − α', pts: PE, color: VZ.COL.target }] },
        { name: 'torque', ylabel: 'N·m', series: [{ name: 'u(t)', pts: PU, color: VZ.COL.vel }] }],
        side: t => VZ.dial(VZ.at(PA, t) * D2R, { ref: VZ.at(PD, t) * D2R, label: 'α' }) + '<div class="small">α = ' + f(VZ.at(PA, t), 3) + '°<br>α<sub>d</sub> = ' + f(VZ.at(PD, t), 3) + '° (dashed)<br>u = ' + f(VZ.at(PU, t), 3) + ' N·m</div>' }));
    } else o.plot([{ name: 'α', pts: PA }, { name: 'α_d', pts: PD, dash: true }], { xlabel: 't [s]' });
  }
});

/* ================================================================ 6. kinetic energy of a rotating rigid body (inertia tensor) */
add({
  id: 'rigidke', topic: 'dyn', title: 'Rotating rigid body: inertia tensor, axis of rotation, kinetic energy K = ½ωᵀIω',
  desc: 'Box a × b × c about its centre: I = diag(m(b² + c²)/12, m(a² + c²)/12, m(a² + b²)/12). Solid cylinder (radius r, length h along z): diag(m(3r² + h²)/12, m(3r² + h²)/12, mr²/2). Slender rod (length L along x): diag(0, mL²/12, mL²/12). If the body spins about a fixed axis through a point that is not the centre, use the parallel-axis shift I<sub>p</sub> = I<sub>c</sub> + m(|d|²E − d dᵀ). K = ½ωᵀIω; for a fixed axis with unit k: K = ½(kᵀIk)|ω|².',
  inputs: [
    { id: 'shape', label: 'Body', type: 'select', opts: [['box', 'box a × b × c'], ['cyl', 'solid cylinder r, h'], ['rod', 'slender rod L']], def: 'box' },
    { id: 'm', label: 'mass m (kg) — or leave and give density', type: 'text', def: '' }, { id: 'rho', label: 'density (kg/m³), used if m is empty', type: 'text', def: '4000' },
    { id: 'dims', label: 'dimensions (m): a, b, c  |  r, h  |  L', type: 'text', def: '0.15, 0.15, 0.2' },
    { id: 'w', label: 'angular velocity: direction (x y z) and |ω| (rad/s)', type: 'text', def: '0.15 0.15 0.2, 6' },
    { id: 'd', label: 'Axis passes through point d (from the centre; empty = centre)', type: 'text', def: '' }
  ],
  presets: [],
  run(v, o) {
    const sh = v.raw('shape'), dm = RB.vec(v.raw('dims'));
    const vol = sh === 'box' ? dm[0] * dm[1] * dm[2] : sh === 'cyl' ? Math.PI * dm[0] ** 2 * dm[1] : 0;
    const m = v.raw('m').trim() ? RB.num(v.raw('m')) : RB.num(v.raw('rho')) * vol;
    let I;
    if (sh === 'box') { const [a, b, c] = dm; I = [[m * (b * b + c * c) / 12, 0, 0], [0, m * (a * a + c * c) / 12, 0], [0, 0, m * (a * a + b * b) / 12]]; }
    else if (sh === 'cyl') { const [r, h] = dm; I = [[m * (3 * r * r + h * h) / 12, 0, 0], [0, m * (3 * r * r + h * h) / 12, 0], [0, 0, m * r * r / 2]]; }
    else { const L = dm[0]; I = [[0, 0, 0], [0, m * L * L / 12, 0], [0, 0, m * L * L / 12]]; }
    const wv = RB.vec(v.raw('w')); const k = RB.unit(wv.slice(0, 3)), W = wv[3] != null ? wv[3] : RB.norm(wv.slice(0, 3)); const w = k.map(x => x * W);
    let Ip = I; const d = v.raw('d').trim() ? RB.vec(v.raw('d')) : null;
    if (d) { const dd = RB.dot(d, d); Ip = I.map((r, i) => r.map((x, j) => x + m * ((i === j ? dd : 0) - d[i] * d[j]))); }
    const Iw = RB.mul(Ip, w), K = 0.5 * RB.dot(w, Iw);
    o.kv([['mass m', f(m, 6) + ' kg' + (v.raw('m').trim() ? '' : ' (= density × volume ' + f(vol, 6) + ' m³)')], ['unit axis k', fv(k, 5)], ['ω = |ω| k', fv(w, 5) + ' rad/s'], ['I about the axis = kᵀIk', f(RB.dot(k, RB.mul(Ip, k)), 6) + ' kg·m²']]);
    o.mats([[I, 'I_c (centre, body axes)'], ...(d ? [[Ip, 'I_p (shifted to d)']] : [])]);
    o.answer('K = ½ωᵀIω = <b>' + f(K, 6) + ' J</b>');
    o.p('Principal form: K = ½(I₁ω₁² + I₂ω₂² + I₃ω₃²) = ½(' + [0, 1, 2].map(i => f(Ip[i][i], 5) + '·' + f(w[i], 4) + '²').join(' + ') + ')' + (d ? ' + off-diagonal terms' : '') + '.');
    if (hasViz(o) && sh === 'box') { const VZ = G.VZ; const [a, b, c] = dm.map(x => x / 2); o.viz((el) => VZ.scene(el, 'rigidke', S => {
      const C = [[-a, -b, -c], [a, -b, -c], [a, b, -c], [-a, b, -c], [-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]];
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => S.line(C[i], C[j], { color: VZ.COL.link, w: 2 }));
      S.poly([C[4], C[5], C[6], C[7]], { fill: VZ.COL.acc, alpha: 0.12 });
      const p0 = d || [0, 0, 0], L = Math.hypot(a, b, c) * 1.6; S.line(v3.sub(p0, v3.sc(k, L)), v3.add(p0, v3.sc(k, L)), { color: VZ.COL.joint, dash: true, w: 1.5 }); S.arrow(p0, v3.add(p0, v3.sc(k, L * 0.9)), { color: VZ.COL.joint, w: 3, label: 'ω' });
      let u = RB.cross(k, [0, 0, 1]); if (RB.norm(u) < 0.2) u = RB.cross(k, [1, 0, 0]); u = RB.unit(u); S.arc(v3.add(p0, v3.sc(k, L * 0.6)), u, RB.cross(k, u), 1.6 * Math.PI, { color: VZ.COL.joint, rel: 0.18 });
      S.frame(RB.eye(4), 'c', { size: Math.min(a, b, c) * 1.6 });
    })); }
  }
});

/* ================================================================ presets for the new calculators */
const P = (cid, list) => { const c = byId(cid); if (c) list.forEach(x => c.presets.push(x)); };
const BLOCK24 = 'x = unit([3 4 5])      % direction of edge BC\ny = unit([4 2 -4])     % direction of edge BA\nz = cross(x, y)\nE = [5 6 7]\nB = E - 3*x - y + 2*z  % E = B + 3x + 1y - 2z (block 3 x 1 x 2)\nC = B + 3*x\nA = B + y\nD = B + 3*x + y\nG = B - 2*z\nH = B + 3*x - 2*z\nF = B + y - 2*z';
P('bodymove', [
  { id: 'x21q3', name: 'NUS ME4245 Quiz 1 2021 Q3: F after Rot(Z_A, 30°), Rot(EH, 40°), Trans(BC, 2)', vals: { pts: 'F = [0 4 8]\nE = [0 6 8]\nG = [2 4 8]\nH = [2 6 8]\nD = [0 6 6]\nB = [2 4 6]\nC = [2 6 6]\nA = [0 4 6]', mov: 'A B C D E F G H', edges: 'AB BC CD DA EF FG GH HE AF BG CH DE', ops: 'rot z 30\nrot E H 40\ntrans B C 2', hi: 'F' }, expect: 'F = (−3, 5.196, 8)' },
  { id: 'x24q1', name: 'NUS ME4245 Quiz 1 2024 Q1: corner B, then Rot(BC, 20°), Rot(Z_U, 30°), Trans(BA, 2) → E', vals: { pts: BLOCK24, mov: 'A B C D E F G H', edges: 'AB BC CD DA EF FG GH HE AF BG CH DE', ops: 'rot B C 20\nrot z 30\ntrans B A 2', hi: 'B E' }, expect: 'B = E − 3x − y + 2z; E after the motions' }
]);
P('eulerany', [{ id: 'x21q2', name: 'NUS ME4245 Quiz 1 2021 Q2: R = Rot(z,q1)Rot(x,q2)Rot(z,q3)', vals: { seq: 'zxz', R: '-0.25 -0.866 0.433\n0.433 -0.5 -0.75\n0.866 0 0.5' }, expect: '(q1, q2, q3) = (30°, 60°, 90°) or (−150°, −60°, −90°)' }]);
const T_UA = '0 0 1 0\n1 0 0 0\n0 1 0 0\n0 0 0 1';
P('dhbt', [
  { id: 'x21q1', name: 'NUS ME4245 Quiz 1 2021 Q1: 2R robot ABC (AB = 4, BC = 3, 30°), CE = 1', vals: { tab: 'R q1 0 2 90\nR q2 3-2*sqrt(3) 0 90', q: '30, 90', base: '', tool: '-1 0 0 0\n0 -1 0 0\n0 0 1 1\n0 0 0 1', task: 'vx vy vz', map: '', qd: '', ctx: 'A = [0 0 0]\nB = [0 4 0]\nC = [1.5 4-1.5*sqrt(3) 0]', ctxe: 'AB BC' }, expect: 'θ₁ = q₁ (30° as drawn), a₁ = 2, α₁ = 90°; θ₂ = q₂ (90° as drawn), d₂ = 3 − 2√3, α₂ = 90°; E = (2.366, 1.902, 0)' },
  { id: 'x17q1', name: 'NUS ME4245 Quiz 1.2 2017 Q1: joints at A (axis X_A) and C (axis BC), AB = BC = 6, CE = 2', vals: { tab: 'R q1 0 3 -90\nR q2 6-6*cosd(30) 0 90', q: '60, 90', base: T_UA, tool: '0 1 0 0\n-1 0 0 0\n0 0 1 2\n0 0 0 1', task: 'vx vy vz', map: '', qd: '', ctx: 'A = [0 0 0]\nB = [0 6 0]\nC = [0 6-6*cosd(30) 3]', ctxe: 'AB BC' }, expect: 'DH (θ, d, a, α): (q₁ = 60°, 0, 3, −90°), (q₂ = 90°, 0.8, 0, 90°); E = (0, 1.804, 4.732) in A' },
  { id: 'x17q2b', name: 'NUS 2017 Quiz 1.2 Q2b: RRP robot, task (u_x, u_y, u_z)', vals: { tab: 'R q1 0 3 0\nR q2 0 2 0\nP 0 q3 0 0', q: '30, 45, 0.5', base: '', tool: '', task: 'vx vy vz', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'det = 6 sin q₂ → singular at q₂ = 0°, 180°' },
  { id: 'x17q2c', name: 'NUS 2017 Quiz 1.2 Q2c: task (u_x, u_y, ω_z)', vals: { tab: 'R q1 0 3 0\nR q2 0 2 0\nP 0 q3 0 0', q: '30, 45, 0.5', base: '', tool: '', task: 'vx vy wz', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'always singular (the prismatic joint cannot help and ω_z = q̇₁ + q̇₂)' },
  { id: 'x17q2d', name: 'NUS 2017 Quiz 1.2 Q2d: task (u_y, u_z)', vals: { tab: 'R q1 0 3 0\nR q2 0 2 0\nP 0 q3 0 0', q: '30, 45, 0.5', base: '', tool: '', task: 'vy vz', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'singular when c₁ = 0 and c₁₂ = 0: (q₁, q₂) = (±90°, 0°) or (±90°, 180°)' },
  { id: 'x17q2e', name: 'NUS 2017 Quiz 1.2 Q2e: task (u_y, ω_z)', vals: { tab: 'R q1 0 3 0\nR q2 0 2 0\nP 0 q3 0 0', q: '30, 45, 0.5', base: '', tool: '', task: 'vy wz', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'det = 3 cos q₁ → singular at q₁ = ±90°' },
  { id: 'x07', name: 'NUS ME4245 Quiz 2 2007 Q1: R + P arm (link 1, slide at 60°), β = 30°, ρ = 1', vals: { tab: 'R q1-30 0 sqrt(3)/2 -90\nP -90 0.5+q2 0 90', q: '30, 1', base: '', tool: '', task: 'vx vy', map: 'q1 q2', qd: '', ctx: 'O = [0 0 0]\nP = [cosd(30) sind(30) 0]', ctxe: 'OP' }, expect: 'q₁ = β − 30°, q₂ = ½ + ρ; (u_x, u_y): det = −(ρ + ½) → singular at ρ = −½; (u_x, ω_z): β = 30°; (u_y, ω_z): β = −60°' },
  { id: 'x07b', name: 'NUS 2007 Quiz 2 Q1e: same arm, task (u_x, ω_z)', vals: { tab: 'R q1-30 0 sqrt(3)/2 -90\nP -90 0.5+q2 0 90', q: '30, 1', base: '', tool: '', task: 'vx wz', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'det = −cos(β + 60°) → β = 30° (or −150°)' },
  { id: 'x07c', name: 'NUS 2007 Quiz 2 Q1e: same arm, task (u_y, ω_z)', vals: { tab: 'R q1-30 0 sqrt(3)/2 -90\nP -90 0.5+q2 0 90', q: '30, 1', base: '', tool: '', task: 'vy wz', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'det = −sin(β + 60°) → β = −60° (or 120°)' },
  { id: 'x24q2', name: 'NUS ME4245 Quiz 1 2024 Q2: link EFA about E→D, link AK (2) about C→A', vals: { tab: 'R q1-90-atand(1/3) 2 sqrt(0.9) 90\nR q2+180 0.9*sqrt(10) 0 90', q: '0, 0', base: T_UA, tool: '-3/sqrt(10) 1/sqrt(10) 0 0\n-1/sqrt(10) -3/sqrt(10) 0 0\n0 0 1 2\n0 0 0 1', task: '', map: '', qd: '', ctx: 'E = [0 0 0]\nF = [0 -3 0]\nA = [2 -3 0]\nD = [2 0 0]\nC = [2 0 -1]\nB = [2 -3 -1]\nG = [0 -3 -1]\nH = [0 0 -1]', ctxe: 'FE AD FA ED BC GH BG CH AB DC FG EH' }, expect: 'θ₁ = q₁ − 108.4°, d₁ = 2, a₁ = 0.949, α₁ = 90°; θ₂ = q₂ + 180°, d₂ = 2.846, a₂ = 0, α₂ = 90°; at q = 0: K = (4, −3, 0), x_K = −Z_U, z_K = X_U' }
]);
P('lagr', [
  { id: 'x24d2', name: 'NUS ME4245 Quiz 2 2024: R + P arm, point masses (dynamics part)', vals: { mode: 'bodies', types: 'R P', bodies: '1 | cos(q1) | sin(q1) | - | 0\n1 | (2+q2)*cos(q1) | (2+q2)*sin(q1) | - | 0', g: '0 -9 0', q: '30, 1', dq: '20, 3', ddq: '5, 4', draw: '0 | 0\n(3+q2)*cos(q1) | (3+q2)*sin(q1)\n(3+q2)*cos(q1)-sin(q1) | (3+q2)*sin(q1)+cos(q1)' }, expect: 'D = [(2+q₂)² + 1, 0; 0, 1]; τ₁ = 38.33 N·m, F₂ = 8.13 N (before the contact-force term)' },
  { id: 'x24d3', name: 'NUS ME4245 Quiz 3 2024 Q1: one link (cylinder 4 m, 2 kg) with a 1 m tool at 90°', vals: { mode: 'bodies', types: 'R', bodies: '2 | 2*cos(q1) | 2*sin(q1) | q1 | 2*(3*0.1^2+4^2)/12\n1 | 4*cos(q1)+0.5*sin(q1) | 4*sin(q1)-0.5*cos(q1) | q1 | 1*(3*0.1^2+1^2)/12', g: '0 -9.8 0', q: '30', dq: '20', ddq: '5', draw: '0 | 0\n4*cos(q1) | 4*sin(q1)\n4*cos(q1)+sin(q1) | 4*sin(q1)-cos(q1)' }, expect: 'K = 13.5 q̇₁², P = 78.4 s₁ − 4.9 c₁, τ₁ = 27.0 q̈₁ + 78.4 cos q₁ + 4.9 sin q₁ = 72.7 N·m (before the contact force)' },
  { id: 'x24mk', name: 'NUS ME4245 Quiz 3 make-up 2024 Q1: R + P arm made of cylinders (dynamics part)', vals: { mode: 'bodies', types: 'R P', bodies: '2 | 1.5*cos(q1) | 1.5*sin(q1) | q1 | 2*(3*0.1^2+3^2)/12\n1 | 3*cos(q1)+(q2-0.5)*sin(q1) | 3*sin(q1)-(q2-0.5)*cos(q1) | q1 | (3*0.1^2+1^2)/12', g: '0 -9.8 0', q: '30, 1', dq: '20, 0.8', ddq: '5, 0.5', draw: '0 | 0\n3*cos(q1) | 3*sin(q1)\n3*cos(q1)+q2*sin(q1) | 3*sin(q1)-q2*cos(q1)' }, expect: 'D = [15.09 + (q₂ − 0.5)², −3; −3, 1]' },
  { id: 'xdq1', name: 'Dynamics examples Q1: RR arm, point masses, K and P at θ = (0, 2 rad), θ̇ = (0, 0.2 rad/s)', vals: { mode: 'bodies', types: 'R R', bodies: '1 | 0.5*cos(q1) | 0.5*sin(q1) | - | 0\n1 | cos(q1)+0.5*cos(q1+q2) | sin(q1)+0.5*sin(q1+q2) | - | 0', g: '0 9.81 0', q: '0, 2*180/pi', dq: '0, 0.2*180/pi', ddq: '0, 0', draw: '0 | 0\ncos(q1) | sin(q1)\ncos(q1)+cos(q1+q2) | sin(q1)+sin(q1+q2)' }, expect: 'K = 0.005 J, P = −4.46 J (y points down, as in the figure)' },
  { id: 'xdq2', name: 'Dynamics examples Q2: K = ẋ² + ½(θ̇² + 2ẋθ̇ cos θ) → inertia matrix at (x, θ) = (1, 0.2)', vals: { mode: 'bodies', types: 'P R', bodies: '1 | q1 | 0 | - | 0\n1 | q1+sin(q2) | cos(q2) | - | 0', g: '0 0 0', q: '1, 0.2*180/pi', dq: '0, 0', ddq: '0, 0', draw: '' }, expect: 'H = [2, cos 0.2; cos 0.2, 1] = [2, 0.980; 0.980, 1]' },
  { id: 'xdq3', name: 'Dynamics examples Q3: H(q) = [2, 2cos(q₂−q₁); 2cos(q₂−q₁), 4] → Christoffel symbols at q = (1, 0.3)', vals: { mode: 'D', types: 'R R', Dq: '2 | 2*cos(q2-q1)\n2*cos(q2-q1) | 4', Pq: '0', g: '0 0 0', q: '180/pi, 0.3*180/pi', dq: '0, 0', ddq: '0, 0', draw: '' }, expect: 'h₂₁₁ = −1.288, h₂₂₂ = 0, h₂₁₂ = 0.644, h₂₂₁ = −0.644 (Fu notation)' },
  { id: 'xrod', name: 'Dynamics examples Q5: rod (M = 1, l = 1) pivoted at one end, ω = 1 rad/s', vals: { mode: 'bodies', types: 'R', bodies: '1 | 0.5*cos(q1) | 0.5*sin(q1) | q1 | 1/12', g: '0 0 0', q: '0', dq: '180/pi', ddq: '0', draw: '0 | 0\ncos(q1) | sin(q1)' }, expect: 'K = Ml²ω²/6 = 0.1667 J' },
  { id: 'xed1', name: 'Dynamics exercise 1: RR arm with point masses (sample m = 1, l₁ = 1, r = 0.5)', vals: { mode: 'bodies', types: 'R R', bodies: '1 | 0.5*cos(q1) | 0.5*sin(q1) | - | 0\n1 | cos(q1)+0.5*cos(q1+q2) | sin(q1)+0.5*sin(q1+q2) | - | 0', g: '0 9.81 0', q: '30, 45', dq: '20, 10', ddq: '5, 5', draw: '0 | 0\ncos(q1) | sin(q1)\ncos(q1)+cos(q1+q2) | sin(q1)+sin(q1+q2)' }, expect: 'M = [m₁r₁² + m₂(l₁² + r₂² + 2l₁r₂c₂), m₂(r₂² + l₁r₂c₂); …, m₂r₂²]' },
  { id: 'xed2', name: 'Dynamics exercise 2: RT robot (sample all = 1, θ₂ = 1.5)', vals: { mode: 'bodies', types: 'R P', bodies: '1 | cos(q1) | sin(q1) | q1 | 1\n1 | q2*cos(q1) | q2*sin(q1) | q1 | 1', g: '0 -9.81 0', q: '30, 1.5', dq: '20, 0.5', ddq: '0, 0', draw: '0 | 0\n(q2+0.4)*cos(q1) | (q2+0.4)*sin(q1)' }, expect: 'M = diag(I₁ + I₂ + m₁L₁² + m₂θ₂², m₂), c = (2m₂θ₂θ̇₁θ̇₂, −m₂θ₂θ̇₁²), g = ((m₁L₁ + m₂θ₂)g cos θ₁, m₂g sin θ₁)' },
  { id: 'xed3', name: 'Dynamics exercise 3: 2R with point masses at the link ends (L = 1, m = 1)', vals: { mode: 'bodies', types: 'R R', bodies: '1 | cos(q1) | sin(q1) | - | 0\n1 | cos(q1)+cos(q1+q2) | sin(q1)+sin(q1+q2) | - | 0', g: '0 0 0', q: '30, 60', dq: '0, 0', ddq: '1, 0', draw: '0 | 0\ncos(q1) | sin(q1)\ncos(q1)+cos(q1+q2) | sin(q1)+sin(q1+q2)' }, expect: 'M = [m₁L₁² + m₂(L₁² + 2L₁L₂c₂ + L₂²), m₂(L₁L₂c₂ + L₂²); …, m₂L₂²]' },
  { id: 'xfu', name: 'Lagrange–Euler example (Fu, Lee, Gonzalez): two thin rods, m = 1, l = 1', vals: { mode: 'bodies', types: 'R R', bodies: '1 | 0.5*cos(q1) | 0.5*sin(q1) | q1 | 1/12\n1 | cos(q1)+0.5*cos(q1+q2) | sin(q1)+0.5*sin(q1+q2) | q1+q2 | 1/12', g: '0 -9.8062 0', q: '30, 45', dq: '20, 10', ddq: '5, 5', draw: '0 | 0\ncos(q1) | sin(q1)\ncos(q1)+cos(q1+q2) | sin(q1)+sin(q1+q2)' }, expect: 'D₁₁ = ⅓m₁l² + 4⁄3m₂l² + m₂C₂l², D₁₂ = ⅓m₂l² + ½m₂l²C₂, D₂₂ = ⅓m₂l²; h₁ = −½m₂S₂l²θ̇₂² − m₂S₂l²θ̇₁θ̇₂, h₂ = ½m₂S₂l²θ̇₁²' }
]);
P('ctdesign', [
  { id: 'x24c5', name: 'NUS ME4245 Quiz 3 2024 Q2: 0 → 90° in 1 s, quintic, no overshoot', vals: { M: '1', L: '1', g: '9.8', b: '0.1', kind: 'quintic', a01: '0, 90', T: '1', wn: '10', e0: '5', mh: '1' }, expect: 'a₃ = 900, a₄ = −1350, a₅ = 540; K_v² = 4K_p' },
  { id: 'x24mkc', name: 'NUS ME4245 Quiz 3 make-up Q2: 0 → 90° in 1 s, constant +a then −a', vals: { M: '1', L: '1', g: '9.8', b: '0.1', kind: 'bang', a01: '0, 90', T: '1', wn: '10', e0: '5', mh: '1' }, expect: 'a = 360°/s², α_d = 180t² (t ≤ 0.5), 45 + 180(t − 0.5) − 180(t − 0.5)² (t > 0.5)' },
  { id: 'xdqc6', name: 'Dynamics examples Q6: same task, any smooth trajectory (no friction term)', vals: { M: '1', L: '1', g: '9.8', b: '0', kind: 'quintic', a01: '0, 90', T: '1', wn: '10', e0: '0', mh: '1' }, expect: 'u = α̈_d + K_p(α_d − α) + K_v(α̇_d − α̇), T = ML²u + MgL cos α, K_v² = 4K_p' }
]);
P('rigidke', [{ id: 'xbrick', name: 'Dynamics examples Q4: brick 10 × 15 × 20 cm, 4 g/cm³, spinning about a body diagonal at 6 rad/s', vals: { shape: 'box', m: '12', rho: '4000', dims: '0.15, 0.2, 0.1', w: '0.15 0.2 0.1, 6', d: '' }, expect: 'I = diag(0.05, 0.0325, 0.0625) kg·m²; K = 0.757 J (the sheet prints 0.02103 J: it forgot the factor ω² = 36)' }]);

/* ---- Einar's Mech & Control notebook (non-duplicates) */
const BLK14 = 'O = [0 0 0]\nF = [0 10 0]\nE = [0 14 0]\nC = [5 10 0]\nK = [5 14 0]\nL = [0 10 -2]\nD = [0 14 -2]\nG = [5 10 -2]\nB = [5 14 -2]';
const EDG14 = 'FE FC CK KE LD LG GB BD FL ED CG KB';
P('framept', [
  { id: 'nb17a', name: 'NUS Quiz 1.1 2017 Q1 a, b: ᴬT_E (z_E = Y_A, y_E along E→A) and F = (1, 2, 3) in E', vals: { pts: 'O = [0 0 0]\nC = [0 6 0]\nD = [5 6 4]\nE = [5 0 4]\nF = [1 2 3]', fr: 'ATE | E | z = [0 1 0] | y = O - E', eval: 'EPF = inv(ATE)*[F;1]', edges: 'OC CD DE EO' }, expect: 'x_E = y_E × z_E = (0.625, 0, −0.781); ᴱP_F = (−1.718, 3.748, 2)' },
  { id: 'nb14a', name: 'NUS Quiz 1.1 2014 Q1 a, b: ᵁT_B (x_B along BC, y_B along BD) and U seen from B', vals: { pts: BLK14, fr: 'UTB | B | x = C - B | y = D - B', eval: 'BPU = inv(UTB)*[O;1]', edges: EDG14 }, expect: 'x_B = (0, −0.894, 0.447), y_B = (−1, 0, 0), z_B = (0, −0.447, −0.894), p = (5, 14, −2)' },
  { id: 'nb09', name: 'NUS Quiz 2009 Q1–4: ᴬP_B, ᴬR_B (z_B = X_A, y_B along B→A), ᴬT_B, unit vector CD', vals: { pts: 'O = [0 0 0]\nB = [0 2 3]\nC = [5 2 3]\nD = [4 0 0]', fr: 'ATB | B | z = [1 0 0] | y = O - B', eval: 'APB = B\nARB = R(ATB)\nuCD = (D - C)/norm(D - C)', edges: 'OB BC CD' }, expect: 'x_B = y_B × z_B = (0, −0.832, 0.555); û_CD = (−0.267, −0.535, −0.802)' },
  { id: 'nb13', name: 'NUS Quiz 2013 Q1: ᴬT_E with y_E = Z_A and z_E along E→A', vals: { pts: 'O = [0 0 0]\nE = [3 4 0]', fr: 'ATE | E | y = [0 0 1] | z = O - E', eval: '', edges: 'OE' }, expect: 'ᴬT_E = [0.8 0 −0.6 3; −0.6 0 −0.8 4; 0 1 0 0]' }
]);
P('bodymove', [
  { id: 'nb17c', name: 'NUS Quiz 1.1 2017 Q1 c: body with B (= A at start) and E: Rot(x_A, 30°), Rot(y_B, 60°), Trans(5, 0, 4) along B', vals: { pts: 'O = [0 0 0]\nC = [0 6 0]\nD = [5 6 4]\nE = [5 0 4]\nBx = [1 0 0]\nBy = [0 1 0]\nBz = [0 0 1]', mov: 'O C D E Bx By Bz', edges: 'OC CD DE EO', ops: 'rot x 30\nrot O By 60\ntrans O Bx 5\ntrans O Bz 4', hi: 'E', fr: 'ATE | E | z = [0 1 0] | y = O - E' }, expect: 'ᴬT_E,new = Rot(x, 30°)·Rot(y, 60°)·Trans(5, 0, 4)·ᴬT_E' },
  { id: 'nb14c', name: 'NUS Quiz 1.1 2014 Q1 c: Rot(Z_U, 60°), Trans along BC by 5, Rot(X_U, 90°) → ᵁP_E', vals: { pts: BLK14, mov: 'F E C K L D G B', edges: EDG14, ops: 'rot z 60\ntrans B C 5\nrot x 90', hi: 'E', fr: 'UTB | B | x = C - B | y = D - B' }, expect: 'ᵁT_B3 = Rot(x, 90°)·Rot(z, 60°)·ᵁT_B·Trans(5, 0, 0); E = (−8.251, −2.236, 4.764)' },
  { id: 'nb09m', name: 'NUS Quiz 2009 Q5: CD rotates 60° about x_B, then slides 2 along itself C→D → new D', vals: { pts: 'O = [0 0 0]\nB = [0 2 3]\nC = [5 2 3]\nD = [4 0 0]\nBx = B + cross((O - B)/norm(O - B), [1 0 0])', mov: 'C D', edges: 'CD OB', ops: 'rot B Bx 60\ntrans C D 2', hi: 'D', fr: '' }, expect: 'rotation about the line through B along x_B, then 2 along the new C→D' }
]);
P('eulerany', [{ id: 'nb17q2', name: 'NUS Quiz 1.1 2017 Q2: ᴬR_B = Rot(x,q1)Rot(y,q2)Rot(z,q3)', vals: { seq: 'xyz', R: '0 -0.5 0.866025\n0.866025 -0.433013 -0.25\n0.5 0.75 0.433013' }, expect: '(30°, 60°, 90°) or (−150°, 120°, −90°)' }]);
P('dhbt', [
  { id: 'nbq2', name: 'NUS Quiz 2 Q3: planar R–P–R arm (q₂ = slider length, last link h = 1): Jacobian and singularities', vals: { tab: 'R q1-90 0 0 -90\nP 0 q2 0 90\nR q3+90 0 1 0', q: '30, 1, 45', base: '', tool: '', task: 'vx vy', map: 'q2 q3', qd: '', ctx: '', ctxe: '' }, expect: 'J = [−q₂s₁ − h s₁₃, c₁, −h s₁₃; q₂c₁ + h c₁₃, s₁, h c₁₃]; rank < 2 only when q₂ = 0 and c₃ = 0 (q₃ = ±90°)' },
  { id: 'nb13q1', name: 'NUS Quiz 2 2013 Q1: 3R arm, frames by DH, ᵁT_T(q₁, q₂, q₃) with base ᵁT₀ and tool ³T_T', vals: { tab: 'R q1 0 2 -90\nR q2 1 3 0\nR q3 1 4 0', q: '0, 0, 0', base: '0 0 1 0\n1 0 0 0\n0 1 0 2\n0 0 0 1', tool: '0 0 1 1\n0 -1 0 0\n1 0 0 -3\n0 0 0 1', task: '', map: '', qd: '', ctx: '', ctxe: '' }, expect: 'NUS table (θ, r, d, α): (q₁, 0, 2, −90°), (q₂, 1, 3, 0), (q₃, 1, 4, 0); at q = 0: E = (0, 9, 4), T = (0, 10, 1)' },
  { id: 'nb13q3', name: 'NUS Quiz 2 2013 Q3: R + P arm (fixed 2 + slider q₂): full Jacobian and singularity', vals: { tab: 'R q1-90 0 0 -90\nP 0 2+q2 0 0', q: '30, 1', base: '', tool: '', task: 'vx vy', map: 'q1 q2', qd: '', ctx: '', ctxe: '' }, expect: 'J = [−(2+q₂)s₁, c₁; (2+q₂)c₁, s₁]; det = −(2 + q₂) → singular only at q₂ = −2 (slider collapsed through the joint: outside the physical range)' }
]);

/* ================================================================ live visuals inside guide problems */
// <div class="xviz" data-calc="dhbt" data-preset="x21q1"></div> renders the visuals of that calculator preset in place
function embed(el) {
  if (el.dataset.done) return; el.dataset.done = '1';
  const c = byId(el.dataset.calc); if (!c) return; const p = c.presets.find(x => x.id === el.dataset.preset);
  const vals = {}; c.inputs.forEach(i => vals[i.id] = i.def); if (p) Object.assign(vals, p.vals);
  const acc = { raw: id => vals[id] == null ? '' : String(vals[id]), n: (id, d) => { const s = (vals[id] == null ? '' : String(vals[id])).trim(); if (!s) { if (d != null) return d; throw new Error('missing ' + id); } return RB.num(s); } };
  const o = new UI.Out();
  try { c.run(acc, o); } catch (e) { el.innerHTML = '<div class="warn">' + esc(e.message) + '</div>'; return; }
  const ids = (o.after || []).map(a => a.id).concat(o.plots.map(p => p.id));
  if (!ids.length) { el.remove(); return; }
  // keep only the visual blocks of the output
  const tmp = document.createElement('div'); tmp.innerHTML = o.html();
  el.innerHTML = '<div class="small mute">Live visual (same as the calculator; drag to rotate 3D views):</div>';
  ids.forEach(id => { const n = tmp.querySelector('#' + id); if (!n) return; const box = n.closest('.vrow') || n; if (!el.contains(box) && box.parentNode) el.appendChild(box); });
  for (const pl of o.plots) { const cv = document.getElementById(pl.id); if (cv) UI.drawPlot(cv, pl.series, pl.opts); }
  (o.after || []).forEach((a, k) => { const d = document.getElementById(a.id); if (!d) return; try { a.fn(d, { key: 'g:' + c.id + ':' + (p ? p.id : '') + ':' + k, raw: acc.raw }); } catch (e) { d.innerHTML = '<div class="warn">Drawing failed: ' + esc(e.message) + '</div>'; } });
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const scan = () => document.querySelectorAll('.xviz:not([data-done])').forEach(el => { if (G.VZ) embed(el); });
  new MutationObserver(() => scan()).observe(document.documentElement, { childList: true, subtree: true });
}
const X = (calc, preset) => '<div class="xviz" data-calc="' + calc + '" data-preset="' + preset + '"></div>';

/* ================================================================ guide page: theory + solved problems */
const S = [], PR = [];
const NUS = 'NUS ME4245';
S.push({ id: 'xscope', title: 'What is in this page and what was left out', kw: 'scope extra practice nus me4245 quizzes dynamics examples excluded statics end effector force newton euler', html: `
<p>Extra practice from the NUS course ME4245 (Robot Mechanics and Control) quizzes, the NUS dynamics examples and exercise sheets, and your “Robot Mech And Control Exercises” notebook. Only questions on topics that DTU 34753 covers are solved here: rotations and frames, DH and forward kinematics, Jacobians and singularities, Euler–Lagrange dynamics, trajectories and computed-torque control.</p>
<p><b>Left out</b> (not in 34753): joint torques from an end-effector force or a payload, τ = J<sup>T</sup>F, and force/torque sensor readings (statics); the end-effector mass matrix Λ = J<sup>−T</sup>MJ<sup>−1</sup>; the Newton–Euler recursive formulation. When a quiz mixes dynamics with a contact force, only the Euler–Lagrange part is solved and the force term is named but not computed.</p>
<p><b>Notation.</b> The NUS sheets write a DH transform as <sup>i−1</sup>T<sub>i</sub> = Rot(z, θ<sub>i</sub>)·Trans(0, 0, r<sub>i</sub>)·Trans(d<sub>i</sub>, 0, 0)·Rot(x, α<sub>i</sub>): their <b>r</b> is our <b>d</b> and their <b>d</b> is our <b>a</b>. The tables below use the course order (θ, d, a, α).</p>` });
S.push({ id: 'xmotion', title: 'Moving a block: rotations about edges, fixed axes and translations along edges', kw: 'block corner rotate about edge line axis through point trans rot trans inverse fixed frame body frame pre multiply post multiply', html: `
<ul><li>A rotation by θ about a line through point p with unit direction k: <b>M = Trans(p)·Rot(k, θ)·Trans(−p)</b> (Rot(k, θ) from Rodrigues’ formula). A corner moves as p<sub>new</sub> = M p<sub>old</sub>.</li>
<li>Motions described in the fixed frame U (rotation about Z<sub>U</sub>, translation along X<sub>U</sub>) <b>pre-multiply</b>: T ← M T.</li>
<li>Motions about the block’s own edges (BC, EH) use the edge <b>where it is now</b>. Equivalently attach a frame to the block with one axis along that edge and <b>post-multiply</b> Rot(x, θ) or Trans(0, d, 0) in that frame. Both give the same answer.</li>
<li>A corner on the rotation axis does not move during that rotation, a quick check of your numbers.</li>
<li>To find a corner you are not given (NUS Quiz 1 2024 Q1a): build unit vectors from the edge directions, x̂ = (3, 4, 5)/√50, ŷ = (4, 2, −4)/6, ẑ = x̂ × ŷ, then walk along the edges with their lengths: B = E − 3x̂ − 1ŷ + 2ẑ.</li></ul>
<p>Calculator: <a href="#c/bodymove">block / rigid-body motions</a> (3D step-through of every motion).</p>` });
S.push({ id: 'xframes', title: 'Frames from points: “x along BC, y along BD” and the right-hand rule', kw: 'frame from points edges unit vector cross product right hand rule x = y cross z position of u in b inverse transform point in other frame', html: `
<ul><li>Origin = the named point. Each named axis = the edge vector divided by its length, e.g. x<sub>B</sub> = (C − B)/|C − B|.</li>
<li>The third axis comes from the cyclic rule <b>x = y × z, y = z × x, z = x × y</b>. The order matters: z × y gives −x, which makes a left-handed frame (det R = −1). Your notebook does this in three places (2017 Q1 a, 2009 Q2), so check det R = +1.</li>
<li>ᵁT<sub>B</sub> = [x<sub>B</sub> y<sub>B</sub> z<sub>B</sub> p<sub>B</sub>; 0 0 0 1]. The position of U seen from B is the last column of ᴮT<sub>U</sub> = (ᵁT<sub>B</sub>)⁻¹ = [Rᵀ, −Rᵀp]. A point given in A is found in E by ᴱP = (ᴬT<sub>E</sub>)⁻¹ ᴬP.</li>
<li>A motion “about y<sub>B</sub>” or “along itself” uses the body frame, so it post-multiplies: T ← T·M. In the block calculator, track the body axes as extra moving points (By = B + y<sub>B</sub>) and rotate about the line B→By.</li></ul>
<p class="mute">Calculators: <a href="#c/framept">frames from points</a>, <a href="#c/bodymove">block motions</a> (with frames attached).</p>` });
S.push({ id: 'xeuler', title: 'Angles of any 3-rotation sequence (z-x-z, x-y-z, …)', kw: 'euler angles zxz xyz sequence atan2 two solutions singular gimbal', html: `
<ol><li>Multiply the three elementary rotations symbolically (or read the given product).</li>
<li>Find the entry that holds only the middle angle: for Rot(z)Rot(x)Rot(z) it is r₃₃ = cos q₂; for Rot(x)Rot(y)Rot(z) it is r₁₃ = sin q₂.</li>
<li>Two values: q₂ = atan2(±√(1 − r₃₃²), r₃₃).</li>
<li>For each, take q₁ and q₃ from the rest of that row and column with atan2, dividing by the sign of sin q₂ (or cos q₂): for z-x-z, q₁ = atan2(r₁₃/s₂, −r₂₃/s₂), q₃ = atan2(r₃₁/s₂, r₃₂/s₂).</li>
<li>If sin q₂ = 0 (z-x-z) or cos q₂ = 0 (x-y-z) only q₁ ± q₃ is fixed: infinitely many solutions.</li></ol>
<p>Calculator: <a href="#c/eulerany">angles of any sequence</a>.</p>` });
S.push({ id: 'xdh', title: 'DH frames on 3D sketches: offsets, base frame and tool frame', kw: 'dh denavit hartenberg common normal offset base frame tool frame joint coordinate zero position nus r d', html: `
<ul><li><b>z<sub>i−1</sub></b> along joint i’s axis (positive direction as stated: “around the axis from E to D”).</li>
<li><b>x<sub>i</sub></b> along the common normal from z<sub>i−1</sub> to z<sub>i</sub>; its length is a<sub>i</sub>, the distance along z<sub>i−1</sub> to it is d<sub>i</sub>. When the axes are skew, find the foot of the common normal by minimising the distance between the two lines (NUS 2024 Q2: a₁ = 3/√10 = 0.949).</li>
<li>When x<sub>i</sub> does not point the same way as the link at the drawn configuration, the DH angle is the joint coordinate plus a constant: θ₁ = q₁ − 108.4° means q₁ = 0 at the drawing. The exam asks you to state this.</li>
<li><b>Base frame</b>: frame 0 rarely equals the world frame U, so <sup>U</sup>T<sub>0</sub> is a constant matrix (columns: x₀, y₀, z₀, origin in U). <b>Tool frame</b>: <sup>n</sup>T<sub>K</sub> is a constant matrix for the gripper frame. Pose: <sup>U</sup>T<sub>K</sub> = <sup>U</sup>T<sub>0</sub> A₁ ⋯ A<sub>n</sub> <sup>n</sup>T<sub>K</sub>.</li></ul>
<p>Calculator: <a href="#c/dhbt">DH chain with base and tool frames</a> (joint variables can appear in any DH field).</p>` });
S.push({ id: 'xsing', title: 'Task Jacobians and singular configurations', kw: 'task jacobian singular configuration rank determinant minors subset of rows planar always singular combined jacobian two robots', html: `
<ul><li>A task uses only some velocity components, e.g. (u<sub>x</sub>, u<sub>y</sub>, ω<sub>z</sub>): keep those rows of J. Square: singular where det J<sub>t</sub> = 0. More joints than task rows: singular where <b>every</b> square minor is zero (equivalently det(J<sub>t</sub>J<sub>t</sub><sup>T</sup>) = 0). If the rank is too small everywhere (e.g. a planar RRP robot asked for u<sub>x</sub>, u<sub>y</sub>, ω<sub>z</sub>, where the prismatic column is zero in those rows), the robot can never do that task.</li>
<li>Answer with the joint values and say what is lost: “at q₂ = 0 the arm is stretched, it cannot move radially”.</li>
<li><b>Robot on a robot</b> (NUS 2007 Q2): with robot 2 carried by robot 1, the combined Jacobian of E₂ in B₁ is [J<sub>v1</sub> − S(R p)J<sub>ω1</sub> + …, R J<sub>v2</sub>; J<sub>ω1</sub>, R J<sub>ω2</sub>]: robot 1’s columns act on the whole of robot 2 (lever arm from E₁ to E₂), robot 2’s columns are rotated into B₁. With DH tables you can simply stack both tables in one chain.</li></ul>
<p>Calculator: <a href="#c/dhbt">DH chain</a> with “task rows” and a clickable singularity map.</p>` });
S.push({ id: 'xlag', title: 'Euler–Lagrange recipe for quiz problems (point masses, rods, cylinders)', kw: 'lagrange kinetic potential energy inertia cylinder rod point mass christoffel coriolis centrifugal gravity skew symmetric d - 2c fu lee gonzalez h_ikm pseudo inertia', html: `
<ol><li>Centre of mass of each body as a function of q: p<sub>ci</sub>(q). Differentiate: v<sub>ci</sub>. Angular velocity in the plane: ω<sub>i</sub> = sum of the revolute rates before it.</li>
<li>K = Σ ½m<sub>i</sub>|v<sub>ci</sub>|² + ½I<sub>i</sub>ω<sub>i</sub>² with I about the centre of mass, axis ⟂ to the plane. Rod (length h): mh²/12. Cylinder (radius r, length h) about a diameter: m(3r² + h²)/12; about its own axis: mr²/2. Point mass: 0.</li>
<li>P = Σ m<sub>i</sub> g · height of p<sub>ci</sub>.</li>
<li>τ<sub>k</sub> = d/dt(∂L/∂q̇<sub>k</sub>) − ∂L/∂q<sub>k</sub>, or directly D(q) from K = ½q̇<sup>T</sup>Dq̇, Christoffel symbols c<sub>ijk</sub> = ½(∂d<sub>kj</sub>/∂q<sub>i</sub> + ∂d<sub>ki</sub>/∂q<sub>j</sub> − ∂d<sub>ij</sub>/∂q<sub>k</sub>), g<sub>k</sub> = ∂P/∂q<sub>k</sub>.</li>
<li>Check: Ḋ − 2C is skew-symmetric (a quiz question in itself).</li></ol>
<p><b>Other notation you will meet.</b> Fu, Lee and Gonzalez (the NUS example sheets) write τ = D(q)q̈ + h(q, q̇) + c(q) with h<sub>i</sub> = Σ<sub>k,m</sub> h<sub>ikm</sub>q̇<sub>k</sub>q̇<sub>m</sub>, h<sub>ikm</sub> = ∂d<sub>ik</sub>/∂q<sub>m</sub> − ½∂d<sub>km</sub>/∂q<sub>i</sub> (not symmetric in k, m; only h<sub>ikm</sub> + h<sub>imk</sub> matters), and compute D<sub>ik</sub> = Σ<sub>j</sub> Tr(U<sub>jk</sub>J<sub>j</sub>U<sub>ji</sub><sup>T</sup>) from U<sub>ij</sub> = ∂(<sup>0</sup>A<sub>i</sub>)/∂q<sub>j</sub> and the 4×4 pseudo-inertia J<sub>i</sub>. Same equations, different bookkeeping: the 6R example sheet only lists these sums. The Newton–Euler formulation (forward velocity/acceleration pass, backward force pass) gives the same τ and is not part of 34753.</p>
<p>Calculator: <a href="#c/lagr">Euler–Lagrange dynamics from bodies</a> (also accepts D(q) typed directly).</p>` });
S.push({ id: 'xctd', title: 'Computed-torque design: “move from A to B in T seconds without overshoot”', kw: 'computed torque inverse dynamics trajectory quintic bang bang critically damped kp kv overshoot', html: `
<ol><li>Write the model T = D(α)α̈ + H(α, α̇). For a point mass M on a massless link L: D = ML², H = MgL cos α (+ friction bα̇ if given).</li>
<li>Control law u = D(α)v + H(α, α̇) with v = α̈<sub>d</sub> + K<sub>v</sub>(α̇<sub>d</sub> − α̇) + K<sub>p</sub>(α<sub>d</sub> − α). State the assumptions: α and α̇ measured, model exact.</li>
<li>Error: ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0. No overshoot ⇒ critically damped: <b>K<sub>v</sub>² = 4K<sub>p</sub></b>.</li>
<li>Trajectory: “smooth, zero velocity and acceleration at both ends” ⇒ quintic, a₃ = 10Δ/T³, a₄ = −15Δ/T⁴, a₅ = 6Δ/T⁵. “Constant acceleration then constant deceleration” ⇒ a = 4Δ/T², parabola up to T/2 then the mirrored parabola.</li>
<li>Draw the block diagram: reference r = α̈<sub>d</sub> + K<sub>v</sub>α̇<sub>d</sub> + K<sub>p</sub>α<sub>d</sub>, inner loop f(α, α̇) = model, outer loop K<sub>p</sub>, K<sub>v</sub>.</li></ol>
<p>Calculator: <a href="#c/ctdesign">computed-torque trajectory design</a> (simulation with a time slider).</p>` });

const fig = k => [k];
PR.push({ id: 'p21q1', src: NUS + ' Quiz 1 2021 Q1 (a–e)', figs: fig('x21q1'), title: '2R robot ABC–CE: DH frames, table, pose of E, drawing at q₁ = 0, Jacobian', kw: 'nus 2021 quiz 1 two rotational joints zu bc 30 degrees ab 4 bc 3 ce 1 dh table jacobian',
  q: 'Joint 1 rotates about Z<sub>U</sub> at A, joint 2 about the axis B→C. Link 1 is ABC with AB = 4, BC = 3 and a fixed 30° angle between AB and BC; link 2 is CE = 1. At the drawn configuration all links lie in the XY plane of U. (a) Assign DH frames. (b) DH parameters and joint variables. (c) <sup>U</sup>T<sub>E</sub>(q₁, q₂). (d) Draw the robot at q₁ = 0. (e) Complete Jacobian of E. (Part f, joint torques from a payload, is statics and not in 34753.)',
  given: 'A = (0, 0), B = (0, 4), C = B + 3(sin 30°, −cos 30°) = (1.5, 1.402).',
  steps: ['z₀ = Z<sub>U</sub> through A, <sup>U</sup>T₀ = I. z₁ along B→C = (0.5, −0.866, 0).',
    'Common normal from z₀ (⟂ plane at A) to the line BC lies in the plane: its foot F on BC is at distance AB·sin 30° = <b>a₁ = 2</b> from A, at BF = 4 cos 30° = 2√3 (beyond C, since BC = 3). x₁ = A→F = (cos 30°, sin 30°, 0), so <b>θ₁ = q₁ = 30°</b> as drawn; z₀ turns into z₁ about x₁ by <b>α₁ = +90°</b>, d₁ = 0.',
    'Frame 2 at C: d₂ = FC measured along z₁ = 3 − 2√3 = <b>−0.464</b>; z₂ along CE (⟂ BC, in the plane), x₂ = z₁ × z₂ direction = Z<sub>U</sub>, so <b>θ₂ = q₂ = 90°</b> as drawn, a₂ = 0, <b>α₂ = 90°</b>.',
    'Tool: E is 1 along z₂, <sup>2</sup>T<sub>E</sub> = [−1 0 0 0; 0 −1 0 0; 0 0 1 1; 0 0 0 1] (x<sub>E</sub>, y<sub>E</sub> as in the figure). <sup>U</sup>T<sub>E</sub> = <sup>U</sup>T₀ A₁(q₁) A₂(q₂) <sup>2</sup>T<sub>E</sub>.',
    'At the drawing: <b>E = (2.366, 1.902, 0)</b> = C + (cos 30°, sin 30°).',
    '(d) q₁ = 0 rotates everything by −30° about Z<sub>U</sub>: x₁ lies along X<sub>U</sub>, C is on the x-axis side at (2, −0.464·…) — in the calculator set q = 0, 90 to see it.',
    '(e) Columns: revolute 1: [z₀ × (p<sub>E</sub> − o₀); z₀] = [(−1.902, 2.366, 0); (0, 0, 1)]; revolute 2: [z₁ × (p<sub>E</sub> − o₁); z₁] = [(0, 0, 1); (0.5, −0.866, 0)] at the drawn configuration.'],
  ans: 'DH (θ, d, a, α): (q₁, 0, 2, 90°), (q₂, 3 − 2√3, 0, 90°); E = (2.366, 1.902, 0); J = [−1.902 0; 2.366 0; 0 1; 0 0.5; 0 −0.866; 1 0].',
  trap: 'The joint-2 frame origin is not at C’s neighbour B: it is where the common normal from A meets the line BC, which lies beyond C, so d₂ is negative.', calc: [['dhbt', 'x21q1', 'DH chain (3D, edit q)']], viz: X('dhbt', 'x21q1') });
PR.push({ id: 'p21q2', src: NUS + ' Quiz 1 2021 Q2', title: 'Angles q₁, q₂, q₃ of R = Rot(z, q₁)Rot(x, q₂)Rot(z, q₃): all solutions', kw: 'nus 2021 euler angles zxz atan2 all solutions -0.25 -0.866 0.433',
  q: '<sup>A</sup>R<sub>B</sub> = Rot(z, q₁)Rot(x, q₂)Rot(z, q₃) = [−0.25 −0.866 0.433; 0.433 −0.5 −0.75; 0.866 0 0.5]. Give all (q₁, q₂, q₃).', given: '',
  steps: ['Product: r₁₃ = s₁s₂, r₂₃ = −c₁s₂, r₃₃ = c₂, r₃₁ = s₂s₃, r₃₂ = s₂c₃.', 'c₂ = 0.5 ⇒ <b>q₂ = ±60°</b> (s₂ = ±0.866).', 'q₁ = atan2(r₁₃/s₂, −r₂₃/s₂): s₂ &gt; 0 → atan2(0.5, 0.866) = <b>30°</b>; s₂ &lt; 0 → atan2(−0.5, −0.866) = <b>−150°</b>.', 'q₃ = atan2(r₃₁/s₂, r₃₂/s₂): s₂ &gt; 0 → atan2(1, 0) = <b>90°</b>; s₂ &lt; 0 → <b>−90°</b>.'],
  ans: '(30°, 60°, 90°) and (−150°, −60°, −90°).', calc: [['eulerany', 'x21q2', 'Angles of any sequence']], viz: X('eulerany', 'x21q2') });
PR.push({ id: 'p21q3', src: NUS + ' Quiz 1 2021 Q3', figs: fig('x21q3'), title: 'Block: Rot(Z_A, 30°), then Rot(EH, 40°), then Trans(BC, 2): new F', kw: 'nus 2021 block corner f rotate about edge eh translate along bc 30 40 2',
  q: 'Corners in A: F(0,4,8), E(0,6,8), G(2,4,8), H(2,6,8), D(0,6,6), B(2,4,6), C(2,6,6). Motions: rotation about Z<sub>A</sub> by 30°, then about the axis EH by 40°, then translation along edge BC by 2 m. New coordinates of F?', given: '',
  steps: ['1: Rot(z, 30°) about the fixed axis: F → (−2, 3.464, 8), E → (−3, 5.196, 8), EH direction → (0.866, 0.5, 0).', '2: rotation about the current line E→H: M₂ = Trans(E)·Rot(k, 40°)·Trans(−E) with k = (0.866, 0.5, 0): F → (−2.234, 3.869, 6.714). E is on the axis and stays.', '3: BC now points along (−0.383, 0.663, 0.643); move F by 2 along it: F → (−3, 5.196, 8).', 'Check: F − E was −2·(unit BC) before the moves, so translating 2 along BC puts F exactly where E is: (−3, 5.196, 8) = Rot(z, 30°)·(0, 6, 8).'],
  ans: '<b>F = (−3, 5.196, 8)</b>.', calc: [['bodymove', 'x21q3', 'Block motions (3D step-through)']], viz: X('bodymove', 'x21q3') });
PR.push({ id: 'p17q1', src: NUS + ' Quiz 1.2 2017 Q1', figs: fig('x17f1'), title: '2R robot (joints at A about X_A and at C about BC): DH frames, table, ᴬT_E', kw: 'nus 2017 quiz 1.2 two rotational joints ab 6 bc 6 ce 2 30 degrees dh 0.8 3',
  q: 'Joint axes along X<sub>A</sub> (at A) and BC (at C). Link 1 is ABC with AB = 6, BC = 6, fixed 30° at B; link 2 is CE = 2 at 90° to CB. (a) Frames. (b) DH table and joint variables. (c) Values at the drawn configuration. (d) <sup>A</sup>T<sub>E</sub>(q₁, q₂).', given: 'In frame A: Y<sub>A</sub> along A→B, Z<sub>A</sub> up, X<sub>A</sub> out of the page.',
  steps: ['z₀ = X<sub>A</sub>, x₀ = Y<sub>A</sub>, y₀ = Z<sub>A</sub>: <sup>A</sup>T₀ = [0 0 1 0; 1 0 0 0; 0 1 0 0; 0 0 0 1].', 'z₁ along B→C. Common normal from A to line BC: length <b>a₁ = 6 sin 30° = 3</b>, at 60° from AB ⇒ θ₁ = q₁ = <b>60°</b> as drawn; z₀ → z₁ about x₁: <b>α₁ = −90°</b>.', 'Frame 2 at C: d₂ = 6 − 6 cos 30° = <b>0.804</b> along z₁; z₂ along CE; x₂ = −z₀ (into the paper) ⇒ θ₂ = q₂ = <b>90°</b>, α₂ = +90°.', 'Tool: <sup>2</sup>T<sub>E</sub> = [0 1 0 0; −1 0 0 0; 0 0 1 2; 0 0 0 1]. <sup>A</sup>T<sub>E</sub> = <sup>A</sup>T₀ A₁ A₂ <sup>2</sup>T<sub>E</sub>.', 'At the drawing E = (0, 1.804, 4.732) in A, z<sub>E</sub> = (0, 0.5, 0.866).'],
  ans: 'DH (θ, d, a, α): (q₁, 0, 3, −90°), (q₂, 0.804, 0, 90°); q₁ = 60°, q₂ = 90° as drawn.', calc: [['dhbt', 'x17q1', 'DH chain (3D)']], viz: X('dhbt', 'x17q1') });
PR.push({ id: 'p17q2', src: NUS + ' Quiz 1.2 2017 Q2', figs: fig('x17f2'), title: 'Planar RRP robot: Jacobian and singular configurations for four different tasks', kw: 'nus 2017 rrp planar jacobian singular task ux uy uz wz 3 2 q3 always singular',
  q: 'Two planar revolute joints (links 3 and 2) and a prismatic joint along Z₀. (a) Jacobian of E. Singular configurations for the tasks (b) (u<sub>x</sub>, u<sub>y</sub>, u<sub>z</sub>), (c) (u<sub>x</sub>, u<sub>y</sub>, ω<sub>z</sub>), (d) (u<sub>y</sub>, u<sub>z</sub>), (e) (u<sub>y</sub>, ω<sub>z</sub>).', given: 'x = 3c₁ + 2c₁₂, y = 3s₁ + 2s₁₂, z = q₃.',
  steps: ['J = [−3s₁ − 2s₁₂, −2s₁₂, 0; 3c₁ + 2c₁₂, 2c₁₂, 0; 0, 0, 1; 0, 0, 0; 0, 0, 0; 1, 1, 0].', '(b) rows 1–3: det = 6(s₁₂c₁ − c₁₂s₁) = <b>6 sin q₂</b> ⇒ singular at <b>q₂ = 0°, 180°</b> (arm stretched or folded).', '(c) rows 1, 2, 6: the third column is zero ⇒ det = 0 <b>always</b>: the prismatic joint cannot help, so this task is never possible with full rank.', '(d) rows 2, 3: J = [3c₁ + 2c₁₂, 2c₁₂, 0; 0, 0, 1]: singular only when all 2×2 minors vanish: c₁₂ = 0 and c₁ = 0 ⇒ <b>(q₁, q₂) = (±90°, 0°) or (±90°, 180°)</b>.', '(e) rows 2, 6: det [3c₁ + 2c₁₂, 2c₁₂; 1, 1] = <b>3 cos q₁</b> ⇒ <b>q₁ = ±90°</b>.'],
  ans: '(b) q₂ = 0°, 180°; (c) always singular; (d) (±90°, 0° or 180°); (e) q₁ = ±90°.', calc: [['dhbt', 'x17q2b', 'Task (ux, uy, uz)'], ['dhbt', 'x17q2c', '(ux, uy, ωz)'], ['dhbt', 'x17q2d', '(uy, uz)'], ['dhbt', 'x17q2e', '(uy, ωz)']], viz: X('dhbt', 'x17q2b') });
PR.push({ id: 'p07q1', src: NUS + ' Quiz 2 2007 Q1', figs: fig('x07f1'), title: 'R + P arm with a 60° slide: DH, ᵁT_E, Jacobian, singularities', kw: 'nus 2007 quiz 2 revolute prismatic beta rho 60 degrees sqrt3/2 singular rho -1/2',
  q: 'Joint 1 (angle β) rotates link 1 of length 1 about Z<sub>U</sub>; link 2 slides (ρ) at 60° to link 1. (a)–(c) Frames, DH table with the joint coordinates, <sup>U</sup>T<sub>E</sub>. (d) Jacobian. (e) Singularities and their directions.', given: 'β = 30° and ρ as drawn.',
  steps: ['z₁ along the slide. Common normal from O to the slide line: <b>a₁ = 1·sin 60° = √3/2</b>, direction β − 30° ⇒ <b>θ₁ = q₁ − 30°</b> with q₁ = β (θ₁ = 0 at the drawing), α₁ = −90°.', 'Row 2: θ₂ = −90° (constant), <b>d₂ = ½ + ρ</b> (the foot of the normal is ½ before the end of link 1), a₂ = 0, α₂ = 90°.', 'Position: x = cos β + ρ cos(β + 60°), y = sin β + ρ sin(β + 60°).', 'J (rows u<sub>x</sub>, u<sub>y</sub>, ω<sub>z</sub>) = [−sβ − ρ s(β+60°), c(β+60°); cβ + ρ c(β+60°), s(β+60°); 1, 0].', '(u<sub>x</sub>, u<sub>y</sub>): det = −cos 60° − ρ = <b>−(ρ + ½)</b> ⇒ singular at ρ = −½ (E on joint 1’s axis, β moves nothing). (u<sub>x</sub>, ω<sub>z</sub>): det = −cos(β + 60°) ⇒ <b>β = 30°</b> (the drawn pose). (u<sub>y</sub>, ω<sub>z</sub>): det = −sin(β + 60°) ⇒ <b>β = −60°</b>.', 'For a general 2-DOF task the robot is never singular everywhere: some pair of rows always works.'],
  ans: 'q₁ = β − 30°, q₂ = ½ + ρ; singular at ρ = −½ (u<sub>x</sub>, u<sub>y</sub>), β = 30° (u<sub>x</sub>, ω<sub>z</sub>), β = −60° (u<sub>y</sub>, ω<sub>z</sub>).', calc: [['dhbt', 'x07', '(ux, uy) map'], ['dhbt', 'x07b', '(ux, ωz)'], ['dhbt', 'x07c', '(uy, ωz)']], viz: X('dhbt', 'x07') });
PR.push({ id: 'p07q2', src: NUS + ' Quiz 2 2007 Q2', title: 'Robot 2 mounted on robot 1: combined manipulator Jacobian', kw: 'nus 2007 two robots mounted combined jacobian n1 n2 skew symmetric b1 e2',
  q: 'Robot 1 (N₁ joints, base B₁, end frame E₁) carries robot 2 (N₂ joints, base B₂, end frame E₂). Known: J₁ = [J<sub>p1</sub>; J<sub>ω1</sub>] in B₁, J₂ = [J<sub>p2</sub>; J<sub>ω2</sub>] in B₂, the fixed pose <sup>E₁</sup>T<sub>B₂</sub> and the current poses. Derive the 6 × (N₁ + N₂) Jacobian of E₂ in B₁.', given: '',
  steps: ['Velocity of E₂ in B₁: <sup>B₁</sup>u<sub>E₂</sub> = u<sub>E₁</sub> + ω<sub>E₁</sub> × (<sup>B₁</sup>R<sub>E₁</sub><sup>E₁</sup>p<sub>E₂</sub>) + <sup>B₁</sup>R<sub>B₂</sub> <sup>B₂</sup>u<sub>E₂</sub>.', 'Angular: <sup>B₁</sup>ω<sub>E₂</sub> = ω<sub>E₁</sub> + <sup>B₁</sup>R<sub>B₂</sub> <sup>B₂</sup>ω<sub>E₂</sub>.', 'Insert u<sub>E₁</sub> = J<sub>p1</sub>q̇₁, ω<sub>E₁</sub> = J<sub>ω1</sub>q̇₁, <sup>B₂</sup>u<sub>E₂</sub> = J<sub>p2</sub>q̇₂ and write a × b = −S(b)a.', '<b>J = [J<sub>p1</sub> − S(<sup>B₁</sup>R<sub>E₁</sub><sup>E₁</sup>p<sub>E₂</sub>)J<sub>ω1</sub>, <sup>B₁</sup>R<sub>B₂</sub>J<sub>p2</sub>; J<sub>ω1</sub>, <sup>B₁</sup>R<sub>B₂</sub>J<sub>ω2</sub>]</b>, size 6 × (N₁ + N₂).'],
  ans: 'J = [J<sub>p1</sub> − S(R p)J<sub>ω1</sub>, R<sub>B₂</sub>J<sub>p2</sub>; J<sub>ω1</sub>, R<sub>B₂</sub>J<sub>ω2</sub>] (S = skew matrix, p = vector from E₁ to E₂ in B₁).', trap: 'Numerically the same thing: put both DH tables (with the fixed E₁ → B₂ transform as extra constant rows) in one chain and compute its Jacobian.', calc: [['chain', '', 'Serial-chain builder'], ['dhbt', '', 'DH chain with base/tool']] });
PR.push({ id: 'p24q1', src: NUS + ' Quiz 1 2024 Q1', figs: fig('x24q1'), title: 'Block 3 × 1 × 2 from E and two edge directions: corner B, then Rot(BC, 20°), Rot(Z_U, 30°), Trans(BA, 2)', kw: 'nus 2024 quiz 1 block corner b e 5 6 7 orientation vectors 3 4 5 4 2 -4 rotate about bc translate along ba',
  q: 'E = (5, 6, 7) in U; edge BC has direction (3, 4, 5), edge BA direction (4, 2, −4). (a) Coordinates of B. (b) The block rotates about BC by 20°, then about Z<sub>U</sub> by 30°, then translates along BA by 2 m: coordinates of E?', given: 'From the figure: BC = 3, BA = 1 and E is 2 behind the front face: E = B + 3x̂ + ŷ − 2ẑ.',
  steps: ['x̂ = (3, 4, 5)/√50 = (0.424, 0.566, 0.707), ŷ = (4, 2, −4)/6 = (0.667, 0.333, −0.667), ẑ = x̂ × ŷ = (−0.613, 0.754, −0.236).', '(a) <b>B = E − 3x̂ − ŷ + 2ẑ = (1.835, 5.478, 5.074)</b>. Frame B (axes x̂, ŷ, ẑ at B): <sup>B</sup>p<sub>E</sub> = (3, 1, −2).', '(b) T₁ = T<sub>B</sub>·Rot(x, 20°) (about BC, an axis of frame B: post-multiply); T₂ = Rot(z, 30°)·T₁ (fixed Z<sub>U</sub>: pre-multiply); T₃ = T₂·Trans(0, 2, 0) (along the current BA = y<sub>B</sub>).', 'E<sub>new</sub> = T₃·(3, 1, −2, 1) = <b>(1.317, 9.651, 5.061)</b>.'],
  ans: 'B = (1.835, 5.478, 5.074); E after the motions = (1.317, 9.651, 5.061).', calc: [['bodymove', 'x24q1', 'Block motions (3D step-through)']], viz: X('bodymove', 'x24q1') });
PR.push({ id: 'p24q2', src: NUS + ' Quiz 1 2024 Q2', title: '2R robot on a block: link EFA about E→D, link AK about C→A — DH table and ᵁT_K', kw: 'nus 2024 quiz 1 two rotational joints e d c a ak 2 skew axes common normal 108.4 71.6 18.4 0.949 2.846',
  q: 'Same 3 × 1 × 2 block, now with E at the origin of U, FE ∥ Y<sub>U</sub>. Link 1 (EFA) rotates about the axis E→D; link 2 (AK, length 2) rotates about the axis C→A. Frame K: z<sub>K</sub> along AK, x<sub>K</sub> ∥ AB. The drawing is the zero position. (a) Frames, (b) DH table, (c) <sup>U</sup>T<sub>K</sub>(q₁, q₂).', given: 'With E = 0: F = (0, −3, 0), A = (2, −3, 0), D = (2, 0, 0), C = (2, 0, −1), B = (2, −3, −1).',
  steps: ['z₀ along E→D = X<sub>U</sub>; choose x₀ = Y<sub>U</sub>, y₀ = Z<sub>U</sub>: <sup>U</sup>T₀ = [0 0 1 0; 1 0 0 0; 0 1 0 0; 0 0 0 1].', 'z₁ along C→A = (0, −3, 1)/√10 through A. The axes are skew: the closest point of the z₁ line to the x-axis is O₁ = (2, −0.3, −0.9) ⇒ <b>d₁ = 2</b>, <b>a₁ = √0.9 = 0.949</b> (= 3 sin 18.4°), x₁ = (0, −0.316, −0.949) ⇒ θ₁ = atan2(−0.949, −0.316) = <b>q₁ − 108.4°</b>, <b>α₁ = 90°</b>.', 'Frame 2 at A (O₁ to A is 0.9√10 = <b>2.846</b> along z₁ ⇒ d₂ = 2.846, a₂ = 0); z₂ along AK = X<sub>U</sub>, x₂ = (0, 1, 3)/√10 = −x₁ ⇒ <b>θ₂ = q₂ + 180°</b>, <b>α₂ = 90°</b>.', 'Tool: K is 2 along z₂ and x<sub>K</sub> = −Z<sub>U</sub> is x₂ turned by −161.6° = −(90° + 71.6°) about z₂: <sup>2</sup>T<sub>K</sub> = Rot(z, −161.6°)·Trans(0, 0, 2).', 'Check at q = 0: <b>K = (4, −3, 0)</b>, x<sub>K</sub> = (0, 0, −1), z<sub>K</sub> = (1, 0, 0).'],
  ans: 'DH (θ, d, a, α): (q₁ − 108.4°, 2, 0.949, 90°), (q₂ + 180°, 2.846, 0, 90°); <sup>U</sup>T<sub>K</sub> = <sup>U</sup>T₀A₁A₂·Rot(z, −161.6°)Trans(0, 0, 2).', trap: 'The text says FA ∥ Z<sub>U</sub>, but the figure’s U axes (and the official solution) have the 2-edge along X<sub>U</sub>; the solution above follows the figure.', calc: [['dhbt', 'x24q2', 'DH chain with the block (3D)']], viz: X('dhbt', 'x24q2') });

PR.push({ id: 'pd24q2', src: NUS + ' Quiz 2 2024', figs: fig('x24d2'), title: 'R + P arm with point masses: Lagrange model, joint efforts at an instant, Ḋ − 2C skew-symmetric', kw: 'nus 2024 quiz 2 lagrange rp point masses m1 m2 1 kg g 9 q1 30 q2 1 38.33 8.13 skew symmetric',
  q: 'Vertical plane, g = 9 m/s². M₁ = M₂ = 1 kg at (cos q₁, sin q₁) and (2 + q₂)(cos q₁, sin q₁). At q₁ = 30°, q̇₁ = 20°/s, q̈₁ = 5°/s², q₂ = 1 m, q̇₂ = 3 m/s, q̈₂ = 4 m/s², find the joint torque and force. Show that Ḋ − 2C is skew-symmetric. (The quiz adds a 10 N contact force at E through J<sup>T</sup>F; that statics term is not in 34753 and is left out.)', given: '',
  steps: ['K = ½(q̇₁² + q̇₂² + q̇₁²(2 + q₂)²) ⇒ <b>D = [(2 + q₂)² + 1, 0; 0, 1]</b>.', 'P = 9 sin q₁ + 9(2 + q₂) sin q₁ = (27 + 9q₂) sin q₁.', 'τ₁ = [(2 + q₂)² + 1]q̈₁ + 2(2 + q₂)q̇₁q̇₂ + (27 + 9q₂) cos q₁; F₂ = q̈₂ − (2 + q₂)q̇₁² + 9 sin q₁.', 'Numbers (rad): q̇₁ = 0.349, q̈₁ = 0.0873: τ₁ = 10·0.0873 + 2·3·0.349·3 + 36 cos 30° = 0.873 + 6.283 + 31.18 = <b>38.33 N·m</b>; F₂ = 4 − 3·0.1218 + 4.5 = <b>8.13 N</b>.', 'C = [(2 + q₂)q̇₂, (2 + q₂)q̇₁; −(2 + q₂)q̇₁, 0], Ḋ = [2(2 + q₂)q̇₂, 0; 0, 0] ⇒ Ḋ − 2C = [0, −2(2 + q₂)q̇₁; 2(2 + q₂)q̇₁, 0] = −(Ḋ − 2C)<sup>T</sup>: skew-symmetric.'],
  ans: 'τ₁ = 38.33 N·m, F₂ = 8.13 N (dynamics part); Ḋ − 2C skew-symmetric.', calc: [['lagr', 'x24d2', 'Lagrange calculator']], viz: X('lagr', 'x24d2') });
PR.push({ id: 'pd24q3', src: NUS + ' Quiz 3 2024 Q1', figs: fig('x24d3'), title: 'One link (cylinder) with a perpendicular tool: K, P, Lagrange equation, torque at an instant', kw: 'nus 2024 quiz 3 cylinder link 4 m 2 kg tool 1 m 1 kg 90 degrees 27 q1ddot 78.4 4.9 72.7',
  q: 'Link AB: homogeneous cylinder, length 4 m, radius 0.1 m, 2 kg. Tool BE at 90° to AB: cylinder 1 m, radius 0.1 m, 1 kg. g = 9.8 m/s² along −Y. At q₁ = 30°, q̇₁ = 20°/s, q̈₁ = 5°/s², find the joint torque. (The 15 N contact force term J<sup>T</sup>F is statics and left out.)', given: 'I about a diameter of a cylinder: m(3r² + h²)/12.',
  steps: ['Centres: p₁ = 2(c₁, s₁), p₂ = (4c₁ + 0.5s₁, 4s₁ − 0.5c₁); ω = q̇₁ for both.', 'I₁ = 2(0.03 + 16)/12 = 2.672, I₂ = (0.03 + 1)/12 = 0.0858.', 'K = ½·2·4q̇₁² + ½·1·16.25q̇₁² + ½(2.672 + 0.0858)q̇₁² = <b>13.50 q̇₁²</b>.', 'P = 2·9.8·2s₁ + 9.8(4s₁ − 0.5c₁) = <b>78.4 s₁ − 4.9 c₁</b>.', 'τ₁ = 27.0 q̈₁ + 78.4 cos q₁ + 4.9 sin q₁ = 27.0·0.0873 + 67.9 + 2.45 = <b>72.7 N·m</b>.'],
  ans: 'τ₁ = 27.0q̈₁ + 78.4 cos q₁ + 4.9 sin q₁ = 72.7 N·m (without the contact force).', calc: [['lagr', 'x24d3', 'Lagrange calculator']], viz: X('lagr', 'x24d3') });
PR.push({ id: 'pd24mk', src: NUS + ' Quiz 3 make-up 2024 Q1', figs: fig('x24mk'), title: 'R + P arm made of cylinders: Lagrange model and joint efforts', kw: 'nus 2024 quiz 3 makeup revolute prismatic cylinder 3 m 2 kg 1 m 1 kg q2 - 0.5 15.09 -3 58.8',
  q: 'Vertical XZ plane, g = 9.8 along −Z. Link 1: cylinder 3 m, r = 0.1 m, 2 kg. Link 2: cylinder 1 m, r = 0.1 m, 1 kg, sliding along BE (perpendicular to AB) with E at distance q₂ from B. q₁ = 30°, q̇₁ = 20°/s, q̈₁ = 5°/s², q₂ = 1 m, q̇₂ = 0.8 m/s, q̈₂ = 0.5 m/s². Joint torque and force? (Contact force term left out.)', given: '',
  steps: ['p₁ = 1.5(c₁, s₁); p₂ = (3c₁ + (q₂ − 0.5)s₁, 3s₁ − (q₂ − 0.5)c₁).', '|v₂|² = 9q̇₁² + q̇₂² + (q₂ − 0.5)²q̇₁² − 6q̇₁q̇₂. I₁ = 2(0.03 + 9)/12 = 1.505, I₂ = 0.0858.', 'K = ½(2·2.25 + 1.505 + 9 + 0.0858)q̇₁² + ½(q₂ − 0.5)²q̇₁² + ½q̇₂² − 3q̇₁q̇₂ ⇒ <b>D = [15.09 + (q₂ − 0.5)², −3; −3, 1]</b>.', 'P = 2·9.8·1.5s₁ + 9.8(3s₁ − (q₂ − 0.5)c₁) ⇒ g = (58.8c₁ + 9.8(q₂ − 0.5)s₁, −9.8c₁).', 'At the instant: τ = D q̈ + C q̇ + g = <b>(53.49 N·m, −8.31 N)</b>.'],
  ans: 'D = [15.09 + (q₂ − 0.5)², −3; −3, 1], g = (58.8c₁ + 9.8(q₂ − 0.5)s₁, −9.8c₁); τ₁ ≈ 53.49 N·m, F₂ ≈ −8.31 N.', trap: 'The handwritten solution gets K = 4.55q̇₁² + …, i.e. D₁₁ = 9.1 + (q₂ − 0.5)²: it leaves out link 1’s own kinetic energy (½·2·1.5²q̇₁² + ½·1.505q̇₁² = 3.0q̇₁²). With it, D₁₁ = 15.09 + (q₂ − 0.5)².', calc: [['lagr', 'x24mk', 'Lagrange calculator']], viz: X('lagr', 'x24mk') });
PR.push({ id: 'pc24', src: NUS + ' Quiz 3 2024 Q2 · make-up Q2 · dynamics examples Q6', figs: fig('xlink'), title: 'Computed-torque control: move a point-mass link from 0° to 90° in 1 s without overshoot (quintic or bang-bang)', kw: 'nus quiz 3 q2 control algorithm computed torque quintic 900 -1350 540 bang bang 360 critically damped kv^2 = 4kp ml^2',
  q: 'T = ML²α̈ + MgL cos α + 0.1α̇ (M = 1 kg, L = 1 m, g = 9.8). Design a control algorithm that moves α from 0 to 90° in 1 s without overshoot. Quiz 3: the trajectory has zero velocity and acceleration at both ends. Make-up: constant acceleration a then −a.', given: 'α and α̇ are measured.',
  steps: ['Model: D(α) = ML², H(α, α̇) = MgL cos α + 0.1α̇. Control u = D(α)v + H(α, α̇).', 'v = r − K<sub>v</sub>α̇ − K<sub>p</sub>α with r(t) = α̈<sub>d</sub> + K<sub>v</sub>α̇<sub>d</sub> + K<sub>p</sub>α<sub>d</sub> ⇒ α̈ = v ⇒ ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0.', 'No overshoot: s² + K<sub>v</sub>s + K<sub>p</sub> critically damped, <b>K<sub>v</sub>² = 4K<sub>p</sub></b> (e.g. K<sub>p</sub> = 100, K<sub>v</sub> = 20).', 'Quintic: α<sub>d</sub> = <b>900t³ − 1350t⁴ + 540t⁵</b> (deg), α̇<sub>d</sub> = 2700t² − 5400t³ + 2700t⁴, α̈<sub>d</sub> = 5400t − 16200t² + 10800t³.', 'Bang-bang: ½a(0.5)² = 45° ⇒ <b>a = 360°/s²</b>; α<sub>d</sub> = 180t² for t ≤ 0.5, = 45 + 180(t − 0.5) − 180(t − 0.5)² for 0.5 &lt; t ≤ 1; α̈<sub>d</sub> = ±360.'],
  ans: 'u = ML²(α̈<sub>d</sub> + K<sub>v</sub>ė + K<sub>p</sub>e) + MgL cos α + 0.1α̇ with K<sub>v</sub>² = 4K<sub>p</sub> and the quintic or bang-bang α<sub>d</sub>(t) above.', calc: [['ctdesign', 'x24c5', 'Quintic version'], ['ctdesign', 'x24mkc', 'Bang-bang version'], ['ctdesign', 'xdqc6', 'Without friction']], viz: X('ctdesign', 'x24c5') });
PR.push({ id: 'pdq1', src: 'Dynamics examples Q1', figs: fig('xdq1'), title: 'RR arm with point masses: kinetic and potential energy at a given state', kw: 'dynamics examples kinetic potential energy rr point mass r1 r2 0.5 theta 0 2 rad 0.2 rad/s 0.005 -4.46',
  q: 'Links 1 m, point masses m₁ = m₂ = 1 kg at r₁ = r₂ = 0.5 m, g = 9.81 along +y (y points down in the figure), zero potential at the origin. Find K and P at θ = (0, 2 rad), θ̇ = (0, 0.2 rad/s).', given: '',
  steps: ['K = ½m₁r₁²θ̇₁² + ½m₂[l₁²θ̇₁² + r₂²(θ̇₁ + θ̇₂)² + 2l₁r₂θ̇₁(θ̇₁ + θ̇₂)cos θ₂] = ½·0.25·0.04 = <b>0.005 J</b>.', 'P = −m₁g r₁ sin θ₁ − m₂g[l₁ sin θ₁ + r₂ sin(θ₁ + θ₂)] = −9.81(0 + 0.5 sin 2) = <b>−4.46 J</b>.'],
  ans: 'K = 0.005 J, P = −4.46 J.', trap: 'The example sheet prints U = −9.81 sin 2 = −0.92 J: it drops the factor r₂ = 0.5 and also mis-evaluates −9.81 sin 2 (= −8.92). With its own formula the value is −4.46 J.', calc: [['lagr', 'xdq1', 'Lagrange calculator']], viz: X('lagr', 'xdq1') });
PR.push({ id: 'pdq2', src: 'Dynamics examples Q2', title: 'Inertia matrix read off a kinetic-energy expression', kw: 'dynamics examples inertia matrix from kinetic energy x theta cos 0.980 2 1',
  q: 'For coordinates (x, θ): K = ẋ² + ½(θ̇² + 2ẋθ̇ cos θ). Find the inertia matrix at (x, θ) = (1, 0.2).', given: '',
  steps: ['K = ½[ẋ θ̇] H [ẋ; θ̇] = ½H₁₁ẋ² + H₁₂ẋθ̇ + ½H₂₂θ̇².', 'Match: H₁₁ = 2, H₁₂ = H₂₁ = cos θ, H₂₂ = 1.', 'At θ = 0.2: <b>H = [2, 0.980; 0.980, 1]</b>.', 'Physically: a 1 kg cart at x carrying a 1 kg pendulum bob at (x + sin θ, cos θ); the calculator builds that model and gets the same H.'],
  ans: 'H = [2, 0.980; 0.980, 1].', calc: [['lagr', 'xdq2', 'Lagrange calculator (cart + pendulum)']] });
PR.push({ id: 'pdq3', src: 'Dynamics examples Q3', title: 'Christoffel symbols from a given inertia matrix', kw: 'dynamics examples christoffel three index symbols h211 h222 h212 h221 -1.288 0.644 cos(q2-q1)',
  q: 'H(q) = [2, 2cos(q₂ − q₁); 2cos(q₂ − q₁), 4]. At q = (1, 0.3) rad, give the Christoffel symbols for the equation of q₂.', given: '',
  steps: ['Fu notation h<sub>2km</sub> = ∂H<sub>2k</sub>/∂q<sub>m</sub> − ½∂H<sub>km</sub>/∂q₂.', 'h₂₁₁ = ∂H₂₁/∂q₁ − ½∂H₁₁/∂q₂ = 2 sin(q₂ − q₁) = <b>−1.288</b>; h₂₂₂ = <b>0</b>; h₂₁₂ = ∂H₂₁/∂q₂ − ½∂H₁₂/∂q₂ = −sin(q₂ − q₁) = <b>0.644</b>; h₂₂₁ = ∂H₂₂/∂q₁ − ½∂H₂₁/∂q₂ = sin(q₂ − q₁) = <b>−0.644</b>.', 'Course (symmetric) notation: c₁₁₂ = ∂d₂₁/∂q₁ − ½∂d₁₁/∂q₂ = −1.288, c₁₂₂ = c₂₁₂ = 0, c₂₂₂ = 0: the q̇₁q̇₂ terms cancel (h₂₁₂ + h₂₂₁ = 0), so τ₂ = 2cos(q₂ − q₁)q̈₁ + 4q̈₂ − 1.288q̇₁².'],
  ans: 'h₂₁₁ = −1.288, h₂₂₂ = 0, h₂₁₂ = 0.644, h₂₂₁ = −0.644 (only the q̇₁² term survives).', calc: [['lagr', 'xdq3', 'Lagrange calculator (D typed)']] });
PR.push({ id: 'pdq4', src: 'Dynamics examples Q4', figs: fig('xbrick'), title: 'Brick spinning about a body diagonal: inertia tensor and kinetic energy', kw: 'dynamics examples brick concrete 10 15 20 cm density 4 g/cm3 diagonal 6 rad/s inertia tensor kinetic energy 0.757',
  q: 'Concrete brick 10 × 15 × 20 cm, density 4 g/cm³, rotating about a body diagonal at 6 rad/s. Kinetic energy?', given: 'm = 3000 cm³ · 4 g/cm³ = 12 kg.',
  steps: ['Principal inertias about the centre: I₁ = m(20² + 10²)/12 = 0.0500, I₂ = m(15² + 10²)/12 = 0.0325, I₃ = m(20² + 15²)/12 = 0.0625 kg·m² (axis 1 along the 15 cm edge, 2 along 20 cm, 3 along 10 cm).', 'Diagonal direction k = (15, 20, 10)/√725, ω = 6k = (3.343, 4.457, 2.228) rad/s.', 'K = ½(I₁ω₁² + I₂ω₂² + I₃ω₃²) = ½(0.5586 + 0.6455 + 0.3103) = <b>0.757 J</b> (= ½·kᵀIk·36 with kᵀIk = 0.04207).'],
  ans: 'K = 0.757 J.', trap: 'The example prints T = 0.02103 J, which is ½kᵀIk without the factor |ω|² = 36.', calc: [['rigidke', 'xbrick', 'Rigid-body kinetic energy (3D)']], viz: X('rigidke', 'xbrick') });
PR.push({ id: 'pdq5', src: 'Dynamics examples Q5', title: 'Rod pivoted at one end: kinetic energy two ways', kw: 'dynamics examples rod pivot kinetic energy 1/6 m l^2 omega^2 parallel axis',
  q: 'A rod of mass M and length l is pivoted at one end and turns at ω. Find K (a) as pure rotation about the pivot P, (b) as translation of the centre plus rotation about the centre.', given: '',
  steps: ['(a) I<sub>P</sub> = Ml²/3 ⇒ K = ½I<sub>P</sub>ω² = <b>Ml²ω²/6</b>.', '(b) v<sub>c</sub> = ωl/2, I<sub>c</sub> = Ml²/12 ⇒ K = ½M(ωl/2)² + ½(Ml²/12)ω² = Ml²ω²(1/8 + 1/24) = <b>Ml²ω²/6</b>.', 'This is exactly the body term m J<sub>v</sub><sup>T</sup>J<sub>v</sub> + I J<sub>ω</sub><sup>T</sup>J<sub>ω</sub> of the Lagrange method.'],
  ans: 'K = Ml²ω²/6 both ways (M = l = ω = 1: 0.1667 J).', calc: [['lagr', 'xrod', 'Lagrange calculator']] });
PR.push({ id: 'ped1', src: 'Dynamics exercise sheet Q1', figs: fig('xed1'), title: 'RR arm with point masses: equations of motion in matrix form', kw: 'dynamics exercise rr arm lagrangian point mass r1 r2 l1 equations of motion matrix vector form',
  q: 'Point masses m₁, m₂ at distances r₁, r₂ from the joints, link 1 length l₁, gravity along +y (down), inertias neglected. Derive the equations of motion in matrix-vector form.', given: '',
  steps: ['x₂ = l₁c₁ + r₂c₁₂, y₂ = l₁s₁ + r₂s₁₂; v₂² = l₁²θ̇₁² + r₂²(θ̇₁ + θ̇₂)² + 2l₁r₂θ̇₁(θ̇₁ + θ̇₂)c₂.', 'U = −m₁gr₁s₁ − m₂g(l₁s₁ + r₂s₁₂).', '<b>M = [m₁r₁² + m₂l₁² + m₂r₂² + 2m₂l₁r₂c₂, m₂r₂² + m₂l₁r₂c₂; m₂r₂² + m₂l₁r₂c₂, m₂r₂²]</b>.', 'C q̇ = [−m₂l₁r₂(2θ̇₁θ̇₂ + θ̇₂²)s₂; m₂l₁r₂θ̇₁²s₂], G = [−(m₁r₁ + m₂l₁)g c₁ − m₂gr₂c₁₂; −m₂gr₂c₁₂].', 'M(q)q̈ + C(q, q̇)q̇ + G(q) = τ.'],
  ans: 'As above; with m = 1, l₁ = 1, r = 0.5 the calculator checks every entry numerically.', calc: [['lagr', 'xed1', 'Lagrange calculator']], viz: X('lagr', 'xed1') });
PR.push({ id: 'ped2', src: 'Dynamics exercise sheet Q2 (a, b)', figs: fig('xed2'), title: 'RT (revolute + telescoping) robot: M, c, g and how the mass-matrix ellipse changes', kw: 'dynamics exercise rt robot telescoping mass matrix ellipse theta2 increases coriolis centripetal gravity',
  q: '(a) Dynamic model τ = M(θ)θ̈ + c(θ, θ̇) + g(θ) of the RT arm (link 1 mass m₁ at L₁, inertia I₁; link 2 mass m₂ at θ₂ along the arm, inertia I₂). (b) The ellipse of torques needed for unit joint accelerations: how does it change as θ₂ grows? (Part c, the end-effector mass matrix J<sup>−T</sup>MJ<sup>−1</sup>, is not in 34753.)', given: '',
  steps: ['K = ½(I₁ + I₂ + m₁L₁² + m₂θ₂²)θ̇₁² + ½m₂θ̇₂², P = m₁gL₁s₁ + m₂gθ₂s₁.', '<b>M = diag(I₁ + I₂ + m₁L₁² + m₂θ₂², m₂)</b>; c = (2m₂θ₂θ̇₁θ̇₂ (Coriolis), −m₂θ₂θ̇₁² (centripetal)); g = ((m₁L₁ + m₂θ₂)g c₁, m₂g s₁).', '(b) M is diagonal, so the ellipse axes stay along τ₁ and τ₂ with half-lengths M₁₁ and M₂₂. As θ₂ grows, M₁₁ grows with θ₂²: the ellipse stretches along τ₁ (more torque to accelerate joint 1, the arm is longer); the τ₂ size m₂ does not change.'],
  ans: 'M = diag(I₁ + I₂ + m₁L₁² + m₂θ₂², m₂); ellipse widens along τ₁ as θ₂ increases.', trap: 'Change q₂ in the calculator and watch the torque ellipse widen.', calc: [['lagr', 'xed2', 'Lagrange calculator (torque ellipse)']], viz: X('lagr', 'xed2') });
PR.push({ id: 'ped3', src: 'Dynamics exercise sheet Q3', figs: fig('xed3'), title: '2R arm with point masses at the link ends: why each entry of M makes sense', kw: 'dynamics exercise 2r point masses link ends mass matrix interpretation m11 m12 m22',
  q: 'M(θ) = [m₁L₁² + m₂(L₁² + 2L₁L₂c₂ + L₂²), m₂(L₁L₂c₂ + L₂²); m₂(L₁L₂c₂ + L₂²), m₂L₂²]. Explain each entry, e.g. with θ̈ = (1, 0) and (0, 1).', given: '',
  steps: ['M₁₁ = inertia about joint 1 with joint 2 locked: m₁ at L₁ plus m₂ at distance d₂ = √(L₁² + 2L₁L₂c₂ + L₂²) (law of cosines) ⇒ m₁L₁² + m₂d₂².', 'M₂₂ = m₂L₂²: m₂ at distance L₂ from joint 2.', 'M₁₂: if joint 1 accelerates (θ̈ = (1, 0)), joint 2 must push on m₂ to keep its angle; if joint 2 accelerates, joint 1 must hold against the reaction. Both equal m₂(L₂² + L₁L₂c₂) (symmetric).', 'Largest when the arm is stretched (c₂ = 1), smallest when folded.'],
  ans: 'Diagonal entries are the inertias seen by each joint; the off-diagonal entry is the coupling torque.', calc: [['lagr', 'xed3', 'Lagrange calculator']], viz: X('lagr', 'xed3') });
PR.push({ id: 'pfu', src: 'Lagrange–Euler 2-link example (Fu, Lee, Gonzalez) · Newton–Euler example', figs: fig('xfu'), title: 'Two thin rods: D(θ), h(θ, θ̇), c(θ) with the U_ij / pseudo-inertia method', kw: 'fu lee gonzalez lagrange euler two link thin rods pseudo inertia u11 u21 trace d11 1/3 4/3 h1 h2 newton euler',
  q: 'Two identical thin rods (mass m, length l), joints θ₁, θ₂ in a vertical plane, gravity −y. Derive the Lagrange–Euler equations (D, h, c).', given: '<sup>0</sup>A₁, <sup>1</sup>A₂ from the DH table (a = l, α = 0); pseudo-inertia J<sub>i</sub> with ⅓ml² and −½ml entries.',
  steps: ['D₁₁ = Tr(U₁₁J₁U₁₁<sup>T</sup>) + Tr(U₂₁J₂U₂₁<sup>T</sup>) = <b>⅓m₁l² + 4⁄3m₂l² + m₂C₂l²</b>; D₁₂ = D₂₁ = <b>⅓m₂l² + ½m₂l²C₂</b>; D₂₂ = <b>⅓m₂l²</b>.', 'h₁ = −½m₂S₂l²θ̇₂² − m₂S₂l²θ̇₁θ̇₂; h₂ = ½m₂S₂l²θ̇₁².', 'c₁ = ½m₁glC₁ + ½m₂glC₁₂ + m₂glC₁; c₂ = ½m₂glC₁₂.', 'Same result as the course method (centre-of-mass Jacobians, rods with I = ml²/12). The Newton–Euler example on the same arm reaches identical torques; that method is not in 34753.'],
  ans: 'τ = D(θ)θ̈ + h(θ, θ̇) + c(θ) with the entries above.', calc: [['lagr', 'xfu', 'Lagrange calculator'], ['twolink', 'wk6', 'Week 6 two-link calculator']], viz: X('lagr', 'xfu') });

/* ---- Einar's Mech & Control notebook */
const NB = 'Mech & Control notebook';
PR.push({ id: 'pn17', src: NB + ': NUS Quiz 1.1 2017 Q1', figs: fig('nb17'), title: 'Frame E from points, F in E, then move the body (B and E attached)', kw: 'nus 2017 quiz 1.1 frame e z_e y_e cross product point f in e body motions rot x_a rot y_b trans along itself',
  q: 'A and B coincide at the origin. C(0,6,0), D(5,6,4), E(5,0,4). Frame E has z<sub>E</sub> along Y<sub>A</sub> and y<sub>E</sub> pointing from E to A. a) ᴬT<sub>E</sub>. b) F = (1, 2, 3) in A: find F in E. c) E and B are attached to the body. It rotates 30° about X<sub>A</sub>, then 60° about y<sub>B</sub>, then translates (5, 0, 4) along its own frame B. Find the new ᴬT<sub>E</sub>.', given: '',
  steps: ['z<sub>E</sub> = (0, 1, 0); y<sub>E</sub> = (A − E)/|A − E| = (−5, 0, −4)/√41 = (−0.781, 0, −0.625).', 'x<sub>E</sub> = y<sub>E</sub> × z<sub>E</sub> = <b>(0.625, 0, −0.781)</b>. Your notebook used z × y and got (−0.625, 0, 0.781). That frame is left-handed (det R = −1).', 'ᴬT<sub>E</sub> = [0.625 −0.781 0 5; 0 0 1 0; −0.781 −0.625 0 4; 0 0 0 1].', 'b) ᴱP<sub>F</sub> = (ᴬT<sub>E</sub>)⁻¹ ᴬP<sub>F</sub> = Rᵀ(F − E) = <b>(−1.718, 3.748, 2)</b>.', 'c) B starts as I. Rot(X<sub>A</sub>) is a fixed-frame motion, and Rot(y<sub>B</sub>) and Trans(5, 0, 4) are body-frame motions, so T<sub>B</sub> = Rot(x, 30°)·Rot(y, 60°)·Trans(5, 0, 4). Then ᴬT<sub>E,new</sub> = T<sub>B</sub>·ᴬT<sub>E</sub>.', 'Origin of E → <b>(11.928, 2.330, −4.036)</b>, x<sub>E</sub> = (−0.364, 0.466, −0.807), y<sub>E</sub> = (−0.931, −0.182, 0.315), z<sub>E</sub> = (0, 0.866, 0.5).'],
  ans: 'a) x<sub>E</sub> = (0.625, 0, −0.781), y<sub>E</sub> = (−0.781, 0, −0.625), z<sub>E</sub> = (0, 1, 0), p = (5, 0, 4). b) (−1.718, 3.748, 2). c) origin (11.93, 2.33, −4.04).', trap: 'Get the third axis from the cyclic order: x = y × z. Writing z × y flips the sign.',
  calc: [['framept', 'nb17a', 'Frames from points'], ['bodymove', 'nb17c', 'Body motions with frame E']], viz: X('framept', 'nb17a') + X('bodymove', 'nb17c') });
PR.push({ id: 'pn17q2', src: NB + ': NUS Quiz 1.1 2017 Q2', title: 'Angles of R = Rot(x, q₁)Rot(y, q₂)Rot(z, q₃)', kw: 'nus 2017 xyz euler angles rot x rot y rot z atan2 two solutions sqrt3',
  q: 'ᴬR<sub>B</sub> = Rot(x, q₁)Rot(y, q₂)Rot(z, q₃) = [0 −½ √3/2; √3/2 −√3/4 −¼; ½ ¾ √3/4]. Find (q₁, q₂, q₃).', given: '',
  steps: ['Product: r₁₃ = s₂, r₂₃ = −s₁c₂, r₃₃ = c₁c₂, r₁₁ = c₂c₃, r₁₂ = −c₂s₃.', 's₂ = √3/2 ⇒ q₂ = 60° or 120° (c₂ = ±½).', 'q₁ = atan2(−r₂₃/c₂, r₃₃/c₂): c₂ = ½ → atan2(½, √3/2) = <b>30°</b>; c₂ = −½ → <b>−150°</b>.', 'q₃ = atan2(−r₁₂/c₂, r₁₁/c₂): c₂ = ½ → atan2(1, 0) = <b>90°</b>; c₂ = −½ → <b>−90°</b>.'],
  ans: '(30°, 60°, 90°) and (−150°, 120°, −90°).', calc: [['eulerany', 'nb17q2', 'Angles of any sequence']], viz: X('eulerany', 'nb17q2') });
PR.push({ id: 'pn14', src: NB + ': NUS Quiz 1.1 2014 Q1', figs: fig('nb14'), title: 'Block frame B (x along BC, y along BD), U seen from B, then three motions → E', kw: 'nus 2014 quiz 1.1 block frame b x along bc y along bd position of u in b rot z_u 60 trans bc 5 rot x_u 90 point e',
  q: 'Coordinates in U: F(0,10,0), E(0,14,0), C(5,10,0), D(0,14,−2), G(5,10,−2), B(5,14,−2). Frame B is attached to the block with x<sub>B</sub> along BC and y<sub>B</sub> along BD. a) ᵁT<sub>B</sub>. b) The position of U in B. c) The block rotates 60° about Z<sub>U</sub>, translates 5 along BC, then rotates 90° about X<sub>U</sub>. Find ᵁP<sub>E</sub>.', given: '',
  steps: ['x<sub>B</sub> = (C − B)/|C − B| = (0, −4, 2)/√20 = (0, −0.894, 0.447); y<sub>B</sub> = (D − B)/5 = (−1, 0, 0).', 'z<sub>B</sub> = x<sub>B</sub> × y<sub>B</sub> = <b>(0, −0.447, −0.894)</b>. The matrix in your notebook has (0, 0.447, −0.894) in the third column and −12 in the position column. Both are copying slips: the position is (5, 14, −2).', 'b) ᴮP<sub>U</sub> = −Rᵀp = <b>(13.416, 5, 4.472)</b>.', 'c) Rot(Z<sub>U</sub>) and Rot(X<sub>U</sub>) are fixed-frame motions (pre-multiply). “Along BC” is x<sub>B</sub> of the moved block (post-multiply by Trans(5, 0, 0)). So ᵁT<sub>B3</sub> = Rot(x, 90°)·Rot(z, 60°)·ᵁT<sub>B</sub>·Trans(5, 0, 0).', 'E moves with the block: E → (−12.124, 7, 0) → (−8.251, 4.764, 2.236) → <b>(−8.251, −2.236, 4.764)</b>.'],
  ans: 'a) ᵁT<sub>B</sub> = [0 −1 0 5; −0.894 0 −0.447 14; 0.447 0 −0.894 −2]. b) (13.42, 5, 4.47). c) ᵁP<sub>E</sub> = (−8.25, −2.24, 4.76).',
  calc: [['framept', 'nb14a', 'Frames from points'], ['bodymove', 'nb14c', 'Block motions']], viz: X('framept', 'nb14a') + X('bodymove', 'nb14c') });
PR.push({ id: 'pn09', src: NB + ': NUS Quiz 2009', figs: fig('nb09'), title: 'Frame B from the figure, unit vector CD, rotate about x_B then slide along CD', kw: 'nus 2009 quiz frame b z_b y_b unit vector cd rotate about x_b 60 translate along itself 2 new d',
  q: 'B(0,2,3), C(5,2,3), D(4,0,0) in A. z<sub>B</sub> is parallel to X<sub>A</sub> and y<sub>B</sub> points from B to the origin of A. Find ᴬP<sub>B</sub>, ᴬR<sub>B</sub>, ᴬT<sub>B</sub> and the unit vector from C to D. Then CD rotates 60° about x<sub>B</sub> (through B) and slides 2 m along itself from C towards D. Where is D now?', given: '',
  steps: ['ᴬP<sub>B</sub> = (0, 2, 3); z<sub>B</sub> = (1, 0, 0); y<sub>B</sub> = −B/|B| = (0, −0.555, −0.832).', 'x<sub>B</sub> = y<sub>B</sub> × z<sub>B</sub> = <b>(0, −0.832, 0.555)</b>. This points up and to the right in the figure, as drawn. Your notebook wrote x<sub>B</sub> = z<sub>B</sub> × y<sub>B</sub>, which gives the opposite direction and a left-handed frame.', 'û<sub>CD</sub> = (D − C)/|D − C| = (−1, −2, −3)/√14 = <b>(−0.267, −0.535, −0.802)</b>.', 'Rotation about the line through B along x<sub>B</sub>: D = ᴬT<sub>B</sub> Rot(x, 60°) (ᴬT<sub>B</sub>)⁻¹ D → (5.123, 2.922, 4.382). C → (3.902, 3.611, 5.416).', 'Slide 2 along the new C→D: D → <b>(6.524, 2.130, 3.195)</b>.'],
  ans: 'ᴬR<sub>B</sub> = [0 0 1; −0.832 −0.555 0; 0.555 −0.832 0]; û<sub>CD</sub> = (−0.267, −0.535, −0.802); new D = (6.52, 2.13, 3.20).',
  calc: [['framept', 'nb09', 'Frames from points'], ['bodymove', 'nb09m', 'Rotate + slide']], viz: X('framept', 'nb09') + X('bodymove', 'nb09m') });
PR.push({ id: 'pn13', src: NB + ': NUS Quiz 2013 Q1', figs: fig('nb13'), title: 'Frame E on a block corner: y_E up, z_E towards A', kw: 'nus 2013 quiz frame e block y_e z_e towards a 3 4 0.8 0.6',
  q: 'E = (3, 4, 0) in A. y<sub>E</sub> is parallel to Z<sub>A</sub> and z<sub>E</sub> points from E to A. Find ᴬT<sub>E</sub>.', given: '',
  steps: ['y<sub>E</sub> = (0, 0, 1); z<sub>E</sub> = (−3, −4, 0)/5 = (−0.6, −0.8, 0).', 'x<sub>E</sub> = y<sub>E</sub> × z<sub>E</sub> = (0.8, −0.6, 0). Your notebook gets the same.'],
  ans: 'ᴬT<sub>E</sub> = [0.8 0 −0.6 3; −0.6 0 −0.8 4; 0 1 0 0; 0 0 0 1].', calc: [['framept', 'nb13', 'Frames from points']], viz: X('framept', 'nb13') });
PR.push({ id: 'pnq2', src: NB + ': NUS Quiz 2 Q3', figs: fig('nbq2'), title: 'Planar R–P–R arm: full Jacobian and singular configurations', kw: 'nus quiz 2 planar rpr revolute prismatic jacobian singular q2 = 0 q3 = 90 det jjt minors',
  q: 'Planar robot: joint 1 revolute at the origin, joint 2 a slider along the link (length q₂), joint 3 revolute, last link length h. Find the Jacobian of (x, y) and the singular configurations.', given: '',
  steps: ['x = q₂c₁ + h c₁₃, y = q₂s₁ + h s₁₃ (c₁₃ = cos(q₁ + q₃)).', 'J = [−q₂s₁ − h s₁₃, c₁, −h s₁₃; q₂c₁ + h c₁₃, s₁, h c₁₃] (2 × 3).', 'The 2×2 minors are: columns 1, 2 → −q₂ − h c₃; columns 2, 3 → h c₃; columns 1, 3 → h q₂ s₃.', 'All are zero only when c₃ = 0 and q₂ = 0, so <b>q₂ = 0 and q₃ = ±90°</b>. Then the slider and joint 3 both move the hand in the same direction.', 'The calculator builds this robot by DH with h = 1 and shows those two points on the (q₂, q₃) map.'],
  ans: 'Singular only at q₂ = 0 with q₃ = ±90° (det JJᵀ = 0).', calc: [['dhbt', 'nbq2', 'DH + task Jacobian + singularity map']], viz: X('dhbt', 'nbq2') });
PR.push({ id: 'pn13q1', src: NB + ': NUS Quiz 2 2013 Q1', figs: fig('nb13q1'), title: '3R arm: DH table, base frame and tool frame → ᵁT_T(q)', kw: 'nus 2013 quiz 2 dh table 3 revolute base frame tool frame u t0 3tt',
  q: 'Three revolute joints. At the zero configuration all links lie in the Y<sub>U</sub>Z<sub>U</sub> plane. Attach frames by DH and give ᵁT<sub>T</sub> as a function of (q₁, q₂, q₃).', given: '',
  steps: ['NUS DH table (θ, r, d, α): (q₁, 0, 2, −90°), (q₂, 1, 3, 0), (q₃, 1, 4, 0). In course notation, r = d (offset) and d = a (length).', 'Base frame ᵁT₀ = [0 0 1 0; 1 0 0 0; 0 1 0 2]. Tool frame ³T<sub>T</sub> = [0 0 1 1; 0 −1 0 0; 1 0 0 −3].', 'ᵁT<sub>T</sub> = ᵁT₀ ⁰T₁ ¹T₂ ²T₃ ³T<sub>T</sub>.', 'At q = 0: E = (0, 9, 4) and the tool point T = (0, 10, 1). This matches the figure (2 + 3 + 4 along Y, then 1 further and 3 down).'],
  ans: 'ᵁT<sub>T</sub>(q) = ᵁT₀·A₁(q₁)·A₂(q₂)·A₃(q₃)·³T<sub>T</sub>. Change q in the calculator to see it move.', calc: [['dhbt', 'nb13q1', 'DH with base and tool']], viz: X('dhbt', 'nb13q1') });
PR.push({ id: 'pn13q3', src: NB + ': NUS Quiz 2 2013 Q3', figs: fig('nb13q3'), title: 'R + P arm (fixed 2 + slider q₂): full Jacobian', kw: 'nus 2013 quiz 2 revolute prismatic jacobian 2 + q2 z0 cross',
  q: 'A revolute joint q₁ at the origin and a slider: the hand is at distance 2 + q₂ along the link. Find the full Jacobian of E in U.', given: '',
  steps: ['J₁ = [z₀ × (p<sub>E</sub> − p₀); z₀] with p<sub>E</sub> = (2 + q₂)(c₁, s₁, 0), so the linear part is (−(2 + q₂)s₁, (2 + q₂)c₁, 0).', 'J₂ = [z₁; 0] with z₁ = (c₁, s₁, 0) (prismatic joint).', 'Full 6×2: J = [−(2+q₂)s₁, c₁; (2+q₂)c₁, s₁; 0, 0; 0, 0; 0, 0; 1, 0].', 'det of the (x, y) part = −(2 + q₂). This is never zero for a real slider (q₂ ≥ 0).'],
  ans: 'J = [−(2+q₂)s₁ c₁; (2+q₂)c₁ s₁; 0 0; 0 0; 0 0; 1 0].', trap: 'The fixed 2 counts in the lever arm, so it is 2 + q₂ and not q₂.', calc: [['dhbt', 'nb13q3', 'DH + Jacobian']], viz: X('dhbt', 'nb13q3') });

PR.forEach(p => { if (p.viz) p.ans += p.viz; });
G.GUIDE = G.GUIDE || {};
G.GUIDE.extra = { title: 'Extra practice (NUS & dynamics)', sections: S, problems: PR, lead: 'Extra problems from the NUS ME4245 quizzes, the NUS dynamics examples and exercise sheets and your Mech & Control notebook, limited to what DTU 34753 covers. Each problem has its figure, a worked solution, a live visual and a link to a calculator preloaded with its numbers.', ph: 'Filter: e.g. “block”, “singular”, “lagrange”, “2024”, “quintic”…' };

/* finder entries */
if (G.FINDER) {
  G.FINDER.push({ src: 'NUS ME4245 quizzes (extra practice)', items: [
    ['2021 Q1', '2R robot ABC: DH, pose, Jacobian', 'dhbt', 'x21q1', 'part'], ['2021 Q2', 'Angles of Rot(z)Rot(x)Rot(z)', 'eulerany', 'x21q2', 'ok'], ['2021 Q3', 'Block: rotate about Z, about EH, translate along BC', 'bodymove', 'x21q3', 'ok'],
    ['2017 Q1', '2R robot (axes X_A and BC): DH and pose', 'dhbt', 'x17q1', 'ok'], ['2017 Q2', 'RRP robot: Jacobian and singular tasks', 'dhbt', 'x17q2b', 'ok'],
    ['2007 Q1', 'R + P arm at 60°: DH, Jacobian, singularities', 'dhbt', 'x07', 'ok'], ['2024 Q1', 'Block corner from edge directions, then motions', 'bodymove', 'x24q1', 'part'], ['2024 Q2', '2R robot on a block (skew axes): DH and pose', 'dhbt', 'x24q2', 'part'],
    ['2024 Quiz 2', 'R + P arm dynamics, Ḋ − 2C skew-symmetric', 'lagr', 'x24d2', 'ok'], ['2024 Quiz 3 Q1', 'Link + tool dynamics', 'lagr', 'x24d3', 'ok'], ['2024 Quiz 3 make-up Q1', 'R + P cylinders dynamics', 'lagr', 'x24mk', 'part'],
    ['2024 Quiz 3 Q2', 'Computed torque + quintic, no overshoot', 'ctdesign', 'x24c5', 'ok'], ['2024 make-up Q2', 'Computed torque + bang-bang', 'ctdesign', 'x24mkc', 'ok']] });
  G.FINDER.push({ src: 'Dynamics examples & exercise sheets (extra practice)', items: [
    ['Ex. Q1', 'RR arm: K and P at a state', 'lagr', 'xdq1', 'part'], ['Ex. Q2', 'Inertia matrix from K', 'lagr', 'xdq2', 'ok'], ['Ex. Q3', 'Christoffel symbols from H(q)', 'lagr', 'xdq3', 'ok'], ['Ex. Q4', 'Brick spinning about a diagonal', 'rigidke', 'xbrick', 'part'], ['Ex. Q5', 'Rod pivoted at one end', 'lagr', 'xrod', 'ok'], ['Ex. Q6', 'Computed-torque design', 'ctdesign', 'xdqc6', 'ok'],
    ['Sheet Q1', 'RR arm equations of motion', 'lagr', 'xed1', 'ok'], ['Sheet Q2', 'RT robot model and mass ellipse', 'lagr', 'xed2', 'ok'], ['Sheet Q3', '2R mass matrix meaning', 'lagr', 'xed3', 'concept'], ['Fu example', 'Two thin rods, Lagrange–Euler', 'lagr', 'xfu', 'ok']] });
  G.FINDER.push({ src: 'Mech & Control notebook (extra practice)', items: [
    ['2017 Q1.1 a–b', 'Frame E from points, F in E', 'framept', 'nb17a', 'ok'], ['2017 Q1.1 c', 'Body motions with B and E attached', 'bodymove', 'nb17c', 'ok'], ['2017 Q1.1 Q2', 'Angles of Rot(x)Rot(y)Rot(z)', 'eulerany', 'nb17q2', 'ok'],
    ['2014 Q1.1 a–b', 'Block frame B, U seen from B', 'framept', 'nb14a', 'ok'], ['2014 Q1.1 c', 'Three block motions → E', 'bodymove', 'nb14c', 'ok'], ['Quiz 2009', 'Frame B, unit vector CD', 'framept', 'nb09', 'ok'], ['Quiz 2009 Q5', 'Rotate about x_B, slide along CD', 'bodymove', 'nb09m', 'ok'],
    ['Quiz 2013 Q1', 'Frame E on a block', 'framept', 'nb13', 'ok'], ['Quiz 2 Q3', 'Planar R–P–R Jacobian, singularities', 'dhbt', 'nbq2', 'ok'], ['Quiz 2 2013 Q1', '3R arm DH + base/tool', 'dhbt', 'nb13q1', 'ok'], ['Quiz 2 2013 Q3', 'R + P Jacobian', 'dhbt', 'nb13q3', 'ok']] });
}

G.EXTRA = { parseFrames, defs, bodyMotion, parseBodyOps, solveSeq, jacq, parseDHq, lagModel, trajFn };
})(typeof globalThis !== 'undefined' ? globalThis : this);
