/* 인증서 여는 연출 (디자인 전용)
   티켓이 화면에 들어오면 이방뭐야 뒷면으로 올라와 기다림.
   사람이 누르면(클릭·탭·Enter·Space) 뒤집히며 앞면이 나오고 도장이 찍힘.
   - 한 번 연 티켓은 이 탭(세션) 동안 열린 채로. 같은 내용이 다시 그려져도 다시 덮지 않음.
   - 기울임(IB.tilt)은 .tkx를, 이 연출은 바깥 .tk3d를 움직여서 서로 겹치지 않음.
   - 움직임 줄이기 설정: 뒷면은 그대로, 누르면 뒤집기 없이 바로 앞면. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var SK = 'ib-opened', opened = new Set(), FLIP = 900, GAP = 110, queue = [], timer = 0;
  try { (JSON.parse(sessionStorage.getItem(SK)) || []).forEach(function (k) { opened.add(k); }); } catch (e) {}
  function remember(k) { opened.add(k); try { sessionStorage.setItem(SK, JSON.stringify([].concat(Array.from(opened)).slice(-300))); } catch (e) {} }

  function key(el) { var x = el.querySelector('.tkx'); return (x && x.getAttribute('aria-label')) || ''; }

  function seal(el) {
    var x = el.querySelector('.tkx'); if (!x || el._back) return;
    var b = document.createElement('div');
    b.className = 'tk-back'; b.setAttribute('role', 'button'); b.setAttribute('tabindex', '0'); b.setAttribute('aria-label', '인증서 열기');
    b.innerHTML = '<div class="tk-back-in" aria-hidden="true"><div class="tk-back-mark">' + (window.IB && IB.mark ? IB.mark(56) : '') + '</div>' +
      '<b>이방뭐야</b><span class="tk-back-sub">CERTIFICATE · 2026</span><span class="tk-back-cue">눌러서 열기</span></div>';
    x.appendChild(b); el._back = b; el.classList.add('tk-sealed');
  }
  function open(el, instant) {
    var b = el._back; if (!b || el._opening) return;
    el._opening = 1; remember(key(el));
    var hadFocus = document.activeElement === b;
    var done = function () {
      el.classList.remove('tk-sealed', 'tk-rise', 'tk-opening', 'tk-pre'); el.style.removeProperty('--tk-d');
      if (b.parentNode) b.remove(); var s = el.querySelector('.tk-swipe'); if (s) s.remove();
      el._back = null; el._opening = 0;
    };
    if (instant || reduce) {
      done();
    } else {
      var s = document.createElement('i'); s.className = 'tk-swipe'; s.setAttribute('aria-hidden', 'true');
      el.querySelector('.tkx').appendChild(s);
      b.setAttribute('tabindex', '-1');
      el.classList.remove('tk-rise', 'tk-pre'); el.style.removeProperty('--tk-d');
      void el.offsetWidth; el.classList.add('tk-opening');
      setTimeout(done, FLIP + 450);
    }
    /* 키보드로 열었으면 초점을 앞면의 상세보기로 */
    if (hadFocus) { var m = el.querySelector('.tk-more-btn'); setTimeout(function () { (m || el).focus && (m || el).focus({ preventScroll: true }); }, instant || reduce ? 0 : FLIP * 0.5); }
  }

  /* 화면에 들어오면 뒷면 상태로 차례차례 올라옴 */
  function flush() {
    timer = 0;
    queue.sort(function (a, b) { var r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (r.top - q.top) || (r.left - q.left); });
    queue.forEach(function (el, i) { el.style.setProperty('--tk-d', Math.min(i, 6) * GAP + 'ms'); el.classList.remove('tk-pre'); el.classList.add('tk-rise'); });
    queue = [];
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); queue.push(e.target);
      if (!timer) timer = setTimeout(flush, 40);
    });
  }, { threshold: 0.02, rootMargin: '0px 0px -8% 0px' });

  function scan() {
    document.querySelectorAll('.tk3d').forEach(function (el) {
      if (el._open) return; el._open = 1;
      if (el.closest('[data-ib-static],[data-ib-solo],.tk-focus,#battle')) return;
      var k = key(el); if (!k || opened.has(k)) return;
      seal(el);
      if (!reduce) { el.classList.add('tk-pre'); io.observe(el); }
    });
  }

  /* 누르면 열기. 다른 클릭 처리(모바일 3D 보기 등)보다 먼저 받아서 막음 */
  window.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.tk-back'); if (!b) return;
    var el = b.closest('.tk3d'); if (!el || !el._back) return;
    e.preventDefault(); e.stopImmediatePropagation(); open(el);
  }, true);
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var b = e.target.classList && e.target.classList.contains('tk-back') ? e.target : null; if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); open(b.closest('.tk3d'));
  }, true);
  /* 덮인 티켓의 사진 저장·링크 공유를 누르면 연출 없이 바로 앞면으로 */
  window.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ib-photo],[data-ib-link]'); if (!b) return;
    var box = b.closest('[data-ib-box]') || b.parentElement, t = box && box.querySelector('.tk3d.tk-sealed');
    if (t) { io.unobserve(t); open(t, true); }
  }, true);

  /* 화면 스크립트가 티켓을 그리면 바로(그려지기 전에) 덮어둠 */
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
})();
