# LOOOOK — Developer Gaze Reliability Test Log

**Date:** 2 December 2026  
**Project:** LOOOOK — Gaze-Controlled Visual Attention Game  
**Branch:** `feature/looook-integration`  
**Baseline commit:** `cb69ec7`  
**Test type:** Developer self-test  
**Tester:** One development team member  
**Platform:** MacBook Pro, Google Chrome, webcam, localhost  
**Status:** Completed — further accuracy testing required

---

## 1. Purpose

This test evaluates the reliability of the integrated LOOOOK gaze-controlled prototype following the tutor's formative feedback in GitHub Issue #1.

The main objectives are to examine:

- Behaviour during face-tracking loss
- Dwell-progress interruption and recovery
- Gaze stability during fixed visual attention
- Sensitivity to horizontal head movement
- Recovery after nine-point recalibration
- Differences between estimated gaze and actual visual fixation

The tests were conducted using the integrated game rather than the earlier standalone diagnostic prototypes.

## 2. Test Results

### Test 6.1 — Extended Camera Occlusion

**Procedure:**

The tester activated Eye Mode, looked at the START ADVENTURE button, and partially accumulated the activation progress. The camera was then covered for approximately three seconds.

**Observations:**

- The activation progress gradually decreased toward zero.
- The button did not activate automatically during camera occlusion.
- When the face returned before the remaining progress had fully decayed, progress accumulation resumed from the remaining value.

**Assessment:**

No unintended activation was observed in this test. The gradual decay behaviour was consistent with the current region-based attention mechanism.

### Test 6.2 — Brief Camera Occlusion

**Procedure:**

The tester accumulated approximately 70–80% activation progress, briefly covered the camera for approximately 0.5 seconds, and then restored face visibility.

**Observations:**

- Activation progress decreased during the interruption.
- Progress resumed normally when tracking returned.
- Continued fixation successfully triggered the button.
- No unintended automatic activation was observed.

**Assessment:**

The home-screen button demonstrated appropriate interruption and recovery behaviour under this test condition.

### Test 6.3A — Gaze Stability With a Stationary Head

**Procedure:**

The tester maintained fixation on a stationary screen target while keeping the head relatively still.

**Observations:**

The green gaze indicator fluctuated around the intended target rather than remaining fully stable.

**Assessment:**

Visible gaze-coordinate jitter was observed even without intentional head movement.

### Test 6.3B — Horizontal Head Movement

**Procedure:**

The tester continued looking at the same screen target while moving the head horizontally to the left and right.

**Observations:**

The green gaze indicator shifted noticeably despite the intended fixation position remaining unchanged.

**Assessment:**

The current gaze-estimation system demonstrated significant sensitivity to horizontal head movement.

### Test 6.4 — Head Position Recovery and Recalibration

**Procedure:**

The tester returned the head to its initial position and observed the gaze indicator. Nine-point calibration was then repeated to evaluate recovery.

**Observations:**

- Returning the head to its original position reduced the displacement but left a slight offset.
- Repeating nine-point calibration slightly improved the gaze alignment.
- Some tracking inaccuracy remained after recalibration.

**Assessment:**

Recalibration provided limited improvement but did not fully eliminate the observed error.

---

## 3. Additional Finding — Persistent Gaze Position Error

During the successful end-to-end gaze-controlled game playthrough, the tester noticed a persistent discrepancy between the actual point of visual fixation and the green estimated-gaze indicator.

**Observed interaction behaviour:**

The tester often needed to look at the green indicator and then intentionally adjust their eye position until the indicator moved onto the desired game button.

This compensation enabled the tester to complete gameplay successfully.

However, the successful playthrough does not establish that the gaze estimation was spatially accurate.

**Key interpretation:**

The current prototype demonstrates the feasibility of gaze-controlled interaction, but its localization accuracy remains insufficiently validated.

The player's ability to compensate for tracking errors may conceal weaknesses in calibration and gaze-coordinate mapping.

This finding changes the immediate technical priority from further gameplay development to measuring and improving gaze-estimation accuracy.

---

## 4. Summary of Findings

| Area | Finding | Assessment |
|---|---|---|
| Extended face loss | Activation progress decayed without false triggering | Passed observed test |
| Brief face loss | Progress decreased and recovered normally | Passed observed test |
| Stationary fixation | Green gaze indicator fluctuated around the target | Needs improvement |
| Horizontal head movement | Significant gaze-position displacement | Needs improvement |
| Return to initial head position | Slight residual offset remained | Needs improvement |
| Nine-point recalibration | Only slight improvement | Needs improvement |
| Gaze localization accuracy | Persistent offset required conscious player compensation | High priority |

The successful tracking-loss tests were limited to the START ADVENTURE interaction. The same behaviour has not yet been systematically verified throughout all gameplay chapters.

---

## 5. Development Decisions

### Decision 1 — Preserve the Working Prototype

The integrated game has been completed successfully using actual webcam-based gaze control.

The current version should be preserved as a functional baseline before further tracking modifications.

### Decision 2 — Prioritize Accuracy Measurement

Introduce a separate accuracy evaluation using known screen targets and recorded estimated gaze positions.

The evaluation should distinguish:

- Systematic gaze-position bias
- Gaze jitter
- Head-movement sensitivity
- Calibration accuracy
- Gaze response latency

Accuracy measurements should minimize visual feedback that encourages the tester to compensate for inaccurate predictions.

### Decision 3 — Review the Calibration and Mapping Algorithm

Investigate whether the current eye-feature mapping adequately represents relationships between horizontal and vertical gaze features.

Verify that calibration samples correspond to distinct valid camera inference frames.

Possible improvements may include revised two-dimensional calibration mapping, head-motion compensation, and more appropriate smoothing.

These remain proposed investigation areas rather than verified solutions.

### Decision 4 — Retain Current Dwell Interaction Temporarily

The current home-screen attention-decay mechanism behaved appropriately during the observed camera interruptions.

There is no immediate evidence from these tests that it requires replacement.

### Decision 5 — Conduct External Playtesting After an Accuracy Baseline

Once an initial accuracy evaluation has been completed, test the updated prototype with participants outside the development team.

Document calibration success, gameplay completion, comfort, perceived control, and tracking failures.

---

## 6. Test Limitations

- Only one development team member completed these tests.
- The observations are qualitative.
- No numerical gaze-position error measurements were collected.
- Exact lighting conditions were not systematically documented.
- Glasses-related conditions were not tested systematically.
- Different cameras and browsers were not compared.
- Head movement distance was approximate rather than instrumentally measured.
- Calibration sample freshness was not independently verified.
- No external participant testing has yet been completed.
- Test results cannot be generalized to all users or environments.

---

## 7. Next Actions and Responsibilities

| Priority | Action | Responsibility | Status |
|---|---|---|---|
| High | Review the current calibration and gaze-mapping code | Eye-tracking development | Pending |
| High | Add independent gaze-accuracy test targets | Eye-tracking development | Pending |
| High | Measure gaze offset before and after improvements | Eye-tracking development | Pending |
| High | Validate calibration sample freshness | Eye-tracking development | Pending |
| Medium | Test tracking loss in flight, maze and decoration interactions | Game integration | Pending |
| Medium | Conduct external usability testing | Team; tester and observer to be assigned | Pending |
| Medium | Update project documentation with new evidence | Documentation owner to be assigned | Pending |

Individual responsibility assignments will be confirmed by the team.

---

## 8. Evidence and References

**Evidence available:**

- Developer-reported observations from STEP 6.1–6.4
- Successful integrated gaze-controlled game playthrough
- Gameplay screenshots showing chapter progress and the result screen
- Git commit history documenting game integration and development

Screenshots of the completed playthrough exist, but they do not independently establish gaze-coordinate accuracy.

No quantitative eye-tracking dataset or dedicated test recording is included in this log.

**Tutor formative review:**  
https://github.com/sd5913/looook/issues/1

**Integrated prototype:**  
https://github.com/sd5913/looook/tree/feature/looook-integration

---

## 9. Overall Conclusion

The first developer reliability tests suggest that the current home-screen gaze interaction handles brief and extended camera interruption without unintended activation.

However, the prototype exhibits gaze jitter, sensitivity to head movement, and persistent differences between estimated gaze position and actual fixation.

A complete gaze-controlled playthrough was achieved partly through the tester's conscious compensation using the visible gaze indicator.

Therefore, the next development priority is to evaluate and improve gaze-coordinate accuracy while preserving the existing playable prototype.

**Next milestone:** Establish a measurable gaze-accuracy baseline, improve calibration where supported by test evidence, and then begin external usability evaluation.
