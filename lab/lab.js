/* 카드 디자인 실험실 (/lab/) — 해시 기반 랜덤 카드 그림 시험용. 서비스 화면에는 쓰지 않음.
   같은 시드 + 같은 설정이면 항상 같은 카드.
   1 기관 로고 추상화 · 2 문서별 그림 · 3 수학(대칭 + 다항식) · 4a 그림 위 + 수학 배경 · 4b 수학 위 + 그림 배경 */
(function () {
  'use strict';
  var SPEC = Object.keys(window.SPEC).map(function (k) { return window.SPEC[k]; }), F = TD.finishes;
  var AWARD = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
  var MAIN = F.slice(0, 50).map(function (f) { return f[0]; }), PAPER = F.slice(57).map(function (f) { return f[0]; });
  var NAMES = ['지우', '서연', '하린', '도윤', '민준', '수아', '예준', '하은'];
  var W = 316, H = 270, CX = 158, CY = 135;

  /* ---------- 해시 · 난수 ---------- */
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(s) { var a = fnv(s); return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var pick = function (r, a) { return a[Math.floor(r() * a.length)]; };
  var rr = function (r, a, b) { return a + r() * (b - a); };
  var f1 = function (x) { return Math.round(x * 10) / 10; };

  /* ---------- 색: 그 카드의 마감(이전과 같은 풀) ---------- */
  function lum(h) { var n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
  function finishFor(r, type) {
    var pool = type === '표창장' ? AWARD : type === '질병' ? PAPER : MAIN, name = pick(r, pool), f = F.filter(function (x) { return x[0] === name; })[0];
    var tones = ((f[1] + ' ' + f[2]).match(/#[0-9a-f]{6}/gi) || []).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var bgL = tones.length ? tones.reduce(function (s, t) { return s + lum(t); }, 0) / tones.length : 0.5, ink = f[3];
    var acc = tones.slice().sort(function (a, b) { return Math.abs(lum(b) - bgL) - Math.abs(lum(a) - bgL); }).filter(function (t) { return Math.abs(lum(t) - lum(ink)) > 0.25; })[0] || ink;
    /* 마감 색끼리 너무 비슷하면(단색 마감) 강조색이 안 보이므로 대비 있는 쪽으로 */
    if (Math.abs(lum(acc.slice(0, 7)) - bgL) < 0.2) acc = bgL > 0.5 ? ink + 'A6' : '#FFFFFFD9';
    return { name: name, bg: f[1], holo: f[2], ink: ink, acc: acc, tones: tones, paper: type === '질병' };
  }

  /* ---------- 1. 기관 로고 추상화 ---------- */
  function logoInner(issuer) { return IB.issuerLogo(issuer, 24).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''); }
  function logoArt(r, issuer, c, id) {
    var inner = logoInner(issuer), L = function (x, y, s, rot, col, op) { return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot) + ') scale(' + f1(s) + ') translate(-12 -12)" fill="' + col + '" stroke="' + col + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + (op == null ? 1 : op) + '">' + inner + '</g>'; };
    var v = pick(r, ['crop', 'tile', 'ripple', 'slice']), out = '', note = '';
    if (v === 'crop') {
      var s = rr(r, 13, 19), x = rr(r, 70, 246), y = rr(r, 60, 210), rot = rr(r, -40, 40);
      out = L(x + 14, y + 10, s, rot, c.acc, 0.35) + L(x, y, s, rot, c.ink); note = '크게 잘라 보기';
    } else if (v === 'tile') {
      var cols = pick(r, [4, 5, 6]), sz = W / cols, rows = Math.ceil(H / sz) + 1, step = pick(r, [0, 15, 30, 45, 90]), hi = Math.floor(r() * cols * rows);
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) { var k = j * cols + i; out += L(sz * i + sz / 2 + (j % 2 ? sz / 4 : 0), sz * j + sz / 2 - sz / 4, sz / 24 * 0.62, (i + j) * step, k === hi ? c.acc : c.ink, k === hi ? 1 : (i + j) % 2 ? 0.9 : 0.35); }
      note = '반복 무늬 ' + cols + '열 · 회전 ' + step + '°';
    } else if (v === 'ripple') {
      var n = pick(r, [4, 5, 6]), base = rr(r, 1.6, 2.4), turn = rr(r, -18, 18);
      for (var q = n; q >= 1; q--) out += L(CX, CY, base * q * 1.25, turn * q, q === 1 ? c.ink : c.ink, q === 1 ? 1 : 0.12 + 0.5 / q);
      note = '퍼지는 겹침 ' + n + '겹';
    } else {
      var sl = pick(r, [4, 5, 6, 7]), bh = H / sl, s2 = rr(r, 9, 12), rot2 = rr(r, -12, 12), defs = '';
      for (var b = 0; b < sl; b++) { defs += '<clipPath id="' + id + 'c' + b + '"><rect x="0" y="' + f1(b * bh) + '" width="' + W + '" height="' + f1(bh + 0.5) + '"/></clipPath>'; out += '<g clip-path="url(#' + id + 'c' + b + ')"><g transform="translate(' + f1((r() - 0.5) * 60) + ' 0)">' + L(CX, CY, s2, rot2, b % 2 ? c.acc : c.ink) + '</g></g>'; }
      out = '<defs>' + defs + '</defs>' + out; note = '가로 ' + sl + '조각 어긋남';
    }
    return { svg: out, note: note };
  }

  /* ---------- 2. 문서별 그림 (알아볼 수 있게) — 100×100 칸 ---------- */
  var T = function (x, y, s, t, col, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-weight="900" text-anchor="middle" font-family="Noto Sans KR,sans-serif" fill="' + col + '"' + (extra || '') + '>' + t + '</text>'; };
  var BUB = function (x, y, w, h, col, op, flip) { var tx = flip ? x + w - 18 : x + 14; return '<g fill="' + col + '" opacity="' + (op || 1) + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + Math.min(16, h / 2) + '"/><path d="M' + tx + ' ' + (y + h - 2) + 'l' + (flip ? 10 : -6) + ' 14l' + (flip ? -2 : 14) + ' -14z"/></g>'; };
  var ST = function (col, w) { return ' fill="none" stroke="' + col + '" stroke-width="' + (w || 7) + '" stroke-linecap="round" stroke-linejoin="round"'; };
  var M = {
    hangul: function (c) { return T(50, 72, 70, '가', c.i) + '<path d="M14 86h72"' + ST(c.a, 6) + '/>'; },
    redpen: function (c) { return T(46, 70, 66, '맞', c.i) + '<path d="M8 50L88 34"' + ST(c.a, 8) + '/><path d="M70 88l22-22 6 6-22 22-9 3z" fill="' + c.a + '"/>'; },
    gg: function (c) { return '<rect x="30" y="6" width="40" height="88" rx="14" fill="' + c.i + '"/><circle cx="50" cy="26" r="9" fill="' + c.s + '"/><circle cx="50" cy="50" r="9" fill="' + c.s + '"/><circle cx="50" cy="74" r="9" fill="' + c.a + '"/>' + T(50, 79, 11, 'ㄱㄱ', c.i); },
    wave: function (c) { return [22, 50, 78].map(function (y, k) { return '<path d="M4 ' + y + 'q12-16 24 0t24 0t24 0t24 0"' + ST(k === 1 ? c.a : c.i, 8) + '/>'; }).join(''); },
    q: function (c) { return BUB(8, 10, 84, 70, c.i) + T(50, 66, 56, '?', c.a); },
    ex: function (c) { return '<path d="M12 40h14l40-24v68L26 60H12z" fill="' + c.i + '"/><path d="M76 34q10 16 0 32M84 24q18 26 0 52"' + ST(c.a, 6) + '/>'; },
    mixed: function (c) { return '<path d="M6 80C20 10 46 10 50 50S80 90 94 20"' + ST(c.s, 8) + '/>' + T(36, 60, 48, '?', c.i) + T(66, 60, 48, '!', c.a); },
    kkk: function (c) { return T(50, 38, 40, 'ㅋㅋㅋ', c.i) + T(50, 68, 40, 'ㅋㅋㅋ', c.a) + T(50, 98, 40, 'ㅋㅋㅋ', c.i, ' opacity=".35"'); },
    gradcap: function (c) { return '<path d="M50 14L96 34 50 54 4 34z" fill="' + c.i + '"/><path d="M24 44v22q26 16 52 0V44"' + ST(c.i, 6) + '/><path d="M88 38v26"' + ST(c.a, 4) + '/>' + T(50, 96, 26, 'ㅋ', c.a); },
    bubbles: function (c) { return BUB(4, 8, 58, 30, c.i) + BUB(38, 40, 58, 28, c.a, 1, true) + BUB(10, 70, 50, 22, c.i, 0.45); },
    scroll: function (c) { var l = ''; for (var y = 18; y < 86; y += 9) l += '<path d="M28 ' + y + 'h' + (y > 76 ? 24 : 44) + '"' + ST(c.s, 4) + '/>'; return '<rect x="20" y="6" width="60" height="88" rx="4" fill="' + c.i + '"/>' + l + '<rect x="14" y="2" width="72" height="10" rx="5" fill="' + c.a + '"/><rect x="14" y="88" width="72" height="10" rx="5" fill="' + c.a + '"/>'; },
    bell: function (c) { return '<path d="M50 10c-20 0-28 16-28 34v18l-8 12h72l-8-12V44c0-18-8-34-28-34z" fill="' + c.i + '"/><circle cx="50" cy="84" r="8" fill="' + c.i + '"/><circle cx="76" cy="20" r="16" fill="' + c.a + '"/>' + T(76, 26, 16, '99', c.i); },
    emoji: function (c) { return '<circle cx="50" cy="50" r="42" fill="' + c.i + '"/><circle cx="36" cy="40" r="6" fill="' + c.a + '"/><circle cx="64" cy="40" r="6" fill="' + c.a + '"/><path d="M30 60q20 22 40 0"' + ST(c.a, 7) + '/>'; },
    camera: function (c) { return '<rect x="8" y="26" width="84" height="58" rx="10" fill="' + c.i + '"/><rect x="32" y="16" width="26" height="14" rx="4" fill="' + c.i + '"/><circle cx="50" cy="55" r="20" fill="' + c.a + '"/><circle cx="50" cy="55" r="10" fill="' + c.i + '"/><circle cx="80" cy="38" r="4" fill="' + c.a + '"/>'; },
    unread: function (c) { return BUB(6, 16, 74, 52, c.i) + T(90, 74, 26, '1', c.a); },
    check: function (c) { return BUB(10, 12, 80, 62, c.i) + '<path d="M30 42l14 14 26-26"' + ST(c.a, 9) + '/>'; },
    sorry: function (c) { return BUB(8, 14, 84, 62, c.i) + T(50, 56, 30, 'ㅈㅅ', c.a); },
    start: function (c) { return '<circle cx="56" cy="50" r="38" fill="' + c.i + '"/><path d="M46 32l26 18-26 18z" fill="' + c.a + '"/><path d="M4 36h10M2 50h12M4 64h10"' + ST(c.a, 5) + '/>'; },
    door: function (c) { return '<rect x="24" y="6" width="52" height="90" rx="4" fill="' + c.i + '"/><rect x="32" y="14" width="36" height="34" rx="2" fill="' + c.s + '"/><circle cx="66" cy="58" r="5" fill="' + c.a + '"/>'; },
    button: function (c) { return '<ellipse cx="50" cy="70" rx="42" ry="16" fill="' + c.s + '"/><path d="M14 58v8a36 14 0 0 0 72 0v-8z" fill="' + c.i + '"/><ellipse cx="50" cy="58" rx="36" ry="14" fill="' + c.a + '"/>'; },
    moon: function (c) { return '<path d="M58 8a42 42 0 1 0 34 66A34 34 0 1 1 58 8z" fill="' + c.i + '"/><path d="M78 16l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="' + c.a + '"/><circle cx="88" cy="46" r="3" fill="' + c.a + '"/>'; },
    sunrise: function (c) { var ray = ''; for (var k = 0; k < 7; k++) { var a = Math.PI * (k / 6); ray += '<path d="M' + f1(50 - Math.cos(a) * 34) + ' ' + f1(66 - Math.sin(a) * 34) + 'L' + f1(50 - Math.cos(a) * 46) + ' ' + f1(66 - Math.sin(a) * 46) + '"' + ST(c.a, 5) + '/>'; } return ray + '<path d="M22 66a28 28 0 0 1 56 0z" fill="' + c.i + '"/><path d="M4 70h92"' + ST(c.i, 6) + '/><path d="M18 84h64"' + ST(c.s, 5) + '/>'; },
    radio: function (c) { return '<path d="M30 28L74 8"' + ST(c.i, 4) + '/><rect x="8" y="28" width="84" height="56" rx="10" fill="' + c.i + '"/><circle cx="32" cy="56" r="15" fill="' + c.a + '"/><path d="M58 46h24M58 56h24M58 66h16"' + ST(c.a, 4) + '/>'; },
    paw: function (c) { return '<ellipse cx="50" cy="66" rx="24" ry="20" fill="' + c.i + '"/><ellipse cx="20" cy="40" rx="9" ry="12" fill="' + c.i + '"/><ellipse cx="38" cy="22" rx="9" ry="12" fill="' + c.a + '"/><ellipse cx="62" cy="22" rx="9" ry="12" fill="' + c.i + '"/><ellipse cx="80" cy="40" rx="9" ry="12" fill="' + c.i + '"/>'; },
    umbrella: function (c) { return '<path d="M6 48a44 40 0 0 1 88 0q-11-8-22 0q-11-8-22 0q-11-8-22 0q-11-8-22 0z" fill="' + c.i + '"/><path d="M50 48v34q0 10-10 10t-10-10"' + ST(c.i, 6) + '/>' + T(78, 92, 28, '?', c.a); },
    heart: function (c) { return '<path d="M50 88S8 62 8 34a20 20 0 0 1 42-8 20 20 0 0 1 42 8c0 28-42 54-42 54z" fill="' + c.i + '"/><path d="M30 20q-6-8 0-16M50 18q-6-8 0-16M70 20q-6-8 0-16"' + ST(c.a, 4) + '/>'; },
    sun: function (c) { var ray = ''; for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6; ray += '<path d="M' + f1(50 + Math.cos(a) * 34) + ' ' + f1(50 + Math.sin(a) * 34) + 'L' + f1(50 + Math.cos(a) * 46) + ' ' + f1(50 + Math.sin(a) * 46) + '"' + ST(c.i, 5) + '/>'; } return ray + '<circle cx="50" cy="50" r="26" fill="' + c.i + '"/>' + T(50, 61, 30, 'H', c.a); },
    contract: function (c) { return '<rect x="16" y="6" width="58" height="80" rx="4" fill="' + c.i + '"/><path d="M26 24h38M26 36h38M26 48h26"' + ST(c.s, 4) + '/><path d="M24 70q6-10 12 0t12 0"' + ST(c.a, 4) + '/><circle cx="76" cy="78" r="16" fill="' + c.a + '"/>'; },
    clipboard: function (c) { return '<rect x="16" y="10" width="68" height="86" rx="8" fill="' + c.i + '"/><rect x="34" y="4" width="32" height="14" rx="4" fill="' + c.a + '"/>' + [34, 54, 74].map(function (y, k) { return '<path d="M26 ' + y + 'l5 5 9-9"' + ST(k < 2 ? c.a : c.s, 4) + '/><path d="M48 ' + (y + 1) + 'h26"' + ST(c.s, 4) + '/>'; }).join(''); },
    receipt: function (c) { return '<path d="M18 4h64v88l-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6z" fill="' + c.i + '"/><path d="M28 20h44M28 32h30M28 44h38"' + ST(c.s, 4) + '/>' + T(50, 76, 26, '₩', c.a); },
    duo: function (c) { return '<circle cx="36" cy="50" r="30" fill="' + c.i + '"/><circle cx="64" cy="50" r="30" fill="' + c.a + '" opacity=".85"/>'; },
    bolt: function (c) { return '<circle cx="50" cy="54" r="38"' + ST(c.s, 6) + '/><path d="M42 10h10v8"' + ST(c.s, 5) + '/><path d="M56 22L32 58h16l-6 30 26-40H52z" fill="' + c.i + '"/><path d="M50 54l18-18"' + ST(c.a, 4) + '/>'; },
    mail: function (c) { return '<rect x="6" y="20" width="88" height="62" rx="6" fill="' + c.i + '"/><path d="M8 24l42 30 42-30"' + ST(c.s, 5) + '/><path d="M50 74s-14-8-14-16a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 8-14 16-14 16z" fill="' + c.a + '"/>'; },
    stick: function (c) { return '<circle cx="50" cy="32" r="28" fill="' + c.a + '" opacity=".35"/><rect x="38" y="10" width="24" height="46" rx="12" fill="' + c.a + '"/><rect x="42" y="54" width="16" height="42" rx="5" fill="' + c.i + '"/>'; },
    medal: function (c) { return '<path d="M30 4l14 34M70 4L56 38"' + ST(c.a, 10) + '/><circle cx="50" cy="64" r="30" fill="' + c.i + '"/><path d="M50 46l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="' + c.a + '"/>'; },
    network: function (c) { var P = [[50, 18], [16, 62], [84, 62], [50, 88], [50, 52]], e = ''; [[0, 4], [1, 4], [2, 4], [3, 4], [0, 1], [0, 2], [1, 3], [2, 3]].forEach(function (q) { e += '<path d="M' + P[q[0]] + 'L' + P[q[1]] + '"' + ST(c.s, 4) + '/>'; }); return e + P.map(function (p, k) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (k === 4 ? 14 : 10) + '" fill="' + (k === 4 ? c.a : c.i) + '"/>'; }).join(''); },
    growth: function (c) { return [20, 38, 58, 80].map(function (h, k) { return '<rect x="' + (10 + k * 21) + '" y="' + (94 - h) + '" width="15" height="' + h + '" rx="3" fill="' + (k === 3 ? c.a : c.i) + '"/>'; }).join('') + '<path d="M10 58L76 8M58 8h18v18"' + ST(c.a, 6) + '/>'; },
    decline: function (c) { return [80, 58, 38, 18].map(function (h, k) { return '<rect x="' + (10 + k * 21) + '" y="' + (94 - h) + '" width="15" height="' + h + '" rx="3" fill="' + (k === 3 ? c.a : c.i) + '"/>'; }).join('') + '<path d="M10 14L82 64M82 46v18H64"' + ST(c.a, 6) + '/>'; },
    initial: function (c) { return BUB(6, 14, 88, 64, c.i) + T(50, 60, 34, 'ㅇㅋ', c.a); },
    onechar: function (c) { return BUB(20, 18, 60, 56, c.i) + T(50, 62, 40, 'ㅇ', c.a); },
    dots: function (c) { return [22, 50, 78].map(function (x, k) { return '<circle cx="' + x + '" cy="52" r="11" fill="' + (k === 2 ? c.a : c.i) + '" opacity="' + (1 - k * 0.25) + '"/>'; }).join(''); },
    meme: function (c) { return BUB(30, 6, 64, 40, c.i, 0.3) + BUB(18, 26, 64, 40, c.i, 0.6) + BUB(6, 46, 64, 40, c.i) + T(38, 74, 22, 'ㅋ', c.a); },
    alien: function (c) { return '<path d="M50 8C24 8 12 28 12 46c0 22 22 46 38 46s38-24 38-46C88 28 76 8 50 8z" fill="' + c.i + '"/><ellipse cx="34" cy="48" rx="12" ry="8" transform="rotate(30 34 48)" fill="' + c.a + '"/><ellipse cx="66" cy="48" rx="12" ry="8" transform="rotate(-30 66 48)" fill="' + c.a + '"/>'; },
    cheers: function (c) { return '<g transform="rotate(-14 34 54)"><path d="M18 20h30l-4 66H22z" fill="' + c.i + '"/><path d="M20 40h26" ' + ST(c.a, 5) + '/></g><g transform="rotate(14 66 54)"><path d="M52 20h30l-4 66H56z" fill="' + c.i + '"/><path d="M54 40h26"' + ST(c.a, 5) + '/></g><path d="M50 4v8M40 8l4 6M60 8l-4 6"' + ST(c.a, 4) + '/>'; },
    vinyl: function (c) { return '<circle cx="46" cy="54" r="42" fill="' + c.i + '"/><circle cx="46" cy="54" r="30"' + ST(c.s, 2) + '/><circle cx="46" cy="54" r="20"' + ST(c.s, 2) + '/><circle cx="46" cy="54" r="10" fill="' + c.a + '"/><path d="M84 8v30a8 8 0 1 1-6-8V14l14-4"' + ST(c.a, 5) + '/>'; },
    hello: function (c) { return BUB(8, 12, 84, 64, c.i) + '<path d="M50 62s-16-9-16-19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 10-16 19-16 19z" fill="' + c.a + '"/>'; },
    crown: function (c) { return '<path d="M8 76L14 26l22 22L50 14l14 34 22-22 6 50z" fill="' + c.i + '"/><rect x="8" y="80" width="84" height="12" rx="3" fill="' + c.a + '"/><circle cx="50" cy="56" r="7" fill="' + c.a + '"/>'; },
    sprout: function (c) { return BUB(8, 30, 84, 58, c.i) + '<path d="M50 30V8"' + ST(c.a, 5) + '/><path d="M50 16q-18-8-22 6q16 8 22-6zM50 12q16-12 24 0q-12 12-24 0z" fill="' + c.a + '"/>'; },
    coins: function (c) { return [0, 1, 2, 3].map(function (k) { return '<ellipse cx="50" cy="' + (82 - k * 16) + '" rx="34" ry="12" fill="' + (k === 3 ? c.a : c.i) + '"/><path d="M16 ' + (82 - k * 16) + 'v6a34 12 0 0 0 68 0v-6"' + ST(c.s, 2) + '/>'; }).join(''); },
    stack: function (c) { return [0, 1, 2, 3].map(function (k) { return BUB(10 + k * 4, 6 + k * 22, 70, 16, k === 3 ? c.a : c.i, 1 - (3 - k) * 0.18); }).join(''); },
    zzz: function (c) { return '<rect x="6" y="62" width="88" height="28" rx="14" fill="' + c.i + '"/>' + T(36, 52, 34, 'Z', c.a) + T(60, 34, 24, 'Z', c.a) + T(78, 20, 16, 'Z', c.a); },
    scissors: function (c) { return '<circle cx="22" cy="72" r="13"' + ST(c.i, 7) + '/><circle cx="22" cy="28" r="13"' + ST(c.i, 7) + '/><path d="M32 64L92 20M32 36l60 44"' + ST(c.i, 7) + '/><path d="M60 50h36" stroke="' + c.a + '" stroke-width="5" stroke-dasharray="6 6"/>'; },
    battery: function (c) { return '<rect x="6" y="28" width="80" height="44" rx="8"' + ST(c.i, 7) + '/><rect x="88" y="40" width="8" height="20" rx="3" fill="' + c.i + '"/><rect x="14" y="36" width="14" height="28" rx="3" fill="' + c.a + '"/><path d="M54 34l-10 18h12l-8 16"' + ST(c.i, 5) + '/>'; },
    clock: function (c) { return '<circle cx="50" cy="50" r="42" fill="' + c.i + '"/><path d="M50 50V22M50 50l18 10"' + ST(c.a, 7) + '/><circle cx="50" cy="50" r="5" fill="' + c.a + '"/>'; }
  };
  var MOTIF = { R001: 'hangul', R002: 'gg', R003: 'wave', R004: 'q', R005: 'ex', R006: 'mixed', R007: 'kkk', R008: 'kkk', R009: 'kkk', R010: 'bubbles', R011: 'scroll', R012: 'bell', R013: 'emoji', R014: 'camera', R015: 'camera', R016: 'camera', R017: 'unread', R018: 'unread', R019: 'sorry', R020: 'start', R021: 'door', R022: 'moon', R023: 'button', R024: 'sunrise', R025: 'clock', R026: 'radio', R027: 'paw', R028: 'umbrella', R029: 'heart', R030: 'sun', R031: 'contract', R032: 'clipboard', R033: 'ex', R034: 'receipt', R035: 'receipt', R036: 'duo', R037: 'duo', R038: 'hangul', R039: 'kkk', R040: 'kkk', R041: 'emoji', R042: 'bubbles', R043: 'bolt', R044: 'bolt', R045: 'bolt', R046: 'check', R047: 'start', R048: 'sorry', R049: 'sunrise', R050: 'moon', R051: 'clock', R052: 'clock', R053: 'heart', R054: 'sun', R055: 'emoji', R056: 'mail', R057: 'stick', R058: 'medal', R059: 'contract', R060: 'clipboard', R061: 'network', R062: 'clock', R063: 'duo', R064: 'clock', R065: 'growth', R066: 'hangul', R067: 'initial', R068: 'mixed', R069: 'gradcap', R070: 'kkk', R071: 'kkk', R072: 'kkk', R073: 'meme', R074: 'alien', R075: 'scroll', R077: 'sorry', R078: 'start', R079: 'moon', R080: 'clock', R081: 'moon', R082: 'cheers', R083: 'vinyl', R084: 'paw', R085: 'hello', R086: 'heart', R087: 'clipboard', R088: 'receipt', R089: 'receipt', R090: 'crown', R091: 'bubbles', R092: 'duo', R093: 'duo', R094: 'sprout', R095: 'coins', R096: 'bubbles', R097: 'growth', R098: 'redpen', R099: 'ex', R100: 'kkk', R101: 'stack', R102: 'zzz', R103: 'unread', R104: 'sorry', R105: 'scissors', R106: 'start', R107: 'moon', R108: 'battery', R109: 'heart', R110: 'clipboard', R111: 'duo', R112: 'decline', R113: 'initial', R114: 'onechar', R115: 'mixed', R116: 'q', R117: 'ex', R118: 'dots', R119: 'mixed', R120: 'kkk', R121: 'emoji' };
  function motifArt(r, spec, c) {
    var key = MOTIF[spec.id] || 'bubbles', g = M[key]({ i: c.ink, a: c.acc, s: c.soft }), v = r() < 0.6 ? 'hero' : pick(r, ['bleed', 'echo']), out;
    var P = function (x, y, s, rot, op) { return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot || 0) + ') scale(' + f1(s * 100) / 100 + ') translate(-50 -50)" opacity="' + (op == null ? 1 : op) + '">' + g + '</g>'; };
    if (v === 'hero') out = P(CX, CY, 2.25, rr(r, -6, 6));
    else if (v === 'bleed') out = P(pick(r, [96, 220]), rr(r, 120, 170), 3.4, rr(r, -18, 18));
    else out = P(CX + 60, CY - 40, 1.2, 12, 0.3) + P(CX - 70, CY + 60, 0.9, -10, 0.25) + P(CX - 10, CY + 4, 1.9, -4);
    return { svg: out, note: key + ' · ' + ({ hero: '가운데', bleed: '크게 잘림', echo: '메아리' })[v] };
  }

  /* ---------- 3. 수학: 대칭 + 다항식 ---------- */
  function poly(r) { var c = []; for (var a = 0; a <= 3; a++) for (var b = 0; a + b <= 3; b++) c.push([a, b, rr(r, -1, 1)]); return { c: c, f: function (x, y) { var s = 0; for (var i = 0; i < c.length; i++) s += c[i][2] * Math.pow(x, c[i][0]) * Math.pow(y, c[i][1]); return s; } }; }
  function polyText(p) { return 'p(x,y) = ' + p.c.filter(function (t) { return Math.abs(t[2]) > 0.25; }).slice(0, 4).map(function (t) { return (t[2] < 0 ? '−' : '+') + Math.abs(t[2]).toFixed(2) + (t[0] ? 'x' + (t[0] > 1 ? '^' + t[0] : '') : '') + (t[1] ? 'y' + (t[1] > 1 ? '^' + t[1] : '') : ''); }).join(' ').replace(/^\+/, '') + ' …'; }
  function cellShape(kind, x, y, s, rot, col, op) {
    var o = ' fill="' + col + '" opacity="' + op.toFixed(2) + '" transform="rotate(' + f1(rot) + ' ' + f1(x) + ' ' + f1(y) + ')"';
    if (kind === 0) return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(s / 2) + '"' + o + '/>';
    if (kind === 1) return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(s * 0.7) + '" ry="' + f1(s * 0.22) + '"' + o + '/>';
    if (kind === 2) return '<path d="M' + f1(x) + ' ' + f1(y - s / 2) + 'l' + f1(s / 2) + ' ' + f1(s * 0.86) + 'h' + f1(-s) + 'z"' + o + '/>';
    if (kind === 3) return '<rect x="' + f1(x - s / 2) + '" y="' + f1(y - s * 0.12) + '" width="' + f1(s) + '" height="' + f1(s * 0.24) + '" rx="' + f1(s * 0.12) + '"' + o + '/>';
    return '<path d="M' + f1(x - s / 2) + ' ' + f1(y + s / 4) + 'a' + f1(s / 2) + ' ' + f1(s / 2) + ' 0 0 1 ' + f1(s) + ' 0" fill="none" stroke="' + col + '" stroke-width="' + f1(Math.max(1.5, s * 0.14)) + '" stroke-linecap="round" opacity="' + op.toFixed(2) + '" transform="rotate(' + f1(rot) + ' ' + f1(x) + ' ' + f1(y) + ')"/>';
  }
  function mathArt(r, c, forceSym, id) {
    var sym = forceSym && forceSym !== 'auto' ? forceSym : pick(r, ['line', 'point', 'radial']), P = poly(r), Q = poly(r), cells = '', note;
    var cols = [c.ink, c.acc, c.soft], K = 5;
    if (sym === 'radial') {
      var n = pick(r, [3, 4, 5, 6, 7, 8, 9, 10, 12]), wedge = 2 * Math.PI / n, R = 150, rings = pick(r, [5, 6, 7, 8]), steps = pick(r, [2, 3, 4]);
      for (var i = 1; i <= rings; i++) for (var j = 0; j < steps; j++) {
        var u = i / rings, v = (j + 0.5) / steps, val = P.f(u, v); if (Math.abs(val) < 0.12) continue;
        var ang = v * wedge - Math.PI / 2, rad = u * R, x = CX + Math.cos(ang) * rad, y = CY + Math.sin(ang) * rad;
        var s = 6 + Math.abs(Q.f(u, v)) * 26 * (0.5 + u), kind = Math.floor(Math.abs(val) * K * 3) % K;
        cells += cellShape(kind, x, y, s, ang * 180 / Math.PI + 90 + Q.f(v, u) * 40, cols[Math.floor(Math.abs(Q.f(u, v)) * 7) % 3], 0.55 + Math.min(0.45, Math.abs(val) * 0.4));
      }
      var reps = ''; for (var k = 0; k < n; k++) reps += '<use href="#' + id + 'd" transform="rotate(' + f1(k * 360 / n) + ' ' + CX + ' ' + CY + ')"/>';
      note = '회전대칭 n=' + n; return { svg: '<defs><g id="' + id + 'd">' + cells + '</g></defs>' + reps, note: note, poly: polyText(P), sym: sym };
    }
    var cw = pick(r, [6, 7, 8, 9]), ch = Math.round(cw * H / W) + 1, sx = (sym === 'line' ? CX : W) / cw, sy = (sym === 'line' ? H : CY) / ch;
    for (var a = 0; a < cw; a++) for (var b = 0; b < ch; b++) {
      var uu = (a + 0.5) / cw, vv = (b + 0.5) / ch, w = P.f(uu, vv); if (Math.abs(w) < 0.15) continue;
      var xx = (a + 0.5) * sx, yy = (b + 0.5) * sy, ss = Math.min(sx, sy) * (0.45 + Math.abs(Q.f(uu, vv)) * 0.9);
      cells += cellShape(Math.floor(Math.abs(w) * K * 3) % K, xx, yy, ss, Q.f(vv, uu) * 180, cols[Math.floor(Math.abs(Q.f(uu, vv)) * 7) % 3], 0.5 + Math.min(0.5, Math.abs(w) * 0.4));
    }
    /* 다항식 곡선 하나를 뼈대로 */
    var path = 'M0 ' + f1(sym === 'line' ? H * (0.5 + P.f(0, 0.5) * 0.3) : CY * (0.5 + P.f(0, 0.5) * 0.4));
    for (var t = 1; t <= 24; t++) { var xt = t / 24 * (sym === 'line' ? CX : W); path += 'L' + f1(xt) + ' ' + f1(sym === 'line' ? H * (0.5 + P.f(t / 24, 0.5) * 0.3) : CY * (0.5 + P.f(t / 24, 0.5) * 0.4)); }
    cells = '<path d="' + path + '" fill="none" stroke="' + c.ink + '" stroke-width="3" opacity=".7"/>' + cells;
    var mirror = sym === 'line' ? '<use href="#' + id + 'd" transform="translate(' + W + ' 0) scale(-1 1)"/>' : '<use href="#' + id + 'd" transform="rotate(180 ' + CX + ' ' + CY + ')"/>';
    note = sym === 'line' ? '선대칭(세로축)' : '점대칭(가운데)';
    return { svg: '<defs><g id="' + id + 'd">' + cells + '</g></defs><use href="#' + id + 'd"/>' + mirror, note: note, poly: polyText(P), sym: sym };
  }

  /* ---------- 카드 하나 ---------- */
  var SVG = function (cls, inner) { return '<svg class="' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + inner + '</svg>'; };
  function build(st, i) {
    var r = rngOf(st.seed + '|' + i), pool = st.type === 'all' ? SPEC : SPEC.filter(function (s) { return s.type === st.type; });
    var spec = pick(r, pool), issuers = [].concat(spec.issuers || []), issuer = pick(r, issuers.length ? issuers : ['국립칭호수여원']);
    var fin = finishFor(r, spec.type), c = { ink: fin.ink, acc: fin.acc, soft: fin.ink + '59' };
    var id = 'lb' + fnv(st.seed + i + st.mode).toString(36) + i;
    /* 테두리: 단순 / 티켓 풀 / 카드마다(해시 반반) + 카드별 뒤집기 */
    var edgeIx = 1 + (fnv(st.seed + '|' + i + '|edge') % 10), useTicket = st.edge === 'ticket' ? true : st.edge === 'simple' ? false : fnv(st.seed + '|' + i + '|edgeOn') % 2 === 0;
    if (st.flip[i]) useTicket = !useTicket;
    var art = '', notes = [], m = st.mode, a, b;
    var softC = c;
    if (m === '1') { a = logoArt(r, issuer, c, id); art = SVG('lab-main', a.svg); notes.push('기관 로고 · ' + a.note); }
    else if (m === '2') { a = motifArt(r, spec, c); art = SVG('lab-main', a.svg); notes.push('문서 그림 · ' + a.note); }
    else if (m === '3') { a = mathArt(r, softC, st.sym, id); art = SVG('lab-main', a.svg); notes.push(a.note, a.poly); }
    else {
      var fg = m === '4a' ? motifArt(r, spec, c) : mathArt(r, softC, st.sym, id + 'm'), bgx = m === '4a' ? mathArt(r, softC, st.sym, id + 'b') : motifArt(r, spec, c);
      /* 배경: 낮은 알파 + 기울이면 살짝 움직이고, 빛이 닿는 곳에서 반사처럼 더 보임 */
      art = SVG('lab-bg', bgx.svg) + SVG('lab-main', fg.svg) + SVG('lab-refl', bgx.svg.replace(/id="([^"]+)"/g, 'id="$1r"').replace(/#([a-z0-9]+)(["\)])/g, '#$1r$2'));
      notes.push(m === '4a' ? '위: 문서 그림 · 배경: ' + bgx.note : '위: ' + fg.note + ' · 배경: 문서 그림', (m === '4a' ? bgx : fg).poly || '');
    }
    var o = { type: spec.type, issuer: issuer, title: spec.name, name: pick(r, NAMES), rid: spec.id, look: { finish: fin.name, bg: fin.bg, holo: fin.holo, ink: fin.ink, paper: fin.paper, serial: 30000 + (fnv(st.seed + i) % 9999) },
      art: art, artBg: fin.bg, edge: useTicket ? edgeIx : 0 };
    return { o: o, spec: spec, fin: fin, notes: notes, edgeName: useTicket ? IB._edgeNames()[edgeIx - 1] : '단순' };
  }

  /* ---------- 화면 ---------- */
  var Q = new URLSearchParams(location.search);
  var st = { seed: Q.get('seed') || 'ibang', mode: Q.get('mode') || '2', sym: Q.get('sym') || 'auto', edge: Q.get('edge') || 'mixed', type: Q.get('type') || 'all', n: +(Q.get('n') || 12), size: Q.get('size') || 's', flip: {} };
  var grid = document.getElementById('grid'), seedIn = document.getElementById('seed');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function sync() {
    var q = new URLSearchParams({ seed: st.seed, mode: st.mode, sym: st.sym, edge: st.edge, type: st.type, n: st.n, size: st.size });
    history.replaceState(null, '', '?' + q);
    document.querySelectorAll('[data-k]').forEach(function (b) { b.setAttribute('aria-pressed', String(st[b.dataset.k]) === b.dataset.v ? 'true' : 'false'); });
    document.getElementById('symRow').classList.toggle('off', st.mode === '1' || st.mode === '2');
    seedIn.value = st.seed; grid.className = 'lab-grid size-' + st.size;
  }
  function render() {
    sync(); var html = '';
    for (var i = 0; i < st.n; i++) {
      var c = build(st, i);
      html += '<figure class="lab-item"><div class="lab-card">' + IB.ticket(c.o) + '</div><figcaption>' +
        '<b>' + esc(c.spec.id + ' ' + c.spec.name) + '</b><span>' + esc(c.spec.type === '질병' ? '진단서' : c.spec.type) + ' · ' + esc(c.o.issuer) + '</span>' +
        '<span>' + esc(c.fin.name) + ' <i class="sw" style="background:' + c.fin.acc + '"></i><i class="sw" style="background:' + c.fin.ink + '"></i></span>' +
        c.notes.filter(Boolean).map(function (n) { return '<code>' + esc(n) + '</code>'; }).join('') +
        '<button type="button" class="lab-edge" data-i="' + i + '" aria-pressed="' + (c.o.edge ? 'true' : 'false') + '">테두리 · ' + esc(c.edgeName) + '</button>' +
      '</figcaption></figure>';
    }
    grid.innerHTML = html;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (b) { st[b.dataset.k] = b.dataset.k === 'n' ? +b.dataset.v : b.dataset.v; if (b.dataset.k === 'edge') st.flip = {}; render(); return; }
    var ed = e.target.closest('.lab-edge'); if (ed) { var i = +ed.dataset.i; st.flip[i] = !st.flip[i]; render(); return; }
    if (e.target.closest('#reroll')) { st.seed = Math.random().toString(36).slice(2, 8); st.flip = {}; render(); }
  });
  document.getElementById('seedForm').addEventListener('submit', function (e) { e.preventDefault(); st.seed = seedIn.value.trim() || 'ibang'; st.flip = {}; render(); });
  render();
})();
