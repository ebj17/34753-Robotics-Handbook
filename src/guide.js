/* Vision guide: theory chapters and fully worked problems (searchable) */
(function (G) {
'use strict';
const S = []; // theory sections: { id, title, kw, html }
const P = []; // problems: { id, src, title, kw, q, given, steps[], ans, calc[[calcId, presetId, label]], trap }

/* ------------------------------------------------------------------ THEORY */
S.push({ id: 'sheet', title: 'Exam-day formula sheet', kw: 'cheat sheet summary formulas quick reference', html: `
<table class="grid gsheet">
<tr><th>You know</th><th>You want</th><th>Formula</th></tr>
<tr><td>3D point (x, y, z) in camera frame</td><td>image plane (mm)</td><td>u = λx/z, v = λy/z</td></tr>
<tr><td>u, v (mm)</td><td>pixel (r, c)</td><td>course: r = o<sub>r</sub> − α<sub>x</sub>u, c = o<sub>c</sub> − α<sub>y</sub>v &nbsp;(−u/s<sub>x</sub> = r − o<sub>r</sub>)</td></tr>
<tr><td>3D point in camera frame</td><td>pixel in one step</td><td>r = o<sub>r</sub> − f<sub>x</sub>x/z, c = o<sub>c</sub> − f<sub>y</sub>y/z with f<sub>x</sub> = λα<sub>x</sub> = λ/s<sub>x</sub> (pix)</td></tr>
<tr><td>pixel + depth z</td><td>3D point</td><td>x = −(r − o<sub>r</sub>)·z/f<sub>x</sub>, y = −(c − o<sub>c</sub>)·z/f<sub>y</sub> (course sign)</td></tr>
<tr><td>two pixels</td><td>distance on the CCD (mm)</td><td>Δ<sub>mm</sub> = √((Δr/α<sub>x</sub>)² + (Δc/α<sub>y</sub>)²) &nbsp;(Pythagoras in mm, not in pixels)</td></tr>
<tr><td>Δ<sub>mm</sub> and depth Z</td><td>real size S</td><td>S = Δ<sub>mm</sub>·Z/λ</td></tr>
<tr><td>Δ<sub>mm</sub> and real size S</td><td>depth Z</td><td>Z = λ·S/Δ<sub>mm</sub></td></tr>
<tr><td>two parallel cameras, baseline B</td><td>depth</td><td>z = λB/(u₁ − u₂) = f·B/disparity<sub>pix</sub></td></tr>
<tr><td>point in base frame, camera pose T<sub>c</sub><sup>b</sup></td><td>point in camera frame</td><td>P<sub>c</sub> = (T<sub>c</sub><sup>b</sup>)⁻¹P<sub>b</sub> = Rᵀ(P<sub>b</sub> − t)</td></tr>
<tr><td>point in camera frame</td><td>point in base frame</td><td>P<sub>b</sub> = T<sub>c</sub><sup>b</sup>P<sub>c</sub> = R·P<sub>c</sub> + t</td></tr>
<tr><td>camera looking straight down, R = diag(1, −1, −1)</td><td>shortcut</td><td>X<sub>b</sub> = t<sub>x</sub> + x, Y<sub>b</sub> = t<sub>y</sub> − y, Z<sub>b</sub> = t<sub>z</sub> − z; depth to the table z = t<sub>z</sub></td></tr>
<tr><td>3 taught points P0, Px, Py</td><td>task frame</td><td>x = unit(Px − P0), y = unit(Py − P0), z = x × y, origin P0</td></tr>
</table>
<div class="trap"><b>Traps.</b> α is pix/mm, s is mm/pix. r goes with α<sub>x</sub>, c with α<sub>y</sub>. Pixels are not square (79.2 vs 120.5), so convert each axis to mm before Pythagoras. λ in mm and Δ in mm cancel: S comes out in the units of Z. One image alone never gives depth or which object is taller.</div>` });

S.push({ id: 'pinhole', title: 'Pinhole camera and perspective projection', kw: 'pinhole perspective projection similar triangles focal length lambda center of projection image plane k = lambda/z', html: `
<p>A camera is modelled as a <b>pinhole</b>: every ray passes through the centre of projection (the camera origin). The image plane sits at distance λ (focal length) along the optical axis z. Using a virtual image plane in front of the pinhole avoids the upside-down image.</p>
<p><b>Derivation (similar triangles, lecture notes p. 1):</b> the point P = (x, y, z) and its image p = (u, v, λ) lie on the same ray, so p = k·P:</p>
<p class="eq">k·[x; y; z] = [u; v; λ] &nbsp;⇒&nbsp; kz = λ ⇒ k = λ/z &nbsp;⇒&nbsp; <b>u = λx/z, v = λy/z</b></p>
<ul><li>Dividing by z is why far objects look small: size on the image ∝ 1/depth.</li>
<li>Every point on the ray (x, y, z)·t has the same image: depth is lost (scale ambiguity). To get it back you need a known size, a known depth, a second camera (stereo) or motion.</li>
<li>The optical (principal) axis hits the image plane at the <b>principal point</b>, the origin of (u, v).</li></ul>` });

S.push({ id: 'pixels', title: 'Image plane to pixels: s, α, principal point and the sign convention', kw: 'pixel sensor array ccd sx sy alpha principal point or oc row column r c sign convention opencv non square pixel intrinsic', html: `
<p>The CCD/CMOS sensor is a grid of pixels. Pixel coordinates (r, c) start at a corner of the sensor. Needed quantities:</p>
<ul><li>s<sub>x</sub>, s<sub>y</sub> [mm/pix]: size of a pixel. α<sub>x</sub> = 1/s<sub>x</sub>, α<sub>y</sub> = 1/s<sub>y</sub> [pix/mm]. Pixels may be rectangular (α<sub>x</sub> ≠ α<sub>y</sub>).</li>
<li>(o<sub>r</sub>, o<sub>c</sub>) [pix]: pixel of the principal point.</li></ul>
<p><b>Course convention</b> (sensors lecture slide “Image plane and sensor array”, lecture notes p. 2, all recent exams):</p>
<p class="eq">−u/s<sub>x</sub> = r − o<sub>r</sub>, &nbsp; −v/s<sub>y</sub> = c − o<sub>c</sub> &nbsp;⇔&nbsp; r = o<sub>r</sub> − α<sub>x</sub>u, &nbsp; c = o<sub>c</sub> − α<sub>y</sub>v</p>
<p>Combined with the projection: <b>r = o<sub>r</sub> − f<sub>x</sub>·x/z, c = o<sub>c</sub> − f<sub>y</sub>·y/z</b>, with f<sub>x</sub> = λ/s<sub>x</sub> = λα<sub>x</sub> and f<sub>y</sub> = λα<sub>y</sub> in pixels (slide “Intrinsic & extrinsic parameters”).</p>
<p><b>How to pick the sign from a figure:</b> look at the arrows. If the r arrow points the opposite way to the camera x arrow, use minus (course). If they point the same way, use plus (OpenCV style, r = o<sub>r</sub> + f<sub>x</sub>x/z, used in the 2017 solution). Same test for c and y. In the DTU figures the sensor origin is the corner in the “positive x-y quadrant”, so r and c point against x and y: minus.</p>
<p>Lecture notes p. 3 also show a flipped sensor frame where v = s<sub>y</sub>(c − o<sub>c</sub>); exercise sheet 8 prints v/s<sub>y</sub> = c − o<sub>c</sub>. For lengths and distances only |Δr| and |Δc| matter, so the sign does not change those answers.</p>
<div class="trap">Intrinsic parameters: λ (or f<sub>x</sub>, f<sub>y</sub>), s<sub>x</sub>, s<sub>y</sub>, o<sub>r</sub>, o<sub>c</sub>. Found with a camera calibration toolbox. Extrinsic parameters: the camera pose (R, t) relative to the world: x<sup>c</sup> = R x<sup>w</sup> + C.</div>` });

S.push({ id: 'chain', title: 'Forward and backward projection (world ↔ camera ↔ pixels)', kw: 'forward projection backward projection back-projection world frame camera frame extrinsic homogeneous transformation T_w_c reconstruct 3d', html: `
<p class="eq">World (X, Y, Z) → camera (x, y, z) → image plane (u, v) → pixel (r, c)</p>
<ol><li><b>World → camera:</b> P<sub>c</sub> = (T<sub>c</sub><sup>w</sup>)⁻¹P<sub>w</sub>, with (T)⁻¹ = [Rᵀ, −Rᵀt; 0 1]. (T<sub>c</sub><sup>w</sup> = camera frame expressed in the world, e.g. from forward kinematics for an eye-in-hand camera.)</li>
<li><b>Camera → image plane:</b> u = λx/z, v = λy/z.</li>
<li><b>Image plane → pixel:</b> r = o<sub>r</sub> − α<sub>x</sub>u, c = o<sub>c</sub> − α<sub>y</sub>v.</li></ol>
<p><b>Backward projection</b> runs the chain right to left but step 2 cannot be inverted without z. Given the depth (camera height above a table, a known object size, stereo):</p>
<p class="eq">u = −(r − o<sub>r</sub>)/α<sub>x</sub>, v = −(c − o<sub>c</sub>)/α<sub>y</sub>, &nbsp; x = u·z/λ, y = v·z/λ, &nbsp; P<sub>w</sub> = T<sub>c</sub><sup>w</sup>·[x; y; z; 1]</p>
<p><b>Downward-looking camera</b> (very common): R<sub>c</sub><sup>b</sup> = diag(1, −1, −1). Then x<sub>b</sub> = t<sub>x</sub> + x, y<sub>b</sub> = t<sub>y</sub> − y, z<sub>b</sub> = t<sub>z</sub> − z, and a point on the table (z<sub>b</sub> = 0) has depth z = t<sub>z</sub>.</p>` });

S.push({ id: 'measure', title: 'Measuring with one camera (similar triangles)', kw: 'measure distance size depth similar triangles scale known width door height person non square pixel pythagoras mm', html: `
<p>For two points at the same depth Z (a plane parallel to the image plane):</p>
<p class="eq">Δx<sub>mm</sub> = Δr/α<sub>x</sub>, &nbsp; Δy<sub>mm</sub> = Δc/α<sub>y</sub>, &nbsp; Δ<sub>mm</sub> = √(Δx<sub>mm</sub>² + Δy<sub>mm</sub>²), &nbsp; <b>S / Z = Δ<sub>mm</sub> / λ</b></p>
<ul><li>Three quantities S, Z, Δ: know two, get the third.</li>
<li>All points in the same plane share the scale Z/λ (m per mm on the CCD). Find it once from something you know (a door width, a speed × time, a known edge) and reuse it.</li>
<li>Parallel edges of a box have equal real length. If the same edge appears smaller on the CCD, it is further away: Z<sub>2</sub> = λ·S/Δ<sub>2</sub>. Depth differences give the third dimension.</li>
<li>Moving objects: real distance = speed × time; with the CCD distance this gives the scale and hence the altitude Z = λ·S/Δ<sub>mm</sub>.</li>
<li>Comparing objects at different, unknown depths is impossible (“it cannot be computed”).</li></ul>
<div class="trap">Do not apply Pythagoras to pixels and then divide by one α: with α<sub>x</sub> ≠ α<sub>y</sub> the result is wrong. Convert each axis to mm first.</div>` });

S.push({ id: 'stereo', title: 'Stereo vision: depth from disparity', kw: 'stereo depth disparity baseline triangulation epipolar rectification matching calibration essential matrix two cameras left right', html: `
<p>Two identical cameras (same λ) with parallel optical axes, the second shifted by the baseline B along x: T<sub>c2</sub><sup>c1</sup> = Trans(B, 0, 0). A point P has the same depth z in both and x<sub>1</sub> = x<sub>2</sub> + B:</p>
<p class="eq">u₁ = λx₁/z, u₂ = λx₂/z ⇒ (u₁ − u₂)/λ = B/z ⇒ <b>z = λB/(u₁ − u₂)</b> = f<sub>pix</sub>B / disparity<sub>pix</sub></p>
<p>Then x₁ = u₁z/λ, y₁ = v₁z/λ gives P in camera 1, and P<sub>b</sub> = T<sub>c1</sub><sup>b</sup>·P. Lecture notes write the same with left/right cameras: <sup>L</sup>x = λ<sub>L</sub><sup>L</sup>X/<sup>L</sup>Z, <sup>R</sup>x = λ<sub>R</sub><sup>R</sup>X/<sup>R</sup>Z with <sup>L</sup>t<sub>R</sub> = (d, 0).</p>
<ul><li>Large disparity = close; zero disparity = infinitely far. A longer baseline gives better depth resolution.</li>
<li><b>Pipeline:</b> camera calibration → image rectification (make epipolar lines horizontal) → stereo matching (find the same feature in both images) → disparity → triangulation.</li>
<li><b>Problems:</b> calibration errors, poor image resolution, occlusions, violation of brightness consistency, low-contrast regions.</li>
<li><b>General two views:</b> detect features q<sub>j</sub> in both keyframes, match them, remove outliers, then estimate the relative pose (R, t) through the essential matrix E = [t]<sub>×</sub>R.</li></ul>` });

S.push({ id: 'task', title: 'Task frames from taught points and camera ↔ task ↔ base chains', kw: 'task frame taught points ur5 p0 px py cross product gram schmidt task space base space camera chain object', html: `
<p>The robot TCP is moved to P0 (origin), Px (on the x-axis) and Py (on the y-axis), all read in the base frame:</p>
<p class="eq">x = (Px − P0)/|Px − P0|, &nbsp; y = (Py − P0)/|Py − P0|, &nbsp; z = x × y, &nbsp; T<sub>task</sub><sup>B</sup> = [x y z P0; 0 0 0 1]</p>
<p>If the third point P2 is only <i>somewhere in the xy-plane</i>: z = unit(x × (P2 − P0)), y = z × x.</p>
<p>With a camera that sees the same three points: back-project them (known depth), build T<sub>task</sub><sup>C</sup> the same way, and chain: P<sub>B</sub> = T<sub>task</sub><sup>B</sup>(T<sub>task</sub><sup>C</sup>)⁻¹P<sub>C</sub>. Alternatively T<sub>C</sub><sup>B</sup> = T<sub>task</sub><sup>B</sup>(T<sub>task</sub><sup>C</sup>)⁻¹.</p>` });

S.push({ id: 'imgproc', title: 'Image processing: histogram, thresholding, morphology, features', kw: 'segmentation thresholding histogram gray level grey 256 erosion dilation opening closing binary features corners blobs harris shi tomasi susan fast mser log dog sift surf edge detection preprocessing', html: `
<ul><li><b>Grey image:</b> 256 grey levels (8 bit). The <b>histogram</b> counts how often each grey level occurs.</li>
<li><b>Thresholding (segmentation):</b> choose a level between the background peak and the object peak of the histogram; pixels above → 1 (object), below → 0. Splits the image into homogeneous regions: objects and background.</li>
<li><b>Erosion:</b> shrinks white regions, removes small noise specks and thin bridges (separates touching objects). <b>Dilation:</b> grows regions, fills small holes and gaps. Opening = erosion then dilation; closing = dilation then erosion.</li>
<li><b>Corners</b> (intersection of edges): high localization accuracy, good for visual odometry, less distinctive. Methods: Harris, Shi-Tomasi, SUSAN, FAST.</li>
<li><b>Blobs</b> (pattern that differs from its neighbours in intensity/texture): more distinctive, better for place recognition, less accurate localization. Methods: MSER, LoG, DoG (SIFT), SURF.</li>
<li><b>Pre-processing</b> before use: noise reduction (filtering), re-calibration, edge detection, change of representation.</li></ul>` });

S.push({ id: 'servo', title: 'Vision-based robot control (visual servoing)', kw: 'visual servoing pbvs ibvs position based image based eye in hand eye to hand look and move feedback camera configuration', html: `
<ul><li><b>Visual servoing</b> uses the camera inside the feedback loop. It is more accurate than “look and move” (look once, then move blindly). It combines image processing, kinematics/dynamics, control theory and real-time computing.</li>
<li><b>Camera configurations:</b> eye-in-hand (camera on the end-effector), eye-to-hand (fixed camera watching the robot), or both cooperating.</li>
<li><b>PBVS (position-based):</b> extract features → estimate the object pose <sup>c</sup>x̂ → Cartesian control law on the pose error <sup>c</sup>x<sub>d</sub> − <sup>c</sup>x̂. Needs a calibrated camera and an object model; errors in the estimate go straight into the result.</li>
<li><b>IBVS (image-based):</b> control law directly on the image feature error f<sub>d</sub> − f. No pose estimation; robust to calibration errors, but the 3D path is not controlled.</li></ul>` });

S.push({ id: 'sensors', title: 'Robot sensors overview and sensor fusion', kw: 'sensor transducer transduction encoder tachometer gps ultrasonic laser ir gyroscope accelerometer compass imu sensor fusion kalman filter preprocessing localization obstacle detection', html: `
<ul><li><b>Sensor:</b> an electrical/mechanical/chemical device that maps an environmental attribute to a quantitative measurement, based on a <b>transduction principle</b> (conversion of energy from one form to another, e.g. acoustic → electrical).</li>
<li>Robots need sensors for localization (where am I?), obstacle detection (will I hit anything?), awareness of surroundings / goal seeking, and task-specific perception (crop line, fork holes, faces).</li></ul>
<table class="grid"><tr><th>Measurement</th><th>Typical sensor</th></tr>
<tr><td>Joint angle</td><td>Encoder (also potentiometer)</td></tr><tr><td>Speed of rotation</td><td>Tachometer</td></tr>
<tr><td>Absolute position</td><td>GPS</td></tr><tr><td>Distance to an object</td><td>Ultrasonic, laser, IR (optical) range sensor</td></tr>
<tr><td>Touch</td><td>Switch, pressure switch</td></tr><tr><td>Direction of travel</td><td>Compass</td></tr>
<tr><td>Tilt / rate of tilt</td><td>Accelerometer, tilt sensor / gyroscope</td></tr><tr><td>Quality, size of a part</td><td>Machine vision</td></tr></table>
<ul><li><b>Sensor fusion</b>, because one sensor is usually not enough: real sensors are noisy, have limited accuracy, can fail (redundancy), see only part of the environment, and two cheap sensors can beat one expensive one.</li>
<li>Fuse measurements from different sensors, positions or times, accounting for their uncertainty: Kalman filtering, neural networks… Example: gyroscope (rotation) + accelerometer (gravity, linear acceleration) + e-compass (direction) → accurate 3D orientation and position.</li>
<li>Processing chain: sensor → pre-processing (each sensor) → data fusion.</li></ul>` });

/* ------------------------------------------------------------------ PROBLEMS */
const CAM = 'λ = 8 mm, α<sub>x</sub> = 79.2 pix/mm, α<sub>y</sub> = 120.5 pix/mm, o<sub>r</sub> = o<sub>c</sub> = 250 pix';

P.push({ id: 'drone', src: 'Vision exercises (week 8) Ex 1 · Re-exam May 2025 Q4.1–4.5', title: 'Police drone: car distance, altitude, take-off point', kw: 'drone police car speed 43 km/h altitude hover take-off landing area H pictures',
  q: 'A drone hovers with its camera pointing straight down. The car is at pixel P1 = [476, 380] at t₁ = 15 s and P2 = [147, 117] at t₂ = 18 s. Speed 43 km/h. The take-off area H is at pixel p<sub>b</sub> = [450, 50]. Find (1) the distance in pixels, (2) on the image plane, (3) in metres, (4) the altitude Z, (5) the camera position seen from H.',
  given: CAM + '. Figure: r points left, c up, camera x right, y down; base x<sub>b</sub> right, y<sub>b</sub> up.',
  steps: [
    'Δr = 476 − 147 = 329 pix, Δc = 380 − 117 = 263 pix → √(329² + 263²) = <b>421 pix</b>.',
    'Δx = 329/79.2 = 4.1540 mm, Δy = 263/120.5 = 2.1826 mm → √(4.1540² + 2.1826²) = <b>4.6925 mm</b>.',
    '43 km/h = 11.944 m/s; Δs = 11.944 × 3 s = <b>35.83 m</b>.',
    'Scale = 35.83 m / 4.6925 mm = 7.636 m per mm = Z/λ → <b>Z = 8 × 7.636 = 61.09 m</b>.',
    'H relative to the principal point: (450 − 250)/79.2 = 2.525 mm → 2.525 × 7.636 = 19.28 m; (50 − 250)/120.5 = −1.660 mm → −12.67 m.',
    'Signs: H is left of and below the image centre (large r = left, small c = down). The camera is right of and above H, so seen from H it is at +x<sub>b</sub> and +y<sub>b</sub>, at height 61.09 m.'],
  ans: '(1) 421 pix (B) · (2) 4.6925 mm (B) · (3) 35.83 m (D) · (4) Z = 61.09 m (C) · (5) The exercise solution prints [19.28, −12.67, 61.09] m (option B). Reading the figure gives [19.28, 12.67, 61.09] m (option C). No official answer key was found; know both.',
  trap: 'The exercise sheet states α<sub>x</sub> = 79.3 but its numbers come from 79.2 (the re-exam uses 79.2).',
  calc: [['drone', 'm25q4', 'Drone calculator'], ['measure', 'drone12', 'Pixel ↔ mm distance']] });

P.push({ id: 'couch', src: 'Vision exercises (week 8) Ex 2', title: 'Couch and door: can it pass?', kw: 'couch sofa ikea door furniture box prism length height width wall 80 cm',
  q: 'A box-shaped couch stands with its back against the wall, next to a door 0.8 m wide. The image plane is parallel to the wall, about 8 m away. Pixels: P1 = [476, 222], P2 = [295, 222], P3 = [295, 99], P4 = [476, 99], P5 = [448, 226], P6 = [290, 226], P7 = [290, 117], P8 = [210, 117], P9 = [147, 117] (P8, P9 = door edges; P5–P8 on the wall). Find length, height and width. Can it pass the door?',
  given: CAM + '. Edges P1P5, P2P6, P3P7 are parallel to z<sub>C</sub>.',
  steps: [
    'Door: |210 − 147| = 63 pix → 63/79.2 = 0.7955 mm. Wall depth z<sub>w</sub> = λ·W/Δ = 8 × 0.8/0.7955 = <b>8.046 m</b>.',
    'Length (back edge P5–P6, in the wall plane): 158 pix → 1.995 mm → L = 1.995 × 8.046/8 = <b>2.0 m</b>.',
    'Height (back edge P6–P7): 109 pix in c → 109/120.5 = 0.905 mm → H = 0.905 × 8.046/8 = <b>0.91 m</b>.',
    'Front edge P2–P3 has the same real height but looks bigger: 123 pix → 1.021 mm → z<sub>front</sub> = 8 × 0.91/1.021 = 7.13 m.',
    'Width = 8.046 − 7.13 = <b>0.92 m</b>. (Check: front length P1–P2 = 181 pix → 2.285 mm × 7.13/8 = 2.04 m ≈ L.)',
    'Smallest dimension ≈ 0.91 m > 0.8 m door.'],
  ans: 'Length 2 m, height 0.9 m, width 0.9 m. It can NOT pass the door.',
  calc: [['couch', 'couch', 'Couch calculator'], ['measure', 'couchL', 'Depth from door width']] });

P.push({ id: 'people', src: 'Vision exercises (week 8) Ex 3', title: 'Social robot: which person is taller?', kw: 'people person height tall taller social robot head feet',
  q: 'Heads and feet on the CCD: P1H = [263, 485], P1F = [263, 154], P2H = [234, 401], P2F = [234, 190]. (1) Which person is taller? (2) If P1 stands 5 m and P2 8 m from the camera, which is taller? (3) How tall are they?',
  given: CAM,
  steps: [
    'Without depths the image only gives size/depth ratios. Person 1 looks bigger, but that says nothing about real height → <b>it cannot be computed</b>.',
    'P1: 485 − 154 = 331 pix (along c) → 331/120.5 = 2.747 mm → H₁ = 2.747 × 5/8 = <b>1.72 m</b>.',
    'P2: 401 − 190 = 211 pix → 211/120.5 = 1.751 mm → H₂ = 1.751 × 8/8 = <b>1.75 m</b>.'],
  ans: '(1) It cannot be computed · (2) P2 is taller · (3) P1 = 1.72 m, P2 = 1.75 m.',
  calc: [['heights', 'people', 'Two-object height calculator']] });

P.push({ id: 'cube', src: 'Vision exam Q4.1', title: 'Project the 8 corners of a cube to pixels', kw: 'cube corners project projection eight points pixels 313 346',
  q: 'A cube has corners (in the camera frame, m) P1 = [−0.1, −0.1, 1], P2 = [0.2, −0.1, 1], P3 = [0.2, 0.2, 1], P4 = [−0.1, 0.2, 1], and P5–P8 the same at z = 2. Find the pixel projections.',
  given: 'f = 8 mm, α<sub>x</sub> = 79.2, α<sub>y</sub> = 120.5 pix/mm, o<sub>r</sub> = o<sub>c</sub> = 250 pix. Sensor origin in the positive x-y quadrant → course sign (minus).',
  steps: [
    'f<sub>x</sub> = 8 × 79.2 = 633.6 pix, f<sub>y</sub> = 8 × 120.5 = 964 pix.',
    'r = 250 − 633.6·x/z, c = 250 − 964·y/z.',
    'P1: r = 250 + 63.4 = 313, c = 250 + 96.4 = 346. P2 (x = 0.2): r = 250 − 126.7 = 123. P3 (y = 0.2): c = 250 − 192.8 = 57.',
    'z = 2 halves the offsets: P5: r = 250 + 31.7 = 282, c = 250 + 48.2 = 298; P7: r = 250 − 63.4 = 187, c = 250 − 96.4 = 154.'],
  ans: 'P1 = [313; 346], P2 = [123; 346], P3 = [123; 57], P4 = [313; 57], P5 = [282; 298], P6 = [187; 298], P7 = [187; 154], P8 = [282; 154] (the 2nd option).',
  trap: 'The distractors use the wrong α for one axis or forget the 1/z scaling of the back face.',
  calc: [['proj', 'vq41', 'Projection calculator']] });

P.push({ id: 'plane', src: 'Vision exam Q4.2', title: 'Distance to a plane from two points 0.3 m apart', kw: 'distance plane depth two points 0.3 m 313 155 known distance',
  q: 'Two points on a plane parallel to the CCD project to (r, c) = (313, 250) and (155, 250). They are 0.3 m apart. Find the distance d of the plane.',
  given: 'f = 8 mm, α<sub>x</sub> = 79.2, α<sub>y</sub> = 120.5 pix/mm, o<sub>r</sub> = o<sub>c</sub> = 250.',
  steps: ['Δr = 313 − 155 = 158 pix, Δc = 0 → Δ = 158/79.2 = 1.995 mm.', 'd = λ·S/Δ = 8 × 0.3/1.995 = <b>1.203 m</b>.'],
  ans: 'd ≈ 1.2 m.',
  calc: [['measure', 'vq42', 'Measure calculator']] });

P.push({ id: 'keyboard', src: 'Exam Winter 2025 Q4.1–4.4', title: 'Robot types “CIAO” on a keyboard seen by a downward camera', kw: 'keyboard ciao letters keys tabs 1 cm table camera end effector x q new position',
  q: 'A keyboard of 1 cm keys (rows: C D E A F / H I L Q P / K X Z S O) lies on the table. The camera at the end-effector looks down with T<sub>c</sub><sup>b</sup> = [1 0 0 0; 0 −1 0 0.3; 0 0 −1 0.5]. (4.1) Corners P1–P4 on the image plane? (4.2) Pixels of C, I, A, O? (4.3) Their base-frame positions? (4.4) After moving to T2 = [1 0 0 −0.03; 0 −1 0 0.33; 0 0 −1 0.5], pixels of X and Q?',
  given: 'λ = 8 mm, α<sub>x</sub> = 79.2, α<sub>y</sub> = 120.5 pix/mm, o<sub>r</sub> = 250, o<sub>c</sub> = 160 pix. Figure: camera x right, y down, its origin on the bottom edge of the keyboard 3 keys from the left; r points left, c up.',
  steps: [
    'Depth: table at Z = 0, camera at t<sub>z</sub> = 0.5 m, looking down → z = 0.5 m for every key. u = λx/z = 16·x (x in m → u in mm).',
    'Corners in the camera frame: P1 = (−0.03, −0.03), P2 = (−0.03, 0), P3 = (0.02, 0), P4 = (0.02, −0.03) m → × 16 → <b>P<sub>c</sub> = [−0.48 −0.48 0.32 0.32; −0.48 0 0 −0.48] mm</b>.',
    'Key centres (camera, m): C (−0.025, −0.025), I (−0.015, −0.015), A (0.005, −0.025), O (0.015, −0.005).',
    'Pixels (r opposite x, c opposite y → minus): r = 250 − 79.2·u, c = 160 − 120.5·v. C: u = v = −0.4 mm → (281.7, 208.2) → <b>(282, 208)</b>; I: (269, 189); A: (244, 208); O: (231, 170).',
    'Base: X = t<sub>x</sub> + x, Y = t<sub>y</sub> − y, Z = 0.5 − 0.5 = 0 → C (−25, 325, 0), I (−15, 315, 0), A (5, 325, 0), O (15, 305, 0) mm.',
    'Q4.4: base X = (−15, 305, 0) mm, Q = (5, 315, 0) mm. New camera coords x = X + 0.03, y = 0.33 − Y: X → (0.015, 0.025) m → u = 0.24, v = 0.4 mm → (231, 112); Q → (0.035, 0.015) → (206, 131).'],
  ans: '4.1 A · 4.2 C: C (282, 208), I (269, 189), A (244, 208), O (231, 170) · 4.3 D: C (−25, 325, 0), I (−15, 315, 0), A (5, 325, 0), O (15, 305, 0) mm · 4.4 C: X (231, 112), Q (206, 131).',
  calc: [['keyboard', 'w25q4', 'Keyboard / grid calculator']] });

P.push({ id: 'eecam', src: 'Lecture notes example 1 · Exam 2019 P4.2–4.3', title: 'Camera on the end-effector: object in camera frame and its pixel', kw: 'end effector camera eye in hand object 0.1 0.1 0.1 pixel 445 240 T_C^B 500',
  q: 'The camera pose is T<sub>C</sub><sup>B</sup> = [1 0 0 0.3; 0 −1 0 0.1; 0 0 −1 0.9]. An object is at P<sub>o</sub> = (0.1, 0.1, 0.1) in the base. Find it in the camera frame and its pixel. f<sub>x</sub> = f<sub>y</sub> = 500 pix (λ/s), principal point (320, 240).',
  given: 'f = λ/s = 500 pix, o<sub>r</sub> = 320, o<sub>c</sub> = 240.',
  steps: [
    'P<sub>c</sub> = Rᵀ(P<sub>b</sub> − t) = diag(1, −1, −1)·(0.1 − 0.3, 0.1 − 0.1, 0.1 − 0.9) = <b>(−0.2, 0, 0.8)</b>.',
    'u<sub>pix</sub> = (λ/s)·x/z = 500 × (−0.2/0.8) = −125 = −(r − o<sub>r</sub>) → r − o<sub>r</sub> = 125.',
    'v<sub>pix</sub> = 500 × 0/0.8 = 0 → c = o<sub>c</sub>.',
    'r = 125 + 320 = <b>445</b>, c = <b>240</b>.'],
  ans: 'P<sub>c</sub> = (−0.2, 0, 0.8) m; pixel (445, 240). The 2019 solution also lists (195, 240) for the + convention.',
  calc: [['proj', 'e19p4', 'Projection calculator'], ['task', 'e19p41', '2019 P4.1 task frame']] });

P.push({ id: 'stereo', src: 'Lecture notes example 2 · Exam 2020 P4.3', title: 'Stereo camera on the end-effector: depth and point in the base', kw: 'stereo two cameras baseline 0.1 disparity 0.05 -0.05 depth z = 1 base frame 0.45 0.2',
  q: 'Two parallel cameras, T<sub>c2</sub><sup>c1</sup> = Trans(B, 0, 0), B = 0.1 m, λ = 1 m. P projects to (u₁, v₁) = (0.05, 0) and (u₂, v₂) = (−0.05, 0). (3.1) Depth z? (3.2) Vector from P to camera 1? (3.3) P in the base if T<sub>c1</sub><sup>B</sup> = [1 0 0 0.4; 0 −1 0 0.2; 0 0 −1 1].',
  given: 'B = 0.1 m, λ = 1 m, same z in both cameras.',
  steps: [
    'x₁ = u₁z/λ, x₂ = u₂z/λ, and x₁ = x₂ + B → (u₁ − u₂)/λ = B/z.',
    'z = B/((u₁ − u₂)/λ) = 0.1/(0.1/1) = <b>1 m</b>.',
    'P<sub>c1</sub> = (u₁z/λ, v₁z/λ, z) = <b>(0.05, 0, 1) m</b>.',
    'P<sub>B</sub> = T·P<sub>c1</sub> = (0.4 + 0.05, 0.2 − 0, 1 − 1) = <b>(0.45, 0.2, 0) m</b>.'],
  ans: 'z = 1 m; P<sub>c1</sub> = (0.05, 0, 1) m; P<sub>B</sub> = (0.45, 0.2, 0) m.',
  calc: [['stereo', 'e20p43s', 'Stereo calculator'], ['backproj', 'e20p43', 'Back-projection to base']] });

P.push({ id: 'ball16', src: 'Exam 2016 P4.3–4.5', title: 'Ball on a table: pixel → camera → robot base → joint angles', kw: 'ball table 2016 two link planar pixel 470 290 400 0.8 camera frame robot base joint angles',
  q: 'The ball is seen at pixel [470, 290] with f<sub>x</sub> = f<sub>y</sub> = 400 pix, principal point (320, 240), depth z<sub>c</sub> = 0.8 m. (4.3) Ball in the camera frame? (4.4) In the robot base, with T<sub>w0</sub> = [0 1 0 0; 1 0 0 0.3; 0 0 −1 0] and T<sub>wc</sub> = [I | (0.1, −0.1, 0.5)]? (4.5) Joint angles of the 2-link arm (l₁ = l₂ = 0.1 m) to reach it?',
  given: 'Pixel values are garbled in the PDF; (470, 290) is read back from the solution arithmetic.',
  steps: [
    'x<sub>c</sub> = (o<sub>r</sub> − r)·z/f<sub>x</sub> = (320 − 470)·0.8/400 = <b>−0.3 m</b>; y<sub>c</sub> = (240 − 290)·0.8/400 = <b>−0.1 m</b>; z<sub>c</sub> = 0.8 m.',
    'Solution: p<sub>r</sub> = T<sub>w0</sub>·inv(T<sub>wc</sub>)·[−0.3; −0.1; 0.8; 1] = <b>(0, −0.1, −0.3)</b>.',
    'IK with x = 0, y = −0.1: cos q₂ = (0.01 − 0.02)/0.02 = −0.5 → q₂ = ±120°.',
    'q₁ = −30°, q₂ = −120°, or q₁ = −150°, q₂ = 120°.'],
  ans: 'p<sub>c</sub> = (−0.3, −0.1, 0.8) m; robot base (0, −0.1, −0.3) as printed (x<sub>r</sub>, y<sub>r</sub>) = (0, −0.1); q = (−30°, −120°) or (−150°, 120°).',
  calc: [['backproj', 'e16p43', 'Back-projection'], ['matlab', 'e16p4', 'Frame chain (scratchpad)'], ['ik2r', 'e16p45', '2-link IK']] });

P.push({ id: 'task17', src: 'Exam 2017 P4.1–4.4', title: 'UR5 task frame, camera points, object in base', kw: 'ur5 task frame 2017 p0 px py camera 1 m above table 500 pixel object 340 360',
  q: 'P0 = (0.3, 0.2, 0.1), Px = (0.6536, 0.5536, 0.1), Py = (0.0879, 0.4121, 0.1) m in the base. A camera 1 m above the table (z orthogonal to it), f = 500 pix, principal point (320, 240), sees them at (270, 140), (270, 390), (420, 140). (4.1) T<sub>task</sub><sup>B</sup>, (4.2) points in the camera frame, (4.3) T<sub>task</sub><sup>C</sup>, (4.4) base coordinates of an object at pixel (340, 360).',
  given: 'The 2017 solution uses the + convention: x = (r − o<sub>r</sub>)z/f.',
  steps: [
    'x = (0.3536, 0.3536, 0)/0.5 = (0.7071, 0.7071, 0); y = (−0.2121, 0.2121, 0)/0.3 = (−0.7071, 0.7071, 0); z = (0, 0, 1). T<sub>task</sub><sup>B</sup> = [x y z (0.3, 0.2, 0.1)].',
    'Camera points (z = 1): p0 = (−0.1, −0.2, 1), px = (−0.1, 0.3, 1), py = (0.2, −0.2, 1).',
    'In the camera: x = (0, 1, 0), y = (1, 0, 0), z = x × y = (0, 0, −1) → T<sub>task</sub><sup>C</sup> = [0 1 0 −0.1; 1 0 0 −0.2; 0 0 −1 1].',
    'Object: (340 − 320)/500 = 0.04, (360 − 240)/500 = 0.24 → p<sub>c</sub> = (0.04, 0.24, 1). In the task frame: (T<sub>task</sub><sup>C</sup>)⁻¹p<sub>c</sub> = (0.44, 0.14, 0).',
    'Base: P0 + 0.44·x<sub>B</sub> + 0.14·y<sub>B</sub> = <b>(0.5122, 0.6101, 0.1)</b>.'],
  ans: 'T<sub>task</sub><sup>B</sup> = [0.7071 −0.7071 0 0.3; 0.7071 0.7071 0 0.2; 0 0 1 0.1]; object at (0.5122, 0.6101, 0.1) m.',
  calc: [['task', 'e17p4', 'Task-frame calculator'], ['backproj', 'e17p42', 'Image points → camera']] });

P.push({ id: 'task19', src: 'Exam 2019 P4.1 · Exam 2020 P4.1–4.2', title: 'Task frames from taught points (2019, 2020)', kw: 'task frame 2019 2020 0.25 0.4526 0.0942 task2 p2 in plane cross product',
  q: '2019/2020 P4.1: P0 = (0.25, 0.25, 0.1 or 0.15), Px = (0.4526, 0.3357, ·), Py = (0.0942, 0.6184, ·). 2020 P4.2: P0 = (0.4, 0.2, 0.15), P1 = (0.6388, 0.224, 0.15) on x, P2 = (0.5321, 0.2903, 0.15) somewhere in the xy-plane, z = P0P1 × P0P2.',
  given: 'z-axis up from the table, right-handed.',
  steps: [
    'Px − P0 = (0.2026, 0.0857, 0), length 0.22 → x = (0.9210, 0.3896, 0). Py − P0 = (−0.1558, 0.3684, 0), length 0.4 → y = (−0.3895, 0.9210, 0). z = (0, 0, 1).',
    'T = [0.9210 −0.3895 0 0.25; 0.3896 0.9210 0 0.25; 0 0 1 0.1 (2020: 0.15)].',
    '2020 P4.2: x = unit(P1 − P0) = (0.995, 0.1, 0); z = unit(x × (P2 − P0)) = (0, 0, 1); y = z × x = (−0.1, 0.995, 0); origin (0.4, 0.2, 0.15).'],
  ans: 'See the matrices above.',
  calc: [['task', 'e19p41', '2019 P4.1'], ['task', 'e20p41', '2020 P4.1'], ['task', 'e20p42', '2020 P4.2']] });

P.push({ id: 'taskp4', src: 'Problem 4 (UR-5 on a table) · Task1 and Task2', title: 'Task frames from measured points, step by step (normalise, cross product, re-orthogonalise)', kw: 'task frame ur-5 ur5 table p0 px py p1 p2 normalise cross product re-orthogonalise task1 task2 matlab 23 5.7',
  q: 'A UR-5 robot is mounted on a table. Task1 is defined by P0 (origin), Px (on the x-axis) and Py (on the y-axis), right-handed with z up from the table: P0 = [0.25, 0.25, 0.15], Px = [0.4526, 0.3357, 0.15], Py = [0.0942, 0.6184, 0.15] m. Find T<sub>Task1</sub><sup>B</sup>. Task2 is defined by P0 (origin), P1 on the x-axis and P2 somewhere in the x-y plane, with z = P0P1 × P0P2: P0 = [0.4, 0.2, 0.15], P1 = [0.6388, 0.224, 0.15], P2 = [0.5321, 0.2903, 0.15] m.',
  given: 'Coordinates read from the robot controller (base frame).',
  steps: [
    String.raw`The columns of T are the task frame's axes and origin, written in base coordinates: build each axis from the points, normalise it to length 1, and stack: \[T_{Task}^B = \begin{bmatrix} \hat{x} & \hat{y} & \hat{z} & P_0 \\ 0 & 0 & 0 & 1 \end{bmatrix}\]`,
    String.raw`<b>Task1, x-axis</b> (from P0 towards Px, normalised): \[\vec{x} = P_x - P_0 = \begin{bmatrix} 0.2026 \\ 0.0857 \\ 0 \end{bmatrix}\] \[|\vec{x}| = \sqrt{0.2026^2 + 0.0857^2} = 0.2200\] \[\hat{x} = \frac{\vec{x}}{|\vec{x}|} = \begin{bmatrix} 0.9210 \\ 0.3896 \\ 0 \end{bmatrix}\]`,
    String.raw`<b>Provisional y-axis</b> (from P0 towards Py, normalised): \[\vec{y} = P_y - P_0 = \begin{bmatrix} -0.1558 \\ 0.3684 \\ 0 \end{bmatrix}\] \[|\vec{y}| = 0.4000\] \[\hat{y}' = \begin{bmatrix} -0.3895 \\ 0.9210 \\ 0 \end{bmatrix}\]`,
    String.raw`<b>z-axis</b>: a cross product, which makes the frame right-handed: \[\hat{z} = \frac{\hat{x} \times \hat{y}'}{|\hat{x} \times \hat{y}'|} = \begin{bmatrix} 0 \\ 0 \\ 1 \end{bmatrix}\] It points up from the table, as the question says ✓.`,
    String.raw`<b>Recompute y</b> so it is exactly perpendicular (measured points are never perfectly at 90°, so do not use \(\hat{y}'\) directly): \[\hat{y} = \hat{z} \times \hat{x} = \begin{bmatrix} -0.3896 \\ 0.9210 \\ 0 \end{bmatrix}\]`,
    String.raw`<b>Stack</b>: \[T_{Task1}^B = \begin{bmatrix} 0.9210 & -0.3896 & 0 & 0.25 \\ 0.3896 & 0.9210 & 0 & 0.25 \\ 0 & 0 & 1 & 0.15 \\ 0 & 0 & 0 & 1 \end{bmatrix}\] Check: a pure rotation about z by \[\theta = \operatorname{atan2}(0.3896,\ 0.9210) \approx 23^\circ\] since \(\cos 23^\circ \approx 0.921\) and \(\sin 23^\circ \approx 0.391\).`,
    String.raw`<b>Task2, x-axis</b>: \[\vec{x} = P_1 - P_0 = \begin{bmatrix} 0.2388 \\ 0.0240 \\ 0 \end{bmatrix}\] \[|\vec{x}| = 0.2400\] \[\hat{x} = \begin{bmatrix} 0.995 \\ 0.100 \\ 0 \end{bmatrix}\]`,
    String.raw`<b>z-axis</b> from the cross product given in the question: \[\hat{z} = \frac{\overrightarrow{P_0P_1} \times \overrightarrow{P_0P_2}}{\left|\overrightarrow{P_0P_1} \times \overrightarrow{P_0P_2}\right|} = \begin{bmatrix} 0 \\ 0 \\ 1 \end{bmatrix}\]`,
    String.raw`<b>y-axis</b>: \[\hat{y} = \hat{z} \times \hat{x} = \begin{bmatrix} -0.100 \\ 0.995 \\ 0 \end{bmatrix}\] P2 is just some point in the plane, not on the y-axis, so y can only come from \(\hat{z} \times \hat{x}\), never from \(P_2 - P_0\) directly.`,
    String.raw`<b>Result</b>: \[T_{Task2}^B = \begin{bmatrix} 0.995 & -0.100 & 0 & 0.40 \\ 0.100 & 0.995 & 0 & 0.20 \\ 0 & 0 & 1 & 0.15 \\ 0 & 0 & 0 & 1 \end{bmatrix}\] a rotation of about 5.7° about z.`,
    '<b>MATLAB</b> (Task1): <pre>P0 = [0.25; 0.25; 0.15];\nPx = [0.4526; 0.3357; 0.15];\nPy = [0.0942; 0.6184; 0.15];\n\nx = (Px - P0) / norm(Px - P0);\nz = cross(x, Py - P0);\nz = z / norm(z);\ny = cross(z, x);\n\nT = [x y z P0; 0 0 0 1]</pre>'],
  ans: 'T<sub>Task1</sub><sup>B</sup> = [0.9210 −0.3896 0 0.25; 0.3896 0.9210 0 0.25; 0 0 1 0.15] (≈ 23° about z); T<sub>Task2</sub><sup>B</sup> = [0.995 −0.100 0 0.40; 0.100 0.995 0 0.20; 0 0 1 0.15] (≈ 5.7° about z).',
  trap: 'Py on the y-axis vs P2 only in the plane: in the second case ŷ must come from ẑ × x̂. Even with Py on the axis, re-orthogonalise (ŷ = ẑ × x̂) so the rotation part is exactly orthonormal.',
  calc: [['task', 'p4t1', 'Task1 (worked steps)'], ['task', 'p4t2', 'Task2 (worked steps)']] });

P.push({ id: 'concepts', src: 'Sensors lecture · theory questions', title: 'Short theory questions (sensors and vision lecture)', kw: 'theory concept question intrinsic extrinsic backward projection why stereo sensor fusion pbvs ibvs erosion dilation corner blob',
  q: 'Typical short questions that come straight from the lecture slides.',
  given: '',
  steps: [
    '<b>Intrinsic vs extrinsic?</b> Intrinsic: λ (f<sub>x</sub>, f<sub>y</sub>), s<sub>x</sub>, s<sub>y</sub>, o<sub>r</sub>, o<sub>c</sub>: map camera coordinates to pixels. Extrinsic: camera pose (R, t) relative to the world.',
    '<b>Can one image give the 3D position?</b> No: backward projection needs depth. Use stereo, motion, a known size or a known plane.',
    '<b>Which person is taller (no depth)?</b> Cannot be computed.',
    '<b>Why sensor fusion?</b> Noise, limited accuracy, failures/redundancy, partial view, cost.',
    '<b>PBVS vs IBVS?</b> PBVS estimates the 3D pose and controls in Cartesian space; IBVS controls the image-feature error directly.',
    '<b>Eye-in-hand vs eye-to-hand?</b> Camera on the end-effector vs fixed camera watching the robot.',
    '<b>Erosion vs dilation?</b> Erosion shrinks objects / removes specks; dilation grows them / fills holes.',
    '<b>Corners vs blobs?</b> Corners localise better (Harris, Shi-Tomasi, FAST); blobs are more distinctive (MSER, LoG, DoG/SIFT, SURF).',
    '<b>Stereo pipeline and problems?</b> Calibration → rectification → matching → triangulation; calibration errors, resolution, occlusions, brightness changes, low contrast.'],
  ans: 'See the theory chapters for details.',
  calc: [] });

G.GUIDE = G.GUIDE || {};
G.GUIDE.vis = { title: 'Vision guide', sections: S, problems: P, lead: 'Theory from the sensors lecture and the handwritten vision notes, then every vision problem from the week 8 exercises, the vision exam questions, the notes and past exams, each with a worked solution. Type in the filter to narrow everything on this page; the search box at the top searches the whole handbook.', ph: 'Filter this guide, e.g. stereo, couch, pixel sign, 2017…' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
