const $ = (id) => document.getElementById(id);
const escapeText = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const navGroups = [
  [
    "연구 공간",
    [
      ["home", "home", "연구실 홈"],
      ["start", "flag", "처음 시작하기"],
      ["roadmap", "map", "제작 로드맵"],
      ["tasks", "board", "역할 및 업무"],
      ["learn", "book", "기술 학습실"],
    ],
  ],
  [
    "기록 및 자료",
    [
      ["journals", "notes", "연구 일지"],
      ["experiments", "flask", "실험 기록"],
      ["resources", "branch", "GitHub 자료실"],
      ["files", "folder", "제작 파일"],
      ["presentation", "present", "발표 준비"],
    ],
  ],
  [
    "운영 관리",
    [
      ["teacher", "users", "교사 안내"],
      ["backup", "drive", "백업 관리"],
    ],
  ],
];
const routes = Object.fromEntries(
  navGroups.flatMap((g) =>
    g[1].map(([id, ico, title]) => [id, { ico, title }]),
  ),
);
const stageIcons = [
  "gear",
  "radio",
  "wave",
  "scan",
  "cpu",
  "layers",
  "compass",
  "gear",
  "flask",
];
const stageNames = [
  "탐사 준비",
  "원격 조종",
  "환경 관제",
  "LiDAR",
  "AI 인식",
  "통합 탐사",
  "확장 연구",
  "관절 제어",
  "집게 실험",
];
const stageOrder = [0, 1, 7, 8, 2, 3, 4, 5, 6];
const stageLabel = (i) => ({ 7: "1A", 8: "1B" })[i] || String(i);
const requiredStages = stageOrder.filter((i) => i !== 6);
const completedRequired = () =>
  requiredStages.filter((i) => state.stages[i].status === "완료").length;
const activePeople = () => people.slice(0, Number(state.settings.size));
function experimentButton(key) {
  return button(
    `data-arm-experiment="${key}"`,
    ({joint:"관절 제어 실험 기록하기",grip:"집게 실험 기록하기",demo:"시범 수집 계획 기록하기",act:"ACT 비교 실험 기록하기",sensor:"DHT11 실험 기록하기"})[key],
    "primary",
    "flask",
  );
}
function teamSettings() {
  return `<article class="card"><div class="row"><h3>참여 인원과 팀 규칙</h3>${editBtn("settings", 0, "인원·규칙 편집")}</div><p>${activePeople().join(" · ")}</p>${defs([["우리의 약속", state.settings.rules || "첫 모임에서 도움을 청할 때와 코드를 바꾸기 전의 약속을 함께 정해요."]])}</article>`;
}
function roleHistory() {
  return `<details class="card role-help"><summary>역할 교대 이력 · ${state.history.length}건</summary>${state.history.length ? defs([...state.history].reverse().map((r) => [r.date + " · " + r.author, r.before + " → " + r.after + (r.note ? " · " + r.note : "")])) : "<p>현재 역할을 바꾸면 학생·날짜·이전 역할·새 역할과 교대 메모가 남습니다.</p>"}</details>`;
}
function recentHandoffs() {
  const rows = state.journals.filter((r) => r.handoff !== "미정");
  return `<details class="card role-help"><summary>모임별 업무 인계 · ${rows.length}건</summary>${rows.length ? defs([...rows].sort((a, b) => b.date.localeCompare(a.date)).map((r) => [r.date + " · " + r.author + " → " + r.handoff, "직접 한 일 · " + r.work + "\n다음 행동 · " + r.next])) : "<p>연구 일지에 직접 한 일과 다음 행동을 적고 이어받을 사람을 정하세요.</p>"}</details>`;
}
const peerFields = ["peerPrediction", "peerObservation", "retell"];
const peerButton = row => button(`data-peer-review="${escapeText(row.id)}"`, row.peer + " · 동료 재설명");
function taskExplanations(task) {
  const records = state.explanations.filter((r) => r.taskId === task.id);
  return `<details><summary>연결된 기술 설명 ${records.length}건</summary>${records.map((r) => `<p>${escapeText(r.title)} · ${r.author} 설명 / ${r.peer} ${peerReviewed(r) ? "재설명 기록" : "재설명 대기"}</p>${editBtn("explanations", r.id, "설명 열기")}${peerButton(r)}`).join("")}${button(`data-task-explain="${task.id}"`, "이 업무 설명하기", "secondary small")}</details>`;
}
let route = "home",
  editor = null,
  previousFocus = null,
  toastTimer,
  termFilter = "";
const tag = (s, color = "") =>
  `<span class="tag ${color}">${escapeText(s)}</span>`;
const boxIcon = (s, t = "mint") =>
  `<span class="box-icon ${t}">${icon(s)}</span>`;
const link = (to, label, style = "secondary", ico = "") =>
  `<a class="${style}" href="#${to}">${ico ? icon(ico) : ""}${label}</a>`;
const button = (action, label, style = "secondary", ico = "") =>
  `<button type="button" class="${style}" ${action}>${ico ? icon(ico) : ""}${label}</button>`;
const addBtn = (kind, label) =>
  button(`data-new="${kind}"`, label, "primary", "plus");
const editBtn = (kind, id, label = "수정") =>
  button(
    `data-edit="${kind}" data-id="${escapeText(id)}"`,
    label,
    "secondary small",
  );
const section = (ico, title, href = "", extra = "") =>
  `<div class="section-head"><h2>${icon(ico)}${title}</h2>${href ? link(href, "전체 보기", "text-link") : extra}</div>`;
const pageTitle = (title, desc, action = "") =>
  `<div class="page-title"><div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`;
const note = (body) =>
  `<div class="note">${icon("info")}<div>${body}</div></div>`;
const defs = (arr) =>
  `<dl>${arr.map(([k, v]) => `<div><dt>${escapeText(k)}</dt><dd>${escapeText(v || "미기록")}</dd></div>`).join("")}</dl>`;
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("visible"), 4500);
}
function metrics() {
  return [
    [
      "map",
      "필수 제작 단계",
      completedRequired(),
      "/ " + requiredStages.length,
      "mint",
    ],
    [
      "board",
      "진행 중 업무",
      state.tasks.filter((t) => t.status === "진행 중").length,
      "건",
      "blue",
    ],
    ["notes", "연구 일지", state.journals.length, "건", "sand"],
    ["flask", "실험 기록", state.experiments.length, "건", "lilac"],
  ]
    .map(
      ([i, l, n, u, t]) =>
        `<div class="metric">${boxIcon(i, t)}<div><span>${l}</span><b>${n} <small>${u}</small></b></div></div>`,
    )
    .join("");
}
function home() {
  const classroomUrl = location.hostname.endsWith(".github.io")
    ? "https://github.com/yeobtech/disaster-robot-lab/tree/main/so101-tabletop#readme"
    : `http://${location.hostname || "127.0.0.1"}:7860/`;
  const checks = state.checks.filter(Boolean).length;
  const current = stageOrder.find((i) => state.stages[i].status !== "완료");
  return (
    pageTitle(
      "연구실 홈",
      "오늘의 연구를 시작하고 팀의 제작 과정을 확인하세요.",
      `<span class="date">${icon("calendar")}${new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric" }).format(new Date())}</span>`,
    ) +
    `
 <section class="hero"><div class="hero-art"><img src="assets/arm-rover.webp" alt="롤러 바퀴 네 개를 쓰는 원형 2단 차체 위에 접이식 로봇팔과 집게를 얹은 탐사 로봇 설계 예시"></div><div class="hero-copy"><span class="hero-kicker"><i></i> 프로젝트 개요</span><h2>재난 탐사 로봇<br>연구 프로젝트</h2><p>학생 연구원이 함께 설계하고, 실험하고,<br class="wide"> 서로에게 설명하는 로봇 연구실입니다.</p><div class="hero-links">${link("start", checks === 6 ? "첫 모임 다시 보기" : checks ? "첫 모임 이어가기" : "첫 모임 시작하기", "orange", "flag")}${link("roadmap", "로드맵 보기", "hero-secondary", "map")}</div></div><span class="image-label"><i></i> 로봇 설계 예시</span></section>
 <div class="metrics">${metrics()}</div>
 ${section("map", "제작 로드맵", "roadmap")}<div class="road-strip">${stageOrder.map((i) => `<a href="#roadmap/${i}" class="stop ${i === current ? "current" : ""}"><span class="stage-num">${i === 6 ? "도전" : "필수"} · ${stageLabel(i).padStart(2, "0")}</span><span class="stop-icon">${icon(stageIcons[i])}</span><b>${stageNames[i]}</b><small>${escapeText(state.stages[i].status)}</small></a>`).join("")}</div>
 ${section("layers", "연구 바로가기")}<div class="quick-grid">${[
   [
     "tasks",
     "board",
     "업무 보드",
     "담당자와 검토자를 정하고 할 일을 나눠요.",
     "mint",
   ],
   ["learn", "book", "기술 학습실", "원리를 배우고 친구에게 설명해요.", "blue"],
   [
     "journals",
     "notes",
     "연구 일지",
     "시행착오와 다음 실험을 기록해요.",
     "sand",
   ],
 ]
   .map(
     ([to, i, t, d, c]) =>
       `<a class="quick" href="#${to}">${boxIcon(i, c)}<h3>${t}</h3><p>${d}</p></a>`,
   )
   .join("")}<a class="quick" href="${escapeText(classroomUrl)}" target="_blank" rel="noopener">${boxIcon("gear", "mint")}<h3>SO-101 로봇팔 실습</h3><p>로봇팔을 움직여 큐브 네 개를 상자에 넣어요.</p></a>
 <a class="quick" href="lidar-explorer/index.html">${boxIcon("scan", "blue")}<h3>라이다 탐사실</h3><p>센서 높이를 바꿔 35 cm 턱이 언제 점으로 나타나는지 확인해요.</p></a></div>
 ${section("gear", "장비와 연구 목표")}<div class="two"><article class="card"><h3>보유 장비</h3><p>Raspberry Pi 5 8GB · AI HAT+ 2 · Keyestudio KS5034 ESP32-S3 Pro N16R8 · YDLIDAR G4와 USB 어댑터 · Bambu Lab P1S</p>${link("resources", "공식 기술 자료 보기", "text-link")}</article><article class="card"><h3>모의 재난 환경에서 탐사하기</h3><p>원격으로 주행하고 멈춘 뒤 팔로 가벼운 물체를 집어요. 환경 측정·거리 스캔·사람 후보 인식도 함께 연구해요. 지도 생성과 자율주행은 이후 도전 목표예요.</p></article></div>
 <details class="card"><summary>연구팀 모집 안내</summary><p>코딩이 처음이어도 괜찮아요. 설계하고, 만들고, 실패한 이유를 함께 찾을 학생 4~5명 규모로 운영할 예정입니다. 팀명은 가칭이며 대상 학년, 신청 방법과 일정은 지도교사가 확정한 뒤 안내합니다.</p></details>`
  );
}
const signupGuide = '<p><a class="text-link" href="github-signup.html">사진으로 따라 하는 학생 GitHub 가입 방법</a></p>';
function inspiration() {
  const examples = [
    ["SO-101 탁상 로봇팔", "https://lerobot-so101-tabletop-mujoco.hf.space/", "가상 로봇팔의 집게와 물체의 위치를 살펴보세요. 우리 팔이 탐사 현장에서 옮기면 좋을 물건은 무엇인가요?"],
    ["틱택토를 두는 로봇팔", "https://labs.hashtagrobotics.tr/en/so101-tic-tac-toe", "제작 사례의 사진과 영상을 보세요. 로봇이 말을 잘 집도록 사람이 바꾼 부분을 하나 찾아보세요."],
    ["라이다 탐사실에서 창고 탐색하기", "lidar-explorer/index.html", "‘턱 높이 실험’에서 빛 한 줄을 쏴 보세요. 센서를 50 cm에서 25 cm로 낮추면 점이 어디에 찍힐까요?"],
    ["Microduck 로봇 관찰하기", "https://huggingface.co/spaces/pollen-robotics/microduck-simulator", "작은 로봇의 움직임을 관찰하세요. 우리 로봇이 사람에게 움직임으로 신호를 준다면 어떤 동작이 좋을까요?"],
  ];
  return `<section aria-labelledby="idea-heading"><div class="section-head"><h2 id="idea-heading">우리 로봇으로 무엇을 해 볼까?</h2></div><p>첫 5분 동안 각자 끌리는 사례 하나를 골라 보세요. 공용 기기라면 한 명씩 돌아가며 조작하세요. 링크는 새 탭에서 열립니다.</p><div class="two">${examples.map(([name,url,mission]) => `<article class="card"><h3><a class="text-link" href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a></h3><p>${mission}</p></article>`).join("")}</div><article class="card"><h3>한 사람씩, 내 아이디어 한 문장</h3><p>“나는 ___에서 ___을 도와주는 로봇을 만들고 싶다.” 친구의 생각을 듣고, 이번 주에 종이나 모형으로 시험할 동작을 하나 골라 보세요.</p>${button("data-first-idea","내 아이디어를 연구 일지에 쓰기","secondary","notes")}</article></section>`;
}
function start() {
  return (
    pageTitle(
      "처음 시작하기",
      "로봇 사례에서 내 아이디어를 고른 뒤, 종이 위에 거리 지도를 그리고 친구에게 설명해요.",
    ) +
    note(
      "브라우저와 종이, 자, 필기구를 준비하세요. 계정 없이 공용 기기 한 대에서 참여 학생의 가명으로 함께 연습하세요. 체크와 기록은 현재 브라우저에만 저장되며 다른 기기와 동기화되지 않습니다.",
    ) + inspiration() +
    `<div class="section-head"><h2>${icon("flag")}첫 모임 체크리스트</h2>${tag(state.checks.filter(Boolean).length + " / 6 완료", "green")}</div><div class="stack">${LAB_START.map((s, i) => `<article class="card check-card"><label><input type="checkbox" data-check="${i}" ${state.checks[i] ? "checked" : ""}><span>${i + 1}. ${escapeText(s.title)}</span></label><p>${escapeText(s.body)}</p>${i === 3 ? link("experiments/paper", "모의 실험 기록하기", "text-link") : i === 4 ? link("learn", "기술 학습실 열기", "text-link") : ""}</article>`).join("")}</div><div class="actions">${link("tasks", "다음 업무 정하기", "primary")}${link("journals", "연구 일지 쓰기")}</div>` +
    teamSettings() + signupGuide
  );
}
function roadmap(id) {
  return (
    pageTitle(
      "제작 로드맵",
      "필수 8단계와 도전 1단계입니다. 원격 조종 다음에 1A 관절 제어와 1B 집게 실험을 진행하세요. 단계마다 실제 산출물과 확인한 근거를 남기세요.",
    ) +
    `<div class="stack">${stageOrder
      .map((i) => {
        const s = LAB_STAGES[i];
        return `<details class="card" ${String(i) === (id ?? "0") ? "open" : ""}><summary>${boxIcon(stageIcons[i])}<span><small>${i === 6 ? "도전" : "필수"} · 단계 ${stageLabel(i)}</small><strong>${escapeText(s.title)}</strong></span>${tag(state.stages[i].status)}</summary>${defs(
          [
            ["학습 목표", s.goal],
            ["제작 목표", s.build],
            ["준비물", s.materials],
            ["선행 조건", s.prereq],
            ["산출물", s.output],
            ["성공 기준", s.criteria],
            ["담당", state.stages[i].owner],
            ["검증 결과", state.stages[i].result],
            ["검증 증거", state.stages[i].evidence],
          ],
        )}<div class="actions">${editBtn("stages", i, "단계 기록 수정")}${s.experiment ? link("learn/arm", "로봇팔 원리 배우기") + experimentButton(s.experiment) : ""}${s.boardLesson ? link("learn/controller","KS5034에서 DHT11 실험하기") : ""}${s.experiment === "grip" ? link("learn/policy", "다음 연구 · ACT로 집기 배우기") : ""}</div></details>`;
      })
      .join("")}</div>`
  );
}
function roleCards() {
  return `<div class="three">${activePeople()
    .map((p, i) => {
      const tasks = state.tasks.filter(
        (r) => r.owner === p && r.status !== "완료",
      );
      return `<article class="card"><div class="row"><h3>${p}</h3>${editBtn("roles", i, "역할 조정")}</div>${tag(state.roles[i].role, "green")}<p>남은 담당 업무 ${tasks.length}건 · 예상 ${tasks.reduce((a, r) => a + Number(r.minutes), 0)}분<br>검토할 업무 ${state.tasks.filter((r) => r.reviewer === p && r.status !== "완료").length}건</p>${state.roles[i].interest ? `<p>${escapeText(state.roles[i].interest)}</p>` : ""}</article>`;
    })
    .join("")}</div>`;
}
function board() {
  return (
    pageTitle(
      "역할 및 업무",
      "처음 2~3회는 역할을 돌아가며 체험하고, 이후 희망 역할과 필요한 도움을 함께 정하세요.",
      addBtn("tasks", "업무 추가"),
    ) +
    roleCards() +
    roleHistory() +
    recentHandoffs() +
    `<details class="card role-help"><summary>역할별로 무엇을 만들까요?</summary><p><b>기구·하드웨어</b>는 센서 거치대 CAD와 부품표, <b>센서·로봇 제어</b>는 거리값 수집과 정지 시험, <b>AI·관제</b>는 인식 결과와 화면 표시를 맡을 수 있어요. 역할은 체험 후에 정합니다. 부품이나 코드가 늦어지면 팀원이 신호 이름·단위·샘플 값을 먼저 정하고 각자 시험해 보세요.</p></details>` +
    section("board", "업무 보드") +
    `<div class="board">${taskStates
      .map((s, i) => {
        const rows = state.tasks.filter((r) => r.status === s);
        return `<section class="lane lane-${i}"><h3><i></i>${s} <small>${rows.length}</small></h3>${rows.length ? rows.map((r) => `<article class="work-card"><b>${escapeText(r.title)}</b><p>${escapeText(r.owner)} · ${r.minutes}분</p><small>검토 ${escapeText(r.reviewer)}<br>${escapeText(r.difficulty)}${r.depends ? `<br>선행 · ${escapeText(state.tasks.find((t) => t.id === r.depends)?.title)}` : ""}${r.blocked ? `<br>도움 · ${escapeText(r.blocked)}` : ""}</small>${editBtn("tasks", r.id, "업무 보기·수정")}${taskExplanations(r)}</article>`).join("") : '<p class="empty-lane">업무 없음</p>'}</section>`;
      })
      .join("")}</div>` +
    note(
      "업무 개수와 예상 시간은 재배분을 위한 대화 자료예요. 어려운 일, 선행 업무, 동료 검토 시간도 함께 살펴보세요. 완료에는 검증 결과와 증거가 필요해요.",
    )
  );
}
function recordList(kind, empty) {
  return state[kind].length
    ? `<div class="stack">${[...state[kind]]
        .reverse()
        .map(
          (r) =>
            `<details class="card"><summary><span><small>${escapeText([r.date, r.author || r.owner, r.status || r.outcome || r.version].filter(Boolean).join(" · "))}</small><strong>${escapeText(r.title)}</strong></span></summary>${defs(schemas[kind].filter((f) => f.key !== "title" && (f.key !== "priorVerdict" || r.priorVerdict)).map((f) => [f.label, f.type === "taskLink" ? state.tasks.find((task) => task.id === r.taskId)?.title || "연결 안 함" : r[f.key]]))}${editBtn(kind, r.id, "기록 수정")}${kind === "explanations" ? peerButton(r) : ""}</details>`,
        )
        .join("")}</div>`
    : `<div class="empty">${icon("notes")}<p>${empty}</p></div>`;
}
function learning(id) {
  if (id === "jazzy") return jazzyLesson();
  if (id === "controller" && !termFilter) termFilter = "제어와 통신";
  if (id === "policy" && !termFilter) termFilter = "로봇팔 학습";
  if (id === "arm" && !termFilter) termFilter = "로봇팔과 집게";
  return (
    pageTitle(
      "기술 학습실",
      "모형에서 부품을 고르고, 그림을 한 장씩 넘기며 작동 원리를 살펴보세요.",
      addBtn("explanations", "기술 설명 작성"),
    ) +
    '<div class="actions"><a class="secondary" href="so101-manual.html">SO-101 로봇팔 운영 매뉴얼</a>' + link("learn/jazzy","Pi 5 · ROS 2 첫 통신 실험") + link("learn/controller","우리 보드 · KS5034 살펴보기") + link("learn/policy","우리 팔의 학습 방법 · LeRobot과 ACT") + '</div>' +
    (id === "policy" ? policyPlan() : id === "controller" ? "<ks-board-lesson></ks-board-lesson>" : explorerMarkup()) + `<div class="section-head"><h2>${icon("book")}그림으로 배우는 원리</h2><label class="filter">분야 <select id="term-filter">${["전체", ...new Set(LAB_TERMS.map((r) => r.category))].map((t) => `<option ${termFilter === t ? "selected" : ""}>${escapeText(t)}</option>`).join("")}</select></label></div><div class="term-grid">${LAB_TERMS.filter(
      (r) => !termFilter || termFilter === "전체" || r.category === termFilter,
    )
      .map(lessonCard)
      .join("")}</div>` +
    section("users", "학생별 학습 기록") +
    progressLearning() +
    section("notes", "우리의 기술 설명") +
    recordList(
      "explanations",
      "첫 기술 설명을 작성하고, 들은 친구가 자기 말로 다시 설명한 내용을 덧붙이세요.",
    )
  );
}
function progressLearning() {
  return `<div class="three">${activePeople()
    .map(
      (p) =>
        `<div class="card"><h3>${p}</h3><p>내 설명 ${state.explanations.filter((r) => r.author === p).length}건 · 동료로서 재설명 ${state.explanations.filter((r) => r.peer === p && peerReviewed(r)).length}건</p></div>`,
    )
    .join("")}</div>`;
}
function records(kind, mode) {
  const j = kind === "journals";
  const paper = !j && mode === "paper";
  return (
    pageTitle(
      j ? "연구 일지" : "실험 기록",
      j
        ? "무엇을 했고 무엇을 배웠는지, 다음 모임의 나에게 남겨요."
        : "한 번에 변수 하나를 바꾸고, 예상과 실제 관찰을 나란히 기록해요.",
      paper
        ? button("data-paper", "종이 실험 양식 열기", "primary", "plus")
        : addBtn(kind, j ? "일지 작성" : "실험 작성"),
    ) +
    (paper
      ? note(
          "첫 모임용 모의 실험 양식에 준비물과 방법이 들어 있습니다. 팀원이 종이에 점을 찍은 뒤 실제로 관찰한 결과를 직접 적으세요.",
        )
      : "") +
    recordList(
      kind,
      j
        ? "아직 연구 일지가 없습니다. 첫 모임에서 새로 배운 개념을 한 가지 적어 보세요."
        : "아직 실험 기록이 없습니다. 종이 모의 실험도 가설과 관찰을 남길 수 있어요.",
    )
  );
}
function policyPlan() {
  return `<article class="card"><h2>우리 팀의 첫 로봇팔 학습 · ACT</h2>
  <p>1B에서 차체를 고정하고 스펀지를 집어 표시한 곳에 놓아요. 먼저 정해진 동작 순서로 시험해 기준 성적을 적고, 같은 과제를 시범으로 배운 ACT와 비교해요.</p>
  <details class="supplement"><summary>어떤 학습을 쓰고, 언제 시작할까요?</summary>
  ${defs([
  ["선택한 방법","LeRobot으로 시범을 모으고 행동 모방(행동 복제)을 학습해요. 첫 정책은 ACT(Action Chunking with Transformers)예요. 연속된 관절 움직임이 중요한 단일 집기 과제이고, 공식 문서도 첫 정책으로 ACT를 권해요."],
  ["장비 확인","교사와 팔·구동기 모델, 관절 실측값을 읽을 수 있는지, 각도 단위와 명령 순서, 조종 입력, 카메라 시각, 제한 범위와 정지를 확인해요. 목표값만 읽힌다면 실측값과 구별해요. 연결 전에는 예제 시범으로 연습해요."],
  ["자료 수집","같은 스펀지의 시작 위치를 조금씩 바꾸어 여러 번 시범을 보여 줘요. 영상·관절 상태·명령을 함께 기록하고 한 에피소드를 재생해 시각과 방향을 대조해요. 학습용과 평가용은 시도 전체 단위로 미리 나눠요."],
  ["학습과 평가","학습은 PyTorch를 쓸 수 있는 별도 GPU PC를 우선 검토해요. 보지 않은 시작 위치에서 두 방식에 같은 횟수의 기회를 주고, 목표에 내려놓은 횟수/전체 시도와 실패 원인을 비교해요."],
  ["현재 상태","학습 방법을 정한 단계예요. 카메라·실측 피드백·학습 PC·자작 팔 연결과 실물 성능은 미확인입니다. AI HAT+ 2의 사람 후보 인식은 별도 과제이며 ACT 실행 환경은 따로 검증해요."]
  ])}<p><a class="text-link" href="https://huggingface.co/docs/lerobot/integrate_hardware" target="_blank" rel="noopener noreferrer">공식 자작 하드웨어 연결 문서</a></p></details></article>`;
}
function resources() {
  return (
    pageTitle(
      "GitHub 자료실",
      "제작사와 프로젝트의 공식 문서에서 장비, 운영체제, 설치 조건을 확인하세요.",
    ) +
    signupGuide +
    note(
      "문서 확인과 장비 시험은 별도로 기록합니다. Pi의 AI 가속 환경과 ROS 2 환경을 선택하기 전 각 지원 조건을 대조하세요.",
    ) +
    policyPlan() + link("learn/policy", "그림으로 LeRobot·ACT 배우기", "text-link", "book") + `<div class="stack">${LAB_SOURCES.map(
      (s) =>
        `<details class="card"><summary><span><small>${escapeText(s.tech)}</small><strong>${escapeText(s.title)}</strong></span></summary>${defs(
          [
            ["장비 · OS", s.platform],
            ["버전 · 브랜치", s.version],
            ["다운로드 · 설치", s.guide],
            ["라이선스", s.license],
            ["검증 범위", s.status],
            ["공식 자료 확인일", s.date],
          ],
        )}<div class="actions">${[
          ["공식 자료", s.url],
          ["사용·설치 안내", s.installUrl],
          ["라이선스 근거", s.licenseUrl],
        ]
          .filter(([, url]) => /^https:\/\//.test(url))
          .map(
            ([label, url]) =>
              `<a class="secondary small" href="${escapeText(url)}" rel="noopener noreferrer" target="_blank">${label}${icon("external")}</a>`,
          )
          .join("")}${s.board ? link("learn/controller","우리 보드 모형과 센서 실험") : ""}</div></details>`,
    ).join("")}</div>`
  );
}
function files() {
  return (
    pageTitle(
      "제작 파일",
      "파일 경로와 버전, 수정한 부분을 적어 다음 사람이 같은 설계를 찾도록 도와주세요.",
      addBtn("files", "파일 경로 등록"),
    ) +
    note(
      "경로와 설명을 기록하는 목록입니다. 실제 파일은 팀 폴더에 따로 보관하세요.",
    ) +
    section("folder", "팀 파일 목록") +
    recordList("files", "아직 팀이 등록한 파일이 없습니다.") +
    section("file", "시작 자료") +
    `<div class="card"><h3>로컬 저장소 뼈대와 샘플 BOM</h3><p>펌웨어·Pi·ROS 2·AI·CAD·STL·STEP·배선·BOM·연구·시험 폴더를 갖춘 시작용 자료입니다. 샘플에는 실물 시험 결과가 없습니다.</p><div class="actions"><a class="secondary" href="rescue-robot/README.md" download>구조 안내 다운로드</a><a class="secondary" href="rescue-robot/hardware/bom/sample.csv" download>샘플 BOM 다운로드</a><a class="secondary" href="rescue-robot-starter.zip" download>폴더 묶음 다운로드</a></div></div>`
  );
}
function presentation() {
  return (
    pageTitle(
      "발표 준비",
      "설명할 기술과 실험 기록을 연결해 팀 발표 초안을 작성하세요.",
      editBtn("talks", 0, "발표 초안 편집"),
    ) +
    `<div class="card">${defs(schemas.talks.map((f) => [f.label, state.talks[f.key] || "작성 전"]))}</div>` +
    note(
      "실제 시연과 모의 실험을 구분하고, 증거가 있는 결과만 발표하세요. 친구가 “같은 조건에서 다시 하면?”을 질문하고 각자 맡은 기술로 답해 보세요.",
    )
  );
}
function teacher() {
  return (
    pageTitle(
      "교사 안내",
      "공통 체험 후 학생과 면담하며 역할과 연구 범위를 조정하세요.",
    ) +
    `<div class="two"><article class="card"><h3>한 모임 운영 예시 · 90분</h3><p>개발 회의 10분 → 개념 학습 15분 → 제작·실험 45분 → 동료 설명 10분 → 기록 10분. 실제 시간은 팀이 정합니다.</p></article><article class="card"><h3>안전과 개발 환경</h3><p>교사가 전원·배선·부품 모델을 확인한 뒤 모의 환경에서 주행하세요. 통신 두절 시 정지는 별도 시험 대상입니다. VOC는 공기질 변화의 참고값이며 AI 표시는 사람 후보입니다.</p></article></div>` +
    teamSettings() +
    roleHistory() +
    recentHandoffs() +
    section("map", "팀 제작 진도") +
    `<div class="card"><b>필수 ${completedRequired()} / ${requiredStages.length} 단계 검증 완료 · 도전 ${escapeText(state.stages[6].status)}</b><p>완료한 단계의 결과와 증거를 다시 읽고 재현할 수 있는지 확인하세요.</p>${link("roadmap", "단계별 증거 보기", "text-link")}</div>` +
    section("users", "역할과 업무량") +
    roleCards() +
    section("book", "개인별 학습 기록") +
    progressLearning() +
    `<div class="card"><h3>참고 작품과 우리 팀의 질문</h3><p>제공된 기획 문서는 대구과학기술고 SFCreator팀의 인명 구조용 재난 탐사 로봇에서 원격 주행·센서 관제·사람 후보 탐지 아이디어를 얻었습니다. 참고 작품의 원 보고서와 코드는 별도 확인이 필요합니다. 첫 모임에는 “우리 장비로 어떤 부분부터 관찰할 수 있을까?”를 질문하세요.</p><h3>다음 모임 전 확인</h3><p>각 학생에게 각자의 산출물과 동료 모듈 하나를 설명하게 하세요. 막힌 업무는 관찰·재현·가설을 듣고 난이도와 의존성을 함께 조정하세요. 필요한 입력이 없으면 샘플로 먼저 실험합니다.</p><p>카메라, 드라이버, 엔코더, 배터리, 전압 변환기, VOC 센서의 보유 모델을 확인하세요. 팀명·일정·예산·대회 및 교사 도움 범위, 학교 승인 계정과 학생 자료 보관 정책은 결정 전입니다. 운영 형태는 자율동아리·방과후·별도 모임 중 협의합니다.</p></div>`
  );
}
function backup() {
  return (
    pageTitle(
      "백업 관리",
      "모임이 끝나면 JSON 파일을 내려받고 교사가 정한 보관 위치에 저장하세요.",
    ) +
    note(
      "이 기기의 같은 브라우저·주소에서 기록을 다시 열 수 있습니다. 실시간 공유와 사용자별 권한은 제공되지 않습니다. 브라우저 데이터 삭제 전 백업하세요.",
    ) +
    `<div class="two"><div class="card"><h3>기록 내보내기</h3><p>첫 모임 체크부터 발표 초안까지 현재 기록 전체를 담습니다. 파일 자체와 첨부 사진은 별도 보관하세요.</p>${button("data-export", "JSON 내보내기", "primary", "drive")}${locked && rawState !== null ? button("data-raw", "읽기 실패한 원본 저장") : ""}</div><div class="card"><h3>백업 가져오기</h3><p>내용을 검사한 뒤 현재 기록을 교체합니다. 여러 기기에서 작성한 파일은 각각 따로 보관하세요.</p><label for="restore">백업 JSON 파일</label><input id="restore" type="file" accept=".json,application/json"><p role="status" id="import-msg"></p></div></div>`
  );
}
const views = {
  home,
  start,
  roadmap,
  tasks: board,
  learn: learning,
  journals: () => records("journals"),
  experiments: (mode) => records("experiments", mode),
  resources,
  files,
  presentation,
  teacher,
  backup,
};
function render() {
  const [target, id] = location.hash.slice(1).split("/");
  route = Object.hasOwn(views, target) ? target : "home";
  $("team-size").textContent = `학생 ${state.settings.size}명 · 지도교사 1명`;
  $("crumb").textContent = routes[route].title;
  document.title = routes[route].title + " · Physical AI Lab";
  $("nav").innerHTML = navGroups
    .map(
      ([g, items]) =>
        `<div class="nav-group"><h2>${g}</h2>${items.map(([id, i, t]) => `<a href="#${id}" ${id === route ? 'aria-current="page"' : ""}>${icon(i)}${t}</a>`).join("")}</div>`,
    )
    .join("");
  $("main").innerHTML =
    (loadError
      ? note(
          escapeText(loadError) +
            " " +
            link("backup", "백업 관리", "text-link"),
        )
      : "") + views[route](id);
  if(route === "learn") mountExplorer(); else currentExplorer=null;
}
function menu(open) {
  document.body.classList.toggle("show-menu", open);
  $("scrim").hidden = !open;
  const b = document.querySelector("[data-menu]");
  b.setAttribute("aria-expanded", String(open));
  b.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  if (open) document.querySelector("#side a[aria-current]").focus();
  else if (window.innerWidth <= 800) b.focus();
}
window.addEventListener("hashchange", () => {
  if ($("editor").open) $("editor").close();
  if (location.hash === "#learn") termFilter = "전체";
  if (location.hash === "#learn/controller") termFilter = "제어와 통신";
  if (location.hash === "#learn/policy") termFilter = "로봇팔 학습";
  if (location.hash === "#learn/arm") termFilter = "로봇팔과 집게";
  menu(false);
  render();
  window.scrollTo(0, 0);
  $("main").focus({ preventScroll: true });
  if (route === "roadmap" && location.hash.includes("/"))
    document
      .querySelector("main details[open]")
      ?.scrollIntoView({ block: "start" });
});
function editorField(f, r) {
  const id = "f-" + f.key,
    common = `id="${id}" name="${f.key}" ${f.required ? "required" : ""}`,
    v = escapeText(r[f.key]);
  let input;
  if (f.type === "readonly")
    return `<input type="hidden" name="${f.key}" value="${v}">${v ? `<p>이전 양식 판정 · ${v}</p>` : ""}`;
  if (["select", "dependency", "taskLink"].includes(f.type)) {
    const choices =
      f.type === "select"
        ? f.options
            .filter(
              (v) =>
                !people.includes(v) ||
                activePeople().includes(v) ||
                v === r[f.key],
            )
            .map((v) => [v, v])
        : [
            ["", "없음"],
            ...state.tasks
              .filter((t) => f.type !== "dependency" || t.id !== r.id)
              .map((t) => [t.id, t.title]),
          ];
    input = `<select ${common}>${choices.map(([v, t]) => `<option value="${escapeText(v)}" ${v === r[f.key] ? "selected" : ""}>${escapeText(t)}</option>`).join("")}</select>`;
  } else if (f.type === "textarea")
    input = `<textarea ${common} rows="2" maxlength="5000">${v}</textarea>`;
  else
    input = `<input ${common} type="${f.type}" ${f.type === "number" ? 'min="1" max="9999" step="1"' : 'maxlength="5000"'} value="${v}">`;
  let section = "";
  if (f.key === "peerPrediction") section = "먼저 조건 하나를 골라 예상해요. 직접 확인한 다음 원래 설명과 연결해 보세요.";
  if (f.key === "observer") section = "재현을 확인할 때 친구에게 기기를 넘겨요. 처음과 같은 조건·성공 기준으로 다시 시도해요. 친구가 두 번 이상 모두 성공하면 재현 확인, 성공과 실패가 섞이면 부분 재현, 모두 실패하면 재현 실패예요. 성공 한 번은 검증 대기로 남겨요.";
  if (f.key === "reviewTest") section = "검토할 친구 차례예요. 완료 기준을 보고 직접 확인한 조건과 관찰을 적어요.";
  return (section ? `<p class="form-field full note">${section}</p>` : "") + `<div class="form-field ${["textarea", "dependency"].includes(f.type) || f.key === "title" ? "full" : ""}"><label for="${id}">${escapeText(f.label)}${f.required ? ' <span aria-hidden="true">*</span>' : ""}</label>${input}</div>`;
}
const editorNames = {
  tasks: "업무",
  journals: "연구 일지",
  experiments: "실험 기록",
  explanations: "기술 설명",
  files: "제작 파일",
  stages: "단계 기록",
  roles: "역할",
  talks: "발표 초안",
  settings: "참여 인원과 팀 규칙",
};
function openEditor(kind, id, title, preset, peerMode = false) {
  previousFocus = document.activeElement;
  const isList = lists.includes(kind);
  const fresh = isList && id === undefined;
  let row = fresh
    ? defaults(kind)
    : isList
      ? state[kind].find((r) => r.id === id)
      : ["talks", "settings"].includes(kind)
        ? state[kind]
        : state[kind][Number(id)];
  if (!row) return;
  if (fresh) {
    if (kind === "tasks") row.reviewer = team[1];
    if (kind === "explanations") row.peer = people[1];
    if (title) row.title = title;
    if (preset) Object.assign(row, preset);
  }
  editor = { kind, id, fresh, peerMode };
  const fields = schemas[kind].filter(f => kind !== "explanations" ||
    peerFields.includes(f.key) === peerMode);
  const context =
    kind === "roles"
      ? people[id] + " · "
      : kind === "stages"
        ? stageNames[id] + " · "
        : "";
  $("fields").innerHTML =
    `<h2 id="dialog-title">${peerMode ? row.peer + " · 동료 재설명" : context + editorNames[kind] + (fresh ? " 작성" : " 편집")}</h2><p class="form-intro">${peerMode ? "아래 세 칸은 설명을 들은 친구가 직접 적어요." : kind === "explanations" ? "내 설명을 저장한 뒤 친구에게 기기를 넘기세요. 기록을 펼쳐 친구 이름 옆의 동료 재설명을 누르세요. 원래 설명이나 담당자가 바뀌면 친구가 다시 확인해요. " : " "}${peerMode ? "" : "별표(*) 항목은 필수입니다."}</p><div class="form-grid">${peerMode ? `<div class="form-field full">${defs([["기술",row.title],["친구가 설명한 원리",row.how],["처음 확인한 방법",row.verify]])}</div>` : ""}${fields.map((f) => editorField(f, row)).join("")}</div><p class="error" id="form-error" role="alert"></p>${isList && !fresh && !peerMode ? button("data-delete", "이 기록 삭제", "danger small") : ""}`;
  $("editor").showModal();
  $("editor").scrollTop = 0;
}
$("editor").addEventListener("close", () => {
  editor = null;
  if (previousFocus?.isConnected) previousFocus.focus();
  else $("main").focus({ preventScroll: true });
});
function updated() {
  const next = structuredClone(state);
  return next;
}
$("entry").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!editor) return;
  const { kind, id, fresh } = editor;
  const next = updated();
  const inputs = Object.fromEntries(new FormData(e.target));
  const original = !fresh && lists.includes(kind) ? state[kind].find(r => r.id === id) : null;
  const row = { ...(original || defaults(kind)), ...inputs };
  try {
    if (editor.peerMode && !peerReviewed(row))
      throw Error("예측, 직접 확인한 결과, 자기 말로 다시 설명한 내용을 모두 적어 주세요.");
    if (kind === "explanations" && original && !editor.peerMode &&
        Object.keys(inputs).some(k => inputs[k] !== original[k]))
      for (const k of peerFields) row[k] = "";
    if (lists.includes(kind)) {
      row.id = fresh ? crypto.randomUUID() : id;
      if (fresh) next[kind].push(row);
      else next[kind][next[kind].findIndex((r) => r.id === id)] = row;
    } else if (kind === "talks" || kind === "settings") {
      if (
        kind === "settings" &&
        Number(row.size) < Number(state.settings.size)
      ) {
        const leaving = people.slice(
          Number(row.size),
          Number(state.settings.size),
        );
        if (
          state.tasks.some(
            (t) =>
              t.status !== "완료" &&
              (leaving.includes(t.owner) || leaving.includes(t.reviewer)),
          ) ||
          state.stages.some(
            (t) => t.status !== "완료" && leaving.includes(t.owner),
          )
        )
          throw Error(
            "인원을 줄이기 전에 빠지는 학생의 미완료 업무와 단계 담당을 조정해 주세요.",
          );
      }
      next[kind] = row;
    } else {
      if (kind === "roles" && row.role !== state.roles[id].role)
        next.history.push({
          date: localDate(),
          author: people[id],
          before: state.roles[id].role,
          after: row.role,
          note: row.interest,
        });
      next[kind][Number(id)] = row;
    }
    persist(next);
    $("editor").close();
    render();
    if (kind === "experiments" && route !== "experiments")
      location.hash = "experiments";
    toast("기록을 저장했습니다.");
  } catch (e) {
    $("form-error").textContent = e.message;
    $("form-error").scrollIntoView({ block: "nearest" });
  }
});
function removeRecord() {
  const { kind, id } = editor;
  if (kind === "tasks" && state.tasks.some((t) => t.depends === id)) {
    $("form-error").textContent =
      "이 업무를 선행 업무로 지정한 항목을 먼저 수정해 주세요.";
    return;
  }
  if (kind === "tasks" && state.explanations.some((r) => r.taskId === id)) {
    $("form-error").textContent =
      "연결된 기술 설명에서 업무 연결을 먼저 해제해 주세요.";
    return;
  }
  if (!confirm("이 기록을 삭제할까요? 삭제 전 백업에서 복구할 수 있습니다."))
    return;
  try {
    const next = updated();
    next[kind] = next[kind].filter((r) => r.id !== id);
    persist(next);
    $("editor").close();
    render();
    toast("기록을 삭제했습니다.");
  } catch (e) {
    $("form-error").textContent = e.message;
  }
}
function download(contents, filename) {
  const url = URL.createObjectURL(
    new Blob([contents], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button,a,#scrim");
  if (!b) return;
  if (b.matches("[data-new]")) openEditor(b.dataset.new);
  else if (b.matches("[data-peer-review]")) openEditor("explanations", b.dataset.peerReview, undefined, undefined, true);
  else if (b.matches("[data-edit]")) openEditor(b.dataset.edit, b.dataset.id);
  else if (b.matches("[data-paper]"))
    openEditor("experiments", undefined, "종이 모의 실험 · 가까운 점 찾기", {
      conditions:
        "종이 한 칸 20 cm. 앞 80 cm, 왼쪽 120 cm, 오른쪽 40 cm인 가상 스캔.",
      method:
        "거리 값을 읽고 종이에 점을 찍은 뒤 검산한다. 역할을 교대해 두 번 더 시도한다.",
      variable: "앞쪽 점까지의 가상 거리(80 → 20 → 80 cm)",
      repeat:
        "같은 세 방향과 종이 눈금을 사용하고 매번 가장 가까운 점의 방향을 비교한다.",
    });
  else if (b.matches("[data-first-idea]")) openEditor("journals", undefined, "처음 만들고 싶은 로봇");
  else if (b.matches("[data-jazzy-record]")) recordJazzy();
  else if (b.matches("[data-arm-experiment]")) {
    const preset = LAB_ARM_EXPERIMENTS[b.dataset.armExperiment];
    const board = b.closest("ks-board-lesson");
    const setup = board ? {...preset, conditions: preset.conditions + ` 이번 가상 배선에서 DATA는 GPIO${board.querySelector("[data-wire-pin]").value}, 코드의 DATA_PIN은 ${board.querySelector("[data-code-pin]").value}로 선택했다.`} : preset;
    openEditor("experiments", undefined, preset.title, setup);
  } else if (b.matches("[data-task-explain]")) {
    const task = state.tasks.find((r) => r.id === b.dataset.taskExplain);
    if (task) {
      const members = activePeople();
      const author = members.includes(task.owner) ? task.owner : members[0];
      const peer =
        members.includes(task.reviewer) && task.reviewer !== author
          ? task.reviewer
          : members.find((p) => p !== author);
      openEditor("explanations", undefined, task.title, {
        taskId: task.id,
        author,
        peer,
      });
    }
  } else if (b.matches("[data-term]"))
    openEditor("explanations", undefined, b.dataset.term);
  else if (b.matches("[data-delete]")) removeRecord();
  else if (b.matches("[data-close]")) $("editor").close();
  else if (b.matches("[data-menu]"))
    menu(!document.body.classList.contains("show-menu"));
  else if (
    b.matches("#scrim") ||
    (b.closest("#side") &&
      b.hash === location.hash &&
      document.body.classList.contains("show-menu"))
  )
    menu(false);
  else if (b.matches("[data-export]")) {
    if (locked) {
      toast("저장 원본을 먼저 내려받으세요.");
      return;
    }
    download(
      JSON.stringify(state, null, 2),
      "physical-ai-lab-" + localDate() + ".json",
    );
  } else if (b.matches("[data-raw]"))
    download(rawState, "physical-ai-lab-original.json");
});
document.addEventListener("keydown", (e) => {
  if (document.body.classList.contains("show-menu")) {
    if (e.key === "Escape") {
      menu(false);
      return;
    }
    if (e.key === "Tab") {
      const links = [...document.querySelectorAll("#side a")];
      if (e.shiftKey && document.activeElement === links[0]) {
        e.preventDefault();
        links.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === links.at(-1)) {
        e.preventDefault();
        links[0].focus();
      }
    }
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.matches("[data-check]")) {
    const next = updated();
    next.checks[Number(e.target.dataset.check)] = e.target.checked;
    try {
      persist(next);
      const i = e.target.dataset.check;
      render();
      document.querySelector(`[data-check="${i}"]`).focus();
      toast("첫 모임 체크를 저장했습니다.");
    } catch (err) {
      e.target.checked = !e.target.checked;
      toast(err.message);
    }
  }
  if (e.target.id === "term-filter") {
    termFilter = e.target.value;
    render();
    $("term-filter").focus();
  }
  if (e.target.id === "restore") {
    const input = e.target,
      file = input.files[0],
      msg = $("import-msg");
    if (!file) return;
    try {
      if (file.size > 12 * 1024 * 1024)
        throw Error("12MB 이하 파일을 선택해 주세요.");
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw Error("JSON 문법이 올바르지 않습니다.");
      }
      const next = validate(parsed);
      const count = lists.reduce((a, k) => a + next[k].length, 0);
      if (
        !confirm(
          `백업의 목록 기록 ${count}건과 단계·역할·체크·발표 정보로 현재 기록 전체를 덮어쓸까요?`,
        )
      ) {
        msg.textContent = "가져오기를 취소했습니다. 현재 기록을 유지합니다.";
        return;
      }
      persist(next, true);
      render();
      $("import-msg").textContent = "백업을 복원했습니다.";
      toast("백업을 복원했습니다.");
    } catch (err) {
      msg.textContent =
        "가져오기 실패 · " + err.message + " 현재 기록을 유지합니다.";
    } finally {
      input.value = "";
    }
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null)
    toast("다른 탭에서 저장 상태가 바뀌었습니다. 새로고침해 주세요.");
});
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
render();
