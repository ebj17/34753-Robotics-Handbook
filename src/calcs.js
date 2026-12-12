/* Calculator definitions. Each run(v, o): v = input accessor, o = UI.Out */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, f = RB.f, Rf = RB.Rf;
const CALCS = [];
const add = c => CALCS.push(c);
const M = UI.matHTML;
const deg = x => f(x, 3) + '°';
const SQ = s => s.replace(/<\/?sup>/g, m => m); // placeholder

/* parse operation lines like "Rx 60 current", "Ty 50 world", "rot z 30 fixed", "R [1,1,0] 45 current" */
function parseOps(src) {
  const ops = [];
  for (const raw of src.split('\n')) {
    const l = raw.replace(/%.*$|#.*$/, '').trim(); if (!l) continue;
    const toks = l.split(/\s+/);
    let kind, axis, k, rest;
    const t0 = toks[0].toLowerCase();
    let m = /^(r|rot|t|tr|trans)([xyz])?$/.exec(t0);
    if (!m) throw new Error('cannot read "' + l + '". Use e.g. "Rx 60 current" or "Ty 50 world"');
    kind = m[1][0] === 'r' ? 'rot' : 'trans';
    if (m[2]) { axis = m[2]; rest = toks.slice(1); }
    else if (toks[1] && /^[xyz]$/i.test(toks[1])) { axis = toks[1].toLowerCase(); rest = toks.slice(2); }
    else if (toks[1] && toks[1].startsWith('[')) { const j = toks.findIndex(t => t.endsWith(']')); k = RB.vec(toks.slice(1, j + 1).join(' ')); kind = 'axis'; rest = toks.slice(j + 1); }
    else throw new Error('missing axis in "' + l + '"');
    if (!rest.length) throw new Error('missing value in "' + l + '"');
    const value = RB.num(rest[0]);
    const r = (rest[1] || 'current').toLowerCase();
    let ref;
    if (/^(w|world|f|fixed|g|global|base|pre)/.test(r)) ref = 'world';
    else if (/^(c|current|l|local|m|moving|body|new|post)/.test(r)) ref = 'current';
    else throw new Error('reference must be "world" or "current" in "' + l + '"');
    ops.push({ kind, axis, k, value, ref, text: l });
  }
  return ops;
}
const opName = op => (op.kind === 'rot' ? 'rotation ' + f(op.value) + '° about ' : 'translation ' + f(op.value) + ' along ') + (op.kind === 'axis' ? 'axis ' + f(op.k) : op.axis) + ' (' + (op.ref === 'world' ? 'world / fixed axis → pre-multiply' : 'current / local axis → post-multiply') + ')';
const opSym = op => (op.kind === 'trans' ? 'T' : 'R') + '<sub>' + (op.kind === 'axis' ? 'k' : op.axis) + ',' + f(op.value) + '</sub>';

/* ===================== 1. Rotations & homogeneous transforms ===================== */
add({
  id: 'compose', topic: 'rot', title: 'Compose rotations and translations (world vs current axes)',
  desc: 'One operation per line: <code>Rx 60 current</code>, <code>Ty 50 world</code>, <code>R [1,1,0] 45 world</code> (rotation about an arbitrary axis). Angles in degrees (expressions such as <code>180/4</code> or <code>asind(0.6)</code> work). World/fixed/global ⇒ pre-multiply; current/local/moving ⇒ post-multiply.',
  inputs: [
    { id: 'ops', label: 'Operations (in the order they are performed)', type: 'area', rows: 5, def: 'Rz 30 world\nRx 60 world\nRy 90 world' },
    { id: 'start', label: 'Start from (optional 3×3 or 4×4, empty = identity)', type: 'area', rows: 2, def: '' },
    { id: 'pt', label: 'Optional point to map, p₁ in the new frame (x y z)', type: 'text', def: '' }
  ],
  presets: [
    { id: 'wk2p1', name: 'Week 2 P1: 30° z, 60° x, 90° y (all world)', vals: { ops: 'Rz 30 world\nRx 60 world\nRy 90 world', start: '', pt: '' }, expect: 'R = [0.433 0.75 0.5; 0.25 0.433 −0.866; −0.866 0.5 0]' },
    { id: 'wk2p2', name: 'Week 2 P2: φ world x, ψ current z, θ world y (sample φ=20, ψ=30, θ=40)', vals: { ops: 'Rx 20 world\nRz 30 current\nRy 40 world', start: '', pt: '' }, expect: 'R = R<sub>y,θ</sub> R<sub>x,φ</sub> R<sub>z,ψ</sub> (symbolic in the solution; plug your angles in)' },
    { id: 'wk2p4', name: 'Week 2 P4: α world x, b world z, φ current y (sample α=30, b=1, φ=45)', vals: { ops: 'Rx 30 world\nTz 1 world\nRy 45 current', start: '', pt: '' }, expect: 'T = T<sub>z,b</sub> R<sub>x,α</sub> R<sub>y,φ</sub>' },
    { id: 'w25q11', name: 'Exam Winter 2025 Q1.1', vals: { ops: 'Rx 60 current\nTy 50 current\nRz 40 world\nTx 30 world', start: '', pt: '' }, expect: 'col1 (0.766, 0.643, 0), col2 (−0.321, 0.383, 0.866), col3 (0.557, −0.663, 0.5), col4 (13.93, 19.15, 43.3)' },
    { id: 'm25q11', name: 'Re-exam May 2025 Q1.1', vals: { ops: 'Rx 10 world\nRz 20 world\nTx 30 current\nRy 40 current', start: '', pt: '' }, expect: 'col1 (0.682, 0.367, −0.633), col2 (−0.337, 0.925, 0.174), col3 (0.65, 0.095, 0.754), col4 (28.19, 10.26, 0)' },
    { id: 'e19p2', name: 'Exam 2019 P2: R₂⁰ = R₁⁰·R₂¹ (sample θ₁=10, θ₂=20, θ₃=30)', vals: { ops: 'Rx 10 world\nRy 20 current\nRz 30 current', start: '0 1 0\n0 0 1\n1 0 0', pt: '' }, expect: 'R₂¹ = R<sub>x,θ1</sub>R<sub>y,θ2</sub>R<sub>z,θ3</sub>; R₂⁰ = R₁⁰ R₂¹. Note: “world” here means frame 1 (the start matrix is applied first).', note: 'The start matrix R₁⁰ is treated as the first factor; world operations then act about frame-1 axes because R₁⁰ multiplies from the left at the end. See the explanation below the result.' }
  ],
  run(v, o) {
    const ops = parseOps(v.raw('ops'));
    let S = null; if (v.raw('start').trim()) { S = RB.mat(v.raw('start')); if (S.length === 3) S = RB.H(S); }
    const { H, steps } = RB.compose(ops);
    const list = [];
    let order = [];
    steps.forEach((st, i) => {
      if (st.op.ref === 'world') order.unshift(opSym(st.op)); else order.push(opSym(st.op));
      list.push('<b>' + opName(st.op) + '</b><br>' + '<div class="mats">' + M(st.E, opSym(st.op)) + M(st.H, 'H after step ' + (i + 1)) + '</div>');
    });
    const Hf = S ? RB.mul(S, H) : H;
    o.answer('Product order: H = ' + (S ? 'S · ' : '') + order.join(' · '));
    o.mats([[Hf, 'H'], [RB.Rof(Hf), 'R']]);
    o.kv([['Column 1 (x-axis)', UI.vecHTML(RB.Rof(Hf).map(r => r[0]))], ['Column 2 (y-axis)', UI.vecHTML(RB.Rof(Hf).map(r => r[1]))], ['Column 3 (z-axis)', UI.vecHTML(RB.Rof(Hf).map(r => r[2]))], ['Column 4 (origin)', UI.vecHTML(RB.pof(Hf))]]);
    if (S) o.note('With a start matrix S, the result is S·H: the listed operations build the relative transform (e.g. R₂¹) and S (e.g. R₁⁰) is put in front. “World” operations in the list are therefore about the axes of the start frame.');
    if (v.raw('pt').trim()) { const p = RB.vec(v.raw('pt')); o.p('Point mapped to the base frame: p₀ = H·p₁ = ' + UI.vecHTML(RB.mul(Hf, [...p, 1]).slice(0, 3))); }
    o.details('Step-by-step matrices', '<ol class="steps">' + list.map(x => '<li>' + x + '</li>').join('') + '</ol>');
  }
});

add({
  id: 'euler', topic: 'rot', title: 'Rotation matrix ↔ roll-pitch-yaw, ZYZ Euler angles, axis-angle',
  desc: 'RPY convention of the course: R = R<sub>z,φ</sub> R<sub>y,θ</sub> R<sub>x,ψ</sub> (yaw φ about z, pitch θ about y, roll ψ about x). Euler ZYZ: R = R<sub>z,φ</sub> R<sub>y,θ</sub> R<sub>z,ψ</sub>.',
  inputs: [
    { id: 'mode', label: 'Direction', type: 'select', opts: [['R2a', 'Matrix → angles'], ['rpy2R', 'RPY (φ, θ, ψ) → matrix'], ['zyz2R', 'ZYZ (φ, θ, ψ) → matrix'], ['aa2R', 'Axis k & angle θ → matrix']], def: 'R2a' },
    { id: 'R', label: 'Rotation matrix (3×3, or 4×4 homogeneous)', type: 'area', rows: 3, def: '0.433 0.75 0.5\n0.25 0.433 -0.866\n-0.866 0.5 0' },
    { id: 'ang', label: 'Angles φ θ ψ in degrees (or k_x k_y k_z θ for axis-angle)', type: 'text', def: '30 45 60' }
  ],
  presets: [
    { id: 'wk2p1R', name: 'Angles of the Week 2 P1 matrix', vals: { mode: 'R2a', R: '0.433 0.75 0.5\n0.25 0.433 -0.866\n-0.866 0.5 0' } },
    { id: 'rpy', name: 'Build R from RPY 30°, 45°, 60°', vals: { mode: 'rpy2R', ang: '30 45 60' } }
  ],
  run(v, o) {
    const mode = v.raw('mode');
    if (mode === 'R2a') {
      let R = RB.mat(v.raw('R')); if (R.length === 4) R = RB.Rof(R);
      const chk = RB.isRotation(R, 5e-3);
      if (!chk.ok) o.warn('Not a proper rotation matrix (max |RᵀR − I| = ' + f(chk.orth) + ', det = ' + f(chk.det) + '). Results are approximate.');
      const r = RB.rpyFromR(R);
      o.title('Roll-pitch-yaw  R = R<sub>z,φ</sub> R<sub>y,θ</sub> R<sub>x,ψ</sub>');
      if (r.singular) o.warn(r.note + ' = ' + deg(r.diff != null ? r.diff : r.sum) + '. Choose one angle freely.');
      else o.kv(r.sols.map((s, i) => ['Solution ' + (i + 1) + (i ? ' (cos θ &lt; 0)' : ' (cos θ > 0)'), 'φ (yaw, z) = ' + deg(s.phi) + ', θ (pitch, y) = ' + deg(s.theta) + ', ψ (roll, x) = ' + deg(s.psi)]));
      o.steps(['θ = atan2(−r₃₁, ±√(r₁₁² + r₂₁²))', 'φ = atan2(r₂₁/cos θ, r₁₁/cos θ)', 'ψ = atan2(r₃₂/cos θ, r₃₃/cos θ)']);
      const z = RB.zyzFromR(R);
      o.title('Euler ZYZ  R = R<sub>z,φ</sub> R<sub>y,θ</sub> R<sub>z,ψ</sub>');
      if (z.singular) o.warn(z.note + ' = ' + deg(z.sum != null ? z.sum : z.diff));
      else o.kv(z.sols.map((s, i) => ['Solution ' + (i + 1), 'φ = ' + deg(s.phi) + ', θ = ' + deg(s.theta) + ', ψ = ' + deg(s.psi)]));
      o.steps(['θ = atan2(±√(r₁₃² + r₂₃²), r₃₃)', 'φ = atan2(r₂₃, r₁₃) (with sin θ > 0)', 'ψ = atan2(r₃₂, −r₃₁)']);
      const aa = RB.axisAngleFromR(R);
      o.title('Axis-angle');
      o.kv([['θ = acos((trace R − 1)/2)', deg(aa.theta)], ['k = (r₃₂−r₂₃, r₁₃−r₃₁, r₂₁−r₁₂)/(2 sin θ)', aa.note || UI.vecHTML(aa.k)]]);
    } else {
      const a = RB.vec(v.raw('ang'));
      let R;
      if (mode === 'rpy2R') { R = RB.Rrpy(a[0], a[1], a[2]); o.p('R = R<sub>z,' + f(a[0]) + '°</sub> R<sub>y,' + f(a[1]) + '°</sub> R<sub>x,' + f(a[2]) + '°</sub>'); }
      else if (mode === 'zyz2R') { R = RB.Rzyz(a[0], a[1], a[2]); o.p('R = R<sub>z,' + f(a[0]) + '°</sub> R<sub>y,' + f(a[1]) + '°</sub> R<sub>z,' + f(a[2]) + '°</sub>'); }
      else { if (a.length < 4) throw new Error('give k_x k_y k_z θ'); R = RB.rodrigues(a.slice(0, 3), a[3]); o.p('Rodrigues: R = I + sin θ S(k) + (1 − cos θ) S(k)²'); }
      o.mat(R, 'R');
    }
  }
});

add({
  id: 'frames', topic: 'rot', title: 'Frames by observation (axes and origin read from a figure, symbols allowed)',
  desc: 'One transform per line: <code>name | x-axis | y-axis | z-axis | origin</code>. Axes are written in the <i>previous</i> frame, e.g. <code>-z</code>, <code>y</code>, <code>0.6y-0.8z</code> or <code>[0,0.6,-0.8]</code>. The origin may contain symbols (<code>c+e, a-d, 0</code>). Then list products/inverses to evaluate, e.g. <code>A01*A12</code> or <code>inv(A12*A23*A34)</code>.',
  inputs: [
    { id: 'defs', label: 'Transforms', type: 'area', rows: 6, def: 'A01 | -x | -z | -y | 0, c+e, a-d\nA12 | z | -x | -y | b, a-d, 0' },
    { id: 'eval', label: 'Evaluate (one per line)', type: 'area', rows: 2, def: 'A01*A12' }
  ],
  presets: [
    { id: 'wk2p5', name: 'Week 2 P5 (frames 0…5 with a, b, c, d, e)', vals: { defs: 'A01 | -x | -z | -y | 0, c+e, a-d\nA12 | z | -x | -y | b, a-d, 0\nA23 | -z | y | x | e, 0, a\nA34 | y | -z | -x | d, 0, c\nA45 | y | -z | -x | b, 0, d', eval: 'A01*A12*A23*A34*A45' }, expect: 'A05 = [0 0 −1 0; 1 0 0 0; 0 −1 0 a]' },
    { id: 'm25q12', name: 'Re-exam May 2025 Q1.2: H41 (same figure as Week 2 P5)', vals: { defs: 'A12 | z | -x | -y | b, a-d, 0\nA23 | -z | y | x | e, 0, a\nA34 | y | -z | -x | d, 0, c', eval: 'inv(A12*A23*A34)' }, expect: 'col1 (−1,0,0), col2 (0,0,−1), col3 (0,−1,0), col4 (b, c+e, 0)', note: 'Assumes the re-exam figure is the Week 2 P5 figure (the answer options use the same a…e symbols and the result matches one option exactly).' },
    { id: 'wk2p6', name: 'Week 2 P6 (numeric, sin β = 0.6, cos β = 0.8)', vals: { defs: 'A01 | x | -y | -z | -0.35, 0.3, 0.1\nA12 | -y | -z | x | 0, 0.3, 0.1\nA23 | z | 0.6x-0.8y | 0.8x+0.6y | 0, 0.5, 0\nA34 | -x | y | -z | 0.35, 0, 0', eval: 'A01*A12*A23*A34' }, expect: 'A04 = [−1 0 0 0; 0 0.6 −0.8 0; 0 −0.8 −0.6 0.5]' }
  ],
  run(v, o) {
    const Af = RB.Af, env = {};
    for (const raw of v.raw('defs').split('\n')) {
      const l = raw.trim(); if (!l) continue;
      const parts = l.split('|').map(s => s.trim()); if (parts.length !== 5) throw new Error('each line needs 5 fields separated by | : ' + l);
      const axes = parts.slice(1, 4).map(RB.axisVec);
      axes.forEach((a, i) => { const n = RB.norm(a); if (Math.abs(n - 1) > 1e-3) o.warn(parts[0] + ': ' + 'xyz'[i] + '-axis has length ' + f(n) + ' (should be 1)'); });
      const R = RB.T(axes);
      const chk = RB.isRotation(R, 1e-3); if (!chk.ok) o.warn(parts[0] + ': axes are not a right-handed orthonormal set (det = ' + f(chk.det) + '). Check z = x × y.');
      const p = RB.splitTop(parts[4].replace(/,/g, ' , ')).filter(s => s !== ',').map(Af.parse);
      if (p.length !== 3) throw new Error(parts[0] + ': origin needs 3 components');
      env[parts[0]] = { R, p };
    }
    const show = (H, name) => {
      const rows = [0, 1, 2].map(i => [...H.R[i].map(x => f(x)), Af.str(H.p[i])]); rows.push(['0', '0', '0', '1']);
      return M(rows, name);
    };
    o.h('<div class="mats">' + Object.keys(env).map(k => show(env[k], k)).join('') + '</div>');
    const evalExpr = (s) => {
      s = s.trim();
      const m = /^inv\((.*)\)$/.exec(s); if (m) return Af.Hinv(evalExpr(m[1]));
      const parts = []; let depth = 0, cur = '';
      for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === '*' && !depth) { parts.push(cur); cur = ''; } else cur += ch; }
      parts.push(cur);
      if (parts.length > 1) return parts.map(evalExpr).reduce(Af.Hmul);
      if (!(s in env)) throw new Error('unknown transform "' + s + '"');
      return env[s];
    };
    for (const l of v.raw('eval').split('\n').map(x => x.trim()).filter(x => x)) {
      const H = evalExpr(l);
      o.title(UI.esc(l));
      o.h(show(H, UI.esc(l)));
      o.kv([['x-axis (col 1)', UI.vecHTML(H.R.map(r => r[0]))], ['y-axis (col 2)', UI.vecHTML(H.R.map(r => r[1]))], ['z-axis (col 3)', UI.vecHTML(H.R.map(r => r[2]))], ['origin (col 4)', '(' + H.p.map(Af.str).join(', ') + ')']]);
    }
    o.note('Reading rule: column j of R<sub>i</sub><sup>i−1</sup> is the j-th axis of frame i written in frame i−1; column 4 is the origin of frame i seen from frame i−1. Inverse: [Rᵀ, −Rᵀo].');
  }
});

add({
  id: 'matlab', topic: 'tools', title: 'Matrix scratchpad (Matlab-like)',
  desc: 'Assign with <code>name = expression</code>, one per line (a trailing <code>;</code> hides the line). Matrices: <code>[1 0 0; 0 1 0; 0 0 1]</code>. Functions: <code>inv, T or \'</code> (transpose), <code>det, rank, pinv, norm, unit, cross, dot, skew, eye, rotx/roty/rotz(deg), Hrotx/Hroty/Hrotz(deg), trans(x,y,z), dh(θ,d,a,α), H(R,p), R(H), p(H), hom(v), rpy(R), zyz(R)</code>, scalar <code>sind, cosd, atan2d, sqrt, pi …</code>. Indexing: <code>A(2,4)</code>.',
  inputs: [{ id: 'src', label: 'Script', type: 'area', rows: 9, def: 'A = rotz(30)*rotx(60)\nT01 = H(A, [1 2 3])\ninv(T01)' }],
  presets: [
    { id: 'wk4p1', name: 'Week 4 P1: velocity v₀ = R₁⁰ v₁', vals: { src: 'H10 = [0 -1 0 1; 1 0 0 -1; 0 0 1 0; 0 0 0 1]\nv1 = [3; 1; 0]\nv0 = R(H10)*v1' }, expect: 'v₀ = (−1, 3, 0)' },
    { id: 'e16p4', name: 'Exam 2016 P4.2 and P4.4', vals: { src: '% 4.2  particle velocity in frame 0, q1 = q2 = 60°\nT20 = dh(60,0,0.1,0)*dh(60,0,0.1,0)\nv0 = R(T20)*[0.5; 0.5; 0]\n% 4.4  ball in robot base frame (solution: Tw0*inv(Twc)*p)\nTw0 = [0 1 0 0; 1 0 0 0.3; 0 0 -1 0; 0 0 0 1]\nTwc = [1 0 0 0.1; 0 1 0 -0.1; 0 0 1 0.5; 0 0 0 1]\npr = Tw0*inv(Twc)*[-0.3; -0.1; 0.8; 1]' }, expect: '4.2: v₀ = (−0.683, 0.183, 0); 4.4: p = (0, −0.1, −0.3)' },
    { id: 'm4', name: 'Exam 2020 P4.3 stereo: P in base frame', vals: { src: 'z = 0.1/(0.05/1 - (-0.05)/1)\nPc1 = [0.05*z/1; 0; z; 1]\nTc1B = [1 0 0 0.4; 0 -1 0 0.2; 0 0 -1 1; 0 0 0 1]\nPB = Tc1B*Pc1' }, expect: 'z = 1, P_B = (0.45, 0.2, 0)' }
  ],
  run(v, o) {
    for (const r of UI.mscript(v.raw('src'))) {
      if (r.error) { o.warn('<code>' + UI.esc(r.src) + '</code>: ' + UI.esc(r.error)); continue; }
      if (Array.isArray(r.value)) o.mat(r.value, r.name);
      else o.p('<b>' + r.name + '</b> = ' + f(r.value, 6));
    }
  }
});

/* ===================== 2. DH & forward kinematics ===================== */
const dhRowsHelp = 'One joint per line: <code>type θ d a α</code> with type R (revolute) or P (prismatic). Put the <b>current joint value</b> straight into θ (revolute) or d (prismatic). Angles in degrees, expressions allowed (<code>100*sqrt(3)</code>).';
function parseDH(src) {
  const rows = [];
  for (const raw of src.split('\n')) {
    const l = raw.replace(/%.*$|#.*$/, '').trim(); if (!l) continue;
    const t = RB.splitTop(l.replace(/,/g, ' '));
    if (t.length !== 5) throw new Error('need 5 fields "type θ d a α" in: ' + l);
    const type = t[0].toUpperCase(); if (type !== 'R' && type !== 'P') throw new Error('type must be R or P: ' + l);
    rows.push({ type, theta: RB.num(t[1]), d: RB.num(t[2]), a: RB.num(t[3]), alpha: RB.num(t[4]) });
  }
  if (!rows.length) throw new Error('empty DH table');
  return rows;
}
add({
  id: 'dhfk', topic: 'dh', title: 'DH table → A matrices, forward kinematics, Jacobian and velocities',
  desc: dhRowsHelp + ' A<sub>i</sub> = R<sub>z,θ</sub> T<sub>z,d</sub> T<sub>x,a</sub> R<sub>x,α</sub>.',
  inputs: [
    { id: 'tab', label: 'DH table (one row per joint)', type: 'dh', rows: 5, def: 'R 30 0 1 0\nR 45 0 1 0' },
    { id: 'qd', label: 'Joint velocities q̇ (rad/s for R, length/s for P), optional', type: 'text', def: '' },
    { id: 'pt', label: 'Jacobian point: origin of frame n (default) or a point in base coordinates', type: 'text', def: '' }
  ],
  presets: [
    { id: 'e20p2', name: 'Exam 2020 P2: four-joint arm, θ₁=135°, d₂=200, θ₃=45°, θ₄=−60°', vals: { tab: 'R 135 100 0 90\nP 90 200 0 90\nR 45 0 60 90\nR -60 0 0 90', qd: '0.0025*pi 0 0 0', pt: '' }, expect: 'T₄⁰ = [0.862 −0.5 −0.079 171.4; −0.362 −0.5 −0.787 171.4; 0.354 0.707 −0.612 142.4]; v = (−1.346, 1.346, 0) mm/s' },
    { id: 'e20p1', name: 'Exam 2020 P1: bracket, h = 400, ℓ = 200 (θ=60°, d=h, a=ℓ sin 60°, α=−90°)', vals: { tab: 'R 60 400 200*sind(60) -90', qd: '', pt: '' }, expect: 'T₁⁰ = [0.5 0 −0.866 86.6; 0.866 0 0.5 150; 0 −1 0 400]' },
    { id: 'wk3p2', name: 'Week 3 P2: planar RR, links 1 m (sample θ₁=30°, θ₂=45°)', vals: { tab: 'R 30 0 1 0\nR 45 0 1 0', qd: '1 1', pt: '' }, expect: 'T₂⁰ = [c12 −s12 0 c1+c12; s12 c12 0 s1+s12; …]' },
    { id: 'wk3p1', name: 'Week 3 P1: Stanford arm, d₂ = 0.1 (sample joints 0, 0, d₃=0.5, 0, 0, 0)', vals: { tab: 'R 0 0 0 -90\nR 0 0.1 0 90\nP 0 0.5 0 0\nR 0 0 0 -90\nR 0 0 0 90\nR 0 0 0 0', qd: '', pt: '' }, expect: 'o₆ = (c1 d3 s2 − 0.1 s1, s1 s2 d3 + 0.1 c1, c2 d3) = (0, 0.1, 0.5) at these values' },
    { id: 'wk4p2', name: 'Week 4 P2: velocity at centre of link 2 (a₁ = a₂ = 1, a_c = 0.5, θ = 30°, 45°)', vals: { tab: 'R 30 0 1 0\nR 45 0 0.5 0', qd: '1 1', pt: '' }, expect: 'J = [−a₁s₁−a_c s₁₂, −a_c s₁₂; a₁c₁+a_c c₁₂, a_c c₁₂; 0 0; 0 0; 0 0; 1 1]', note: 'Trick: shorten the last link to a_c so that frame 2 sits at the link centre.' },
    { id: 'wk4p3', name: 'Week 4 P3: cylindrical RPP (θ₁=30°, d₁=1, d₂=0.5, d₃=0.4)', vals: { tab: 'R 30 1 0 0\nP 0 0.5 0 -90\nP 0 0.4 0 0', qd: '', pt: '' }, expect: 'J = [−d₃c₁ 0 −s₁; −d₃s₁ 0 c₁; 0 1 0; 0 0 0; 0 0 0; 1 0 0]', note: 'Frames here are one valid DH choice (z₁ ∥ z₀, z₂ horizontal); the solution reads the vectors off the figure directly.' },
    { id: 'wk4p4', name: 'Week 4 P4: PRR mobile robot, frames 1–2 (d₁=1, a₂=0.5, θ₂=30°)', vals: { tab: 'P 0 1 0 -90\nR 30 0 0.5 0', qd: '', pt: '' }, expect: 'T₂⁰ = [c2 −s2 0 a2c2; 0 0 1 0; −s2 −c2 0 d1−a2s2]', note: 'Frame 3 (gripper) is not a DH frame; append it with the Matrix scratchpad: T30 = T20*[c3 0 s3 a3 s3; s3 0 −c3 −a3 c3; 0 1 0 0; 0 0 0 1].' },
    { id: 'l3', name: 'Lecture 3 example table (6 joints)', vals: { tab: 'R 180 200 100 90\nR 60 0 300 0\nR -150 0 20 -90\nP 90 300 0 90\nR -45 0 0 -90\nR 0 0 0 0', qd: '', pt: '' }, note: 'Row 6 is assumed (0, 0, 0, 0): it was not readable in the slide text.' }
  ],
  run(v, o) {
    const rows = parseDH(v.raw('tab'));
    const { As, Ts, T } = RB.fk(rows);
    o.title('Forward kinematics T<sub>' + rows.length + '</sub><sup>0</sup> = A₁ ⋯ A<sub>' + rows.length + '</sub>');
    o.mat(T, 'T<sub>' + rows.length + '</sub><sup>0</sup>');
    o.kv([['End-effector position o<sub>n</sub>', UI.vecHTML(RB.pof(T))], ['Approach z<sub>n</sub>', UI.vecHTML(RB.Rof(T).map(r => r[2]))]]);
    o.details('Individual A matrices and partial products', '<div class="mats">' + As.map((A, i) => M(A, 'A<sub>' + (i + 1) + '</sub>')).join('') + '</div><div class="mats">' + Ts.slice(1).map((Tt, i) => M(Tt, 'T<sub>' + (i + 1) + '</sub><sup>0</sup>')).join('') + '</div>');
    let p = null; if (v.raw('pt').trim()) p = RB.vec(v.raw('pt'));
    const J = RB.jacobian(rows, Ts, p);
    o.title('Geometric Jacobian ' + (p ? 'for point ' + UI.vecHTML(p) : 'for o<sub>' + rows.length + '</sub>'));
    o.mat(J, 'J');
    o.details('How each column was built', '<ol class="steps">' + rows.map((r, i) => '<li>Joint ' + (i + 1) + ' (' + (r.type === 'R' ? 'revolute' : 'prismatic') + '): z<sub>' + i + '</sub> = ' + UI.vecHTML(RB.Rof(Ts[i]).map(x => x[2])) + ', o<sub>' + i + '</sub> = ' + UI.vecHTML(RB.pof(Ts[i])) + ' → ' + (r.type === 'R' ? 'J<sub>v</sub> = z × (o<sub>n</sub> − o<sub>' + i + '</sub>), J<sub>ω</sub> = z' : 'J<sub>v</sub> = z, J<sub>ω</sub> = 0') + '</li>').join('') + '</ol>');
    o.kv([['rank J', RB.rank(J, 1e-8)], ...(rows.length <= 6 ? [['det(J<sub>v</sub>ᵀJ<sub>v</sub>) (singular if 0)', f(RB.det(RB.mul(RB.T(J.slice(0, 3)), J.slice(0, 3))))]] : [])]);
    if (v.raw('qd').trim()) {
      const qd = RB.vec(v.raw('qd')); if (qd.length !== rows.length) throw new Error('need ' + rows.length + ' joint velocities');
      const xi = RB.mul(J, qd);
      o.answer('ξ = J q̇: v = ' + UI.vecHTML(xi.slice(0, 3)) + ', ω = ' + UI.vecHTML(xi.slice(3)));
    }
  }
});

function parseCons(src, rows) {
  const out = [];
  for (const part of src.split(/[,;\n]|\band\b/)) {
    const t = part.trim(); if (!t) continue;
    const m = /^(q|θ|theta|th|d)\s*_?(\d+)\s*(>=|<=|>|<|≥|≤)\s*(.+)$/i.exec(t);
    if (!m) throw new Error('cannot read constraint "' + t + '". Use e.g. "d2 > 0" or "q2 < 0"');
    const i = +m[2] - 1; if (i < 0 || i >= rows.length) throw new Error('joint ' + m[2] + ' does not exist');
    const op = m[3] === '≥' ? '>=' : m[3] === '≤' ? '<=' : m[3];
    out.push({ i, op, v: RB.num(m[4]), txt: t });
  }
  return out;
}
const jname = (rows, i) => (rows[i].type === 'R' ? 'θ' : 'd') + '<sub>' + (i + 1) + '</sub>';
add({
  id: 'chain', topic: 'dh', title: 'Serial-chain builder: any mix of revolute and prismatic joints (FK, Jacobian, numeric IK)',
  desc: 'Build the arm row by row with <b>+ Revolute joint</b> / <b>+ Prismatic joint</b>, reorder with ↑ ↓, and switch a row between R and P. The shaded cell is the joint variable: it is the current configuration for forward kinematics and the Jacobian, and the starting guess for inverse kinematics. Fill in a target to solve the inverse kinematics numerically (many random starts, damped least squares), so every distinct solution (elbow up / down, ±d, …) is listed. Use <code>*</code> for coordinates you do not care about, and constraints such as <code>d2 &gt; 0, q2 &lt; 0</code> to pick the branch the problem asks for. A<sub>i</sub> = R<sub>z,θ</sub> T<sub>z,d</sub> T<sub>x,a</sub> R<sub>x,α</sub>.',
  inputs: [
    { id: 'tab', label: 'Joints (DH convention)', type: 'dh', rows: 5, def: 'R 0 0 90 90\nP 0 10 0 0' },
    { id: 'p', label: 'IK target position x y z (* = free; empty = no IK)', type: 'text', def: '94.822 28.102 0' },
    { id: 'R', label: 'IK target orientation R (3×3, optional)', type: 'area', rows: 3, def: '' },
    { id: 'cons', label: 'Constraints for choosing the solution (e.g. d2 > 0, q1 < 90)', type: 'text', def: 'd2 > 0' },
    { id: 'qd', label: 'Joint velocities q̇ for ξ = J q̇ (optional)', type: 'text', def: '' }
  ],
  presets: [
    { id: 'm25q23', name: 'Re-exam May 2025 Q2.3: R + P arm, a = 90, o₂ = (94.822, 28.102)', vals: { tab: 'R 0 0 90 90\nP 0 10 0 0', p: '94.822 28.102 0', R: '', cons: 'd2 > 0', qd: '' }, expect: 'θ₁ = 41°, d₂ = 41 mm', note: 'DH rows read from x = d sθ + a cθ, y = −d cθ + a sθ: joint 1 is R with a₁ = 90, α₁ = 90°, joint 2 is P along the new z. The other solution has d₂ &lt; 0 and is rejected by the constraint.' },
    { id: 'w25q23', name: 'Exam Winter 2025 Q2.3: RR 391 / 302 → (0, 592.7)', vals: { tab: 'R 0 0 391 0\nR 30 0 302 0', p: '0 592.7 *', R: '', cons: 'q2 > 0', qd: '' }, expect: 'θ₁ = 63°, θ₂ = 63°' },
    { id: 'e16p45', name: 'Exam 2016 P4.5: RR l = 0.1 → (0, −0.1)', vals: { tab: 'R 0 0 0.1 0\nR 0 0 0.1 0', p: '0 -0.1 *', R: '', cons: '', qd: '' }, expect: '(q₁, q₂) = (−30°, −120°) or (−150°, 120°)' },
    { id: 'e20p2', name: 'Exam 2020 P2: R P R R arm (FK + velocity at θ₁=135°, d₂=200, θ₃=45°, θ₄=−60°)', vals: { tab: 'R 135 100 0 90\nP 90 200 0 90\nR 45 0 60 90\nR -60 0 0 90', p: '', R: '', cons: '', qd: '0.0025*pi 0 0 0' }, expect: 'o₄ = (171.4, 171.4, 142.4); v = (−1.346, 1.346, 0) mm/s' },
    { id: 'e20p2ik', name: 'Exam 2020 P2 arm: IK back to its own o₄ (redundant check)', vals: { tab: 'R 120 100 0 90\nP 90 150 0 90\nR 30 0 60 90\nR -40 0 0 90', p: '171.4214 171.4214 142.4264', R: '', cons: 'd2 > 0', qd: '' }, expect: 'θ₁ = 135°, d₂ = 200, θ₃ = 45° (θ₄ does not move o₄)', note: 'θ₄ rotates about an axis through o₄, so only θ₁, d₂, θ₃ are solved from the 3 position equations.' },
    { id: 'stanford', name: 'Stanford arm R R P + spherical wrist (d₂ = 0.1): reach (0.3, 0.2, 0.4)', vals: { tab: 'R 0 0 0 -90\nR 0 0.1 0 90\nP 0 0.5 0 0\nR 0 0 0 -90\nR 0 0 0 90\nR 0 0 0 0', p: '0.3 0.2 0.4', R: '0 0 1\n0 1 0\n-1 0 0', cons: 'd3 > 0', qd: '' }, note: 'Full pose target (position + orientation): 6 equations, 6 joints, so a finite set of solutions.' }
  ],
  run(v, o) {
    const rows = parseDH(v.raw('tab'));
    const { As, Ts, T } = RB.fk(rows);
    const n = rows.length;
    o.p('Chain: ' + rows.map((r, i) => (r.type === 'R' ? 'R' : 'P') + '<sub>' + (i + 1) + '</sub>').join(' – ') + ' (' + n + ' joint' + (n > 1 ? 's' : '') + ')');
    o.title('Forward kinematics at the current joint values');
    o.mat(T, 'T<sub>' + n + '</sub><sup>0</sup>');
    o.kv([['o<sub>' + n + '</sub>', UI.vecHTML(RB.pof(T))]]);
    o.details('A matrices and partial products', '<div class="mats">' + As.map((A, i) => M(A, 'A<sub>' + (i + 1) + '</sub>')).join('') + '</div><div class="mats">' + Ts.slice(1).map((Tt, i) => M(Tt, 'T<sub>' + (i + 1) + '</sub><sup>0</sup>')).join('') + '</div>');
    const J = RB.jacobian(rows, Ts, null);
    o.details('Geometric Jacobian J (rank ' + RB.rank(J, 1e-8) + ')', M(J, 'J') + '<ol class="steps">' + rows.map((r, i) => '<li>' + jname(rows, i) + ': z<sub>' + i + '</sub> = ' + UI.vecHTML(RB.Rof(Ts[i]).map(x => x[2])) + ', o<sub>' + i + '</sub> = ' + UI.vecHTML(RB.pof(Ts[i])) + ' → ' + (r.type === 'R' ? 'J<sub>v</sub> = z × (o<sub>n</sub> − o<sub>' + i + '</sub>), J<sub>ω</sub> = z' : 'J<sub>v</sub> = z, J<sub>ω</sub> = 0') + '</li>').join('') + '</ol>');
    if (v.raw('qd').trim()) {
      const qd = RB.vec(v.raw('qd')); if (qd.length !== n) throw new Error('need ' + n + ' joint velocities');
      const xi = RB.mul(J, qd);
      o.answer('ξ = J q̇: v = ' + UI.vecHTML(xi.slice(0, 3)) + ', ω = ' + UI.vecHTML(xi.slice(3)));
    }
    const ps = v.raw('p').trim(), Rs = v.raw('R').trim();
    if (!ps && !Rs) { o.note('Fill in a target position to solve the inverse kinematics.'); return; }
    let p = null;
    if (ps) { const t = RB.splitTop(ps.replace(/[,()\[\]]/g, ' ').replace(/(^|\s)[*?](?=\s|$)/g, ' ? ')); if (t.length < 2 || t.length > 3) throw new Error('target position needs x y (z)'); p = [0, 1, 2].map(k => t[k] == null || t[k] === '*' || t[k] === '?' ? null : RB.num(t[k])); }
    let R = null;
    if (Rs) { R = Rs.split(/\n|;/).map(r => r.trim()).filter(r => r).map(r => RB.splitTop(r.replace(/,/g, ' ')).map(x => RB.num(x))); if (R.length < 3 || R.some(r => r.length < 3)) throw new Error('target orientation must be 3×3'); R = R.slice(0, 3).map(r => r.slice(0, 3)); }
    const cons = parseCons(v.raw('cons'), rows);
    const res = RB.ikNumeric(rows, { p, R }, { constraints: cons });
    o.title('Inverse kinematics');
    const neq = (p ? p.filter(x => x != null).length : 0) + (R ? 3 : 0);
    o.p('Target: ' + (p ? 'o<sub>' + n + '</sub> = (' + p.map(x => x == null ? '*' : f(x)).join(', ') + ')' : '') + (R ? (p ? ' and ' : '') + 'orientation R' : '') + '. ' + neq + ' equation' + (neq > 1 ? 's' : '') + ', ' + n + ' unknown' + (n > 1 ? 's' : '') + '.');
    if (!res.sols.length) { o.warn('No configuration reaches this target (searched 80 starting points). The target is probably outside the workspace, or a fixed DH parameter is wrong.'); return; }
    const fz = res.frozen.map((z, i) => z ? jname(rows, i) : null).filter(x => x);
    if (fz.length) o.note(fz.join(', ') + (fz.length > 1 ? ' do' : ' does') + ' not change the target, so ' + (fz.length > 1 ? 'they keep' : 'it keeps') + ' the value from the table.');
    if (res.redundant) o.warn('More joints than equations: there are infinitely many solutions. The list shows the distinct ones found, closest to your starting guess first. Fix a joint by adding constraints, or add an orientation target.');
    const best = res.sols[0];
    if (cons.length && !best.ok) o.warn('No solution satisfies all constraints (' + cons.map(c => c.txt).join(', ') + '). Showing every solution found.');
    o.answer((cons.length && best.ok ? 'Solution satisfying ' + cons.map(c => c.txt).join(', ') + ': ' : 'Closest solution to the starting guess: ') + best.q.map((x, i) => jname(rows, i) + ' = ' + (rows[i].type === 'R' ? deg(x) : f(x, 4))).join(', '));
    const shown = res.sols.slice(0, res.redundant ? 6 : 12);
    o.h('<table class="grid"><tr><th>#</th>' + rows.map((r, i) => '<th>' + jname(rows, i) + '</th>').join('') + '<th>o<sub>' + n + '</sub> reached</th><th>residual</th>' + (cons.length ? '<th>constraints</th>' : '') + '</tr>' + shown.map((s, k) => {
      const Tq = RB.fk(rows.map((r, i) => Object.assign({}, r, r.type === 'R' ? { theta: s.q[i] } : { d: s.q[i] }))).T;
      return '<tr' + (k === 0 ? ' class="best"' : '') + '><td>' + (k + 1) + '</td>' + s.q.map((x, i) => '<td>' + (rows[i].type === 'R' ? deg(x) : f(x, 4)) + '</td>').join('') + '<td>' + UI.vecHTML(RB.pof(Tq)) + '</td><td>' + f(s.err, 2) + '</td>' + (cons.length ? '<td>' + (s.ok ? '✓' : '✗') + '</td>' : '') + '</tr>';
    }).join('') + '</table>');
    if (res.sols.length > shown.length) o.note((res.sols.length - shown.length) + ' more solutions not shown.');
    o.note('Angles are wrapped to (−180°, 180°]. If the exam uses another range, add 360° where needed. Put a solution back into the table (shaded cells) to see its T matrix and Jacobian.');
  }
});

add({
  id: 'dhA', topic: 'dh', title: 'DH parameters from a (partial) homogeneous matrix',
  desc: 'Enter A<sub>i</sub> row by row; write <code>?</code> for unknown entries. Uses A = [cθ −sθcα sθsα a cθ; sθ cθcα −cθsα a sθ; 0 sα cα d; 0 0 0 1]. Angles are reported in [0°, 360°).',
  inputs: [{ id: 'A', label: 'Matrix A (4 rows, ? = unknown)', type: 'area', rows: 4, def: '0 -1/2 sqrt(3)/2 0\n1 0 0 2\n0 sqrt(3)/2 1/2 0\n0 0 0 1' }],
  presets: [
    { id: 'e17p1', name: 'Exam 2017 P1', vals: { A: '0 -1/2 sqrt(3)/2 0\n1 0 0 2\n0 sqrt(3)/2 1/2 0\n0 0 0 1' }, expect: 'θ = 90°, d = 0, a = 2, α = 60°' },
    { id: 'e16p2', name: 'Exam 2016 P2', vals: { A: '1 0 0 3\n0 1/sqrt(2) -1/sqrt(2) 0\n0 1/sqrt(2) 1/sqrt(2) 0\n0 0 0 1' }, expect: 'θ = 0, d = 0, a = 3, α = 45°' },
    { id: 'e19p1', name: 'Exam 2019 P1 (partial matrix)', vals: { A: '? ? -3/4 1\n? 1/4 ? sqrt(3)\n0 ? ? 1/3\n0 0 0 1' }, expect: 'd = 1/3, θ = 60°, α = −60° (= 300°), a = 2' }
  ],
  run(v, o) {
    const rows = v.raw('A').split(/\n|;/).map(r => r.trim()).filter(r => r);
    const A = rows.map(r => RB.splitTop(r.replace(/,/g, ' ')).map(x => x === '?' ? null : RB.num(x)));
    if (A.length < 3) throw new Error('need at least the first 3 rows');
    const r = RB.dhFromA(A);
    o.steps(r.log);
    o.answer('θ = ' + (r.theta == null ? '?' : deg(r.theta)) + ', d = ' + f(r.d) + ', a = ' + f(r.a) + ', α = ' + (r.alpha == null ? '?' : deg(r.alpha) + (r.alpha > 180 ? ' (= ' + deg(r.alpha - 360) + ')' : '')));
    if (r.A) {
      o.mat(r.A, 'Full A');
      let err = 0; A.forEach((row, i) => row.forEach((x, j) => { if (x != null) err = Math.max(err, Math.abs(x - r.A[i][j])); }));
      if (err > 1e-3) o.warn('The given entries do not all match a DH matrix (max deviation ' + f(err) + '). Check r₃₁ = 0 and the rotation part.');
      else o.note('All given entries are reproduced (max deviation ' + f(err) + ').');
    }
  }
});

/* ===================== 3. Inverse kinematics ===================== */
add({
  id: 'ik2r', topic: 'ik', title: 'Planar 2-link (RR) inverse kinematics',
  desc: 'x = a₁c₁ + a₂c₁₂, y = a₁s₁ + a₂s₁₂. cos θ₂ = (x² + y² − a₁² − a₂²)/(2a₁a₂); θ₁ = atan2(y, x) − atan2(a₂s₂, a₁ + a₂c₂). Course naming: “elbow down” ⇔ θ₂ > 0.',
  inputs: [
    { id: 'a1', label: 'a₁', type: 'num', def: '1' }, { id: 'a2', label: 'a₂', type: 'num', def: '1' },
    { id: 'x', label: 'x target', type: 'num', def: '1' }, { id: 'y', label: 'y target', type: 'num', def: '1' }
  ],
  presets: [
    { id: 'w25q23', name: 'Exam Winter 2025 Q2.3 (391, 302 → (0, 592.7))', vals: { a1: '391', a2: '302', x: '0', y: '592.7' }, expect: 'θ₁ = 63°, θ₂ = 63° (elbow down)' },
    { id: 'e16p45', name: 'Exam 2016 P4.5 (l = 0.1, target (0, −0.1))', vals: { a1: '0.1', a2: '0.1', x: '0', y: '-0.1' }, expect: '(q₁, q₂) = (−30°, −120°) or (−150°, 120°)' },
    { id: 'wk3p2ik', name: 'Week 3 P2 Q2 (a = 1 m, sample target (1, 1))', vals: { a1: '1', a2: '1', x: '1', y: '1' } }
  ],
  run(v, o) {
    const a1 = v.n('a1'), a2 = v.n('a2'), x = v.n('x'), y = v.n('y');
    const r = RB.ikRR(a1, a2, x, y);
    o.steps(['r = √(x² + y²) = ' + f(Math.hypot(x, y)), 'cos θ₂ = (r² − a₁² − a₂²)/(2a₁a₂) = ' + f(r.c2)]);
    if (!r.reachable) { o.warn('|cos θ₂| > 1: the point is outside the workspace (|a₁ − a₂| ≤ r ≤ a₁ + a₂).'); return; }
    o.kv(r.sols.map(s => [s.name, 'θ₁ = ' + deg(s.t1) + ', θ₂ = ' + deg(s.t2) + ' &nbsp; <span class="mute">(' + f(s.t1 * RB.D2R) + ', ' + f(s.t2 * RB.D2R) + ' rad)</span>']));
    const s = r.sols[0]; const chk = [a1 * Math.cos(s.t1 * RB.D2R) + a2 * Math.cos((s.t1 + s.t2) * RB.D2R), a1 * Math.sin(s.t1 * RB.D2R) + a2 * Math.sin((s.t1 + s.t2) * RB.D2R)];
    o.note('Check (forward kinematics of solution 1): ' + UI.vecHTML(chk));
  }
});
add({
  id: 'ikrp', topic: 'ik', title: 'Revolute + prismatic arm inverse kinematics (x = d sθ + a cθ, y = −d cθ + a sθ)',
  desc: 'Form of the May 2025 re-exam: o₂ = (d₂ sin θ₁ + a cos θ₁, −d₂ cos θ₁ + a sin θ₁). Then d₂² = x² + y² − a² and θ₁ = atan2(y, x) − atan2(−d₂, a).',
  inputs: [{ id: 'a', label: 'fixed offset a', type: 'num', def: '90' }, { id: 'x', label: 'x', type: 'num', def: '94.822' }, { id: 'y', label: 'y', type: 'num', def: '28.102' }],
  presets: [{ id: 'm25q23', name: 'Re-exam May 2025 Q2.3', vals: { a: '90', x: '94.822', y: '28.102' }, expect: 'θ₁ = 41°, d₂ = 41 mm' }],
  run(v, o) {
    const a = v.n('a'), x = v.n('x'), y = v.n('y'); const r = RB.ikRP(a, x, y);
    o.steps(['x² + y² = d₂² + a² ⇒ d₂ = ±√(x² + y² − a²)', 'x + i y = (a − i d₂) e<sup>iθ₁</sup> ⇒ θ₁ = atan2(y, x) − atan2(−d₂, a)']);
    if (!r.reachable) { o.warn('x² + y² < a²: unreachable'); return; }
    o.kv(r.sols.map(s => ['d₂ ' + (s.d > 0 ? '&gt; 0' : '&lt; 0'), 'd₂ = ' + f(s.d) + ', θ₁ = ' + deg(s.t1)]));
  }
});
add({
  id: 'wrist', topic: 'ik', title: 'Spherical wrist: kinematic decoupling',
  desc: 'Wrist centre o<sub>c</sub> = o − d₆ R k (k = (0,0,1)). Solve the arm for o<sub>c</sub>, then R₆³ = (R₃⁰)ᵀ R gives the wrist angles as ZYZ Euler angles.',
  inputs: [
    { id: 'T', label: 'Desired end-effector pose T (4×4)', type: 'area', rows: 4, def: '0 0 1 0.5\n0 1 0 0.2\n-1 0 0 0.3\n0 0 0 1' },
    { id: 'd6', label: 'd₆ (wrist centre to tool flange)', type: 'num', def: '0.1' },
    { id: 'R03', label: 'Optional R₃⁰ (3×3) once the arm angles are known', type: 'area', rows: 3, def: '' }
  ],
  presets: [],
  run(v, o) {
    const T = RB.mat(v.raw('T')); const R = RB.Rof(T), p = RB.pof(T), d6 = v.n('d6');
    const oc = RB.sub(p, RB.scale(R.map(r => r[2]), d6));
    o.answer('o<sub>c</sub> = (o<sub>x</sub> − d₆r₁₃, o<sub>y</sub> − d₆r₂₃, o<sub>z</sub> − d₆r₃₃) = ' + UI.vecHTML(oc));
    if (v.raw('R03').trim()) {
      const R03 = RB.mat(v.raw('R03')); const R36 = RB.mul(RB.T(R03), R); o.mat(R36, 'R₆³ = (R₃⁰)ᵀR');
      const z = RB.zyzFromR(R36); if (z.singular) o.warn(z.note); else o.kv(z.sols.map((s, i) => ['Wrist solution ' + (i + 1), 'θ₄ = ' + deg(s.phi) + ', θ₅ = ' + deg(s.theta) + ', θ₆ = ' + deg(s.psi)]));
    }
  }
});

/* ===================== 4. Velocity kinematics ===================== */
add({
  id: 'jac', topic: 'vel', title: 'Use a given Jacobian: velocities, inverse velocities, static forces, singularity',
  desc: 'ξ = (v, ω) = J q̇. Inverse: q̇ = J⁺ ξ (J⁻¹ if square, Jᵀ(JJᵀ)⁻¹ if J is wide, (JᵀJ)⁻¹Jᵀ if tall). Statics: τ = Jᵀ F.',
  inputs: [
    { id: 'J', label: 'Jacobian J (rows = 6 or fewer)', type: 'area', rows: 6, def: '-0.597 -0.244\n0 -0.178\n0 0\n0 0\n0 0\n1 1' },
    { id: 'mode', label: 'Task', type: 'select', opts: [['fwd', 'Joint velocities → ξ = J q̇ (one set per line)'], ['inv', 'Desired ξ → q̇ = J⁺ξ'], ['stat', 'End-effector wrench F → joint torques τ = JᵀF']], def: 'fwd' },
    { id: 'x', label: 'Input vectors (one per line)', type: 'area', rows: 4, def: '1 1\n1 -1\n1.371 -3.354\n-0.409 0' }
  ],
  presets: [
    { id: 'w25q31', name: 'Exam Winter 2025 Q3.1', vals: { J: '-0.597 -0.244\n0 -0.178\n0 0\n0 0\n0 0\n1 1', mode: 'fwd', x: '1 1\n1 -1\n1.371 -3.354\n-0.409 0' }, expect: '(−0.841, −0.178), (−0.353, 0.178), (0, 0.597), (0.244, 0)' },
    { id: 'm25q31', name: 'Re-exam May 2025 Q3.1', vals: { J: '-0.4 0.8\n0.7 -0.6\n0 0\n0 0\n0 0\n1 0', mode: 'fwd', x: '0.1 0.01\n-0.1 0.01\n0.1 0.05\n0.2 -0.05' }, expect: '(−0.032, 0.064), (0.048, −0.076), (0, 0.04), (−0.12, 0.17)' },
    { id: 'l6', name: 'Lecture 6: soccer catcher, q̇ = J⁺ξ', vals: { J: '-1.5 -1 -0.6 -0.02\n0.4 0.1 0.4 0.15\n0 0 0 0\n0 0 0 0\n0 0 0 0\n1 1 1 1', mode: 'inv', x: '-9.89 -1.5 0 0 0 0' }, expect: 'q̇ = (3.596, 9.246, −7.746, −5.096)', note: 'Rows 3–5 are zero, so J has rank 3 and the full 6×4 J cannot be inverted. Following the slide, only the 3 non-zero rows are used: q̇ = Jᵀ(JJᵀ)⁻¹ξ.' }
  ],
  run(v, o) {
    let J = RB.mat(v.raw('J'));
    const X = v.raw('x').split('\n').map(l => l.trim()).filter(l => l).map(RB.vec);
    const mode = v.raw('mode');
    o.kv([['size', J.length + ' × ' + J[0].length], ['rank', RB.rank(J, 1e-9)]]);
    if (mode === 'fwd') {
      o.h('<table class="grid"><tr><th>q̇</th><th>ξ = J q̇</th><th>v<sub>x</sub>, v<sub>y</sub></th></tr>' + X.map(q => { if (q.length !== J[0].length) throw new Error('each q̇ needs ' + J[0].length + ' entries'); const xi = RB.mul(J, q); return '<tr><td>' + UI.vecHTML(q) + '</td><td>' + UI.vecHTML(xi) + '</td><td><b>' + UI.vecHTML(xi.slice(0, 2)) + '</b></td></tr>'; }).join('') + '</table>');
    } else if (mode === 'inv') {
      // drop all-zero rows (and the matching entries of ξ) so the reduced J has full row rank
      const keep = J.map((r, i) => r.some(x => Math.abs(x) > 1e-12) ? i : -1).filter(i => i >= 0);
      if (keep.length < J.length) o.note('Rows ' + J.map((_, i) => i + 1).filter(i => !keep.includes(i - 1)).join(', ') + ' of J are zero and were dropped (those ξ components must be 0).');
      const Jr = keep.map(i => J[i]);
      const { P, kind } = RB.pinv(Jr); o.p('Using the ' + kind + '.'); o.mat(P, 'J⁺');
      for (const x of X) { if (x.length !== J.length) throw new Error('each ξ needs ' + J.length + ' entries'); const q = RB.mul(P, keep.map(i => x[i])); o.answer('ξ = ' + UI.vecHTML(x) + ' → q̇ = ' + UI.vecHTML(q) + '; check J q̇ = ' + UI.vecHTML(RB.mul(J, q))); }
    } else {
      for (const F of X) { if (F.length !== J.length) throw new Error('each F needs ' + J.length + ' entries'); o.answer('F = ' + UI.vecHTML(F) + ' → τ = JᵀF = ' + UI.vecHTML(RB.mul(RB.T(J), F))); }
    }
    if (J.length === J[0].length) o.p('det J = ' + f(RB.det(J)) + (Math.abs(RB.det(J)) < 1e-9 ? ' → singular configuration' : ''));
  }
});

/* ===================== 5. Trajectory planning ===================== */
add({
  id: 'poly', topic: 'traj', title: 'Cubic / quintic interpolation between two states',
  desc: 'Cubic matches q and q̇ at both ends; quintic also matches q̈. Solves M c = b for q(t) = c₀ + c₁t + … .',
  inputs: [
    { id: 'ord', label: 'Polynomial', type: 'select', opts: [['5', 'Quintic (q, q̇, q̈)'], ['3', 'Cubic (q, q̇)']], def: '5' },
    { id: 'tA', label: 't_A', type: 'num', def: '0' }, { id: 'tB', label: 't_B', type: 'num', def: '2' },
    { id: 'A', label: 'Start q_A, q̇_A, q̈_A', type: 'text', def: 'pi/4, 0, 0' },
    { id: 'B', label: 'End q_B, q̇_B, q̈_B', type: 'text', def: '0, 1, 0' }
  ],
  presets: [
    { id: 'w25q32', name: 'Exam Winter 2025 Q3.2', vals: { ord: '5', tA: '0', tB: '2', A: 'pi/4, 0, 0', B: '0, 1, 0' }, expect: 'c = (0.7854, 0, 0, −1.982, 1.611, −0.3348)' },
    { id: 'm25q32', name: 'Re-exam May 2025 Q3.2', vals: { ord: '5', tA: '0', tB: '2.5', A: '0, 0.2, 0', B: 'pi/4, 0, 0' }, expect: 'c = (0, 0.2, 0, 0.31066, −0.19919, 0.03289)' },
    { id: 'l6j1', name: 'Lecture 6 cubic, joint 1 (0.25π → 0.33π, q̇_B = 3.60)', vals: { ord: '3', tA: '0', tB: '1', A: '0.25*pi, 0', B: '0.33*pi, 3.60' }, expect: 'c = (0.785, 0, −2.842, 3.093)' },
    { id: 'l6j2', name: 'Lecture 6 cubic, joint 2', vals: { ord: '3', tA: '0', tB: '1', A: '0.6*pi, 0', B: '0.4*pi, 9.25' }, expect: 'c = (1.885, 0, −11.131, 10.503)' }
  ],
  run(v, o) {
    const ord = +v.raw('ord'), tA = v.n('tA'), tB = v.n('tB');
    const A = RB.vec(v.raw('A')), B = RB.vec(v.raw('B'));
    const need = ord === 3 ? 2 : 3; while (A.length < need) A.push(0); while (B.length < need) B.push(0);
    const r = RB.polyTraj(ord, tA, tB, A, B);
    o.mats([[r.M, 'M'], [r.b, 'b'], [r.c, 'c = M⁻¹b']]);
    o.answer(r.c.map((c, i) => 'c<sub>' + i + '</sub> = ' + f(c, 5)).join(', '));
    o.p('q(t) = ' + RB.fpoly(r.c.slice().reverse(), 't', 5));
    const pts = []; for (let i = 0; i <= 200; i++) { const t = tA + (tB - tA) * i / 200; pts.push(t); }
    const c1 = RB.polyder(r.c), c2 = RB.polyder(c1);
    o.plot([{ name: 'q', pts: pts.map(t => [t, RB.polyval(r.c, t)]) }, { name: 'q̇', pts: pts.map(t => [t, RB.polyval(c1, t)]) }, { name: 'q̈', pts: pts.map(t => [t, RB.polyval(c2, t)]), dash: true }], { xlabel: 't' });
    const mx = arr => Math.max(...arr.map(Math.abs));
    o.kv([['max |q̇|', f(mx(pts.map(t => RB.polyval(c1, t))))], ['max |q̈|', f(mx(pts.map(t => RB.polyval(c2, t))))]]);
  }
});
add({
  id: 'profile', topic: 'traj', title: 'Piecewise jerk / acceleration profile: integrate, find v_max, s, and solve for T',
  desc: 'One segment per line: <code>t_start, t_end, expression</code> in t (absolute time). Bounds and expressions may use an unknown <code>T</code>. The calculator integrates numerically (RK4) and can solve for T such that s(end) hits a target.',
  inputs: [
    { id: 'mode', label: 'Segments give', type: 'select', opts: [['jerk', 'jerk j(t) = s⃛'], ['acc', 'acceleration a(t) = s̈']], def: 'jerk' },
    { id: 'segs', label: 'Segments (t0, t1, expr)', type: 'area', rows: 5, def: '0, 2, 10 sin(pi t)\n2, T, 0\nT, T+2, 10 sin(pi + pi (t - T))' },
    { id: 'init', label: 'Initial s, v, a', type: 'text', def: '0, 0, 0' },
    { id: 'T', label: 'T (leave empty to solve for it)', type: 'num', def: '' },
    { id: 'target', label: 'Target s at the end (used when solving for T)', type: 'num', def: '20' },
    { id: 'range', label: 'Search range for T', type: 'text', def: '0.001, 100' },
    { id: 'at', label: 'Report the state at times (optional)', type: 'text', def: '2' }
  ],
  presets: [
    { id: 'e17p3', name: 'Exam 2017 P3: sine jerk, s(T+2) = 20 m', vals: { mode: 'jerk', segs: '0, 2, 10 sin(pi t)\n2, T, 0\nT, T+2, 10 sin(pi + pi (t - T))', init: '0,0,0', T: '', target: '20', range: '2, 50', at: '2' }, expect: 'v_max = 20/π = 6.366 m/s, s(2) = 20/π = 6.366 m, T = π = 3.1416 s' },
    { id: 'e19p3', name: 'Exam 2019 P3: piecewise acceleration, s(T+3) = 40 m', vals: { mode: 'acc', segs: '0, 1, 2t\n1, 3, 3 - t\n3, T, 0\nT, T+2, T - t\nT+2, T+3, 2t - 6 - 2T', init: '0,0,0', T: '', target: '40', range: '3, 100', at: '3' }, expect: 'v_max = 3, s(3) = 5, T = 13, max jerk = 2' },
    { id: 'e16p3', name: 'Exam 2016 P3: constant jerk ±10, q(10) = 100 (unknown t₁ = T)', vals: { mode: 'jerk', segs: '0, T, 10\nT, 2T, -10\n2T, 10-2T, 0\n10-2T, 10-T, -10\n10-T, 10, 10', init: '0,0,0', T: '', target: '100', range: '0.01, 2.5', at: '5' }, expect: 't₁ = 1.1378 s, q̇_max = 12.946' },
    { id: 'e20p3', name: 'Exam 2020 P3: a = a_max sin(2πt/t_a), a_max = 100g, s_a = 0.03 m', vals: { mode: 'acc', segs: '0, T, 100*9.82*sin(2*pi*t/T)', init: '0,0,0', T: '', target: '0.03', range: '0.0001, 1', at: '' }, expect: 't_a = 0.01385 s, v_max = 4.33 m/s, j_max = 4.453·10⁵ m/s³' }
  ],
  run(v, o) {
    const mode = v.raw('mode');
    const segs = v.raw('segs').split('\n').map(l => l.trim()).filter(l => l).map(l => {
      const parts = RB.splitTop(l.replace(/,/g, ' , ')).filter(x => x !== ',');
      // re-split by top-level commas properly
      const raw = []; let depth = 0, cur = '';
      for (const ch of l) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { raw.push(cur); cur = ''; } else cur += ch; }
      raw.push(cur);
      if (raw.length !== 3) throw new Error('need "t0, t1, expression" in: ' + l + (parts ? '' : ''));
      return { t0: RB.compile(raw[0], ['t', 'T']), t1: RB.compile(raw[1], ['t', 'T']), f: RB.compile(raw[2], ['t', 'T']), src: raw.map(s => s.trim()) };
    });
    const init = RB.vec(v.raw('init')); while (init.length < 3) init.push(0);
    let T = v.raw('T').trim() ? v.n('T') : null;
    if (T == null) {
      const target = v.n('target'); const [lo, hi] = RB.vec(v.raw('range'));
      T = RB.findRoot(TT => RB.profile(segs, mode, TT, init, 300).end.s - target, lo, hi, 300);
      if (T == null) { o.warn('No T in [' + f(lo) + ', ' + f(hi) + '] gives s(end) = ' + f(target) + '. Widen the range.'); return; }
      o.answer('T = ' + f(T, 6) + ' gives s(end) = ' + f(target));
    }
    const pr = RB.profile(segs, mode, T, init, 2000);
    const pts = pr.pts;
    const amax = Math.max(...pts.map(p => Math.abs(p.a))), vmax = pts.reduce((b, p) => Math.abs(p.v) > Math.abs(b.v) ? p : b), jmax = Math.max(...pts.map(p => Math.abs(p.j)));
    o.kv([['max |v|', f(vmax.v, 5) + ' at t = ' + f(vmax.t, 4)], ['max |a|', f(amax, 5)], ['max |jerk|', f(jmax, 5) + (mode === 'acc' ? ' (numerical derivative; jumps in a show up as spikes)' : '')], ['end state', 't = ' + f(pr.end.t, 5) + ', s = ' + f(pr.end.s, 5) + ', v = ' + f(pr.end.v, 5) + ', a = ' + f(pr.end.a, 5)]]);
    o.h('<table class="grid"><tr><th>segment</th><th>t</th><th>s</th><th>v</th><th>a</th></tr>' + pr.marks.map((m, i) => '<tr><td>' + UI.esc(segs[i].src[2]) + '</td><td>' + f(m.t0, 4) + ' → ' + f(m.t1, 4) + '</td><td>' + f(m.s, 5) + '</td><td>' + f(m.v, 5) + '</td><td>' + f(m.a, 5) + '</td></tr>').join('') + '</table>');
    if (v.raw('at').trim()) {
      const ts = RB.vec(v.raw('at'));
      const at = t => { let best = pts[0]; for (const p of pts) if (Math.abs(p.t - t) < Math.abs(best.t - t)) best = p; return best; };
      o.kv(ts.map(t => { const p = at(t); return ['t = ' + f(t), 's = ' + f(p.s, 5) + ', v = ' + f(p.v, 5) + ', a = ' + f(p.a, 5)]; }));
    }
    const sc = (arr, k) => { const m = Math.max(...arr.map(Math.abs)) || 1; return m; };
    const S = sc(pts.map(p => p.s)), V = sc(pts.map(p => p.v)), A = sc(pts.map(p => p.a));
    o.plot([{ name: 's / ' + f(S, 3), pts: pts.map(p => [p.t, p.s / S]) }, { name: 'v / ' + f(V, 3), pts: pts.map(p => [p.t, p.v / V]) }, { name: 'a / ' + f(A, 3), pts: pts.map(p => [p.t, p.a / A]), dash: true }], { xlabel: 't (curves normalised by their max)' });
  }
});
add({
  id: 'closedtraj', topic: 'traj', title: 'Closed-form helpers: sinusoidal approach motion and symmetric constant-jerk path',
  desc: '<b>Sine acceleration</b> a = a<sub>max</sub> sin(2πt/t<sub>a</sub>): s(t<sub>a</sub>) = a<sub>max</sub>t<sub>a</sub>²/(2π), v<sub>max</sub> = a<sub>max</sub>t<sub>a</sub>/π, j<sub>max</sub> = 2πa<sub>max</sub>/t<sub>a</sub>. <b>Constant jerk J</b>, rest-to-rest over [0, t<sub>f</sub>], distance D, phases t₁, t₁, cruise: D/2 = J t₁²(t<sub>f</sub>/2 − t₁), q̇<sub>max</sub> = J t₁².',
  inputs: [
    { id: 'kind', label: 'Problem', type: 'select', opts: [['sine', 'Sine acceleration: find t_a from s_a and a_max'], ['jerk', 'Constant jerk: find t₁ from D, t_f, J']], def: 'sine' },
    { id: 'p1', label: 's_a  or  D', type: 'num', def: '0.03' }, { id: 'p2', label: 'a_max  or  t_f', type: 'num', def: '100*9.82' }, { id: 'p3', label: '(unused)  or  J', type: 'num', def: '10' }
  ],
  presets: [
    { id: 'e20p3c', name: 'Exam 2020 P3 closed form', vals: { kind: 'sine', p1: '0.03', p2: '100*9.82', p3: '0' }, expect: 't_a = 0.01385 s, v_max = 4.33, j_max = 4.453·10⁵' },
    { id: 'e16p3c', name: 'Exam 2016 P3 closed form', vals: { kind: 'jerk', p1: '100', p2: '10', p3: '10' }, expect: 't₁ = 1.137805, q̇_max = 12.946' }
  ],
  run(v, o) {
    if (v.raw('kind') === 'sine') {
      const sa = v.n('p1'), am = v.n('p2'); const ta = Math.sqrt(2 * Math.PI * sa / am);
      o.steps(['v(t) = a<sub>max</sub>t<sub>a</sub>/(2π)·(1 − cos(2πt/t<sub>a</sub>))', 's(t) = a<sub>max</sub>t<sub>a</sub>/(2π)·(t − t<sub>a</sub>/(2π) sin(2πt/t<sub>a</sub>))', 'j(t) = (2π a<sub>max</sub>/t<sub>a</sub>) cos(2πt/t<sub>a</sub>)', 's(t<sub>a</sub>) = a<sub>max</sub>t<sub>a</sub>²/(2π) = s<sub>a</sub> ⇒ t<sub>a</sub> = √(2π s<sub>a</sub>/a<sub>max</sub>)']);
      o.answer('t<sub>a</sub> = ' + f(ta, 6) + ' s, v<sub>max</sub> = v(t<sub>a</sub>/2) = ' + f(am * ta / Math.PI, 5) + ', j<sub>max</sub> = ' + f(2 * Math.PI * am / ta, 5));
    } else {
      const D = v.n('p1'), tf = v.n('p2'), J = v.n('p3');
      const t1 = RB.bisect(t => J * t * t * (tf / 2 - t) - D / 2, 0, tf / 4);
      if (t1 == null) { o.warn('No solution with t₁ ≤ t_f/4: jerk too small for this distance and time.'); return; }
      o.steps(['Phase 1 (0…t₁): j = J, q = Jt³/6, q̇ = Jt²/2', 'Phase 2 (t₁…2t₁): j = −J, ends with q̈ = 0, q̇ = J t₁², q = J t₁³', 'Cruise to t<sub>f</sub>/2 at q̇ = Jt₁²: D/2 = J t₁³ + (t<sub>f</sub>/2 − 2t₁) J t₁² = J t₁²(t<sub>f</sub>/2 − t₁)']);
      o.answer('t₁ = ' + f(t1, 7) + ' s, q̇<sub>max</sub> = J t₁² = ' + f(J * t1 * t1, 6));
      o.p('Segments: q = (J/6)t³ on [0, t₁]; q = −(J/6)t³ + J t₁ t² − J t₁² t + J t₁³/3 on [t₁, 2t₁]; q = J t₁² t − J t₁³ on [2t₁, t<sub>f</sub>/2] (J = ' + f(J) + ').');
    }
  }
});

/* ===================== 6. Dynamics ===================== */
add({
  id: 'twolink', topic: 'dyn', title: 'Planar 2-link arm: Euler–Lagrange model D(q), Christoffel symbols, g(q), τ',
  desc: 'a = I₁ + I₂ + m₁l<sub>c1</sub>² + m₂(l₁² + l<sub>c2</sub>²), b = m₂l₁l<sub>c2</sub>, d = I₂ + m₂l<sub>c2</sub>². D = [a + 2b cos q₂, d + b cos q₂; d + b cos q₂, d]. Gravity acts along −y₀ (arm in the vertical plane, q₁ measured from x₀). I<sub>i</sub> = inertia about the axis ⟂ to the plane through the link’s centre of mass.',
  inputs: [
    { id: 'm', label: 'm₁, m₂', type: 'text', def: '1, 1' }, { id: 'l1', label: 'l₁', type: 'num', def: '1' },
    { id: 'lc', label: 'l_c1, l_c2', type: 'text', def: '0.5, 0.5' }, { id: 'I', label: 'I₁, I₂ (zz about COM)', type: 'text', def: '101/1200, 101/1200' },
    { id: 'g', label: 'g', type: 'num', def: '9.81' },
    { id: 'q', label: 'q₁, q₂ (deg)', type: 'text', def: '0, 0' }, { id: 'dq', label: 'q̇₁, q̇₂ (rad/s)', type: 'text', def: '0, 0' }, { id: 'ddq', label: 'q̈₁, q̈₂ (rad/s²)', type: 'text', def: '0, 0' },
    { id: 'Jm', label: 'Optional motor inertia J_m1 r₁², J_m2 r₂² added to the diagonal', type: 'text', def: '' }
  ],
  presets: [
    { id: 'wk6', name: 'Week 6 P1: m = 1, L = 1, links L × 0.1L × 0.1L', vals: { m: '1, 1', l1: '1', lc: '0.5, 0.5', I: '101/1200, 101/1200', g: '9.81', q: '0, 0', dq: '0, 0', ddq: '0, 0', Jm: '' }, expect: 'D = mL²/1200·[2002 + 1200 cos q₂, 401 + 600 cos q₂; …, 401] → at q₂ = 0: [3202, 1001; 1001, 401]/1200; c₁₂₁ = c₂₁₁ = c₂₂₁ = −(mL²/2) sin q₂, c₁₁₂ = (mL²/2) sin q₂; g₁ = mgL(1.5c₁ + 0.5c₁₂), g₂ = 0.5mgLc₁₂' }
  ],
  run(v, o) {
    const [m1, m2] = RB.vec(v.raw('m')), [lc1, lc2] = RB.vec(v.raw('lc')), [I1, I2] = RB.vec(v.raw('I'));
    const q = RB.vec(v.raw('q')).map(x => x * RB.D2R), dq = RB.vec(v.raw('dq')), ddq = RB.vec(v.raw('ddq'));
    const Jm = v.raw('Jm').trim() ? RB.vec(v.raw('Jm')) : null;
    const r = RB.twoLink({ m1, m2, l1: v.n('l1'), lc1, lc2, I1, I2, g: v.n('g'), q, dq, ddq, Jm });
    o.kv([['a', f(r.a, 6)], ['b', f(r.b, 6)], ['d', f(r.d, 6)]]);
    o.mats([[r.D, 'D(q)'], [r.C, 'C(q,q̇)'], [r.g, 'g(q)']]);
    o.kv([['c₁₂₁ = c₂₁₁ = c₂₂₁ = −b sin q₂', f(r.chr.c121, 6)], ['c₁₁₂ = b sin q₂', f(r.chr.c112, 6)], ['c₁₁₁ = c₁₂₂ = c₂₁₂ = c₂₂₂', '0']]);
    o.answer('τ = D q̈ + C q̇ + g = ' + UI.vecHTML(r.tau, 5));
    o.p('Equations: τ₁ = d₁₁q̈₁ + d₁₂q̈₂ + 2c₁₂₁q̇₁q̇₂ + c₂₂₁q̇₂² + g₁ ; τ₂ = d₂₁q̈₁ + d₂₂q̈₂ + c₁₁₂q̇₁² + g₂');
  }
});
add({
  id: 'inertia', topic: 'dyn', title: 'Inertia of simple bodies (about the centre of mass) and parallel-axis shift',
  desc: 'Box a × b × c (x, y, z): I<sub>xx</sub> = m(b² + c²)/12 etc. Slender rod of length L: mL²/12 about the centre. Solid cylinder radius r, length h (axis z): I<sub>zz</sub> = mr²/2, I<sub>xx</sub> = m(3r² + h²)/12. Parallel axis: I = I<sub>c</sub> + m d².',
  inputs: [{ id: 'm', label: 'mass m', type: 'num', def: '1' }, { id: 'dims', label: 'Box a, b, c  (or cylinder r, h)', type: 'text', def: '1, 0.1, 0.1' }, { id: 'shape', label: 'Shape', type: 'select', opts: [['box', 'box'], ['cyl', 'solid cylinder']], def: 'box' }, { id: 'dist', label: 'Optional parallel-axis distance d', type: 'num', def: '0' }],
  presets: [{ id: 'wk6i', name: 'Week 6 link (L × 0.1L × 0.1L, m = 1, L = 1)', vals: { m: '1', dims: '1, 0.1, 0.1', shape: 'box', dist: '0' }, expect: 'I_xx = mL²/600, I_yy = I_zz = 101mL²/1200 = 0.08417' }],
  run(v, o) {
    const m = v.n('m'), d = RB.vec(v.raw('dims')), dd = v.n('dist');
    let I;
    if (v.raw('shape') === 'box') I = RB.boxInertia(m, d[0], d[1], d[2]);
    else { const [r, h] = d; I = { Ixx: m * (3 * r * r + h * h) / 12, Iyy: m * (3 * r * r + h * h) / 12, Izz: m * r * r / 2 }; }
    o.kv([['I<sub>xx</sub>', f(I.Ixx, 6)], ['I<sub>yy</sub>', f(I.Iyy, 6)], ['I<sub>zz</sub>', f(I.Izz, 6)]]);
    if (dd) o.p('Parallel axis: add m d² = ' + f(m * dd * dd, 6) + ' to the inertia about an axis parallel to the chosen one.');
  }
});

/* ===================== 7. Control ===================== */
add({
  id: 'tf', topic: 'ctrl', title: 'Transfer-function analyser (block algebra, poles, step response)',
  desc: 'Define blocks one per line (<code>G1 = 2/(s+1)</code>), then give the expression to analyse. Supports + − * / ^, <code>feedback(G, H)</code> = G/(1+GH), <code>series</code>, <code>parallel</code>. Common factors are cancelled automatically.',
  inputs: [
    { id: 'defs', label: 'Definitions', type: 'area', rows: 4, def: 'J = 0.05, b = 0.2\nG = 1/(J s + b)' },
    { id: 'expr', label: 'Analyse', type: 'text', def: 'G' },
    { id: 'amp', label: 'Step amplitude', type: 'num', def: '1' }, { id: 'tEnd', label: 'Plot until t (empty = auto)', type: 'num', def: '' }
  ],
  presets: [
    { id: 'A1', name: 'Control A1: rotor J ω̇ + bω = τ', vals: { defs: 'J = 0.05, b = 0.2\nG = 1/(J s + b)', expr: 'G' }, expect: 'pole at s = −4' },
    { id: 'A2', name: 'Control A2: RLC circuit', vals: { defs: 'R = 10, L = 0.5, Cc = 0.001\nG = 1/(L Cc s^2 + R Cc s + 1)', expr: 'G' }, expect: 'poles −10 ± 43.589j, ωn = 44.72, ζ = 0.224' },
    { id: 'B1', name: 'Control B1: P control of A1 (Kp = 2)', vals: { defs: 'J = 0.05, b = 0.2, Kp = 2\nG = 1/(J s + b)', expr: 'feedback(Kp*G, 1)' }, expect: 'pole s = −(b + Kp)/J = −44' },
    { id: 'B2', name: 'Control B2: P control of A2 (Kp = 2)', vals: { defs: 'R = 10, L = 0.5, Cc = 0.001, Kp = 2\nG = 1/(L Cc s^2 + R Cc s + 1)', expr: 'feedback(Kp*G, 1)' }, expect: 'poles −10 ± 76.81j' },
    { id: 'C1', name: 'Control C1: PI on A1 (Kp = 2, Ki = 5)', vals: { defs: 'J = 0.05, b = 0.2, Kp = 2, Ki = 5\nG = 1/(J s + b)\nC = Kp + Ki/s', expr: 'feedback(C*G, 1)' }, expect: 'poles −41.6, −2.40' },
    { id: 'C2', name: 'Control C2: PI on A2 (Kp = 2, Ki = 1)', vals: { defs: 'R = 10, L = 0.5, Cc = 0.001, Kp = 2, Ki = 1\nG = 1/(L Cc s^2 + R Cc s + 1)\nC = Kp + Ki/s', expr: 'feedback(C*G, 1)' }, expect: 'poles −9.83 ± 76.79j, −0.34' },
    { id: 'D1', name: 'Control D1: PID on A1 (2, 5, 0.03)', vals: { defs: 'J = 0.05, b = 0.2, Kp = 2, Ki = 5, Kd = 0.03\nG = 1/(J s + b)\nC = Kp + Ki/s + Kd s', expr: 'feedback(C*G, 1)' }, expect: 'poles −25.0, −2.50' },
    { id: 'D2', name: 'Control D2: PID on A2 (2, 5, 0.03)', vals: { defs: 'R = 10, L = 0.5, Cc = 0.001, Kp = 2, Ki = 5, Kd = 0.03\nG = 1/(L Cc s^2 + R Cc s + 1)\nC = Kp + Ki/s + Kd s', expr: 'feedback(C*G, 1)' }, expect: 'poles −39.1 ± 65.8j, −1.70' },
    { id: 'E2', name: 'Control E2: inner loop + parallel path + unity feedback', vals: { defs: 'G1 = 2/(s+1)\nG2 = 1/(s+2)\nH2 = 3\nG3 = 0.5', expr: 'feedback(G1*feedback(G2, H2) + G3, 1)' }, expect: '(0.5s² + 3s + 4.5)/(1.5s² + 9s + 9.5)' },
    { id: 'dcm', name: 'Control 7.4: DC motor θm/V with PID (Kp 0.12, Ki 2.2, Kd 0.01)', vals: { defs: 'R = 2, L = 0.002, Km = 0.08, Kb = 0.08, Jm = 2e-4, Bm = 2e-3\nG = Km/(s*((L s + R)*(Jm s + Bm) + Kb*Km))\nC = 0.12 + 2.2/s + 0.01 s', expr: 'feedback(C*G, 1)' } }
  ],
  run(v, o) {
    const env = RB.parseDefs(v.raw('defs'));
    const A0 = RB.parseTF(v.raw('expr'), env), A = Rf.simplify(A0);
    o.h('<div class="tfline">' + UI.tfHTML(A, 'T(s)') + '</div>');
    const ord = Rf.order(A);
    o.p('Same TF, scaled so the constant term of the denominator is 1 where possible: ' + (Math.abs(A.d[A.d.length - 1]) > 1e-12 ? UI.tfHTML(Rf.make(A.n.map(x => x / A.d[A.d.length - 1]), A.d.map(x => x / A.d[A.d.length - 1]))) : '—'));
    const poles = RB.P.roots(A.d), zeros = RB.P.roots(A.n);
    const stable = poles.every(p => p[0] < -1e-9);
    o.kv([['order (zeros / poles)', ord.num + ' / ' + ord.den], ['poles', poles.map(z => RB.fc(z)).join(', ') || '—'], ['zeros', zeros.map(z => RB.fc(z)).join(', ') || '—'], ['stability', stable ? 'stable (all poles in left half-plane)' : (poles.some(p => p[0] > 1e-9) ? 'unstable' : 'marginally stable (pole on imaginary axis)')], ['DC gain T(0)', f(Rf.at0(A), 6)]]);
    if (ord.den === 2) {
      const d = A.d.map(x => x / A.d[0]); const wn = Math.sqrt(d[2]), z = d[1] / (2 * wn);
      if (d[2] > 0) { const so = RB.secondOrder(wn, z); o.kv([['ω<sub>n</sub> = √a₀', f(wn, 5)], ['ζ = a₁/(2ω<sub>n</sub>)', f(z, 5) + (z < 1 ? ' (underdamped)' : z > 1 ? ' (overdamped)' : ' (critically damped)')], ['overshoot e<sup>−ζπ/√(1−ζ²)</sup>', z < 1 ? f(so.Mp, 3) + ' %' : '0'], ['settling time 4/(ζω<sub>n</sub>) (2 %)', f(so.ts2, 4)]]); }
    }
    if (ord.num <= ord.den) {
      const st = RB.step(A, { amp: v.n('amp', 1), tEnd: v.raw('tEnd').trim() ? v.n('tEnd') : null });
      const fin = stable ? Rf.at0(A) * v.n('amp', 1) : null;
      o.plot([{ name: 'step response', pts: st.pts.map(p => [p.t, p.y]) }].concat(fin != null ? [{ name: 'final value', pts: [[0, fin], [st.tEnd, fin]], dash: true, color: '#8796ad' }] : []), { xlabel: 't [s]' });
      if (stable) { const si = RB.stepInfo(st.pts, fin); o.kv([['final value', f(fin, 5)], ['overshoot', f(si.overshoot, 3) + ' %'], ['rise time 10–90 %', f(si.rise, 4)], ['settling time 2 %', f(si.settling, 4)]]); }
    } else o.warn('Improper transfer function (more zeros than poles): no step response.');
  }
});
add({
  id: 'loop', topic: 'ctrl', title: 'Feedback loop with feed-forward and disturbance: q(s) = [F(s) q*(s) − G(s) D(s)] / N(s), steady-state error',
  desc: 'Loop: u = C(s)·(q* − H q) + F<sub>ff</sub>(s)·q* ∓ D, q = P(s)·u. Disturbance can enter at the plant input (subtracted, as a load torque) or directly at the output. Steady-state error for step inputs via the final-value theorem.',
  inputs: [
    { id: 'par', label: 'Parameters (name = value)', type: 'area', rows: 2, def: 'Kp = 29.5, Kd = 0' },
    { id: 'C', label: 'Controller C(s)', type: 'text', def: 'Kp + Kd s' },
    { id: 'P', label: 'Plant P(s)', type: 'text', def: '1/(3s + 0.5)' },
    { id: 'F', label: 'Feed-forward F_ff(s) from q* (0 if none)', type: 'text', def: '3s + 0.45' },
    { id: 'H', label: 'Sensor H(s) in the feedback path', type: 'text', def: '1' },
    { id: 'dloc', label: 'Disturbance enters', type: 'select', opts: [['in', 'at plant input, subtracted (load torque)'], ['out', 'at the output, added']], def: 'in' },
    { id: 'Dg', label: 'Disturbance gain G_d(s) before it is subtracted (e.g. 1/n for a gear)', type: 'text', def: '1' },
    { id: 'r', label: 'Reference step q*', type: 'num', def: '2' }, { id: 'd', label: 'Disturbance step D', type: 'num', def: '0.2' },
    { id: 'solve', label: 'Optional: solve parameter so that |e_ss| = value (e.g. "Kp 0.01")', type: 'text', def: 'Kp 0.01' }
  ],
  presets: [
    { id: 'e16p5', name: 'Exam 2016 P5: PD + feed-forward, q* = 2, D = 0.2, |e_ss| ≤ 0.01', vals: { par: 'Kp = 29.5, Kd = 0', C: 'Kp + Kd s', P: '1/(3s + 0.5)', F: '3s + 0.45', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: 'Kp 0.01' }, expect: 'q = [((Kd+3)s + Kp + 0.45) q* − D] / ((Kd+3)s + Kp + 0.5); e_ss = 0.3/(Kp + 0.5) ⇒ Kp ≥ 29.5', note: 'Plant and feed-forward reconstructed from the published solution equation (the block diagram is an image).' },
    { id: 'e17p5', name: 'Exam 2017 P5: PI (0.3, 0.03), q* = 1.5, D = 0.1', vals: { par: 'kp = 0.3, ki = 0.03', C: 'kp + ki/s', P: '1/(2s^2 + s)', F: '0', H: '1', dloc: 'in', Dg: '1', r: '1.5', d: '0.1', solve: '' }, expect: 'q/q* = (0.15s + 0.015)/(s³ + 0.5s² + 0.15s + 0.015), q/D = 0.5s/(same); e_ss = 0', note: 'Plant 0.5/(s² + 0.5s) reconstructed from the published transfer functions.' },
    { id: 'e20p5', name: 'Exam 2020 P5: G = 1/(0.2s² + 0.8s), PI (0.5, 0.1), q* = 1, τ_l = 0.1', vals: { par: 'kp = 0.5, ki = 0.1', C: 'kp + ki/s', P: '1/(0.2s^2 + 0.8s)', F: '0', H: '1', dloc: 'in', Dg: '1', r: '1', d: '0.1', solve: '' }, expect: 'F = kp s + ki, H = s, N = 0.2s³ + 0.8s² + kp s + ki (after scaling); e_ss = 0 (integrator)' },
    { id: 'E1', name: 'Control E1: P control, disturbance at plant input (k = 2, m = 1, b = 0.5)', vals: { par: 'k = 2, m = 1, b = 0.5', C: 'k', P: '1/(m s + b)', F: '0', H: '1', dloc: 'in', Dg: '-1', r: '1', d: '0', solve: '' }, expect: 'G_yr = k/(ms + b + k), G_yd = 1/(ms + b + k)', note: 'In E1 the disturbance is added (not subtracted), hence G_d = −1.' }
  ],
  run(v, o) {
    const env = RB.parseDefs(v.raw('par') || '');
    const build = (envX) => {
      const C = RB.parseTF(v.raw('C'), envX), P = RB.parseTF(v.raw('P'), envX), F = RB.parseTF(v.raw('F') || '0', envX), H = RB.parseTF(v.raw('H') || '1', envX), Dg = RB.parseTF(v.raw('Dg') || '1', envX);
      const one = Rf.make([1]); const den = Rf.add(one, Rf.mul(Rf.mul(C, P), H));
      const Tr = Rf.div(Rf.mul(Rf.add(C, F), P), den);
      const Td = v.raw('dloc') === 'in' ? Rf.div(Rf.mul(P, Dg), den) : Rf.div(Rf.neg(Dg), den); // q = Tr q* − Td D
      return { C, P, F, H, Tr, Td };
    };
    const r = v.n('r'), d = v.n('d');
    const ess = sys => { const e1 = Rf.at0(Rf.sub(Rf.make([1]), sys.Tr)); const e2 = Rf.at0(sys.Td); return r * e1 + d * e2; };
    const sys = build(env);
    const Tr = Rf.simplify(sys.Tr), Td = Rf.simplify(sys.Td);
    o.h('<div class="tfline">' + UI.tfHTML(Tr, 'q/q*') + '&nbsp;&nbsp;&nbsp;' + UI.tfHTML(Td, 'q/(−D)') + '</div>');
    // common-denominator form F q* − G D over N
    const N = Rf.simplify(Rf.make(Rf.add(Rf.make([1]), Rf.mul(Rf.mul(sys.C, sys.P), sys.H)).n.slice(), [1]));
    const comm = (X) => Rf.simplify(Rf.mul(X, Rf.add(Rf.make([1]), Rf.mul(Rf.mul(sys.C, sys.P), sys.H))));
    try {
      // multiply numerator and denominator by den(C)·den(P)·den(H) for the textbook form
      const scale = Rf.make(P_mul([sys.C.d, sys.P.d, sys.H.d]), [1]);
      const Nn = Rf.simplify(Rf.mul(Rf.add(Rf.make([1]), Rf.mul(Rf.mul(sys.C, sys.P), sys.H)), scale));
      const Fn = Rf.simplify(Rf.mul(sys.Tr, Nn)), Gn = Rf.simplify(Rf.mul(sys.Td, Nn));
      if (RB.P.trim(Nn.d).length === 1 && RB.P.trim(Fn.d).length === 1 && RB.P.trim(Gn.d).length === 1) {
        const k = 1 / Nn.d[0];
        o.p('Textbook form q(s) = [F(s) q*(s) − G(s) D(s)] / N(s) with F = ' + RB.fpoly(Fn.n.map(x => x * k / Fn.d[0])) + ', G = ' + RB.fpoly(Gn.n.map(x => x * k / Gn.d[0])) + ', N = ' + RB.fpoly(Nn.n.map(x => x * k)));
      }
    } catch (e) { /* skip form */ }
    void N; void comm;
    const poles = RB.P.roots(Tr.d); const stable = poles.every(p => p[0] < -1e-9);
    o.kv([['closed-loop poles', poles.map(z => RB.fc(z)).join(', ')], ['stable?', stable ? 'yes' : 'NO: the final-value theorem does not apply']]);
    const e1 = Rf.at0(Rf.sub(Rf.make([1]), sys.Tr)), e2 = Rf.at0(sys.Td);
    o.steps(['e = q* − q = (1 − T<sub>r</sub>) q* + T<sub>d</sub> D', 'Final-value theorem with step inputs q*/s and D/s: e<sub>ss</sub> = lim<sub>s→0</sub> s·E(s) = (1 − T<sub>r</sub>(0))·' + f(r) + ' + T<sub>d</sub>(0)·' + f(d), '1 − T<sub>r</sub>(0) = ' + f(e1, 6) + ', T<sub>d</sub>(0) = ' + f(e2, 6)]);
    o.answer('e<sub>ss</sub> = ' + f(ess(sys), 6) + (Math.abs(ess(sys)) < 1e-9 ? ' (integral action removes the error)' : ''));
    const sv = v.raw('solve').trim();
    if (sv) {
      const [name, val] = sv.split(/\s+/); const target = RB.num(val);
      if (!(name in env)) throw new Error('parameter "' + name + '" is not defined in the parameter list');
      const fn = x => { const e2v = Object.assign({}, env); e2v[name] = Rf.make([x]); return Math.abs(ess(build(e2v))) - target; };
      const x = RB.findRoot(fn, 1e-6, 1e6, 600) ?? RB.findRoot(fn, -1e6, -1e-6, 600);
      o.answer(x == null ? 'No value of ' + name + ' gives |e_ss| = ' + f(target) : '|e<sub>ss</sub>| = ' + f(target) + ' at ' + name + ' = ' + f(x, 6) + ' (|e<sub>ss</sub>| shrinks as ' + name + ' grows if the error is ∝ 1/' + name + ')');
    }
    if (stable && Rf.order(Tr).num <= Rf.order(Tr).den) {
      const s1 = RB.step(Tr, { amp: r }), tEnd = s1.tEnd; const s2 = RB.step(Td, { amp: -d, tEnd });
      const n = Math.min(s1.pts.length, s2.pts.length);
      o.plot([{ name: 'q(t) total', pts: s1.pts.slice(0, n).map((p, i) => [p.t, p.y + (s2.pts[i] ? s2.pts[i].y : 0)]) }, { name: 'q* = ' + f(r), pts: [[0, r], [tEnd, r]], dash: true, color: '#8796ad' }], { xlabel: 't [s]' });
    }
  }
});
function P_mul(list) { return list.reduce((a, b) => RB.P.mul(a, b), [1]); }

add({
  id: 'motor', topic: 'ctrl', title: 'DC motor + gearbox joint (independent joint control)',
  desc: 'Electrical: L i̇ + R i = V − K<sub>b</sub>θ̇<sub>m</sub>. Mechanical (motor side): J<sub>eff</sub>θ̈<sub>m</sub> + B<sub>eff</sub>θ̇<sub>m</sub> = K<sub>m</sub>i − τ<sub>l</sub>/r with r = θ<sub>m</sub>/θ<sub>l</sub>, J<sub>eff</sub> = J<sub>m</sub> + J<sub>l</sub>/r², B<sub>eff</sub> = B<sub>m</sub> + B<sub>l</sub>/r². Position control u = C(s)(θ* − θ<sub>m</sub>), u = voltage V (or torque).',
  inputs: [
    { id: 'L', label: 'L (H) — 0 to neglect', type: 'num', def: '0' }, { id: 'R', label: 'R (Ω)', type: 'num', def: '100' },
    { id: 'Km', label: 'K_m torque constant (Nm/A)', type: 'num', def: '0.7' }, { id: 'Kb', label: 'K_b back-emf (Vs/rad)', type: 'num', def: '0.7' },
    { id: 'Jm', label: 'J_m', type: 'num', def: '0.01' }, { id: 'Bm', label: 'B_m (D_m)', type: 'num', def: '0.003' },
    { id: 'Jl', label: 'J_l (load)', type: 'num', def: '0' }, { id: 'Bl', label: 'B_l (load)', type: 'num', def: '0' },
    { id: 'gear', label: 'Gear as given in the problem', type: 'text', def: 'thl = n thm, n = 1/50' },
    { id: 'ctrl', label: 'Controller C(s) (use s)', type: 'text', def: '1.2' },
    { id: 'u', label: 'Controller output', type: 'select', opts: [['V', 'voltage V'], ['tau', 'torque τ_m directly']], def: 'V' },
    { id: 'r', label: 'Reference step θ*_m (rad)', type: 'num', def: '1.5' }, { id: 'tl', label: 'Load torque step τ_l (Nm)', type: 'num', def: '0.1' }
  ],
  presets: [
    { id: 'e19p5', name: 'Exam 2019 P5 (n = 1/50, K_P = 1.2)', vals: { L: '0', R: '100', Km: '0.7', Kb: '0.7', Jm: '0.01', Bm: '0.003', Jl: '0', Bl: '0', gear: 'thl = n thm, n = 1/50', ctrl: '1.2', u: 'V', r: '1.5', tl: '0.1' }, expect: 'θ̇m/V = 0.007/(0.01s + 0.0079) = 0.7/(s + 0.79); Q2 (τ_l = 0): e_ss = 0; Q3: e_ss = 0.2381 rad' },
    { id: 'w25q5', name: 'Exam Winter 2025 / Re-exam May 2025 Q5 (n = 20, k_p = 3.78)', vals: { L: '0.001', R: '0.9', Km: '0.12', Kb: '0.12', Jm: '0.08', Bm: '0.027', Jl: '0.18', Bl: '0', gear: 'thm = n thl, n = 20', ctrl: '3.78', u: 'V', r: '1.5', tl: '0.05' }, expect: 'No answer key in the files. Model gives 3 poles for θm/V (2 for θ̇m/V) and e_ss = τ_l R/(n K_m k_p) ≈ 0.005 rad', note: 'Guess: the closest offered option to 0.005 rad is “approximately 0.01 rad”. Check against the official key when it is available.' },
    { id: 'c74', name: 'Control exercise 7.4 (r = 1, PID)', vals: { L: '0.002', R: '2', Km: '0.08', Kb: '0.08', Jm: '2e-4', Bm: '2e-3', Jl: '0', Bl: '0', gear: 'thm = n thl, n = 1', ctrl: '0.12 + 2.2/s + 0.01 s', u: 'V', r: '1', tl: '0' } }
  ],
  run(v, o) {
    const L = v.n('L'), R = v.n('R'), Km = v.n('Km'), Kb = v.n('Kb'), Jm = v.n('Jm'), Bm = v.n('Bm'), Jl = v.n('Jl'), Bl = v.n('Bl');
    const g = v.raw('gear').replace(/\s+/g, '');
    const mm = /n=([^,]+)$/.exec(g) || /n=(.+?)(?:,|$)/.exec(g); const nval = mm ? RB.num(mm[1]) : 1;
    let r;
    if (/^thl=n\*?thm/.test(g) || /^θl=n\*?θm/.test(g)) r = 1 / nval; else r = nval; // r = θm/θl
    o.kv([['gear ratio r = θ<sub>m</sub>/θ<sub>l</sub>', f(r, 6)], ['J<sub>eff</sub> = J<sub>m</sub> + J<sub>l</sub>/r²', f(Jm + Jl / (r * r), 6)], ['B<sub>eff</sub> = B<sub>m</sub> + B<sub>l</sub>/r²', f(Bm + Bl / (r * r), 6)]]);
    const J = Jm + Jl / (r * r), B = Bm + Bl / (r * r);
    const elec = Rf.make([L, R]);
    const mech = Rf.make([J, B]);
    const s = Rf.make([1, 0]);
    let Gv, Gt; // θm/u and θm/τl
    if (v.raw('u') === 'V') {
      const den = Rf.add(Rf.mul(elec, mech), Rf.make([Kb * Km]));
      const W = Rf.div(Rf.make([Km]), den); // ω/V
      o.h('<div class="tfline">' + UI.tfHTML(Rf.simplify(W), 'θ̇<sub>m</sub>/V') + '&nbsp;&nbsp;&nbsp;' + UI.tfHTML(Rf.simplify(Rf.div(W, s)), 'θ<sub>m</sub>/V') + '</div>');
      Gv = Rf.div(W, s); Gt = Rf.div(Rf.neg(Rf.mul(elec, Rf.make([1 / r]))), Rf.mul(den, s));
      const np = Rf.order(Rf.simplify(Gv)).den;
      o.kv([['poles of θ<sub>m</sub>/V', RB.P.roots(Rf.simplify(Gv).d).map(z => RB.fc(z)).join(', ') + ' → ' + np + ' poles (' + (L > 0 ? 'electrical + mechanical + integrator' : 'mechanical + integrator') + ')'], ['poles of θ̇<sub>m</sub>/V', RB.P.roots(Rf.simplify(W).d).map(z => RB.fc(z)).join(', ')]]);
      if (L > 0) o.note('With L/R ≈ 0 the model reduces to θ<sub>m</sub>/V ≈ (K<sub>m</sub>/R) / (s(J<sub>eff</sub>s + B<sub>eff</sub> + K<sub>b</sub>K<sub>m</sub>/R)). Electrical time constant L/R = ' + f(L / R, 5) + ' s vs mechanical J/B<sub>tot</sub> = ' + f(J / (B + Kb * Km / R), 5) + ' s.');
    } else {
      Gv = Rf.div(Rf.make([1]), Rf.mul(mech, s)); Gt = Rf.div(Rf.make([-1 / r]), Rf.mul(mech, s));
      o.h('<div class="tfline">' + UI.tfHTML(Rf.simplify(Gv), 'θ<sub>m</sub>/τ<sub>m</sub>') + '</div>');
    }
    const C = RB.parseTF(v.raw('ctrl'));
    const den = Rf.add(Rf.make([1]), Rf.mul(C, Gv));
    const Tr = Rf.simplify(Rf.div(Rf.mul(C, Gv), den)), Td = Rf.simplify(Rf.div(Gt, den));
    o.h('<div class="tfline">' + UI.tfHTML(Tr, 'θ<sub>m</sub>/θ*') + '&nbsp;&nbsp;&nbsp;' + UI.tfHTML(Td, 'θ<sub>m</sub>/τ<sub>l</sub>') + '</div>');
    const poles = RB.P.roots(Tr.d); const stable = poles.every(p => p[0] < -1e-9);
    o.kv([['closed-loop poles', poles.map(z => RB.fc(z)).join(', ')], ['stable?', stable ? 'yes' : 'NO']]);
    const ref = v.n('r'), tl = v.n('tl');
    const e = ref * Rf.at0(Rf.sub(Rf.make([1]), Tr)) - tl * Rf.at0(Td);
    o.steps(['e = θ* − θ<sub>m</sub>; at steady state θ̇ = 0 so the motor torque must balance the reflected load τ<sub>l</sub>/r', v.raw('u') === 'V' ? 'P control: K<sub>m</sub>·(K<sub>P</sub> e)/R = τ<sub>l</sub>/r ⇒ e<sub>ss</sub> = τ<sub>l</sub> R / (r K<sub>m</sub> K<sub>P</sub>) (integral action ⇒ 0)' : 'P control: K<sub>P</sub> e = τ<sub>l</sub>/r ⇒ e<sub>ss</sub> = τ<sub>l</sub>/(r K<sub>P</sub>)']);
    o.answer('e<sub>ss</sub> = ' + f(e, 6) + ' rad (motor side)' + (Math.abs(r - 1) > 1e-9 ? '; on the load side e/r = ' + f(e / r, 6) + ' rad' : ''));
    if (stable) {
      const s1 = RB.step(Tr, { amp: ref }); const s2 = RB.step(Td, { amp: tl, tEnd: s1.tEnd }); const n = Math.min(s1.pts.length, s2.pts.length);
      o.plot([{ name: 'θ_m(t)', pts: s1.pts.slice(0, n).map((p, i) => [p.t, p.y + s2.pts[i].y]) }, { name: 'θ*', pts: [[0, ref], [s1.tEnd, ref]], dash: true, color: '#8796ad' }], { xlabel: 't [s]' });
    }
  }
});
add({
  id: 'second', topic: 'ctrl', title: 'Second-order system: ω_n, ζ, poles, overshoot, settling time',
  desc: 'G(s) = ω<sub>n</sub>²/(s² + 2ζω<sub>n</sub>s + ω<sub>n</sub>²). Poles −ζω<sub>n</sub> ± ω<sub>n</sub>√(ζ² − 1). Overshoot M<sub>p</sub> = e<sup>−ζπ/√(1−ζ²)</sup>, peak time π/ω<sub>d</sub>, settling (2 %) ≈ 4/(ζω<sub>n</sub>).',
  inputs: [{ id: 'den', label: 'Denominator a₂ a₁ a₀ (a₂s² + a₁s + a₀)', type: 'text', def: '0.0005 0.01 1' }],
  presets: [{ id: 'A2s', name: 'Control A2 (LC s² + RC s + 1)', vals: { den: '0.5*0.001 10*0.001 1' }, expect: 'ω_n ≈ 44.72 rad/s, ζ ≈ 0.224' }],
  run(v, o) {
    const [a2, a1, a0] = RB.vec(v.raw('den')); const wn = Math.sqrt(a0 / a2), z = a1 / a2 / (2 * wn); const so = RB.secondOrder(wn, z);
    o.kv([['ω<sub>n</sub>', f(wn, 5)], ['ζ', f(z, 5)], ['poles', so.poles.map(p => RB.fc(p)).join(', ')], ['ω<sub>d</sub>', f(so.wd, 5)], ['overshoot', f(so.Mp, 4) + ' %'], ['peak time', f(so.tp, 5)], ['settling 2 %', f(so.ts2, 5)]]);
  }
});

/* ---- control guide calculators (v4) ---- */
function simJoint(p) { // J θ̈ + B θ̇ = sat(u) − D, PID on e = θd − θ (derivative on −θ̇), RK4
  const { J, B, Kp, Kd, Ki, thd, D, umax, tEnd } = p; const N = 4000, dt = tEnd / N;
  let x = [0, 0, 0]; const pts = [], us = [];
  const sat = u => umax > 0 ? Math.max(-umax, Math.min(umax, u)) : u;
  const fx = (t, x) => { const e = thd - x[0]; const u = sat(Kp * e - Kd * x[1] + Ki * x[2]); return [[x[1], (u - D - B * x[1]) / J, e], u]; };
  for (let i = 0; i <= N; i++) {
    const t = i * dt; const [k1, u] = fx(t, x); pts.push([t, x[0]]); us.push([t, u]);
    const a = (k, h) => x.map((xi, j) => xi + h * k[j]);
    const k2 = fx(t + dt / 2, a(k1, dt / 2))[0], k3 = fx(t + dt / 2, a(k2, dt / 2))[0], k4 = fx(t + dt, a(k3, dt))[0];
    x = x.map((xi, j) => xi + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return { pts, us };
}
add({
  id: 'pidjoint', topic: 'ctrl', title: 'Independent joint PD / PID on J s² + B s: design from ω and ζ, poles, Routh limit, e_ss, saturation',
  desc: 'Lecture model: θ = [(K<sub>p</sub> + K<sub>d</sub>s + K<sub>i</sub>/s)(θ<sup>d</sup> − θ) − D] / (Js² + Bs). PD: Js² + (B + K<sub>d</sub>)s + K<sub>p</sub> = 0, e<sub>ss</sub> = D/K<sub>p</sub>. Design: K<sub>p</sub> = Jω², K<sub>d</sub> = 2ζωJ − B. PID: Js³ + (B + K<sub>d</sub>)s² + K<sub>p</sub>s + K<sub>i</sub> = 0, stable iff K<sub>i</sub> &lt; (B + K<sub>d</sub>)K<sub>p</sub>/J, e<sub>ss</sub> = 0. Optional actuator saturation |u| ≤ u<sub>max</sub> is simulated.',
  inputs: [
    { id: 'J', label: 'J (effective inertia)', type: 'num', def: '1' }, { id: 'B', label: 'B (effective damping)', type: 'num', def: '1' },
    { id: 'mode', label: 'Gains', type: 'select', opts: [['gains', 'I give K_p, K_d, K_i'], ['design', 'Design K_p, K_d from ω and ζ (K_i as given)']], def: 'gains' },
    { id: 'Kp', label: 'K_p', type: 'num', def: '64' }, { id: 'Kd', label: 'K_d', type: 'num', def: '15' }, { id: 'Ki', label: 'K_i (0 = PD)', type: 'num', def: '3.5' },
    { id: 'w', label: 'ω (closed-loop natural frequency, design mode)', type: 'num', def: '10' }, { id: 'z', label: 'ζ (design mode)', type: 'num', def: '1' },
    { id: 'thd', label: 'Step reference θᵈ', type: 'num', def: '10' }, { id: 'D', label: 'Constant disturbance D (subtracted at the plant input)', type: 'num', def: '40' },
    { id: 'umax', label: 'Saturation u_max (empty = none)', type: 'num', def: '50' }, { id: 'tEnd', label: 'Simulate until t (empty = auto)', type: 'num', def: '3' }
  ],
  presets: [
    { id: 'sat', name: 'Lecture: PID with saturation, 1/(s(s+1)), K_P 64, K_D 15, K_I 3.5, D 40, |u| ≤ 50', vals: { J: '1', B: '1', mode: 'gains', Kp: '64', Kd: '15', Ki: '3.5', thd: '10', D: '40', umax: '50', tEnd: '3' }, expect: 'stable (3.5 < 16·64 = 1024), e_ss = 0; saturation makes the rise much slower' },
    { id: 'nosat', name: 'Same loop without saturation', vals: { J: '1', B: '1', mode: 'gains', Kp: '64', Kd: '15', Ki: '3.5', thd: '10', D: '40', umax: '', tEnd: '3' } },
    { id: 'pd', name: 'Lecture: PD set-point, critically damped ω = 10, J = B = 1, D = 1', vals: { J: '1', B: '1', mode: 'design', Ki: '0', w: '10', z: '1', thd: '1', D: '1', umax: '', tEnd: '' }, expect: 'K_p = Jω² = 100, K_d = 2ζωJ − B = 19, double pole −10, e_ss = D/K_p = 0.01' },
    { id: 'notes', name: 'Your notes: f = 5 Hz bandwidth, ζ = 1 (ω = 10π) on a unit inertia', vals: { J: '1', B: '0', mode: 'design', Ki: '0', w: '10*pi', z: '1', thd: '1', D: '0', umax: '', tEnd: '' }, expect: 'K_p = (10π)² = 986.96, K_d = 2·10π = 62.83' }
  ],
  run(v, o) {
    const J = v.n('J'), B = v.n('B'); let Kp, Kd; const Ki = v.n('Ki', 0);
    if (v.raw('mode') === 'design') { const w = v.n('w'), z = v.n('z'); Kp = J * w * w; Kd = 2 * z * w * J - B; o.steps(['K<sub>p</sub> = Jω² = ' + f(J) + '·' + f(w, 5) + '² = <b>' + f(Kp, 6) + '</b>', 'K<sub>d</sub> = 2ζωJ − B = 2·' + f(z) + '·' + f(w, 5) + '·' + f(J) + ' − ' + f(B) + ' = <b>' + f(Kd, 6) + '</b>']); if (Kd < 0) o.warn('K<sub>d</sub> &lt; 0: the plant damping alone already exceeds the requested ζ.'); }
    else { Kp = v.n('Kp'); Kd = v.n('Kd'); }
    const cp = Ki ? [J, B + Kd, Kp, Ki] : [J, B + Kd, Kp];
    const poles = RB.P.roots(cp), stable = poles.every(p => p[0] < -1e-9);
    o.kv([['characteristic polynomial', RB.fpoly(cp)], ['closed-loop poles', poles.map(z => RB.fc(z)).join(', ')], ['stable?', stable ? 'yes' : 'NO']].concat(Ki ? [['Routh–Hurwitz limit (B + K<sub>d</sub>)K<sub>p</sub>/J', f((B + Kd) * Kp / J, 6) + ' → K<sub>i</sub> = ' + f(Ki) + (Ki < (B + Kd) * Kp / J ? ' is below it: stable' : ' is NOT below it: unstable')]] : [['ω = √(K<sub>p</sub>/J)', f(Math.sqrt(Kp / J), 5)], ['ζ = (B + K<sub>d</sub>)/(2√(K<sub>p</sub>J))', f((B + Kd) / (2 * Math.sqrt(Kp * J)), 5)]]));
    const D = v.n('D', 0), thd = v.n('thd', 1);
    o.answer(Ki ? 'e<sub>ss</sub> = 0 for a step reference and a constant disturbance (integral action), if the loop is stable' : 'e<sub>ss</sub> = D/K<sub>p</sub> = ' + f(D) + '/' + f(Kp, 6) + ' = <b>' + f(D / Kp, 6) + '</b> (reference error is 0: the plant has a free integrator, type 1)');
    if (!stable) return;
    const slow = Math.min(...poles.map(p => Math.abs(p[0])));
    const tEnd = v.raw('tEnd').trim() ? v.n('tEnd') : Math.min(8 / slow, 200);
    const umax = v.raw('umax').trim() ? v.n('umax') : 0;
    const lin = simJoint({ J, B, Kp, Kd, Ki, thd, D, umax: 0, tEnd });
    const ser = [{ name: 'θ(t) linear', pts: lin.pts }, { name: 'θᵈ', pts: [[0, thd], [tEnd, thd]], dash: true, color: '#8796ad' }];
    if (umax > 0) { const s = simJoint({ J, B, Kp, Kd, Ki, thd, D, umax, tEnd }); ser.splice(1, 0, { name: 'θ(t) with |u| ≤ ' + f(umax), pts: s.pts }); o.note('Peak controller output without saturation: ' + f(Math.max(...lin.us.map(p => Math.abs(p[1]))), 4) + ' (limit ' + f(umax) + '). Saturation clips the input, so the rise is much slower; the final value is unchanged while the limit can hold D.'); }
    o.plot(ser, { xlabel: 't [s]' });
    o.note('Derivative acts on −θ̇ (no derivative kick from the step); the step response is the same as the transfer-function model otherwise.');
  }
});

add({
  id: 'invdyn', topic: 'ctrl', title: 'Inverse dynamics (computed torque) control of a single link: gains, control law, tracking simulation',
  desc: 'Link with point mass m at distance l (your notes): τ = ml²θ̈ + mgl cos θ. Control law τ = m̂l²v + m̂gl cos θ, v = θ̈<sub>d</sub> + K<sub>v</sub>(θ̇<sub>d</sub> − θ̇) + K<sub>p</sub>(θ<sub>d</sub> − θ). With an exact model the error obeys ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0. Critically damped: K<sub>p</sub> = ω<sub>n</sub>², K<sub>v</sub> = 2ω<sub>n</sub>, ω<sub>n</sub> = 2πf.',
  inputs: [
    { id: 'm', label: 'm (kg)', type: 'num', def: '1' }, { id: 'l', label: 'l (m)', type: 'num', def: '0.5' }, { id: 'g', label: 'g', type: 'num', def: '9.81' },
    { id: 'fb', label: 'Bandwidth f (Hz) → ω_n = 2πf', type: 'num', def: '5' }, { id: 'z', label: 'ζ', type: 'num', def: '1' },
    { id: 'mh', label: 'Model mass m̂ used by the controller (= m for a perfect model)', type: 'num', def: '1' },
    { id: 'qd', label: 'Desired trajectory θ_d(t) (rad)', type: 'text', def: '0.5*sin(2*pi*0.5*t)' },
    { id: 'q0', label: 'Initial θ(0), θ̇(0)', type: 'text', def: '0.2, 0' }, { id: 'T', label: 'Simulate until t', type: 'num', def: '4' }
  ],
  presets: [
    { id: 'notes', name: 'Your notes: inverse dynamic control example, f = 5 Hz', vals: { m: '1', l: '0.5', g: '9.81', fb: '5', z: '1', mh: '1', qd: '0.5*sin(2*pi*0.5*t)', q0: '0.2, 0', T: '4' }, expect: 'ω_n = 10π, K_p = (10π)² = 986.96, K_v = 2·10π = 62.83; tracking error → 0' },
    { id: 'robust', name: 'Same with a 30 % wrong mass in the model (why robust control is needed)', vals: { m: '1', l: '0.5', g: '9.81', fb: '5', z: '1', mh: '0.7', qd: '0.5*sin(2*pi*0.5*t)', q0: '0.2, 0', T: '4' }, expect: 'error no longer goes to zero: q̈ = D⁻¹D̂ v + D⁻¹(Ĥ − H)' }
  ],
  run(v, o) {
    const m = v.n('m'), l = v.n('l'), g = v.n('g'), z = v.n('z'), mh = v.n('mh'); const wn = 2 * Math.PI * v.n('fb');
    const Kp = wn * wn, Kv = 2 * z * wn;
    o.kv([['ω<sub>n</sub> = 2πf', f(wn, 6) + ' rad/s'], ['K<sub>p</sub> = ω<sub>n</sub>²', '<b>' + f(Kp, 6) + '</b>'], ['K<sub>v</sub> = 2ζω<sub>n</sub>', '<b>' + f(Kv, 6) + '</b>'], ['error poles', RB.P.roots([1, Kv, Kp]).map(p => RB.fc(p)).join(', ')]]);
    o.steps(['Reference r = θ̈<sub>d</sub> + K<sub>v</sub>θ̇<sub>d</sub> + K<sub>p</sub>θ<sub>d</sub>; outer loop v = r − K<sub>v</sub>θ̇ − K<sub>p</sub>θ', 'Inner loop (model): τ = ' + f(mh) + '·' + f(l) + '²·v + ' + f(mh) + '·' + f(g) + '·' + f(l) + '·cos θ', mh === m ? 'Model exact ⇒ θ̈ = v ⇒ ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0: e → 0 (perfect tracking after the transient)' : 'Model wrong (m̂ ≠ m) ⇒ θ̈ = (m̂/m)v + (m̂ − m)g cos θ/(ml): the error does not go to zero → robust/adaptive outer loop needed']);
    const qd = RB.compile(v.raw('qd'), ['t']); const h = 1e-4; const d1 = t => (qd(t + h) - qd(t - h)) / (2 * h), d2 = t => (qd(t + h) - 2 * qd(t) + qd(t - h)) / (h * h);
    const [th0, w0] = RB.vec(v.raw('q0')); const T = v.n('T'); const N = 8000, dt = T / N;
    let x = [th0, w0]; const P1 = [], P2 = [], E = [];
    const fx = (t, x) => { const vv = d2(t) + Kv * (d1(t) - x[1]) + Kp * (qd(t) - x[0]); const tau = mh * l * l * vv + mh * g * l * Math.cos(x[0]); return [x[1], (tau - m * g * l * Math.cos(x[0])) / (m * l * l)]; };
    let emax = 0;
    for (let i = 0; i <= N; i++) { const t = i * dt; P1.push([t, x[0]]); P2.push([t, qd(t)]); E.push([t, qd(t) - x[0]]); if (t > T / 2) emax = Math.max(emax, Math.abs(qd(t) - x[0]));
      const k1 = fx(t, x), k2 = fx(t + dt / 2, [x[0] + dt / 2 * k1[0], x[1] + dt / 2 * k1[1]]), k3 = fx(t + dt / 2, [x[0] + dt / 2 * k2[0], x[1] + dt / 2 * k2[1]]), k4 = fx(t + dt, [x[0] + dt * k3[0], x[1] + dt * k3[1]]);
      x = [x[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; }
    o.answer('max |e| over the second half of the run = ' + f(emax, 6) + ' rad' + (emax < 1e-4 ? ' (perfect tracking)' : ''));
    o.plot([{ name: 'θ(t)', pts: P1 }, { name: 'θ_d(t)', pts: P2, dash: true, color: '#8796ad' }], { xlabel: 't [s]' });
    o.plot([{ name: 'tracking error e = θ_d − θ', pts: E }], { xlabel: 't [s]' });
  }
});

add({
  id: 'routh', topic: 'ctrl', title: 'Stability check: Routh–Hurwitz table and the stable range of a gain',
  desc: 'Write the characteristic polynomial (denominator of the closed loop) in s, with parameters. Stable iff all roots have negative real part. Third order a₃s³ + a₂s² + a₁s + a₀: all a<sub>i</sub> &gt; 0 and a₂a₁ &gt; a₃a₀. Optionally scan one parameter to find where the loop is stable.',
  inputs: [
    { id: 'par', label: 'Parameters (name = value)', type: 'area', rows: 2, def: 'J = 1, B = 1, Kp = 64, Kd = 15, Ki = 3.5' },
    { id: 'poly', label: 'Characteristic polynomial in s', type: 'text', def: 'J s^3 + (B + Kd) s^2 + Kp s + Ki' },
    { id: 'scan', label: 'Optional scan: parameter min max (e.g. "Ki 0 2000")', type: 'text', def: 'Ki 0 2000' }
  ],
  presets: [
    { id: 'pid', name: 'Lecture PID: K_i < (B + K_d)K_p/J', vals: { par: 'J = 1, B = 1, Kp = 64, Kd = 15, Ki = 3.5', poly: 'J s^3 + (B + Kd) s^2 + Kp s + Ki', scan: 'Ki 0 2000' }, expect: 'stable for 0 < K_i < 1024' },
    { id: 'e17', name: 'Exam 2017 P5 closed loop 2s³ + s² + 0.3s + 0.03', vals: { par: 'kp = 0.3, ki = 0.03', poly: '2 s^3 + s^2 + kp s + ki', scan: 'kp 0 2' }, expect: 'stable; a₂a₁ = 0.3 > a₃a₀ = 0.06' },
    { id: 'e20', name: 'Exam 2020 P5 closed loop 0.2s³ + 0.8s² + k_p s + k_i', vals: { par: 'kp = 0.5, ki = 0.1', poly: '0.2 s^3 + 0.8 s^2 + kp s + ki', scan: 'ki 0 5' }, expect: 'stable for 0 < k_i < 4k_p = 2' }
  ],
  run(v, o) {
    const env = RB.parseDefs(v.raw('par') || '');
    const coeffs = envX => { const A = RB.parseTF(v.raw('poly'), envX); const d = RB.P.trim(A.d); if (d.length !== 1) throw new Error('the polynomial must not contain division by s'); return RB.P.trim(A.n).map(x => x / d[0]); };
    const c = coeffs(env); const n = c.length - 1;
    // Routh table
    const rows = [c.filter((_, i) => i % 2 === 0), c.filter((_, i) => i % 2 === 1)]; const w = rows[0].length; rows[1] = rows[1].concat(Array(w - rows[1].length).fill(0));
    for (let k = 2; k <= n; k++) { const a = rows[k - 2], b = rows[k - 1]; const p = Math.abs(b[0]) < 1e-12 ? 1e-9 : b[0]; const r = []; for (let j = 0; j < w - 1; j++) r.push((p * a[j + 1] - a[0] * b[j + 1]) / p); r.push(0); rows.push(r); }
    const first = rows.map(r => r[0]); let changes = 0; for (let i = 1; i < first.length; i++) if (Math.sign(first[i]) !== Math.sign(first[i - 1])) changes++;
    o.h('<table class="grid"><tr><th></th>' + Array(w).fill(0).map((_, j) => '<th>col ' + (j + 1) + '</th>').join('') + '</tr>' + rows.map((r, i) => '<tr><th>s<sup>' + (n - i) + '</sup></th>' + r.map(x => '<td>' + f(x, 5) + '</td>').join('') + '</tr>').join('') + '</table>');
    const roots = RB.P.roots(c);
    o.kv([['polynomial', RB.fpoly(c)], ['roots', roots.map(z => RB.fc(z)).join(', ')], ['sign changes in the first column', changes + ' → ' + changes + ' root(s) in the right half-plane']].concat(n === 3 ? [['3rd order test a₂a₁ &gt; a₃a₀', f(c[1] * c[2], 6) + (c[1] * c[2] > c[0] * c[3] ? ' &gt; ' : ' ≤ ') + f(c[0] * c[3], 6)]] : []));
    o.answer(changes === 0 && c.every(x => x > 0) ? 'Stable' : 'Not asymptotically stable');
    const sc = v.raw('scan').trim();
    if (sc) {
      const [name, lo, hi] = sc.split(/\s+/); if (!(name in env)) throw new Error('parameter "' + name + '" is not defined');
      const a = RB.num(lo), b = RB.num(hi); const N = 2000; let prev = null, start = null; const ivs = [];
      const st = x => { const e2 = Object.assign({}, env); e2[name] = Rf.make([x]); return RB.P.roots(coeffs(e2)).every(p => p[0] < -1e-12); };
      const edge = (x0, x1) => { let s0 = st(x0); for (let k = 0; k < 50; k++) { const m = (x0 + x1) / 2; if (st(m) === s0) x0 = m; else x1 = m; } return (x0 + x1) / 2; };
      for (let i = 0; i <= N; i++) { const x = a + (b - a) * i / N; const s = st(x); if (prev !== null && s !== prev.s) { const e = edge(prev.x, x); if (s) start = e; else { ivs.push([start, e]); start = null; } } else if (prev === null && s) start = x; prev = { x, s }; }
      if (start !== null) ivs.push([start, b]);
      o.answer('Stable for ' + name + ' in ' + (ivs.length ? ivs.map(([p, q]) => '(' + f(p, 5) + ', ' + f(q, 5) + ')').join(' ∪ ') : 'no part of') + ' (scanned ' + f(a) + ' … ' + f(b) + ')');
    }
  }
});

add({
  id: 'ijc', topic: 'ctrl', title: 'Why independent joint control works: D̃ = D + diag(J_m r²) and the coupling torque for a 2-link arm',
  desc: 'Exercise 7.5. With gears, D̃(q) = D(q) + diag(J<sub>m1</sub>r₁², J<sub>m2</sub>r₂²). IJC uses only diag(D̃) and g; the neglected torque is τ<sub>cpl</sub> = (D̃ − diag D̃)q̈<sub>cmd</sub> + C(q, q̇)q̇. Bigger r ⇒ D̃ more diagonal ⇒ smaller relative coupling.',
  inputs: [
    { id: 'm', label: 'm₁, m₂', type: 'text', def: '1, 1' }, { id: 'l1', label: 'l₁', type: 'num', def: '1' },
    { id: 'lc', label: 'l_c1, l_c2', type: 'text', def: '0.5, 0.5' }, { id: 'I', label: 'I₁, I₂', type: 'text', def: '1/12, 1/12' },
    { id: 'Jm', label: 'J_m1, J_m2 (motor rotor inertia)', type: 'text', def: '1e-3, 1e-3' }, { id: 'r', label: 'Gear ratios to compare (one per line or comma separated)', type: 'text', def: '1, 20, 100' },
    { id: 'q2', label: 'q₂ (deg)', type: 'num', def: '0' }, { id: 'dq', label: 'q̇₁, q̇₂ (rad/s)', type: 'text', def: '1, 1' }, { id: 'ddq', label: 'q̈_cmd (rad/s²)', type: 'text', def: '1, 1' }
  ],
  presets: [{ id: 'c75', name: 'Control exercise 7.5 (illustrative numbers: the sheet gives no values)', vals: {}, expect: 'off-diagonal / diagonal ratio and |τ_cpl| relative to the IJC torque shrink as r grows' }],
  run(v, o) {
    const [m1, m2] = RB.vec(v.raw('m')), [lc1, lc2] = RB.vec(v.raw('lc')), [I1, I2] = RB.vec(v.raw('I')), [J1, J2] = RB.vec(v.raw('Jm'));
    const rs = RB.vec(v.raw('r')); const q = [0, v.n('q2') * RB.D2R], dq = RB.vec(v.raw('dq')), ddq = RB.vec(v.raw('ddq'));
    const rowsT = [];
    for (const r of rs) {
      const t = RB.twoLink({ m1, m2, l1: v.n('l1'), lc1, lc2, I1, I2, g: 0, q, dq, ddq, Jm: [J1 * r * r, J2 * r * r] });
      const D = t.D; const off = [D[0][1] * ddq[1], D[1][0] * ddq[0]]; const cpl = [off[0] + t.Cdq[0], off[1] + t.Cdq[1]]; const diag = [D[0][0] * ddq[0], D[1][1] * ddq[1]];
      const nrm = x => Math.hypot(x[0], x[1]);
      rowsT.push('<tr><td>' + f(r) + '</td><td>' + UI.matHTML(D, '', 4) + '</td><td>' + f(Math.max(Math.abs(D[0][1] / D[0][0]), Math.abs(D[1][0] / D[1][1])), 4) + '</td><td>' + f(nrm(cpl), 5) + '</td><td>' + f(nrm(diag), 5) + '</td><td>' + f(nrm(cpl) / nrm(diag) * 100, 3) + ' %</td></tr>');
    }
    o.h('<table class="grid"><tr><th>r</th><th>D̃(q)</th><th>max |off-diag/diag|</th><th>‖τ<sub>cpl</sub>‖</th><th>‖diag(D̃)q̈‖</th><th>coupling share</th></tr>' + rowsT.join('') + '</table>');
    o.answer('Higher gear ratio ⇒ the motor term J<sub>m</sub>r² dominates the diagonal ⇒ coupling is a small share of the torque ⇒ each joint behaves like an independent SISO system J<sub>eff</sub>s² + B<sub>eff</sub>s.');
  }
});

/* ===================== 8. Vision ===================== */
const camInputs = [
  { id: 'lam', label: 'λ focal length (mm, or 1 if f is in pixels)', type: 'num', def: '8' },
  { id: 'ax', label: 'α_x = 1/s_x (pix/mm) or f_x (pix)', type: 'num', def: '79.2' }, { id: 'ay', label: 'α_y = 1/s_y (pix/mm) or f_y (pix)', type: 'num', def: '120.5' },
  { id: 'or', label: 'o_r (pix)', type: 'num', def: '250' }, { id: 'oc', label: 'o_c (pix)', type: 'num', def: '250' }
];
const camOf = v => ({ lambda: v.n('lam'), ax: v.n('ax'), ay: v.n('ay'), or: v.n('or'), oc: v.n('oc') });
add({
  id: 'proj', topic: 'vis', title: 'Project 3D points to pixels (pinhole camera)',
  desc: 'u = λx/z, v = λy/z (mm on the image plane). Course convention: r = o<sub>r</sub> − α<sub>x</sub>u, c = o<sub>c</sub> − α<sub>y</sub>v (−u/s<sub>x</sub> = r − o<sub>r</sub>). Older exams (OpenCV style) use r = o<sub>r</sub> + f<sub>x</sub>x/z; both are shown. Points can be given in the camera frame or in a world/base frame with the camera pose T (camera expressed in world).',
  inputs: camInputs.concat([
    { id: 'pts', label: 'Points (x y z per line)', type: 'area', rows: 4, def: '-0.1 -0.1 1\n0.2 -0.1 1\n0.2 0.2 1\n-0.1 0.2 1' },
    { id: 'T', label: 'Optional camera pose T_c^b (4×4): points above are then in frame b', type: 'area', rows: 4, def: '' },
    { id: 'unit', label: 'Point units → mm factor (1000 if points are in m and λ in mm)', type: 'num', def: '1' }
  ]),
  presets: [
    { id: 'vq41', name: 'Vision exam Q4.1: corners of a cube', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '250', pts: '-0.1 -0.1 1\n0.2 -0.1 1\n0.2 0.2 1\n-0.1 0.2 1\n-0.1 -0.1 2\n0.2 -0.1 2\n0.2 0.2 2\n-0.1 0.2 2', T: '', unit: '1' }, expect: 'option 2: P̂1 = [313; 346], P̂2 = [123; 346], P̂3 = [123; 57], P̂4 = [313; 57], P̂5 = [282; 298], P̂6 = [187; 298], P̂7 = [187; 154], P̂8 = [282; 154]' },
    { id: 'e19p4', name: 'Exam 2019 P4.2–4.3: object at (0.1, 0.1, 0.1) in base, camera pose T_C^B', vals: { lam: '1', ax: '500', ay: '500', or: '320', oc: '240', pts: '0.1 0.1 0.1', T: '1 0 0 0.3\n0 -1 0 0.1\n0 0 -1 0.9\n0 0 0 1', unit: '1' }, expect: 'P_C = (−0.2, 0, 0.8); pixel (445, 240) or (195, 240) — the solution lists both conventions' },
  ],
  run(v, o) {
    const cam = camOf(v); const k = v.n('unit', 1);
    let T = null; if (v.raw('T').trim()) T = RB.mat(v.raw('T'));
    const Ti = T ? RB.Hinv(T) : null;
    const rows = v.raw('pts').split('\n').map(l => l.trim()).filter(l => l).map(RB.vec);
    let html = '<table class="grid"><tr><th>#</th>' + (T ? '<th>P (frame b)</th>' : '') + '<th>P camera (x, y, z)</th><th>u, v (image plane)</th><th>(r, c) course: o − αu</th><th>(r, c) OpenCV: o + αu</th></tr>';
    rows.forEach((p, i) => {
      const pc = Ti ? RB.mul(Ti, [...p, 1]).slice(0, 3) : p;
      const pk = pc.map(x => x * k);
      const a = RB.project(pk, cam, 'course'), b = RB.project(pk, cam, 'plus');
      html += '<tr><td>P' + (i + 1) + '</td>' + (T ? '<td>' + UI.vecHTML(p) + '</td>' : '') + '<td>' + UI.vecHTML(pc) + '</td><td>' + f(a.u, 4) + ', ' + f(a.v, 4) + '</td><td><b>' + f(a.r, 1) + ', ' + f(a.c, 1) + '</b></td><td>' + f(b.r, 1) + ', ' + f(b.c, 1) + '</td></tr>';
    });
    o.h(html + '</table>');
    if (T) o.note('Camera-frame coordinates: P<sub>c</sub> = (T<sub>c</sub><sup>b</sup>)⁻¹ P<sub>b</sub> = [Rᵀ, −Rᵀt] P<sub>b</sub>.');
  }
});
add({
  id: 'backproj', topic: 'vis', title: 'Pixel + depth → 3D point (camera frame and base frame)',
  desc: 'x = (r − o<sub>r</sub>)·z/f<sub>x</sub> with the sign of the chosen convention (course: x = −(r − o<sub>r</sub>) s<sub>x</sub> z/λ). Optional camera pose T maps the result to the base frame: P<sub>b</sub> = T P<sub>c</sub>.',
  inputs: camInputs.concat([
    { id: 'conv', label: 'Convention', type: 'select', opts: [['course', 'course: r = o_r − α_x u'], ['plus', 'OpenCV: r = o_r + f_x x/z']], def: 'plus' },
    { id: 'px', label: 'Pixels (r c per line)', type: 'area', rows: 3, def: '270 140\n270 390\n420 140' },
    { id: 'z', label: 'Depth z (camera frame)', type: 'num', def: '1' },
    { id: 'T', label: 'Optional camera pose T_c^b (4×4)', type: 'area', rows: 4, def: '' }
  ]),
  presets: [
    { id: 'e17p42', name: 'Exam 2017 P4.2: image points at z = 1 m (f = 500 px)', vals: { lam: '1', ax: '500', ay: '500', or: '320', oc: '240', conv: 'plus', px: '270 140\n270 390\n420 140', z: '1', T: '' }, expect: 'p0 = (−0.1, −0.2, 1), px = (−0.1, 0.3, 1), py = (0.2, −0.2, 1)' },
    { id: 'e16p43', name: 'Exam 2016 P4.3: ball pixel (470, 290), z = 0.8 m, f = 400 px', vals: { lam: '1', ax: '400', ay: '400', or: '320', oc: '240', conv: 'course', px: '470 290', z: '0.8', T: '' }, expect: '(x, y) = (−0.3, −0.1) m (solution uses x = (o_r − r) z/f_x)', note: 'The pixel values are garbled in the PDF text; (470, 290) is read back from the solution arithmetic (320 − 470)·0.8/400 = −0.3.' },
    { id: 'e20p43', name: 'Exam 2020 P4.3: stereo point (camera 1) to base', vals: { lam: '1', ax: '1', ay: '1', or: '0', oc: '0', conv: 'plus', px: '0.05 0', z: '1', T: '1 0 0 0.4\n0 -1 0 0.2\n0 0 -1 1\n0 0 0 1' }, expect: 'P_c1 = (0.05, 0, 1), P_B = (0.45, 0.2, 0)', note: 'Image-plane coordinates in metres are entered as “pixels” with α = 1 and o = 0. Depth z = 1 comes from the stereo calculator.' }
  ],
  run(v, o) {
    const cam = camOf(v), z = v.n('z'), conv = v.raw('conv');
    let T = null; if (v.raw('T').trim()) T = RB.mat(v.raw('T'));
    const rows = v.raw('px').split('\n').map(l => l.trim()).filter(l => l).map(RB.vec);
    let html = '<table class="grid"><tr><th>pixel (r, c)</th><th>u, v</th><th>P camera</th>' + (T ? '<th>P base = T·P</th>' : '') + '</tr>';
    for (const [r, c] of rows) { const b = RB.backproject(r, c, z, cam, conv); const pc = [b.x, b.y, z]; html += '<tr><td>' + f(r) + ', ' + f(c) + '</td><td>' + f(b.u) + ', ' + f(b.v) + '</td><td><b>' + UI.vecHTML(pc) + '</b></td>' + (T ? '<td><b>' + UI.vecHTML(RB.mul(T, [...pc, 1]).slice(0, 3)) + '</b></td>' : '') + '</tr>'; }
    o.h(html + '</table>');
  }
});
add({
  id: 'measure', topic: 'vis', title: 'Measure in the image: pixel distance ↔ mm on the CCD ↔ metres in the world',
  desc: 'Non-square pixels: Δx<sub>mm</sub> = Δr/α<sub>x</sub>, Δy<sub>mm</sub> = Δc/α<sub>y</sub>. Similar triangles: size/Z = Δ<sub>mm</sub>/λ. Give either the depth Z (to get the size) or the real size (to get the depth).',
  inputs: camInputs.concat([
    { id: 'p1', label: 'Pixel A (r c)', type: 'text', def: '313 250' }, { id: 'p2', label: 'Pixel B (r c)', type: 'text', def: '155 250' },
    { id: 'Z', label: 'Known depth Z (m) — or leave empty', type: 'num', def: '' }, { id: 'S', label: 'Known real distance |AB| (m) — or leave empty', type: 'num', def: '0.3' }
  ]),
  presets: [
    { id: 'vq42', name: 'Vision exam Q4.2: depth from a known 0.3 m distance', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '250', p1: '313 250', p2: '155 250', Z: '', S: '0.3' }, expect: 'd = 1.2 m' },
    { id: 'drone12', name: 'Re-exam May 2025 Q4.1–4.2 / Vision ex. 1: car pixels', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '250', p1: '476 380', p2: '147 117', Z: '', S: '' }, expect: '421 pixels, 4.6925 mm' },
    { id: 'couchL', name: 'Vision ex. 2: door width → depth (door 0.8 m, P8–P9)', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '250', p1: '210 117', p2: '147 117', Z: '', S: '0.8' }, expect: 'Δ = 63 pix = 0.7955 mm, z = 8.046 m', note: 'The exercise states α_x = 79.3 but its numbers (63/0.7955) use 79.2.' },
    { id: 'couchH', name: 'Vision ex. 2: couch height from P6–P7 at z = 8.046 m', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '250', p1: '290 226', p2: '290 117', Z: '8.046', S: '' }, expect: '109 pix → 0.905 mm → 0.910 m' },
    { id: 'heights1', name: 'Vision ex. 3: person 1 (z = 5 m)', vals: { lam: '8', ax: '79.3', ay: '120.5', or: '250', oc: '250', p1: '263 485', p2: '263 154', Z: '5', S: '' }, expect: '331 pix → 2.747 mm → 1.72 m' },
    { id: 'heights2', name: 'Vision ex. 3: person 2 (z = 8 m)', vals: { lam: '8', ax: '79.3', ay: '120.5', or: '250', oc: '250', p1: '234 401', p2: '234 190', Z: '8', S: '' }, expect: '211 pix → 1.751 mm → 1.75 m' }
  ],
  run(v, o) {
    const cam = camOf(v); const [r1, c1] = RB.vec(v.raw('p1')), [r2, c2] = RB.vec(v.raw('p2'));
    const dr = r2 - r1, dc = c2 - c1; const dpx = Math.hypot(dr, dc); const dxm = dr / cam.ax, dym = dc / cam.ay; const dmm = Math.hypot(dxm, dym);
    o.kv([['Δr, Δc (pix)', f(dr) + ', ' + f(dc)], ['pixel distance √(Δr² + Δc²)', f(dpx, 4) + ' pix'], ['Δx = Δr/α<sub>x</sub>, Δy = Δc/α<sub>y</sub> (mm)', f(dxm, 5) + ', ' + f(dym, 5)], ['image-plane distance', f(dmm, 5) + ' mm'], ['direction angle atan2(Δy, Δx)', deg(Math.atan2(dym, dxm) * RB.R2D)]]);
    if (v.raw('Z').trim()) { const Z = v.n('Z'); o.answer('Real distance = Δ<sub>mm</sub> · Z/λ = ' + f(dmm * Z / cam.lambda, 5) + ' (units of Z)'); }
    if (v.raw('S').trim()) { const S = v.n('S'); o.answer('Depth Z = λ · S/Δ<sub>mm</sub> = ' + f(cam.lambda * S / dmm, 5) + ' (units of S)'); }
  }
});
add({
  id: 'drone', topic: 'vis', fig: 'drone', title: 'Drone/top-down camera problem: car speed → altitude and position of the take-off point',
  desc: 'Follows the course exercise: distance on CCD → real distance from speed × time → scale Δs/Δ<sub>mm</sub> → altitude Z = λ·scale and the base offset P<sub>CH</sub> = ((p<sub>b</sub> − o)/α)·scale.',
  inputs: camInputs.concat([
    { id: 'p1', label: 'Car pixel picture 1 (r c)', type: 'text', def: '476 380' }, { id: 'p2', label: 'Car pixel picture 2 (r c)', type: 'text', def: '147 117' },
    { id: 'pb', label: 'Take-off point pixel (r c)', type: 'text', def: '450 50' },
    { id: 'v', label: 'Car speed (km/h)', type: 'num', def: '43' }, { id: 'dt', label: 'Δt = t₂ − t₁ (s)', type: 'num', def: '18 - 15' }
  ]),
  presets: [
    { id: 'm25q4', name: 'Re-exam May 2025 Q4.1–4.5 = Vision exercise 1', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '250', p1: '476 380', p2: '147 117', pb: '450 50', v: '43', dt: '18-15' }, expect: '421 pix (B), 4.6925 mm (B), 35.83 m (D), Z = 61.09 m (C), P_HC: exercise solution prints [19.28, −12.67, 61.09] (B); the figure geometry gives [19.28, 12.67, 61.09] (C)', note: 'Vision exercise 1 states α_x = 79.3, but its printed numbers (4.6925 mm, 61.09 m) come from α_x = 79.2.' },
  ],
  run(v, o) {
    const cam = camOf(v); const [r1, c1] = RB.vec(v.raw('p1')), [r2, c2] = RB.vec(v.raw('p2')), [rb, cb] = RB.vec(v.raw('pb'));
    const dr = Math.abs(r2 - r1), dc = Math.abs(c2 - c1); const dpx = Math.hypot(dr, dc);
    const dx = dr / cam.ax, dy = dc / cam.ay, dmm = Math.hypot(dx, dy);
    const ds = v.n('v') / 3.6 * v.n('dt');
    const scale = ds / dmm; const Z = cam.lambda * scale;
    const Px = (rb - cam.or) / cam.ax * scale, Py = (cb - cam.oc) / cam.ay * scale;
    o.steps(['Pixels: √(' + f(dr) + '² + ' + f(dc) + '²) = <b>' + f(dpx, 2) + ' pix</b>', 'Image plane: √((' + f(dr) + '/' + f(cam.ax) + ')² + (' + f(dc) + '/' + f(cam.ay) + ')²) = <b>' + f(dmm, 4) + ' mm</b>', 'Real distance: ' + f(v.n('v')) + ' km/h = ' + f(v.n('v') / 3.6, 4) + ' m/s × ' + f(v.n('dt')) + ' s = <b>' + f(ds, 4) + ' m</b>', 'Scale Δs/Δ<sub>mm</sub> = ' + f(scale, 4) + ' m per mm (same in x and y)', 'Altitude Z = λ·scale = <b>' + f(Z, 4) + ' m</b>', 'Take-off point: x = (r<sub>b</sub> − o<sub>r</sub>)/α<sub>x</sub>·scale = ' + f(Px, 4) + ' m, y = (c<sub>b</sub> − o<sub>c</sub>)/α<sub>y</sub>·scale = ' + f(Py, 4) + ' m']);
    o.answer('Course solution (plugs in (p<sub>b</sub> − o) directly): P = [' + f(Px, 2) + ', ' + f(Py, 2) + ', ' + f(Z, 2) + '] m');
    o.answer('Reading the figure (r points left, c up; x<sub>b</sub> right, y<sub>b</sub> up, z<sub>b</sub> up): camera seen from H = [' + f(Px, 2) + ', ' + f(-Py, 2) + ', ' + f(Z, 2) + '] m');
    o.note('The two differ only in the sign of y. H sits at c = ' + f(cb) + (cb < cam.oc ? ' (below' : ' (above') + ' the principal point) and y<sub>b</sub> points up, so the camera is ' + (cb < cam.oc ? 'above' : 'below') + ' H in y<sub>b</sub>: geometric y = ' + f(-Py, 2) + ' m. The exercise solution PDF prints ' + f(Py, 2) + ' m. In the re-exam these are options C and B; no answer key was found.');
  }
});
add({
  id: 'stereo', topic: 'vis', title: 'Stereo camera: depth from disparity and point in the base frame',
  desc: 'Parallel cameras with baseline B along x (T<sub>c2</sub><sup>c1</sup> = trans(B,0,0)): x₁ = u₁z/λ₁, x₂ = u₂z/λ₂, x₁ − x₂ = … ⇒ z = B / (u₁/λ₁ − u₂/λ₂). Then P<sub>c1</sub> = (u₁z/λ, v₁z/λ, z).',
  inputs: [
    { id: 'B', label: 'Baseline B', type: 'num', def: '0.1' }, { id: 'l1', label: 'λ₁', type: 'num', def: '1' }, { id: 'l2', label: 'λ₂', type: 'num', def: '1' },
    { id: 'uv1', label: '(u₁, v₁) camera 1', type: 'text', def: '0.05 0' }, { id: 'uv2', label: '(u₂, v₂) camera 2', type: 'text', def: '-0.05 0' },
    { id: 'T', label: 'Optional pose of camera 1 in base, T_c1^B (4×4)', type: 'area', rows: 4, def: '1 0 0 0.4\n0 -1 0 0.2\n0 0 -1 1\n0 0 0 1' }
  ],
  presets: [{ id: 'e20p43s', name: 'Exam 2020 P4.3', vals: { B: '0.1', l1: '1', l2: '1', uv1: '0.05 0', uv2: '-0.05 0', T: '1 0 0 0.4\n0 -1 0 0.2\n0 0 -1 1\n0 0 0 1' }, expect: 'z = 1 m, P_c1 = (0.05, 0, 1), P_B = (0.45, 0.2, 0)' }],
  run(v, o) {
    const B = v.n('B'), l1 = v.n('l1'), l2 = v.n('l2'); const [u1, v1] = RB.vec(v.raw('uv1')), [u2] = RB.vec(v.raw('uv2'));
    const z = B / (u1 / l1 - u2 / l2); const P = [u1 * z / l1, v1 * z / l1, z];
    o.answer('z = ' + f(z, 6) + ', P<sub>c1</sub> = ' + UI.vecHTML(P));
    if (v.raw('T').trim()) { const T = RB.mat(v.raw('T')); o.answer('P<sub>B</sub> = T·P<sub>c1</sub> = ' + UI.vecHTML(RB.mul(T, [...P, 1]).slice(0, 3))); }
  }
});
add({
  id: 'task', topic: 'vis', title: 'Task frame from three taught points (and camera ↔ task ↔ base chain)',
  desc: 'Mode “axes”: P0 origin, Px on the x-axis, Py on the y-axis: x = unit(Px − P0), y = unit(Py − P0), z = x × y (course solutions do not re-orthogonalise). Mode “plane”: P2 is just somewhere in the xy-plane: z = unit(x × (P2 − P0)), y = z × x.',
  inputs: [
    { id: 'mode', label: 'Third point', type: 'select', opts: [['axes', 'Py lies on the y-axis'], ['plane', 'P2 lies in the xy-plane (Gram–Schmidt)']], def: 'axes' },
    { id: 'P0', label: 'P0 (base)', type: 'text', def: '0.3 0.2 0.1' }, { id: 'P1', label: 'Px / P1 (base)', type: 'text', def: '0.6536 0.5536 0.1' }, { id: 'P2', label: 'Py / P2 (base)', type: 'text', def: '0.0879 0.4121 0.1' },
    { id: 'img', label: 'Optional: pixels of P0, Px, Py (3 lines r c) to get T_task^cam', type: 'area', rows: 3, def: '270 140\n270 390\n420 140' },
    { id: 'cam', label: 'Camera f_x f_y o_r o_c and depth z (OpenCV convention)', type: 'text', def: '500 500 320 240 1' },
    { id: 'obj', label: 'Optional: object pixel (r c) → base coordinates', type: 'text', def: '340 360' }
  ],
  presets: [
    { id: 'e17p4', name: 'Exam 2017 P4.1–4.4', vals: { mode: 'axes', P0: '0.3 0.2 0.1', P1: '0.6536 0.5536 0.1', P2: '0.0879 0.4121 0.1', img: '270 140\n270 390\n420 140', cam: '500 500 320 240 1', obj: '340 360' }, expect: 'T_task^B: x = (0.7071, 0.7071, 0), origin (0.3, 0.2, 0.1); T_task^C = [0 1 0 −0.1; 1 0 0 −0.2; 0 0 −1 1]; object = (0.5122, 0.6101, 0.1)' },
    { id: 'e19p41', name: 'Exam 2019 P4.1', vals: { mode: 'axes', P0: '0.25 0.25 0.1', P1: '0.4526 0.3357 0.1', P2: '0.0942 0.6184 0.1', img: '', cam: '', obj: '' }, expect: '[0.9210 −0.3895 0 0.25; 0.3896 0.9210 0 0.25; 0 0 1 0.1]' },
    { id: 'e20p41', name: 'Exam 2020 P4.1', vals: { mode: 'axes', P0: '0.25 0.25 0.15', P1: '0.4526 0.3357 0.15', P2: '0.0942 0.6184 0.15', img: '', cam: '', obj: '' }, expect: 'same rotation as 2019, origin (0.25, 0.25, 0.15)' },
    { id: 'e20p42', name: 'Exam 2020 P4.2 (P2 in the plane)', vals: { mode: 'plane', P0: '0.4 0.2 0.15', P1: '0.6388 0.224 0.15', P2: '0.5321 0.2903 0.15', img: '', cam: '', obj: '' }, expect: 'x = (0.995, 0.1, 0), y = (−0.1, 0.995, 0), origin (0.4, 0.2, 0.15)' }
  ],
  run(v, o) {
    const P0 = RB.vec(v.raw('P0')), P1 = RB.vec(v.raw('P1')), P2 = RB.vec(v.raw('P2'));
    const F = RB.frame3(P0, P1, P2, v.raw('mode'));
    o.steps(['x = (P1 − P0)/|P1 − P0| = ' + UI.vecHTML(F.vx), 'y = ' + UI.vecHTML(F.vy), 'z = ' + UI.vecHTML(F.vz)]);
    o.mat(F.H, 'T<sub>task</sub><sup>B</sup>');
    if (v.raw('mode') === 'axes' && F.orthErr > 1e-3) o.warn('x·y = ' + f(F.orthErr) + ': the taught axes are not exactly perpendicular.');
    if (v.raw('img').trim() && v.raw('cam').trim()) {
      const [fx, fy, orr, occ, z] = RB.vec(v.raw('cam'));
      const cam = { lambda: 1, ax: fx, ay: fy, or: orr, oc: occ };
      const pts = v.raw('img').split('\n').map(l => l.trim()).filter(l => l).map(RB.vec).map(([r, c]) => { const b = RB.backproject(r, c, z, cam, 'plus'); return [b.x, b.y, z]; });
      o.p('Camera-frame points: ' + pts.map((p, i) => ['P0', 'Px', 'Py'][i] + ' = ' + UI.vecHTML(p)).join(', '));
      const Fc = RB.frame3(pts[0], pts[1], pts[2], 'axes');
      o.mat(Fc.H, 'T<sub>task</sub><sup>C</sup>');
      if (v.raw('obj').trim()) {
        const [r, c] = RB.vec(v.raw('obj')); const b = RB.backproject(r, c, z, cam, 'plus'); const pc = [b.x, b.y, z, 1];
        const pt = RB.mul(RB.Hinv(Fc.H), pc); const pb = RB.mul(F.H, pt);
        o.steps(['Object in camera frame: ' + UI.vecHTML(pc.slice(0, 3)), 'In task frame: (T<sub>task</sub><sup>C</sup>)⁻¹ p = ' + UI.vecHTML(pt.slice(0, 3)), 'In base frame: T<sub>task</sub><sup>B</sup> p = <b>' + UI.vecHTML(pb.slice(0, 3)) + '</b>']);
      }
    }
  }
});

add({
  id: 'keyboard', topic: 'vis', fig: 'keyboard', title: 'Grid on a table under a downward camera (keyboard, chessboard, tiles)',
  desc: 'A flat grid of square cells lies on the table (Z = 0 in the base frame). The camera looks straight down with pose T<sub>c</sub><sup>b</sup>, so every cell has depth z = camera height. Give where the grid\'s top-left corner P1 sits in the camera frame (read it off the figure: how many cells left of / above the camera axes), the cell size and the layout. You get the corners on the image plane (mm), the pixel of every key of a word, its base-frame position and, after the robot moves (T2), the new pixels.',
  inputs: camInputs.concat([
    { id: 'T', label: 'Camera pose T_c^b (4×4)', type: 'area', rows: 4, def: '1 0 0 0\n0 -1 0 0.3\n0 0 -1 0.5\n0 0 0 1' },
    { id: 'grid', label: 'Grid layout: one row per line, cells separated by spaces (top row first)', type: 'area', rows: 3, def: 'C D E A F\nH I L Q P\nK X Z S O' },
    { id: 'cell', label: 'Cell size (m)', type: 'num', def: '0.01' },
    { id: 'p1', label: 'Top-left corner P1 in camera frame: x y (m)', type: 'text', def: '-0.03 -0.03' },
    { id: 'conv', label: 'Pixel convention', type: 'select', opts: [['course', 'course: r = o_r − α_x u, c = o_c − α_y v'], ['plus', 'OpenCV: r = o_r + α_x u, c = o_c + α_y v']], def: 'course' },
    { id: 'word', label: 'Word / keys to locate (pose 1)', type: 'text', def: 'CIAO' },
    { id: 'T2', label: 'Optional new camera pose T2 (4×4)', type: 'area', rows: 4, def: '1 0 0 -0.03\n0 -1 0 0.33\n0 0 -1 0.5\n0 0 0 1' },
    { id: 'word2', label: 'Keys to locate after moving to T2', type: 'text', def: 'XQ' }
  ]),
  presets: [
    { id: 'w25q4', name: 'Exam Winter 2025 Q4.1–4.4: type “CIAO”, then find X and Q', vals: { lam: '8', ax: '79.2', ay: '120.5', or: '250', oc: '160', T: '1 0 0 0\n0 -1 0 0.3\n0 0 -1 0.5\n0 0 0 1', grid: 'C D E A F\nH I L Q P\nK X Z S O', cell: '0.01', p1: '-0.03 -0.03', conv: 'course', word: 'CIAO', T2: '1 0 0 -0.03\n0 -1 0 0.33\n0 0 -1 0.5\n0 0 0 1', word2: 'XQ' }, expect: 'Q4.1 A: Pc = [−0.48 −0.48 0.32 0.32; −0.48 0 0 −0.48] mm · Q4.2 C: C (282, 208), I (269, 189), A (244, 208), O (231, 170) · Q4.3 D: C (−25, 325, 0), I (−15, 315, 0), A (5, 325, 0), O (15, 305, 0) mm · Q4.4 C: X (231, 112), Q (206, 131)', note: 'From the figure: the camera y-axis starts on the bottom edge of the keyboard, 3 keys from its left edge, so P1 = (−3 cm, −3 cm) in the camera frame.' }
  ],
  run(v, o) {
    const cam = camOf(v), T = RB.mat(v.raw('T')), Ti = RB.Hinv(T), conv = v.raw('conv');
    const rows = v.raw('grid').split('\n').map(l => l.trim()).filter(l => l).map(l => l.split(/\s+/));
    const s = v.n('cell'); const [x1, y1] = RB.vec(v.raw('p1'));
    const z = T[2][3] - 0; // table at Z = 0, camera looking down
    const nr = rows.length, nc = Math.max(...rows.map(r => r.length));
    if (!(Math.abs(T[2][2] + 1) < 1e-6)) o.warn('T does not look like a straight-down camera (R₃₃ ≠ −1); the depth is taken as z = t<sub>z</sub> anyway.');
    const px = p => RB.project(p, cam, conv);
    const corners = [[x1, y1], [x1, y1 + nr * s], [x1 + nc * s, y1 + nr * s], [x1 + nc * s, y1]];
    o.p('Depth of the table: z = t<sub>z</sub> = ' + f(z) + ' m. Image plane: u = λx/z, v = λy/z (λ = ' + f(cam.lambda) + ' mm, so 1 m in x moves ' + f(cam.lambda / z, 4) + ' mm).');
    o.h('<table class="grid"><tr><th>corner</th><th>camera x, y (m)</th><th>image plane u, v (mm)</th><th>pixel (r, c)</th></tr>' + corners.map((p, i) => { const q = px([p[0], p[1], z]); return '<tr><td>P' + (i + 1) + '</td><td>' + f(p[0], 4) + ', ' + f(p[1], 4) + '</td><td><b>' + f(q.u, 4) + ', ' + f(q.v, 4) + '</b></td><td>' + f(q.r, 1) + ', ' + f(q.c, 1) + '</td></tr>'; }).join('') + '</table>');
    o.answer('P<sub>c</sub> = [P1 P2 P3 P4] = [' + corners.map(p => f(cam.lambda * p[0] / z, 3)).join(' ') + '; ' + corners.map(p => f(cam.lambda * p[1] / z, 3)).join(' ') + '] mm');
    const find = ch => { for (let i = 0; i < nr; i++) { const j = rows[i].findIndex(k => k.toUpperCase() === ch.toUpperCase()); if (j >= 0) return [i, j]; } return null; };
    const keyTable = (word, Tin, label) => {
      const Tinv = RB.Hinv(Tin); let html = '<table class="grid"><tr><th>key</th><th>row, col</th><th>base X, Y, Z (mm)</th><th>camera x, y, z (m)</th><th>u, v (mm)</th><th>pixel (r, c)</th></tr>'; const ans = [];
      for (const ch of word.replace(/\s+/g, '')) {
        const rc = find(ch); if (!rc) { html += '<tr><td>' + UI.esc(ch) + '</td><td colspan="5">not in the grid</td></tr>'; continue; }
        const pc1 = [x1 + (rc[1] + 0.5) * s, y1 + (rc[0] + 0.5) * s, z, 1];
        const pb = RB.mul(T, pc1); const pc = RB.mul(Tinv, pb); const q = px(pc.slice(0, 3));
        html += '<tr><td><b>' + UI.esc(ch) + '</b></td><td>' + (rc[0] + 1) + ', ' + (rc[1] + 1) + '</td><td>' + pb.slice(0, 3).map(t => f(t * 1000, 3)).join(', ') + '</td><td>' + pc.slice(0, 3).map(t => f(t, 4)).join(', ') + '</td><td>' + f(q.u, 4) + ', ' + f(q.v, 4) + '</td><td><b>' + Math.round(q.r) + ', ' + Math.round(q.c) + '</b> <span class="mute">(' + f(q.r, 2) + ', ' + f(q.c, 2) + ')</span></td></tr>';
        ans.push(UI.esc(ch) + ' = (' + Math.round(q.r) + ', ' + Math.round(q.c) + ')');
      }
      o.title(label); o.h(html + '</table>'); if (ans.length) o.answer('Pixels: ' + ans.join(', '));
    };
    if (v.raw('word').trim()) keyTable(v.raw('word'), T, 'Keys with the first pose (base = T·P<sub>c</sub>)');
    if (v.raw('T2').trim() && v.raw('word2').trim()) { const T2 = RB.mat(v.raw('T2')); keyTable(v.raw('word2'), T2, 'Keys after moving to T2: P<sub>c2</sub> = (T2)⁻¹ P<sub>b</sub>'); }
    o.note('Key centre = P1 + ((col − ½)·s, (row − ½)·s) in the camera frame of the first pose. Pixel signs: check the r and c arrows in the figure. If r points opposite to x (and c opposite to y), the course convention (minus) applies.');
  }
});
add({
  id: 'couch', topic: 'vis', fig: 'couch', title: 'Box against a wall + door: depth from a known width, then length, height, width',
  desc: 'Course exercise 2 (couch and door). A door of known width in the wall plane fixes the wall depth z<sub>w</sub> = λ·W/Δ<sub>mm</sub>. Edges in the wall plane then scale with z<sub>w</sub>/λ. A vertical edge of the front face has the same real height, which gives the front depth z<sub>f</sub> = λ·H/Δ<sub>mm</sub>, and width = z<sub>w</sub> − z<sub>f</sub>. Pixels are (r c); r goes with α<sub>x</sub>, c with α<sub>y</sub>.',
  inputs: camInputs.concat([
    { id: 'W', label: 'Known door width (m)', type: 'num', def: '0.8' },
    { id: 'd1', label: 'Door edge pixel A (P8)', type: 'text', def: '210 117' }, { id: 'd2', label: 'Door edge pixel B (P9)', type: 'text', def: '147 117' },
    { id: 'l1', label: 'Back (wall) length edge: P5', type: 'text', def: '448 226' }, { id: 'l2', label: 'Back length edge: P6', type: 'text', def: '290 226' },
    { id: 'h1', label: 'Back vertical edge: P6', type: 'text', def: '290 226' }, { id: 'h2', label: 'Back vertical edge: P7', type: 'text', def: '290 117' },
    { id: 'f1', label: 'Front vertical edge: P2', type: 'text', def: '295 222' }, { id: 'f2', label: 'Front vertical edge: P3', type: 'text', def: '295 99' }
  ]),
  presets: [{ id: 'couch', name: 'Vision exercise 2: couch and door (α_x = 79.2)', vals: {}, expect: 'Length ≈ 2.0 m, height ≈ 0.9 m, width ≈ 0.9 m (wall at 8.046 m, front at 7.13 m) → the couch can NOT pass the 0.8 m door', note: 'The exercise sheet prints α_x = 79.3; its numbers (63 pix = 0.7955 mm) come from 79.2. Either value gives the same rounded answers.' }],
  run(v, o) {
    const cam = camOf(v), W = v.n('W');
    const mm = (a, b) => { const [r1, c1] = RB.vec(v.raw(a)), [r2, c2] = RB.vec(v.raw(b)); const dr = Math.abs(r2 - r1), dc = Math.abs(c2 - c1); return { dr, dc, mm: Math.hypot(dr / cam.ax, dc / cam.ay) }; };
    const D = mm('d1', 'd2'), L = mm('l1', 'l2'), Hb = mm('h1', 'h2'), F = mm('f1', 'f2');
    const zw = cam.lambda * W / D.mm, len = L.mm * zw / cam.lambda, hgt = Hb.mm * zw / cam.lambda, zf = cam.lambda * hgt / F.mm, wid = zw - zf;
    const pix = d => (d.dr ? f(d.dr) + ' pix in r' : '') + (d.dr && d.dc ? ' and ' : '') + (d.dc ? f(d.dc) + ' pix in c' : '');
    o.steps([
      'Door: ' + pix(D) + ' → ' + f(D.mm, 5) + ' mm. Wall depth z<sub>w</sub> = λ·W/Δ = ' + f(cam.lambda) + '·' + f(W) + '/' + f(D.mm, 5) + ' = <b>' + f(zw, 4) + ' m</b>',
      'Length (back edge, in the wall plane): ' + pix(L) + ' → ' + f(L.mm, 5) + ' mm → L = Δ·z<sub>w</sub>/λ = <b>' + f(len, 4) + ' m</b>',
      'Height (back vertical edge): ' + pix(Hb) + ' → ' + f(Hb.mm, 5) + ' mm → H = <b>' + f(hgt, 4) + ' m</b>',
      'Front vertical edge has the same real height H: ' + pix(F) + ' → ' + f(F.mm, 5) + ' mm → z<sub>f</sub> = λ·H/Δ = ' + f(zf, 4) + ' m',
      'Width = z<sub>w</sub> − z<sub>f</sub> = <b>' + f(wid, 4) + ' m</b>']);
    const mn = Math.min(len, hgt, wid);
    o.answer('L ≈ ' + f(len, 3) + ' m, H ≈ ' + f(hgt, 3) + ' m, W ≈ ' + f(wid, 3) + ' m. Smallest dimension ' + f(mn, 3) + ' m ' + (mn > W ? '> door ' + f(W) + ' m → it can NOT pass the door.' : '≤ door ' + f(W) + ' m → it can pass (turned so that dimension crosses the door).'));
  }
});
add({
  id: 'heights', topic: 'vis', fig: 'people', title: 'Compare two objects (people) at different depths',
  desc: 'Height = Δc/α<sub>y</sub> · z/λ (vertical edges run along c). Without the depths the image cannot tell which one is taller.',
  inputs: camInputs.concat([
    { id: 'a1', label: 'Object 1 top pixel (r c)', type: 'text', def: '263 485' }, { id: 'a2', label: 'Object 1 bottom pixel (r c)', type: 'text', def: '263 154' }, { id: 'z1', label: 'Object 1 depth z₁ (m), empty if unknown', type: 'num', def: '5' },
    { id: 'b1', label: 'Object 2 top pixel (r c)', type: 'text', def: '234 401' }, { id: 'b2', label: 'Object 2 bottom pixel (r c)', type: 'text', def: '234 190' }, { id: 'z2', label: 'Object 2 depth z₂ (m), empty if unknown', type: 'num', def: '8' }
  ]),
  presets: [{ id: 'people', name: 'Vision exercise 3: two people at 5 m and 8 m', vals: {}, expect: 'Without depth: cannot be computed. With z: P1 = 1.72 m, P2 = 1.75 m → person 2 is taller' }],
  run(v, o) {
    const cam = camOf(v);
    const one = (a, b, zk, k) => { const [r1, c1] = RB.vec(v.raw(a)), [r2, c2] = RB.vec(v.raw(b)); const mmv = Math.hypot((r2 - r1) / cam.ax, (c2 - c1) / cam.ay); const pixv = Math.hypot(r2 - r1, c2 - c1); const z = v.raw(zk).trim() ? v.n(zk) : null; return { k, pixv, mmv, z, H: z == null ? null : mmv * z / cam.lambda }; };
    const A = one('a1', 'a2', 'z1', 1), B = one('b1', 'b2', 'z2', 2);
    o.steps([A, B].map(X => 'Object ' + X.k + ': ' + f(X.pixv, 4) + ' pix → ' + f(X.mmv, 5) + ' mm on the CCD' + (X.H == null ? ' (no depth)' : ' → H = Δ·z/λ = ' + f(X.mmv, 5) + '·' + f(X.z) + '/' + f(cam.lambda) + ' = <b>' + f(X.H, 4) + ' m</b>')));
    if (A.H == null || B.H == null) o.answer('Which is taller? It cannot be computed: the image only gives size/depth ratios. Object ' + (A.mmv > B.mmv ? 1 : 2) + ' only LOOKS bigger.');
    else o.answer('Object 1 = ' + f(A.H, 3) + ' m, object 2 = ' + f(B.H, 3) + ' m → ' + (Math.abs(A.H - B.H) < 5e-3 ? 'equally tall' : 'object ' + (A.H > B.H ? 1 : 2) + ' is taller'));
  }
});

G.CALCS = CALCS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
