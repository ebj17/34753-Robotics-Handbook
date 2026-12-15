/* Control guide: theory chapters and fully worked problems (searchable) */
(function (G) {
'use strict';
const S = [], P = [];
const img = (k, w) => (G.FIGS && G.FIGS[k]) ? '<img class="gfig" src="' + G.FIGS[k] + '" alt="figure"' + (w ? ' style="max-width:' + w + 'px"' : '') + '>' : '';

/* ------------------------------------------------------------------ THEORY */
S.push({ id: 'csheet', title: 'Exam-day formula sheet (control)', kw: 'cheat sheet summary formulas quick reference control', html: `
<table class="grid gsheet">
<tr><th>You know</th><th>You want</th><th>Formula</th></tr>
<tr><td>ODE with zero initial conditions</td><td>transfer function</td><td>replace d/dt by s: J ω̇ + bω = τ ⇒ G = 1/(Js + b)</td></tr>
<tr><td>C(s), G(s), unity negative feedback</td><td>closed loop</td><td>T = CG/(1 + CG); disturbance at the plant input: Y/D = G/(1 + CG)</td></tr>
<tr><td>blocks</td><td>reduce</td><td>series A·B, parallel A + B, negative loop A/(1 + AB), positive loop A/(1 − AB)</td></tr>
<tr><td>a₂s² + a₁s + a₀</td><td>ω<sub>n</sub>, ζ</td><td>ω<sub>n</sub> = √(a₀/a₂), ζ = a₁/(2a₂ω<sub>n</sub>); poles −ζω<sub>n</sub> ± ω<sub>n</sub>√(ζ² − 1)</td></tr>
<tr><td>ζ, ω<sub>n</sub></td><td>step response</td><td>overshoot e<sup>−ζπ/√(1−ζ²)</sup>, t<sub>peak</sub> = π/ω<sub>d</sub>, t<sub>s,2%</sub> ≈ 4/(ζω<sub>n</sub>), ω<sub>d</sub> = ω<sub>n</sub>√(1 − ζ²)</td></tr>
<tr><td>first order K/(τs + 1)</td><td>response</td><td>pole −1/τ, 63 % at t = τ, 98 % at 4τ, no overshoot</td></tr>
<tr><td>E(s), stable loop</td><td>steady-state error</td><td>e<sub>ss</sub> = lim<sub>s→0</sub> sE(s); step A/s ⇒ e<sub>ss</sub> = A(1 − T(0)) + D·T<sub>d</sub>(0)</td></tr>
<tr><td>PD on Js² + Bs, disturbance D</td><td>e<sub>ss</sub>, poles</td><td>Js² + (B + K<sub>d</sub>)s + K<sub>p</sub> = 0, e<sub>ss</sub> = D/K<sub>p</sub>; stable for all K<sub>p</sub>, K<sub>d</sub> &gt; 0</td></tr>
<tr><td>desired ω, ζ</td><td>PD gains</td><td>K<sub>p</sub> = Jω², K<sub>d</sub> = 2ζωJ − B (critically damped: ζ = 1)</td></tr>
<tr><td>PID on Js² + Bs</td><td>stability, e<sub>ss</sub></td><td>Js³ + (B + K<sub>d</sub>)s² + K<sub>p</sub>s + K<sub>i</sub>; stable iff K<sub>i</sub> &lt; (B + K<sub>d</sub>)K<sub>p</sub>/J; e<sub>ss</sub> = 0</td></tr>
<tr><td>a₃s³ + a₂s² + a₁s + a₀</td><td>stable?</td><td>all a<sub>i</sub> &gt; 0 and a₂a₁ &gt; a₃a₀ (Routh–Hurwitz)</td></tr>
<tr><td>DC motor V → θ<sub>m</sub></td><td>TF</td><td>K<sub>m</sub>/(s[(Ls + R)(J<sub>m</sub>s + B<sub>m</sub>) + K<sub>b</sub>K<sub>m</sub>]) (3 poles); L/R ≈ 0: (K<sub>m</sub>/R)/(s[J<sub>m</sub>s + B<sub>m</sub> + K<sub>b</sub>K<sub>m</sub>/R]) (2 poles)</td></tr>
<tr><td>gear θ<sub>m</sub> = rθ<sub>l</sub></td><td>motor-side model</td><td>J<sub>eff</sub> = J<sub>m</sub> + J<sub>l</sub>/r², B<sub>eff</sub> = B<sub>m</sub> + B<sub>l</sub>/r², load torque seen by the motor τ<sub>l</sub>/r</td></tr>
<tr><td>P position control, voltage input, load τ<sub>l</sub></td><td>e<sub>ss</sub></td><td>e<sub>ss</sub> = R τ<sub>l</sub> / (r K<sub>m</sub> K<sub>P</sub>) (torque balance at rest: K<sub>m</sub>K<sub>P</sub>e/R = τ<sub>l</sub>/r)</td></tr>
<tr><td>computed torque</td><td>gains</td><td>τ = D(q)v + H(q, q̇), v = q̈<sub>d</sub> + K<sub>v</sub>ė + K<sub>p</sub>e ⇒ ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0; K<sub>p</sub> = ω<sub>n</sub>², K<sub>v</sub> = 2ω<sub>n</sub></td></tr>
<tr><td>feedforward</td><td>perfect tracking</td><td>F(s) = 1/G(s) (e.g. Js² + Bs): θ = θ<sup>d</sup>, error only from the disturbance</td></tr>
</table>
<div class="trap"><b>Traps.</b> (1) Check which way the gear is defined: θ<sub>l</sub> = nθ<sub>m</sub> (n = 1/50) means r = 1/n = 50. (2) An integrator in the <i>plant</i> removes the reference error but not the disturbance error; an integrator in the <i>controller</i> (before the disturbance) removes both. (3) The final-value theorem only applies to a stable loop. (4) The MCQ uses other symbols on purpose (K<sub>i</sub> for the torque constant, D<sub>m</sub> for damping): check the units.</div>` });

S.push({ id: 'laplace', title: 'Laplace transform: definition, table, initial and final value theorems', kw: 'laplace transform table impulse step ramp exponential sine cosine derivative linearity inverse heaviside partial fractions initial value final value theorem', html: `
<p>F(s) = ℒ[f(t)] = ∫₀^∞ f(t)e<sup>−st</sup>dt, s ∈ ℂ. It turns linear ODEs into algebraic equations.</p>
<table class="grid"><tr><th>f(t)</th><th>F(s)</th></tr><tr><td>impulse δ(t)</td><td>1</td></tr><tr><td>step 1(t)</td><td>1/s</td></tr><tr><td>ramp t</td><td>1/s²</td></tr><tr><td>e<sup>at</sup></td><td>1/(s − a)</td></tr><tr><td>sin ωt</td><td>ω/(s² + ω²)</td></tr><tr><td>cos ωt</td><td>s/(s² + ω²)</td></tr></table>
<ul><li><b>Linearity:</b> ℒ[α₁f₁ + α₂f₂] = α₁F₁ + α₂F₂.</li>
<li><b>Derivative:</b> ℒ[ẋ] = sX(s) − x(0), ℒ[ẍ] = s²X(s) − sx(0) − ẋ(0). With zero initial conditions: d/dt → s, ∫dt → 1/s.</li>
<li><b>Inverse:</b> for F = N/D with deg D &gt; deg N, split into partial fractions (Heaviside) and use the table.</li>
<li><b>Initial value theorem:</b> f(0⁺) = lim<sub>s→∞</sub> sF(s) (strictly proper F).</li>
<li><b>Final value theorem:</b> f(∞) = lim<sub>s→0</sub> sF(s), valid only if all poles of sF(s) are in the left half-plane (the loop is stable).</li></ul>` });

S.push({ id: 'tfun', title: 'Transfer functions, poles, zeros, order, type and stability', kw: 'transfer function poles zeros order type gain stability s plane left half plane marginally stable unstable eigenvalues impulse response dc gain', html: `
<p>G(s) = Y(s)/U(s) with zero initial conditions. It is the Laplace transform of the impulse response. G = N(s)/D(s): roots of D are the <b>poles</b>, roots of N the <b>zeros</b>. Poles are the eigenvalues of the state matrix A, so an n-th order system has n poles.</p>
<p>Bode form: G(s) = μ/s<sup>g</sup> · Π(1 + T<sub>i</sub>s)Π(1 + 2ζ<sub>i</sub>s/σ<sub>ni</sub> + s²/σ<sub>ni</sub>²) / [Π(1 + τ<sub>i</sub>s)Π(1 + 2ξ<sub>i</sub>s/ω<sub>ni</sub> + s²/ω<sub>ni</sub>²)], with μ the gain and g the <b>type</b> (number of poles at s = 0).</p>
<ul><li><b>Asymptotically stable:</b> all poles have negative real part (left half-plane). <b>Marginally stable:</b> simple poles on the imaginary axis (sustained oscillation, or a free integrator). <b>Unstable:</b> any pole with positive real part.</li>
<li>Poles further left = faster decay. Larger imaginary part = faster oscillation.</li>
<li>DC gain = G(0): the final value of the unit step response of a stable system.</li>
<li>Exercise sheet: “order of a TF = order of the denominator − order of the numerator” (relative degree).</li></ul>` });

S.push({ id: 'models', title: 'From physical systems to transfer functions', kw: 'rotor inertia viscous friction rlc circuit kirchhoff mass spring damper modelling ode laplace electrical mechanical', html: `
<p>Recipe: write the ODE (Newton/Euler for mechanics, Kirchhoff for circuits), take Laplace with zero initial conditions, divide output by input.</p>
<ul><li><b>Rotor with viscous friction</b> (A1): Jω̇ + bω = τ ⇒ <b>G = 1/(Js + b)</b>, pole −b/J (stable if b &gt; 0). With J = 0.05, b = 0.2: pole −4, final value 1/b = 5.</li>
<li><b>Series RLC</b>, output on the capacitor (A2): LC V̈<sub>o</sub> + RC V̇<sub>o</sub> + V<sub>o</sub> = V<sub>in</sub> ⇒ <b>G = 1/(LCs² + RCs + 1)</b>, ω<sub>n</sub> = 1/√(LC), ζ = (R/2)√(C/L).</li>
<li><b>Mass–spring–damper</b> (your notes, “control of dynamic behaviour”): F = Mẍ + Bẋ + Kx ⇒ X/F = 1/(Ms² + Bs + K). Choosing M, B, K by control (impedance control) sets how the robot reacts to external forces; important for collaborative robots (HRC).</li>
<li><b>Joint with motor</b>: J<sub>eff</sub>θ̈ + B<sub>eff</sub>θ̇ = τ ⇒ θ/τ = 1/(s(J<sub>eff</sub>s + B<sub>eff</sub>)) (a free integrator: type 1).</li></ul>` });

S.push({ id: 'orders', title: 'First- and second-order systems and how to read a step response', kw: 'first order time constant second order natural frequency damping ratio underdamped overdamped critically damped overshoot rise time settling time peak time steady state error', html: `
<p><b>First order:</b> loop R → K/s → C with unity feedback gives C/R = 1/(sT + 1), T = 1/K (time constant), pole −K: stable for K &gt; 0, no overshoot.</p>
<p><b>Second order:</b> loop with K/(Js² + Bs): C/R = K/(Js² + Bs + K) = ω<sub>N</sub>²/(s² + 2ζω<sub>N</sub>s + ω<sub>N</sub>²), ω<sub>N</sub> = √(K/J), ζ = B/(2√(KJ)).</p>
<ul><li>ζ &lt; 1 underdamped (complex poles, overshoot); ζ = 1 critically damped (double real pole, fastest without overshoot); ζ &gt; 1 overdamped (two real poles).</li>
<li>ζ sets how much it oscillates; ω<sub>N</sub> sets how fast.</li></ul>
<table class="grid"><tr><th>Measure (lecture definition)</th><th>Meaning</th><th>2nd-order estimate</th></tr>
<tr><td>Overshoot</td><td>% of the final value exceeded at the first peak</td><td>100·e<sup>−ζπ/√(1−ζ²)</sup></td></tr>
<tr><td>Rise time</td><td>from 10 % to 90 % of the final value</td><td>≈ (1.8)/ω<sub>N</sub></td></tr>
<tr><td>Settling time</td><td>until the response stays within 2 % of the final value</td><td>≈ 4/(ζω<sub>N</sub>)</td></tr>
<tr><td>Steady-state error</td><td>difference between desired and final value</td><td>final-value theorem</td></tr></table>` });

S.push({ id: 'blocks', title: 'Block diagram algebra', kw: 'block diagram reduction series parallel feedback loop inner loop minor loop positive negative feedback summing junction disturbance transfer function', html: `
${img('c_blocks', 420)}
<ul><li>Series: A·B. Parallel (both into a + summing point): A + B.</li>
<li>Feedback loop around A with B in the return path: <b>A/(1 + AB)</b> for negative feedback, A/(1 − AB) for positive feedback (the figure shows the positive case). Unity feedback: CG/(1 + CG).</li>
<li>Two loops sharing a node: A/(1 − A(B + C)); a bypass C in parallel with a loop: C + A/(1 − AB).</li>
<li><b>Recipe:</b> reduce inner (minor) loops first, then combine series and parallel paths, then close the outer loop. Check: the denominator of every closed-loop TF from any input is the same, 1 + (loop gain).</li>
<li><b>Several inputs</b> (reference and disturbance): use superposition. Y = T<sub>r</sub>R + T<sub>d</sub>D, where T<sub>d</sub> = (path from D to Y)/(1 + loop gain).</li>
<li>Writing the summing equation directly is often faster in the exam: e.g. [(θ<sup>d</sup> − θ)(K<sub>p</sub> + K<sub>d</sub>s) − D]·1/(Js + B)·1/s = θ, then solve for θ.</li></ul>` });

S.push({ id: 'pidth', title: 'P, PI, PD and PID controllers: what each term does', kw: 'proportional integral derivative pi pd pid controller gain effect poles steady state error oscillation faster response kp ki kd', html: `
<table class="grid"><tr><th>Term</th><th>Law</th><th>C(s)</th><th>Effect</th></tr>
<tr><td>P</td><td>u = K<sub>p</sub>e</td><td>K<sub>p</sub></td><td>adjustable gain; higher K<sub>p</sub> = faster and smaller (but not zero) error for a type-0 plant; on a 2nd-order plant it raises the imaginary part of the poles (more oscillation)</td></tr>
<tr><td>I</td><td>u = K<sub>i</sub>∫e dt</td><td>K<sub>i</sub>/s</td><td>removes steady-state error (bias), adds a pole at 0 and raises the order by one, may cause oscillations</td></tr>
<tr><td>D</td><td>u = K<sub>d</sub>ė</td><td>K<sub>d</sub>s</td><td>adds damping, effective in transients, faster response; never used alone</td></tr></table>
<p><b>On the first-order rotor 1/(Js + b)</b> (exercises B1, C1, D1):</p>
<ul><li>P: T = K<sub>p</sub>/(Js + b + K<sub>p</sub>), pole −(b + K<sub>p</sub>)/J, final value K<sub>p</sub>/(b + K<sub>p</sub>) &lt; 1.</li>
<li>PI: T = (K<sub>p</sub>s + K<sub>i</sub>)/(Js² + (b + K<sub>p</sub>)s + K<sub>i</sub>), final value 1.</li>
<li>PID: T = (K<sub>d</sub>s² + K<sub>p</sub>s + K<sub>i</sub>)/((J + K<sub>d</sub>)s² + (b + K<sub>p</sub>)s + K<sub>i</sub>): K<sub>d</sub> acts like extra inertia here.</li></ul>
<p><b>On the RLC circuit 1/(LCs² + RCs + 1)</b> (B2, C2, D2):</p>
<ul><li>P: K<sub>p</sub>/(LCs² + RCs + 1 + K<sub>p</sub>): real part fixed at −RC/(2LC) = −10, imaginary part grows with K<sub>p</sub>.</li>
<li>PI: (K<sub>p</sub>s + K<sub>i</sub>)/(LCs³ + RCs² + (1 + K<sub>p</sub>)s + K<sub>i</sub>).</li>
<li>PID: (K<sub>d</sub>s² + K<sub>p</sub>s + K<sub>i</sub>)/(LCs³ + (RC + K<sub>d</sub>)s² + (1 + K<sub>p</sub>)s + K<sub>i</sub>): K<sub>d</sub> adds damping and moves the complex poles left.</li></ul>` });

S.push({ id: 'essth', title: 'Steady-state error, system type and disturbances', kw: 'steady state error final value theorem type 0 type 1 integrator disturbance rejection step input constant disturbance tracking error', html: `
<p>Tracking error e(t) = θ<sup>d</sup>(t) − θ(t), E(s) = θ<sup>d</sup>(s) − θ(s). Step reference θ<sup>d</sup> = Ω/s, constant disturbance D(s) = D/s. For a stable loop: <b>e<sub>ss</sub> = lim<sub>s→0</sub> sE(s)</b>.</p>
<ul><li><b>Type</b> = number of integrators (1/s) in the open loop CG. Type 0: step error 1/(1 + K) (finite). Type 1 or more: zero step error.</li>
<li><b>Disturbance</b> entering between controller and plant: only integrators <i>in the controller</i> (upstream of D) remove its effect. With PD on Js² + Bs: e<sub>ss</sub> = D/K<sub>p</sub>; with a gear D ∝ 1/r, so a larger gear ratio reduces the error.</li>
<li><b>PID:</b> e<sub>ss</sub> = 0 for step reference and constant disturbance.</li>
<li><b>Exam form</b> q = [F(s)q<sup>r</sup> − G(s)D]/N(s): e = q<sup>r</sup> − q ⇒ e<sub>ss</sub> = (1 − F(0)/N(0))·q<sup>r</sup> + (G(0)/N(0))·D.</li>
<li><b>Shortcut at rest:</b> in steady state all derivatives are 0, so the controller must deliver exactly the torque the disturbance needs. With P control: K<sub>p</sub>e<sub>ss</sub> = D.</li></ul>
<div class="trap">If the loop is unstable the final-value theorem gives a meaningless number: check the poles (or Routh) first.</div>` });

S.push({ id: 'motorth', title: 'DC motor and gear train: model, block diagram, transfer functions', kw: 'permanent magnet dc motor armature current back emf torque constant km kb inductance resistance gear ratio reflected inertia jeff beff load torque number of poles electrical mechanical time constant', html: `
<ul><li>Force on a conductor F = i<sub>a</sub> × φ; torque τ<sub>m</sub> = K₁φi<sub>a</sub> = <b>K<sub>m</sub>i<sub>a</sub></b>; back emf V<sub>b</sub> = K₂φω<sub>m</sub> = <b>K<sub>b</sub>ω<sub>m</sub></b>. In SI units K<sub>m</sub> [Nm/A] = K<sub>b</sub> [Vs/rad].</li>
<li>Electrical: L di<sub>a</sub>/dt + Ri<sub>a</sub> = V − K<sub>b</sub>θ̇<sub>m</sub>. Mechanical (motor side, gear r = θ<sub>m</sub>/θ<sub>l</sub>): J<sub>m</sub>θ̈<sub>m</sub> + B<sub>m</sub>θ̇<sub>m</sub> = K<sub>m</sub>i<sub>a</sub> − τ<sub>l</sub>/r, with J<sub>m</sub> = J<sub>a</sub> + J<sub>g</sub> (+ J<sub>l</sub>/r² if the load inertia is lumped in).</li></ul>
${img('l_model')}
${img('l_tf')}
<ul><li>θ<sub>m</sub>/V = K<sub>m</sub>/(s[(Ls + R)(J<sub>m</sub>s + B<sub>m</sub>) + K<sub>b</sub>K<sub>m</sub>]): <b>three poles</b> (integrator, mechanical, electrical). θ̇<sub>m</sub>/V has two.</li>
<li>θ<sub>m</sub>/τ<sub>l</sub> = −(Ls + R)/r / (s[(Ls + R)(J<sub>m</sub>s + B<sub>m</sub>) + K<sub>b</sub>K<sub>m</sub>]).</li>
<li>Electrical much faster than mechanical (L/R ≈ 0): θ<sub>m</sub>/V ≈ (K<sub>m</sub>/R)/(s[J<sub>m</sub>s + B<sub>m</sub> + K<sub>b</sub>K<sub>m</sub>/R]) (two poles). Back emf acts as extra damping K<sub>b</sub>K<sub>m</sub>/R.</li>
<li>Large gear reduction: the load inertia and the nonlinear coupling from other links are divided by r², so each joint becomes an independent SISO system (independent joint control).</li></ul>` });

S.push({ id: 'ijcth', title: 'Independent joint control: PD and PID set-point tracking, design and stability', kw: 'independent joint control pd controller pid set point tracking characteristic polynomial roots stable natural frequency damping kp = j omega squared kd routh hurwitz third order', html: `
${img('l_pd')}
<p>[(θ<sup>d</sup> − θ)(K<sub>p</sub> + K<sub>d</sub>s) − D]·1/(Js + B)·1/s = θ ⇒ <b>θ = [(K<sub>p</sub> + K<sub>d</sub>s)θ<sup>d</sup> − D] / [Js² + (B + K<sub>d</sub>)s + K<sub>p</sub>]</b>. Type I system, stable for all positive K<sub>p</sub>, K<sub>d</sub>.</p>
<ul><li>Roots s = [−(B + K<sub>d</sub>) ± √((B + K<sub>d</sub>)² − 4JK<sub>p</sub>)]/(2J): complex conjugate, double or two negative real roots, always in the left half-plane for K<sub>p</sub>, K<sub>d</sub> &gt; 0.</li>
<li><b>Design:</b> s² + (B + K<sub>d</sub>)/J·s + K<sub>p</sub>/J ↔ s² + 2ζωs + ω² ⇒ <b>K<sub>p</sub> = Jω², K<sub>d</sub> = 2ζωJ − B</b>. Usually ζ = 1 (critically damped). Bigger ω = faster (limited by actuator saturation and unmodelled flexibility).</li>
<li><b>Steady-state error</b> (step θ<sup>d</sup>, constant D): <b>e<sub>ss</sub> = D/K<sub>p</sub></b>, and D ∝ 1/r, so e<sub>ss</sub> falls as the gear ratio rises.</li></ul>
${img('l_pid')}
<ul><li>PID: θ = [(K<sub>d</sub>s² + K<sub>p</sub>s + K<sub>i</sub>)θ<sup>d</sup> − sD] / [Js³ + (B + K<sub>d</sub>)s² + K<sub>p</sub>s + K<sub>i</sub>]: third order. Routh–Hurwitz: <b>stable iff K<sub>i</sub> &lt; (B + K<sub>d</sub>)K<sub>p</sub>/J</b>; the disturbance enters multiplied by s, so <b>e<sub>ss</sub> = 0</b>.</li></ul>` });

S.push({ id: 'routhth', title: 'Routh–Hurwitz criterion', kw: 'routh hurwitz criterion table first column sign changes third order stability condition a2 a1 a3 a0 gain range', html: `
<p>For a<sub>n</sub>s<sup>n</sup> + … + a₀: a necessary condition is that all a<sub>i</sub> have the same sign. Build the Routh table: first two rows are the even and odd coefficients; every next entry is (b₁a<sub>j+1</sub> − a₁b<sub>j+1</sub>)/b₁ from the two rows above. <b>The number of sign changes in the first column = number of right-half-plane roots.</b></p>
<ul><li>2nd order: stable iff all three coefficients &gt; 0.</li>
<li><b>3rd order a₃s³ + a₂s² + a₁s + a₀: stable iff all a<sub>i</sub> &gt; 0 and a₂a₁ &gt; a₃a₀.</b> For PID on Js² + Bs: (B + K<sub>d</sub>)K<sub>p</sub> &gt; JK<sub>i</sub>.</li>
<li>Exam 2020 P5 loop 0.2s³ + 0.8s² + k<sub>p</sub>s + k<sub>i</sub>: stable iff 0.8k<sub>p</sub> &gt; 0.2k<sub>i</sub> ⇔ k<sub>i</sub> &lt; 4k<sub>p</sub> (0.1 &lt; 2 ✓).</li></ul>` });

S.push({ id: 'satff', title: 'Input saturation and feedforward control', kw: 'saturation actuator limit torque current windup slower rise time feedforward tracking time varying trajectory f(s) = 1/g(s) hurwitz proper stable computed', html: `
${img('l_sat')}
<p><b>Saturation:</b> the motor cannot deliver more than a maximum torque/current. A big step makes the PID ask for far more than the limit, so the input sits at the limit and the rise is much slower than the linear model predicts (lecture example: K<sub>P</sub> = 64, K<sub>D</sub> = 15, K<sub>I</sub> = 3.5, disturbance 40, limits ±50, plant 1/(s(s + 1))). The integrator keeps growing while saturated (windup), which adds overshoot.</p>
${img('l_ff')}
<p><b>Feedforward</b> for time-varying trajectories: add F(s)θ<sup>d</sup> to the feedback controller H(s). With G = q/p, H = c/d, F = a/b: <b>θ/θ<sup>d</sup> = (bc + ad)q/[(pd + cq)b]</b>. Stable if pd + cq and b are Hurwitz, i.e. F itself must be stable (and proper).</p>
<ul><li>Choose <b>F(s) = 1/G(s)</b> ⇒ θ = θ<sup>d</sup>: zero tracking error for any trajectory; for G = 1/(Js² + Bs) this is the feedforward torque Jθ̈<sup>d</sup> + Bθ̇<sup>d</sup>. The steady-state error is then only caused by the disturbance.</li>
<li>Exam 2016 P5 is exactly this structure with an imperfect feedforward 3s + 0.45 for the plant 1/(3s + 0.5).</li></ul>` });

S.push({ id: 'ctd', title: 'Inverse dynamics (computed torque) control and robust control (your notes)', kw: 'inverse dynamics control computed torque method feedback linearization d(q) h(q qdot) outer loop inner loop perfect tracking robust control model error kv kp critically damped bandwidth', html: `
<p>Robot model D(q)q̈ + H(q, q̇) = u (H = Cq̇ + g). Choose the nonlinear control law <b>u = D(q)v + H(q, q̇)</b>. Since D is always invertible, q̈ = v: the robot behaves as decoupled double integrators (feedback linearization), one per joint.</p>
<ul><li>Outer loop v = −K<sub>v</sub>q̇ − K<sub>p</sub>q + r with diagonal K<sub>v</sub>, K<sub>p</sub>. For perfect tracking pick <b>r = q̈<sub>d</sub> + K<sub>v</sub>q̇<sub>d</sub> + K<sub>p</sub>q<sub>d</sub></b> ⇒ ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0, e = q<sub>d</sub> − q → 0.</li>
<li>Poles s = [−K<sub>v</sub> ± √(K<sub>v</sub>² − 4K<sub>p</sub>)]/2 = −ζω<sub>n</sub> ± jω<sub>n</sub>√(1 − ζ²). Critically damped: <b>K<sub>v</sub> = 2ω<sub>n</sub>, K<sub>p</sub> = ω<sub>n</sub>²</b>, ω<sub>n</sub> picked from the bandwidth (ω<sub>n</sub> = 2πf).</li>
<li>Must be computed at every time instant (needs the full dynamic model).</li>
<li><b>Model errors:</b> with estimates D̂, Ĥ: q̈ = D⁻¹D̂v + D⁻¹(Ĥ − H) ≠ v, so the error does not go to zero. <b>Robust control</b> keeps the inner loop (nonlinear interface) and adds a robust compensator in the outer loop (inner-loop/outer-loop structure).</li>
<li>Compare with IJC: IJC uses only diag(D̃) and g; computed torque cancels everything. Large gears make the two nearly equal (exercise 7.5).</li></ul>` });

S.push({ id: 'ijcwhy', title: 'Why independent joint control works (gear ratio and coupling)', kw: 'independent joint control coupling gear ratio motor inertia jm r squared diagonal dominant computed torque full model tau cpl euler lagrange', html: `
<p>Motor angle θ<sub>mi</sub> = r<sub>i</sub>q<sub>i</sub> ⇒ rotor kinetic energy ½Σ J<sub>mi</sub>r<sub>i</sub>²q̇<sub>i</sub>² ⇒ <b>D̃(q) = D(q) + diag(J<sub>m1</sub>r₁², J<sub>m2</sub>r₂²)</b>.</p>
<ul><li>Full computed torque: τ<sub>full</sub> = D̃v + Cq̇ + g + Bq̇. IJC: τ<sub>ijc</sub> = diag(D̃)v + g + Bq̇.</li>
<li>Neglected coupling: <b>τ<sub>cpl</sub> = (D̃ − diag D̃)v + C(q, q̇)q̇</b>.</li>
<li>As r grows the J<sub>m</sub>r² terms dominate the diagonal, D̃ becomes diagonally dominant and τ<sub>cpl</sub> becomes a small share: the IJC response overlays the full controller (r = 100), while at r = 20 IJC needs large torque peaks at the start.</li>
<li>2-link arm: a = I₁ + I₂ + m₁l<sub>c1</sub>² + m₂(l₁² + l<sub>c2</sub>²), b = m₂l₁l<sub>c2</sub>, d = I₂ + m₂l<sub>c2</sub>², D = [a + 2b cos q₂, d + b cos q₂; d + b cos q₂, d].</li></ul>
${img('c_ijc')}` });

/* ------------------------------------------------------------------ PROBLEMS */
const EX = 'Control exercises (week 7)';
P.push({ id: 'cA1', src: EX + ' A1', title: 'Rotor with viscous friction: TF, pole, step response', kw: 'a1 rotor inertia viscous friction first order pole -4 j 0.05 b 0.2',
  q: 'J ω̇ + bω = τ. (1) G₁ = ω/τ. (2) Pole(s). (3) Unit step response with J = 0.05, b = 0.2.', given: 'Zero initial conditions.',
  steps: ['Laplace: Jsω(s) + bω(s) = τ(s) ⇒ <b>G₁ = 1/(Js + b)</b>.', 'Pole at Js + b = 0 ⇒ <b>s = −b/J</b>; stable iff b &gt; 0.', 'Numbers: s = −0.2/0.05 = <b>−4</b>. Time constant 1/4 = 0.25 s, final value G(0) = 1/b = <b>5 rad/s</b>, settles (2 %) after about 1 s, no overshoot.'],
  ans: 'G₁ = 1/(0.05s + 0.2), pole −4, ω(∞) = 5 rad/s.', calc: [['tf', 'A1', 'Transfer-function analyser']] });
P.push({ id: 'cA2', src: EX + ' A2', title: 'Series RLC circuit: TF, ω_n, ζ, poles', kw: 'a2 rlc circuit resistor inductor capacitor second order natural frequency damping 44.72 0.224 -10 43.589',
  q: 'LC V̈<sub>o</sub> + RC V̇<sub>o</sub> + V<sub>o</sub> = V<sub>in</sub>. Find G₂, ω<sub>n</sub>, ζ, the poles and the unit step response for R = 10 Ω, L = 0.5 H, C = 0.001 F.', given: 'Output across the capacitor.',
  steps: ['G₂ = <b>1/(LCs² + RCs + 1)</b> = 1/(0.0005s² + 0.01s + 1).', 'Match ω<sub>n</sub>²/(s² + 2ζω<sub>n</sub>s + ω<sub>n</sub>²): ω<sub>n</sub> = 1/√(LC) = 1/√0.0005 = <b>44.72 rad/s</b>; 2ζω<sub>n</sub> = R/L ⇒ ζ = (R/2)√(C/L) = 5·√0.002 = <b>0.224</b>.', 'Poles −ζω<sub>n</sub> ± ω<sub>n</sub>√(ζ² − 1) = <b>−10 ± 43.589j</b>.', 'ζ &lt; 1: underdamped, overshoot e<sup>−ζπ/√(1−ζ²)</sup> ≈ 49 %, settling ≈ 4/10 = 0.4 s, final value 1.'],
  ans: 'ω<sub>n</sub> ≈ 44.72 rad/s, ζ ≈ 0.224, poles −10 ± 43.59j.', calc: [['tf', 'A2', 'Transfer-function analyser'], ['second', 'A2s', 'Second-order calculator']] });
P.push({ id: 'cB1', src: EX + ' B1', title: 'P control of the rotor: closed loop and poles for K_p = 0.5, 1, 2, 20', kw: 'b1 proportional controller rotor kp steady state error poles -14 -24 -44 -404',
  q: 'C = K<sub>p</sub>, unity feedback around G₁ = 1/(Js + b). Find T₁ and the poles for K<sub>p</sub> = 0.5, 1, 2, 20 (J = 0.05, b = 0.2).', given: '',
  steps: ['T₁ = K<sub>p</sub>G/(1 + K<sub>p</sub>G) = <b>K<sub>p</sub>/(Js + b + K<sub>p</sub>)</b>.', 'Pole s = −(b + K<sub>p</sub>)/J: K<sub>p</sub> = 0.5 → <b>−14</b>, 1 → <b>−24</b>, 2 → <b>−44</b>, 20 → <b>−404</b>.', 'Final value K<sub>p</sub>/(b + K<sub>p</sub>): 0.714, 0.833, 0.909, 0.990. There is always a steady-state error (type 0 loop); higher K<sub>p</sub> = faster and closer to 1.'],
  ans: 'T₁ = K<sub>p</sub>/(0.05s + 0.2 + K<sub>p</sub>), poles −14, −24, −44, −404.', trap: 'The sheet writes “if we hadn’t used a controller (K<sub>p</sub> = 1)”: K<sub>p</sub> = 1 with unity feedback is not the same as no controller (open loop has final value 1/b = 5).',
  calc: [['tf', 'B1', 'Analyser (K_p = 2, edit K_p)']] });
P.push({ id: 'cB2', src: EX + ' B2', title: 'P control of the RLC circuit', kw: 'b2 proportional rlc poles -10 53.85 62.45 76.81 204.69 imaginary part grows',
  q: 'C = K<sub>p</sub> around G₂ = 1/(LCs² + RCs + 1). T₂ and poles for K<sub>p</sub> = 0.5, 1, 2, 100.', given: 'R = 10, L = 0.5, C = 0.001.',
  steps: ['T₂ = <b>K<sub>p</sub>/(LCs² + RCs + 1 + K<sub>p</sub>)</b>.', 's = [−RC ± √((RC)² − 4LC(1 + K<sub>p</sub>))]/(2LC): real part always −RC/(2LC) = <b>−10</b>.', 'K<sub>p</sub> = 0.5: −10 ± 53.85j; 1: −10 ± 62.45j; 2: −10 ± 76.81j; 20: −10 ± 204.69j; 100: −10 ± 449.3j.', 'Final value K<sub>p</sub>/(1 + K<sub>p</sub>) → 1 as K<sub>p</sub> grows, but ζ falls: more oscillation.'],
  ans: 'Real part fixed at −10, imaginary part grows with K<sub>p</sub>.', trap: 'The task asks for K<sub>p</sub> = 100 but the solution table prints K<sub>p</sub> = 20 (−10 ± 204.69j); for 100 it is −10 ± 449.3j.',
  calc: [['tf', 'B2', 'Analyser (K_p = 2, edit K_p)']] });
P.push({ id: 'cC1', src: EX + ' C1', title: 'PI control of the rotor', kw: 'c1 pi proportional integral rotor poles -43.5 -0.46 -41.6 -2.40 -403.8 -0.25',
  q: 'C = K<sub>p</sub> + K<sub>i</sub>/s around 1/(Js + b). T₁ and poles for (K<sub>p</sub>, K<sub>i</sub>) = (2, 1), (2, 5), (20, 5).', given: 'J = 0.05, b = 0.2.',
  steps: ['CG = (K<sub>p</sub>s + K<sub>i</sub>)/(s(Js + b)) ⇒ <b>T₁ = (K<sub>p</sub>s + K<sub>i</sub>)/(Js² + (b + K<sub>p</sub>)s + K<sub>i</sub>)</b>.', 's = [−(b + K<sub>p</sub>) ± √((b + K<sub>p</sub>)² − 4JK<sub>i</sub>)]/(2J).', '(2, 1): <b>−43.5, −0.46</b>; (2, 5): <b>−41.6, −2.40</b>; (20, 5): <b>−403.8, −0.25</b>.', 'T(0) = 1: no steady-state error. The slow pole (≈ −K<sub>i</sub>/(b + K<sub>p</sub>)) sets how fast the last bit of error disappears: higher K<sub>i</sub> closes it faster.'],
  ans: 'Poles as listed, e<sub>ss</sub> = 0.', calc: [['tf', 'C1', 'Analyser (2, 5)']] });
P.push({ id: 'cC2', src: EX + ' C2', title: 'PI control of the RLC circuit', kw: 'c2 pi rlc third order poles -9.83 76.79 -0.34 -9.16 76.72 -1.68 -9.88 204.7 -0.238',
  q: 'C = K<sub>p</sub> + K<sub>i</sub>/s around 1/(LCs² + RCs + 1). T₂ and poles for (2, 1), (2, 5), (20, 5).', given: '',
  steps: ['<b>T₂ = (K<sub>p</sub>s + K<sub>i</sub>)/(LCs³ + RCs² + (1 + K<sub>p</sub>)s + K<sub>i</sub>)</b>.', 'Roots of 0.0005s³ + 0.01s² + (1 + K<sub>p</sub>)s + K<sub>i</sub>: (2, 1): −9.83 ± 76.79j, −0.334; (2, 5): −9.16 ± 76.72j, −1.675; (20, 5): −9.88 ± 204.69j, <b>−0.238</b>.', 'Routh check (3rd order): 0.01(1 + K<sub>p</sub>) &gt; 0.0005K<sub>i</sub> holds for all three: stable, e<sub>ss</sub> = 0.'],
  ans: 'Poles as listed; integral action removes the error, the ratio K<sub>i</sub>/K<sub>p</sub> sets how fast.', trap: 'The solution sheet prints T₂ = K<sub>p</sub>/(LCs² + RCs + 1 + K<sub>p</sub>) (copied from B2) and “−0.0.0024” for the third pole of (20, 5); the correct values are the ones above.',
  calc: [['tf', 'C2', 'Analyser (2, 1)'], ['routh', null, 'Routh check']] });
P.push({ id: 'cD1', src: EX + ' D1', title: 'PID control of the rotor', kw: 'd1 pid rotor poles -36.2 -0.46 -25.0 -2.50 -134.4 -0.25 kd extra inertia',
  q: 'C = K<sub>p</sub> + K<sub>i</sub>/s + K<sub>d</sub>s around 1/(Js + b). T₁ and poles for (2, 1, 0.01), (2, 5, 0.03), (20, 5, 0.10).', given: '',
  steps: ['CG = (K<sub>d</sub>s² + K<sub>p</sub>s + K<sub>i</sub>)/(s(Js + b)) ⇒ <b>T₁ = (K<sub>d</sub>s² + K<sub>p</sub>s + K<sub>i</sub>)/((J + K<sub>d</sub>)s² + (b + K<sub>p</sub>)s + K<sub>i</sub>)</b>.', 'Roots: (2, 1, 0.01): <b>−36.2, −0.46</b>; (2, 5, 0.03): <b>−25.0, −2.50</b>; (20, 5, 0.10): <b>−134.4, −0.25</b>.', 'On a first-order plant K<sub>d</sub> simply adds to the inertia: the fast pole moves right (slower), the slow pole barely changes.'],
  ans: 'Poles as listed.', calc: [['tf', 'D1', 'Analyser (2, 5, 0.03)']] });
P.push({ id: 'cD2', src: EX + ' D2', title: 'PID control of the RLC circuit', kw: 'd2 pid rlc third order poles -19.8 74.8 -0.33 -39.1 65.8 -1.70 -109.9 172 damping',
  q: 'PID around 1/(LCs² + RCs + 1). T₂ and poles for (2, 1, 0.01), (2, 5, 0.03), (20, 5, 0.10).', given: '',
  steps: ['<b>T₂ = (K<sub>d</sub>s² + K<sub>p</sub>s + K<sub>i</sub>)/(LCs³ + (RC + K<sub>d</sub>)s² + (1 + K<sub>p</sub>)s + K<sub>i</sub>)</b>.', 'Roots: (2, 1, 0.01): −19.8 ± 74.8j, −0.334; (2, 5, 0.03): −39.1 ± 65.8j, −1.70; (20, 5, 0.10): −109.9 ± 172.8j, <b>−0.238</b>.', 'K<sub>d</sub> adds to the s² coefficient (damping): the complex poles move far left, the oscillation largely disappears.'],
  ans: 'Poles as listed.', trap: 'The task text says “proportional-integral controller” but means PID; the third pole of the last case is −0.238 (the sheet prints −0.0024).',
  calc: [['tf', 'D2', 'Analyser (2, 5, 0.03)']] });
P.push({ id: 'cE1', src: EX + ' E1', figs: ['c_e1'], title: 'Single loop with input disturbance: G_yr and G_yd', kw: 'e1 disturbance input plant gyr gyd k ms+b superposition',
  q: 'r → C(s) → (+ d) → P(s) → y, unity negative feedback. C = k, P = 1/(ms + b). Find G<sub>yr</sub> and G<sub>yd</sub>.', given: 'k, m, b &gt; 0.',
  steps: ['Superposition. From r: G<sub>yr</sub> = CP/(1 + CP) = <b>k/(ms + b + k)</b>.', 'From d (enters after C, before P): forward path P, same loop: G<sub>yd</sub> = P/(1 + CP) = <b>1/(ms + b + k)</b>.', 'Same denominator (same loop). Step d: y(∞) = d/(b + k): a P controller only reduces the disturbance effect.'],
  ans: 'G<sub>yr</sub> = k/(ms + b + k), G<sub>yd</sub> = 1/(ms + b + k).', calc: [['loop', 'E1', 'Loop with disturbance']] });
P.push({ id: 'cE2', src: EX + ' E2', figs: ['c_e2'], title: 'Inner loop + parallel path + global feedback', kw: 'e2 block diagram reduction inner loop parallel bypass g1 g2 h2 g3 0.5s^2 3s 4.5 1.5s^2 9s 9.5',
  q: 'G₁ = 2/(s + 1), G₂ = 1/(s + 2) with local negative feedback H₂ = 3, bypass G₃ = 0.5 in parallel, unity negative global feedback. Find G<sub>yr</sub>.', given: '',
  steps: ['Inner loop: G₂/(1 + G₂H₂) = 1/(s + 2 + 3) = 1/(s + 5).', 'Series with G₁: 2/((s + 1)(s + 5)) = 2/(s² + 6s + 5).', 'Parallel with G₃: G<sub>f</sub> = 2/(s² + 6s + 5) + 0.5 = (0.5s² + 3s + 4.5)/(s² + 6s + 5).', 'Close the loop: G<sub>f</sub>/(1 + G<sub>f</sub>) = N/(N + D) = <b>(0.5s² + 3s + 4.5)/(1.5s² + 9s + 9.5)</b>.'],
  ans: 'G<sub>yr</sub> = (0.5s² + 3s + 4.5)/(1.5s² + 9s + 9.5), DC gain 4.5/9.5 = 0.474.', calc: [['tf', 'E2', 'Analyser']] });
P.push({ id: 'cdcm', src: EX + ' 7.4', figs: ['c_dcm', 'c_dcmc'], title: 'DC motor plant: θ_m/V, θ_m/τ_l, PID step response', kw: '7.4 dc motor plant transfer function disturbance pid 0.12 2.2 0.01 r 2 l 2mh km kb 0.08 jm 2e-4 bm 2e-3 third order reduction',
  q: '(1) Derive Θ<sub>m</sub>/V and Θ<sub>m</sub>/τ<sub>l</sub>. (2) PID C = 0.12 + 2.2/s + 0.01s with unity feedback: step response r → θ.', given: 'R = 2 Ω, L = 2 mH, K<sub>m</sub> = K<sub>b</sub> = 0.08, J<sub>m</sub> = 2·10⁻⁴, B<sub>m</sub> = 2·10⁻³ (gear r = 1).',
  steps: ['Electrical (Ls + R)I<sub>a</sub> = V − K<sub>b</sub>Ω<sub>m</sub>; mechanical (J<sub>m</sub>s + B<sub>m</sub>)Ω<sub>m</sub> = K<sub>m</sub>I<sub>a</sub> − τ<sub>l</sub>/r; Θ<sub>m</sub> = Ω<sub>m</sub>/s.', 'Eliminate I<sub>a</sub>: <b>Θ<sub>m</sub>/V = K<sub>m</sub>/(s[(Ls + R)(J<sub>m</sub>s + B<sub>m</sub>) + K<sub>b</sub>K<sub>m</sub>])</b>, <b>Θ<sub>m</sub>/τ<sub>l</sub> = −(Ls + R)/r / (s[(Ls + R)(J<sub>m</sub>s + B<sub>m</sub>) + K<sub>b</sub>K<sub>m</sub>])</b>.', 'Numbers: denominator s(4·10⁻⁷s² + 4.04·10⁻⁴s + 0.0104): poles 0, −26.4 (mechanical), −983.6 (electrical). L/R = 1 ms ≪ mechanical, so Θ<sub>m</sub>/V ≈ (K<sub>m</sub>/R)/(s(J<sub>m</sub>s + B<sub>m</sub> + K<sub>b</sub>K<sub>m</sub>/R)) = 0.04/(s(2·10⁻⁴s + 0.0052)).', 'Closed loop with the PID: 4th order, poles ≈ −981.5, −28.2, <b>−0.144 ± 3.98j</b>. The dominant pair is very lightly damped (ζ ≈ 0.036): strong oscillation, settles in ≈ 28 s; e<sub>ss</sub> = 0 thanks to K<sub>i</sub>.'],
  ans: 'Θ<sub>m</sub>/V = 0.08/(s[(0.002s + 2)(2·10⁻⁴s + 2·10⁻³) + 0.0064]); with these gains the response oscillates a lot: retune (more K<sub>d</sub>, less K<sub>i</sub>).', calc: [['motor', 'c74', 'DC motor calculator'], ['tf', 'dcm', 'Analyser']] });
P.push({ id: 'cijc', src: EX + ' 7.5', figs: ['c_full'], title: 'Why independent joint control works', kw: '7.5 independent joint control coupling gear ratio 20 100 full computed torque d tilde diag tau cpl two link',
  q: 'For a planar RR arm with motors J<sub>m1</sub>, J<sub>m2</sub> and gears r₁, r₂, compare the full model-based controller with independent joint control for r = 20 and r = 100. Why does IJC improve with larger r?', given: 'D(q), C(q, q̇)q̇, g(q) of the 2-link arm; D̃ = D + diag(J<sub>m</sub>r²).',
  steps: ['Full: τ<sub>full</sub> = D̃(q)v + C(q, q̇)q̇ + g(q) + Bq̇.', 'IJC keeps only the diagonal inertia and gravity: τ<sub>ijc</sub> = diag(D̃)v + g + Bq̇.', 'Neglected: <b>τ<sub>cpl</sub> = (D̃ − diag D̃)v + C(q, q̇)q̇</b>.', 'J<sub>m</sub>r² grows with r² while the off-diagonal terms of D do not change: D̃ becomes diagonally dominant, τ<sub>cpl</sub> becomes small relative to the torque, and the joints act as decoupled SISO axes.', 'Plots: r = 20, IJC reaches the goal but with large initial transients and torque peaks; r = 100, IJC and full controller practically overlap and ‖τ<sub>cpl</sub>‖ is tiny after a short transient.'],
  ans: 'Large gear ratios make D̃ diagonally dominant, so ignoring coupling costs little.', calc: [['ijc', 'c75', 'Coupling vs gear ratio'], ['twolink', 'wk6', '2-link dynamics']] });

P.push({ id: 'lpd', src: 'Control lecture: PD set-point tracking', figs: ['l_pd'], title: 'Design a critically damped PD joint controller and find e_ss', kw: 'lecture pd design critically damped kp = j omega^2 kd = 2 zeta omega j - b steady state error d/kp',
  q: 'Joint J s² + B s with PD control and a constant disturbance D. Derive θ(s), show it is stable for all positive gains, choose K<sub>p</sub>, K<sub>d</sub> for a critically damped response with ω, and give e<sub>ss</sub>. Sample: J = B = 1, ω = 10, D = 1.', given: '',
  steps: ['θ = [(K<sub>p</sub> + K<sub>d</sub>s)θ<sup>d</sup> − D]/[Js² + (B + K<sub>d</sub>)s + K<sub>p</sub>].', 'Roots −(B + K<sub>d</sub>)/(2J) ± √(…)/(2J): with positive gains every case has negative real parts ⇒ stable.', 'Match s² + 2ζωs + ω²: K<sub>p</sub> = Jω² = <b>100</b>, K<sub>d</sub> = 2ζωJ − B = 20 − 1 = <b>19</b>; double pole at −10.', 'e<sub>ss</sub> = lim s·[θ<sup>d</sup> − θ] with step inputs: the reference part vanishes (type 1), the disturbance gives <b>e<sub>ss</sub> = D/K<sub>p</sub> = 0.01</b>.'],
  ans: 'K<sub>p</sub> = 100, K<sub>d</sub> = 19, e<sub>ss</sub> = 0.01.', calc: [['pidjoint', 'pd', 'PD / PID joint designer']] });
P.push({ id: 'lsat', src: 'Control lecture: PID and input saturation', figs: ['l_sat'], title: 'PID with actuator saturation (K_P 64, K_D 15, K_I 3.5)', kw: 'lecture saturation pid 64 15 3.5 disturbance 40 max 50 min -50 1/(s(s+1)) routh slower rise windup',
  q: 'Plant 1/(s(s + 1)), PID K<sub>P</sub> = 64, K<sub>D</sub> = 15, K<sub>I</sub> = 3.5, disturbance 40, input limited to ±50, reference 10. Is the loop stable, what is e<sub>ss</sub>, and what does saturation do?', given: 'J = 1, B = 1.',
  steps: ['Characteristic polynomial s³ + 16s² + 64s + 3.5. Routh: 16·64 = 1024 &gt; 3.5 ⇒ <b>stable</b>.', 'Integral action upstream of the disturbance ⇒ <b>e<sub>ss</sub> = 0</b> (the integrator builds up the 40 units needed to cancel D).', 'Without limits the controller would ask for ≈ 640 at t = 0. With |u| ≤ 50 only 10 units are left after cancelling D = 40, so the joint accelerates slowly: <b>much slower rise time</b>. It reaches the reference after ≈ 2 s, as in the lecture plot (the linear loop gets to 90 % in under 1 s, then creeps up slowly because of the pole at −0.056). The integrator winds up while the input is saturated.'],
  ans: 'Stable, e<sub>ss</sub> = 0, saturation slows the rise.', calc: [['pidjoint', 'sat', 'Simulate with saturation'], ['routh', 'pid', 'Routh table']] });
P.push({ id: 'lff', src: 'Control lecture: feedforward', figs: ['l_ff'], title: 'Feedforward for perfect tracking: F(s) = 1/G(s)', kw: 'feedforward tracking f(s) = 1/g(s) js^2 + bs hurwitz (bc + ad)q / (pd + cq)b',
  q: 'With G = q/p, H = c/d, F = a/b in the feedforward structure, derive θ/θ<sup>d</sup>, state the stability condition and the F that gives zero tracking error for G = 1/(Js² + Bs).', given: '',
  steps: ['Summing point: U = Hθ<sup>d</sup> − Hθ + Fθ<sup>d</sup>, θ = GU ⇒ θ(1 + GH) = G(H + F)θ<sup>d</sup>.', 'Substitute the fractions: <b>θ/θ<sup>d</sup> = (bc + ad)q/[(pd + cq)b]</b>.', 'Stable if pd + cq (the feedback loop) and b (the feedforward filter) are Hurwitz.', 'F = 1/G ⇒ G(H + F) = GH + 1 ⇒ θ = θ<sup>d</sup>. For the joint F(s) = Js² + Bs, i.e. the feedforward torque Jθ̈<sup>d</sup> + Bθ̇<sup>d</sup>. Only the disturbance causes an error.'],
  ans: 'F(s) = Js² + Bs gives zero tracking error for any trajectory.', calc: [['loop', 'e16p5', 'Loop with feedforward'], ['loop', 'symFFp', 'Same loop in letters: q = …']] });

P.push({ id: 'nid', src: 'Your notes (Robot MC Guide): inverse dynamic control example', figs: ['n_id'], title: 'Inverse dynamics control of a point-mass link, f = 5 Hz', kw: 'your notes inverse dynamic control example point mass pendulum m l^2 theta mgl cos 5 hz omega 10 pi kp kv computed torque',
  q: 'A link of negligible mass carries a point mass m at distance l: τ = ml²θ̈ + mgl cos θ. Design an inverse-dynamics controller that tracks θ<sub>d</sub>(t) with a critically damped error and bandwidth f = 5 Hz.', given: 'Your handwritten notes, chapter “Inverse dynamic control”.',
  steps: ['Inner loop (model): <b>τ = ml²v + mgl cos θ</b> ⇒ θ̈ = v.', 'Outer loop: v = r − K<sub>v</sub>θ̇ − K<sub>p</sub>θ with r = θ̈<sub>d</sub> + K<sub>v</sub>θ̇<sub>d</sub> + K<sub>p</sub>θ<sub>d</sub> ⇒ ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0.', 'ω<sub>n</sub> = 2πf = <b>10π ≈ 31.42 rad/s</b>; critically damped: <b>K<sub>p</sub> = (10π)² ≈ 987</b>, <b>K<sub>v</sub> = 2·10π ≈ 62.8</b>.', 'Computed at every time instant. To control the exact Cartesian motion use the same equations with x instead of θ (task space).'],
  ans: 'τ = ml²(θ̈<sub>d</sub> + 62.8ė + 987e) + mgl cos θ, error poles at −31.4 (double).', trap: 'With a wrong model (m̂ ≠ m) the error does not go to zero: that is why robust control is needed (try the second preset).',
  calc: [['invdyn', 'notes', 'Simulate the controller'], ['invdyn', 'robust', 'Same with a wrong model'], ['pidjoint', 'notes', 'Gains from ω and ζ']] });
P.push({ id: 'nctd', src: 'Your notes (Robot MC Guide): computed torque, robust control, impedance', figs: ['n_ctd'], title: 'Short theory questions: computed torque, robust control, impedance', kw: 'your notes computed torque feedback linearization decoupled linear system perfect tracking robust compensator inner outer loop control of dynamic behaviour impedance mass spring damper hrc',
  q: 'Typical theory questions from your notes on dynamic control.', given: '',
  steps: ['<b>Computed torque idea?</b> Use the model as the controller, u = D(q)v + H(q, q̇), so the closed loop is q̈ = v: a decoupled linear system, one double integrator per joint.', '<b>Why is perfect tracking possible?</b> With r = q̈<sub>d</sub> + K<sub>v</sub>q̇<sub>d</sub> + K<sub>p</sub>q<sub>d</sub> the error obeys ë + K<sub>v</sub>ė + K<sub>p</sub>e = 0, which decays to 0 for positive gains.', '<b>How to choose K<sub>p</sub>, K<sub>v</sub>?</b> Diagonal matrices; critically damped K<sub>v</sub> = 2ω<sub>n</sub>, K<sub>p</sub> = ω<sub>n</sub>², ω<sub>n</sub> from the required bandwidth.', '<b>What if the model is wrong?</b> q̈ = D⁻¹D̂v + D⁻¹(Ĥ − H) ≠ v: the error does not vanish. Robust control: inner loop = nonlinear interface, outer loop = robust compensator.', '<b>Control of dynamic behaviour?</b> Make the robot respond to external forces like F = Mẍ + Bẋ + Kx (chosen inertia, damping, stiffness): impedance control, important for human-robot collaboration.'],
  ans: 'See the theory chapter on inverse dynamics control.', calc: [] });

P.push({ id: 'e16', src: 'Exam 2016 P5', figs: ['e16c'], title: 'PD + feedforward loop: q(s) form and K_p for |e_ss| ≤ 0.01', kw: '2016 problem 5 pd feedforward 3s + 0.45 plant 1/(3s+0.5) step 2 disturbance 0.2 kp 29.5',
  q: '(1) Derive q(s) = [F(s)q<sup>r</sup> − G(s)D]/N(s). (2) Step reference 2, constant disturbance 0.2: find K<sub>p</sub> so that |e<sub>ss</sub>| ≤ 0.01.', given: 'Controller K<sub>p</sub> + K<sub>d</sub>s on the error, feedforward 3s + 0.45 from q<sup>r</sup>, D subtracted, plant 1/(3s + 0.5).',
  steps: ['Summing point: (q<sup>r</sup> − q)(K<sub>p</sub> + K<sub>d</sub>s) + (3s + 0.45)q<sup>r</sup> − D = q(3s + 0.5).', 'Isolate q: <b>q = [((K<sub>d</sub> + 3)s + K<sub>p</sub> + 0.45)q<sup>r</sup> − D] / [(K<sub>d</sub> + 3)s + K<sub>p</sub> + 0.5]</b>.', 'q<sup>r</sup> − q = (0.05q<sup>r</sup> + D)/[(K<sub>d</sub> + 3)s + K<sub>p</sub> + 0.5] (the feedforward is 0.05 short of 1/G at s = 0).', 'Final value with q<sup>r</sup> = 2/s, D = 0.2/s: e<sub>ss</sub> = (0.1 + 0.2)/(K<sub>p</sub> + 0.5) = 0.3/(K<sub>p</sub> + 0.5) ≤ 0.01 ⇒ <b>K<sub>p</sub> ≥ 29.5</b>.'],
  ans: 'F = (K<sub>d</sub> + 3)s + K<sub>p</sub> + 0.45, G = 1, N = (K<sub>d</sub> + 3)s + K<sub>p</sub> + 0.5; K<sub>p</sub> ≥ 29.5.', calc: [['loop', 'e16p5', 'Loop calculator (solves K_p)'], ['loop', 'symFF', 'Same loop in letters: q = …']] });
P.push({ id: 'e17', src: 'Exam 2017 P5', figs: ['e17c'], title: 'PI loop on the joint 2s² + s: transfer functions and e_ss', kw: '2017 problem 5 pi kp 0.3 ki 0.03 plant 1/(2s^2+s) step 1.5 disturbance 0.1 integrator ess 0',
  q: 'k<sub>p</sub> = 0.3, k<sub>i</sub> = 0.03. (1) q(s) = [F q<sup>r</sup> − G D]/N. (2) Step 1.5 and constant disturbance 0.1: e<sub>ss</sub>?', given: 'Controller (k<sub>p</sub>s + k<sub>i</sub>)/s, D subtracted before the joint 1/(2s² + s).',
  steps: ['q·(2s² + s) = (k<sub>p</sub>s + k<sub>i</sub>)/s·(q<sup>r</sup> − q) − D. Multiply by s: q(2s³ + s² + k<sub>p</sub>s + k<sub>i</sub>) = (k<sub>p</sub>s + k<sub>i</sub>)q<sup>r</sup> − sD.', '<b>F = k<sub>p</sub>s + k<sub>i</sub> = 0.3s + 0.03, G = s, N = 2s³ + s² + 0.3s + 0.03</b> (solution normalises: (0.15s + 0.015)q<sup>r</sup> − 0.5sD over s³ + 0.5s² + 0.15s + 0.015).', 'Stable: all coefficients positive and 1·0.3 &gt; 2·0.03 (Routh).', 'F(0)/N(0) = 1 and G(0) = 0 ⇒ <b>e<sub>ss</sub> = 0</b>: the integrator in the controller removes both the reference and the disturbance error.'],
  ans: 'e<sub>ss</sub> = 0.', calc: [['loop', 'e17p5', 'Loop calculator'], ['routh', 'e17', 'Routh check']] });
P.push({ id: 'e19', src: 'Exam 2019 P5', title: 'DC motor with gearbox n = 1/50: speed TF and P-control e_ss', kw: '2019 problem 5 dc motor gearbox n 1/50 km 0.7 kb 0.7 r 100 jm 0.01 dm 0.003 kp 1.2 0.7/(s+0.79) 0.2381',
  q: 'θ̇<sub>l</sub> = nθ̇<sub>m</sub>, n = 1/50. i<sub>a</sub> = (V<sub>in</sub> − K<sub>b</sub>θ̇<sub>m</sub>)/R, J<sub>m</sub>θ̈<sub>m</sub> + D<sub>m</sub>θ̇<sub>m</sub> = τ<sub>m</sub> − nτ<sub>l</sub>, τ<sub>m</sub> = K<sub>m</sub>i<sub>a</sub>. (1) θ̇<sub>m</sub>/V<sub>in</sub>. Then V<sub>in</sub> = K<sub>P</sub>(θ*<sub>m</sub> − θ<sub>m</sub>), K<sub>P</sub> = 1.2. (2) θ* = 1, τ<sub>l</sub> = 0: e<sub>ss</sub>? (3) θ* = 1.5, τ<sub>l</sub> = 0.1: e<sub>ss</sub>?', given: 'K<sub>m</sub> = 0.7, K<sub>b</sub> = 0.7, R = 100, J<sub>m</sub> = 0.01, D<sub>m</sub> = 0.003.',
  steps: ['J<sub>m</sub>sΩ + D<sub>m</sub>Ω = K<sub>m</sub>(V − K<sub>b</sub>Ω)/R ⇒ θ̇<sub>m</sub>/V = (K<sub>m</sub>/R)/(J<sub>m</sub>s + D<sub>m</sub> + K<sub>m</sub>K<sub>b</sub>/R) = 0.007/(0.01s + 0.0079) = <b>0.7/(s + 0.79)</b>.', 'Position loop: θ<sub>m</sub>/V = 0.7/(s(s + 0.79)) has an integrator ⇒ with τ<sub>l</sub> = 0: <b>e<sub>ss</sub> = 0</b> (solution prints −4.4·10⁻¹⁶).', 'With load: at rest K<sub>m</sub>K<sub>P</sub>e/R = nτ<sub>l</sub> ⇒ e<sub>ss</sub> = nτ<sub>l</sub>R/(K<sub>m</sub>K<sub>P</sub>) = (1/50)(0.1)(100)/(0.7·1.2) = <b>0.2381 rad</b> (independent of θ* = 1.5).'],
  ans: '0.7/(s + 0.79); e<sub>ss</sub> = 0; e<sub>ss</sub> = 0.2381 rad.', trap: 'Here the load enters as nτ<sub>l</sub> with n = 1/50, i.e. τ<sub>l</sub>/r with r = 50. Mixing up n and 1/n gives 595 rad.', calc: [['motor', 'e19p5', 'DC motor calculator']] });
P.push({ id: 'e20', src: 'Exam 2020 P5', figs: ['e20c'], title: 'Direct-drive joint with PI control: q(s) form and e_ss', kw: '2020 problem 5 direct drive pi kp 0.5 ki 0.1 g 1/(0.2s^2+0.8s) tau l 0.1 ess 0 f h n',
  q: 'G = 1/(0.2s² + 0.8s), K = k<sub>p</sub> + k<sub>i</sub>/s, k<sub>p</sub> = 0.5, k<sub>i</sub> = 0.1. (1) q = [Fq* − Hτ<sub>l</sub>]/N. (2) q* = 1 rad, τ<sub>l</sub> = 0.1 Nm: e<sub>ss</sub>?', given: 'τ<sub>l</sub> subtracted from τ<sub>m</sub> before G.',
  steps: ['q(0.2s² + 0.8s) = (k<sub>p</sub> + k<sub>i</sub>/s)(q* − q) − τ<sub>l</sub>; multiply by s.', '<b>F = k<sub>p</sub>s + k<sub>i</sub> = 0.5s + 0.1, H = s, N = 0.2s³ + 0.8s² + 0.5s + 0.1</b> (Matlab: numerator of feedback(K·G, 1) and of feedback(G, K)).', 'Stable: 0.8·0.5 = 0.4 &gt; 0.2·0.1 = 0.02.', 'F(0)/N(0) = 1, H(0) = 0 ⇒ <b>e<sub>ss</sub> = 0</b> (integrator in the controller).'],
  ans: 'e<sub>ss</sub> = 0.', calc: [['loop', 'e20p5', 'Loop calculator'], ['routh', 'e20', 'Routh check']] });
P.push({ id: 'w25', src: 'Exam Winter 2025 Q5.1–5.2 · Re-exam May 2025 Q5.1–5.2', title: 'Motor with electrical dynamics, n = 20: number of poles and P-control e_ss', kw: 'winter 2025 may 2025 q5.1 q5.2 motor control poles lm 0.001 rm 0.9 km 0.12 ki 0.12 jm 0.08 dm 0.027 jl 0.18 n 20 kp 3.78 1.5 0.05 steady state error',
  q: 'L<sub>m</sub> = 0.001 H, R<sub>m</sub> = 0.9 Ω, K<sub>m</sub> = 0.12 Vs/rad (back emf), K<sub>i</sub> = 0.12 Nm/A (torque constant), J<sub>m</sub> = 0.08, D<sub>m</sub> = 0.027, J<sub>l</sub> = 0.18, rigid gear θ<sub>m</sub> = nθ<sub>l</sub>, n = 20. Q5.1: how many poles characterise the electromechanical dynamics? Q5.2: P controller k<sub>p</sub> = 3.78, θ*<sub>m</sub> = 1.5 rad, τ<sub>l</sub> = 0.05 Nm: e<sub>ss</sub>? Options 0 / infinite / 0.575 rad / ≈ 0.21 rad / −0.0128 rad / ≈ 0.075 m / ≈ 0.01 rad.', given: 'The symbols are swapped on purpose: here K<sub>m</sub> is the back-emf constant and K<sub>i</sub> the torque constant.',
  steps: ['J<sub>eff</sub> = J<sub>m</sub> + J<sub>l</sub>/n² = 0.08 + 0.18/400 = 0.08045.', 'θ<sub>m</sub>/V = K<sub>i</sub>/(s[(L<sub>m</sub>s + R<sub>m</sub>)(J<sub>eff</sub>s + D<sub>m</sub>) + K<sub>m</sub>K<sub>i</sub>]): poles 0, −0.535, −899.8 ⇒ <b>3 poles (C)</b> (integrator + mechanical + electrical). The speed TF ω/V alone has 2.', 'Q5.2 at rest: torque balance K<sub>i</sub>·k<sub>p</sub>e/R<sub>m</sub> = τ<sub>l</sub>/n ⇒ e<sub>ss</sub> = τ<sub>l</sub>R<sub>m</sub>/(n K<sub>i</sub> k<sub>p</sub>) = 0.05·0.9/(20·0.12·3.78) = <b>0.0050 rad</b>.', 'The closest option is “approximately 0.01 rad” (G). “0” would need integral action; “0.075 m” has the wrong unit.'],
  ans: 'Q5.1: 3 poles (C). Q5.2: e<sub>ss</sub> ≈ 0.005 rad → most likely “approximately 0.01 rad” (G).', trap: 'No answer key for these exams is in the course files: Q5.2 is our best reading. Q5.1 could also be read as 2 if the question counts the speed dynamics only.', calc: [['motor', 'w25q5', 'DC motor calculator']] });

G.GUIDE = G.GUIDE || {};
G.GUIDE.ctrl = { title: 'Control guide', sections: S, problems: P, lead: 'Theory from the control lecture (independent joint control), the linear-control recap and your own handwritten notes on inverse dynamics control, then every control problem from the week 7 exercises, the lecture examples, your notes and the exams 2016, 2017, 2019, 2020, Winter 2025 and May 2025, each with a worked solution and buttons that open a calculator with the numbers filled in. Type in the filter to narrow everything on this page; the search box at the top searches the whole handbook.', ph: 'Filter this guide, e.g. PID, motor, e_ss, Routh, 2016…' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
