/* Maths formula reference: everything a 34753 exam leans on, by topic (LaTeX rendered with the inlined KaTeX) */
(function (G) {
'use strict';
const S = [];
const T = String.raw; // keeps LaTeX backslashes as written

/* ------------------------------------------------------------------ ANGLES */
S.push({ id: 'fang', title: 'Angles, units and the unit circle', kw: 'degrees radians conversion deg rad rpm hz frequency unit circle exact values table 30 45 60 90 sqrt quadrant signs astc calculator mode', html: T`
<h3>Degrees and radians</h3>
\[ \theta_{rad} = \theta_{deg} \cdot \frac{\pi}{180} \]
\[ \theta_{deg} = \theta_{rad} \cdot \frac{180}{\pi} \]
\[ 1\ \mathrm{rad} \approx 57.2958^\circ \]
\[ 1^\circ \approx 0.017453\ \mathrm{rad} \]
<h3>Speeds and frequencies</h3>
\[ \omega\ [\mathrm{rad/s}] = \mathrm{rpm} \cdot \frac{2\pi}{60} \]
\[ \omega = 2\pi f \]
\[ T_{period} = \frac{1}{f} \]
<h3>Exact values</h3>
<table class="grid">
<tr><th>deg</th><th>rad</th><th>sin</th><th>cos</th><th>tan</th></tr>
<tr><td>0°</td><td>\(0\)</td><td>\(0\)</td><td>\(1\)</td><td>\(0\)</td></tr>
<tr><td>30°</td><td>\(\pi/6 \approx 0.5236\)</td><td>\(1/2\)</td><td>\(\sqrt3/2 \approx 0.8660\)</td><td>\(1/\sqrt3 \approx 0.5774\)</td></tr>
<tr><td>45°</td><td>\(\pi/4 \approx 0.7854\)</td><td>\(\sqrt2/2 \approx 0.7071\)</td><td>\(\sqrt2/2 \approx 0.7071\)</td><td>\(1\)</td></tr>
<tr><td>60°</td><td>\(\pi/3 \approx 1.0472\)</td><td>\(\sqrt3/2 \approx 0.8660\)</td><td>\(1/2\)</td><td>\(\sqrt3 \approx 1.7321\)</td></tr>
<tr><td>90°</td><td>\(\pi/2 \approx 1.5708\)</td><td>\(1\)</td><td>\(0\)</td><td>undefined</td></tr>
<tr><td>120°</td><td>\(2\pi/3 \approx 2.0944\)</td><td>\(\sqrt3/2\)</td><td>\(-1/2\)</td><td>\(-\sqrt3\)</td></tr>
<tr><td>135°</td><td>\(3\pi/4 \approx 2.3562\)</td><td>\(\sqrt2/2\)</td><td>\(-\sqrt2/2\)</td><td>\(-1\)</td></tr>
<tr><td>150°</td><td>\(5\pi/6 \approx 2.6180\)</td><td>\(1/2\)</td><td>\(-\sqrt3/2\)</td><td>\(-1/\sqrt3\)</td></tr>
<tr><td>180°</td><td>\(\pi \approx 3.1416\)</td><td>\(0\)</td><td>\(-1\)</td><td>\(0\)</td></tr>
<tr><td>270° (= −90°)</td><td>\(3\pi/2 \approx 4.7124\)</td><td>\(-1\)</td><td>\(0\)</td><td>undefined</td></tr>
</table>
<h3>Signs by quadrant</h3>
<table class="grid">
<tr><th>Quadrant</th><th>Angle</th><th>Positive</th></tr>
<tr><td>I</td><td>0° to 90°</td><td>sin, cos, tan</td></tr>
<tr><td>II</td><td>90° to 180°</td><td>sin only</td></tr>
<tr><td>III</td><td>180° to 270°</td><td>tan only</td></tr>
<tr><td>IV</td><td>270° to 360°</td><td>cos only</td></tr>
</table>
<div class="trap"><b>Calculator mode.</b> Check DEG vs RAD before every trig evaluation. Derivatives, Taylor series and small-angle approximations only hold with angles in radians.</div>` });

/* ------------------------------------------------------------------ TRIG IDENTITIES */
S.push({ id: 'ftrig', title: 'Trigonometric identities: Pythagorean, sum, double and half angle', kw: 'trig identities trigonometry pythagorean sin^2 cos^2 sum difference compound angle double angle half angle power reduction product to sum sum to product shift symmetry even odd c12 s12 shorthand sec csc cot tan', html: T`
<h3>Basic definitions and Pythagorean identities</h3>
\[ \tan\theta = \frac{\sin\theta}{\cos\theta} \]
\[ \sin^2\theta + \cos^2\theta = 1 \]
\[ 1 + \tan^2\theta = \frac{1}{\cos^2\theta} = \sec^2\theta \]
\[ 1 + \cot^2\theta = \frac{1}{\sin^2\theta} = \csc^2\theta \]
<h3>Symmetry and shifts</h3>
\[ \sin(-\theta) = -\sin\theta \]
\[ \cos(-\theta) = \cos\theta \]
\[ \sin(\theta + 90^\circ) = \cos\theta \]
\[ \cos(\theta + 90^\circ) = -\sin\theta \]
\[ \sin(180^\circ - \theta) = \sin\theta \]
\[ \cos(180^\circ - \theta) = -\cos\theta \]
\[ \sin(\theta + 180^\circ) = -\sin\theta \]
\[ \cos(\theta + 180^\circ) = -\cos\theta \]
<h3>Sum and difference (the c12, s12 terms in forward kinematics)</h3>
\[ \sin(a \pm b) = \sin a\cos b \pm \cos a\sin b \]
\[ \cos(a \pm b) = \cos a\cos b \mp \sin a\sin b \]
\[ \tan(a \pm b) = \frac{\tan a \pm \tan b}{1 \mp \tan a\tan b} \]
<p>Robotics shorthand:</p>
\[ c_1 = \cos\theta_1,\quad s_1 = \sin\theta_1 \]
\[ c_{12} = \cos(\theta_1+\theta_2) = c_1c_2 - s_1s_2 \]
\[ s_{12} = \sin(\theta_1+\theta_2) = s_1c_2 + c_1s_2 \]
<h3>Double angle</h3>
\[ \sin 2a = 2\sin a\cos a \]
\[ \cos 2a = \cos^2 a - \sin^2 a \]
\[ \cos 2a = 2\cos^2 a - 1 = 1 - 2\sin^2 a \]
\[ \tan 2a = \frac{2\tan a}{1 - \tan^2 a} \]
<h3>Power reduction and half angle</h3>
\[ \cos^2 a = \frac{1 + \cos 2a}{2} \]
\[ \sin^2 a = \frac{1 - \cos 2a}{2} \]
\[ \sin\frac{a}{2} = \pm\sqrt{\frac{1 - \cos a}{2}} \]
\[ \cos\frac{a}{2} = \pm\sqrt{\frac{1 + \cos a}{2}} \]
\[ \tan\frac{a}{2} = \frac{\sin a}{1 + \cos a} = \frac{1 - \cos a}{\sin a} \]
<h3>Product to sum</h3>
\[ \sin a\cos b = \tfrac12\left[\sin(a+b) + \sin(a-b)\right] \]
\[ \cos a\cos b = \tfrac12\left[\cos(a-b) + \cos(a+b)\right] \]
\[ \sin a\sin b = \tfrac12\left[\cos(a-b) - \cos(a+b)\right] \]
<h3>Sum to product</h3>
\[ \sin a + \sin b = 2\sin\frac{a+b}{2}\cos\frac{a-b}{2} \]
\[ \cos a + \cos b = 2\cos\frac{a+b}{2}\cos\frac{a-b}{2} \]
\[ \cos a - \cos b = -2\sin\frac{a+b}{2}\sin\frac{a-b}{2} \]` });

S.push({ id: 'fsolve', title: 'Solving trig equations and triangles: atan2, law of cosines, a cos + b sin = c', kw: 'atan2 arctan quadrant inverse trig acos asin range ambiguity elbow up down law of cosines law of sines triangle pythagoras soh cah toa harmonic addition a cos theta + b sin theta = c inverse kinematics two link planar ik solve', html: T`
<h3>atan2 and its quadrants</h3>
<p>\(\operatorname{atan2}(y, x)\) is the angle of the point \((x, y)\), in \((-180^\circ, 180^\circ]\). Always <b>y first</b>.</p>
<table class="grid">
<tr><th>Case</th><th>atan2(y, x)</th></tr>
<tr><td>\(x \gt 0\)</td><td>\(\arctan(y/x)\)</td></tr>
<tr><td>\(x \lt 0,\ y \ge 0\)</td><td>\(\arctan(y/x) + 180^\circ\)</td></tr>
<tr><td>\(x \lt 0,\ y \lt 0\)</td><td>\(\arctan(y/x) - 180^\circ\)</td></tr>
<tr><td>\(x = 0,\ y \gt 0\)</td><td>\(+90^\circ\)</td></tr>
<tr><td>\(x = 0,\ y \lt 0\)</td><td>\(-90^\circ\)</td></tr>
<tr><td>\(x = 0,\ y = 0\)</td><td>undefined (singular configuration)</td></tr>
</table>
\[ \operatorname{atan2}(k y, k x) = \operatorname{atan2}(y, x) \quad \text{only for } k \gt 0 \]
<div class="trap"><b>Ranges of the calculator buttons.</b> \(\arctan\) gives \((-90^\circ, 90^\circ)\), so it loses the quadrant. \(\arccos\) gives \([0^\circ, 180^\circ]\), so it loses the sign (both \(\pm\theta\) have the same cosine). \(\arcsin\) gives \([-90^\circ, 90^\circ]\); \(\theta\) and \(180^\circ - \theta\) have the same sine. Use atan2 of a sine and a cosine whenever you have both.</div>
<p>From a cosine value \(D\) to both solutions (elbow up / down):</p>
\[ \theta = \operatorname{atan2}\!\left(\pm\sqrt{1 - D^2},\ D\right) \]
<h3>Right triangles</h3>
\[ c^2 = a^2 + b^2 \]
\[ \sin\theta = \frac{\text{opp}}{\text{hyp}},\quad \cos\theta = \frac{\text{adj}}{\text{hyp}},\quad \tan\theta = \frac{\text{opp}}{\text{adj}} \]
<h3>Any triangle (side \(a\) opposite angle \(\alpha\), etc.)</h3>
<p>Law of cosines:</p>
\[ c^2 = a^2 + b^2 - 2ab\cos\gamma \]
\[ \gamma = \arccos\frac{a^2 + b^2 - c^2}{2ab} \]
<p>Law of sines:</p>
\[ \frac{a}{\sin\alpha} = \frac{b}{\sin\beta} = \frac{c}{\sin\gamma} \]
<p>Angles sum and area:</p>
\[ \alpha + \beta + \gamma = 180^\circ \]
\[ A = \tfrac12\,ab\sin\gamma \]
<h3>Harmonic form: \(a\cos\theta + b\sin\theta\)</h3>
\[ a\cos\theta + b\sin\theta = r\cos(\theta - \varphi) \]
\[ r = \sqrt{a^2 + b^2} \]
\[ \varphi = \operatorname{atan2}(b, a) \]
<p>Solving \(a\cos\theta + b\sin\theta = c\) (needs \(a^2 + b^2 \ge c^2\)), two solutions:</p>
\[ \theta = \operatorname{atan2}(b, a) \pm \operatorname{atan2}\!\left(\sqrt{a^2 + b^2 - c^2},\ c\right) \]
<p>From \(x = r\cos\theta\) and \(y = r\sin\theta\):</p>
\[ \theta = \operatorname{atan2}(y, x) \]
<h3>Two-link planar arm (links \(a_1, a_2\), target \(x, y\))</h3>
\[ D = \cos\theta_2 = \frac{x^2 + y^2 - a_1^2 - a_2^2}{2a_1a_2} \]
\[ \theta_2 = \operatorname{atan2}\!\left(\pm\sqrt{1 - D^2},\ D\right) \]
\[ \theta_1 = \operatorname{atan2}(y, x) - \operatorname{atan2}(a_2\sin\theta_2,\ a_1 + a_2\cos\theta_2) \]
<p>No solution when \(|D| \gt 1\) (point out of reach).</p>` });

/* ------------------------------------------------------------------ CALCULUS */
S.push({ id: 'fderiv', title: 'Derivatives: table, chain rule, time derivatives of q(t)', kw: 'derivative differentiate d/dx sin cos tan arcsin arccos arctan atan2 exponential ln log power rule product rule quotient rule chain rule time derivative qdot qddot partial derivative jacobian gradient total derivative lagrange d/dt', html: T`
<p><a class="btn" href="#c/calculus">Derivative calculator: type a function, get the derivative with steps →</a> <a class="btn" href="#c/calculus/dt2">d/dt of a 2-link arm →</a></p>
<h3>Table</h3>
<table class="grid">
<tr><th>\(f(x)\)</th><th>\(f'(x)\)</th></tr>
<tr><td>\(x^n\)</td><td>\(n\,x^{n-1}\)</td></tr>
<tr><td>\(\sqrt{x}\)</td><td>\(\dfrac{1}{2\sqrt{x}}\)</td></tr>
<tr><td>\(1/x\)</td><td>\(-1/x^2\)</td></tr>
<tr><td>\(\sin x\)</td><td>\(\cos x\)</td></tr>
<tr><td>\(\cos x\)</td><td>\(-\sin x\)</td></tr>
<tr><td>\(\tan x\)</td><td>\(\dfrac{1}{\cos^2 x} = 1 + \tan^2 x\)</td></tr>
<tr><td>\(\arcsin x\)</td><td>\(\dfrac{1}{\sqrt{1 - x^2}}\)</td></tr>
<tr><td>\(\arccos x\)</td><td>\(-\dfrac{1}{\sqrt{1 - x^2}}\)</td></tr>
<tr><td>\(\arctan x\)</td><td>\(\dfrac{1}{1 + x^2}\)</td></tr>
<tr><td>\(e^{ax}\)</td><td>\(a\,e^{ax}\)</td></tr>
<tr><td>\(a^x\)</td><td>\(a^x \ln a\)</td></tr>
<tr><td>\(\ln x\)</td><td>\(1/x\)</td></tr>
</table>
<p>Partial derivatives of atan2:</p>
\[ \frac{\partial}{\partial x}\operatorname{atan2}(y, x) = \frac{-y}{x^2 + y^2} \]
\[ \frac{\partial}{\partial y}\operatorname{atan2}(y, x) = \frac{x}{x^2 + y^2} \]
<h3>Rules</h3>
<p>Product rule:</p>
\[ (uv)' = u'v + uv' \]
<p>Quotient rule:</p>
\[ \left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^2} \]
<p>Chain rule:</p>
\[ \frac{d}{dx} f(g(x)) = f'(g(x))\,g'(x) \]
<h3>Time derivatives of joint functions \(q(t)\)</h3>
\[ \frac{d}{dt}\sin q = \cos q\;\dot q \]
\[ \frac{d}{dt}\cos q = -\sin q\;\dot q \]
\[ \frac{d}{dt}\cos(q_1 + q_2) = -\sin(q_1 + q_2)\,(\dot q_1 + \dot q_2) \]
\[ \frac{d^2}{dt^2}\sin q = \cos q\;\ddot q - \sin q\;\dot q^2 \]
\[ \frac{d^2}{dt^2}\cos q = -\sin q\;\ddot q - \cos q\;\dot q^2 \]
\[ \frac{d}{dt}\left(\dot q^2\right) = 2\,\dot q\,\ddot q \]
\[ \frac{d}{dt}\left(f(q)\,\dot q\right) = f'(q)\,\dot q^2 + f(q)\,\ddot q \]
<p>Total derivative (gives the Jacobian):</p>
\[ \dot f = \sum_i \frac{\partial f}{\partial q_i}\,\dot q_i \]
\[ J_{ij} = \frac{\partial f_i}{\partial q_j} \]
\[ \dot x = J(q)\,\dot q \]
\[ \ddot x = J\,\ddot q + \dot J\,\dot q \]
<p>Derivative of a rotation matrix:</p>
\[ \dot R = S(\omega)\,R \]
<h3>Stationary points</h3>
\[ f'(x) = 0 \]
<p>Maximum if \(f''(x) \lt 0\), minimum if \(f''(x) \gt 0\). Example: peak speed of a trajectory is where \(\ddot q = 0\).</p>` });

S.push({ id: 'finteg', title: 'Integrals: table, by parts, constant acceleration', kw: 'integral integrate antiderivative table sin cos sin^2 cos^2 exponential ln by parts definite area constant acceleration kinematics position velocity', html: T`
<p><a class="btn" href="#c/calculus/isin2">Integral calculator: indefinite or definite, with steps →</a></p>
<h3>Table (add \(+C\))</h3>
<table class="grid">
<tr><th>\(f(x)\)</th><th>\(\int f(x)\,dx\)</th></tr>
<tr><td>\(x^n,\ n \ne -1\)</td><td>\(\dfrac{x^{n+1}}{n+1}\)</td></tr>
<tr><td>\(1/x\)</td><td>\(\ln|x|\)</td></tr>
<tr><td>\(e^{ax}\)</td><td>\(\dfrac{e^{ax}}{a}\)</td></tr>
<tr><td>\(\sin ax\)</td><td>\(-\dfrac{\cos ax}{a}\)</td></tr>
<tr><td>\(\cos ax\)</td><td>\(\dfrac{\sin ax}{a}\)</td></tr>
<tr><td>\(\tan x\)</td><td>\(-\ln|\cos x|\)</td></tr>
<tr><td>\(\sin^2 x\)</td><td>\(\dfrac{x}{2} - \dfrac{\sin 2x}{4}\)</td></tr>
<tr><td>\(\cos^2 x\)</td><td>\(\dfrac{x}{2} + \dfrac{\sin 2x}{4}\)</td></tr>
<tr><td>\(\sin x\cos x\)</td><td>\(\dfrac{\sin^2 x}{2}\)</td></tr>
<tr><td>\(\dfrac{1}{1 + x^2}\)</td><td>\(\arctan x\)</td></tr>
<tr><td>\(\dfrac{1}{\sqrt{1 - x^2}}\)</td><td>\(\arcsin x\)</td></tr>
</table>
<p>Integration by parts:</p>
\[ \int u\,dv = uv - \int v\,du \]
<p>Definite integral:</p>
\[ \int_a^b f(x)\,dx = F(b) - F(a) \]
<h3>Constant acceleration \(a\)</h3>
\[ v(t) = v_0 + a\,t \]
\[ x(t) = x_0 + v_0\,t + \tfrac12\,a\,t^2 \]
\[ v^2 = v_0^2 + 2a\,(x - x_0) \]` });

S.push({ id: 'fapprox', title: 'Small-angle approximations, Taylor series and linearisation', kw: 'small angle approximation sin theta approx theta cos approx 1 taylor series maclaurin linearize linearise linearization equilibrium binomial approximation pendulum', html: T`
<h3>Small angles (\(\theta\) in radians)</h3>
\[ \sin\theta \approx \theta \]
\[ \cos\theta \approx 1 - \frac{\theta^2}{2} \approx 1 \]
\[ \tan\theta \approx \theta \]
<p>Error is below 1% for \(|\theta| \lt 14^\circ\) (sin) and \(|\theta| \lt 8^\circ\) (cos ≈ 1).</p>
<h3>Taylor series around \(x = a\)</h3>
\[ f(x) \approx f(a) + f'(a)(x - a) + \frac{f''(a)}{2}(x - a)^2 \]
\[ e^x = 1 + x + \frac{x^2}{2!} + \frac{x^3}{3!} + \dots \]
\[ \sin x = x - \frac{x^3}{3!} + \frac{x^5}{5!} - \dots \]
\[ \cos x = 1 - \frac{x^2}{2!} + \frac{x^4}{4!} - \dots \]
<h3>Binomial approximations (small \(x\))</h3>
\[ (1 + x)^n \approx 1 + n\,x \]
\[ \sqrt{1 + x} \approx 1 + \frac{x}{2} \]
\[ \frac{1}{1 + x} \approx 1 - x \]
<h3>Linearisation around an equilibrium \(x_0, u_0\)</h3>
\[ \dot x = f(x, u) \]
\[ \delta\dot x \approx \frac{\partial f}{\partial x}\Big|_0\,\delta x + \frac{\partial f}{\partial u}\Big|_0\,\delta u \]
<p>Example, pendulum around hanging down: \(m l^2 \ddot\theta + m g l\sin\theta = \tau\) becomes</p>
\[ m l^2\,\ddot\theta + m g l\,\theta = \tau \]` });

/* ------------------------------------------------------------------ LINEAR ALGEBRA */
S.push({ id: 'fvec', title: 'Vectors: dot, cross, norm, skew-symmetric matrix', kw: 'vector dot product scalar product cross product vector product norm length magnitude unit vector angle between projection right hand rule skew symmetric matrix S(a) triple product bac cab 2d cross perpendicular orthogonal', html: T`
<h3>Norm and unit vector</h3>
\[ \|a\| = \sqrt{a_x^2 + a_y^2 + a_z^2} \]
\[ \hat a = \frac{a}{\|a\|} \]
<h3>Dot product</h3>
\[ a \cdot b = a_x b_x + a_y b_y + a_z b_z = a^T b \]
\[ a \cdot b = \|a\|\,\|b\|\cos\theta \]
<p>\(a \cdot b = 0\) means perpendicular. \(a \cdot a = \|a\|^2\).</p>
<p>Projection of \(a\) on \(b\):</p>
\[ \operatorname{proj}_b a = \frac{a \cdot b}{\|b\|^2}\,b \]
<h3>Cross product</h3>
\[ a \times b = \begin{bmatrix} a_y b_z - a_z b_y \\ a_z b_x - a_x b_z \\ a_x b_y - a_y b_x \end{bmatrix} \]
\[ \|a \times b\| = \|a\|\,\|b\|\sin\theta \]
\[ b \times a = -\,a \times b \]
\[ a \times a = 0 \]
\[ \hat x \times \hat y = \hat z,\quad \hat y \times \hat z = \hat x,\quad \hat z \times \hat x = \hat y \]
<p>Result is perpendicular to both, direction by the right-hand rule. Angle between two vectors, robust in every quadrant:</p>
\[ \theta = \operatorname{atan2}\!\left(\|a \times b\|,\ a \cdot b\right) \]
<p>2D cross product (a scalar, the z component):</p>
\[ a \times b = a_x b_y - a_y b_x \]
<h3>Skew-symmetric matrix</h3>
\[ S(a) = \begin{bmatrix} 0 & -a_z & a_y \\ a_z & 0 & -a_x \\ -a_y & a_x & 0 \end{bmatrix} \]
\[ S(a)\,b = a \times b \]
\[ S^T = -S \]
\[ R\,S(a)\,R^T = S(R\,a) \]
<h3>Triple products</h3>
\[ a \cdot (b \times c) = \det\begin{bmatrix} a & b & c \end{bmatrix} \]
\[ a \times (b \times c) = b\,(a \cdot c) - c\,(a \cdot b) \]` });

S.push({ id: 'fmat', title: 'Matrices: transpose, determinant, inverse 2x2 and 3x3, eigenvalues', kw: 'matrix transpose determinant inverse 2x2 3x3 adjugate cofactor sarrus singular rank eigenvalue eigenvector characteristic polynomial trace pseudo inverse pseudoinverse cramer rule linear system multiplication order', html: T`
<h3>Rules</h3>
\[ AB \ne BA \ \text{(in general)} \]
\[ (AB)^T = B^T A^T \]
\[ (AB)^{-1} = B^{-1} A^{-1} \]
\[ (A^T)^{-1} = (A^{-1})^T \]
<p>\((m \times n)(n \times p) = (m \times p)\): inner sizes must match.</p>
<h3>2×2</h3>
\[ A = \begin{bmatrix} a & b \\ c & d \end{bmatrix} \]
\[ \det A = ad - bc \]
\[ A^{-1} = \frac{1}{ad - bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix} \]
<h3>3×3</h3>
\[ A = \begin{bmatrix} a & b & c \\ d & e & f \\ g & h & i \end{bmatrix} \]
\[ \det A = a(ei - fh) - b(di - fg) + c(dh - eg) \]
\[ A^{-1} = \frac{1}{\det A}\begin{bmatrix} ei - fh & ch - bi & bf - ce \\ fg - di & ai - cg & cd - af \\ dh - eg & bg - ah & ae - bd \end{bmatrix} \]
<h3>Determinant facts</h3>
\[ \det(AB) = \det A \cdot \det B \]
\[ \det A^T = \det A \]
\[ \det A^{-1} = \frac{1}{\det A} \]
\[ \det(kA) = k^n \det A \quad (n \times n) \]
<p>\(\det A = 0\): singular, no inverse, columns linearly dependent. For a square Jacobian this is a <b>singular configuration</b>.</p>
<h3>Solving \(Ax = b\)</h3>
\[ x = A^{-1} b \]
<p>Cramer's rule, 2×2 with \(A\) as above and right-hand side \((p, q)\):</p>
\[ x_1 = \frac{p\,d - b\,q}{ad - bc} \]
\[ x_2 = \frac{a\,q - c\,p}{ad - bc} \]
<h3>Pseudo-inverse (non-square \(J\))</h3>
<p>More columns than rows (redundant arm), full row rank:</p>
\[ J^+ = J^T\left(J J^T\right)^{-1} \]
<p>More rows than columns, full column rank:</p>
\[ J^+ = \left(J^T J\right)^{-1} J^T \]
<h3>Eigenvalues</h3>
\[ \det(A - \lambda I) = 0 \]
<p>2×2 shortcut:</p>
\[ \lambda^2 - \operatorname{tr}(A)\,\lambda + \det A = 0 \]
\[ \operatorname{tr} A = \sum \lambda_i \]
\[ \det A = \prod \lambda_i \]` });

S.push({ id: 'frot', title: 'Rotation matrices: basic rotations, properties, composition, Euler angles', kw: 'rotation matrix rx ry rz basic rotation orthogonal orthonormal r transpose r inverse det 1 so(3) composition current fixed frame post multiply pre multiply axis angle rodrigues trace euler zyz roll pitch yaw rpy extraction 2d rotation', html: T`
<h3>Basic rotations</h3>
\[ R_x(\theta) = \begin{bmatrix} 1 & 0 & 0 \\ 0 & \cos\theta & -\sin\theta \\ 0 & \sin\theta & \cos\theta \end{bmatrix} \]
\[ R_y(\theta) = \begin{bmatrix} \cos\theta & 0 & \sin\theta \\ 0 & 1 & 0 \\ -\sin\theta & 0 & \cos\theta \end{bmatrix} \]
\[ R_z(\theta) = \begin{bmatrix} \cos\theta & -\sin\theta & 0 \\ \sin\theta & \cos\theta & 0 \\ 0 & 0 & 1 \end{bmatrix} \]
<p>2D:</p>
\[ R(\theta) = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix} \]
<div class="trap"><b>R_y is the odd one.</b> The minus sign sits in the bottom-left, not the top-right.</div>
<h3>Properties</h3>
\[ R^T R = R R^T = I \]
\[ R^{-1} = R^T \]
\[ \det R = +1 \]
\[ R_z(\theta)^{-1} = R_z(-\theta) \]
\[ R_z(a)\,R_z(b) = R_z(a + b) \]
<p>Columns of \(R^0_1\) are the axes \(x_1, y_1, z_1\) written in frame 0. Every column and row has length 1 and they are mutually perpendicular. A quick check of an exam option: \(\det = +1\) and unit-length columns.</p>
<h3>Using and composing</h3>
\[ p^0 = R^0_1\,p^1 \]
\[ R^0_2 = R^0_1\,R^1_2 \]
\[ R^1_0 = \left(R^0_1\right)^T \]
<p>Rotation about the <b>current</b> (moving) axes: multiply on the <b>right</b>. Rotation about the <b>fixed</b> axes: multiply on the <b>left</b>.</p>
<h3>Axis–angle</h3>
<p>Rodrigues (unit axis \(k\)):</p>
\[ R = I + \sin\theta\,S(k) + (1 - \cos\theta)\,S(k)^2 \]
<p>Back from a matrix:</p>
\[ \cos\theta = \frac{\operatorname{tr}R - 1}{2} \]
\[ k = \frac{1}{2\sin\theta}\begin{bmatrix} r_{32} - r_{23} \\ r_{13} - r_{31} \\ r_{21} - r_{12} \end{bmatrix} \]
<h3>Euler ZYZ: \(R = R_z(\varphi)\,R_y(\theta)\,R_z(\psi)\)</h3>
\[ \theta = \operatorname{atan2}\!\left(\pm\sqrt{1 - r_{33}^2},\ r_{33}\right) \]
\[ \varphi = \operatorname{atan2}(\pm r_{23},\ \pm r_{13}) \]
\[ \psi = \operatorname{atan2}(\pm r_{32},\ \mp r_{31}) \]
<p>Take all upper signs (\(\sin\theta \gt 0\)) or all lower signs (\(\sin\theta \lt 0\)). Singular when \(r_{33} = \pm1\).</p>
<h3>Roll–pitch–yaw: \(R = R_z(\varphi)\,R_y(\theta)\,R_x(\psi)\)</h3>
\[ \theta = \operatorname{atan2}\!\left(-r_{31},\ \sqrt{r_{11}^2 + r_{21}^2}\right) \]
\[ \varphi = \operatorname{atan2}(r_{21},\ r_{11}) \]
\[ \psi = \operatorname{atan2}(r_{32},\ r_{33}) \]
<p>Valid for \(\cos\theta \gt 0\); singular at \(\theta = \pm 90^\circ\).</p>` });

S.push({ id: 'fhom', title: 'Homogeneous transforms: form, inverse, DH matrix', kw: 'homogeneous transformation matrix 4x4 inverse transform composition point translation trans rot denavit hartenberg dh matrix a alpha d theta', html: T`
<h3>Form</h3>
\[ T = \begin{bmatrix} R & d \\ 0\ 0\ 0 & 1 \end{bmatrix} \]
\[ \begin{bmatrix} p^0 \\ 1 \end{bmatrix} = T^0_1 \begin{bmatrix} p^1 \\ 1 \end{bmatrix} \]
\[ p^0 = R^0_1\,p^1 + d^0_1 \]
<h3>Inverse (no matrix inversion needed)</h3>
\[ T^{-1} = \begin{bmatrix} R^T & -R^T d \\ 0\ 0\ 0 & 1 \end{bmatrix} \]
<h3>Composition</h3>
\[ T^0_n = T^0_1\,T^1_2 \cdots T^{n-1}_n \]
\[ T^1_2 = \left(T^0_1\right)^{-1} T^0_2 \]
<p>A free vector (direction, velocity) uses only \(R\): append 0 instead of 1.</p>
<h3>Denavit–Hartenberg link transform</h3>
\[ A_i = R_z(\theta_i)\;\mathrm{Trans}_z(d_i)\;\mathrm{Trans}_x(a_i)\;R_x(\alpha_i) \]
\[ A_i = \begin{bmatrix} c_{\theta} & -s_{\theta}c_{\alpha} & s_{\theta}s_{\alpha} & a\,c_{\theta} \\ s_{\theta} & c_{\theta}c_{\alpha} & -c_{\theta}s_{\alpha} & a\,s_{\theta} \\ 0 & s_{\alpha} & c_{\alpha} & d \\ 0 & 0 & 0 & 1 \end{bmatrix} \]` });

/* ------------------------------------------------------------------ ALGEBRA / COMPLEX */
S.push({ id: 'fpoly', title: 'Polynomial roots: quadratic and cubic formulas', kw: 'quadratic formula discriminant roots polynomial cubic cardano rational root theorem vieta sum product of roots completing the square factor polynomial division characteristic equation', html: T`
<h3>Quadratic \(a x^2 + b x + c = 0\)</h3>
\[ x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a} \]
<p>Discriminant \(\Delta = b^2 - 4ac\): \(\Delta \gt 0\) two real roots, \(\Delta = 0\) a double root, \(\Delta \lt 0\) a complex pair:</p>
\[ x = -\frac{b}{2a} \pm j\,\frac{\sqrt{4ac - b^2}}{2a} \]
<p>Vieta:</p>
\[ x_1 + x_2 = -\frac{b}{a} \]
\[ x_1\,x_2 = \frac{c}{a} \]
<p>Completing the square:</p>
\[ a x^2 + b x + c = a\left(x + \frac{b}{2a}\right)^2 + c - \frac{b^2}{4a} \]
<h3>Cubic \(a x^3 + b x^2 + c x + d = 0\)</h3>
<p>Fastest by hand: guess a root \(x_1\) (try \(0, \pm1, \pm2\) or \(\pm\)(divisors of \(d\))/(divisors of \(a\))), divide by \((x - x_1)\), then use the quadratic formula on what remains.</p>
\[ a x^3 + b x^2 + c x + d = (x - x_1)(a x^2 + b' x + c') \]
<p>Vieta:</p>
\[ x_1 + x_2 + x_3 = -\frac{b}{a} \]
\[ x_1 x_2 x_3 = -\frac{d}{a} \]
<p>Cardano (one real root when \(q^2/4 + p^3/27 \gt 0\)). Substitute \(x = t - b/(3a)\):</p>
\[ t^3 + p\,t + q = 0 \]
\[ p = \frac{3ac - b^2}{3a^2} \]
\[ q = \frac{2b^3 - 9abc + 27a^2 d}{27a^3} \]
\[ t = \sqrt[3]{-\frac{q}{2} + \sqrt{\frac{q^2}{4} + \frac{p^3}{27}}} + \sqrt[3]{-\frac{q}{2} - \sqrt{\frac{q^2}{4} + \frac{p^3}{27}}} \]` });

S.push({ id: 'fcplx', title: 'Complex numbers and poles', kw: 'complex number j imaginary polar form euler formula magnitude angle argument conjugate multiply divide poles zeros s plane stability left half plane damping ratio natural frequency frequency response g(jw) bode db', html: T`
<h3>Forms</h3>
\[ z = a + jb = r\,e^{j\varphi} = r(\cos\varphi + j\sin\varphi) \]
\[ r = |z| = \sqrt{a^2 + b^2} \]
\[ \varphi = \operatorname{atan2}(b, a) \]
\[ j^2 = -1 \]
\[ \bar z = a - jb \]
\[ z\,\bar z = |z|^2 \]
\[ \frac{1}{z} = \frac{\bar z}{|z|^2} \]
<h3>Multiply and divide</h3>
\[ |z_1 z_2| = |z_1|\,|z_2|,\quad \angle(z_1 z_2) = \angle z_1 + \angle z_2 \]
\[ \left|\frac{z_1}{z_2}\right| = \frac{|z_1|}{|z_2|},\quad \angle\frac{z_1}{z_2} = \angle z_1 - \angle z_2 \]
<h3>Euler</h3>
\[ \cos\varphi = \frac{e^{j\varphi} + e^{-j\varphi}}{2} \]
\[ \sin\varphi = \frac{e^{j\varphi} - e^{-j\varphi}}{2j} \]
<h3>Poles in the s-plane</h3>
<p>Poles are the roots of the denominator. The system is stable when every pole has a negative real part.</p>
\[ s = -\zeta\omega_n \pm j\,\omega_n\sqrt{1 - \zeta^2} \]
\[ \omega_n = |s| \]
\[ \zeta = \cos\beta \quad (\beta = \text{angle from the negative real axis}) \]
<p>A pole \(p = -\sigma \pm j\omega_d\) gives a response term \(e^{-\sigma t}\cos(\omega_d t + \phi)\).</p>
<h3>Frequency response</h3>
\[ G(j\omega):\quad |G(j\omega)|,\ \ \angle G(j\omega) \]
\[ |G|_{dB} = 20\log_{10}|G| \]` });

/* ------------------------------------------------------------------ CONTROL MATHS */
S.push({ id: 'flap', title: 'Laplace transforms: pairs, properties, final value theorem', kw: 'laplace transform table pairs step ramp impulse exponential sine cosine damped derivative integral time delay shift final value theorem initial value theorem fvt partial fractions residue inverse laplace transfer function closed loop', html: T`
<h3>Pairs (zero initial conditions)</h3>
<table class="grid">
<tr><th>\(f(t)\)</th><th>\(F(s)\)</th></tr>
<tr><td>\(\delta(t)\) (impulse)</td><td>\(1\)</td></tr>
<tr><td>\(1\) (unit step)</td><td>\(1/s\)</td></tr>
<tr><td>\(t\) (ramp)</td><td>\(1/s^2\)</td></tr>
<tr><td>\(t^2/2\)</td><td>\(1/s^3\)</td></tr>
<tr><td>\(t^n\)</td><td>\(n!/s^{n+1}\)</td></tr>
<tr><td>\(e^{-at}\)</td><td>\(\dfrac{1}{s + a}\)</td></tr>
<tr><td>\(t\,e^{-at}\)</td><td>\(\dfrac{1}{(s + a)^2}\)</td></tr>
<tr><td>\(1 - e^{-at}\)</td><td>\(\dfrac{a}{s(s + a)}\)</td></tr>
<tr><td>\(\sin\omega t\)</td><td>\(\dfrac{\omega}{s^2 + \omega^2}\)</td></tr>
<tr><td>\(\cos\omega t\)</td><td>\(\dfrac{s}{s^2 + \omega^2}\)</td></tr>
<tr><td>\(e^{-at}\sin\omega t\)</td><td>\(\dfrac{\omega}{(s + a)^2 + \omega^2}\)</td></tr>
<tr><td>\(e^{-at}\cos\omega t\)</td><td>\(\dfrac{s + a}{(s + a)^2 + \omega^2}\)</td></tr>
</table>
<h3>Properties</h3>
\[ \mathcal{L}\{\dot f\} = sF(s) - f(0) \]
\[ \mathcal{L}\{\ddot f\} = s^2F(s) - s f(0) - \dot f(0) \]
\[ \mathcal{L}\left\{\int_0^t f\,d\tau\right\} = \frac{F(s)}{s} \]
\[ \mathcal{L}\{f(t - T)\} = e^{-sT}F(s) \]
\[ \mathcal{L}\{e^{-at}f(t)\} = F(s + a) \]
<h3>Final and initial value theorems</h3>
\[ \lim_{t\to\infty} f(t) = \lim_{s\to 0} s\,F(s) \]
\[ f(0^+) = \lim_{s\to\infty} s\,F(s) \]
<div class="trap"><b>Final value theorem</b> is only valid if \(sF(s)\) has all its poles in the left half-plane (the system settles). For a unit step input \(F = G(s)/s\), so the final value is \(G(0)\).</div>
<h3>Partial fractions</h3>
\[ F(s) = \sum_i \frac{A_i}{s - p_i} \]
\[ A_i = (s - p_i)\,F(s)\Big|_{s = p_i} \]
<h3>Block diagrams</h3>
\[ \text{Series: } G_1 G_2 \qquad \text{Parallel: } G_1 + G_2 \]
\[ \frac{Y}{R} = \frac{G}{1 + G H} \]
<p>Unity feedback error:</p>
\[ \frac{E}{R} = \frac{1}{1 + G} \]` });

S.push({ id: 'fsys', title: 'System response: first and second order, steady-state error, stability', kw: 'first order time constant second order natural frequency damping ratio overshoot peak time settling time rise time wd damped frequency steady state error type position velocity acceleration constant kp kv ka stability routh hurwitz second third order polynomial', html: T`
<h3>First order</h3>
\[ G(s) = \frac{K}{\tau s + 1} \]
<p>Step response reaches 63% at \(t = \tau\), and settles (2%) at about \(4\tau\). Pole at \(s = -1/\tau\).</p>
<h3>Second order</h3>
\[ G(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2} \]
\[ \omega_d = \omega_n\sqrt{1 - \zeta^2} \]
\[ M_p = e^{-\zeta\pi/\sqrt{1 - \zeta^2}} \]
\[ \zeta = \frac{-\ln M_p}{\sqrt{\pi^2 + \ln^2 M_p}} \]
\[ t_p = \frac{\pi}{\omega_d} \]
\[ t_s \approx \frac{4}{\zeta\omega_n} \quad (2\%) \]
\[ t_r \approx \frac{1.8}{\omega_n} \quad (10\text{–}90\%,\ \text{approximate}) \]
<p>\(\zeta \lt 1\) underdamped, \(\zeta = 1\) critically damped (double pole), \(\zeta \gt 1\) overdamped. Matching a characteristic polynomial \(s^2 + a_1 s + a_0\): \(\omega_n = \sqrt{a_0}\), \(\zeta = a_1/(2\omega_n)\).</p>
<h3>Steady-state error (unity feedback, open loop \(G\))</h3>
\[ K_p = \lim_{s\to0} G(s) \qquad e_{step} = \frac{1}{1 + K_p} \]
\[ K_v = \lim_{s\to0} s\,G(s) \qquad e_{ramp} = \frac{1}{K_v} \]
\[ K_a = \lim_{s\to0} s^2 G(s) \qquad e_{parab} = \frac{1}{K_a} \]
<p>Each free integrator in \(G\) (system type) removes the error for one more input order.</p>
<h3>Quick stability checks</h3>
<p>Second order \(s^2 + a_1 s + a_0\): stable if and only if</p>
\[ a_1 \gt 0,\ a_0 \gt 0 \]
<p>Third order \(s^3 + a_2 s^2 + a_1 s + a_0\): stable if and only if</p>
\[ a_2, a_1, a_0 \gt 0 \quad\text{and}\quad a_2\,a_1 \gt a_0 \]
<p>Higher order: Routh table. A missing or negative coefficient always means unstable.</p>` });

/* ------------------------------------------------------------------ MECHANICS */
S.push({ id: 'fmech', title: 'Mechanics formulas: energy, inertia, parallel axis, gears', kw: 'kinetic energy potential energy moment of inertia rod disk cylinder sphere ring box parallel axis steiner inertia tensor rotate newton torque power gear ratio reflected inertia lagrangian lagrange equation centre of mass gravity', html: T`
<h3>Energy and Lagrange</h3>
\[ K = \tfrac12 m\,v^Tv + \tfrac12\,\omega^T I\,\omega \]
\[ P = m\,g\,h \]
\[ L = K - P \]
\[ \frac{d}{dt}\frac{\partial L}{\partial \dot q_i} - \frac{\partial L}{\partial q_i} = \tau_i \]
<h3>Moments of inertia about the centre of mass</h3>
<table class="grid">
<tr><th>Body</th><th>Axis</th><th>\(I\)</th></tr>
<tr><td>Point mass</td><td>at distance \(r\)</td><td>\(m r^2\)</td></tr>
<tr><td>Thin rod, length \(L\)</td><td>through centre, ⊥ rod</td><td>\(\tfrac{1}{12} m L^2\)</td></tr>
<tr><td>Thin rod, length \(L\)</td><td>through one end, ⊥ rod</td><td>\(\tfrac{1}{3} m L^2\)</td></tr>
<tr><td>Solid disk / cylinder, radius \(r\)</td><td>symmetry axis</td><td>\(\tfrac12 m r^2\)</td></tr>
<tr><td>Solid cylinder, radius \(r\), length \(L\)</td><td>through centre, ⊥ axis</td><td>\(\tfrac{1}{12} m (3r^2 + L^2)\)</td></tr>
<tr><td>Thin ring / hollow cylinder</td><td>symmetry axis</td><td>\(m r^2\)</td></tr>
<tr><td>Solid sphere</td><td>any diameter</td><td>\(\tfrac25 m r^2\)</td></tr>
<tr><td>Box \(a \times b \times c\)</td><td>through centre, parallel to \(c\)</td><td>\(\tfrac{1}{12} m (a^2 + b^2)\)</td></tr>
</table>
<h3>Parallel axis (Steiner)</h3>
\[ I = I_c + m\,d^2 \]
<p>Tensor form, offset vector \(d\):</p>
\[ I = I_c + m\left(d^Td\;I_3 - d\,d^T\right) \]
<p>Inertia tensor expressed in another frame:</p>
\[ I^0 = R\,I\,R^T \]
<h3>Newton and power</h3>
\[ F = m\,a \]
\[ \tau = I\,\alpha \]
\[ P = \tau\,\omega = F\,v \]
<h3>Gears (ratio \(n\), \(\theta_m = n\,\theta_l\))</h3>
\[ \omega_m = n\,\omega_l \]
\[ \tau_l = n\,\tau_m \ \ \text{(ideal gear)} \]
\[ J_{eff} = J_m + \frac{J_l}{n^2} \]
<p>\(g = 9.81\ \mathrm{m/s^2}\).</p>` });

G.GUIDE = G.GUIDE || {};
G.GUIDE.maths = { title: 'Maths formulas', badge: 'reference', sections: S, problems: [], lead: 'Every formula the exam leans on, divided by topic: angles and exact values, trig identities, atan2 and triangle solving, derivatives and integrals, approximations, vectors, matrices, rotation and homogeneous matrices, polynomial roots, complex numbers, Laplace transforms, system response and mechanics. Type in the filter to narrow this page; the search box at the top searches the whole handbook.', ph: 'Filter formulas, e.g. atan2, double angle, inverse, cross, Laplace…' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
