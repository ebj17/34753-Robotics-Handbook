/* atan2 calculator (Scratchpad): θ = atan2(y, x) in degrees and radians, quadrant, the atan(y/x) trap,
   the other branch atan2(−y, −x) and a unit-circle drawing. Depends on RB, UI, VZ, CALCS. */
(function (G) {
'use strict';
const RB = G.RB, UI = G.UI, VZ = G.VZ, CALCS = G.CALCS, f = RB.f;
const COL = VZ.COL, D = Math.PI / 180;
const quad = (x, y) => {
  if (x === 0 && y === 0) return 'origin (undefined)';
  if (y === 0) return x > 0 ? 'on the +x axis' : 'on the −x axis';
  if (x === 0) return y > 0 ? 'on the +y axis' : 'on the −y axis';
  return x > 0 ? (y > 0 ? 'Quadrant I (x &gt; 0, y &gt; 0)' : 'Quadrant IV (x &gt; 0, y &lt; 0)') : (y > 0 ? 'Quadrant II (x &lt; 0, y &gt; 0)' : 'Quadrant III (x &lt; 0, y &lt; 0)');
};
const nz = v => Math.abs(v) < 1e-12 ? 0 : v;
CALCS.push({
  id: 'atan2', topic: 'tools', title: 'atan2(y, x): angle in degrees and radians, quadrant',
  desc: 'Type y and x (expressions allowed: <code>sqrt(3)/2</code>, <code>-0.5</code>, <code>sind(30)</code>, <code>pi</code>). Note the order: <b>y first</b>, as in Matlab and in the course (θ = atan2(sin θ, cos θ)). Gives θ in (−180°, 180°], in 0–360°, in radians, the quadrant, r = √(x² + y²), and the other branch atan2(−y, −x) = θ ± 180° (the second solution when only the ratio is known, e.g. in inverse kinematics).',
  inputs: [
    { id: 'y', label: 'y (the sine side)', type: 'text', def: '1' },
    { id: 'x', label: 'x (the cosine side)', type: 'text', def: '-1' }
  ],
  presets: [
    { id: 'q1', name: 'Quadrant I: atan2(1, √3) = 30°', vals: { y: '1', x: 'sqrt(3)' }, expect: '30°, π/6 = 0.5236 rad' },
    { id: 'q2', name: 'Quadrant II: atan2(1, −1) = 135° (atan gives −45°)', vals: { y: '1', x: '-1' }, expect: '135°, 2.3562 rad' },
    { id: 'q3', name: 'Quadrant III: atan2(−1, −1) = −135°', vals: { y: '-1', x: '-1' }, expect: '−135° (= 225°), −2.3562 rad' },
    { id: 'q4', name: 'Quadrant IV: atan2(−√3, 1) = −60°', vals: { y: '-sqrt(3)', x: '1' }, expect: '−60° (= 300°), −1.0472 rad' },
    { id: 'ik', name: '2-link IK elbow angle: θ₂ = atan2(±√(1 − D²), D) with D = −0.25', vals: { y: 'sqrt(1 - 0.25^2)', x: '-0.25' }, expect: '104.48° (elbow down; −104.48° for the other sign)' },
    { id: 'axis', name: 'On an axis: atan2(0, −2) = 180°', vals: { y: '0', x: '-2' }, expect: '180°, π rad' }
  ],
  run(v, o) {
    const y = nz(v.n('y')), x = nz(v.n('x'));
    if (x === 0 && y === 0) { o.warn('atan2(0, 0) is undefined: the point is at the origin, so any angle fits (a singular configuration in IK).'); return; }
    const th = nz(Math.atan2(y, x)), deg = th / D, deg360 = deg < 0 ? deg + 360 : deg, r = Math.hypot(x, y);
    const other = nz(Math.atan2(-y, -x)) / D;
    o.tex('\\theta = \\operatorname{atan2}(y,\\ x) = \\operatorname{atan2}(' + f(y, 6) + ',\\ ' + f(x, 6) + ') = ' + f(deg, 6) + '^\\circ = ' + f(th, 6) + '\\ \\text{rad}');
    o.kv([
      ['θ in degrees (−180°, 180°]', '<b>' + f(deg, 6) + '°</b>'],
      ['θ in degrees [0°, 360°)', f(deg360, 6) + '°'],
      ['θ in radians', '<b>' + f(th, 6) + ' rad</b> = ' + f(th / Math.PI, 6) + ' π'],
      ['Quadrant', '<b>' + quad(x, y) + '</b>'],
      ['r = √(x² + y²)', f(r, 6)],
      ['cos θ = x/r, sin θ = y/r', f(x / r, 6) + ', ' + f(y / r, 6)],
      ['Other branch atan2(−y, −x) = θ ± 180°', f(other, 6) + '° = ' + f(other * D, 6) + ' rad'],
      ['Mirror atan2(−y, x) = −θ', f(y === 0 ? deg : nz(-deg), 6) + '°']
    ]);
    if (x !== 0) {
      const at = Math.atan(y / x) / D;
      if (Math.abs(at - deg) > 1e-9) o.note('Plain atan(y/x) = ' + f(at, 6) + '° is <b>wrong here</b>: it only returns angles in (−90°, 90°), so for x &lt; 0 you must add ' + (deg > 0 ? '+180°' : '−180°') + '. atan2 uses the signs of y and x separately and picks the right quadrant.');
      else o.note('Here atan(y/x) = ' + f(at, 6) + '° gives the same answer because x &gt; 0. For x &lt; 0 it would be off by 180°.');
    } else o.note('x = 0: atan(y/x) is undefined, but atan2 gives ' + (y > 0 ? '+90°' : '−90°') + '.');
    const F = VZ.fig({ W: 380, H: 340, extra: [[-1.25, -1.25], [1.25, 1.25]] });
    F.circle([0, 0], 1, { color: '#2a3d5c', w: 1, dash: '4 4', nofit: true });
    F.line([-1.2, 0], [1.2, 0], { color: '#2f4d75', w: 1 }); F.line([0, -1.2], [0, 1.2], { color: '#2f4d75', w: 1 });
    F.text([1.15, 0], 'x', { color: COL.x, dx: 4, dy: -6 }); F.text([0, 1.15], 'y', { color: COL.y, dx: 6, dy: 0 });
    [['I', 0.75, 0.75], ['II', -0.75, 0.75], ['III', -0.75, -0.75], ['IV', 0.75, -0.75]].forEach(q => F.text([q[1], q[2]], q[0], { color: '#50637f' }));
    const u = [x / r, y / r];
    F.line([0, 0], [-u[0], -u[1]], { color: '#50637f', w: 1.5, dash: '4 4' }); F.text([-u[0], -u[1]], 'other branch ' + f(other, 2) + '°', { color: COL.mute, dx: 6, dy: 12 });
    F.line([u[0], 0], u, { color: COL.y, w: 1, dash: '3 3' }); F.line([0, u[1]], u, { color: COL.x, w: 1, dash: '3 3' });
    F.arrow([0, 0], u, { color: COL.acc, w: 3 }); F.dot(u, { color: COL.target, r: 5, label: '(' + f(x, 3) + ', ' + f(y, 3) + ')' });
    F.arc([0, 0], 36, 0, th, { label: 'θ = ' + f(deg, 2) + '°', lr: 30 });
    o.h('<div class="viz"><div class="vtitle">Direction of (x, y) on the unit circle</div>' + F.render() + '</div>');
  }
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
