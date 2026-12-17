/* 카드 설명 만들기: 모듈마다 한두 문장을 골라 이어 붙임. 조사 결과 한 줄 + 판단 한 줄(+ 상식 대조). 인용과 숫자를 넣어 자세하게, 75자 안팎까지.
   문장 안의 [가|나|다]는 그중 하나를 고름. if 는 잰 숫자가 맞을 때만 쓰는 문장. k 는 같은 이야기를 두 번 하지 않기 위한 묶음. */
(function (root) {
  'use strict';
  const S = (t, k, when) => ({ t, k: k || '', when });
  /* f = 숫자 그대로의 값, {이름} = 글로 바꾼 값 */
  const M = {
    들킴: {
      조사: [S('{h1}에 {Q1}, {h2}에 {Q2}. 걸린 시간은 {gap}이다.'), S('{Q1:을} 들은 사람은 {wit}명, 책임질 사람은 1명이다.', '', f => f.wit >= 1), S('{Q1:은} 메시지 {n}개 아래에 묻힌 뒤 {Q2:로} 대체되었다.', '', f => f.others >= 20), S('{Q1} 뒤로 대답이 없자 본인이 직접 {Q2:라고} 답하였다.', '', f => f.wit === 0),
        S('{Q1}에서 {Q2}까지 {gap}. 라면을 {ramen}번 끓일 수 있는 시간이다.', '', f => f.g >= 12 && f.g < 1440), S('{w1}의 {Q1:은} {w2:을} 넘기지 못하였다.', '', f => f.g >= 1440 && f.g < 10080 && f.w1 !== f.w2), S('작심삼일까지 {short3}을 남겨 두고 {Q2:이} 나왔다.', '', f => f.g >= 1440 && f.g < 4000), S('{Q1}에서 {Q2}까지, 영화 {films}편을 이어 볼 수 있는 시간이 걸렸다.', '', f => f.g >= 240 && f.g < 4320), S('{Q2} 직후 다른 참여자가 웃었다. {Q1:을} 기억하고 있었던 것으로 보인다.', '', f => f.laugh)],
      판단: [S('{Q1:라고} 선언한 사람과 {Q2:라고} 말한 사람은 동일인으로 확인되었다.'), S('{Q1:은} {gap} 만에 {Q2:로} 개정되었다. 공청회는 열리지 않았다.'), S('{Q1}에 대한 반박문 {Q2:이} 접수되었다. 반박한 사람은 본인이다.'), S('{Q1}의 유통기한은 {gap}, 사인은 {Q2:이다}.'), S('{gap} 전의 본인이 {Q2:을} 보았다면 {Q1}부터 지웠을 것이다.'), S('{Q1:은} 계획이었고 {Q2:은} 실적이다. 차이는 {gap}으로 집계되었다.'), S('{h2}의 본인은 {Q1:을} 기억하지 못하는 것으로 보인다.', '', f => f.late2), S('{Q1}에 걸린 시간은 1초, 그것이 {Q2:로} 바뀌는 데는 {gap}이다.'), S('{gap}이나 고민한 끝에 나온 답이 {Q2:이다}. {Q1:은} 없던 일로 처리한다.', '', f => f.g >= 1440)]
    },
    상습: {
      조사: [S('{first}의 {Q1}부터 {last}의 {QL}까지, 서로 다른 {n}일에 접수되었다.'), S('평균 {every}일마다 돌아왔고, 가장 오래 참은 기간은 {max}일이다.', '', f => f.every >= 2 && f.max > f.min + 2), S('주로 {hour}에 나왔고, 가장 최근 발언은 {QL:이다}.', '', f => f.hourShare >= .4), S('{n}일 중 {wn}일이 {wday}이다. {wday}에 특히 취약한 것으로 보인다.', '', f => f.wn >= 3 && f.wn / f.n >= .3), S('{month}에만 {mn}일. 이 속도라면 {next}일 안에 다시 나온다.', '', f => f.mn >= 3 && f.every >= 2 && f.every <= 40),
        S('{Q1:을} 이만큼 말한 사람은 방 안에 없다. 2등과도 차이가 난다.', '', f => f.rank === 1 && f.rivals >= 1), S('같은 증상을 보이는 사람이 {rivals}명 더 있으나 {n}일을 넘긴 사람은 본인뿐이다.', '', f => f.rank === 1 && f.rivals >= 1), S('한번은 {max}일을 참았으나 {QL:로} 재발하였다.', '', f => f.max >= 21)],
      판단: [S('{Q1}부터 {QL}까지 {d}일이 흘렀고, 달라진 것은 날짜뿐이다.'), S('{n}일째 {Q1}. 이쯤 되면 고민이 아니라 정기 간행물이다.'), S('이 방 사람들은 {Q1} 다음에 올 말을 이미 외우고 있다.'), S('{QL:은} 올해 {n}번째 호이다. 구독을 신청한 사람은 확인되지 않는다.'), S('{d}일 동안 {n}일을 말하였다. 실행한 날은 별도로 접수되지 않았다.'), S('{Q1:은} 안부 인사의 일종으로 분류한다. 답을 원하는 말이 아니었다.'), S('{Q1}, {Q2}, {QL}. 표현만 바꾼 같은 안건이 {n}번 상정되었다.', '', f => f.vary)]
    },
    잠수: {
      조사: [S('{people}명이 메시지 {n}개를 주고받는 동안 본인은 0개를 보냈다.', '', f => f.people >= 2), S('{peak} 하루에만 {pn}개가 오갔지만 본인은 그 자리에 없었다.', '', f => f.pn >= 20), S('{Q0:을} 남기고 사라져 {d}일 뒤 {Q1:로} 돌아왔다.', '', f => f.prev), S('이번이 {times}번째 실종이며, 이번에는 {d}일이 걸렸다.', '', f => f.times >= 2), S('{Q1} 뒤 5분 안에 {greet}명이 말을 이어 갔다. 환영식은 없었다.', '', f => f.greet >= 1), S('{Q1:라고} 돌아왔지만 5분 동안 아무도 답하지 않았다.', '', f => f.greet === 0), S('{h1}에 {Q1:라고} 돌아왔다. 시간은 고르지 않은 것으로 보인다.', '', f => f.late)],
      판단: [S('{d}일 만의 첫마디가 {Q1:이다}. 안부도 사과도 동봉되지 않았다.', '', f => !f.hello), S('밀린 메시지가 {n}개인데 고른 말은 {Q1:이다}.'), S('{Q0}에서 {Q1}까지 {d}일이 있었으나, 본인에게는 줄바꿈 한 번이었다.', '', f => f.prev), S('밀린 대화를 다 읽는 데 {read}. 본인의 답은 {Q1} 한마디였다.', '', f => f.o >= 200), S('실종 신고서를 쓰려던 참에 {Q1:이} 도착하였다.'), S('{d}일 동안 방이 어떻게 되었는지 묻지 않았다. {Q1:이} 더 급했다.'), S('실종이 아니라 [휴가|잠복|동면]{:로} 정정한다. 복귀 보고서는 {Q1:로} 갈음한다.')]
    },
    무시당함: {
      조사: [S('{Q1} 이후 {gap} 동안 {people}명이 다른 이야기를 이어 갔다.', '', f => f.people >= 2), S('{Q1} 이후 {gap} 동안 상대방은 다른 이야기를 하고 있었다.', '', f => f.people === 1), S('{Q1}에서 {QL}까지 {n}번 말했고, 그 사이 메시지 {m}개가 지나갔다.'), S('마지막 요청 {after} 뒤에야 관련된 말이 나왔다. 그 전까지 {m}개가 먼저 지나갔다.', '', f => f.after > 0 && f.after <= 60), S('{QL} 뒤로 한 시간이 지나도 관련된 말은 없었다.', '', f => f.after < 0)],
      판단: [S('{Q1:은} 거절당하지 않았다. 다만 {m}개의 메시지가 먼저 지나갔을 뿐이다.'), S('본 기관은 {Q1:을} 끝까지 읽은 첫 번째 독자이다.'), S('{Q1:이} 통하지 않자 {QL:로} 다시 시도하였다. 끈기는 인정된다.'), S('같은 말을 {n}번 했다면 혼잣말이 아니라 공고이다. 지원자는 없었다.'), S('{Q1}에 대한 첫 번째 정식 답변은 이 문서이다.'), S('{Q1:이} 안 보인 것인지 못 본 척한 것인지는 {m}개의 메시지만이 안다.')]
    },
    유행어: {
      조사: [S('{W:을} 본인이 {n}번 쓰는 동안 나머지 전원은 {m}번 썼다.'), S('하루에 {W:을} {top}번까지 쓴 기록이 있다.', '', f => f.top >= 2), S('원래 말 {stdq}도 {stdn}번 썼다. {W:은} 몰라서 쓴 말이 아니다.', '', f => f.stdn >= 3), S('원래 말 {stdq:은} [거의|사실상] 쓰지 않고 {W:만} 고집하였다.', '', f => f.std && f.stdn <= 1), S('{first}에 처음 나온 {W:은} {last}에도 쓰이고 있었다.'), S('메시지 {rate}개마다 한 번씩 {W:이} 등장한다.', '', f => f.rate >= 2 && f.rate <= 2000)],
      판단: [S('{W:이} {n}번이면 오타가 아니라 [신념|정체성|서체]이다.'), S('{W:을} 보면 보낸 사람 이름을 확인할 필요가 없다.'), S('맞춤법 검사기는 {W} 앞에서 {n}번 침묵하였다.'), S('{W:을} 따라 쓴 사람은 아직 없다. 유행은 시작과 동시에 완성되었다.', '', f => f.fans === 0), S('{W:은} 이 방의 표준어로 {n}번 인준되었다. 국립국어원은 통보받지 못하였다.'), S('{W:은} 고쳐야 할 말이 아니라 보존해야 할 말로 분류한다.')]
    },
    폭주: {
      조사: [S('{Q1} 뒤로 90분 동안 {n}개를 더 보냈다. 평소 하루의 {x}배이다.'), S('{h1}의 {Q1:이} 시작이었다. 이후 메시지의 {share}%가 본인 것이다.', '', f => f.share >= 40), S('{each}초마다 한 개씩, 모두 {chars}자를 보냈다.', '', f => f.each >= 4), S('1분에 {pm}개꼴로 {chars}자를 보냈다.', '', f => f.pm >= 1.5)],
      판단: [S('{Q1:로} 시작해 {Q2:로} 끝났다. 그 사이에 무슨 일이 있었는지는 {n}개의 메시지에 나뉘어 있다.'), S('{Q1} 한마디면 충분했지만 원고지 {pages}장 분량이 더 도착하였다.'), S('첫 안건은 {Q1:이었다}. {Q2}에 이르러 기억하는 사람은 없었을 것으로 추정된다.'), S('대화보다 [연설|생방송|구술 자서전]에 가깝다. 첫 문장은 {Q1}, 마지막 문장은 {Q2:이다}.'), S('{Q2:은} 결론이 아니라 [휴식 공지|중간 저장]이다.')]
    }
  };
  /* 상식 대조: 446개 낱말의 뜻과 대략의 가격을 적은 사전에서 인용 속 낱말을 찾음 */
  const KNOW = {
    two: [S('본 기관의 상식 사전에서 {k1:은} {c1}, {k2:은} {c2}에 해당한다. 두 항목은 같은 시간에 놓이기 어렵다.'), S('상식 사전 대조 결과 {k1:은} {c1}, {k2:은} {c2:로} 분류되었다.')],
    same: [S('상식 사전 대조 결과 {k1:과} {k2:은} 모두 {c1} 항목에 속한다. 낱말은 달라도 같은 이야기이다.'), S('{k2:이} {c1}에 해당하는지를 두고 이견은 없었다. 상식 사전에도 그렇게 적혀 있다.')],
    one: [S('상식 사전에서 {k2:은} {c2:로} 분류된다.'), S('{k2:이} {c2}에 해당한다는 점은 상식 사전으로 확인하였다.')],
    price: [S('상식 사전은 {pk}의 값을 대략 {p1}원에서 {p2}원으로 적고 있다.')]
  };
  const NAME = { 고칼로리: '고열량 음식', 비싼것: '큰 지출', 살: '체중 관리', 놀기: '놀이', 연락: '연락', SNS: 'SNS' };
  const KIND = {}; // 종류 안의 갈래마다 따로 쓰는 판단 (gather-text.js)
  const api = { M, KNOW, NAME, KIND };
  /* 하나의 카드 설명. 돌려주는 값: [{ h: 소제목, t: 글, q: 인용이 들어 있나 }] 와 쓴 문장 코드 */
  function write(m, seed, used, T) {
    const set = M[m.family], f = m.f || {}, v = Object.assign({}, m.vars, m.quotes, m.say), here = new Set(), codes = []; let turn = seed >>> 0;
    const roll = n => { turn = (Math.imul(turn ^ (turn >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return n ? (turn >>> 4) % n : 0; };
    const mix = t => { let h = (seed ^ 0x811c9dc5) >>> 0; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
    const vary = t => t.replace(/\[([^\]]+)\](?:\{:([가-힣]+)\})?/g, (_, a, j) => { const o = a.split('|'), w = o[roll(o.length)]; return w + (j ? T.josa(w, j) : ''); });
    const ok = x => { if (x.when && !x.when(f)) return false; return !/\{/.test(T.fill(x.t.replace(/\{:[가-힣]+\}/g, ''), v)); };
    function take(list, own) {
      const good = list.filter(x => ok(x) && !here.has(x.t)); if (!good.length) return null;
      const fresh = good.filter(x => !used.has(T.code(x.t))); if (own && !fresh.length && set.판단.some(x => ok(x) && !used.has(T.code(x.t)))) return null; const from = fresh.length ? fresh : good, x = from.reduce((a, b) => mix(b.t) < mix(a.t) ? b : a); /* 문장마다 고정된 순위: 나중 방이 다른 문장을 써도 이 방의 선택은 그대로 */
      here.add(x.t); codes.push(T.code(x.t)); return vary(T.fill(x.t, v));
    }
    /* 시각: 같은 날이면 시:분, 아니면 몇 월 며칠 */
    const at = (m.at || []).filter(Boolean), md = s => { const x = /^(\d{2})-(\d{2}) (\d{2}:\d{2})/.exec(s); return x ? [+x[1] + '월 ' + +x[2] + '일', x[3]] : null; }, a0 = at.length && md(at[0]), aL = at.length && md(at[at.length - 1]);
    if (a0 && aL) { const one = a0[0] === aL[0]; v.T1 = one ? a0[1] : a0[0]; v.TL = one ? aL[1] : aL[0]; }
    const out = [], find = take(set.조사) || '', k = m.know, ONE = typeof module !== 'undefined' && module.exports ? require('./one-liner') : root.OneLiner, line = ONE && ONE.L[m.family];
    /* 사진 속 첫 버전 모양: 올해의 + 반어 미덕 머리말, 장면 → 어긋난 사실 (one-liner.js) */
    if (line) { Object.assign(v, ONE.weave(m, v)); const best = line.T.find(ok), one = best ? (here.add(best.t), codes.push(T.code(best.t)), vary(T.fill(best.t, v))) : null; /* 앞쪽 틀이 되면 그걸로 (뒤쪽은 대비용). 같은 방에서 같은 틀이 또 나와도 됨: 다양함보다 한눈에 웃긴 게 먼저 */ if (one) out.push({ h: '한 줄', lead: ONE.irony(m.family, seed), t: one }); }
    const own = ONE && ONE.ownName ? ONE.ownName(m, v, seed) : ''; if (own) out.push({ h: '이름', t: own }); /* 본인 화면 이름 (certs.html이 privateTitle로) */
    if (!out.length) out.push({ h: '조사 결과', t: find }, { h: '판단', t: (KIND[m.family]?.[m.kind] && take(KIND[m.family][m.kind], true)) || take(set.판단) || '' });
    if (k) out.push({ h: '상식 대조', t: (k.mode && take(KNOW[k.mode])) || (k.pk && take(KNOW.price)) || '' });
    // facts = 공개용: 인용 없는 조사 문장만
    const pv = Object.assign({}, m.vars, m.say), sub = ONE && ONE.sub ? ONE.sub(m.family, pv, seed) : '', carry = ONE && ONE.carry ? ONE.carry(m.family, pv, seed) : '';
    return { report: out.filter(x => x.t), facts: /[‘「]/.test(find) ? [] : [find], codes, sub, carry };
  }
  api.write = write; api.conceptName = c => NAME[c] || c;
  api.count = () => { let n = 0, forms = 0; const add = x => { n++; forms += [...x.t.matchAll(/\[([^\]]+)\]/g)].reduce((a, r) => a * r[1].split('|').length, 1); }; for (const s of Object.values(M)) for (const l of Object.values(s)) l.forEach(add); for (const l of Object.values(KNOW)) l.forEach(add); return { sentences: n, forms }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IssueReport = api;
})(typeof self !== 'undefined' ? self : globalThis);
