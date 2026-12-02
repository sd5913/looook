
 // LOOOOK gaze tracker — Accuracy V3
 // Measured offset + independent verification
 // Compatible with current LOOOOK game.js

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

const calibrationPoints = [
  [0.15, 0.15], [0.50, 0.15], [0.85, 0.15],
  [0.15, 0.50], [0.50, 0.50], [0.85, 0.50],
  [0.15, 0.85], [0.50, 0.85], [0.85, 0.85]
];

const accuracyPoints = [
  [0.325, 0.325],
  [0.675, 0.325],
  [0.325, 0.675],
  [0.675, 0.675],
  [0.50, 0.675]
];

// Different positions for verification.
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

let stream = null;
let tracker = null;
let tracking = false;
let lastVideoTime = -1;
let lastSeenAt = -Infinity;
let latestFeatures = null;
let lastValidFrameAt = -Infinity;
let lastSmoothedAt = -Infinity;
let smoothed = null;
let mode = "mouse";

let session = null;
let selectedModel = null;
let axisModel = null;
let headReference = null;
let previousCalibration = null;

let appliedOffset = null;
let proposedOffset = null;
let verificationPending = false;
let offsetVerified = false;

// Accuracy controls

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

const offsetButton = document.createElement("button");
offsetButton.type = "button";
offsetButton.textContent = "Try Measured Offset";
offsetButton.disabled = true;
offsetButton.hidden = true;
offsetButton.style.width = "100%";
offsetButton.style.marginTop = "6px";
offsetButton.style.padding = "7px 9px";
offsetButton.style.borderRadius = "10px";
offsetButton.style.cursor = "pointer";
pointDetailsBox.insertAdjacentElement("afterend", offsetButton);

// Feature extraction

function median(values) {
  const a = [...values]
    .filter(Number.isFinite)
    .sort((x, y) => x - y);

  if (!a.length) return NaN;

  const m = Math.floor(a.length / 2);
  return a.length % 2
    ? a[m]
    : (a[m - 1] + a[m]) / 2;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function readEyeFeatures(lm) {
  if (!lm || lm.length < 474) return null;

  const leftWidth = distance(lm[33], lm[133]);
  const rightWidth = distance(lm[362], lm[263]);

  if (leftWidth < 0.01 || rightWidth < 0.01) {
    return null;
  }

  const leftOpen =
    Math.abs(lm[159].y - lm[145].y) / leftWidth;

  const rightOpen =
    Math.abs(lm[386].y - lm[374].y) / rightWidth;

  if (leftOpen < 0.035 && rightOpen < 0.035) {
    return null;
  }

  const leftMidX = (lm[33].x + lm[133].x) / 2;
  const rightMidX = (lm[362].x + lm[263].x) / 2;
  const leftMidY = (lm[33].y + lm[133].y) / 2;
  const rightMidY = (lm[362].y + lm[263].y) / 2;

  const x = (
    (lm[468].x - leftMidX) / leftWidth +
    (lm[473].x - rightMidX) / rightWidth
  ) / 2;

  const y = (
    (lm[468].y - leftMidY) / leftWidth +
    (lm[473].y - rightMidY) / rightWidth
  ) / 2;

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

// Session management

function getPointList(s) {
  if (s.kind === "calibration") {
    return calibrationPoints;
  }

  if (s.kind === "verification") {
    return verificationPoints;
  }

  return accuracyPoints;
}

function positionTarget() {
  if (!session) return;

  const [x, y] = getPointList(session)[session.index];
  const rect = canvas.getBoundingClientRect();

  target.style.left =
    `${rect.left + rect.width * x}px`;

  target.style.top =
    `${rect.top + rect.height * y}px`;
}

function beginPoint() {
  if (!session) return;

  session.phase = "prepare";
  session.startedAt = performance.now();
  session.frames = [];
  session.lastFrameTime = -1;

  positionTarget();
  overlay.hidden = false;
  gazeCursor.hidden = true;

  const n = getPointList(session).length;

  const label = session.kind === "calibration"
    ? "Calibration"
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
  smoothed = null;
  lastSmoothedAt = -Infinity;
  status.textContent = message;
}

function beginCalibration() {
  if (!tracker || session) return;

  previousCalibration = {
    selectedModel,
    axisModel,
    headReference,
    appliedOffset,
    offsetVerified
  };

  mode = "mouse";
  input.setMode("mouse");

  selectedModel = null;
  axisModel = null;
  headReference = null;
  appliedOffset = null;
  proposedOffset = null;
  verificationPending = false;
  offsetVerified = false;

  accuracyButton.textContent =
    "Check Gaze Accuracy (5 dots)";

  offsetButton.hidden = true;
  offsetButton.disabled = true;

  smoothed = null;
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
    appliedOffset = old.appliedOffset;
    offsetVerified = !!old.offsetVerified;
    verificationPending = false;
    proposedOffset = null;

    accuracyButton.textContent =
      "Check Gaze Accuracy (5 dots)";

    offsetButton.hidden = !appliedOffset;
    offsetButton.disabled = !appliedOffset;
    offsetButton.textContent =
      "Remove Offset Correction";

    accuracyButton.disabled = false;

    enterGazeMode(
      message + " · Previous calibration restored"
    );
  } else {
    mode = "mouse";
    input.setMode("mouse");

    status.textContent =
      message + " · Mouse Mode";
  }

  previousCalibration = null;
}

// Original axis mapping

function buildAnchors(samples) {
  const x = [0, 1, 2].map(col =>
    median(
      samples
        .filter(s => s.index % 3 === col)
        .map(s => s.feature.x)
    )
  );

  const y = [0, 1, 2].map(row =>
    median(
      samples
        .filter(s => Math.floor(s.index / 3) === row)
        .map(s => s.feature.y)
    )
  );

  if (
    x.some(v => !Number.isFinite(v)) ||
    y.some(v => !Number.isFinite(v))
  ) {
    return null;
  }

  if (
    Math.abs(x[2] - x[0]) < 0.008 ||
    Math.abs(y[2] - y[0]) < 0.006
  ) {
    return null;
  }

  return { x, y };
}

function mapAxis(value, a) {
  const dir = Math.sign(a[2] - a[0]) || 1;
  const start = a[0] * dir;
  const end = a[2] * dir;
  const middleRaw = a[1] * dir;

  const middle =
    middleRaw > start && middleRaw < end
      ? middleRaw
      : (start + end) / 2;

  const knots = [start, middle, end];
  const outputs = [0.15, 0.50, 0.85];

  const v = value * dir;
  const segment = v <= middle ? 0 : 1;

  const minSpan = Math.max(
    (end - start) * 0.15,
    0.0001
  );

  const ratio =
    (v - knots[segment]) /
    Math.max(
      knots[segment + 1] - knots[segment],
      minSpan
    );

  return clamp(
    outputs[segment] +
      ratio *
      (outputs[segment + 1] - outputs[segment]),
    0,
    1
  );
}

// Two-dimensional calibration mapping

function normalizedFeatures(feature, anchors) {
  const xSpan = anchors.x[2] - anchors.x[0];
  const ySpan = anchors.y[2] - anchors.y[0];

  const xMid = (anchors.x[0] + anchors.x[2]) / 2;
  const yMid = (anchors.y[0] + anchors.y[2]) / 2;

  return {
    u: clamp(
      (feature.x - xMid) / (xSpan / 2),
      -1.7,
      1.7
    ),
    v: clamp(
      (feature.y - yMid) / (ySpan / 2),
      -1.7,
      1.7
    )
  };
}

function basis(kind, feature, anchors) {
  const { u, v } = normalizedFeatures(
    feature,
    anchors
  );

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
      if (r === c) continue;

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

  if (!anchors) return null;

  if (kind === "axis") {
    return { kind, anchors };
  }

  const rows = samples.map(s =>
    basis(kind, s.feature, anchors)
  );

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

  const A = Array.from(
    { length: count },
    () => Array(count).fill(0)
  );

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
      x: mapAxis(
        feature.x,
        model.anchors.x
      ),
      y: mapAxis(
        feature.y,
        model.anchors.y
      )
    };
  }

  const row = basis(
    model.kind,
    feature,
    model.anchors
  );

  const dot = coefficients =>
    row.reduce(
      (sum, value, i) =>
        sum + value * coefficients[i],
      0
    );

  return {
    x: clamp(dot(model.coeffX), 0, 1),
    y: clamp(dot(model.coeffY), 0, 1)
  };
}

function errorPx(estimate, goal) {
  return Math.hypot(
    (estimate.x - goal[0]) * GAME_W,
    (estimate.y - goal[1]) * GAME_H
  );
}

function crossValidationScore(samples, kind) {
  const errors = [];

  for (let i = 0; i < samples.length; i++) {
    const train = samples.filter(
      (_, j) => j !== i
    );

    const candidate = fitModel(train, kind);

    if (!candidate) {
      return Infinity;
    }

    errors.push(
      errorPx(
        predict(
          candidate,
          samples[i].feature
        ),
        samples[i].goal
      )
    );
  }

  return errors.reduce(
    (a, b) => a + b,
    0
  ) / errors.length;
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
    score: crossValidationScore(
      samples,
      kind
    )
  })).filter(item =>
    item.model &&
    Number.isFinite(item.score)
  );

  if (!models.length) {
    return null;
  }

  const penalty = {
    axis: 0,
    affine: 4,
    quadratic: 10
  };

  models.sort(
    (a, b) =>
      (a.score + penalty[a.kind]) -
      (b.score + penalty[b.kind])
  );

  return models[0];
}

// Finalize calibration

function finishCalibration(saved) {
  const baseline = fitModel(
    saved,
    "axis"
  );

  const chosen = chooseModel(saved);

  if (!baseline || !chosen) {
    restorePrevious(
      "Not enough reliable eye movement in calibration"
    );
    return;
  }

  axisModel = baseline;
  selectedModel = chosen.model;

  headReference = {
    hx: median(
      saved.map(s => s.feature.hx)
    ),
    hy: median(
      saved.map(s => s.feature.hy)
    ),
    hs: median(
      saved.map(s => s.feature.hs)
    )
  };

  previousCalibration = null;
  appliedOffset = null;
  proposedOffset = null;
  verificationPending = false;
  offsetVerified = false;

  accuracyButton.textContent =
    "Check Gaze Accuracy (5 dots)";

  offsetButton.hidden = true;
  offsetButton.disabled = true;

  finishSession();
  enterGazeMode("Eye Mode ON · Tracking");

  accuracyReport.textContent =
    `Mapping: ${chosen.kind}. ` +
    `Use Check Gaze Accuracy to measure five locations.`;
}

// Accuracy test controls

function beginAccuracyTest() {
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
      ? "Independent verification: look at five NEW pink locations. Cursor hidden."
      : "Measurement: look directly at each dot, not at the hidden cursor.";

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

function removeOffset(message) {
  appliedOffset = null;
  proposedOffset = null;
  verificationPending = false;
  offsetVerified = false;
  smoothed = null;
  lastSmoothedAt = -Infinity;

  accuracyButton.textContent =
    "Check Gaze Accuracy (5 dots)";

  offsetButton.hidden = true;
  offsetButton.disabled = true;

  if (message) {
    accuracyReport.textContent = message;
  }
}

function mapActive(feature) {
  const raw = predict(
    selectedModel,
    feature
  );

  if (!appliedOffset) {
    return raw;
  }

  return {
    x: clamp(
      raw.x - appliedOffset.x,
      0,
      1
    ),
    y: clamp(
      raw.y - appliedOffset.y,
      0,
      1
    )
  };
}

function describeSigned(value) {
  return `${value >= 0 ? "+" : ""}${Math.round(value)}`;
}

// Accuracy measurement and verification

function finishAccuracyTest(saved, kind) {
  const predictions = saved.map(s =>
    predict(selectedModel, s.feature)
  );

  const original = saved.map(s =>
    predict(axisModel, s.feature)
  );

  const rawErrors = saved.map((s, i) =>
    errorPx(
      predictions[i],
      s.goal
    )
  );

  const activeErrors = saved.map(s =>
    errorPx(
      mapActive(s.feature),
      s.goal
    )
  );

  const originalErrors = saved.map((s, i) =>
    errorPx(
      original[i],
      s.goal
    )
  );

  const dx = saved.map((s, i) =>
    (predictions[i].x - s.goal[0]) * GAME_W
  );

  const dy = saved.map((s, i) =>
    (predictions[i].y - s.goal[1]) * GAME_H
  );

  const average = arr =>
    arr.reduce(
      (total, v) => total + v,
      0
    ) / arr.length;

  const rawMean = average(rawErrors);
  const activeMean = average(activeErrors);
  const originalMean = average(originalErrors);

  const medX = median(dx);
  const medY = median(dy);

  const biasMagnitude = Math.hypot(
    medX,
    medY
  );

  const residualSpread = Math.sqrt(
    average(
      dx.map((x, i) =>
        (x - medX) ** 2 +
        (dy[i] - medY) ** 2
      )
    )
  );

  const maxHeadDrift = saved.reduce(
    (v, s) =>
      Math.max(
        v,
        Math.hypot(
          s.feature.hx - headReference.hx,
          s.feature.hy - headReference.hy
        )
      ),
    0
  );

  const maxScaleDrift = saved.reduce(
    (v, s) =>
      Math.max(
        v,
        Math.abs(
          s.feature.hs / headReference.hs - 1
        )
      ),
    0
  );

  const headStable =
    maxHeadDrift < 0.045 &&
    maxScaleDrift < 0.14;

  pointDetailsBox.hidden = false;

  pointText.textContent = saved.map((s, i) =>
    `P${i + 1}: X ${describeSigned(dx[i])}, ` +
    `Y ${describeSigned(dy[i])}, ` +
    `raw ${Math.round(rawErrors[i])} px, ` +
    `active ${Math.round(activeErrors[i])} px`
  ).join("\n");

  const baseSummary =
    `${kind === "verification"
      ? "INDEPENDENT 5-dot verification"
      : "5-dot diagnosis"}: ` +
    `active ${Math.round(activeMean)} game-px; ` +
    `uncorrected ${Math.round(rawMean)}; ` +
    `original ${Math.round(originalMean)}. ` +
    `Raw bias X ${describeSigned(medX)}, ` +
    `Y ${describeSigned(medY)} px; ` +
    `spread ${Math.round(residualSpread)} px.`;

  let decision = "";

  if (kind === "verification") {
    const gain = rawMean - activeMean;

    const relativeGain =
      rawMean > 0
        ? gain / rawMean
        : 0;

    const keep =
      headStable &&
      gain >= 10 &&
      relativeGain >= 0.12;

    if (keep) {
      verificationPending = false;
      offsetVerified = true;

      accuracyButton.textContent =
        "Check Gaze Accuracy (5 dots)";

      offsetButton.hidden = false;
      offsetButton.disabled = false;
      offsetButton.textContent =
        "Remove Offset Correction";

      decision =
        `PASS — correction kept. ` +
        `New-data improvement: ${Math.round(gain)} game-px ` +
        `(${Math.round(relativeGain * 100)}%). ` +
        `You can remove it at any time.`;
    } else {
      removeOffset("");

      decision = !headStable
        ? "NOT VERIFIED — head moved relative to calibration; correction automatically removed."
        : `NOT VERIFIED — improvement only ` +
          `${Math.round(gain)} game-px ` +
          `(${Math.round(relativeGain * 100)}%). ` +
          `Correction automatically removed.`;
    }
  } else {
    const cvCorrected = dx.map((x, i) => {
      const othersX = dx.filter(
        (_, j) => j !== i
      );

      const othersY = dy.filter(
        (_, j) => j !== i
      );

      return Math.hypot(
        x - median(othersX),
        dy[i] - median(othersY)
      );
    });

    const cvAfter = average(cvCorrected);

    proposedOffset = null;

    const bounded =
      Math.abs(medX) <= 150 &&
      Math.abs(medY) <= 160;

    if (
      !appliedOffset &&
      headStable &&
      bounded &&
      biasMagnitude >= 18 &&
      residualSpread <= 75 &&
      cvAfter + 12 < rawMean &&
      cvAfter <= rawMean * 0.80
    ) {
      proposedOffset = {
        x: medX / GAME_W,
        y: medY / GAME_H
      };
    }

    if (appliedOffset) {
      offsetButton.hidden = false;
      offsetButton.disabled = false;
      offsetButton.textContent =
        "Remove Offset Correction";

      decision =
        "Existing correction active. Remove it before trying a different offset.";
    } else if (proposedOffset) {
      offsetButton.hidden = false;
      offsetButton.disabled = false;
      offsetButton.textContent =
        "Try Measured Offset";

      decision =
        `Common bias detected. ` +
        `You may TRY a reversible correction ` +
        `(X ${describeSigned(medX)}, ` +
        `Y ${describeSigned(medY)}). ` +
        `Then verify it on five DIFFERENT dots. ` +
        `Not validated yet.`;
    } else {
      offsetButton.hidden = true;
      offsetButton.disabled = true;

      decision = !headStable
        ? "Head position changed since calibration. Recenter or recalibrate."
        : !bounded
          ? "Bias too large for safe one-step offset. Recalibrate instead."
          : "Offset is not consistent enough. No correction suggested.";
    }
  }

  finishSession();
  enterGazeMode(
    "Eye Mode ON · Accuracy checked"
  );

  accuracyReport.textContent =
    baseSummary + " " + decision;

  console.table(
    saved.map((s, i) => ({
      point: i + 1,
      targetX: Math.round(s.goal[0] * GAME_W),
      targetY: Math.round(s.goal[1] * GAME_H),
      errorX: Math.round(dx[i]),
      errorY: Math.round(dy[i]),
      rawError: Math.round(rawErrors[i]),
      activeError: Math.round(activeErrors[i])
    }))
  );

  console.info("LOOOOK accuracy result", {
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
    offsetVerified,
    decision
  });
}

// Collect distinct valid video frames

function updateSession(now, fresh, frameTimestamp) {
  if (!session) return;

  const s = session;

  if (s.phase === "prepare") {
    if (now - s.startedAt >= PREPARE_MS) {
      s.phase = "sample";
      s.startedAt = now;

      const label =
        s.kind === "calibration"
          ? "Calibration"
          : s.kind === "verification"
            ? "Verification"
            : "Accuracy";

      hint.textContent =
        `${label} ${s.index + 1}/${getPointList(s).length} · Hold your gaze`;
    }

    return;
  }

  if (
    fresh &&
    frameTimestamp !== s.lastFrameTime
  ) {
    s.frames.push({
      ...fresh,
      frameTimestamp
    });

    s.lastFrameTime = frameTimestamp;
  }

  if (
    now - s.startedAt < SAMPLE_MS
  ) {
    return;
  }

  if (
    s.frames.length < MIN_SAMPLES ||
    now - lastValidFrameAt > STALE_AFTER_MS
  ) {
    s.retries++;

    if (s.retries > 4) {
      if (s.kind === "calibration") {
        restorePrevious(
          "Calibration interrupted — camera/face samples unavailable"
        );
      } else {
        if (s.kind === "verification") {
          removeOffset(
            "Verification interrupted; trial offset removed."
          );
        }

        finishSession();

        enterGazeMode(
          "Accuracy check cancelled — not enough valid camera frames"
        );
      }

      return;
    }

    status.textContent =
      "Not enough fresh eye frames · Retrying point";

    beginPoint();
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
  } else if (s.kind === "calibration") {
    finishCalibration(s.saved);
  } else {
    finishAccuracyTest(s.saved, s.kind);
  }
}

// Display and smoothing

function showGazeCursor(x, y) {
  const rect =
    canvas.getBoundingClientRect();

  gazeCursor.style.left =
    `${rect.left + rect.width * x}px`;

  gazeCursor.style.top =
    `${rect.top + rect.height * y}px`;

  gazeCursor.hidden = false;
}

function headMoved(feature) {
  if (!headReference) return false;

  const shift = Math.hypot(
    (feature.hx - headReference.hx) / 0.075,
    (feature.hy - headReference.hy) / 0.070
  );

  const scaleChange = Math.abs(
    feature.hs / headReference.hs - 1
  );

  return (
    shift > 1 ||
    scaleChange > 0.22
  );
}

function updateGaze(now, feature) {
  const estimate = mapActive(feature);

  if (!smoothed) {
    smoothed = {
      ...estimate
    };
  } else {
    const delta = Math.hypot(
      estimate.x - smoothed.x,
      estimate.y - smoothed.y
    );

    const dt = Math.min(
      (now - lastSmoothedAt) / 1000,
      0.15
    );

    const tau =
      delta > 0.07
        ? 0.055
        : 0.125;

    const alpha = clamp(
      1 - Math.exp(
        -Math.max(dt, 0.016) / tau
      ),
      0.10,
      0.72
    );

    smoothed.x +=
      alpha * (estimate.x - smoothed.x);

    smoothed.y +=
      alpha * (estimate.y - smoothed.y);
  }

  lastSmoothedAt = now;

  input.setGaze(
    smoothed.x,
    smoothed.y,
    true
  );

  showGazeCursor(
    smoothed.x,
    smoothed.y
  );

  status.textContent =
    headMoved(feature)
      ? "Head moved · Recenter or recalibrate for accuracy"
      : "Eye Mode ON · Tracking";
}

function loseTracking(message) {
  input.setGaze(
    0,
    0,
    false
  );

  gazeCursor.hidden = true;
  smoothed = null;
  lastSmoothedAt = -Infinity;

  status.textContent = message;
}

function track(now) {
  if (!tracking) return;

  let fresh = null;
  let isNewFrame = false;
  let frameTimestamp = null;

  try {
    if (
      video.readyState >= 2 &&
      video.currentTime !== lastVideoTime
    ) {
      lastVideoTime = video.currentTime;
      frameTimestamp = lastVideoTime;
      isNewFrame = true;

      const face = tracker.detectForVideo(
        video,
        now
      ).faceLandmarks?.[0];

      fresh = readEyeFeatures(face);
      latestFeatures = fresh;

      if (fresh) {
        lastSeenAt = now;
        lastValidFrameAt = now;
      }
    }

    const faceVisible =
      now - lastSeenAt < STALE_AFTER_MS;

    const frameRecent =
      now - lastValidFrameAt < STALE_AFTER_MS;

    if (session) {
      updateSession(
        now,
        fresh,
        frameTimestamp
      );
    } else if (mode === "gaze") {
      if (
        !faceVisible ||
        !frameRecent ||
        !latestFeatures
      ) {
        loseTracking(
          "Eye Mode · Looking for face / camera frames"
        );
      } else if (
        isNewFrame &&
        fresh
      ) {
        updateGaze(
          now,
          fresh
        );
      }
    } else {
      status.textContent =
        faceVisible
          ? "Eyes detected · Start 9-Point Calibration"
          : "Camera ready · Look toward the screen";
    }
  } catch (error) {
    console.error(
      "LOOOOK eye tracking:",
      error
    );

    if (
      mode === "gaze" &&
      !session
    ) {
      loseTracking(
        `Tracking error: ${error.message}`
      );
    } else {
      status.textContent =
        `Tracking error: ${error.message}`;
    }
  }

  requestAnimationFrame(track);
}

// Camera startup

startButton.addEventListener(
  "click",
  async () => {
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

      const {
        FaceLandmarker,
        FilesetResolver
      } = await import(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm"
      );

      const vision =
        await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
        );

      tracker =
        await FaceLandmarker.createFromOptions(
          vision,
          {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
              delegate: "CPU"
            },
            runningMode: "VIDEO",
            numFaces: 1
          }
        );

      calibrateButton.disabled = false;
      tracking = true;

      startButton.textContent =
        "Camera Ready";

      status.textContent =
        "MediaPipe ready · Look toward the screen";

      requestAnimationFrame(track);
    } catch (error) {
      console.error(
        "LOOOOK camera / MediaPipe:",
        error
      );

      status.textContent =
        `Camera error: ${error.message}`;

      stream?.getTracks().forEach(
        t => t.stop()
      );

      stream = null;
      video.srcObject = null;
      startButton.disabled = false;
    }
  }
);

// Buttons

calibrateButton.addEventListener(
  "click",
  beginCalibration
);

accuracyButton.addEventListener(
  "click",
  beginAccuracyTest
);

offsetButton.addEventListener(
  "click",
  () => {
    if (session) return;

    if (appliedOffset) {
      removeOffset(
        "Offset removed; raw calibration mapping restored."
      );
      return;
    }

    if (!proposedOffset) return;

    appliedOffset = {
      ...proposedOffset
    };

    proposedOffset = null;
    verificationPending = true;
    offsetVerified = false;

    smoothed = null;
    lastSmoothedAt = -Infinity;

    offsetButton.hidden = false;
    offsetButton.disabled = false;
    offsetButton.textContent =
      "Undo Trial Offset";

    accuracyButton.textContent =
      "Verify Offset (5 NEW dots)";

    accuracyReport.textContent =
      "TRIAL offset applied — not verified. " +
      "Click Verify Offset for five DIFFERENT locations. " +
      "It will auto-revert if not beneficial.";
  }
);

mouseButton.addEventListener(
  "click",
  () => {
    finishSession();
    previousCalibration = null;
    mode = "mouse";

    input?.setMode("mouse");

    gazeCursor.hidden = true;
    status.textContent =
      "Mouse Mode ON";
  }
);

window.addEventListener(
  "keydown",
  event => {
    if (
      event.key !== "Escape" ||
      !session
    ) {
      return;
    }

    const wasCalibration =
      session.kind === "calibration";

    if (session.kind === "verification") {
      removeOffset(
        "Verification cancelled; trial offset removed."
      );
    }

    finishSession();

    mode = "mouse";
    input?.setMode("mouse");

    previousCalibration = null;
    gazeCursor.hidden = true;

    status.textContent =
      wasCalibration
        ? "Calibration cancelled · Mouse Mode"
        : "Accuracy check cancelled · Mouse Mode";
  }
);

window.addEventListener(
  "resize",
  () => {
    positionTarget();

    if (
      !gazeCursor.hidden &&
      smoothed
    ) {
      showGazeCursor(
        smoothed.x,
        smoothed.y
      );
    }
  }
);

window.addEventListener(
  "pagehide",
  () => {
    tracking = false;

    stream?.getTracks().forEach(
      t => t.stop()
    );

    stream = null;
    tracker?.close?.();
  }
);
