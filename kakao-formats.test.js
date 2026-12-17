/* 카카오톡 내보내기 모양별 읽기: PC · 모바일(안드로이드 · 아이폰) · 24시간제 · 날짜-하이픈 · 영어 설정. 모두 지어낸 대화 */
const assert = require('assert'), P = require('./parse.js'), L = a => a.join('\n');
const F = {
  pc_kr: L(['테스트 님과 카카오톡 대화', '저장한 날짜 : 2026-12-17 01:45:00', '', '--------------- 2026년 3월 1일 일요일 ---------------', '[민수] [오후 3:02] 안녕', '[지은] [오후 3:03] 하이']),
  mob_android: L(['2026년 3월 1일 일요일', '2026년 3월 1일 오후 3:02, 민수 : 안녕', '2026년 3월 1일 오후 3:03, 지은 : 하이']),
  mob_ios: L(['2026. 3. 1. 오후 3:02, 민수 : 안녕', '2026. 3. 1. 오후 3:03, 지은 : 하이']),
  mob_24h: L(['2026. 3. 1. 15:02, 민수 : 안녕', '2026. 3. 1. 15:03, 지은 : 하이']),
  mob_weekday: L(['2026년 3월 1일 일요일 오후 3:02, 민수 : 안녕', '2026년 3월 1일 일요일 오후 3:03, 지은 : 하이']),
  dash: L(['2026-03-01 15:02:11, 민수 : 안녕', '2026-03-01 15:03:11, 지은 : 하이']),
  pc_en: L(['Saved Date : 2026-12-17 01:45:00', '--------------- Sunday, March 1, 2026 ---------------', '[Minsu] [3:02 PM] hi', '[Jieun] [3:03 PM] hello']),
  mob_en: L(['Sunday, March 1, 2026', 'Mar 1, 2026, 3:02 PM, Minsu : hi', 'Mar 1, 2026, 3:03 PM, Jieun : hello']),
  ios_en: L(['March 1, 2026 at 3:02 PM, Minsu : hi', 'March 1, 2026 at 3:03 PM, Jieun : hello'])
};
for (const [k, t] of Object.entries(F)) for (const fmt of ['auto', 'kakao']) {
  const c = P.parse([{ name: 'KakaoTalk_test.txt', text: t }], fmt);
  assert.equal(c.people.length, 2, k + ' ' + fmt); assert.ok(!c.people.some(p => /^[,\s]/.test(p)), k + ' 이름: ' + c.people);
}
/* 무엇이 모자란지 알려 줌 */
const err = t => { try { P.parse([{ name: 'a.txt', text: t }], 'kakao'); return ''; } catch (e) { return e.message; } };
assert.match(err('아무말'), /읽지 못했어요/);
assert.match(err(L(['2025. 3. 1. 오후 3:02, 민수 : 안녕', '2025. 3. 1. 오후 3:03, 지은 : 하이'])), /2025년 대화만/);
assert.match(err(L(['2026. 3. 1. 오후 3:02, 민수 : 안녕', '2026. 3. 1. 오후 3:03, 민수 : 하이'])), /1명뿐/);
console.log('kakao-formats ok');
