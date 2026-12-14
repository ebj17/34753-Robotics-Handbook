/* Robotics 34753 handbook – numeric engine (no DOM). */
(function (G) {
'use strict';
const RB = {};
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
RB.D2R = D2R; RB.R2D = R2D;

/* ---------- expression evaluation ---------- */
const FN = {
  pi: Math.PI, PI: Math.PI, e: Math.E, g: 9.81,
  sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, log: Math.log, ln: Math.log, log10: Math.log10,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  sind: x => Math.sin(x * D2R), cosd: x => Math.cos(x * D2R), tand: x => Math.tan(x * D2R),
  asind: x => Math.asin(x) * R2D, acosd: x => Math.acos(x) * R2D, atand: x => Math.atan(x) * R2D,
  atan2d: (y, x) => Math.atan2(y, x) * R2D, deg: x => x * R2D, rad: x => x * D2R,
  min: Math.min, max: Math.max, sign: Math.sign, floor: Math.floor, round: Math.round
};
RB.FN = FN;
const fnCache = new Map();
RB.compile = function (src, vars) {
  vars = vars || [];
  const key = src + '|' + vars.join(',');
  if (fnCache.has(key)) return fnCache.get(key);
  let s = String(src).trim();
  if (s === '') throw new Error('empty expression');
  s = s.replace(/[−–]/g, '-').replace(/×|·/g, '*').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\^/g, '**');
  const ids = s.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
  for (const id of ids) if (!(id in FN) && !vars.includes(id)) throw new Error('unknown name "' + id + '"');
  if (/[^0-9A-Za-z_+\-*/().,\s<>=!?:&|%]/.test(s)) throw new Error('invalid character in "' + src + '"');
  // implicit multiplication like 2pi, 3t, 2(…)
  s = s.replace(/([A-Za-z_][A-Za-z0-9_]*|\d+\.?\d*(?:e[+-]?\d+)?|\))\s+(?=[A-Za-z_(\d.])/g, (m, w) => (typeof FN[w] === 'function') ? w : w + '*');
  s = s.replace(/(^|[^A-Za-z_0-9.])(\d+\.?\d*)\s*([A-Za-z_(])/g, (m, pre, d, nx) => (nx === 'e' || nx === 'E') ? m : pre + d + '*' + nx).replace(/\)\s*([A-Za-z0-9_(])/g, ')*$1');
  s = s.replace(/([A-Za-z_][A-Za-z0-9_]*)\(/g, (m, w) => (typeof FN[w] === 'function') ? m : w + '*(');
  const names = Object.keys(FN);
  // eslint-disable-next-line no-new-func
  const f = new Function(...names, ...vars, '"use strict"; return (' + s + ');');
  const vals = names.map(n => FN[n]);
  const out = (...a) => f(...vals, ...a);
  fnCache.set(key, out);
  return out;
};
RB.num = function (src, vars, vals) {
  if (typeof src === 'number') return src;
  const v = RB.compile(src, vars || [])(...(vals || []));
  if (typeof v !== 'number' || !isFinite(v)) throw new Error('"' + src + '" is not a finite number');
  return v;
};
/* parse list of numbers (comma/space separated) */
RB.vec = function (src) {
  const t = String(src).replace(/[\[\]{};]/g, ' ').trim();
  if (!t) return [];
  return splitTop(t).map(x => RB.num(x));
};
function splitTop(t) { // split on commas/whitespace outside parentheses
  const out = []; let cur = '', depth = 0;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && (ch === ',' || /\s/.test(ch))) {
      // whitespace adjacent to an operator continues the token
      if (/\s/.test(ch)) {
        let j = i; while (j < t.length && /\s/.test(t[j])) j++;
        const prev = cur.trim().slice(-1), next = t[j];
        if (cur.trim() !== '' && (/[+\-*/^]/.test(prev) || (next && /[*/^]/.test(next)) || (next && /[+\-]/.test(next) && t[j + 1] && /\s/.test(t[j + 1])))) { cur += ' '; i = j - 1; continue; }
      }
      if (cur.trim() !== '') out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim() !== '') out.push(cur.trim());
  return out;
}
RB.splitTop = splitTop;
/* parse matrix: rows separated by newline or ';' */
RB.mat = function (src) {
  const rows = String(src).replace(/[\[\]]/g, '').split(/\n|;/).map(r => r.trim()).filter(r => r);
  const M = rows.map(r => RB.vec(r));
  const n = M[0] ? M[0].length : 0;
  if (!M.length || M.some(r => r.length !== n)) throw new Error('matrix rows must have equal length');
  return M;
};

/* ---------- linear algebra ---------- */
RB.zeros = (m, n) => Array.from({ length: m }, () => Array(n).fill(0));
RB.eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
RB.mul = function (A, B) {
  if (!Array.isArray(B[0])) return A.map(r => r.reduce((s, a, j) => s + a * B[j], 0));
  const m = A.length, n = B[0].length, k = B.length;
  if (A[0].length !== k) throw new Error('matrix size mismatch ' + m + 'x' + A[0].length + ' * ' + k + 'x' + n);
  const C = RB.zeros(m, n);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { let s = 0; for (let l = 0; l < k; l++) s += A[i][l] * B[l][j]; C[i][j] = s; }
  return C;
};
RB.T = A => A[0].map((_, j) => A.map(r => r[j]));
RB.add = (A, B) => A.map((r, i) => Array.isArray(r) ? r.map((a, j) => a + B[i][j]) : r + B[i]);
RB.sub = (A, B) => A.map((r, i) => Array.isArray(r) ? r.map((a, j) => a - B[i][j]) : r - B[i]);
RB.scale = (A, k) => A.map(r => Array.isArray(r) ? r.map(a => a * k) : r * k);
RB.dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
RB.cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
RB.norm = a => Math.sqrt(RB.dot(a, a));
RB.unit = a => { const n = RB.norm(a); if (n < 1e-15) throw new Error('zero-length vector'); return a.map(x => x / n); };
RB.inv = function (A) {
  const n = A.length; if (A[0].length !== n) throw new Error('matrix not square');
  const M = A.map((r, i) => [...r, ...RB.eye(n)[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) throw new Error('matrix is singular');
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map(r => r.slice(n));
};
RB.det = function (A) {
  const n = A.length, M = A.map(r => r.slice()); let d = 1;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return 0;
    if (p !== c) { [M[c], M[p]] = [M[p], M[c]]; d = -d; }
    d *= M[c][c];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let j = c; j < n; j++) M[r][j] -= f * M[c][j]; }
  }
  return d;
};
RB.rank = function (A, tol) {
  tol = tol || 1e-9; const M = A.map(r => r.slice()); const m = M.length, n = M[0].length; let rank = 0;
  for (let c = 0; c < n && rank < m; c++) {
    let p = rank; for (let r = rank + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < tol) continue;
    [M[rank], M[p]] = [M[p], M[rank]];
    for (let r = rank + 1; r < m; r++) { const f = M[r][c] / M[rank][c]; for (let j = c; j < n; j++) M[r][j] -= f * M[rank][j]; }
    rank++;
  }
  return rank;
};
RB.pinv = function (A) {
  const m = A.length, n = A[0].length, At = RB.T(A);
  if (m === n && Math.abs(RB.det(A)) > 1e-12) return { P: RB.inv(A), kind: 'inverse J⁻¹ (square, non-singular)' };
  if (m < n) return { P: RB.mul(At, RB.inv(RB.mul(A, At))), kind: 'right pseudo-inverse Jᵀ(JJᵀ)⁻¹ (m &lt; n)' };
  return { P: RB.mul(RB.inv(RB.mul(At, A)), At), kind: 'left pseudo-inverse (JᵀJ)⁻¹Jᵀ (m &gt; n, least squares)' };
};
RB.solve = (A, b) => RB.mul(RB.inv(A), b);

/* ---------- rotations & homogeneous transforms ---------- */
RB.rot = function (axis, deg) {
  const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R);
  if (axis === 'x') return [[1, 0, 0], [0, c, -s], [0, s, c]];
  if (axis === 'y') return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
  if (axis === 'z') return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  throw new Error('axis must be x, y or z');
};
RB.H = function (R, p) { p = p || [0, 0, 0]; return [[...R[0], p[0]], [...R[1], p[1]], [...R[2], p[2]], [0, 0, 0, 1]]; };
RB.Rof = H => H.slice(0, 3).map(r => r.slice(0, 3));
RB.pof = H => H.slice(0, 3).map(r => r[3]);
RB.Hrot = (axis, deg) => RB.H(RB.rot(axis, deg));
RB.Htrans = (axis, d) => RB.H(RB.eye(3), { x: [d, 0, 0], y: [0, d, 0], z: [0, 0, d] }[axis]);
RB.Hinv = function (H) { const Rt = RB.T(RB.Rof(H)); const p = RB.mul(Rt, RB.pof(H)).map(x => -x); return RB.H(Rt, p); };
RB.rodrigues = function (k, deg) {
  k = RB.unit(k); const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R), v = 1 - c, [x, y, z] = k;
  return [[x * x * v + c, x * y * v - z * s, x * z * v + y * s], [x * y * v + z * s, y * y * v + c, y * z * v - x * s], [x * z * v - y * s, y * z * v + x * s, z * z * v + c]];
};
/* composition of elementary operations; each op: {kind:'rot'|'trans', axis, value, ref:'world'|'current'} or {kind:'axis', k:[..], value, ref} */
RB.compose = function (ops) {
  let H = RB.eye(4); const steps = [];
  for (const op of ops) {
    let E;
    if (op.kind === 'rot') E = RB.Hrot(op.axis, op.value);
    else if (op.kind === 'trans') E = RB.Htrans(op.axis, op.value);
    else if (op.kind === 'axis') E = RB.H(RB.rodrigues(op.k, op.value));
    H = op.ref === 'world' ? RB.mul(E, H) : RB.mul(H, E);
    steps.push({ op, E, H });
  }
  return { H, steps };
};
/* roll-pitch-yaw: R = Rz(phi) Ry(theta) Rx(psi) */
RB.rpyFromR = function (R) {
  const r11 = R[0][0], r21 = R[1][0], r31 = R[2][0], r32 = R[2][1], r33 = R[2][2], r12 = R[0][1], r22 = R[1][1];
  const cth = Math.hypot(r11, r21), out = [];
  if (cth > 1e-9) {
    for (const sgn of [1, -1]) {
      const c = sgn * cth, th = Math.atan2(-r31, c);
      out.push({ phi: Math.atan2(r21 / c, r11 / c) * R2D, theta: th * R2D, psi: Math.atan2(r32 / c, r33 / c) * R2D });
    }
    return { sols: out, singular: false };
  }
  if (-r31 > 0) return { singular: true, note: 'θ = +90°: only ψ − φ = atan2(r12, r22) is determined', theta: 90, diff: Math.atan2(r12, r22) * R2D };
  return { singular: true, note: 'θ = −90°: only ψ + φ = atan2(−r12, r22) is determined', theta: -90, sum: Math.atan2(-r12, r22) * R2D };
};
RB.Rrpy = (phi, theta, psi) => RB.mul(RB.mul(RB.rot('z', phi), RB.rot('y', theta)), RB.rot('x', psi));
/* ZYZ Euler: R = Rz(phi) Ry(theta) Rz(psi) */
RB.zyzFromR = function (R) {
  const r13 = R[0][2], r23 = R[1][2], r33 = R[2][2], r31 = R[2][0], r32 = R[2][1], r11 = R[0][0], r12 = R[0][1];
  const sth = Math.hypot(r13, r23);
  if (sth > 1e-9) {
    const a = { theta: Math.atan2(sth, r33) * R2D, phi: Math.atan2(r23, r13) * R2D, psi: Math.atan2(r32, -r31) * R2D };
    const b = { theta: Math.atan2(-sth, r33) * R2D, phi: Math.atan2(-r23, -r13) * R2D, psi: Math.atan2(-r32, r31) * R2D };
    return { sols: [a, b], singular: false };
  }
  if (r33 > 0) return { singular: true, note: 'θ = 0: only φ + ψ = atan2(−r12, r11) is determined', sum: Math.atan2(-r12, r11) * R2D };
  return { singular: true, note: 'θ = 180°: only φ − ψ = atan2(−r12, −r11) is determined', diff: Math.atan2(-r12, -r11) * R2D };
};
RB.Rzyz = (phi, theta, psi) => RB.mul(RB.mul(RB.rot('z', phi), RB.rot('y', theta)), RB.rot('z', psi));
RB.axisAngleFromR = function (R) {
  const tr = R[0][0] + R[1][1] + R[2][2];
  const th = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
  if (Math.abs(Math.sin(th)) > 1e-9) {
    const k = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]].map(x => x / (2 * Math.sin(th)));
    return { theta: th * R2D, k };
  }
  if (th < 1e-9) return { theta: 0, k: [NaN, NaN, NaN], note: 'identity: axis undefined' };
  const k = [Math.sqrt(Math.max(0, (R[0][0] + 1) / 2)), Math.sqrt(Math.max(0, (R[1][1] + 1) / 2)), Math.sqrt(Math.max(0, (R[2][2] + 1) / 2))];
  if (R[0][1] < 0) k[1] = -k[1]; if (R[0][2] < 0) k[2] = -k[2];
  return { theta: 180, k };
};
RB.isRotation = function (R, tol) {
  tol = tol || 1e-3; const I = RB.mul(RB.T(R), R);
  let err = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) err = Math.max(err, Math.abs(I[i][j] - (i === j)));
  return { orth: err, det: RB.det(R), ok: err < tol && Math.abs(RB.det(R) - 1) < tol };
};

/* ---------- Denavit–Hartenberg ---------- */
RB.dhA = function (thDeg, d, a, alDeg) {
  const ct = Math.cos(thDeg * D2R), st = Math.sin(thDeg * D2R), ca = Math.cos(alDeg * D2R), sa = Math.sin(alDeg * D2R);
  const c = x => Math.abs(x) < 1e-15 ? 0 : x;
  return [[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1]].map(r => r.map(c));
};
/* rows: [{type:'R'|'P', theta, d, a, alpha}] with joint value already included */
RB.fk = function (rows) {
  const As = rows.map(r => RB.dhA(r.theta, r.d, r.a, r.alpha));
  const Ts = [RB.eye(4)]; for (const A of As) Ts.push(RB.mul(Ts[Ts.length - 1], A));
  return { As, Ts, T: Ts[Ts.length - 1] };
};
/* geometric Jacobian for point at origin of frame n (or a point p in base coords) */
RB.jacobian = function (rows, Ts, p) {
  const n = rows.length; const on = p || RB.pof(Ts[n]);
  const J = RB.zeros(6, n);
  for (let i = 0; i < n; i++) {
    const z = RB.Rof(Ts[i]).map(r => r[2]), o = RB.pof(Ts[i]);
    let Jv, Jw;
    if (rows[i].type === 'P') { Jv = z; Jw = [0, 0, 0]; }
    else { Jv = RB.cross(z, RB.sub(on, o)); Jw = z; }
    for (let k = 0; k < 3; k++) { J[k][i] = Jv[k]; J[k + 3][i] = Jw[k]; }
  }
  return J;
};
/* DH parameters from a full or partial A matrix. A entries may be null (unknown). */
RB.dhFromA = function (A) {
  const g = (i, j) => (A[i] && A[i][j] != null && isFinite(A[i][j])) ? A[i][j] : null;
  const log = []; let th = null, al = null, a = null, d = g(2, 3);
  if (d != null) log.push('d = r34 = ' + RB.f(d));
  if (g(0, 0) != null && g(1, 0) != null) { th = Math.atan2(g(1, 0), g(0, 0)); log.push('θ = atan2(r21, r11) = atan2(' + RB.f(g(1, 0)) + ', ' + RB.f(g(0, 0)) + ')'); }
  else if (g(0, 3) != null && g(1, 3) != null && Math.hypot(g(0, 3), g(1, 3)) > 1e-12) { th = Math.atan2(g(1, 3), g(0, 3)); log.push('θ = atan2(r24, r14) = atan2(' + RB.f(g(1, 3)) + ', ' + RB.f(g(0, 3)) + ')   (assumes a > 0)'); }
  if (g(2, 1) != null && g(2, 2) != null) { al = Math.atan2(g(2, 1), g(2, 2)); log.push('α = atan2(r32, r33) = atan2(' + RB.f(g(2, 1)) + ', ' + RB.f(g(2, 2)) + ')'); }
  else if (th != null) {
    const st = Math.sin(th), ct = Math.cos(th); let sa = g(2, 1), ca = g(2, 2);
    if (sa == null && g(0, 2) != null && Math.abs(st) > 1e-9) { sa = g(0, 2) / st; log.push('sin α = r13 / sin θ = ' + RB.f(sa)); }
    if (sa == null && g(1, 2) != null && Math.abs(ct) > 1e-9) { sa = -g(1, 2) / ct; log.push('sin α = −r23 / cos θ = ' + RB.f(sa)); }
    if (ca == null && g(1, 1) != null && Math.abs(ct) > 1e-9) { ca = g(1, 1) / ct; log.push('cos α = r22 / cos θ = ' + RB.f(ca)); }
    if (ca == null && g(0, 1) != null && Math.abs(st) > 1e-9) { ca = -g(0, 1) / st; log.push('cos α = −r12 / sin θ = ' + RB.f(ca)); }
    if (sa != null && ca != null) { al = Math.atan2(sa, ca); log.push('α = atan2(sin α, cos α)'); }
    else if (sa != null) { al = Math.asin(Math.max(-1, Math.min(1, sa))); log.push('α = asin(sin α) (cos α sign unknown, assumed ≥ 0)'); }
    else if (ca != null) { al = Math.acos(Math.max(-1, Math.min(1, ca))); log.push('α = acos(cos α) (sin α sign unknown, assumed ≥ 0)'); }
  }
  if (th != null) {
    if (g(0, 3) != null && g(1, 3) != null) { a = g(0, 3) * Math.cos(th) + g(1, 3) * Math.sin(th); log.push('a = r14 cos θ + r24 sin θ = ' + RB.f(a)); }
    else if (g(0, 3) != null && Math.abs(Math.cos(th)) > 1e-9) { a = g(0, 3) / Math.cos(th); log.push('a = r14 / cos θ = ' + RB.f(a)); }
    else if (g(1, 3) != null && Math.abs(Math.sin(th)) > 1e-9) { a = g(1, 3) / Math.sin(th); log.push('a = r24 / sin θ = ' + RB.f(a)); }
  }
  const wrap = x => { let v = x * R2D; while (v < -1e-9) v += 360; while (v >= 360 - 1e-9) v -= 360; return v; };
  const res = { theta: th == null ? null : wrap(th), alpha: al == null ? null : wrap(al), a, d, log };
  if (th != null && al != null && a != null && d != null) res.A = RB.dhA(res.theta, d, a, res.alpha);
  return res;
};

/* ---------- inverse kinematics ---------- */
RB.ikRR = function (a1, a2, x, y) {
  const r2 = x * x + y * y; const c2 = (r2 - a1 * a1 - a2 * a2) / (2 * a1 * a2);
  if (Math.abs(c2) > 1 + 1e-12) return { reachable: false, c2 };
  const cc = Math.max(-1, Math.min(1, c2)); const sols = [];
  for (const sgn of [1, -1]) {
    const s2 = sgn * Math.sqrt(1 - cc * cc); const t2 = Math.atan2(s2, cc);
    const t1 = Math.atan2(y, x) - Math.atan2(a2 * s2, a1 + a2 * cc);
    sols.push({ name: sgn > 0 ? 'θ₂ &gt; 0 (“elbow down” in the course solutions)' : 'θ₂ &lt; 0 (“elbow up”)', t1: normDeg(t1 * R2D), t2: t2 * R2D, s2 });
  }
  return { reachable: true, c2, r: Math.sqrt(r2), sols };
};
function normDeg(v) { while (v > 180) v -= 360; while (v <= -180) v += 360; return v; }
RB.normDeg = normDeg;
/* R–P arm: x = a c1 + d s1, y = a s1 − d c1 (re-exam May 2025 form). sgn selects sign of the offset term. */
RB.ikRP = function (a, x, y) {
  const r2 = x * x + y * y, d2 = r2 - a * a;
  if (d2 < 0) return { reachable: false };
  const out = [];
  for (const d of [Math.sqrt(d2), -Math.sqrt(d2)]) {
    const t = Math.atan2(y, x) - Math.atan2(-d, a);
    out.push({ d, t1: normDeg(t * R2D) });
  }
  return { reachable: true, sols: out };
};

/* numeric inverse kinematics for a DH chain.
   rows: DH rows (joint value = initial guess). target: {p:[x|null,y|null,z|null], R: 3x3 or null}.
   opts: {starts, constraints:[{i, op, v}], seed} ; returns distinct solutions sorted. */
RB.ikNumeric = function (rows, target, opts) {
  opts = opts || {}; const n = rows.length;
  const L = Math.max(1e-9, rows.reduce((s, r) => s + Math.abs(r.a) + Math.abs(r.d), 0) + (target.p ? RB.norm(target.p.map(x => x || 0)) : 0));
  const setQ = q => rows.map((r, i) => Object.assign({}, r, r.type === 'R' ? { theta: q[i] } : { d: q[i] }));
  const q0 = rows.map(r => r.type === 'R' ? r.theta : r.d);
  const resid = q => {
    const T = RB.fk(setQ(q)).T, p = RB.pof(T), e = [];
    if (target.p) target.p.forEach((t, k) => { if (t != null) e.push(p[k] - t); });
    if (target.R) { const R = RB.Rof(T); for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) e.push(L * 0.5 * (R[k][c] - target.R[k][c])); }
    return e;
  };
  // scale: work in radians for revolute and units of L for prismatic
  const toX = q => q.map((v, i) => rows[i].type === 'R' ? v * D2R : v / L);
  const toQ = x => x.map((v, i) => rows[i].type === 'R' ? v * R2D : v * L);
  const F = x => resid(toQ(x));
  let seed = opts.seed || 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const x0q = toX(q0);
  const randX = () => rows.map(r => r.type === 'R' ? (rnd() * 2 - 1) * Math.PI : (rnd() * 2 - 1) * 1.5);
  // joints that never move the target quantities (e.g. last revolute joint for a position-only target) are frozen
  const frozen = rows.map(() => true);
  for (let k = 0; k < 6; k++) { const xr = k ? randX() : x0q, e0 = F(xr); for (let j = 0; j < n; j++) { if (!frozen[j]) continue; const xp = xr.slice(); xp[j] += 1e-3; const ep = F(xp); if (ep.some((v, i) => Math.abs(v - e0[i]) > 1e-9 * L)) frozen[j] = false; } }
  const starts = [x0q];
  const nS = opts.starts || 80;
  for (let k = 1; k < nS; k++) starts.push(randX().map((v, j) => frozen[j] ? x0q[j] : v));
  const sols = [];
  const tol = 1e-9 * L;
  for (const x0 of starts) {
    let x = x0.slice(), e = F(x), err = RB.norm(e), lam = 1e-3;
    for (let it = 0; it < 300 && err > tol; it++) {
      const m = e.length, J = RB.zeros(m, n), h = 1e-7;
      for (let j = 0; j < n; j++) { if (frozen[j]) continue; const xp = x.slice(); xp[j] += h; const ep = F(xp); for (let k = 0; k < m; k++) J[k][j] = (ep[k] - e[k]) / h; }
      const JT = RB.T(J), A = RB.mul(JT, J); for (let j = 0; j < n; j++) A[j][j] += lam * (1 + A[j][j]);
      let dx; try { dx = RB.solve(A, RB.mul(JT, e)); } catch (er) { break; }
      const xn = x.map((v, j) => v - dx[j]), en = F(xn), errn = RB.norm(en);
      if (errn < err) { x = xn; e = en; err = errn; lam = Math.max(lam / 3, 1e-12); } else { lam *= 4; if (lam > 1e8) break; }
    }
    if (err > 1e-6 * L) continue;
    const q = toQ(x).map((v, i) => rows[i].type === 'R' ? normDeg(v) : v);
    if (sols.some(s => s.q.every((v, i) => Math.abs(rows[i].type === 'R' ? normDeg(v - q[i]) : v - q[i]) < (rows[i].type === 'R' ? 1e-3 : 1e-5 * L)))) continue;
    sols.push({ q, err });
  }
  const cons = opts.constraints || [];
  const ok = q => cons.every(c => { const v = q[c.i]; return c.op === '>' ? v > c.v : c.op === '<' ? v < c.v : c.op === '>=' ? v >= c.v : v <= c.v; });
  const dist = q => q.reduce((s, v, i) => s + Math.abs(rows[i].type === 'R' ? normDeg(v - q0[i]) * D2R : (v - q0[i]) / L), 0);
  sols.forEach(s => { s.ok = ok(s.q); s.dist = dist(s.q); });
  sols.sort((a, b) => (b.ok - a.ok) || (a.dist - b.dist));
  const active = frozen.filter(x => !x).length;
  return { sols, frozen, redundant: active > (target.p ? target.p.filter(t => t != null).length : 0) + (target.R ? 3 : 0) };
};

/* ---------- trajectories ---------- */
RB.polyTraj = function (order, tA, tB, A, B) {
  // A,B: [q, v, a]; order 3 uses q,v; order 5 uses q,v,a
  const rowsFor = (t, k) => {
    const r = []; for (let p = 0; p <= order; p++) {
      let c = 1, e = p; for (let i = 0; i < k; i++) { c *= e; e--; }
      r.push(e < 0 ? 0 : c * Math.pow(t, e));
    } return r;
  };
  const nc = order === 3 ? 2 : 3; const M = [], b = [];
  for (let k = 0; k < nc; k++) { M.push(rowsFor(tA, k)); b.push(A[k]); }
  for (let k = 0; k < nc; k++) { M.push(rowsFor(tB, k)); b.push(B[k]); }
  const c = RB.solve(M, b);
  return { M, b, c };
};
RB.polyval = (c, t) => c.reduce((s, ck, k) => s + ck * Math.pow(t, k), 0); // ascending
RB.polyder = c => c.slice(1).map((ck, k) => ck * (k + 1));
/* piecewise profile integrator. segs: [{t0:fn(T), t1:fn(T), f:fn(t,T)}], mode 'jerk'|'acc'. */
RB.profile = function (segs, mode, T, init, nPer) {
  nPer = nPer || 1500;
  let s = init[0], v = init[1], a = init[2] || 0;
  const pts = [], marks = [];
  const rhs = (t, st, f) => mode === 'jerk' ? [st[1], st[2], f(t, T)] : [st[1], f(t, T)];
  let state = mode === 'jerk' ? [s, v, a] : [s, v];
  for (const sg of segs) {
    const t0 = sg.t0(0, T), t1 = sg.t1(0, T);
    if (t1 < t0 - 1e-12) throw new Error('segment end before start (T = ' + RB.f(T) + ')');
    const n = Math.max(1, Math.ceil(nPer)), h = (t1 - t0) / n;
    const push = (t, st) => {
      const acc = mode === 'jerk' ? st[2] : sg.f(t, T);
      pts.push({ t, s: st[0], v: st[1], a: acc, j: mode === 'jerk' ? sg.f(t, T) : null });
    };
    push(t0, state);
    for (let i = 0; i < n && h > 0; i++) {
      const t = t0 + i * h;
      const k1 = rhs(t, state, sg.f), s2 = state.map((x, q) => x + h / 2 * k1[q]);
      const k2 = rhs(t + h / 2, s2, sg.f), s3 = state.map((x, q) => x + h / 2 * k2[q]);
      const k3 = rhs(t + h / 2, s3, sg.f), s4 = state.map((x, q) => x + h * k3[q]);
      const k4 = rhs(t + h, s4, sg.f);
      state = state.map((x, q) => x + h / 6 * (k1[q] + 2 * k2[q] + 2 * k3[q] + k4[q]));
      push(t + h, state);
    }
    marks.push({ t0, t1, s: state[0], v: state[1], a: mode === 'jerk' ? state[2] : sg.f(t1, T) });
  }
  if (mode === 'acc') { // numeric jerk
    for (let i = 0; i < pts.length; i++) {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)];
      pts[i].j = q.t - p.t > 1e-12 ? (q.a - p.a) / (q.t - p.t) : 0;
    }
  }
  return { pts, marks, end: pts[pts.length - 1] };
};
RB.bisect = function (f, lo, hi, tol) {
  let flo = f(lo), fhi = f(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2, fm = f(m);
    if (Math.abs(fm) < (tol || 1e-12) || (hi - lo) < 1e-13 * Math.max(1, Math.abs(m))) return m;
    if (flo * fm <= 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; }
  }
  return (lo + hi) / 2;
};
RB.findRoot = function (f, lo, hi, n) { // scan for first sign change then bisect
  n = n || 400; const useLog = lo > 0 && hi / lo > 100;
  let prevX = lo, prevF; try { prevF = f(lo); } catch (e) { prevF = NaN; }
  for (let i = 1; i <= n; i++) {
    const x = useLog ? lo * Math.pow(hi / lo, i / n) : lo + (hi - lo) * i / n;
    let fx; try { fx = f(x); } catch (e) { fx = NaN; }
    if (isFinite(prevF) && isFinite(fx) && prevF * fx <= 0) return RB.bisect(f, prevX, x);
    prevX = x; prevF = fx;
  }
  return null;
};

/* ---------- complex & polynomials (descending coefficients) ---------- */
const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
  abs: a => Math.hypot(a[0], a[1])
};
RB.C = C;
const P = {};
P.trim = p => { let i = 0; const mx = Math.max(1e-300, ...p.map(Math.abs)); while (i < p.length - 1 && Math.abs(p[i]) <= 1e-13 * mx) i++; return p.slice(i); };
P.add = (a, b) => { const n = Math.max(a.length, b.length); const r = Array(n).fill(0); a.forEach((x, i) => r[n - a.length + i] += x); b.forEach((x, i) => r[n - b.length + i] += x); return P.trim(r); };
P.scale = (a, k) => a.map(x => x * k);
P.sub = (a, b) => P.add(a, P.scale(b, -1));
P.mul = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => r[i + j] += x * y)); return P.trim(r); };
P.evalC = (p, z) => p.reduce((acc, c) => C.add(C.mul(acc, z), [c, 0]), [0, 0]);
P.eval = (p, x) => p.reduce((acc, c) => acc * x + c, 0);
P.isZero = p => p.every(x => Math.abs(x) < 1e-300) || (p.length === 1 && p[0] === 0);
P.roots = function (p) {
  p = P.trim(p); const n = p.length - 1; if (n < 1) return [];
  let zeros = 0; while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-14 * Math.max(...p.map(Math.abs))) { p = p.slice(0, -1); zeros++; }
  const out = Array.from({ length: zeros }, () => [0, 0]);
  const m = p.length - 1; if (m === 0) return out;
  const a = p.map(x => x / p[0]);
  if (m === 1) return out.concat([[-a[1], 0]]);
  if (m === 2) {
    const disc = a[1] * a[1] - 4 * a[2];
    if (disc >= 0) { const s = Math.sqrt(disc); const r1 = (-a[1] - Math.sign(a[1] || 1) * s) / 2; const r2 = Math.abs(r1) > 0 ? a[2] / r1 : (-a[1] + s) / 2; return out.concat([[r1, 0], [r2, 0]].sort((x, y) => y[0] - x[0])); }
    const s = Math.sqrt(-disc) / 2; return out.concat([[-a[1] / 2, s], [-a[1] / 2, -s]]);
  }
  // Durand–Kerner
  const R = 1 + Math.max(...a.slice(1).map(Math.abs));
  let z = Array.from({ length: m }, (_, k) => [R * 0.9 * Math.cos(2 * Math.PI * k / m + 0.4), R * 0.9 * Math.sin(2 * Math.PI * k / m + 0.4)]);
  for (let it = 0; it < 2000; it++) {
    let delta = 0;
    z = z.map((zi, i) => {
      let den = [1, 0]; z.forEach((zj, j) => { if (j !== i) den = C.mul(den, C.sub(zi, zj)); });
      const step = C.div(P.evalC(a, zi), den); delta = Math.max(delta, C.abs(step)); return C.sub(zi, step);
    });
    if (delta < 1e-14 * R) break;
  }
  // polish with Newton and clean tiny imaginary parts
  const dp = a.slice(0, -1).map((c, i) => c * (m - i));
  z = z.map(zi => { for (let k = 0; k < 5; k++) { const d = P.evalC(dp, zi); if (C.abs(d) < 1e-300) break; zi = C.sub(zi, C.div(P.evalC(a, zi), d)); } return zi; });
  z = z.map(zi => Math.abs(zi[1]) < 1e-9 * Math.max(1, C.abs(zi)) ? [zi[0], 0] : zi);
  return out.concat(z.sort((x, y) => y[0] - x[0] || y[1] - x[1]));
};
P.fromRoots = function (rs, k) {
  let p = [[k || 1, 0]];
  for (const r of rs) { // multiply by (s - r) in complex
    const q = Array(p.length + 1).fill(0).map(() => [0, 0]);
    p.forEach((c, i) => { q[i] = C.add(q[i], c); q[i + 1] = C.sub(q[i + 1], C.mul(c, r)); });
    p = q;
  }
  return p.map(c => c[0]);
};
RB.P = P;
/* rational functions {n, d} */
const Rf = {};
Rf.make = (n, d) => ({ n: P.trim(n), d: P.trim(d || [1]) });
Rf.add = (A, B) => Rf.make(P.add(P.mul(A.n, B.d), P.mul(B.n, A.d)), P.mul(A.d, B.d));
Rf.sub = (A, B) => Rf.make(P.sub(P.mul(A.n, B.d), P.mul(B.n, A.d)), P.mul(A.d, B.d));
Rf.mul = (A, B) => Rf.make(P.mul(A.n, B.n), P.mul(A.d, B.d));
Rf.div = (A, B) => { if (P.trim(B.n).every(x => x === 0)) throw new Error('division by zero transfer function'); return Rf.make(P.mul(A.n, B.d), P.mul(A.d, B.n)); };
Rf.neg = A => Rf.make(P.scale(A.n, -1), A.d);
Rf.pow = (A, k) => { let r = Rf.make([1], [1]); const b = k < 0 ? Rf.div(Rf.make([1]), A) : A; for (let i = 0; i < Math.abs(k); i++) r = Rf.mul(r, b); return r; };
Rf.feedback = (G, H) => Rf.div(G, Rf.add(Rf.make([1]), Rf.mul(G, H || Rf.make([1]))));
Rf.isZero = A => A.n.every(x => Math.abs(x) < 1e-300);
/* cancel common roots and normalize so that the denominator is monic */
Rf.simplify = function (A) {
  let n = P.trim(A.n), d = P.trim(A.d);
  if (n.every(x => x === 0)) return Rf.make([0], [1]);
  const zn = P.roots(n), zd = P.roots(d); const kn = n[0], kd = d[0];
  const used = new Array(zd.length).fill(false), keepN = [];
  for (const z of zn) {
    let hit = -1;
    for (let j = 0; j < zd.length; j++) if (!used[j] && C.abs(C.sub(z, zd[j])) < 1e-6 * Math.max(1, C.abs(z))) { hit = j; break; }
    if (hit >= 0) used[hit] = true; else keepN.push(z);
  }
  const keepD = zd.filter((_, j) => !used[j]);
  const nn = P.fromRoots(keepN, kn / kd), dd = P.fromRoots(keepD, 1);
  const clean = p => p.map(x => Math.abs(x) < 1e-12 * Math.max(1, ...p.map(Math.abs)) ? 0 : x);
  return Rf.make(clean(nn), clean(dd));
};
/* value at s = 0 with cancellation of s factors: returns number, Infinity or NaN */
Rf.at0 = function (A) {
  let n = P.trim(A.n), d = P.trim(A.d);
  const tz = p => { let k = 0; while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-12 * Math.max(...p.map(Math.abs))) { p = p.slice(0, -1); k++; } return [p, k]; };
  if (n.every(x => x === 0)) return 0;
  const [n2, kn] = tz(n), [d2, kd] = tz(d);
  if (kn > kd) return 0;
  if (kn < kd) return Infinity * Math.sign(n2[n2.length - 1] / d2[d2.length - 1]);
  return n2[n2.length - 1] / d2[d2.length - 1];
};
Rf.order = A => ({ num: P.trim(A.n).length - 1, den: P.trim(A.d).length - 1 });
RB.Rf = Rf;

/* parse rational expressions in s: + - * / ^int, parentheses, names, feedback(G,H), series(a,b), parallel(a,b) */
RB.parseTF = function (src, env) {
  env = env || {};
  const s = String(src).replace(/[−–]/g, '-').replace(/·|×/g, '*').replace(/π/g, 'pi');
  const toks = []; const re = /\s*(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z0-9_]*|\*\*|[+\-*/^(),])/y;
  let m, pos = 0;
  while (pos < s.length) {
    re.lastIndex = pos; m = re.exec(s);
    if (!m) { if (/^\s*$/.test(s.slice(pos))) break; throw new Error('cannot read "' + s.slice(pos, pos + 10) + '"'); }
    toks.push(m[1] === '**' ? '^' : m[1]); pos = re.lastIndex;
  }
  let i = 0; const peek = () => toks[i], next = () => toks[i++];
  const isNum = t => t != null && /^[\d.]/.test(t), isId = t => t != null && /^[A-Za-z_]/.test(t);
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const op = next(); const r = term(); v = op === '+' ? Rf.add(v, r) : Rf.sub(v, r); } return v; }
  function term() {
    let v = unary();
    for (;;) {
      if (peek() === '*' || peek() === '/') { const op = next(); const r = unary(); v = op === '*' ? Rf.mul(v, r) : Rf.div(v, r); }
      else if (isNum(peek()) || isId(peek()) || peek() === '(') { v = Rf.mul(v, unary()); } // implicit multiplication
      else break;
    }
    return v;
  }
  function unary() { if (peek() === '-') { next(); return Rf.neg(unary()); } if (peek() === '+') { next(); return unary(); } return power(); }
  function power() {
    const b = primary();
    if (peek() === '^') { next(); let sg = 1; if (peek() === '-') { next(); sg = -1; } const e = next(); if (!isNum(e) || !Number.isInteger(+e)) throw new Error('only integer powers are allowed'); return Rf.pow(b, sg * +e); }
    return b;
  }
  function primary() {
    const t = next();
    if (t == null) throw new Error('unexpected end of expression');
    if (isNum(t)) return Rf.make([+t]);
    if (t === '(') { const v = expr(); if (next() !== ')') throw new Error('missing )'); return v; }
    if (isId(t)) {
      if (peek() === '(' && ['feedback', 'series', 'parallel', 'sqrt', 'exp'].includes(t)) {
        next(); const args = [expr()]; while (peek() === ',') { next(); args.push(expr()); } if (next() !== ')') throw new Error('missing )');
        if (t === 'feedback') return Rf.feedback(args[0], args[1]);
        if (t === 'series') return args.reduce(Rf.mul);
        if (t === 'parallel') return args.reduce(Rf.add);
        const c = constOf(args[0]); return Rf.make([t === 'sqrt' ? Math.sqrt(c) : Math.exp(c)]);
      }
      if (t === 's') return Rf.make([1, 0]);
      if (t === 'pi') return Rf.make([Math.PI]);
      if (t in env) return env[t];
      throw new Error('unknown name "' + t + '"');
    }
    throw new Error('unexpected "' + t + '"');
  }
  function constOf(A) { const o = Rf.order(A); if (o.num !== 0 || o.den !== 0) throw new Error('function argument must be a constant'); return A.n[0] / A.d[0]; }
  const v = expr(); if (i < toks.length) throw new Error('unexpected "' + toks[i] + '"');
  return v;
};
/* parse "Kp = 2, Ki = 0.5" style parameter lists or lines "G1 = 1/(s+1)" into an env (each may reference earlier) */
RB.parseDefs = function (src, env) {
  env = Object.assign({}, env || {});
  const lines = String(src).split(/\n|;|,(?![^(]*\))/).map(l => l.trim()).filter(l => l && !l.startsWith('%') && !l.startsWith('#'));
  for (const l of lines) {
    const m = l.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    if (!m) throw new Error('expected "name = value" in "' + l + '"');
    env[m[1]] = RB.parseTF(m[2], env);
  }
  return env;
};

/* ---------- linear system step response ---------- */
RB.step = function (A, opts) {
  opts = opts || {}; A = Rf.make(A.n, A.d);
  const d = A.d.map(x => x / A.d[0]), n0 = A.n.map(x => x / A.d[0]);
  const N = d.length - 1;
  if (n0.length - 1 > N) throw new Error('improper transfer function (more zeros than poles): no step response');
  const n = Array(N + 1 - n0.length).fill(0).concat(n0);
  const Dff = n[0]; const b = n.slice(1).map((x, i) => x - Dff * d[i + 1]); // strictly proper part numerators
  const poles = P.roots(A.d);
  let tEnd = opts.tEnd;
  const slow = Math.min(...poles.map(p => Math.abs(p[0])).filter(x => x > 1e-9), Infinity);
  const fast = Math.max(...poles.map(C.abs), 1e-9);
  if (!tEnd) tEnd = isFinite(slow) ? Math.min(8 / slow, 1e4) : 10;
  if (poles.some(p => Math.abs(p[0]) < 1e-9) && !opts.tEnd) tEnd = Math.min(tEnd, 20);
  let h = Math.min(tEnd / 2000, 0.4 / fast); let steps = Math.ceil(tEnd / h);
  if (steps > 400000) { steps = 400000; h = tEnd / steps; }
  const amp = opts.amp == null ? 1 : opts.amp;
  // controllable canonical: x' = Ax + Bu, y = Cx + Du
  const f = (x) => { const dx = x.slice(1); let last = amp; for (let i = 0; i < N; i++) last -= d[N - i] * x[i]; dx.push(last); return dx; };
  const y = x => { let v = Dff * amp; for (let i = 0; i < N; i++) v += b[N - 1 - i] * x[i]; return v; };
  let x = Array(N).fill(0); const pts = [{ t: 0, y: y(x) }]; const every = Math.max(1, Math.floor(steps / 1500));
  for (let k = 1; k <= steps; k++) {
    const k1 = f(x), k2 = f(x.map((v, i) => v + h / 2 * k1[i])), k3 = f(x.map((v, i) => v + h / 2 * k2[i])), k4 = f(x.map((v, i) => v + h * k3[i]));
    x = x.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (k % every === 0 || k === steps) { const yy = y(x); pts.push({ t: k * h, y: yy }); if (!isFinite(yy) || Math.abs(yy) > 1e12) break; }
  }
  return { pts, poles, tEnd };
};
RB.stepInfo = function (pts, yFinal) {
  if (yFinal == null || !isFinite(yFinal)) yFinal = pts[pts.length - 1].y;
  const ymax = Math.max(...pts.map(p => p.y)), ymin = Math.min(...pts.map(p => p.y));
  const sgn = yFinal >= 0 ? 1 : -1;
  const peak = sgn > 0 ? ymax : ymin;
  const os = Math.abs(yFinal) > 1e-12 ? Math.max(0, (peak - yFinal) / yFinal * 100) : NaN;
  const cross = lvl => { for (const p of pts) if (sgn * p.y >= sgn * lvl * yFinal) return p.t; return NaN; };
  const tr = cross(0.9) - cross(0.1);
  let ts = 0; for (let i = pts.length - 1; i >= 0; i--) if (Math.abs(pts[i].y - yFinal) > 0.02 * Math.abs(yFinal)) { ts = pts[Math.min(pts.length - 1, i + 1)].t; break; }
  const tp = pts.find(p => p.y === peak).t;
  return { overshoot: os, rise: tr, settling: ts, peak, tPeak: tp, yFinal };
};
RB.secondOrder = function (wn, z) {
  const poles = z < 1 ? [[-z * wn, wn * Math.sqrt(1 - z * z)], [-z * wn, -wn * Math.sqrt(1 - z * z)]]
    : [[-z * wn + wn * Math.sqrt(z * z - 1), 0], [-z * wn - wn * Math.sqrt(z * z - 1), 0]];
  const Mp = z < 1 ? Math.exp(-z * Math.PI / Math.sqrt(1 - z * z)) * 100 : 0;
  const tp = z < 1 ? Math.PI / (wn * Math.sqrt(1 - z * z)) : NaN;
  const ts2 = 4 / (z * wn);
  return { poles, Mp, tp, ts2, wd: z < 1 ? wn * Math.sqrt(1 - z * z) : 0 };
};

/* ---------- dynamics ---------- */
RB.boxInertia = (m, a, b, c) => ({ Ixx: m / 12 * (b * b + c * c), Iyy: m / 12 * (a * a + c * c), Izz: m / 12 * (a * a + b * b) });
RB.twoLink = function (p) {
  const { m1, m2, l1, lc1, lc2, I1, I2, g } = p; const [q1, q2] = p.q, [dq1, dq2] = p.dq, [ddq1, ddq2] = p.ddq;
  const a = I1 + I2 + m1 * lc1 * lc1 + m2 * (l1 * l1 + lc2 * lc2), b = m2 * l1 * lc2, d = I2 + m2 * lc2 * lc2;
  const c2 = Math.cos(q2), s2 = Math.sin(q2);
  let D = [[a + 2 * b * c2, d + b * c2], [d + b * c2, d]];
  if (p.Jm) D = [[D[0][0] + p.Jm[0], D[0][1]], [D[1][0], D[1][1] + p.Jm[1]]];
  const h = -b * s2; // c112 = -h, c121 = c211 = h, c221 = h
  const chr = { c111: 0, c121: h, c211: h, c221: h, c112: -h, c122: 0, c212: 0, c222: 0 };
  const Cq = [[h * dq2, h * (dq1 + dq2)], [-h * dq1, 0]];
  const Cdq = [h * (2 * dq1 * dq2 + dq2 * dq2), -h * dq1 * dq1];
  const gv = [(m1 * lc1 + m2 * l1) * g * Math.cos(q1) + m2 * lc2 * g * Math.cos(q1 + q2), m2 * lc2 * g * Math.cos(q1 + q2)];
  const Dqdd = RB.mul(D, [ddq1, ddq2]);
  const tau = [Dqdd[0] + Cdq[0] + gv[0], Dqdd[1] + Cdq[1] + gv[1]];
  return { a, b, d, D, chr, C: Cq, Cdq, g: gv, Dqdd, tau };
};

/* ---------- vision ---------- */
/* conv 'course': r = or − αx·λx/z, c = oc − αy·λy/z (Spong, used in recent DTU exams)
   conv 'plus':   r = or + αx·λx/z, c = oc + αy·λy/z (OpenCV-style u = px + fx·x/z, used in 2017 solution) */
RB.project = function (p, cam, conv) {
  const [x, y, z] = p; if (Math.abs(z) < 1e-15) throw new Error('point has z = 0 (on the focal plane)');
  const u = cam.lambda * x / z, v = cam.lambda * y / z; const sg = conv === 'plus' ? 1 : -1;
  return { u, v, r: cam.or + sg * cam.ax * u, c: cam.oc + sg * cam.ay * v };
};
RB.backproject = function (r, c, z, cam, conv) {
  const sg = conv === 'plus' ? 1 : -1;
  const u = sg * (r - cam.or) / cam.ax, v = sg * (c - cam.oc) / cam.ay;
  return { u, v, x: u * z / cam.lambda, y: v * z / cam.lambda, z };
};
/* frame from three points. mode 'axes': P0 origin, Px on x-axis, Py on y-axis (each normalised, z = x × y)
   mode 'plane': P0 origin, P1 on x-axis, P2 anywhere in xy-plane (Gram–Schmidt) */
RB.frame3 = function (P0, P1, P2, mode) {
  let vx = RB.unit(RB.sub(P1, P0)), vy, vz;
  if (mode === 'plane' || mode === 'ortho') { vz = RB.unit(RB.cross(vx, RB.sub(P2, P0))); vy = RB.cross(vz, vx); }
  else { vy = RB.unit(RB.sub(P2, P0)); vz = RB.cross(vx, vy); }
  const R = [[vx[0], vy[0], vz[0]], [vx[1], vy[1], vz[1]], [vx[2], vy[2], vz[2]]];
  return { vx, vy, vz, H: RB.H(R, P0), orthErr: Math.abs(RB.dot(vx, vy)) };
};

/* ---------- affine symbolic helpers (for frame-by-observation) ---------- */
/* an affine value is {sym: coef} with '' as constant key */
const Af = {};
Af.parse = function (src) {
  const s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/ℓ/g, 'l');
  if (s === '') return { '': 0 };
  const ids = (s.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []);
  if (ids.every(w => typeof FN[w] === 'function' || w === 'pi')) return { '': RB.num(s) };
  const out = {}; const re = /([+-]?)([0-9.]*(?:\/[0-9.]+)?)\*?([A-Za-z_][A-Za-z0-9_]*)?/y; let pos = 0;
  while (pos < s.length) {
    re.lastIndex = pos; const m = re.exec(s);
    if (!m || re.lastIndex === pos) throw new Error('cannot read "' + src + '" (use forms like a-d, 2b, 0.5*c+e)');
    pos = re.lastIndex;
    let k = m[2] === '' ? 1 : RB.num(m[2]); if (m[1] === '-') k = -k;
    const key = m[3] || ''; if (!m[3] && m[2] === '') throw new Error('cannot read "' + src + '"');
    out[key] = (out[key] || 0) + k;
  }
  return out;
};
Af.add = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; };
Af.scale = (a, k) => { const o = {}; for (const key in a) o[key] = a[key] * k; return o; };
Af.str = function (a) {
  const keys = Object.keys(a).filter(k => Math.abs(a[k]) > 1e-10).sort((x, y) => (x === '') - (y === '') || x.localeCompare(y));
  if (!keys.length) return '0';
  let s = '';
  keys.forEach((k, i) => {
    const c = a[k]; const neg = c < 0; const mag = Math.abs(c);
    const cs = k === '' ? RB.f(mag) : (Math.abs(mag - 1) < 1e-10 ? '' : RB.f(mag) + '·');
    s += (i === 0 ? (neg ? '−' : '') : (neg ? ' − ' : ' + ')) + cs + k;
  });
  return s;
};
Af.isConst = a => Object.keys(a).every(k => k === '' || Math.abs(a[k]) < 1e-10);
/* homogeneous with numeric R and affine p */
Af.Hmul = (A, B) => ({ R: RB.mul(A.R, B.R), p: [0, 1, 2].map(i => B.p.reduce((acc, pj, j) => Af.add(acc, Af.scale(pj, A.R[i][j])), A.p[i])) });
Af.Hinv = A => { const Rt = RB.T(A.R); return { R: Rt, p: [0, 1, 2].map(i => A.p.reduce((acc, pj, j) => Af.add(acc, Af.scale(pj, -Rt[i][j])), {})) }; };
RB.Af = Af;
/* parse an axis expression like "-z0", "0.6y-0.8z", "[0,0.6,-0.8]" to a vector in the parent frame */
RB.axisVec = function (src) {
  const s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-');
  if (/^\[|,/.test(s)) return RB.vec(s);
  const v = [0, 0, 0]; const re = /([+-]?)([0-9.]*(?:\/[0-9.]+)?(?:sqrt\([^)]*\)(?:\/[0-9.]+)?)?)\*?([xyz])[0-9]*/y; let pos = 0;
  while (pos < s.length) {
    re.lastIndex = pos; const m = re.exec(s);
    if (!m || re.lastIndex === pos) throw new Error('cannot read axis "' + src + '" (examples: -z0, y0, 0.6y0-0.8z0, [0,1,0])');
    pos = re.lastIndex; let k = m[2] === '' ? 1 : RB.num(m[2]); if (m[1] === '-') k = -k;
    v['xyz'.indexOf(m[3])] += k;
  }
  return v;
};

/* ---------- formatting ---------- */
RB.f = function (x, dp) {
  if (x == null) return '?';
  if (typeof x === 'string') return x;
  if (Array.isArray(x)) return '[' + x.map(v => RB.f(v, dp)).join(', ') + ']';
  if (!isFinite(x)) return x > 0 ? '∞' : (x < 0 ? '−∞' : 'NaN');
  dp = dp == null ? 4 : dp;
  if (Math.abs(x) < 0.5 * Math.pow(10, -dp - 2)) return '0';
  const ax = Math.abs(x);
  let s;
  if (ax !== 0 && (ax >= 1e6 || ax < 1e-4)) s = x.toExponential(Math.max(2, dp - 1)).replace(/\.?0+e/, 'e');
  else { s = x.toFixed(dp); if (s.includes('.')) s = s.replace(/\.?0+$/, ''); }
  if (s === '-0') s = '0';
  return s.replace(/^-/, '−');
};
RB.fc = function (z, dp) { // complex
  const re = RB.f(z[0], dp); if (Math.abs(z[1]) < 1e-12) return re;
  return (Math.abs(z[0]) < 1e-12 ? '' : re + ' ') + (z[1] < 0 ? '− ' : (Math.abs(z[0]) < 1e-12 ? '' : '+ ')) + RB.f(Math.abs(z[1]), dp) + 'j';
};
RB.fpoly = function (p, v, dp) {
  v = v || 's'; p = P.trim(p); const n = p.length - 1; const parts = [];
  p.forEach((c, i) => {
    if (Math.abs(c) < 1e-14) return; const e = n - i; const neg = c < 0, mag = Math.abs(c);
    const cs = (Math.abs(mag - 1) < 1e-12 && e > 0) ? '' : RB.f(mag, dp);
    const vs = e === 0 ? '' : (e === 1 ? v : v + '<sup>' + e + '</sup>');
    parts.push({ neg, t: cs + (cs && vs ? ' ' : '') + vs });
  });
  if (!parts.length) return '0';
  return parts.map((q, i) => (i === 0 ? (q.neg ? '−' : '') : (q.neg ? ' − ' : ' + ')) + q.t).join('');
};

if (typeof module !== 'undefined' && module.exports) module.exports = RB;
G.RB = RB;
})(typeof globalThis !== 'undefined' ? globalThis : this);
