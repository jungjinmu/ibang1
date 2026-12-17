/* 팩 열기 미리보기: 실험실 설정(주소)대로 만든 카드를 사람마다 팩 하나로 묶어 실제 카드팩 흐름(../pack.js)에 넣음.
   오른쪽 정보판이 비지 않도록 데모 수치(순위 · 기준 · 판정 강도)를 시드로 만들어 붙임 — 실제 분석 결과 아님. */
(function () {
  var Q = new URLSearchParams(location.search), st = LAB.state(Q), PEOPLE = ['지우', '서연', '하린'], cur = 0;
  var demo = function (c, person, k) { return LAB.demo(c, person, k, st.seed); };
  var item = function (o) { return '<div class="it" data-ib-box>' + LAB.fx(IB.ticket(o), o) + '<div class="r"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-ib-link>링크 공유</button></div></div>'; };
  function render() {
    var person = PEOPLE[cur], room = [], mine = [];
    for (var i = 0; i < 6; i++) { var s2 = Object.assign({}, st, { seed: st.seed + (i < 2 ? '|room' : '|' + person) }), c = LAB.build(s2, i); (i < 2 ? room : mine).push(demo(c, person, i)); }
    document.getElementById('people').innerHTML = PEOPLE.map(function (p, k) { return '<button type="button" aria-pressed="' + (k === cur) + '" data-p="' + k + '">' + p + '</button>'; }).join('');
    document.getElementById('awardLbl').textContent = '채팅방 공통 · ' + room.length + '장';
    document.getElementById('repLbl').textContent = person + ' · ' + mine.length + '장';
    document.getElementById('awards').innerHTML = room.map(item).join('');
    document.getElementById('rep').innerHTML = mine.map(item).join('');
    LAB.raster(document);
  }
  document.getElementById('people').addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; cur = +b.dataset.p; render(); });
  document.getElementById('brand').href = './?' + Q;
  render();
})();
