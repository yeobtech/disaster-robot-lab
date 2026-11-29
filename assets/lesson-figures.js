/* Original textbook diagrams. All dimensions below are drawing coordinates. */
const lessonInk = {
  paper: "#f3faf6",
  mint: "#71d8ae",
  blue: "#7dc7da",
  gold: "#ffc47d",
  dim: "#74918f",
  dark: "#142f31",
};
const { paper, mint, blue, gold, dim, dark } = lessonInk;
const line = (x, y, u, v, color = dim, width = 3, dash = "") =>
  `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linecap="round"/>`;
const pathD = (d, color = blue, width = 3, fill = "none", dash = "") =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="${fill}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
const rectD = (x, y, w, h, color, r = 5, edge = "none") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" stroke="${edge}" stroke-width="2"/>`;
const dot = (x, y, r, fill, edge = "none") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="2"/>`;
const labelD = (x, y, t, color = paper, size = 16) =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" font-family="system-ui,sans-serif" font-weight="650">${t}</text>`;
function arrowD(x, y, u, v, color = gold) {
  const a = Math.atan2(v - y, u - x),
    l = 8;
  return (
    line(x, y, u, v, color) +
    pathD(
      `M${u - l * Math.cos(a - 0.55)} ${v - l * Math.sin(a - 0.55)}L${u} ${v}L${u - l * Math.cos(a + 0.55)} ${v - l * Math.sin(a + 0.55)}`,
      color,
    )
  );
}
function chipD(x, y, w, name, color = mint) {
  let pins = "";
  for (let a = 9; a < w - 3; a += 12)
    pins +=
      line(x + a, y - 5, x + a, y, color, 2) +
      line(x + a, y + 40, x + a, y + 45, color, 2);
  return (
    pins +
    rectD(x, y, w, 40, "#234b49", 6, color) +
    labelD(x + w / 2, y + 26, name, paper, 15)
  );
}
const namedBox = (x, y, w, name, color) =>
  rectD(x, y, w, 35, "#1b393a", 7, color) +
  labelD(x + w / 2, y + 23, name, color, 15);
const wheelD = (x, y, r, rot) =>
  dot(x, y, r, dark, blue) +
  dot(x, y, r * 0.65, "#345759", dim) +
  line(
    x,
    y,
    x + r * 0.78 * Math.cos(rot),
    y + r * 0.78 * Math.sin(rot),
    gold,
    4,
  ) +
  dot(x, y, 3, paper);
function jointFigure(s) {
  const radius = 83;
  const tip = degrees => {
    const radians = degrees * Math.PI / 180;
    return [132 + radius * Math.cos(radians), 82 - radius * Math.sin(radians)];
  };
  const start = tip(0), target = tip(35), end = tip([0, 35, 28][s]);
  return rectD(44, 123, 100, 9, "#799c96") +
    line(94, 120, 132, 82, mint, 15) +
    line(132, 82, ...start, dim, 2, "4 4") +
    (s ? pathD(`M${start.join(" ")} A${radius} ${radius} 0 0 0 ${target.join(" ")}`, gold, 2, "none", "3 4") : "") +
    line(132, 82, ...end, blue, 10) + dot(132, 82, 8, gold) + dot(...end, 4, paper) +
    (s ? dot(...target, 6, "none", gold) + labelD(261, 28, "목표 35°", gold, 13) : "") +
    (s === 2 ? labelD(268, 58, "관찰 28°", paper, 13) : "") +
    labelD(244, 96, "시작 0°", dim, 13) + labelD(115, 148, "팔꿈치 축", paper, 13);
}
function gripFigure(s) {
  const dx = s === 0 ? 19 : 0,
    lift = s === 2 ? -16 : 0;
  return (
    (s === 2 ? '<g transform="translate(-40 6) scale(.8)">' : "<g>") + line(72, 126, 262, 126, dim, 4) +
    `<g transform="translate(0 ${lift})">` +
    rectD(135, 24, 70, 15, "#80a1a0") +
    pathD(`M143 38 L${130 - dx} 56 V92`, blue, 10) +
    pathD(`M197 38 L${210 + dx} 56 V92`, blue, 10) +
    rectD(135, 69, 70, 55, "#e6ad69", 6) +
    (s === 1
      ? arrowD(105, 83, 128, 83, mint) + arrowD(234, 83, 212, 83, mint)
      : "") +
    (s === 2
      ? arrowD(135, 98, 135, 62, mint) +
        arrowD(205, 98, 205, 62, mint) +
        arrowD(170, 89, 170, 116, dark)
      : "") +
    "</g></g>" +
    (s === 2 ? rectD(224, 81, 45, 32, "#e6ad69", 4) + line(202, 115, 289, 115, dim, 4) +
      pathD("M223 28V62H241 M269 28V62H251",blue,8) +
      labelD(246, 135, "놓침 · 받침 위", gold, 12) : "") +
    labelD(
      s === 2 ? 100 : 170,
      147,
      ["양쪽 틈", "두 면이 닿음", "마찰 ↑   무게 ↓"][s],
      s === 2 ? mint : paper,
      15,
    )
  );
}
function coordFigure(s) {
  const x = s === 2 ? 244 : 177,
    y = s === 2 ? 88 : 38;
  return (
    arrowD(177, 111, 177, 23, blue) +
    arrowD(177, 111, 68, 111, mint) +
    labelD(203, 24, "앞", blue) +
    labelD(58, 106, "왼쪽", mint) +
    dot(177, 111, 6, gold) +
    labelD(168, 139, "로봇", paper, 15) +
    (s
      ? line(177, 111, x, y, gold, 3, "4 5") +
        rectD(x - 7, y - 7, 14, 14, gold, 2) +
        labelD(
          s === 2 ? 260 : 116,
          63,
          s === 2 ? "오른쪽 앞" : "정면의 점",
          gold,
        )
      : "")
  );
}
function lidarFigure(s) {
  let beams = "";
  const pts = [
    [80, 66],
    [96, 47],
    [120, 34],
    [176, 27],
    [222, 38],
    [248, 54],
    [262, 75],
  ];
  for (const [i, [x, y]] of pts.entries())
    if (s === 2 || i === (s === 1 ? 5 : 3))
      beams +=
        line(170, 103, x, y, s === 2 ? dim : gold, 2, s === 2 ? "3 5" : "") +
        dot(x, y, 5, mint);
  return (
    pathD("M76 71 Q95 27 165 21 M213 29 Q249 42 268 77", dim, 5) +
    beams +
    dot(170, 103, 16, "#447273", blue) +
    dot(170, 103, 6, gold) +
    labelD(
      170,
      142,
      ["한 방향의 거리", "다음 방향의 거리", "각도와 거리를 점으로"][s],
    )
  );
}
function espFigure(s) {
  return (
    namedBox(12, 52, 75, "센서", s === 0 ? gold : dim) +
    arrowD(90, 69, 118, 69, s === 0 ? gold : dim) +
    chipD(122, 49, 97, "ESP32-S3", s === 1 ? gold : mint) +
    arrowD(222, 69, 250, 69, s === 2 ? gold : dim) +
    namedBox(255, 52, 75, "구동기", s === 2 ? gold : dim) +
    labelD(170, 127, ["입력값 읽기", "조건을 비교하기", "정지 명령 보내기"][s])
  );
}
function piFigure(s) {
  return (
    namedBox(12, 25, 76, "영상", s === 0 ? gold : blue) +
    namedBox(12, 86, 76, "거리", s === 0 ? gold : blue) +
    line(88, 42, 117, 68, dim) +
    line(88, 103, 117, 68, dim) +
    chipD(119, 48, 91, "Pi 5", s === 1 ? gold : mint) +
    arrowD(214, 68, 243, 68, s === 2 ? gold : dim) +
    rectD(246, 46, 70, 47, "#335653", 6, blue) +
    pathD("M254 78l13-10 9 6 12-16 18 8", mint, 3) +
    labelD(
      170,
      139,
      ["두 종류의 입력", "시간을 붙여 처리", "한 화면에 표시"][s],
    )
  );
}
function hatFigure(s) {
  return (
    chipD(41, 81, 111, "Pi 5", s !== 1 ? gold : mint) +
    chipD(164, 34, 128, "AI HAT+ 2", s === 1 ? gold : blue) +
    arrowD(108, 77, 158, 50, s === 0 ? gold : dim) +
    arrowD(230, 83, 160, 105, s === 2 ? gold : dim) +
    labelD(85, 57, "영상", paper) +
    labelD(233, 128, s === 2 ? "후보 위치 반환" : "모델 계산", mint)
  );
}
function detectionFigure(s) {
  const person = s !== 1;
  return (
    rectD(41, 22, 139, 99, "#315357", 5, dim) +
    (person
      ? dot(110, 54, 11, paper) +
        pathD(
          "M110 66v22m0-16-19 11m19-11 20 9m-20 7-13 19m13-19 13 19",
          paper,
          5,
        )
      : rectD(86, 48, 48, 53, "#b68757", 3) +
        pathD("M86 58h48m-25-10v16", dark, 2)) +
    (s !== 2 ? rectD(80, 36, 62, 77, "none", 2, gold) : "") +
    labelD(250, 63, person ? "실제 사람" : "실제 상자") +
    labelD(250, 91, s === 2 ? "후보 없음" : "후보 표시", gold) +
    labelD(107, 145, ["맞게 찾음", "오탐", "미탐"][s], mint)
  );
}
function uartFigure(s) {
  return (
    chipD(18, 48, 71, "송신", s === 0 ? gold : mint) +
    chipD(247, 48, 73, "수신", s === 2 ? gold : blue) +
    line(92, 68, 245, 68, dim) +
    [0, 1, 2]
      .map(
        (v) =>
          rectD(110 + v * 37, 51, 29, 31, v === s ? gold : "#3b5b59", 3) +
          labelD(124 + v * 37, 73, ["1", "0", "1"][v], v === s ? dark : paper),
      )
      .join("") +
    labelD(
      167,
      124,
      ["숫자를 비트로", "한 선에 차례대로", "같은 속도로 읽기"][s],
    )
  );
}
function pwmFigure(s) {
  const on = [15, 32, 47][s],
    start = 44,
    len = 63;
  let d = "M25 93H44";
  for (let i = 0; i < 4; i++) {
    const x = start + i * len;
    d += `V47H${x + on}V93H${x + len}`;
  }
  return (
    pathD(d, mint, 3) +
    line(start, 112, start + len, 112, gold, 2) +
    line(start, 108, start, 116, gold, 2) +
    line(start + len, 108, start + len, 116, gold, 2) +
    labelD(32, 38, "켬", mint, 14) +
    labelD(30, 88, "끔", paper, 14) +
    labelD(
      166,
      141,
      ["한 주기 중 약 ¼ 켬", "한 주기 중 약 ½ 켬", "한 주기 중 약 ¾ 켬"][s],
      gold,
    )
  );
}
function timeoutFigure(s) {
  return (
    line(38, 75, 292, 75, dim, 4) +
    [0, 1, 2]
      .map(
        (i) =>
          dot(48 + i * 112, 75, 10, i === s ? gold : dim) +
          labelD(
            48 + i * 112,
            112,
            ["수신", "기다림", "정지"][i],
            i === s ? gold : paper,
            15,
          ),
      )
      .join("") +
    labelD(
      168,
      43,
      ["마지막 명령 도착", "새 명령이 오지 않음", "허용 시간을 넘김"][s],
      blue,
    )
  );
}
function rosFigure(s) {
  return (
    namedBox(9, 55, 80, "센서 노드", s === 0 ? gold : dim) +
    arrowD(92, 73, 120, 73, dim) +
    namedBox(124, 55, 87, "/scan", s === 1 ? gold : blue) +
    line(214, 73, 250, 43, s === 2 ? gold : dim) +
    line(214, 73, 250, 104, s === 2 ? gold : dim) +
    namedBox(252, 25, 74, "화면", s === 2 ? gold : dim) +
    namedBox(252, 88, 74, "기록", s === 2 ? gold : dim) +
    labelD(
      166,
      146,
      ["스캔 발행", "이름 붙은 통로", "두 노드가 구독"][s],
      paper,
    )
  );
}
function odoFigure(s) {
  const xpos = [78, 180, 145][s];
  return (
    line(36, 107, 306, 107, dim, 4) +
    wheelD(xpos, 78, 27, [0, 2.8, 2.8][s]) +
    dot(78, 109, 4, gold) +
    (s
      ? line(78, 116, 180, 116, blue, 2, "4 5") + dot(180, 116, 4, blue)
      : "") +
    (s === 2
      ? line(145, 46, 180, 46, gold, 3) + labelD(203, 32, "위치 차이", gold, 15)
      : "") +
    labelD(
      171,
      145,
      ["바퀴에 기준 표시", "회전으로 이동 추정", "헛돌면 거리를 크게 추정"][s],
    )
  );
}
function slamFigure(s) {
  const dx = [0, 37, 0][s],
    dy = [0, 17, 0][s];
  return (
    pathD("M67 103V38H171V55H225", mint, 5) +
    (s
      ? pathD(`M${67 + dx} ${103 + dy}v-65h104v17h54`, gold, 3, "none", "5 5")
      : "") +
    dot(110, 84, 6, blue) +
    (s ? dot(156, 90, 6, gold) + arrowD(119, 85, 146, 89, dim) : "") +
    labelD(
      169,
      142,
      ["첫 스캔의 벽 모서리", "움직인 뒤 두 번째 스캔", "같은 모서리를 맞춤"][
        s
      ],
    )
  );
}
function demonstrationFigure(step) {
  const times = [62, 170, 278];
  const strip = times.map((x,i) => {
    const active = i === step;
    return rectD(x-42,23,84,52,dark,6,active?gold:dim) +
      rectD(x+10,57,12,12,gold,2) + pathD("M"+(x-28)+" 64 l14 -20 l"+(10+i*6)+" "+(3+i*4),blue,4) +
      labelD(x,97,["다가가기","맞추기","닫기"][i],active?gold:paper,14);
  }).join("");
  return strip + line(35,110,306,110,dim,2) + dot(times[step],110,5,gold) +
    labelD(170,140,["같은 시각의 화면과 관절값","그때 보낸 명령도 기록","한 번의 집기 = 한 에피소드"][step],mint,15);
}
function actionChunkFigure(step) {
  const inputs = namedBox(7,47,80,"현재 관찰",step===0?gold:dim);
  const chunk = [0,1,2].map((n)=>rectD(200+n*36,46,31,36,step===2?gold:"#365653",4)+labelD(215+n*36,70,"t+"+(n+1),step===2?dark:paper,13)).join("");
  return inputs + arrowD(91,64,113,64,dim) + chipD(118,44,59,"ACT",step===1?gold:mint) + arrowD(181,64,196,64,dim) + chunk +
    labelD(170,127,["영상과 실제 자세를 봐요","시범을 배운 모델이 계산해요","다음 여러 시점의 관절 목표"][step],mint,15);
}
