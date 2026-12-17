/* 인증서 카드팩 (디자인 전용)
   1. 사람마다 팩 하나: 방 표창장 → 그 사람 인증서 → 진단서 → 기타 문서 순서
   2. 팩을 누르면 윗부분이 찢어지고, 팩은 내려가고 카드 묶음이 위로 나옴
   3. 맨 위 카드부터 확인. 오른쪽으로 밀면 다음 카드. 카드는 왼쪽, 그래프는 오른쪽(카드 밖)
   4. 마지막 카드를 넘기면 팩이 화면 밖으로 나가고 카드가 화면에 깔림 → 여기서 저장 · 공유
   - 화면 스크립트가 그린 진짜 카드(#awards · #rep · #diagnoses · #personalExtras)는 그대로 두고,
     팩 안에는 복사본만 씀. id · 렌더 함수 · 버튼은 건드리지 않음.
   - 연 팩은 이 페이지를 보는 동안만 다시 묻지 않음(브라우저에 저장하지 않음). 펼친 화면의 다시 열기로 언제든 다시. */
(function () {
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var D = function (ms) { return reduce ? 1 : ms; };
  var SRC = ['#awards', '#rep', '#diagnoses', '#personalExtras'];
  /* 연 팩은 이 페이지를 보는 동안만 기억 (새로고침 · 다시 올리기 · 새 방문이면 다시 팩부터) */
  var done = new Set();
  var remember = function (k) { done.add(k); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TYPE = { '질병': '진단서', '고발서': '고발장' };

  var header = document.querySelector('header.top'), main = document.querySelector('main.wrap');
  if (!header || !main) return;

  /* 대결 · 기타 문서는 카드 아래로 */
  var battle = document.getElementById('battle');
  if (battle) main.after(battle);

  /* ---------- 무대 ---------- */
  var stage = document.createElement('section');
  stage.id = 'pack'; stage.className = 'pk'; stage.hidden = true;
  stage.setAttribute('aria-label', '인증서 팩'); stage.setAttribute('data-ib-static', '');
  stage.innerHTML =
    '<div class="pk-people"></div>' +
    '<div class="pk-scene">' +
      '<div class="pk-bag pk-bagback" aria-hidden="true"></div>' +
      '<div class="pk-glow" aria-hidden="true"></div>' +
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
  var replay = document.createElement('button');
  replay.type = 'button'; replay.id = 'pkReplay'; replay.className = 'pk-replay'; replay.hidden = true;
  replay.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg><span>다시 열기</span>';
  main.prepend(replay);
  replay.addEventListener('click', function () {
    var list = readReals(); if (!list.length) return;
    var key = keyOf(list); done.delete(key); seal(list, key); scrollTo(0, 0);
    front.focus({ preventScroll: true });
  });
  var scene = stage.querySelector('.pk-scene'), stack = stage.querySelector('.pk-stack'), info = stage.querySelector('.pk-info');
  var back = stage.querySelector('.pk-bagback'), front = stage.querySelector('.pk-bagfront'), strip = stage.querySelector('.pk-strip'), body = stage.querySelector('.pk-body');
  var glow = stage.querySelector('.pk-glow'), face = stage.querySelector('.pk-face'), next = stage.querySelector('.pk-next'), skip = stage.querySelector('.pk-skip'), peopleSlot = stage.querySelector('.pk-people');

  var phase = 'idle', curKey = '', reals = [], cards = [], total = 0, G = null, peopleHome = null;

  /* ---------- 진짜 카드 읽기 ---------- */
  function readReals() {
    var out = [];
    SRC.forEach(function (sel) { var s = document.querySelector(sel); if (s) s.querySelectorAll('.tk3d').forEach(function (el) { out.push(el); }); });
    return out;
  }
  function showReplay(list) {
    var first = list[0], home = first && first.closest('section');
    if (home && replay.parentNode !== home) home.prepend(replay);
    replay.hidden = !first;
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
  /* 가장 긴 카드 기준으로 팩 크기를 정함 (진단서처럼 긴 카드가 팩 밖으로 삐져나오지 않게) */
  function measure() {
    var pw = stack.style.width, mx = 0; stack.style.width = '360px';
    cards.forEach(function (w) { var t = w.querySelector('.tk3d'), x = w.querySelector('.tkx'); if (x) x.style.zoom = 1; var h = t ? t.offsetHeight : 0; if (h > mx) mx = h; });
    stack.style.width = pw; if (mx) RATIO = mx / 360;
  }
  function geo() {
    var W = scene.clientWidth || main.clientWidth, vh = innerHeight, wide = W >= 860;
    var avail = vh - (scene.getBoundingClientRect().top + scrollY) - 18, H, CW;
    if (wide) { H = Math.max(520, avail); CW = Math.min(340, (H - 80) / RATIO, (H - 48) / 1.13 / RATIO, W * 0.4); }
    else { CW = Math.min(280, W * 0.64, (vh * 0.5) / RATIO); }
    var CH = CW * RATIO, PW = CW * 1.16, PH = CH * 1.13;
    if (!wide) H = CH + 30 + PH * 0.3;
    var g = { W: W, H: H, wide: wide, CW: CW, CH: CH, PW: PW, PH: PH };
    g.sBag = { x: (W - PW) / 2, y: wide ? Math.max(20, (H - PH) / 2) : 16 };
    g.sStack = { x: (W - CW) / 2, y: g.sBag.y + PH * 0.075 };
    var cx = wide ? Math.max(CW / 2 + 16, W * 0.27) : W / 2;
    g.rStack = { x: cx - CW / 2, y: wide ? 26 : 14 };
    g.rBag = { x: cx - PW / 2, y: H - PH * 0.24 };
    g.next = wide ? { x: g.rStack.x + CW + 22, y: g.rStack.y + CH / 2 - 26 } : { x: W - 50, y: g.rStack.y + CH / 2 - 22 };
    g.info = wide ? { x: Math.min(W - 360, g.rStack.x + CW + 96), y: 26 } : null;
    /* 휴대폰 보기: 카드를 왼쪽에 작게(최대 150px), 오른쪽엔 제목, 아래엔 그래프가 스크롤 없이 보이게 */
    if (!wide) { g.s = Math.min(1, Math.min(150, W * 0.4) / CW); g.next = { x: 16 + CW * g.s - 18, y: g.rStack.y + CH * g.s * 0.5 - 22 }; }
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
    var tall = which === 'review' && g.wide ? Math.max(g.H, 670) : g.H; /* 정보판이 잘리지 않고 한눈에 보이게 */
    scene.style.height = tall + 'px'; stage.classList.toggle('pk-wide', g.wide);
    var bagP = which === 'review' ? g.rBag : g.sBag, stP = which === 'review' ? g.rStack : g.sStack;
    [back, front].forEach(function (b) { place(b, bagP, g.PW, g.PH); });
    place(stack, stP, g.CW, g.CH);
    var sh = g.PH * 0.075; strip.style.height = sh + 'px'; body.style.top = sh + 'px'; body.style.height = (g.PH - sh) + 'px';
    strip.style.clipPath = teeth(g.PW, sh, 'bottom'); body.style.clipPath = teeth(g.PW, g.PH - sh, 'top');
    stack.querySelectorAll('.tkx').forEach(function (x) { x.style.zoom = Math.min(1, g.CW / 360).toFixed(4); });
    place(next, g.next);
    if (!g.wide) { var st = stage.style, s = g.s; st.setProperty('--pk-s', s.toFixed(4)); st.setProperty('--pk-dx', (16 - g.rStack.x).toFixed(1) + 'px'); st.setProperty('--pk-cw', (g.CW * s).toFixed(1) + 'px'); st.setProperty('--pk-ch', (g.CH * s).toFixed(1) + 'px'); st.setProperty('--pk-rh', (g.rStack.y + g.CH * s + 12).toFixed(1) + 'px'); st.setProperty('--pk-top', g.rStack.y + 'px'); }
    if (g.info) { place(info, { x: g.info.x + scene.offsetLeft, y: g.info.y + scene.offsetTop }); info.style.width = Math.min(720, g.W - g.info.x) + 'px'; info.style.maxHeight = (tall - 34) + 'px'; }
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
  function restack(animate, flush) {
    cards.forEach(function (w, i) {
      w.style.transition = animate ? 'transform .5s cubic-bezier(.3,1.35,.5,1),opacity .3s' : 'none';
      w.style.transform = flush ? 'none' : 'translateY(' + (i * 9) + 'px) scale(' + (1 - i * 0.035).toFixed(3) + ')';
      w.style.opacity = i < 4 ? 1 : 0; w.style.zIndex = 100 - i;
      w.setAttribute('aria-hidden', i ? 'true' : 'false'); if ('inert' in w) w.inert = !!i;
    });
  }

  /* ---------- 오른쪽 그래프 ---------- */
  function drawInfo(i) {
    var w = cards[0]; if (!w) { info.innerHTML = ''; return; }
    info.innerHTML = IB.ticketInfo(data(w._real), { i: i + 1, total: total });
    info.scrollTop = 0;
    IB.infoPlay(info);
    if (reduce) return;
    /* 위에서부터 차례로 들어옴. 방향은 카드마다 조금씩 다르게 */
    var from = ['translateY(16px)', 'translateX(22px)', 'translateY(-12px) scale(.98)'][i % 3], k = 0;
    [].slice.call(info.querySelectorAll('.ti-hd,.ti-title,.ti-who,.ti-copy,.ti-viz,.ti-big,.ti-line,.ti>section,.ti-stats>div,.ti-crit,.ti-more>section')).forEach(function (e) {
      e.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 40 + k++ * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
    var bd = info.querySelector('.ti-badge'); if (bd) bd.animate([{ transform: 'scale(.3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(6deg)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
  }

  /* ---------- 효과 ---------- */
  var PAL = ['#004BFA', '#F86227', '#FFE45C', '#FFEEDB', '#272727'], GOLD = ['#FFE45C', '#E2B400', '#FFF4C2', '#C8961E', '#FFFFFF'];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  /* 종이 조각 · 별 튀기기 (scene 좌표) */
  function burst(x, y, n, o) {
    if (reduce) return; o = o || {};
    for (var i = 0; i < n; i++) {
      var e = document.createElement('i'); e.className = 'pk-bit' + (o.star ? ' star' : '');
      var col = (o.pal || PAL)[i % (o.pal || PAL).length];
      if (o.star) { e.textContent = '✦'; e.style.color = col; } else e.style.background = col;
      e.style.left = x + 'px'; e.style.top = y + 'px';
      var a = rnd(o.a0 == null ? -160 : o.a0, o.a1 == null ? -20 : o.a1) * Math.PI / 180, d = rnd(o.d0 || 80, o.d1 || 220), dx = Math.cos(a) * d, dy = Math.sin(a) * d, r = rnd(-540, 540);
      scene.appendChild(e);
      e.animate([{ transform: 'translate(-50%,-50%) scale(' + (o.star ? .2 : 1) + ')', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(0) + 'px),calc(-50% + ' + dy.toFixed(0) + 'px)) rotate(' + (r * .6).toFixed(0) + 'deg) scale(1)', opacity: 1, offset: .55 },
        { transform: 'translate(calc(-50% + ' + (dx * 1.15).toFixed(0) + 'px),calc(-50% + ' + (dy + (o.star ? -10 : 90)).toFixed(0) + 'px)) rotate(' + r.toFixed(0) + 'deg) scale(' + (o.star ? 0 : .8) + ')', opacity: 0 }],
        { duration: rnd(800, 1300), delay: rnd(0, 90), easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' }).onfinish = function () { this.effect.target.remove(); };
    }
  }
  function scenePt(el, fx, fy) { var r = el.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width * fx, y: r.top - s.top + r.height * fy }; }
  /* 카드가 맨 위로 올라올 때: 문서 종류마다 다른 등장 */
  function reveal(w) {
    if (reduce || !w) return;
    var o = data(w._real), t = w.querySelector('.tk3d'), x = w.querySelector('.tkx'), st = w.querySelector('.tk-stamp'); if (!x) return;
    var fx = function (cls, ms) { var e = document.createElement('i'); e.className = 'pk-fx ' + cls; x.appendChild(e); setTimeout(function () { e.remove(); }, ms); return e; };
    t.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1.035)', offset: .45 }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    if (st) {
      var ang = ['-26deg', '18deg', '-8deg'][Math.floor(Math.random() * 3)];
      st.animate([{ transform: 'scale(2.4) rotate(' + ang + ')', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .62 }, { transform: 'none', opacity: .88 }], { duration: 460, delay: 260, easing: 'cubic-bezier(.5,0,.6,1.4)', fill: 'backwards', composite: 'add' });
      var ring = document.createElement('i'); ring.className = 'pk-fx-ring'; st.appendChild(ring); setTimeout(function () { ring.remove(); }, 1200);
    }
    var ty = o.type;
    if (ty === '표창장') { fx('pk-fx-shine gold', 1300); setTimeout(function () { var p = scenePt(w, .5, .12); burst(p.x, p.y, 22, { pal: GOLD, d0: 60, d1: 200 }); }, 320); }
    else if (ty === '질병') { fx('pk-fx-scan', 1500); }
    else if (ty === '고발서') { fx('pk-fx-alarm', 1200); t.animate([{ transform: 'none' }, { transform: 'translateX(-7px) rotate(-1deg)' }, { transform: 'translateX(6px) rotate(1deg)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 420, delay: 300, composite: 'add' }); }
    else if (ty === '칭호') { fx('pk-fx-shine', 1200); setTimeout(function () { var p = scenePt(w, .5, .4); burst(p.x, p.y, 14, { star: true, pal: GOLD, a0: -180, a1: 180, d0: 90, d1: 190 }); }, 300); }
    else { fx('pk-fx-shine', 1200); }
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
    document.body.classList.add('pk-on'); stage.hidden = false; stage.className = 'pk pk-sealed'; replay.hidden = true;
    movePeople(true);
    stack.innerHTML = ''; cards = list.map(cloneOf); total = cards.length;
    cards.forEach(function (w) { stack.appendChild(w); });
    var last = data(list[list.length - 1]);
    drawFace((last.detail?.scene ? last.room : personName() || last.name) || '', total);
    measure(); layout('sealed'); restack(false, true);
    // The closing fade fills forwards on the same element reused on replay.
    info.getAnimations().forEach(function (animation) { animation.cancel(); });
    info.replaceChildren(); info.scrollTop = 0; stack.style.zIndex = 2;
    strip.style.transform = strip.style.opacity = ''; front.querySelectorAll('.pk-rip').forEach(function (e) { e.remove(); });
    [back, front, stack, strip].forEach(function (e) { e.getAnimations().forEach(function (a) { a.cancel(); }); e.style.transform = ''; });
    if (window.IB && IB.fit) IB.fit(stage);
  }
  function T(e, kf, ms, opt) { return e.animate(kf, Object.assign({ duration: D(ms), fill: 'both', easing: 'linear' }, opt || {})); }
  /* 윗띠를 톱니 두 개씩 조각으로 나눠 왼쪽부터 차례로 뜯어 올림. 끝나면 한 덩어리로 날아감 */
  function rip(g, DUR, R0, R1) {
    front.querySelectorAll('.pk-rip').forEach(function (e) { e.remove(); });
    var sh = g.PH * 0.075, n = Math.max(6, Math.round(g.PW / 12)), s = g.PW / n, per = 2, K = Math.ceil(n / per), d = 7, box = document.createElement('div');
    box.className = 'pk-rip'; box.style.height = sh + 'px'; front.appendChild(box);
    var pieces = [];
    for (var i = 0; i < K; i++) {
      var x = i * per * s, w = Math.min(per * s, g.PW - x), m = Math.round(w / s), pts = ['0 0', '100% 0'], el = document.createElement('i');
      for (var j = m; j > 0; j--) pts.push((j * s).toFixed(1) + 'px calc(100% - ' + d + 'px)', ((j - 1) * s + s / 2).toFixed(1) + 'px 100%');
      pts.push('0 calc(100% - ' + d + 'px)');
      el.style.cssText = 'left:' + x.toFixed(1) + 'px;width:' + (w + .6).toFixed(1) + 'px;background-size:' + (g.PW * 2.5) + 'px 100%,auto,' + g.PW + 'px 100%;background-position:' + (-x) + 'px 0,' + (-x) + 'px 0,' + (-x) + 'px 0;clip-path:polygon(' + pts.join(',') + ')' + (i === 0 ? ';border-top-left-radius:14px' : '') + (i === K - 1 ? ';border-top-right-radius:14px' : '');
      box.appendChild(el); pieces.push(el);
    }
    T(strip, [{ opacity: 1 }, { opacity: 0, offset: .001 }, { opacity: 0 }], DUR, { delay: D(DUR * R0) });
    var fly = R1 + 0.06;
    pieces.forEach(function (el, i) {
      var at = R0 + (R1 - R0) * (i + 1) / (K + 1), lift = 2 + (K - i) * 0.6, curl = -(5 + (K - i) * 1.4);
      T(el, [
        { offset: 0, transform: 'none', opacity: 1 },
        { offset: at, transform: 'none', opacity: 1, easing: 'cubic-bezier(.2,.8,.3,1)' },
        { offset: Math.min(at + 0.04, R1), transform: 'translateY(' + (-lift * 3) + 'px) rotate(' + curl + 'deg)', opacity: 1 },
        { offset: R1, transform: 'translateY(' + (-lift * 2) + 'px) rotate(' + (curl * .7) + 'deg)', opacity: 1, easing: 'cubic-bezier(.5,0,.8,.4)' },
        { offset: fly + 0.12, transform: 'translate(' + (60 + i * 6) + 'px,' + (-150 - i * 4) + 'px) rotate(' + (26 + i * 2) + 'deg)', opacity: 0 },
        { offset: 1, transform: 'translate(' + (60 + i * 6) + 'px,' + (-150 - i * 4) + 'px) rotate(' + (26 + i * 2) + 'deg)', opacity: 0 }], DUR);
      if (!reduce) setTimeout(function () { if (phase !== 'opening') return; var p = scenePt(front, Math.min(.98, (i + 1) / K), sh / g.PH); burst(p.x, p.y, 4, { a0: -150, a1: -30, d0: 30, d1: 90 }); }, DUR * at);
    });
  }
  function open() {
    if (phase !== 'sealed') return;
    phase = 'opening'; stage.className = 'pk pk-opening' + (G && G.wide ? ' pk-wide' : '');
    var g = G, bdx = g.sBag.x - g.rBag.x, bdy = g.sBag.y - g.rBag.y, sdx = g.sStack.x - g.rStack.x, sdy = g.sStack.y - g.rStack.y;
    layout('review');
    var tr = function (x, y, r) { return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (r ? ' rotate(' + r + 'deg)' : ''); };
    /* 찢기: 0~12% 흔들림 → 12~46% 윗띠가 왼쪽부터 조각조각 뜯겨 올라감 → 46~78% 팩은 내려가고 카드 묶음이 올라옴 */
    var DUR = 2300, sink = g.CH * 0.56, rise = g.CH * 0.48, R0 = 0.12, R1 = 0.46;
    var bag = [
      { offset: 0, transform: tr(bdx, bdy) },
      { offset: 0.04, transform: tr(bdx, bdy, -3) }, { offset: 0.08, transform: tr(bdx, bdy, 3) }, { offset: 0.12, transform: tr(bdx, bdy, -1) },
      { offset: 0.2, transform: tr(bdx, bdy, 1) }, { offset: 0.3, transform: tr(bdx, bdy, -1) }, { offset: 0.4, transform: tr(bdx, bdy, .8) },
      { offset: R1, transform: tr(bdx, bdy), easing: 'cubic-bezier(.45,0,.3,1)' },
      { offset: 0.76, transform: tr(bdx, bdy + sink), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 1, transform: tr(0, 0) }];
    T(back, bag, DUR); T(front, bag, DUR);
    T(stack, [
      { offset: 0, transform: tr(sdx, sdy) }, { offset: R1, transform: tr(sdx, sdy), easing: 'cubic-bezier(.45,0,.3,1)' },
      { offset: 0.76, transform: tr(sdx, sdy - rise), easing: 'cubic-bezier(.4,0,.2,1)' }, { offset: 1, transform: tr(0, 0) }], DUR);
    rip(g, DUR, R0, R1);
    setTimeout(function () { stack.style.zIndex = 5; }, D(DUR * 0.66));
    if (!reduce) {
      glow.style.left = (g.sBag.x + g.PW / 2) + 'px'; glow.style.top = (g.sBag.y + g.PH * 0.1) + 'px'; glow.style.width = glow.style.height = (g.PW * 2) + 'px';
      glow.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }, { opacity: 0, offset: .3 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .52 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.5)' }], { duration: DUR, fill: 'both' });
      setTimeout(function () { var p = scenePt(front, .5, .06); burst(p.x, p.y, 34, { a0: -165, a1: -15, d0: 120, d1: 300 }); }, DUR * R1);
    }
    setTimeout(function () {
      if (phase !== 'opening') return;
      phase = 'review'; stage.className = 'pk pk-review' + (G.wide ? ' pk-wide' : '');
      restack(true); drawInfo(0); reveal(cards[0]); next.focus({ preventScroll: true });
      if (!reduce && cards[0]) cards[0].animate([{ transform: 'none' }, { transform: 'translateX(26px) rotate(2deg)' }, { transform: 'none' }, { transform: 'translateX(16px) rotate(1deg)' }, { transform: 'none' }], { duration: 1100, delay: 350, easing: 'ease-in-out', composite: 'add' });
    }, D(DUR));
  }
  function advance(fromDrag) {
    if (phase !== 'review' || !cards.length) return;
    var w = cards.shift(), X = G.W, last = !cards.length;
    w.style.transition = 'none'; w.style.zIndex = 200;
    var s0 = fromDrag || 'translate(0px,0px) rotate(0deg)';
    /* 넘길 때마다 다른 퇴장: 던지기 · 포물선 · 회전 · 뒤집기 */
    var V = [
      [{ transform: s0 }, { transform: 'translate(' + X + 'px,-130px) rotate(30deg)', opacity: .2 }],
      [{ transform: s0 }, { transform: 'translate(' + (X * .38).toFixed(0) + 'px,-190px) rotate(14deg)', offset: .45 }, { transform: 'translate(' + (X * 1.05).toFixed(0) + 'px,110px) rotate(52deg)', opacity: .2 }],
      [{ transform: s0 + ' scale(1)' }, { transform: 'translate(' + (X * .95).toFixed(0) + 'px,40px) rotate(220deg) scale(.55)', opacity: 0 }],
      [{ transform: 'perspective(900px) ' + s0 + ' rotateY(0deg)' }, { transform: 'perspective(900px) translate(' + (X * .3).toFixed(0) + 'px,-30px) rotate(6deg) rotateY(-70deg)', offset: .4 }, { transform: 'perspective(900px) translate(' + (X * .95).toFixed(0) + 'px,-10px) rotate(12deg) rotateY(-110deg)', opacity: 0 }]];
    var v = (advance.n = ((advance.n || 0) + 1 + Math.floor(Math.random() * 3)) % V.length);
    var a = w.animate(V[v], { duration: D([420, 560, 520, 540][v]), easing: ['cubic-bezier(.3,.6,.4,1)', 'cubic-bezier(.35,.1,.5,1)', 'cubic-bezier(.4,0,.6,1)', 'cubic-bezier(.4,.1,.5,1)'][v], fill: 'forwards' });
    a.onfinish = function () { w.remove(); };
    restack(true);
    if (last) finish(true); else { drawInfo(total - cards.length); setTimeout(function () { reveal(cards[0]); }, D(120)); }
  }
  function finish(anim) {
    if (phase === 'idle' || phase === 'closing') return;
    var wasSealed = phase === 'sealed' || phase === 'opening';
    phase = 'closing'; remember(curKey); stage.className = 'pk pk-closing' + (G && G.wide ? ' pk-wide' : '');
    var r = (wasSealed ? front : stack).getBoundingClientRect(), origin = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: G ? G.CW : 300 };
    if (!anim || reduce) { lay(null); return; }
    info.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    [back, front].forEach(function (b) { b.getAnimations().forEach(function (a) { a.commitStyles && a.commitStyles(); a.cancel(); }); b.animate([{ transform: b.style.transform || 'none' }, { transform: 'translateY(-26px) rotate(4deg)', offset: .25 }, { transform: 'translate(-60px,' + (G.H + 120) + 'px) rotate(-28deg)' }], { duration: 640, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }); });
    setTimeout(function () { lay(origin); }, wasSealed ? 120 : 560);
  }
  /* 카드를 화면에 깔기 */
  function lay(origin) {
    phase = 'idle'; stage.hidden = true; stage.className = 'pk'; document.body.classList.remove('pk-on');
    movePeople(false); stack.innerHTML = ''; cards = [];
    var list = readReals(); showReplay(list);
    scrollTo(0, 0);
    if (!origin) return;
    list.forEach(function (el, i) {
      var b = el.getBoundingClientRect(); if (!b.width) return;
      var dx = origin.x - (b.left + b.width / 2), dy = origin.y - (b.top + b.height / 2), s = Math.max(0.4, Math.min(1.6, origin.w / b.width));
      var r0 = rnd(-24, 24).toFixed(1), mid = 'translate(' + (dx * .25).toFixed(0) + 'px,' + (dy * .25 - 40).toFixed(0) + 'px) rotate(' + (r0 * -.3).toFixed(1) + 'deg) scale(1.04)';
      el.animate([{ transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + s.toFixed(3) + ') rotate(' + r0 + 'deg)', opacity: 0 },
        { offset: 0.1, opacity: 1 }, { offset: 0.72, transform: mid }, { transform: 'none', opacity: 1 }], { duration: rnd(720, 900), delay: i * 75, easing: 'cubic-bezier(.25,.7,.3,1)', fill: 'backwards' });
    });
    if (!reduce) { var c = document.createElement('div'); c.className = 'pk-rain'; document.body.appendChild(c);
      for (var j = 0; j < 40; j++) { var b = document.createElement('i'); b.style.left = rnd(0, 100) + 'vw'; b.style.background = PAL[j % 4]; c.appendChild(b);
        b.animate([{ transform: 'translateY(-30px) rotate(0)', opacity: 1 }, { transform: 'translate(' + rnd(-80, 80).toFixed(0) + 'px,' + rnd(55, 95).toFixed(0) + 'vh) rotate(' + rnd(-720, 720).toFixed(0) + 'deg)', opacity: 0 }], { duration: rnd(1400, 2400), delay: rnd(0, 500), easing: 'cubic-bezier(.2,.5,.4,1)', fill: 'both' }); }
      setTimeout(function () { c.remove(); }, 3200); }
    main.querySelectorAll('h2,.people,.it .r').forEach(function (e) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 250 + list.length * 40, fill: 'backwards' }); });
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
    if (!list.length) { replay.hidden = true; if (phase !== 'idle') { phase = 'idle'; stage.hidden = true; document.body.classList.remove('pk-on'); movePeople(false); } return; }
    var key = keyOf(list);
    if (key === curKey && phase !== 'idle') { reals = list; return; }
    if (done.has(key)) { curKey = key; if (phase !== 'idle') lay(null); else showReplay(list); return; }
    seal(list, key);
    scrollTo(0, 0);
  }
  var pend = 0;
  var mo = new MutationObserver(function () { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; sync(); }); });
  SRC.forEach(function (sel) { var s = document.querySelector(sel); if (s) mo.observe(s, { childList: true }); });
  var pp = document.getElementById('people'); if (pp) mo.observe(pp, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
})();
