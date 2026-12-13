/* 팩 열기 미리보기: 실험실 설정(주소)대로 만든 카드를 사람마다 팩 하나로 묶어 실제 카드팩 흐름(../pack.js)에 넣음.
   오른쪽 정보판이 비지 않도록 데모 수치(순위 · 기준 · 판정 강도)를 시드로 만들어 붙임 — 실제 분석 결과 아님. */
(function () {
  var Q = new URLSearchParams(location.search), st = LAB.state(Q), PEOPLE = ['지우', '서연', '하린'], cur = 0;
  var UNIT = { '칭호': '개', '표창장': '개', '인증서': '건', '고발서': '건', '질병': '개' };
  function demo(c, person, k) {
    var r = LAB.rng(st.seed + '|demo|' + person + '|' + k), o = c.o, t = o.type, u = UNIT[t] || '개';
    var v = Math.round(LAB.rr(r, 40, 900)), others = PEOPLE.filter(function (p) { return p !== person; }).concat(['도윤', '수아']);
    var ranks = [{ name: person, v: v, me: true }].concat(others.map(function (n) { return { name: n, v: Math.round(v * LAB.rr(r, 0.15, 0.85)) }; }));
    var d = { crit: c.spec.crit, unit: u, ranks: ranks, score: LAB.rr(r, 0.5, 0.95), parts: { margin: LAB.rr(r, 0.5, 1), rare: LAB.rr(r, 0.3, 1), fun: LAB.rr(r, 0.4, 1) } };
    if (t === '인증서') d.thr = Math.max(1, Math.round(v / LAB.rr(r, 2, 9)));
    o.name = person; o.room = '샘플 단톡방'; o.detail = d; o.copy = c.spec.copy || '';
    o.stats = [['기록', v.toLocaleString('ko-KR') + u], ['활동일', Math.round(LAB.rr(r, 12, 240)) + '일']];
    return o;
  }
  var item = function (o) { return '<div class="it" data-ib-box>' + IB.ticket(o) + '<div class="r"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-ib-link>링크 공유</button></div></div>'; };
  function render() {
    var person = PEOPLE[cur], room = [], mine = [];
    for (var i = 0; i < 6; i++) { var s2 = Object.assign({}, st, { seed: st.seed + (i < 2 ? '|room' : '|' + person) }), c = LAB.build(s2, i); (i < 2 ? room : mine).push(demo(c, person, i)); }
    document.getElementById('people').innerHTML = PEOPLE.map(function (p, k) { return '<button type="button" aria-pressed="' + (k === cur) + '" data-p="' + k + '">' + p + '</button>'; }).join('');
    document.getElementById('awardLbl').textContent = '채팅방 공통 · ' + room.length + '장';
    document.getElementById('repLbl').textContent = person + ' · ' + mine.length + '장';
    document.getElementById('awards').innerHTML = room.map(item).join('');
    document.getElementById('rep').innerHTML = mine.map(item).join('');
  }
  document.getElementById('people').addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; cur = +b.dataset.p; render(); });
  document.getElementById('brand').href = './?' + Q;
  render();
})();
