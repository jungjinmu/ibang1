/* 발급 파이프라인: 여섯 종류 찾기 · 이름 · 겹침 방지 · 같은 방은 같은 카드 · 대화 원문이 새지 않음 */
'use strict';
const assert = require('node:assert/strict');
const Moments = require('./moments.js'), Engine = require('./engine.js'), T = require('./issue-text.js');
global.window = {}; require('./data.js'); const { TD } = window; delete global.window;
const DAY = 1440;
/* 지어낸 방. 조용한 배경 말 사이에 장면을 심음 */
function room(shift = 0) {
  const people = ['지우', '서연', '민재', '하늘'], msgs = [], add = (a, t, text) => msgs.push({ a, t: t + shift, type: 'text', text });
  const idle = ['그 영상 봤어', '오늘 날씨 어때', '버스 놓쳤다', '사진 보내줘', '이따 전화할게', '우산 챙겨', '그거 어디서 봤지', '창문 닫았나', '새 가방 예쁘더라', '문 앞에 있어'];
  for (let d = 0; d < 90; d++) for (let k = 0; k < 14; k++) { const a = (d + k) % 3; add(a === 2 && d > 40 && d < 60 ? 0 : a, d * DAY + 600 + k * 35, idle[(d * 3 + k) % idle.length]); }
  for (let k = 0; k < 12; k++) add(3, DAY + 610 + k * 20, idle[k % idle.length]);
  add(3, 2 * DAY + 700, '나 이제 간다'); add(3, 33 * DAY + 705, '얘들아 나 왔다 치킨 시켜라');
  for (const d of [4, 11, 19, 26, 38, 55, 71]) add(0, d * DAY + 1200, ['공부해야지', '오늘부터 공부한다', '공부하러 간다', '진짜 공부할거임'][d % 4]);
  add(1, 8 * DAY + 900, '나 오늘부터 술 끊는다'); add(1, 9 * DAY + 1100, '소주 마시러 가자');
  for (let d = 3, k = 0; d < 80; d += 6) add(1, d * DAY + 1000, ['허거덩', '허거덩 진짜', '아 허거덩'][k++ % 3]);
  add(2, 15 * DAY + 601, '아 심심해'); add(2, 15 * DAY + 790, '아 심심해');
  add(0, 66 * DAY + 1260, '산책 갈 사람'); for (let k = 0; k < 60; k++) add(0, 66 * DAY + 1261 + k, k === 58 ? '산책 그냥 안 갈래' : '아니 근데 들어봐 ' + '가나다라마바사아자차'[k % 10]);
  return { room: { name: '시험 방' + shift }, people, msgs: msgs.sort((a, b) => a.t - b.t) };
}
const chat = room(), found = Moments.find(chat), kinds = new Set(found.map(m => m.family));
for (const f of ['잠수', '상습', '유행어', '들킴']) assert.ok(kinds.has(f), f + ' 를 찾지 못함: ' + [...kinds]);
const gone = found.find(m => m.family === '잠수' && m.vars.d === 31); assert.equal(chat.people[gone.target], '하늘'); assert.equal(gone.vars.d, 31);
const quit = found.find(m => m.family === '들킴'); assert.equal(chat.people[quit.target], '서연'); assert.deepEqual(quit.quotes.map(q => q.text), ['나 오늘부터 술 끊는다', '소주 마시러 가자']);

const book = {}, one = Moments.issue(chat, { fp: 'a', book });
assert.ok(one.length >= 3); /* 장면 카드가 있는 사람(서연: 들킴)은 횟수 카드(유행어)를 안 받음 */ assert.ok(!one.some(c => c.target === 1 && c.family === '유행어')); assert.equal(new Set(one.map(c => c.id)).size, one.length); assert.ok(one.every(c => /^C\d{3}$/.test(c.id)));
for (let p = 0; p < 4; p++) { const mine = one.filter(c => c.target === p); assert.ok(mine.length <= 5); for (const f of kinds) assert.ok(mine.filter(c => c.family === f).length <= 2); }
for (const c of one) { const open = [c.name, c.copy, c.crit, JSON.stringify(c.stats), JSON.stringify(c.viz)].join(' '); assert.doesNotMatch(c.name + c.copy + c.crit, /[{}]/); assert.doesNotMatch(open, /[「」]|허거덩|치킨 시켜|소주 마시러|지우|서연|민재|하늘/, open); assert.equal(c.report[0].h, '한 줄'); assert.ok(c.report[0].t.length >= 10 && c.report[0].t.length <= 140, JSON.stringify(c.report)); assert.doesNotMatch(JSON.stringify(c.report.map(r => r.t)), /[{}]|\[[가-힣]|undefined|NaN/); assert.ok(c.fact); assert.equal(c.viz.kpi.length, 3); assert.ok(c.viz.note); }
const yr = one.filter(c => c.name.startsWith('올해의 ')).length; assert.ok(yr <= one.length * 0.8, '올해의 mixed with other forms ' + yr + '/' + one.length); assert.ok(one.every(c => [...c.name].length <= 24), '이름이 너무 김');
assert.ok(one.some(c => c.report.some(r => r.h === '상식 대조')));
/* 다른 방: 이름과 문장이 하나도 겹치지 않음. 첫 방을 다시 올리면 처음과 똑같음 */
const two = Moments.issue(room(7), { fp: 'b', book });
assert.equal(two.filter(c => one.some(x => x.name === c.name)).length, 0);
assert.equal(two.filter(c => one.some(x => x.copy === c.copy)).length, 0);
assert.deepEqual(Moments.issue(chat, { fp: 'a', book }), one);
assert.doesNotMatch(JSON.stringify(book), /[가-힣]/);
/* 정도 앞말은 숫자를 따라감 */
assert.deepEqual([4, 6, 12, 25, 60].map(n => T.tierOf('상습', n)), [0, 1, 2, 3, 4]); assert.equal(T.tierOf('잠수', 31), 2);
assert.equal(T.fill('{a:은} {b:을} {c:로} {d:라는}', { a: '술', b: '공부', c: '서울', d: '「가자」' }), '술은 공부를 서울로 「가자」라는');
/* 엔진까지: 저장본에 대화 원문 없음 */
const db = { serials: {}, counter: 0 }, R = Engine.runRecap(chat, TD, db, { withQuotes: true });
assert.ok(R.people.some(p => p.evals.some(e => e.s.moment))); assert.ok(db.issued);
for (const p of R.people) if (p.evals.some(e => e.s.moment)) assert.ok(p.evals.length >= 1 && p.evals.length <= 5);
assert.doesNotMatch(JSON.stringify(Engine.snapshot(R, [])) + JSON.stringify(db), /허거덩|치킨 시켜|소주 마시러|오늘부터 술/);
assert.ok(Object.values(R.quotes).some(r => r.some(x => x.text === '소주 마시러 가자')));
assert.deepEqual(Moments.find({ room: { name: '' }, people: ['가'], msgs: [] }), []);
const size = T.count(); assert.ok(size.names >= 1500 && size.cards >= 60000);
console.log('Moments found, named and worded without repeats (' + size.cores + ' core names, ' + size.names + ' names, ' + size.lines + ' lines, ' + size.sentences + ' report sentences, ' + size.trivia + ' facts)');
module.exports = { room };
