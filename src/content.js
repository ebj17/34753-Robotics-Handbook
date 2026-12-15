/* Topic notes and the exam / exercise finder */
(function (G) {
'use strict';
const TOPICS = [
  { id: 'rot', n: 1, title: 'Rotations & homogeneous transforms', short: 'Rotations', lect: 'Lecture 2 · Week 2 exercises', kw: 'rotation matrix homogeneous transformation fixed current axis pre post multiply euler rpy roll pitch yaw axis angle frame observation inverse' },
  { id: 'dh', n: 2, title: 'Denavit–Hartenberg & forward kinematics', short: 'DH & FK', lect: 'Lecture 3 · Week 3 exercises', kw: 'denavit hartenberg dh parameters theta d a alpha link joint forward kinematics stanford puma table' },
  { id: 'ik', n: 3, title: 'Inverse kinematics', short: 'Inverse kinematics', lect: 'Lecture 3 · Week 3 exercises', kw: 'inverse kinematics law of cosines elbow up down atan2 wrist decoupling spherical wrist' },
  { id: 'vel', n: 4, title: 'Velocity kinematics & the Jacobian', short: 'Jacobian', lect: 'Lecture 4 · Week 4 exercises', kw: 'jacobian velocity angular linear skew singularity pseudoinverse statics torque force euler rates rotation sequence omega theta dot angular velocity of a frame' },
  { id: 'traj', n: 5, title: 'Trajectory planning', short: 'Trajectories', lect: 'Lecture 6 (part 1)', kw: 'trajectory cubic quintic polynomial jerk acceleration velocity profile constant jerk path interpolation' },
  { id: 'dyn', n: 6, title: 'Manipulator dynamics (Euler–Lagrange)', short: 'Dynamics', lect: 'Lecture 6 (part 2) · Week 6 exercises', kw: 'dynamics euler lagrange kinetic potential energy inertia matrix christoffel coriolis gravity torque' },
  { id: 'ctrl', n: 7, title: 'Control: transfer functions, PID, DC motor joints', short: 'Control', lect: 'Control lecture · Control exercises (week 7)', kw: 'control transfer function laplace pid proportional integral derivative steady state error final value theorem dc motor gear independent joint poles damping' },
  { id: 'vis', n: 8, title: 'Vision & sensors', short: 'Vision & sensors', lect: 'Sensors lecture · Vision exercises (week 8)', kw: 'camera pinhole projection pixel intrinsic extrinsic stereo depth task frame visual servoing sensor encoder' },
  { id: 'tools', n: 9, title: 'Matrix scratchpad', short: 'Scratchpad', lect: 'Free-form Matlab-like calculator', kw: 'matrix matlab scratchpad calculator inverse multiply' }
];

const NOTES = {};
NOTES.rot = `
<div class="cols">
<div>
<h3>Elementary rotations</h3>
<p>R<sub>x,θ</sub> = [1 0 0; 0 c −s; 0 s c], R<sub>y,θ</sub> = [c 0 s; 0 1 0; −s 0 c], R<sub>z,θ</sub> = [c −s 0; s c 0; 0 0 1].</p>
<p>Properties: Rᵀ = R⁻¹, det R = +1, columns = axes of the rotated frame written in the old frame.</p>
<h3>Composition rule (the most tested idea)</h3>
<ul>
<li><b>About the current/local/moving axis</b> → <b>post-multiply</b>: R = R<sub>old</sub> · R<sub>new</sub>.</li>
<li><b>About the world/fixed/global axis</b> → <b>pre-multiply</b>: R = R<sub>new</sub> · R<sub>old</sub>.</li>
<li>Translations obey the same rule (T<sub>x,a</sub> along the current x vs the world x).</li>
</ul>
<div class="trap">A sequence of only-world operations gives the product in <i>reverse</i> order: R = R₃R₂R₁. Only-current operations give R = R₁R₂R₃.</div>
</div>
<div>
<h3>Homogeneous transforms</h3>
<p>H = [R o; 0 1]. p<sub>0</sub> = H<sub>1</sub><sup>0</sup> p<sub>1</sub>. Inverse: H⁻¹ = [Rᵀ −Rᵀo; 0 1]. Chain: H<sub>2</sub><sup>0</sup> = H<sub>1</sub><sup>0</sup>H<sub>2</sub><sup>1</sup>.</p>
<p>Free vectors (velocities, forces) only rotate: v<sub>0</sub> = R<sub>1</sub><sup>0</sup> v<sub>1</sub> (no translation).</p>
<h3>Reading a frame from a figure</h3>
<p>Column j of R<sub>i</sub><sup>i−1</sup> = unit vector of axis j of frame i expressed in frame i−1 (e.g. “x₁ = −z₀” gives column 1 = (0, 0, −1)). Column 4 = origin of frame i measured in frame i−1.</p>
<h3>Parametrisations</h3>
<ul>
<li>Euler ZYZ: R = R<sub>z,φ</sub>R<sub>y,θ</sub>R<sub>z,ψ</sub>; singular at θ = 0, π.</li>
<li>Roll-pitch-yaw: R = R<sub>z,φ</sub>R<sub>y,θ</sub>R<sub>x,ψ</sub> (= fixed-axis x→y→z); θ = atan2(−r₃₁, ±√(r₁₁² + r₂₁²)); singular at θ = ±90°.</li>
<li>Axis-angle: R<sub>k,θ</sub> = I + sin θ S(k) + (1 − cos θ) S(k)².</li>
</ul>
<div class="callout">Angular velocity of a rotation sequence (ω as a function of θ̇₁, θ̇₂, θ̇₃): <a href="#c/angvel">rotation-sequence ω calculator</a>.</div>
</div>
</div>`;
NOTES.dh = `
<div class="cols">
<div>
<h3>DH frame rules (original/standard convention, Spong)</h3>
<ol>
<li>z<sub>i−1</sub> lies along the axis of joint i (rotation axis or sliding direction).</li>
<li>x<sub>i</sub> is the common normal from z<sub>i−1</sub> to z<sub>i</sub> (x<sub>i</sub> ⟂ z<sub>i−1</sub> and intersects it). If the z-axes intersect, x<sub>i</sub> ⟂ both; if parallel, any common normal.</li>
<li>y<sub>i</sub> completes a right-handed frame. Frame n (tool): z<sub>n</sub> = approach, y<sub>n</sub> = sliding (gripper) direction.</li>
</ol>
<h3>The four parameters (A<sub>i</sub> = R<sub>z,θ</sub>T<sub>z,d</sub>T<sub>x,a</sub>R<sub>x,α</sub>)</h3>
<ul>
<li>θ<sub>i</sub>: angle from x<sub>i−1</sub> to x<sub>i</sub> about z<sub>i−1</sub> (variable for revolute).</li>
<li>d<sub>i</sub>: distance from o<sub>i−1</sub> to the x<sub>i</sub> intersection along z<sub>i−1</sub> (variable for prismatic).</li>
<li>a<sub>i</sub>: distance from z<sub>i−1</sub> to o<sub>i</sub> along x<sub>i</sub> (link length).</li>
<li>α<sub>i</sub>: angle from z<sub>i−1</sub> to z<sub>i</sub> about x<sub>i</sub> (link twist).</li>
</ul>
</div>
<div>
<h3>A<sub>i</sub> matrix</h3>
<p>A = [cθ −sθcα sθsα a cθ; sθ cθcα −cθsα a sθ; 0 sα cα d; 0 0 0 1].</p>
<p>Recovering parameters: d = r₃₄, θ = atan2(r₂₁, r₁₁), α = atan2(r₃₂, r₃₃), a = r₁₄cθ + r₂₄sθ. A valid DH matrix always has r₃₁ = 0.</p>
<h3>Numbering (exam MCQ on joints and links)</h3>
<ul>
<li>n joints connect links 0…n; link 0 is the base. Joint i connects link i−1 to link i and moves link i.</li>
<li>Frame i is attached to link i; joint i acts about/along z<sub>i−1</sub>.</li>
<li>Count revolute vs prismatic joints separately; a gripper opening is not usually a DH joint.</li>
</ul>
<div class="trap">Watch the sign of θ in the drawn configuration: θ is measured from x<sub>i−1</sub> to x<sub>i</sub> using the right-hand rule about z<sub>i−1</sub>.</div>
</div>
</div>`;
NOTES.ik = `
<div class="callout"><b>Any arm, any joint order:</b> the <a href="#c/chain">serial-chain builder</a> takes a DH table with any mix of revolute and prismatic joints, and solves the inverse kinematics numerically (all branches, with constraints like d2 &gt; 0). Use the closed-form calculators below when you need to show the derivation.</div>
<div class="cols">
<div>
<h3>Planar 2R arm</h3>
<p>x = a₁c₁ + a₂c₁₂, y = a₁s₁ + a₂s₁₂.</p>
<p>c₂ = (x² + y² − a₁² − a₂²)/(2a₁a₂), θ₂ = atan2(±√(1 − c₂²), c₂).</p>
<p>θ₁ = atan2(y, x) − atan2(a₂s₂, a₁ + a₂c₂).</p>
<p>Two solutions (elbow up/down); the course solutions call θ₂ &gt; 0 “elbow down”. Unreachable if |c₂| &gt; 1.</p>
<h3>R + P arm (re-exam form)</h3>
<p>o = (d s₁ + a c₁, −d c₁ + a s₁) ⇒ d² = x² + y² − a², θ₁ = atan2(y, x) − atan2(−d, a).</p>
</div>
<div>
<h3>Kinematic decoupling (6-DoF with spherical wrist)</h3>
<ol>
<li>Wrist centre: o<sub>c</sub> = o − d₆ R k = (o<sub>x</sub> − d₆r₁₃, o<sub>y</sub> − d₆r₂₃, o<sub>z</sub> − d₆r₃₃).</li>
<li>Solve θ₁, θ₂, θ₃ for the position o<sub>c</sub> (inverse position).</li>
<li>R₆³ = (R₃⁰)ᵀR, read θ₄, θ₅, θ₆ as ZYZ Euler angles (inverse orientation).</li>
</ol>
<h3>Tips</h3>
<ul><li>Always use atan2, never atan or acos alone (quadrant).</li><li>Check a solution by plugging it back into the forward kinematics.</li><li>Expect several solutions; the figure or the sign constraints (d &gt; 0, elbow down) pick one.</li></ul>
</div>
</div>`;
NOTES.vel = `
<div class="cols">
<div>
<h3>Skew-symmetric matrices</h3>
<p>S(ω) = [0 −ω<sub>z</sub> ω<sub>y</sub>; ω<sub>z</sub> 0 −ω<sub>x</sub>; −ω<sub>y</sub> ω<sub>x</sub> 0], S(ω)r = ω × r, Ṙ = S(ω)R, S + Sᵀ = 0, R S(a) Rᵀ = S(Ra).</p>
<h3>Angular velocities add (in a common frame)</h3>
<p>ω<sub>0,n</sub><sup>0</sup> = ω<sub>0,1</sub><sup>0</sup> + R₁⁰ω<sub>1,2</sub><sup>1</sup> + … + R<sub>n−1</sub><sup>0</sup>ω<sub>n−1,n</sub><sup>n−1</sup>.</p>
<p>For a rotation sequence (Euler angles, RPY, exam “find ω as a function of θ̇₁, θ̇₂, θ̇₃”): write R = A·R<sub>a,θ</sub>·B; then θ̇ contributes θ̇·(column a of A), A = every factor to its left. Current-axis rotation → the matching column of the rotation built so far (x, y or z, not always z); world-axis rotation → the fixed axis.</p>
<div class="callout"><a href="#c/angvel">Angular velocity from a rotation sequence</a>: R step by step, each term θ̇<sub>i</sub>u<sub>i</sub>, ω in letters or numbers.</div>
<h3>Geometric Jacobian</h3>
<p>ξ = [v; ω] = J(q) q̇, J = [J₁ … J<sub>n</sub>]</p>
<ul><li>Revolute i: J<sub>i</sub> = [z<sub>i−1</sub> × (o<sub>n</sub> − o<sub>i−1</sub>); z<sub>i−1</sub>]</li><li>Prismatic i: J<sub>i</sub> = [z<sub>i−1</sub>; 0]</li></ul>
<p>z<sub>i−1</sub> = 3rd column, o<sub>i−1</sub> = 4th column of T<sub>i−1</sub><sup>0</sup>. For another point (e.g. a centre of mass) replace o<sub>n</sub> by that point and ignore joints after it.</p>
</div>
<div>
<h3>Singularities</h3>
<p>Configurations where rank J drops (det J = 0 for square J): lost directions of motion, unbounded joint speeds nearby. Planar 2R: s₂ = 0 (arm stretched or folded).</p>
<h3>Inverse velocity</h3>
<p>q̇ = J⁻¹ξ (square), q̇ = Jᵀ(JJᵀ)⁻¹ξ (redundant, minimum-norm), q̇ = (JᵀJ)⁻¹Jᵀξ (more task rows than joints, least squares).</p>
<h3>Statics</h3>
<p>τ = Jᵀ(q) F with F = [force; moment] at the end effector (work-conjugate to ξ).</p>
<h3>Units in exam Jacobians</h3>
<p>Revolute columns: m/rad (linear rows), − (angular rows). Prismatic columns: − (linear rows), rad/m (angular rows, all zero).</p>
</div>
</div>`;
NOTES.traj = `
<div class="cols">
<div>
<h3>Path vs trajectory</h3>
<p>Path = geometry only; trajectory = path + timing q(t), q̇(t), q̈(t). Avoid jumps in velocity (infinite acceleration) and in acceleration (infinite jerk).</p>
<h3>Cubic</h3>
<p>q = c₀ + c₁t + c₂t² + c₃t³ matches q and q̇ at both ends (4 conditions). With t<sub>A</sub> = 0, t<sub>B</sub> = T: c₀ = q<sub>A</sub>, c₁ = v<sub>A</sub>, c₂ = [3(q<sub>B</sub> − q<sub>A</sub>) − (2v<sub>A</sub> + v<sub>B</sub>)T]/T², c₃ = [2(q<sub>A</sub> − q<sub>B</sub>) + (v<sub>A</sub> + v<sub>B</sub>)T]/T³. Acceleration jumps at the ends.</p>
<h3>Quintic</h3>
<p>Adds q̈ at both ends (6 conditions); solve the 6×6 system M c = b (rows: q, q̇, q̈ at t<sub>A</sub> and t<sub>B</sub>). Exam MCQs give the options for c₀…c₅: c₀, c₁, c₂ follow directly from the start state (c₂ = a<sub>A</sub>/2).</p>
</div>
<div>
<h3>Piecewise jerk / acceleration profiles (old exam P3)</h3>
<ul>
<li>Integrate segment by segment, carrying s, v, a as initial conditions of the next segment.</li>
<li>Maximum speed occurs where a = 0 (end of the acceleration phase).</li>
<li>Symmetric profiles: the second half mirrors the first, so s(total) = 2·s(half).</li>
<li>Constant jerk J with phases t₁, t₁, cruise: v<sub>max</sub> = J t₁², distance covered in the first 2t₁ = J t₁³.</li>
<li>Sine acceleration a<sub>max</sub> sin(2πt/t<sub>a</sub>): s(t<sub>a</sub>) = a<sub>max</sub>t<sub>a</sub>²/(2π), v<sub>max</sub> = a<sub>max</sub>t<sub>a</sub>/π, j<sub>max</sub> = 2πa<sub>max</sub>/t<sub>a</sub>.</li>
</ul>
<h3>Joint space vs Cartesian space</h3>
<p>Interpolate each joint independently (lecture example: the soccer catcher uses q̇(t<sub>B</sub>) = J⁺v<sub>ball</sub> as the end condition).</p>
</div>
</div>`;
NOTES.dyn = `
<div class="cols">
<div>
<h3>Euler–Lagrange</h3>
<p>L = K − P, d/dt(∂L/∂q̇<sub>k</sub>) − ∂L/∂q<sub>k</sub> = τ<sub>k</sub> ⇒ D(q)q̈ + C(q, q̇)q̇ + g(q) = τ.</p>
<h3>Kinetic energy</h3>
<p>K = ½ q̇ᵀD(q)q̇, D = Σ [m<sub>i</sub>J<sub>v,ci</sub>ᵀJ<sub>v,ci</sub> + J<sub>ω,i</sub>ᵀR<sub>i</sub>I<sub>i</sub>R<sub>i</sub>ᵀJ<sub>ω,i</sub>] using the Jacobians of the centres of mass.</p>
<h3>Potential energy</h3>
<p>P = −Σ m<sub>i</sub> gᵀr<sub>ci</sub> (g is the gravity vector, e.g. (0, −9.81, 0)); g<sub>k</sub>(q) = ∂P/∂q<sub>k</sub>.</p>
<h3>Christoffel symbols</h3>
<p>c<sub>ijk</sub> = ½(∂d<sub>kj</sub>/∂q<sub>i</sub> + ∂d<sub>ki</sub>/∂q<sub>j</sub> − ∂d<sub>ij</sub>/∂q<sub>k</sub>); equation k: Σ d<sub>kj</sub>q̈<sub>j</sub> + Σ c<sub>ijk</sub>q̇<sub>i</sub>q̇<sub>j</sub> + g<sub>k</sub> = τ<sub>k</sub>.</p>
</div>
<div>
<h3>Planar 2R closed form</h3>
<p>a = I₁ + I₂ + m₁l<sub>c1</sub>² + m₂(l₁² + l<sub>c2</sub>²), b = m₂l₁l<sub>c2</sub>, d = I₂ + m₂l<sub>c2</sub>²</p>
<p>D = [a + 2b c₂, d + b c₂; d + b c₂, d]; c₁₂₁ = c₂₁₁ = c₂₂₁ = −b s₂, c₁₁₂ = b s₂.</p>
<p>g = [(m₁l<sub>c1</sub> + m₂l₁)g c₁ + m₂l<sub>c2</sub>g c₁₂; m₂l<sub>c2</sub>g c₁₂].</p>
<h3>Inertia of a box</h3>
<p>a × b × c: I<sub>xx</sub> = m(b² + c²)/12, I<sub>yy</sub> = m(a² + c²)/12, I<sub>zz</sub> = m(a² + b²)/12. In the base frame: ℐ = R I Rᵀ.</p>
<h3>Motors and gears</h3>
<p>A motor with inertia J<sub>m</sub> behind a gear r (θ<sub>m</sub> = rq) adds J<sub>m</sub>r² to the diagonal of D: large r makes D nearly diagonal, which is why independent joint control works.</p>
</div>
</div>`;
NOTES.ctrl = `
<div class="cols">
<div>
<h3>Transfer functions</h3>
<p>Laplace with zero initial conditions: ẋ → sX, ẍ → s²X. Poles = roots of the denominator; stable if all have negative real part.</p>
<ul><li>Rotor: Jω̇ + bω = τ ⇒ ω/τ = 1/(Js + b), pole −b/J.</li><li>RLC: LCV̈ + RCV̇ + V = V<sub>in</sub> ⇒ ω<sub>n</sub> = 1/√(LC), ζ = (R/2)√(C/L).</li></ul>
<h3>Block algebra</h3>
<p>Series: G₁G₂. Parallel: G₁ + G₂. Negative feedback: G/(1 + GH). Disturbance at the plant input: y/d = P/(1 + CP).</p>
<h3>Controllers</h3>
<p>P: K<sub>p</sub>; PI: K<sub>p</sub> + K<sub>i</sub>/s (removes step steady-state error, adds a pole at 0); PD: K<sub>p</sub> + K<sub>d</sub>s (adds damping); PID: K<sub>p</sub> + K<sub>i</sub>/s + K<sub>d</sub>s.</p>
<h3>Steady-state error</h3>
<p>Final-value theorem: e<sub>ss</sub> = lim<sub>s→0</sub> s E(s) (only for stable loops). Step input A/s ⇒ e<sub>ss</sub> = A·(1 − T(0)) + D·T<sub>d</sub>(0). An integrator <i>in the controller</i> (before the disturbance) removes the error from a constant disturbance.</p>
</div>
<div>
<h3>DC motor joint (independent joint control)</h3>
<p>L i̇ + R i = V − K<sub>b</sub>θ̇<sub>m</sub>, J<sub>m</sub>θ̈<sub>m</sub> + B<sub>m</sub>θ̇<sub>m</sub> = K<sub>m</sub>i − τ<sub>l</sub>/r.</p>
<p>θ<sub>m</sub>/V = K<sub>m</sub> / (s[(Ls + R)(Js + B) + K<sub>b</sub>K<sub>m</sub>]) — 3 poles (one at 0). With L/R ≈ 0: θ<sub>m</sub>/V = (K<sub>m</sub>/R)/(s(Js + B + K<sub>b</sub>K<sub>m</sub>/R)).</p>
<p>Load through gear r = θ<sub>m</sub>/θ<sub>l</sub>: J<sub>eff</sub> = J<sub>m</sub> + J<sub>l</sub>/r², disturbance reflected as τ<sub>l</sub>/r.</p>
<p>P position control with voltage output: e<sub>ss</sub> = τ<sub>l</sub>R/(r K<sub>m</sub>K<sub>P</sub>).</p>
<h3>Response measures</h3>
<p>Overshoot (% above final value), rise time 10→90 %, settling time (within 2 %), steady-state error. Second order: M<sub>p</sub> = e<sup>−ζπ/√(1−ζ²)</sup>, t<sub>s</sub> ≈ 4/(ζω<sub>n</sub>). Saturation slows the rise; feed-forward helps tracking time-varying references.</p>
<div class="trap">Exam problems rename symbols on purpose (D<sub>m</sub> for B<sub>m</sub>, n for r). Check units: K<sub>b</sub> in Vs/rad, K<sub>m</sub> in Nm/A, and which way the gear ratio is defined.</div>
</div>
</div>`;
NOTES.vis = `
<div class="cols">
<div>
<h3>Pinhole camera</h3>
<p>Image plane (mm): u = λx/z, v = λy/z with (x, y, z) in the camera frame.</p>
<p>Pixels (course convention): −u/s<sub>x</sub> = r − o<sub>r</sub>, −v/s<sub>y</sub> = c − o<sub>c</sub>, i.e. r = o<sub>r</sub> − α<sub>x</sub>u, c = o<sub>c</sub> − α<sub>y</sub>v with α = 1/s (pix/mm). Pixels may be non-square (α<sub>x</sub> ≠ α<sub>y</sub>).</p>
<p>OpenCV-style (older exams): u<sub>pix</sub> = o + f·x/z with f in pixels (= λα). Some solutions accept both signs.</p>
<h3>Measuring with one camera</h3>
<p>Δ<sub>mm</sub> = √((Δr/α<sub>x</sub>)² + (Δc/α<sub>y</sub>)²). Real size / depth = Δ<sub>mm</sub>/λ. Depth is needed to compare sizes (two people of different height cannot be compared without z).</p>
<h3>Stereo</h3>
<p>Parallel cameras, baseline B: z = λB/(u₁ − u₂) (disparity).</p>
</div>
<div>
<h3>Intrinsic vs extrinsic</h3>
<p>Intrinsic: λ, s<sub>x</sub>, s<sub>y</sub>, o<sub>r</sub>, o<sub>c</sub>. Extrinsic: camera pose T<sub>c</sub><sup>b</sup>. World point → camera: P<sub>c</sub> = (T<sub>c</sub><sup>b</sup>)⁻¹P<sub>b</sub>; camera → world: P<sub>b</sub> = T<sub>c</sub><sup>b</sup>P<sub>c</sub>. A downward camera often has R = diag(1, −1, −1).</p>
<h3>Task frames from taught points</h3>
<p>x = unit(Px − P0), y = unit(Py − P0), z = x × y; or with a general in-plane point: z = unit(x × (P2 − P0)), y = z × x.</p>
<h3>Sensors (lecture overview)</h3>
<ul><li>Sensor = transducer from an environmental quantity to a measurement; combine several (sensor fusion) because real sensors are noisy, can fail and see only part of the world.</li><li>Pre-processing: filtering, edge detection, thresholding/segmentation from the grey-level histogram.</li><li>Visual servoing: eye-in-hand vs eye-to-hand cameras; position-based (PBVS, estimate the pose) vs image-based (IBVS, control directly on image features).</li></ul>
</div>
</div>`;
NOTES.tools = `<p>Use the scratchpad for anything that does not fit a dedicated calculator: chains of transforms, inverses, checking an exam option, or a Jacobian you derived by hand.</p>`;

/* Exam & exercise finder. status: ok = matches published solution; opt = matches one MCQ option (no key); part = partly checkable; fig = needs figure (no preset); concept = theory question */
const FINDER = [
  { src: 'Week 2 exercises', items: [
    ['P1', 'Rotation 30° z, 60° x, 90° y (world axes)', 'compose', 'wk2p1', 'ok'],
    ['P2', 'φ about world x, ψ about current z, θ about world y', 'compose', 'wk2p2', 'part'],
    ['P3', 'Another sequence giving the same R (θ about y, φ about current x, ψ about current z)', 'compose', 'wk2p2', 'concept'],
    ['P4', 'Homogeneous H: α world x, b world z, φ current y', 'compose', 'wk2p4', 'part'],
    ['P5', 'Frames by observation with a, b, c, d, e → A₀₅', 'frames', 'wk2p5', 'ok'],
    ['P6', 'Frames by observation with a 30-40-50 triangle → A₀₄', 'frames', 'wk2p6', 'ok']] },
  { src: 'Week 3 exercises', items: [
    ['P1 Q1–Q2', 'Stanford arm DH table and forward kinematics', 'dhfk', 'wk3p1', 'ok'],
    ['P1 Q3', 'Yaw-pitch-roll angles of the end-effector', 'euler', 'wk2p1R', 'part'],
    ['P2 Q1', 'Planar 2-link forward kinematics', 'dhfk', 'wk3p2', 'ok'],
    ['P2 Q2', 'Planar 2-link inverse kinematics (law of cosines)', 'ik2r', 'wk3p2ik', 'ok'],
    ['P2 Q2', 'Same, typing the end-effector formula (4th column of T₂⁰)', 'ikf', 'wk3p2ik', 'ok']] },
  { src: 'Week 4 exercises', items: [
    ['P1', 'Velocity of a particle in another frame (v₀ = R v₁)', 'matlab', 'wk4p1', 'ok'],
    ['P2', 'Velocity at the centre of link 2', 'dhfk', 'wk4p2', 'ok'],
    ['P3', 'Jacobian of a cylindrical RPP manipulator', 'dhfk', 'wk4p3', 'ok'],
    ['P4', 'PRR mobile manipulator: T₃⁰ and Jacobian', 'dhfk', 'wk4p4', 'part']] },
  { src: 'Week 6 exercises', items: [
    ['P1', 'Two-link arm dynamics by Euler–Lagrange (boxes L × 0.1L × 0.1L)', 'twolink', 'wk6', 'ok'],
    ['P1 (inertia)', 'Inertia of the box links', 'inertia', 'wk6i', 'ok']] },
  { src: 'Control exercises (week 7)', items: [
    ['A1', 'Rotor with viscous friction: TF and pole', 'tf', 'A1', 'ok'],
    ['A2', 'RLC circuit: ω_n, ζ, poles', 'tf', 'A2', 'ok'],
    ['B1 / B2', 'Proportional control of A1 / A2', 'tf', 'B1', 'ok'],
    ['B2', 'Proportional control of A2', 'tf', 'B2', 'ok'],
    ['C1 / C2', 'PI control: poles', 'tf', 'C1', 'ok'],
    ['C2', 'PI on the RLC circuit', 'tf', 'C2', 'ok'],
    ['D1 / D2', 'PID control: poles', 'tf', 'D1', 'ok'],
    ['D2', 'PID on the RLC circuit', 'tf', 'D2', 'ok'],
    ['E1', 'Loop with input disturbance: G_yr, G_yd', 'loop', 'E1', 'ok'],
    ['E2', 'Inner loop + parallel path reduction', 'tf', 'E2', 'ok'],
    ['7.4', 'DC motor plant + PID', 'motor', 'c74', 'ok'],
    ['7.5', 'Why independent joint control works (D + diag(J_m r²))', 'ijc', 'c75', 'concept']] },
  { src: 'Control lecture and your notes', items: [
    ['PD / PID', 'Set-point tracking: K_p = Jω², K_d = 2ζωJ − B, e_ss = D/K_p', 'pidjoint', 'pd', 'ok'],
    ['PID', 'Routh–Hurwitz limit K_i < (B + K_d)K_p/J', 'routh', 'pid', 'ok'],
    ['Saturation', 'PID with |u| ≤ 50 on 1/(s(s+1))', 'pidjoint', 'sat', 'ok'],
    ['Your notes', 'Inverse dynamics (computed torque) control, f = 5 Hz', 'invdyn', 'notes', 'ok'],
    ['Your notes', 'Computed torque with a wrong model (robust control)', 'invdyn', 'robust', 'concept']] },
  { src: 'Vision exercises (week 8)', items: [
    ['Ex 1 Q1–Q5', 'Drone camera: car distance, altitude, take-off point', 'drone', 'm25q4', 'ok'],
    ['Ex 2', 'Couch and door: length, height, width, can it pass?', 'couch', 'couch', 'ok'],
    ['Ex 2', 'Depth of the wall from the door width', 'measure', 'couchL', 'ok'],
    ['Ex 3', 'Two people: which is taller, how tall', 'heights', 'people', 'ok'],
    ['Ex 3', 'Height of person 1 (z = 5 m)', 'measure', 'heights1', 'ok'],
    ['Ex 3', 'Height of person 2 (z = 8 m)', 'measure', 'heights2', 'ok']] },
  { src: 'Vision exam questions', items: [
    ['Q4.1', 'Project the 8 corners of a cube to pixels', 'proj', 'vq41', 'ok'],
    ['Q4.2', 'Depth of a plane from a known 0.3 m distance', 'measure', 'vq42', 'opt']] },
  { src: 'Vision lecture notes', items: [
    ['Example 1', 'Camera on the end-effector: object → camera frame → pixel (= Exam 2019 P4.2–4.3)', 'proj', 'e19p4', 'ok'],
    ['Example 2', 'Stereo pair: depth from disparity (= Exam 2020 P4.3)', 'stereo', 'e20p43s', 'ok']] },
  { src: 'Exam Winter 2025', items: [
    ['Q1.1', 'Frame from current/global rotations and translations', 'compose', 'w25q11', 'opt'],
    ['Q1.2', 'Box in a room: H₁⁰ by observation', 'frames', null, 'fig'],
    ['Q2.1', 'Count joints and links of an exploded robot', null, null, 'concept'],
    ['Q2.2', 'DH parameters of a 6-DoF robot from a figure', 'dhfk', null, 'fig'],
    ['Q2.3', 'Inverse kinematics, 391/302 arm → (0, 592.7)', 'ik2r', 'w25q23', 'opt'],
    ['Q2.3', 'Same, with the general serial-chain builder', 'chain', 'w25q23', 'opt'],
    ['Q3.1', 'Velocity of point A from a given Jacobian', 'jac', 'w25q31', 'opt'],
    ['Q3.2', 'Quintic coefficients', 'poly', 'w25q32', 'opt'],
    ['Q4.1', 'Keyboard corners on the image plane (mm)', 'keyboard', 'w25q4', 'opt'],
    ['Q4.2–4.3', 'Pixels and base coordinates of the keys C, I, A, O', 'keyboard', 'w25q4', 'opt'],
    ['Q4.4', 'Robot moved: pixels of X and Q', 'keyboard', 'w25q4', 'opt'],
    ['Q5.1', 'Number of poles of the motor model', 'motor', 'w25q5', 'part'],
    ['Q5.2', 'P position control with load disturbance: e_ss', 'motor', 'w25q5', 'part']] },
  { src: 'Re-exam May 2025', items: [
    ['Q1.1', 'Frame from global/local operations', 'compose', 'm25q11', 'opt'],
    ['Q1.2', 'H₄¹ from the frames figure', 'frames', 'm25q12', 'opt'],
    ['Q2.1–2.2', 'Which frame belongs to which link; realistic DH values', null, null, 'fig'],
    ['Q2.3', 'Inverse kinematics of an R + P arm', 'ikrp', 'm25q23', 'opt'],
    ['Q2.3', 'Same, with the general serial-chain builder', 'chain', 'm25q23', 'opt'],
    ['Q3.1', 'Velocity of A from a given Jacobian', 'jac', 'm25q31', 'opt'],
    ['Q3.2', 'Quintic coefficients', 'poly', 'm25q32', 'opt'],
    ['Q4.1–4.5', 'Police drone: pixels, mm, metres, altitude, take-off point', 'drone', 'm25q4', 'opt'],
    ['Q5.1–5.2', 'Motor poles and steady-state error (same as Winter 2025)', 'motor', 'w25q5', 'part']] },
  { src: 'Exam 2016', items: [
    ['P1', 'PUMA 560 DH table (symbolic: a = 0, l1, 0, 0, 0, 0; d = 0, −l2, 0, l3, 0, l4; α = 90, 0, −90, 90, 90, 0)', 'dhfk', null, 'concept'],
    ['P2', 'DH parameters from a matrix', 'dhA', 'e16p2', 'ok'],
    ['P3', 'Constant-jerk path with minimum q̇_max', 'profile', 'e16p3', 'ok'],
    ['P3 (closed form)', 'Constant-jerk path, closed form', 'closedtraj', 'e16p3c', 'ok'],
    ['P4.2 / P4.4', 'Velocity in frame 0; ball in the robot base frame', 'matlab', 'e16p4', 'ok'],
    ['P4.3', 'Ball pixel → camera coordinates', 'backproj', 'e16p43', 'ok'],
    ['P4.5', 'Joint angles to reach the ball', 'ik2r', 'e16p45', 'ok'],
    ['P4.5', 'Same, with the general serial-chain builder', 'chain', 'e16p45', 'ok'],
    ['P4.5', 'Same, typing the end-effector formula or DH table with letters', 'ikf', 'e16p45', 'ok'],
    ['P5', 'PD + feed-forward loop, Kp for |e_ss| ≤ 0.01', 'loop', 'e16p5', 'ok']] },
  { src: 'Exam 2017', items: [
    ['P1', 'DH parameters from a matrix', 'dhA', 'e17p1', 'ok'],
    ['P2', 'Three coordinate systems A, B, C (figure)', 'frames', null, 'fig'],
    ['P3', 'Sine-jerk trajectory: v_max, s(2), T', 'profile', 'e17p3', 'ok'],
    ['P4', 'Task frame, camera points, object in base', 'task', 'e17p4', 'ok'],
    ['P4.2', 'Image points to camera frame', 'backproj', 'e17p42', 'ok'],
    ['P5', 'PI loop transfer functions and e_ss', 'loop', 'e17p5', 'ok']] },
  { src: 'Exam 2019 (held May 2020)', items: [
    ['P1', 'DH parameters from a partial matrix', 'dhA', 'e19p1', 'ok'],
    ['P2 Q1', 'R₂⁰ = R₁⁰R₂¹ with fixed/current rotations', 'compose', 'e19p2', 'part'],
    ['P2 Q1–Q2', 'R₂⁰ and the angular velocity ω₀,₂⁰ as a function of θ̇₁, θ̇₂, θ̇₃', 'angvel', 'e19p2', 'ok'],
    ['P3', 'Piecewise acceleration: v_max, s(3), T, max jerk', 'profile', 'e19p3', 'ok'],
    ['P4.1', 'Task frame from three points', 'task', 'e19p41', 'ok'],
    ['P4.2–4.3', 'Object in camera frame and pixels', 'proj', 'e19p4', 'ok'],
    ['P5', 'DC motor speed TF and P-control e_ss', 'motor', 'e19p5', 'ok']] },
  { src: 'Exam 2020', items: [
    ['P1', 'Bracket DH parameters and T₁⁰', 'dhfk', 'e20p1', 'ok'],
    ['P2', 'Four-joint arm: T₄⁰ and linear velocity', 'dhfk', 'e20p2', 'ok'],
    ['P3', 'Sinusoidal approach motion: t_a, v_max, j_max', 'profile', 'e20p3', 'ok'],
    ['P3 (closed form)', 'Same, closed form', 'closedtraj', 'e20p3c', 'ok'],
    ['P4.1', 'Task frame 1 from three points', 'task', 'e20p41', 'part'],
    ['P4.2', 'Task frame 2 with a point in the plane', 'task', 'e20p42', 'part'],
    ['P4.3', 'Stereo depth and point in the base frame', 'stereo', 'e20p43s', 'ok'],
    ['P5', 'PI control of a direct-drive joint', 'loop', 'e20p5', 'ok']] },
  { src: 'Lecture examples', items: [
    ['Lecture 3', 'Six-joint DH table example', 'dhfk', 'l3', 'part'],
    ['Lecture 6', 'Soccer-ball catcher: q̇ from J⁺', 'jac', 'l6', 'ok'],
    ['Lecture 6', 'Cubic interpolation, joint 1', 'poly', 'l6j1', 'ok'],
    ['Lecture 6', 'Cubic interpolation, joint 2', 'poly', 'l6j2', 'ok']] }
];
const STATUS = {
  ok: ['✓', 'matches the published solution'],
  opt: ['☑', 'matches one of the exam’s answer options (no answer key in the files)'],
  part: ['~', 'computed, but the solution is symbolic or only partly published'],
  fig: ['▣', 'needs the figure: enter the values you read from it'],
  concept: ['?', 'theory question: see the topic notes']
};
G.TOPICS = TOPICS; G.NOTES = NOTES; G.FINDER = FINDER; G.STATUS = STATUS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
