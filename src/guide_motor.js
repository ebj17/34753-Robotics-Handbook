/* Motor control guide: independent joint model and controllers (maths in LaTeX, rendered with the inlined KaTeX) */
(function (G) {
'use strict';
const S = [], P = [];
const T = String.raw; // keeps LaTeX backslashes as written

/* ------------------------------------------------------------------ THEORY */
S.push({ id: 'mnot', title: 'Notation translator: exam symbols vs slide symbols (identify by SI units)', kw: 'notation symbols units exam slide translator km kb ki torque constant back emf lm rm jm dm bm jl n r gear ratio swapped on purpose si units henry ohm', html: T`
<p>The exam changes the symbols on purpose. Identify every constant by its SI unit, not by its letter.</p>
<table class="grid">
<tr><th>Exam symbol</th><th>Slide symbol</th><th>Meaning</th><th>Units</th><th>How to recognise it</th></tr>
<tr><td>\(L_m\)</td><td>\(L\)</td><td>Armature inductance</td><td>\(\mathrm{H}\)</td><td>Henry; sits in \((Ls + R)\)</td></tr>
<tr><td>\(R_m\)</td><td>\(R\)</td><td>Armature resistance</td><td>\(\Omega\)</td><td>Ohm</td></tr>
<tr><td>\(K_m\) (V·s/rad)</td><td>\(K_b\)</td><td>Back-EMF constant</td><td>\(\mathrm{V\,s/rad}\)</td><td>Volts → feedback path</td></tr>
<tr><td>\(K_i\) (N·m/A)</td><td>\(K_m\)</td><td>Torque constant</td><td>\(\mathrm{N\,m/A}\)</td><td>Amps → current to torque</td></tr>
<tr><td>\(J_m\)</td><td>\(J_m\)</td><td>Motor inertia</td><td>\(\mathrm{kg\,m^2}\)</td><td>Multiplies \(s\) in \((Js + B)\)</td></tr>
<tr><td>\(D_m\)</td><td>\(B_m\)</td><td>Viscous damping</td><td>\(\mathrm{kg\,m^2/s} = \mathrm{N\,m\,s/rad}\)</td><td>Constant term in \((Js + B)\)</td></tr>
<tr><td>\(J_l\)</td><td>(inside \(\tau_l\))</td><td>Load inertia</td><td>\(\mathrm{kg\,m^2}\)</td><td>Load side</td></tr>
<tr><td>\(n\)</td><td>\(r\)</td><td>Gear ratio, \(\theta_m = n\,\theta_l\)</td><td>–</td><td>Scales the load torque</td></tr>
<tr><td>\(\tau_l\)</td><td>\(\tau_l\)</td><td>Load / disturbance torque</td><td>\(\mathrm{N\,m}\)</td><td>Second summing junction</td></tr>
</table>
<div class="trap"><b>Warning.</b> Exam \(K_m\) = slide \(K_b\). In SI units both constants have the same number, so only the units tell them apart.</div>
<h3>Helper symbols (not in the slides)</h3>
<p>Load inertia reflected through the gear. Always include it when \(J_l\) is given:</p>
\[ J_{eff} = J_m + \frac{J_l}{n^2} \]
<p>Load-side damping reflected through the gear (only if a load damping \(B_l\) is given):</p>
\[ B_{mech} = B_m + \frac{B_l}{n^2} \]
<p>In the reduced model the back-EMF acts as electrical damping:</p>
\[ B_{tot} = B_{mech} + \frac{K_b K_m}{R} \]
<p>Electrical time constant (seconds):</p>
\[ T_e = \frac{L}{R} \]
<p>Mechanical time constant (seconds, not a torque):</p>
\[ T_{mech} = \frac{R\,J_{eff}}{R\,B_m + K_b K_m} \]
<p>DC gain from voltage to <b>speed</b> (rad/s per V):</p>
\[ K_{dc} = \frac{K_m}{R\,B_m + K_b K_m} \]
<h3>Why \(J_l\) “disappears” from the slide transfer function</h3>
<p>In the slides the load inertia is hidden inside the load torque:</p>
\[ \tau_l = J_l\,\ddot{\theta}_l + \tau_{dist} \]
<p>Moving the \(J_l\) term to the left-hand side of the motor equation gives \(J_{eff}\).</p>
<p>A transfer function takes one input at a time (the other inputs are set to zero). That is why \(\tau_l\) does not appear in \(\Theta_m/V\). It does <b>not</b> mean that the load does not matter.</p>` });

S.push({ id: 'mopen', title: 'Open-loop models: full and reduced motor transfer functions (slide notation)', kw: 'open loop model transfer function full reduced electrical dynamics l/r negligible denominator d(s) theta_m/v theta_m/tau_l speed omega superposition poles counting standard form kdc tmech', html: T`
<h3>Full model (use when the question says “non-negligible electrical dynamics”)</h3>
<p>Common denominator:</p>
\[ D(s) = s\left[(Ls + R)(J_{eff}s + B_m) + K_b K_m\right] \]
<p>Angle from voltage:</p>
\[ \frac{\Theta_m(s)}{V(s)} = \frac{K_m}{D(s)} \]
<p>Angle from load torque:</p>
\[ \frac{\Theta_m(s)}{\tau_l(s)} = \frac{-(Ls + R)/r}{D(s)} \]
<p>Speed from voltage (drop the \(1/s\)):</p>
\[ \frac{\Omega_m(s)}{V(s)} = \frac{K_m}{(Ls + R)(J_{eff}s + B_m) + K_b K_m} \]
<h3>Reduced model (\(L/R \approx 0\))</h3>
<p>Set \(L = 0\) and divide numerator and denominator by \(R\):</p>
\[ \frac{\Theta_m(s)}{V(s)} = \frac{K_m/R}{s\left[J_{eff}s + B_m + K_b K_m/R\right]} \]
\[ \frac{\Theta_m(s)}{\tau_l(s)} = \frac{-1/r}{s\left[J_{eff}s + B_m + K_b K_m/R\right]} \]
<p>Standard form, with \(K_{dc}\) and \(T_{mech}\) from the notation chapter:</p>
\[ \frac{\Theta_m(s)}{V(s)} = \frac{K_{dc}}{s\,(T_{mech}s + 1)} \]
<h3>Superposition</h3>
<p>Add the <b>responses</b>, never the transfer functions (they have different units):</p>
\[ \Theta_m(s) = G_V(s)\,V(s) + G_\tau(s)\,\tau_l(s) \]
<p>where each transfer function is found with the other input set to zero:</p>
\[ G_V(s) = \left.\frac{\Theta_m(s)}{V(s)}\right|_{\tau_l = 0} \]
\[ G_\tau(s) = \left.\frac{\Theta_m(s)}{\tau_l(s)}\right|_{V = 0} \]
<p>The poles are the roots of</p>
\[ D(s) = 0 \]
<p>They belong to the system, not to any one input.</p>
<h3>Counting poles</h3>
<table class="grid">
<tr><th>Model</th><th>Output</th><th>Number of poles</th></tr>
<tr><td>Full</td><td>angle \(\theta_m\)</td><td>3</td></tr>
<tr><td>Full</td><td>speed \(\dot{\theta}_m\)</td><td>2</td></tr>
<tr><td>Reduced</td><td>angle \(\theta_m\)</td><td>2</td></tr>
<tr><td>Reduced</td><td>speed \(\dot{\theta}_m\)</td><td>1</td></tr>
</table>
<p>The worked example is exam Q5.1 under <a href="#g/motor/mq51">Solved problems</a>.</p>` });

S.push({ id: 'mclosed', title: 'Closed-loop method: works for any controller (P, PD, PI, PID, feedforward)', kw: 'closed loop method controller substitution p pd pi pid feedforward error e = theta_d - theta_m final value theorem step ramp characteristic polynomial closed loop poles general result c(s) f(s)', html: T`
<p>This chapter uses the exam names: \(K_i\) = torque constant, \(K_m\) = back-EMF constant, \(D_m\) = damping.</p>
<h3>1. Write the open-loop superposition</h3>
\[ D(s) = s\left[(L_m s + R_m)(J_{eff}s + D_m) + K_m K_i\right] \]
\[ \Theta_m(s) = \frac{K_i}{D(s)}\,V(s) - \frac{(L_m s + R_m)/n}{D(s)}\,\tau_l(s) \]
<h3>2. Substitute the controller for \(V(s)\)</h3>
<p>P:</p>
\[ V = k_p\,(\Theta_d - \Theta_m) \]
<p>PD:</p>
\[ V = (k_p + k_d s)(\Theta_d - \Theta_m) \]
<p>PI:</p>
\[ V = \left(k_p + \frac{k_i}{s}\right)(\Theta_d - \Theta_m) \]
<p>PID:</p>
\[ V = \left(k_p + k_d s + \frac{k_i}{s}\right)(\Theta_d - \Theta_m) \]
<p>PD + feedforward:</p>
\[ V = (k_p + k_d s)(\Theta_d - \Theta_m) + F(s)\,\Theta_d \]
<p>with the feedforward equal to the inverse plant:</p>
\[ F(s) = \frac{1}{G_V(s)} = \frac{D(s)}{K_i} \]
<h3>3. Rearrange to isolate the error</h3>
\[ E(s) = \Theta_d(s) - \Theta_m(s) \]
<h3>4. Insert the input shapes</h3>
<p>Step:</p>
\[ \Theta_d(s) = \frac{A}{s} \]
<p>Ramp:</p>
\[ \Theta_d(s) = \frac{A}{s^2} \]
<h3>5. Final value theorem</h3>
\[ e_{ss} = \lim_{s \to 0} s\,E(s) \]
<p>Only valid when the closed loop is stable.</p>
<h3>General rearranged result</h3>
<p>Write the controller as a feedback part \(C(s)\) and a feedforward part \(F(s)\) (\(F = 0\) if there is none):</p>
\[ V = C(s)\,E(s) + F(s)\,\Theta_d(s) \]
<p>Then</p>
\[ E(s) = \frac{D(s) - K_i F(s)}{D(s) + K_i C(s)}\,\Theta_d(s) + \frac{(L_m s + R_m)/n}{D(s) + K_i C(s)}\,\tau_l(s) \]
<p>The closed-loop poles are the roots of</p>
\[ D(s) + K_i C(s) = 0 \]
<p>If \(C\) contains \(k_i/s\), multiply by \(s\) first so the equation is a polynomial.</p>` });

S.push({ id: 'mpder', title: 'Full derivation for a P controller, step by step', kw: 'derivation p controller proportional step by step substitute multiply collect delta(s) error limit integrator d(0) = 0 reference vanishes disturbance error', html: T`
<p><b>Substitute</b> the P controller into the open-loop superposition:</p>
\[ \Theta_m = \frac{K_i}{D(s)}\,k_p(\Theta_d - \Theta_m) - \frac{(L_m s + R_m)/n}{D(s)}\,\tau_l \]
<p><b>Multiply</b> both sides by \(D(s)\):</p>
\[ D(s)\,\Theta_m = K_i k_p\,\Theta_d - K_i k_p\,\Theta_m - \frac{L_m s + R_m}{n}\,\tau_l \]
<p><b>Collect</b> the \(\Theta_m\) terms on the left:</p>
\[ \left(D(s) + K_i k_p\right)\Theta_m = K_i k_p\,\Theta_d - \frac{L_m s + R_m}{n}\,\tau_l \]
<p><b>Define</b> the closed-loop characteristic polynomial:</p>
\[ \Delta(s) = D(s) + K_i k_p \]
<p>So the output is</p>
\[ \Theta_m = \frac{K_i k_p}{\Delta(s)}\,\Theta_d - \frac{(L_m s + R_m)/n}{\Delta(s)}\,\tau_l \]
<p><b>Form the error</b> \(E = \Theta_d - \Theta_m\), using \(\Delta(s) - K_i k_p = D(s)\):</p>
\[ E(s) = \frac{D(s)}{\Delta(s)}\,\Theta_d + \frac{(L_m s + R_m)/n}{\Delta(s)}\,\tau_l \]
<p><b>Insert</b> a step reference and a step disturbance:</p>
\[ \Theta_d = \frac{A}{s} \]
\[ \tau_l = \frac{\tau_0}{s} \]
<p><b>Take the limit</b>:</p>
\[ e_{ss} = \lim_{s \to 0} s\,E(s) = \frac{D(0)}{\Delta(0)}\,A + \frac{R_m/n}{\Delta(0)}\,\tau_0 \]
<p>The integrator makes</p>
\[ D(0) = 0 \]
<p>and therefore</p>
\[ \Delta(0) = K_i k_p \]
<div class="answer">The reference term vanishes because \(D(0) = 0\) (the integrator in the plant). A step reference alone gives zero error. Only the disturbance is left: \[ e_{ss} = \frac{R_m\,\tau_0}{n\,K_i\,k_p} \]</div>` });

S.push({ id: 'mess', title: 'Steady-state errors for each controller (step, ramp, disturbance)', kw: 'steady state error table p pd pi pid feedforward step ramp disturbance tau_0 e_ss = 0 ramp error is e = v/kp', html: T`
<p>Inputs: step reference \(\Theta_d = A/s\), step disturbance \(\tau_l = \tau_0/s\).</p>
<p><b>P or PD</b> (step reference + step disturbance):</p>
\[ e_{ss} = \frac{R_m\,\tau_0}{n\,K_i\,k_p} \]
<p><b>PI or PID</b> (step reference + step disturbance):</p>
\[ e_{ss} = 0 \]
<p><b>PD + feedforward</b> (the reference term cancels for <i>any</i> reference, because \(D(s) - K_i F(s) = 0\)):</p>
\[ e_{ss} = \frac{R_m\,\tau_0}{n\,K_i\,k_p} \]
<p><b>Ramp</b> \(\Theta_d = A/s^2\), P or PD, no disturbance:</p>
\[ e_{ss} = \frac{(R_m D_m + K_m K_i)\,A}{K_i\,k_p} \]
<p>This comes from</p>
\[ \lim_{s \to 0} \frac{D(s)}{s} = R_m D_m + K_m K_i \]
<p><b>Ramp</b> with PI, PID or feedforward:</p>
\[ e_{ss} = 0 \]
<h3>Is \(e = V/k_p\)?</h3>
<ul>
<li>Always, with a pure P controller (\(V = k_p e\) by definition).</li>
<li>With PD only at steady state, where \(\dot{\theta}_m = 0\) so the \(k_d\) term is zero.</li>
<li>Not during transients when \(k_d \neq 0\).</li>
<li>Not with PI or PID: the integral term supplies the voltage while \(e_{ss} = 0\).</li>
</ul>` });

S.push({ id: 'mconv', title: 'Convention note: torque-input loop (controller slides) vs voltage-input loop', kw: 'convention controller slides torque version voltage version u torque 1/(s(js+b)) disturbance d e_ss = d/kp pd characteristic polynomial pid stability ki < (b+kd)kp/j design kp = j omega^2 kd = 2 omega j zeta - b units of kp v/rad n m/rad', html: T`
<p>From page 16 onwards the controller slides use a simplified loop. The controller output \(U\) is a <b>torque</b> going straight into the plant, and the disturbance \(D\) enters directly:</p>
\[ \Theta(s) = \frac{1}{s\,(Js + B)}\left(U(s) - D(s)\right) \]
<p>Step disturbance error with P or PD (slide p. 21):</p>
\[ e_{ss} = \frac{D}{K_p} \]
<p>PD characteristic polynomial:</p>
\[ Js^2 + (B + K_d)\,s + K_p = 0 \]
<p>PID characteristic polynomial:</p>
\[ Js^3 + (B + K_d)\,s^2 + K_p\,s + K_i = 0 \]
<p>PID is stable if</p>
\[ K_i < \frac{(B + K_d)\,K_p}{J} \]
<p>PD design for a chosen natural frequency \(\omega\) and damping ratio \(\zeta\):</p>
\[ K_p = J\,\omega^2 \]
\[ K_d = 2\,\omega\,J\,\zeta - B \]
<p>This is the same method as the voltage version, with these quantities absorbed:</p>
\[ U = \frac{K_m}{R}\,V \]
\[ D = \frac{\tau_l}{r} \]
<p>Check the units of \(k_p\) in the question to see which convention applies:</p>
<ul>
<li>\(k_p\) in V/rad → voltage version.</li>
<li>\(k_p\) in N·m/rad → torque version.</li>
</ul>
<p>Exam Q5.2 (\(k_p = 3.78\), \(\tau_l = 0.05\) N·m) is read with the torque version: see <a href="#g/motor/mq52">the solved problem</a>, which also shows the other readings.</p>` });

/* ------------------------------------------------------------------ PROBLEMS */
P.push({ id: 'mq51', src: 'Exam Winter 2025 Q5.1 · Re-exam May 2025 Q5.1', title: 'Number of poles of a motor with non-negligible electrical dynamics, n = 20', kw: 'winter 2025 may 2025 q5.1 poles electromechanical dynamics lm 0.001 rm 0.9 km 0.12 ki 0.12 jm 0.08 dm 0.027 jl 0.18 n 20 three poles answer c',
  q: 'Motor with non-negligible electrical dynamics: \\(L_m = 0.001\\) H, \\(R_m = 0.9\\) Ω, \\(K_m = 0.12\\) V·s/rad, \\(K_i = 0.12\\) N·m/A, \\(J_m = 0.08\\) kg·m², \\(D_m = 0.027\\) kg·m²/s, load inertia \\(J_l = 0.18\\) kg·m², rigid gear \\(\\theta_m = n\\,\\theta_l\\) with \\(n = 20\\). How many poles characterise the electromechanical dynamics of the motor? Options: A. 1, B. 2, C. 3, D. 4.',
  given: 'Translated to slide symbols: \\(L = 0.001\\), \\(R = 0.9\\), \\(K_b = 0.12\\), \\(K_m = 0.12\\), \\(B_m = 0.027\\), \\(J_m = 0.08\\), \\(J_l = 0.18\\), \\(r = n = 20\\).',
  steps: [
    T`Reflect the load inertia through the gear: \[ J_{eff} = J_m + \frac{J_l}{n^2} \] \[ J_{eff} = 0.08 + \frac{0.18}{400} = 0.08045\ \mathrm{kg\,m^2} \]`,
    T`“Non-negligible electrical dynamics” means the full model: \[ D(s) = s\left[(Ls + R)(J_{eff}s + B_m) + K_b K_m\right] \]`,
    T`Insert the numbers: \[ D(s) = s\left[(0.001s + 0.9)(0.08045s + 0.027) + 0.0144\right] \] \[ D(s) = s\left(8.045\cdot 10^{-5}\,s^2 + 0.072432\,s + 0.0387\right) \]`,
    T`Roots of \(D(s) = 0\): \[ s_1 = 0 \] \[ s_2 \approx -0.53\ \mathrm{rad/s} \] \[ s_3 \approx -900\ \mathrm{rad/s} \]`,
    T`Check with the time constants: the slow pole is close to \(-1/T_{mech}\) and the fast one to \(-1/T_e\): \[ T_{mech} = \frac{0.9 \cdot 0.08045}{0.9 \cdot 0.027 + 0.0144} = 1.871\ \mathrm{s} \] \[ T_e = \frac{0.001}{0.9} = 1.11\ \mathrm{ms} \]`,
    T`Integrator + mechanical pole + electrical pole: <b>3 poles</b>. The speed transfer function \(\Omega_m/V\) alone would have 2.`],
  ans: T`3 poles: \(0\), \(\approx -0.53\) and \(\approx -900\) rad/s. Answer C.`,
  trap: 'No answer key for this exam is in the course files. If the question meant the speed dynamics only, the count would be 2 (B); “non-negligible electrical dynamics” plus a position controller in Q5.2 points to the angle model, i.e. 3.',
  calc: [['motor', 'w25q5', 'DC motor calculator with these numbers']] });

P.push({ id: 'mq52', src: 'Exam Winter 2025 Q5.2 · Re-exam May 2025 Q5.2', title: 'P position control, k_p = 3.78, load torque 0.05 N·m: steady-state error', kw: 'winter 2025 may 2025 q5.2 proportional position controller kp 3.78 step 1.5 rad disturbance 0.05 nm steady state error approximately 0.01 rad torque version voltage version answer g',
  q: 'Same motor as Q5.1. Implement a proportional position controller with \\(k_p = 3.78\\). Step reference \\(\\theta^*_m = 1.5\\) rad, the load is subject to an external disturbance torque \\(\\tau_l = 0.05\\) N·m. The steady-state error is: A. 0, B. infinite, C. 0.575 rad, D. ≈ 0.21 rad, E. −0.0128 rad, F. ≈ 0.075 m, G. ≈ 0.01 rad.',
  given: 'The question gives no units for \\(k_p\\).',
  steps: [
    T`The reference part of the error is zero for a P controller, because the plant has an integrator: \[ D(0) = 0 \] So the step size \(1.5\) rad does not matter.`,
    T`<b>Torque version</b> (controller slides, \(k_p\) read as N·m/rad, \(\tau_l\) entering directly as \(D\)): \[ e_{ss} = \frac{D}{K_p} \] \[ e_{ss} = \frac{0.05}{3.78} \approx 0.013\ \mathrm{rad} \]`,
    T`<b>Voltage version</b> (\(k_p\) read as V/rad, load torque reflected through the gear): \[ e_{ss} = \frac{R_m\,\tau_l}{n\,K_i\,k_p} \] \[ e_{ss} = \frac{0.9 \cdot 0.05}{20 \cdot 0.12 \cdot 3.78} \approx 0.005\ \mathrm{rad} \]`,
    T`Both readings are closest to option G, “approximately 0.01 rad”. Option A would need integral action, and option F has the wrong unit (m).`],
  ans: T`\(e_{ss} \approx 0.01\) rad. Answer G.`,
  trap: T`<b>Check before relying on this.</b> The 0.013 rad figure only follows if \(\tau_l\) acts on the motor shaft without the gear. If the torque version is used with \(D = \tau_l/r\) and \(K_p = (K_m/R)\,k_p\), as the convention note says, it gives the same 0.005 rad as the voltage version: \[ K_p = \frac{0.12}{0.9} \cdot 3.78 = 0.504 \] \[ e_{ss} = \frac{0.05/20}{0.504} \approx 0.005\ \mathrm{rad} \] Using the torque version with \(D = \tau_l/n\) but \(k_p = 3.78\) N·m/rad gives \(0.0025/3.78 \approx 0.0007\) rad, which would be closest to option A instead. No answer key is in the course files.`,
  calc: [['motor', 'w25q5', 'DC motor calculator with these numbers'], ['pidjoint', '', 'PD / PID joint designer']] });

G.GUIDE = G.GUIDE || {};
G.GUIDE.motor = { title: 'Motor Control — Independent Joint Model & Controllers', sections: S, problems: P, lead: 'The DC motor joint model in slide notation and in the exam’s swapped notation, the open-loop transfer functions, one closed-loop method that works for every controller, the steady-state errors and the torque-input convention of the controller slides, with exam Q5.1 and Q5.2 worked through. Type in the filter to narrow this page; the search box at the top searches the whole handbook.', ph: 'Filter this guide, e.g. poles, PID, ramp, K_i, Q5.2…' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
