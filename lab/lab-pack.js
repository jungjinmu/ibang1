/* 팩 열기 미리보기: 실험실 설정(주소)대로 만든 카드를 사람마다 팩 하나로 묶어 실제 카드팩 흐름(../pack.js)에 넣음.
   오른쪽 정보판이 비지 않도록 데모 수치(순위 · 기준 · 판정 강도)를 시드로 만들어 붙임 — 실제 분석 결과 아님. */
(function () {
  var Q = new URLSearchParams(location.search), st = LAB.state(Q), PEOPLE = ['지우', '서연', '하린'], cur = 0;
  var awardRow = document.getElementById('awards'), personalRow = document.getElementById('rep');
  function item(o, index) {
    return '<div class="it" data-ib-box>' + IB.ticket(o) + '<div class="r"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-lab-variant="' +
      index + '">링크 공유</button></div></div>';
  }
  function render() {
    var person = PEOPLE[cur], room = [], mine = [];
    for (var i = 0; i < 6; i++) {
      var c = LAB.build(st, i), shared = c.spec.type === '표창장';
      (shared ? room : mine).push(item(LAB.demo(c, shared ? '샘플 단톡방' : person, i, st.seed), i));
    }
    document.getElementById('people').innerHTML = PEOPLE.map(function (p, k) { return '<button type="button" aria-pressed="' + (k === cur) + '" data-p="' + k + '">' + p + '</button>'; }).join('');
    document.getElementById('awardLbl').textContent = '채팅방 공통 · ' + room.length + '장';
    document.getElementById('repLbl').textContent = person + ' · ' + mine.length + '장';
    awardRow.parentElement.hidden = !room.length;
    personalRow.parentElement.hidden = !mine.length;
    awardRow.innerHTML = room.join('');
    personalRow.innerHTML = mine.join('');
  }
  document.getElementById('people').addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; cur = +b.dataset.p; render(); });
  document.querySelector('main').addEventListener('click', function (e) {
    var link = e.target.closest('[data-lab-variant]');
    if (!link) return;
    var index = Number(link.dataset.labVariant), url = new URL('./?' + LAB.query(st, index), location.href);
    IB.shareLink(url.href, LAB.build(st, index).spec.name).then(function (result) {
      if (result === 'copied') IB.toast('URL을 복사했어요');
    }).catch(function () { IB.toast('URL을 만들 수 없어요'); });
  });
  document.getElementById('brand').href = './?' + LAB.query(st);
  render();
})();
