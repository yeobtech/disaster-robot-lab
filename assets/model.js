const people = ["학생 A", "학생 B", "학생 C", "학생 D", "학생 E"];
const team = [...people, "지도교사"];
const taskStates = ["할 일", "진행 중", "검증 대기", "완료", "막힘"];
const stageStates = ["미시작", "진행 중", "검증 대기", "완료", "막힘"];
const field = (key, label, type = "text", required = false, options = []) => ({
  key,
  label,
  type,
  required,
  options,
});
const select = (key, label, options) =>
  field(key, label, "select", true, options);
const txt = (key, label, required = false) =>
  field(key, label, "textarea", required);
const dateField = field("date", "기록 날짜", "date", true);
const titleField = field("title", "제목", "text", true);
const author = select("author", "기록한 학생", people);
const evidence = txt("evidence", "검증 증거 · 링크 또는 파일 경로와 관찰 내용");
const priorVerdict = field("priorVerdict", "이전 양식의 판정", "readonly");
const schemas = {
  tasks: [
    titleField,
    select("owner", "주담당", team),
    select("reviewer", "검토자", team),
    field("minutes", "예상 시간(분)", "number", true),
    select("difficulty", "예상 난이도", [
      "처음 해 봄",
      "도움 필요",
      "스스로 가능",
    ]),
    field("depends", "먼저 끝낼 업무", "dependency"),
    txt("criteria", "완료 기준", true),
    select("status", "업무 상태", taskStates),
    txt("result", "검증 결과"),
    evidence,
    txt("reviewTest", "검토자가 직접 바꾼 조건 또는 확인한 항목"),
    txt("reviewObservation", "검토자가 관찰한 값·차이와 완료 기준 비교"),
    priorVerdict,
    txt("blocked", "막힌 이유와 필요한 도움"),
  ],
  journals: [
    titleField,
    dateField,
    author,
    txt("goal", "오늘의 목표", true),
    txt("work", "실제로 한 일", true),
    txt("learned", "새로 배운 개념", true),
    select("outcome", "결과", ["탐색 중", "성공", "실패", "일부 성공"]),
    txt("next", "다음 행동", true),
    select("handoff", "다음 행동을 이어받을 사람", ["미정", ...team]),
  ],
  experiments: [
    titleField,
    dateField,
    author,
    txt("hypothesis", "가설", true),
    txt("conditions", "실험 조건", true),
    txt("method", "실험 방법", true),
    txt("variable", "이번에 바꾼 변수 한 가지", true),
    txt("expected", "예상 결과", true),
    txt("actual", "실제 결과"),
    txt("repeat", "재현 방법", true),
    evidence,
    select("observer", "독립 재시도 학생", ["미정", ...people]),
    field("trials", "친구가 같은 조건에서 다시 시도한 횟수 (처음 시도 제외)"),
    field("successes", "그중 성공한 횟수 (실패만 있으면 0)"),
    txt("retest", "친구의 재시도 기록 · 조건, 관찰값 또는 놓친 지점"),
    priorVerdict,
    select("status", "검증 상태", [
      "계획",
      "실험 중",
      "검증 대기",
      "재현 확인",
      "재현 실패",
      "부분 재현",
    ]),
  ],
  explanations: [
    field("title", "설명할 기술", "text", true),
    field("taskId", "연결할 제작 업무", "taskLink"),
    author,
    txt("what", "무엇인가요?", true),
    txt("why", "왜 필요한가요?", true),
    txt("how", "어떤 원리인가요?", true),
    txt("implement", "어떻게 구현했나요?", true),
    txt("verify", "어떻게 검증했나요?", true),
    select("peer", "다시 설명할 동료", people),
    txt("peerPrediction", "친구가 바꿔 볼 조건과 예상"),
    txt("peerObservation", "친구가 직접 확인한 결과 · 값이나 달라진 점"),
    txt("retell", "동료가 자기 말로 다시 설명한 내용"),
  ],
  files: [
    titleField,
    select("type", "파일 종류", [
      "CAD",
      "STL",
      "STEP",
      "회로·배선도",
      "BOM",
      "펌웨어",
      "서버",
      "관제 코드",
      "기타",
    ]),
    field("path", "저장소 안 파일 경로", "text", true),
    field("version", "버전 또는 커밋", "text", true),
    select("owner", "관리 담당", team),
    select("origin", "제작 출처", [
      "학생 제작",
      "학생 수정",
      "공식 예제",
      "AI 생성",
      "교사 제공",
    ]),
    txt("note", "변경 내용 · 원출처 · 검증 결과"),
  ],
  stages: [
    select("owner", "단계 담당", ["공동 체험", ...team]),
    select("status", "단계 상태", stageStates),
    txt("result", "검증 결과"),
    evidence,
  ],
  roles: [
    select("role", "현재 역할", [
      "공동 체험",
      "기구·하드웨어",
      "센서·로봇 제어",
      "AI·관제",
      "통합·검증",
      "로봇팔·집게",
    ]),
    txt("interest", "희망 역할과 다음 교대 계획"),
  ],
  settings: [
    select("size", "참여 학생 수", ["4", "5", "3"]),
    txt("rules", "팀에서 합의한 규칙"),
  ],
  history: [
    dateField,
    author,
    field("before", "이전 역할", "text", true),
    field("after", "새 역할", "text", true),
    txt("note", "교대 메모"),
  ],
  talks: [
    txt("tech", "기술 설명"),
    txt("process", "제작 과정"),
    txt("mistakes", "시행착오"),
    txt("proof", "실험 근거"),
    txt("limits", "한계"),
    txt("future", "발전 방향"),
  ],
};
const lists = ["tasks", "journals", "experiments", "explanations", "files"];
const defaults = (s) =>
  Object.fromEntries(
    schemas[s].map((f) => [
      f.key,
      f.type === "select"
        ? f.options[0]
        : f.type === "date"
          ? localDate()
          : f.type === "number"
            ? "30"
            : "",
    ]),
  );
function localDate() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function emptyState() {
  return {
    schemaVersion: 3,
    settings: defaults("settings"),
    history: [],
    checks: Array(6).fill(false),
    stages: Array.from({ length: LAB_STAGES.length }, () => defaults("stages")),
    roles: people.map(() => defaults("roles")),
    talks: defaults("talks"),
    ...Object.fromEntries(lists.map((k) => [k, []])),
  };
}
const key = "physical-ai-lab.workspace.v1";
let rawState,
  state,
  locked = false,
  loadError = "";
const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const sameKeys = (a, b) =>
  plain(a) &&
  Object.keys(a).length === b.length &&
  b.every((k) => Object.hasOwn(a, k));
const reviewKeys = {
  tasks: ["reviewTest", "reviewObservation", "priorVerdict"],
  experiments: ["observer", "trials", "successes", "retest", "priorVerdict"],
  explanations: ["peerPrediction", "peerObservation"],
};
function peerReviewed(row) {
  return Boolean(row.retell.trim() && row.peerPrediction.trim() && row.peerObservation.trim());
}
function checkRecord(kind, row, withId, version = 3) {
  const legacy = version === 1;
  const spec = schemas[kind].filter(f =>
    !(legacy && ["taskId", "handoff"].includes(f.key)) &&
    !(version < 3 && reviewKeys[kind]?.includes(f.key))),
    names = spec.map((f) => f.key);
  if (withId) names.push("id");
  if (!sameKeys(row, names))
    throw Error("기록의 필수 항목이나 형식이 다릅니다.");
  if (
    withId &&
    (typeof row.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(row.id))
  )
    throw Error("기록 식별자가 올바르지 않습니다.");
  for (const f of spec) {
    const v = row[f.key];
    if (
      typeof v !== "string" ||
      v.length > 5000 ||
      (f.required && !v.trim()) ||
      (f.type === "select" && !f.options.includes(v))
    )
      throw Error(f.label + " 항목을 확인해 주세요.");
    if (
      legacy &&
      f.type === "select" &&
      ["학생 D", "학생 E", "로봇팔·집게"].includes(v)
    )
      throw Error("이전 버전의 학생 또는 역할이 올바르지 않습니다.");
    if (
      f.type === "date" &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(v) ||
        Number.isNaN(Date.parse(v)) ||
        new Date(v).toISOString().slice(0, 10) !== v)
    )
      throw Error("날짜를 확인해 주세요.");
    if (f.type === "number" && (!/^\d{1,4}$/.test(v) || Number(v) < 1))
      throw Error("예상 시간은 1~9999분으로 적어 주세요.");
  }
  if (kind === "tasks" && row.owner === row.reviewer)
    throw Error("주담당과 다른 검토자를 골라 주세요.");
  if (kind === "explanations" && row.author === row.peer)
    throw Error("다시 설명할 동료는 작성자와 다른 학생을 골라 주세요.");
  if (
    ["stages", "tasks"].includes(kind) &&
    row.status === "완료" &&
    (!row.evidence.trim() || !row.result.trim())
  )
    throw Error("완료하려면 검증 결과와 증거를 기록해 주세요.");
  if (kind === "tasks" && row.status === "막힘" && !row.blocked.trim())
    throw Error("막힌 이유를 남겨 주세요.");
  if (
    kind === "experiments" &&
    ["재현 확인", "재현 실패", "부분 재현"].includes(row.status) &&
    (!row.actual.trim() || !row.evidence.trim())
  )
    throw Error("재현 결과에는 실제 결과와 증거가 필요합니다.");
  if (version < 3) return;
  if (kind === "tasks" && row.status === "완료" &&
      !(row.reviewTest.trim() && row.reviewObservation.trim()))
    throw Error("완료 전에 검토자가 직접 확인한 항목과 관찰 결과를 남겨 주세요.");
  if (kind === "experiments" && ["재현 확인", "재현 실패", "부분 재현"].includes(row.status)) {
    if (row.observer === "미정" || row.observer === row.author || !row.retest.trim())
      throw Error("처음 기록한 사람과 다른 학생이 같은 조건에서 다시 시도하고 관찰을 적어 주세요.");
    if (!/^[1-9]\d{0,3}$/.test(row.trials) || !/^(0|[1-9]\d{0,3})$/.test(row.successes) ||
        Number(row.successes) > Number(row.trials))
      throw Error("재시도 횟수(1~9999)와 그중 성공 횟수(0~재시도 횟수)를 확인하세요.");
    const attempts = Number(row.trials);
    const successes = Number(row.successes);
    if (attempts === 1 && successes === 1)
      throw Error("성공 한 번은 검증 대기로 저장하고 같은 조건에서 한 번 더 시도해 주세요.");
    const verdict = successes === 0 ? "재현 실패" : successes === attempts ? "재현 확인" : "부분 재현";
    if (row.status !== verdict)
      throw Error(`친구의 재시도 ${attempts}번 중 ${successes}번 성공했어요. ‘${verdict}’을 선택하세요.`);
  }
}
function validate(x) {
  const legacy = x?.schemaVersion === 1;
  const keys = Object.keys(emptyState()).filter(
    (k) => !legacy || !["settings", "history"].includes(k),
  );
  if (!sameKeys(x, keys) || ![1, 2, 3].includes(x.schemaVersion))
    throw Error("이 연구실의 버전 1, 2 또는 3 백업 파일을 선택해 주세요.");
  if (
    !Array.isArray(x.checks) ||
    x.checks.length !== 6 ||
    x.checks.some((v) => typeof v !== "boolean")
  )
    throw Error("첫 모임 기록 형식이 다릅니다.");
  for (const [kind, count] of [
    ["stages", legacy ? 7 : LAB_STAGES.length],
    ["roles", legacy ? 3 : people.length],
  ]) {
    if (!Array.isArray(x[kind]) || x[kind].length !== count)
      throw Error("단계 또는 역할 개수가 다릅니다.");
    x[kind].forEach((r) => checkRecord(kind, r, false, x.schemaVersion));
  }
  checkRecord("talks", x.talks, false);
  for (const kind of lists) {
    if (!Array.isArray(x[kind]) || x[kind].length > 2000)
      throw Error("목록의 크기 또는 형식이 다릅니다.");
    const ids = new Set();
    for (const r of x[kind]) {
      checkRecord(kind, r, true, x.schemaVersion);
      if (ids.has(r.id)) throw Error("중복된 기록 식별자입니다.");
      ids.add(r.id);
    }
  }
  const deps = new Map(x.tasks.map((r) => [r.id, r.depends]));
  const visited = new Set();
  for (const id of deps.keys()) {
    let n = id;
    const chain = new Set();
    while (n && !visited.has(n)) {
      if (!deps.has(n) || chain.has(n))
        throw Error("선행 업무 연결에 누락 또는 순환이 있습니다.");
      chain.add(n);
      n = deps.get(n);
    }
    chain.forEach((v) => visited.add(v));
  }
  if (legacy) {
    // 이전 0~6단계와 A~C 기록의 위치를 유지한다.
    const migrated = emptyState();
    return validate({
      ...migrated,
      ...x,
      schemaVersion: 2,
      settings: defaults("settings"),
      stages: [...x.stages, ...migrated.stages.slice(7)],
      roles: [...x.roles, ...migrated.roles.slice(3)],
      journals: x.journals.map((row) => ({ ...row, handoff: "미정" })),
      explanations: x.explanations.map((row) => ({ ...row, taskId: "" })),
    });
  }
  checkRecord("settings", x.settings, false);
  if (!Array.isArray(x.history) || x.history.length > 10000)
    throw Error("역할 교대 이력 형식이 다릅니다.");
  x.history.forEach((row) => checkRecord("history", row, false));
  for (const row of x.explanations) {
    if (row.taskId && !deps.has(row.taskId))
      throw Error("기술 설명에 연결된 업무를 확인해 주세요.");
  }
  if (x.schemaVersion === 2) {
    const migrated = { ...x, schemaVersion: 3 };
    for (const kind of Object.keys(reviewKeys)) {
      migrated[kind] = x[kind].map(old => {
        const row = { ...defaults(kind), ...old };
        if ((kind === "tasks" && old.status === "완료") ||
            (kind === "experiments" && ["재현 확인", "재현 실패"].includes(old.status))) {
          row.priorVerdict = old.status;
          row.status = "검증 대기";
        }
        return row;
      });
    }
    return validate(migrated);
  }
  return x;
}
try {
  rawState = localStorage.getItem(key);
  state = rawState === null ? emptyState() : validate(JSON.parse(rawState));
} catch (e) {
  locked = true;
  state = emptyState();
  loadError =
    "저장된 기록을 읽지 못했습니다. 백업 관리에서 원본을 내려받거나 정상 백업을 복원하세요.";
}
function persist(next, restore = false) {
  if (locked && !restore)
    throw Error("백업 관리에서 저장 상태를 복구해 주세요.");
  if (localStorage.getItem(key) !== rawState)
    throw Error(
      "다른 탭에서 기록이 바뀌었습니다. 새로고침한 뒤 다시 시도해 주세요.",
    );
  validate(next);
  const serialized = JSON.stringify(next);
  try {
    localStorage.setItem(key, serialized);
  } catch {
    throw Error(
      "브라우저 저장 공간 또는 권한을 확인해 주세요. 입력 내용은 창에 남아 있습니다.",
    );
  }
  state = next;
  rawState = serialized;
  locked = false;
  loadError = "";
}
