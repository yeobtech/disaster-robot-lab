"use strict";
(() => {
  const $ = (id) => document.getElementById(id),
    all = (selector) => Array.from(document.querySelectorAll(selector));
  const radians = Lab.rad,
    cfg = {
      mode: 2,
      height: 0.5,
      range: 12,
      step: 2,
      fov: 270,
      hz: 5,
      noise: 0,
      channels: 7,
    };
  const cameraDefault = { yaw: 0.62, pitch: 0.57, zoom: 1.02 };
  const s = {
    cfg,
    robot: { ...Lab.start },
    camera: { ...cameraDefault },
    running: false,
    time: 0,
    travel: 0,
    collisions: 0,
    contact: false,
    geometry: true,
    rays: true,
    plot: "top",
    mode: "sensor",
    source: "latest",
    display: [],
    history: [],
    highlight: null,
    aim: 0,
    scan: null,
  };
  const missions = {
    low: false,
    lane: false,
    laneEntered: false,
    round: new Set(),
    map: false,
  };
  const held = new Set(),
    storeKey = "lidar-classroom-note-v1";
  let notes = { prediction: "", records: [], conclusion: "", strokes: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (saved && typeof saved === "object") {
      for (const k of ["prediction", "conclusion"])
        if (typeof saved[k] === "string") notes[k] = saved[k];
      if (Array.isArray(saved.records))
        notes.records = saved.records
          .filter((r) => r && typeof r.text === "string")
          .slice(-12);
      if (Array.isArray(saved.strokes))
        notes.strokes = saved.strokes.filter(Array.isArray).slice(-100);
    }
  } catch {}
  function save() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(notes));
      $("saveStatus").textContent = "저장됨";
    } catch {
      $("saveStatus").textContent = "내려받기로 보관하세요";
    }
  }
  let noticeTimer;
  function notice(msg) {
    $("notice").textContent = msg;
    $("notice").classList.add("show");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $("notice").classList.remove("show"), 2000);
  }
  const setPressed = (el, on) => el.setAttribute("aria-pressed", String(on));
  const fmt = (n) => n.toLocaleString("ko-KR"),
    cm = () => Math.round(cfg.height * 100);
  let frameId = 0,
    lastFrame = 0,
    scanClock = 0,
    dirty = true;
  function redraw() {
    dirty = true;
    if (!frameId) frameId = requestAnimationFrame(frame);
  }
  function refreshDisplay() {
    if (s.source === "latest") s.display = s.scan.points;
    else if (s.source === "history") s.display = s.history;
    else {
      s.display = Lab.thin(s.history, Number($("voxel").value));
      if (
        s.display.length >= 300 &&
        s.display.length <= 5000 &&
        new Set(s.history.map((p) => p.id).filter((id) => id !== "바닥"))
          .size >= 5 &&
        s.travel > 0.5
      )
        missions.map = true;
    }
    $("shown").textContent = fmt(s.display.length) + "개";
    redraw();
  }
  function measure(collect = true) {
    s.scan = Lab.scan(s.robot, cfg);
    if (collect) {
      s.history.push(...s.scan.points);
      if (s.history.length > 40000)
        s.history.splice(0, s.history.length - 40000);
      if (s.scan.ids.has("턱")) missions.low = true;
      for (const id of s.scan.ids)
        if (Lab.roundIds.has(id)) missions.round.add(id);
    }
    refreshDisplay();
    $("nearest").innerHTML = Number.isFinite(s.scan.min)
      ? s.scan.min.toFixed(2) + "<small>m</small>"
      : "—";
    $("count").innerHTML = fmt(s.scan.points.length) + "<small>개</small>";
    $("beamStats").textContent =
      "보낸 빛 " +
      fmt(s.scan.emitted) +
      "줄 · 돌아온 점 " +
      fmt(s.scan.points.length) +
      "개 · 미검출 " +
      fmt(s.scan.emitted - s.scan.points.length) +
      "줄";
    $("radarrange").textContent = cfg.range + " m";
    $("modeInfo").textContent =
      cfg.mode + "D · " + fmt(s.scan.emitted) + "줄 / 스캔";
    refreshMissions();
  }
  function clearKeys() {
    held.clear();
    all("[data-drive]").forEach((el) => el.classList.remove("pressed"));
    s.contact = false;
  }
  function running(on) {
    s.running = on;
    clearKeys();
    scanClock = 0;
    $("run").innerHTML = on
      ? "<span aria-hidden='true'>Ⅱ</span> 일시 정지"
      : "<span aria-hidden='true'>▶</span> 스캔 시작";
    $("status").textContent = on ? "스캔 중" : "일시 정지";
    $("status").classList.toggle("on", on);
    redraw();
  }
  function resetPose(pose) {
    running(false);
    s.robot = { ...pose };
    s.highlight = null;
    missions.laneEntered = false;
    measure(false);
  }
  $("run").onclick = () => {
    running(!s.running);
    if (s.running) measure();
  };
  $("reset").onclick = () => {
    resetPose(Lab.start);
    if (s.mode === "height") syncEvidence();
    notice("로봇을 처음 위치로 옮겼습니다.");
  };
  $("emergency").onclick = () => {
    running(false);
    notice("로봇과 스캔을 멈췄습니다.");
  };
  function updateClock() {
    const total = Math.floor(s.time);
    $("simtime").textContent = [Math.floor(total / 60), total % 60]
      .map((i) => String(i).padStart(2, "0"))
      .join(":");
  }
  function advance(dt) {
    const forward = Number(held.has("w")) - Number(held.has("s")),
      turn = Number(held.has("d")) - Number(held.has("a"));
    if (s.mode === "height") return;
    s.robot.yaw += turn * dt * 1.65;
    const dist = forward * dt * 1.9,
      x = s.robot.x + Math.sin(s.robot.yaw) * dist,
      z = s.robot.z + Math.cos(s.robot.yaw) * dist;
    const hit = !!dist && Lab.blocked(x, z);
    if (hit && !s.contact) {
      s.collisions++;
      missions.laneEntered = false;
      notice("물체에 닿았습니다. 후진해서 방향을 바꿔 보세요.");
    }
    s.contact = hit;
    if (dist && !hit) {
      const oldZ = s.robot.z;
      s.robot.x = x;
      s.robot.z = z;
      s.travel += Math.abs(dist);
      if (Math.abs(x - Lab.leftLane) < 0.3) {
        if (oldZ <= -1.85 && z > -1.85) missions.laneEntered = true;
        if (missions.laneEntered && oldZ < 1.55 && z >= 1.55) {
          missions.lane = true;
          missions.laneEntered = false;
          notice("좁은 통로 통과!");
        }
      }
      if (z < -1.85 || Math.abs(x - Lab.leftLane) > 0.52)
        missions.laneEntered = false;
    }
  }
  function frame(ts) {
    frameId = 0;
    const dt = lastFrame ? Math.min(0.08, (ts - lastFrame) / 1000) : 0;
    lastFrame = ts;
    if (s.running) {
      advance(dt);
      s.time += dt;
      scanClock += dt;
      updateClock();
      if (scanClock >= 1 / cfg.hz) {
        scanClock %= 1 / cfg.hz;
        measure();
      }
      if (held.size) dirty = true;
    }
    if (dirty) {
      dirty = false;
      Draw.warehouse($("world"), s);
      Draw.radar($("radar"), s);
      if (s.mode === "height") Draw.side($("side"), s);
    }
    if (s.running && !frameId) frameId = requestAnimationFrame(frame);
    if (!s.running) lastFrame = 0;
  }
  function startDrive(key) {
    if (s.mode === "height") {
      notice("높이 실험 중에는 로봇을 고정합니다. 주행 도전에서 운전하세요.");
      return;
    }
    if (!s.running) running(true);
    if (!held.has(key)) {
      held.add(key);
      advance(0.045);
      measure();
      all('[data-drive="' + key + '"]').forEach((el) =>
        el.classList.add("pressed"),
      );
    }
  }
  function stopDrive(key) {
    held.delete(key);
    all('[data-drive="' + key + '"]').forEach((el) =>
      el.classList.remove("pressed"),
    );
  }
  const keyboardKeys = {
    w: "w",
    a: "a",
    s: "s",
    d: "d",
    ArrowUp: "w",
    ArrowDown: "s",
    ArrowLeft: "a",
    ArrowRight: "d",
  };
  function boundKey(e) {
    return keyboardKeys[e.key] || keyboardKeys[e.key.toLowerCase()];
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      document.querySelector("dialog[open]") ||
      e.target.closest("input,textarea,select,summary")
    )
      return;
    if (e.code === "Space" && (s.running || !e.target.closest("button,a"))) {
      e.preventDefault();
      if (!e.repeat) $("emergency").click();
      return;
    }
    const k = boundKey(e);
    if (k) {
      e.preventDefault();
      if (!e.repeat) startDrive(k);
    }
  });
  document.addEventListener("keyup", (e) => {
    const k = boundKey(e);
    if (k) stopDrive(k);
  });
  all("[data-drive]").forEach((el) => {
    el.onpointerdown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      startDrive(el.dataset.drive);
    };
    el.onlostpointercapture = () => stopDrive(el.dataset.drive);
    el.onclick = (e) => {
      if (e.detail === 0) {
        startDrive(el.dataset.drive);
        stopDrive(el.dataset.drive);
      }
    };
  });
  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running(false);
  });
  function geometry(val) {
    s.geometry = val;
    setPressed($("viewWorld"), val);
    setPressed($("viewPoints"), !val);
    redraw();
  }
  $("viewWorld").onclick = () => geometry(true);
  $("viewPoints").onclick = () => geometry(false);
  const cameraZoom = (factor) => {
    s.camera.zoom = Lab.clamp(s.camera.zoom * factor, 0.6, 2.8);
    redraw();
  };
  $("zoomIn").onclick = () => cameraZoom(1.18);
  $("zoomOut").onclick = () => cameraZoom(1 / 1.18);
  $("cameraHome").onclick = () => {
    s.camera = { ...cameraDefault };
    redraw();
  };
  const world = $("world");
  let drag = null;
  world.onpointerdown = (e) => {
    world.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  world.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    s.camera.yaw += (e.clientX - drag.x) * 0.008;
    s.camera.pitch = Lab.clamp(
      s.camera.pitch + (e.clientY - drag.y) * 0.006,
      0.22,
      1.4,
    );
    drag.x = e.clientX;
    drag.y = e.clientY;
    redraw();
  };
  world.onlostpointercapture = () => (drag = null);
  world.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      cameraZoom(e.deltaY > 0 ? 0.93 : 1.075);
    },
    { passive: false },
  );
  function plot(type) {
    s.plot = type;
    setPressed($("topPlot"), type === "top");
    setPressed($("anglePlot"), type === "angle");
    $("radartitle").textContent =
      type === "top" ? "위에서 본 스캔" : "각도에 따른 거리";
    $("radaraxis").textContent =
      type === "angle"
        ? "가로 · 각도 / 세로 · m"
        : cfg.mode === 3
          ? "수평 채널 · 앞쪽 ↑"
          : "앞쪽 ↑";
    redraw();
  }
  $("topPlot").onclick = () => plot("top");
  $("anglePlot").onclick = () => plot("angle");
  const advanced = [
    ["fov", "좌우로 훑는 각도", 90, 360, 30, "°"],
    ["step", "빛과 빛 사이의 각도", 1, 5, 1, "°"],
    ["hz", "1초 동안 스캔하는 횟수", 1, 10, 1, "회"],
    ["noise", "거리 측정의 흔들림", 0, 10, 1, "cm"],
    ["channels", "3D로 찍는 높이 수", 3, 11, 2, "개"],
  ];
  const adv = $("advanced");
  for (const [k, label, min, max, step, unit] of advanced) {
    const line = document.createElement("div");
    line.className = "slide";
    line.innerHTML =
      '<label for="adv-' +
      k +
      '">' +
      label +
      '</label><output id="val-' +
      k +
      '"></output><input type="range" id="adv-' +
      k +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '">';
    adv.append(line);
    $("adv-" + k).oninput = (e) => {
      cfg[k] = Number(e.target.value);
      changeSettings();
    };
  }
  function sync() {
    $("heightControl").value = cm();
    $("heightVal").textContent = cm() + " cm";
    $("rangeControl").value = cfg.range;
    $("rangeVal").textContent = cfg.range + " m";
    for (const [key, , , , , unit] of advanced) {
      $("adv-" + key).value = cfg[key];
      $("val-" + key).textContent = cfg[key] + " " + unit;
    }
    $("adv-channels").disabled = cfg.mode !== 3;
    all("[data-mode]").forEach((b) =>
      setPressed(b, Number(b.dataset.mode) === cfg.mode),
    );
    all("[data-preset]").forEach((b) =>
      setPressed(
        b,
        (cfg.mode === 3 && cm() === 50
          ? "multi"
          : cfg.mode === 2 && cm() === 25
            ? "low"
            : cfg.mode === 2 && cm() === 50
              ? "high"
              : "") === b.dataset.preset,
      ),
    );
    plot(s.plot);
  }
  function changeSettings() {
    s.highlight = null;
    sync();
    measure();
    if (s.mode === "height") syncEvidence();
  }
  $("heightControl").oninput = (e) => {
    cfg.height = Number(e.target.value) / 100;
    changeSettings();
  };
  $("rangeControl").oninput = (e) => {
    cfg.range = Number(e.target.value);
    changeSettings();
  };
  all("[data-mode]").forEach(
    (el) =>
      (el.onclick = () => {
        cfg.mode = Number(el.dataset.mode);
        changeSettings();
      }),
  );
  $("rays").onchange = (e) => {
    s.rays = e.target.checked;
    redraw();
  };
  $("source").onchange = (e) => {
    s.source = e.target.value;
    $("voxelRow").hidden = s.source !== "filtered";
    refreshDisplay();
    refreshMissions();
  };
  $("voxel").onchange = () => {
    refreshDisplay();
    refreshMissions();
  };
  $("clearCloud").onclick = () => {
    s.history = [];
    refreshDisplay();
    notice(
      s.running
        ? "모은 점을 비웠습니다. 다음 스캔부터 다시 모읍니다."
        : "모은 점을 비웠습니다.",
    );
  };
  const missionData = [
    [
      "low",
      "낮은 턱 발견",
      "센서 높이를 바꾸거나 3D로 전환해 35 cm 턱에서 돌아온 점을 찾으세요.",
      "턱 실험 열기",
    ],
    [
      "lane",
      "좁은 통로 통과",
      "폭 1 m 통로를 벽에 닿지 않고 반대편 끝까지 주행하세요. 로봇의 폭은 60 cm예요.",
      "입구로 이동",
    ],
    [
      "round",
      "둥근 물체 수집",
      "창고를 돌며 드럼통과 기둥 6개에서 각각 점을 받아 보세요.",
      "측정점 보기",
    ],
    [
      "map",
      "점 지도 간추리기",
      "50 cm 넘게 주행해 물체 종류·표식 5개 이상에서 점을 모으고, 간추린 점을 300~5,000개로 맞추세요.",
      "점 설정 열기",
    ],
  ];
  function missionDone(key) {
    return key === "round"
      ? missions.round.size === Lab.roundIds.size
      : missions[key];
  }
  const missionList = $("missionList");
  missionData.forEach(([key, title, desc, action]) => {
    const row = document.createElement("div");
    row.className = "mission";
    row.innerHTML =
      "<div><b>" +
      title +
      "</b><p>" +
      desc +
      '</p><small id="prog-' +
      key +
      '"></small></div><button class="smallbtn">' +
      action +
      "</button>";
    missionList.append(row);
    row.querySelector("button").onclick = () => {
      if (key === "low") activate("height", true);
      if (key === "lane") {
        resetPose({ x: Lab.leftLane, z: -2.65, yaw: 0 });
        geometry(true);
        focusWorld();
        notice("통로를 향해 섰습니다. W 또는 ▲로 전진하세요.");
      }
      if (key === "round") {
        geometry(false);
        focusWorld();
        notice("스캔하며 드럼통과 기둥 주변을 살펴보세요.");
      }
      if (key === "map") {
        activate("sensor", true);
        $("source").value = "filtered";
        $("source").dispatchEvent(new Event("change"));
        $("source").focus();
      }
    };
  });
  function refreshMissions() {
    for (const [key] of missionData) {
      $("prog-" + key).textContent = missionDone(key)
        ? "✓ 완료"
        : key === "round"
          ? missions.round.size + " / " + Lab.roundIds.size + "개 발견"
          : key === "lane" && missions.laneEntered
            ? "통로 안 · 계속 전진"
            : "진행 전";
    }
    $("passed").textContent =
      missionData.filter(([k]) => missionDone(k)).length + " / 4 완료";
    $("telemetry").textContent =
      "주행 거리 " +
      s.travel.toFixed(2) +
      " m　·　충돌 " +
      s.collisions +
      "회　·　위치 (" +
      s.robot.x.toFixed(2) +
      ", " +
      s.robot.z.toFixed(2) +
      ") m";
  }
  function focusWorld() {
    world.scrollIntoView({ block: "center" });
    world.focus({ preventScroll: true });
  }
  function fixture() {
    Object.assign(cfg, {
      mode: 2,
      height: 0.5,
      range: 12,
      noise: 0,
      channels: 7,
    });
    s.aim = 0;
    $("aim").value = 0;
    $("aimVal").textContent = "정면 0°";
    s.source = "latest";
    $("source").value = "latest";
    $("voxelRow").hidden = true;
    s.rays = true;
    $("rays").checked = true;
    resetPose(Lab.start);
    geometry(true);
    changeSettings();
  }
  function activate(id, scroll = false) {
    const changed = s.mode !== id;
    clearKeys();
    s.mode = id;
    all(".toolsection").forEach((el) => (el.hidden = el.id !== id));
    all("[data-tab]").forEach((el) => {
      const on = el.dataset.tab === id;
      el.classList.toggle("selected", on);
      setPressed(el, on);
    });
    if (id === "height" && changed) fixture();
    else if (changed) s.highlight = null;
    if (scroll)
      document.querySelector(".sections").scrollIntoView({ block: "start" });
    redraw();
  }
  all("[data-tab]").forEach(
    (el) => (el.onclick = () => activate(el.dataset.tab)),
  );
  $("fixture").onclick = () => {
    fixture();
    notice("같은 출발 조건으로 돌아갔습니다.");
  };
  all("[data-preset]").forEach(
    (el) =>
      (el.onclick = () => {
        const key = el.dataset.preset;
        cfg.mode = key === "multi" ? 3 : 2;
        cfg.height = key === "low" ? 0.25 : 0.5;
        changeSettings();
      }),
  );
  $("aim").oninput = (e) => {
    s.aim = Number(e.target.value);
    $("aimVal").textContent =
      s.aim === 0
        ? "정면 0°"
        : (s.aim < 0 ? "왼쪽 " : "오른쪽 ") + Math.abs(s.aim) + "°";
    s.highlight = null;
    syncEvidence();
    redraw();
  };
  function syncEvidence() {
    const h = s.highlight;
    $("record").disabled = !h;
    $("evidence").textContent = !h
      ? "빛 한 줄을 쏘면 도착한 위치가 표시됩니다."
      : h.hit
        ? "센서 " +
          cm() +
          " cm · " +
          h.angleText +
          " · " +
          h.hit.id +
          "에 점이 찍혔어요 (" +
          h.hit.r.toFixed(2) +
          " m). 이 가상 거리를 펄스식 라이다로 잰다면 빛의 왕복 시간은 약 " +
          ((2 * h.hit.r) / 0.299792458).toFixed(1) +
          " ns예요. (1 ns는 10억분의 1초)"
        : "센서 " +
          cm() +
          " cm · " +
          h.angleText +
          " · 설정한 거리 안에서 돌아온 점이 없어요.";
  }
  $("pulse").onclick = () => {
    const angle = radians(s.aim),
      pitch =
        cfg.mode === 3
          ? radians(
              -15 +
                (30 * (Math.floor(cfg.channels / 2) - 1)) / (cfg.channels - 1),
            )
          : 0;
    const yaw = s.robot.yaw + angle;
    s.highlight = {
      hit: Lab.trace(s.robot, cfg.height, angle, pitch, cfg.range),
      pitch,
      dir: [
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      ],
      angleText: pitch
        ? "아래 " + Math.abs((pitch * 180) / Math.PI).toFixed(1) + "°"
        : "수평",
    };
    measure();
    syncEvidence();
    redraw();
  };
  $("record").onclick = () => {
    if (!s.highlight) return;
    Draw.side($("side"), s);
    const text =
      cfg.mode +
      "D · " +
      $("aimVal").textContent +
      " · " +
      $("evidence").textContent;
    notes.records.push({ text, picture: $("side").toDataURL("image/png") });
    if (notes.records.length > 12) notes.records.shift();
    save();
    notice("옆모습과 측정 결과를 탐구 노트에 담았습니다.");
  };
  $("prediction").value = notes.prediction;
  $("prediction").onchange = (e) => {
    notes.prediction = e.target.value;
    save();
  };
  const steps = [
    [
      "0–5분",
      "사람이 본 창고, 로봇이 본 창고",
      "앞에 무엇이 있는지 예상하고 ‘측정점만’으로 바꿔 보세요.",
      "두 화면 비교",
      "world",
    ],
    [
      "5–12분",
      "빛 한 줄로 벽 찾기",
      "턱 실험에서 빛을 한 줄 쏘고 방향을 돌려 보세요. 돌아온 점이 어디로 옮겨 가나요?",
      "빛 한 줄 실험",
      "height",
    ],
    [
      "12–25분",
      "35 cm 턱의 비밀",
      "예상한 뒤 2D 센서의 높이만 50 cm에서 25 cm로 바꾸세요. 두 결과를 각각 기록하세요.",
      "높이 비교",
      "height",
    ],
    [
      "25–38분",
      "여러 높이로 보고 운전하기",
      "3D · 50 cm를 시험한 뒤 짝과 운전·관찰 역할을 바꾸며 좁은 통로에 도전하세요.",
      "주행 도전",
      "missions",
    ],
    [
      "38–45분",
      "그림과 한 문장으로 설명하기",
      "탐구 노트에 빛의 길을 그리고 두 높이에서 점이 달라진 까닭을 적으세요.",
      "탐구 노트",
      "notes",
    ],
  ];
  steps.forEach(([time, title, desc, label, dest]) => {
    const row = document.createElement("div");
    row.className = "step";
    row.innerHTML =
      "<div><time>" +
      time +
      "</time><br><b>" +
      title +
      "</b><p>" +
      desc +
      "</p></div><button class='smallbtn'>" +
      label +
      "</button>";
    $("steps").append(row);
    row.querySelector("button").onclick = () => {
      $("guide").close();
      if (dest === "notes") openNotes();
      else if (dest === "world") {
        geometry(true);
        focusWorld();
      } else activate(dest, true);
    };
  });
  const guideFoot = document.createElement("p");
  guideFoot.textContent =
    "모든 거리는 가상 창고에서 계산합니다. 앞쪽 벽 두 면은 안을 볼 수 있도록 숨겼고, 센서는 네 벽을 모두 감지합니다. 3D 거리 그래프는 수평 채널을 보여 줍니다.";
  guideFoot.className = "explain";
  $("steps").append(guideFoot);
  function openDialog(id) {
    running(false);
    $(id).showModal();
  }
  $("openGuide").onclick = () => openDialog("guide");
  all("dialog .close").forEach(
    (b) => (b.onclick = () => b.closest("dialog").close()),
  );
  all("dialog").forEach(
    (d) =>
      (d.onclick = (e) => {
        if (e.target === d) {
          const r = d.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            d.close();
        }
      }),
  );
  function safePicture(r) {
    return (
      typeof r.picture === "string" &&
      /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(r.picture)
    );
  }
  function openNotes() {
    $("notePredict").textContent =
      notes.prediction || "턱 높이 실험에서 내 예상을 선택하세요.";
    $("records").replaceChildren();
    if (!notes.records.length) {
      const li = document.createElement("li");
      li.textContent =
        "턱 높이 실험에서 관찰 기록을 누르면 그림이 여기에 담깁니다.";
      $("records").append(li);
    }
    for (const record of notes.records) {
      const li = document.createElement("li");
      li.textContent = record.text;
      if (safePicture(record)) {
        const img = new Image();
        img.src = record.picture;
        img.alt = "기록한 빛의 경로";
        li.append(img);
      }
      $("records").append(li);
    }
    $("conclusion").value = notes.conclusion;
    openDialog("notes");
    drawSketch();
  }
  $("openNotes").onclick = openNotes;
  $("conclusion").oninput = (e) => {
    notes.conclusion = e.target.value;
    save();
  };
  const sketch = $("sketch"),
    ink = sketch.getContext("2d");
  let stroke = null;
  function drawSketch() {
    const W = sketch.width,
      H = sketch.height;
    ink.clearRect(0, 0, W, H);
    ink.fillStyle = "#f3f7fa";
    ink.fillRect(0, 0, W, H);
    ink.fillStyle = "#a4b7bd";
    ink.fillRect(18, 99, W - 34, 3);
    ink.fillStyle = "#66828c";
    ink.fillRect(44, 64, 6, 35);
    ink.fillStyle = "#157d78";
    ink.fillRect(35, 59, 24, 7);
    ink.fillStyle = "#e6a351";
    ink.fillRect(W * 0.43, 75, 18, 24);
    ink.fillStyle = "#889ba8";
    ink.fillRect(W - 37, 22, 9, 77);
    ink.fillStyle = "#43556b";
    ink.font = "13px system-ui";
    ink.fillText("센서 50 cm", 16, 122);
    ink.fillText("턱 35 cm", W * 0.43 - 10, 122);
    ink.fillText("벽", W - 42, 122);
    ink.strokeStyle = "#205bd0";
    ink.lineWidth = 3;
    ink.lineCap = "round";
    for (const pts of notes.strokes) {
      if (!pts.length) continue;
      ink.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i];
        if (!i) ink.moveTo(x * W, y * H);
        else ink.lineTo(x * W, y * H);
      }
      ink.stroke();
    }
  }
  function coords(e) {
    const r = sketch.getBoundingClientRect();
    return [
      Lab.clamp((e.clientX - r.left) / r.width, 0, 1),
      Lab.clamp((e.clientY - r.top) / r.height, 0, 1),
    ];
  }
  sketch.onpointerdown = (e) => {
    if (stroke) return;
    sketch.setPointerCapture(e.pointerId);
    stroke = [coords(e)];
    notes.strokes.push(stroke);
    if (notes.strokes.length > 100) notes.strokes.shift();
  };
  sketch.onpointermove = (e) => {
    if (stroke && sketch.hasPointerCapture(e.pointerId)) {
      stroke.push(coords(e));
      drawSketch();
    }
  };
  sketch.onlostpointercapture = () => {
    stroke = null;
    save();
  };
  $("eraseSketch").onclick = () => {
    notes.strokes = [];
    drawSketch();
    save();
  };
  $("downloadNote").onclick = () => {
    const escape = (str) =>
      String(str).replace(
        /[&<>"']/g,
        (ch) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[ch],
      );
    drawSketch();
    const html =
      '<!doctype html><html lang="ko"><meta charset="utf-8"><title>라이다 탐구 노트</title><style>body{max-width:720px;margin:24px auto;padding:12px;font:16px/1.7 system-ui;color:#18334a}img{display:block;max-width:100%;height:auto}p{white-space:pre-wrap}</style><h1>라이다 탐구 노트</h1><p>브라우저 가상 창고 실험</p><h2>내 예상</h2><p>' +
      escape(notes.prediction || "기록 없음") +
      "</p><h2>관찰 기록</h2><ol>" +
      notes.records
        .map(
          (r) =>
            "<li>" +
            escape(r.text) +
            (safePicture(r)
              ? '<img alt="측정 당시 빛의 경로" src="' + r.picture + '">'
              : "") +
            "</li>",
        )
        .join("") +
      '</ol><h2>내가 그린 빛의 길</h2><img alt="빛의 경로 그림" src="' +
      sketch.toDataURL() +
      '"><h2>내 설명</h2><p>' +
      escape(notes.conclusion) +
      "</p></html>";
    const url = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = "라이다-탐구-노트.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  };
  activate("sensor");
  sync();
  measure(false);
  updateClock();
  new ResizeObserver(redraw).observe(document.querySelector(".labgrid"));
  window.addEventListener("resize", redraw);
})();
