
const $ = (id) => document.getElementById(id);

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

const points = [
  [0.15, 0.15], [0.50, 0.15], [0.85, 0.15],
  [0.15, 0.50], [0.50, 0.50], [0.85, 0.50],
  [0.15, 0.85], [0.50, 0.85], [0.85, 0.85]
];

let stream = null;
let tracker = null;
let tracking = false;
let lastVideoTime = -1;
let lastSeenAt = -Infinity;
let latestFeatures = null;
let calibration = null;
let anchors = null;
let smoothed = null;
let mode = "mouse";

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

// Extract iris features relative to eye corners.
function readEyeFeatures(lm) {
  if (!lm || lm.length < 474) return null;

  const distance = (a, b) =>
    Math.hypot(a.x - b.x, a.y - b.y);

  const leftWidth = distance(lm[33], lm[133]);
  const rightWidth = distance(lm[362], lm[263]);

  if (leftWidth < 0.01 || rightWidth < 0.01) {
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

  return Number.isFinite(x) && Number.isFinite(y)
    ? { x, y }
    : null;
}

// Position calibration target on the game canvas.
function positionTarget() {
  if (!calibration) return;

  const [x, y] = points[calibration.index];
  const rect = canvas.getBoundingClientRect();

  target.style.left =
    `${rect.left + rect.width * x}px`;

  target.style.top =
    `${rect.top + rect.height * y}px`;
}

function beginPoint() {
  if (!calibration) return;

  calibration.phase = "prepare";
  calibration.startedAt = performance.now();
  calibration.frames = [];

  positionTarget();
  overlay.hidden = false;

  hint.textContent =
    `Point ${calibration.index + 1}/9 · Look at the pink dot`;

  status.textContent =
    `Calibrating ${calibration.index + 1}/9`;
}

function stopCalibration() {
  calibration = null;
  overlay.hidden = true;
  calibrateButton.disabled = !tracker;
}

function beginCalibration() {
  if (!tracker || calibration) return;

  mode = "mouse";
  input.setMode("mouse");

  gazeCursor.hidden = true;
  smoothed = null;
  anchors = null;

  calibrateButton.disabled = true;

  calibration = {
    index: 0,
    phase: "prepare",
    startedAt: 0,
    frames: [],
    saved: []
  };

  beginPoint();
}

// Build 3 horizontal and 3 vertical calibration anchors.
function buildAnchors(saved) {
  const x = [0, 1, 2].map(col => median([
    saved[col].x,
    saved[col + 3].x,
    saved[col + 6].x
  ]));

  const y = [0, 1, 2].map(row => median(
    saved.slice(row * 3, row * 3 + 3)
      .map(p => p.y)
  ));

  return { x, y };
}

function updateCalibration(now, fresh) {
  if (!calibration) return;

  const c = calibration;

  if (c.phase === "prepare") {
    if (now - c.startedAt >= 1000) {
      c.phase = "sample";
      c.startedAt = now;

      hint.textContent =
        `Point ${c.index + 1}/9 · Keep looking`;
    }

    return;
  }

  if (fresh) {
    c.frames.push(fresh);
  }

  if (now - c.startedAt < 1500) return;

  if (c.frames.length < 10) {
    status.textContent =
      "Face not detected clearly · Retrying point";

    beginPoint();
    return;
  }

  c.saved.push({
    x: median(c.frames.map(f => f.x)),
    y: median(c.frames.map(f => f.y))
  });

  c.index += 1;

  if (c.index < points.length) {
    beginPoint();
    return;
  }

  const result = buildAnchors(c.saved);
  stopCalibration();

  if (
    Math.abs(result.x[2] - result.x[0]) < 0.008 ||
    Math.abs(result.y[2] - result.y[0]) < 0.006
  ) {
    status.textContent =
      "Calibration variation too small · Please try again";

    return;
  }

  anchors = result;
  mode = "gaze";
  input.setMode("gaze");

  status.textContent = "Eye Mode ON · Tracking";
}

// Convert measured iris features to normalized coordinates.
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

  const minimumSpan =
    Math.max((end - start) * 0.15, 0.0001);

  const ratio =
    (v - knots[segment]) /
    Math.max(
      knots[segment + 1] - knots[segment],
      minimumSpan
    );

  return clamp(
    outputs[segment] +
      ratio * (outputs[segment + 1] - outputs[segment]),
    0,
    1
  );
}

// Show predicted gaze location.
function showGazeCursor(x, y) {
  const rect = canvas.getBoundingClientRect();

  gazeCursor.style.left =
    `${rect.left + rect.width * x}px`;

  gazeCursor.style.top =
    `${rect.top + rect.height * y}px`;

  gazeCursor.hidden = false;
}

// Main MediaPipe tracking loop.
function track(now) {
  if (!tracking) return;

  let fresh = null;

  try {
    if (
      video.readyState >= 2 &&
      video.currentTime !== lastVideoTime
    ) {
      lastVideoTime = video.currentTime;

      const face =
        tracker.detectForVideo(video, now)
          .faceLandmarks?.[0];

      fresh = readEyeFeatures(face);
      latestFeatures = fresh;

      if (fresh) {
        lastSeenAt = now;
      }
    }

    const faceVisible = now - lastSeenAt < 300;

    if (calibration) {
      updateCalibration(
        now,
        faceVisible ? fresh : null
      );
    } else if (mode === "gaze") {
      if (!faceVisible || !latestFeatures) {
        input.setGaze(0, 0, false);
        gazeCursor.hidden = true;

        status.textContent =
          "Eye Mode · Looking for face";
      } else {
        const estimate = {
          x: mapAxis(
            latestFeatures.x,
            anchors.x
          ),
          y: mapAxis(
            latestFeatures.y,
            anchors.y
          )
        };

        if (!smoothed) {
          smoothed = estimate;
        } else {
          smoothed.x +=
            0.25 * (estimate.x - smoothed.x);

          smoothed.y +=
            0.25 * (estimate.y - smoothed.y);
        }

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
          "Eye Mode ON · Tracking";
      }
    } else {
      status.textContent = faceVisible
        ? "Eyes detected · Start 9-Point Calibration"
        : "Camera ready · Look toward the screen";
    }
  } catch (error) {
    console.error(
      "LOOOOK eye tracking:",
      error
    );

    status.textContent =
      `Tracking error: ${error.message}`;
  }

  requestAnimationFrame(track);
}

// Start camera and load MediaPipe.
startButton.addEventListener("click", async () => {
  if (!input) {
    status.textContent =
      "Game input not found · Check game.js";

    return;
  }

  startButton.disabled = true;

  try {
    status.textContent = "Starting camera...";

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

    startButton.textContent = "Camera Ready";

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
      track => track.stop()
    );

    stream = null;
    video.srcObject = null;
    startButton.disabled = false;
  }
});

// Calibration button.
calibrateButton.addEventListener(
  "click",
  beginCalibration
);

// Return to mouse input.
mouseButton.addEventListener("click", () => {
  stopCalibration();

  mode = "mouse";
  input?.setMode("mouse");

  gazeCursor.hidden = true;
  status.textContent = "Mouse Mode ON";
});

// Escape cancels calibration.
window.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    calibration
  ) {
    stopCalibration();

    mode = "mouse";
    input?.setMode("mouse");

    status.textContent =
      "Calibration cancelled · Mouse Mode";
  }
});

// Keep target aligned with canvas on resize.
window.addEventListener("resize", () => {
  positionTarget();

  if (!gazeCursor.hidden && smoothed) {
    showGazeCursor(
      smoothed.x,
      smoothed.y
    );
  }
});
