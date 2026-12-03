// Classroom edition: Korean controls and retention of commands during network backpressure.
import { createViewer } from "./viewer.js?v=creases-1";
let viewer = null;
let lastMotionLimit = false;
const $ = (id) => document.getElementById(id);
let socket = null,
  timer = null,
  connected = false,
  pending = null,
  latest = null;
const pressed = new Set(),
  pointerAxes = new Map();
const names = [
  "어깨 회전",
  "어깨 들기",
  "팔꿈치 굽힘",
  "손목 굽힘",
  "손목 회전",
  "집게",
];
const defaultLimits = [
  [-110, -100, -97, -95, -157, 0],
  [110, 100, 97, 95, 163, 100],
];
const keymap = {
  KeyW: [0, 1],
  KeyS: [0, -1],
  KeyA: [1, 1],
  KeyD: [1, -1],
  KeyQ: [2, 1],
  KeyE: [2, -1],
  ArrowUp: [3, -1],
  ArrowDown: [3, 1],
  ArrowLeft: [4, 1],
  ArrowRight: [4, -1],
};
const sliders = names.map((name, i) => {
  const item = document.createElement("div");
  item.className = "joint";
  item.innerHTML = `<label for="joint-${i}">${name}<output id="value-${i}">—</output></label><input type="range" id="joint-${i}" min="${defaultLimits[0][i]}" max="${defaultLimits[1][i]}" step="0.5" value="0" disabled aria-label="${name} 목표값">`;
  $("joint-sliders").append(item);
  const slider = item.querySelector("input");
  slider.addEventListener("input", () => {
    $(`value-${i}`).textContent = `${slider.value}${i === 5 ? "%" : "°"}`;
    pending = {
      command: "joints",
      target: sliders.map((s) => Number(s.value)),
    };
  });
  return slider;
});
function setStatus(text, error = false) {
  $("status").textContent = text;
  $("status").classList.toggle("error", error);
}
function clearKeys() {
  pressed.clear();
  pointerAxes.clear();
  document
    .querySelectorAll(".pressed")
    .forEach((el) => el.classList.remove("pressed"));
}
function axes() {
  const values = [0, 0, 0, 0, 0, 0];
  for (const code of pressed) {
    const pair = keymap[code];
    if (pair) values[pair[0]] += pair[1];
  }
  for (const pair of pointerAxes.values()) values[pair[0]] += pair[1];
  return values.map((v) => Math.max(-1, Math.min(1, v)));
}
function sendNext() {
  if (!connected || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 8192) return;
  const message = pending || { command: "step" };
  pending = null;
  message.axes = axes();
  message.precision =
    $("precision").checked ||
    pressed.has("ShiftLeft") ||
    pressed.has("ShiftRight");
  message.visible = !document.hidden;
  socket.send(JSON.stringify(message));
}
function setEnabled(value) {
  ["reset", "shuffle", "home", "gripper"].forEach(
    (id) => ($(id).disabled = !value),
  );
  sliders.forEach((el) => (el.disabled = !value));
}
function render(frame) {
  if (frame.error) {
    setStatus(frame.error, true);
    socket?.close();
    return;
  }
  if (latest?.success && !frame.success) setStatus("");
  latest = frame;
  $("cube-count").innerHTML = `${frame.cubes}<span>/ 4</span>`;
  viewer.update(frame);
  sliders.forEach((slider, i) => {
    slider.min = frame.limits[0][i];
    slider.max = frame.limits[1][i];
    if (document.activeElement !== slider && pending?.command !== "joints")
      slider.value = frame.target[i];
    $(`value-${i}`).textContent =
      `${Number(slider.value).toFixed(0)}${i === 5 ? "%" : "°"}`;
  });
  $("gripper-label").textContent =
    frame.target[5] > 50 ? "집게 닫기" : "집게 열기";
  if (document.activeElement !== $("seed")) $("seed").value = frame.seed;
  if (frame.motion_limit) {
    setStatus(
      frame.motion_limit === "joint"
        ? "관절의 끝에 닿았습니다. 반대로 움직이거나 기본 자세를 눌러 보세요."
        : "더 움직이기 어렵습니다. 다른 방향으로 움직이거나 기본 자세를 눌러 보세요.",
    );
  } else if (lastMotionLimit) {
    setStatus("");
  }
  lastMotionLimit = Boolean(frame.motion_limit);
  if (frame.success) {
    clearKeys();
    setStatus("큐브 네 개를 모두 넣었습니다! 같은 배치로 다시 시작합니다.");
  } else if (frame.ended)
    setStatus(
      "실습 시간이 끝났습니다. 다시 시작을 누르면 계속할 수 있습니다.",
    );
}
async function connect() {
  if (
    socket &&
    [WebSocket.CONNECTING, WebSocket.OPEN].includes(socket.readyState)
  )
    return;
  $("start").disabled = true;
  $("start").textContent = "실험대를 여는 중…";
  $("connection").textContent = "연결 중";
  setStatus("실험대를 여는 중…");
  try {
    viewer ||= await createViewer();
  } catch (error) {
    setStatus(`3D 화면을 열 수 없습니다. ${error.message}`, true);
    $("connection").textContent = "준비";
    $("start").disabled = false;
    $("start").textContent = "실습 시작";
    return;
  }
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  socket = new WebSocket(`${protocol}//${location.host}/ws`);
  socket.onmessage = (event) => {
    const frame = JSON.parse(event.data);
    if (frame.error) {
      render(frame);
      return;
    }
    if (!connected) {
      connected = true;
      $("start-overlay").hidden = true;
      $("live-dot").classList.add("connected");
      $("connection").textContent = "실습 중";
      $("disconnect").hidden = false;
      setEnabled(true);
      $("viewport").focus();

      timer = setInterval(sendNext, 50);
      setStatus("");
    }
    render(frame);
  };
  socket.onerror = () =>
    setStatus(
      "연결이 끊겼습니다. 서버 상태를 확인한 뒤 다시 시작해 주세요.",
      true,
    );
  socket.onclose = () => {
    connected = false;
    clearKeys();
    clearInterval(timer);
    pending = null;
    setEnabled(false);
    $("start-overlay").hidden = false;
    $("start").disabled = false;
    $("start").innerHTML = "실습 시작 <span>→</span>";
    $("live-dot").classList.remove("connected");
    viewer?.pause();
    $("connection").textContent = "종료";
    $("disconnect").hidden = true;
    $("frame-rate").textContent = "— FPS";
  };
}
$("start").addEventListener("click", connect);
$("disconnect").addEventListener("click", () => {
  socket?.close();
  setStatus("실습을 종료했습니다. 다시 시작할 수 있습니다.");
});
$("reset").addEventListener("click", () => {
  clearKeys();
  pending = { command: "reset", seed: Number($("seed").value) || 0 };
  setStatus("같은 배치로 다시 시작합니다.");
});
$("shuffle").addEventListener("click", () => {
  clearKeys();
  pending = { command: "reset", seed: Math.floor(Math.random() * 1000000) };
  setStatus("새 배치로 바꿉니다.");
});
$("home").addEventListener("click", () => {
  clearKeys();
  pending = { command: "home" };
  setStatus("기본 자세로 돌아갑니다.");
});
$("gripper").addEventListener("click", () => {
  pending = { command: "gripper" };
});
$("viewport").addEventListener(
  "focus",
  () =>
    ($("keyboard-state").textContent =
      "키보드 조작 중 · Shift를 누르면 정밀 조작"),
);
$("viewport").addEventListener("blur", () => {
  clearKeys();
  $("keyboard-state").textContent = "키보드로 조작하려면 화면을 클릭하세요";
});
window.addEventListener("keydown", (event) => {
  if (!connected || document.activeElement !== $("viewport")) return;
  if (keymap[event.code] || event.code === "Space") {
    event.preventDefault();
    if (event.code === "Space") {
      if (!event.repeat) pending = { command: "gripper" };
    } else {
      pressed.add(event.code);
      highlight();
    }
  } else if (event.code.startsWith("Shift")) pressed.add(event.code);
});
window.addEventListener("keyup", (event) => {
  pressed.delete(event.code);
  highlight();
});
window.addEventListener("blur", clearKeys);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearKeys();
});
window.addEventListener("pagehide", () => socket?.close());
function highlight() {
  document.querySelectorAll("[data-axis]").forEach((button) => {
    const active = [...pressed].some(
      (code) =>
        keymap[code]?.[0] === Number(button.dataset.axis) &&
        keymap[code]?.[1] === Number(button.dataset.dir),
    );
    button.classList.toggle(
      "pressed",
      active ||
        [...pointerAxes.values()].some(
          (pair) =>
            pair[0] === Number(button.dataset.axis) &&
            pair[1] === Number(button.dataset.dir),
        ),
    );
  });
}
document.querySelectorAll("[data-axis]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    if (!connected) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointerAxes.set(event.pointerId, [
      Number(button.dataset.axis),
      Number(button.dataset.dir),
    ]);
    highlight();
  });
  const release = (event) => {
    pointerAxes.delete(event.pointerId);
    highlight();
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});
