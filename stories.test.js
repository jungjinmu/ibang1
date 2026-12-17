/* 긴 이야기 카드: 한 해에 걸쳐 되풀이된 일 (부활 · 번복 · 불면 · 창시 · 재범). 지어낸 방 하나로 확인 */
'use strict';
const assert = require('node:assert/strict'), Moments = require('./moments.js');
const people = ['김지우', '이서연', '박민재', '최하늘'], msgs = [];
const say = (d, hm, a, text) => { const [h, m] = hm.split(':').map(Number); msgs.push({ a, t: d * 1440 + h * 60 + m, type: 'text', text }); };
const chatter = ['내일 비 온대', '우산 챙겨', '점심 메뉴 정함', '사진 정리 끝', '창문 닫고 나왔어', '버스 놓칠 뻔', '책 반납했다', '가방 새로 샀어', '택배 도착함', '화분에 물 줬어'];
/* 바탕: 세 사람이 120일 동안 하루 27개 (최하늘은 따로) */
for (let d = 0; d < 120; d++) for (let k = 0; k < 27; k++) say(d, String(9 + Math.floor(k / 3)).padStart(2, '0') + ':' + String(k % 3 * 7 + 1).padStart(2, '0'), (d + k) % 3, chatter[(d * 7 + k) % 10] + ' ' + d + '-' + k);
/* 부활: 최하늘이 세 번 사라졌다 돌아옴 (12일 · 15일 · 20일) */
for (let k = 0; k < 24; k++) say(k % 3, '20:' + String(10 + k).padStart(2, '0'), 3, '저도 그 얘기 들었어요 ' + k);
say(15, '20:30', 3, '저 살아 있어요'); say(30, '20:30', 3, '오랜만이네요'); say(50, '20:30', 3, '다들 잘 지냈나요');
/* 번복: 이서연이 안 간다고 네 번, 그중 세 번은 곧 감 */
[60, 64, 68, 72].forEach((d, k) => { say(d, '18:40', 1, '안간다'); if (k < 3) say(d, '18:55', 1, '갈게요'); });
/* 불면: 김지우가 잔다고 다섯 밤, 그중 세 밤은 계속 말함 */
[80, 83, 86, 89, 92].forEach((d, k) => { say(d, '22:40', 0, '나 잘게'); if (k < 3) for (let z = 0; z < 24; z++) say(d, '22:' + String(42 + Math.floor(z / 2)).padStart(2, '0'), 0, ['근데 그 가게 어디였지', '사진 다시 보내봐', '아직 안 졸림', '내일 거기 가볼까'][z % 4] + ' ' + z); });
/* 창시: 박민재가 처음 한 말을 나머지가 따라 씀 */
say(62, '21:10', 2, '뿌잉뿌'); for (let k = 0; k < 14; k++) say(63 + k * 3, '21:2' + (k % 10), k % 3, '뿌잉뿌');
/* 재범: 이서연이 술 끊는다고 두 번 다짐하고 두 번 어김 */
say(100, '09:10', 1, '나 오늘부터 술 끊는다'); say(102, '19:30', 1, '소주 마시러 가자'); say(108, '09:10', 1, '나 이제부터 술 끊는다'); say(109, '19:30', 1, '맥주 마시러 가자');
msgs.sort((p, q) => p.t - q.t);
const chat = { people, room: { name: '시험 방' }, msgs }, found = Moments.find(chat), kinds = new Set(found.map(m => m.family));
for (const f of ['부활', '번복', '불면', '창시', '재범']) assert.ok(kinds.has(f), f + ' 못 찾음: ' + [...kinds]);
const get = f => found.find(m => m.family === f);
assert.equal(get('부활').vars.k, 3); assert.equal(people[get('부활').target], '최하늘'); assert.equal(get('부활').vars.sum, '47');
assert.deepEqual([get('번복').vars.n, get('번복').vars.m], [4, 3]); assert.equal(people[get('번복').target], '이서연');
assert.deepEqual([get('불면').vars.n, get('불면').vars.m], [5, 3]);
assert.equal(people[get('창시').target], '박민재'); assert.equal(get('창시').vars.people, 3);
assert.equal(get('재범').vars.n, 2); assert.equal(get('재범').topic, '술');
/* 발급: 한 줄이 있고, 괄호 인용이 없고, 공개 칸에는 대화 글이 없음 */
const cards = Moments.issue(chat, { fp: 'st', book: {} }), by = f => cards.find(c => c.family === f);
for (const f of ['부활', '번복', '불면', '창시', '재범']) { const c = by(f); assert.ok(c, f + ' 발급 안 됨: ' + cards.map(x => x.family)); const l = c.report[0]; assert.equal(l.h, '한 줄', f); assert.doesNotMatch(l.t, /[「」{}]/, l.t);
  assert.doesNotMatch([c.name, c.sub, c.carry, c.copy, c.crit, JSON.stringify(c.stats), JSON.stringify(c.viz)].join(' '), /뿌잉뿌|살아 있어요|오랜만이네요|잘 지냈나요|소주|맥주|갈게요|잘게/, f + ' 공개 칸'); assert.doesNotMatch(c.name + c.sub + c.carry + c.copy + c.crit, /[{}]/, f); }
assert.match(by('부활').report[0].t, /^3번 죽고 3번 부활, 합쳐서 47일/); assert.match(by('부활').report[0].t, /12일 만에 돌아와 저 살아 있어요/);
assert.match(by('번복').report[0].t, /안 간다고 4번 말했고 그중 3번은 결국 감/);
assert.match(by('불면').report[0].t, /잔다고 5번 말했는데 그중 3번은/);
assert.match(by('창시').report[0].t, /처음 꺼낸 뿌잉뿌가/); assert.ok(by('창시').report.some(r => r.h === '이름' && /뿌잉뿌/.test(r.t)));
assert.match(by('재범').report[0].t, /술 끊는다고 2번 다짐하고 2번 다 어김/);
/* 긴 이야기가 있으면 같은 일의 짧은 카드는 안 냄 */
const mine = p => cards.filter(c => people[c.target] === p).map(c => c.family);
assert.ok(!mine('최하늘').includes('잠수')); assert.ok(!mine('이서연').includes('변심')); assert.ok(!mine('김지우').includes('취침')); assert.ok(!mine('이서연').includes('들킴'));
/* 발급 기관은 표어가 있는 기관만 */
const TAGS = require('fs').readFileSync(__dirname + '/ticket.js', 'utf8').match(/var ISSUER_TAG = (\{[^\n]*\});/)[1], known = new Set(Object.keys(JSON.parse(TAGS)));
for (const [f, l] of Object.entries(require('./gather-text.js').ISSUER)) for (const n of l) assert.ok(known.has(n), f + ' 발급 기관에 표어 없음: ' + n);
console.log('stories ok');
