/* Small offline symbolic engine for "letters" answers (global SY).
   Values are rational functions in symbols, cos(·), sin(·) of linear angle sums, and opaque atoms (sqrt, atan2 …).
   Angles are in DEGREES for numbers (pi inside sin/cos means 180°); symbols are kept as they are.
   Trig simplification: sin² + cos² = 1 and the sum-angle identities (c1c2 − s1s2 → c12, s1c2 + c1s2 → s12, …). */
(function (G) {
'use strict';
const SY = {};
const D2R = Math.PI / 180;
const fmtc = x => String(+(+x).toPrecision(10));
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(a), Math.abs(b));
const snap = v => { if (Math.abs(v) < 1e-12) return 0; const r = Math.round(v * 2) / 2; return Math.abs(v - r) < 1e-12 ? r : v; };

/* ---------- atoms ---------- */
const AT = new Map();
const vAtom = name => { const key = 'v:' + name; if (!AT.has(key)) AT.set(key, { key, kind: 'v', name }); return key; };
const linNorm = lin => { const o = {}; Object.keys(lin).sort().forEach(k => { if (Math.abs(lin[k]) > 1e-12) o[k] = lin[k]; }); return o; };
const linKey = lin => Object.keys(lin).map(k => k + '*' + fmtc(lin[k])).join('+');
const tAtom = (kind, lin) => { const key = kind + ':' + linKey(lin); if (!AT.has(key)) AT.set(key, { key, kind, arg: lin }); return key; };
const oAtom = (op, args, tex) => { const key = 'o:' + op + '(' + args.map(a => ratKey(a)).join(';') + ')'; if (!AT.has(key)) AT.set(key, { key, kind: 'o', op, args, tex }); return key; };

/* ---------- polynomials: Map monoKey -> {m: [[atomKey, exp]...] sorted, c} ---------- */
const mkey = m => m.map(([k, e]) => e === 1 ? k : k + '^' + e).join('·');
function mmul(a, b) {
  const out = []; let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && a[i][0] < b[j][0])) out.push(a[i++].slice());
    else if (i >= a.length || b[j][0] < a[i][0]) out.push(b[j++].slice());
    else { const e = a[i][1] + b[j][1]; if (e) out.push([a[i][0], e]); i++; j++; }
  }
  return out;
}
const madj = (m, k, de) => mmul(m, [[k, de]]);
function mdiv(a, b) { // a / b if exact
  const ea = new Map(a); for (const [k, e] of b) { const x = ea.get(k) || 0; if (x < e) return null; }
  return mmul(a, b.map(([k, e]) => [k, -e]));
}
const mdeg = m => m.reduce((s, x) => s + x[1], 0);
function mcmp(a, b) { // graded lex
  const d = mdeg(a) - mdeg(b); if (d) return d;
  const ea = new Map(a), eb = new Map(b); const keys = [...new Set([...ea.keys(), ...eb.keys()])].sort();
  for (const k of keys) { const x = (ea.get(k) || 0) - (eb.get(k) || 0); if (x) return x; }
  return 0;
}
const P = {};
P.zero = () => new Map();
P.const = c => { const p = new Map(); if (c) p.set('', { m: [], c }); return p; };
P.mono = (m, c) => { const p = new Map(); if (c) p.set(mkey(m), { m, c }); return p; };
P.atom = (k, e) => P.mono([[k, e || 1]], 1);
P.copy = a => new Map([...a].map(([k, t]) => [k, { m: t.m, c: t.c }]));
P.addTo = (p, m, c) => { if (!c) return; const k = mkey(m); const t = p.get(k); if (t) t.c += c; else p.set(k, { m, c }); };
P.maxc = p => { let mx = 0; for (const t of p.values()) mx = Math.max(mx, Math.abs(t.c)); return mx; };
P.clean = (p, ref) => { const tol = 1e-10 * Math.max(1, ref == null ? P.maxc(p) : ref); for (const [k, t] of p) if (Math.abs(t.c) <= tol) p.delete(k); else if (Math.abs(t.c - Math.round(t.c)) < 1e-11 * Math.max(1, Math.abs(t.c))) t.c = Math.round(t.c); return p; };
P.add = (a, b, kb) => { kb = kb == null ? 1 : kb; const p = P.copy(a); const ref = Math.max(P.maxc(a), P.maxc(b) * Math.abs(kb)); for (const t of b.values()) P.addTo(p, t.m, kb * t.c); return P.clean(p, ref); };
P.scale = (a, k) => { const p = new Map(); if (k) for (const [key, t] of a) p.set(key, { m: t.m, c: t.c * k }); return p; };
P.mul = (a, b) => { const p = new Map(); let ref = 0; for (const x of a.values()) for (const y of b.values()) { P.addTo(p, mmul(x.m, y.m), x.c * y.c); ref = Math.max(ref, Math.abs(x.c * y.c)); } return P.clean(p, ref); };
P.prod = list => list.reduce((x, y) => P.mul(x, y), P.const(1));
P.isConst = p => p.size === 0 ? 0 : (p.size === 1 && p.has('') ? p.get('').c : null);
P.lt = p => { let best = null; for (const t of p.values()) if (!best || mcmp(t.m, best.m) > 0) best = t; return best; };
P.key = p => [...p.keys()].sort().map(k => k + ':' + fmtc(p.get(k).c)).join('|');
P.atoms = p => { const s = new Set(); for (const t of p.values()) for (const [k] of t.m) s.add(k); return s; };
function pdiv(A, B) { // exact multivariate division or null
  const lb = P.lt(B); const R = P.copy(A), Q = new Map(); const ref = P.maxc(A); let it = 0;
  while (R.size) {
    if (++it > 600) return null;
    const lr = P.lt(R); const q = mdiv(lr.m, lb.m); if (!q) return null;
    const c = lr.c / lb.c; P.addTo(Q, q, c);
    for (const t of B.values()) P.addTo(R, mmul(q, t.m), -c * t.c);
    R.delete(mkey(lr.m)); P.clean(R, ref);
  }
  return Q;
}
/* split a polynomial into scalar * monomial content * primitive part */
function normPoly(p) {
  const c0 = P.isConst(p); if (c0 != null) return { k: c0, fs: [] };
  let cont = null;
  for (const t of p.values()) { const e = new Map(t.m); if (!cont) cont = new Map(e); else for (const k of [...cont.keys()]) { const x = Math.min(cont.get(k), e.get(k) || 0); if (x) cont.set(k, x); else cont.delete(k); } }
  const fs = []; let q = p;
  if (cont.size) { const cm = [...cont].sort((a, b) => a[0] < b[0] ? -1 : 1); q = new Map(); for (const t of p.values()) P.addTo(q, mdiv(t.m, cm), t.c); cm.forEach(([k, e]) => { for (let i = 0; i < e; i++) fs.push(P.atom(k)); }); }
  const qc = P.isConst(q); if (qc != null) return { k: qc, fs };
  const lc = P.lt(q).c; fs.push(P.scale(q, 1 / lc)); return { k: lc, fs };
}

/* ---------- rational functions: {k, n: [Poly factors], d: [Poly factors]} ---------- */
const R = {};
const ZERO = () => ({ k: 0, n: [], d: [] });
R.const = c => ({ k: c, n: [], d: [] });
R.sym = name => ({ k: 1, n: [P.atom(vAtom(name))], d: [] });
R.fromPoly = p => { const z = normPoly(p); return { k: z.k, n: z.fs, d: [] }; };
R.isConst = r => r.k === 0 ? 0 : (!r.n.length && !r.d.length ? r.k : null);
R.num = r => P.scale(P.prod(r.n), r.k);
R.den = r => P.prod(r.d);
function cancel(r) {
  if (!r.k) return ZERO();
  let n = r.n.slice(), d = r.d.slice(), k = r.k, changed = true, guard = 0;
  while (changed && guard++ < 60) {
    changed = false;
    outer: for (let i = 0; i < d.length; i++) {
      const kd = P.key(d[i]);
      for (let j = 0; j < n.length; j++) if (P.key(n[j]) === kd) { n.splice(j, 1); d.splice(i, 1); changed = true; break outer; }
      if (d[i].size > 1) for (let j = 0; j < n.length; j++) if (n[j].size >= d[i].size) { const q = pdiv(n[j], d[i]); if (q && q.size) { const z = normPoly(q); k *= z.k; n.splice(j, 1, ...z.fs); d.splice(i, 1); changed = true; break outer; } }
      for (let j = 0; j < n.length; j++) if (n[j].size > 1 && d[i].size > n[j].size) { const q = pdiv(d[i], n[j]); if (q && q.size) { const z = normPoly(q); k /= z.k; d.splice(i, 1, ...z.fs); n.splice(j, 1); changed = true; break outer; } }
    }
  }
  return { k, n, d };
}
R.mul = (a, b) => (!a.k || !b.k) ? ZERO() : cancel({ k: a.k * b.k, n: a.n.concat(b.n), d: a.d.concat(b.d) });
R.inv = a => { if (!a.k) throw new Error('division by zero'); return { k: 1 / a.k, n: a.d.slice(), d: a.n.slice() }; };
R.div = (a, b) => R.mul(a, R.inv(b));
R.neg = a => ({ k: -a.k, n: a.n, d: a.d });
R.add = (a, b) => {
  if (!a.k) return b; if (!b.k) return a;
  const ad = a.d, used = ad.map(() => false), extraA = [];
  for (const f of b.d) { const kf = P.key(f); const i = ad.findIndex((g, ii) => !used[ii] && P.key(g) === kf); if (i >= 0) used[i] = true; else extraA.push(f); }
  const extraB = ad.filter((g, i) => !used[i]);
  const num = P.add(P.scale(P.prod(a.n.concat(extraA)), a.k), P.scale(P.prod(b.n.concat(extraB)), b.k));
  if (!num.size) return ZERO();
  const z = normPoly(num); return cancel({ k: z.k, n: z.fs, d: ad.concat(extraA) });
};
R.sub = (a, b) => R.add(a, R.neg(b));
R.pow = (a, e) => { if (e < 0) return R.pow(R.inv(a), -e); let r = R.const(1); for (let i = 0; i < e; i++) r = R.mul(r, a); return r; };
function ratKey(r) { return fmtc(r.k) + '[' + r.n.map(P.key).join(',') + ']/[' + r.d.map(P.key).join(',') + ']'; }
R.key = ratKey;
R.free = r => { const s = new Set(); const walk = k => { const a = AT.get(k); if (a.kind === 'v') s.add(a.name); else if (a.kind === 'o') a.args.forEach(x => R.free(x).forEach(n => s.add(n))); else Object.keys(a.arg).forEach(n => s.add(n)); }; r.n.concat(r.d).forEach(p => P.atoms(p).forEach(walk)); return s; };

/* ---------- trig ---------- */
function trigPoly(kind, lin, cdeg) { // kind 'c' | 's' of (lin + cdeg°)
  lin = linNorm(lin); cdeg = cdeg || 0; const ks = Object.keys(lin);
  if (!ks.length) return P.const(snap(kind === 'c' ? Math.cos(cdeg * D2R) : Math.sin(cdeg * D2R)));
  let sg = 1; if (lin[ks[0]] < 0) { for (const k of ks) lin[k] = -lin[k]; cdeg = -cdeg; if (kind === 's') sg = -1; }
  const cc = snap(Math.cos(cdeg * D2R)), ss = snap(Math.sin(cdeg * D2R));
  const C = tAtom('c', lin), S = tAtom('s', lin), p = new Map();
  if (kind === 'c') { P.addTo(p, [[C, 1]], sg * cc); P.addTo(p, [[S, 1]], -sg * ss); }
  else { P.addTo(p, [[S, 1]], sg * cc); P.addTo(p, [[C, 1]], sg * ss); }
  return P.clean(p, 1);
}
/* r -> {lin, c} if r is (linear in plain symbols) + constant */
function linOf(r) {
  if (r.d.length) return null;
  const p = R.num(r), lin = {}; let c = 0;
  for (const t of p.values()) {
    if (!t.m.length) { c += t.c; continue; }
    if (t.m.length !== 1 || t.m[0][1] !== 1) return null;
    const a = AT.get(t.m[0][0]); if (a.kind !== 'v') return null;
    lin[a.name] = (lin[a.name] || 0) + t.c;
  }
  return { lin, c };
}
SY.linOf = linOf;
function trig(kind, r) {
  const c = R.isConst(r); if (c != null) return R.const(snap(kind === 'c' ? Math.cos(c * D2R) : Math.sin(c * D2R)));
  const L = linOf(r);
  if (!L) return opaque(kind === 'c' ? 'cos' : 'sin', [r]);
  return R.fromPoly(trigPoly(kind, L.lin, L.c));
}
function linRat(lin) { let r = ZERO(); for (const k of Object.keys(lin)) r = R.add(r, R.mul(R.const(lin[k]), R.sym(k))); return r; }

/* ---------- opaque functions ---------- */
function opaque(op, args) { return { k: 1, n: [P.atom(oAtom(op, args))], d: [] }; }
const FN = {};
FN.cos = r => trig('c', r);
FN.sin = r => trig('s', r);
FN.tan = r => R.div(trig('s', r), trig('c', r));
FN.sqrt = r => {
  const c = R.isConst(r); if (c != null) { if (c < -1e-12) throw new Error('sqrt of a negative number'); return R.const(Math.sqrt(Math.max(0, c))); }
  // sqrt of k * (monomials with even powers)
  const sq = ps => { const out = []; for (const p of ps) { if (p.size !== 1) return null; const t = [...p.values()][0]; if (t.c !== 1 || t.m.some(([, e]) => e % 2)) return null; out.push(P.mono(t.m.map(([k, e]) => [k, e / 2]), 1)); } return out; };
  const nn = sq(r.n), dd = sq(r.d);
  if (nn && dd && r.k > 0) return cancel({ k: Math.sqrt(r.k), n: nn, d: dd });
  return opaque('sqrt', [r]);
};
FN.atan2 = (y, x) => {
  const cy = R.isConst(y), cx = R.isConst(x);
  if (cy != null && cx != null) return R.const(snap(Math.atan2(cy, cx) / D2R));
  const a = SY.angleOf(y, x); if (a && a.sure) return a.ang;
  return opaque('atan2', [y, x]);
};
const inv1 = (op, fn) => r => { const c = R.isConst(r); if (c != null) return R.const(snap(fn(c) / D2R)); return opaque(op, [r]); };
FN.asin = inv1('asin', Math.asin); FN.acos = inv1('acos', Math.acos); FN.atan = inv1('atan', Math.atan);
FN.exp = r => { const c = R.isConst(r); return c != null ? R.const(Math.exp(c)) : opaque('exp', [r]); };
FN.ln = r => { const c = R.isConst(r); return c != null ? R.const(Math.log(c)) : opaque('ln', [r]); };
FN.abs = r => { const c = R.isConst(r); return c != null ? R.const(Math.abs(c)) : opaque('abs', [r]); };

/* ---------- simplification ---------- */
function pyth(p) {
  for (const t of p.values()) for (const [k, e] of t.m) {
    if (k[0] !== 'c' || e < 2) continue;
    const sk = tAtom('s', AT.get(k).arg); const m2 = madj(madj(t.m, k, -2), sk, 2); const t2 = p.get(mkey(m2));
    if (!t2 || Math.sign(t2.c) !== Math.sign(t.c)) continue;
    const km = Math.sign(t.c) * Math.min(Math.abs(t.c), Math.abs(t2.c)); const m0 = madj(t.m, k, -2);
    const ref = Math.abs(t.c); P.addTo(p, t.m, -km); P.addTo(p, m2, -km); P.addTo(p, m0, km); P.clean(p, ref); return true;
  }
  return false;
}
function sumAngle(p) {
  for (const t of p.values()) {
    const tr = t.m.filter(([k]) => k[0] === 'c' || k[0] === 's');
    for (let i = 0; i < tr.length; i++) for (let j = 0; j < tr.length; j++) {
      if (i === j) continue;
      const X = tr[i][0], Y = tr[j][0], kx = X[0], ky = Y[0];
      if (ky === 's') continue; // patterns: c_A c_B (i<j) and s_A c_B
      if (kx === 'c' && j < i) continue;
      const A = AT.get(X).arg, B = AT.get(Y).arg;
      const rest = madj(madj(t.m, X, -1), Y, -1);
      const Xp = tAtom(kx === 'c' ? 's' : 'c', A), Yp = tAtom('s', B);
      const pm = madj(madj(rest, Xp, 1), Yp, 1); const pk = mkey(pm); if (pk === mkey(t.m)) continue;
      const t2 = p.get(pk); if (!t2) continue;
      const ratio = t2.c / t.c; let kind, sg;
      if (kx === 'c') { if (near(ratio, -1)) { kind = 'c'; sg = 1; } else if (near(ratio, 1)) { kind = 'c'; sg = -1; } }
      else { if (near(ratio, 1)) { kind = 's'; sg = 1; } else if (near(ratio, -1)) { kind = 's'; sg = -1; } }
      if (!kind) continue;
      const lin = Object.assign({}, A); for (const k of Object.keys(B)) lin[k] = (lin[k] || 0) + sg * B[k];
      const c = t.c; p.delete(mkey(t.m)); p.delete(pk);
      const add = P.mul(P.mono(rest, c), trigPoly(kind, lin, 0));
      for (const u of add.values()) P.addTo(p, u.m, u.c);
      P.clean(p, Math.abs(c)); return true;
    }
  }
  return false;
}
function simpPoly(p) { p = P.copy(p); let g = 0; while (g++ < 400 && (pyth(p) || sumAngle(p))); return p; }
R.simplify = r => { if (!r.k) return r; const n = simpPoly(R.num(r)); if (!n.size) return ZERO(); const d = simpPoly(R.den(r)); return R.div(R.fromPoly(n), R.fromPoly(d)); };

/* ---------- substitution, numbers, derivative ---------- */
/* env: name -> Rat (or number). Angles: numbers in degrees. */
R.subs = (r, env) => {
  const E = {}; for (const k in env) E[k] = typeof env[k] === 'number' ? R.const(env[k]) : env[k];
  const atomVal = key => {
    const a = AT.get(key);
    if (a.kind === 'v') return E[a.name] || R.sym(a.name);
    if (a.kind === 'o') return FN[a.op](...a.args.map(x => R.subs(x, E)));
    if (!Object.keys(a.arg).some(n => E[n])) return R.fromPoly(P.atom(key));
    let arg = ZERO(); for (const n in a.arg) arg = R.add(arg, R.mul(R.const(a.arg[n]), E[n] || R.sym(n)));
    return trig(a.kind, arg);
  };
  const polyVal = p => { let s = ZERO(); for (const t of p.values()) { let m = R.const(t.c); for (const [k, e] of t.m) m = R.mul(m, R.pow(atomVal(k), e)); s = R.add(s, m); } return s; };
  let out = R.const(r.k); r.n.forEach(p => { out = R.mul(out, polyVal(p)); }); r.d.forEach(p => { out = R.div(out, polyVal(p)); });
  return R.simplify(out);
};
R.eval = (r, env) => { const x = R.subs(r, env); const c = R.isConst(x); if (c == null) throw new Error('still contains ' + [...R.free(x)].join(', ') + ': give a value for it'); return c; };
function dPoly(p, x) {
  const out = new Map();
  for (const t of p.values()) t.m.forEach(([k, e], i) => {
    const a = AT.get(k); let dm = null, dc = 0;
    if (a.kind === 'v') { if (a.name === x) { dm = []; dc = 1; } }
    else if (a.kind === 'o') { if (a.args.some(r => R.free(r).has(x))) throw new Error('cannot differentiate ' + a.op + '(…) here'); }
    else if (a.arg[x]) { dc = a.kind === 'c' ? -a.arg[x] : a.arg[x]; dm = [[tAtom(a.kind === 'c' ? 's' : 'c', a.arg), 1]]; }
    if (!dm) return;
    const rest = madj(t.m, k, -1); const m = mmul(rest, dm); P.addTo(out, m, t.c * e * dc);
  });
  return P.clean(out);
}
R.diff = (r, x) => {
  const n = R.num(r), d = R.den(r);
  if (P.isConst(d) != null) return R.simplify(R.fromPoly(P.scale(dPoly(n, x), 1 / P.isConst(d))));
  const top = P.add(P.mul(dPoly(n, x), d), P.mul(n, dPoly(d, x)), -1);
  return R.simplify(R.div(R.fromPoly(top), R.fromPoly(P.mul(d, d))));
};
/* lim_{x->0}: {val: Rat} or {inf: true} */
R.at0 = (r, x) => {
  const xs = vAtom(x || 's'); const low = p => { let v = Infinity; for (const t of p.values()) v = Math.min(v, (t.m.find(a => a[0] === xs) || [0, 0])[1]); return v; };
  const coefAt = (p, v) => { const q = new Map(); for (const t of p.values()) { const e = (t.m.find(a => a[0] === xs) || [0, 0])[1]; if (e === v) P.addTo(q, t.m.filter(a => a[0] !== xs), t.c); } return q; };
  const n = R.num(r), d = R.den(r); if (!n.size) return { val: ZERO() };
  const vn = low(n), vd = low(d);
  if (vn > vd) return { val: ZERO() }; if (vn < vd) return { inf: true };
  return { val: R.simplify(R.div(R.fromPoly(coefAt(n, vn)), R.fromPoly(coefAt(d, vd)))) };
};
/* polynomial coefficients in x, highest power first (each a Rat) */
R.coeffs = (p, x) => {
  const xs = vAtom(x || 's'); const by = new Map(); let hi = 0;
  for (const t of p.values()) { const e = (t.m.find(a => a[0] === xs) || [0, 0])[1]; hi = Math.max(hi, e); if (!by.has(e)) by.set(e, new Map()); P.addTo(by.get(e), t.m.filter(a => a[0] !== xs), t.c); }
  const out = []; for (let e = hi; e >= 0; e--) out.push(R.fromPoly(by.get(e) || new Map())); return out;
};

/* angle recognition: find φ with S = k sin φ, C = k cos φ (k > 0 when sure) */
SY.angleOf = (S, C) => {
  const cS = R.isConst(S), cC = R.isConst(C);
  if (cS != null && cC != null) { if (Math.abs(cS) < 1e-12 && Math.abs(cC) < 1e-12) return null; return { ang: R.const(snap(Math.atan2(cS, cC) / D2R)), k: R.const(Math.hypot(cS, cC)), sure: true }; }
  const cands = []; const seen = new Set();
  const addC = lin => { for (const sg of [1, -1]) for (const off of [0, 90, 180, 270]) { const l = {}; for (const k in lin) l[k] = sg * lin[k]; const key = linKey(l) + '@' + off; if (!seen.has(key)) { seen.add(key); cands.push({ lin: l, off }); } } };
  [S, C].forEach(r => r.n.forEach(p => P.atoms(p).forEach(k => { const a = AT.get(k); if (a.kind === 'c' || a.kind === 's') addC(a.arg); })));
  for (const cd of cands) {
    const ang = R.add(linRat(cd.lin), R.const(cd.off));
    const cp = trig('c', ang), sp = trig('s', ang);
    const z = R.simplify(R.sub(R.mul(S, cp), R.mul(C, sp))); if (z.k) continue;
    const k = R.simplify(R.add(R.mul(C, cp), R.mul(S, sp))); const kc = R.isConst(k);
    if (kc != null && kc < 0) continue;
    let a2 = ang; const ac = linOf(ang); if (ac && ac.c > 180) a2 = R.add(linRat(ac.lin), R.const(ac.c - 360));
    return { ang: a2, k, sure: kc != null && kc > 0 };
  }
  return null;
};

/* ---------- LaTeX ---------- */
const GREEK = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'phi', 'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Phi', 'Psi', 'Omega', 'Sigma'];
const UNI = { 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon', 'ζ': 'zeta', 'η': 'eta', 'θ': 'theta', 'ϑ': 'theta', 'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'ν': 'nu', 'ξ': 'xi', 'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'τ': 'tau', 'φ': 'phi', 'ϕ': 'phi', 'χ': 'chi', 'ψ': 'psi', 'ω': 'omega', 'Δ': 'Delta', 'Θ': 'Theta', 'Φ': 'Phi', 'Ψ': 'Psi', 'Ω': 'Omega', 'Σ': 'Sigma' };
const baseTex = b => GREEK.includes(b) ? '\\' + b : b.length === 1 ? b : /^[A-Z][a-z]{1,4}$/.test(b) ? b[0] + '_{' + b.slice(1) + '}' : '\\mathit{' + b + '}';
SY.symTex = name => {
  let d = /^([A-Za-z]+?)(dot|d)(\d+)$/.exec(name); if (d && (d[2] === 'dot' || /^(q|theta|x|y|z)$/.test(d[1]))) return '\\dot{' + baseTex(d[1]) + '}_{' + d[3] + '}';
  d = /^([A-Za-z]+?)(ddot|dd)(\d+)$/.exec(name); if (d && /^(q|theta|x|y|z)$/.test(d[1])) return '\\ddot{' + baseTex(d[1]) + '}_{' + d[3] + '}';
  if (/_[A-Za-z]{3,}/.test(name) || /^[a-z]{3,}_/.test(name)) return '\\text{' + name.replace(/_/g, '\\_') + '}';
  let m = /^([A-Za-z]+?)_?(\d+)$/.exec(name); if (m) return baseTex(m[1]) + '_{' + m[2] + '}';
  m = /^([A-Za-z]+)_([A-Za-z0-9]+)$/.exec(name); if (m) return baseTex(m[1]) + '_{' + (GREEK.includes(m[2]) ? '\\' + m[2] : m[2]) + '}';
  return baseTex(name);
};
function niceTex(x) { // |x| as LaTeX
  x = Math.abs(x);
  if (Math.abs(x - Math.round(x)) < 1e-9 * Math.max(1, x)) return String(Math.round(x));
  if (Math.abs(x * 1e4 - Math.round(x * 1e4)) < 1e-6) return String(+x.toFixed(4));
  for (const q of [3, 6, 7, 9, 12]) { const p = x * q; if (Math.abs(p - Math.round(p)) < 1e-9 && p < 1e5) return '\\tfrac{' + Math.round(p) + '}{' + q + '}'; }
  for (const r of [2, 3, 6]) { const y = x / Math.sqrt(r); for (const q of [1, 2, 3, 4, 6]) { const p = y * q; if (Math.abs(p - Math.round(p)) < 1e-9 && Math.round(p) && p < 1e4) { const k = Math.round(p); const top = (k === 1 ? '' : k) + '\\sqrt{' + r + '}'; return q === 1 ? top : '\\tfrac{' + top + '}{' + q + '}'; } } }
  return String(+x.toPrecision(5));
}
SY.niceTex = x => (x < 0 ? '-' : '') + niceTex(x);
let LEG = null;
SY.legendStart = () => { LEG = new Map(); };
SY.legendTex = () => { const l = LEG ? [...LEG.entries()].map(([a, b]) => a + ' = ' + b) : []; LEG = null; return l; };
function linTex(lin) {
  return Object.keys(lin).map((k, i) => { const c = lin[k]; const s = c < 0 ? '-' : (i ? '+' : ''); const a = Math.abs(c); return s + (near(a, 1) ? '' : niceTex(a)) + SY.symTex(k); }).join('');
}
function atomTex(key) {
  const a = AT.get(key);
  if (a.kind === 'v') return SY.symTex(a.name);
  if (a.kind === 'o') {
    const t = a.args.map(x => SY.ratTex(x));
    switch (a.op) {
      case 'sqrt': return '\\sqrt{' + t[0] + '}';
      case 'atan2': return '\\operatorname{atan2}\\left(' + t[0] + ',\\ ' + t[1] + '\\right)';
      case 'exp': return 'e^{' + t[0] + '}';
      case 'abs': return '\\left|' + t[0] + '\\right|';
      default: return '\\' + (['asin', 'acos', 'atan'].includes(a.op) ? 'operatorname{' + a.op + '}' : a.op) + '\\left(' + t[0] + '\\right)';
    }
  }
  const ks = Object.keys(a.arg), fn = a.kind === 'c' ? 'c' : 's', full = '\\' + (a.kind === 'c' ? 'cos' : 'sin');
  const long = full + (ks.length === 1 && near(a.arg[ks[0]], 1) ? ' ' + SY.symTex(ks[0]) : '(' + linTex(a.arg) + ')');
  if (ks.every(k => near(a.arg[k], 1))) {
    const parts = ks.map(k => /^([A-Za-z_]*?)_?(\d+)$/.exec(k));
    let sub = null;
    if (parts.every(p => p) && parts.every(p => p[1] === parts[0][1]) && /^(q|theta|th|t|)$/.test(parts[0][1])) { const ds = parts.map(p => p[2]); sub = ds.every(d => d.length === 1) ? ds.join('') : ds.join(','); }
    else if (ks.length === 1) sub = SY.symTex(ks[0]);
    if (sub != null) { const t = fn + '_{' + sub + '}'; if (LEG && !LEG.has(t) && (ks.length > 1 || parts[0])) LEG.set(t, long); return t; }
  }
  return long;
}
const KORD = k => (k[0] === 'v' ? '0' : k[0] === 'o' ? '1' : '2') + k;
function monoTex(m, c, first) {
  const at = m.slice().sort((a, b) => KORD(a[0]) < KORD(b[0]) ? -1 : 1).map(([k, e]) => { const t = atomTex(k); return e === 1 ? t : (/^[^\s()+\-,]+$/.test(t) ? t + '^{' + e + '}' : '\\left(' + t + '\\right)^{' + e + '}'); }).join('\\,');
  const sgn = c < 0 ? '-' : (first ? '' : '+');
  if (!at) return sgn + niceTex(c);
  return sgn + (near(Math.abs(c), 1) ? '' : niceTex(c) + (/^[0-9]/.test(at) ? '\\cdot ' : '\\,')) + at;
}
const sortTerms = p => [...p.values()].sort((a, b) => { const d = mcmp(b.m, a.m); return d || (mkey(a.m) < mkey(b.m) ? -1 : 1); });
SY.polyTex = p => { if (!p.size) return '0'; return sortTerms(p).map((t, i) => monoTex(t.m, t.c, i === 0)).join(' '); };
SY.collectTex = (p, x) => {
  const xs = vAtom(x); const by = new Map();
  for (const t of p.values()) { const e = (t.m.find(a => a[0] === xs) || [0, 0])[1]; if (!by.has(e)) by.set(e, new Map()); P.addTo(by.get(e), t.m.filter(a => a[0] !== xs), t.c); }
  const es = [...by.keys()].sort((a, b) => b - a); if (!es.length) return '0';
  const xt = SY.symTex(x);
  return es.map((e, i) => {
    const q = by.get(e), xp = e === 0 ? '' : e === 1 ? xt : xt + '^{' + e + '}';
    if (q.size === 1) { const t = [...q.values()][0]; if (!t.m.length) { const sg = t.c < 0 ? '-' : (i ? '+' : ''); return sg + (near(Math.abs(t.c), 1) && xp ? '' : niceTex(t.c)) + xp; } return monoTex(t.m, t.c, i === 0) + (xp ? '\\,' + xp : ''); }
    return (i ? '+' : '') + '\\left(' + SY.polyTex(q) + '\\right)' + (xp ? xp : '');
  }).join(' ');
};
SY.ratTex = (r, opt) => {
  opt = opt || {}; if (!r.k) return '0';
  let n = R.num(r), d = R.den(r); const x = opt.collect;
  const pt = p => x && P.atoms(p).has(vAtom(x)) ? SY.collectTex(p, x) : SY.polyTex(p);
  const dc = P.isConst(d);
  if (dc != null) return pt(P.scale(n, 1 / dc));
  const lt = x ? (R.coeffs(d, x)[0]) : null; const ltc = lt && R.isConst(lt);
  if ((ltc != null && ltc < 0) || (ltc == null && P.lt(d).c < 0)) { n = P.scale(n, -1); d = P.scale(d, -1); }
  if (opt.monic && x) { const c0 = R.isConst(R.coeffs(d, x)[0]); if (c0 && c0 !== 1) { n = P.scale(n, 1 / c0); d = P.scale(d, 1 / c0); } }
  { const cs = [...n.values()].map(t => Math.abs(t.c)); const cmin = Math.min(...cs), lam = 1 / cmin;
    if (cmin < 1 && Math.abs(lam - Math.round(lam)) < 1e-9 && lam <= 1000 && cs.every(c => Math.abs(c * lam - Math.round(c * lam)) < 1e-9) && (d.size === 1 || [...d.values()].every(t => Math.abs(t.c * lam - Math.round(t.c * lam)) < 1e-9))) { n = P.scale(n, Math.round(lam)); d = P.scale(d, Math.round(lam)); } }
  const nt = pt(n);
  if (opt.inline) return '(' + nt + ')/(' + pt(d) + ')';
  return (nt[0] === '-' && n.size === 1 ? '-\\frac{' + nt.slice(1) : '\\frac{' + nt) + '}{' + pt(d) + '}';
};
SY.tex = (v, opt) => {
  if (v == null) return '?';
  if (Array.isArray(v)) return '\\begin{bmatrix}' + v.map(row => row.map(x => SY.tex(x, opt)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
  return SY.ratTex(v, opt);
};

/* ---------- parser ---------- */
function normSrc(s) {
  s = String(s).replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/²/g, '^2').replace(/³/g, '^3').replace(/°/g, '');
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, c => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)));
  return s.replace(/[\u0370-\u03ff]/g, c => UNI[c] || c);
}
function tokenize(src) {
  const s = normSrc(src), toks = []; let i = 0;
  while (i < s.length) {
    let sp = false; while (i < s.length && /[ \t\r]/.test(s[i])) { i++; sp = true; }
    if (i >= s.length) break;
    const ch = s[i];
    let m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/.exec(s.slice(i));
    if (m && !/^[eE]/.test(ch)) { toks.push({ t: 'num', v: parseFloat(m[1]), sp }); i += m[1].length; continue; }
    m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
    if (m) { toks.push({ t: 'id', v: m[0], sp }); i += m[0].length; continue; }
    if ('+-*/^()[],;\'?\n='.includes(ch)) { toks.push({ t: 'op', v: ch === '\n' ? ';' : ch, sp }); i++; continue; }
    throw new Error('cannot read "' + ch + '"');
  }
  return toks;
}
function parse(src) {
  const T = tokenize(src); let i = 0; const br = [false];
  const peek = () => T[i], isOp = v => T[i] && T[i].t === 'op' && T[i].v === v;
  const startsOperand = t => t && (t.t === 'num' || t.t === 'id' || (t.t === 'op' && (t.v === '(' || t.v === '[' || t.v === '?')));
  const inBr = () => br[br.length - 1];
  function add() {
    let a = mul();
    while (isOp('+') || isOp('-')) {
      if (inBr() && T[i].sp && T[i + 1] && !T[i + 1].sp) break; // "[a -b]" = two elements
      const op = T[i++].v; const b = mul(); a = { t: 'bin', op, a, b };
    }
    return a;
  }
  function mul() {
    let a = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) { const op = T[i++].v; a = { t: 'bin', op, a, b: unary() }; continue; }
      if (startsOperand(peek()) && !(inBr() && peek().sp)) { a = { t: 'bin', op: '*', a, b: unary(true) }; continue; }
      break;
    }
    return a;
  }
  function unary(noSign) { if (!noSign && (isOp('-') || isOp('+'))) { const op = T[i++].v; const a = unary(); return op === '-' ? { t: 'neg', a } : a; } return pow(); }
  function pow() { const a = post(); if (isOp('^')) { i++; return { t: 'bin', op: '^', a, b: unary() }; } return a; }
  function post() { let a = prim(); while (isOp('\'')) { i++; a = { t: 'tr', a }; } return a; }
  function prim() {
    const t = T[i++]; if (!t) throw new Error('unexpected end of expression');
    if (t.t === 'num') return { t: 'num', v: t.v };
    if (t.t === 'id') {
      if (isOp('(') && !(inBr() && T[i].sp)) { i++; br.push(false); const args = []; if (!isOp(')')) { args.push(add()); while (isOp(',')) { i++; args.push(add()); } } if (!isOp(')')) throw new Error('missing ")"'); i++; br.pop(); return { t: 'call', name: t.v, args }; }
      return { t: 'id', name: t.v };
    }
    if (t.v === '?') return { t: 'unk' };
    if (t.v === '(') { br.push(false); const a = add(); if (!isOp(')')) throw new Error('missing ")"'); i++; br.pop(); return a; }
    if (t.v === '[') {
      br.push(true); const rows = [[]];
      while (!isOp(']')) {
        if (!T[i]) throw new Error('missing "]"');
        if (isOp(',')) { i++; continue; }
        if (isOp(';')) { i++; rows.push([]); continue; }
        rows[rows.length - 1].push(add());
      }
      i++; br.pop(); const rr = rows.filter(r => r.length); return { t: 'mat', rows: rr };
    }
    throw new Error('unexpected "' + t.v + '"');
  }
  const a = add(); if (i < T.length) throw new Error('unexpected "' + T[i].v + '"');
  return a;
}
SY.parse = parse;

/* ---------- matrices ---------- */
const isM = v => Array.isArray(v);
const M = {};
M.map = (A, f) => A.map((r, i) => r.map((x, j) => f(x, i, j)));
M.mul = (A, B) => { if (A[0].length !== B.length) throw new Error('matrix sizes do not match for a product (' + A.length + '×' + A[0].length + ' · ' + B.length + '×' + B[0].length + ')'); return A.map(r => B[0].map((_, j) => R.simplify(r.reduce((s, x, k) => R.add(s, R.mul(x, B[k][j])), ZERO())))); };
M.add = (A, B, sg) => { if (A.length !== B.length || A[0].length !== B[0].length) throw new Error('matrix sizes differ'); return M.map(A, (x, i, j) => R.simplify(sg < 0 ? R.sub(x, B[i][j]) : R.add(x, B[i][j]))); };
M.T = A => A[0].map((_, j) => A.map(r => r[j]));
M.eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => R.const(i === j ? 1 : 0)));
M.det = A => { const n = A.length; if (n !== A[0].length) throw new Error('det needs a square matrix'); if (n === 1) return A[0][0]; let s = ZERO(); for (let j = 0; j < n; j++) { if (!A[0][j].k) continue; const minor = A.slice(1).map(r => r.filter((_, k) => k !== j)); s = R.add(s, R.mul(R.const(j % 2 ? -1 : 1), R.mul(A[0][j], M.det(minor)))); } return R.simplify(s); };
M.inv = A => { const n = A.length; const d = M.det(A); if (!d.k) throw new Error('matrix is singular (det = 0)'); if (n === 1) return [[R.inv(d)]]; return A.map((_, i) => A.map((__, j) => { const minor = A.filter((_, r) => r !== j).map(r => r.filter((_, c) => c !== i)); return R.simplify(R.div(R.mul(R.const((i + j) % 2 ? -1 : 1), M.det(minor)), d)); })); };
/* homogeneous transform [R p; 0 0 0 1] → inverse [Rᵀ −Rᵀp; 0 0 0 1] (cleaner than cofactors) */
M.isH = A => { if (!(A.length === 4 && A[0].length === 4 && [0, 0, 0, 1].every((c, j) => R.isConst(A[3][j]) === c))) return false; try { const Rm = A.slice(0, 3).map(r => r.slice(0, 3)), I = M.mul(M.T(Rm), Rm); return I.every((r, i) => r.every((x, j) => { const c = R.isConst(R.simplify(x)); return c != null && Math.abs(c - (i === j ? 1 : 0)) < 1e-9; })); } catch (e) { return false; } };
M.invH = A => { const Rt = M.T(A.slice(0, 3).map(r => r.slice(0, 3))), p = A.slice(0, 3).map(r => [r[3]]); const q = M.mul(Rt, p); return M.H(Rt, q.map(r => R.simplify(R.neg(r[0])))); };
M.col = v => v.map(x => [x]);
M.flat = A => A.length === 1 ? A[0] : A.map(r => { if (r.length !== 1) throw new Error('expected a vector'); return r[0]; });
M.cross = (a, b) => { a = M.flat(a); b = M.flat(b); return M.col([R.sub(R.mul(a[1], b[2]), R.mul(a[2], b[1])), R.sub(R.mul(a[2], b[0]), R.mul(a[0], b[2])), R.sub(R.mul(a[0], b[1]), R.mul(a[1], b[0]))].map(R.simplify)); };
M.simplify = A => M.map(A, R.simplify);
const rot = (ax, t) => { const c = trig('c', t), s = trig('s', t), O = R.const(0), I = R.const(1), ns = R.neg(s);
  return ax === 'x' ? [[I, O, O], [O, c, ns], [O, s, c]] : ax === 'y' ? [[c, O, s], [O, I, O], [ns, O, c]] : [[c, ns, O], [s, c, O], [O, O, I]]; };
M.H = (Rm, p) => Rm.map((r, i) => r.concat([p ? p[i] : R.const(0)])).concat([[0, 0, 0, 1].map(R.const)]);
M.dh = (th, d, a, al) => { const ct = trig('c', th), st = trig('s', th), ca = trig('c', al), sa = trig('s', al), O = R.const(0), I = R.const(1);
  return [[ct, R.neg(R.mul(st, ca)), R.mul(st, sa), R.mul(a, ct)], [st, R.mul(ct, ca), R.neg(R.mul(ct, sa)), R.mul(a, st)], [O, sa, ca, d], [O, O, O, I]].map(r => r.map(R.simplify)); };
M.rot = rot;
SY.M = M; SY.R = R; SY.P = P; SY.FN = FN; SY.trig = trig;

/* ---------- evaluator ---------- */
const scal = (v, what) => { if (isM(v)) { if (v.length === 1 && v[0].length === 1) return v[0][0]; throw new Error((what || 'this') + ' needs a number or expression, not a matrix'); } return v; };
const MFN = {
  rx: a => rot('x', a), ry: a => rot('y', a), rz: a => rot('z', a),
  rotx: a => M.H(rot('x', a)), roty: a => M.H(rot('y', a)), rotz: a => M.H(rot('z', a)),
  tx: a => M.H(M.eye(3), [a, R.const(0), R.const(0)]), ty: a => M.H(M.eye(3), [R.const(0), a, R.const(0)]), tz: a => M.H(M.eye(3), [R.const(0), R.const(0), a]),
  transx: a => MFN.tx(a), transy: a => MFN.ty(a), transz: a => MFN.tz(a),
  trans: (x, y, z) => M.H(M.eye(3), [x, y, z]),
  dh: (t, d, a, al) => M.dh(t, d, a, al)
};
const ANGLE_ARGS = { rx: [0], ry: [0], rz: [0], rotx: [0], roty: [0], rotz: [0], dh: [0, 3], sin: [0], cos: [0], tan: [0], sind: [0], cosd: [0], tand: [0] };
function ev(n, ctx) {
  switch (n.t) {
    case 'num': return R.const(n.v);
    case 'unk': return null;
    case 'id': {
      if (n.name === 'pi') return R.const(ctx.angle ? 180 : Math.PI);
      if (ctx.env && Object.prototype.hasOwnProperty.call(ctx.env, n.name)) return ctx.env[n.name];
      if (n.name === 'I3') return M.eye(3); if (n.name === 'I4') return M.eye(4);
      return R.sym(n.name);
    }
    case 'neg': { const a = ev(n.a, ctx); return isM(a) ? M.map(a, x => R.neg(x)) : R.neg(a); }
    case 'tr': { const a = ev(n.a, ctx); return isM(a) ? M.T(a) : a; }
    case 'mat': {
      const rows = n.rows.map(r => r.map(x => ev(x, ctx)));
      // allow block rows ([R p] with R 3×3 and p 3×1)
      const out = [];
      for (const r of rows) {
        const h = Math.max(...r.map(x => isM(x) ? x.length : 1));
        for (let k = 0; k < h; k++) out.push([].concat(...r.map(x => isM(x) ? x[k] : [x])));
      }
      if (out.some(r => r.length !== out[0].length)) throw new Error('matrix rows must have equal length');
      return out;
    }
    case 'call': {
      const name = n.name, lname = name.toLowerCase();
      if (ctx.env && isM(ctx.env[name])) { const A = ctx.env[name]; const ix = n.args.map(a => R.isConst(scal(ev(a, ctx)))); return ix.length === 1 ? M.flat(A)[ix[0] - 1] : A[ix[0] - 1][ix[1] - 1]; }
      const angIx = ANGLE_ARGS[lname] || [];
      const args = n.args.map((a, k) => ev(a, Object.assign({}, ctx, { angle: angIx.includes(k) || (ctx.angle && !MFN[lname]) })));
      const L = lname.replace(/d$/, '');
      if (['sin', 'cos', 'tan'].includes(L) && FN[L]) return FN[L](scal(args[0]));
      if (['asin', 'acos', 'atan', 'atan2'].includes(lname) || ['asin', 'acos', 'atan'].includes(L)) return FN[lname.replace(/d$/, '')](...args.map(a => scal(a)));
      if (FN[lname]) return FN[lname](...args.map(a => scal(a)));
      if (MFN[lname]) return MFN[lname](...args.map(a => scal(a)));
      switch (lname) {
        case 'transpose': case 't': return isM(args[0]) ? M.T(args[0]) : args[0];
        case 'inv': return isM(args[0]) ? (M.isH(args[0]) ? M.invH(args[0]) : M.inv(args[0])) : R.inv(args[0]);
        /* Matrix-scratchpad names (also usable here): R(H), p(H), col(T,k), x/y/zaxis(T), hom, skew, norm, unit, zeros, trace */
        case 'r': { const A = args[0]; if (!isM(A) || A.length < 3 || A[0].length < 3) throw new Error('R(H) needs a 3×3 or 4×4 matrix'); return A.slice(0, 3).map(r => r.slice(0, 3)); }
        case 'p': { const A = args[0]; if (!isM(A) || A[0].length < 4) throw new Error('p(H) needs a 4×4 matrix'); return A.slice(0, 3).map(r => [r[3]]); }
        case 'col': { const A = args[0]; if (args.length < 2) return M.col(M.flat(A)); const j = R.isConst(scal(args[1])) - 1; if (!(j >= 0 && j < A[0].length)) throw new Error('col(T, k): k must be 1…' + A[0].length); return A.slice(0, Math.min(3, A.length)).map(r => [r[j]]); }
        case 'xaxis': case 'yaxis': case 'zaxis': { const j = 'xyz'.indexOf(lname[0]); return args[0].slice(0, 3).map(r => [r[j]]); }
        case 'hom': return M.col(M.flat(args[0]).concat([R.const(1)]));
        case 'skew': { const [x, y, z] = M.flat(args[0]), O = R.const(0); return [[O, R.neg(z), y], [z, O, R.neg(x)], [R.neg(y), x, O]]; }
        case 'norm': { const a = isM(args[0]) ? M.flat(args[0]) : [args[0]]; return FN.sqrt(R.simplify(a.reduce((s, x) => R.add(s, R.mul(x, x)), ZERO()))); }
        case 'unit': case 'normalize': { const a = M.flat(args[0]); const nn = FN.sqrt(R.simplify(a.reduce((s, x) => R.add(s, R.mul(x, x)), ZERO()))); return M.col(a.map(x => R.simplify(R.div(x, nn)))); }
        case 'zeros': { const m = R.isConst(scal(args[0])), k = args[1] ? R.isConst(scal(args[1])) : m; return Array.from({ length: m }, () => Array.from({ length: k }, () => R.const(0))); }
        case 'trace': return R.simplify(args[0].reduce((s, r, i) => R.add(s, r[i]), ZERO()));
        case 'det': return M.det(args[0]);
        case 'cross': return M.cross(args[0], args[1]);
        case 'dot': { const a = M.flat(args[0]), b = M.flat(args[1]); return R.simplify(a.reduce((s, x, i) => R.add(s, R.mul(x, b[i])), ZERO())); }
        case 'eye': return M.eye(R.isConst(args[0]));
        case 'h': return M.H(args[0], args[1] ? M.flat(args[1]) : null);
        case 'rot': { const ax = n.args[0].name; return rot(ax, scal(args[1])); }
        case 'simplify': case 'expand': return isM(args[0]) ? M.simplify(args[0]) : R.simplify(args[0]);
        case 'diff': { const x = n.args[1].name; return isM(args[0]) ? M.map(args[0], e => R.diff(e, x)) : R.diff(args[0], x); }
        case 'jacobian': { const f = M.flat(isM(args[0]) ? args[0] : [[args[0]]]); const xs = n.args[1].t === 'mat' ? n.args[1].rows.flat().map(a => a.name) : [n.args[1].name]; return f.map(e => xs.map(x => R.diff(e, x))); }
        case 'subs': { let e = args[0]; for (let k = 1; k + 1 < args.length; k += 2) { const env = {}; env[n.args[k].name] = scal(args[k + 1]); e = isM(e) ? M.map(e, x => R.subs(x, env)) : R.subs(e, env); } return e; }
        case 'series': return args.reduce((x, y) => R.mul(scal(x), scal(y)));
        case 'parallel': return args.reduce((x, y) => R.add(scal(x), scal(y)));
        case 'feedback': { const Gv = scal(args[0]), Hv = args[1] ? scal(args[1]) : R.const(1); return R.simplify(R.div(Gv, R.add(R.const(1), R.mul(Gv, Hv)))); }
        case 'lim0': case 'dcgain': { const r = R.at0(scal(args[0]), 's'); if (r.inf) throw new Error('the limit is infinite'); return r.val; }
        case 'num': return R.fromPoly(R.num(scal(args[0])));
        case 'den': return R.fromPoly(R.den(scal(args[0])));
      }
      throw new Error('unknown function "' + name + '"');
    }
    case 'bin': {
      const a = ev(n.a, ctx), b = ev(n.b, ctx), op = n.op;
      if (op === '^') { const e = R.isConst(scal(b, 'an exponent')); if (e == null) throw new Error('only numeric powers are supported'); if (isM(a)) { if (e === -1) return M.inv(a); let r = M.eye(a.length); for (let k = 0; k < e; k++) r = M.mul(r, a); return r; } if (Number.isInteger(e)) return R.pow(a, e); if (Math.abs(e - 0.5) < 1e-12) return FN.sqrt(a); const c = R.isConst(a); if (c != null) return R.const(Math.pow(c, e)); throw new Error('non-integer power of an expression'); }
      if (op === '+' || op === '-') { if (isM(a) && isM(b)) return M.add(a, b, op === '-' ? -1 : 1); if (isM(a) || isM(b)) throw new Error('cannot add a matrix and a scalar'); return op === '-' ? R.sub(a, b) : R.add(a, b); }
      if (op === '*') { if (isM(a) && isM(b)) { if (a.length === 1 && a[0].length === 1) return M.map(b, x => R.mul(a[0][0], x)); if (b.length === 1 && b[0].length === 1) return M.map(a, x => R.mul(x, b[0][0])); return M.mul(a, b); } if (isM(a)) return M.map(a, x => R.simplify(R.mul(x, b))); if (isM(b)) return M.map(b, x => R.simplify(R.mul(a, x))); return R.mul(a, b); }
      if (op === '/') { if (isM(b)) { if (b.length === 1 && b[0].length === 1) return isM(a) ? M.map(a, x => R.div(x, b[0][0])) : R.div(a, b[0][0]); throw new Error('cannot divide by a matrix (use inv)'); } return isM(a) ? M.map(a, x => R.simplify(R.div(x, b))) : R.div(a, b); }
    }
  }
  throw new Error('cannot evaluate');
}
SY.ev = (src, env, opt) => { let v = ev(parse(src), Object.assign({ env: env || {} }, opt || {})); if (isM(v) && v.length === 1 && v[0].length === 1) v = v[0][0]; return isM(v) ? M.simplify(v) : (v == null ? null : R.simplify(v)); };
SY.angle = (src, env) => SY.ev(src, env, { angle: true });
SY.isM = isM;
/* does the source need symbols (i.e. is it not a plain number)? */
SY.hasLetters = (src, env) => { try { const v = SY.ev(src, env); if (v == null) return false; if (isM(v)) return v.some(r => r.some(x => x && R.isConst(x) == null)); return R.isConst(v) == null; } catch (e) { return false; } };
/* parse "a = 1, q1 = 30" into env of Rats; values with letters kept symbolic */
SY.parseVals = src => { const env = {}; String(src || '').split(/[\n;,]+(?![^(\[]*[)\]])/).map(s => s.trim()).filter(Boolean).forEach(l => { const m = /^([^=]+)=(.+)$/.exec(l); if (!m) throw new Error('expected "name = value" in "' + l + '"'); const nm = normSrc(m[1]).trim(); env[nm] = SY.ev(m[2], env); }); return env; };
SY.normName = s => normSrc(s).trim();
G.SY = SY;
})(typeof globalThis !== 'undefined' ? globalThis : this);
