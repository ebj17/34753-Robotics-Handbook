/* Multi-point (via-point) polynomial trajectories. Depends on RB, UI, VZ, CALCS. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, VZ = G.VZ, CALCS = G.CALCS, f = RB.f;
/* row of d^k/dt^k [1 t t² … t^order] */
const dRow = (order, t, k) => { const r = []; for (let p = 0; p <= order; p++) { let c = 1, e = p; for (let i = 0; i < k; i++) { c *= e; e--; } r.push(e < 0 ? 0 : c * Math.pow(t, e)); } return r; };
const DN = ['q', 'q̇', 'q̈', 'q⃛', 'q⁽⁴⁾'];
RB.viaTraj = function (order, pts) {
  const n = pts.length - 1; if (n < 1) throw new Error('need at least 2 points');
  for (let i = 0; i < n; i++) if (!(pts[i + 1].t > pts[i].t)) throw new Error('times must increase (point ' + (i + 2) + ')');
  const w = order + 1, N = w * n, s = (order - 1) / 2; const M = [], b = [], lab = [];
  const put = (seg, row, val, text) => { const r = Array(N).fill(0); row.forEach((x, j) => { r[seg * w + j] = x; }); M.push(r); b.push(val); lab.push(text); };
  const cont = (i, k) => { const r = Array(N).fill(0); dRow(order, pts[i].t, k).forEach((x, j) => { r[(i - 1) * w + j] = x; r[i * w + j] = -x; }); M.push(r); b.push(0); lab.push(DN[k] + ' continuous at P' + (i + 1)); };
  const notes = [];
  for (let i = 0; i < n; i++) { put(i, dRow(order, pts[i].t, 0), pts[i].q, 'segment ' + (i + 1) + ': q(t' + (i + 1) + ') = q' + (i + 1)); put(i, dRow(order, pts[i + 1].t, 0), pts[i + 1].q, 'segment ' + (i + 1) + ': q(t' + (i + 2) + ') = q' + (i + 2)); }
  [0, n].forEach(i => { const seg = i === 0 ? 0 : n - 1; for (let k = 1; k <= s; k++) { let val = pts[i].d[k]; if (val == null) { val = 0; notes.push(DN[k] + ' at P' + (i + 1) + ' not given: taken as 0.'); } put(seg, dRow(order, pts[i].t, k), val, DN[k] + '(t' + (i + 1) + ') = ' + f(val)); } });
  for (let i = 1; i < n; i++) {
    let g = 0;
    for (let k = 1; k <= s; k++) { const val = pts[i].d[k]; if (val != null) { g++; put(i - 1, dRow(order, pts[i].t, k), val, 'segment ' + i + ': ' + DN[k] + '(t' + (i + 1) + ') = ' + f(val)); put(i, dRow(order, pts[i].t, k), val, 'segment ' + (i + 1) + ': ' + DN[k] + '(t' + (i + 1) + ') = ' + f(val)); } else cont(i, k); }
    for (let k = s + 1; k <= s + (s - g); k++) cont(i, k);
  }
  pts.forEach((p, i) => { for (let k = s + 1; k < p.d.length; k++) if (p.d[k] != null) notes.push(DN[k] + ' at P' + (i + 1) + ' is ignored: a ' + (order === 3 ? 'cubic' : 'quintic') + ' can only be given ' + (order === 3 ? 'q and q̇' : 'q, q̇ and q̈') + ' (use quintic).'); });
  const c = RB.solve(M, b);
  const segs = []; for (let i = 0; i < n; i++) segs.push({ t0: pts[i].t, t1: pts[i + 1].t, c: c.slice(i * w, (i + 1) * w) });
  return { segs, M, b, lab, notes: [...new Set(notes)] };
};
const cellNum = x => { const t = String(x == null ? '' : x).trim(); return t === '' || t === '-' || t === '?' ? null : RB.num(t); };

CALCS.push({
  id: 'viatraj', topic: 'traj', title: 'Trajectory through several points (via points): cubic or quintic per segment, with speeds / accelerations at each point',
  desc: 'One row per point, in time order: <code>t | q | q̇ | q̈</code>. Use <b>+ point</b> to add as many as you need. Leave q̇ or q̈ empty where the problem does not give it: at the first and last point an empty value means 0 (start/stop at rest); at a via point it means “smooth”, i.e. the two neighbouring segments must agree there (q̇ and q̈ continuous). Each segment between two consecutive points gets its own polynomial q<sub>i</sub>(t) = c₀ + c₁t + c₂t² + … in absolute time t, and all conditions are solved together.',
  inputs: [
    { id: 'ord', label: 'Polynomial per segment', type: 'select', opts: [['3', 'Cubic (q, q̇ at each point)'], ['5', 'Quintic (q, q̇, q̈ at each point)']], def: '3' },
    { id: 'pts', label: 'Points (empty speed / acceleration = not given)', type: 'area', ed: 'rows', sep: '|', cols: [{ h: 't', w: 70 }, { h: 'q', w: 110 }, { h: 'q̇ (optional)', w: 100 }, { h: 'q̈ (optional)', w: 100 }], newRow: ['', '', '', ''], addLabel: 'point', rows: 5, def: '0 | 0 | 0 | \n1 | 1 | | \n3 | 0 | 0 | ' }
  ],
  presets: [
    { id: 'via3', name: 'Example: rest → via point (smooth) → rest, cubic', vals: { ord: '3', pts: '0 | 0 | 0 | \n1 | 1 | | \n3 | 0 | 0 | ' } },
    { id: 'via5v', name: 'Example: via point with given speed, quintic', vals: { ord: '5', pts: '0 | 0 | 0 | 0\n2 | pi/4 | 0.5 | \n4 | pi/2 | 0 | 0' } },
    { id: 'w25q32', name: 'Check: Exam Winter 2025 Q3.2 as two points (quintic)', vals: { ord: '5', pts: '0 | pi/4 | 0 | 0\n2 | 0 | 1 | 0' }, expect: 'c = (0.7854, 0, 0, −1.982, 1.611, −0.3348)' },
    { id: 'l6j1', name: 'Check: Lecture 6 cubic, joint 1', vals: { ord: '3', pts: '0 | 0.25*pi | 0 | \n1 | 0.33*pi | 3.60 | ' }, expect: 'c = (0.785, 0, −2.842, 3.093)' }
  ],
  run(v, o) {
    const ord = +v.raw('ord') || 3;
    const rows = v.raw('pts').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); while (p.length < 4) p.push(''); return p; });
    const pts = rows.map((p, i) => { const t = cellNum(p[0]), q = cellNum(p[1]); if (t == null || q == null) throw new Error('point ' + (i + 1) + ': t and q are required'); return { t, q, d: [q, cellNum(p[2]), cellNum(p[3])] }; });
    if (pts.length < 2) throw new Error('add at least 2 points');
    const r = RB.viaTraj(ord, pts);
    r.notes.forEach(x => o.note(x));
    const cl = Array.from({ length: ord + 1 }, (_, i) => 'c<sub>' + i + '</sub>');
    o.title('Coefficients of each segment (absolute time t)');
    o.h('<table class="grid"><tr><th>segment</th><th>t</th>' + cl.map(c => '<th>' + c + '</th>').join('') + '</tr>' + r.segs.map((s, i) => '<tr><td>' + (i + 1) + ' (P' + (i + 1) + '→P' + (i + 2) + ')</td><td>' + f(s.t0) + ' … ' + f(s.t1) + '</td>' + s.c.map(c => '<td>' + f(c, 5) + '</td>').join('') + '</tr>').join('') + '</table>');
    r.segs.forEach((s, i) => o.p('q<sub>' + (i + 1) + '</sub>(t) = ' + RB.fpoly(s.c.slice().reverse(), 't', 5) + ' &nbsp; <span class="mute">for ' + f(s.t0) + ' ≤ t ≤ ' + f(s.t1) + '</span>'));
    // values at the points
    const ev = (s, t, k) => { let c = s.c; for (let i = 0; i < k; i++) c = RB.polyder(c); return RB.polyval(c, t); };
    o.title('Check at every point (left / right segment)');
    o.h('<table class="grid"><tr><th>point</th><th>t</th><th>q</th><th>q̇</th><th>q̈</th></tr>' + pts.map((p, i) => {
      const L = r.segs[i - 1], Rr = r.segs[i];
      const cell = k => { const a = L ? ev(L, p.t, k) : null, b = Rr ? ev(Rr, p.t, k) : null; const vals = [a, b].filter(x => x != null); const same = vals.length < 2 || Math.abs(vals[0] - vals[1]) < 1e-7 * Math.max(1, Math.abs(vals[0])); return same ? f(vals[0], 5) : f(a, 5) + ' / ' + f(b, 5); };
      return '<tr><td>P' + (i + 1) + '</td><td>' + f(p.t) + '</td><td>' + cell(0) + '</td><td>' + cell(1) + '</td><td>' + cell(2) + '</td></tr>'; }).join('') + '</table>');
    o.details('All conditions as one linear system M c = b', '<ol class="steps">' + r.lab.map((l, i) => '<li>' + l + ' &nbsp; <span class="mute">(b = ' + f(r.b[i], 5) + ')</span></li>').join('') + '</ol>');
    // plot
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t, NP = 400, ts = [];
    for (let i = 0; i <= NP; i++) ts.push(t0 + (t1 - t0) * i / NP);
    const segAt = t => r.segs.find(s => t <= s.t1 + 1e-12) || r.segs[r.segs.length - 1];
    const Q = k => ts.map(t => [t, ev(segAt(t), t, k)]);
    const dots = k => pts.filter(p => p.d[k] != null).map(p => [p.t, p.d[k]]);
    const marks = pts.slice(1, -1).map((p, i) => [p.t, 'P' + (i + 2)]);
    o.viz((el, ctx) => VZ.scrub(el, ctx.key, { t0, t1, panels: [
      { series: [{ name: 'q(t)', pts: Q(0), dots: dots(0) }], ylabel: 'q', marks },
      { series: [{ name: 'q̇(t)', pts: Q(1), color: '#ff9f43', dots: dots(1) }], ylabel: 'q̇', marks },
      { series: [{ name: 'q̈(t)', pts: Q(2), color: '#3ddc97', dots: ord === 5 ? dots(2) : [] }], ylabel: 'q̈', marks }],
      read: t => { const s = segAt(t); return 'segment ' + (r.segs.indexOf(s) + 1) + ': q = <b>' + f(ev(s, t, 0), 5) + '</b> &nbsp; q̇ = <b>' + f(ev(s, t, 1), 5) + '</b> &nbsp; q̈ = <b>' + f(ev(s, t, 2), 5) + '</b>'; } }));
    o.note('Dots = the values you gave. Vertical marks = via points.' + (ord === 3 && pts.slice(1, -1).some(p => p.d[1] != null) ? ' A cubic cannot make q̈ continuous when you fix q̇ at a via point, so q̈ can jump there.' : ''));
    const mx = k => Math.max(...ts.map(t => Math.abs(ev(segAt(t), t, k))));
    o.kv([['max |q̇|', f(mx(1))], ['max |q̈|', f(mx(2))]]);
  }
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
