# DTU 34753 Robotics · interactive exam handbook

Open **`index.html`** in any browser. It is one self-contained file and works offline (no internet needed during the exam).

- 9 topics with formula notes (rotations, DH & forward kinematics, inverse kinematics, Jacobian, trajectories, dynamics, control, vision & sensors, matrix scratchpad).
- **Serial-chain builder** (DH & FK topic): add revolute and prismatic joints in any order, reorder or delete them, and get forward kinematics, the Jacobian, and numeric inverse kinematics with every solution branch (constraints like `d2 > 0` pick the one you want).
- 29 calculators. Each has a **Load a problem** menu with the numbers from a real weekly exercise or exam question; change any value to solve your own variant.
- **Exam & exercise finder** with 94 problems (weekly exercises 2–8, vision questions and lecture notes, exams 2016–2020, Winter 2025, May 2025), each linking to its prefilled calculator and marked with how it was verified.
- **Vision guide** (`#g/vis`): theory chapters (pinhole model, pixel sign convention, forward/backward projection, measuring with one camera, stereo, task frames, image processing, visual servoing, sensors) and every vision problem from the week 8 exercises, the vision exam, the lecture notes and past exams, each with its figure, a worked solution, the MCQ answer and links to prefilled calculators. Has its own filter and a practice mode that hides the solutions.
- **Control guide** (`#g/ctrl`): formula sheet and 14 theory chapters (Laplace, transfer functions, block algebra, P/PI/PD/PID, steady-state error, DC motor and gears, independent joint control, Routh–Hurwitz, saturation and feedforward, inverse dynamics / computed torque and robust control from the handwritten notes, why IJC works) and 22 solved problems: every week 7 control exercise (A1–E2, 7.4, 7.5), the lecture examples, the inverse-dynamics example from the handwritten notes and the control questions of the exams 2016, 2017, 2019, 2020, Winter 2025 and May 2025.
- **Motor Control — Independent Joint Model & Controllers** (`#g/motor`, `src/guide_motor.js`): notation translator (exam vs slide symbols by SI unit), full and reduced open-loop motor models, pole counting, a closed-loop method for P/PD/PI/PID/feedforward with the full P derivation, steady-state error table, the torque-input convention of the controller slides, and exam Q5.1–Q5.2 worked through. Maths is LaTeX rendered by KaTeX 0.16, inlined from `src/vendor/` (fonts embedded) so the page still works offline; only `\( \)` and `\[ \]` delimiters are rendered, on guide pages.
- New control calculators: PD/PID joint designer with saturation simulation, inverse dynamics (computed torque) simulation, Routh–Hurwitz table with stable gain range, and gear ratio vs coupling for a 2-link arm.
- **Visual solutions** (every calculator): matrices are drawn with brackets, row/column labels and colour (rotation block, origin column, filled-in unknowns); products are shown factor by factor in multiplication order (A₁·A₂·…= T, J·q̇ = ξ, M·c = b). Interactive 3D views (drag to rotate, top/front/side buttons) show frames step by step, the robot arm with joint sliders and every IK solution, cameras with their field of view and rays. 2D figures show planar arms with their angles, similar triangles, stereo geometry and the image plane with the r/c sign convention. Control calculators draw the block diagram with your numbers, the pole map and annotated responses; trajectories have a time slider that reads q, q̇, q̈ at any instant.
- **Visual inputs**: matrices are edited in a grid (+/− row/column, identity), rotation sequences as a list of steps with world/current toggles and reordering, frame tables and trajectory segments as editable rows. Every editor has an “edit as text” switch.
- Search box (press `/`) covers topics, calculators, presets and every theory chapter and solved problem of both guides.
- **Extra practice** (`#g/extra`): NUS ME4245 quizzes (2007, 2017, 2021, 2024), the NUS dynamics examples and exercise sheets and the Fu–Lee–Gonzalez Lagrange example, limited to 34753 topics (no end-effector statics, no Newton–Euler). 7 theory notes, 22 solved problems, each with its figure, a worked solution, a live visual and a preloaded calculator. New calculators: block / rigid-body motions about arbitrary lines, angles of any 3-rotation sequence, DH chain with base/tool frames and a clickable task-singularity map, Euler–Lagrange dynamics of any 1–3 joint arm from its bodies, computed-torque trajectory design, rigid-body kinetic energy.

## Rebuild after editing

```sh
python3 build.py          # writes index.html from src/
node runall.js [filter]   # prints every preset's result for checking against the solutions
```

`src/engine.js` holds the maths, `src/viz.js` the drawing (3D scene, 2D figures, block diagrams, pole maps, image views, time scrubber), `src/calcs.js` the calculators and presets, `src/content.js` the notes and the finder list, `src/guide.js` the vision guide, `src/guide_ctrl.js` the control guide, `src/extra.js` the extra-practice page and its calculators (figures in `src/figsx`, regenerate `src/figs_extra.js` with `python3 src/figsx/make_figs.py`), `src/figs.js` the embedded figures (regenerate with `python3 src/figs/make_figs.py`), `src/app.js` the page logic.

## Known gaps

- Winter 2025 / May 2025: no answer key in the course files; results were checked against the MCQ options. Winter Q5.2 has no exactly matching option (model gives ≈ 0.005 rad).
- Questions whose figures were not captured (Winter Q1.2, Q2.1–2.2; May Q2.1–2.2; Exam 2017 P2) have calculators but no presets.
