// LOOOOK Gaze V7.6: one nine-point pass followed by five-point refinement,
// with optional manual correction available from the left Eye Control panel.
// The true interaction point is still the CENTER of the cursor; the larger
// semi-transparent outer ring is a visual aid, not a fake accuracy improvement.
// Important: stable output depends on camera pose and lighting. This version
// guards against head-pose drift, keeps calibration optional verification,
// and separates "preview" gaze from active game input.
const $ = id => document.getElementById(id);
const video = $("cameraPreview");
const startButton = $("startCamera");
const calibrateButton = $("calibrateEyes");
const mouseButton = $("useMouse");
const status = $("cameraStatus");
const overlay = $("calibrationOverlay");
const hint = $("calibrationHint");
const target = $("calibrationTarget");
const gazeCursor = $("gazeCursor");
const canvas = $("game");
const input = window.LOOOOK_INPUT;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const GAME_W = canvas.width || 1280;
const GAME_H = canvas.height || 720;

// V7.4: Bigger yet readable cursor. CSS translation (-50%, -50%) keeps
// the gaze's numerical position at the CENTER regardless of indicator size.
// The outer ring is translucent and does NOT expand a game's hitbox.
if (gazeCursor) {
    gazeCursor.style.width = '28px';
    gazeCursor.style.height = '28px';
    gazeCursor.style.borderWidth = '3px';
    gazeCursor.style.background = 'rgba(0, 191, 165, 0.82)';
    gazeCursor.style.boxShadow =
      '0 0 0 4px rgba(255,255,255,.80), ' +
      '0 0 0 14px rgba(0,191,165,.18), ' +
      '0 3px 14px rgba(33,95,86,.23)';
    gazeCursor.style.pointerEvents = 'none';
}

// The eye panel remains accessible at every chapter. Quick Fine-Tune can
// re-open the original illustrated fine-tuning screen without resetting play.
const quickTuneButton = document.createElement('button');
quickTuneButton.type = 'button';
quickTuneButton.id = 'quickFineTuneGaze';
quickTuneButton.textContent = 'Manual Calibration';
quickTuneButton.title = 'Pause the game to adjust the green gaze point without losing progress';
quickTuneButton.style.background = '#8b739f';
quickTuneButton.style.color = '#fff';
const actionsArea = document.querySelector('#eyePanel .eyeActions') || mouseButton.parentElement;
actionsArea?.appendChild(quickTuneButton);
function openQuickGazeTune() {
    if (!tracker || !selectedModel || mode !== 'gaze' || session) {
        status.textContent =
          'Manual adjustment is available after 9-point and 5-point calibration and entering the game.';
        return;
    }
    const open = window.LOOOOK_ONBOARDING?.openInGameFineTune;
    if (typeof open !== 'function' || !open()) {
        status.textContent = 'Manual Calibration is available after entering the game.';
    }
}
quickTuneButton.addEventListener('click', openQuickGazeTune);
window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 't' || event.repeat ||
        event.ctrlKey || event.altKey || event.metaKey ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    // Convenience shortcut, especially when Eye Control is collapsed.
    if (window.LOOOOK_INPUT?.getState?.() &&
        window.LOOOOK_ONBOARDING?.canOpenInGameFineTune?.()) {
        event.preventDefault();
        openQuickGazeTune();
    }
});
const calibrationPoints = [
    [0.15, 0.15], [0.50, 0.15], [0.85, 0.15],
    [0.15, 0.50], [0.50, 0.50], [0.85, 0.50],
    [0.15, 0.85], [0.50, 0.85], [0.85, 0.85]
];
// Five independent follow-up targets for the automatic first-run refinement.
// These are distinct from the nine-point training grid.
const refinementPoints = [
    [0.25, 0.25], [0.75, 0.25], [0.50, 0.50],
    [0.25, 0.75], [0.75, 0.75]
];
const accuracyPoints = [
    [0.325, 0.325],
    [0.675, 0.325],
    [0.325, 0.675],
    [0.675, 0.675],
    [0.50, 0.675]
];
const verificationPoints = [
    [0.50, 0.27],
    [0.27, 0.50],
    [0.73, 0.50],
    [0.40, 0.74],
    [0.62, 0.74]
];
const PREPARE_MS = 1000;
const SAMPLE_MS = 1500;
const MIN_SAMPLES = 10;
const STALE_AFTER_MS = 230;
// V6: reject a collapsed or contradictory calibration instead of enabling gaze mode.
const CALIBRATION_QUALITY = Object.freeze({
    minHorizontalSignal: 0.055,
    minVerticalSignal: 0.030,
    minSegmentSignal: 0.005,
    maxLeaveOneOutErrorPx: 125,
    maxTrainingErrorPx: 90,
    maxPointEyeMad: 0.045,
    maxPointHeadMad: 0.025
});
console.info("LOOOOK gaze in-game fine-tune V7.4 loaded");
const STABILITY = Object.freeze({
    historyFrames: 5,
    historyAgeMs: 360,
    minimumFrames: 3,
    stationaryRadiusPx: 24,
    travelDeadzonePx: 12,
    jumpThresholdPx: 115,
    jumpConfirmationFrames: 2,
    jumpCandidateRadiusPx: 110,
    jumpCandidateMaxAgeMs: 280,
    stationaryTauSeconds: 0.42,
    preciseTauSeconds: 0.19,
    travelTauSeconds: 0.095,
    fastTauSeconds: 0.060,
    maxStepPx: 240,
    headPauseFrames: 4,
    headResumeFrames: 7,
    // Reject pose changes before they turn into large vertical cursor drift.
    maxHeadShiftX: 0.042,
    maxHeadShiftY: 0.035,
    maxHeadScaleChange: 0.15
});
let stream = null;
let tracker = null;
let tracking = false;
let lastVideoTime = -1;
let lastSeenAt = -Infinity;
let latestFeatures = null;
let lastValidFrameAt = -Infinity;
let lastSmoothedAt = -Infinity;
let smoothed = null;
let recentGazeEstimates = [];
let jumpCandidate = null;
let confirmedShift = null;
let unstableHeadFrames = 0;
let stableHeadFrames = 0;
let pausedForHead = false;
let previewOnly = false;
// Retain the last VALID gaze location only as visual feedback during short
// tracking interruptions. A frozen indicator is NEVER sent as game input.
let lastReliableCursor = null;
let lastReliableCursorAt = -Infinity;
// A stale cursor is visual feedback only, never a valid gaze sample.
// Keep it visible while Eye Mode is active, even after a long interruption.
const PAUSED_CURSOR_SOFTEN_AFTER_MS = 1200;
let mode = "mouse";
let session = null;
let selectedModel = null;
let axisModel = null;
let headReference = null;
let previousCalibration = null;
// A marginal numerical fit should be checked on the 5-point pass, rather
// than silently sending a child back through all nine targets. A collapsed or
// non-monotonic eye signal is still a hard failure (no trustworthy mapping).
let ninePointQualityWarning = null;
let appliedSpatial = null;
let proposedSpatial = null;
let verificationPending = false;
let spatialVerified = false;
// V7.2: Session-local X/Y correction shared by the eye panel and the
// dedicated fine-tuning page. Both game hit testing and cursor move together.
// This does NOT modify calibration model coefficients or the mouse input.
let manualXpx = 0;
let manualYpx = 0;
const MANUAL_X_LIMIT = 100;
const MANUAL_Y_LIMIT = 100;

function adjustedOutput(point) {
    return {
        x: clamp(point.x + manualXpx / GAME_W, 0, 1),
        y: clamp(point.y + manualYpx / GAME_H, 0, 1)
    };
}

function syncManualOffset(x, y) {
    const sx = Number.isFinite(Number(x)) ? Number(x) : manualXpx;
    const sy = Number.isFinite(Number(y)) ? Number(y) : manualYpx;
    manualXpx = clamp(Math.round(sx / 5) * 5, -MANUAL_X_LIMIT, MANUAL_X_LIMIT);
    manualYpx = clamp(Math.round(sy / 5) * 5, -MANUAL_Y_LIMIT, MANUAL_Y_LIMIT);

    manualXSlider.value = String(manualXpx);
    manualYSlider.value = String(manualYpx);
    manualXReadout.textContent = `${manualXpx >= 0 ? '+' : ''}${manualXpx} game-px`;
    manualYReadout.textContent = `${manualYpx >= 0 ? '+' : ''}${manualYpx} game-px`;

    // Update the cursor and the game immediately using EXACTLY the same output.
    if (mode === 'gaze' && !session && smoothed && !gazeCursor.hidden &&
        gazeCursor.dataset.tracking !== 'paused') {
        const point = adjustedOutput(smoothed);
        if (!previewOnly) input.setGaze(point.x, point.y, true);
        showGazeCursor(point.x, point.y);
    }
    return {x: manualXpx, y: manualYpx};
}
function syncManualX(value) { return syncManualOffset(value, manualYpx); }
function syncManualY(value) { return syncManualOffset(manualXpx, value); }

// Small public interface; welcome-onboarding.js never has to overwrite gaze
// tracking or simulate mouse input to fine-tune the actual gaze coordinates.
window.LOOOOK_GAZE_ADJUST = Object.freeze({
    get() { return {x: manualXpx, y: manualYpx}; },
    // Allow eye cursor + measurement on fine-tuning page without letting the
    // hidden game collect gaze dwell or navigate menus.
    setPreviewOnly(value) {
        previewOnly = !!value;
        if (previewOnly) input?.setGaze(0, 0, false);
        return previewOnly;
    },
    isPreviewOnly() { return previewOnly; },
    headStable() { return !pausedForHead && unstableHeadFrames === 0; },
    set(x, y) { return syncManualOffset(x, y); },
    reset() { return syncManualOffset(0, 0); },
    ready() {
        return mode === 'gaze' && !!selectedModel && !session &&
            !pausedForHead && unstableHeadFrames === 0 && !!smoothed &&
            gazeCursor.dataset.tracking !== 'paused' &&
            performance.now() - lastValidFrameAt < STALE_AFTER_MS;
    },
    // A real tracking-frame timestamp prevents the five-point verification
    // from counting the same frozen cursor position dozens of times.
    getMeasurement() {
        if (!this.ready() || gazeCursor.hidden) return null;
        const point = adjustedOutput(smoothed);
        return {x: point.x, y: point.y, at: lastSmoothedAt};
    }
});

const accuracyButton = document.createElement("button");
accuracyButton.type = "button";
accuracyButton.textContent = "Check Gaze Accuracy (5 dots)";
accuracyButton.disabled = true;
accuracyButton.style.display = "block";
accuracyButton.style.width = "100%";
accuracyButton.style.marginTop = "7px";
accuracyButton.style.padding = "8px 10px";
accuracyButton.style.borderRadius = "10px";
accuracyButton.style.cursor = "pointer";
status.insertAdjacentElement("afterend", accuracyButton);
const accuracyReport = document.createElement("div");
accuracyReport.style.fontSize = "12px";
accuracyReport.style.lineHeight = "1.5";
accuracyReport.style.maxWidth = "330px";
accuracyReport.style.marginTop = "6px";
accuracyReport.style.whiteSpace = "normal";
accuracyButton.insertAdjacentElement("afterend", accuracyReport);
const pointDetailsBox = document.createElement("details");
pointDetailsBox.style.fontSize = "11px";
pointDetailsBox.style.marginTop = "5px";
pointDetailsBox.style.maxHeight = "180px";
pointDetailsBox.style.overflowY = "auto";
pointDetailsBox.hidden = true;
const pointSummary = document.createElement("summary");
pointSummary.textContent = "Show five individual X/Y errors";
pointDetailsBox.appendChild(pointSummary);
const pointText = document.createElement("div");
pointText.style.whiteSpace = "pre-line";
pointText.style.paddingTop = "4px";
pointDetailsBox.appendChild(pointText);
accuracyReport.insertAdjacentElement("afterend", pointDetailsBox);
const spatialButton = document.createElement("button");
spatialButton.type = "button";
spatialButton.textContent = "Try Spatial Correction";
spatialButton.disabled = true;
spatialButton.hidden = true;
spatialButton.style.width = "100%";
spatialButton.style.marginTop = "6px";
spatialButton.style.padding = "7px 9px";
spatialButton.style.borderRadius = "10px";
spatialButton.style.cursor = "pointer";
pointDetailsBox.insertAdjacentElement("afterend", spatialButton);
// These controls are DOM-only and inherit the existing diagnostics-panel CSS.
const manualXBox = document.createElement('div');
manualXBox.setAttribute('aria-label', 'Manual X gaze adjustment');
manualXBox.style.marginTop = '10px';
manualXBox.style.padding = '8px 0';
const manualXTitle = document.createElement('div');
manualXTitle.textContent = 'Horizontal gaze adjustment';
manualXTitle.style.fontWeight = '700';
manualXTitle.style.marginBottom = '6px';
const manualXReadout = document.createElement('div');
manualXReadout.textContent = '0 game-px';
manualXReadout.style.textAlign = 'center';
manualXReadout.style.fontWeight = '700';
manualXReadout.style.marginBottom = '4px';
const manualXSlider = document.createElement('input');
manualXSlider.type = 'range';
manualXSlider.min = '-100';
manualXSlider.max = '100';
manualXSlider.step = '5';
manualXSlider.value = '0';
manualXSlider.setAttribute('aria-label', 'Horizontal gaze offset in game pixels');
manualXSlider.style.display = 'block';
manualXSlider.style.width = '100%';
manualXSlider.style.accentColor = '#d96890';
const manualXHint = document.createElement('p');
manualXHint.textContent = 'Green dot too far LEFT? Move slider RIGHT (+). Try 10–20 px first.';
manualXHint.style.fontSize = '11px';
manualXHint.style.lineHeight = '1.4';
manualXHint.style.margin = '5px 0';
const manualXReset = document.createElement('button');
manualXReset.type = 'button';
manualXReset.textContent = 'Reset X / Y Offset';
manualXReset.style.marginTop = '4px';
manualXBox.append(manualXTitle, manualXReadout, manualXSlider,
    manualXHint, manualXReset);
spatialButton.insertAdjacentElement('afterend', manualXBox);
manualXSlider.addEventListener('input', () => syncManualX(manualXSlider.value));
manualXReset.addEventListener('click', () => syncManualOffset(0, 0));

const manualYBox = document.createElement('div');
manualYBox.setAttribute('aria-label', 'Manual vertical gaze adjustment');
manualYBox.style.marginTop = '8px';
const manualYTitle = document.createElement('div');
manualYTitle.textContent = 'Vertical gaze adjustment';
manualYTitle.style.fontWeight = '700';
const manualYReadout = document.createElement('div');
manualYReadout.textContent = '+0 game-px';
manualYReadout.style.fontWeight = '700';
manualYReadout.style.textAlign = 'center';
const manualYSlider = document.createElement('input');
manualYSlider.type = 'range';
manualYSlider.min = '-100';
manualYSlider.max = '100';
manualYSlider.step = '5';
manualYSlider.value = '0';
manualYSlider.style.width = '100%';
manualYSlider.style.accentColor = '#d96890';
manualYSlider.setAttribute('aria-label', 'Vertical gaze offset in game pixels');
manualYBox.append(manualYTitle, manualYReadout, manualYSlider);
manualXBox.insertAdjacentElement('afterend', manualYBox);
manualYSlider.addEventListener('input', () => syncManualY(manualYSlider.value));
function median(values) {
    const a = [...values]
        .filter(Number.isFinite)
        .sort((x, y) => x - y);
    if (!a.length)
        return NaN;
    const m = Math.floor(a.length / 2);
    return a.length % 2
        ? a[m]
        : (a[m - 1] + a[m]) / 2;
}
function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}
function readEyeFeatures(lm) {
    if (!lm || lm.length < 474)
        return null;
    const leftWidth = distance(lm[33], lm[133]);
    const rightWidth = distance(lm[362], lm[263]);
    if (leftWidth < 0.01 || rightWidth < 0.01) {
        return null;
    }
    const leftOpen = Math.abs(lm[159].y - lm[145].y) / leftWidth;
    const rightOpen = Math.abs(lm[386].y - lm[374].y) / rightWidth;
    if (leftOpen < 0.045 || rightOpen < 0.045) {
        return null;
    }
    const leftMidX = (lm[33].x + lm[133].x) / 2;
    const rightMidX = (lm[362].x + lm[263].x) / 2;
    const leftMidY = (lm[33].y + lm[133].y) / 2;
    const rightMidY = (lm[362].y + lm[263].y) / 2;
    const x = ((lm[468].x - leftMidX) / leftWidth +
        (lm[473].x - rightMidX) / rightWidth) / 2;
    const y = ((lm[468].y - leftMidY) / leftWidth +
        (lm[473].y - rightMidY) / rightWidth) / 2;
    const headScale = distance(lm[33], lm[263]);
    const feature = {
        x,
        y,
        hx: lm[1].x,
        hy: lm[1].y,
        hs: headScale
    };
    return Object.values(feature).every(Number.isFinite) &&
        headScale > 0.02
        ? feature
        : null;
}
function getPointList(s) {
    if (s.kind === "calibration") {
        return calibrationPoints;
    }
    if (s.kind === "refinement") {
        return refinementPoints;
    }
    if (s.kind === "verification") {
        return verificationPoints;
    }
    return accuracyPoints;
}
// Place both calibration dots and gaze cursor in the correct CSS coordinate system.
// A fixed element uses viewport pixels; an absolute element uses its offset parent.
function placeAtCanvasPoint(element, x, y) {
    const rect = canvas.getBoundingClientRect();
    let px = rect.left + rect.width * x;
    let py = rect.top + rect.height * y;
    const style = getComputedStyle(element);
    if (style.position !== "fixed" && element.offsetParent) {
        const parent = element.offsetParent;
        const parentRect = parent.getBoundingClientRect();
        px -= parentRect.left + parent.clientLeft;
        py -= parentRect.top + parent.clientTop;
    }
    element.style.left = `${px}px`;
    element.style.top = `${py}px`;
}
function positionTarget() {
    if (!session) return;
    const [x, y] = getPointList(session)[session.index];
    placeAtCanvasPoint(target, x, y);
}
function beginPoint() {
    if (!session)
        return;
    session.phase = "prepare";
    session.startedAt = performance.now();
    session.frames = [];
    session.lastFrameTime = -1;
    overlay.hidden = false;
    positionTarget();
    gazeCursor.hidden = true;
    const n = getPointList(session).length;
    const label = session.kind === "calibration"
        ? "9-POINT CALIBRATION · FIRST PASS"
        : session.kind === "refinement"
            ? "5-POINT CALIBRATION · SECOND PASS"
            : session.kind === "verification"
                ? "Independent verification"
                : "Accuracy test";
    hint.textContent =
        `${label} ${session.index + 1}/${n} · Look at the pink dot`;
    status.textContent =
        `${label} ${session.index + 1}/${n}`;
}
function finishSession() {
    session = null;
    overlay.hidden = true;
    calibrateButton.disabled = !tracker;
    accuracyButton.disabled = !tracker || !selectedModel;
}
function enterGazeMode(message = "Eye Mode ON · Tracking") {
    mode = "gaze";
    input.setMode("gaze");
    resetGazeStability();
    status.textContent = message;
}
// Announce state changes; the existing onboarding handles navigation, while
// gaze.js continues to own camera frames and both calibration passes.
function announceCalibration(phase, detail = {}) {
    window.dispatchEvent(new CustomEvent('looook:calibration', {
        detail: {phase, ...detail}
    }));
}
function beginCalibration() {
    if (!tracker || session)
        return;
    announceCalibration('nine-start');
    previewOnly = false;
    ninePointQualityWarning = null;
    previousCalibration = {
        selectedModel,
        axisModel,
        headReference,
        appliedSpatial: spatialVerified ? appliedSpatial : null,
        spatialVerified,
        manualXpx, manualYpx
    };
    mode = "mouse";
    input.setMode("mouse");
    selectedModel = null;
    axisModel = null;
    headReference = null;
    appliedSpatial = null;
    proposedSpatial = null;
    verificationPending = false;
    spatialVerified = false;
    syncManualOffset(0, 0);
    accuracyButton.textContent =
        "Check Gaze Accuracy (5 dots)";
    spatialButton.hidden = true;
    spatialButton.disabled = true;
    resetGazeStability();
    gazeCursor.hidden = true;
    calibrateButton.disabled = true;
    accuracyButton.disabled = true;
    accuracyReport.textContent = "";
    pointDetailsBox.hidden = true;
    pointDetailsBox.open = false;
    session = {
        kind: "calibration",
        index: 0,
        phase: "prepare",
        startedAt: 0,
        frames: [],
        saved: [],
        retries: 0
    };
    beginPoint();
}
function restorePrevious(message) {
    const old = previousCalibration;
    finishSession();
    if (old?.selectedModel) {
        selectedModel = old.selectedModel;
        axisModel = old.axisModel;
        headReference = old.headReference;
        appliedSpatial = old.appliedSpatial;
        spatialVerified = !!old.spatialVerified;
        syncManualOffset(old.manualXpx || 0, old.manualYpx || 0);
        verificationPending = false;
        proposedSpatial = null;
        accuracyButton.textContent =
            "Check Gaze Accuracy (5 dots)";
        spatialButton.hidden = !appliedSpatial;
        spatialButton.disabled = !appliedSpatial;
        spatialButton.textContent =
            "Remove Spatial Correction";
        accuracyButton.disabled = false;
        enterGazeMode(message + " · Previous calibration restored");
    }
    else {
        mode = "mouse";
        input.setMode("mouse");
        status.textContent =
            message + " · Mouse Mode";
    }
    previousCalibration = null;
    // Never restart a 9-point pass automatically. Tell the onboarding page
    // why the mapping is unusable, so a deliberate retry is the only route.
    status.textContent = `9-point FAILED — ${message} · No automatic restart`;
    announceCalibration('nine-failed', {reason: message});
}
function buildAnchors(samples) {
    const x = [0, 1, 2].map(col => median(samples
        .filter(s => s.index % 3 === col)
        .map(s => s.feature.x)));
    const y = [0, 1, 2].map(row => median(samples
        .filter(s => Math.floor(s.index / 3) === row)
        .map(s => s.feature.y)));
    if (x.some(v => !Number.isFinite(v)) ||
        y.some(v => !Number.isFinite(v))) {
        return null;
    }
    if (Math.abs(x[2] - x[0]) < 0.008 ||
        Math.abs(y[2] - y[0]) < 0.006) {
        return null;
    }
    return { x, y };
}
function mapAxis(value, a) {
    const dir = Math.sign(a[2] - a[0]) || 1;
    const start = a[0] * dir;
    const end = a[2] * dir;
    const middleRaw = a[1] * dir;
    const middle = middleRaw > start && middleRaw < end
        ? middleRaw
        : (start + end) / 2;
    const knots = [start, middle, end];
    const outputs = [0.15, 0.50, 0.85];
    const v = value * dir;
    const segment = v <= middle ? 0 : 1;
    const minSpan = Math.max((end - start) * 0.15, 0.0001);
    const ratio = (v - knots[segment]) /
        Math.max(knots[segment + 1] - knots[segment], minSpan);
    return clamp(outputs[segment] +
        ratio *
            (outputs[segment + 1] - outputs[segment]), 0, 1);
}
function normalizedFeatures(feature, anchors) {
    const xSpan = anchors.x[2] - anchors.x[0];
    const ySpan = anchors.y[2] - anchors.y[0];
    const xMid = (anchors.x[0] + anchors.x[2]) / 2;
    const yMid = (anchors.y[0] + anchors.y[2]) / 2;
    return {
        u: clamp((feature.x - xMid) / (xSpan / 2), -1.7, 1.7),
        v: clamp((feature.y - yMid) / (ySpan / 2), -1.7, 1.7)
    };
}
function basis(kind, feature, anchors) {
    const { u, v } = normalizedFeatures(feature, anchors);
    return kind === "affine"
        ? [1, u, v]
        : [1, u, v, u * v, u * u, v * v];
}
function solveLinear(A, b) {
    const n = b.length;
    const a = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let pivot = c;
        for (let r = c + 1; r < n; r++) {
            if (Math.abs(a[r][c]) > Math.abs(a[pivot][c])) {
                pivot = r;
            }
        }
        if (Math.abs(a[pivot][c]) < 1e-10) {
            return null;
        }
        [a[c], a[pivot]] = [a[pivot], a[c]];
        const scale = a[c][c];
        for (let k = c; k <= n; k++) {
            a[c][k] /= scale;
        }
        for (let r = 0; r < n; r++) {
            if (r === c)
                continue;
            const factor = a[r][c];
            for (let k = c; k <= n; k++) {
                a[r][k] -= factor * a[c][k];
            }
        }
    }
    return a.map(r => r[n]);
}
function fitModel(samples, kind) {
    const anchors = buildAnchors(samples);
    if (!anchors)
        return null;
    if (kind === "axis") {
        return { kind, anchors };
    }
    const rows = samples.map(s => basis(kind, s.feature, anchors));
    const count = rows[0].length;
    const penalties = kind === "affine"
        ? [0.00001, 0.025, 0.025]
        : [
            0.00001,
            0.025,
            0.025,
            0.12,
            0.16,
            0.16
        ];
    const A = Array.from({ length: count }, () => Array(count).fill(0));
    const bx = Array(count).fill(0);
    const by = Array(count).fill(0);
    for (let i = 0; i < count; i++) {
        A[i][i] += penalties[i];
        for (let j = 0; j < rows.length; j++) {
            bx[i] +=
                rows[j][i] * samples[j].goal[0];
            by[i] +=
                rows[j][i] * samples[j].goal[1];
            for (let k = 0; k < count; k++) {
                A[i][k] +=
                    rows[j][i] * rows[j][k];
            }
        }
    }
    const coeffX = solveLinear(A, bx);
    const coeffY = solveLinear(A, by);
    return coeffX && coeffY
        ? {
            kind,
            anchors,
            coeffX,
            coeffY
        }
        : null;
}
function predict(model, feature) {
    if (model.kind === "axis") {
        return {
            x: mapAxis(feature.x, model.anchors.x),
            y: mapAxis(feature.y, model.anchors.y)
        };
    }
    const row = basis(model.kind, feature, model.anchors);
    const dot = coefficients => row.reduce((sum, value, i) => sum + value * coefficients[i], 0);
    return {
        x: clamp(dot(model.coeffX), 0, 1),
        y: clamp(dot(model.coeffY), 0, 1)
    };
}
function errorPx(estimate, goal) {
    return Math.hypot((estimate.x - goal[0]) * GAME_W, (estimate.y - goal[1]) * GAME_H);
}
function crossValidationScore(samples, kind) {
    const errors = [];
    for (let i = 0; i < samples.length; i++) {
        const train = samples.filter((_, j) => j !== i);
        const candidate = fitModel(train, kind);
        if (!candidate) {
            return Infinity;
        }
        errors.push(errorPx(predict(candidate, samples[i].feature), samples[i].goal));
    }
    return errors.reduce((a, b) => a + b, 0) / errors.length;
}
function chooseModel(samples) {
    const types = [
        "axis",
        "affine",
        "quadratic"
    ];
    const models = types.map(kind => ({
        kind,
        model: fitModel(samples, kind),
        score: crossValidationScore(samples, kind)
    })).filter(item => item.model &&
        Number.isFinite(item.score));
    if (!models.length) {
        return null;
    }
    const penalty = {
        axis: 0,
        affine: 4,
        quadratic: 10
    };
    models.sort((a, b) => (a.score + penalty[a.kind]) -
        (b.score + penalty[b.kind]));
    const best = models[0];
    const axis = models.find(m => m.kind === 'axis');
    if (!axis || best.kind === 'axis') return best;
    // Bias towards robust axis mapping; a complex fit often overfits nine dots.
    const improvement = axis.score - best.score;
    if (improvement < 12 || improvement < axis.score * 0.15) return axis;
    return best;
}
function calibrationSignalCheck(saved) {
    const anchors = buildAnchors(saved);
    if (!anchors) return {
        ok: false, reason: "Eye movement signal was too weak"
    };
    const gap = (values, i) => values[i + 1] - values[i];
    const horizontalSpan = Math.abs(anchors.x[2] - anchors.x[0]);
    const verticalSpan = Math.abs(anchors.y[2] - anchors.y[0]);
    const goodX =
        horizontalSpan >= CALIBRATION_QUALITY.minHorizontalSignal &&
        gap(anchors.x, 0) * gap(anchors.x, 1) > 0 &&
        Math.min(Math.abs(gap(anchors.x, 0)), Math.abs(gap(anchors.x, 1))) >=
            CALIBRATION_QUALITY.minSegmentSignal;
    const goodY =
        verticalSpan >= CALIBRATION_QUALITY.minVerticalSignal &&
        gap(anchors.y, 0) * gap(anchors.y, 1) > 0 &&
        Math.min(Math.abs(gap(anchors.y, 0)), Math.abs(gap(anchors.y, 1))) >=
            CALIBRATION_QUALITY.minSegmentSignal;
    console.info("LOOOOK V6 calibration axis signals", {
        horizontalSpan, verticalSpan, xAnchors: anchors.x,
        yAnchors: anchors.y, goodX, goodY
    });
    if (!goodX) return {
        ok: false, reason: "Horizontal eye signal collapsed or changed direction"
    };
    if (!goodY) return {
        ok: false, reason: "Vertical eye signal collapsed or changed direction"
    };
    return { ok: true, anchors };
}

function samplesTooUnstable(frames) {
    const mad = key => {
        const m = median(frames.map(f => f[key]));
        return median(frames.map(f => Math.abs(f[key] - m)));
    };
    const xMad = mad("x"), yMad = mad("y");
    const hxMad = mad("hx"), hyMad = mad("hy");
    return xMad > CALIBRATION_QUALITY.maxPointEyeMad ||
           yMad > CALIBRATION_QUALITY.maxPointEyeMad ||
           hxMad > CALIBRATION_QUALITY.maxPointHeadMad ||
           hyMad > CALIBRATION_QUALITY.maxPointHeadMad;
}

function finishCalibration(saved) {
    const signal = calibrationSignalCheck(saved);
    if (!signal.ok) {
        accuracyReport.textContent =
            `Calibration rejected: ${signal.reason}. ` +
            "The game will not use this unreliable mapping. " +
            "Try even lighting, remove glare or hat shadow, and keep the screen steady.";
        restorePrevious(`Calibration rejected — ${signal.reason}`);
        return;
    }
    const baseline = fitModel(saved, "axis");
    const chosen = chooseModel(saved);
    if (!baseline || !chosen) {
        restorePrevious("Calibration rejected — eye movement signal unavailable");
        return;
    }
    const trainingError = mean(saved.map(s =>
        errorPx(predict(chosen.model, s.feature), s.goal)
    ));
    console.info("LOOOOK V6 model quality", {
        kind: chosen.kind,
        leaveOneOutPx: chosen.score,
        trainingErrorPx: trainingError
    });
    // A fitted but noisy model is not the same as a missing eye signal.
    // Continue to the required five-point pass so it can measure residual
    // bias. A fully collapsed/inconsistent signal is still rejected above.
    // This avoids asking the player to repeat 9 points solely because a
    // cross-validation score is marginal.
    const nineFitIsNoisy = chosen.score > CALIBRATION_QUALITY.maxLeaveOneOutErrorPx ||
        trainingError > CALIBRATION_QUALITY.maxTrainingErrorPx;
    ninePointQualityWarning = nineFitIsNoisy
        ? `9-point model is noisy (validation ${Math.round(chosen.score)} game-px; ` +
          `training ${Math.round(trainingError)} game-px). ` +
          'Checking the same model with 5 new points; gaze may need manual adjustment.'
        : null;

    axisModel = baseline;
    selectedModel = chosen.model;
    headReference = {
        hx: median(saved.map(s => s.feature.hx)),
        hy: median(saved.map(s => s.feature.hy)),
        hs: median(saved.map(s => s.feature.hs))
    };
    previousCalibration = null;
    appliedSpatial = null;
    proposedSpatial = null;
    verificationPending = false;
    spatialVerified = false;
    accuracyButton.textContent = "Check Gaze Accuracy (5 dots)";
    spatialButton.hidden = true;
    spatialButton.disabled = true;
    finishSession();
    enterGazeMode("Eye Mode ON · Tracking");
    accuracyReport.textContent =
        `9-point sampling finished · mapping ${chosen.kind} · ` +
        `internal estimate ${Math.round(chosen.score)} game-px. ` +
        (ninePointQualityWarning ? ninePointQualityWarning + ' ' : '') +
        'Proceeding directly to 5-point calibration (not another 9-point pass).';
    announceCalibration('nine-complete', {qualityWarning: ninePointQualityWarning});
    if (!beginFivePointRefinement()) {
        // A tracking fault between passes must not silently send the player
        // back to the beginning or leave the overlay stranded.
        announceCalibration('five-failed', {reason: 'Could not start five-point calibration'});
    }
}
// Automatically follow a successful nine-point fit with five more measured
// gaze targets. Only apply a small translation if the samples show a stable,
// repeatable bias and the proposed translation actually reduces error.
// Otherwise preserve the accepted nine-point mapping (never force a bad fit).
function beginFivePointRefinement() {
    if (!tracker || !selectedModel || session) return false;
    calibrateButton.disabled = true;
    accuracyButton.disabled = true;
    input.setGaze(0, 0, false);
    gazeCursor.hidden = true;
    session = {
        kind: 'refinement', index: 0, phase: 'prepare',
        startedAt: 0, frames: [], saved: [], retries: 0
    };
    announceCalibration('five-start');
    beginPoint();
    return true;
}
function finishFivePointRefinement(saved) {
    const predictions = saved.map(s => predict(selectedModel, s.feature));
    const errors = saved.map((s, i) => errorPx(predictions[i], s.goal));
    const before = mean(errors);
    const dx = saved.map((s, i) => (s.goal[0] - predictions[i].x) * GAME_W);
    const dy = saved.map((s, i) => (s.goal[1] - predictions[i].y) * GAME_H);
    const biasX = median(dx), biasY = median(dy);
    const spread = Math.sqrt(mean(dx.map((x, i) =>
        (x - biasX) ** 2 + (dy[i] - biasY) ** 2)));
    const headStable = saved.every(s =>
        Math.hypot(s.feature.hx - headReference.hx,
            s.feature.hy - headReference.hy) < 0.045 &&
        Math.abs(s.feature.hs / headReference.hs - 1) < 0.14);
    // Cap corrections; never extrapolate from a large or contradictory drift.
    const nextX = clamp(Math.round(biasX / 5) * 5, -60, 60);
    const nextY = clamp(Math.round(biasY / 5) * 5, -60, 60);
    const afterErrors = predictions.map((prediction, i) =>
        errorPx({x: clamp(prediction.x + nextX / GAME_W, 0, 1),
                 y: clamp(prediction.y + nextY / GAME_H, 0, 1)}, saved[i].goal));
    const after = mean(afterErrors);
    const improved = errors.filter((e, i) => afterErrors[i] < e).length;
    const apply = headStable && spread < 80 &&
        Math.abs(biasX) <= 65 && Math.abs(biasY) <= 65 &&
        before - after >= 8 && improved >= 3;
    if (apply) syncManualOffset(nextX, nextY);
    finishSession();
    enterGazeMode('Eye Mode ON · 9+5 calibration complete');
    const message = apply
        ? `5-point refinement complete · ${Math.round(before)} → ${Math.round(after)} game-px (sample estimate).`
        : `5-point calibration complete · no safe automatic correction (${Math.round(before)} game-px sample estimate).`;
    accuracyReport.textContent = message + ' ' +
        (ninePointQualityWarning ? ninePointQualityWarning + ' ' : '') +
        'Manual Calibration is available in the left panel.';
    announceCalibration('five-complete', {
        adjusted: apply, beforePx: Math.round(before),
        afterPx: Math.round(apply ? after : before)
    });
}
// Expose only the five-point restart needed after interrupted collection.
window.LOOOOK_GAZE_CALIBRATION = Object.freeze({
    startFivePoint: beginFivePointRefinement,
    canStartFivePoint: () => !!tracker && !!selectedModel && !session
});
function beginAccuracyTest() {
    if (verificationPending && (manualXpx !== 0 || manualYpx !== 0)) {
        accuracyReport.textContent =
            'Reset X and Y adjustments to 0 before independent spatial verification.';
        return;
    }
    if (!tracker || !selectedModel || session) {
        return;
    }
    calibrateButton.disabled = true;
    accuracyButton.disabled = true;
    gazeCursor.hidden = true;
    input.setGaze(0, 0, false);
    const kind = verificationPending
        ? "verification"
        : "accuracy";
    accuracyReport.textContent =
        kind === "verification"
            ? "INDEPENDENT verification: look at five NEW pink locations. Cursor hidden."
            : "Measurement: look directly at each pink dot, not at the hidden cursor.";
    session = {
        kind,
        index: 0,
        phase: "prepare",
        startedAt: 0,
        frames: [],
        saved: [],
        retries: 0
    };
    beginPoint();
}
function removeSpatialCorrection(message) {
    appliedSpatial = null;
    proposedSpatial = null;
    verificationPending = false;
    spatialVerified = false;
    resetGazeStability();
    accuracyButton.textContent =
        "Check Gaze Accuracy (5 dots)";
    spatialButton.hidden = true;
    spatialButton.disabled = true;
    if (message) {
        accuracyReport.textContent = message;
    }
}
function applySpatialCorrection(raw, correction) {
    if (!correction)
        return { x: raw.x, y: raw.y };
    return {
        x: clamp(0.5 + correction.x.shift + correction.x.scale * (raw.x - 0.5), 0, 1),
        y: clamp(0.5 + correction.y.shift + correction.y.scale * (raw.y - 0.5), 0, 1)
    };
}
function mapActive(feature) {
    return applySpatialCorrection(predict(selectedModel, feature), appliedSpatial);
}
function fitSpatialAxis(predicted, goals) {
    const count = predicted.length;
    const avgPred = predicted.reduce((a, b) => a + b, 0) / count;
    const avgGoal = goals.reduce((a, b) => a + b, 0) / count;
    const spread = Math.max(...predicted) - Math.min(...predicted);
    if (!Number.isFinite(spread) || spread < 0.095)
        return null;
    let variance = 0;
    let covariance = 0;
    for (let i = 0; i < count; i++) {
        variance += (predicted[i] - avgPred) ** 2;
        covariance += (predicted[i] - avgPred) * (goals[i] - avgGoal);
    }
    const scale = clamp(1 + (covariance - variance) / (variance + 0.008), 0.72, 1.65);
    const shiftUnclamped = avgGoal - 0.5 - scale * (avgPred - 0.5);
    if (Math.abs(shiftUnclamped) > 0.15)
        return null;
    return { scale, shift: shiftUnclamped };
}
function fitSpatialCorrection(predictions, goals) {
    if (predictions.length < 4 || predictions.length !== goals.length)
        return null;
    const x = fitSpatialAxis(predictions.map(p => p.x), goals.map(p => p[0]));
    const y = fitSpatialAxis(predictions.map(p => p.y), goals.map(p => p[1]));
    return x && y ? { x, y } : null;
}
function mean(values) {
    return values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
}
function assessSpatialCorrection(predictions, goals) {
    const candidate = fitSpatialCorrection(predictions, goals);
    if (!candidate)
        return null;
    const rawErrors = predictions.map((p, i) => errorPx(p, goals[i]));
    const trainingErrors = predictions.map((p, i) => errorPx(applySpatialCorrection(p, candidate), goals[i]));
    const cvErrors = [];
    for (let held = 0; held < predictions.length; held++) {
        const restPred = predictions.filter((_, i) => i !== held);
        const restGoal = goals.filter((_, i) => i !== held);
        const model = fitSpatialCorrection(restPred, restGoal);
        if (!model)
            return null;
        cvErrors.push(errorPx(applySpatialCorrection(predictions[held], model), goals[held]));
    }
    const rawMean = mean(rawErrors);
    const trainingMean = mean(trainingErrors);
    const cvMean = mean(cvErrors);
    const needed = rawMean >= 35 &&
        rawMean - cvMean >= 10 && cvMean <= rawMean * 0.85 &&
        rawMean - trainingMean >= 12 && trainingMean <= rawMean * 0.82;
    return { candidate, rawMean, trainingMean, cvMean, needed };
}
function describeSigned(value) {
    return `${value >= 0 ? "+" : ""}${Math.round(value)}`;
}
function finishAccuracyTest(saved, kind) {
    const predictions = saved.map(s => predict(selectedModel, s.feature));
    const original = saved.map(s => predict(axisModel, s.feature));
    const rawErrors = saved.map((s, i) => errorPx(predictions[i], s.goal));
    const activeErrors = saved.map(s =>
        errorPx(adjustedOutput(mapActive(s.feature)), s.goal));
    const originalErrors = saved.map((s, i) => errorPx(original[i], s.goal));
    const dx = saved.map((s, i) => (predictions[i].x - s.goal[0]) * GAME_W);
    const dy = saved.map((s, i) => (predictions[i].y - s.goal[1]) * GAME_H);
    const rawMean = mean(rawErrors);
    const activeMean = mean(activeErrors);
    const originalMean = mean(originalErrors);
    const medX = median(dx);
    const medY = median(dy);
    const residualSpread = Math.sqrt(mean(dx.map((x, i) => (x - medX) ** 2 + (dy[i] - medY) ** 2)));
    const maxHeadDrift = saved.reduce((v, s) => Math.max(v, Math.hypot(s.feature.hx - headReference.hx, s.feature.hy - headReference.hy)), 0);
    const maxScaleDrift = saved.reduce((v, s) => Math.max(v, Math.abs(s.feature.hs / headReference.hs - 1)), 0);
    const headStable = maxHeadDrift < 0.045 && maxScaleDrift < 0.14;
    pointDetailsBox.hidden = false;
    pointText.textContent = saved.map((s, i) => `P${i + 1}: X ${describeSigned(dx[i])}, Y ${describeSigned(dy[i])}, ` +
        `raw ${Math.round(rawErrors[i])} px, active ${Math.round(activeErrors[i])} px`).join("\n");
    const baseSummary = `${kind === "verification" ? "INDEPENDENT verification" : "5-dot diagnosis"}: ` +
        `active ${Math.round(activeMean)} game-px; ` +
        `uncorrected ${Math.round(rawMean)}; original ${Math.round(originalMean)}. ` +
        `Raw bias X ${describeSigned(medX)}, Y ${describeSigned(medY)} px; ` +
        `spread ${Math.round(residualSpread)} px.`;
    let decision = "";
    if (kind === "verification") {
        const spatialOnlyMean = mean(saved.map(s =>
            errorPx(mapActive(s.feature), s.goal)));
        const gain = rawMean - spatialOnlyMean;
        const gainFraction = rawMean > 0 ? gain / rawMean : 0;
        const improvedPoints = rawErrors.filter((v, i) =>
            errorPx(mapActive(saved[i].feature), saved[i].goal) < v).length;
        const keep = headStable && !!appliedSpatial &&
            gain >= 10 && gainFraction >= 0.15 && improvedPoints >= 3;
        if (keep) {
            verificationPending = false;
            spatialVerified = true;
            accuracyButton.textContent = "Check Gaze Accuracy (5 dots)";
            spatialButton.hidden = false;
            spatialButton.disabled = false;
            spatialButton.textContent = "Remove Spatial Correction";
            decision = `PASS — correction kept. New-location improvement ` +
                `${Math.round(gain)} game-px (${Math.round(gainFraction * 100)}%); ` +
                `${improvedPoints}/5 points improved. Use Remove to undo at any time.`;
        }
        else {
            removeSpatialCorrection("");
            decision = !headStable
                ? "NOT VERIFIED — head position changed. Trial correction automatically removed."
                : `NOT VERIFIED — improvement ${Math.round(gain)} game-px ` +
                    `(${Math.round(gainFraction * 100)}%); ${improvedPoints}/5 points improved. ` +
                    `Trial correction automatically removed.`;
        }
    }
    else {
        proposedSpatial = null;
        const assessment = assessSpatialCorrection(predictions, saved.map(s => s.goal));
        if (appliedSpatial) {
            spatialButton.hidden = false;
            spatialButton.disabled = false;
            spatialButton.textContent = verificationPending
                ? "Undo Trial Correction" : "Remove Spatial Correction";
            decision = verificationPending
                ? "Trial correction is awaiting independent verification."
                : "Verified correction is active. Remove it before trying another one.";
        }
        else if (headStable && assessment?.needed) {
            proposedSpatial = assessment.candidate;
            spatialButton.hidden = false;
            spatialButton.disabled = false;
            spatialButton.textContent = "Try Spatial Correction";
            decision = `Spatial X scale ${assessment.candidate.x.scale.toFixed(2)}, ` +
                `Y scale ${assessment.candidate.y.scale.toFixed(2)}. ` +
                `Estimated leave-one-out error: ${Math.round(assessment.cvMean)} game-px ` +
                `(original ${Math.round(assessment.rawMean)}). ` +
                `This is a TRIAL, not validated. Click Try, then Verify on five NEW dots.`;
        }
        else {
            spatialButton.hidden = true;
            spatialButton.disabled = true;
            decision = !headStable
                ? "Head moved since calibration. Recenter or recalibrate before correcting."
                : assessment
                    ? `No sufficiently reliable spatial correction suggested ` +
                        `(leave-one-out ${Math.round(assessment.cvMean)} vs ` +
                        `${Math.round(assessment.rawMean)} game-px). Recalibrate if necessary.`
                    : "Not enough spatial spread to fit a safe correction. Recalibrate.";
        }
    }
    finishSession();
    enterGazeMode("Eye Mode ON · Accuracy checked");
    accuracyReport.textContent = baseSummary + " " + decision;
    console.table(saved.map((s, i) => ({
        point: i + 1,
        targetX: Math.round(s.goal[0] * GAME_W),
        targetY: Math.round(s.goal[1] * GAME_H),
        errorX: Math.round(dx[i]),
        errorY: Math.round(dy[i]),
        rawError: Math.round(rawErrors[i]),
        activeError: Math.round(activeErrors[i])
    })));
    console.info("LOOOOK V7.1 accuracy result", {
        kind,
        selectedModel: selectedModel.kind,
        activeMean: Math.round(activeMean),
        rawMean: Math.round(rawMean),
        originalMean: Math.round(originalMean),
        medX: Math.round(medX),
        medY: Math.round(medY),
        spread: Math.round(residualSpread),
        headStable,
        verificationPending,
        spatialVerified,
        decision
    });
}
function updateSession(now, fresh, frameTimestamp) {
    if (!session)
        return;
    const s = session;
    if (s.phase === "prepare") {
        if (now - s.startedAt >= PREPARE_MS) {
            s.phase = "sample";
            s.startedAt = now;
            const label = s.kind === "calibration"
                ? "9-point calibration"
                : s.kind === "refinement"
                    ? "5-point calibration"
                    : s.kind === "verification"
                        ? "Verification"
                        : "Accuracy";
            hint.textContent =
                `${label} ${s.index + 1}/${getPointList(s).length} · Hold your gaze`;
        }
        return;
    }
    if (fresh &&
        frameTimestamp !== s.lastFrameTime) {
        s.frames.push({
            ...fresh,
            frameTimestamp
        });
        s.lastFrameTime = frameTimestamp;
    }
    if (now - s.startedAt < SAMPLE_MS) {
        return;
    }
    const pointUnstable = s.frames.length >= MIN_SAMPLES &&
        samplesTooUnstable(s.frames);
    if (s.frames.length < MIN_SAMPLES ||
        now - lastValidFrameAt > STALE_AFTER_MS || pointUnstable) {
        s.retries++;
        if (s.retries > 4) {
            if (s.kind === "calibration") {
                restorePrevious("Calibration interrupted — eye position/frames were unstable");
            }
            else {
                if (s.kind === "verification") {
                    removeSpatialCorrection("Verification interrupted; trial spatial correction removed.");
                }
                finishSession();
                if (s.kind === 'refinement') {
                    enterGazeMode('Eye Mode ON · Five-point needs retry');
                    accuracyReport.textContent = 'Five-point calibration could not collect enough stable frames. Nine-point mapping remains active.';
                    announceCalibration('five-failed', {reason: 'Not enough stable eye frames'});
                } else {
                    enterGazeMode("Accuracy check cancelled — not enough valid camera frames");
                }
            }
            return;
        }
        beginPoint();
        status.textContent = pointUnstable
            ? "Eye motion was unstable · Retrying this point"
            : "Not enough fresh eye frames · Retrying point";
        return;
    }
    s.retries = 0;
    const feature = {
        x: median(s.frames.map(f => f.x)),
        y: median(s.frames.map(f => f.y)),
        hx: median(s.frames.map(f => f.hx)),
        hy: median(s.frames.map(f => f.hy)),
        hs: median(s.frames.map(f => f.hs))
    };
    const goals = getPointList(s);
    s.saved.push({
        index: s.index,
        goal: goals[s.index],
        feature
    });
    s.index++;
    if (s.index < goals.length) {
        beginPoint();
    }
    else if (s.kind === "calibration") {
        finishCalibration(s.saved);
    }
    else if (s.kind === 'refinement') {
        finishFivePointRefinement(s.saved);
    }
    else {
        finishAccuracyTest(s.saved, s.kind);
    }
}
// LOOOOK_GAZE_CURSOR_VISIBLE_WHILE_PAUSED_V1
// The dot is always displayed at the last *trusted* position in Eye Mode.
// When tracking pauses it stops moving and looks different, but cannot select
// flowers, toppings or FINISH: callers explicitly invalidate game input.
function showGazeCursor(x, y) {
    lastReliableCursor = {x, y};
    lastReliableCursorAt = performance.now();
    gazeCursor.dataset.tracking = 'active';
    gazeCursor.style.opacity = '1';
    gazeCursor.style.transition = 'opacity 0.16s ease';
    gazeCursor.style.borderStyle = 'solid';
    gazeCursor.style.borderColor = '#fff';
    gazeCursor.style.background = 'rgba(0, 191, 165, 0.82)';
    gazeCursor.style.boxShadow =
        '0 0 0 4px rgba(255,255,255,.80), ' +
        '0 0 0 14px rgba(0,191,165,.18), ' +
        '0 3px 14px rgba(33,95,86,.23)';
    gazeCursor.title = 'Eye tracking active';
    gazeCursor.hidden = false;
    placeAtCanvasPoint(gazeCursor, x, y);
}
function showPausedGazeCursor(now = performance.now()) {
    // Do NOT fabricate updated gaze coordinates when the webcam loses tracking.
    // If no trustworthy point exists yet, there is nothing safe to freeze.
    if (!lastReliableCursor) {
        gazeCursor.hidden = true;
        return;
    }
    const recentlyActive = now - lastReliableCursorAt <= PAUSED_CURSOR_SOFTEN_AFTER_MS;
    gazeCursor.dataset.tracking = 'paused';
    gazeCursor.style.transition = 'opacity 0.16s ease';
    // Maintain good contrast on white cake, cream and bright garden scenery.
    gazeCursor.style.opacity = recentlyActive ? '0.90' : '0.72';
    gazeCursor.style.borderStyle = recentlyActive ? 'solid' : 'dashed';
    gazeCursor.style.borderColor = recentlyActive ? '#fff' : '#fff2a5';
    gazeCursor.style.background = 'rgba(0, 182, 158, 0.90)';
    gazeCursor.style.boxShadow = recentlyActive
        ? '0 0 0 4px rgba(255,255,255,.90), 0 0 0 14px rgba(0,191,165,.24), 0 3px 14px rgba(33,95,86,.32)'
        : '0 0 0 4px rgba(255,242,165,.96), 0 0 0 14px rgba(0,191,165,.22), 0 3px 14px rgba(33,95,86,.40)';
    gazeCursor.title = 'Eye tracking paused; dot frozen at last reliable position';
    gazeCursor.hidden = false;
    placeAtCanvasPoint(gazeCursor, lastReliableCursor.x, lastReliableCursor.y);
}
function headMoved(feature) {
    if (!headReference) return false;
    if (!Number.isFinite(feature.hx) || !Number.isFinite(feature.hy) ||
        !Number.isFinite(feature.hs) || headReference.hs <= 0) return true;
    const dx = Math.abs(feature.hx - headReference.hx);
    const dy = Math.abs(feature.hy - headReference.hy);
    const ds = Math.abs(feature.hs / headReference.hs - 1);
    return dx > STABILITY.maxHeadShiftX ||
        dy > STABILITY.maxHeadShiftY ||
        ds > STABILITY.maxHeadScaleChange;
}

function resetGazeStability() {
    smoothed = null;
    lastSmoothedAt = -Infinity;
    recentGazeEstimates = [];
    jumpCandidate = null;
    confirmedShift = null;
    unstableHeadFrames = 0;
    stableHeadFrames = 0;
    pausedForHead = false;
}
function gazePixelDistance(a, b) {
    return Math.hypot((a.x - b.x) * GAME_W, (a.y - b.y) * GAME_H);
}
function medianGazeEstimate(now, estimate) {
    recentGazeEstimates.push({
        x: estimate.x,
        y: estimate.y,
        time: now
    });
    recentGazeEstimates = recentGazeEstimates
        .filter(p => now - p.time <= STABILITY.historyAgeMs)
        .slice(-STABILITY.historyFrames);
    if (recentGazeEstimates.length < STABILITY.minimumFrames) {
        return null;
    }
    return {
        x: median(recentGazeEstimates.map(p => p.x)),
        y: median(recentGazeEstimates.map(p => p.y))
    };
}
function confirmedGazeTarget(now, estimate, currentRaw) {
    if (!smoothed)
        return estimate;
    const distancePx = gazePixelDistance(estimate, smoothed);
    if (distancePx <= STABILITY.jumpThresholdPx) {
        jumpCandidate = null;
        confirmedShift = null;
        return estimate;
    }
    if (gazePixelDistance(currentRaw, estimate) >
        STABILITY.jumpCandidateRadiusPx) {
        jumpCandidate = null;
        confirmedShift = null;
        return null;
    }
    if (confirmedShift &&
        now <= confirmedShift.until &&
        gazePixelDistance(estimate, confirmedShift) <=
            STABILITY.jumpCandidateRadiusPx) {
        return estimate;
    }
    confirmedShift = null;
    const isContinuingJump = jumpCandidate &&
        now - jumpCandidate.lastAt <= STABILITY.jumpCandidateMaxAgeMs &&
        gazePixelDistance(estimate, jumpCandidate) <=
            STABILITY.jumpCandidateRadiusPx;
    if (!isContinuingJump) {
        jumpCandidate = {
            x: estimate.x,
            y: estimate.y,
            count: 1,
            lastAt: now
        };
        return null;
    }
    jumpCandidate.count += 1;
    jumpCandidate.lastAt = now;
    jumpCandidate.x =
        0.65 * jumpCandidate.x + 0.35 * estimate.x;
    jumpCandidate.y =
        0.65 * jumpCandidate.y + 0.35 * estimate.y;
    if (jumpCandidate.count < STABILITY.jumpConfirmationFrames) {
        return null;
    }
    const accepted = {
        x: jumpCandidate.x,
        y: jumpCandidate.y
    };
    jumpCandidate = null;
    confirmedShift = {
        x: accepted.x,
        y: accepted.y,
        until: now + 240
    };
    return accepted;
}
function updateGaze(now, feature) {
    const headOutOfRange = headMoved(feature);
    if (headOutOfRange) {
        unstableHeadFrames++;
        stableHeadFrames = 0;
    }
    else {
        unstableHeadFrames = 0;
        if (pausedForHead)
            stableHeadFrames++;
    }
    if (!pausedForHead && unstableHeadFrames >= STABILITY.headPauseFrames) {
        resetGazeStability();
        pausedForHead = true;
    }
    if (pausedForHead) {
        if (!headOutOfRange && stableHeadFrames >= STABILITY.headResumeFrames) {
            resetGazeStability();
        }
        else {
            input.setGaze(0, 0, false);
            showPausedGazeCursor(now);
            status.textContent = "Head moved · Gaze temporarily paused (dim dot = last valid position) · Recenter";
            return;
        }
    }
    const raw = mapActive(feature);
    const estimate = medianGazeEstimate(now, raw);
    if (!estimate) {
        input.setGaze(0, 0, false);
        showPausedGazeCursor(now);
        status.textContent = "Eye Mode · Stabilizing gaze (dim dot = paused)...";
        return;
    }
    if (!smoothed) {
        smoothed = { ...estimate };
        lastSmoothedAt = now;
    }
    else {
        const targetPoint = confirmedGazeTarget(now, estimate, raw);
        if (targetPoint) {
            const distancePx = gazePixelDistance(targetPoint, smoothed);
            const dt = clamp((now - lastSmoothedAt) / 1000, 0.008, 0.15);
            const tau = distancePx <= STABILITY.stationaryRadiusPx
                ? STABILITY.stationaryTauSeconds
                : distancePx <= 65
                    ? STABILITY.preciseTauSeconds
                    : distancePx <= STABILITY.jumpThresholdPx
                        ? STABILITY.travelTauSeconds
                        : STABILITY.fastTauSeconds;
            const alpha = 1 - Math.exp(-dt / tau);
            const deadzonePx = distancePx <= STABILITY.stationaryRadiusPx
                ? distancePx * 0.78
                : Math.min(STABILITY.travelDeadzonePx, distancePx * 0.30);
            const usableRatio = distancePx > 0
                ? Math.max(0, (distancePx - deadzonePx) / distancePx)
                : 0;
            const desiredX = alpha * usableRatio * (targetPoint.x - smoothed.x);
            const desiredY = alpha * usableRatio * (targetPoint.y - smoothed.y);
            const stepPx = Math.hypot(desiredX * GAME_W, desiredY * GAME_H);
            const stepLimit = stepPx > 0
                ? Math.min(1, STABILITY.maxStepPx / stepPx)
                : 1;
            smoothed.x = clamp(smoothed.x + desiredX * stepLimit, 0, 1);
            smoothed.y = clamp(smoothed.y + desiredY * stepLimit, 0, 1);
        }
        lastSmoothedAt = now;
    }
    // CRITICAL: send identical corrected coordinates to game and green cursor.
    const output = adjustedOutput(smoothed);
    if (previewOnly) {
        input.setGaze(0, 0, false);
    } else {
        input.setGaze(output.x, output.y, true);
    }
    showGazeCursor(output.x, output.y);
    status.textContent = headMoved(feature)
        ? "Head moved · Recenter or recalibrate for accuracy"
        : "Eye Mode ON · Tracking";
}
function loseTracking(message) {
    input.setGaze(0, 0, false);
    showPausedGazeCursor();
    resetGazeStability();
    status.textContent = message + (gazeCursor.hidden
        ? ' · Recenter face / check lighting'
        : ' · Dim dot is frozen; game input paused');
}
function track(now) {
    if (!tracking)
        return;
    let fresh = null;
    let isNewFrame = false;
    let frameTimestamp = null;
    try {
        if (video.readyState >= 2 &&
            video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            frameTimestamp = lastVideoTime;
            isNewFrame = true;
            const face = tracker.detectForVideo(video, now).faceLandmarks?.[0];
            fresh = readEyeFeatures(face);
            latestFeatures = fresh;
            if (fresh) {
                lastSeenAt = now;
                lastValidFrameAt = now;
            }
        }
        const faceVisible = now - lastSeenAt < STALE_AFTER_MS;
        const frameRecent = now - lastValidFrameAt < STALE_AFTER_MS;
        if (session) {
            updateSession(now, fresh, frameTimestamp);
        }
        else if (mode === "gaze") {
            if (!faceVisible ||
                !frameRecent ||
                !latestFeatures) {
                loseTracking("Eye Mode · Looking for face / camera frames");
            }
            else if (isNewFrame &&
                fresh) {
                updateGaze(now, fresh);
            }
        }
        else {
            status.textContent =
                faceVisible
                    ? "Eyes detected · Start 9-Point Calibration"
                    : "Camera ready · Look toward the screen";
        }
    }
    catch (error) {
        console.error("LOOOOK eye tracking:", error);
        if (mode === "gaze" &&
            !session) {
            loseTracking(`Tracking error: ${error.message}`);
        }
        else {
            status.textContent =
                `Tracking error: ${error.message}`;
        }
    }
    requestAnimationFrame(track);
}
startButton.addEventListener("click", async () => {
    if (!input) {
        status.textContent =
            "Game input not found · Check game.js";
        return;
    }
    startButton.disabled = true;
    try {
        status.textContent =
            "Starting camera...";
        stream =
            await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user"
                },
                audio: false
            });
        video.srcObject = stream;
        await video.play();
        status.textContent =
            "Loading MediaPipe (internet required)...";
        const { FaceLandmarker, FilesetResolver } = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm");
        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm");
        tracker =
            await FaceLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
                    delegate: "CPU"
                },
                runningMode: "VIDEO",
                numFaces: 1
            });
        calibrateButton.disabled = false;
        tracking = true;
        startButton.textContent =
            "Camera Ready";
        status.textContent =
            "MediaPipe ready · Look toward the screen";
        requestAnimationFrame(track);
    }
    catch (error) {
        console.error("LOOOOK camera / MediaPipe:", error);
        status.textContent =
            `Camera error: ${error.message}`;
        stream?.getTracks().forEach(t => t.stop());
        stream = null;
        video.srcObject = null;
        startButton.disabled = false;
    }
});
calibrateButton.addEventListener("click", beginCalibration);
accuracyButton.addEventListener("click", beginAccuracyTest);
spatialButton.addEventListener("click", () => {
    if (session)
        return;
    if (appliedSpatial) {
        removeSpatialCorrection("Spatial correction removed; original calibration restored.");
        return;
    }
    if (!proposedSpatial)
        return;
    if (manualXpx !== 0 || manualYpx !== 0) {
        accuracyReport.textContent =
            'Reset X and Y adjustments to 0 before trying automatic spatial correction.';
        return;
    }
    appliedSpatial = {
        x: { ...proposedSpatial.x },
        y: { ...proposedSpatial.y }
    };
    proposedSpatial = null;
    verificationPending = true;
    spatialVerified = false;
    resetGazeStability();
    spatialButton.hidden = false;
    spatialButton.disabled = false;
    spatialButton.textContent = "Undo Trial Correction";
    accuracyButton.textContent = "Verify Correction (5 NEW dots)";
    accuracyReport.textContent =
        "TRIAL spatial correction applied — not verified. " +
            "Click Verify Correction to measure five DIFFERENT locations. " +
            "It will automatically revert if it fails the independent test.";
});
mouseButton.addEventListener("click", () => {
    previewOnly = false;
    finishSession();
    previousCalibration = null;
    mode = "mouse";
    input?.setMode("mouse");
    resetGazeStability();
    gazeCursor.hidden = true;
    status.textContent =
        "Mouse Mode ON";
});
window.addEventListener("keydown", event => {
    if (event.key !== "Escape" ||
        !session) {
        return;
    }
    const wasCalibration = session.kind === "calibration";
    const wasRefinement = session.kind === 'refinement';
    if (wasCalibration) {
        event.preventDefault();
        restorePrevious('9-point calibration cancelled');
        return;
    }
    if (wasRefinement) {
        event.preventDefault();
        finishSession();
        enterGazeMode('Eye Mode ON · Five-point needs retry');
        announceCalibration('five-failed', {reason: 'Cancelled'});
        return;
    }
    if (session.kind === "verification") {
        removeSpatialCorrection("Verification cancelled; trial spatial correction removed.");
    }
    finishSession();
    mode = "mouse";
    input?.setMode("mouse");
    resetGazeStability();
    previousCalibration = null;
    gazeCursor.hidden = true;
    status.textContent =
        wasCalibration
            ? "Calibration cancelled · Mouse Mode"
            : "Accuracy check cancelled · Mouse Mode";
});
window.addEventListener("resize", () => {
    positionTarget();
    if (gazeCursor.hidden) return;
    // Resizing is not a new webcam observation; never refresh the
    // last-trusted timestamp or falsely mark a paused dot as active.
    if (gazeCursor.dataset.tracking === 'paused' && lastReliableCursor) {
        placeAtCanvasPoint(gazeCursor, lastReliableCursor.x, lastReliableCursor.y);
    } else if (mode === 'gaze' && smoothed) {
        const output = adjustedOutput(smoothed);
        placeAtCanvasPoint(gazeCursor, output.x, output.y);
    }
});
window.addEventListener("pagehide", () => {
    tracking = false;
    stream?.getTracks().forEach(t => t.stop());
    stream = null;
    tracker?.close?.();
});
