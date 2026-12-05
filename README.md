# LOOOOK — A Gaze Adventure

**SD5913 Group Project · 2026**  
**Interactive browser game · Webcam-controlled gaze interaction · Mouse alternative**

**[▶ Play LOOOOK online](https://jazzy-dasik-206a6c.netlify.app/)** · **[Source repository](https://github.com/sd5913/looook)** · **[2026 course showcase PR #30](https://github.com/sd5913/projects-2026/pull/30)**

## 1. Concept and audience

**LOOOOK makes looking the interaction itself.** In a cheerful bee-and-bakery adventure, players use gaze to select flowers, maintain attention, shift between targets, steer through a route and maze, draw, and place cake decorations. Rather than using the eye simply as a replacement mouse pointer, the game explores **look → hold → shift → follow → navigate → create** as a sequence of increasingly varied interactions.

LOOOOK is designed for children aged approximately **7–12**, including children with ADHD. Through playful gaze-based activities such as sustained looking, shifting attention, following moving targets and navigating interactive challenges, the project aims to help young players **practise attention and visual focus** in an engaging, creative way.

## 2. Play and interaction

1. **Welcome:** Choose **Play with Eyes**, or **Play with Mouse** for a camera-free alternative.
2. **Personalize gaze control:** Grant webcam permission, complete **nine-point calibration** followed by **five-point refinement**, and continue through the gaze-practice and chapter-introduction screens. **Manual Calibration** remains available in the left-side Eye Control panel.
3. **Chapter 1 — Collect Honey:** Sustain gaze on flowers for **3 seconds** to collect nectar, then complete the honey-collection loop. The countdown ring and the instruction were updated to match the shorter dwell time.
4. **Chapter 2 — Fly Home:** Direct the bee along a route and through a maze, using continuous gaze guidance and checkpoint feedback.
5. **Chapter 3 — Make the Cake:** Complete cream and honey interactions, select **strawberry, blueberry or star** from the larger targets on the **right**, place them on the cake, then choose the raised **FINISH** control.
6. **Completion:** Follow the game's completion/transition screens. Animated graphics, background music and sound effects support play.

The interface can keep the green cursor visible at its last reliable location when camera tracking briefly drops. **A paused or stale cursor should not trigger game selections**; it is a visual status indicator, not evidence that gaze is still being detected.

## 3. Try the live version

**Public game URL:** https://jazzy-dasik-206a6c.netlify.app/

The demo is hosted as a static HTTPS site on Netlify. The team configured its production visibility to **Public**. A fresh-browser check is recommended before assessment to confirm there is no login/password gate and that camera and sound work in the published build.

For eye mode: use a desktop computer with a webcam, sit facing the screen, allow camera access, and keep lighting and viewing position reasonably steady. Internet access is required for the externally loaded MediaPipe library/model resources. Browsers may wait for a user interaction before playing audio. If webcam access fails, try the **Play with Mouse** mode.

**Deployment maintenance:** The current Netlify site was created by uploading a copy of the game folder, not by connecting the Git repository. When the game files change, upload the revised site again and re-test the public URL.

## 4. Run the source locally

**Prerequisites:** Modern desktop browser (Chrome was used in the team's checks), Python 3 or another static HTTP server, webcam for eye mode, and internet access for remote dependencies. There is **no npm build step**.

From the **repository root** (`looook/`):

```bash
python3 -m http.server 8000
```

Open **http://localhost:8000/LOOOOK_GAMEVer/index.html** in Chrome.

Alternatively, from the same repository root:

```bash
python3 -m http.server 8001 --directory LOOOOK_GAMEVer
```

Then open **http://localhost:8001/**.

**Entry-point warning:** The repository also contains an older root-level `index.html` from gaze experiments. The actual completed game is **`LOOOOK_GAMEVer/index.html`**. Opening the HTML file directly using `file://` is not recommended because camera/security rules and resource loading may fail.

## 5. Implementation

| Path | Role |
| --- | --- |
| `LOOOOK_GAMEVer/index.html` | Game entry, page structure and script loading |
| `LOOOOK_GAMEVer/js/gaze.js` | Webcam face/iris landmark tracking, nine/five-point calibration, cursor behavior, tracking reliability |
| `LOOOOK_GAMEVer/js/welcome-onboarding.js` | Welcome page, preparation, gaze practice, chapter entry screens |
| `LOOOOK_GAMEVer/js/game.js` | Game chapters, dwell progress, flight/maze behavior, cake/decoration interaction |
| `LOOOOK_GAMEVer/js/audio.js` | Music and sound-effect playback |
| `LOOOOK_GAMEVer/css/` | Interface presentation and layout |
| `LOOOOK_GAMEVer/assets/` | Visuals, animations, music and sound assets |
| `docs/` | Progress, review, peer feedback, credits and release checks |

**Stack:** HTML, CSS, JavaScript, Canvas, browser media APIs, and MediaPipe face/iris landmarks. Gaze uses personalized calibration, filtering/smoothing, dwell selection and confidence/recovery checks. Both region-based and continuous gaze interactions are used across the three chapters. Eye position is *estimated* from webcam imagery; no dedicated eye-tracker is required.

## 6. Team and contribution areas

| Member | GitHub | Primary responsibility |
| --- | --- | --- |
| **A — XIONG Ziyan** | [@Elsie-Xiong](https://github.com/Elsie-Xiong) | Gaze-interaction research and implementation, calibration, tracking reliability, gaze–game integration, usability testing and final integration/deployment |
| **B — ZHU Fu** | [@zhufu643](https://github.com/zhufu643) | Game concept implementation, three-chapter gameplay, interactive mechanics, game-state and progression logic, and playable prototype development |
| **C — ZENG Ranran** | [@jennirr](https://github.com/jennirr) | Visual direction and UI presentation, illustration/animation assets, AI-assisted art and sound creation, and game audio implementation |

The team began exploring gaze-based interaction **during the opening week of the group assignment**. The specific A/B/C responsibilities were clarified on **12 November**, when the team finalised the bee-and-bakery game concept, and were recorded in the [project proposal](docs/DEVELOPMENT_LOG.md#design-plan-and-early-technical-work). Development was collaborative: each member led a workstream while reviewing and integrating work at its boundaries.

### A — Gaze technology, usability and integration

- **Research and prototyping:** Explored WebGazer and MediaPipe/iris-based input; iterated on vertical, three-region, 3×3 region and path-tracking diagnostics to understand gaze direction, offset and drift.
- **Tracking and calibration:** Worked on calibrated region/dwell input and continuous gaze coordinates, screen mapping and smoothing. Integrated **9-point calibration**, **5-point refinement** and **manual recalibration**.
- **Reliability and player guidance:** Refined tracking-loss and green-cursor feedback, corrected calibration-to-game transitions, and helped adapt dwell timing and control target placement after playtesting.
- **Integration and delivery:** Connected gaze input with the playable game, coordinated integration of C's audio changes, checked the combined build, and supported Git, deployment and showcase delivery.

### B — Game development and interaction mechanics

- **Playable game architecture:** Developed the bee-adventure prototype, its game states, scene progression and transitions from one activity to the next.
- **Collecting and navigation:** Implemented the flower/nectar gameplay and the bee's flight and maze challenges, including game feedback, movement and progress conditions.
- **Bakery and cake interactions:** Built the interactive cake-making stages, including cream/honey actions, topping selection, placement and completion behavior.
- **Cross-system collaboration:** Adapted gameplay to work with the shared mouse/gaze input flow and collaborated on integration and testing as eye-control behavior evolved.

### C — Visual design, animation and audio

- **Art direction and scene design:** Shaped the colorful bee, garden and bakery presentation, including game graphics, character/environment assets and cohesive visual styling.
- **Interface and animation:** Created or refined UI visuals, decorative assets, scene presentation and animated feedback to make each chapter more legible and engaging.
- **AI-assisted asset production:** Used **ChatGPT (OpenAI)** in the illustration and sound workflow; curated, adjusted and organized the assets for the game's visual and auditory needs.
- **Sound implementation and collaboration:** Developed the `audio.js` sound system and supplied chapter background music and interaction sound effects for integration with the game's events.

These descriptions reflect primary areas of contribution, not exclusive file ownership. **A** had a somewhat broader role in the final technical integration and deployment; **B** led the gameplay system; and **C** led visual and audio creation. For source-level evidence, see the [development log](docs/DEVELOPMENT_LOG.md) and the [credits/AI disclosure](docs/CREDITS_AND_AI_DISCLOSURE.md). Selected code examples include [A's gaze work](https://github.com/sd5913/looook/commit/dce4cbc), [B's playable prototype](https://github.com/sd5913/looook/commit/f6d23ac), [C's audio system](https://github.com/sd5913/looook/commit/314763e) and [the shared integration](https://github.com/sd5913/looook/commit/391d3e9).

## 7. Development, tutor review and playtesting

A **15 November 2026 formative tutor review** examined the early `main` gaze diagnostics and the path-tracking experiment. The reviewer highlighted the need for a readable README, device-based calibration tests, reliable handling of face loss/stale gaze, distinct samples during calibration, and a dated decision record. Importantly, the review was a **static code review**, not a live webcam usability test. Its original source snapshots and detailed points are documented in the [development log](docs/DEVELOPMENT_LOG.md).

The team also demonstrated the project during tutorial development and invited **classmates to try the game informally**. Reported feedback included difficulty with gaze accuracy, eye strain from long flower dwell, and abrupt entry/exit transitions. Participants' reported accuracy felt better after adding a second five-point refinement pass; this is a **qualitative observation, not an instrument-measured accuracy improvement**. Design changes included a three-second flower dwell, more explicit practice/intro/summary flow, larger and more reachable decoration targets, and a stable visible gaze cursor.

See [development and tutor feedback](docs/DEVELOPMENT_LOG.md) and [peer playtest → decision → change](docs/PLAYTEST_AND_DESIGN_DECISIONS.md). These documents distinguish real reported observations from suggested future tests; they do not invent sample sizes, performance metrics, dates of undated playtests or clinical outcomes.

## 8. Credits, external dependencies and AI

- **Interaction design and programming:** The three named student contributors, with areas of responsibility above.
- **MediaPipe:** Third-party face/iris-landmark technology used to support webcam tracking. Applicable upstream notices/licences remain in force.
- **Visual and sound assets:** ZENG Ranran reported using **ChatGPT (OpenAI)** as the generative-AI tool in the visual and audio asset workflow, and selected, refined and integrated the resulting assets into the game. AI-assisted material is credited transparently rather than described as wholly hand-drawn or conventionally recorded by the team. The team reports that no third-party pictures, music recordings, audio samples or other externally sourced media were incorporated into these AI-assisted visual and sound assets.
- **AI programming and writing assistance:** ChatGPT supported parts of the gaze-code troubleshooting, interface refinements, code/Git integration guidance, online deployment guidance and documentation drafting. The team selected, modified and tested the implementation, and remains responsible for the submitted work.

The [full credits and AI disclosure](docs/CREDITS_AND_AI_DISCLOSURE.md) provides the provenance boundaries and pre-release checks. The course brief permits using AI to help build, while requiring transparent credits for code, assets and tools and original or appropriately licensed material. **Permission to use AI for coursework does not automatically grant redistribution rights for every generated asset.**

## 9. Known limitations and responsible use

- Webcam gaze is approximate and varies with lighting, glasses, screen/camera position, head motion, blinks and occlusion. Some re-calibration may be needed.
- Browser/device support beyond desktop Chrome has not been systematically verified; mobile usability is not established.
- A visible last-known green dot while tracking is paused must not be confused with live gaze or used to activate controls.
- Auto-playing sound may be blocked until user interaction. MediaPipe loading requires network access.
- No controlled study, accuracy benchmark or assessment of clinical/educational benefit was conducted as part of the feedback documented here.
- This student prototype is not medical advice, a diagnostic instrument, or an ADHD treatment. Any future study with children should use appropriate safeguarding, consent and permissions. Do not publish identifiable webcam recordings or personal participant data.
- The team reports no third-party media incorporated in the AI-assisted art/audio; OpenAI terms and upstream dependency licences should still be respected. Do not put passwords or tokens in this repository.

## 10. Assessment and release evidence

- [Development log and tutor review](docs/DEVELOPMENT_LOG.md)
- [Peer playtest observations and resulting design decisions](docs/PLAYTEST_AND_DESIGN_DECISIONS.md)
- [Credits, AI use and asset provenance](docs/CREDITS_AND_AI_DISCLOSURE.md)
- [Release and course-submission checklist](docs/FINAL_RELEASE_CHECKLIST.md)
- [Official SD5913 group project brief](https://github.com/sd5913/pfad/blob/2026/assignments/group-project.md)
- [Course showcase pull request #30](https://github.com/sd5913/projects-2026/pull/30)

