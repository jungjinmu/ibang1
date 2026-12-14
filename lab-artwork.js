/* Shared Lab renderer for the gallery and issued recap certificates. */
(function () {
  'use strict';
  var IB = window.IB = window.IB || {}, W = 316, H = 270;
  var F = TD.finishes;
  var AWARD = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
  var MAIN = F.slice(0, 50).map(function (f) { return f[0]; });

  /* ---------- 해시 · 난수 ---------- */
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(s) { var a = fnv(s); return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var pick = function (r, a) { return a[Math.floor(r() * a.length)]; };
  var rr = function (r, a, b) { return a + r() * (b - a); };
  var f1 = function (x) { return Math.round(x * 10) / 10; };

  /* ---------- 색: 그 카드의 마감(이전과 같은 풀) ---------- */
  function lum(h) { var n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
  function finishFor(r, type) {
    var pool = type === '표창장' ? AWARD : MAIN, name = pick(r, pool), f = F.filter(function (x) { return x[0] === name; })[0];
    var tones = ((f[1] + ' ' + f[2]).match(/#[0-9a-f]{6}/gi) || []).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var bgL = tones.length ? tones.reduce(function (s, t) { return s + lum(t); }, 0) / tones.length : 0.5;
    return { name: name, bg: f[1], holo: f[2], ink: f[3], L: bgL };
  }

  /* ---------- 카드 종이 색: 크림만이 아니라 여러 가지 (어두운 종이는 글자를 밝게) ---------- */
  var PAPERS = [['크림', '#FFFCEB'], ['크림', '#FFFCEB'], ['모래', '#F5EEE1'], ['안개', '#F1F1EC'], ['복숭아', '#FDECE4'], ['민트', '#E9F4EC'], ['라벤더', '#EDEBFA'], ['하늘', '#E7F0FA'], ['버터', '#FFF4CC'],
    ['먹', '#1E1E1E', 1], ['남색', '#16213B', 1], ['숲', '#1D3528', 1], ['자두', '#36202B', 1]];
  var LIGHT_INK = { '표창장': '#DCC8F2', '인증서': '#AFC6FF' };
  function paperFor(r, type, finL, night) {
    var p = pick(r, PAPERS);
    /* 새벽 · 밤 인증서는 어두운 종이 쪽으로 */
    if (night && finL >= 0.4 && r() < 0.7) p = pick(r, PAPERS.filter(function (q) { return q[2]; }));
    /* 어두운 종이 + 어두운 마감은 안 보이므로 밝은 종이로. 밝은 + 밝은은 그대로 두고 윤곽선으로 (크림 위 크림도 좋아서) */
    if (finL != null && p[2] && finL < 0.4) p = pick(r, PAPERS.filter(function (q) { return !q[2]; }));
    return { name: p[0], bg: p[1], dark: !!p[2], ink: p[2] ? LIGHT_INK[type] : null };
  }

  /* 수학 곡선: 점대칭으로 마주 보는 두 다항식 사이를 채움. */
  function polyN(r, degree) {
    var coefficients = Array.from({length: degree + 1}, function () { return rr(r, -1, 1); });
    if (Math.abs(coefficients[degree]) < 0.35) coefficients[degree] = coefficients[degree] < 0 ? -0.6 : 0.6;
    return coefficients;
  }
  function pv(a, x) { var s = 0; for (var k = a.length - 1; k >= 0; k--) s = s * x + a[k]; return s; }
  function ptext(a, v) { var t = a.map(function (c, k) { if (Math.abs(c) < 0.005) return ''; var m = Math.abs(c).toFixed(2); return (c < 0 ? ' − ' : ' + ') + m + (k ? v + (k > 1 ? (k === 2 ? '²' : k === 3 ? '³' : '⁴') : '') : ''); }).join('').trim(); return 'p(' + v + ') = ' + (t.charAt(0) === '+' ? t.slice(2) : t.replace(/^− /, '−')); }
  /* 정규화: 구간에서 곡선을 샘플해 0~1로 */
  function norm(fn, lo, hi) { var mn = Infinity, mx = -Infinity; for (var i = 0; i <= 120; i++) { var v = fn(lo + (hi - lo) * i / 120); if (v < mn) mn = v; if (v > mx) mx = v; } var d = mx - mn || 1; return function (x) { return (fn(x) - mn) / d; }; }
  var pt = function (x, y) { return f1(x) + ' ' + f1(y); };
  var AREA = 0;
  function band(top, bot, N, w) { /* top(x), bot(x) 사이 영역을 닫힌 경로로. 두 곡선이 겹치는 곳은 끊겨서 뾰족한 끝이 생김 */
    var segs = [], cur = null;
    for (var i = 0; i <= N; i++) { var x = w * i / N, t = top(x), b = bot(x); if (b - t > 0.5) { if (!cur) segs.push(cur = []); cur.push([x, t, b]); AREA += (b - t) * w / N; } else cur = null; }
    return segs.map(function (sg) { return 'M' + sg.map(function (q) { return pt(q[0], q[1]); }).join('L') + 'L' + sg.slice().reverse().map(function (q) { return pt(q[0], q[2]); }).join('L') + 'Z'; }).join('');
  }
  /* 좋았던 모양 쪽으로 가중치: 점대칭(렌즈 · 모래시계 · 나비넥타이 · S홈) > 선대칭(높은 아치 · 물결 지붕) > 회전대칭(별 터짐) */
  /* 면적 검사: 모양이 그림 칸의 40% 미만이면 다시 뽑음(같은 난수 흐름이라 결과는 늘 같음). 조각은 8~30%를 목표로 */
  function mathShape(r) {
    var want = pick(r, ['point', 'point', 'shard']), res;
    /* 목표에 맞는 게 나오면 바로 쓰고, 끝까지 안 나오면 목표에 가장 가까웠던 것을 씀 */
    var best = null, bestD = Infinity, bestF = 0;
    for (var tries = 0; tries < 10; tries++) {
      AREA = 0; res = mathShape1(r, want); var f = AREA / (W * H);
      var dist = want === 'shard' ? (f < 0.24 ? 0.24 - f : f > 0.48 ? f - 0.48 : 0) : Math.max(0, 0.4 - f);
      if (!(dist >= 0)) dist = 1;
      if (!best || dist < bestD) { best = res; bestD = dist; bestF = f; }
      if (!dist) break;
    }
    best.notes[0] += ' · 면적 ' + Math.round(bestF * 100) + '%';
    return best;
  }
  function mathShape1(r, sym) {
    var w = W, h = H, cx = w / 2, cy = h / 2, N = 120, notes = [], path = '';
    var d = pick(r, [2, 2, 3, 4]);
    if (sym === 'shard') {
      var s3 = polyN(r, pick(r, [2, 2, 3])), sn = norm(function (u) { return pv(s3, u); }, -1, 1), ss = rr(r, 0.5, 0.75) * h, X3 = function (x) { return (x - cx) / cx; };
      var T3 = function (x) { return sn(X3(x)) * ss; }, B3 = function (x) { return h - T3(w - x); };
      path = band(T3, B3, N, w); notes.push('조각(점대칭) · ' + (s3.length - 1) + '차', ptext(s3, 'u'));
    } else if (sym === 'point') {
      /* 윗변 p(u)와 180° 돌린 아랫변. 폭이 크면 두 곡선이 만나서 끝이 뾰족해짐(렌즈 · 나비넥타이) */
      var b2 = polyN(r, d), tn = norm(function (u) { return pv(b2, u); }, -1, 1), sp = rr(r, 0.3, 0.62) * h, X = function (x) { return (x - cx) / cx; };
      var T2 = function (x) { return tn(X(x)) * sp; }, B2 = function (x) { return h - T2(w - x); }, cut2 = r() < 0.6;
      notes.push('점대칭 · ' + d + '차', ptext(b2, 'u'));
      if (cut2) {
        /* S홈: 좋았던 건 한 방향으로 완만하게 흘러 두 덩어리로 깔끔하게 나뉘는 것.
           u와 u³의 부호를 같게 해서 홈이 되돌아가지 않게(구불구불 뱀 모양 방지), 흔들림 폭도 줄임(모서리에 붙지 않게) */
        var sg = r() < 0.5 ? -1 : 1, g = [0, sg * rr(r, 0.15, 1), 0, sg * rr(r, 0.1, 1)], gm = Math.abs(g[1]) + Math.abs(g[3]), i;
        var A = rr(r, 0.12, 0.26) * h, gp = rr(r, 0.06, 0.11) * h, G = function (x) { return cy + pv(g, X(x)) / (gm || 1) * A; };
        path = band(T2, function (x) { return G(x) - gp / 2; }, N, w) + band(function (x) { return G(x) + gp / 2; }, B2, N, w);
        notes.push('S홈 · 홀수 ' + ptext(g, 'u'));
      } else path = band(T2, B2, N, w);
    }
    return { path: path, notes: notes, sym: sym, w: w, h: h };
  }
  function shapeMaskCss(sh) {
    var inner = sh.inner || '<path fill-rule="evenodd" d="' + sh.path + '"/>', cover = sh.par && sh.par !== 'none';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (sh.w || W) + ' ' + (sh.h || H) + '" preserveAspectRatio="' + (sh.par || 'none') + '"><g fill="#000"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + inner + '</g></svg>';
    var u = "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + "')", pos = ' 50% 50%/' + (cover ? 'cover' : '100% 100%') + ' no-repeat;';
    return '-webkit-mask:' + u + pos + 'mask:' + u + pos;
  }
  var SHAPE = function (sh, fill, light) { var w = sh.w || W, h = sh.h || H;
    return '<div class="lab-shape" style="background:' + fill + ';' + shapeMaskCss(sh) + '"><i class="tc-grain"></i></div>' +
    (light ? '<svg class="lab-line" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="' + (sh.par || 'none') + '" aria-hidden="true"><g fill="none" stroke="' + (light === 'dark' ? 'rgba(255,255,255,.4)' : 'rgba(39,39,39,.28)') + '" stroke-width="1.2"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + (sh.inner || '<path d="' + sh.path + '"/>') + '</g></svg>' : ''); };

  function finishAndPaper(r, type, rid) {
    var fin = finishFor(r, type);
    return {fin: fin, paper: paperFor(r, type, fin.L, rid === 'C07')};
  }
  function styleShape(sh, look, fin, paper) {
    return SHAPE(sh, IB.finishFill(look), Math.abs(lum(paper.bg) - fin.L) < 0.35 && (paper.dark ? 'dark' : true));
  }
  function badgeDesign(o) {
    var key = 'issued|' + o.rid + '|' + (o.look && o.look.serial || 0), r = rngOf(key);
    var style = finishAndPaper(r, o.type, o.rid), fin = style.fin, paper = style.paper;
    var look = Object.assign({}, o.look, {finish: fin.name, bg: fin.bg, holo: fin.holo, ink: fin.ink, paper: false});
    return {
      look: look, titleFirst: true, foot2: true, art: styleShape(mathShape(r), look, fin, paper), artBg: 'transparent',
      paper: {bg: paper.bg, ink: paper.ink},
      edge: fnv(key + '|edgeOn') % 2 === 0 ? 1 + fnv(key + '|edge') % 10 : 0
    };
  }

  IB.labArtwork = {fnv: fnv, rng: rngOf, pick: pick, range: rr, round: f1, point: pt,
    math: mathShape, palette: finishAndPaper, render: styleShape, badge: badgeDesign};
})();
