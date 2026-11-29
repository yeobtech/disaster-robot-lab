const parts = {
  arm: {
    name: "로봇팔",
    line: "회전축을 중심으로 팔의 자세가 바뀝니다. 관절 하나를 움직였을 때 손끝이 어디로 가는지 살펴보세요.",
    topics: ["joint"],
  },
  grip: {
    name: "집게",
    line: "팔 끝의 두 손가락이 물체에 닿습니다. 물체를 누르는 방향과 미끄러짐을 막는 방향을 찾아보세요.",
    topics: ["grip", "lerobot", "act"],
  },
  drive: {
    name: "바퀴와 차체",
    line: "원형 차체 아래에서 네 바퀴가 회전합니다. 바퀴에 보낸 명령과 실제로 이동한 거리를 비교해 보세요.",
    topics: ["pwm", "odo", "coordinates"],
  },
  lidar: {
    name: "거리 센서",
    line: "한 방향씩 잰 거리를 모으면 주변 물체의 윤곽이 보입니다. 이 점들을 여러 위치에서 모으면 지도를 만드는 자료가 됩니다.",
    topics: ["lidar", "ros", "slam"],
  },
  esp: {
    name: "ESP32-S3",
    line: "우리 팀은 Keyestudio KS5034를 사용합니다. 조종 명령을 읽고 구동기에 출력을 보냅니다. 명령이 끊겼을 때 멈춰야 하는 이유를 알아보세요.",
    topics: ["esp", "uart", "timeout"],
  },
  pi: {
    name: "Raspberry Pi 5",
    line: "영상과 거리값을 모아 프로그램으로 처리합니다. 화면에는 측정값과 받은 시각을 함께 표시할 수 있어요.",
    topics: ["pi", "ros"],
  },
  hat: {
    name: "AI HAT+ 2",
    line: "Pi에 연결해 영상 속 사람 후보를 찾는 계산을 맡깁니다. 후보가 실제 사람인지는 관찰 결과와 비교해요.",
    topics: ["hat", "detect"],
  },
};
const explorerState = { part: "arm", spread: 0, yaw: 0.69, pitch: 0.45 };
let libraryReady, currentExplorer;
function explorePanel() {
  const p = parts[explorerState.part];
  return `<h3>${p.name}</h3><p>${p.line}</p><div class="part-lessons">${explorerState.part === "esp" ? link("learn/controller","KS5034 보드 자세히 보기") : ""}${p.topics.map((k) => button(`data-open-lesson="${k}"`, topics[k][0] + " 원리 보기", "secondary small", "book")).join("")}</div>`;
}
function explorerMarkup() {
  return `<section class="robot-explorer" aria-labelledby="explorer-title"><div class="explorer-heading"><div><h2 id="explorer-title">탐사 로봇 분해해 보기</h2><p>부품을 선택하고, 로봇에서 하는 일을 살펴보세요.</p></div></div>
 <div class="explorer-body"><div class="explorer-visual"><div class="robot-scene" aria-label="4륜 탐사 로봇 3D 학습 모형"><img src="assets/arm-rover.webp" alt="4륜 차체 위에 로봇팔과 집게가 있는 모습"></div>
 <div class="explorer-tools"><label>분해 정도 <input type="range" data-spread min="0" max="100" step="5" value="${explorerState.spread}" aria-label="모형 분해 정도"></label><button type="button" data-turn="left" aria-label="모형 왼쪽으로 돌리기">↶</button><button type="button" data-turn="right" aria-label="모형 오른쪽으로 돌리기">↷</button><button type="button" data-model-reset>처음 모습</button></div></div>
 <div class="explorer-info"><div class="part-picker" role="group" aria-label="모형에서 살펴볼 부품">${Object.entries(
   parts,
 )
   .map(
     ([k, p]) =>
       `<button type="button" data-part="${k}" aria-pressed="${k === explorerState.part}">${p.name}</button>`,
   )
   .join(
     "",
   )}</div><div class="part-copy" aria-live="polite">${explorePanel()}</div></div></div>
 <p class="model-note">부품 위치와 크기는 원리 설명용입니다. 그림을 끌어 돌리거나 회전 버튼을 사용하세요.</p></section>`;
}
function loadThree() {
  if (window.LabThree) return Promise.resolve(window.LabThree);
  if (!libraryReady)
    libraryReady = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = "assets/lab-three.js";
      tag.onload = () => resolve(window.LabThree);
      tag.onerror = () => {
        libraryReady = null;
        tag.remove();
        reject(Error("3D library unavailable"));
      };
      document.head.append(tag);
    });
  return libraryReady;
}
function buildRobot(T) {
  const root = new T.Group(),
    chunks = [],
    pickables = [],
    materials = [];
  const palette = {
    silver: 0xc3d2d0,
    edge: 0x667876,
    dark: 0x253c3e,
    black: 0x273837,
    rubber: 0xe8e4cc,
    blue: 0x547f9b,
    board: 0x348c76,
    copper: 0xc38d54,
  };
  function group(key, offset) {
    const g = new T.Group();
    root.add(g);
    chunks.push({ g, offset });
    g.userData.part = key;
    return g;
  }
  function mesh(g, geometry, c, x, y, z) {
    const mat = new T.MeshLambertMaterial({ color: c, flatShading: true });
    const obj = new T.Mesh(geometry, mat);
    obj.position.set(x, y, z);
    g.add(obj);
    obj.userData.part = g.userData.part;
    pickables.push(obj);
    materials.push({ mat, base: new T.Color(c), key: g.userData.part });
    return obj;
  }
  function block(g, x, y, z, w, h, d, c) {
    return mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z);
  }
  function drum(g, x, y, z, r, h, c, segments = 20) {
    return mesh(g, new T.CylinderGeometry(r, r, h, segments), c, x, y, z);
  }
  function rod(g, a, b, r, c) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      v = q.clone().sub(p);
    const obj = drum(
      g,
      (p.x + q.x) / 2,
      (p.y + q.y) / 2,
      (p.z + q.z) / 2,
      r,
      v.length(),
      c,
      8,
    );
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    return obj;
  }
  function wheel(g, x, z) {
    const y = 0.53,
      side = Math.sign(x);
    drum(g, x, y, z, 0.49, 0.23, palette.black).rotation.z = Math.PI / 2;
    drum(g, x + side * 0.13, y, z, 0.31, 0.06, palette.edge).rotation.z =
      Math.PI / 2;
    drum(g, x + side * 0.17, y, z, 0.15, 0.065, palette.dark).rotation.z =
      Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        cy = y + 0.46 * Math.cos(a),
        cz = z + 0.46 * Math.sin(a);
      const dy = -0.122 * Math.sin(a),
        dz = 0.122 * Math.cos(a);
      rod(
        g,
        [x - 0.062, cy - dy, cz - dz],
        [x + 0.062, cy + dy, cz + dz],
        0.095,
        palette.rubber,
      );
    }
  }
  const base = group("drive", [0, -0.22, 0]);
  drum(base, 0, 0.39, 0, 1.41, 0.11, palette.edge, 40);
  block(base, 0, 0.6, 0, 1.4, 0.31, 0.8, palette.blue);
  for (const x of [-1.21, 1.21])
    for (const z of [-0.76, 0.76])
      wheel(
        group("drive", [Math.sign(x) * 0.37, -0.22, Math.sign(z) * 0.1]),
        x,
        z,
      );
  const deck = group("drive", [0, 0.22, 0]);
  drum(deck, 0, 1.03, 0, 1.44, 0.105, palette.silver, 40);
  for (const x of [-0.8, 0.8])
    for (const z of [-0.72, 0.72]) {
      drum(base, x, 0.71, z, 0.047, 0.55, palette.dark, 8);
      drum(deck, x, 1.1, z, 0.056, 0.035, palette.edge, 8);
    }
  const arm = group("arm", [0, 1.06, -0.3]);
  drum(arm, 0, 1.16, -0.26, 0.43, 0.17, palette.edge);
  drum(arm, 0, 1.32, -0.26, 0.31, 0.19, palette.dark);
  const points = [
    [0, 1.47, -0.26],
    [0, 2.39, -0.8],
    [0, 2.28, 0.46],
    [0, 1.96, 1.14],
  ];
  for (let i = 0; i < points.length - 1; i++)
    for (const x of [-0.123, 0.123]) {
      const a = [...points[i]],
        b = [...points[i + 1]];
      a[0] = b[0] = x;
      rod(arm, a, b, i === 0 ? 0.098 : 0.081, palette.silver);
    }
  for (const [, y, z] of points) {
    drum(arm, 0, y, z, 0.168, 0.36, palette.dark, 16).rotation.z = Math.PI / 2;
    drum(arm, 0.195, y, z, 0.102, 0.042, palette.copper, 12).rotation.z =
      Math.PI / 2;
  }
  const claw = group("grip", [0.06, 1.1, 0.54]);
  block(claw, 0, 1.94, 1.27, 0.43, 0.15, 0.24, palette.edge);
  for (const sign of [-1, 1]) {
    rod(
      claw,
      [sign * 0.16, 1.94, 1.32],
      [sign * 0.26, 1.86, 1.56],
      0.05,
      palette.silver,
    );
    rod(
      claw,
      [sign * 0.26, 1.86, 1.56],
      [sign * 0.18, 1.7, 1.72],
      0.046,
      palette.dark,
    );
  }
  function pcb(key, x, y, z, w, d, offset) {
    const g = group(key, offset);
    block(g, x, y, z, w, 0.05, d, palette.board);
    block(g, x, y + 0.05, z, w * 0.37, 0.085, d * 0.41, palette.dark);
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++)
        block(
          g,
          x + side * w * 0.39,
          y + 0.04,
          z + d * (j - 1.5) * 0.2,
          0.044,
          0.05,
          0.045,
          palette.copper,
        );
    block(g, x, y + 0.05, z + d * 0.48, w * 0.27, 0.095, 0.1, palette.silver);
    return g;
  }
  pcb("esp", -0.78, 1.15, 0.39, 0.42, 0.65, [-0.65, 0.8, 0.43]);
  pcb("pi", 0.7, 1.15, -0.17, 0.58, 0.85, [0.76, 0.6, -0.42]);
  pcb("hat", 0.7, 1.29, -0.17, 0.57, 0.67, [0.8, 1.35, -0.6]);
  const sensor = group("lidar", [-0.95, 1.02, -0.95]);
  drum(sensor, -0.69, 1.2, -0.7, 0.26, 0.14, palette.dark);
  drum(sensor, -0.69, 1.31, -0.7, 0.24, 0.07, palette.copper);
  drum(sensor, -0.69, 1.39, -0.7, 0.26, 0.09, palette.edge);
  return { root, chunks, materials, pickables };
}
async function mountExplorer() {
  const region = document.querySelector(".robot-explorer");
  if (!region) return;
  const holder = region.querySelector(".robot-scene");
  try {
    const T = await loadThree();
    if (!region.isConnected) return;
    const renderer = new T.SVGRenderer();
    renderer.setSize(660, 350);
    renderer.setClearColor(new T.Color("#153638"));
    renderer.setQuality("high");
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-3.2, 3.2, 1.7, -1.7, 0.1, 70);
    const robot = buildRobot(T);
    scene.add(robot.root);
    scene.add(new T.AmbientLight(0xffffff, 0.65));
    const sun = new T.DirectionalLight(0xfff2db, 0.85);
    sun.position.set(3, 7, 5);
    scene.add(sun);
    const fill = new T.DirectionalLight(0x9edbd7, 0.25);
    fill.position.set(-4, 3, -2);
    scene.add(fill);
    const svg = renderer.domElement;
    svg.setAttribute("role", "img");
    svg.setAttribute(
      "aria-label",
      "돌려 볼 수 있는 4륜 로봇과 상단 관절팔 모형",
    );
    holder.replaceChildren(svg);
    function draw() {
      const { spread, part, yaw, pitch } = explorerState,
        t = spread / 100;
      for (const { g, offset } of robot.chunks)
        g.position.set(...offset.map((v) => v * t));
      const accent = new T.Color("#ffa84a");
      for (const { mat, base, key } of robot.materials)
        mat.color.copy(base).lerp(accent, key === part ? 0.7 : 0);
      const target = new T.Vector3(0, 1.28 + 0.42 * t, 0.05);
      camera.position.set(
        8 * Math.sin(yaw) * Math.cos(pitch),
        8 * Math.sin(pitch) + target.y,
        8 * Math.cos(yaw) * Math.cos(pitch),
      );
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
      robot.root.updateMatrixWorld(true);
      // Fit every component in camera space, including the arm when the layers separate.
      const bounds = new T.Box3(),
        partBounds = new T.Box3(),
        point = new T.Vector3();
      for (const obj of robot.pickables) {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        const { min, max } = obj.geometry.boundingBox;
        for (const x of [min.x, max.x])
          for (const y of [min.y, max.y])
            for (const z of [min.z, max.z]) {
              point
                .set(x, y, z)
                .applyMatrix4(obj.matrixWorld)
                .applyMatrix4(camera.matrixWorldInverse);
              bounds.expandByPoint(point);
              if (obj.userData.part === part) partBounds.expandByPoint(point);
            }
      }
      const center = bounds.getCenter(new T.Vector3()),
        size = bounds.getSize(new T.Vector3());
      const half = Math.max(size.y / 2, (size.x * 350) / 660 / 2) * 1.19;
      camera.left = center.x - (half * 660) / 350;
      camera.right = center.x + (half * 660) / 350;
      camera.top = center.y + half;
      camera.bottom = center.y - half;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const focus = partBounds
        .getCenter(new T.Vector3())
        .applyMatrix4(camera.projectionMatrix);
      const px = focus.x * 330,
        py = -focus.y * 175;
      const lx = px >= 0 ? 234 : -234,
        ly = Math.max(-140, Math.min(125, py - 36));
      // Use SVG screen coordinates for a readable label at every rotation and size.
      const ns = "http://www.w3.org/2000/svg";
      function annotation(tag, attrs) {
        const el = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        return el;
      }
      const callout = annotation("g", {
        "pointer-events": "none",
        "aria-hidden": "true",
      });
      callout.append(
        annotation("path", {
          d: `M${px} ${py} L${lx} ${ly}`,
          stroke: "#efad66",
          "stroke-width": 1.6,
          fill: "none",
        }),
        annotation("circle", {
          cx: px,
          cy: py,
          r: 3.5,
          fill: "#ffc586",
          stroke: "#443a2a",
        }),
        annotation("rect", {
          x: lx - 63,
          y: ly - 13,
          width: 126,
          height: 26,
          rx: 6,
          fill: "#173c3d",
          stroke: "#73938b",
        }),
      );
      const title = annotation("text", {
        x: lx,
        y: ly + 5,
        "text-anchor": "middle",
        "font-size": 15,
        "font-family": "system-ui,sans-serif",
        fill: "#ffdaa9",
      });
      title.textContent = parts[part].name;
      callout.append(title);
      svg.append(callout);
    }
    const ray = new T.Raycaster();
    let drag = null;
    svg.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = {
        x: e.clientX,
        y: e.clientY,
        yaw: explorerState.yaw,
        pitch: explorerState.pitch,
        moved: false,
      };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag || !e.isPrimary) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      explorerState.yaw = drag.yaw - dx * 0.012;
      explorerState.pitch = Math.max(
        0.05,
        Math.min(1.15, drag.pitch + dy * 0.009),
      );
      draw();
    });
    svg.addEventListener("pointercancel", () => (drag = null));
    svg.addEventListener("pointerup", (e) => {
      if (!drag) return;
      const tap = !drag.moved;
      drag = null;
      if (!tap) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      ray.setFromCamera(new T.Vector2(loc.x / 330, -loc.y / 175), camera);
      const hit = ray.intersectObjects(robot.pickables, false)[0];
      if (hit) selectPart(region, hit.object.userData.part);
    });
    currentExplorer = { region, draw };
    draw();
  } catch {
    if (!region.isConnected) return;
    region.querySelector(".explorer-tools").hidden = true;
    region.querySelector(".model-note").textContent =
      "부품 이름을 선택해 역할과 원리 그림을 살펴보세요.";
  }
}
function redrawModel(region) {
  if (currentExplorer?.region === region) currentExplorer.draw();
}
function selectPart(region, key) {
  if (!Object.hasOwn(parts, key)) return;
  explorerState.part = key;
  region
    .querySelectorAll("[data-part]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.part === key)),
    );
  region.querySelector(".part-copy").innerHTML = explorePanel();
  redrawModel(region);
}
document.addEventListener("input", (e) => {
  if (e.target.matches("[data-spread]")) {
    explorerState.spread = Number(e.target.value);
    redrawModel(e.target.closest(".robot-explorer"));
  }
});
document.addEventListener("click", (e) => {
  const region = e.target.closest(".robot-explorer");
  if (!region) return;
  const b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-part")) selectPart(region, b.dataset.part);
  if (b.hasAttribute("data-turn")) {
    explorerState.yaw += ((b.dataset.turn === "left" ? -1 : 1) * Math.PI) / 6;
    redrawModel(region);
  }
  if (b.hasAttribute("data-model-reset")) {
    Object.assign(explorerState, {
      part: "arm",
      spread: 0,
      yaw: 0.69,
      pitch: 0.45,
    });
    region.querySelector("[data-spread]").value = 0;
    selectPart(region, "arm");
  }
});
