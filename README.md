# DTU 34753 Robotics · interactive exam handbook

Open **`index.html`** in any browser. It is one self-contained file and works offline (no internet needed during the exam).

- 9 topics with formula notes (rotations, DH & forward kinematics, inverse kinematics, Jacobian, trajectories, dynamics, control, vision & sensors, matrix scratchpad).
- **Serial-chain builder** (DH & FK topic): add revolute and prismatic joints in any order, reorder or delete them, and get forward kinematics, the Jacobian, and numeric inverse kinematics with every solution branch (constraints like `d2 > 0` pick the one you want).
- 29 calculators. Each has a **Load a problem** menu with the numbers from a real weekly exercise or exam question; change any value to solve your own variant.
- **Exam & exercise finder** with 94 problems (weekly exercises 2–8, vision questions and lecture notes, exams 2016–2020, Winter 2025, May 2025), each linking to its prefilled calculator and marked with how it was verified.
- **Vision guide** (`#g/vis`): theory chapters (pinhole model, pixel sign convention, forward/backward projection, measuring with one camera, stereo, task frames, image processing, visual servoing, sensors) and every vision problem from the week 8 exercises, the vision exam, the lecture notes and past exams, each with its figure, a worked solution, the MCQ answer and links to prefilled calculators. Has its own filter and a practice mode that hides the solutions.
- Search box (press `/`) covers topics, calculators, presets and every theory chapter and solved problem of the guide.

## Rebuild after editing

```sh
python3 build.py          # writes index.html from src/
node runall.js [filter]   # prints every preset's result for checking against the solutions
```

`src/engine.js` holds the maths, `src/calcs.js` the calculators and presets, `src/content.js` the notes and the finder list, `src/guide.js` the vision guide, `src/figs.js` the embedded figures (regenerate with `python3 src/figs/make_figs.py`), `src/app.js` the page logic.

## Known gaps

- Winter 2025 / May 2025: no answer key in the course files; results were checked against the MCQ options. Winter Q5.2 has no exactly matching option (model gives ≈ 0.005 rad).
- Questions whose figures were not captured (Winter Q1.2, Q2.1–2.2; May Q2.1–2.2; Exam 2017 P2) have calculators but no presets.
