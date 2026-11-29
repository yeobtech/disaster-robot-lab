// 사용법: node qa/check-browser.cjs [http://localhost:8765]
// 별도의 Chrome 임시 프로필에서 가명 자료만 사용한다.
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');

function getPlaywright() {
  const localRuntime = path.join(os.homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime',
    'dependencies', 'node', 'node_modules', 'playwright');
  for (const modulePath of [process.env.QA_PLAYWRIGHT, 'playwright', localRuntime].filter(Boolean)) {
    try { return require(modulePath); } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
    }
  }
  throw new Error('Playwright를 설치하거나 QA_PLAYWRIGHT에 설치 경로를 지정하세요.');
}

const origin = new URL(process.argv[2] || 'http://localhost:8765');
assert(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname), '로컬 검증용 주소를 입력하세요.');
const output = process.env.QA_OUTPUT || path.join(__dirname, 'screenshots');
const summary = [];
const ok = (message) => { summary.push(message); console.log('PASS', message); };
const localKey = 'physical-ai-lab.workspace.v1';
const stored = (page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), localKey);

// 화면 시험용 가상의 자료. 학생 데이터나 장비 실측값을 사용하지 않는다.
const journal = {
  title: 'QA · 샘플 거리 관찰', author: '학생 A', goal: '가장 가까운 샘플을 고른다.',
  work: '예시 세 방향의 거리를 비교했다.', learned: '각도를 알아야 방향을 정할 수 있다.',
  outcome: '일부 성공', next: '학생 B와 각도의 기준을 다시 그리기'
};
const task = {
  title: 'QA · 모의 거리 비교', owner: '학생 A', reviewer: '학생 B', minutes: '25',
  difficulty: '처음 해 봄', criteria: '동료가 같은 샘플에서 같은 방향을 고르면 성공', status: '완료'
};
const explanation = {
  title: 'QA · LiDAR의 방향', author: '학생 A', what: '빛으로 물체까지의 거리를 잰다.',
  why: '로봇 주위 공간을 알아야 한다.', how: '각 방향의 거리값을 모은다.',
  implement: '예시값을 종이에 표시했다.', verify: '친구가 같은 그림을 그리는지 보았다.',
  peer: '학생 B'
};
const peerReview = {
  peerPrediction: '앞 점을 20cm로 바꾸면 가장 가까워질 것이다.',
  peerObservation: '종이에 앞 1칸, 오른쪽 2칸이 됐다.', retell: '거리와 각도를 짝지으면 장애물이 어느 쪽인지 알 수 있다.'
};
const experiment = {
  title: 'QA · 모의 입력 바꾸기', author: '학생 A', hypothesis: '앞 거리만 짧아지면 표시도 바뀐다.',
  conditions: '첫 모임의 모의 데이터', method: '화면 예시를 읽고 종이에 두 번 표시한다.',
  variable: '정면의 거리 한 가지', expected: '정면점이 안쪽에 표시된다.', actual: '샘플로 두 점을 비교했다.',
  repeat: '동료가 같은 두 샘플로 다시 그린다.', evidence: '수첩 1쪽, 모의 입력 실습',
  status: '재현 확인'
};

async function keyboardVisit(page, url, targetLocator, expectedUrl) {
  await page.goto(url);
  const target = await targetLocator.elementHandle();
  let focused = false;
  for (let presses = 0; presses < 80 && !focused; presses++) {
    await page.keyboard.press('Tab');
    focused = await target.evaluate(node => document.activeElement === node);
  }
  assert(focused, '키보드 Tab으로 첫 행동에 접근할 수 있어야 합니다.');
  await page.keyboard.press('Enter');
  await page.waitForURL(expectedUrl);
  ok('키보드 Tab과 Enter로 홈의 첫 행동 실행');
}

async function checkInvalidBackup(page, fileLocator, storageKey, contents, readError) {
  const before = await page.evaluate(key => localStorage.getItem(key), storageKey);
  assert(before, '복구 검사 전에 실제로 저장한 브라우저 데이터가 있어야 합니다.');
  await fileLocator.setInputFiles({ name: 'research-test.json', mimeType: 'application/json',
    buffer: Buffer.from(contents, 'utf8') });
  await readError();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), before,
    '유효하지 않은 가져오기가 기존 저장본을 덮어썼습니다.');
}

async function fillRecord(page, fields) {
  for (const [name, value] of Object.entries(fields)) {
    const control = page.locator('dialog[open] [name="' + name + '"]');
    if (await control.evaluate(node => node.tagName === 'SELECT')) {
      await control.selectOption(value);
    } else {
      await control.fill(value);
    }
  }
}

async function saveRecord(page) {
  await page.getByRole('dialog').getByRole('button', { name: '저장', exact: true }).click();
  await page.locator('dialog[open]').waitFor({ state: 'hidden', timeout: 4000 });
}

async function exportBackup(page, button) {
  const pending = page.waitForEvent('download');
  await button.click();
  const download = await pending;
  assert.match(download.suggestedFilename(), /\.json$/i, '백업 확장자');
  assert.equal(await download.failure(), null);
  const backup = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
  assert.deepEqual(backup, await stored(page), '내보낸 파일이 현재 기록과 달라요.');
  return backup;
}

async function confirmAction(page, decide, action) {
  const pending = page.waitForEvent('dialog');
  const click = action();
  const dialog = await pending;
  assert.equal(dialog.type(), 'confirm');
  await dialog[decide ? 'accept' : 'dismiss']();
  await click;
}

async function studentFlow(page, context) {
  const main = page.locator('main');
  const navigate = async (name) => {
    await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
    await main.getByRole('heading', { name, exact: true, level: 1 }).waitFor();
  };
  const startRecord = (name) => main.getByRole('button', { name, exact: true }).click();
  const editRecord = async (title) => {
    const card = main.locator('details').filter({ hasText: title });
    await card.locator(':scope > summary').click();
    await card.getByRole('button', { name: '기록 수정' }).click();
  };
  const submit = () => page.getByRole('dialog').getByRole('button', { name: '저장', exact: true }).click();
  const formError = () => page.locator('#form-error').innerText();
  const invalidContains = async (fragment) => {
    await submit();
    assert((await formError()).includes(fragment), '미충족 조건 안내 ' + fragment);
  };
  await keyboardVisit(page, origin.href, main.getByRole('link', { name: '첫 모임 시작하기' }), '**/#start');
  const firstCheck = main.getByRole('checkbox').first();
  await firstCheck.check();
  await page.reload();
  assert(await firstCheck.isChecked());
  await page.screenshot({ path: path.join(output, 'first-meeting.png'), animations: 'disabled', fullPage: true });
  ok('첫 모임 1개 체크 후 새로고침해도 유지');

  await navigate('역할 및 업무');
  await startRecord('업무 추가');
  await fillRecord(page, { ...task, reviewer: '학생 A' });
  await invalidContains('다른 검토자');
  await fillRecord(page, { reviewer: '학생 B' });
  await invalidContains('증거');
  await fillRecord(page, { status: '검증 대기' });
  await saveRecord(page);
  assert.equal((await stored(page)).tasks[0].status, '검증 대기');
  await page.getByRole('button', { name: '업무 보기·수정' }).click();
  await fillRecord(page, { result: '모의 입력과 그림이 일치', evidence: '샘플 수첩 1쪽', status: '완료' });
  await invalidContains('검토자');
  await fillRecord(page,{reviewTest:'앞 거리 변경 후 다시 그렸다.',reviewObservation:'앞 한 칸이 가장 짧았다.'});
  await saveRecord(page);
  assert.equal((await stored(page)).tasks[0].status, '완료');
  ok('업무 작성·수정, 동일 주담당/검토자 금지, 결과·증거 없는 완료 차단');
  const firstTaskId = (await stored(page)).tasks[0].id;
  await startRecord('업무 추가');
  await fillRecord(page, { title: 'QA · 다음 모의 실습', owner: '학생 C', reviewer: '학생 B', minutes: '45',
    depends: firstTaskId, criteria: '점검표 확인', status: '막힘' });
  await invalidContains('막힌 이유');
  await fillRecord(page, { blocked: '동료의 샘플 파일을 기다림' });
  await saveRecord(page);
  const taskCard = (name) => main.locator('.work-card').filter({ has: page.getByText(name, { exact: true }) });
  await taskCard(task.title).getByRole('button').click();
  await page.getByRole('button', { name: '이 기록 삭제' }).click();
  assert.match(await formError(), /선행 업무/);
  await page.getByRole('button', { name: '취소', exact: true }).click();
  ok('업무의 선행 관계 저장과 선행 업무 삭제 차단, 막힘 사유 요구');

  await navigate('기술 학습실');
  await startRecord('기술 설명 작성');
  await fillRecord(page, { ...explanation, peer: '학생 A' });
  await invalidContains('다른 학생');
  await fillRecord(page, { peer: '학생 B' });
  await saveRecord(page);
  await page.reload();
  await main.locator("details.card").filter({hasText: explanation.title}).locator(":scope > summary").click();
  await main.getByRole("button",{name:"학생 B · 동료 재설명"}).click();
  await fillRecord(page,{retell:"잘 알겠어요."});
  await invalidContains("예측");
  await fillRecord(page,peerReview); await saveRecord(page); await page.reload();
  assert.equal((await stored(page)).explanations[0].retell, peerReview.retell);
  assert.match(await main.innerText(), /동료로서 재설명 1건/);
  ok('학생 A의 기술 설명과 학생 B의 재설명 작성·새로고침 유지');

  await navigate('연구 일지');
  await startRecord('일지 작성');
  await fillRecord(page, journal);
  await saveRecord(page);
  await editRecord(journal.title);
  const amendedTitle = journal.title + ' <b>수정본</b>';
  await fillRecord(page, { title: amendedTitle });
  await saveRecord(page);
  assert.equal(await main.locator('summary b').count(), 0);
  assert.match(await main.innerText(), /<b>수정본<\/b>/);
  ok('일지 작성·수정과 입력 문자열 그대로 표시');

  await navigate('실험 기록');
  await startRecord('실험 작성');
  await fillRecord(page, { ...experiment, evidence: '' });
  await invalidContains('증거');
  await fillRecord(page, { evidence: experiment.evidence });
  await invalidContains('다른 학생');
  await fillRecord(page,{observer:'학생 B',trials:'2',successes:'3',retest:'두 번 모두 한 칸'});
  await invalidContains('횟수');
  await fillRecord(page,{trials:'1',successes:'1'});
  await invalidContains('성공 한 번');
  await fillRecord(page,{trials:'3',successes:'2'});
  await invalidContains('부분 재현');
  await fillRecord(page,{trials:'2',successes:'2'});
  await saveRecord(page);
  await page.reload();
  assert.equal((await stored(page)).experiments[0].actual, experiment.actual);
  ok('실험 재현 근거 요구, 결과 저장·새로고침 유지');

  await navigate('교사 안내');
  assert.match(await main.innerText(), /필수 0 \/ 8 단계 검증 완료/);
  assert.match(await main.innerText(), /내 설명 1건/);
  assert.match(await main.innerText(), /예상 45분/);
  assert.match(await main.innerText(), /검토할 업무 1건/);
  await main.getByRole('button', { name: '역할 조정' }).first().click();
  await fillRecord(page, { role: '센서·로봇 제어', interest: '다음에는 학생 C와 교대' });
  await saveRecord(page);
  await page.reload();
  assert.match(await main.innerText(), /다음에는 학생 C와 교대/);
  await page.screenshot({ path: path.join(output, 'teacher-sample.png'), animations: 'disabled', fullPage: true });
  ok('교사 화면에서 제작/설명 현황 구분, 학생 역할 재배분 저장');

  await navigate('제작 로드맵');
  await main.getByRole('button', { name: '단계 기록 수정' }).first().click();
  await fillRecord(page, { status: '완료', owner: '지도교사' });
  await invalidContains('증거');
  await fillRecord(page, { result: 'QA 모의 점검', evidence: 'QA 전용 점검표 1쪽' });
  await saveRecord(page);
  assert.equal((await stored(page)).stages[0].status, '완료');
  await navigate('발표 준비');
  await startRecord('발표 초안 편집');
  await fillRecord(page, { tech: 'QA 모의 거리 스캔', process: '두 방향 표시', mistakes: '방향 기준을 반대로 표시함',
    proof: '첫 모임 가상 수첩', limits: '실물이 없는 모의 시험', future: '동일 조건 반복' });
  await saveRecord(page);
  assert.match(await main.innerText(), /실물이 없는 모의 시험/);
  await navigate('제작 파일');
  await startRecord('파일 경로 등록');
  await fillRecord(page, { title: '샘플 BOM 항목', type: 'BOM', path: 'hardware/bom/sample.csv',
    version: 'v0', owner: '학생 C', origin: '교사 제공' });
  await saveRecord(page);
  assert.match(await main.innerText(), /샘플 BOM 항목/);
  ok('단계 완료 증거 요구, 발표 초안 저장, 제작 파일 메타데이터 등록');

  await navigate('백업 관리');
  const backup = await exportBackup(page, main.getByRole('button', { name: 'JSON 내보내기' }));
  const restore = main.locator('input[type=file]');
  const inputPayload = { name: 'valid-test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) };
  const rejected = (msg) => () => main.locator('#import-msg').filter({ hasText: msg }).waitFor();
  await checkInvalidBackup(page, restore, localKey, '{', rejected('JSON 문법'));
  await checkInvalidBackup(page, restore, localKey, JSON.stringify({ ...backup, schemaVersion: 0 }), rejected('버전 1'));
  const wrongPeer = structuredClone(backup);
  wrongPeer.tasks[0].reviewer = wrongPeer.tasks[0].owner;
  await checkInvalidBackup(page, restore, localKey, JSON.stringify(wrongPeer), rejected('다른 검토자'));
  ok('내보낸 JSON이 저장 원본과 일치, 잘못된 문법/스키마/담당 관계의 가져오기에서 기존 데이터 보존');

  await navigate('연구 일지');
  await editRecord(amendedTitle);
  const remove = () => page.getByRole('button', { name: '이 기록 삭제' }).click();
  await confirmAction(page, false, remove);
  assert.equal((await stored(page)).journals.length, 1);
  await confirmAction(page, true, remove);
  assert.equal((await stored(page)).journals.length, 0);
  await navigate('역할 및 업무');
  await taskCard('QA · 다음 모의 실습').getByRole('button').click();
  await confirmAction(page, true, remove);
  await taskCard(task.title).getByRole('button').click();
  await confirmAction(page, true, remove);
  assert.equal((await stored(page)).tasks.length, 0);
  ok('일지 삭제 취소/확정, 업무 삭제 확정');

  await navigate('백업 관리');
  const beforeRestore = await stored(page);
  await confirmAction(page, false, () => restore.setInputFiles(inputPayload));
  assert.deepEqual(await stored(page), beforeRestore);
  await confirmAction(page, true, () => restore.setInputFiles(inputPayload));
  await main.getByText('백업을 복원했습니다.').waitFor();
  assert.deepEqual(await stored(page), backup);
  ok('백업 덮어쓰기 취소 후 보존, 승인 후 삭제했던 기록까지 복원');

  await navigate('제작 파일');
  const downloads = await main.locator('a[download]').evaluateAll(links => links.map(link => link.href));
  assert.equal(downloads.length, 3);
  for (const href of downloads) {
    const response = await context.request.get(href);
    assert.equal(response.status(), 200, href);
    assert((await response.body()).length > 0);
  }
  ok('제작 파일의 실제 다운로드 링크 요청 성공');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  assert.equal(await page.locator('[data-menu]').getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[data-menu]').getAttribute('aria-expanded'), 'false');
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await navigate('연구 일지');
  await startRecord('일지 작성');
  const dialog = page.getByRole('dialog');
  const geom = await dialog.boundingBox();
  assert(geom.x >= 0 && geom.x + geom.width <= 391);
  await dialog.getByRole('button', { name: '저장' }).scrollIntoViewIfNeeded();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  ok('휴대폰 메뉴 열기·Escape·메뉴 이동, 입력창과 저장 버튼 접근');
}

async function armAndTeamFlow(page,context) {
  const go=async target=>{await page.goto(new URL("#"+target,origin).href);await page.waitForFunction(route=>document.querySelector('nav [aria-current]')?.hash==='#'+route,target.split('/')[0]);};
  const dlg=page.getByRole('dialog');
  const backup=await stored(page);
  assert.equal(backup.settings.size,"4");
  const legacy={...structuredClone(backup),schemaVersion:1,stages:backup.stages.slice(0,7),roles:backup.roles.slice(0,3)};
  for (const [kind,keys] of Object.entries({tasks:["priorVerdict","reviewTest","reviewObservation"],experiments:["priorVerdict","observer","trials","successes","retest"],explanations:["peerPrediction","peerObservation"]}))
    for (const row of legacy[kind]) for (const key of keys) delete row[key];
  delete legacy.settings; delete legacy.history;
  for(const r of legacy.explanations)delete r.taskId;
  for(const r of legacy.journals)delete r.handoff;
  legacy.stages[6]={owner:"학생 C",status:"진행 중",result:"구판 도전 단계",evidence:""};
  const oldPage=await context.newPage();
  await oldPage.goto(origin.href);
  await oldPage.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[localKey,legacy]);
  await oldPage.reload();await oldPage.getByText('학생 4명 · 지도교사 1명').waitFor();
  assert.equal((await stored(oldPage)).schemaVersion,1);
  await oldPage.close();
  // Restore the content changed in this isolated context through the actual import UI.
  await page.reload();await go("backup");
  const restore=page.locator('#restore');
  const payload={name:'v1.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))};
  await confirmAction(page,true,()=>restore.setInputFiles(payload));await page.getByText('백업을 복원했습니다.',{exact:true}).first().waitFor();
  const migrated=await stored(page);
  assert.equal(migrated.schemaVersion,3);
  assert.equal(migrated.experiments[0].priorVerdict,"재현 확인");
  assert.equal(migrated.experiments[0].status,"검증 대기");
  assert.deepEqual(migrated.stages.slice(0,7),legacy.stages);
  assert.deepEqual(migrated.roles.slice(0,3),legacy.roles);
  assert.equal(migrated.roles.length,5);assert.equal(migrated.stages.length,9);
  assert.equal(migrated.stages[7].status,'미시작');assert.equal(migrated.stages[8].status,'미시작');
  assert.equal(migrated.explanations[0].taskId,'');assert.equal(migrated.journals[0].handoff,'미정');
  ok('구판 3인 브라우저 기록 열기와 JSON 복원, 기존 단계·역할 보존 및 신규 실험 초기화');

  await go("start");await page.getByRole('button',{name:'인원·규칙 편집'}).click();
  await fillRecord(page,{size:'5',rules:'도움이 필요하면 관찰 결과부터 말한다.'});await saveRecord(page);
  await go("teacher");await page.reload();await page.getByText('학생 5명 · 지도교사 1명').waitFor();
  assert((await page.locator('main').innerText()).includes('도움이 필요하면'));
  await page.locator('article').filter({has:page.getByRole('heading',{name:'학생 E',exact:true})}).getByRole('button',{name:'역할 조정'}).click();
  await fillRecord(page,{role:'로봇팔·집게',interest:'다음에는 D와 바꿔 보자.'});await saveRecord(page);
  const change=(await stored(page)).history.at(-1);assert.equal(change.author,'학생 E');assert.equal(change.before,'공동 체험');assert.equal(change.after,'로봇팔·집게');
  ok('4인 기본값·5인 전환, 첫 모임 팀 규칙과 학생 E 역할 교대 이력 저장');

  await go('roadmap/7');
  const roadmapCards=page.locator('main details');
  const names=await roadmapCards.locator('summary strong').allTextContents();
  assert.deepEqual(names.slice(1,4),['원격 조종','로봇팔 관절을 하나씩 움직이기','집게로 가벼운 물체 집기']);
  await page.getByRole('link',{name:'로봇팔 원리 배우기',exact:true}).click();
  await page.waitForURL('**/#learn/arm');
  for (const [topic,lab] of [['로봇팔 관절과 위치 제어','관절 제어 실험 기록하기'],['집게의 접촉과 마찰','집게 실험 기록하기']]){
    await go('learn/arm');
    const card=page.locator('main details').filter({has:page.locator('summary strong').getByText(topic,{exact:true})});
    await card.locator(':scope > summary').click();
    await card.getByRole('button',{name:lab}).click();
    assert((await dlg.locator('[name="method"]').inputValue()).length>12);
    for (const field of ['hypothesis','expected','actual','evidence'])assert.equal(await dlg.locator('[name="'+field+'"]').inputValue(),'');
    assert.equal(await dlg.locator('[name="status"]').inputValue(),'계획');
    await fillRecord(page,{author:'학생 E',hypothesis:'QA 종이 모의 조건',expected:'QA 학생이 작성한 예상'});
    await saveRecord(page);await page.waitForURL('**/#experiments');await page.reload();
    assert.equal((await stored(page)).experiments.at(-1).author,'학생 E');
  }
  ok('원격 조종→1A→1B 순서, 두 원리 카드에서 실험 작성·저장·목록 재조회');

  await go('tasks');const item=page.locator('.work-card').filter({has:page.getByText(task.title,{exact:true})});
  await item.locator('summary').click();await item.getByRole('button',{name:'이 업무 설명하기'}).click();
  await fillRecord(page,{...explanation,author:'학생 D',peer:'학생 E'});await saveRecord(page);
  const linked=(await stored(page)).explanations.at(-1);
  assert.equal(linked.taskId,(await stored(page)).tasks.find(t=>t.title===task.title).id);
  await item.locator('summary').click();await item.getByRole('button',{name:'설명 열기'}).click();assert.equal(await dlg.locator('[name="peer"]').inputValue(),'학생 E');await page.keyboard.press('Escape');
  await go('journals');await page.getByRole('button',{name:'일지 작성'}).click();
  await fillRecord(page,{...journal,author:'학생 E',handoff:'학생 D',next:'다음 모임에 관절 위치를 대조한다.'});await saveRecord(page);
  await go('teacher');await page.getByText(/모임별 업무 인계 · 1건/).click();assert((await page.locator('main').innerText()).includes('학생 E → 학생 D'));
  ok('담당 업무에서 기술 설명·동료 재설명 열기, 학생 E→D 다음 행동 인계');
  await go('learn/arm');await page.locator('main details summary').first().click();
  await page.locator('#toast.visible').waitFor({state:'hidden'});
  await page.locator('main details[open]').first().screenshot({path:path.join(output,'arm-learning.png')});
}

async function layout(page, width, routes) {
  await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
  for (const [index, route] of routes.entries()) {
    await page.goto(route);
    await page.waitForFunction(() => document.querySelector('nav [aria-current]')?.hash === location.hash &&
      document.querySelector('main h1')?.textContent === document.querySelector('nav [aria-current]')?.textContent);
    const { viewport, content } = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    assert(content <= viewport + 1, '가로 넘침 ' + route + ' ' + content + '/' + viewport);
    if (index === 0 && (width === 390 || width === 1440)) {
      await page.screenshot({ path: path.join(output, width === 390 ? 'home-mobile.png' : 'home-desktop.png'),
        animations: 'disabled' });
    }
  }
  ok(width + 'px 너비에서 ' + routes.length + '개 화면 문서 가로 넘침 없음');
}

async function illustratedLearning(page,context) {
  await page.goto(new URL("#learn",origin).href);
  const scene=page.locator(".robot-scene svg");
  await scene.waitFor();
  const geometry=()=>scene.locator('path').evaluateAll(paths=>paths.map(p=>p.getAttribute("d")).join(""));
  assert((await geometry()).length>5000);
  const original=await geometry();
  await page.locator("[data-spread]").focus();await page.keyboard.press("End");
  assert.equal(await page.locator("[data-spread]").inputValue(),"100");
  assert.notEqual(original,await geometry());
  const withinView=await scene.locator(':scope > path').evaluateAll(paths=>paths.every(p=>{
    const b=p.getBBox();return b.x>=-330 && b.x+b.width<=330 && b.y>=-175 && b.y+b.height<=175;
  }));assert(withinView,'분해 상태에서도 팔과 바퀴가 잘리지 않아야 합니다.');
  const exploded=await geometry();
  await page.locator('[data-turn="right"]').click();assert.notEqual(exploded,await geometry());
  await page.locator('[data-model-reset]').click();assert.equal(original,await geometry());
  await page.locator('[data-part="lidar"]').click();
  assert.match(await page.locator('.part-copy').innerText(),/LiDAR 원리 보기/);
  await page.locator('[data-spread]').focus();await page.keyboard.press("End");
  await page.locator('.robot-explorer').screenshot({path:path.join(output,'robot-exploded.png')});
  // Capture the selected part via raycasting by clicking a real painted face.
  const hit=await scene.evaluate(svg=>{
   const faces=[...svg.querySelectorAll("path")].reverse();
   for(const p of faces){
    const box=p.getBBox(),ctm=p.getScreenCTM();
    const pos=new DOMPoint(box.x+box.width/2,box.y+box.height/2);
    if(box.width<3 || box.width>75 || !p.isPointInFill(pos)) continue;
    const point=pos.matrixTransform(ctm);
    if(document.elementFromPoint(point.x,point.y)===p)return {x:point.x,y:point.y};
   }
  });
  assert(hit);await page.locator('[data-part="hat"]').click();
  await page.mouse.click(hit.x,hit.y);
  assert.notEqual(await page.locator('[data-part][aria-pressed=true]').getAttribute('data-part'),'hat');
  await page.locator('[data-part="lidar"]').click();
  await page.locator('.part-copy [data-open-lesson="lidar"]').click();
  await page.locator('#lesson-lidar[open]').waitFor();
  ok('3D 모형 실제 면 선택, 분해·회전·원상복귀 및 부품에서 원리 카드 이동');

  await page.locator('#term-filter').selectOption("전체");
  const cards=page.locator('details[data-lesson]');assert.equal(await cards.count(),16);
  for(const card of await cards.all()){
   await card.locator(':scope > summary').click();
   const frames=new Set();
   const radii=[];
   for(let n=0;n<3;n++){
    await card.locator(`[data-frame="${n}"]`).click();
    assert.equal(await card.locator(`[data-frame="${n}"]`).getAttribute('aria-pressed'),"true");
    if (await card.getAttribute("id") === "lesson-joint") {
      const radius = await card.locator(".diagram-paper svg line[stroke-width='10']").evaluate(line => line.getTotalLength());
      radii.push(radius);
      assert(Math.max(...radii)-Math.min(...radii)<0.01, "회전 중 축과 손끝 사이 길이 보존");
    }
    frames.add(await card.locator(".diagram-paper svg").innerHTML());
    assert((await card.locator(".lesson-text p").innerText()).length>=15);
   }
   assert.equal(frames.size,3);
  }
  ok('용어 16개의 그림·설명 48단계 전환 및 각 그림 변화 확인');

  await page.setViewportSize({width:390,height:844});await page.goto(new URL("#learn/arm",origin).href);
  await page.locator('#lesson-grip > summary').click();await page.locator('#lesson-grip [data-frame="2"]').focus();
  await page.keyboard.press("Enter");
  await page.locator('#lesson-grip [data-frame="2"][aria-pressed=true]').waitFor();
  await page.locator('#lesson-grip').screenshot({path:path.join(output,'grip-mobile.png')});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('[data-part="esp"]').click();
  await page.locator('.part-copy [data-open-lesson="uart"]').click();
  await page.locator('#lesson-uart[open]').waitFor();
  assert.equal(await page.locator('#term-filter').inputValue(),'전체');
  ok('모바일에서 그림 키보드 이동, 다른 분야 원리로 이동, 카드 가로 넘침 없음');

  const off=await context.newPage();
  const external=[];
  await off.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin.origin){external.push(r.request().url());return r.abort()}return r.continue()});
  await off.goto(new URL("#learn",origin).href);await off.locator('.robot-scene svg path').first().waitFor({state:'attached'});
  assert.deepEqual(external,[]);
  await off.route('**/assets/lab-three.js',r=>r.abort());await off.reload();await off.locator('.explorer-tools[hidden]').waitFor({state:'attached'});
  await off.locator('.part-copy [data-open-lesson="joint"]').click();await off.locator('#lesson-joint[open] [data-frame="2"]').click();
  await off.close();ok('외부 요청 없이 3D 표시, 3D 파일 실패 시 부품 목록과 그림 수업 이용');
}

async function boardAndPolicy(page) {
  const go = hash => page.goto(new URL("#" + hash,origin).href);
  await page.setViewportSize({width:1280,height:900});
  await go("resources");
  const resource = page.locator("details.card").filter({hasText:"Keyestudio KS5034 · ESP32-S3 Pro 보드와 핀 배치"});
  await resource.locator("summary").click();
  await resource.getByRole("link",{name:"우리 보드 모형과 센서 실험"}).click();
  const board=page.locator("ks-board-lesson"), dialog=page.locator("dialog[open]");
  for (const view of ["back","top","front"]) {
    await board.locator('[data-view="'+view+'"]').click();
    await board.locator(".board-visual img").evaluate(img=>img.decode());
    assert((await board.locator(".board-visual img").getAttribute("src")).includes(view));
  }
  await board.locator("[data-rotate]").click();
  await board.locator("canvas:visible").waitFor();
  await page.waitForFunction(()=>Boolean(document.querySelector("ks-board-lesson")?.model));
  await board.locator('[data-view="top"]').click();
  await board.screenshot({path:path.join(output,"ks-board.png")});
  await board.locator("details summary").click();
  await board.locator("[data-wire-pin]").selectOption("40");
  assert.match(await board.locator("[data-pin-feedback]").innerText(),/다시 살펴/);
  await board.locator("[data-code-pin]").selectOption("40");
  assert.match(await board.locator("[data-pin-feedback]").innerText(),/서로 맞아요/);
  assert.match(await board.locator(".wiring-map svg").getAttribute("aria-label"), /GPIO40/);
  await board.locator("details").screenshot({path:path.join(output,"dht-wiring.png")});
  await board.locator("[data-arm-experiment=sensor]").click();
  assert.match(await dialog.locator("[name=conditions]").inputValue(),/DATA는 GPIO40, 코드의 DATA_PIN은 40/);
  assert.equal(await dialog.locator("[name=actual]").inputValue(),"");
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:360,height:800});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const fallback = await page.context().newPage();
  await fallback.route("**/assets/ks-board-runtime.js", request=>request.abort());
  await fallback.goto(new URL("#learn/controller",origin).href);
  await fallback.locator("[data-rotate]").click();
  await fallback.getByRole("button",{name:"3D 사용 불가 · 그림으로 보기"}).waitFor();
  await fallback.locator('[data-view="back"]').click();
  await fallback.locator(".board-visual img").evaluate(img=>img.decode());
  await fallback.close();
  ok("KS5034 자료실에서 3D 모형·세 방향 열기, DHT11 핀 불일치와 일치 판별, 선택한 조건을 빈 실험 기록으로 이동");
  await page.setViewportSize({width:1280,height:900});
  await go("learn");
  await page.getByRole("link",{name:"우리 팔의 학습 방법 · LeRobot과 ACT"}).click();
  await page.waitForURL("**/#learn/policy");
  await page.getByRole("heading",{name:"우리 팀의 첫 로봇팔 학습 · ACT"}).waitFor();
  assert.equal(await page.locator("details[data-lesson]").count(),2);
  for (const [topic,template] of [["lerobot","demo"],["act","act"]]) {
    const card=page.locator("#lesson-"+topic);
    await card.locator(":scope > summary").click();
    await card.locator('[data-frame="2"]').click();
    if(topic==="act") await card.screenshot({path:path.join(output,"act-lesson.png")});
    await card.locator("[data-arm-experiment="+template+"]").click();
    assert.match(await dialog.locator("[name=title]").inputValue(),topic==="act"?/ACT/:/LeRobot/);
    assert.equal(await dialog.locator("[name=actual]").inputValue(),"");
    if(topic==="act") {
      await fillRecord(page,{author:"학생 A",actual:"화면 시험용 가상 비교",hypothesis:"가상 비교",expected:"화면 시험",evidence:"가상 시험 기록"});
      await saveRecord(page);
      assert.match((await stored(page)).experiments.at(-1).title,/ACT/);
    } else await page.keyboard.press("Escape");
  }
  ok("LeRobot 시범·ACT 비교 수업에서 실험 전환, 가명 학생의 ACT 예시 기록 저장");
}

async function main() {
  await fs.mkdir(output, { recursive: true });
  const browser = await getPlaywright().chromium.launch({ channel: process.env.QA_CHANNEL || 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
  console.log('Chrome', browser.version());
  try {
    const context = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin.href);
    await page.waitForFunction(() => document.querySelector('main')?.innerText.trim().length > 20);
    const navigation = await page.locator('nav a[href]').evaluateAll(links => links.map(link => link.href));
    const routes = [...new Set(navigation.filter(url => new URL(url).origin === origin.origin))];
    assert(routes.length >= 12, '메뉴 화면 경로 누락');
    for (const width of [1440, 768, 390]) await layout(page, width, routes);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(origin.href);
    await studentFlow(page, context);
    await layout(page, 320, routes);
    await page.setViewportSize({width:1440,height:900});
    await armAndTeamFlow(page,context);
    await illustratedLearning(page,context);
    await boardAndPolicy(page);
    assert.deepEqual(errors, [], '브라우저 실행 오류');
    ok('검증 중 브라우저의 처리되지 않은 자바스크립트 오류 0건');
    console.log('총', summary.length, '검사 통과');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
