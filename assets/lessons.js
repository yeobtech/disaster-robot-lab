const topics = {
  lerobot: ["LeRobot과 모방학습", demonstrationFigure, "act", [
  [
    "시범 한 번 시작하기",
    "카메라와 팔을 준비하고 스펀지를 어디에 놓았는지 적어요. 사람이 조종해 집는 과정을 보여 줘요."
  ],
  [
    "관찰과 명령 짝짓기",
    "같은 시점의 화면·관절 위치와 사람이 보낸 명령을 함께 기록해요. 영상만 보면 각 모터에 어떤 명령을 보냈는지 알기 어려워요."
  ],
  [
    "에피소드 나누기",
    "집어 내려놓을 때까지가 한 번의 시도예요. 통째로 학습용과 평가용을 나누고, 평가용 시범은 학습에 쓰지 않아요."
  ]
]],
  act: ["ACT와 행동 묶음", actionChunkFigure, "lerobot", [
  [
    "지금 모습 보기",
    "집게와 물체가 보이는 영상, 지금의 관절 위치가 입력이에요. 두 값의 시각과 단위가 수집 때와 맞아야 해요."
  ],
  [
    "시범에서 배우기",
    "모델이 예측한 여러 시점의 관절 목표와 사람이 보낸 목표들의 차이를 줄이도록 학습해요."
  ],
  [
    "행동 묶음 예측하기",
    "t+1, t+2, t+3은 앞으로 올 시점의 예예요. 집기 전체를 외워 재생하는 대신 새 관찰을 받아 다음 동작 묶음을 다시 예측할 수 있어요."
  ]
]],
  joint: [
    "로봇팔 관절과 위치 제어",
    jointFigure,
    "grip",
    [
      [
        "돌아가는 축 찾기",
        "팔꿈치를 굽혀 보세요. 로봇팔에서도 두 막대가 만나는 축을 중심으로 끝부분이 움직여요.",
      ],
      [
        "목표 위치 보내기",
        "팔꿈치 관절 하나에 새 목표를 보내면 손끝이 호를 그려요. 그림의 점선은 처음 자세예요.",
      ],
      [
        "실제 자세와 비교하기",
        "그림의 목표는 35°, 같은 눈금에서 관찰한 값은 28°예요. 두 값을 따로 적어요. 명령을 보냈어도 무게나 걸림 때문에 차이가 날 수 있어요.",
      ],
    ],
  ],
  grip: [
    "집게의 접촉과 마찰",
    gripFigure,
    "joint",
    [
      [
        "양쪽 틈 보기",
        "집게를 열어 같은 스펀지를 두 끝 사이에 놓아요. 이때 무게는 받침이 지탱해요.",
      ],
      [
        "두 면이 닿는 곳 찾기",
        "집게가 닫히면 양쪽 끝이 스펀지를 눌러요. 누르는 방향은 옆쪽이에요.",
      ],
      [
        "미끄러짐 설명하기",
        "왼쪽은 마찰이 아래로 미끄러지려는 스펀지를 지탱해요. 오른쪽은 집게가 올라갔지만 스펀지는 받침에 남았어요. 들기·유지·내려놓기까지 성공한 횟수를 전체 시도와 함께 적어요.",
      ],
    ],
  ],
  coordinates: [
    "좌표계",
    coordFigure,
    "lidar",
    [
      [
        "로봇의 앞 정하기",
        "종이 지도에서 로봇 자리를 기준점으로 잡고, 앞과 왼쪽을 표시해요.",
      ],
      [
        "정면에 점 찍기",
        "정면의 장애물은 앞 방향 선 위에 찍혀요. 같은 방향에서도 멀수록 점이 기준점에서 멀어져요.",
      ],
      [
        "오른쪽 앞 표현하기",
        "장애물이 오른쪽 앞에 있으면 점을 그쪽으로 옮겨요. 친구와 기준 방향이 같아야 같은 그림을 그릴 수 있어요.",
      ],
    ],
  ],
  lidar: [
    "LiDAR",
    lidarFigure,
    "coordinates",
    [
      [
        "한 방향 재기",
        "거리 센서가 한 방향으로 빛을 보내요. G4는 되돌아온 빛이 수신기에 맺히는 위치로 거리를 구해요.",
      ],
      [
        "다른 방향 재기",
        "센서가 돌아가면 다음 방향의 거리도 얻어요. 거리마다 어느 각도에서 잰 값인지 짝지어요.",
      ],
      [
        "점들을 모아 보기",
        "한 바퀴에서 얻은 점을 모으면 주변 물체의 단면이 보여요. 상자 한 개를 옮기면 어느 점들이 달라질까요?",
      ],
    ],
  ],
  esp: [
    "ESP32-S3",
    espFigure,
    "uart",
    [
      ["입력 읽기", "센서가 보낸 값이나 조종 명령을 작은 제어 보드가 읽어요."],
      [
        "조건 비교하기",
        "프로그램이 새 명령인지, 멈춰야 하는 조건인지 판단해요.",
      ],
      [
        "구동기에 전달하기",
        "결정한 출력을 구동기에 보내요. 바퀴나 관절이 예상대로 움직였는지는 따로 관찰해요.",
      ],
    ],
  ],
  pi: [
    "Raspberry Pi 5",
    piFigure,
    "hat",
    [
      [
        "자료 모으기",
        "카메라는 영상, 거리 센서는 숫자를 보내요. 두 자료는 다른 속도로 도착할 수 있어요.",
      ],
      [
        "프로그램으로 처리하기",
        "Pi에서 프로그램을 실행해 자료마다 받은 시각을 붙이고 화면에서 쓸 형태로 정리해요.",
      ],
      [
        "화면으로 읽기",
        "화면에서 값과 시각을 함께 보면 새 측정인지 오래된 값인지 알 수 있어요.",
      ],
    ],
  ],
  hat: [
    "AI HAT+ 2",
    hatFigure,
    "detect",
    [
      ["영상 준비하기", "Pi가 모델이 읽을 수 있는 모양으로 영상을 준비해요."],
      [
        "계산 맡기기",
        "AI HAT+ 2의 전용 칩이 지원 모델의 계산을 수행해요. 가속기의 메모리는 이 계산에 사용돼요.",
      ],
      [
        "후보 위치 돌려받기",
        "Pi가 탐지 결과를 받아 영상에 후보를 표시해요. 실제로 사람이 있었는지는 사람이 확인해요.",
      ],
    ],
  ],
  detect: [
    "오탐과 미탐",
    detectionFigure,
    "hat",
    [
      [
        "정답과 표시 비교하기",
        "사람이 있는 화면에 후보 테두리가 생겼어요. 실제 장면과 표시가 일치해요.",
      ],
      [
        "잘못 찾은 경우",
        "상자만 있는데도 사람 후보가 표시됐어요. 이렇게 없는 대상을 찾았다고 하면 오탐이에요.",
      ],
      [
        "놓친 경우",
        "사람이 있는데 후보 테두리가 없어요. 실제 대상을 놓치면 미탐이에요.",
      ],
    ],
  ],
  uart: [
    "UART",
    uartFigure,
    "timeout",
    [
      [
        "보낼 값 나누기",
        "명령을 0과 1로 표현해요. 그림에는 긴 비트열의 일부만 나타냈어요.",
      ],
      [
        "차례대로 보내기",
        "송신기는 신호선의 전압 상태를 약속한 시간 간격마다 바꿔 비트를 차례로 보내요.",
      ],
      [
        "같은 약속으로 읽기",
        "수신기도 같은 통신 속도와 형식을 써야 올바른 값으로 읽어요. 도착한 값이 어떤 명령인지는 프로그램이 해석해요.",
      ],
    ],
  ],
  pwm: [
    "PWM",
    pwmFigure,
    "esp",
    [
      [
        "켜짐과 꺼짐 보기",
        "높은 선은 켜진 시간, 낮은 선은 꺼진 시간이에요. 가로 방향은 시간이에요.",
      ],
      [
        "한 주기 절반 켜기",
        "같은 길이의 주기 안에서 절반 동안 켜 두면 듀티비가 50%예요.",
      ],
      [
        "켜진 비율 늘리기",
        "모터 드라이버의 PWM 입력에서 켜진 비율을 늘려 출력을 조절할 수 있어요. 바퀴 속도는 하중과 바닥 상태에도 영향을 받아요.",
      ],
    ],
  ],
  timeout: [
    "통신 시간 초과",
    timeoutFigure,
    "esp",
    [
      [
        "마지막 명령 시각 적기",
        "전진 명령을 받으면 제어기는 명령과 함께 받은 시각도 기억해요.",
      ],
      [
        "지난 시간 살피기",
        "새 명령이 없으면 현재 시각과 마지막 수신 시각의 차이가 커져요.",
      ],
      [
        "기한이 지나면 멈추기",
        "미리 정한 시간이 지나면 정지하도록 설계해요. 연결이 돌아와도 새 명령 전까지 기다리는지 시험해요.",
      ],
    ],
  ],
  ros: [
    "ROS 2",
    rosFigure,
    "lidar",
    [
      [
        "보내는 프로그램 찾기",
        "프로그램 하나가 센서에서 측정한 각도와 거리값을 준비해요. 이런 프로그램 단위를 노드라고 해요.",
      ],
      [
        "이름 붙여 보내기",
        "거리 자료를 정해 둔 이름과 형식으로 보내요. 그림의 /scan은 토픽 이름의 예예요.",
      ],
      [
        "여러 곳에서 받아 쓰기",
        "같은 토픽을 구독하는 화면 노드와 기록 노드가 각자 자료를 사용할 수 있어요.",
      ],
    ],
  ],
  odo: [
    "오도메트리",
    odoFigure,
    "slam",
    [
      ["기준 표시하기", "바퀴에 표시를 붙여 어디에서 출발했는지 정해요."],
      [
        "회전에서 거리 추정하기",
        "바퀴가 미끄러지지 않으면 회전 수와 바퀴 둘레로 이동 거리를 어림할 수 있어요.",
      ],
      [
        "헛돌 때 비교하기",
        "회전 수는 같은데 실제 바퀴는 예상 지점 전에 멈췄어요. 조금씩 생긴 위치 차이가 이동할 때마다 쌓일 수 있어요.",
      ],
    ],
  ],
  slam: [
    "SLAM",
    slamFigure,
    "odo",
    [
      [
        "첫 주변 모양 남기기",
        "로봇이 선 자리에서 보이는 벽의 모서리를 기록해요.",
      ],
      [
        "다음 위치에서 다시 보기",
        "로봇이 옮겨 가면 로봇을 기준으로 본 벽의 위치가 달라져요. 두 스캔을 같은 곳에 바로 놓으면 어긋나요.",
      ],
      [
        "겹치는 특징으로 고치기",
        "두 스캔의 같은 모서리를 맞추고 이동 추정도 함께 사용해요. 로봇 위치와 지도를 함께 추정하는 것이 SLAM이에요.",
      ],
    ],
  ],
};
const topicKeys = Object.fromEntries(
  Object.entries(topics).map(([key, [title]]) => [title, key]),
);
function lessonFigure(key, step, mini = false) {
  const [name, draw, , steps] = topics[key];
  return `<svg class="principle-figure" viewBox="0 0 340 154" ${mini ? 'aria-hidden="true"' : `role="img" aria-label="${name} · ${steps[step][0]}"`}>${draw(step)}</svg>`;
}
function lessonFrame(key, step) {
  const [name, , , steps] = topics[key],
    [heading, caption] = steps[step];
  return `<div class="lesson-reading">
 <div class="diagram-paper">${lessonFigure(key, step)}</div>
 <div class="lesson-text" aria-live="polite"><small>${step + 1} / ${steps.length}</small><h3>${heading}</h3><p>${caption}</p></div></div>
 <div class="step-tabs" role="group" aria-label="${name} 그림 순서">${steps.map(([title], n) => `<button type="button" data-frame="${n}" aria-pressed="${step === n}"><span>${n + 1}</span>${title}</button>`).join("")}</div>`;
}
function lessonCard(r) {
  const key = topicKeys[r.title],
    related = topics[key][2];
  return `<details class="card illustrated-card" id="lesson-${key}" data-lesson="${key}" name="principle-lesson"><summary><span class="lesson-mini">${lessonFigure(key, 1, true)}</span><span><small>${escapeText(r.category)}</small><strong>${escapeText(r.title)}</strong></span></summary>
 <p class="lesson-intro">${escapeText(r.definition)}</p><div data-frames>${lessonFrame(key, 0)}</div>
 <div class="lesson-practice"><div><h3>우리 로봇에 적용하기</h3><p>${escapeText(r.application)}</p></div><div><h3>친구에게 설명하기</h3><p>${escapeText(r.question)}</p></div></div>
 <details class="supplement"><summary>더 알아보기</summary>${defs([
   ["필요한 이유", r.why],
   ["원리", r.principle],
   ["예시", r.example],
 ])}${r.source ? `<a class="text-link" href="${escapeText(r.source)}" target="_blank" rel="noopener noreferrer">${escapeText(r.sourceTitle)}</a>` : ""}</details>
 <div class="actions">${key === "lidar" ? '<a class="btn primary" href="lidar-explorer/index.html">라이다 탐사실 열기</a>' : ""}${["pi","ros"].includes(key) ? link("learn/jazzy", "Pi 5 첫 통신 실습 열기") : ""}${key === "esp" ? link("learn/controller", "KS5034 보드 모형과 DHT11 실험") : ""}${r.experiment ? experimentButton(r.experiment) : ""}${button(`data-term="${escapeText(r.title)}"`, "이 기술 설명하기", "secondary", "pen")}${button(`data-open-lesson="${related}"`, "이어서 보기 · " + topics[related][0], "text-link")}</div></details>`;
}
function revealLesson(key) {
  if (!Object.hasOwn(topics, key)) return;
  let card = document.getElementById("lesson-" + key);
  if (!card) {
    termFilter = "전체";
    render();
    card = document.getElementById("lesson-" + key);
  }
  card.open = true;
  card.querySelector("summary").focus({ preventScroll: true });
  card.scrollIntoView({ block: "start" });
}
document.addEventListener("click", (e) => {
  const step = e.target.closest("button[data-frame]");
  if (step) {
    const card = step.closest("[data-lesson]"),
      n = Number(step.dataset.frame);
    card.querySelector("[data-frames]").innerHTML = lessonFrame(
      card.dataset.lesson,
      n,
    );
    card.querySelector(`[data-frame="${n}"]`).focus({ preventScroll: true });
  }
  const link = e.target.closest("[data-open-lesson]");
  if (link) revealLesson(link.dataset.openLesson);
});
