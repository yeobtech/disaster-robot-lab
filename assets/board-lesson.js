const boardViews = {
  front: ["비스듬히", "왼쪽의 USB-C 단자 두 개를 찾아보세요. 프로그램을 올리는 쪽에는 USB PROG가 적혀 있어요."],
  top: ["윗면", "중앙의 I²C BUS에서 SCL(박자)과 SDA(데이터)를 찾아보세요. 옆에 있는 V와 G는 전원과 접지예요."],
  back: ["뒷면", "보드를 뒤집으면 은색 microSD 소켓이 보여요. 측정한 값을 파일에 남기는 데 쓸 수 있어요."]
};
let boardRuntime;
function loadBoardRuntime() {
  if (window.KSBoard) return Promise.resolve(window.KSBoard);
  if (!boardRuntime) boardRuntime = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "assets/ks-board-runtime.js";
    script.onload = () => resolve(window.KSBoard);
    script.onerror = () => { boardRuntime = null; script.remove(); reject(new Error("load")); };
    document.head.append(script);
  });
  return boardRuntime;
}
const wiringImages = { 21: "a", 40: "b", 12: "c" };
function pinChoices(label, name) {
  return `<label>${label} <select data-${name}>${[21,40,12].map(pin => `<option value="${pin}">GPIO ${pin}</option>`).join("")}</select></label>`;
}
class BoardLesson extends HTMLElement {
  connectedCallback() {
    this.view = "front";
    this.innerHTML = `<section class="card board-study"><div class="board-intro"><div><small>우리 팀의 제어 보드 · KS5034</small><h2>Keyestudio ESP32-S3 Pro</h2></div><span>N16R8</span></div>
      <div class="board-layout"><div><div class="board-visual"><img src="assets/ks-board-front.webp" alt="KS5034 교육용 모형의 비스듬한 모습"><canvas aria-label="드래그로 돌리는 보드 모형" hidden></canvas></div>
      <div class="actions board-tools">${Object.entries(boardViews).map(([key,[label]])=>`<button type="button" data-view="${key}" aria-pressed="${key === this.view}">${label}</button>`).join("")}<button type="button" data-rotate>3D로 돌려보기</button></div><p data-board-caption aria-live="polite"></p></div>
      <div><h3>첫 실험 · 불빛을 예측해 보기</h3><p>LED가 어디에서 켜질지 먼저 짚어 보세요. 제조사의 RGB Test 예제는 GPIO45에 빨강, 초록, 파랑 명령을 차례로 보냅니다. 실행한 뒤 예상과 실제 순서를 비교해요.</p>
      <a class="text-link" href="https://docs.keyestudio.com/projects/KS5034/en/latest/docs/KS5034%20Keyestudio%20ESP32%20S3%20PRO%20Development%20Board.html" target="_blank" rel="noopener noreferrer">제조사 핀 배치도와 RGB 예제</a>
      <h3>환경 센서 · DHT11의 세 선</h3><p>공유 실습에서 사용한 3.3 V 호환 모듈은 VCC → 3V3, DATA → GPIO21, GND → GND로 연결했어요. DATA에 다른 사용 가능한 디지털 핀을 고르면 프로그램의 DATA_PIN도 같은 번호로 바꿔요. 실제 모듈의 단자 순서와 전압을 먼저 확인해요.</p>
      <details class="supplement"><summary>기존 보드 실험실 · 배선과 코드 맞추기</summary><div class="actions board-pins">${pinChoices("센서의 DATA 선","wire-pin")}${pinChoices("코드의 DATA_PIN","code-pin")}</div><p role="status" data-pin-feedback></p><img class="wiring-photo" src="assets/ks-board-wiring-a.webp" loading="lazy" alt="기존 KS5034 Lab v4에서 DHT11의 DATA를 GPIO21로 지정한 가상 배선"><p>지난 TECH QUEST 실습의 가상 배선 예시예요. 실험한 날짜, 사용한 핀, 실측 결과를 우리 팀 기록에 따로 남기세요.</p></details>
      ${experimentButton("sensor")}</div></div></section>`;
    this.updateView();
    this.updatePins();
    this.onchange = () => this.updatePins();
    this.onclick = async ({target}) => {
      const view = target.closest("[data-view]");
      if (view) { this.view = view.dataset.view; this.updateView(); return; }
      const rotate = target.closest("[data-rotate]");
      if (!rotate || rotate.disabled) return;
      rotate.disabled = true;
      try {
        const runtime = await loadBoardRuntime();
        if (!this.isConnected) return;
        const canvas = this.querySelector("canvas");
        canvas.hidden = false;
        this.model = runtime.openBoard(canvas);
        this.querySelector("img").hidden = true;
        this.updateView();
        rotate.textContent = "드래그로 회전 중";
      } catch {
        this.querySelector("canvas").hidden = true;
        rotate.textContent = "3D 사용 불가 · 그림으로 보기";
      }
    };
  }
  updatePins() {
    const wired = this.querySelector("[data-wire-pin]").value;
    const code = this.querySelector("[data-code-pin]").value;
    const img = this.querySelector(".wiring-photo");
    img.src = "assets/ks-board-wiring-" + wiringImages[wired] + ".webp";
    img.alt = "Lab v4 가상 배선 · DHT11 DATA 선이 GPIO" + wired + "로 연결된 모습";
    this.querySelector("[data-pin-feedback]").textContent = wired === code
      ? `서로 맞아요. DATA 선과 코드가 모두 GPIO${wired}를 가리켜요.`
      : `다시 살펴보세요. DATA 선은 GPIO${wired}에 있는데 코드는 GPIO${code}에서 읽고 있어요.`;
  }
  updateView() {
    const [name, caption] = boardViews[this.view];
    const preview = this.querySelector("img");
    preview.src = "assets/ks-board-" + this.view + ".webp";
    preview.alt = "KS5034 교육용 모형 · " + name;
    this.querySelector("[data-board-caption]").textContent = caption;
    this.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === this.view)));
    this.model?.setView(this.view);
  }
  disconnectedCallback() { this.model?.dispose(); this.model = null; }
}
customElements.define("ks-board-lesson", BoardLesson);
