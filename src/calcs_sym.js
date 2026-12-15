/* Letters ("symbolic") mode for the calculators: general formulas instead of numbers.
   Depends on SY (sym.js), RB, UI, CALCS. Numeric behaviour of the existing calculators is unchanged:
   the letters path runs when an input contains letters, or adds a "letters" section below the numbers. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, SY = G.SY, CALCS = G.CALCS, f = RB.f;
const R = SY.R, M = SY.M;
const byId = id => CALCS.find(c => c.id === id);
const isNum = s => { try { RB.num(String(s)); return true; } catch (e) { return false; } };
const T = (x, opt) => SY.tex(x, opt);
const angT = r => { const c = R.isConst(r); if (c != null) return SY.niceTex(+c.toFixed(6)) + '^\\circ'; const L = SY.linOf(r); return T(r) + (L && Math.abs(L.c) > 1e-9 ? '^\\circ' : ''); };
const tx = s => UI.tex(s);
const bmat = ents => '\\begin{bmatrix}' + ents.map(r => r.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
function showMat(o, label, A, opt) {
  opt = opt || {};
  const ents = A.map(r => r.map(x => x == null ? '\\color{#ff9f43}{?}' : T(x, opt)));
  const long = ents.some(r => r.some(e => e.length > 95));
  if (!long) return o.tex(label + ' = ' + bmat(ents));
  const nm = (i, j) => (opt.ent || 'r') + '_{' + (i + 1) + (j + 1) + '}';
  o.tex(label + ' = ' + bmat(ents.map((r, i) => r.map((e, j) => e.length > 14 ? nm(i, j) : e))));
  const lines = []; ents.forEach((r, i) => r.forEach((e, j) => { if (e.length > 14) lines.push(nm(i, j) + ' &= ' + e); }));
  o.tex('\\begin{aligned}' + lines.join(' \\\\ ') + '\\end{aligned}', 'small');
}
function legend(o) { const l = SY.legendTex(); if (l.length) o.h('<div class="note texleg">Short notation: ' + l.map(x => tx(x)).join(', &nbsp;') + '</div>'); }
const vecT = v => '\\begin{bmatrix}' + v.map(x => T(x)).join(' \\\\ ') + '\\end{bmatrix}';
function numEnv(src) { return src && src.trim() ? SY.parseVals(src) : null; }
function tryNum(A, env) { try { return SY.isM(A) ? A.map(r => r.map(x => R.eval(x, env))) : R.eval(A, env); } catch (e) { return { err: e.message }; } }
const missing = (A, env) => { const s = new Set(); (SY.isM(A) ? A.flat() : [A]).forEach(x => x && R.free(x).forEach(n => { if (!env || !(n in env)) s.add(n); })); return [...s]; };
const symNames = list => list.map(n => tx(SY.symTex(n))).join(', ');
const LETTERS_HELP = 'Letters: type names such as <code>q1</code>, <code>theta</code> (or θ), <code>alpha</code>, <code>L1</code>, <code>d2</code>; Greek letters may be typed directly. Put <code>*</code> between factors inside one cell (<code>a1*cos(q1)</code>). Numbers inside sin/cos are degrees (<code>pi</code> = 180° there). Short notation: c<sub>1</sub> = cos θ₁, s<sub>12</sub> = sin(θ₁ + θ₂).';

/* ===================== DH parameters from A (dhA) ===================== */
{
  const c = byId('dhA'); const orig = c.run;
  c.desc += ' <b>Letters work too</b>: write entries such as <code>cos(q1)</code>, <code>-sin(q1)*cos(alpha)</code> or <code>L1*sin(q1)</code> and θ, d, a, α come out as formulas. The second box goes the other way: DH parameters (letters or numbers) → the general A<sub>i</sub>.';
  c.inputs.push({ id: 'p', label: 'Or: DH parameters θ d a α (letters allowed, e.g. "theta d a alpha" or "q2+90 0 L2 -90") → general A_i', type: 'text', def: '' });
  c.presets.push(
    { id: 'symgen', name: 'Letters: the general A_i from θ, d, a, α', vals: { A: '', p: 'theta d a alpha' }, expect: 'A = [cθ −sθcα sθsα a cθ; sθ cθcα −cθsα a sθ; 0 sα cα d; 0 0 0 1]' },
    { id: 'syma', name: 'Letters: A with θ = q₁, α = 90° → read off the DH parameters', vals: { A: 'cos(q1) 0 sin(q1) a1*cos(q1)\nsin(q1) 0 -cos(q1) a1*sin(q1)\n0 1 0 d1\n0 0 0 1', p: '' }, expect: 'θ = q₁, d = d₁, a = a₁, α = 90°' },
    { id: 'symb', name: 'Letters: partial A with a joint offset (θ = q₂ + 90°)', vals: { A: '-sin(q2) ? ? -L2*sin(q2)\ncos(q2) ? ? ?\n0 -1 0 0\n0 0 0 1', p: '' }, expect: 'θ = q₂ + 90°, d = 0, α = −90°, a = L₂' });
  c.run = function (v, o) {
    const src = v.raw('A').trim(), p = v.raw('p').trim();
    let sym = false;
    if (src) {
      const cells = src.split(/\n|;/).map(r => r.trim()).filter(Boolean).map(r => RB.splitTop(r.replace(/,/g, ' ')));
      sym = cells.some(r => r.some(x => x !== '?' && !isNum(x)));
      if (sym) dhASym(cells, o); else orig.call(this, v, o);
    }
    if (p) dhFromParams(p, o);
    generalDH(o, !src || sym);
  };
  function generalDH(o, open) {
    SY.legendStart();
    const A = SY.ev('dh(theta, d, a, alpha)'); SY.legendTex();
    const body = '<div class="texblk">' + UI.tex('A_i = R_{z,\\theta}\\,T_{z,d}\\,T_{x,a}\\,R_{x,\\alpha} = ' + T(A), true) + '</div>' +
      '<div class="texblk small">' + UI.tex('\\begin{aligned}\\theta &= \\operatorname{atan2}(r_{21},\\ r_{11}) \\quad(\\text{or } \\operatorname{atan2}(-r_{12}, r_{22}) \\text{ if } c_\\alpha>0,\\ \\operatorname{atan2}(r_{13}, -r_{23}) \\text{ if } s_\\alpha>0)\\\\ \\alpha &= \\operatorname{atan2}(r_{32},\\ r_{33}) \\quad(\\text{or } \\operatorname{atan2}(r_{13}s_\\theta - r_{23}c_\\theta,\\ r_{22}c_\\theta - r_{12}s_\\theta))\\\\ d &= r_{34}\\\\ a &= r_{14}\\,c_\\theta + r_{24}\\,s_\\theta \\quad(= r_{14}/c_\\theta = r_{24}/s_\\theta)\\\\ r_{31} &= 0 \\text{ always (otherwise it is not a DH matrix)}\\end{aligned}', true) + '</div>' +
      '<div class="note">Short notation c<sub>θ</sub> = cos θ, s<sub>α</sub> = sin α. Read α from row 3 first (r<sub>32</sub>, r<sub>33</sub> contain only α), θ from column 1, d straight from r<sub>34</sub>.</div>';
    o.details('General form of A<sub>i</sub> and the formulas for θ, d, a, α', body, open);
  }
  function dhFromParams(p, o) {
    const fl = RB.splitTop(p.replace(/,/g, ' ')); if (fl.length !== 4) throw new Error('DH parameters: give 4 fields "θ d a α" (use * inside a field, e.g. 2*L)');
    SY.legendStart();
    const th = SY.angle(fl[0]), d = SY.ev(fl[1]), a = SY.ev(fl[2]), al = SY.angle(fl[3]);
    const A = M.dh(th, d, a, al);
    o.title('A<sub>i</sub> from the DH parameters');
    o.tex('\\theta = ' + angT(th) + ',\\quad d = ' + T(d) + ',\\quad a = ' + T(a) + ',\\quad \\alpha = ' + angT(al));
    showMat(o, 'A_i', A);
    legend(o);
  }
  function dhASym(cells, o) {
    if (cells.length < 3) throw new Error('need at least the first 3 rows');
    if (cells.some(r => r.length !== 4)) throw new Error('each row needs 4 entries. Inside one entry, write products with * (a1*cos(q1)), not with a space.');
    SY.legendStart();
    const A = cells.map(r => r.map(x => x === '?' ? null : SY.ev(x)));
    const g = (i, j) => (A[i] && A[i][j]) || null, neg = x => x && R.neg(x);
    const steps = []; const notes = [];
    const tryAng = (S, C, how, kname) => { if (!S || !C) return null; const r = SY.angleOf(S, C); if (!r) return null; return Object.assign(r, { how, kname }); };
    let t = tryAng(g(1, 0), g(0, 0), '\\theta = \\operatorname{atan2}(r_{21}, r_{11})') || tryAng(neg(g(0, 1)), g(1, 1), '\\theta = \\operatorname{atan2}(-r_{12}, r_{22})', 'c_\\alpha') || tryAng(g(0, 2), neg(g(1, 2)), '\\theta = \\operatorname{atan2}(r_{13}, -r_{23})', 's_\\alpha') || tryAng(g(1, 3), g(0, 3), '\\theta = \\operatorname{atan2}(r_{24}, r_{14})', 'a');
    let al = tryAng(g(2, 1), g(2, 2), '\\alpha = \\operatorname{atan2}(r_{32}, r_{33})');
    if (!al && t && g(0, 2) && g(1, 2) && g(0, 1) && g(1, 1)) { const ct = SY.trig('c', t.ang), st = SY.trig('s', t.ang); al = tryAng(R.simplify(R.sub(R.mul(g(0, 2), st), R.mul(g(1, 2), ct))), R.simplify(R.sub(R.mul(g(1, 1), ct), R.mul(g(0, 1), st))), '\\alpha = \\operatorname{atan2}(r_{13}s_\\theta - r_{23}c_\\theta,\\ r_{22}c_\\theta - r_{12}s_\\theta)'); }
    const d = g(2, 3);
    let a = null, aHow = '';
    if (t) { const ct = SY.trig('c', t.ang), st = SY.trig('s', t.ang);
      if (g(0, 3) && g(1, 3)) { a = R.simplify(R.add(R.mul(g(0, 3), ct), R.mul(g(1, 3), st))); aHow = 'a = r_{14}c_\\theta + r_{24}s_\\theta'; }
      else if (g(0, 3) && ct.k) { a = R.simplify(R.div(g(0, 3), ct)); aHow = 'a = r_{14}/c_\\theta'; }
      else if (g(1, 3) && st.k) { a = R.simplify(R.div(g(1, 3), st)); aHow = 'a = r_{24}/s_\\theta'; } }
    const angLine = (nm, r, rS, rC) => { if (!r) return nm + ' = \\text{not determined (need } ' + rS + ',\\ ' + rC + ')'; let s = r.how + ' = ' + angT(r.ang); if (!r.sure) notes.push('Assumed ' + tx(T(r.k) + ' > 0') + ' when reading ' + tx(nm) + (r.kname ? ' (this is ' + tx(r.kname) + ')' : '') + '. If it is negative, add 180°.'); return s; };
    steps.push(angLine('\\theta', t, 'r_{21}', 'r_{11}'));
    steps.push(angLine('\\alpha', al, 'r_{32}', 'r_{33}'));
    steps.push(d ? 'd = r_{34} = ' + T(d) : 'd = r_{34}\\ \\text{is unknown}');
    steps.push(a ? aHow + ' = ' + T(a) : 'a\\ \\text{not determined}');
    o.title('Read the DH parameters off the matrix (letters)');
    o.h('<ol class="steps">' + steps.map(s => '<li>' + tx(s) + '</li>').join('') + '</ol>');
    notes.forEach(n => o.note(n));
    o.answer(tx('\\theta = ' + (t ? angT(t.ang) : '?') + ',\\quad d = ' + (d ? T(d) : '?') + ',\\quad a = ' + (a ? T(a) : '?') + ',\\quad \\alpha = ' + (al ? angT(al.ang) : '?')));
    if (t && al && d && a) {
      const F = M.dh(t.ang, d, a, al.ang);
      const given = A.concat(A.length < 4 ? [[0, 0, 0, 1].map(R.const)] : []);
      o.tex('\\text{given} = ' + bmat(given.map(r => r.map(x => x == null ? '\\color{#ff9f43}{?}' : T(x)))));
      showMat(o, '\\text{full } A', F);
      const bad = []; given.forEach((r, i) => r.forEach((x, j) => { if (x && R.simplify(R.sub(x, F[i][j])).k) bad.push('r_{' + (i + 1) + (j + 1) + '}'); }));
      if (bad.length) o.warn('These given entries do not match a DH matrix with these parameters: ' + tx(bad.join(', ')) + '. Check r₃₁ = 0 and the rotation part.');
      else o.note('Every given entry is reproduced exactly by A(θ, d, a, α).');
    }
    legend(o);
  }
}

/* ===================== DH table → FK, Jacobian (dhfk) ===================== */
function parseRowsRaw(src) {
  const rows = [];
  for (const raw of String(src).split('\n')) {
    const l = raw.replace(/%.*$|#.*$/, '').trim(); if (!l) continue;
    const t = RB.splitTop(l.replace(/,/g, ' '));
    if (t.length !== 5) throw new Error('need 5 fields "type θ d a α" in: ' + l + ' (inside a field write products with *, e.g. a1*2)');
    const type = t[0].toUpperCase(); if (type !== 'R' && type !== 'P') throw new Error('type must be R or P: ' + l);
    rows.push({ type, f: t.slice(1) });
  }
  if (!rows.length) throw new Error('empty DH table');
  return rows;
}
function dhfkSym(rows, o, opt) {
  opt = opt || {}; SY.legendStart();
  const n = rows.length;
  const As = rows.map(r => M.dh(r.th, r.d, r.a, r.al));
  const Ts = [M.eye(4)]; As.forEach(A => Ts.push(M.mul(Ts[Ts.length - 1], A)));
  const Tn = Ts[n];
  o.title('In letters: A<sub>i</sub> = R<sub>z,θ</sub> T<sub>z,d</sub> T<sub>x,a</sub> R<sub>x,α</sub>');
  o.tex(rows.map((r, i) => '\\text{joint ' + (i + 1) + ' (' + r.type + ')}:\\ \\theta_{' + (i + 1) + '}=' + angT(r.th) + ',\\ d=' + T(r.d) + ',\\ a=' + T(r.a) + ',\\ \\alpha=' + angT(r.al)).join(' \\\\ '), 'small');
  As.forEach((A, i) => showMat(o, 'A_{' + (i + 1) + '}', A));
  o.title('Forward kinematics T<sub>' + n + '</sub><sup>0</sup> = A₁ ⋯ A<sub>' + n + '</sub> (simplified)');
  showMat(o, 'T^0_{' + n + '}', Tn);
  const on = [0, 1, 2].map(i => Tn[i][3]);
  o.tex('o_{' + n + '} = ' + vecT(on) + ',\\qquad z_{' + n + '} = ' + vecT([0, 1, 2].map(i => Tn[i][2])));
  if (n > 1) { const sub = new UI.Out(); Ts.slice(1, n).forEach((Tt, i) => showMat(sub, 'T^0_{' + (i + 1) + '}', Tt)); o.details('Partial products T<sub>i</sub><sup>0</sup>', sub.html()); }
  // geometric Jacobian
  const Z = R.const(0); const cols = rows.map((r, i) => {
    const Ti = Ts[i]; const z = [0, 1, 2].map(k => Ti[k][2]), oi = [0, 1, 2].map(k => Ti[k][3]);
    if (r.type === 'R') { const jv = M.flat(M.cross(M.col(z), M.col(on.map((x, k) => R.sub(x, oi[k]))))); return jv.concat(z); }
    return z.concat([Z, Z, Z]);
  });
  const J = [0, 1, 2, 3, 4, 5].map(k => cols.map(cl => R.simplify(cl[k])));
  o.title('Geometric Jacobian for o<sub>' + n + '</sub> (columns: revolute [z<sub>i−1</sub> × (o<sub>n</sub> − o<sub>i−1</sub>); z<sub>i−1</sub>], prismatic [z<sub>i−1</sub>; 0])');
  showMat(o, 'J', J, { ent: 'J' });
  const sub2 = new UI.Out(); rows.forEach((r, i) => { const Ti = Ts[i]; sub2.tex('z_{' + i + '} = ' + vecT([0, 1, 2].map(k => Ti[k][2])) + ',\\quad o_{' + i + '} = ' + vecT([0, 1, 2].map(k => Ti[k][3]))); });
  o.details('z<sub>i−1</sub> and o<sub>i−1</sub> used for each column', sub2.html());
  const Jv = J.slice(0, 3);
  try {
    if (n === 3) o.tex('\\det J_v = ' + T(M.det(Jv)) + '\\quad(\\text{singular where this is } 0)');
    else if (n === 2 && Jv[2].every(x => !x.k)) o.tex('\\det\\begin{bmatrix}J_{11} & J_{12}\\\\ J_{21} & J_{22}\\end{bmatrix} = ' + T(M.det(Jv.slice(0, 2))) + '\\quad(\\text{singular where this is } 0)');
  } catch (e) { /* skip */ }
  if (opt.qd) { const xi = M.flat(M.mul(J, M.col(opt.qd))); o.tex('\\xi = J\\dot q:\\quad v = ' + vecT(xi.slice(0, 3)) + ',\\quad \\omega = ' + vecT(xi.slice(3))); }
  legend(o);
  if (opt.env) {
    const miss = missing(Tn, opt.env).concat(missing(J, opt.env)).filter((x, i, a) => a.indexOf(x) === i);
    if (miss.length) o.note('Give values for ' + symNames(miss) + ' to get numbers as well.');
    else { const Tv = tryNum(Tn, opt.env), Jn = tryNum(J, opt.env); if (!Tv.err) { o.title('At your values'); o.h('<div class="mats">' + UI.matHTML(Tv, 'T<sub>' + n + '</sub><sup>0</sup>', 4) + UI.matHTML(Jn, 'J', 4) + '</div>'); } }
  } else if (missing(Tn, {}).length) o.note('Optional: fill in “Values for letters” to get the numbers too.');
  return { Ts, J };
}
{
  const c = byId('dhfk'); const orig = c.run;
  c.desc += ' <b>Letters work too</b>: put <code>q1</code>, <code>theta2</code>, <code>d3</code>, <code>L1</code> … into any cell to get T and J as general formulas (c₁ = cos θ₁, s₁₂ = sin(θ₁+θ₂)); or keep numbers and pick “also in letters” below.';
  c.inputs.push({ id: 'sym', label: 'Letters (general formulas)', type: 'select', opts: [['auto', 'Only when the table contains letters'], ['var', 'Also in letters: joint variables → θᵢ / dᵢ'], ['lens', 'Also in letters: joint variables and the lengths d, a → letters']], def: 'auto' });
  c.inputs.push({ id: 'vals', label: 'Values for the letters (optional, e.g. "q1 = 30, a1 = 1"): adds the numbers', type: 'text', def: '' });
  c.presets.push(
    { id: 'symrr', name: 'Letters: planar RR arm (θ₁, θ₂, a₁, a₂)', vals: { tab: 'R q1 0 a1 0\nR q2 0 a2 0', qd: '', pt: '', sym: 'auto', vals: '' }, expect: 'T = [c12 −s12 0 a1c1 + a2c12; s12 c12 0 a1s1 + a2s12; …], det = a₁a₂s₂' },
    { id: 'symstan', name: 'Letters: Stanford arm (Week 3 P1) joints θ₁, θ₂, d₃', vals: { tab: 'R q1 0 0 -90\nR q2 d2 0 90\nP 0 d3 0 0', qd: '', pt: '', sym: 'auto', vals: '' }, expect: 'o₃ = (c1 s2 d3 − d2 s1, s1 s2 d3 + d2 c1, c2 d3)' },
    { id: 'symrpp', name: 'Letters: cylindrical RPP (Week 4 P3)', vals: { tab: 'R q1 d1 0 0\nP 0 d2 0 -90\nP 0 d3 0 0', qd: '', pt: '', sym: 'auto', vals: '' }, expect: 'J = [−d₃c₁ 0 −s₁; −d₃s₁ 0 c₁; 0 1 0; 0 0 0; 0 0 0; 1 0 0]' });
  c.run = function (v, o) {
    const rr = parseRowsRaw(v.raw('tab')); const mode = v.raw('sym') || 'auto';
    const has = rr.some(r => r.f.some(x => !isNum(x)));
    const qdRaw = v.raw('qd').trim();
    if (!has) {
      orig.call(this, v, o);
      if (mode === 'auto') return;
      const env = {}; const rows = rr.map((r, i) => {
        const k = i + 1, th = SY.angle(r.f[0]), d = SY.ev(r.f[1]), a = SY.ev(r.f[2]), al = SY.angle(r.f[3]);
        const out = { type: r.type, th, d, a, al };
        if (r.type === 'R') { out.th = R.sym('theta' + k); env['theta' + k] = th; } else { out.d = R.sym('d' + k); env['d' + k] = d; }
        if (mode === 'lens') { if (r.type === 'R' && d.k) { out.d = R.sym('d' + k); env['d' + k] = d; } if (a.k) { out.a = R.sym('a' + k); env['a' + k] = a; } }
        return out; });
      o.h('<hr class="symsep">');
      o.note('Same arm in letters (joint ' + (mode === 'lens' ? 'variables and lengths' : 'variables') + ' replaced by symbols; your numbers are plugged back in at the end).');
      let qd = null; if (qdRaw) { const q = RB.splitTop(qdRaw.replace(/,/g, ' ')); if (q.length === rows.length) qd = rows.map((r, i) => R.sym((r.type === 'R' ? 'thetadot' : 'ddot') + (i + 1))); }
      dhfkSym(rows, o, { env: Object.assign(env, numEnv(v.raw('vals')) || {}), qd });
      return;
    }
    const rows = rr.map(r => ({ type: r.type, th: SY.angle(r.f[0]), d: SY.ev(r.f[1]), a: SY.ev(r.f[2]), al: SY.angle(r.f[3]) }));
    let qd = null; if (qdRaw) { const q = RB.splitTop(qdRaw.replace(/,/g, ' ')); if (q.length !== rows.length) throw new Error('need ' + rows.length + ' joint velocities'); qd = q.map(x => SY.ev(x)); }
    if (v.raw('pt').trim()) o.note('The Jacobian point box is only used with numbers; in letters the Jacobian is for o<sub>n</sub>.');
    dhfkSym(rows, o, { env: numEnv(v.raw('vals')), qd });
  };
}

/* ===================== Compose rotations (compose) ===================== */
{
  const c = byId('compose'); const orig = c.run;
  c.desc += ' <b>Letters work too</b>: <code>Rz theta world</code>, <code>Tx a current</code>, <code>Ry q1+90 current</code> give the product as a formula.';
  c.inputs.push({ id: 'sym', label: 'Letters (general formula)', type: 'select', opts: [['auto', 'Only when an operation has a letter'], ['var', 'Also in letters: every value → a letter (θ₁, θ₂ …, b₁ …)']], def: 'auto' });
  c.inputs.push({ id: 'vals', label: 'Values for the letters (optional, e.g. "theta = 30, a = 2")', type: 'text', def: '' });
  c.presets.push(
    { id: 'symwk2p2', name: 'Letters: Week 2 P2 (φ about world x, ψ about current z, θ about world y)', vals: { ops: 'Rx phi world\nRz psi current\nRy theta world', start: '', pt: '', sym: 'auto', vals: '' }, expect: 'R = R<sub>y,θ</sub> R<sub>x,φ</sub> R<sub>z,ψ</sub>' },
    { id: 'symwk2p4', name: 'Letters: Week 2 P4 (α world x, b world z, φ current y)', vals: { ops: 'Rx alpha world\nTz b world\nRy phi current', start: '', pt: '', sym: 'auto', vals: '' }, expect: 'T = T<sub>z,b</sub> R<sub>x,α</sub> R<sub>y,φ</sub>' });
  const parseLine = l => {
    const toks = l.split(/\s+/); const m = /^(r|rot|t|tr|trans)([xyz])?$/i.exec(toks[0]);
    if (!m) throw new Error('cannot read "' + l + '". Use e.g. "Rx theta current" or "Ty b world"');
    let axis = m[2], rest = toks.slice(1);
    if (!axis) { if (rest[0] && /^[xyz]$/i.test(rest[0])) { axis = rest[0]; rest = rest.slice(1); } else throw new Error('rotations about an arbitrary axis [k] need numbers; use Rx/Ry/Rz with letters'); }
    let ref = 'current'; const last = (rest[rest.length - 1] || '').toLowerCase();
    if (/^(w|world|f|fixed|g|global|base|pre)$/.test(last)) { ref = 'world'; rest = rest.slice(0, -1); }
    else if (/^(c|current|l|local|m|moving|body|new|post)$/.test(last)) rest = rest.slice(0, -1);
    if (!rest.length) throw new Error('missing value in "' + l + '"');
    return { kind: m[1][0].toLowerCase() === 'r' ? 'rot' : 'trans', axis: axis.toLowerCase(), val: rest.join(' '), ref };
  };
  function run(ops, S, o, env, pt) {
    SY.legendStart();
    let H = M.eye(4); const fac = [];
    ops.forEach(op => {
      const E = op.kind === 'rot' ? M.H(M.rot(op.axis, op.v)) : M.H(M.eye(3), ['x', 'y', 'z'].map(a => a === op.axis ? op.v : R.const(0)));
      const sym = (op.kind === 'rot' ? 'R' : 'T') + '_{' + op.axis + ',' + (op.kind === 'rot' ? angT(op.v) : T(op.v)) + '}';
      if (op.ref === 'world') { H = M.mul(E, H); fac.unshift({ E, sym }); } else { H = M.mul(H, E); fac.push({ E, sym }); }
    });
    if (S) { H = M.mul(S, H); fac.unshift({ E: S, sym: 'S' }); }
    const allRot = ops.every(op => op.kind === 'rot');
    const show = A => allRot ? A.slice(0, 3).map(r => r.slice(0, 3)) : A;
    o.title('In letters: world axis → multiply on the left, current axis → on the right');
    o.tex((allRot ? 'R' : 'H') + ' = ' + fac.map(x => x.sym).join('\\,'));
    o.tex(fac.map(x => bmat(show(x.E).map(r => r.map(e => T(e))))).join('\\,'), 'small');
    showMat(o, allRot ? 'R' : 'H', show(H));
    if (pt) { const p = M.flat(M.mul(H, M.col(pt.concat([R.const(1)])))).slice(0, 3); o.tex('p_0 = H\\,p_1 = ' + vecT(p)); }
    legend(o);
    if (env) { const miss = missing(H, env); if (miss.length) o.note('Give values for ' + symNames(miss) + ' to get numbers.'); else o.mat(tryNum(show(H), env), (allRot ? 'R' : 'H') + ' at your values'); }
  }
  c.run = function (v, o) {
    const lines = v.raw('ops').split('\n').map(l => l.replace(/%.*$|#.*$/, '').trim()).filter(Boolean);
    const mode = v.raw('sym') || 'auto';
    let parsed = null, has = false;
    try { parsed = lines.map(parseLine); has = parsed.some(op => !isNum(op.val)); } catch (e) { if (lines.some(l => /\[/.test(l))) parsed = null; else throw e; }
    const st = v.raw('start').trim(); const stSym = st && st.split(/\n|;/).some(r => RB.splitTop(r.replace(/[\[\],]/g, ' ')).some(x => !isNum(x)));
    const ptRaw = v.raw('pt').trim(); const ptSym = ptRaw && RB.splitTop(ptRaw.replace(/[\[\],;]/g, ' ')).some(x => !isNum(x));
    const getS = () => { if (!st) return null; let S = SY.ev('[' + st.replace(/\n/g, ';') + ']'); if (S.length === 3) S = M.H(S); return S; };
    const getPt = () => ptRaw ? RB.splitTop(ptRaw.replace(/[\[\],;]/g, ' ')).map(x => SY.ev(x)) : null;
    if (parsed && (has || stSym || ptSym)) {
      const ops = parsed.map(op => Object.assign(op, { v: op.kind === 'rot' ? SY.angle(op.val) : SY.ev(op.val) }));
      return run(ops, getS(), o, numEnv(v.raw('vals')), getPt());
    }
    orig.call(this, v, o);
    if (mode === 'var' && parsed) {
      const env = {}; let kr = 0, kt = 0;
      const ops = parsed.map(op => { const nm = op.kind === 'rot' ? 'theta' + (++kr) : 'b' + (++kt); env[nm] = op.kind === 'rot' ? SY.angle(op.val) : SY.ev(op.val); return Object.assign(op, { v: R.sym(nm) }); });
      o.h('<hr class="symsep">'); o.note('Same sequence with every value replaced by a letter (rotations θ₁, θ₂ …, translations b₁ …).');
      run(ops, getS(), o, Object.assign(env, numEnv(v.raw('vals')) || {}), ptRaw ? getPt() : null);
    }
  };
}

/* ===================== Control in letters (tf, loop) ===================== */
function symDefs(src) {
  const env = {}, nums = {};
  String(src || '').split(/\n|;|,(?![^(]*\))/).map(l => l.trim()).filter(l => l && !/^[%#]/.test(l)).forEach(l => {
    const m = l.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/); if (!m) throw new Error('expected "name = value" in "' + l + '"');
    if (isNum(m[2])) { nums[m[1]] = RB.num(m[2]); return; }
    env[m[1]] = SY.ev(m[2], env);
  });
  return { env, nums };
}
const TFO = { collect: 's' };
function routhSym(cs) {
  const n = cs.length - 1; if (n < 2) return null;
  const rows = [cs.filter((_, i) => i % 2 === 0), cs.filter((_, i) => i % 2 === 1)];
  const Z = R.const(0);
  while (rows.length < n + 1) {
    const a = rows[rows.length - 2], b = rows[rows.length - 1]; if (!b[0] || !b[0].k) return { rows, stop: true };
    const nr = []; for (let j = 0; j < a.length - 1; j++) nr.push(R.simplify(R.div(R.sub(R.mul(b[0], a[j + 1] || Z), R.mul(a[0], b[j + 1] || Z)), b[0])));
    if (!nr.length) nr.push(Z); rows.push(nr);
  }
  return { rows };
}
function charInfo(o, den, label) {
  const d = R.fromPoly(R.den(den)); const cs = R.coeffs(R.den(den), 's'); const n = cs.length - 1;
  o.tex((label || '\\text{characteristic polynomial}') + ':\\ ' + T(d, TFO) + ' = 0');
  if (n === 1) o.tex('\\text{pole: } s = ' + T(R.simplify(R.neg(R.div(cs[1], cs[0])))));
  if (n === 2) {
    const w2 = R.simplify(R.div(cs[2], cs[0])), z2 = R.simplify(R.div(cs[1], cs[0]));
    o.tex('\\omega_n^2 = ' + T(w2) + ',\\quad 2\\zeta\\omega_n = ' + T(z2) + '\\ \\Rightarrow\\ \\omega_n = ' + T(SY.FN.sqrt(w2)) + ',\\quad \\zeta = ' + T(R.simplify(R.div(cs[1], R.mul(R.const(2), SY.FN.sqrt(R.mul(cs[0], cs[2])))))));
    o.tex('s = -\\zeta\\omega_n \\pm \\omega_n\\sqrt{\\zeta^2-1} = \\frac{-(' + T(cs[1]) + ') \\pm \\sqrt{(' + T(cs[1]) + ')^2 - 4(' + T(cs[0]) + ')(' + T(cs[2]) + ')}}{2(' + T(cs[0]) + ')}', 'small');
  }
  if (n >= 2 && n <= 5) {
    const r = routhSym(cs); if (r) {
      const first = r.rows.map(x => x[0]);
      o.tex('\\text{Routh first column: } ' + first.map((x, i) => 's^{' + (n - i) + '}:\\ ' + T(x)).join(',\\quad ') + (r.stop ? '\\ (\\text{zero pivot: stopped})' : ''), 'small');
      o.note('Stable ⇔ every entry of the first column has the same sign (all > 0 when the leading coefficient is positive).');
    }
  }
}
function essLines(o, E, label) {
  const lim = (X, k) => { const r = R.at0(R.mul(X, R.pow(R.sym('s'), -k)), 's'); return r.inf ? '\\infty' : T(r.val); };
  o.tex('e_{ss} = \\lim_{s\\to0} s\\,E(s):\\quad \\text{step } \\tfrac{1}{s}:\\ ' + lim(E, 0) + ',\\quad \\text{ramp } \\tfrac{1}{s^2}:\\ ' + lim(E, 1) + ',\\quad \\text{parabola } \\tfrac{1}{s^3}:\\ ' + lim(E, 2) + (label ? '\\quad ' + label : ''), 'small');
}
{
  const c = byId('tf'); const orig = c.run;
  c.desc += ' <b>Letters</b>: values you leave out (or that are given as numbers) are kept as letters in a general formula below the numbers, e.g. T(s) = K<sub>p</sub>/(J s² + b s + K<sub>p</sub>).';
  c.inputs.push({ id: 'sym', label: 'Letters (general formula)', type: 'select', opts: [['also', 'Show the letters version below the numbers'], ['auto', 'Only when a value is missing']], def: 'also' });
  c.presets.push({ id: 'symPD', name: 'Letters: PD on J s² + B s (no numbers)', vals: { defs: 'G = 1/(s*(J*s + B))\nC = Kp + Kd*s', expr: 'feedback(C*G, 1)', sym: 'also' }, expect: 'T = (K_d s + K_p)/(J s² + (B + K_d) s + K_p)' });
  c.run = function (v, o) {
    let numErr = null;
    try { orig.call(this, v, o); } catch (e) { numErr = e; }
    const mode = v.raw('sym') || 'also';
    if (!numErr && mode !== 'also') return;
    let D, A;
    try { D = symDefs(v.raw('defs')); A = SY.ev(v.raw('expr'), D.env); } catch (e) { if (numErr) throw numErr; o.note('Letters version not available: ' + UI.esc(e.message)); return; }
    if (SY.isM(A)) throw new Error('the expression is a matrix');
    if (numErr) o.parts = [];
    sectionHead(o, !numErr, D.nums);
    SY.legendStart();
    o.tex('T(s) = ' + T(A, TFO));
    charInfo(o, A);
    const g0 = R.at0(A, 's'); o.tex('\\text{DC gain } T(0) = ' + (g0.inf ? '\\infty' : T(g0.val)));
    essLines(o, R.simplify(R.sub(R.const(1), A)), '(\\text{if } T \\text{ is the closed loop from the reference, } E = 1 - T)');
    legend(o);
    if (numErr) o.note('Numbers were skipped: ' + UI.esc(numErr.message) + '. Give every parameter a value to get poles and the step response.');
  };
}
function sectionHead(o, sep, nums) {
  if (sep) o.h('<hr class="symsep">');
  o.title('In letters (general formula)');
  const ks = Object.keys(nums || {}); if (ks.length) o.note('Kept as letters: ' + ks.map(k => tx(SY.symTex(k)) + ' (= ' + f(nums[k]) + ')').join(', ') + '.');
}
{
  const c = byId('loop'); const orig = c.run;
  c.desc += ' <b>Letters</b>: the same loop is also solved with the parameters as letters (q/q*, q/D, N(s) and e<sub>ss</sub> as formulas). Parameters without a value stay letters.';
  c.inputs.push({ id: 'sym', label: 'Letters (general formula)', type: 'select', opts: [['also', 'Show the letters version below the numbers'], ['auto', 'Only when a value is missing']], def: 'also' });
  c.presets.push({ id: 'symPI', name: 'Letters: PI on 1/(J s² + B s), load torque D (no numbers)', vals: { par: '', C: 'Kp + Ki/s', P: '1/(J*s^2 + B*s)', F: '0', H: '1', dloc: 'in', Dg: '1', r: 'qr', d: 'D', solve: '', sym: 'also' }, expect: 'q/q* = (Kp s + Ki)/(J s³ + B s² + Kp s + Ki); e_ss = 0' });
  c.presets.push({ id: 'sPff', name: 'Letters: P + feed-forward 3s + 0.45 on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5', C: 'Kp', P: '1/(3s + 0.5)', F: '3s + 0.45', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPnf', name: 'Letters: P (no feed-forward) on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5', C: 'Kp', P: '1/(3s + 0.5)', F: '0', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPIff', name: 'Letters: PI + feed-forward 3s + 0.45 on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5, Ki = 5', C: 'Kp + Ki/s', P: '1/(3s + 0.5)', F: '3s + 0.45', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPInf', name: 'Letters: PI (no feed-forward) on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5, Ki = 5', C: 'Kp + Ki/s', P: '1/(3s + 0.5)', F: '0', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPDff', name: 'Letters: PD + feed-forward 3s + 0.45 on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5, Kd = 1', C: 'Kp + Kd s', P: '1/(3s + 0.5)', F: '3s + 0.45', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPDnf', name: 'Letters: PD (no feed-forward) on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5, Kd = 1', C: 'Kp + Kd s', P: '1/(3s + 0.5)', F: '0', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPIDff', name: 'Letters: PID + feed-forward 3s + 0.45 on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5, Ki = 5, Kd = 1', C: 'Kp + Ki/s + Kd s', P: '1/(3s + 0.5)', F: '3s + 0.45', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'sPIDnf', name: 'Letters: PID (no feed-forward) on 1/(3s + 0.5), q* = 2, D = 0.2 (2016 P5 style)', vals: { par: 'Kp = 29.5, Ki = 5, Kd = 1', C: 'Kp + Ki/s + Kd s', P: '1/(3s + 0.5)', F: '0', H: '1', dloc: 'in', Dg: '1', r: '2', d: '0.2', solve: '', sym: 'also' } });
  c.presets.push({ id: 'symFF', name: 'Letters: PD + feed-forward a s + c on 1/(J s + b), load torque D (like Exam 2016 P5)', vals: { par: '', C: 'Kp + Kd*s', P: '1/(J*s + b)', F: 'a*s + c', H: '1', dloc: 'in', Dg: '1', r: 'qr', d: 'D', solve: '', sym: 'also' }, expect: 'q = [((Kd + a)s + Kp + c) q* − D] / ((J + Kd)s + Kp + b)' });
  c.presets.push({ id: 'symFFp', name: 'Letters: perfect feed-forward F = J s² + B s on 1/(J s² + B s) with PD', vals: { par: '', C: 'Kp + Kd*s', P: '1/(J*s^2 + B*s)', F: 'J*s^2 + B*s', H: '1', dloc: 'in', Dg: '1', r: 'qr', d: 'D', solve: '', sym: 'also' }, expect: 'q/q* = 1: q = [(J s² + (B + Kd)s + Kp) q* − D] / (J s² + (B + Kd)s + Kp)' });
  c.run = function (v, o) {
    let numErr = null;
    try { orig.call(this, v, o); } catch (e) { numErr = e; }
    const mode = v.raw('sym') || 'also';
    if (!numErr && mode !== 'also') return;
    let D, sys;
    try {
      D = symDefs(v.raw('par')); const e = D.env, g = (id, d) => SY.ev(v.raw(id).trim() || d, e);
      const C = g('C', '0'), P = g('P', '1'), F = g('F', '0'), H = g('H', '1'), Dg = g('Dg', '1');
      const den = R.add(R.const(1), R.mul(R.mul(C, P), H));
      const Tr = R.simplify(R.div(R.mul(R.add(C, F), P), den));
      const Td = R.simplify(v.raw('dloc') === 'in' ? R.div(R.mul(P, Dg), den) : R.div(R.neg(Dg), den));
      sys = { C, P, F, H, Dg, Tr, Td };
    } catch (e) { if (numErr) throw numErr; o.note('Letters version not available: ' + UI.esc(e.message)); return; }
    if (numErr) o.parts = [];
    sectionHead(o, !numErr, D.nums);
    SY.legendStart();
    { // hand steps as in the exam solution: loop equation → isolate q → E = q^r − q → e_ss
      const dIn = v.raw('dloc') === 'in';
      const isC = (x, c) => R.isConst(R.simplify(x)) === c;
      const p = x => { const t = T(x, TFO); return /[+-]/.test(t.replace(/^-/, '')) ? '\\left(' + t + '\\right)' : t; };
      const Pinv = R.simplify(R.div(R.const(1), sys.P));
      const Hq = isC(sys.H, 1) ? 'q' : p(sys.H) + 'q', DgD = isC(sys.Dg || R.const(1), 1) ? 'D' : p(sys.Dg) + 'D';
      let lhs = isC(sys.C, 0) ? '' : '(q^r - ' + Hq + ')' + p(sys.C);
      if (!isC(sys.F, 0)) lhs += (lhs ? ' + ' : '') + p(sys.F) + 'q^r';
      let eq;
      if (dIn) { lhs += isC(sys.Dg, -1) ? ' + D' : ' - ' + DgD; eq = lhs + ' = ' + (Pinv.d.length ? '\\frac{q}{' + T(sys.P, TFO) + '}' : 'q' + p(Pinv)); }
      else eq = (Pinv.d.length ? '\\frac{q - ' + DgD + '}{' + T(sys.P, TFO) + '}' : '(q - ' + DgD + ')' + p(Pinv)) + ' = ' + lhs;
      const steps = [];
      steps.push('Summing point (input to the plant = what the plant turns into q):' + UI.tex('\\displaystyle ' + eq, true));
      try {
        const one = R.const(1), dd = x => R.fromPoly(R.den(x));
        let Nn = R.simplify(R.mul(R.add(one, R.mul(R.mul(sys.C, sys.P), sys.H)), R.mul(R.mul(dd(sys.C), dd(sys.P)), dd(sys.H))));
        let A = R.simplify(R.mul(sys.Tr, Nn)), B = R.simplify(R.mul(sys.Td, Nn));
        if (Nn.d.length || A.d.length || B.d.length) { Nn = dd(sys.Tr); A = R.simplify(R.mul(sys.Tr, Nn)); B = R.simplify(R.mul(sys.Td, Nn)); }
        if (A.d.length || B.d.length) { Nn = dd(sys.Td); A = R.simplify(R.mul(sys.Tr, Nn)); B = R.simplify(R.mul(sys.Td, Nn)); }
        if (!A.d.length && !B.d.length && !sys.P.n.length && sys.P.k && Math.abs(sys.P.k - 1) > 1e-12) { // keep the plant's own denominator, e.g. (K_d + 3)s + K_p + 0.5 not (K_d/3 + 1)s + …
          const k = R.const(1 / sys.P.k); Nn = R.mul(k, Nn); A = R.mul(k, A); B = R.mul(k, B);
        }
        if (!A.d.length && !B.d.length) {
          const term = (X, name, first) => { const c = R.isConst(X); if (c === 0) return ''; if (c === 1) return (first ? '' : ' + ') + name; if (c === -1) return ' - ' + name;
            if (c != null) return (c < 0 ? ' - ' + T(R.const(-c)) : (first ? '' : ' + ') + T(X)) + '\\,' + name; const t = T(X, TFO);
            if (!first && /^-/.test(t) && !/[+-]/.test(t.slice(1))) return ' - ' + t.slice(1) + '\\,' + name; return (first ? '' : ' + ') + p(X) + '\\,' + name; };
          const qnum = (term(A, 'q^r', true) + term(R.simplify(R.neg(B)), 'D', false)).replace(/^ \+ /, '') || '0';
          const qx = '\\frac{' + qnum + '}{' + T(Nn, TFO) + '}';
          steps.push('Isolate q:' + UI.tex('\\displaystyle q = ' + qx, true));
          const Em = R.simplify(R.sub(Nn, A));
          const enum_ = (term(Em, 'q^r', true) + term(B, 'D', false)).replace(/^ \+ /, '') || '0';
          steps.push('Error:' + UI.tex('\\displaystyle E = q^r - q = q^r - ' + qx + ' = \\frac{' + enum_ + '}{' + T(Nn, TFO) + '}', true));
          const n0 = R.at0(Nn, 's');
          if (!n0.inf && R.isConst(n0.val) !== 0) {
            const a0 = R.at0(R.div(Em, Nn), 's'), b0 = R.at0(R.div(B, Nn), 's'), ea = R.at0(Em, 's'), eb = R.at0(B, 's');
            if (!a0.inf && !b0.inf) {
              const top = (term(ea.val, 'q^r', true) + term(eb.val, 'D', false)).replace(/^ \+ /, '');
              const ess = !top ? '0\\quad \\text{(the } s \\text{ in the numerator of } E \\text{ cancels the step: integral action)}' : '\\frac{' + top + '}{' + T(n0.val) + '}';
              steps.push('Steady state, step inputs q<sup>r</sup>/s and D/s (final-value theorem, s → 0, closed loop stable):' + UI.tex('\\displaystyle E_{ss} = \\lim_{s\\to 0} s\\,E(s) = ' + ess, true));
            }
          }
          o.title('Hand steps (exam layout)'); o.steps(steps);
          o.answer(UI.tex('\\displaystyle q = ' + qx));
        } else { o.title('Hand steps (exam layout)'); o.steps(steps); }
      } catch (e) { o.title('Hand steps (exam layout)'); o.steps(steps); }
    }
    o.tex('\\frac{q}{q^*} = ' + T(sys.Tr, TFO) + ',\\qquad \\frac{q}{-D} = ' + T(sys.Td, TFO));
    charInfo(o, sys.Tr, '\\text{closed-loop characteristic polynomial } N(s)');
    const e1 = R.at0(R.simplify(R.sub(R.const(1), sys.Tr)), 's'), e2 = R.at0(sys.Td, 's');
    const tt = r => r.inf ? '\\infty' : T(r.val);
    o.tex('e = q^* - q = (1 - T_r)\\,q^* + T_d\\,D \\ \\Rightarrow\\ e_{ss} = (1 - T_r(0))\\,q^* + T_d(0)\\,D = ' + tt(e1) + '\\cdot q^* + ' + tt(e2) + '\\cdot D');
    if (!e1.inf && !e2.inf) {
      const rv = v.raw('r').trim() || 'qr', dv = v.raw('d').trim() || 'D';
      try { const q = SY.ev(rv, D.env), dd = SY.ev(dv, D.env); const ess = R.simplify(R.add(R.mul(e1.val, q), R.mul(e2.val, dd))); o.answer(tx('\\displaystyle e_{ss} = ' + T(ess)) + ' <span class="mute">(with q* = ' + UI.esc(rv) + ', D = ' + UI.esc(dv) + ')</span>'); } catch (e) { /* skip */ }
    }
    essLines(o, R.simplify(R.sub(R.const(1), sys.Tr)), '(\\text{reference only})');
    legend(o);
    if (numErr) o.note('Numbers were skipped: ' + UI.esc(numErr.message) + '. Give every parameter a value to get poles, e<sub>ss</sub> and the response.');
  };
}

/* ===================== Jacobian column by column ===================== */
function vecParse(src, env) {
  const t = String(src || '').trim(); if (!t) return null;
  const inner = t.replace(/^\[|\]$/g, '');
  let parts = []; let d = 0, cur = '';
  for (const ch of inner) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if ((ch === ',' || ch === ';') && !d) { parts.push(cur); cur = ''; } else cur += ch; }
  parts.push(cur); parts = parts.map(x => x.trim()).filter(Boolean);
  if (parts.length === 1) parts = RB.splitTop(parts[0]);
  if (parts.length === 1 && env && SY.isM(env[parts[0]])) return M.flat(env[parts[0]]);
  if (parts.length !== 3) throw new Error('a vector needs 3 components (x, y, z): "' + t + '"');
  return parts.map(x => SY.ev(x, env));
}
CALCS.push({
  id: 'jacbuild', topic: 'vel', title: 'Jacobian column by column: J_i from z_{i−1}, o_{i−1} and o_n (numbers or letters), then the full J',
  desc: 'Fill one row per joint: type R (revolute) or P (prismatic), z<sub>i−1</sub> and o<sub>i−1</sub> written in the base frame (e.g. read from T<sub>i−1</sub><sup>0</sup>: z = column 3, o = column 4). Revolute: J<sub>i</sub> = [z<sub>i−1</sub> × (o<sub>n</sub> − o<sub>i−1</sub>); z<sub>i−1</sub>]. Prismatic: J<sub>i</sub> = [z<sub>i−1</sub>; 0] (o is not needed). Each column is shown as soon as its row is filled, so you can do J<sub>1</sub> first and add the rest later; when every row is filled you get the full J. Vectors: <code>0, 0, 1</code> or <code>[0; 0; 1]</code>; letters allowed (<code>-sin(q1), cos(q1), 0</code> or <code>a1*cos(q1), a1*sin(q1), 0</code>). Numbers inside sin/cos are degrees.',
  inputs: [
    { id: 'on', label: 'o_n: the point the Jacobian is for (end effector / tool point), in the base frame', type: 'area', rows: 1, def: '0, 4, 1' },
    { id: 'rows', label: 'Joints (one row each, in order 1, 2, …)', type: 'area', ed: 'rows', sep: '|', cols: [{ h: 'R / P', w: 50, tip: 'R = revolute, P = prismatic' }, { h: 'z_{i−1} (x, y, z)', w: 200, tip: 'joint axis of joint i = z-axis of frame i−1, in base coordinates' }, { h: 'o_{i−1} (x, y, z)', w: 260, tip: 'origin of frame i−1 in base coordinates (not needed for P)' }], newRow: ['R', '', ''], addLabel: 'joint', rows: 4, def: 'R | 0, 0, 1 | 0, 0, 1' },
    { id: 'qd', label: 'Optional joint velocities q̇ (one per joint) → ξ = J q̇', type: 'text', def: '' },
    { id: 'vals', label: 'Optional values for letters (e.g. "q1 = 30, a1 = 2")', type: 'text', def: '' }
  ],
  presets: [
    { id: 'ex1', name: 'Revolute joint about z₀ at o₁ = (0, 0, 1), tip at (0, 4, 1)', vals: { on: '0, 4, 1', rows: 'R | 0, 0, 1 | 0, 0, 1', qd: '', vals: '' }, expect: 'J₁ = [−4, 0, 0, 0, 0, 1]ᵀ' },
    { id: 'rr', name: 'Planar RR in letters (both columns)', vals: { on: 'a1*cos(q1) + a2*cos(q1+q2), a1*sin(q1) + a2*sin(q1+q2), 0', rows: 'R | 0, 0, 1 | 0, 0, 0\nR | 0, 0, 1 | a1*cos(q1), a1*sin(q1), 0', qd: '', vals: '' }, expect: 'J = [−a₁s₁−a₂s₁₂, −a₂s₁₂; a₁c₁+a₂c₁₂, a₂c₁₂; 0 0; 0 0; 0 0; 1 1]' },
    { id: 'rpp', name: 'Cylindrical RPP (Week 4 P3) in letters', vals: { on: '-d3*sin(q1), d3*cos(q1), d1 + d2', rows: 'R | 0, 0, 1 | 0, 0, 0\nP | 0, 0, 1 | 0, 0, d1\nP | -sin(q1), cos(q1), 0 | 0, 0, d1+d2', qd: '', vals: '' }, expect: 'J = [−d₃c₁ 0 −s₁; −d₃s₁ 0 c₁; 0 1 0; 0 0 0; 0 0 0; 1 0 0]' }
  ],
  run(v, o) {
    let env = {}; try { env = numEnv(v.raw('vals')) || {}; } catch (e) { o.warn('Values: ' + UI.esc(e.message)); env = {}; }
    const vals = Object.keys(env).length ? env : null;
    const on = vecParse(v.raw('on'));
    const rows = v.raw('rows').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); while (p.length < 3) p.push(''); return p; });
    if (!rows.length) throw new Error('add at least one joint');
    SY.legendStart();
    const Z = R.const(0); const cols = []; let complete = true;
    const vt = a => vecT(a);
    rows.forEach((r, i) => {
      const k = i + 1, type = (r[0] || 'R').toUpperCase()[0];
      if (type !== 'R' && type !== 'P') throw new Error('row ' + k + ': type must be R or P');
      const z = vecParse(r[1]); const oi = type === 'R' ? vecParse(r[2]) : null;
      o.title('Joint ' + k + ' (' + (type === 'R' ? 'revolute' : 'prismatic') + ')');
      if (!z || (type === 'R' && (!oi || !on))) { o.note('Not filled yet: give z<sub>' + i + '</sub>' + (type === 'R' ? ', o<sub>' + i + '</sub>' + (on ? '' : ' and o<sub>n</sub>') : '') + '.'); complete = false; cols.push(null); return; }
      let col;
      if (type === 'R') {
        const rr = on.map((x, j) => R.simplify(R.sub(x, oi[j])));
        const cr = M.flat(M.cross(M.col(z), M.col(rr)));
        o.tex('o_n - o_{' + i + '} = ' + vt(on) + ' - ' + vt(oi) + ' = ' + vt(rr));
        o.tex('z_{' + i + '} \\times (o_n - o_{' + i + '}) = \\begin{vmatrix} \\hat x & \\hat y & \\hat z \\\\ ' + z.map(x => T(x)).join(' & ') + ' \\\\ ' + rr.map(x => T(x)).join(' & ') + ' \\end{vmatrix} = ' + vt(cr), 'small');
        col = cr.concat(z);
        o.tex('J_{' + k + '} = \\begin{bmatrix} z_{' + i + '} \\times (o_n - o_{' + i + '}) \\\\ z_{' + i + '} \\end{bmatrix} = ' + vt(col));
      } else {
        col = z.concat([Z, Z, Z]);
        o.tex('J_{' + k + '} = \\begin{bmatrix} z_{' + i + '} \\\\ 0 \\end{bmatrix} = ' + vt(col));
      }
      cols.push(col);
      if (vals && !missing(col.map(x => [x]), vals).length) { const nv = tryNum(col.map(x => [x]), vals); if (!nv.err) o.h(UI.matHTML(nv, 'J<sub>' + k + '</sub> at your values', 4)); }
    });
    const done = cols.filter(Boolean);
    if (!done.length) return;
    const J = [0, 1, 2, 3, 4, 5].map(r => cols.map(c => c ? c[r] : null));
    o.title(complete ? 'Full Jacobian J = [J₁ J₂ … J<sub>n</sub>] (rows v<sub>x</sub> v<sub>y</sub> v<sub>z</sub> ω<sub>x</sub> ω<sub>y</sub> ω<sub>z</sub>)' : 'Jacobian so far (? = joint not filled yet)');
    showMat(o, 'J', J, { ent: 'J' });
    if (complete) {
      const n = cols.length;
      try {
        if (n === 6) o.tex('\\det J = ' + T(M.det(J)));
        else if (n === 3) o.tex('\\det J_v = ' + T(M.det(J.slice(0, 3))) + '\\quad(\\text{position singular where this is } 0)');
        else if (n === 2 && J[2].every(x => !x.k)) o.tex('\\det\\begin{bmatrix}J_{11} & J_{12}\\\\ J_{21} & J_{22}\\end{bmatrix} = ' + T(M.det(J.slice(0, 2))));
      } catch (e) { /* skip */ }
      const qdRaw = v.raw('qd').trim();
      if (qdRaw) { const q = RB.splitTop(qdRaw.replace(/[\[\];,]/g, ' ')).map(x => SY.ev(x)); if (q.length !== n) throw new Error('need ' + n + ' joint velocities'); const xi = M.flat(M.mul(J, M.col(q))); o.tex('\\xi = J\\dot q:\\quad v = ' + vt(xi.slice(0, 3)) + ',\\quad \\omega = ' + vt(xi.slice(3))); }
      if (vals) { const miss = missing(J, vals); if (miss.length) o.note('Give values for ' + symNames(miss) + ' to get numbers.'); else { const nv = tryNum(J, vals); if (!nv.err) o.h(UI.matHTML(nv, 'J at your values', 4)); } }
    }
    legend(o);
  }
});

/* ===================== Free symbolic calculator ===================== */
CALCS.push({
  id: 'symcas', topic: 'tools', title: 'Symbolic calculator (letters): rotations, DH, forward kinematics, Jacobians, transfer functions',
  desc: 'One step per line: <code>name = expression</code> (or just an expression). Everything is simplified with sin² + cos² = 1 and the sum-angle rules, and shown as a formula. ' + LETTERS_HELP +
    '<br>Functions: <code>Rx(θ) Ry Rz</code> (3×3), <code>RotX(θ) RotY RotZ</code>, <code>Tx(a) Ty Tz</code>, <code>Trans(x,y,z)</code> (4×4), <code>dh(θ,d,a,α)</code>, <code>H(R,p)</code>, <code>A\'</code> or <code>transpose(A)</code>, <code>inv</code>, <code>det</code>, <code>cross</code>, <code>dot</code>, <code>A(1,4)</code> (entry), <code>diff(f, q1)</code>, <code>jacobian([f1; f2], [q1, q2])</code>, <code>subs(f, q1, 30)</code>, <code>atan2</code>, <code>sqrt</code>; control: <code>feedback(G, H)</code>, <code>series</code>, <code>parallel</code>, <code>lim0(X)</code> (s → 0), <code>num</code>, <code>den</code>. Matrices: <code>[a b; c d]</code>, blocks <code>[R p; 0 0 0 1]</code>.',
  inputs: [
    { id: 'src', label: 'Lines (name = expression)', type: 'area', rows: 7, def: 'T = dh(q1, 0, a1, 0) * dh(q2, 0, a2, 0)\np = [T(1,4); T(2,4)]\nJ = jacobian(p, [q1, q2])\ndet(J)' },
    { id: 'vals', label: 'Optional values for the letters (e.g. "q1 = 30, q2 = 45, a1 = 1, a2 = 1"): numbers are shown next to each result', type: 'text', def: '' }
  ],
  presets: [
    { id: 'rr', name: 'Planar RR arm: T, position, Jacobian, singularity', vals: { src: 'T = dh(q1, 0, a1, 0) * dh(q2, 0, a2, 0)\np = [T(1,4); T(2,4)]\nJ = jacobian(p, [q1, q2])\ndet(J)', vals: '' }, expect: 'det J = a₁a₂s₂ (singular at θ₂ = 0°, 180°)' },
    { id: 'cross', name: 'Cross product with letters: z₁ × (o₂ − o₁)', vals: { src: 'z1 = [0; 0; 1]\no1 = [a1*cos(q1); a1*sin(q1); 0]\no2 = [a1*cos(q1) + a2*cos(q1+q2); a1*sin(q1) + a2*sin(q1+q2); 0]\ncross(z1, o2 - o1)', vals: '' }, expect: '(−a₂s₁₂, a₂c₁₂, 0)' },
    { id: 'rot', name: 'Rotation composition in letters (Week 2 P2)', vals: { src: 'R = Ry(theta) * Rx(phi) * Rz(psi)\nR\' * R', vals: '' } },
    { id: 'invH', name: 'Inverse of a homogeneous transform', vals: { src: 'H = [Rz(q) [a; b; c]; 0 0 0 1]\ninv(H)', vals: '' }, expect: 'H⁻¹ = [Rᵀ −Rᵀp; 0 1]' },
    { id: 'stan', name: 'Stanford arm (first 3 joints): o₃ and J_v', vals: { src: 'T = dh(q1,0,0,-90) * dh(q2,d2,0,90) * dh(0,d3,0,0)\no = [T(1,4); T(2,4); T(3,4)]\nJv = jacobian(o, [q1, q2, d3])\ndet(Jv)', vals: '' } },
    { id: 'pd', name: 'PD control of J s² + B s: closed loop and e_ss', vals: { src: 'G = 1/(s*(J*s + B))\nC = Kp + Kd*s\nT = feedback(C*G, 1)\nE = 1 - T\nstep_error = lim0(E)\nramp_error = lim0(E/s)', vals: '' }, expect: 'ramp e_ss = B/K_p' },
    { id: 'motor', name: 'DC motor θ/V with inductance (letters)', vals: { src: 'G = Km/(s*((L*s + R)*(J*s + B) + Kb*Km))\nT = feedback(Kp*G, 1)\nden(T)', vals: '' } },
    { id: 'lagr', name: 'Kinetic energy of a 2-link arm (velocity of the tip)', vals: { src: 'p = [a1*cos(q1) + a2*cos(q1+q2); a1*sin(q1) + a2*sin(q1+q2)]\nJ = jacobian(p, [q1, q2])\nv = J * [qd1; qd2]\nK = m/2 * (v\' * v)', vals: '' } }
  ],
  run(v, o) {
    const lines = v.raw('src').split('\n').map(l => l.replace(/%.*$|#.*$/, '').trim()).filter(Boolean);
    if (!lines.length) throw new Error('type an expression');
    let vals = null; try { vals = numEnv(v.raw('vals')); } catch (e) { o.warn('Values: ' + UI.esc(e.message)); }
    const env = {}; SY.legendStart();
    lines.forEach((l, k) => {
      const m = /^([A-Za-z_\u0370-\u03ff][A-Za-z0-9_\u0370-\u03ff]*)\s*=(?!=)\s*(.+)$/.exec(l);
      const name = m ? SY.normName(m[1]) : null, src = m ? m[2] : l;
      let val; try { val = SY.ev(src, env); } catch (e) { o.h('<div class="error">⚠ line ' + (k + 1) + ': ' + UI.esc(e.message) + '</div>'); return; }
      if (name) env[name] = val;
      const lab = name ? SY.symTex(name) : '\\text{' + src.replace(/[\\{}$&#^_%~]/g, ch => '\\' + ch).replace(/\\\^/g, '\\textasciicircum{}').replace(/\\~/g, '\\textasciitilde{}') + '}';
      if (SY.isM(val)) showMat(o, lab, val); else o.tex(lab + ' = ' + T(val, TFO));
      if (vals) { const miss = missing(val, vals); if (!miss.length) { const nv = tryNum(val, vals); if (!nv.err) o.h(SY.isM(nv) ? UI.matHTML(nv, (name || 'line ' + (k + 1)) + ' at your values', 4) : '<div class="note">' + (name || 'line ' + (k + 1)) + ' = ' + f(nv, 6) + ' at your values</div>'); } }
    });
    legend(o);
  }
});

/* ===================== Matrix scratchpad with letters ===================== */
/* A line that contains unknown names (q1, a1, theta…) or uses an earlier letters result is evaluated
   symbolically with SY; numeric lines keep the original numeric path. Matlab names are mapped:
   rotx/roty/rotz → 3×3 (Rx), Hrotx… → 4×4, cosd/sind → cos/sin. Numbers inside sin/cos/rotz/dh are degrees. */
{
  const c = byId('matlab'); const orig = c.run;
  c.title = 'Matrix scratchpad (Matlab-like, numbers or letters)';
  c.desc += '<br><b>Letters work too</b>: write <code>cos(q1+q2)</code>, <code>rotz(q1)</code>, <code>dh(q1, 0, a1, 0)*dh(q2, 0, a2, 0)</code>, <code>inv(T)</code>, <code>diff(f, q1)</code>, <code>jacobian(p, [q1, q2])</code>, <code>subs(T, q1, 30)</code>, <code>simplify(…)</code>. Results are simplified (sin² + cos² = 1, c₁c₂ − s₁s₂ = c₁₂) and shown as formulas. In a line with letters, numbers inside sin, cos, rotx/y/z and dh are <b>degrees</b> (<code>pi</code> = 180° there). Fill in the values box to also get numbers.';
  c.inputs.push({ id: 'vals', label: 'Optional values for the letters (e.g. "q1 = 30, q2 = 45, a1 = 1"): numbers are shown under each letters result', type: 'text', def: '' });
  c.presets.push(
    { id: 'symrr', name: 'Letters: planar RR arm, T₂⁰, position, Jacobian, det J', vals: { src: 'T = dh(q1, 0, a1, 0) * dh(q2, 0, a2, 0)\no = p(T)\nJ = jacobian([o(1); o(2)], [q1, q2])\ndet(J)', vals: 'q1 = 30, q2 = 45, a1 = 1, a2 = 1' }, expect: 'T = [c12 −s12 0 a1c1+a2c12; …], det J = a₁a₂s₂' },
    { id: 'symrot', name: 'Letters: rotz(q1)*rotz(q2), inverse of a transform, cos(q1+q2)', vals: { src: 'R12 = rotz(q1)*rotz(q2)\nH = H(rotz(q), [a; b; c])\ninv(H)\ncos(q1)*cos(q2) - sin(q1)*sin(q2)', vals: '' }, expect: 'R12 = Rz(q1+q2); inv(H) = [Rᵀ −Rᵀp; 0 1]; c₁₂' });
  const ID = /[A-Za-z_Ͱ-Ͽ][A-Za-z0-9_Ͱ-Ͽ]*/g;
  const toSym = x => Array.isArray(x) ? x.map(r => r.map(e => R.const(e))) : R.const(x);
  /* Matlab-scratchpad spelling → SY spelling */
  const mapSrc = s => s.replace(/\bHrot([xyz])\s*\(/g, 'HHROTQ$1(').replace(/\brot([xyz])\s*\(/g, 'R$1(').replace(/HHROTQ/g, 'rot').replace(/\b(sin|cos|tan)d\s*\(/g, '$1(').replace(/\batan2d\s*\(/g, 'atan2(');
  c.run = function (v, o) {
    const raw = v.raw('src');
    const lines = []; let buf = '', depth = 0;
    for (const l0 of String(raw).split('\n')) { const l = l0.replace(/%.*$|#.*$/, ''); buf += (buf ? '\n' : '') + l; depth += (l.match(/\[/g) || []).length - (l.match(/\]/g) || []).length; if (depth <= 0) { if (buf.trim()) lines.push(buf.trim()); buf = ''; depth = 0; } }
    if (buf.trim()) lines.push(buf.trim());
    /* decide per line: numeric if it evaluates with numbers only, else letters */
    const nenv = {}, symNames = new Set(); const plan = [];
    for (const l of lines) {
      const quiet = l.endsWith(';'); const line = quiet ? l.slice(0, -1) : l;
      const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)\s*([\s\S]+)$/.exec(line); const name = m ? m[1] : 'ans', ex = m ? m[2] : line;
      const usesSym = (ex.match(ID) || []).some(id => symNames.has(id));
      let sym = usesSym, nerr = null;
      if (!sym) { try { nenv[name] = UI.mexpr(ex, nenv); } catch (e) { if (/unknown name/.test(e.message)) sym = true; else nerr = e.message; } }
      if (sym) { symNames.add(name); delete nenv[name]; }
      plan.push({ name, ex, quiet, sym, nerr, line });
    }
    if (!plan.some(p => p.sym)) return orig.call(this, v, o);
    let vals = null; try { vals = v.raw('vals').trim() ? SY.parseVals(v.raw('vals')) : null; } catch (e) { o.warn('Values: ' + UI.esc(e.message)); }
    const nenv2 = {}, senv = {}; SY.legendStart();
    const newLetters = new Set();
    for (const p of plan) {
      if (!p.sym) {
        try { const val = UI.mexpr(p.ex, nenv2); nenv2[p.name] = val; senv[p.name] = toSym(val); if (p.quiet) continue; if (Array.isArray(val)) o.mat(val, p.name); else o.p('<b>' + p.name + '</b> = ' + f(val, 6)); }
        catch (e) { o.warn('<code>' + UI.esc(p.line) + '</code>: ' + UI.esc(e.message)); }
        continue;
      }
      let val; try { val = SY.ev(mapSrc(p.ex), senv); } catch (e) { o.warn('<code>' + UI.esc(p.line) + '</code>: ' + UI.esc(e.message)); continue; }
      if (val == null) { o.warn('<code>' + UI.esc(p.line) + '</code>: could not evaluate'); continue; }
      senv[p.name] = val; delete nenv2[p.name];
      (p.ex.match(ID) || []).forEach(id => { if (!(id in senv) && !(id in nenv2) && !(id in UI.MF) && !/^(pi|I3|I4|Rx|Ry|Rz|RotX|RotY|RotZ|Tx|Ty|Tz|Trans|jacobian|diff|subs|simplify|expand|feedback|series|parallel|lim0|num|den|atan2|sqrt|sin|cos|tan|sind|cosd|tand|asin|acos|atan|exp|abs|ln|log)$/i.test(id)) newLetters.add(id); });
      if (p.quiet) continue;
      const lab = p.name !== 'ans' || /^ans\s*=/.test(p.line) ? SY.symTex(p.name) : '\\text{' + p.ex.replace(/[\\{}$&#^_%~]/g, ch => '\\' + ch).replace(/\\\^/g, '\\textasciicircum{}').replace(/\\~/g, '\\textasciitilde{}') + '}';
      if (SY.isM(val)) showMat(o, lab, val); else o.tex(lab + ' = ' + T(val));
      if (vals) { const miss = missing(val, vals); if (!miss.length) { const nv = tryNum(val, vals); if (!nv.err) o.h(SY.isM(nv) ? UI.matHTML(nv, p.name + ' at your values', 4) : '<div class="note">' + UI.esc(p.name) + ' = ' + f(nv, 6) + ' at your values</div>'); } else o.note('Give values for ' + symNames2(miss) + ' to get numbers.'); }
    }
    legend(o);
    if (newLetters.size) o.note('Treated as letters (symbols): ' + [...newLetters].map(n => '<code>' + UI.esc(n) + '</code>').join(', ') + '. In letters lines, numbers inside sin, cos, rotx/y/z and dh are degrees.');
  };
  const symNames2 = list => list.map(n => tx(SY.symTex(n))).join(', ');
}

/* ===================== DC motor joint: hand steps in numbers and in letters ===================== */
{
  const c = byId('motor'); const orig = c.run;
  c.desc += ' <b>Hand steps</b>: the loop equation, θ<sub>m</sub> isolated, E(s) and E<sub>ss</sub> are written out twice, once with your numbers and once in letters (L, R, K<sub>m</sub>, K<sub>b</sub>, J, B, n and K<sub>p</sub>, K<sub>d</sub>, K<sub>i</sub>).';
  const pp = x => { const t = T(x, TFO); return /[+-]/.test(t.replace(/^-/, '')) ? '\\left(' + t + '\\right)' : t; };
  const term = (X, name, first) => { const c0 = R.isConst(X); if (c0 === 0) return ''; if (c0 === 1) return (first ? '' : ' + ') + name; if (c0 === -1) return ' - ' + name;
    if (c0 != null) return (c0 < 0 ? ' - ' + T(R.const(-c0)) : (first ? '' : ' + ') + T(X)) + '\\,' + name; const t = T(X, TFO);
    if (!first && /^-/.test(t) && !/[+-]/.test(t.slice(1))) return ' - ' + t.slice(1) + '\\,' + name; return (first ? '' : ' + ') + pp(X) + '\\,' + name; };
  const join = s0 => s0.replace(/^ \+ /, '').replace(/^ - /, '-') || '0';
  function steps(o, title, e, isV, rTex) {
    // e: { C, elec, mech, Km, Kb, rinv } as SY values
    const one = R.const(1), sv = R.sym('s');
    const Cn = R.fromPoly(R.num(e.C)), Cd = R.fromPoly(R.den(e.C));
    const plantDen = isV ? R.mul(sv, R.add(R.mul(e.elec, e.mech), R.mul(e.Kb, e.Km))) : R.mul(sv, e.mech);
    const gainV = isV ? e.Km : one, distN = isV ? R.mul(e.elec, e.rinv) : e.rinv;
    const N = R.simplify(R.add(R.mul(Cd, plantDen), R.mul(Cn, gainV)));
    const A = R.simplify(R.mul(Cn, gainV)), B = R.simplify(R.mul(Cd, distN));
    const tl = '\\tau_l', th = '\\theta_m', ts = '\\theta^*';
    const ri = R.isConst(e.rinv), el = isV ? pp(e.elec) + '\\cdot ' : '';
    const distTex = ri === 1 ? el + tl : (ri != null || !R.simplify(e.rinv).d.length) ? el + T(e.rinv) + '\\cdot ' + tl : '\\frac{' + el + tl + '}{' + T(R.simplify(R.div(one, e.rinv))) + '}';
    const lhs = (isV ? (R.isConst(e.Km) === 1 ? '' : pp(e.Km) + '\\cdot ') : '') + (e.Ctex || pp(e.C)) + '\\,(' + ts + ' - ' + th + ') - ' + distTex;
    const L = [];
    L.push((isV ? 'Motor + controller (V = C(s)(θ* − θ<sub>m</sub>), (Ls + R)I = V − K<sub>b</sub>sθ<sub>m</sub>, (Js² + Bs)θ<sub>m</sub> = K<sub>m</sub>I − τ<sub>l</sub>/r; eliminate I):' : 'Torque control (τ<sub>m</sub> = C(s)(θ* − θ<sub>m</sub>), (Js² + Bs)θ<sub>m</sub> = τ<sub>m</sub> − τ<sub>l</sub>/r):') + UI.tex('\\displaystyle ' + lhs + ' = ' + th + '\\,' + pp(R.simplify(plantDen)), true));
    const bc = R.isConst(B), negB = bc === 0 ? '' : bc != null ? term(R.const(-bc), tl, false) : ' - ' + pp(B) + '\\,' + tl;
    const qx = '\\frac{' + join(term(A, ts, true) + negB) + '}{' + T(N, TFO) + '}';
    L.push('Isolate θ<sub>m</sub>' + (R.isConst(Cd) === 1 ? '' : ' (multiply through by the denominator of C(s))') + ':' + UI.tex('\\displaystyle ' + th + ' = ' + qx, true));
    const Em = R.simplify(R.sub(N, A));
    L.push('Error:' + UI.tex('\\displaystyle E = ' + ts + ' - ' + th + ' = \\frac{' + join(term(Em, ts, true) + term(B, tl, false)) + '}{' + T(N, TFO) + '}', true));
    const n0 = R.at0(N, 's');
    if (!n0.inf && R.isConst(n0.val) !== 0) {
      const ea = R.at0(Em, 's'), eb = R.at0(B, 's');
      const top = join(term(ea.val, ts, true) + term(eb.val, tl, false));
      L.push('Steady state for steps θ*/s and τ<sub>l</sub>/s (final-value theorem, closed loop stable):' + UI.tex('\\displaystyle E_{ss} = \\lim_{s\\to 0} s\\,E(s) = ' + (top === '0' ? '0\\quad \\text{(integral action)}' : '\\frac{' + top + '}{' + T(n0.val) + '}'), true));
    }
    o.title(title); o.steps(L);
    return { N, A, B, Em, n0 };
  }
  c.run = function (v, o) {
    orig.call(this, v, o);
    try {
      const isV = v.raw('u') === 'V';
      const g = v.raw('gear').replace(/\s+/g, ''); const mm = /n=([^,]+)$/.exec(g) || /n=(.+?)(?:,|$)/.exec(g); const nval = mm ? RB.num(mm[1]) : 1;
      const lowR = /^thl=n\*?thm/.test(g) || /^θl=n\*?θm/.test(g); const r = lowR ? 1 / nval : nval;
      const num = k => v.n(k), Lv = num('L'), Jv = num('Jm') + num('Jl') / (r * r), Bv = num('Bm') + num('Bl') / (r * r);
      const C = SY.ev(v.raw('ctrl'), {});
      SY.legendStart();
      const K = x => R.const(x);
      const ct = v.raw('ctrl').trim(), eNum = { Ctex: isNum(ct) ? ct : '\\left(' + ct.replace(/\*/g, '') + '\\right)', C, elec: Lv ? SY.ev(Lv + '*s + ' + num('R'), {}) : K(num('R')), mech: SY.ev(Jv + '*s + ' + Bv, {}), Km: K(num('Km')), Kb: K(num('Kb')), rinv: K(1 / r) };
      o.h('<hr class="symsep">');
      const nr = steps(o, 'Hand steps with your numbers (J = ' + f(Jv, 6) + ', B = ' + f(Bv, 6) + ', 1/r = ' + f(1 / r, 6) + ')', eNum, isV);
      if (!nr.n0.inf && R.isConst(nr.n0.val)) {
        const ea = R.isConst(R.at0(nr.Em, 's').val), eb = R.isConst(R.at0(nr.B, 's').val), n0 = R.isConst(nr.n0.val);
        if (ea != null && eb != null && n0) o.answer('E<sub>ss</sub> = (' + f(ea, 6) + '·' + f(v.n('r')) + ' + ' + f(eb, 6) + '·' + f(v.n('tl')) + ') / ' + f(n0, 6) + ' = ' + f((ea * v.n('r') + eb * v.n('tl')) / n0, 6) + ' rad (motor side)');
      }
      // letters: controller structure from what was typed
      const Ct = RB.parseTF(v.raw('ctrl')); const cn = RB.P.trim(Ct.n), cd = RB.P.trim(Ct.d);
      let Cl, Cname;
      const nz = x => Math.abs(x) > 1e-12;
      if (cd.length === 1) { const a = cn.map(x => x / cd[0]); Cl = a.length === 1 ? 'Kp' : a.length === 2 ? (nz(a[1]) ? 'Kp + Kd*s' : 'Kd*s') : null; }
      else if (cd.length === 2 && !nz(cd[1])) { const a = cn.map(x => x / cd[0]); while (a.length < 3) a.unshift(0); const parts = []; if (nz(a[0])) parts.push('Kd*s'); if (nz(a[1])) parts.push('Kp'); if (nz(a[2])) parts.push('Ki/s'); Cl = parts.join(' + ') || null; }
      const Cs = Cl ? SY.ev(Cl, {}) : R.sym('C');
      const rinv = lowR ? R.sym('n') : R.div(R.const(1), R.sym('n'));
      const eL = { Ctex: Cl ? (/\+/.test(Cl) ? '\\left(' : '') + Cl.replace(/\*/g, '\\,').replace(/K([pdi])/g, 'K_$1') + (/\+/.test(Cl) ? '\\right)' : '') : null, C: Cs, elec: Lv ? SY.ev('L*s + R', {}) : R.sym('R'), mech: SY.ev('J*s + B', {}), Km: R.sym('Km'), Kb: R.sym('Kb'), rinv };
      o.h('<hr class="symsep">');
      steps(o, 'Hand steps in letters (J = J<sub>m</sub> + J<sub>l</sub>/r², B = B<sub>m</sub> + B<sub>l</sub>/r², r = θ<sub>m</sub>/θ<sub>l</sub> = ' + (lowR ? '1/n' : 'n') + (Cl ? ', C(s) = ' + UI.esc(Cl.replace(/\*/g, ' ')) : ', C = your controller') + ')', eL, isV);
      legend(o);
    } catch (e) { o.note('Hand steps not available: ' + UI.esc(e.message)); }
  };
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
