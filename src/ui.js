/* UI helpers: rendering, plotting, matrix-expression evaluator. Depends on RB (engine). */
(function (G) {
'use strict';
const RB = G.RB, f = RB.f;
const UI = {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
UI.esc = esc;
/* LaTeX via the inlined KaTeX (plain code in Node) */
UI.tex = (latex, display) => G.katex ? G.katex.renderToString(latex, { displayMode: !!display, throwOnError: false, strict: false }) : '<code>' + esc(latex) + '</code>';

/* ---------- output builder ---------- */
UI.Out = function () { this.parts = []; this.plots = []; this.after = []; this.dp = 4; };
UI.Out.prototype = {
  h(html) { this.parts.push(html); return this; },
  p(html) { return this.h('<p>' + html + '</p>'); },
  title(t) { return this.h('<h4>' + t + '</h4>'); },
  kv(rows) { return this.h('<table class="kv">' + rows.map(([k, v]) => '<tr><th>' + k + '</th><td>' + v + '</td></tr>').join('') + '</table>'); },
  answer(html) { return this.h('<div class="answer">' + html + '</div>'); },
  warn(html) { return this.h('<div class="warn">' + html + '</div>'); },
  note(html) { return this.h('<div class="note">' + html + '</div>'); },
  mat(M, label, dp, opt) { return this.h(UI.matHTML(M, label, dp == null ? this.dp : dp, opt)); },
  eq(items, dp) { return this.h(UI.eqHTML(items, dp == null ? this.dp : dp)); },
  /* deferred visual: fn(el, ctx) runs in the browser after the output is in the page */
  viz(fn, cls) { const id = 'vz' + Math.random().toString(36).slice(2, 9); this.after.push({ id, fn }); return this.h('<div class="viz ' + (cls || '') + '" id="' + id + '"></div>'); },
  vizRow(list) { const ids = list.map(() => 'vz' + Math.random().toString(36).slice(2, 9)); list.forEach((x, i) => this.after.push({ id: ids[i], fn: x.fn || x })); return this.h('<div class="vrow">' + ids.map((id, i) => '<div class="viz ' + (list[i].cls || '') + '" id="' + id + '"></div>').join('') + '</div>'); },
  mats(list) { return this.h('<div class="mats">' + list.map(([M, l]) => UI.matHTML(M, l, this.dp)).join('') + '</div>'); },
  steps(list) { return this.h('<ol class="steps">' + list.map(s => '<li>' + s + '</li>').join('') + '</ol>'); },
  details(summary, html, open) { return this.h('<details class="sub"' + (open ? ' open' : '') + '><summary>' + summary + '</summary>' + html + '</details>'); },
  plot(series, opts) { const id = 'pl' + Math.random().toString(36).slice(2, 9); this.plots.push({ id, series, opts: opts || {} }); return this.h('<canvas class="plot" id="' + id + '" width="640" height="260"></canvas>'); },
  tex(latex, cls) { return this.h('<div class="texblk ' + (cls || '') + '">' + UI.tex(latex, true) + '</div>'); },
  html() { return this.parts.join('\n'); }
};
/* matrix: opt = { rl: row labels, cl: column labels, hi: ['i,j',..] highlighted cells, plain: no homogeneous tint } */
UI.matHTML = function (M, label, dp, opt) {
  dp = dp == null ? 4 : dp; opt = opt || {};
  if (!Array.isArray(M)) M = [[M]];
  if (!Array.isArray(M[0])) M = M.map(x => [x]);
  const cell = x => x == null ? '?' : typeof x === 'string' ? x : (x && x.re !== undefined ? RB.fc([x.re, x.im], dp) : f(x, dp));
  const n = M.length, m = M[0].length;
  const isH = !opt.plain && n === 4 && m === 4 && [0, 0, 0, 1].every((v, j) => String(M[3][j]).trim() === String(v));
  const hi = new Set(opt.hi || []);
  const AX = ['x', 'y', 'z'];
  const tip = (i, j) => isH ? (i === 3 ? 'homogeneous row' : j < 3 ? AX[j] + '-axis of the new frame, ' + AX[i] + ' component (in the old frame)' : 'origin of the new frame, ' + AX[i] + ' component') : '';
  let h = '<table class="mat2">';
  if (opt.cl) h += '<tr class="cl">' + (opt.rl ? '<td></td>' : '') + opt.cl.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  M.forEach((r, i) => {
    h += '<tr>' + (opt.rl ? '<td class="rl">' + (opt.rl[i] || '') + '</td>' : '') + r.map((x, j) => {
      const c = ['d'];
      if (j === 0) c.push('bl'); if (j === m - 1) c.push('br'); if (i === 0) c.push('bt'); if (i === n - 1) c.push('bb');
      if (isH) c.push(i === 3 ? 'hr' : j < 3 ? 'hR' : 'hp');
      if (hi.has(i + ',' + j)) c.push('hi');
      if (x == null || x === '?') c.push('unk');
      const t = tip(i, j);
      return '<td class="' + c.join(' ') + '"' + (t ? ' title="' + t + '"' : '') + '>' + cell(x) + '</td>';
    }).join('') + '</tr>';
  });
  h += '</table>';
  return '<span class="matwrap">' + (label ? '<span class="mlabel">' + label + ' =</span>' : '') + h + '</span>';
};
/* a product / equation rendered as a row: items are [M, label] pairs or operator strings */
UI.eqHTML = function (items, dp, opt) {
  return '<div class="eqrow">' + items.map(it => typeof it === 'string' ? '<span class="eqop">' + it + '</span>' : '<span class="eqm">' + (it[2] && it[2].top ? '<span class="eqtop">' + it[2].top + '</span>' : '') + UI.matHTML(it[0], '', dp, it[2] || opt) + (it[1] ? '<span class="eqlab">' + it[1] + '</span>' : '') + '</span>').join('') + '</div>';
};
UI.vecHTML = (v, dp) => '(' + v.map(x => f(x, dp)).join(', ') + ')';
UI.tfHTML = function (A, name) {
  const n = RB.fpoly(A.n), d = RB.fpoly(A.d);
  if (d === '1') return (name ? name + ' = ' : '') + n;
  return '<span class="frac">' + (name ? '<span class="mlabel">' + name + ' =</span>' : '') + '<span class="fr"><span class="num">' + n + '</span><span class="den">' + d + '</span></span></span>';
};

/* ---------- plotting ---------- */
const COLORS = ['#3ea6ff', '#ff6b6b', '#ffd166', '#06d6a0', '#c792ea', '#f78c6c', '#aab4c8'];
UI.drawPlot = function (cv, series, opts) {
  const ctx = cv.getContext('2d'); const dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth || 640, H = cv.clientHeight || 260;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const all = series.flatMap(s => s.pts).filter(p => isFinite(p[0]) && isFinite(p[1]));
  if (!all.length) return;
  let x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0]));
  let y0 = Math.min(...all.map(p => p[1])), y1 = Math.max(...all.map(p => p[1]));
  if (opts.yZero !== false) { y0 = Math.min(y0, 0); y1 = Math.max(y1, 0); }
  if (y1 - y0 < 1e-12) { y0 -= 1; y1 += 1; } if (x1 - x0 < 1e-12) x1 = x0 + 1;
  const pad = (y1 - y0) * 0.06; y0 -= pad; y1 += pad;
  const L = 58, R = 12, T = 22, B = 34;
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  ctx.font = '11px system-ui, sans-serif'; ctx.strokeStyle = '#22344f'; ctx.fillStyle = '#93a5bf'; ctx.lineWidth = 1;
  const ticks = (a, b, n) => { const step = Math.pow(10, Math.floor(Math.log10((b - a) / n))); const m = [1, 2, 5, 10].find(k => (b - a) / (k * step) <= n) * step; const out = []; for (let v = Math.ceil(a / m) * m; v <= b + 1e-9 * m; v += m) out.push(+v.toPrecision(12)); return out; };
  ticks(x0, x1, 8).forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), T); ctx.lineTo(X(v), H - B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(f(v, 3), X(v), H - B + 14); });
  ticks(y0, y1, 6).forEach(v => { ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(W - R, Y(v)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(f(v, 3), L - 5, Y(v) + 4); });
  ctx.strokeStyle = '#5b6f8f'; ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(W - R, Y(0)); ctx.stroke();
  if (opts.xlabel) { ctx.textAlign = 'center'; ctx.fillText(opts.xlabel, (L + W - R) / 2, H - 4); }
  if (opts.ylabel) { ctx.save(); ctx.translate(11, (T + H - B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(opts.ylabel, 0, 0); ctx.restore(); }
  if (opts.bands) opts.bands.forEach((b, i) => { ctx.fillStyle = i % 2 ? 'rgba(62,166,255,0.05)' : 'rgba(255,209,102,0.05)'; ctx.fillRect(X(Math.max(x0, b[0])), T, X(Math.min(x1, b[1])) - X(Math.max(x0, b[0])), H - T - B); if (b[2]) { ctx.fillStyle = '#6f83a1'; ctx.textAlign = 'center'; ctx.fillText(b[2], (X(Math.max(x0, b[0])) + X(Math.min(x1, b[1]))) / 2, H - B - 4); } });
  if (opts.marks) opts.marks.forEach(m => { const xm = Array.isArray(m) ? m[0] : m; if (xm < x0 || xm > x1) return; ctx.strokeStyle = '#4a5f80'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(xm), T); ctx.lineTo(X(xm), H - B); ctx.stroke(); ctx.setLineDash([]); if (Array.isArray(m) && m[1]) { ctx.fillStyle = '#93a5bf'; ctx.textAlign = 'center'; ctx.fillText(m[1], X(xm), T + 10); } });
  if (opts.hlines) opts.hlines.forEach(([yv, lab, col]) => { if (yv < y0 || yv > y1) return; ctx.strokeStyle = col || '#4a5f80'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(L, Y(yv)); ctx.lineTo(W - R, Y(yv)); ctx.stroke(); ctx.setLineDash([]); if (lab) { ctx.fillStyle = col || '#93a5bf'; ctx.textAlign = 'right'; ctx.fillText(lab, W - R - 4, Y(yv) - 4); } });
  let lx = L + 6;
  series.forEach((s, i) => {
    const col = s.color || COLORS[i % COLORS.length];
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash(s.dash ? [5, 4] : []); ctx.beginPath();
    let first = true; for (const p of s.pts) { if (!isFinite(p[1])) { first = true; continue; } const px = X(p[0]), py = Y(Math.max(y0 - 10 * (y1 - y0), Math.min(y1 + 10 * (y1 - y0), p[1]))); if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py); }
    ctx.stroke(); ctx.setLineDash([]);
    if (s.dots) s.dots.forEach(p => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 4, 0, 7); ctx.fill(); if (p[2]) { ctx.fillStyle = '#e2eaf6'; ctx.textAlign = 'left'; ctx.fillText(p[2], X(p[0]) + 6, Y(p[1]) - 6); } });
    ctx.fillStyle = col; ctx.fillRect(lx, 7, 14, 3); ctx.fillStyle = '#e2eaf6'; ctx.textAlign = 'left'; ctx.fillText(s.name || '', lx + 18, 12); lx += 26 + ctx.measureText(s.name || '').width + 10;
  });
  if (opts.cursor != null && opts.cursor >= x0 && opts.cursor <= x1) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(opts.cursor), T); ctx.lineTo(X(opts.cursor), H - B); ctx.stroke(); }
  return { X, Y, x0, x1, y0, y1 };
};

/* ---------- matrix expression language (Matlab-like) ---------- */
const M = {};
const isMat = v => Array.isArray(v);
const sc = v => isMat(v) ? (v.length === 1 && v[0].length === 1 ? v[0][0] : null) : v;
const asM = v => isMat(v) ? v : [[v]];
const scalarOf = (v, name) => { const s = sc(v); if (s == null) throw new Error((name || 'argument') + ' must be a scalar'); return s; };
const vecOf = v => { const m = asM(v); if (m.length === 1) return m[0].slice(); if (m[0].length === 1) return m.map(r => r[0]); throw new Error('expected a vector'); };
const col = v => v.map(x => [x]);
function binop(op, a, b) {
  const sa = sc(a), sb = sc(b);
  if (sa != null && sb != null) return ({ '+': sa + sb, '-': sa - sb, '*': sa * sb, '/': sa / sb, '^': Math.pow(sa, sb) })[op];
  if (op === '*') { if (sa != null) return RB.scale(b, sa); if (sb != null) return RB.scale(a, sb); return RB.mul(a, b); }
  if (op === '/') { if (sb != null) return RB.scale(a, 1 / sb); return RB.mul(a, RB.inv(b)); }
  if (op === '^') { const k = scalarOf(b, 'power'); let r = RB.eye(a.length); const base = k < 0 ? RB.inv(a) : a; for (let i = 0; i < Math.abs(k); i++) r = RB.mul(r, base); return r; }
  if (op === '+' || op === '-') {
    if (sa != null) return b.map(r => r.map(x => op === '+' ? sa + x : sa - x));
    if (sb != null) return a.map(r => r.map(x => op === '+' ? x + sb : x - sb));
    if (a.length !== b.length || a[0].length !== b[0].length) throw new Error('size mismatch in ' + op);
    return op === '+' ? RB.add(a, b) : RB.sub(a, b);
  }
}
const MF = {
  inv: a => RB.inv(asM(a)), transpose: a => RB.T(asM(a)), T: a => RB.T(asM(a)), det: a => RB.det(asM(a)), rank: a => RB.rank(asM(a)),
  pinv: a => RB.pinv(asM(a)).P, norm: a => RB.norm(vecOf(a)), unit: a => col(RB.unit(vecOf(a))),
  cross: (a, b) => col(RB.cross(vecOf(a), vecOf(b))), normalize: a => col(RB.unit(vecOf(a))), xaxis: A => col(asM(A).slice(0, 3).map(r => r[0])), yaxis: A => col(asM(A).slice(0, 3).map(r => r[1])), zaxis: A => col(asM(A).slice(0, 3).map(r => r[2])), dot: (a, b) => RB.dot(vecOf(a), vecOf(b)),
  rotx: d => RB.rot('x', scalarOf(d)), roty: d => RB.rot('y', scalarOf(d)), rotz: d => RB.rot('z', scalarOf(d)),
  Hrotx: d => RB.Hrot('x', scalarOf(d)), Hroty: d => RB.Hrot('y', scalarOf(d)), Hrotz: d => RB.Hrot('z', scalarOf(d)),
  trans: (x, y, z) => RB.H(RB.eye(3), [scalarOf(x), scalarOf(y), scalarOf(z)]),
  dh: (t, d, a, al) => RB.dhA(scalarOf(t), scalarOf(d), scalarOf(a), scalarOf(al)),
  H: (R, p) => RB.H(asM(R), vecOf(p)), R: Hm => RB.Rof(asM(Hm)), p: Hm => col(RB.pof(asM(Hm))),
  skew: v => { const [x, y, z] = vecOf(v); return [[0, -z, y], [z, 0, -x], [-y, x, 0]]; },
  eye: n => RB.eye(scalarOf(n)), zeros: (m, n) => RB.zeros(scalarOf(m), scalarOf(n == null ? m : n)),
  hom: v => col([...vecOf(v), 1]),
  col: (A, k) => { if (k == null) return col(vecOf(A)); const M = asM(A); const j = scalarOf(k) - 1; if (!(j >= 0 && j < M[0].length)) throw new Error('col(T, k): k must be 1…' + M[0].length); return col(M.slice(0, Math.min(3, M.length)).map(r => r[j])); },
  rpy: Rm => { const r = RB.rpyFromR(asM(Rm)); if (r.singular) throw new Error(r.note); const s = r.sols[0]; return [[s.phi, s.theta, s.psi]]; },
  zyz: Rm => { const r = RB.zyzFromR(asM(Rm)); if (r.singular) throw new Error(r.note); const s = r.sols[0]; return [[s.phi, s.theta, s.psi]]; }
};
for (const k of Object.keys(RB.FN)) if (typeof RB.FN[k] === 'function' && !(k in MF)) MF[k] = (...a) => RB.FN[k](...a.map(x => scalarOf(x, k)));
UI.MF = MF;
UI.mexpr = function (src, env) {
  const s = String(src).replace(/[−–]/g, '-').replace(/·|×/g, '*').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
  const toks = []; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '[') { let d = 1, j = i + 1; while (j < s.length && d) { if (s[j] === '[') d++; if (s[j] === ']') d--; j++; } if (d) throw new Error('missing ]'); toks.push({ t: 'lit', v: s.slice(i + 1, j - 1) }); i = j; continue; }
    let m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(s.slice(i)); if (m) { toks.push({ t: 'num', v: +m[1] }); i += m[1].length; continue; }
    m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i)); if (m) { toks.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
    if (s.slice(i, i + 2) === '**') { toks.push({ t: 'op', v: '^' }); i += 2; continue; }
    if ("+-*/^(),'".includes(ch)) { toks.push({ t: 'op', v: ch }); i++; continue; }
    throw new Error('unexpected character "' + ch + '"');
  }
  let k = 0; const pk = () => toks[k], nx = () => toks[k++];
  const isOp = (v) => pk() && pk().t === 'op' && pk().v === v;
  function expr() { let v = term(); while (isOp('+') || isOp('-')) { const o = nx().v; v = binop(o, v, term()); } return v; }
  function term() {
    let v = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) { const o = nx().v; v = binop(o, v, unary()); }
      else if (pk() && (pk().t === 'num' || pk().t === 'id' || pk().t === 'lit' || isOp('('))) v = binop('*', v, unary());
      else break;
    }
    return v;
  }
  function unary() { if (isOp('-')) { nx(); return binop('*', -1, unary()); } if (isOp('+')) { nx(); return unary(); } return power(); }
  function power() { let b = postfix(); if (isOp('^')) { nx(); const e = unary(); b = binop('^', b, e); } return b; }
  function postfix() { let v = primary(); while (isOp("'")) { nx(); v = RB.T(asM(v)); } return v; }
  function primary() {
    const t = nx(); if (!t) throw new Error('unexpected end of expression');
    if (t.t === 'num') return t.v;
    if (t.t === 'lit') {
      const rows = t.v.split(/;|\n/).map(r => r.trim()).filter(r => r);
      const out = rows.map(r => RB.splitTop(r).map(e => scalarOf(UI.mexpr(e, env), 'matrix entry')));
      if (out.some(r => r.length !== out[0].length)) throw new Error('matrix rows have different lengths');
      return out;
    }
    if (t.t === 'op' && t.v === '(') { const v = expr(); if (!isOp(')')) throw new Error('missing )'); nx(); return v; }
    if (t.t === 'id') {
      if (isOp('(') && (t.v in MF)) { nx(); const args = []; if (!isOp(')')) { args.push(expr()); while (isOp(',')) { nx(); args.push(expr()); } } if (!isOp(')')) throw new Error('missing )'); nx(); return MF[t.v](...args); }
      if (isOp('(') && env && (t.v in env)) { // indexing A(i,j) 1-based
        nx(); const a = [expr()]; while (isOp(',')) { nx(); a.push(expr()); } if (!isOp(')')) throw new Error('missing )'); nx();
        const Mv = asM(env[t.v]); const ii = scalarOf(a[0]) - 1; if (a.length === 1) { const flat = Mv.flat(); return flat[ii]; } return Mv[ii][scalarOf(a[1]) - 1];
      }
      if (env && t.v in env) return env[t.v];
      if (t.v === 'pi') return Math.PI; if (t.v === 'e') return Math.E;
      throw new Error('unknown name "' + t.v + '"');
    }
    throw new Error('unexpected "' + t.v + '"');
  }
  const v = expr(); if (k < toks.length) throw new Error('unexpected "' + toks[k].v + '"');
  return v;
};
/* run a script of "name = expr" / bare expr lines; returns list of {name, value} */
UI.mscript = function (src) {
  const env = {}, out = [];
  const lines = []; let buf = '', depth = 0;
  for (const raw of String(src).split('\n')) { // join multi-line matrices
    const l = raw.replace(/%.*$|#.*$/, ''); buf += (buf ? '\n' : '') + l; depth += (l.match(/\[/g) || []).length - (l.match(/\]/g) || []).length;
    if (depth <= 0) { if (buf.trim()) lines.push(buf.trim()); buf = ''; depth = 0; }
  }
  if (buf.trim()) lines.push(buf.trim());
  for (const l of lines) {
    const quiet = l.endsWith(';'); const line = quiet ? l.slice(0, -1) : l;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)\s*([\s\S]+)$/.exec(line);
    try {
      if (m) { env[m[1]] = UI.mexpr(m[2], env); if (!quiet) out.push({ name: m[1], value: env[m[1]], src: m[2] }); }
      else { const v = UI.mexpr(line, env); env.ans = v; out.push({ name: 'ans', value: v, src: line }); }
    } catch (e) { out.push({ name: '⚠', error: e.message, src: line }); }
  }
  return out;
};

G.UI = UI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
