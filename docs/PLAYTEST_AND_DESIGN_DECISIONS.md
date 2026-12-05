# Peer playtesting, observations and design decisions

**Evidence type:** Informal classmate playtests and developer usability checks, as described by the project team. These observations were **not** collected in a controlled study. Numbers of participants, precise playtest dates, gaze-error measurements and participant demographics were not supplied, so they are deliberately not invented.

## Informal peer feedback → changes

| Task / issue | Reported player feedback or observation | Design decision / implemented change | Follow-up evidence and limitations |
| --- | --- | --- | --- |
| Gaze calibration accuracy | Classmates reported gaze control could be inaccurate or offset for some users. | Follow the initial **9-point** calibration with **5-point refinement** and preserve manual adjustment in the left control panel. | Team feedback indicated **noticeably better perceived accuracy** after the extra refinement. This is qualitative; no instrument-measured gain or percentage is claimed. |
| Chapter 1: flower dwell | Players reported that holding gaze for the earlier **5 seconds** felt too long and could cause eye discomfort/tiredness. | Reduce the flower selection hold to **3 seconds** and update the progress ring and prompt to match. | Implemented in [`019ec63`](https://github.com/sd5913/looook/commit/019ec63); developer later reported the game worked. This is not a formal comfort assessment. |
| Entry/transition screens | Peers found some chapter starts abrupt, with insufficient time to prepare, and suggested clearer completion/settlement moments. | Retain/restablish **PRACTICE YOUR GAZE**, **GREAT! YOU'RE READY! / START THE ADVENTURE**, and game chapter-introduction/transition screens rather than jumping straight into gameplay. | The team tested the restored flow during development and reported normal gameplay. Source baseline [`dce4cbc`](https://github.com/sd5913/looook/commit/dce4cbc). |
| Chapter 3: low targets | During developer play, selecting strawberry/blueberry/star and FINISH at the very bottom was difficult because the gaze indicator did not reliably reach them. | Move the three choices into larger, vertically arranged targets on the **right** and raise/enlarge the FINISH hit area. | Integrated in [`019ec63`](https://github.com/sd5913/looook/commit/019ec63); the developer later accepted the layout. |
| Gaze cursor disappearing | The green dot sometimes looked as though it had vanished during brief loss of tracking. | Keep the last trustworthy position visible, use a distinct paused appearance and prevent selection from a stale pointer. | Integrated in [`fca0863`](https://github.com/sd5913/looook/commit/fca0863); developer reported the cursor was much steadier. |
| Initial onboarding/9-point flow | In team testing, the nine-point stage occasionally repeated and the five-point stage or introductory pages did not follow as expected. | Adjust the 9→5 flow, avoid unexplained re-entry, and preserve the original game entry sequence. | Team confirmed the game was working after correction. [`dce4cbc`](https://github.com/sd5913/looook/commit/dce4cbc). |
| Audio and gameplay together | C's sound system needed integration without losing A's gaze changes. | Introduce C's focused audio commit, check JS syntax and play through game sections. | Cherry-picked source [`314763e`](https://github.com/sd5913/looook/commit/314763e) into [`391d3e9`](https://github.com/sd5913/looook/commit/391d3e9). Source tests alone do not prove all audio devices/browsers work. |

## Responsibility and implementation context

The most direct **gaze-technology and interface** responses were coordinated and implemented or tested by **A (XIONG Ziyan)**: the 9-point→5-point/manual calibration workflow, calibration-to-onboarding recovery, visible paused gaze cursor, and gaze-friendly reachability and dwell adjustments in the integrated game. In particular, A also edited the shared `game.js` during final usability tuning; this is credited as **integration and eye-control refinement**, not independent authorship of B's underlying levels. **B (ZHU Fu)** remained responsible for the flower/honey, bee/maze and cake-decoration mechanics, game-state progression and shared playable flow, while **C (ZENG Ranran)** contributed the bee/garden/bakery visual identity, interface and animated feedback, plus ChatGPT-assisted art/sound and audio integration. The playable result depended on all three streams.

The team did not report participant counts or calibrated gaze-error statistics, so “improved accuracy” and “reduced fatigue” are treated as informal user impressions, not numerical performance claims.

## Interpretation

Three related design principles emerged from the reported feedback:

1. **Perceived precision depends on calibration and visible feedback.** A second calibration pass and comprehensible paused-tracking feedback helped make gaze behavior easier to interpret. The team cannot yet quantify accuracy changes.
2. **Comfort and access matter as much as task completion.** Dwell times and target reachability were adjusted after reports of tiring holds and unreachable bottom-edge controls.
3. **Players need rhythm between challenges.** Practice, readiness and chapter entry/ending transitions make the experience easier to anticipate than an instant jump between tasks.

These are **design interpretations** of the observations above; they are not additional interviews or new tutor comments.

## Tutor formative code review — 15 November 2026

The written tutor review focused on vertical gaze comparison, face/head indicators, path tracking and calibration reliability. Its follow-up questions addressed confirmation of calibration success, eye-vs-head motion, stopped dwell during tracking loss, comfort and knowledge of when to recalibrate. Because the tutor's review was **static only**, it should not be counted as a participant test or proof of webcam reliability. See the [full review analysis](DEVELOPMENT_LOG.md#15-november-2026--formative-review-from-tutor) and the linked code snapshots.

## Practical observations and evaluation scope

In the team's informal use, **head movement was the most disruptive factor for gaze positioning**. Lighting differences also affected accuracy, whereas glasses generally had a smaller effect in the team's experience. The extra five-point refinement improved classmates' perceived control. These observations informed a completed playable design; they are not claims of measured error rates or formal comparisons between conditions.

The team reports having resolved interrupted-tracking/stale-selection behaviour in the integrated game: the visual gaze cursor can remain in a paused state, but outdated input does not activate game targets. This is a description of the implementation, rather than a list of outstanding bugs.

**Privacy:** Do not publish identifiable webcam images or personal details of classmates who tested the prototype without permission.
