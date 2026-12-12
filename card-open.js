/* 인증서 여는 연출 (디자인 전용)
   티켓이 화면에 들어오면 뒷면(이방뭐야 봉인)으로 올라왔다가 뒤집히며 앞면이 나오고, 도장이 찍힘.
   - 처음 보는 티켓만 한 번. 같은 내용이 다시 그려지면(탭 이동 등) 다시 하지 않음.
   - 기울임(IB.tilt)은 .tkx를, 이 연출은 바깥 .tk3d를 움직여서 서로 겹치지 않음.
   - 움직임 줄이기 설정이면 아무것도 하지 않음. */
(function () {
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce || !('IntersectionObserver' in window)) return;

  var seen = new Set(), queue = [], timer = 0, DUR = 1150, GAP = 130;

  function key(el) {
    var x = el.querySelector('.tkx');
    return (x && x.getAttribute('aria-label')) || el.dataset.tid || '';
  }
  function back() {
    var b = document.createElement('div');
    b.className = 'tk-back'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<div class="tk-back-in"><div class="tk-back-mark">' + (window.IB && IB.mark ? IB.mark(56) : '') + '</div>' +
      '<b>이방뭐야</b><span>CERTIFICATE · 2026</span></div>';
    return b;
  }
  function play(el, delay) {
    var x = el.querySelector('.tkx'); if (!x) return;
    var b = back(), s = document.createElement('i');
    s.className = 'tk-swipe'; s.setAttribute('aria-hidden', 'true');
    x.appendChild(b); x.appendChild(s);
    el.style.setProperty('--tk-d', delay + 'ms');
    el.classList.remove('tk-pre'); el.classList.add('tk-opening');
    setTimeout(function () {
      el.classList.remove('tk-opening'); el.style.removeProperty('--tk-d');
      if (b.parentNode) b.remove(); if (s.parentNode) s.remove();
    }, delay + DUR + 500);
  }
  function flush() {
    timer = 0;
    /* 화면 위에서 아래, 왼쪽에서 오른쪽 순서로 차례차례 */
    queue.sort(function (a, b) { var r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (r.top - q.top) || (r.left - q.left); });
    queue.forEach(function (el, i) { play(el, Math.min(i, 6) * GAP); });
    queue = [];
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); queue.push(e.target);
      if (!timer) timer = setTimeout(flush, 40);
    });
  }, { threshold: 0.02, rootMargin: '0px 0px -8% 0px' });

  function scan(root) {
    (root || document).querySelectorAll('.tk3d').forEach(function (el) {
      if (el._open) return; el._open = 1;
      if (el.closest('[data-ib-static],[data-ib-solo],.tk-focus,#battle')) return;
      var k = key(el); if (!k || seen.has(k)) return; seen.add(k);
      el.classList.add('tk-pre'); io.observe(el);
    });
  }
  /* 아직 안 열린 티켓의 사진 저장·링크 공유를 누르면 연출 없이 바로 보이게 */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ib-photo],[data-ib-link]'); if (!b) return;
    var box = b.closest('[data-ib-box]') || b.parentElement, t = box && box.querySelector('.tk3d.tk-pre');
    if (t) { io.unobserve(t); t.classList.remove('tk-pre'); }
  }, true);
  /* 화면 스크립트가 티켓을 그리면 바로(그려지기 전에) 숨김 상태로 잡아둠 */
  new MutationObserver(function () { scan(document); }).observe(document.documentElement, { childList: true, subtree: true });
  scan(document);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(document); });
})();
