/* 여행 공금 지갑 — 스토어 배포용 스모크 테스트 (jsdom)
 *
 *   ① 첫 실행: 예시 데이터 없이 빈 상태(일행·환전·지출·정산 0) + 사용법 안내 표시
 *   ② '시작하기'를 누르면 안내가 즉시 사라지고, 새로고침해도 다시 뜨지 않는다 (? 버튼으로는 다시 볼 수 있다)
 *   ③ 새 여행·멤버·지출·정산·환전·더치페이·만남·한/EN 전환이 정상 동작한다
 *
 *   실행: npm test   (jsdom 필요: npm install)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '..', 'www', 'index.html'), 'utf8');

let passed = 0;
const failed = [];
function ok(cond, msg) {
  if (cond) { passed++; return true; }
  failed.push(msg);
  console.log('  ✗ ' + msg);
  return false;
}
function eq(actual, expected, msg) {
  return ok(actual === expected, msg + ' — 기대 ' + JSON.stringify(expected) + ', 실제 ' + JSON.stringify(actual));
}
function has(hay, needle, msg) {
  return ok(String(hay).indexOf(needle) !== -1, msg + ' — "' + needle + '" 없음');
}
function notHas(hay, needle, msg) {
  return ok(String(hay).indexOf(needle) === -1, msg + ' — "' + needle + '" 가 있음');
}

function snapshot(win) {
  const out = {};
  for (let i = 0; i < win.localStorage.length; i++) {
    const k = win.localStorage.key(i);
    out[k] = win.localStorage.getItem(k);
  }
  return out;
}

/* 화면에 실제로 보이는 글자만 — <script>·<style> 안의 사전·예시 데이터는 뺀다 */
function visibleText(doc) {
  const clone = doc.body.cloneNode(true);
  clone.querySelectorAll('script,style,template').forEach((el) => el.remove());
  return clone.textContent;
}

async function open(seed = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => {
    const m = e.message || String(e);
    /* jsdom이 구현하지 않는 브라우저 API는 앱 오류가 아니다 */
    if (m.indexOf('Not implemented:') !== -1) return;
    errors.push(m);
  });
  vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
  const dom = new JSDOM(html, {
    url: 'https://travelpool.app/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(win) {
      for (const [k, v] of Object.entries(seed)) win.localStorage.setItem(k, v);
    }
  });
  await new Promise((r) => setTimeout(r, 40));
  return { dom, win: dom.window, doc: dom.window.document, errors };
}

function $(doc, sel) { return doc.querySelector(sel); }
function input(win, el, value) {
  el.value = value;
  el.dispatchEvent(new win.Event('input', { bubbles: true }));
}
function primary(doc) {
  const btns = Array.prototype.slice.call(doc.querySelectorAll('#sheetBody .btn.primary'));
  return btns[btns.length - 1];
}

/* ------------------------------------------------------------------ */
/* ① 첫 실행 — 빈 상태 + 사용법 안내                                    */
/* ------------------------------------------------------------------ */
console.log('\n[1] 첫 실행: 빈 상태와 사용법 안내');
const t1 = await open();
const d1 = t1.doc;
const s1 = snapshot(t1.win);

eq($(d1, '#onboard').hidden, false, '첫 실행에 사용법 안내가 보인다');
has($(d1, '#onboard').textContent, '일행과 공금 세팅', '안내 1단계(일행·공금)');
has($(d1, '#onboard').textContent, '쓸 때마다 톡톡 기록', '안내 2단계(지출 기록)');
has($(d1, '#onboard').textContent, '1원 단위 자동 정산', '안내 3단계(정산)');
has($(d1, '#onboard').textContent, '환전·더치페이 탭', '안내에 환전·더치페이 언급');
eq($(d1, '#btnOnboardGo').textContent, '시작하기', '안내 버튼 문구');

eq($(d1, '#memberCount').textContent, '0', '일행 0명');
eq($(d1, '#fundCount').textContent, '0', '환전 기록 0건');
eq($(d1, '#expenseCount').textContent, '0', '지출 0건');
eq($(d1, '#stubHead').textContent, '0명', '정산 인원 0명');
eq($(d1, '#poolTotal').textContent, '0₫', '남은 공금 0');
eq($(d1, '#tripMeta').textContent, '0명', '여행 메타 0명');
has($(d1, '#memberList').textContent, '일행이 없어요', '일행 빈 상태 문구');
has($(d1, '#fundList').textContent, '아직 환전 기록이 없어요', '환전 빈 상태 문구');
has($(d1, '#expenseList').textContent, '지출이 아직 없어요', '지출 빈 상태 문구');
has($(d1, '#settleBox').textContent, '멤버가 있어야', '정산 빈 상태 문구');
eq($(d1, '#demoHint'), null, '예시 여행 안내 카드 없음');

notHas(visibleText(d1), '영석', '예시 멤버 이름(영석)이 화면에 없다');
notHas(visibleText(d1), '호치민', '예시 여행 이름(호치민)이 화면에 없다');
notHas(visibleText(d1), '쌀국수', '예시 지출(쌀국수)이 화면에 없다');

ok(s1.seen_onboarding == null, '안내를 아직 닫지 않은 상태');
const tripStored = JSON.parse(s1['tp_v2_trip'] || '{}');
eq(tripStored.name, '', '저장된 여행 이름이 비어 있다');
eq(!!tripStored.demo, false, '예시 여행(demo) 플래그 없음');
ok(!s1['tp_v2_members'] || JSON.parse(s1['tp_v2_members']).length === 0, '저장된 일행 비어 있음');
ok(!s1['tp_v2_expenses'] || JSON.parse(s1['tp_v2_expenses']).length === 0, '저장된 지출 비어 있음');
ok(!s1['tp_v2_funding'] || JSON.parse(s1['tp_v2_funding']).length === 0, '저장된 환전 기록 비어 있음');
eq(t1.errors.length, 0, '첫 실행 JS 오류 없음');

/* 빈 상태에서 네 탭을 모두 열어 봐도 오류가 없다 */
['fx', 'split', 'meet', 'pool'].forEach(function (tab) {
  $(d1, '.tab[data-tab="' + tab + '"]').click();
  ok($(d1, '#view-' + tab).hidden === false, '빈 상태에서도 ' + tab + ' 탭이 열린다');
});
has($(d1, '#dutList').textContent, '담긴 지출이 없어요', '더치페이 빈 상태 문구');
has($(d1, '#spotList').textContent, '밀레니엄홀', '만남 탭은 공항 안내를 그대로 보여 준다');
eq(t1.errors.length, 0, '빈 상태 탭 이동 JS 오류 없음');

/* ------------------------------------------------------------------ */
/* ② 버튼을 누르면 사라지고 다시 뜨지 않는다                             */
/* ------------------------------------------------------------------ */
console.log('\n[2] 안내 닫기 · 새로고침 · 다시 보기');
$(d1, '#btnOnboardGo').click();
eq($(d1, '#onboard').hidden, true, "'시작하기'를 누르면 안내가 즉시 사라진다");
eq(t1.win.localStorage.getItem('seen_onboarding'), '1', 'seen_onboarding 저장');
eq(t1.doc.body.classList.contains('guide-open'), false, '스크롤 잠금 해제');

const store1 = snapshot(t1.win);
const t2 = await open(store1);
eq($(t2.doc, '#onboard').hidden, true, '새로고침해도 안내가 다시 뜨지 않는다');
eq(t2.errors.length, 0, '두 번째 실행 JS 오류 없음');

$(t2.doc, '#btnGuide').click();
eq($(t2.doc, '#onboard').hidden, false, '? 버튼으로 안내를 다시 볼 수 있다');
eq($(t2.doc, '#btnOnboardGo').textContent, '확인', '다시 볼 때 버튼은 확인');
$(t2.doc, '#btnOnboardGo').click();
eq($(t2.doc, '#onboard').hidden, true, '확인을 누르면 닫힌다');

/* 기록이 이미 있는 기기(예전에 설치해 쓰던 폰)에서는 안내가 기록을 가리지 않는다 */
const seeded = {};
Object.assign(seeded, store1);
delete seeded.seen_onboarding;
seeded['tp_v2_members'] = JSON.stringify([{ id: 'm1', name: '나', treasurer: true }]);
const t2b = await open(seeded);
eq($(t2b.doc, '#onboard').hidden, true, '기록이 있으면 첫 실행 안내를 띄우지 않는다');
eq($(t2b.doc, '#memberCount').textContent, '1', '기존 기록은 그대로 읽는다');

/* ------------------------------------------------------------------ */
/* ③ 새 여행 · 멤버 · 지출 · 정산                                       */
/* ------------------------------------------------------------------ */
console.log('\n[3] 새 여행 · 일행 · 지출 · 정산');
const d2 = t2.doc;
const w2 = t2.win;

$(d2, '#btnNewTrip').click();
ok(!$(d2, '#sheet').hidden, '새 여행 시트가 열린다');
const tripNameIn = $(d2, '#sheetBody input[data-k="tripName"]');
ok(!!tripNameIn, '여행 이름 입력칸');
input(w2, tripNameIn, '다낭 3박4일');
const perIn = $(d2, '#sheetBody input[data-k="tripPer"]');
input(w2, perIn, '300000');
const recvIn = $(d2, '#sheetBody input[data-k="tripRecv"]');
input(w2, recvIn, '6000000');
primary(d2).click();

eq($(d2, '#tripName').textContent, '다낭 3박4일', '여행 이름 반영');
eq($(d2, '#memberCount').textContent, '3', '새 여행 기본 일행 3명');
has($(d2, '#tripMeta').textContent, '3명', '여행 메타 3명');
has($(d2, '#memberList').textContent, '나', '첫 멤버 이름(나)');
has($(d2, '#memberList').textContent, '총무', '첫 멤버가 총무');
eq($(d2, '#fundCount').textContent, '1', '모은 공금 1건');
eq($(d2, '#poolTotal').textContent, '6,000,000₫', '공금 잔액 6,000,000₫ (300,000원 → 6,000,000동)');
eq($(d2, '#memberList').textContent.indexOf('일행이 없어요'), -1, '빈 상태 문구는 사라졌다');

/* 멤버 이름 고치기 — 일생 행을 누르면 시트가 열린다 */
const firstMemberRow = $(d2, '#memberList .row.member');
ok(!!firstMemberRow, '일행 행이 그려졌다');
firstMemberRow.click();
const memberNameIn = $(d2, '#sheetBody input[data-k="memberName"]');
ok(!!memberNameIn, '멤버 시트가 열린다');
input(w2, memberNameIn, '영석');
primary(d2).click();
has($(d2, '#memberList').textContent, '영석', '멤버 이름 저장');

/* 지출 추가 */
$(d2, '#btnAddExpenseTop').click();
const expTitle = $(d2, '#sheetBody input[data-k="expTitle"]');
const expAmt = $(d2, '#sheetBody input[data-k="expAmt"]');
ok(!!expTitle && !!expAmt, '지출 시트가 열린다');
input(w2, expTitle, '쌀국수 3그릇');
input(w2, expAmt, '450000');
primary(d2).click();
eq($(d2, '#expenseCount').textContent, '1', '지출 1건 저장');
has($(d2, '#expenseList').textContent, '쌀국수 3그릇', '지출 목록에 표시');
eq($(d2, '#poolTotal').textContent, '5,550,000₫', '지출만큼 공금이 줄어든다');
has($(d2, '#settleBox').textContent, '영석', '정산 카드에 일행이 나온다');
eq($(d2, '#settleBox').textContent.indexOf('멤버가 있어야'), -1, '정산 빈 상태 문구는 사라졌다');

/* ------------------------------------------------------------------ */
/* ④ 환전 탭 — 실제 환전 입력과 환율 고정                                */
/* ------------------------------------------------------------------ */
console.log('\n[4] 환전 탭');
$(d2, '.tab[data-tab="fx"]').click();
eq($(d2, '#view-fx').hidden, false, '환전 탭이 열린다');
$(d2, '#exSeg [data-cur="USD"]').click();   /* 달러로 바꿔 준 경우 — 새 여행에서 원화로 모으면 기본이 원화일 수 있다 */
const exGiven = $(d2, '#exGiven');
const exFx = $(d2, '#exFx');
input(w2, exGiven, '300');
input(w2, exFx, '7950000');
has($(d2, '#exRate').textContent, '$1 = 26,500₫', '적용 환율 계산 ($1 = 26,500₫)');
$(d2, '#btnLockRate').click();
const fxStored = JSON.parse(t2.win.localStorage.getItem('tp_v2_fx') || '{}');
eq(fxStored.VND, 26500, '고정 환율이 저장된다');
input(w2, $(d2, '#krwInput'), '100000');
ok(/\d/.test($(d2, '#fxInput').value), '환산 계산기가 숫자를 낸다');

/* ------------------------------------------------------------------ */
/* ⑤ 더치페이 탭                                                        */
/* ------------------------------------------------------------------ */
console.log('\n[5] 더치페이 탭');
$(d2, '.tab[data-tab="split"]').click();
eq($(d2, '#view-split').hidden, false, '더치페이 탭이 열린다');
const chips = Array.prototype.slice.call(d2.querySelectorAll('#dutMemberChips .chip'));
eq(chips.length, 3, '나눌 인원 칩 3개');
chips.forEach((c) => c.click());
input(w2, $(d2, '#dutTotal'), '450000');
eq($(d2, '#dutPer').textContent, '150,000₫', '450,000동 ÷ 3명 = 1인당 150,000동');
has($(d2, '#dutPerSub').textContent, '÷ 3명', '1/N 표시');

$(d2, '#btnDutAdd').click();
ok(!!$(d2, '#sheetBody'), '더치페이 지출 시트가 열린다');
const dutInputs = Array.prototype.slice.call(d2.querySelectorAll('#sheetBody input'));
ok(dutInputs.length >= 2, '더치페이 입력칸 2개(이름·금액)');
input(w2, dutInputs[0], '1차 쌀국수');
input(w2, dutInputs[1], '300000');
const dutPayerChip = d2.querySelector('#sheetBody .chips .chip');
dutPayerChip.click();
primary(d2).click();
eq($(d2, '#dutCountBadge').textContent, '1', '더치페이에 1건 담김');

/* ------------------------------------------------------------------ */
/* ⑥ 만남 탭                                                            */
/* ------------------------------------------------------------------ */
console.log('\n[6] 만남 탭');
$(d2, '.tab[data-tab="meet"]').click();
eq($(d2, '#view-meet').hidden, false, '만남 탭이 열린다');
const spots = d2.querySelectorAll('#spotList .spot');
ok(spots.length >= 4, '공항 대표 만남 장소가 그려진다');
has($(d2, '#airportChips').textContent, '인천', '인천공항 안내가 남아 있다');
spots[0].click();
eq($(d2, '#pinnedCard').hidden, false, '장소를 누르면 고정 카드가 뜬다');
eq($(d2, '#strip').hidden, false, '상단 만남 띠가 뜬다');

/* ------------------------------------------------------------------ */
/* ⑦ 한/EN 전환                                                         */
/* ------------------------------------------------------------------ */
console.log('\n[7] 한/EN 전환');
$(d2, '.lang-btn[data-lang="en"]').click();
eq(d2.documentElement.lang, 'en', 'html lang=en');
eq($(d2, '#tripName').textContent, '다낭 3박4일', '여행 이름은 그대로');
has($(d2, '#memberList').textContent, '영석', '멤버 이름 유지(영석)');
$(d2, '#btnGuide').click();
has($(d2, '#onboard').textContent, 'Trip cash in three steps', '영어 안내 문구');
$(d2, '#btnOnboardGo').click();
has($(d2, 'nav.tabbar').textContent, 'Pool', '탭 이름 영어');
$(d2, '.lang-btn[data-lang="ko"]').click();
eq(d2.documentElement.lang, 'ko', 'html lang=ko');
has($(d2, 'nav.tabbar').textContent, '공금', '탭 이름 한국어');
eq(t2.errors.length, 0, '기능 테스트 JS 오류 없음');

/* ------------------------------------------------------------------ */
/* ⑧ 새로고침해도 기록이 남는다                                          */
/* ------------------------------------------------------------------ */
console.log('\n[8] 다시 열기 — 저장 유지');
const t3 = await open(snapshot(t2.win));
eq($(t3.doc, '#tripName').textContent, '다낭 3박4일', '여행 이름 유지');
eq($(t3.doc, '#memberCount').textContent, '3', '일행 3명 유지');
eq($(t3.doc, '#expenseCount').textContent, '1', '지출 1건 유지');
eq($(t3.doc, '#onboard').hidden, true, '안내는 다시 뜨지 않는다');
eq(t3.errors.length, 0, '재실행 JS 오류 없음');

/* ------------------------------------------------------------------ */
console.log('\n결과: ' + passed + '개 통과, ' + failed.length + '개 실패');
if (failed.length) {
  failed.forEach((f) => console.log('  - ' + f));
  process.exit(1);
}
console.log('모두 통과');
