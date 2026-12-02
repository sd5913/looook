
# LOOOOK
### Look · Hold · Shift · Follow · Navigate · Create

**A Gaze-Controlled Visual Attention Game**

LOOOOK is an interactive web-based serious game that explores how eye gaze can become both a game controller and a mechanism for practising visual attention.

The project is designed with children aged approximately 7–12 with ADHD-related attention challenges in mind. Players use an ordinary webcam to interact with a friendly bee, collect honey, navigate through a garden, and create their own honey cake.

Rather than simply replacing the mouse with eye movement, LOOOOK explores sustained attention, selective attention, attention shifting, visual tracking, and voluntary gaze control through progressively different gameplay activities.

**Course:** SD5913 — Creative Programming for Designers and Artists  
**Project type:** Gaze-controlled serious game / Interactive web experience  
**Team:** Three-person collaborative project  
**Technology:** HTML, CSS, JavaScript, MediaPipe Face Landmarker, HTML Canvas

> **Important:** LOOOOK is an experimental interaction and design research prototype. It is not a medical device and does not provide ADHD diagnosis, treatment, or clinically validated therapeutic outcomes.

---

## 1. Project Overview

### Concept

LOOOOK follows a small bee on a journey to make a honey cake.

Players complete three connected chapters by directing their visual attention toward different objects, targets, and pathways.

The experience progresses through:

**Look → Hold → Shift → Follow → Navigate → Create**

These interactions explore how players understand and intentionally control their gaze.

### Design Goals

- Explore eye gaze as an alternative interaction method.
- Encourage sustained visual attention through dwell-based tasks.
- Support intentional attention shifting between targets.
- Explore continuous gaze control through movement and drawing.
- Provide clear visual feedback for gaze-based interactions.
- Create a playful and accessible experience using a standard webcam.

---

## 2. Game Experience

### Chapter 1 — Collect the Honey

The player enters a flower garden and helps a bee collect nectar.

Gameplay:

1. Look toward a flower.
2. Maintain attention on the flower to collect nectar.
3. Shift attention toward the honey jar.
4. Hold attention on the jar to store nectar.
5. Repeat until five portions of honey have been collected.

Main interactions:

- Gaze target selection
- Dwell detection
- Attention shifting
- Visual progress feedback

The chapter explores sustained and selective visual attention.

### Chapter 2 — Fly Home

After collecting honey, the bee must return home.

The chapter contains two activities.

**Bee Flight**

The player guides the bee through four checkpoints using gaze direction and target positioning.

**Bee Maze**

The player guides the bee along a winding path toward the bakery.

The current gaze prototype includes assistance for following the intended path to accommodate approximate eye-position estimation.

Main interactions:

- Continuous gaze-based movement
- Directional control
- Visual tracking
- Spatial attention

### Chapter 3 — Make the Cake

The player uses gaze to prepare and decorate a honey cake.

**Spread Cream**

Follow a sequence of cream targets around the cake.

**Draw Honey**

Move gaze across the cake surface to create a honey trail.

**Add Decorations**

Select and place a strawberry, blueberries, and a star through gaze-based interaction.

Main interactions:

- Guided gaze movement
- Gaze trajectory drawing
- Dwell-based object selection
- Gaze-based placement

### Result Screen

The completed game displays the honey cake and a session summary, including gameplay progress and selected interaction measurements.

These measurements are intended for game feedback and usability evaluation, not medical assessment.

---

## 3. Eye Tracking Technology

LOOOOK uses MediaPipe Face Landmarker to estimate eye-related features through a standard webcam.

### Processing Pipeline

Webcam  
↓  
MediaPipe Face Landmarker  
↓  
Facial and iris landmarks  
↓  
Personal nine-point calibration  
↓  
Estimated screen gaze coordinates  
↓  
Smoothing and region-based detection  
↓  
Dwell or continuous gaze interaction  
↓  
Game actions

### Nine-Point Calibration

Before playing in Eye Mode, users complete a personal nine-point calibration.

The system presents targets across a 3 × 3 arrangement.

Eye-related features are sampled at each target, and the collected values are used to construct an approximate mapping between eye features and game coordinates.

Calibration is necessary because eye movement measurements vary with the user, viewing position, camera setup, and environmental conditions.

The current mapping is experimental and should not be interpreted as precise clinical eye-tracking measurement.

### Region-Based Gaze Interaction

For buttons, flowers, the honey jar, and decorations, LOOOOK uses target-region detection.

Instead of requiring pixel-perfect gaze coordinates, the game allows a surrounding recognition area.

Menu buttons use an accumulated gaze-attention mechanism:

- Attention inside a target increases its activation progress.
- Attention near the target can contribute partial progress.
- Brief movements outside the target gradually reduce progress.
- Reaching the activation threshold triggers the interaction.

This design is intended to improve usability when webcam-based gaze estimates fluctuate.

### Continuous Gaze Interaction

Other activities use estimated gaze position to influence movement and drawing.

Examples include:

- Bee flight
- Maze navigation
- Honey drawing
- Decoration placement

The game currently applies smoothing and some task-specific assistance. Additional accuracy and reliability improvements remain part of the development process.

---

## 4. How to Run

### Requirements

- A desktop or laptop computer
- A working webcam
- Google Chrome (primary development and test browser)
- JavaScript enabled
- Camera permission granted
- Python 3 or another local HTTP server
- Internet access to load MediaPipe dependencies and its model

Other browsers and devices have not yet been systematically validated.

### Step 1 — Clone the Repository

Open Terminal:

```bash
git clone https://github.com/sd5913/looook.git
cd looook
```

### Step 2 — Select the Integrated Game Branch

The current integrated gaze-controlled game is maintained in:

`feature/looook-integration`

Switch to this branch:

```bash
git switch feature/looook-integration
```

### Step 3 — Start a Local Server

From the repository root, run:

```bash
python3 -m http.server 8765
```

Keep the Terminal window running.

### Step 4 — Open the Game

Open Chrome and visit:

http://localhost:8765/LOOOOK_GAMEVer/index.html

Do not open the integrated game directly through a `file://` URL.

Webcam access generally requires a secure context such as HTTPS or localhost.

### Step 5 — Enable Eye Tracking

1. Click **Start Camera**.
2. Allow camera access.
3. Wait for MediaPipe to initialize.
4. Click **9-Point Calibration**.
5. Follow the pink calibration targets with your eyes.
6. Wait for the calibration to finish.
7. Confirm that **Eye Mode ON · Tracking** appears.

A green indicator shows the estimated gaze position.

You can then use gaze to interact with game targets.

### Mouse Mode

Click **Mouse Mode** to switch back to mouse control.

Mouse Mode is retained for:

- Gameplay comparison
- Debugging
- Demonstration
- Fallback interaction

The mouse-controlled prototype can also be explored independently.

### Recalibration

If gaze position becomes inaccurate, run nine-point calibration again.

Keeping the head relatively steady and maintaining consistent lighting may help reduce tracking variation.

---

## 5. Project Structure

The repository contains separate experiments and game implementations.

```text
looook/
│
├── README.md
│
├── LOOOOK_GAMEVer/
│   ├── index.html
│   ├── README.md
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── game.js
│       └── gaze.js
│
├── v02/
│   └── index.html
│
├── mediapipe-gaze.html
├── mediapipe-gaze-3targets.html
├── mediapipe-vertical-test.html
└── ...
```

Some experimental directories and files exist on separate Git branches and may not appear in every branch checkout.

### Main Files

**LOOOOK_GAMEVer/index.html**

Entry point for the integrated game and webcam controls.

**LOOOOK_GAMEVer/js/game.js**

Game state, chapter progression, drawing, animations, mouse input, and gaze interaction handling.

**LOOOOK_GAMEVer/js/gaze.js**

Camera initialization, MediaPipe tracking, calibration, gaze estimation, and input communication.

**LOOOOK_GAMEVer/css/style.css**

Game layout and visual presentation.

**v02/index.html**

Independent gaze-detection and calibration prototype used during technical development.

---

## 6. Git Branches and Experiments

### main

Shared repository branch containing earlier experiments and the standalone game framework.

The mouse-controlled game prototype was developed separately before real gaze integration.

### feature/looook-v01

Early gaze-tracking investigations and experimental interaction tests.

### feature/looook-v02

MediaPipe-based gaze feature experiments, including vertical gaze diagnostics and personal calibration.

### path-tracking

Experimental gaze-controlled path-tracking implementation with checkpoint and recalibration work.

### feature/looook-integration

Current integrated playable prototype combining MediaPipe gaze tracking with the three-chapter game.

**Recommended branch for testing the current eye-controlled game:**

`feature/looook-integration`

These branches document technical exploration and should not be confused with separate completed final products.

---

## 7. Development Progress

### November 2026 — Gaze Exploration

Initial experiments investigated webcam-based gaze estimation.

The team compared different iris and eye-related features, with particular attention to vertical gaze separation.

Testing revealed instability and overlapping values in some conditions.

These limitations motivated further feature evaluation and individual calibration.

### November 2026 — Calibration Development

The project progressed toward multi-frame sampling and a nine-point personal calibration system.

Development explored preparation time, visual targets, sample statistics, and user-controlled calibration progression.

### November–December 2026 — Game Development

A three-chapter mouse-controlled prototype was developed with dwell-based interaction, bee movement, maze navigation, and cake decoration.

Mouse input initially simulated gaze to allow parallel development of gameplay.

### December 2, 2026 — First Complete Gaze-Controlled Playthrough

The team integrated camera tracking, nine-point calibration, gaze-based interaction, and the complete game sequence.

A developer successfully completed a full playthrough using the integrated gaze controls.

The experience included:

- Collecting five portions of honey
- Completing four flight checkpoints
- Navigating the maze
- Preparing and decorating the cake
- Reaching the final result screen

This demonstrates an initial end-to-end playable prototype.

It does not yet establish reliable performance across different participants or environmental conditions.

---

## 8. Current Status and Limitations

**Current status: Functional integrated prototype — undergoing usability testing and refinement.**

Implemented functionality:

- Webcam input
- MediaPipe face and iris landmark tracking
- Nine-point personal calibration
- Approximate gaze-to-screen mapping
- Smoothed gaze position indicator
- Region-based gaze activation
- Three connected gameplay chapters
- Mouse fallback mode
- Final result screen

### Known Limitations

**Gaze Accuracy**

The estimated gaze point may drift or fluctuate even when the player looks steadily at one target.

**Calibration Sensitivity**

Performance may vary with lighting, glasses, distance, head movement, and camera placement.

**Face Loss and Blinking**

Recovery and interaction-state handling need further systematic testing.

**Gameplay Assistance**

Some flight and maze interactions use target assistance to compensate for limitations of webcam gaze estimation.

**Device Compatibility**

Cross-browser and cross-device performance has not been comprehensively tested.

**External Dependencies**

The integrated gaze tracker currently loads MediaPipe resources from online sources. The webcam-based mode is therefore not guaranteed to work without internet access.

---

## 9. Playtesting Plan

The next phase focuses on reliability, usability, and interaction comfort.

### Calibration

- Can a new participant understand the calibration instructions?
- Can they identify when calibration has succeeded?
- Does performance change with modest head movement?
- How do lighting and glasses conditions affect results?

### Tracking Reliability

- Does blinking interrupt interaction appropriately?
- What happens when the face leaves the camera?
- Does accumulated dwell progress behave safely during tracking loss?
- Can users recalibrate successfully?
- Are stalled or repeated video frames handled correctly?

### Gameplay

- Can players reliably activate buttons?
- Are dwell targets large enough?
- Can players comfortably complete the chapters?
- Which interactions cause false activation or frustration?
- Does the green gaze indicator help players understand the system?

### Evidence and Iteration

Testing records should include:

- Test date and setup
- Participant or tester identifier
- Task and observed behaviour
- Problems and participant feedback
- Evidence such as screenshots or recordings
- Proposed changes
- Responsible team member
- Retest outcome

Testing should use appropriate consent and privacy practices. Any future evaluation involving children requires additional ethical consideration and suitable parental or guardian consent.

---

## 10. Team Collaboration

LOOOOK is developed by a three-person team working across complementary areas.

**Member A — Eye Tracking and Calibration**

MediaPipe integration, gaze features, calibration, gaze mapping, and technical reliability.

**Member B — Game Logic and Interaction**

Game states, chapter progression, interaction mechanics, and the mouse-controlled prototype.

**Member C — Visual Design and User Experience**

Visual assets, interface presentation, feedback, and experience refinement.

The team collaborates on integration, playtesting, debugging, and documentation.

Individual contributions and final credits will be confirmed and updated for the final submission.

---

## 11. Tutor Feedback

The formative review dated November 15, 2026 highlighted the importance of:

1. Clear project documentation and running instructions.
2. Calibration testing with different participants and conditions.
3. Reliable behaviour during face loss and interrupted dwell.
4. Using distinct valid camera observations in calibration.
5. Dated development and playtesting evidence.

The team is using this feedback to guide the final testing and refinement phase.

Review reference:

https://github.com/sd5913/looook/issues/1

---

## 12. AI Use and Credits

AI-assisted tools, including ChatGPT, have been used during development for programming guidance, debugging support, integration planning, and documentation drafting.

Generated suggestions require human review, implementation, and testing. AI-assisted development does not replace participant evaluation or evidence of system reliability.

The project uses MediaPipe technology and web-based resources as described in the technical sections.

Final member attribution, external asset credits, and additional acknowledgements will be reviewed and completed before submission.

---

## 13. Next Steps

- Improve gaze stability and coordinate mapping.
- Validate target activation across participants.
- Test blink, face loss, camera failure, and recalibration behaviour.
- Refine chapter interactions and visual feedback.
- Conduct documented playtesting.
- Complete final credits, evidence, and submission documentation.

---

**LOOOOK — Gaze is not only the controller. Gaze is the interaction and training mechanism.**
