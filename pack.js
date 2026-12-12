/* 인증서 카드팩 (디자인 전용)
   1. 사람마다 팩 하나: 방 표창장 → 그 사람 인증서 → 진단서 → 기타 문서 순서
   2. 팩을 누르면 윗부분이 찢어지고, 팩은 내려가고 카드 묶음이 위로 나옴
   3. 맨 위 카드부터 확인. 오른쪽으로 밀면 다음 카드. 카드는 왼쪽, 그래프는 오른쪽(카드 밖)
   4. 마지막 카드를 넘기면 팩이 화면 밖으로 나가고 카드가 화면에 깔림 → 여기서 저장 · 공유
   - 화면 스크립트가 그린 진짜 카드(#awards · #rep · #diagnoses · #personalExtras)는 그대로 두고,
     팩 안에는 복사본만 씀. id · 렌더 함수 · 버튼은 건드리지 않음.
   - 연 팩은 이 탭(세션) 동안 다시 묻지 않음. 저장하는 것은 항목 번호 · 이름 · 발급 순번으로 만든 키뿐. */
(function () {
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var D = function (ms) { return reduce ? 1 : ms; };
  var SRC = ['#awards', '#rep', '#diagnoses', '#personalExtras'];
  var SK = 'ib-packs', done = new Set();
  try { (JSON.parse(sessionStorage.getItem(SK)) || []).forEach(function (k) { done.add(k); }); } catch (e) {}
  var remember = function (k) { done.add(k); try { sessionStorage.setItem(SK, JSON.stringify(Array.from(done).slice(-200))); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TYPE = { '질병': '진단서', '고발서': '고발장' };

  var header = document.querySelector('header.top'), main = document.querySelector('main.wrap');
  if (!header || !main) return;

  /* 대결 · 기타 문서는 카드 아래로 */
  var battle = document.getElementById('battle'), sharedSec = document.getElementById('shared') && document.getElementById('shared').closest('section');
  if (sharedSec) main.after(sharedSec);
  if (battle) main.after(battle);

  /* ---------- 무대 ---------- */
  var stage = document.createElement('section');
  stage.id = 'pack'; stage.className = 'pk'; stage.hidden = true;
  stage.setAttribute('aria-label', '인증서 팩'); stage.setAttribute('data-ib-static', '');
  stage.innerHTML =
    '<div class="pk-people"></div>' +
    '<div class="pk-scene">' +
      '<div class="pk-bag pk-bagback" aria-hidden="true"></div>' +
      '<div class="pk-stack"></div>' +
      '<div class="pk-bag pk-bagfront" role="button" tabindex="0" aria-label="팩 열기">' +
        '<div class="pk-strip" aria-hidden="true"></div>' +
        '<div class="pk-body"><div class="pk-face"></div></div>' +
      '</div>' +
      '<button type="button" class="pk-next" id="pkNext" aria-label="다음 카드"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button>' +
    '</div>' +
    '<aside class="pk-info" aria-live="polite"></aside>' +
    '<button type="button" class="pk-skip" id="pkSkip">건너뛰기</button>';
  header.after(stage);
  var scene = stage.querySelector('.pk-scene'), stack = stage.querySelector('.pk-stack'), info = stage.querySelector('.pk-info');
  var back = stage.querySelector('.pk-bagback'), front = stage.querySelector('.pk-bagfront'), strip = stage.querySelector('.pk-strip'), body = stage.querySelector('.pk-body');
  var face = stage.querySelector('.pk-face'), next = stage.querySelector('.pk-next'), skip = stage.querySelector('.pk-skip'), peopleSlot = stage.querySelector('.pk-people');

  var phase = 'idle', curKey = '', reals = [], cards = [], total = 0, G = null, peopleHome = null;

  /* ---------- 진짜 카드 읽기 ---------- */
  function readReals() {
    var out = [];
    SRC.forEach(function (sel) { var s = document.querySelector(sel); if (s) s.querySelectorAll('.tk3d').forEach(function (el) { out.push(el); }); });
    return out;
  }
  function data(el) { return (window.IB && IB._t && IB._t[el.dataset.tid]) || {}; }
  function personName() { var b = document.querySelector('#people button[aria-pressed="true"]'); return b ? (b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.nodeValue : b.textContent) : ''; }
  function keyOf(list) {
    var s = (new URLSearchParams(location.search).get('room') || '') + '|' + list.map(function (el) { var o = data(el); return [o.rid, o.name, o.look && o.look.serial].join(':'); }).join(',');
    var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36) + s.length.toString(36);
  }

  /* ---------- 크기 · 위치 ---------- */
  var RATIO = 1.75;
  function measureRatio(c) { var x = c.querySelector('.tkx'); if (!x) return; var prev = x.style.zoom; x.style.zoom = 1; var h = c.offsetHeight, w = c.offsetWidth; x.style.zoom = prev; if (w && h) RATIO = h / w; }
  function geo() {
    var W = scene.clientWidth || main.clientWidth, vh = innerHeight, wide = W >= 860;
    var avail = vh - (scene.getBoundingClientRect().top + scrollY) - 18, H, CW;
    if (wide) { H = Math.max(520, avail); CW = Math.min(340, (H - 80) / RATIO, (H - 48) / 1.09 / RATIO, W * 0.4); }
    else { CW = Math.min(280, W * 0.64, (vh * 0.5) / RATIO); }
    var CH = CW * RATIO, PW = CW * 1.16, PH = CH * 1.09;
    if (!wide) H = CH + 30 + PH * 0.3;
    var g = { W: W, H: H, wide: wide, CW: CW, CH: CH, PW: PW, PH: PH };
    g.sBag = { x: (W - PW) / 2, y: wide ? Math.max(20, (H - PH) / 2) : 16 };
    g.sStack = { x: (W - CW) / 2, y: g.sBag.y + PH * 0.075 };
    var cx = wide ? Math.max(CW / 2 + 16, W * 0.27) : W / 2;
    g.rStack = { x: cx - CW / 2, y: wide ? 26 : 14 };
    g.rBag = { x: cx - PW / 2, y: H - PH * 0.24 };
    g.next = wide ? { x: g.rStack.x + CW + 22, y: g.rStack.y + CH / 2 - 26 } : { x: W - 50, y: g.rStack.y + CH / 2 - 22 };
    g.info = wide ? { x: Math.min(W - 360, g.rStack.x + CW + 96), y: 26 } : null;
    return g;
  }
  function place(el, p, w, h) { el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; if (w != null) el.style.width = w + 'px'; if (h != null) el.style.height = h + 'px'; }
  function teeth(w, h, edge) { /* 찢는 선: 톱니 모양 */
    var n = Math.max(6, Math.round(w / 12)), s = w / n, d = 7, pts = [];
    if (edge === 'top') { pts.push('0 ' + d + 'px'); for (var i = 0; i < n; i++) pts.push((i * s + s / 2).toFixed(1) + 'px 0', ((i + 1) * s).toFixed(1) + 'px ' + d + 'px'); pts.push('100% 100%', '0 100%'); }
    else { pts.push('0 0', '100% 0'); for (var j = n; j > 0; j--) pts.push((j * s).toFixed(1) + 'px calc(100% - ' + d + 'px)', ((j - 1) * s + s / 2).toFixed(1) + 'px 100%'); pts.push('0 calc(100% - ' + d + 'px)'); }
    return 'polygon(' + pts.join(',') + ')';
  }
  function layout(which) {
    G = geo(); var g = G;
    scene.style.height = g.H + 'px'; stage.classList.toggle('pk-wide', g.wide);
    var bagP = which === 'review' ? g.rBag : g.sBag, stP = which === 'review' ? g.rStack : g.sStack;
    [back, front].forEach(function (b) { place(b, bagP, g.PW, g.PH); });
    place(stack, stP, g.CW, g.CH);
    var sh = g.PH * 0.075; strip.style.height = sh + 'px'; body.style.top = sh + 'px'; body.style.height = (g.PH - sh) + 'px';
    strip.style.clipPath = teeth(g.PW, sh, 'bottom'); body.style.clipPath = teeth(g.PW, g.PH - sh, 'top');
    stack.querySelectorAll('.tkx').forEach(function (x) { x.style.zoom = Math.min(1, g.CW / 360).toFixed(4); });
    place(next, g.next);
    if (g.info) { place(info, { x: g.info.x + scene.offsetLeft, y: g.info.y + scene.offsetTop }); info.style.width = Math.min(540, g.W - g.info.x) + 'px'; info.style.maxHeight = (g.H - 52) + 'px'; }
    else { info.style.left = info.style.top = info.style.width = info.style.maxHeight = ''; }
  }

  /* ---------- 팩 겉면 · 카드 복사본 ---------- */
  function drawFace(name, n) {
    face.innerHTML = '<div class="pk-mark">' + (window.IB && IB.mark ? IB.mark(44) : '') + '</div>' +
      '<b class="pk-brand">이방뭐야</b><span class="pk-ed">2026 CHAT WRAPPED</span>' +
      '<div class="pk-who"><span class="pk-name">' + esc(name) + '</span><span class="pk-cnt">' + n + '장</span></div>' +
      '<span class="pk-cue">눌러서 열기</span>';
  }
  function cloneOf(real) {
    var c = real.cloneNode(true);
    c.className = 'tk3d'; c.removeAttribute('tabindex'); c.removeAttribute('role'); c.removeAttribute('aria-label'); c.removeAttribute('style');
    c.querySelectorAll('.tk-back,.tk-swipe,.tk-more,.tk-more-btn').forEach(function (x) { x.remove(); });
    var x = c.querySelector('.tkx'); if (x) x.style.transform = '';
    var s = c.querySelector('.tk-sh'); if (s) s.style.transform = '';
    var w = document.createElement('div'); w.className = 'pk-c'; w.appendChild(c); w._real = real;
    return w;
  }
  function restack(animate) {
    cards.forEach(function (w, i) {
      w.style.transition = animate ? 'transform .38s cubic-bezier(.2,.8,.2,1),opacity .3s' : 'none';
      w.style.transform = 'translateY(' + (i * 9) + 'px) scale(' + (1 - i * 0.035).toFixed(3) + ')';
      w.style.opacity = i < 4 ? 1 : 0; w.style.zIndex = 100 - i;
      w.setAttribute('aria-hidden', i ? 'true' : 'false'); if ('inert' in w) w.inert = !!i;
    });
  }

  /* ---------- 오른쪽 그래프 ---------- */
  function drawInfo(i) {
    var w = cards[0]; if (!w) { info.innerHTML = ''; return; }
    var o = data(w._real), d = o.detail || {}, stats = (o.stats || []).slice(0, 4);
    var more = w._real.querySelector('.tk-more-in'), extra = '';
    if (more) {
      var m = more.cloneNode(true);
      m.querySelectorAll('section').forEach(function (s) { if (s.querySelector('.tk-reason,.tk-notes')) s.remove(); });
      m.querySelectorAll('.tk-sign').forEach(function (s) { s.remove(); });
      extra = m.innerHTML;
    }
    info.innerHTML =
      '<div class="pk-i-hd"><span class="pk-i-type">' + esc(TYPE[o.type] || o.type || '') + (o.issuer ? ' · ' + esc(o.issuer) : '') + '</span><span class="pk-i-n">' + (i + 1) + ' / ' + total + '</span></div>' +
      '<h2 class="pk-i-title">' + esc(o.title || '') + '</h2>' +
      '<p class="pk-i-who">' + esc(o.name || '') + '</p>' +
      (stats.length ? '<div class="pk-i-stats">' + stats.map(function (s) { return '<div><span>' + esc(s[0]) + '</span><b>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>' : '') +
      (d.crit ? '<blockquote class="pk-i-crit">' + esc(d.crit) + '</blockquote>' : '') +
      (extra ? '<div class="pk-i-more">' + extra + '</div>' : '');
    var mi = info.querySelector('.pk-i-more'); if (mi) requestAnimationFrame(function () { requestAnimationFrame(function () { mi.classList.add('on'); }); });
    if (!reduce) info.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    info.scrollTop = 0;
  }

  /* ---------- 단계 ---------- */
  function movePeople(intoStage) {
    var p = document.getElementById('people'); if (!p) return;
    if (!peopleHome) peopleHome = { parent: p.parentNode, next: p.nextSibling };
    if (intoStage) { if (p.parentNode !== peopleSlot) peopleSlot.appendChild(p); }
    else if (p.parentNode === peopleSlot) peopleHome.parent.insertBefore(p, peopleHome.next && peopleHome.next.parentNode === peopleHome.parent ? peopleHome.next : null);
  }
  function seal(list, key) {
    phase = 'sealed'; curKey = key; reals = list;
    document.body.classList.add('pk-on'); stage.hidden = false; stage.className = 'pk pk-sealed';
    movePeople(true);
    stack.innerHTML = ''; cards = list.map(cloneOf); total = cards.length;
    cards.forEach(function (w) { stack.appendChild(w); });
    drawFace(personName() || data(list[list.length - 1]).name || '', total);
    measureRatio(cards[0]); layout('sealed'); restack(false);
    info.innerHTML = ''; stack.style.zIndex = 2;
    strip.style.transform = strip.style.opacity = '';
    [back, front, stack, strip].forEach(function (e) { e.getAnimations().forEach(function (a) { a.cancel(); }); e.style.transform = ''; });
    if (window.IB && IB.fit) IB.fit(stage);
  }
  function T(e, kf, ms, opt) { return e.animate(kf, Object.assign({ duration: D(ms), fill: 'both', easing: 'linear' }, opt || {})); }
  function open() {
    if (phase !== 'sealed') return;
    phase = 'opening'; stage.className = 'pk pk-opening' + (G && G.wide ? ' pk-wide' : '');
    var g = G, bdx = g.sBag.x - g.rBag.x, bdy = g.sBag.y - g.rBag.y, sdx = g.sStack.x - g.rStack.x, sdy = g.sStack.y - g.rStack.y;
    layout('review');
    var tr = function (x, y, r) { return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (r ? ' rotate(' + r + 'deg)' : ''); };
    var DUR = 1650, sink = g.CH * 0.56, rise = g.CH * 0.48;
    var bag = [
      { offset: 0, transform: tr(bdx, bdy) },
      { offset: 0.06, transform: tr(bdx, bdy, -3) }, { offset: 0.12, transform: tr(bdx, bdy, 3) }, { offset: 0.18, transform: tr(bdx, bdy, -1.5) },
      { offset: 0.24, transform: tr(bdx, bdy), easing: 'cubic-bezier(.45,0,.3,1)' },
      { offset: 0.58, transform: tr(bdx, bdy + sink), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 1, transform: tr(0, 0) }];
    T(back, bag, DUR); T(front, bag, DUR);
    T(stack, [
      { offset: 0, transform: tr(sdx, sdy) }, { offset: 0.24, transform: tr(sdx, sdy), easing: 'cubic-bezier(.45,0,.3,1)' },
      { offset: 0.58, transform: tr(sdx, sdy - rise), easing: 'cubic-bezier(.4,0,.2,1)' }, { offset: 1, transform: tr(0, 0) }], DUR);
    T(strip, [{ offset: 0, transform: 'none', opacity: 1 }, { offset: 0.2, transform: 'none', opacity: 1, easing: 'cubic-bezier(.3,0,.6,1)' },
      { offset: 0.42, transform: 'translate(46px,-110px) rotate(24deg)', opacity: 0 }, { offset: 1, transform: 'translate(46px,-110px) rotate(24deg)', opacity: 0 }], DUR);
    setTimeout(function () { stack.style.zIndex = 5; }, D(DUR * 0.55));
    setTimeout(function () {
      if (phase !== 'opening') return;
      phase = 'review'; stage.className = 'pk pk-review' + (G.wide ? ' pk-wide' : '');
      drawInfo(0); next.focus({ preventScroll: true });
      if (!reduce && cards[0]) cards[0].animate([{ transform: 'none' }, { transform: 'translateX(26px) rotate(2deg)' }, { transform: 'none' }, { transform: 'translateX(16px) rotate(1deg)' }, { transform: 'none' }], { duration: 1100, delay: 350, easing: 'ease-in-out', composite: 'add' });
    }, D(DUR));
  }
  function advance(fromDrag) {
    if (phase !== 'review' || !cards.length) return;
    var w = cards.shift(), dx = G.W, last = !cards.length;
    w.style.transition = 'none';
    var cur = w.style.transform || 'none';
    var a = w.animate([{ transform: fromDrag || cur, opacity: 1 }, { transform: 'translate(' + dx + 'px,-40px) rotate(26deg)', opacity: 0 }], { duration: D(420), easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
    a.onfinish = function () { w.remove(); };
    restack(true);
    if (last) finish(true); else drawInfo(total - cards.length);
  }
  function finish(anim) {
    if (phase === 'idle' || phase === 'closing') return;
    var wasSealed = phase === 'sealed' || phase === 'opening';
    phase = 'closing'; remember(curKey); stage.className = 'pk pk-closing' + (G && G.wide ? ' pk-wide' : '');
    var r = (wasSealed ? front : stack).getBoundingClientRect(), origin = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: G ? G.CW : 300 };
    if (!anim || reduce) { lay(null); return; }
    info.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    [back, front].forEach(function (b) { b.getAnimations().forEach(function (a) { a.commitStyles && a.commitStyles(); a.cancel(); }); b.animate([{ transform: b.style.transform || 'none' }, { transform: 'translateY(' + (G.H + 80) + 'px)' }], { duration: 560, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }); });
    setTimeout(function () { lay(origin); }, wasSealed ? 120 : 520);
  }
  /* 카드를 화면에 깔기 */
  function lay(origin) {
    phase = 'idle'; stage.hidden = true; stage.className = 'pk'; document.body.classList.remove('pk-on');
    movePeople(false); stack.innerHTML = ''; cards = [];
    scrollTo(0, 0);
    if (!origin) return;
    var list = readReals();
    list.forEach(function (el, i) {
      var b = el.getBoundingClientRect(); if (!b.width) return;
      var dx = origin.x - (b.left + b.width / 2), dy = origin.y - (b.top + b.height / 2), s = Math.max(0.4, Math.min(1.6, origin.w / b.width));
      el.animate([{ transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + s.toFixed(3) + ') rotate(' + (i % 2 ? 4 : -4) + 'deg)', opacity: 0 },
        { offset: 0.12, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: i * 70, easing: 'cubic-bezier(.2,.75,.25,1.04)', fill: 'backwards' });
    });
    main.querySelectorAll('h2,.people,.it .r,.issuer-grid,#issuerResult').forEach(function (e) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 250 + list.length * 40, fill: 'backwards' }); });
  }

  /* ---------- 끌어서 넘기기 ---------- */
  var drag = null;
  stack.addEventListener('pointerdown', function (e) {
    if (phase !== 'review' || !cards[0] || !cards[0].contains(e.target)) return;
    var w = cards[0]; w.setPointerCapture(e.pointerId); w.style.transition = 'none';
    w.getAnimations().forEach(function (a) { a.cancel(); });
    drag = { w: w, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, vx: 0, id: e.pointerId };
  });
  stack.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    drag.vx = (dx - drag.dx) / Math.max(1, now - drag.t); drag.t = now; drag.dx = dx;
    var x = dx < 0 ? dx * 0.25 : dx;
    drag.tf = 'translate(' + x.toFixed(1) + 'px,' + (dy * 0.15).toFixed(1) + 'px) rotate(' + (x * 0.055).toFixed(2) + 'deg)';
    drag.w.style.transform = drag.tf;
  });
  var up = function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (d.dx > 110 || (d.dx > 36 && d.vx > 0.45)) advance(d.tf);
    else { d.w.style.transition = 'transform .45s cubic-bezier(.3,1.5,.5,1)'; d.w.style.transform = 'none'; }
  };
  stack.addEventListener('pointerup', up); stack.addEventListener('pointercancel', up);

  /* ---------- 입력 ---------- */
  front.addEventListener('click', open);
  front.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  next.addEventListener('click', function () { advance(); });
  skip.addEventListener('click', function () { finish(phase === 'review'); });
  document.addEventListener('keydown', function (e) {
    if (phase !== 'review' || e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); advance(); }
  });
  var rz = 0;
  addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (phase === 'sealed') layout('sealed'); else if (phase === 'review') layout('review'); }, 80); });

  /* ---------- 화면 스크립트가 다시 그릴 때마다 맞춤 ---------- */
  function sync() {
    var list = readReals();
    if (!list.length) { if (phase !== 'idle') { phase = 'idle'; stage.hidden = true; document.body.classList.remove('pk-on'); movePeople(false); } return; }
    var key = keyOf(list);
    if (key === curKey && phase !== 'idle') { reals = list; return; }
    if (done.has(key)) { curKey = key; if (phase !== 'idle') lay(null); return; }
    seal(list, key);
    scrollTo(0, 0);
  }
  var pend = 0;
  var mo = new MutationObserver(function () { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; sync(); }); });
  SRC.forEach(function (sel) { var s = document.querySelector(sel); if (s) mo.observe(s, { childList: true }); });
  var pp = document.getElementById('people'); if (pp) mo.observe(pp, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
})();
