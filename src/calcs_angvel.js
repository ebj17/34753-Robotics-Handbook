/* Angular velocity of a rotation sequence (angvel).
   R = (factors in multiplication order). Writing R = A · R_{a,θ} · B, Ṙ Rᵀ = θ̇ S(A e_a),
   so every rate θ̇ turns about A·e_a: its own axis mapped by every factor standing to its LEFT
   (the start matrix, the earlier current-axis rotations and the later world-axis rotations).
   Depends on SY (sym.js), RB, UI, VZ, CALCS. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, SY = G.SY, VZ = G.VZ, CALCS = G.CALCS, f = RB.f;
const R = SY.R, M = SY.M;
const T = x => SY.tex(x);
const tx = s => UI.tex(s);
const bmat = ents => '\\begin{bmatrix}' + ents.map(r => r.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
const vecT = v => bmat(v.map(x => [T(x)]));
const Z = () => R.const(0);
const AX = { x: 0, y: 1, z: 2 };
const AXC = { x: '#ff6b6b', y: '#3ddc97', z: '#4fb0ff' };
const TERMC = ['#ffd166', '#c792ea', '#ff9f43', '#5fd68f', '#ff8a80', '#3ea6ff'];
const isZero = r => R.isConst(r) === 0;
const isNum = s => { try { RB.num(String(s)); return true; } catch (e) { return false; } };
function showMat(o, label, A) {
  const ents = A.map(r => r.map(x => T(x)));
  const long = ents.some(r => r.some(e => e.length > 95));
  if (!long) return o.tex(label + ' = ' + bmat(ents));
  const nm = (i, j) => 'r_{' + (i + 1) + (j + 1) + '}';
  o.tex(label + ' = ' + bmat(ents.map((r, i) => r.map((e, j) => e.length > 14 ? nm(i, j) : e))));
  const lines = []; ents.forEach((r, i) => r.forEach((e, j) => { if (e.length > 14) lines.push(nm(i, j) + ' &= ' + e); }));
  o.tex('\\begin{aligned}' + lines.join(' \\\\ ') + '\\end{aligned}', 'small');
}
const rateTex = name => { const m = /^(.*?[A-Za-z])(\d+)$/.exec(name); return m ? '\\dot{' + SY.symTex(m[1]) + '}_{' + m[2] + '}' : '\\dot{' + SY.symTex(name) + '}'; };
const rateHTML = name => { const m = /^(.*?[A-Za-z])(\d+)$/.exec(name); const g = { theta: 'θ', phi: 'φ', psi: 'ψ', alpha: 'α', beta: 'β', gamma: 'γ' }; const b = m ? m[1] : name; return (g[b] || b) + '̇' + (m ? '<sub>' + m[2] + '</sub>' : ''); };
/* coefficient times rate, parenthesised when the coefficient is a sum */
function termTex(c, rt) {
  if (/^-?[\d.]+$/.test(rt)) return T(R.simplify(R.mul(c, R.const(+rt))));
  const k = R.isConst(c); if (k === 1) return rt; if (k === -1) return '-' + rt;
  const s = T(c); const sum = /[+-]/.test(s.slice(1).replace(/\{[^}]*\}/g, ''));
  return (sum ? '\\left(' + s + '\\right)' : s) + '\\,' + rt;
}
const grp = parts => parts.length === 1 ? termTex(parts[0].c, parts[0].rt) : '\\left(' + parts.map(p => termTex(p.c, p.rt)).join(' + ') + '\\right)';
function sumTex(parts) { // parts: [{c, rt}]
  const nz = parts.filter(p => !isZero(p.c)); if (!nz.length) return '0';
  return nz.map((p, i) => { const t = termTex(p.c, p.rt); return i && t[0] !== '-' ? '+ ' + t : t; }).join(' ');
}
function rateValue(name, env) {
  if (!env) return null;
  const m = /^(.*?[A-Za-z])(\d+)$/.exec(name);
  const cands = [name + 'dot', 'd' + name, name + '_dot']; if (m) cands.push(m[1] + 'dot' + m[2], m[1] + 'd' + m[2]);
  for (const c of cands) if (c in env) return R.eval(env[c], env);
  return null;
}
/* "Rot(z,theta1) Rot(x,theta2)", "Rz(theta1)*Rx(theta2)", "R_{z,theta1}" → current-axis ops in product order */
function parseProduct(src) {
  const out = []; const re = /R(?:ot)?\s*(?:_?\{?\s*\(?\s*([xyz])\s*,\s*([^)}]+?)\s*[)}]|([xyz])\s*\(\s*((?:[^()]|\([^()]*\))+?)\s*\))/gi; let m;
  while ((m = re.exec(src))) out.push({ axis: (m[1] || m[3]).toLowerCase(), ang: (m[2] || m[4]).trim(), ref: 'current', rate: '' });
  if (!out.length) throw new Error('could not read the product; write it like Rot(z,theta1) Rot(x,theta2) Rot(z,theta3)');
  return out;
}
function parseRows(src) {
  return src.split('\n').map(l => l.replace(/%.*$|#.*$/, '').trim()).filter(Boolean).map((l, i) => {
    const p = l.split('|').map(x => x.trim()); while (p.length < 4) p.push('');
    const axis = p[0].toLowerCase().replace(/^r(ot)?\s*/, ''); if (!/^[xyz]$/.test(axis)) throw new Error('rotation ' + (i + 1) + ': axis must be x, y or z');
    if (!p[1]) throw new Error('rotation ' + (i + 1) + ': give the angle (a letter such as theta1, or a number in degrees)');
    const r = (p[2] || 'current').toLowerCase(); let ref;
    if (/^(w|world|f|fixed|g|global|base|pre)/.test(r)) ref = 'world'; else if (/^(c|current|l|local|m|moving|body|new|post|)$/.test(r) || /^(c|cur|l|m|b|n|p)/.test(r)) ref = 'current'; else throw new Error('rotation ' + (i + 1) + ': write "current" or "world"');
    return { axis, ang: p[1], ref, rate: p[3] };
  });
}

CALCS.push({
  id: 'angvel', topic: 'vel', title: 'Angular velocity from a rotation sequence: R step by step and ω = Σ θ̇ᵢ · (its axis in frame 0)',
  desc: 'One row per elementary rotation, in the order they are performed: axis (x/y/z), angle (letters such as <code>theta1</code>, <code>phi</code>, <code>q2+90</code>, or a number in degrees), <i>current</i> or <i>world</i> (fixed) axis, and optionally the rate (leave empty: the rate is the time derivative of the angle, θ̇₁ for θ₁). Or write the product directly, e.g. <code>Rot(z,theta1) Rot(x,theta2) Rot(z,theta3)</code>. ' +
    'The result is R and the angular velocity ω<sup>0</sup> (in frame 0) with every term θ̇<sub>i</sub>·u<sub>i</sub> shown. Rule: write R as the product A·R<sub>a,θ</sub>·B; then Ṙ Rᵀ = θ̇ S(A e<sub>a</sub>), so θ̇ turns about <b>its own axis mapped by every factor to its left</b>. For current-axis rotations that is the column a of the rotation built so far (not always the z column); for a world-axis rotation it is the fixed axis (mapped by the start matrix and by later world rotations only).',
  inputs: [
    { id: 'rows', label: 'Rotations in the order performed (axis | angle | current or world | rate, optional)', type: 'area', ed: 'rows', sep: '|', cols: [{ h: 'axis', w: 50, tip: 'x, y or z' }, { h: 'angle', w: 130, tip: 'letters (theta1, phi, q2+90) or a number in degrees' }, { h: 'current / world', w: 110, tip: 'current (local, moving) axis → multiply on the right; world (fixed, global) axis → on the left' }, { h: 'rate (optional)', w: 110, tip: 'empty = time derivative of the angle; give a number or letter if the angle is a number' }], newRow: ['z', '', 'current', ''], addLabel: 'rotation', rows: 4, def: 'z | theta1 | current |\nx | theta2 | current |\nz | theta3 | current |' },
    { id: 'prod', label: 'Or write the product directly (overrides the rows; all current axes, in multiplication order)', type: 'text', def: '' },
    { id: 'start', label: 'Start rotation S (optional 3×3, e.g. a given R₁⁰; numbers or letters). R = S · (the sequence)', type: 'area', ed: 'mat', quick: [['I3', '3×3 identity']], rows: 2, def: '' },
    { id: 'vals', label: 'Optional values: angles in degrees and rates (e.g. "theta1 = 30, theta2 = 45, theta3 = 60, thetadot1 = 1, thetadot2 = 2, thetadot3 = 0.5")', type: 'text', def: '' },
    { id: 'body', label: 'Also give ω in the rotated (last) frame, ωⁿ = Rᵀω⁰', type: 'select', opts: [['no', 'No'], ['yes', 'Yes']], def: 'no' }
  ],
  presets: [
    { id: 'e19p2', name: 'Exam 2019 P2 Q1–Q2: R₁⁰ given, θ₁ about fixed x, θ₂ about current y, θ₃ about current z → R₂⁰ and ω₀,₂⁰', vals: { rows: 'x | theta1 | world |\ny | theta2 | current |\nz | theta3 | current |', prod: '', start: '0 1 0\n0 0 1\n1 0 0', vals: '', body: 'no' }, expect: 'R₂⁰ = R₁⁰R<sub>x,θ1</sub>R<sub>y,θ2</sub>R<sub>z,θ3</sub>; ω = (c₁θ̇₂ − s₁c₂θ̇₃, s₁θ̇₂ + c₁c₂θ̇₃, θ̇₁ + s₂θ̇₃) (matches the Maple solution, ω_x = E[3,2] …)' },
    { id: 'e19num', name: 'Exam 2019 P2 with numbers: θ = 30°, 45°, 60°, θ̇ = 1, 2, 0.5 rad/s', vals: { rows: 'x | theta1 | world |\ny | theta2 | current |\nz | theta3 | current |', prod: '', start: '0 1 0\n0 0 1\n1 0 0', vals: 'theta1 = 30, theta2 = 45, theta3 = 60, thetadot1 = 1, thetadot2 = 2, thetadot3 = 0.5', body: 'yes' }, expect: 'ω⁰ = (1.555, 1.306, 1.354) rad/s, |ω| = 2.441' },
    { id: 'zxz', name: 'Rot(z,θ₁) Rot(x,θ₂) Rot(z,θ₃) written as a product (Euler ZXZ)', vals: { rows: '', prod: 'Rot(z,theta1) Rot(x,theta2) Rot(z,theta3)', start: '', vals: '', body: 'no' }, expect: 'ω = θ̇₁ z₀ + θ̇₂ (c₁, s₁, 0) + θ̇₃ (s₁s₂, −c₁s₂, c₂): the middle term turns about the x column of R<sub>z,θ1</sub>, not its z column' },
    { id: 'zyz', name: 'Euler ZYZ (Lecture 2): R = R_{z,φ} R_{y,θ} R_{z,ψ} → ω = B(φ,θ) [φ̇ θ̇ ψ̇]ᵀ', vals: { rows: 'z | phi | current |\ny | theta | current |\nz | psi | current |', prod: '', start: '', vals: '', body: 'no' }, expect: 'ω = [0 −s_φ c_φ s_θ; 0 c_φ s_φ s_θ; 1 0 c_θ] [φ̇ θ̇ ψ̇]ᵀ' },
    { id: 'rpy', name: 'Roll-pitch-yaw (Lecture 2): R = R_{z,φ} R_{y,θ} R_{x,ψ}', vals: { rows: 'z | phi | current |\ny | theta | current |\nx | psi | current |', prod: '', start: '', vals: '', body: 'no' }, expect: 'ω = [0 −s_φ c_φ c_θ; 0 c_φ s_φ c_θ; 1 0 −s_θ] [φ̇ θ̇ ψ̇]ᵀ' },
    { id: 'wk2p2', name: 'Week 2 P2 sequence with rates: φ about world x, ψ about current z, θ about world y', vals: { rows: 'x | phi | world |\nz | psi | current |\ny | theta | world |', prod: '', start: '', vals: '', body: 'no' }, expect: 'R = R<sub>y,θ</sub>R<sub>x,φ</sub>R<sub>z,ψ</sub>; ω = θ̇ y₀ + φ̇ (R<sub>y,θ</sub> x) + ψ̇ (R<sub>y,θ</sub>R<sub>x,φ</sub> z)' }
  ],
  run(v, o) {
    let env = null; try { const s = v.raw('vals').trim(); env = s ? SY.parseVals(s) : null; } catch (e) { o.warn('Values: ' + UI.esc(e.message)); env = null; }
    const prod = v.raw('prod').trim();
    const rows = prod ? parseProduct(prod) : parseRows(v.raw('rows'));
    if (!rows.length) throw new Error('add at least one rotation');
    const st = v.raw('start').trim();
    let S = null; if (st) { S = SY.ev('[' + st.replace(/[\[\]]/g, '').replace(/\n/g, ';') + ']'); if (!SY.isM(S)) throw new Error('start matrix: give a 3×3 matrix'); if (S.length === 4) S = S.slice(0, 3).map(r => r.slice(0, 3)); if (S.length !== 3 || S[0].length !== 3) throw new Error('start matrix must be 3×3'); }
    SY.legendStart();
    // elementary factors
    const ops = rows.map((r, i) => {
      const a = SY.angle(r.ang); const E = M.rot(r.axis, a);
      const c = R.isConst(a); const sym = 'R_{' + r.axis + ',' + (c != null ? SY.niceTex(+c.toFixed(6)) + '^\\circ' : T(a)) + '}';
      return Object.assign({}, r, { i, a, E, sym });
    });
    // multiplication order: world → left, current → right; the start matrix S is the very first (left-most) factor
    const fac = []; ops.forEach(op => { if (op.ref === 'world') fac.unshift(op); else fac.push(op); });
    const full = S ? [{ start: true, E: S, sym: 'S' }].concat(fac) : fac.slice();
    const pos = new Map(); full.forEach((x, k) => { if (!x.start) pos.set(x.i, k); });
    const Rt = full.reduce((acc, x) => M.simplify(M.mul(acc, x.E)), M.eye(3));
    // R built after each step (for the step list)
    let Rk = M.eye(3); const after = ops.map(op => { Rk = M.simplify(op.ref === 'world' ? M.mul(op.E, Rk) : M.mul(Rk, op.E)); return S ? M.simplify(M.mul(S, Rk)) : Rk; });

    o.title('1. The rotation matrix');
    o.p('World (fixed) axis → multiply on the <b>left</b>; current axis → on the <b>right</b>' + (S ? '; the start matrix S stays in front.' : '.'));
    o.tex('R = ' + full.map(x => x.sym).join('\\,'));
    o.tex(full.map(x => bmat(x.E.map(r => r.map(e => T(e))))).join('\\,'), 'small');
    showMat(o, 'R', Rt);

    // axis of every rate: A·e_a, A = product of the factors left of it
    const terms = ops.map(op => {
      const k = pos.get(op.i); const left = full.slice(0, k);
      const A = left.reduce((acc, x) => M.simplify(M.mul(acc, x.E)), M.eye(3));
      const u = A.map(r => R.simplify(r[AX[op.axis]]));
      return Object.assign(op, { left, A, u });
    });
    // rates: empty → d/dt of the angle (linear in its letters); else the given expression
    const keys = new Map(); // key → {rt (tex), html, vec[3], custom}
    const addKey = (key, rt, html, coef, u, info) => { if (!keys.has(key)) keys.set(key, { rt, html, vec: [Z(), Z(), Z()], info: [] }); const K = keys.get(key); K.vec = K.vec.map((x, j) => R.simplify(R.add(x, R.mul(coef, u[j])))); K.info.push(info); };
    const warnConst = [];
    terms.forEach(t => {
      t.parts = [];
      if (t.rate && t.rate.trim()) {
        const rv = SY.ev(t.rate.trim()); const lin = SY.linOf(rv);
        const nm = lin && lin.c === 0 && Object.keys(lin.lin).length === 1 && lin.lin[Object.keys(lin.lin)[0]] === 1 ? Object.keys(lin.lin)[0] : null;
        if (nm) { const rt = SY.symTex(nm); addKey(nm, rt, UI.esc(nm), R.const(1), t.u, t.i); keys.get(nm).val = env && nm in env ? R.eval(env[nm], env) : null; t.parts.push({ c: R.const(1), rt }); }
        else { const key = '#' + t.i, cv = R.isConst(rv); const rt = cv != null ? SY.niceTex(cv) : '\\left(' + T(rv) + '\\right)';
          addKey(key, rt, UI.esc(t.rate), R.const(1), t.u, t.i); let val = cv; if (val == null && env) { try { val = R.eval(rv, env); } catch (e) { val = null; } } keys.get(key).val = val; t.parts.push({ c: R.const(1), rt }); }
        return;
      }
      const lin = SY.linOf(t.a);
      if (!lin) throw new Error('rotation ' + (t.i + 1) + ': the angle must be linear in its letters (e.g. q1 + 90) to take its time derivative; otherwise give the rate');
      const names = Object.keys(lin.lin).filter(n => Math.abs(lin.lin[n]) > 1e-12);
      if (!names.length) { warnConst.push(t.i + 1); return; }
      names.forEach(n => { const c = R.const(lin.lin[n]); addKey(n, rateTex(n), rateHTML(n), c, t.u, t.i); keys.get(n).derived = true; t.parts.push({ c, rt: rateTex(n), key: n }); });
    });
    if (warnConst.length) o.note('Rotation ' + warnConst.join(', ') + ' has a constant angle and no rate, so it adds nothing to ω (it still turns the axes of the rotations after it).');

    o.title('2. Each rate turns about its own axis, written in frame 0');
    o.p('Write R = A · R<sub>a,θ</sub> · B. Then Ṙ Rᵀ = A (Ṙ<sub>a,θ</sub> R<sub>a,θ</sub>ᵀ) Aᵀ = θ̇ A S(e<sub>a</sub>) Aᵀ = S(θ̇ · A e<sub>a</sub>). So the term of θ̇ is θ̇ · u with <b>u = A e<sub>a</sub> = column a of A</b>, where A is everything to the left of that factor.');
    const rowsKV = terms.map(t => {
      const Ltex = t.left.length ? t.left.map(x => x.sym).join('\\,') : 'I';
      const why = t.ref === 'world' ? (t.left.length ? 'world axis: only the start matrix and the world rotations done <i>later</i> stand to its left' : 'world axis with nothing to its left: the fixed ' + t.axis + '₀ axis') : (t.left.length ? 'current axis: everything built before it (and later world rotations) stands to its left' : 'first factor: the ' + t.axis + '₀ axis');
      const ut = vecT(t.u);
      const terms_ = t.parts.length ? t.parts.map(p => termTex(p.c, p.rt)).join(' + ') : '0';
      return ['Rotation ' + (t.i + 1) + ': ' + tx(t.sym) + ' <span class="mute small">(' + t.ref + ')</span>',
        tx('A = ' + Ltex) + ' → ' + tx('u_{' + (t.i + 1) + '} = \\text{column } ' + t.axis + ' \\text{ of } A = ' + ut) + '<br>' + tx('\\text{term} = ' + (t.parts.length ? grp(t.parts) + '\\,u_{' + (t.i + 1) + '}' : '0')) + '<div class="mute small" style="font-family:inherit">' + why + '</div>'];
    });
    o.kv(rowsKV);

    // ω⁰ by components and in matrix form
    const K = [...keys.entries()].map(([key, x]) => Object.assign({ key }, x));
    const omega = [0, 1, 2].map(j => sumTex(K.map(k => ({ c: k.vec[j], rt: k.rt }))));
    o.title('3. Angular velocity ω<sup>0</sup> (frame 0)');
    o.tex('\\omega^0 = ' + terms.filter(t => t.parts.length).map(t => grp(t.parts) + '\\,u_{' + (t.i + 1) + '}').join(' + '));
    o.answer(tx('\\omega^0 = ' + bmat(omega.map(x => [x]))));
    if (K.length) o.tex('\\omega^0 = \\underbrace{' + bmat([0, 1, 2].map(j => K.map(k => T(k.vec[j])))) + '}_{B}\\,' + bmat(K.map(k => [k.rt])), 'small');
    o.tex('S(\\omega^0) = \\dot R R^T = \\begin{bmatrix} 0 & -\\omega_z & \\omega_y \\\\ \\omega_z & 0 & -\\omega_x \\\\ -\\omega_y & \\omega_x & 0 \\end{bmatrix}\\quad(\\omega_x = (\\dot R R^T)_{32},\\ \\omega_y = (\\dot R R^T)_{13},\\ \\omega_z = (\\dot R R^T)_{21})', 'small');

    // check: (∂R/∂k) Rᵀ = S(vec_k) for every letter rate, numerically at random angles
    const letterKeys = K.filter(k => k.derived);
    if (letterKeys.length) {
      const free = new Set(); Rt.flat().forEach(x => R.free(x).forEach(n => free.add(n))); K.forEach(k => k.vec.forEach(x => R.free(x).forEach(n => free.add(n))));
      const rnd = {}; [...free].forEach((n, i) => { rnd[n] = R.const(17 + 23 * i + 7 * i * i); });
      let err = 0, ok = true;
      try {
        const RtN = Rt.map(r => r.map(x => R.eval(x, rnd)));
        letterKeys.forEach(k => {
          const dR = Rt.map(r => r.map(x => R.eval(R.diff(x, k.key), rnd)));
          const Sk = RB.mul(dR, RB.T(RtN)); const w = k.vec.map(x => R.eval(x, rnd));
          err = Math.max(err, Math.abs(Sk[2][1] - w[0]), Math.abs(Sk[0][2] - w[1]), Math.abs(Sk[1][0] - w[2]), Math.abs(Sk[0][0]), Math.abs(Sk[1][1]), Math.abs(Sk[2][2]));
        });
      } catch (e) { ok = false; }
      if (ok) o.note((err < 1e-6 ? '✓ Checked: ' : '⚠ Check failed (max error ' + f(err) + '): ') + 'differentiating R directly, (∂R/∂' + letterKeys.map(k => k.html.replace(/̇/, '')).join(', ∂R/∂') + ')·Rᵀ gives the same columns of B (tested at random angles).');
    }

    if (v.raw('body') === 'yes') {
      const RtT = M.T(Rt);
      const Kb = K.map(k => Object.assign({}, k, { vec: M.flat(M.simplify(M.mul(RtT, M.col(k.vec)))).map(x => R.simplify(x)) }));
      o.title('ω in the rotated (last) frame');
      o.tex('\\omega^n = R^T\\omega^0 = ' + bmat([0, 1, 2].map(j => [sumTex(Kb.map(k => ({ c: k.vec[j], rt: k.rt })))])));
    }
    const leg = SY.legendTex(); if (leg.length) o.h('<div class="note texleg">Short notation: ' + leg.map(x => tx(x)).join(', &nbsp;') + '</div>');

    // numbers
    const samp = {}; const free = new Set(); Rt.flat().forEach(x => R.free(x).forEach(n => free.add(n))); terms.forEach(t => R.free(t.a).forEach(n => free.add(n)));
    let missing = [...free].filter(n => !(env && n in env));
    const rates = K.map(k => k.derived ? rateValue(k.key, env) : (k.val != null ? k.val : null));
    if (env) {
      const missR = K.filter((k, i) => rates[i] == null);
      if (missing.length || missR.length) o.note('For numbers, also give ' + missing.map(n => tx(SY.symTex(n))).concat(missR.map(k => tx(k.rt) + ' (as ' + (!k.derived ? (k.key.startsWith('#') ? 'the rate column' : '<code>' + k.key + '</code>') : /\d$/.test(k.key) ? '<code>' + k.key.replace(/(\d+)$/, 'dot$1') + '</code>' : '<code>' + k.key + 'dot</code>') + ')')).join(', ') + '.');
      else {
        const Rn = Rt.map(r => r.map(x => R.eval(x, env)));
        const B = [0, 1, 2].map(j => K.map(k => R.eval(k.vec[j], env)));
        const w = B.map(r => r.reduce((s, x, i) => s + x * rates[i], 0));
        o.title('At your values');
        o.eq([[B, 'B', { cl: K.map(k => k.html) }], '·', [rates.map(x => [x]), 'rates', { rl: K.map(k => k.html) }], '=', [w.map(x => [x]), 'ω⁰', { rl: ['ω<sub>x</sub>', 'ω<sub>y</sub>', 'ω<sub>z</sub>'] }]], 4);
        o.mat(Rn, 'R', 4, { cl: ['x', 'y', 'z'] });
        o.kv([['|ω|', f(Math.hypot(...w), 4) + ' (same units as the rates)']].concat(v.raw('body') === 'yes' ? [['ωⁿ = Rᵀω⁰', UI.vecHTML(RB.mul(RB.T(Rn), w))]] : []));
      }
    } else o.note('Give values (angles in degrees, rates as <code>thetadot1 = 2</code> or <code>phidot = 1</code>) to get numbers. The 3D view uses sample angles.');

    // 3D view at the given or sample angles
    try {
      const ev = {}; let kk = 0; const SAMPLE = [30, 40, 50, 35, 25, 45];
      [...free].forEach(n => { ev[n] = env && n in env ? env[n] : R.const(SAMPLE[kk++ % SAMPLE.length]); });
      if (env) Object.keys(env).forEach(n => { if (!(n in ev)) ev[n] = env[n]; });
      const Sn = S ? S.map(r => r.map(x => R.eval(x, ev))) : RB.eye(3);
      let Hc = RB.eye(3); const S4 = RB.H(Sn); const fr = [{ H: S4, label: S ? 'S' : '0', desc: S ? 'Start frame S (frame 1 in the exam: R₁⁰). Faint frames are earlier steps.' : 'Frame 0.' }];
      terms.forEach((t, i) => {
        const ang = R.eval(t.a, ev); const E = RB.rot(t.axis, ang);
        const prev = fr[fr.length - 1].H; Hc = t.ref === 'world' ? RB.mul(E, Hc) : RB.mul(Hc, E);
        const Hn = RB.H(RB.mul(Sn, Hc)); const ref = t.ref === 'world' ? Sn : RB.Rof(prev);
        const dir = ref.map(r => r[AX[t.axis]]);
        fr.push({ H: Hn, label: String(i + 1), desc: '<b>Step ' + (i + 1) + ':</b> rotate ' + f(ang, 3) + '° about the ' + t.ref + ' ' + t.axis + '-axis' + (t.ref === 'world' && S ? ' (an axis of S)' : '') + '. On the last step the coloured arrows are the ω terms u<sub>i</sub> in frame 0 (length = sample rate).', axis: { p: [0, 0, 0], dir, ax: t.axis, text: t.ref + ' ' + t.axis, ang, angLabel: f(ang, 3) + '°' } });
      });
      const us = terms.map(t => t.u.map(x => R.eval(x, ev)));
      const rs = K.map((k, i) => rates[i] != null ? rates[i] : 1);
      const wv = [0, 1, 2].map(j => K.reduce((s, k, i) => s + R.eval(k.vec[j], ev) * rs[i], 0));
      const n = fr.length - 1;
      o.title('See it: the frames step by step and the ω terms');
      o.viz((el, ctx) => VZ.stepScene(el, ctx.key, fr, { size: 1, extra: (Sc, k) => {
        if (k !== n) return;
        terms.forEach((t, i) => { if (!t.parts.length) return; Sc.arrow([0, 0, 0], us[i].map(x => x * 0.75), { color: TERMC[i % TERMC.length], w: 2.4, label: 'u' + (i + 1) }); });
        const L = Math.hypot(...wv) || 1; Sc.arrow([0, 0, 0], wv.map(x => x / L * 1.3), { color: '#ffffff', w: 3, label: 'ω' });
      } }));
    } catch (e) { /* the view is optional */ }
  }
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
