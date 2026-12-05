# Development log, responsibilities and formative review

**Project:** LOOOOK · SD5913 Group Project, 2026  
**Purpose:** Show how the idea, working prototype and shared decisions evolved, with evidence and attribution instead of an inflated task or commit count.

## Team and ownership

| Workstream | Member | GitHub | Accountabilities |
| --- | --- | --- | --- |
| A — Gaze Technology and Integration | **XIONG Ziyan** | [Elsie-Xiong](https://github.com/Elsie-Xiong) | WebGazer/MediaPipe experiments, vertical/3×3/path diagnostics, gaze region and continuous coordinates, 9+5-point calibration, manual recalibration, reliability/paused-cursor feedback, onboarding and gaze-game integration, iterative usability fixes, ABC integration/testing and deployment |
| B — Game Logic | **ZHU Fu** | [zhufu643](https://github.com/zhufu643) | Playable game architecture, chapter transitions and states; flower/honey collection, bee navigation and maze, cream/honey drawing and cake decoration; mouse/gaze gameplay compatibility and integration checks |
| C — Visual / UX / Audio | **ZENG Ranran** | [jennirr](https://github.com/jennirr) | Bee/garden/bakery art direction and game visuals; UI assets, animation and visual feedback; ChatGPT-assisted artwork/sound curation; audio.js, chapter music, sound cues and integration |

From the opening project phase in Week 8 (29 October 2026), the team agreed to explore a gaze-controlled website or game. Before settling on the bee-and-bakery theme, members discussed possible experiences and began technical experiments in gaze-point detection, screen-region recognition and gaze-path tracking. On **12 November**, the team clarified the distinct A/B/C responsibilities and moved into parallel implementation of the defined game concept. A's gaze input, B's game mechanics and C's art/audio later met in a shared playable build; integration and polishing crossed workstream boundaries.

## Design plan and early technical work

**Week 8 — from 29 October 2026: initial direction and technical exploration.** The course introduced the group-project workflow in Week 8. The team chose **eye tracking as its interaction direction** before choosing a final narrative theme. Early work explored webcam gaze-point recognition, coarse left/centre/right and vertical regions, 3×3 screen regions and live gaze-path tracking. These prototypes tested whether looking at a position, holding attention on a target and tracing movement could become usable web interactions. The team simultaneously discussed how to turn this technology into a purposeful game.

**5 November — first working-interaction milestone.** The course's first tutor delivery focused on showing an input and a visible response. The team's early gaze-point, screen-region and path-tracking experiments formed the technical groundwork for this milestone.

**12 November — concept and responsibilities formalised.** The dated proposal settled on a child-oriented bee-and-bakery gaze adventure spanning look/hold/shift/follow/navigate/draw/manipulate, from nectar collection to flying home and cake decorating. The team **clarified A's gaze technology, B's gameplay and C's visual/UX/audio responsibilities at this stage** and began focused, parallel development of the agreed game. The proposal was a transition from earlier exploration to implementation, **not the starting point of the project**.

The early repository contained separate diagnostic and path-tracking experiments. As the playable experience developed, the team also clarified which entry point was the finished game and how it differed from those prototypes.

## A — technical contribution and integration timeline

This section expands A's responsibilities beyond the short label “eye tracking.” The items below are grounded in the 12 November proposal, source snapshots, conversation-level team reports, and the linked Git history. Where a feature was proposed or tested informally rather than independently benchmarked, that distinction is retained.

| Work package | A's work and technical problem | Evidence / status |
| --- | --- | --- |
| Exploratory gaze methods | Investigated early WebGazer use and webcam-based MediaPipe iris/face landmarks; compared coarse horizontal, vertical, and 3×3 gaze regions. Explored eye motion versus head-position cues and the limitations of region classification. | The [vertical diagnostic source](https://github.com/sd5913/looook/blob/fa8dbaca89f912884c7ed0429dcabb9570cbb58b/mediapipe-vertical-test.html) and [path experiment](https://github.com/sd5913/looook/blob/8a703a33e823745c6a711587358bb84f2f07f0e7/path-tracking/index.html) are available; the 12 Nov proposal describes remaining instability. |
| Gaze signal and interface | Developed/adjusted webcam-to-game gaze inputs: gaze coordinates for continuous navigation, target/region and dwell signals for selections, and filtering/uncertainty/recovery behavior as needed by the interactive chapters. | `LOOOOK_GAMEVer/js/gaze.js` and the proposal's shared gaze-data interface; no independently measured calibration/accuracy benchmark is claimed. |
| Personalized calibration | Built out the playable 9-point gaze calibration followed by a 5-point refinement, and exposed manual adjustment in the left Eye Control panel. Worked through problems where the 9-point round repeated or the five-point/onboarding steps failed to appear. | [`dce4cbc`](https://github.com/sd5913/looook/commit/dce4cbc), especially `js/gaze.js` and `js/welcome-onboarding.js`; team-reported browser tests. |
| Onboarding and player feedback | Restored the preparation/gaze-practice/ready/entry flow after integration changes had skipped a first-chapter entry page. Made green cursor and tracking states understandable rather than silently hiding the point on loss of face tracking. | `js/welcome-onboarding.js`, `index.html`, [`dce4cbc`](https://github.com/sd5913/looook/commit/dce4cbc), and [`fca0863`](https://github.com/sd5913/looook/commit/fca0863). |
| Gaze-based accessibility refinement | Applied peer/developer feedback to eye-specific reachability and comfort: flower dwell **5s → 3s**, progress prompt/ring synchronisation, larger right-side decoration choices and an elevated FINISH hit area. The chapter game rules themselves remain primarily B's work. | [`019ec63`](https://github.com/sd5913/looook/commit/019ec63); the player feedback is qualitative and does not establish an accuracy percentage. |
| Cross-workstream integration and delivery | Preserved A's calibrated game while bringing in C's focused audio changes; ran Git conflict/syntax checks and reported live-camera playback verification. Organised the integrated branch, Netlify static publishing, and the instructor showcase-card PR. | [`391d3e9`](https://github.com/sd5913/looook/commit/391d3e9), branch `feature/abc-audio-integration`, [online demo](https://jazzy-dasik-206a6c.netlify.app/) and [showcase PR #30](https://github.com/sd5913/projects-2026/pull/30). |

**Division of work:** B led game states, chapter mechanics and gameplay behavior; C led visual assets/animation and the AI-assisted artwork/audio workflow. A's fixes to the shared playable code and project integration should be credited without treating the whole game or all assets as A-authored.

## 15 November 2026 — Formative review from tutor

The team supplied the following written review titled **“Formative review for the next gaze playtest (15 November 2026)”**. This was a **static source review only**: it explicitly did not test a browser, webcam, hardware, comfort or the remotely hosted model/CDN. It is recorded as tutor review feedback, not as a measured playtest result.

**Reviewed sources:**

- Main repository snapshot: [`fa8dbaca89f912884c7ed0429dcabb9570cbb58b`](https://github.com/sd5913/looook/blob/fa8dbaca89f912884c7ed0429dcabb9570cbb58b/mediapipe-vertical-test.html), and its [README](https://github.com/sd5913/looook/blob/fa8dbaca89f912884c7ed0429dcabb9570cbb58b/README.md).
- Path-tracking experiment: [`8a703a33e823745c6a711587358bb84f2f07f0e7`](https://github.com/sd5913/looook/blob/8a703a33e823745c6a711587358bb84f2f07f0e7/path-tracking/index.html).

**Strengths noted:** focused gaze interaction; three-feature vertical comparison; face/head status indicators; separation between diagnostics and path play; recalibration, checkpoint feedback and camera cleanup in the path version.

**Tutor priorities and implications:**

| Tutor observation / recommendation | Decision or response recorded by the team | Current evidence boundary |
| --- | --- | --- |
| Expand the very short README with audience, diagnostic vs playable versions, entry point, HTTPS/localhost, camera/browser and CDN requirements. | The final repository docs clarify `LOOOOK_GAMEVer/index.html`, local/Netlify URLs, dependencies and limitations. | Documentation can be checked directly in the repository. |
| Test calibration with different participants, lighting, glasses and modest head movement; do not overgeneralize from a single vertical method. | The team tested gaze input informally, added nine-point calibration followed by five-point refinement, and retained manual adjustment. In developer observations, head movement had the strongest negative impact; lighting also mattered, while wearing glasses generally made a smaller difference. | These are qualitative observations, not instrument-measured comparisons. |
| Test face loss after partial dwell; decide whether stale cursor is hidden/marked and whether selections resume or reset. Include blink/blocked camera/denied permission scenarios. | The team reports that interrupted tracking and stale-selection handling were addressed in the integrated game. The last reliable cursor position remains visible as paused feedback, while stale input cannot complete a selection. | This describes the implemented recovery behaviour and team-reported testing, not a new claim of independently certified performance across devices. |
| The early path prototype sampled `latestEyeData` every 30 ms independently of inference; the tutor recommended counting **distinct valid camera frames/timestamps** during calibration. | This advice helped frame subsequent work on calibration stability and the final personalised nine-point plus five-point workflow. | The review concerned the early path prototype; this log does not claim a measured frame-counting benchmark for the final system. |
| Link dated progress, observations, decisions and owners. | This development log and linked Git changes record the traceable decision trail. | The notes are reconstructed from supplied review text, firsthand team statements and commits; not every tutorial week has a separate meeting record. |

The review suggested playtest questions: Can players tell calibration succeeded? Can they distinguish eye motion from head motion? Does progress stop on tracking loss? Can they finish comfortably? When do they understand they should recalibrate?

**A key design consequence:** visual feedback must reveal tracking confidence and paused input, not simply render a dot. Later decisions emphasized clarity, low-eye-strain dwell timing and accessible target placement. This is a connection between the review themes and subsequent iterations; it is not a claim that the tutor directly prescribed all final UI changes.

## Integration and evidence trail

| Phase / dated evidence | Goal or blocker | Change / outcome | Evidence |
| --- | --- | --- | --- |
| Week 8 / 29 Oct — start of project direction | Explore eye-controlled web interaction while comparing possible project themes. | Gaze-point, region and path-tracking experiments provided the technical basis before the bee-game concept was finalised. | [Early vertical diagnostic](https://github.com/sd5913/looook/blob/fa8dbaca89f912884c7ed0429dcabb9570cbb58b/mediapipe-vertical-test.html), [path prototype](https://github.com/sd5913/looook/blob/8a703a33e823745c6a711587358bb84f2f07f0e7/path-tracking/index.html), [course Week 8 guide](https://github.com/sd5913/pfad/blob/2026/week08/teamwork.md). |
| 5 Nov — first weekly delivery focus | Work towards an input with visible feedback, as requested by the tutor-delivery schedule. | The early technical direction was gaze-point and path interaction; a specific 5 Nov presentation outcome is not asserted without meeting notes. | [Course group-project brief](https://github.com/sd5913/pfad/blob/2026/assignments/group-project.md). |
| 12 Nov — concept and workstreams formalised | Turn the gaze experiments and theme discussion into a concrete playable concept. | The bee-and-cake storyline and A/B/C workstreams were clarified; the team proceeded in parallel with gaze input, game mechanics and visual/audio design. | [Repository history](https://github.com/sd5913/looook/commits/main), dated project proposal, game prototype [`f6d23ac`](https://github.com/sd5913/looook/commit/f6d23ac). |
| 15 Nov tutor formative review | Document setup, stale-gaze behavior, sample freshness and real-device testing needs. | Review priorities informed follow-up experiments and documentation; recommendations remain separately distinguishable from tests performed. | [Main snapshot](https://github.com/sd5913/looook/blob/fa8dbaca89f912884c7ed0429dcabb9570cbb58b/mediapipe-vertical-test.html); [path-tracking snapshot](https://github.com/sd5913/looook/blob/8a703a33e823745c6a711587358bb84f2f07f0e7/path-tracking/index.html). |
| Visual and game development | Build all three playable chapters and scene flow. | Garden, bee flight/maze, bakery and cake design progressed; UX and artwork evolved. | [C visual branch](https://github.com/sd5913/looook/tree/feature/visual-polish-c), `LOOOOK_GAMEVer/`. |
| 5 Dec — A stabilization baseline | Nine-point repetition, transition to five-point, skipped gaze practice and opening pages. | Consolidated the gaze/onboarding changes while keeping the original chapter entry experience. | [`dce4cbc`](https://github.com/sd5913/looook/commit/dce4cbc). |
| 5 Dec — C audio integration | Risk of importing unrelated game/eye-tracking changes from C's branch. | Cherry-picked C's focused audio commit to a new integration branch; retained A gaze and B game behavior. | C source [`314763e`](https://github.com/sd5913/looook/commit/314763e); integration [`391d3e9`](https://github.com/sd5913/looook/commit/391d3e9). |
| 5 Dec — peer-informed accessibility tweaks | Fruit/FINISH at screen bottom difficult to reach by gaze; flower hold caused discomfort. | Larger right-side cake choices and raised FINISH; flower gaze dwell reduced **5s → 3s** with progress ring/instructions matched. | [`019ec63`](https://github.com/sd5913/looook/commit/019ec63); [playtest decisions](PLAYTEST_AND_DESIGN_DECISIONS.md). |
| 5 Dec — cursor behavior | Green dot appeared to disappear intermittently due to tracking loss/low opacity. | Retained last credible cursor position in a visible paused state and suppressed selection when tracking is lost. | [`fca0863`](https://github.com/sd5913/looook/commit/fca0863); team reported improved stability. |
| 5 Dec — public delivery | Share an online playable build and provide a project-card Play link. | Manual Netlify upload, Public visibility, showcase card PR with `action: play`; YAML validation passed. | [Demo](https://jazzy-dasik-206a6c.netlify.app/); [showcase PR #30](https://github.com/sd5913/projects-2026/pull/30). |

## Development milestones and iterative improvements

**Planning and adaptation:** Before 12 November, gaze-point and path-tracking experiments ran alongside discussion of the game's theme. Once the three responsibilities were clarified, B could develop playable levels in mouse mode while A improved gaze control and C built art/audio. Subsequent classmate feedback informed nine-point plus five-point calibration, more legible entry/transition screens, shorter flower dwell, larger eye-friendly targets and stable paused-cursor feedback. The team observed that head movement has a particularly strong effect on webcam gaze accuracy, with lighting contributing and glasses generally less disruptive in informal use.
