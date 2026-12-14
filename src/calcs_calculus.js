/* Derivative & integral calculator: a small expression-tree CAS (global CA) with steps.
   Radians throughout. Depends on RB, UI, SY (for symbol LaTeX), CALCS. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, SY = G.SY, CALCS = G.CALCS;
const CA = {};

/* ---------------- numbers (exact rationals, float fallback) ---------------- */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const isI = x => Number.isSafeInteger(x);
function num(p, q) {
  if (q === undefined) q = 1;
  if (!isI(p) || !isI(q)) { const v = p / q; if (isI(v)) return { t: 'n', p: v, q: 1 }; return { t: 'n', p: v, q: 1, fl: true }; }
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1; return { t: 'n', p: p / g, q: q / g };
}
function fromFloat(v) {
  if (isI(v)) return num(v, 1);
  for (let k = 1; k <= 1e6; k *= 10) { const p = v * k; if (Math.abs(p - Math.round(p)) < 1e-9 * Math.max(1, Math.abs(p)) && Math.abs(p) < 1e12) return num(Math.round(p), k); }
  return { t: 'n', p: v, q: 1, fl: true };
}
const nv = n => n.p / n.q;
const isN = e => e.t === 'n';
const isZ = e => isN(e) && e.p === 0;
const isOne = e => isN(e) && e.p === 1 && e.q === 1;
const nInt = e => isN(e) && !e.fl && e.q === 1;
function nadd(a, b) { if (a.fl || b.fl) return fromFloatF(nv(a) + nv(b)); return num(a.p * b.q + b.p * a.q, a.q * b.q); }
function nmul(a, b) { if (a.fl || b.fl) return fromFloatF(nv(a) * nv(b)); return num(a.p * b.p, a.q * b.q); }
const fromFloatF = v => isI(v) ? num(v, 1) : { t: 'n', p: v, q: 1, fl: true };
function npow(a, k) { // k integer
  if (k === 0) return num(1);
  if (a.fl || Math.abs(k) > 64) return fromFloatF(Math.pow(nv(a), k));
  let p = Math.pow(a.p, Math.abs(k)), q = Math.pow(a.q, Math.abs(k));
  if (!isI(p) || !isI(q)) return fromFloatF(Math.pow(nv(a), k));
  if (k < 0) { if (p === 0) throw new Error('division by zero'); [p, q] = [q, p]; }
  return num(p, q);
}
const ZERO = num(0), ONE = num(1), MONE = num(-1), HALF = num(1, 2);

/* ---------------- nodes ---------------- */
const sym = name => ({ t: 's', name });
function key(e) {
  if (e._k) return e._k;
  let k;
  if (e.t === 'n') k = e.fl ? 'f' + e.p : 'n' + e.p + '/' + e.q;
  else if (e.t === 's') k = 's:' + e.name;
  else if (e.t === '+' || e.t === '*') k = e.t + '(' + e.a.map(key).join(',') + ')';
  else if (e.t === '^') k = '^(' + key(e.b) + ',' + key(e.e) + ')';
  else k = 'f:' + e.f + '(' + e.a.map(key).join(',') + ')';
  Object.defineProperty(e, '_k', { value: k, enumerable: false });
  return k;
}
const same = (a, b) => key(a) === key(b);
/* order used inside sums/products: numbers, symbols, powers, functions */
const rank = e => e.t === 'n' ? 0 : e.t === 's' ? 1 : e.t === '^' ? (e.b.t === 's' ? 1 : 3) : e.t === 'f' ? 4 : e.t === '*' ? 2 : 5;
const baseKey = e => e.t === '^' ? key(e.b) : key(e);
function cmpF(a, b) { const r = rank(a) - rank(b); if (r) return r; const ka = baseKey(a), kb = baseKey(b); return ka < kb ? -1 : ka > kb ? 1 : (key(a) < key(b) ? -1 : 1); }

/* ---------------- constructors that simplify ---------------- */
function splitCoef(e) { // e = c * rest
  if (isN(e)) return [e, ONE];
  if (e.t === '*' && isN(e.a[0])) return [e.a[0], e.a.length === 2 ? e.a[1] : { t: '*', a: e.a.slice(1) }];
  return [ONE, e];
}
function add(list) {
  const terms = [];
  const push = x => { if (x.t === '+') x.a.forEach(push); else terms.push(x); };
  list.forEach(push);
  let c = ZERO; const m = new Map();
  for (const t of terms) {
    if (isN(t)) { c = nadd(c, t); continue; }
    const [k, r] = splitCoef(t); const kk = key(r);
    if (m.has(kk)) m.get(kk).c = nadd(m.get(kk).c, k); else m.set(kk, { c: k, r });
  }
  for (const [kk, v] of m) if (isZ(v.c) || (v.c.fl && Math.abs(v.c.p) < 1e-13)) m.delete(kk);
  // sin^2 u + cos^2 u = 1 (same coefficient, same other factors)
  let changed = true, guard = 0;
  while (changed && guard++ < 50) {
    changed = false;
    for (const [kk, v] of m) {
      const tf = factorsOf(v.r); const i = tf.findIndex(f => f.t === '^' && f.b.t === 'f' && f.b.f === 'sin' && nInt(f.e) && f.e.p === 2);
      if (i < 0) continue;
      const other = tf.slice(); other[i] = pw(fn('cos', [tf[i].b.a[0]]), num(2));
      const ok = key(mul(other)); const w = m.get(ok);
      if (!w || key(w.c) !== key(v.c)) continue;
      const rest = mul(tf.filter((_, j) => j !== i)); m.delete(kk); m.delete(ok);
      const ins = mul([v.c, rest]);
      if (isN(ins)) c = nadd(c, ins); else { const [k2, r2] = splitCoef(ins); const k3 = key(r2); if (m.has(k3)) m.get(k3).c = nadd(m.get(k3).c, k2); else m.set(k3, { c: k2, r: r2 }); if (isZ(m.get(k3).c)) m.delete(k3); }
      changed = true; break;
    }
  }
  // sum-angle: cos a cos b -/+ sin a sin b = cos(a +/- b), sin a cos b +/- cos a sin b = sin(a +/- b)
  changed = true; guard = 0;
  while (changed && guard++ < 50) {
    changed = false;
    outer: for (const [kk, v] of m) {
      const tf = factorsOf(v.r);
      const trig = tf.map((f, i) => [f, i]).filter(([f]) => f.t === 'f' && (f.f === 'sin' || f.f === 'cos'));
      for (let x = 0; x < trig.length; x++) for (let y = 0; y < trig.length; y++) {
        if (x === y) continue;
        const [A, ia] = trig[x], [B, ib] = trig[y];
        if (A.f === 'sin' && B.f === 'sin') continue;
        if (A.f === 'cos' && B.f === 'cos' && x > y) continue;
        if (A.f === 'cos' && B.f === 'sin') continue; // handled with A = sin
        const rest = tf.filter((_, j) => j !== ia && j !== ib);
        const a = A.a[0], b = B.a[0];
        const partner = A.f === 'cos' ? [fn('sin', [a]), fn('sin', [b])] : [fn('cos', [a]), fn('sin', [b])];
        const pk = key(mul(rest.concat(partner))); const w = m.get(pk); if (!w || pk === kk) continue;
        const ratio = nv(w.c) / nv(v.c); if (Math.abs(Math.abs(ratio) - 1) > 1e-12) continue;
        let kind, arg;
        if (A.f === 'cos') { kind = 'cos'; arg = ratio < 0 ? add([a, b]) : sub(a, b); }
        else { kind = 'sin'; arg = ratio > 0 ? add([a, b]) : sub(a, b); }
        m.delete(kk); m.delete(pk);
        const ins = mul([v.c, fn(kind, [arg])].concat(rest));
        if (isN(ins)) c = nadd(c, ins); else { const [k2, r2] = splitCoef(ins); const k3 = key(r2); if (m.has(k3)) m.get(k3).c = nadd(m.get(k3).c, k2); else m.set(k3, { c: k2, r: r2 }); if (isZ(m.get(k3).c)) m.delete(k3); }
        changed = true; break outer;
      }
    }
  }
  const out = [];
  for (const v of m.values()) out.push(isOne(v.c) ? v.r : mul([v.c, v.r]));
  out.sort((a, b) => key(splitCoef(a)[1]) < key(splitCoef(b)[1]) ? -1 : 1);
  if (!isZ(c)) out.push(c);
  if (!out.length) return ZERO;
  if (out.length === 1) return out[0];
  return { t: '+', a: out };
}
const factorsOf = e => e.t === '*' ? e.a.slice() : isOne(e) ? [] : [e];
function mul(list) {
  const fs = [];
  const push = x => { if (x.t === '*') x.a.forEach(push); else fs.push(x); };
  list.forEach(push);
  let c = ONE; const m = new Map();
  for (const f of fs) {
    if (isN(f)) { c = nmul(c, f); continue; }
    const b = f.t === '^' ? f.b : f, e = f.t === '^' ? f.e : ONE; const kb = key(b);
    if (m.has(kb)) m.get(kb).e.push(e); else m.set(kb, { b, e: [e] });
  }
  if (isZ(c)) return ZERO;
  const out = [];
  for (const v of m.values()) {
    const p = pw(v.b, v.e.length === 1 ? v.e[0] : add(v.e));
    if (isN(p)) c = nmul(c, p); else if (p.t === '*') p.a.forEach(x => isN(x) ? (c = nmul(c, x)) : out.push(x)); else out.push(p);
  }
  if (isZ(c)) return ZERO;
  // merge factors that became equal after powering
  out.sort(cmpF);
  if (!out.length) return c;
  if (isOne(c) && out.length === 1) return out[0];
  return { t: '*', a: isOne(c) ? out : [c].concat(out) };
}
function nroot(v, q) { // exact q-th root of a non-negative integer or null
  const r = Math.round(Math.pow(v, 1 / q)); for (const s of [r - 1, r, r + 1]) if (s >= 0 && Math.pow(s, q) === v) return s; return null;
}
function pw(b, e) {
  if (isZ(e)) return ONE;
  if (isOne(e)) return b;
  if (isOne(b)) return ONE;
  if (isZ(b)) { if (isN(e) && nv(e) < 0) throw new Error('division by zero'); return ZERO; }
  if (isN(b) && isN(e)) {
    if (nInt(e)) return npow(b, e.p);
    if (b.fl || e.fl) { const v = Math.pow(nv(b), nv(e)); if (isFinite(v)) return fromFloatF(v); }
    else if (b.p > 0) { // rational exponent p/q: exact if perfect power
      const rn = nroot(b.p, e.q), rd = nroot(b.q, e.q);
      if (rn != null && rd != null) return npow(num(rn, rd), e.p);
      if (e.p > e.q || e.p < 0) { // split off integer part: 2^(3/2) = 2 * 2^(1/2)
        const ip = Math.floor(e.p / e.q), fr = num(e.p - ip * e.q, e.q);
        return { t: '*', a: [npow(b, ip), { t: '^', b, e: fr }] };
      }
    }
    return { t: '^', b, e };
  }
  if (b.t === 's' && b.name === 'e') return fn('exp', [e]);
  if (b.t === '^' && nInt(e)) return pw(b.b, mul([b.e, e]));
  if (b.t === '^' && isN(b.e) && isN(e) && b.e.q === 1 && b.e.p % 2 === 1) return pw(b.b, mul([b.e, e])); // (x^3)^(1/3)
  if (b.t === '*' && nInt(e)) return mul(b.a.map(x => pw(x, e)));
  if (b.t === '*' && isN(e) && isN(b.a[0]) && nv(b.a[0]) > 0) return mul([pw(b.a[0], e), pw(mul(b.a.slice(1)), e)]);
  if (b.t === 'f' && b.f === 'exp') return fn('exp', [mul([b.a[0], e])]);
  return { t: '^', b, e };
}
const neg = x => mul([MONE, x]);
const sub = (a, b) => add([a, neg(b)]);
const div = (a, b) => mul([a, pw(b, MONE)]);
const PI = sym('pi');
function piMult(u) { // u = k*pi with rational k -> k, else null
  if (u.t === 's' && u.name === 'pi') return ONE;
  if (u.t === '*' && u.a.length === 2 && isN(u.a[0]) && !u.a[0].fl && u.a[1].t === 's' && u.a[1].name === 'pi') return u.a[0];
  if (isZ(u)) return ZERO;
  return null;
}
const SQ = n => pw(num(n), HALF);
function trigExact(f, k) { // f(k*pi)
  const t = nv(k) * 12; if (Math.abs(t - Math.round(t)) > 1e-9) return null;
  let d = ((Math.round(t) % 24) + 24) % 24; // in units of 15 deg
  const S = { 0: ZERO, 2: HALF, 3: div(SQ(2), num(2)), 4: div(SQ(3), num(2)), 6: ONE };
  const sinv = dd => { dd = ((dd % 24) + 24) % 24; let s = 1; if (dd >= 12) { s = -1; dd -= 12; } if (dd > 6) dd = 12 - dd; const v = S[dd]; return v == null ? null : (s < 0 ? neg(v) : v); };
  if (f === 'sin') return sinv(d);
  if (f === 'cos') return sinv(d + 6);
  if (f === 'tan') { const s = sinv(d), c = sinv(d + 6); if (!s || !c || isZ(c)) return null; return div(s, c); }
  return null;
}
function leadNeg(u) { const t = u.t === '+' ? u.a[0] : u; const [c] = splitCoef(t); return nv(c) < 0; }
function fn(f, a) {
  const u = a[0];
  if (f === 'sqrt') return pw(u, HALF);
  if (f === 'sec') return pw(fn('cos', a), MONE);
  if (f === 'csc') return pw(fn('sin', a), MONE);
  if (f === 'cot') return div(fn('cos', a), fn('sin', a));
  if (f === 'log10') return div(fn('ln', a), fn('ln', [num(10)]));
  if (f === 'log' && a.length === 2) return div(fn('ln', [a[0]]), fn('ln', [a[1]]));
  if (f === 'log') f = 'ln';
  if (f === 'arcsin') f = 'asin'; if (f === 'arccos') f = 'acos'; if (f === 'arctan') f = 'atan';
  if (f === 'sin' || f === 'cos' || f === 'tan') {
    const k = piMult(u); if (k) { const v = trigExact(f, k); if (v) return v; }
    if (isN(u) && isZ(u)) return f === 'cos' ? ONE : ZERO;
    if (leadNeg(u)) { const r = fn(f, [neg(u)]); return f === 'cos' ? r : neg(r); }
  }
  if (f === 'sinh' || f === 'tanh' || f === 'asin' || f === 'atan') { if (isZ(u)) return ZERO; if (leadNeg(u)) return neg(fn(f, [neg(u)])); }
  if (f === 'cosh') { if (isZ(u)) return ONE; if (leadNeg(u)) return fn(f, [neg(u)]); }
  if (f === 'exp') { if (isZ(u)) return ONE; if (u.t === 'f' && u.f === 'ln') return u.a[0]; }
  if (f === 'ln') {
    if (isOne(u)) return ZERO; if (u.t === 's' && u.name === 'e') return ONE; if (u.t === 'f' && u.f === 'exp') return u.a[0];
    if (isN(u) && nv(u) <= 0) throw new Error('ln of a non-positive number');
  }
  if (f === 'abs') { if (isN(u)) return isN(u) && nv(u) < 0 ? neg(u) : u; if (u.t === 'f' && (u.f === 'abs' || u.f === 'exp')) return u; if (u.t === '^' && nInt(u.e) && u.e.p % 2 === 0) return u; }
  if (f === 'acos' && isOne(u)) return ZERO;
  if (f === 'sign' && isN(u)) return num(Math.sign(nv(u)));
  if (f === 'atan2' && isZ(a[0]) && isN(a[1]) && nv(a[1]) > 0) return ZERO;
  if (a.every(isN) && a.some(x => x.fl)) { const v = evalN({ t: 'f', f, a }, {}); if (isFinite(v)) return fromFloatF(v); }
  return { t: 'f', f, a };
}
const FUNCS = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'exp', 'ln', 'log', 'log10', 'sqrt', 'abs', 'asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'atan2', 'sign'];

/* rebuild bottom-up with the simplifying constructors */
function rebuild(e) {
  if (e.t === 'n' || e.t === 's') return e;
  if (e.t === '+') return add(e.a.map(rebuild));
  if (e.t === '*') return mul(e.a.map(rebuild));
  if (e.t === '^') return pw(rebuild(e.b), rebuild(e.e));
  return fn(e.f, e.a.map(rebuild));
}
function mapTree(e, g) { // g(node) -> replacement or undefined, applied top-down
  const r = g(e); if (r !== undefined) return r;
  if (e.t === 'n' || e.t === 's') return e;
  if (e.t === '+') return add(e.a.map(x => mapTree(x, g)));
  if (e.t === '*') return mul(e.a.map(x => mapTree(x, g)));
  if (e.t === '^') return pw(mapTree(e.b, g), mapTree(e.e, g));
  return fn(e.f, e.a.map(x => mapTree(x, g)));
}
const subs = (e, map) => mapTree(e, x => x.t === 's' && map.has(x.name) ? map.get(x.name) : undefined);
const replace = (e, target, by) => { const k = key(target); return mapTree(e, x => key(x) === k ? by : undefined); };
function freeSyms(e, out) {
  out = out || new Set();
  if (e.t === 's') { if (e.name !== 'pi' && e.name !== 'e') out.add(e.name); }
  else if (e.t === '+' || e.t === '*' || e.t === 'f') e.a.forEach(x => freeSyms(x, out));
  else if (e.t === '^') { freeSyms(e.b, out); freeSyms(e.e, out); }
  return out;
}
function size(e) { if (e.t === 'n' || e.t === 's') return 1; if (e.t === '^') return 1 + size(e.b) + size(e.e); return 1 + e.a.reduce((s, x) => s + size(x), 0); }

/* expand products of sums and integer powers of sums */
function expand(e) {
  if (e.t === 'n' || e.t === 's') return e;
  if (e.t === '+') return add(e.a.map(expand));
  if (e.t === 'f') return fn(e.f, e.a.map(expand));
  if (e.t === '^') {
    const b = expand(e.b);
    if (b.t === '+' && nInt(e.e) && e.e.p > 1 && e.e.p <= 8) { let r = b; for (let i = 1; i < e.e.p; i++) r = distribute(r, b); return r; }
    return pw(b, e.e);
  }
  let r = ONE; for (const f of e.a) r = distribute(r, expand(f)); return r;
}
function distribute(a, b) {
  const A = a.t === '+' ? a.a : [a], B = b.t === '+' ? b.a : [b];
  if (A.length * B.length > 600) return mul([a, b]);
  const out = []; for (const x of A) for (const y of B) out.push(mul([x, y])); return add(out);
}

/* ---------------- numeric evaluation (radians) ---------------- */
function evalN(e, env) {
  switch (e.t) {
    case 'n': return nv(e);
    case 's': if (e.name in env) return env[e.name]; if (e.name === 'pi') return Math.PI; if (e.name === 'e') return Math.E; return NaN;
    case '+': return e.a.reduce((s, x) => s + evalN(x, env), 0);
    case '*': return e.a.reduce((s, x) => s * evalN(x, env), 1);
    case '^': { const b = evalN(e.b, env), x = evalN(e.e, env); if (b < 0 && isN(e.e) && !e.e.fl && e.e.q % 2 === 1) { const r = Math.pow(-b, x); return e.e.p % 2 ? -r : r; } return Math.pow(b, x); }
  }
  const a = e.a.map(x => evalN(x, env)), u = a[0];
  switch (e.f) {
    case 'sin': return Math.sin(u); case 'cos': return Math.cos(u); case 'tan': return Math.tan(u);
    case 'exp': return Math.exp(u); case 'ln': return Math.log(u); case 'abs': return Math.abs(u); case 'sign': return Math.sign(u);
    case 'asin': return Math.asin(u); case 'acos': return Math.acos(u); case 'atan': return Math.atan(u);
    case 'sinh': return Math.sinh(u); case 'cosh': return Math.cosh(u); case 'tanh': return Math.tanh(u);
    case 'atan2': return Math.atan2(a[0], a[1]);
  }
  return NaN;
}

/* ---------------- parser ---------------- */
const UNI = { 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon', 'ζ': 'zeta', 'η': 'eta', 'θ': 'theta', 'ϑ': 'theta', 'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'ν': 'nu', 'ξ': 'xi', 'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'τ': 'tau', 'φ': 'phi', 'ϕ': 'phi', 'χ': 'chi', 'ψ': 'psi', 'ω': 'omega', 'Ω': 'Omega', 'Δ': 'Delta', 'Θ': 'Theta', 'Φ': 'Phi', 'Ψ': 'Psi' };
/* time-derivative names: q1 -> qd1 -> qdd1 (same convention as the symbolic calculator), theta -> thetadot */
const DOT = new Map(); // name -> {base, k}
function dotName(n) {
  const d = DOT.get(n); const base = d ? d.base : n, k = (d ? d.k : 0) + 1;
  const m = /^([A-Za-z]+?)(\d+)$/.exec(base);
  const nm = m ? m[1] + 'd'.repeat(k) + m[2] : base + (k === 1 ? 'dot' : k === 2 ? 'ddot' : 'd'.repeat(k) + 'ot');
  DOT.set(nm, { base, k }); return nm;
}
function normName(n) {
  n = n.replace(/[\u0370-\u03ff]/g, ch => UNI[ch] || ch);
  let m = /^([A-Za-z]+?)(\d+)(d{1,3})ot$/.exec(n); // q1dot, q1ddot
  if (m) { let x = m[1] + m[2]; for (let i = 0; i < m[3].length; i++) x = dotName(x); return x; }
  m = /^([A-Za-z]+?)(d{1,3})(\d+)$/.exec(n); // qd1, qdd1 (typed directly)
  if (m && /^(q|theta|th|x|y|z|phi|psi)$/.test(m[1])) { let x = m[1] + m[3]; for (let i = 0; i < m[2].length; i++) x = dotName(x); return x; }
  m = /^([A-Za-z]+?)(d{1,3})ot$/.exec(n); // thetadot
  if (m) { let x = m[1]; for (let i = 0; i < m[2].length; i++) x = dotName(x); return x; }
  return n;
}
function tokenize(s) {
  const out = []; let i = 0;
  s = s.replace(/\*\*/g, '^').replace(/[−–]/g, '-').replace(/·|×/g, '*').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt');
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    let m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)\s*(°|deg\b)?/.exec(s.slice(i));
    if (m) { out.push({ k: 'n', v: m[1], deg: !!m[2] }); i += m[0].length; continue; }
    m = /^[A-Za-z_\u0370-\u03ff][A-Za-z0-9_\u0370-\u03ff]*/.exec(s.slice(i));
    if (m) { out.push({ k: 'id', v: m[0] }); i += m[0].length; continue; }
    if ('+-*/^(),|[]'.includes(ch)) { out.push({ k: ch === '[' ? '(' : ch === ']' ? ')' : ch }); i++; continue; }
    if (ch === "'") { out.push({ k: "'" }); i++; continue; }
    throw new Error('unexpected "' + ch + '"');
  }
  return out;
}
function parse(src, defs) {
  const tk = tokenize(src); let p = 0;
  const peek = () => tk[p], eat = k => { if (!tk[p] || tk[p].k !== k) throw new Error('expected "' + k + '"' + (tk[p] ? ' near "' + (tk[p].v || tk[p].k) + '"' : ' at the end')); return tk[p++]; };
  const startsAtom = t => t && (t.k === 'n' || t.k === 'id' || t.k === '(');
  function expr() {
    let l; const t = peek();
    if (t && (t.k === '-' || t.k === '+')) { p++; const r = term(); l = t.k === '-' ? neg(r) : r; } else l = term();
    while (peek() && (peek().k === '+' || peek().k === '-')) { const o = tk[p++].k; const r = term(); l = add([l, o === '-' ? neg(r) : r]); }
    return l;
  }
  function term() {
    let l = unary();
    for (;;) {
      const t = peek();
      if (t && (t.k === '*' || t.k === '/')) { p++; const r = unary(); l = t.k === '*' ? mul([l, r]) : div(l, r); }
      else if (startsAtom(t)) l = mul([l, power()]); // implicit multiplication: 2x, 2 sin(x), (a)(b)
      else return l;
    }
  }
  function unary() { const t = peek(); if (t && t.k === '-') { p++; return neg(unary()); } if (t && t.k === '+') { p++; return unary(); } return power(); }
  function power() {
    const b = atom();
    if (peek() && peek().k === '^') { p++; const t = peek(); let e; if (t && t.k === '-') { p++; e = neg(power()); } else e = power(); return pw(b, e); }
    return b;
  }
  function args() { eat('('); const a = []; if (peek() && peek().k === ')') { p++; return a; } a.push(expr()); while (peek() && peek().k === ',') { p++; a.push(expr()); } eat(')'); return a; }
  function atom() {
    const t = tk[p++]; if (!t) throw new Error('expression ends too early');
    if (t.k === 'n') { const v = fromFloat(parseFloat(t.v)); return t.deg ? mul([v, PI, num(1, 180)]) : v; }
    if (t.k === '(') { const e = expr(); eat(')'); return e; }
    if (t.k === '|') { const e = expr(); eat('|'); return fn('abs', [e]); }
    if (t.k === 'id') {
      let name = t.v; const low = name.toLowerCase();
      if (peek() && peek().k === '(' && (FUNCS.includes(low) || low === 'diff' || low === 'int' || low === 'integrate' || low === 'subs')) {
        // sin^2(x) style is handled by power(); here plain calls
        const a = args();
        if (low === 'diff') { if (a.length < 2) throw new Error('diff(f, x) needs a variable'); const v = varName(a[1]); const n = a[2] ? nv(a[2]) : 1; let r = a[0]; for (let i = 0; i < n; i++) r = D(r, v, CTX); return r; }
        if (low === 'int' || low === 'integrate') {
          if (a.length < 2) throw new Error('int(f, x) needs a variable'); const v = varName(a[1]);
          const r = INT(a[0], v, CTX); if (!r) throw new Error('no closed-form antiderivative found for the inner int()');
          if (a.length >= 4) return sub(subs(r.r, new Map([[v, a[3]]])), subs(r.r, new Map([[v, a[2]]])));
          return r.r;
        }
        if (low === 'subs') { if (a.length < 3) throw new Error('subs(f, x, value)'); return subs(a[0], new Map([[varName(a[1]), a[2]]])); }
        if (a.length !== (low === 'atan2' || low === 'log' && a.length === 2 ? a.length : 1)) throw new Error(name + '() takes ' + (low === 'atan2' ? 2 : 1) + ' argument');
        if (low === 'atan2' && a.length !== 2) throw new Error('atan2(y, x) takes 2 arguments');
        return fn(low, a);
      }
      // sin^2(x)
      if (FUNCS.includes(low) && peek() && peek().k === '^') { p++; const e = power(); const a = args(); return pw(fn(low, a), e); }
      if (FUNCS.includes(low) && startsAtom(peek())) { const a = power(); return fn(low, [a]); } // sin x
      if (low === 'pi' || name === 'π') return PI;
      if (name === 'e') return sym('e');
      name = normName(name);
      if (defs && defs.has(name)) return defs.get(name);
      return sym(name);
    }
    throw new Error('unexpected "' + t.k + '"');
  }
  const e = expr(); if (p < tk.length) throw new Error('could not read "' + (tk[p].v || tk[p].k) + '"');
  return e;
}
function varName(e) { if (e.t !== 's') throw new Error('the variable must be a single name'); return e.name; }

/* ---------------- dependence and derivative ---------------- */
let CTX = { tv: new Set() };
function timeDep(name, ctx) { return ctx.tv.has(name) || DOT.has(name); }
function dep(e, x, ctx) {
  ctx = ctx || CTX;
  if (e.t === 'n') return false;
  if (e.t === 's') return e.name === x || (x === 't' && timeDep(e.name, ctx));
  if (e.t === '^') return dep(e.b, x, ctx) || dep(e.e, x, ctx);
  return e.a.some(y => dep(y, x, ctx));
}
function dFn(f, u, a) { // derivative of f wrt its (first) argument
  switch (f) {
    case 'sin': return fn('cos', [u]);
    case 'cos': return neg(fn('sin', [u]));
    case 'tan': return pw(fn('cos', [u]), num(-2));
    case 'exp': return fn('exp', [u]);
    case 'ln': return pw(u, MONE);
    case 'abs': return div(u, fn('abs', [u]));
    case 'sign': return ZERO;
    case 'asin': return pw(sub(ONE, pw(u, num(2))), num(-1, 2));
    case 'acos': return neg(pw(sub(ONE, pw(u, num(2))), num(-1, 2)));
    case 'atan': return pw(add([ONE, pw(u, num(2))]), MONE);
    case 'sinh': return fn('cosh', [u]);
    case 'cosh': return fn('sinh', [u]);
    case 'tanh': return pw(fn('cosh', [u]), num(-2));
  }
  throw new Error('no derivative rule for ' + f);
}
function D(e, x, ctx) {
  ctx = ctx || CTX;
  if (!dep(e, x, ctx)) return ZERO;
  switch (e.t) {
    case 's': return e.name === x ? ONE : sym(dotName(e.name));
    case '+': return add(e.a.map(y => D(y, x, ctx)));
    case '*': return add(e.a.map((f, i) => dep(f, x, ctx) ? mul(e.a.map((g, j) => i === j ? D(g, x, ctx) : g)) : ZERO));
    case '^': {
      const b = e.b, n = e.e;
      if (!dep(n, x, ctx)) return mul([n, pw(b, sub(n, ONE)), D(b, x, ctx)]);
      if (!dep(b, x, ctx)) return mul([e, fn('ln', [b]), D(n, x, ctx)]);
      return mul([e, add([mul([D(n, x, ctx), fn('ln', [b])]), mul([n, D(b, x, ctx), pw(b, MONE)])])]);
    }
    case 'f': {
      if (e.f === 'atan2') { const [y, X] = e.a; return div(sub(mul([X, D(y, x, ctx)]), mul([y, D(X, x, ctx)])), add([pw(X, num(2)), pw(y, num(2))])); }
      const u = e.a[0]; return mul([dFn(e.f, u), D(u, x, ctx)]);
    }
  }
  return ZERO;
}

/* ---------------- LaTeX printer ---------------- */
function symTex(n) {
  if (n === 'pi') return '\\pi';
  if (n === 'e') return 'e';
  const d = DOT.get(n);
  if (d) { const acc = ['', '\\dot', '\\ddot', '\\dddot'][d.k] || '\\dot'; const m = /^([A-Za-z]+?)(\d+)$/.exec(d.base); const bt = SY.symTex(m ? m[1] : d.base); return acc + '{' + bt + '}' + (m ? '_{' + m[2] + '}' : ''); }
  return SY.symTex(n);
}
function numTex(n) {
  if (n.fl) { const v = n.p; return String(+v.toPrecision(6)).replace(/e([+-]\d+)/, '\\cdot 10^{$1}'); }
  const a = Math.abs(n.p); return (n.p < 0 ? '-' : '') + (n.q === 1 ? String(a) : '\\frac{' + a + '}{' + n.q + '}');
}
const PREC = { '+': 1, '*': 2, '^': 4 };
const FTEX = { sin: '\\sin', cos: '\\cos', tan: '\\tan', ln: '\\ln', asin: '\\arcsin', acos: '\\arccos', atan: '\\arctan', sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', sign: '\\operatorname{sign}', atan2: '\\operatorname{atan2}' };
const par = s => '\\left(' + s + '\\right)';
function tex(e) {
  switch (e.t) {
    case 'n': return numTex(e);
    case 's': return symTex(e.name);
    case '+': {
      let s = '';
      e.a.slice().sort(sumOrder).forEach((t, i) => {
        const [c] = splitCoef(t);
        if (i && nv(c) < 0) s += ' - ' + tex(neg(t)); else s += (i ? ' + ' : '') + tex(t);
      });
      return s;
    }
    case '*': return mulTex(e);
    case '^': return powTex(e);
    case 'f': {
      if (e.f === 'exp') { const a = tex(e.a[0]); return a.length < 40 ? 'e^{' + a + '}' : '\\exp' + par(a); }
      if (e.f === 'abs') return '\\left|' + tex(e.a[0]) + '\\right|';
      return (FTEX[e.f] || '\\operatorname{' + e.f + '}') + par(e.a.map(tex).join(', '));
    }
  }
  return '?';
}
let MAINVAR = 'x';
function degIn(e, x) { // polynomial degree of a term in x (rough, for display order)
  if (e.t === 's') return e.name === x ? 1 : 0;
  if (e.t === '^') return e.b.t === 's' && e.b.name === x && isN(e.e) ? nv(e.e) : 0;
  if (e.t === '*') return e.a.reduce((s, f) => s + degIn(f, x), 0);
  return 0;
}
function sumOrder(a, b) {
  const na = isN(a), nb = isN(b); if (na !== nb) return na ? 1 : -1;
  const d = degIn(b, MAINVAR) - degIn(a, MAINVAR); if (d) return d;
  const ca = nv(splitCoef(a)[0]) < 0, cb = nv(splitCoef(b)[0]) < 0; if (ca !== cb) return ca ? 1 : -1;
  return 0;
}
function factorTex(f, inProduct) {
  if (f.t === '+') return par(tex(f));
  if (f.t === 'n' && (nv(f) < 0 || (!f.fl && f.q !== 1))) return inProduct ? par(tex(f)) : tex(f);
  if (inProduct && f.t === '*' && nv(splitCoef(f)[0]) < 0) return par(tex(f));
  return tex(f);
}
function mulTex(e) {
  let [c, r] = splitCoef(e);
  const fs = factorsOf(r); const top = [], bot = [];
  fs.forEach(f => { if (f.t === '^' && isN(f.e) && nv(f.e) < 0) bot.push(pw(f.b, neg(f.e))); else top.push(f); });
  let sign = ''; if (nv(c) < 0) { sign = '-'; c = c.fl ? { t: 'n', p: -c.p, q: 1, fl: true } : num(-c.p, c.q); }
  const cn = c.fl ? null : num(c.p, 1), cd = c.fl ? null : c.q;
  const juxt = list => list.map((f, i) => { const t = factorTex(f, true); return i && (isN(f) || /^\d/.test(t)) ? '\\cdot ' + t : t; }).join('\\,');
  if (bot.length || (cd && cd !== 1)) {
    const numer = []; if (c.fl) numer.push(c); else if (cn.p !== 1) numer.push(cn);
    const denom = []; if (cd && cd !== 1) denom.push(num(cd));
    const nt = numer.concat(top), dt = denom.concat(bot);
    const nts = nt.length ? (nt.length === 1 && nt[0].t === '+' ? tex(nt[0]) : juxt(nt)) : '1';
    const dts = dt.length === 1 && dt[0].t === '+' ? tex(dt[0]) : juxt(dt);
    return sign + '\\frac{' + nts + '}{' + dts + '}';
  }
  const list = (isOne(c) ? [] : [c]).concat(top);
  return sign + juxt(list);
}
function powTex(e) {
  const b = e.b, x = e.e;
  if (isN(x) && !x.fl && x.q === 2) {
    const r = '\\sqrt{' + tex(b) + '}'; if (x.p === 1) return r; if (x.p === -1) return '\\frac{1}{' + r + '}';
    if (x.p > 0) return (b.t === 's' || b.t === 'n' ? tex(b) + '^{' + (x.p - 1) / 2 + '}' : par(tex(b)) + '^{' + (x.p - 1) / 2 + '}') + r;
  }
  if (isN(x) && nv(x) < 0) return '\\frac{1}{' + tex(pw(b, neg(x))) + '}';
  const et = isN(x) && !x.fl && x.q !== 1 ? x.p + '/' + x.q : tex(x);
  if (b.t === 'f' && b.f !== 'exp' && b.f !== 'abs' && nInt(x) && x.p > 0) return (FTEX[b.f] || '\\operatorname{' + b.f + '}') + '^{' + et + '}' + par(b.a.map(tex).join(', '));
  const bt = b.t === 's' || (b.t === 'n' && nv(b) >= 0 && (b.fl || b.q === 1)) ? tex(b) : par(tex(b));
  return bt + '^{' + et + '}';
}
/* plain text (to copy into other calculators) */
function str(e) {
  const P = (s, need) => need ? '(' + s + ')' : s;
  switch (e.t) {
    case 'n': return e.fl ? String(+e.p.toPrecision(10)) : e.q === 1 ? String(e.p) : e.p + '/' + e.q;
    case 's': return e.name;
    case '+': return e.a.slice().sort(sumOrder).map((t, i) => { const s = str(t); return i ? (s[0] === '-' ? ' - ' + s.slice(1) : ' + ' + s) : s; }).join('');
    case '*': {
      const [c, r] = splitCoef(e); const top = [], bot = [];
      factorsOf(r).forEach(f => { if (f.t === '^' && isN(f.e) && nv(f.e) < 0) bot.push(pw(f.b, neg(f.e))); else top.push(f); });
      const cn = c.fl ? Math.abs(+c.p.toPrecision(10)) : Math.abs(c.p), cd = c.fl ? 1 : c.q;
      const nt = (cn !== 1 || !top.length ? [String(cn)] : []).concat(top.map(f => P(str(f), f.t === '+')));
      const dt = (cd !== 1 ? [String(cd)] : []).concat(bot.map(f => P(str(f), f.t === '+' || f.t === '*')));
      return (nv(c) < 0 ? '-' : '') + nt.join('*') + (dt.length ? '/' + (dt.length > 1 ? '(' + dt.join('*') + ')' : dt[0]) : '');
    }
    case '^': return P(str(e.b), e.b.t !== 's' && !(e.b.t === 'n' && e.b.q === 1 && e.b.p >= 0) && e.b.t !== 'f') + '^' + P(str(e.e), e.e.t !== 's' && !(e.e.t === 'n' && e.e.q === 1 && e.e.p >= 0));
    case 'f': return e.f + '(' + e.a.map(str).join(', ') + ')';
  }
}

/* choose the shortest of a few equivalent forms */
function nice(e) {
  const cands = [e]; try { const x = expand(e); if (size(x) < 400) cands.push(x); } catch (er) { /* keep */ }
  let best = e, bl = tex(e).length; for (const c of cands) { const l = tex(c).length; if (l < bl - 2) { best = c; bl = l; } } return best;
}

/* ---------------- derivative with steps ---------------- */
const eqr = (s, r) => s === tex(r) ? s : s + ' = ' + tex(r);
const dd = (x, ctx) => x === 't' && ctx.tv.size ? '\\frac{d}{dt}' : '\\frac{d}{d' + symTex(x) + '}';
function dSteps(e, x, ctx, st, lvl) {
  if (st.length > 40 || !dep(e, x, ctx)) return;
  const D_ = dd(x, ctx), L = s => D_ + '\\left[' + s + '\\right]';
  const r = D(e, x, ctx);
  if (e.t === 's') { if (e.name !== x) st.push({ lvl, rule: '\\(' + symTex(e.name) + '\\) is a function of time (chain rule)', tex: L(tex(e)) + ' = ' + tex(r) }); return; }
  if (e.t === '+') {
    st.push({ lvl, rule: 'Sum rule: differentiate term by term', tex: L(tex(e)) + ' = ' + e.a.slice().sort(sumOrder).filter(t => dep(t, x, ctx)).map(t => L(tex(t))).join(' + ') });
    e.a.slice().sort(sumOrder).forEach(t => dSteps(t, x, ctx, st, lvl + 1)); return;
  }
  if (e.t === '*') {
    const cst = e.a.filter(f => !dep(f, x, ctx)), vr = e.a.filter(f => dep(f, x, ctx));
    if (cst.length && vr.length) { const g = mul(vr); st.push({ lvl, rule: 'Constant factor ' + '\\(' + tex(mul(cst)) + '\\)' + ' stays in front', tex: L(tex(e)) + ' = ' + factorTex(mul(cst), true) + '\\cdot' + L(tex(g)) }); dSteps(g, x, ctx, st, lvl + 1); return; }
    const top = [], bot = []; vr.forEach(f => { if (f.t === '^' && isN(f.e) && nv(f.e) < 0) bot.push(pw(f.b, neg(f.e))); else top.push(f); });
    if (bot.length && top.length) {
      const u = mul(top), v = mul(bot), du = D(u, x, ctx), dv = D(v, x, ctx);
      st.push({ lvl, rule: 'Quotient rule: \\((u/v)\' = (u\'v - uv\')/v^2\\) with \\(u = ' + tex(u) + '\\), \\(v = ' + tex(v) + '\\)', tex: 'u\' = ' + tex(du) + ',\\quad v\' = ' + tex(dv) + '\\;\\Rightarrow\\; ' + L(tex(e)) + ' = \\frac{' + factorTex(du, true) + '\\,' + factorTex(v, true) + ' - ' + factorTex(u, true) + '\\,' + factorTex(dv, true) + '}{' + factorTex(v, true) + '^{2}} = ' + tex(r) });
      dSteps(u, x, ctx, st, lvl + 1); dSteps(v, x, ctx, st, lvl + 1); return;
    }
    const u = vr[0], v = mul(vr.slice(1));
    st.push({ lvl, rule: 'Product rule: \\((uv)\' = u\'v + uv\'\\) with \\(u = ' + tex(u) + '\\), \\(v = ' + tex(v) + '\\)', tex: L(tex(e)) + ' = ' + factorTex(D(u, x, ctx), true) + '\\,' + factorTex(v, true) + ' + ' + factorTex(u, true) + '\\,' + factorTex(D(v, x, ctx), true) + ' = ' + tex(r) });
    dSteps(u, x, ctx, st, lvl + 1); dSteps(v, x, ctx, st, lvl + 1); return;
  }
  if (e.t === '^') {
    const b = e.b, n = e.e;
    if (!dep(n, x, ctx)) {
      const inner = !(b.t === 's' && b.name === x);
      st.push({ lvl, rule: 'Power rule' + (inner ? ' + chain rule (inner \\(u = ' + tex(b) + '\\))' : '') + ': \\((u^n)\' = n\\,u^{n-1}u\'\\)', tex: L(tex(e)) + ' = ' + eqr(factorTex(n, true) + '\\,' + tex(pw(b, sub(n, ONE))) + (inner ? '\\cdot ' + L(tex(b)) : ''), r) });
      if (inner) dSteps(b, x, ctx, st, lvl + 1); return;
    }
    if (!dep(b, x, ctx)) { st.push({ lvl, rule: 'Exponential: \\((a^u)\' = a^u \\ln a\\; u\'\\)', tex: L(tex(e)) + ' = ' + tex(r) }); dSteps(n, x, ctx, st, lvl + 1); return; }
    st.push({ lvl, rule: 'Variable base and exponent: write \\(u^v = e^{v\\ln u}\\)', tex: L(tex(e)) + ' = ' + tex(r) }); return;
  }
  if (e.t === 'f') {
    if (e.f === 'atan2') { st.push({ lvl, rule: 'atan2 rule: \\(\\frac{d}{dt}\\operatorname{atan2}(y,x) = \\frac{x\\dot y - y\\dot x}{x^2+y^2}\\)', tex: L(tex(e)) + ' = ' + tex(r) }); return; }
    const u = e.a[0]; const inner = !(u.t === 's' && u.name === x);
    const outer = tex(dFn(e.f, u));
    st.push({ lvl, rule: (inner ? 'Chain rule: \\(f(u)\' = f\'(u)\\,u\'\\) with \\(u = ' + tex(u) + '\\)' : 'Table: derivative of \\(' + (FTEX[e.f] || e.f) + '\\)'), tex: L(tex(e)) + ' = ' + eqr(outer + (inner ? '\\cdot ' + L(tex(u)) : ''), r) });
    if (inner) dSteps(u, x, ctx, st, lvl + 1);
  }
}

/* ---------------- integration ---------------- */
function linA(u, x, ctx) { const a = D(u, x, ctx); return !isZ(a) && !dep(a, x, ctx) ? a : null; } // u = a x + b
function polyCoefs(e, x, ctx) { // e (expanded) as polynomial in x with coefficients free of x, or null
  const E = expand(e); const terms = E.t === '+' ? E.a : [E]; const c = [];
  for (const t of terms) {
    const fs = factorsOf(t); let deg = 0; const rest = [];
    for (const f of fs) {
      if (f.t === 's' && f.name === x) deg += 1;
      else if (f.t === '^' && f.b.t === 's' && f.b.name === x && nInt(f.e) && f.e.p > 0) deg += f.e.p;
      else if (dep(f, x, ctx)) return null; else rest.push(f);
    }
    if (isN(t)) { c[0] = add([c[0] || ZERO, t]); continue; }
    c[deg] = add([c[deg] || ZERO, mul(rest)]);
  }
  for (let i = 0; i < c.length; i++) if (!c[i]) c[i] = ZERO;
  while (c.length > 1 && isZ(c[c.length - 1])) c.pop();
  return c;
}
const polyFrom = (c, X) => add(c.map((k, i) => mul([k, pw(X, num(i))])));
function polyDiv(n, d) { // coefficient arrays (low->high), numeric leading coefficient of d
  const q = [], r = n.slice(); const dl = d.length - 1;
  for (let i = r.length - 1; i >= dl; i--) { const k = div(r[i], d[dl]); q[i - dl] = k; for (let j = 0; j <= dl; j++) r[i - dl + j] = sub(r[i - dl + j], mul([k, d[j]])); }
  for (let i = 0; i < q.length; i++) if (!q[i]) q[i] = ZERO;
  return { q, r: r.slice(0, dl) };
}
const lnAbs = u => fn('ln', [fn('abs', [u])]);
const intTex = (e, x) => '\\int ' + (e.t === '+' ? par(tex(e)) : tex(e)) + '\\,d' + symTex(x);

function INT(e, x, ctx, depth) {
  ctx = ctx || CTX; depth = depth || 0;
  if (depth > 7) return null;
  if (!depth) ctx.budget = 4000; if (--ctx.budget < 0) return null;
  const X = sym(x);
  const done = (r, rule, kids) => ({ r, st: [{ rule, tex: intTex(e, x) + ' = ' + tex(r) }].concat((kids || []).flatMap(k => k.st.map(s => Object.assign({}, s, { lvl: (s.lvl || 0) + 1 })))) });
  if (!dep(e, x, ctx)) return done(mul([e, X]), 'Constant: \\(\\int k\\,dx = kx\\)');
  // sum rule
  if (e.t === '+') {
    const parts = e.a.map(t => INT(t, x, ctx, depth + 1));
    if (parts.every(Boolean)) return done(add(parts.map(p => p.r)), 'Sum rule: integrate term by term', parts);
    const ex = expand(e); if (key(ex) !== key(e)) { const r = INT(ex, x, ctx, depth + 1); if (r) return done(r.r, 'Expand first', [r]); }
    return null;
  }
  // constant factor
  if (e.t === '*') {
    const cst = e.a.filter(f => !dep(f, x, ctx)), vr = e.a.filter(f => dep(f, x, ctx));
    if (cst.length && vr.length) { const g = mul(vr); const r = INT(g, x, ctx, depth); if (!r) return null; return done(mul([mul(cst), r.r]), 'Constant factor \\(' + tex(mul(cst)) + '\\) comes out', [r]); }
  }
  const t = table(e, x, ctx); if (t) return done(t.r, t.rule);
  // tan^2 = sec^2 - 1
  if (e.t === '^' && e.b.t === 'f' && e.b.f === 'tan' && nInt(e.e) && e.e.p === 2) { const r = INT(sub(pw(fn('cos', [e.b.a[0]]), num(-2)), ONE), x, ctx, depth + 1); if (r) return done(r.r, 'Identity \\(\\tan^2 u = 1/\\cos^2 u - 1\\)', [r]); }
  // products / powers of sin and cos of linear arguments -> sums
  const lt = trigLinearize(e, x, ctx); if (lt && key(lt) !== key(e)) { const r = INT(lt, x, ctx, depth + 1); if (r) return done(r.r, 'Trig identity (product-to-sum / power reduction): \\(' + tex(e) + ' = ' + tex(lt) + '\\)', [r]); }
  // rational functions with a linear or quadratic denominator
  const rf = rational(e, x, ctx, depth); if (rf) return done(rf.r, rf.rule, rf.kids);
  // substitution
  const us = usub(e, x, ctx, depth); if (us) return { r: us.r, st: [{ rule: us.rule, tex: us.tex }].concat(us.kid.st.map(s => Object.assign({}, s, { lvl: (s.lvl || 0) + 1 }))) };
  // by parts
  const bp = parts(e, x, ctx, depth); if (bp) return done(bp.r, bp.rule, bp.kids);
  // expand as a last resort
  const ex = expand(e); if (key(ex) !== key(e)) { const r = INT(ex, x, ctx, depth + 1); if (r) return done(r.r, 'Expand first', [r]); }
  return null;
}
function table(e, x, ctx) {
  const X = sym(x);
  // u^n with u linear
  const asPow = e.t === '^' ? [e.b, e.e] : [e, ONE];
  {
    const [u, n] = asPow; const a = linA(u, x, ctx);
    if (a && !dep(n, x, ctx)) {
      if (isN(n) && nv(n) === -1) return { r: div(lnAbs(u), a), rule: 'Table: \\(\\int \\frac{du}{u} = \\ln|u|\\)' + (isOne(a) ? '' : ', divide by \\(' + tex(a) + '\\) from \\(u = ' + tex(u) + '\\)') };
      return { r: div(pw(u, add([n, ONE])), mul([add([n, ONE]), a])), rule: 'Power rule: \\(\\int u^n\\,du = \\frac{u^{n+1}}{n+1}\\)' + (isOne(a) ? '' : ' with \\(u = ' + tex(u) + '\\), divide by \\(' + tex(a) + '\\)') };
    }
  }
  // a^u with a constant, u linear
  if (e.t === '^' && !dep(e.b, x, ctx)) { const a = linA(e.e, x, ctx); if (a) return { r: div(e, mul([a, fn('ln', [e.b])])), rule: 'Table: \\(\\int a^u du = \\frac{a^u}{\\ln a}\\)' }; }
  if (e.t === 'f' && e.a.length === 1) {
    const u = e.a[0], a = linA(u, x, ctx);
    if (a) {
      const fa = r => div(r, a);
      const T = { exp: () => fa(e), sin: () => fa(neg(fn('cos', [u]))), cos: () => fa(fn('sin', [u])), tan: () => fa(neg(lnAbs(fn('cos', [u])))), sinh: () => fa(fn('cosh', [u])), cosh: () => fa(fn('sinh', [u])),
        ln: () => fa(sub(mul([u, fn('ln', [u])]), u)), tanh: () => fa(fn('ln', [fn('cosh', [u])])),
        atan: () => fa(sub(mul([u, fn('atan', [u])]), div(fn('ln', [add([ONE, pw(u, num(2))])]), num(2)))),
        asin: () => fa(add([mul([u, fn('asin', [u])]), pw(sub(ONE, pw(u, num(2))), HALF)])),
        acos: () => fa(sub(mul([u, fn('acos', [u])]), pw(sub(ONE, pw(u, num(2))), HALF))) };
      if (T[e.f]) return { r: T[e.f](), rule: 'Table: \\(\\int ' + (FTEX[e.f] || 'e^{u}').replace('\\', '\\') + (e.f === 'exp' ? '' : '(u)') + '\\,du\\)' + (isOne(a) && u.t === 's' ? '' : ' with \\(u = ' + tex(u) + '\\)') };
    }
  }
  // 1/cos^2 u, 1/sin^2 u
  if (e.t === '^' && e.b.t === 'f' && nInt(e.e) && e.e.p === -2) {
    const u = e.b.a[0], a = linA(u, x, ctx);
    if (a && e.b.f === 'cos') return { r: div(fn('tan', [u]), a), rule: 'Table: \\(\\int \\frac{du}{\\cos^2 u} = \\tan u\\)' };
    if (a && e.b.f === 'sin') return { r: div(neg(div(fn('cos', [u]), fn('sin', [u]))), a), rule: 'Table: \\(\\int \\frac{du}{\\sin^2 u} = -\\cot u\\)' };
    if (a && e.b.f === 'cosh') return { r: div(fn('tanh', [u]), a), rule: 'Table: \\(\\int \\frac{du}{\\cosh^2 u} = \\tanh u\\)' };
  }
  // e^{pu} sin(qu) / cos
  if (e.t === '*' && e.a.length === 2) {
    const ex = e.a.find(f => f.t === 'f' && f.f === 'exp'), tr = e.a.find(f => f.t === 'f' && (f.f === 'sin' || f.f === 'cos'));
    if (ex && tr) {
      const p = linA(ex.a[0], x, ctx), q = linA(tr.a[0], x, ctx);
      if (p && q) { const den = add([pw(p, num(2)), pw(q, num(2))]); const S = fn('sin', [tr.a[0]]), C = fn('cos', [tr.a[0]]);
        const r = tr.f === 'sin' ? div(mul([ex, sub(mul([p, S]), mul([q, C]))]), den) : div(mul([ex, add([mul([p, C]), mul([q, S])])]), den);
        return { r, rule: 'Table: \\(\\int e^{pu}\\sin(qu)\\) / \\(\\cos(qu)\\) (by parts twice, closed form)' }; }
    }
  }
  // (k - u^2)^(-1/2), (u^2 + k)^(-1/2) with numeric quadratic
  if (e.t === '^' && isN(e.e) && nv(e.e) === -0.5) {
    const c = polyCoefs(e.b, x, ctx);
    if (c && c.length === 3 && c.every(isN)) {
      const [C0, B, A] = c.map(nv);
      const u = add([sym(x), num(0)]); // placeholder
      const h = B / (2 * A), k = C0 - B * B / (4 * A); // A (x+h)^2 + k
      const xh = add([sym(x), fromFloat(h)]);
      if (A < 0 && k > 0) return { r: mul([pw(fromFloat(-A), num(-1, 2)), fn('asin', [mul([xh, pw(fromFloat(-k / A), num(-1, 2))])])]), rule: 'Table (complete the square): \\(\\int \\frac{du}{\\sqrt{a^2-u^2}} = \\arcsin\\frac{u}{a}\\)' };
      if (A > 0) return { r: mul([pw(fromFloat(A), num(-1, 2)), lnAbs(add([xh, pw(add([pw(xh, num(2)), fromFloat(k / A)]), HALF)]))]), rule: 'Table (complete the square): \\(\\int \\frac{du}{\\sqrt{u^2+k}} = \\ln|u + \\sqrt{u^2+k}|\\)' };
    }
  }
  return null;
}
function trigLinearize(e, x, ctx) {
  // only for products/powers whose trig factors are sin/cos of linear arguments
  const fs = e.t === '*' ? e.a : [e];
  let tr = [], rest = [];
  for (const f of fs) {
    if (f.t === 'f' && (f.f === 'sin' || f.f === 'cos') && linA(f.a[0], x, ctx)) tr.push(f);
    else if (f.t === '^' && nInt(f.e) && f.e.p > 0 && f.e.p <= 8 && f.b.t === 'f' && (f.b.f === 'sin' || f.b.f === 'cos') && linA(f.b.a[0], x, ctx)) for (let i = 0; i < f.e.p; i++) tr.push(f.b);
    else rest.push(f);
  }
  if (tr.length < 2) return null;
  const sinf = u => fn('sin', [u]), cosf = u => fn('cos', [u]);
  const prod2 = (A, B) => { const a = A.a[0], b = B.a[0];
    if (A.f === 'sin' && B.f === 'sin') return mul([HALF, sub(cosf(sub(a, b)), cosf(add([a, b])))]);
    if (A.f === 'cos' && B.f === 'cos') return mul([HALF, add([cosf(sub(a, b)), cosf(add([a, b]))])]);
    const s = A.f === 'sin' ? a : b, c = A.f === 'sin' ? b : a; return mul([HALF, add([sinf(add([s, c])), sinf(sub(s, c))])]); };
  let acc = prod2(tr[0], tr[1]);
  for (let i = 2; i < tr.length; i++) { const terms = acc.t === '+' ? acc.a : [acc]; acc = add(terms.map(t => { const fsx = factorsOf(t); const j = fsx.findIndex(f => f.t === 'f' && (f.f === 'sin' || f.f === 'cos')); if (j < 0) return mul([t, tr[i]]); return mul(fsx.filter((_, k) => k !== j).concat([prod2(fsx[j], tr[i])])); })); acc = expand(acc); }
  return expand(mul([acc].concat(rest)));
}
function rational(e, x, ctx, depth) {
  const fs = e.t === '*' ? e.a : [e]; const top = [], bot = [];
  fs.forEach(f => { if (f.t === '^' && nInt(f.e) && f.e.p < 0) bot.push(pw(f.b, neg(f.e))); else top.push(f); });
  if (!bot.length) return null;
  const nC = polyCoefs(mul(top), x, ctx), dC = polyCoefs(mul(bot), x, ctx);
  if (!nC || !dC || dC.length < 2 || dC.length > 3) return null;
  const X = sym(x); const lead = dC[dC.length - 1]; if (!isN(lead)) return null;
  let qpart = ZERO, rem = nC; const kids = [], rule = [];
  if (nC.length >= dC.length) { const pd = polyDiv(nC, dC); qpart = polyFrom(pd.q, X); rem = pd.r; rule.push('polynomial division: \\(' + tex(qpart) + '\\) + remainder'); }
  while (rem.length && isZ(rem[rem.length - 1])) rem.pop();
  const Dp = polyFrom(dC, X);
  let out = ZERO;
  if (!isZ(qpart)) { const r = INT(qpart, x, ctx, depth + 1); if (!r) return null; kids.push(r); out = r.r; }
  if (rem.length) {
    if (dC.length === 2) { out = add([out, mul([div(rem[0], dC[1]), lnAbs(Dp)])]); rule.push('\\(\\int \\frac{k}{ax+b}dx = \\frac{k}{a}\\ln|ax+b|\\)'); }
    else {
      const [C, B, A] = dC; const P = rem[1] || ZERO, Q = rem[0] || ZERO;
      if (!isZ(P)) { out = add([out, mul([div(P, mul([num(2), A])), lnAbs(Dp)])]); rule.push('numerator split: \\(\\frac{P}{2a}\\frac{2ax+b}{ax^2+bx+c}\\to\\ln|ax^2+bx+c|\\)'); }
      const k = sub(Q, div(mul([P, B]), mul([num(2), A])));
      if (!isZ(k)) {
        const disc = sub(pw(B, num(2)), mul([num(4), A, C]));
        if (isN(disc)) {
          const dv = nv(disc); const L = add([mul([num(2), A, X]), B]);
          if (Math.abs(dv) < 1e-14) { out = add([out, mul([num(-2), k, pw(L, MONE)])]); rule.push('repeated root: \\(\\int \\frac{dx}{a(x-r)^2} = -\\frac{1}{a(x-r)}\\)'); }
          else if (dv < 0) { const s = pw(neg(disc), HALF); out = add([out, mul([num(2), k, pw(s, MONE), fn('atan', [div(L, s)])])]); rule.push('negative discriminant: \\(\\int \\frac{dx}{ax^2+bx+c} = \\frac{2}{\\sqrt{4ac-b^2}}\\arctan\\frac{2ax+b}{\\sqrt{4ac-b^2}}\\)'); }
          else { const s = pw(disc, HALF); out = add([out, mul([k, pw(s, MONE), lnAbs(div(sub(L, s), add([L, s])))])]); rule.push('two real roots (partial fractions): \\(\\int \\frac{dx}{ax^2+bx+c} = \\frac{1}{\\sqrt{b^2-4ac}}\\ln\\left|\\frac{2ax+b-\\sqrt{\\cdot}}{2ax+b+\\sqrt{\\cdot}}\\right|\\)'); }
        } else if (isZ(B)) { // x^2 + c with symbolic c, assumed positive
          const cA = div(C, A); const s = cA.t === '^' && nInt(cA.e) && cA.e.p % 2 === 0 ? pw(cA.b, num(cA.e.p / 2)) : pw(cA, HALF); out = add([out, mul([k, pw(mul([A, s]), MONE), fn('atan', [div(X, s)])])]); rule.push('\\(\\int \\frac{dx}{x^2+c^2} = \\frac{1}{c}\\arctan\\frac{x}{c}\\) (assumes \\(' + tex(div(C, A)) + ' > 0\\))');
        } else return null;
      }
    }
  }
  return { r: out, rule: 'Rational function: ' + rule.join('; '), kids };
}
function candidates(e, x, ctx, out) {
  out = out || new Map();
  const addC = g => { if (dep(g, x, ctx) && !(g.t === 's' && g.name === x)) out.set(key(g), g); };
  if (e.t === 'f') { e.a.forEach(addC); e.a.forEach(a => candidates(a, x, ctx, out)); }
  else if (e.t === '^') { addC(e.b); if (dep(e.e, x, ctx)) addC(e.e); candidates(e.b, x, ctx, out); candidates(e.e, x, ctx, out); }
  else if (e.t === '+' || e.t === '*') e.a.forEach(a => candidates(a, x, ctx, out));
  else if (e.t === 's' && x === 't' && e.name !== 't' && timeDep(e.name, ctx)) {
    out.set(key(e), e);
    const d = DOT.get(e.name); if (d) { let pn = d.base; for (let i = 1; i < d.k; i++) pn = dotName(pn); out.set(key(sym(pn)), sym(pn)); }
  }
  return out;
}
function usub(e, x, ctx, depth) {
  const U = 'u'; const Us = sym(x === 'u' ? 'w' : U), un = Us.name;
  const cs = [...candidates(e, x, ctx).values()].sort((a, b) => size(b) - size(a));
  for (const g of cs) {
    if (linA(g, x, ctx)) continue; // linear inner functions are in the table
    const gp = D(g, x, ctx); if (isZ(gp)) continue;
    let q; try { q = replace(mul([e, pw(gp, MONE)]), g, Us); } catch (er) { continue; }
    if (dep(q, x, ctx)) { // try again after expanding (cancels sums)
      try { q = replace(expand(mul([e, pw(gp, MONE)])), g, Us); } catch (er) { continue; }
      if (dep(q, x, ctx)) continue;
    }
    const r = INT(q, un, ctx, depth + 1); if (!r) continue;
    const res = subs(r.r, new Map([[un, g]]));
    return { r: res, kid: r, rule: 'Substitution \\(u = ' + tex(g) + '\\), \\(du = ' + tex(gp) + '\\,d' + symTex(x) + '\\)', tex: intTex(e, x) + ' = ' + intTex(q, un) + ' = ' + tex(r.r) + ' = ' + tex(res) };
  }
  return null;
}
function liate(f, x, ctx) {
  if (f.t === 'f' && f.f === 'ln') return 5;
  if (f.t === 'f' && (f.f === 'asin' || f.f === 'acos' || f.f === 'atan')) return 4;
  if (f.t === 's' && f.name === x) return 3;
  if (f.t === '^' && f.b.t === 's' && f.b.name === x && nInt(f.e) && f.e.p > 0) return 3;
  if (f.t === '^' && f.b.t === 'f' && f.b.f === 'ln' && nInt(f.e) && f.e.p > 0) return 5;
  if (f.t === 'f' && (f.f === 'sin' || f.f === 'cos')) return 2;
  if (f.t === 'f' && f.f === 'exp') return 1;
  return 0;
}
function parts(e, x, ctx, depth) {
  if (depth > 5) return null;
  const fs = (e.t === '*' ? e.a : [e]).filter(f => dep(f, x, ctx));
  let best = -1, bi = -1; fs.forEach((f, i) => { const s = liate(f, x, ctx); if (s > best) { best = s; bi = i; } });
  if (bi < 0 || best <= 0) return null;
  if (fs.length === 1 && best < 4) return null; // ∫ln, ∫atan… with dv = dx
  const u = fs[bi], dv = mul(fs.filter((_, i) => i !== bi));
  const V = INT(dv, x, ctx, depth + 1); if (!V) return null;
  const du = D(u, x, ctx);
  const W = INT(mul([V.r, du]), x, ctx, depth + 1); if (!W) return null;
  return { r: sub(mul([u, V.r]), W.r), rule: 'By parts \\(\\int u\\,dv = uv - \\int v\\,du\\) with \\(u = ' + tex(u) + '\\), \\(dv = ' + tex(dv) + '\\,d' + symTex(x) + '\\) → \\(v = ' + tex(V.r) + '\\), \\(du = ' + tex(du) + '\\,d' + symTex(x) + '\\)', kids: [V, W] };
}

/* numeric integral (adaptive Simpson) */
function quad(fun, a, b) {
  const S = (a, b, fa, fm, fb) => (b - a) / 6 * (fa + 4 * fm + fb);
  let evals = 0; let bad = false;
  const F = t => { evals++; const v = fun(t); if (!isFinite(v)) { bad = true; return 0; } return v; };
  const rec = (a, b, fa, fm, fb, whole, eps, lvl) => { const m = (a + b) / 2, lm = (a + m) / 2, rm = (m + b) / 2; const flm = F(lm), frm = F(rm); const l = S(a, m, fa, flm, fm), r = S(m, b, fm, frm, fb); if (lvl > 40 || evals > 200000 || Math.abs(l + r - whole) <= 15 * eps) return l + r + (l + r - whole) / 15; return rec(a, m, fa, flm, fm, l, eps / 2, lvl + 1) + rec(m, b, fm, frm, fb, r, eps / 2, lvl + 1); };
  const fa = F(a), fb = F(b), fm = F((a + b) / 2);
  const v = rec(a, b, fa, fm, fb, S(a, b, fa, fm, fb), 1e-10 * Math.max(1, Math.abs(b - a)), 0);
  return { v, bad };
}

/* check: d/dx(answer) == integrand at random points */
function check(F, f, x, ctx) {
  const dF = D(F, x, ctx); const names = new Set([...freeSyms(F), ...freeSyms(f), x]);
  let ok = 0, tried = 0;
  for (let k = 0; k < 40 && ok < 5; k++) {
    const env = {}; names.forEach(n => { env[n] = 0.35 + 1.3 * Math.random(); });
    const a = evalN(dF, env), b = evalN(f, env); if (!isFinite(a) || !isFinite(b)) continue; tried++;
    if (Math.abs(a - b) > 1e-7 * Math.max(1, Math.abs(b))) return false; ok++;
  }
  return ok >= 3 ? true : null;
}

/* values: "q1 = 30deg, L1 = 0.5" */
function parseVals(s) {
  const m = new Map(); if (!s || !s.trim()) return m;
  s.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).forEach(pair => {
    const k = pair.indexOf('='); if (k < 0) throw new Error('write values as name = value ("' + pair + '")');
    const name = normName(pair.slice(0, k).trim()); m.set(name, parse(pair.slice(k + 1)));
  });
  return m;
}

Object.assign(CA, { parse, D, INT, tex, str, add, mul, pw, fn, sym, num, subs, expand, evalN, freeSyms, check, quad, nice, dSteps, dotName, normName, key, dep });
G.CA = CA;

/* ======================== the calculator ======================== */
const AUTO_T = /^(q|theta|th|phi|psi)\d*$/;
const esc = UI.esc;
const T = s => UI.tex(s);
CALCS.push({
  id: 'calculus', topic: 'tools', title: 'Derivative & integral calculator (letters, chain rule, d/dt of q(t), definite integrals)',
  desc: 'Type a function with letters and numbers, pick the variable, and get the derivative or the integral as a formula with the steps (sum, product, quotient and chain rule; table, substitution, by parts, trig identities, partial fractions). <b>d/dt</b> treats joint variables as functions of time: d/dt cos(q1) = −sin(q1)·q̇₁. Then fill in values for the letters to get numbers. Angles are in <b>radians</b> (type <code>30deg</code> or <code>pi/6</code>). ' +
    'Write <code>*</code> or a space between factors (<code>2x</code>, <code>L1*cos(q1)</code>), powers <code>t^2</code>, <code>sqrt()</code>, <code>exp()</code> or <code>e^x</code>, <code>ln</code>, <code>sin cos tan asin acos atan atan2 sinh cosh abs</code>. Velocities: <code>q1dot</code> or <code>qd1</code> = q̇₁, <code>q1ddot</code> = q̈₁. One expression per line (e.g. x and y of a point → a velocity vector). Nest freely: <code>diff(f, q1)</code>, <code>int(f, x, a, b)</code>, <code>subs(f, x, 2)</code>. Keywords: differentiate, antiderivative, integrate, partial derivative, time derivative, Lagrange.',
  inputs: [
    { id: 'op', label: 'Operation', type: 'select', opts: [['d', 'Derivative d/dx (partial, w.r.t. the variable below)'], ['dt', 'Time derivative d/dt (q1, q2, θ … depend on t)'], ['i', 'Integral ∫ … dx']], def: 'd' },
    { id: 'f', label: 'Function(s), one per line', type: 'area', rows: 3, def: 'L1*cos(q1) + t^2' },
    { id: 'x', label: 'Variable (d/dx or ∫ dx)', type: 'text', def: 'q1' },
    { id: 'n', label: 'Derivative order (1, 2, 3 …)', type: 'text', def: '1' },
    { id: 'lim', label: 'Integral limits "a, b" (blank = indefinite)', type: 'text', def: '' },
    { id: 'tv', label: 'For d/dt: which letters depend on time (blank = q…, θ…, φ…, ψ… automatically)', type: 'text', def: '' },
    { id: 'vals', label: 'Optional values for the letters (e.g. "q1 = 30deg, L1 = 0.5, q1dot = 2")', type: 'text', def: '' }
  ],
  presets: [
    { id: 'dq', name: 'Partial derivative ∂/∂q₁ of L₁cos q₁ + t²', vals: { op: 'd', f: 'L1*cos(q1) + t^2', x: 'q1', n: '1', lim: '', vals: '' }, expect: '−L₁ sin q₁' },
    { id: 'dt2', name: 'Velocity of a 2-link planar arm tip: d/dt of x and y', vals: { op: 'dt', f: 'L1*cos(q1) + L2*cos(q1+q2)\nL1*sin(q1) + L2*sin(q1+q2)', x: '', n: '1', lim: '', vals: 'q1 = 30deg, q2 = 45deg, L1 = 1, L2 = 0.8, q1dot = 0.5, q2dot = -0.2' }, expect: 'ẋ = −L₁ sin q₁ q̇₁ − L₂ sin(q₁+q₂)(q̇₁+q̇₂)' },
    { id: 'acc', name: 'Acceleration: second time derivative of L cos q', vals: { op: 'dt', f: 'L*cos(q)', x: '', n: '2', lim: '', vals: '' }, expect: '−L cos q q̇² − L sin q q̈' },
    { id: 'cubic', name: 'Cubic trajectory q(t) = a0 + a1 t + a2 t² + a3 t³: velocity and acceleration', vals: { op: 'd', f: 'a0 + a1*t + a2*t^2 + a3*t^3', x: 't', n: '1', lim: '', vals: '' }, expect: 'a1 + 2a2 t + 3a3 t²' },
    { id: 'quot', name: 'Quotient + chain rule: x·e^(−2x) / (1 + x²)', vals: { op: 'd', f: 'x*exp(-2x)/(1 + x^2)', x: 'x', n: '1', lim: '', vals: 'x = 1' } },
    { id: 'lagr', name: 'Lagrange: d/dt (∂K/∂q̇) for K = ½ m L² q̇² + ½ I q̇²', vals: { op: 'dt', f: 'diff(1/2*m*L^2*qdot^2 + 1/2*I*qdot^2, qdot)', x: '', n: '1', lim: '', tv: 'q', vals: '' }, expect: '(mL² + I) q̈' },
    { id: 'ipoly', name: 'Integral: constant acceleration → position (∫ v0 + a t dt from 0 to T)', vals: { op: 'i', f: 'v0 + a*t', x: 't', n: '1', lim: '0, T', vals: 'v0 = 2, a = 0.5, T = 4' }, expect: 'v0 T + a T²/2 = 12' },
    { id: 'isin2', name: 'Integral of sin²(x) from 0 to π', vals: { op: 'i', f: 'sin(x)^2', x: 'x', n: '1', lim: '0, pi', vals: '' }, expect: 'π/2' },
    { id: 'iparts', name: 'By parts: ∫ x² eˣ dx', vals: { op: 'i', f: 'x^2*exp(x)', x: 'x', n: '1', lim: '', vals: '' }, expect: 'eˣ(x² − 2x + 2)' },
    { id: 'isub', name: 'Substitution: ∫ x·cos(x²) dx and ∫ sin(q)cos(q) dq', vals: { op: 'i', f: 'x*cos(x^2)', x: 'x', n: '1', lim: '', vals: '' }, expect: 'sin(x²)/2' },
    { id: 'irat', name: 'Partial fractions: ∫ 1/(x² + 3x + 2) dx from 0 to 1', vals: { op: 'i', f: '1/(x^2 + 3x + 2)', x: 'x', n: '1', lim: '0, 1', vals: '' }, expect: 'ln(4/3) ≈ 0.2877' },
    { id: 'iinertia', name: 'Moment of inertia of a rod about its end: ∫ (m/L) x² dx from 0 to L', vals: { op: 'i', f: 'm/L*x^2', x: 'x', n: '1', lim: '0, L', vals: '' }, expect: 'mL²/3' },
    { id: 'iexp', name: 'Step response area: ∫ (1 − e^(−t/τ)) dt from 0 to 5τ', vals: { op: 'i', f: '1 - exp(-t/tau)', x: 't', n: '1', lim: '0, 5*tau', vals: 'tau = 0.2' } }
  ],
  run(v, o) {
    const op = v.raw('op') || 'd';
    const lines = v.raw('f').split('\n').map(s => s.replace(/%.*$|#.*$/, '').trim()).filter(Boolean);
    if (!lines.length) throw new Error('type a function');
    const n = Math.max(1, Math.min(6, parseInt(v.raw('n'), 10) || 1));
    const x = op === 'dt' ? 't' : normName((v.raw('x') || 'x').trim());
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(x)) throw new Error('the variable must be one name, e.g. x, t or q1');
    MAINVAR = x;
    // time-dependent letters
    const tvRaw = v.raw('tv').trim();
    const ctx = { tv: new Set() };
    CTX = ctx;
    let fs; try { fs = lines.map(l => parse(l)); } catch (e) { throw new Error(e.message); }
    let vals; try { vals = parseVals(v.raw('vals')); } catch (e) { o.warn('Values: ' + esc(e.message)); vals = new Map(); }
    const all = new Set(); fs.forEach(f => freeSyms(f, all));
    if (op === 'dt') {
      if (tvRaw) tvRaw.split(/[\s,;]+/).filter(Boolean).forEach(s => ctx.tv.add(normName(s)));
      else all.forEach(s => { if (AUTO_T.test(s)) ctx.tv.add(s); });
      DOT.forEach((d, nm) => ctx.tv.add(nm));
      // re-parse so diff()/int() inside the expression see the time letters
      fs = lines.map(l => parse(l));
      const shown = [...ctx.tv].filter(s => all.has(s) || [...all].some(a => DOT.has(a) && DOT.get(a).base === s));
      o.note('Functions of time: ' + (shown.length ? shown.map(s => T(symTex(s) + '(t)')).join(', ') : 'none found (every letter is treated as a constant; list them in the box)') + '. Everything else is a constant.');
    } else fs = lines.map(l => parse(l));
    const multi = fs.length > 1;
    const lab = i => multi ? 'f_{' + (i + 1) + '}' : 'f';
    const vec = list => list.length > 1 ? '\\begin{bmatrix}' + list.map(tex).join(' \\\\ ') + '\\end{bmatrix}' : tex(list[0]);
    const showVals = (list, name) => {
      if (!vals.size) return;
      const sv = list.map(e => rebuild(subs(e, vals)));
      const miss = new Set(); sv.forEach(e => freeSyms(e, miss));
      if (!miss.size) { const nums = sv.map(e => evalN(e, {})); o.answer(name + ' at your values = ' + nums.map(z => RB.f(z, 6)).join(', ')); }
      else o.tex('\\text{' + name + ' at your values} = ' + vec(sv.map(nice)), 'small');
    };
    if (op === 'd' || op === 'dt') {
      const sym_ = op === 'dt' ? (n === 1 ? '\\frac{d}{dt}' : '\\frac{d^{' + n + '}}{dt^{' + n + '}}') : (n === 1 ? '\\frac{\\partial}{\\partial ' + symTex(x) + '}' : '\\frac{\\partial^{' + n + '}}{\\partial ' + symTex(x) + '^{' + n + '}}');
      const res = fs.map(f => { let r = f; const st = []; for (let k = 0; k < n; k++) { if (k === 0) dSteps(r, x, ctx, st, 0); r = D(r, x, ctx); } return { r: nice(r), st }; });
      o.tex(sym_ + (fs.length === 1 && fs[0].t === '+' ? par(tex(fs[0])) : vec(fs)) + ' = ' + vec(res.map(z => z.r)));
      if (fs.every((f, i) => isZ(res[i].r))) o.note('The result is 0: the function does not contain ' + T(symTex(x)) + (op === 'dt' ? ' or any letter that depends on time' : '') + '.');
      o.h('<div class="note small">Copy as text: <code>' + esc(res.map(z => str(z.r)).join('  ;  ')) + '</code></div>');
      showVals(res.map(z => z.r), op === 'dt' ? 'd/dt' : 'derivative');
      res.forEach((z, i) => {
        if (!z.st.length) return;
        o.details('Steps' + (multi ? ' for f' + (i + 1) : '') + (n > 1 ? ' (first derivative; higher orders repeat the same rules)' : ''), '<ol class="steps">' + z.st.map(s => '<li style="margin-left:' + (s.lvl * 14) + 'px">' + texInline(s.rule) + '<div class="texblk">' + UI.tex(s.tex, true) + '</div></li>').join('') + '</ol>', i === 0 && size(fs[i]) < 40);
      });
      plotIt(o, fs, res.map(z => z.r), x, vals, n === 1 ? (op === 'dt' ? 'd/dt' : "f '") : 'derivative ' + n);
    } else {
      const lr = v.raw('lim').trim();
      let lims = null; if (lr) { const pp = lr.split(/,|\.\.|;/).map(s => s.trim()).filter(Boolean); if (pp.length !== 2) throw new Error('limits: write "a, b"'); lims = pp.map(s => parse(s)); }
      fs.forEach((f, i) => {
        if (multi) o.h('<h4>' + T(lab(i)) + '</h4>');
        let R = INT(f, x, ctx), usedVals = false;
        if (!R && vals.size) { const fv = rebuild(subs(f, vals)); R = INT(fv, x, ctx); if (R) { usedVals = true; f = fv; o.note('No closed form with letters; integrated after putting in your values.'); } }
        if (!R) {
          o.warn('No closed-form antiderivative found by this tool for ' + T(tex(f)) + (lims ? '. Numeric value below.' : '. Give limits and values to get a numeric integral.'));
        } else {
          const F = nice(R.r);
          o.tex(intTex(f, x) + ' = ' + tex(F) + ' + C');
          const ok = check(F, f, x, ctx);
          o.h('<div class="note small">' + (ok === true ? '✓ Checked: d/d' + esc(x) + ' of the answer equals the integrand at 5 random points.' : ok === false ? '⚠ The automatic check failed: treat this answer with care.' : 'Could not check numerically (domain).') + ' Copy as text: <code>' + esc(str(F)) + '</code></div>');
          o.details('Steps', '<ol class="steps">' + R.st.map(s => '<li style="margin-left:' + ((s.lvl || 0) * 14) + 'px">' + texInline(s.rule) + '<div class="texblk">' + UI.tex(s.tex, true) + '</div></li>').join('') + '</ol>', size(f) < 30);
          if (lims) {
            const Fb = subs(F, new Map([[x, lims[1]]])), Fa = subs(F, new Map([[x, lims[0]]]));
            const val = nice(sub(Fb, Fa));
            o.tex('\\int_{' + tex(lims[0]) + '}^{' + tex(lims[1]) + '} ' + (f.t === '+' ? par(tex(f)) : tex(f)) + '\\,d' + symTex(x) + ' = \\Big[' + tex(F) + '\\Big]_{' + tex(lims[0]) + '}^{' + tex(lims[1]) + '} = ' + tex(val));
            const fr = freeSyms(val); if (!fr.size) o.answer('Definite integral = ' + RB.f(evalN(val, {}), 8));
            if (!usedVals) showVals([val], 'definite integral');
          } else if (!usedVals) showVals([F], 'antiderivative');
          if (!lims) plotIt(o, [f], [F], x, vals, '∫ f (C = 0)');
        }
        if (lims) { // numeric cross-check
          const env = {}; vals.forEach((e, k) => { const z = evalN(rebuild(e), {}); if (isFinite(z)) env[k] = z; });
          const a = evalN(rebuild(subs(lims[0], vals)), env), b = evalN(rebuild(subs(lims[1], vals)), env);
          const others = [...freeSyms(f)].filter(s => s !== x && !(s in env));
          if (isFinite(a) && isFinite(b) && !others.length) {
            const q = quad(t => evalN(f, Object.assign({}, env, { [x]: t })), a, b);
            o.h('<div class="note small">Numeric check (adaptive Simpson): ' + RB.f(q.v, 8) + (q.bad ? ' ⚠ the integrand is undefined somewhere in [a, b]: the integral may not exist' : '') + '</div>');
            if (!R) o.answer('Definite integral ≈ ' + RB.f(q.v, 8));
            plotIt(o, [f], null, x, vals, null, [a, b]);
          }
        }
      });
    }
    function texInline(s) { return s.replace(/\\\((.+?)\\\)/g, (m, t) => UI.tex(t, false)); }
  }
});
function plotIt(o, fs, rs, x, vals, rname, range) {
  if (fs.length !== 1) return;
  const env = {}; vals.forEach((e, k) => { if (k === x) return; const z = evalN(rebuild(e), {}); if (isFinite(z)) env[k] = z; });
  const f = fs[0], r = rs ? rs[0] : null;
  const free = new Set([...freeSyms(f), ...(r ? freeSyms(r) : [])]); free.delete(x);
  if ([...free].some(s => !(s in env))) return;
  let a = -3, b = 3; if (range) { a = Math.min(range[0], range[1]); b = Math.max(range[0], range[1]); const w = b - a || 1; a -= 0.1 * w; b += 0.1 * w; }
  else if (vals.has(x)) { const c = evalN(rebuild(vals.get(x)), {}); if (isFinite(c)) { a = c - 3; b = c + 3; } }
  const N = 240, P1 = [], P2 = [];
  for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N; const E = Object.assign({}, env, { [x]: t }); P1.push([t, evalN(f, E)]); if (r) P2.push([t, evalN(r, E)]); }
  const series = [{ name: 'f', pts: P1 }]; if (r) series.push({ name: rname, pts: P2, color: '#3ddc97' });
  const opts = { xlabel: x }; if (range) opts.bands = [[range[0], range[1], 'area']];
  o.plot(series, opts);
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
