/* 장면 넓혀 읽기: 결과 앞뒤 대화에서 세 번째 박자(마음을 돌린 말 · 방의 반응 · 웃은 사람 수)와 끊어 보낸 한 마디 붙이기. 지어낸 방 하나로 확인 */
'use strict';
const assert = require('node:assert/strict'), Moments = require('./moments.js');
const people = ['김지우', '이서연', '박민재', '최하늘'], msgs = [];
const say = (d, hm, a, text) => { const [h, m] = hm.split(':').map(Number); msgs.push({ a, t: d * 1440 + h * 60 + m, type: 'text', text }); };
const chatter = ['내일 비 온대', '우산 챙겨', '점심 메뉴 정함', '사진 정리 끝', '창문 닫고 나왔어', '버스 놓칠 뻔', '책 반납했다', '가방 새로 샀어'];
for (let d = 0; d < 60; d++) for (let k = 0; k < 6; k++) say(d, (12 + k) + ':0' + k, (d + k) % 4, chatter[(d * 3 + k) % 8] + ' ' + d);
for (let d = 60; d < 90; d++) for (let k = 0; k < 6; k++) say(d, '0' + (7 + k) + ':0' + k, (d + k) % 3, chatter[(d * 5 + k) % 8] + ' ' + d);
/* 변심: 마음을 돌린 말 */ say(61, '12:00', 1, '안간다'); say(61, '12:05', 0, '점심 메뉴 정함'); say(61, '12:20', 2, '너 안 오면 우리 망함'); say(61, '12:30', 1, '갈게요');
/* 변심: 아무도 안 말림 */ say(63, '15:00', 3, '안간다'); say(63, '15:40', 3, '지금 갈게');
/* 잠수 + 방의 반응 */ say(66, '21:00', 3, '이따 연락할게'); say(80, '21:00', 3, '밥 먹을 사람'); say(80, '21:01', 1, '와 살아있었네');
/* 평정심: 끊어 보낸 결과 + 웃은 사람 */ say(82, '10:00', 0, '걱정하지마'); say(83, '14:00', 0, '지금'); say(83, '14:00', 0, '과제 하다가'); say(83, '14:00', 0, '망했어');
say(83, '14:01', 1, 'ㅋㅋㅋㅋ'); say(83, '14:01', 2, 'ㅋㅋㅋ');
/* 증언: 본인 말 → 남이 예전 다짐을 꺼냄 → 해명 */ say(85, '19:00', 2, '오늘 치킨 두 마리 시킴'); say(85, '19:01', 1, '다이어트 한다며 ㅋㅋ'); say(85, '19:01', 3, 'ㅋㅋㅋㅋ'); say(85, '19:02', 2, '내일부터 함');
/* 잠수 중 방이 그 사람을 찾음 */ say(72, '20:00', 1, '하늘 어디감');
msgs.sort((p, q) => p.t - q.t);
const chat = { people, room: { name: '시험 방' }, msgs }, found = Moments.find(chat), all = f => found.filter(m => m.family === f);
const turn = all('변심').find(m => m.target === 1); assert.ok(turn, '변심 못 찾음');
assert.equal(turn.cite.QT, '「너 안 오면 우리 망함」'); assert.equal(turn.say.tn, '민재');
const lone = all('변심').find(m => m.target === 3); assert.ok(lone && lone.f.bn === 0, '아무도 안 말린 변심');
const back = all('잠수').find(m => m.target === 3); assert.ok(back, '잠수 못 찾음');
assert.equal(back.cite.QR, '「와 살아있었네」'); assert.equal(back.say.rn, '서연'); assert.ok(back.f.food && back.f.bye);
const calm = all('평정심')[0]; assert.ok(calm, '평정심 못 찾음'); { assert.match(calm.cite.QL || calm.cite.Q2, /지금 과제 하다가 망했어/); assert.equal(calm.say.lc, 2); }
/* 한 줄: 세 번째 박자가 들어가고, 공개 칸에는 대화 글 · 이름이 없음 */
const cards = Moments.issue(chat, { fp: 'sc', book: {} });
for (const c of cards) { const l = c.report[0]; assert.equal(l.h, '한 줄', c.family); assert.doesNotMatch(l.t, /[「」{}]|undefined|NaN/, l.t);
  assert.doesNotMatch([c.name, c.sub, c.carry, c.copy, c.crit, JSON.stringify(c.stats), JSON.stringify(c.viz)].join(' '), /망함|살아있었네|과제 하다가|어디감|치킨|다이어트|내일부터|서연|민재|지우|하늘/, c.family); }
const line = (f, p) => (cards.find(c => c.family === f && c.target === p) || { report: [{ t: '' }] }).report[0].t;
assert.match(line('변심', 1), /민재가 ‘너 안 오면 우리 망함’ 한마디 하자 .+ 뒤 갈게요/);
assert.match(line('변심', 3), /아무도 안 말렸는데/);
assert.match(line('잠수', 3), /14일 잠수\. 그사이 서연이 ‘하늘 어디감’\. 돌아와서 첫마디: ‘밥 먹을 사람’/);
const wit = all('증언').find(m => m.target === 2); assert.ok(wit, '증언 못 찾음'); assert.equal(wit.say.claim, '다이어트 한다던'); assert.equal(wit.kind, '기타');
assert.match(line('증언', 2), /다이어트 한다던 사람의 실제 발언: ‘오늘 치킨 두 마리 시킴’\. 해명: ‘내일부터 함’/);
assert.match(line('평정심', 0), /본인이 지금 과제 하다가 망했어\. 웃은 사람 2명/);
/* 발급처마다 한 줄 소개가 있음 (이름을 바꾸면 ticket.js의 ISSUER_TAG도) */
const G = require('./gather-text.js'), T = require('./issue-text.js');
const TAGS = new Set(Object.keys(JSON.parse(require('fs').readFileSync(__dirname + '/ticket.js', 'utf8').match(/var ISSUER_TAG = (\{[^\n]*\});/)[1])));
for (const src of [G.ISSUER, T.ISSUER]) for (const [f, l] of Object.entries(src || {})) for (const n of [].concat(l)) assert.ok(TAGS.has(n), f + ' 발급처 소개 없음: ' + n);
console.log('Scenes read wider: turning line, room reaction, laughs, split lines joined, call-outs (증언), room looking for the missing person; issuers all have taglines');
