'use strict';
const assert = require('node:assert/strict');
const { rankScenes } = require('./scene-selector');

function rows(lines) {
  return lines.map(([seconds, actor, text], i) => [
    i + 1,
    new Date(Date.UTC(2026, 0, 1) + seconds * 1000).toISOString().slice(0, 19).replace('T', ' '),
    actor, text
  ]);
}

function scene(kind, lines, roleRows) {
  const result = rankScenes(rows(lines));
  const match = result.shortlist.find(candidate => candidate.kind === kind);
  assert.ok(match, kind);
  assert.ok(result.complete);
  for (const [role, expected] of Object.entries(roleRows)) {
    assert.deepEqual(match.beats[role], expected, kind + ' ' + role);
  }
  assert.ok(Object.values(match.beats).flat().every(id => match.rowIds.includes(id)));
  return result;
}

const short = [
  [0, 'P1', '저녁은 내가 골라도 돼?'],
  [5, 'P2', 'ㅇㅇ'],
  [9, 'P1', 'ㅇㅇ 두 글자에 모든 걸 담았네']
];
const compact = scene('short_reply_exchange', short, { setup: [1], reply: [2], payoff: [3] });
assert.equal(compact.shortlist.length, 1);
assert.equal(rankScenes(rows(short), { maxBytes: compact.evidenceBytes }).shortlist.length, 1);
assert.deepEqual(rankScenes(rows(short), { maxBytes: compact.evidenceBytes - 1 }).shortlist, []);
assert.deepEqual(rankScenes(rows(short), { limit: 0 }).shortlist, []);
assert.equal(rankScenes(rows(short), { deadline: 1, now: () => 1 }).complete, false);
assert.deepEqual(rankScenes(rows(short).reverse()), compact);

const payment = [
  [0, 'P1', '입장권은 총 2만원이었어'],
  [4, 'P2', '계좌로 보내줄게'],
  [8, 'P2', '이체하면 되는 거지?'],
  [14, 'P1', '송금 말고 주말 계획 알려줘']
];
scene('payment_bargain', payment, { setup: [1], reply: [2, 3], payoff: [4] });

const meeting = [
  [0, 'P1', '도착했어!'],
  [6, 'P2', '어딘데?'],
  [12, 'P1', '나는 카페 옆 골목에 있어'],
  [22, 'P2', '드디어 너 찾았다']
];
scene('meeting_found', meeting, { setup: [1], reply: [2], payoff: [4] });

scene('story_reversal', [
  [0, 'P1', '우산을 주우러 갔는데'],
  [15, 'P1', '사실 가게 입간판이었어'],
  [22, 'P2', '훈훈한 얘기인 줄 알았지']
], { setup: [1], payoff: [2], reaction: [3] });

scene('technical_analogy', [
  [0, 'P1', '3시에 잤는데 5시에 깼어'],
  [12, 'P2', '혼자 시차 적응 중이네'],
  [20, 'P1', 'ㅋㅋㅋ 인정']
], { setup: [1], payoff: [2], reaction: [3] });

scene('guess_and_reveal', [
  [0, 'P1', '점심 뭐 먹게?'],
  [5, 'P2', '김밥?'],
  [9, 'P1', '정답은 휴게소 우동'],
  [11, 'P2', 'ㅋㅋㅋ']
], { setup: [1], reply: [2], payoff: [3], reaction: [4] });

scene('game_detour', [
  [0, 'P1', '초성퀴즈 하실?'],
  [3, 'P2', '그러기 전에 닉부터 정하자'],
  [7, 'P1', '우리 아직 시작도 안 했어']
], { setup: [1], reply: [2], payoff: [3] });

scene('travel_mishap', [
  [0, 'P1', '정류장을 놓쳤어'],
  [32, 'P1', '다음 정류장에서 내려서 돌아가'],
  [37, 'P2', 'ㅋㅋㅋ']
], { setup: [1], payoff: [2], reaction: [3] });

scene('short_visit', [
  [0, 'P1', 'P1 invited P2.'],
  [4, 'P2', '인사만 하고 갈게'],
  [8, 'P2', 'P2 left this chatroom.']
], { setup: [1], reply: [2], payoff: [3] });

scene('prediction_callback', [
  [0, 'P1', '오늘 밤에 여기가 시끄러울 것 같아'],
  [12000, 'P1', '알림 많네'],
  [12002, 'P2', '인정 ㅋㅋㅋ']
], { setup: [1], payoff: [2], reaction: [3] });

scene('milestone_logistics', [
  [0, 'P2', '오늘이 2주년이야'],
  [9300, 'P2', '교환권 만료된 거 깜빡했네']
], { setup: [1], payoff: [2] });

for (const lines of [
  short.slice(0, 2),
  [...short.slice(0, 2), [3600, 'P1', 'ㅇㅇ 두 글자에 모든 걸 담았네']],
  payment.slice(0, 3),
  [...payment.slice(0, 3), [14, 'P2', '송금 말고 주말 계획 알려줘']],
  meeting.slice(0, 3),
  [...meeting.slice(0, 3), [22, 'P2', '표지판 봤어']],
  [[0, 'P1', '밖에 시끄러운 공사 소리 날 것 같아'], [600, 'P1', '공사 소리 시끄럽네']],
  [[0, 'P1', '오늘 알림이 많을 것 같아'], [600, 'P2', '알림 많네']]
]) {
  assert.deepEqual(rankScenes(rows(lines)).shortlist, []);
}

const repeatedOffers = [
  [0, 'P1', '입장권은 총 2만원이었어'],
  [3, 'P2', '기록해 둘게'],
  [31, 'P1', '주차비도 1만원이야'],
  [36, 'P2', '계좌로 보내줄게'],
  [40, 'P1', '송금 말고 커피 사 줘']
];
const merged = rankScenes(rows(repeatedOffers));
assert.ok(merged.ranked.length > 1);
assert.equal(merged.shortlist.length, 1);

const separateScenes = rows([...short, ...meeting.map(([at, actor, text]) => [at + 3600, actor, text])]);
const two = rankScenes(separateScenes);
assert.equal(two.shortlist.length, 2);
assert.deepEqual(rankScenes(separateScenes, { limit: 1 }).shortlist, two.shortlist.slice(0, 1));
const bounded = rankScenes(separateScenes, { maxBytes: two.evidenceBytes - 1 });
assert.deepEqual(bounded.shortlist, two.shortlist.slice(0, 1));

const oldAndNew = rows([
  [0, 'P1', '정산 내용을 확인해주세요.'],
  ...short.map(([at, actor, text]) => [at + 3600, actor, text]),
  ...short.map(([at, actor, text]) => [at + 7200, actor, text]),
  [10800, 'P1', '이 숙소는 조식 포함이 중요해'],
  [10811, 'P2', '대신 가장 가까운 정류장을 봐야지'],
  [18000, 'P3', '오늘 먹은 간식 얘기하자'],
  [21600, 'P2', '조식은 포기하고 늦잠 자자'],
  [21610, 'P1', '그건 인정']
]);
const hybrid = rankScenes(oldAndNew);
assert.deepEqual(hybrid.ranked.slice(0, 2).map(c => c.kind), ['short_reply_exchange', 'short_reply_exchange']);
assert.deepEqual(hybrid.shortlist.slice(0, 3).map(c => c.kind), [
  'short_reply_exchange', 'preference_and_opposition', 'settlement_notice'
]);
const debate = hybrid.shortlist[1];
assert.deepEqual(debate.beats, { setup: [8], payoff: [11] });
assert.deepEqual(debate.rowIds, [8, 9, 11, 12]);
assert.deepEqual(hybrid.shortlist[2].beats, { record: [1] });
assert.ok(rankScenes(oldAndNew, { includeSeeds: false }).shortlist.every(c => c.kind === 'short_reply_exchange'));

const forecast = scene('prediction_callback', [
  [0, 'P2', '다들 곧 깨어날 듯'],
  [5, 'P1', '오늘 밤에 여기가 시끄러울 것 같아'],
  [12000, 'P1', '알림 많네'],
  [12002, 'P2', '인정 ㅋㅋㅋ']
], { setup: [2], payoff: [3], reaction: [4] });
assert.equal(forecast.shortlist[0].source, 'both');
assert.deepEqual(forecast.shortlist[0].rowIds, [1, 2, 3, 4]);
assert.equal(forecast.shortlist.filter(c => c.kind === 'prediction_callback').length, 1);

const catchphrase = scene('shared_catchphrase', [
  [0, 'P1', '쫀꾸'],
  [1, 'P2', '쫀꾸'],
  [86400, 'P1', '쫀꾸'],
  [86406, 'P2', '오늘도 쫀꾸라고 인사하고 가'],
  [172800, 'P1', '쫀꾸'],
  [172820, 'P2', '쫀꾸']
], { setup: [1], payoff: [2, 4, 6] });
assert.equal(catchphrase.shortlist[0].source, 'seed');

console.log('Local exchange roles, legacy retrieval, diverse ranking, deduplication and whole-scene limits passed.');
