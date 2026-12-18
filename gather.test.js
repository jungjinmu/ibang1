/* 여러 말을 모은 카드: 지어낸 작은 방 하나로 종류마다 확인 */
'use strict';
const assert = require('node:assert/strict'), Moments = require('./moments.js'), G = require('./gather-text.js');
const people = ['김지우', '이서연', '박민재', '최하늘'], msgs = [];
const say = (d, hm, a, text, type = 'text') => { const [h, m] = hm.split(':').map(Number); msgs.push({ a, t: d * 1440 + h * 60 + m, type, ...(type === 'text' ? { text } : {}) }); };
const chatter = ['내일 비 온대', '우산 챙겨', '점심 메뉴 정함', '사진 정리 끝', '창문 닫고 나왔어', '버스 놓칠 뻔', '책 반납했다', '가방 새로 샀어'];
for (let d = 0; d < 60; d++) for (let k = 0; k < 6; k++) say(d, (12 + k) + ':0' + k, (d + k) % 4, chatter[(d * 3 + k) % 8] + ' ' + d);
/* 변심 */ say(61, '12:08', 1, '안간다'); say(61, '12:08', 2, '이거 벌점 들어감'); say(61, '12:09', 1, '갈게요');
/* 취침 */ say(62, '23:10', 0, '나 잘게'); for (let k = 0; k < 22; k++) say(62, '23:' + String(12 + k * 2).padStart(2, '0'), 0, ['근데 그 얘기 뭐였지', '아 그거 나도 봤어', '사진 다시 보내봐', '이거 진짜 우리 동네네', '내일 거기 가볼까', '아직 안 졸림'][k % 6] + ' ' + k);
/* 협상 */ say(63, '18:00', 2, '나 5분 늦을듯'); say(63, '18:10', 2, '아니 15분'); say(63, '18:20', 2, '30분..?');
/* 감정 */ ['너무 덥다', '슬프다', '화가난다', '배고파'].forEach((x, k) => say(64, '13:0' + k, 3, x));
/* 할부 */ ['그러니까', '어제 본', '그 가게', '알고 보니', '우리 집', '바로 앞'].forEach(x => say(65, '20:00', 1, x));
/* 모음 */ ['완전 레전드 떡볶이', '레전드로 길 막힘', '오늘 하늘 레전드', '레전드 할인 중', '이 노래 레전드네', '레전드 노을', '버스 레전드 지연', '레전드 점심', '시험 레전드', '레전드 비', '레전드 사진', '레전드 우산'].forEach((x, k) => say(66 + k, '15:00', 0, x));
/* 호명 */ for (let k = 0; k < 32; k++) say(71 + (k % 5), '16:' + String(10 + k).padStart(2, '0'), 2, ['하늘이 또 우산 두고 감', '하늘아 문 열어줘', '하늘이 몫까지 시켰어', '하늘이 오늘도 조용하네', '하늘아 사진 예쁘다'][k % 5] + ' ' + k);
/* 일정 */ ['3/2 어때', '아니면 3월 7일', '3/9도 좋아', '3월 14일은', '3/21 되는 사람'].forEach((x, k) => say(76, '10:0' + k, 1, x));
/* 총무 */ [12000, 34500, 8000].forEach((w, k) => say(77 + k, '21:00', 3, '정산 내용을 확인해주세요.\n\n- 정산금액 : ' + w.toLocaleString('ko-KR') + '원\n- 요청인원 : 4명'));
/* 이모티콘 */ for (let k = 0; k < 6; k++) { say(80 + k, '11:00', 0, '오늘 저녁에 뭐 하고 지냈어 ' + k); say(80 + k, '11:01', 3, '', 'emoticon'); }
const chat = { people, room: { name: '시험 방' }, msgs }, found = Moments.find(chat), kinds = new Set(found.map(m => m.family));
assert.ok(!kinds.has('일정'), '일정은 내지 않음');
for (const f of ['변심', '취침', '협상', '감정', '할부', '모음', '호명', '총무', '이모티콘']) assert.ok(kinds.has(f), f + ' 못 찾음: ' + [...kinds]);
const flip = found.find(m => m.family === '변심'); assert.deepEqual(flip.quotes.map(q => q.who), ['이서연', '박민재', '이서연']);
assert.deepEqual(found.find(m => m.family === '협상').viz.v, [5, 15, 30]);
const book = {}, one = Moments.issue(chat, { fp: 'g', book }); assert.ok(one.length >= 4, '발급 ' + one.length);
/* 장면 카드가 먼저, 횟수만 센 카드는 장면 카드가 없는 사람만, 사람마다 2장까지 */
assert.ok(['변심', '취침', '협상'].every(f => one.some(c => c.family === f)));
const COUNT = /^(?:모음|할부|집착|유행어|상습|폭주|호명|감정|총무|이모티콘)$/; for (let p = 0; p < people.length; p++) { const mine = one.filter(c => c.target === p); assert.ok(mine.filter(c => COUNT.test(c.family)).length <= 2); assert.ok(!(mine.some(c => COUNT.test(c.family)) && mine.some(c => /^(?:변심|취침|협상|들킴|평정심|내로남불|자백|자답|김칫국|주가|증언)$/.test(c.family)))); }
/* 한 줄은 대화 낱말을 문장 안에 넣음: 괄호 인용 없음 */
for (const c of one) { const l = c.report[0]; assert.equal(l.h, '한 줄', c.family); assert.doesNotMatch(l.t, /[「」]/, l.t); }
for (const c of one) {
  assert.ok(c.quotes.length >= 2, c.name); assert.doesNotMatch(c.name + c.copy + c.crit + c.report.map(r => r.t).join(''), /[{}]|undefined|NaN/);
  assert.ok(c.sub && c.sub.length <= 20, '부제: ' + c.sub); assert.doesNotMatch([c.name, c.sub, c.copy, c.crit, JSON.stringify(c.stats), JSON.stringify(c.viz)].join(' '), /[「」]|지우|서연|민재|하늘이|하늘아|레전드|벌점|12,000/, '공개 값에 대화가 섞임: ' + c.name);
  assert.ok(/「|‘|\d/.test(c.report.map(r => r.t).join('')), '결론에 구체적인 내용이 없음');
}
assert.deepEqual(Moments.issue(chat, { fp: 'g', book }), one);
for (const k of G.KINDS) { assert.ok(k.names.length >= 3, k.key); assert.ok(k.판단.length >= 2, k.key); }
for (const f of Object.keys(G.REPORT)) for (const t of ['OPEN', 'CLOSE', 'DEGREE', 'ISSUER', 'CRIT', 'LABELS']) assert.ok(G[t][f], f + ' ' + t);
/* 짧은 방(23줄): 맞는 두 장만, 조건이 하나라도 깨지면 나오지 않음. 지어낸 대화 */
const Parser = require('./parse.js'), TXT = '상영회 준비방 님과 카카오톡 대화\n저장한 날짜 : 2026-12-17 01:00:00\n\n--------------- 2026년 10월 9일 금요일 ---------------\n' + `[건우] [오후 4:05] 롤 접는다
[보라] [오후 4:06] 오프닝 영상 몇 초 남았어
[수연] [오후 4:07] 뒤에 한 8초 비어
[희진] [오후 4:08] 포스터_최종_최종_최종.pdf 올린 사람 누구야
[희진] [오후 4:08] 파일명에 최종 세 번 쓰면 뭐가 최종인지 어떻게 알아
[태림] [오후 4:09] 그거 내 거... 인쇄는 아직 ㄴㄴ
[수연] [오후 4:10] 상영 순서표 어느 폴더에 있어?
[보라] [오후 4:10] 포스터는 어디 뒀어?
[태림] [오후 4:10] 포스터는 인쇄 폴더
[보라] [오후 4:11] ㅇㅋ 그럼 작은 거 두 장만
[수연] [오후 4:11] 순서표 찾음 내가 '찾기쉽게'라고 만든 폴더에 있었어
[태림] [오후 4:12] 순서표 찾는 거면 찾기쉽게 폴더야
[수연] [오후 4:12] ㅇㅇ 한발 늦었다
[희진] [오후 4:13] 내가 올린 자막 파일명 좀 봐
[희진] [오후 4:13] 자막_최종_최종_최종.srt네 내 것도
[보라] [오후 4:14] 자막은 네 번째부터 유료임
[태림] [오후 4:15] 입구 테이프 흰색도 돼?
[보라] [오후 4:16] 검은 거 매표대 밑에 있어
[건우] [오후 4:29] 롤 한 판 하자
[수연] [오후 4:30] 지금??
[건우] [오후 4:31] 아 위에 롤 두 줄 오프닝 자막이야 지금 하자는 거 아님
[수연] [오후 4:32] 그걸 왜 24분 간격으로 줘ㅋㅋ
[건우] [오후 4:33] 두번째 줄 이제 받았어\n`;
const cards = text => { const c = Parser.parse([{ name: 'KakaoTalk_t.txt', text }], 'auto'); return Moments.issue(c, { fp: 's', book: {} }).map(x => c.people[x.target] + ':' + x.family).sort(); };
assert.deepEqual(cards(TXT), ['수연:자답', '희진:자백']);
const early = '[태림] [오후 4:12] 순서표 찾는 거면 찾기쉽게 폴더야\n';
assert.deepEqual(cards(TXT.replace(early, '').replace('[수연] [오후 4:11]', early.replace('4:12', '4:11') + '[수연] [오후 4:11]')), ['희진:자백']);
assert.deepEqual(cards(TXT.replace('포스터는 인쇄 폴더', '그 폴더')), ['희진:자백']);
assert.deepEqual(cards(TXT.replace('[희진] [오후 4:13] 자막_', '[보라] [오후 4:13] 자막_')), ['수연:자답']);
assert.ok(cards(TXT.replace(/\[건우\] \[오후 4:31\].*\n/, '')).includes('건우:들킴'), '거둬들이는 말이 없으면 게임 카드가 나와야 함');
/* 이름이 말하는 행동은 인용 안에 있어야 함 */
const T2 = require('./issue-text.js'); assert.equal(T2.proven('삭제 후 재설치 기사', { text: '나 게임 접는다 게임 하는 중' }), false); assert.equal(T2.proven('삭제 후 재설치 기사', { text: '지웠다 다시 깔았다' }), true);
console.log('Gathered moments (' + Object.keys(G.REPORT).length + ' kinds, ' + G.KINDS.length + ' habits) found, worded and kept private');
