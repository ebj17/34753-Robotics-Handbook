/* Inverse kinematics from the end-effector formulas (4th column of T_n^0), calc 'ikf'.
   Formulas are typed with letters (or built from a DH table with letters), constants are given values,
   and every solution for the unknown joint variables is found. The planar 2-link structure
   (x = l1 c1 + l2 c12, y = l1 s1 + l2 s12) gets the full analytic derivation; anything else is solved
   numerically from many starting points. Angles are in degrees (SY convention). Also appends the
   analytic derivation to the 'ik2r' calculator. Depends on SY, RB, UI, VZ, CALCS. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, SY = G.SY, VZ = G.VZ, CALCS = G.CALCS, f = RB.f, R = SY.R;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const tx = s => UI.tex(s);
const T = x => SY.tex(x);
const n4 = x => { const v = +(+x).toPrecision(4); return Math.abs(v) < 1e-12 ? '0' : String(v); };
const dg = x => n4(Math.abs(x) < 1e-9 ? 0 : x) + '^\\circ';
const normDeg = v => { v = ((v % 360) + 360) % 360; if (v > 180 + 1e-9) v -= 360; return v; };
const bmat = ents => '\\begin{bmatrix}' + ents.map(r => r.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
const byId = id => CALCS.find(c => c.id === id);

/* c1, s12, c_12 → cos(q1), sin(q1+q2) (prefix = the joint-variable letter in use) */
function shorthand(src, prefix, names) {
  return src.replace(/\b([cs])_?(\d+)\b/g, (m, cs, d) => names.has(m) ? m : (cs === 'c' ? 'cos' : 'sin') + '(' + d.split('').map(k => prefix + k).join('+') + ')');
}

/* l1c1 + l2c12 → l1*c1 + l2*c12, 2l1 → 2*l1, )( → )*( */
const implicitMul = src => src.replace(/(\d)(?=[a-zA-Z])/g, '$1*').replace(/\)(?=[a-zA-Z(0-9])/g, ')*');
/* parse one or more matrices: rows on lines (or ';'), entries by spaces; blank line or a "T.. =" line starts a new matrix */
function parseMats(src) {
  const mats = []; let cur = [], labels = [], lab = null;
  const flush = () => { if (cur.length) { mats.push(cur); labels.push(lab); } cur = []; lab = null; };
  String(src).replace(/;/g, '\n').split('\n').forEach(line => {
    let l = line.trim();
    const m = /^([A-Za-z][A-Za-z0-9_^{}]*)\s*=\s*(.*)$/.exec(l);
    if (m && !/[\s]/.test(m[1])) { flush(); lab = m[1]; l = m[2].trim(); }
    l = l.replace(/[\[\]]/g, ' ').trim();
    if (!l) { if (cur.length) flush(); return; }
    cur.push(RB.splitTop(l.replace(/,/g, ' ')));
  });
  flush();
  mats.forEach((M0, k) => { if (M0.length < 3 || M0.some(r => r.length !== 4)) throw new Error('matrix ' + (k + 1) + ' must be 3×4 or 4×4 (rows on separate lines, 4 entries per row; write a product as l1*c1 or l1c1, not "l1 c1")'); });
  return { mats, labels };
}

/* ---------- 2-link analytic derivation (Einar's steps) ---------- */
function twoLinkSteps(o, L1, L2, x, y, opt) {
  opt = opt || {};
  const a = opt.a || 'q_1', b = opt.b || 'q_2', l1 = opt.l1 || 'l_1', l2 = opt.l2 || 'l_2';
  const r2 = x * x + y * y, c2 = (r2 - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  o.title('Analytic solution (two-link planar arm)');
  o.tex('\\begin{aligned} x_r &= ' + l1 + '\\cos ' + a + ' + ' + l2 + '\\cos(' + a + '+' + b + ')\\\\ y_r &= ' + l1 + '\\sin ' + a + ' + ' + l2 + '\\sin(' + a + '+' + b + ')\\end{aligned}' +
    '\\qquad ' + l1 + ' = ' + n4(L1) + ',\\ ' + l2 + ' = ' + n4(L2) + ',\\ (x_r, y_r) = (' + n4(x) + ',\\ ' + n4(y) + ')');
  o.p('<b>1. Square both equations and add them.</b> cos² + sin² = 1 turns the squared terms into ' + tx(l1 + '^2') + ' and ' + tx(l2 + '^2') + ', and the cross term is ' + tx('\\cos ' + a + '\\cos(' + a + '+' + b + ') + \\sin ' + a + '\\sin(' + a + '+' + b + ') = \\cos ' + b) + ' (identity cos(α − β)), so ' + tx(a) + ' drops out:');
  o.tex('x_r^2 + y_r^2 = ' + l1 + '^2 + ' + l2 + '^2 + 2' + l1 + l2 + '\\cos ' + b + '\\quad\\Rightarrow\\quad \\cos ' + b + ' = \\frac{x_r^2 + y_r^2 - ' + l1 + '^2 - ' + l2 + '^2}{2' + l1 + l2 + '} = \\frac{' + n4(r2) + ' - ' + n4(L1 * L1) + ' - ' + n4(L2 * L2) + '}{' + n4(2 * L1 * L2) + '} = ' + n4(c2));
  if (Math.abs(c2) > 1 + 1e-9) { o.warn('|cos ' + b.replace(/[_{}]/g, '') + '| > 1: the target is outside the workspace (|l₁ − l₂| ≤ r ≤ l₁ + l₂, here r = ' + f(Math.sqrt(r2)) + ').'); return null; }
  const cc = Math.max(-1, Math.min(1, c2)), q2a = Math.acos(cc) * R2D, s2 = Math.sqrt(1 - cc * cc);
  o.p('Cosine gives the same value for +' + tx(b) + ' and −' + tx(b) + ', so there are two solutions (one if cos = ±1):');
  o.tex(b + ' = \\pm\\arccos(' + n4(cc) + ') = \\pm' + dg(q2a) + ',\\qquad \\sin ' + b + ' = \\pm\\sqrt{1-\\cos^2 ' + b + '} = \\pm' + n4(s2));
  const A = L1 + L2 * cc, phi = Math.atan2(y, x) * R2D;
  o.p('<b>2. The right triangle.</b> Expand the sum terms and collect: ' + tx('x_r = (' + l1 + ' + ' + l2 + '\\cos ' + b + ')\\cos ' + a + ' - (' + l2 + '\\sin ' + b + ')\\sin ' + a) + ', ' + tx('y_r = (' + l1 + ' + ' + l2 + '\\cos ' + b + ')\\sin ' + a + ' + (' + l2 + '\\sin ' + b + ')\\cos ' + a) + '. The brackets are the sides of the triangle: along link 1 and perpendicular to it, with angle β at the base.');
  o.tex('\\begin{aligned}' + l1 + ' + ' + l2 + '\\cos ' + b + ' &= ' + n4(L1) + ' + ' + n4(L2) + '\\cdot(' + n4(cc) + ') = ' + n4(A) + '\\\\ ' + l2 + '\\sin ' + b + ' &= ' + n4(L2) + '\\cdot(\\pm' + n4(s2) + ') = \\pm' + n4(L2 * s2) + '\\\\ \\beta &= \\operatorname{atan2}(' + l2 + '\\sin ' + b + ',\\ ' + l1 + ' + ' + l2 + '\\cos ' + b + ') = \\operatorname{atan2}(\\pm' + n4(L2 * s2) + ',\\ ' + n4(A) + ') = \\pm' + dg(Math.atan2(L2 * s2, A) * R2D) + '\\end{aligned}');
  o.p('<b>3. Direction to the target minus β.</b> The sum identities fold the equations back to ' + tx('x_r = r\\cos(' + a + '+\\beta),\\ y_r = r\\sin(' + a + '+\\beta)') + ', so');
  o.tex(a + ' = \\operatorname{atan2}(y_r, x_r) - \\beta,\\qquad \\operatorname{atan2}(' + n4(y) + ',\\ ' + n4(x) + ') = ' + dg(phi));
  const sols = (s2 < 1e-12 ? [1] : [1, -1]).map(sg => { const q2 = sg * q2a, be = Math.atan2(L2 * sg * s2, A) * R2D; return { q2, be, q1: normDeg(phi - be) }; });
  o.tex('\\begin{aligned}' + sols.map(s => b + ' = ' + dg(s.q2) + ':&\\quad ' + a + ' = ' + dg(phi) + ' - (' + dg(s.be) + ') = ' + dg(phi - s.be) + (Math.abs(normDeg(phi - s.be) - (phi - s.be)) > 1e-9 ? ' \\equiv ' + dg(s.q1) : '')).join('\\\\ ') + '\\end{aligned}');
  o.answer(sols.map(s => '(' + (opt.na || 'q₁') + ', ' + (opt.nb || 'q₂') + ') = (' + f(s.q1, 4) + '°, ' + f(s.q2, 4) + '°)' + (sols.length > 1 ? (s.q2 > 0 ? ' — ' + (opt.nb || 'q₂') + ' &gt; 0, “elbow down” in the course solutions' : ' — ' + (opt.nb || 'q₂') + ' &lt; 0, “elbow up”') : '')).join('<br>'));
  o.p('<span class="mute">For the exam: take x and y from the fourth column of T₂⁰, square and add to get cos q₂, use the right triangle for β, and q₁ is the direction to the target minus β.</span>');
  return sols;
}
function twoLinkFig(L1, L2, x, y, sols, na, nb) {
  const D = D2R, S = L1 + L2;
  return '<div class="vrow">' + sols.map((sol, k) => {
    const F = VZ.fig({ W: 380, H: 320, extra: [[-S * 1.02, -S * 1.02], [S * 1.02, S * 1.02]] });
    F.circle([0, 0], S, { color: '#2a3d5c', w: 1, dash: '4 4', nofit: true }); if (Math.abs(L1 - L2) > 1e-9) F.circle([0, 0], Math.abs(L1 - L2), { color: '#2a3d5c', w: 1, dash: '4 4', nofit: true });
    F.arrow([0, 0], [S * 0.35, 0], { color: COLx(), w: 1.5, label: 'x₀', size: 11 }); F.arrow([0, 0], [0, S * 0.35], { color: COLy(), w: 1.5, label: 'y₀', size: 11 });
    const ot = sols[1 - k]; if (ot) VZ.arm2d(F, [[0, 0], [L1 * Math.cos(ot.q1 * D), L1 * Math.sin(ot.q1 * D)], [x, y]], { ghost: true, alpha: 0.3, w: 3 });
    const e = [L1 * Math.cos(sol.q1 * D), L1 * Math.sin(sol.q1 * D)];
    F.line(e, [e[0] + L1 * 0.45 * Math.cos(sol.q1 * D), e[1] + L1 * 0.45 * Math.sin(sol.q1 * D)], { color: '#50637f', w: 1, dash: '3 3' });
    VZ.arm2d(F, [[0, 0], e, [x, y]], { color: k ? '#ff9f43' : '#3ea6ff' });
    F.arc([0, 0], 34, 0, sol.q1 * D, { label: na + ' = ' + f(sol.q1, 1) + '°', lr: 28 }); F.arc(e, 30, sol.q1 * D, (sol.q1 + sol.q2) * D, { label: nb + ' = ' + f(sol.q2, 1) + '°', color: '#7fdbff', lr: 26 });
    F.dot([x, y], { shape: 'x', color: '#ff5d73', label: '(' + f(x, 3) + ', ' + f(y, 3) + ')', r: 7 });
    return '<div class="viz"><div class="vtitle">Solution ' + (k + 1) + ': ' + nb + ' = ' + f(sol.q2, 1) + '°</div>' + F.render() + '</div>';
  }).join('') + '</div><div class="vcap">Dashed circles = workspace limits |l₁ − l₂| ≤ r ≤ l₁ + l₂. Faint arm = the other solution.</div>';
}
const COLx = () => (VZ.COL && VZ.COL.x) || '#ff5d73', COLy = () => (VZ.COL && VZ.COL.y) || '#5be37d';

/* ---------- numeric solve: Levenberg–Marquardt from many starts ---------- */
function solveAll(fns, unk, isAng, Lsc, opts) {
  opts = opts || {};
  const n = unk.length;
  const toQ = u => u.map((v, i) => isAng[i] ? v * R2D : v * Lsc);
  const F = u => fns(toQ(u));
  let seed = 9871; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const sols = []; const tol = 1e-10 * Math.max(1, Lsc);
  const nS = opts.starts || 120;
  for (let s = 0; s < nS; s++) {
    let u = unk.map((_, i) => isAng[i] ? (rnd() * 2 - 1) * Math.PI : (rnd() * 2 - 1) * 2);
    let e = F(u), E = e.reduce((a, x) => a + x * x, 0), lam = 1e-3;
    for (let it = 0; it < 200 && E > tol * tol; it++) {
      const J = e.map(() => new Array(n).fill(0));
      for (let j = 0; j < n; j++) { const up = u.slice(); const h = 1e-7; up[j] += h; const ep = F(up); for (let i = 0; i < e.length; i++) J[i][j] = (ep[i] - e[i]) / h; }
      // (JᵀJ + λ diag) δ = −Jᵀe
      const A = [], g = [];
      for (let a = 0; a < n; a++) { A.push([]); let gs = 0; for (let i = 0; i < e.length; i++) gs += J[i][a] * e[i]; g.push(-gs); for (let b = 0; b < n; b++) { let s2 = 0; for (let i = 0; i < e.length; i++) s2 += J[i][a] * J[i][b]; A[a].push(s2); } }
      let improved = false;
      for (let tries = 0; tries < 12; tries++) {
        const Ad = A.map((r, a) => r.map((x, b) => a === b ? x + lam * (1 + x) : x));
        let d; try { d = RB.solve(Ad, g); } catch (err) { lam *= 10; continue; }
        if (!d || d.some(x => !isFinite(x))) { lam *= 10; continue; }
        const un = u.map((x, k) => x + d[k]), en = F(un), En = en.reduce((a, x) => a + x * x, 0);
        if (En < E) { u = un; e = en; E = En; lam = Math.max(lam / 5, 1e-12); improved = true; break; }
        lam *= 10;
      }
      if (!improved) break;
    }
    if (!(Math.sqrt(E) < 1e-7 * Math.max(1, Lsc))) continue;
    const q = toQ(u).map((v, i) => isAng[i] ? normDeg(v) : v);
    if (!sols.some(s => s.q.every((v, i) => isAng[i] ? Math.abs(normDeg(v - q[i])) < 1e-4 : Math.abs(v - q[i]) < 1e-6 * Math.max(1, Lsc)))) sols.push({ q, err: Math.sqrt(E) });
  }
  sols.sort((a, b) => { for (let i = 0; i < n; i++) { const d = a.q[i] - b.q[i]; if (Math.abs(d) > 1e-6) return d; } return 0; });
  return sols;
}

/* tidy numbers: snap to 4 decimals if within 1e-7 */
const tidy = v => { const r = Math.round(v * 1e4) / 1e4; return Math.abs(v - r) < 1e-7 ? r : v; };

CALCS.push({
  id: 'ikf', topic: 'ik', title: 'Inverse kinematics from the end-effector formula (4th column of Tₙ⁰) or a DH table with letters',
  desc: 'Type the end-effector position x, y (z) as formulas with letters, e.g. <code>l1*cos(q1)+l2*cos(q1+q2)</code> (short forms <code>c1</code>, <code>s12</code> work too), <b>or</b> give the DH table with letters and the 4th column of Tₙ⁰ is computed for you. Give the known constants and the desired point, and every joint solution is found. A planar two-link arm gets the full hand derivation (square and add → cos q₂, right triangle → β, q₁ = atan2(y, x) − β); anything else is solved numerically from many starting points. Angles are in degrees.',
  inputs: [
    { id: 'src', label: 'Where the end-effector position comes from', type: 'select', opts: [['formula', 'Typed formulas for x, y, z'], ['dh', 'DH table with letters (4th column of Tₙ⁰)'], ['mat', 'Homogeneous transforms typed as matrices (4th column)']], def: 'formula' },
    { id: 'fx', label: 'x = (formula, used for "typed formulas")', type: 'text', def: 'l1*cos(q1)+l2*cos(q1+q2)' },
    { id: 'fy', label: 'y =', type: 'text', def: 'l1*sin(q1)+l2*sin(q1+q2)' },
    { id: 'fz', label: 'z = (optional)', type: 'text', def: '' },
    { id: 'dh', label: 'DH table, one row per joint: θ d a α (letters allowed, e.g. "q1 0 l1 0"; α in degrees)', type: 'area', rows: 4, def: 'q1 0 l1 0\nq2 0 l2 0' },
    { id: 'T', label: 'Homogeneous transforms (for "matrices"): one matrix per block, rows on lines, blank line or "T20 =" between matrices. Letters such as c1, s12, l1c1+l2c12 are fine', type: 'area', rows: 9, def: 'T10 =\nc1 -s1 0 l1c1\ns1 c1 0 l1s1\n0 0 1 0\n0 0 0 1\n\nT20 =\nc12 -s12 0 l1c1+l2c12\ns12 c12 0 l1s1+l2s12\n0 0 1 0\n0 0 0 1' },
    { id: 'Tuse', label: 'The matrices are', type: 'select', opts: [['last', 'T₁⁰, T₂⁰, …, Tₙ⁰ (end effector = 4th column of the last one)'], ['prod', 'A₁, A₂, …, Aₙ or any chain (multiply them in order)']], def: 'last' },
    { id: 'consts', label: 'Known constants (e.g. l1 = 0.1, l2 = 0.1)', type: 'text', def: 'l1 = 0.1, l2 = 0.1' },
    { id: 'p', label: 'Desired point x y (z); * = free', type: 'text', def: '0 -0.1' },
    { id: 'unk', label: 'Unknowns (blank = every letter without a value)', type: 'text', def: '' }
  ],
  presets: [
    { id: 'e16p45', name: 'Exam 2016 P4.5 / Week 3: RR arm, l₁ = l₂ = 0.1, ball at (0, −0.1)', vals: { src: 'formula', fx: 'l1*cos(q1)+l2*cos(q1+q2)', fy: 'l1*sin(q1)+l2*sin(q1+q2)', fz: '', consts: 'l1 = 0.1, l2 = 0.1', p: '0 -0.1', unk: '' }, expect: '(q₁, q₂) = (−150°, 120°) or (−30°, −120°)' },
    { id: 'e16dh', name: 'Same, from the DH table (q1 0 l1 0 / q2 0 l2 0)', vals: { src: 'dh', dh: 'q1 0 l1 0\nq2 0 l2 0', consts: 'l1 = 0.1, l2 = 0.1', p: '0 -0.1 *', unk: '' }, expect: '(q₁, q₂) = (−150°, 120°) or (−30°, −120°)' },
    { id: 'e16T', name: 'Same, from the given T₁⁰ and T₂⁰ matrices (as printed in the exam)', vals: { src: 'mat', Tuse: 'last', consts: 'l1 = 0.1, l2 = 0.1', p: '0 -0.1', unk: '' }, expect: '(q₁, q₂) = (−150°, 120°) or (−30°, −120°)' },
    { id: 'e16A', name: 'Same, multiplying the A matrices A₁·A₂', vals: { src: 'mat', Tuse: 'prod', T: 'A1 =\nc1 -s1 0 l1c1\ns1 c1 0 l1s1\n0 0 1 0\n0 0 0 1\n\nA2 =\nc2 -s2 0 l2c2\ns2 c2 0 l2s2\n0 0 1 0\n0 0 0 1', consts: 'l1 = 0.1, l2 = 0.1', p: '0 -0.1', unk: '' }, expect: '(q₁, q₂) = (−150°, 120°) or (−30°, −120°)' },
    { id: 'wk3p2ik', name: 'Week 3 P2 Q2: a₁ = a₂ = 1 m, short form c1, c12, target (1, 1)', vals: { src: 'formula', fx: 'a1*c1+a2*c12', fy: 'a1*s1+a2*s12', fz: '', consts: 'a1 = 1, a2 = 1', p: '1 1', unk: '' }, expect: '(q₁, q₂) = (0°, 90°) or (90°, −90°)' },
    { id: 'w25q23', name: 'Exam Winter 2025 Q2.3: 391 / 302 → (0, 592.7)', vals: { src: 'formula', fx: 'l1*cos(q1)+l2*cos(q1+q2)', fy: 'l1*sin(q1)+l2*sin(q1+q2)', fz: '', consts: 'l1 = 391, l2 = 302', p: '0 592.7', unk: '' }, expect: 'θ₁ = 63°, θ₂ = 63° (elbow down)' },
    { id: 'm25q23', name: 'Re-exam May 2025 Q2.3: R + P arm, x = d2 s1 + a c1, y = −d2 c1 + a s1', vals: { src: 'formula', fx: 'd2*sin(q1)+a*cos(q1)', fy: '-d2*cos(q1)+a*sin(q1)', fz: '', consts: 'a = 90', p: '94.822 28.102', unk: '' }, expect: 'θ₁ = 41°, d₂ = 41 mm' },
    { id: 'rrr3d', name: '3D example: RRR elbow arm (DH with α₁ = 90°), d1 = 0.3, a2 = a3 = 0.25', vals: { src: 'dh', dh: 'q1 d1 0 90\nq2 0 a2 0\nq3 0 a3 0', consts: 'd1 = 0.3, a2 = 0.25, a3 = 0.25', p: '0.2 0.1 0.4', unk: '' }, note: 'Four solutions: shoulder in front / behind × elbow up / down.' }
  ],
  run(v, o) {
    const consts = v.raw('consts').trim() ? SY.parseVals(v.raw('consts')) : {};
    const cnum = {}; Object.keys(consts).forEach(k => { cnum[k] = R.eval(consts[k], {}); });
    const names = new Set(Object.keys(consts));
    const src = v.raw('src');
    let exprs, lab;
    if (src === 'dh') {
      const rows = v.raw('dh').split('\n').map(l => l.trim()).filter(Boolean).map(l => { let t = RB.splitTop(l.replace(/,/g, ' ')); if (/^[RP]$/i.test(t[0]) && t.length === 5) t = t.slice(1); if (t.length !== 4) throw new Error('each DH row needs θ d a α: "' + l + '"'); return t; });
      if (!rows.length) throw new Error('give at least one DH row');
      const n = rows.length;
      SY.legendStart();
      const Tn = SY.ev(rows.map(r => 'dh(' + r.join(',') + ')').join('*'));
      o.title('Forward kinematics: Tₙ⁰ = A₁ ⋯ A<sub>' + n + '</sub>');
      o.tex('T_{' + n + '}^{0} = ' + bmat(Tn.slice(0, 3).map((r, i) => r.map((x, j) => j === 3 ? '\\boxed{' + T(x) + '}' : T(x))).concat([['0', '0', '0', '1']])));
      const leg = SY.legendTex(); if (leg.length) o.h('<div class="note texleg">Short notation: ' + leg.map(x => tx(x)).join(', &nbsp;') + '</div>');
      o.p('The boxed 4th column is the end-effector position o<sub>' + n + '</sub>⁰. Set it equal to the desired point.');
      exprs = [0, 1, 2].map(i => Tn[i][3]);
    } else if (src === 'mat') {
      const { mats, labels } = parseMats(v.raw('T'));
      if (!mats.length) throw new Error('type at least one matrix');
      const allTxt = mats.flat(2).join(' ');
      const prefix = /\btheta_?\d/.test(allTxt) ? 'theta' : 'q';
      SY.legendStart();
      const Ms = mats.map(M0 => { const rows = M0.slice(0, 3).map(r => r.map(e => SY.ev(shorthand(implicitMul(e), prefix, names)))); return rows; });
      const H = Ms.map(M0 => M0.concat([[0, 0, 0, 1].map(x => SY.ev(String(x)))]));
      const useProd = v.raw('Tuse') === 'prod' && H.length > 1;
      const nm = (k) => labels[k] ? labels[k].replace(/^([A-Za-z])(\d)(\d)$/, '$1_{$2}^{$3}').replace(/^([A-Za-z])(\d)$/, '$1_{$2}') : (useProd ? 'A_{' + (k + 1) + '}' : 'T_{' + (k + 1) + '}^{0}');
      o.title(useProd ? 'The given matrices, multiplied in order' : 'The given transforms');
      const show = (M0, label, box) => o.tex(label + ' = ' + bmat(M0.map((r, i) => r.map((x, j) => box && j === 3 && i < 3 ? '\\boxed{' + T(x) + '}' : T(x)))));
      let E;
      if (useProd) {
        H.forEach((M0, k) => show(M0, nm(k), false));
        E = H.reduce((A, B) => SY.M.mul(A, B));
        show(E, (labels.length ? H.map((_, k) => nm(k)).join('\\,') : 'A_1\\cdots A_n') + ' = T_{' + H.length + '}^{0}', true);
      } else {
        H.forEach((M0, k) => show(M0, nm(k), k === H.length - 1));
        E = H[H.length - 1];
        if (H.length > 1) o.p('<span class="mute">Only the last matrix (the base → end-effector transform) is used. If these are the A matrices of each link instead, choose “multiply them in order”.</span>');
      }
      const leg = SY.legendTex(); if (leg.length) o.h('<div class="note texleg">Short notation: ' + leg.map(x => tx(x)).join(', &nbsp;') + '</div>');
      o.p('The boxed 4th column is the end-effector position. Set it equal to the desired point.');
      exprs = [0, 1, 2].map(i => E[i][3]);
    } else {
      const raw = ['fx', 'fy', 'fz'].map(k => v.raw(k).trim());
      if (!raw[0] && !raw[1] && !raw[2]) throw new Error('type at least one formula (x =, y =)');
      const prefix = /\btheta_?\d/.test(raw.join(' ')) ? 'theta' : 'q';
      exprs = raw.map(s => s ? SY.ev(shorthand(implicitMul(s), prefix, names)) : null);
    }
    // target
    const pt = RB.splitTop(v.raw('p').replace(/[,()\[\]]/g, ' ').replace(/(^|\s)[*?](?=\s|$)/g, ' ? ').trim());
    if (!pt.length || !pt[0]) throw new Error('give the desired point x y (z)');
    const tgt = [0, 1, 2].map(k => pt[k] == null || pt[k] === '*' || pt[k] === '?' ? null : RB.num(pt[k]));
    const eqIdx = [0, 1, 2].filter(k => exprs[k] && tgt[k] != null);
    const axes = ['x', 'y', 'z'];
    // unknowns
    const free = new Set(); eqIdx.forEach(k => R.free(exprs[k]).forEach(nm => free.add(nm)));
    let unk = v.raw('unk').trim() ? v.raw('unk').split(/[\s,]+/).filter(Boolean).map(s => SY.normName(s)) : [...free].filter(nm => !(nm in cnum)).sort();
    const miss = [...free].filter(nm => !(nm in cnum) && !unk.includes(nm));
    if (miss.length) throw new Error('give a value for ' + miss.join(', ') + ' (or list it as an unknown)');
    unk = unk.filter(nm => free.has(nm));
    // equations with constants substituted
    const subE = eqIdx.map(k => R.subs(exprs[k], cnum));
    o.title('Equations: end-effector position = desired point');
    o.tex('\\begin{aligned}' + eqIdx.map((k, i) => axes[k] + '_r = ' + n4(tgt[k]) + ' &= ' + T(exprs[k]) + (Object.keys(cnum).length ? ' \\\\ &= ' + T(subE[i]) : '')).join(' \\\\[4pt] ') + '\\end{aligned}');
    const skipped = [0, 1, 2].filter(k => exprs[k] && tgt[k] == null && R.isConst(exprs[k]) == null);
    if (skipped.length) o.note(skipped.map(k => axes[k]).join(', ') + ' is free (*), so that row is not used.');
    const constRows = eqIdx.filter(k => R.isConst(R.subs(exprs[k], cnum)) != null);
    constRows.forEach(k => { const c = R.isConst(R.subs(exprs[k], cnum)); if (Math.abs(c - tgt[k]) > 1e-9 * Math.max(1, Math.abs(c))) o.warn(axes[k] + ' is always ' + f(c) + ', so the target ' + axes[k] + ' = ' + f(tgt[k]) + ' cannot be reached.'); });
    if (!unk.length) { o.warn('No unknowns left: every letter has a value.'); return; }
    o.p('Unknowns: ' + unk.map(u => tx(SY.symTex(u))).join(', ') + ' — ' + eqIdx.length + ' equation' + (eqIdx.length > 1 ? 's' : '') + ', ' + unk.length + ' unknown' + (unk.length > 1 ? 's' : '') + '.');
    const fnsList = eqIdx.map((k, i) => q => { const env = {}; unk.forEach((u, j) => { env[u] = q[j]; }); return R.eval(subE[i], env) - tgt[k]; });
    const fns = q => fnsList.map(fn => fn(q));
    // angle unknowns = residual is 360°-periodic in them
    const isAng = unk.map((u, j) => { let per = true; for (let t = 0; t < 3 && per; t++) { const q = unk.map((_, i) => 37 + 51 * i + 23 * t); const q2 = q.slice(); q2[j] += 360; const a = fns(q), b = fns(q2); per = a.every((x, i) => Math.abs(x - b[i]) < 1e-7 * Math.max(1, Math.abs(x))); } return per; });
    const Lsc = Math.max(1e-9, Math.hypot(...tgt.map(x => x || 0)), ...Object.values(cnum).map(Math.abs));
    // two-link planar detection
    let did2 = false;
    const ix = eqIdx.indexOf(0), iy = eqIdx.indexOf(1);
    const angU = unk.map((u, j) => isAng[j] ? j : -1).filter(j => j >= 0);
    if (ix >= 0 && iy >= 0 && unk.length === 2 && angU.length === 2) {
      for (const [ja, jb] of [[0, 1], [1, 0]]) {
        const at = (qa, qb) => { const q = [0, 0]; q[ja] = qa; q[jb] = qb; return fns(q).map((r, i) => r + tgt[eqIdx[i]]); };
        const p00 = at(0, 0), p0pi = at(0, 180); const L1 = (p00[ix] + p0pi[ix]) / 2, L2 = (p00[ix] - p0pi[ix]) / 2;
        if (!(L1 > 1e-12 && Math.abs(L2) > 1e-12)) continue;
        let ok = true;
        for (let t = 0; t < 6 && ok; t++) {
          const qa = -170 + 61 * t, qb = 25 + 47 * t; const p = at(qa, qb);
          const ex = L1 * Math.cos(qa * D2R) + L2 * Math.cos((qa + qb) * D2R), ey = L1 * Math.sin(qa * D2R) + L2 * Math.sin((qa + qb) * D2R);
          ok = Math.abs(p[ix] - ex) < 1e-8 * Lsc && Math.abs(p[iy] - ey) < 1e-8 * Lsc && eqIdx.every((k, i) => k < 2 || Math.abs(p[i] - p00[i]) < 1e-8 * Lsc);
        }
        if (!ok || L2 < 0) continue;
        const na = unk[ja], nb = unk[jb];
        const lnames = Object.keys(cnum).filter(k => Math.abs(cnum[k] - L1) < 1e-12 * Math.max(1, L1)); const l2names = Object.keys(cnum).filter(k => Math.abs(cnum[k] - L2) < 1e-12 * Math.max(1, L2) && !lnames.slice(0, 1).includes(k));
        const sols = twoLinkSteps(o, L1, L2, tgt[0], tgt[1], { a: SY.symTex(na), b: SY.symTex(nb), na: na.replace(/\d+/, d => d.split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')), nb: nb.replace(/\d+/, d => d.split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')), l1: lnames[0] ? SY.symTex(lnames[0]) : 'l_1', l2: l2names[0] ? SY.symTex(l2names[0]) : (lnames[1] ? SY.symTex(lnames[1]) : 'l_2') });
        if (sols) o.h(twoLinkFig(L1, L2, tgt[0], tgt[1], sols, na, nb));
        did2 = true; break;
      }
    }
    // numeric multi-start solve (always run: it is the check for the analytic case)
    const sols = solveAll(fns, unk, isAng, Lsc);
    o.title(did2 ? 'Check: numeric solve of the same equations' : 'Solutions (numeric, 120 starting points)');
    if (!sols.length) { o.warn('No solution found: the point is probably outside the workspace, or a constant is wrong.'); return; }
    if (unk.length > eqIdx.length) o.warn('More unknowns than equations: infinitely many solutions. These are some of them. Give a value to one of the unknowns, or add a z target.');
    const fmt = (x, j) => isAng[j] ? f(tidy(x), 4) + '°' : f(tidy(x), 5);
    o.h('<table class="grid"><tr><th>#</th>' + unk.map(u => '<th>' + UI.tex(SY.symTex(u)) + '</th>').join('') + '<th>position reached</th><th>residual</th></tr>' + sols.slice(0, 16).map((s, k) => {
      const env = Object.assign({}, cnum); unk.forEach((u, j) => { env[u] = s.q[j]; });
      const reached = [0, 1, 2].filter(i => exprs[i]).map(i => f(tidy(R.eval(exprs[i], env)), 5));
      return '<tr><td>' + (k + 1) + '</td>' + s.q.map((x, j) => '<td>' + fmt(x, j) + '</td>').join('') + '<td>(' + reached.join(', ') + ')</td><td>' + f(s.err, 2) + '</td></tr>';
    }).join('') + '</table>');
    if (!did2) o.answer(sols.slice(0, 8).map(s => '(' + unk.join(', ') + ') = (' + s.q.map(fmt).join(', ') + ')').join('<br>'));
    o.note('Angles are wrapped to (−180°, 180°]. ' + (isAng.some(x => !x) ? 'Non-angle unknowns (' + unk.filter((_, j) => !isAng[j]).join(', ') + ') can have both signs: pick the one the problem allows (e.g. d > 0).' : ''));
  }
});

/* ---------- add the hand derivation to the planar 2-link calculator ---------- */
{
  const c = byId('ik2r');
  if (c) {
    const orig = c.run;
    c.desc += ' <a href="#c/ikf/e16p45">Type the end-effector formula or a DH table with letters instead →</a>';
    c.run = function (v, o) {
      orig.call(this, v, o);
      const a1 = v.n('a1'), a2 = v.n('a2'), x = v.n('x'), y = v.n('y');
      const tmp = new UI.Out();
      twoLinkSteps(tmp, a1, a2, x, y, { a: '\\theta_1', b: '\\theta_2', na: 'θ₁', nb: 'θ₂', l1: 'a_1', l2: 'a_2' });
      o.details('How it is derived: from the 4th column of T₂⁰ (square and add, right triangle, atan2 − β)', tmp.html(), true);
    };
  }
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
