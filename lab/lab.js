/* 카드 디자인 실험실: 발급 목록의 인증서별로 같은 시드면 같은 디자인을 다시 볼 수 있음. */
(function () {
  'use strict';
  var CATALOG = Recap.catalog, F = TD.finishes, DEFAULT_CERT = 'C00', CARD_COUNT = 12;
  var AWARD = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
  var MAIN = F.slice(0, 50).map(function (f) { return f[0]; });
  var NAMES = ['지우', '서연', '하린', '도윤', '민준', '수아', '예준', '하은'];
  var W = 316, H = 270, CARD_W = 360, LOGO_H = 336, LOGO_SCALE = 0.7;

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

  /* 크게 잘린 기관 로고: 그림 아래쪽으로 내려 카드 종이 위에 깔고, 카드 가장자리에서 잘림.
     평소엔 은은한 같은 색 무늬(부분 코팅처럼), 기울이면 로고 안에서만 광택 띠가 기울기 방향으로 미끄러지며 색이 돎 */
  function logoInner(issuer) { return IB.issuerLogo(issuer, 24).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''); }
  function logoCrop(r, issuer, ink) {
    var inner = logoInner(issuer), s = rr(r, 28, 42) * LOGO_SCALE;
    var x = rr(r, 30, W - 30) + (CARD_W - W) / 2, y = rr(r, 30, H - 30) + 74, rot = rr(r, -28, 28);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + CARD_W + ' ' + LOGO_H + '" preserveAspectRatio="none"><g fill="#000" stroke="#000" stroke-linecap="round" stroke-linejoin="round" transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot) + ') scale(' + f1(s * 100) / 100 + ') translate(-12 -12)">' + inner + '</g></svg>';
    var u = "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + "')", mk = '-webkit-mask:' + u + ' 0 0/100% 100% no-repeat;mask:' + u + ' 0 0/100% 100% no-repeat;';
    return { html: '<div class="lab-watermark" style="aspect-ratio:' + CARD_W + '/' + LOGO_H + '"><div class="lab-logo-tone" style="background:' + ink + ';' + mk + '"></div><div class="lab-logo-foil" style="' + mk + '"></div></div>', note: '그림 뒤 잘린 기관 로고 ×' + s.toFixed(1) + ' · ' + Math.round(rot) + '°' };
  }

  /* 인증서 이름과 기준은 발급 목록에서 읽고, 실험실에서는 그림만 정의함. */
  var ART = {
    C00: { shape: 'door', label: '열린 문', abstract: 'M34 248V80Q34 30 84 30H162V248H128V68H84Q72 68 72 80V248Z M186 124H278V154H186Z M240 86L286 139L240 192V166L264 139L240 112Z' },
    C01: { shape: 'twins', variant: 'equal', label: '두 획', abstract: 'M30 177L117 52Q129 34 152 34H174L66 192Q52 212 30 214Z M142 220L249 62Q262 44 286 44V84L200 210Q181 238 142 238Z' },
    C02: { shape: 'ribbon', variant: 'coaster', label: '퍼지는 메아리', abstract: 'M42 42L147 135L42 228V188L104 135L42 82Z M122 42L227 135L122 228V188L184 135L122 82Z M203 42L308 135L203 228V188L265 135L203 82Z' },
    C03: { shape: 'frames', label: '겹친 사진', abstract: 'M63 71H101L118 48H201L218 71H253Q280 71 280 98V202Q280 229 253 229H63Q36 229 36 202V98Q36 71 63 71Z M158 100A50 50 0 1 0 158 200A50 50 0 1 0 158 100Z M239 96H257V113H239Z' },
    C04: { shape: 'stairs', variant: 'down', label: '정산 내역', abstract: 'M59 25H257V245L233 228L208 245L184 228L159 245L134 228L109 245L84 228L59 245Z M93 73H220V96H93Z M93 122H197V145H93Z M93 171H218V194H93Z' },
    C05: { shape: 'ribbon', label: '예고와 결과', abstract: 'M25 208L106 123L151 168L234 81H192V52H283V144H254V103L151 210L106 165L45 229Z' },
    C06: { shape: 'door', variant: 'exit', label: '퇴장로', abstract: 'M52 43H138V74H84V198H138V229H52Z M123 121H220L190 91L212 69L277 135L212 201L190 179L220 149H123Z' },
    C07: { shape: 'sky', variant: 'night', label: '새벽의 창', abstract: 'M42 208Q98 114 156 208Q214 124 274 208V228H42Z M154 48L170 79L202 95L170 111L154 142L138 111L106 95L138 79Z M239 42L251 58L269 70L251 82L239 100L227 82L209 70L227 58Z' },
    C08: { shape: 'speech', label: '질문과 딴길', abstract: 'M35 111H113Q146 111 174 83L217 41H192V16H274V98H248V65L198 115Q186 127 170 135Q186 143 198 155L248 205V172H274V254H192V229H217L174 187Q146 159 113 159H35Z' },
    C09: { shape: 'route', label: '이어지는 노선', abstract: 'M29 97H142L187 55H288V84H199L154 127H29Z M29 153H165L209 195H288V224H197L153 182H29Z' },
    C10: { shape: 'stairs', label: '영업일 기록', abstract: 'M27 201H69V242H27Z M82 152H124V242H82Z M137 27H179V242H137Z M192 103H234V242H192Z M247 170H289V242H247Z' }
  };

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

  /* 직각 다각형 → 볼록한 꼭짓점만 둥근 경로 (rad: 꼭짓점별 반지름 배열 또는 함수) */
  function roundPoly(P, rad) {
    var n = P.length, A = 0, i, o = '';
    for (i = 0; i < n; i++) { var p = P[i], q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    for (i = 0; i < n; i++) {
      var a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1];
      var lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1, cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      var rv = typeof rad === 'function' ? rad(i) : rad[i] || 0; if (cr * A <= 0) rv = 0; rv = Math.min(rv, lu / 2, lv / 2);
      var s = [b[0] + ux / lu * rv, b[1] + uy / lu * rv], e = [b[0] + vx / lv * rv, b[1] + vy / lv * rv], K = 0.5523;
      o += (i ? 'L' : 'M') + pt(s[0], s[1]) + (rv ? 'C' + pt(s[0] + (b[0] - s[0]) * K, s[1] + (b[1] - s[1]) * K) + ' ' + pt(e[0] + (b[0] - e[0]) * K, e[1] + (b[1] - e[1]) * K) + ' ' + pt(e[0], e[1]) : '');
    }
    return o + 'Z';
  }
  /* 모서리별 반지름 [왼위, 오위, 오아래, 왼아래] */
  var rectP = function (x, y, w, h, R) { return roundPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], R || [0, 0, 0, 0]); };
  var circP = function (x, y, r) { return 'M' + pt(x - r, y) + 'a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(2 * r) + ' 0a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(-2 * r) + ' 0Z'; };
  var PP = function (d) { return '<path fill-rule="evenodd" d="' + d + '"/>'; };
  function crescent(ax, ay, R, bx, by, r) {
    var dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
    var a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R * R - a * a));
    var mx = ax + a * dx / d, my = ay + a * dy / d;
    var start = pt(mx + h * dy / d, my - h * dx / d), end = pt(mx - h * dy / d, my + h * dx / d);
    return 'M' + start + 'A' + R + ' ' + R + ' 0 1 0 ' + end + 'A' + r + ' ' + r + ' 0 0 1 ' + start + 'Z';
  }
  /* 모서리 무늬: 몇 개만 둥글게 (그림 5처럼 한두 곳) */
  var CORNERS = [[1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 0]];
  var cornerR = function (r, k) { var c = pick(r, CORNERS); return c.map(function (x) { return x * k; }); };
  /* 점 집합에 변환: 좌우 반전 · 180° 회전 */
  var xf = function (P, mx, rot) { return P.map(function (p) { var x = p[0], y = p[1]; if (rot) { x = W - x; y = H - y; } if (mx) x = W - x; return [x, y]; }); };

  var GEN = {
    /* 1. 계단 — 기둥 n개, 높이는 등차. 붙은 계단 또는 띄운 막대. 하락(down)은 반대 방향 */
    stairs: function (r, v) {
      var n = pick(r, [2, 3, 3, 4]), m = pick(r, [0, 0, 16, 24]), b = rr(r, 0.24, 0.44), k = rr(r, 10, 24), sep = r() < 0.25, g = sep ? rr(r, 8, 14) : 0;
      var cw = (W - 2 * m - g * (n - 1)) / n, Hh = H - 2 * m, hs = [], i, out = '', rot = r() < 0.5, mx = v === 'down';
      for (i = 0; i < n; i++) hs.push(Hh * (b + (1 - b) * i / (n - 1)));
      if (sep) { for (i = 0; i < n; i++) { var x = m + i * (cw + g), P = xf([[x, H - m - hs[i]], [x + cw, H - m - hs[i]], [x + cw, H - m], [x, H - m]], mx, rot); out += PP(roundPoly(P, [k, k, 0, 0])); } }
      else {
        var P2 = [[m, H - m]]; for (i = 0; i < n; i++) { P2.push([m + i * cw, H - m - hs[i]]); P2.push([m + (i + 1) * cw, H - m - hs[i]]); } P2.push([W - m, H - m]);
        P2 = xf(P2, mx, rot); out = PP(roundPoly(P2, function () { return r() < 0.6 ? k : 0; }));
      }
      return { inner: out, note: n + '단 ' + (sep ? '막대' : '계단') + ' · 높이 ' + Math.round(b * 100) + '%→100%' + (mx ? ' · 내려감' : '') + (rot ? ' · 위에 매달림' : '') };
    },
    /* 2. 쌍둥이 아치 — 같은 폭, 높이만 다름(같음 · 다름 · 셋) */
    twins: function (r, v) {
      var k = v === 'three' ? 3 : 2, m = pick(r, [0, 12, 20]), mb = pick(r, [0, 0, m]), g = rr(r, 10, 24), w = (W - 2 * m - g * (k - 1)) / k, rad = w / 2, Hh = H - m - mb;
      var base = rr(r, 0.82, 1), hs = [], i, pill = r() < 0.3, flip = r() < 0.28, out = '';
      for (i = 0; i < k; i++) hs.push(Hh * base * (v === 'equal' ? 1 : v === 'unequal' ? (i ? rr(r, 0.42, 0.58) : 1) : rr(r, 0.68, 1)));
      if (v !== 'equal' && v !== 'unequal' && Math.abs(hs[0] - hs[k - 1]) < Hh * 0.08) hs[0] *= 0.78;
      if (r() < 0.5) hs.reverse();
      for (i = 0; i < k; i++) {
        var x = m + i * (w + g), bot = H - mb, top = bot - hs[i], rb = pill ? rad : rr(r, 0, 10), d;
        if (pill) { var t2 = top + (i % 2 ? rr(r, 0, 20) : 0); d = 'M' + pt(x, t2 + rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(x + w, t2 + rad) + 'V' + f1(bot - rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(x, bot - rad) + 'Z'; }
        else d = 'M' + pt(x, top + rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(x + w, top + rad) + 'V' + f1(bot - rb) + 'Q' + pt(x + w, bot) + ' ' + pt(x + w - rb, bot) + 'H' + f1(x + rb) + 'Q' + pt(x, bot) + ' ' + pt(x, bot - rb) + 'Z';
        out += PP(d);
      }
      return { inner: out, tf: flip ? 'translate(0 ' + H + ') scale(1 -1)' : '', note: k + '개 ' + (pill ? '알약' : '아치') + ' · 높이 ' + hs.map(function (h) { return Math.round(h / Hh * 100); }).join('/') + '%' + (flip ? ' · 뒤집힘' : '') };
    },
    /* 3. 달과 문 — 밤: 아치 문 + 달(원 또는 초승달) · 낮: 큰 반원(해 뜨는 언덕) + 해 */
    sky: function (r, v) {
      var side = r() < 0.5, out, note;
      if (v === 'day') {
        /* 해가 언덕 꼭대기 위에 오면 사람 모양이 되므로, 언덕은 한쪽으로 · 해는 반대쪽 위로 */
        var R = rr(r, 0.42, 0.52) * W, cx = W * (side ? rr(r, 0.6, 0.72) : rr(r, 0.28, 0.4)), sr = rr(r, 0.13, 0.18) * H, sx = W * (side ? rr(r, 0.14, 0.24) : rr(r, 0.76, 0.86)), sy = rr(r, 0.2, 0.32) * H;
        out = PP('M' + pt(cx - R, H) + 'A' + f1(R) + ' ' + f1(R) + ' 0 0 1 ' + pt(cx + R, H) + 'Z') + PP(circP(sx, sy, sr)); note = '언덕(반원 ' + Math.round(R / W * 100) + '%) + 해';
      } else {
        var aw = rr(r, 0.42, 0.54) * W, ah = rr(r, 0.72, 0.92) * H, mx2 = rr(r, 14, 40), ax = side ? W - mx2 - aw : mx2, rad = aw / 2, mr = rr(r, 0.15, 0.21) * H;
        var mcx = side ? ax / 2 : ax + aw + (W - ax - aw) / 2, mcy = rr(r, 0.24, 0.36) * H, cres = r() < 0.5;
        mcx = Math.max(mr + 10, Math.min(W - mr - 10, mcx));
        out = PP('M' + pt(ax, H) + 'V' + f1(H - ah + rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(ax + aw, H - ah + rad) + 'V' + f1(H) + 'Z') +
          PP(cres ? crescent(mcx, mcy, mr, mcx + mr * 0.55, mcy - mr * 0.35, mr * 0.86) : circP(mcx, mcy, mr));
        note = '아치 문 ' + Math.round(aw / W * 100) + '×' + Math.round(ah / H * 100) + '% + ' + (cres ? '초승달' : '보름달');
      }
      return { inner: out, note: note };
    },
    /* 4. 리본 — 가운데 선이 S(코사인 이징) 또는 롤러코스터(사인), 세로 두께는 일정 */
    ribbon: function (r, v) {
      var kind = v === 'coaster' ? pick(r, ['S', 'wave', 'wave']) : pick(r, ['S', 'S', 'wave', 'double']), mL = pick(r, [0, 0, rr(r, 10, 30)]), mR = pick(r, [0, 0, rr(r, 10, 30)]), w = W - mL - mR, C, th, out = '';
      if (kind === 'wave') { var A = rr(r, 0.16, 0.24) * H, f = rr(r, 0.85, 1.35), ph = rr(r, 0, 6.28); th = rr(r, 0.34, 0.44) * H; C = function (x) { return H / 2 + A * Math.sin(2 * Math.PI * f * (x - mL) / w + ph); }; }
      else { var y0 = rr(r, 0.66, 0.8) * H, y1 = rr(r, 0.2, 0.34) * H, sh = rr(r, 1, 2.2); th = (kind === 'double' ? rr(r, 0.22, 0.28) : rr(r, 0.42, 0.56)) * H;
        C = function (x) { var t = Math.min(1, Math.max(0, (x - mL) / w)), e = (1 - Math.cos(Math.PI * t)) / 2; e = e < 0.5 ? Math.pow(2 * e, sh) / 2 : 1 - Math.pow(2 - 2 * e, sh) / 2; return y0 + (y1 - y0) * e; }; }
      var seg = function (dy, t2) { var N = 90, top = [], bot = []; for (var i = 0; i <= N; i++) { var x = mL + w * i / N, c = C(x) + dy; top.push(pt(x, c - t2 / 2)); bot.unshift(pt(x, c + t2 / 2)); } return PP('M' + top.join('L') + 'L' + bot.join('L') + 'Z'); };
      if (kind === 'double') { var gp = rr(r, 0.06, 0.1) * H; out = seg(-(th + gp) / 2, th) + seg((th + gp) / 2, th); } else out = seg(0, th);
      return { inner: out, tf: r() < 0.5 ? 'translate(' + W + ' 0) scale(-1 1)' : '', note: (kind === 'S' ? 'S 곡선' : kind === 'wave' ? '롤러코스터 물결' : '두 줄 리본') + ' · 두께 ' + Math.round(th / H * 100) + '%' };
    },
    door: function (r, v) {
      var inset = rr(r, 24, 56), w = rr(r, 124, 164), top = rr(r, 16, 42), lip = rr(r, 26, 42);
      var x = v === 'exit' ? W - inset - w : inset;
      var doorway = rectP(x, top, w, H - top, [lip, lip, 0, 0]) + rectP(x + 30, top + 42, w - 60, H - top - 42, [lip / 2, lip / 2, 0, 0]);
      var postX = v === 'exit' ? inset : W - inset - 54;
      return {inner: PP(doorway) + PP(rectP(postX, H * 0.56, 54, H * 0.33, [20, 20, 20, 20])), note: v === 'exit' ? '문과 퇴장 방향' : '열린 문과 발자국'};
    },
    frames: function (r) {
      var x = rr(r, 16, 38), y = rr(r, 12, 36), turn = rr(r, -12, -7);
      var frame = function (x, y) {
        return PP(rectP(x, y, 182, 156, [14, 14, 14, 14]) +
          rectP(x + 15, y + 16, 152, 108, [5, 5, 5, 5]));
      };
      return {inner: '<g transform="rotate(' + f1(turn) + ' 98 95)">' + frame(x, y) + '</g>' + frame(W - x - 182, H - y - 156), note: '두 장의 사진 프레임'};
    },
    speech: function (r) {
      var first = rr(r, 172, 204), second = rr(r, 124, 162), y = rr(r, 18, 40);
      return {inner: PP(rectP(16, y, first, 106, [42, 42, 42, 10])) +
        PP(rectP(W - 16 - second, H - y - 87, second, 87, [36, 36, 10, 36])), note: '서로 비껴간 말풍선'};
    },
    route: function (r) {
      var turn = rr(r, 92, 132), slope = rr(r, 26, 56), width = rr(r, 30, 46);
      var line = function (y, direction) {
        return PP(roundPoly([[0,y],[turn,y],[turn+60,y+slope*direction],[W,y+slope*direction],[W,y+slope*direction+width],
          [turn+46,y+slope*direction+width],[turn-13,y+width],[0,y+width]], [0,10,10,0,0,10,10,0]));
      };
      return {inner: line(88, -1) + line(146, 1), note: '엇갈린 두 노선'};
    }
  };

  var KINDS = ['shape', 'math', 'abstract'];
  var KIND_LABEL = {shape: '인증서별 모양', math: '수학 곡선', abstract: '문서 추상'};
  function kindAt(state, index) {
    var r = rngOf(state.seed + '|' + state.cert + '|kind|' + Math.floor(index / KINDS.length));
    var kinds = KINDS.slice();
    for (var i = kinds.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), swap = kinds[j];
      kinds[j] = kinds[i]; kinds[i] = swap;
    }
    return kinds[index % kinds.length];
  }
  function artwork(kind, profile, r) {
    if (kind === 'math') return mathShape(r);
    if (kind === 'abstract') {
      var x = rr(r, 0.86, 1), y = rr(r, 0.88, 1);
      return {inner: PP(profile.abstract), tf: 'translate(' + f1(W * (1-x) / 2) + ' ' + f1(H * (1-y) / 2) +
        ') scale(' + x.toFixed(3) + ' ' + y.toFixed(3) + ')', notes: [profile.label]};
    }
    var shape = GEN[profile.shape](r, profile.variant);
    return {inner: shape.inner, tf: shape.tf, notes: [shape.note]};
  }

  function build(st, i) {
    var spec = CATALOG[st.cert], profile = ART[spec.id] || ART[DEFAULT_CERT], issuer = spec.issuers;
    var key = st.seed + '|' + spec.id + '|' + i, r = rngOf(key), kind = kindAt(st, i);
    var fin = finishFor(r, spec.type), paper = paperFor(r, spec.type, fin.L, profile.variant === 'night');
    var look = { finish: fin.name, bg: fin.bg, holo: fin.holo, ink: fin.ink, serial: 30000 + (fnv(key) % 9999) };
    var edgeIx = 1 + (fnv(key + '|edge') % 10);
    var useTicket = st.edge === 'ticket' || (st.edge === 'mixed' && fnv(key + '|edgeOn') % 2 === 0);
    if (st.flip[i]) useTicket = !useTicket;
    var lc = logoCrop(rngOf(key + '|logo'), issuer, paper.ink || fin.ink);
    var sh = artwork(kind, profile, r), contrast = Math.abs(lum(paper.bg) - fin.L);
    var o = { type: spec.type, issuer: issuer, titleFirst: true, foot2: true, title: spec.name, name: pick(r, NAMES), rid: spec.id, look: look,
      art: SHAPE(sh, IB.finishFill(look), contrast < 0.35 && (paper.dark ? 'dark' : true)), artBg: 'transparent',
      print: lc.html, paper: { bg: paper.bg, ink: paper.ink }, edge: useTicket ? edgeIx : 0 };
    return { o: o, spec: spec, fin: fin, kind: kind, paperName: paper.name,
      notes: [KIND_LABEL[kind]].concat(sh.notes, lc.note), edgeName: useTicket ? IB._edgeNames()[edgeIx - 1] : '단순' };
  }

  /* 실제 대화 없이 인증서별 그래프를 검토하기 위한 예시 수치. */
  function demo(c, person, k, seed) {
    var r = rngOf(seed + '|demo|' + person + '|' + k), o = c.o;
    var v = Math.round(rr(r, 12, 64)), date = '11월 ' + Math.round(rr(r, 1, 28)) + '일';
    var sample = {
      C00: [['메시지', v], ['활동일', '4일']],
      C01: [['초성 단독 응답', v], ['사용일', '6일']],
      C02: [['같은 표현이 나온 횟수', v], ['사용한 사람', '3명'], ['본인 사용', Math.round(v * .58)], ['사용일', '5일']],
      C03: [['확인된 사진', v]],
      C04: [['확인된 정산 알림', 2], ['첫 등록 날짜', date]],
      C05: [['예고 날짜', date], ['후속 언급까지', '34분'], ['그 사이 메시지', v]],
      C06: [['관측 날짜', date], ['기록상 체류', '48초']],
      C07: [['관측 날짜', date], ['반응까지', '4번째 메시지'], ['경과 시간', '2분']],
      C08: [['관측 날짜', date], ['답 공개까지', '3분'], ['그 사이 메시지', 4]],
      C09: [['관측 날짜', date], ['경과 보고까지', '3번째 메시지'], ['경과 시간', '2분']],
      C10: [['기록 날짜', date], ['메시지', v * 4], ['참여 인원', '3명'], ['활동일 평균', v]]
    };
    o.name = person; o.room = '샘플 단톡방'; o.detail = {crit: c.spec.crit};
    o.copy = '실험실 미리보기용 예시 기록입니다.';
    o.stats = sample[c.spec.id] || [];
    return o;
  }

  /* ---------- 화면 ---------- */
  function stateOf(q) {
    var cert = q.get('cert'), edge = q.get('edge'), flip = {};
    (q.get('flip') || '').split(',').filter(Boolean).forEach(function (value) {
      var i = Number(value);
      if (Number.isInteger(i) && i >= 0 && i < CARD_COUNT) flip[i] = true;
    });
    return {seed: q.get('seed') || 'ibang', cert: Object.hasOwn(CATALOG, cert) ? cert : DEFAULT_CERT,
      edge: ['simple', 'ticket', 'mixed'].includes(edge) ? edge : 'mixed', n: CARD_COUNT, flip: flip};
  }
  function query(st, index) {
    var params = new URLSearchParams({seed: st.seed, cert: st.cert, edge: st.edge});
    var flipped = Object.keys(st.flip).filter(function (i) { return st.flip[i]; });
    if (flipped.length) params.set('flip', flipped.join(','));
    if (Number.isInteger(index)) params.set('open', index);
    return params;
  }
  window.LAB = {demo: demo, build: build, state: stateOf, query: query};
  var Q = new URLSearchParams(location.search), grid = document.getElementById('grid');
  if (!grid) return;

  var st = stateOf(Q), seedIn = document.getElementById('seed'), list = document.getElementById('certList');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  list.innerHTML = Object.values(CATALOG).map(function (spec) {
    return '<button type="button" class="lab-ci" data-cert="' + spec.id + '">' + esc(spec.name) + '</button>';
  }).join('');

  function sync(index) {
    var params = query(st, index);
    history.replaceState(null, '', '?' + params);
    list.querySelectorAll('[data-cert]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.cert === st.cert);
    });
    document.querySelectorAll('[data-edge]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.edge === st.edge);
    });
    seedIn.value = st.seed;
    document.getElementById('packLink').href = 'pack.html?' + query(st);
    document.getElementById('labNow').textContent = CATALOG[st.cert].name;
  }
  function render() {
    sync();
    var html = '';
    for (var i = 0; i < st.n; i++) {
      var c = build(st, i);
      html += '<figure class="lab-item"><div class="lab-card" data-i="' + i + '" data-art-kind="' + c.kind + '" role="button" tabindex="0" aria-label="' +
        esc(c.spec.name) + ' 디자인 ' + (i + 1) + ' 크게 보기">' + IB.ticket(c.o) + '</div><figcaption class="lab-cap">' +
        '<span>' + esc(c.fin.name) + '</span><button type="button" class="lab-edge" data-i="' + i + '" aria-pressed="' + Boolean(c.o.edge) +
        '" aria-label="테두리 바꾸기 · 지금 ' + esc(c.edgeName) + '">' + esc(c.edgeName) + '</button></figcaption></figure>';
    }
    grid.innerHTML = html;
    // Refit synchronously on selection so full-width cards never flash outside the grid.
    var tickets = Array.from(grid.querySelectorAll('.tk3d'));
    var widths = tickets.map(function (ticket) { return ticket.getBoundingClientRect().width; });
    tickets.forEach(function (ticket, index) {
      ticket.querySelector('.tkx').style.zoom = Math.min(1, widths[index] / 360).toFixed(4);
    });
  }
  document.addEventListener('click', function (e) {
    var cert = e.target.closest('[data-cert]');
    if (cert && cert.dataset.cert !== st.cert) { st.cert = cert.dataset.cert; st.flip = {}; render(); return; }
    var edge = e.target.closest('[data-edge]');
    if (edge) { st.edge = edge.dataset.edge; st.flip = {}; render(); return; }
    var toggle = e.target.closest('.lab-edge');
    if (toggle) {
      var i = Number(toggle.dataset.i);
      st.flip[i] = !st.flip[i]; render();
      grid.querySelector('.lab-edge[data-i="' + i + '"]').focus();
      return;
    }
    if (e.target.closest('#reroll')) { st.seed = Math.random().toString(36).slice(2, 8); st.flip = {}; render(); }
  });
  /* ---------- 카드 크게 보기: 왼쪽 카드, 오른쪽 수치 · 그래프 (여기서 정보판 디자인도 함께 다듬음) ---------- */
  var open = document.getElementById('labOpen'), openI = -1, lastFocus = null;
  function openCard(i) {
    var c = build(st, i); demo(c, c.o.name, i, st.seed);
    if (open.hidden) lastFocus = document.activeElement; openI = i;
    open.querySelector('.lab-open-card').innerHTML = IB.ticket(c.o) +
      '<div class="lab-open-acts"><button type="button" data-ib-photo>PNG 저장</button><button type="button" data-lab-share>URL 공유</button></div>' +
      '<div class="lab-open-notes"><b>' + esc(c.spec.name) + '</b><span>' + esc(c.spec.type + ' · ' + c.o.issuer + ' · ' + c.fin.name + ' · 종이 ' + c.paperName) + '</span>' + c.notes.filter(Boolean).map(function (n) { return '<code>' + esc(n) + '</code>'; }).join('') + '</div>';
    var info = open.querySelector('.lab-open-info'); info.innerHTML = IB.ticketInfo(c.o); info.scrollTop = 0;
    open.hidden = false; document.body.classList.add('lab-noscroll');
    if (IB.fit) IB.fit(open); if (IB.infoPlay) IB.infoPlay(info);
    history.replaceState(null, '', '?' + query(st, i));
    open.querySelector('.lab-open-x').focus();
  }
  function closeCard() {
    if (open.hidden) return; open.hidden = true; openI = -1; document.body.classList.remove('lab-noscroll');
    open.querySelector('.lab-open-card').innerHTML = ''; sync();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  grid.addEventListener('click', function (e) { var c = e.target.closest('.lab-card'); if (c) openCard(+c.dataset.i); });
  grid.addEventListener('keydown', function (e) { var c = e.target.closest('.lab-card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCard(+c.dataset.i); } });
  open.addEventListener('click', function (e) {
    if (e.target === open || e.target.closest('.lab-open-x')) { closeCard(); return; }
    if (e.target.closest('[data-lab-share]')) {
      var t = open.querySelector('.lab-open-card .tk3d'), o = t && IB._t[t.dataset.tid];
      IB.shareLink(location.href, o ? o.title : '카드 디자인 실험실').then(function (r) { if (r === 'copied') IB.toast('URL을 복사했어요'); }).catch(function () { IB.toast('URL을 만들 수 없어요'); });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (open.hidden) return;
    if (e.key === 'Escape') closeCard();
    else if (e.key === 'ArrowRight' && openI < st.n - 1) openCard(openI + 1);
    else if (e.key === 'ArrowLeft' && openI > 0) openCard(openI - 1);
    else if (e.key === 'Tab') { var f = [].slice.call(open.querySelectorAll('button')); if (!f.length) return; var a2 = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a2) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a2.focus(); } }
  });
  document.getElementById('seedForm').addEventListener('submit', function (e) { e.preventDefault(); st.seed = seedIn.value.trim() || 'ibang'; st.flip = {}; render(); });
  render();
  var o0 = +Q.get('open'); if (Q.has('open') && Number.isInteger(o0) && o0 >= 0 && o0 < st.n) openCard(o0);
})();
