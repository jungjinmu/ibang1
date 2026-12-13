/* 카드 디자인 실험실 (/lab/) — 해시 기반 랜덤 카드 그림 시험용. 서비스 화면에는 쓰지 않음.
   같은 시드 + 같은 설정이면 항상 같은 카드.
   1 기관 로고 추상화 · 2 문서별 그림 · 3 수학 모양(대칭 + 다항식 곡선이 테두리) · 4a 그림 위 + 수학 모양 배경 · 4b 수학 모양 위 + 그림 배경 */
(function () {
  'use strict';
  var SPEC = Object.keys(window.SPEC).map(function (k) { return window.SPEC[k]; }), F = TD.finishes;
  var AWARD = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
  var MAIN = F.slice(0, 50).map(function (f) { return f[0]; }), PAPER = F.slice(57).map(function (f) { return f[0]; });
  var NAMES = ['지우', '서연', '하린', '도윤', '민준', '수아', '예준', '하은'];
  /* 실험실 전용: 기관 이름을 하는 일이 바로 보이게 (로고는 원래 기관 것을 그대로 씀) */
  var ISSUER_NAMES = { '국립칭호수여원': '별명 수여원', '대화징계위원회': '채팅 경찰서', '채팅질병관리청': '채팅 병원', '국립채팅언어원': '맞춤법 검사소', 'ㅋㅋ학회': '웃음 연구소',
    '대화문화진흥원': '대화 잘하기 협회', '이모티콘표준원': '이모티콘 연구소', '답장속도측정소': '답장 속도 측정소', '읽씹피해자연대': '읽씹 피해자 모임', '선처요청본부': '늦은 답장 변명 심사소',
    '선톡진흥공사': '먼저 연락하기 협회', '새벽대화보존회': '새벽 수다 동호회', '채팅근로감독청': '채팅 출근부 관리소', '대화취향조사원': '관심사 조사소', '다정표창협회': '다정함 시상식',
    '관계기상청': '우리 사이 날씨 예보', '감정감정원': '감정 표현 심사소', '말빚청산사무소': '약속 지키기 관리소', '단톡민 청원게시판': '단톡방 민원 창구', '단톡금융감독원': '더치페이 관리소',
    '단톡방 인사처': '단톡방 인사팀', '쌍방인증원': '주고받기 인증소', '우정보증보험': '오래된 우정 보증소', '대화자산운용': '대화 저금통', '디지털기록관리청': '대화 기록 보관소' };
  var nameOf = function (iss) { return ISSUER_NAMES[iss] || iss; };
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
    return { name: name, bg: f[1], holo: f[2], ink: ink, acc: acc, tones: tones, paper: type === '질병', light: bgL > 0.78, L: bgL };
  }

  /* ---------- 카드 종이 색: 크림만이 아니라 여러 가지 (어두운 종이는 글자를 밝게) ---------- */
  var PAPERS = [['크림', '#FFFCEB'], ['크림', '#FFFCEB'], ['모래', '#F5EEE1'], ['안개', '#F1F1EC'], ['복숭아', '#FDECE4'], ['민트', '#E9F4EC'], ['라벤더', '#EDEBFA'], ['하늘', '#E7F0FA'], ['버터', '#FFF4CC'],
    ['먹', '#1E1E1E', 1], ['남색', '#16213B', 1], ['숲', '#1D3528', 1], ['자두', '#36202B', 1]];
  var LIGHT_INK = { '칭호': '#F5D08A', '표창장': '#DCC8F2', '인증서': '#AFC6FF', '고발서': '#FFA3AF', '질병': '#93E6D9' };
  function paperFor(r, type, finL) {
    var p = pick(r, PAPERS);
    /* 어두운 종이 + 어두운 마감은 안 보이므로 밝은 종이로. 밝은 + 밝은은 그대로 두고 윤곽선으로 (크림 위 크림도 좋아서) */
    if (finL != null && p[2] && finL < 0.4) p = pick(r, PAPERS.filter(function (q) { return !q[2]; }));
    return { name: p[0], bg: p[1], dark: !!p[2], ink: p[2] ? LIGHT_INK[type] : null };
  }

  /* ---------- 1. 기관 로고 ----------
     가운데: 로고 하나를 크게, 깔끔하게
     엠블럼: 로고를 가운데 둔 직사각형 문장(지폐 · 인장처럼) — 테두리, 기요셰 물결, 눈금 원, 원 둘레 기관명, 네 귀 로고.
     엠블럼 모양은 기관 이름 해시로 정해져서 같은 기관은 늘 같은 엠블럼 */
  function logoInner(issuer) { return IB.issuerLogo(issuer, 24).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''); }
  function logoG(inner, x, y, s, col, op) { return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + f1(s * 100) / 100 + ') translate(-12 -12)" fill="' + col + '" stroke="' + col + '" stroke-linecap="round" stroke-linejoin="round"' + (op != null ? ' opacity="' + op + '"' : '') + '>' + inner + '</g>'; }
  function logoArt(r, issuer, c, id, form) {
    var inner = logoInner(issuer), v = form && form !== 'auto' ? form : (r() < 0.5 ? 'center' : 'emblem');
    if (v === 'center') return { svg: logoG(inner, CX, CY, 7.2, c.ink), note: '가운데 하나' };
    var e = rngOf('emblem|' + issuer), ink = c.ink, acc = c.acc, out = '', tick = pick(e, [24, 32, 40, 48, 60]), wav = pick(e, [12, 16, 20]), fr = pick(e, ['double', 'dots', 'zig']);
    /* 기요셰 물결 바탕 */
    var amp = rr(e, 6, 14), ph = rr(e, 0, 6), fq = rr(e, 2, 4);
    for (var k = 0; k < wav; k++) { var y0 = 20 + k * (H - 40) / (wav - 1), d = 'M14 ' + f1(y0); for (var x = 14; x <= W - 14; x += 6) d += 'L' + x + ' ' + f1(y0 + Math.sin(x / W * Math.PI * 2 * fq + ph + k * 0.5) * amp); out += '<path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width=".6" opacity=".28"/>'; }
    /* 테두리 */
    out += '<rect x="8" y="8" width="' + (W - 16) + '" height="' + (H - 16) + '" rx="6" fill="none" stroke="' + ink + '" stroke-width="2"/>';
    if (fr === 'double') out += '<rect x="14" y="14" width="' + (W - 28) + '" height="' + (H - 28) + '" rx="3" fill="none" stroke="' + ink + '" stroke-width=".8"/>';
    else if (fr === 'dots') { for (var xx = 20; xx < W - 14; xx += 9) out += '<circle cx="' + xx + '" cy="14" r="1.3" fill="' + ink + '"/><circle cx="' + xx + '" cy="' + (H - 14) + '" r="1.3" fill="' + ink + '"/>'; for (var yy = 22; yy < H - 14; yy += 9) out += '<circle cx="14" cy="' + yy + '" r="1.3" fill="' + ink + '"/><circle cx="' + (W - 14) + '" cy="' + yy + '" r="1.3" fill="' + ink + '"/>'; }
    else { var zz = 'M14 14'; for (var zx = 14; zx <= W - 14; zx += 8) zz += 'L' + zx + ' ' + (zx / 8 % 2 ? 18 : 14); out += '<path d="' + zz + '" fill="none" stroke="' + ink + '" stroke-width=".9"/><path d="' + zz.replace(/ (1[48])/g, function (m0, n0) { return ' ' + (H - +n0); }) + '" fill="none" stroke="' + ink + '" stroke-width=".9"/>'; }
    /* 네 귀 로고 */
    [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]].forEach(function (q) { out += logoG(inner, q[0], q[1], 0.75, ink); });
    /* 가운데 눈금 원 + 둘레 기관명 + 로고 */
    var R = 98; out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + (R + 6) + '" fill="' + acc + '" opacity=".18"/><circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="none" stroke="' + ink + '" stroke-width="1.6"/><circle cx="' + CX + '" cy="' + CY + '" r="' + (R - 24) + '" fill="none" stroke="' + ink + '" stroke-width="1.2"/>';
    for (var t = 0; t < tick; t++) { var an = t / tick * Math.PI * 2, l = t % 4 ? 4 : 8; out += '<path d="M' + f1(CX + Math.cos(an) * (R - 2)) + ' ' + f1(CY + Math.sin(an) * (R - 2)) + 'L' + f1(CX + Math.cos(an) * (R - 2 - l)) + ' ' + f1(CY + Math.sin(an) * (R - 2 - l)) + '" stroke="' + ink + '" stroke-width="1"/>'; }
    var txt = (nameOf(issuer) + ' · 이방뭐야 · 2026 · ').repeat(2);
    out += '<defs><path id="' + id + 'ring" d="M' + CX + ' ' + (CY - (R - 15)) + 'a' + (R - 15) + ' ' + (R - 15) + ' 0 1 1 -.1 0"/></defs><text font-size="9.5" font-weight="800" fill="' + ink + '" font-family="Noto Sans KR,sans-serif"><textPath href="#' + id + 'ring" textLength="' + f1(2 * Math.PI * (R - 15) - 6) + '" lengthAdjust="spacing">' + txt + '</textPath></text>';
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + (R - 30) + '" fill="' + acc + '" opacity=".35"/>' + logoG(inner, CX, CY, 4.4, ink);
    return { svg: out, note: '엠블럼 (' + ({ double: '이중 테', dots: '점 테', zig: '톱니 테' })[fr] + ' · 눈금 ' + tick + ')' };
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
  /* ---------- 4a용 아주 단순한 그림: 한 가지 색, 실루엣 하나, 가운데 하나 ----------
     겹친 반복 · 강조색 · 세부 없이, 그 문서를 알아볼 만큼만 */
  var G1 = function (t, size, y) { return function (c) { return '<text x="50" y="' + (y || 50) + '" dominant-baseline="central" font-size="' + (size || 86) + '" font-weight="900" text-anchor="middle" font-family="Noto Sans KR,sans-serif" fill="' + c.i + '">' + t + '</text>'; }; };
  var P1 = function (d) { return function (c) { return '<path fill-rule="evenodd" fill="' + c.i + '" d="' + d + '"/>'; }; };
  var BUBBLE = 'M20 12H80Q94 12 94 26V60Q94 74 80 74H44L26 90V74H20Q6 74 6 60V26Q6 12 20 12Z';
  var S1 = {
    kkk: G1('ㅋ', 96), gradcap: G1('ㅋ', 96), hangul: G1('가', 88), redpen: G1('가', 88), q: G1('?', 100), ex: G1('!', 100), mixed: G1('?!', 76),
    initial: G1('ㅇㅋ', 58), onechar: G1('ㅇ', 96), sorry: G1('ㅈㅅ', 58), zzz: G1('Z', 100),
    bubbles: P1(BUBBLE), meme: P1(BUBBLE), stack: P1(BUBBLE), hello: P1(BUBBLE), sprout: P1(BUBBLE), check: P1(BUBBLE), unread: P1(BUBBLE),
    wave: function (c) { return '<path d="M4 50q12-24 24 0t24 0t24 0t24 0" fill="none" stroke="' + c.i + '" stroke-width="14" stroke-linecap="round"/>'; },
    gg: P1('M34 4H66Q76 4 76 14V86Q76 96 66 96H34Q24 96 24 86V14Q24 4 34 4Z M50 16a10 10 0 1 0 0.1 0Z M50 40a10 10 0 1 0 0.1 0Z M50 64a10 10 0 1 0 0.1 0Z'),
    scroll: P1('M22 6H66L82 22V94H22Z'), contract: P1('M22 6H66L82 22V94H22Z'), clipboard: P1('M22 6H66L82 22V94H22Z'),
    receipt: P1('M20 4H80V94L72 87L64 94L56 87L48 94L40 87L32 94L24 87L20 90Z'),
    bell: P1('M50 8C30 8 22 24 22 42V62L12 76H88L78 62V42C78 24 70 8 50 8Z M40 82H60A10 10 0 0 1 40 82Z'),
    emoji: P1('M50 6a44 44 0 1 0 0.1 0Z M28 56Q50 84 72 56Q50 70 28 56Z'), alien: P1('M50 4C24 4 12 26 12 46C12 70 34 96 50 96S88 70 88 46C88 26 76 4 50 4Z'),
    camera: P1('M14 26H32L38 16H62L68 26H86Q94 26 94 34V80Q94 88 86 88H14Q6 88 6 80V34Q6 26 14 26Z M50 38a18 18 0 1 0 0.1 0Z'),
    start: P1('M28 12Q28 4 36 8L86 44Q92 50 86 56L36 92Q28 96 28 88Z'), door: P1('M24 96V40A26 26 0 0 1 76 40V96Z'),
    button: P1('M50 20a44 30 0 1 0 0.1 0Z'), moon: P1('M60 6A44 44 0 1 0 94 74A36 36 0 1 1 60 6Z'), sunrise: P1('M6 74A44 44 0 0 1 94 74Z'),
    radio: P1('M50 6a44 44 0 1 0 0.1 0Z M50 38a12 12 0 1 0 0.1 0Z'), vinyl: P1('M50 6a44 44 0 1 0 0.1 0Z M50 38a12 12 0 1 0 0.1 0Z'),
    paw: P1('M50 50C30 50 22 66 26 78S42 92 50 88S70 90 74 78S70 50 50 50Z M22 30a9 12 0 1 0 0.1 0Z M40 12a9 12 0 1 0 0.1 0Z M60 12a9 12 0 1 0 0.1 0Z M78 30a9 12 0 1 0 0.1 0Z'),
    umbrella: P1('M6 52A44 42 0 0 1 94 52Q83 44 72 52Q61 44 50 52Q39 44 28 52Q17 44 6 52Z M46 52H54V82Q54 94 42 94T30 82H38Q38 86 42 86T46 82Z'),
    heart: P1('M50 90S6 62 6 32A22 22 0 0 1 50 24A22 22 0 0 1 94 32C94 62 50 90 50 90Z'), sun: P1('M50 10a40 40 0 1 0 0.1 0Z'),
    duo: function (c) { return '<circle cx="36" cy="50" r="30" fill="' + c.i + '"/><circle cx="64" cy="50" r="30" fill="' + c.i + '"/>'; },
    bolt: P1('M58 4L18 56H46L38 96L82 40H54Z'), mail: P1('M10 20H90Q96 20 96 26V76Q96 82 90 82H10Q4 82 4 76V26Q4 20 10 20Z M12 28L50 56L88 28Z'),
    stick: P1('M38 4H62Q68 4 68 10V90Q68 96 62 96H38Q32 96 32 90V10Q32 4 38 4Z'), medal: P1('M30 4H46L54 26H70L56 46A28 28 0 1 1 44 46L30 4Z'),
    network: function (c) { return [[50, 18], [18, 74], [82, 74]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="16" fill="' + c.i + '"/>'; }).join(''); },
    growth: P1('M50 6L90 50H64V94H36V50H10Z'), decline: P1('M50 94L90 50H64V6H36V50H10Z'),
    dots: function (c) { return [18, 50, 82].map(function (x) { return '<circle cx="' + x + '" cy="50" r="13" fill="' + c.i + '"/>'; }).join(''); },
    cheers: P1('M24 10H76L68 90H32Z'), crown: P1('M6 80L12 22L34 46L50 10L66 46L88 22L94 80Z'), coins: P1('M50 10a40 40 0 1 0 0.1 0Z M50 30a20 20 0 1 0 0.1 0Z'),
    scissors: function (c) { return '<path d="M16 16L84 84M84 16L16 84" stroke="' + c.i + '" stroke-width="18" stroke-linecap="round"/>'; },
    battery: P1('M10 28H82Q88 28 88 34V40H94V60H88V66Q88 72 82 72H10Q4 72 4 66V34Q4 28 10 28Z M14 38V62H34V38Z'),
    clock: P1('M50 6a44 44 0 1 0 0.1 0Z M46 20H54V48L70 58L66 65L46 53Z')
  };
  function simpleArt(r, spec, c) {
    var key = MOTIF[spec.id] || 'bubbles', g = (S1[key] || S1.bubbles)({ i: c.ink });
    return { svg: '<g transform="translate(' + CX + ' ' + CY + ') scale(2.3) translate(-50 -50)">' + g + '</g>', note: key + ' · 단순' };
  }
  function motifArt(r, spec, c) {
    var key = MOTIF[spec.id] || 'bubbles', g = M[key]({ i: c.ink, a: c.acc, s: c.soft }), v = r() < 0.6 ? 'hero' : pick(r, ['bleed', 'echo']), out;
    var P = function (x, y, s, rot, op) { return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot || 0) + ') scale(' + f1(s * 100) / 100 + ') translate(-50 -50)" opacity="' + (op == null ? 1 : op) + '">' + g + '</g>'; };
    if (v === 'hero') out = P(CX, CY, 2.6, rr(r, -5, 5));
    else if (v === 'bleed') out = P(pick(r, [110, 206]), rr(r, 125, 160), 3.6, rr(r, -14, 14));
    else out = P(CX + 92, CY - 70, 1.1, 12, 0.3) + P(CX - 104, CY + 76, 0.9, -10, 0.25) + P(CX, CY + 2, 2.35, -4);
    return { svg: out, note: key + ' · ' + ({ hero: '가운데', bleed: '크게 잘림', echo: '메아리' })[v] };
  }

  /* ---------- 3. 수학: 대칭을 고르고 다항식 곡선이 모양 창의 테두리가 됨 ----------
     선대칭: 가운데 세로축 기준 u=|x-가운데|/반폭, 윗변 y = p(u) → 좌우 대칭 (아치 · 지붕 · 물결 지붕)
     점대칭: 윗변 y = p(u)(u는 -1~1), 아랫변은 윗변을 가운데 기준 180° 돌린 것. 자르는 곡선은 홀수 다항식
     회전대칭: r(θ) = Rmin + (Rmax-Rmin)·정규화(p(cos nθ)) → n겹 꽃 · 톱니 · 별
     곡선은 값 범위를 정규화해서 항상 그림 칸(316×270) 안에 맞게 늘이고 줄임 */
  function polyN(r, d, odd, even) { var a = []; for (var k = 0; k <= d; k++) a.push((odd && k % 2 === 0) || (even && k % 2) ? 0 : rr(r, -1, 1)); if (d > 0 && Math.abs(a[d]) < 0.35 && !(odd && d % 2 === 0) && !(even && d % 2)) a[d] = a[d] < 0 ? -0.6 : 0.6; return a; }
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
  function mathShape(r, sym, deg, w, h) {
    var want = sym && sym !== 'auto' ? sym : pick(r, ['point', 'point', 'shard', 'manual', 'manual', 'manual']), res;
    if (want === 'manual') return manualShape(r, w, h);
    /* 목표에 맞는 게 나오면 바로 쓰고, 끝까지 안 나오면 목표에 가장 가까웠던 것을 씀 */
    var best = null, bestD = Infinity, bestF = 0;
    for (var tries = 0; tries < 10; tries++) {
      AREA = 0; res = mathShape1(r, want, deg, w, h); var f = AREA / ((w || W) * (h || H));
      var dist = want === 'shard' ? (f < 0.24 ? 0.24 - f : f > 0.48 ? f - 0.48 : 0) : Math.max(0, 0.4 - f);
      if (!(dist >= 0)) dist = 1;
      if (!best || dist < bestD) { best = res; bestD = dist; bestF = f; }
      if (!dist) break;
    }
    best.notes[0] += ' · 면적 ' + Math.round(bestF * 100) + '%';
    return best;
  }
  function mathShape1(r, sym, deg, w, h) {
    w = w || W; h = h || H; var cx = w / 2, cy = h / 2, N = 120, notes = [], path = '';
    var d = deg && deg !== 'auto' ? +deg : pick(r, [2, 2, 3, 4]);
    if (sym === 'shard') {
      var s3 = polyN(r, deg && deg !== 'auto' ? +deg : pick(r, [2, 2, 3])), sn = norm(function (u) { return pv(s3, u); }, -1, 1), ss = rr(r, 0.5, 0.75) * h, X3 = function (x) { return (x - cx) / cx; };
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
  /* ---------- 직접 디자인한 모양 (316×270) ----------
     꽃처럼 보이는 회전대칭과 어색한 선대칭 대신, 손으로 그린 기하 모양. 해시로는 좌우 반전 · (일부) 상하 반전만 */
  var RR = function (x, y, w2, h2, k) { return '<rect x="' + x + '" y="' + y + '" width="' + w2 + '" height="' + h2 + '" rx="' + k + '"/>'; };
  var PA = function (d) { return '<path fill-rule="evenodd" d="' + d + '"/>'; };
  var MANUAL = [
    { name: '아치', g: PA('M0 158A158 158 0 0 1 316 158V262Q316 270 308 270H8Q0 270 0 262Z') },
    { name: '다리', g: PA('M8 0H308Q316 0 316 8V126Q158 66 0 126V8Q0 0 8 0Z') + PA('M0 166Q158 106 316 166V262Q316 270 308 270H8Q0 270 0 262Z') },
    { name: '해와 수평선', g: '<circle cx="158" cy="98" r="94"/>' + RR(0, 212, 316, 58, 8) },
    { name: '쌍둥이 아치', g: PA('M0 75A75 75 0 0 1 150 75V270H0Z') + PA('M166 135A75 75 0 0 1 316 135V270H166Z') },
    { name: '반원과 블록', g: PA('M0 0A135 135 0 0 1 0 270Z') + PA('M226 0H308Q316 0 316 8V262Q316 270 308 270H166V60A60 60 0 0 1 226 0Z'), fy: true },
    { name: '계단', g: PA('M0 262V184H100V94H204V8Q204 0 212 0H308Q316 0 316 8V262Q316 270 308 270H8Q0 270 0 262Z'), fy: true },
    { name: '창문', g: PA('M0 158A158 158 0 0 1 151 0.2V164H0Z M165 0.2A158 158 0 0 1 316 158V164H165Z M0 178H151V270H0Z M165 178H316V270H165Z') },
    { name: '잎', g: PA('M14 256C14 106 108 14 302 14C302 164 208 256 14 256Z') },
    { name: '사분원과 점', g: PA('M0 20A250 250 0 0 1 250 270H0Z') + '<circle cx="262" cy="58" r="46"/>', fy: true },
    { name: '알약 둘', g: '<rect x="-10" y="40" width="250" height="92" rx="46" transform="rotate(-24 115 86)"/><rect x="76" y="146" width="250" height="92" rx="46" transform="rotate(-24 201 192)"/>' },
    { name: '문과 달', g: PA('M24 270V118A78 78 0 0 1 180 118V270Z') + '<circle cx="252" cy="76" r="46"/>' },
    { name: '물결 띠', g: [16, 108, 200].map(function (y) { return PA('M0 ' + (y + 20) + 'Q79 ' + (y - 14) + ' 158 ' + (y + 20) + 'T316 ' + (y + 20) + 'V' + (y + 70) + 'Q237 ' + (y + 104) + ' 158 ' + (y + 70) + 'T0 ' + (y + 70) + 'Z'); }).join(''), fy: true },
    { name: '언덕', g: PA('M0 270V150C56 52 148 52 198 146C226 98 286 82 316 118V262Q316 270 308 270H8Q0 270 0 262Z') },
    { name: '산과 해', g: PA('M0 270L116 74Q130 52 144 74L262 270Z') + '<circle cx="256" cy="70" r="42"/>' },
    { name: '고리', g: PA('M44 150a150 150 0 1 0 300 0a150 150 0 1 0 -300 0Z M124 150a70 70 0 1 0 140 0a70 70 0 1 0 -140 0Z') },
    { name: '바우하우스 칸', g: PA('M0 127A150 127 0 0 1 150 0V127Z') + RR(166, 0, 150, 127, 8) + RR(0, 143, 150, 127, 8) + PA('M166 270A75 75 0 0 1 316 270Z') }
  ];
  function manualShape(r, w, h) {
    var m = pick(r, MANUAL), mx = r() < 0.5, my = m.fy && r() < 0.35, tf = (mx ? 'translate(' + W + ' 0) scale(-1 1) ' : '') + (my ? 'translate(0 ' + H + ') scale(1 -1)' : '');
    return { inner: m.g, tf: tf.trim(), w: W, h: H, par: w && w !== W ? 'xMidYMid slice' : 'none', notes: ['직접 디자인 · ' + m.name + (mx ? ' · 좌우 반전' : '') + (my ? ' · 상하 반전' : '')], sym: 'manual' };
  }
  function shapeMaskCss(sh) {
    var inner = sh.inner || '<path fill-rule="evenodd" d="' + sh.path + '"/>', cover = sh.par && sh.par !== 'none';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (sh.w || W) + ' ' + (sh.h || H) + '" preserveAspectRatio="' + (sh.par || 'none') + '"><g fill="#000"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + inner + '</g></svg>';
    var u = "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + "')", pos = ' 50% 50%/' + (cover ? 'cover' : '100% 100%') + ' no-repeat;';
    return '-webkit-mask:' + u + pos + 'mask:' + u + pos;
  }
  var SHAPE = function (cls, sh, fill, light, grain) { var w = sh.w || W, h = sh.h || H;
    return '<div class="lab-shape ' + cls + '" style="background:' + fill + ';' + shapeMaskCss(sh) + '">' + (grain ? '<i class="tc-grain"></i>' : '') + '</div>' +
    (light ? '<svg class="lab-line" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="' + (sh.par || 'none') + '" aria-hidden="true"><g fill="none" stroke="' + (light === 'dark' ? 'rgba(255,255,255,.4)' : 'rgba(39,39,39,.28)') + '" stroke-width="1.2"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + (sh.inner || '<path d="' + sh.path + '"/>') + '</g></svg>' : ''); };

  /* ---------- 카드 하나 ---------- */
  var SVG = function (cls, inner) { return '<svg class="' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + inner + '</svg>'; };
  /* 카드 전체에 깔리는 인쇄용 문서 그림: 크게 걸치기 또는 반복 무늬 */
  function motifPrint(r, spec, col, hole) {
    var key = MOTIF[spec.id] || 'bubbles', g = M[key]({ i: col, a: hole, s: col + '66' }), CW2 = 360, CH2 = 540, out = '';
    var P = function (x, y, sc, rot) { return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot) + ') scale(' + f1(sc * 100) / 100 + ') translate(-50 -50)">' + g + '</g>'; };
    var v = pick(r, ['big', 'tile', 'tile']);
    if (v === 'big') out = P(rr(r, 60, 300), rr(r, 300, 470), rr(r, 3.6, 5), rr(r, -25, 25));
    else { var step = pick(r, [72, 90, 120]), rot = pick(r, [0, -12, 15]); for (var y = 0, row = 0; y < CH2 + step; y += step, row++) for (var x = row % 2 ? step / 2 : 0; x < CW2 + step; x += step) out += P(x, y, step / 100 * 0.5, rot); }
    return { svg: '<svg class="lab-p" viewBox="0 0 ' + CW2 + ' ' + CH2 + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + out + '</svg>', note: key + (v === 'big' ? ' 크게' : ' 반복') };
  }
  function build(st, i) {
    var r = rngOf(st.seed + '|' + i), pool = st.type === 'all' ? SPEC : SPEC.filter(function (s) { return s.type === st.type; });
    var spec = pick(r, pool), issuers = [].concat(spec.issuers || []), issuer = pick(r, issuers.length ? issuers : ['국립칭호수여원']);
    var fin = finishFor(r, spec.type), paper = paperFor(r, spec.type, fin.L), c = { ink: fin.ink, acc: fin.acc, soft: fin.ink + '59' };
    var look = { finish: fin.name, bg: fin.bg, holo: fin.holo, ink: fin.ink, paper: fin.paper, serial: 30000 + (fnv(st.seed + i) % 9999) };
    var fill = IB.finishFill(look), id = 'lb' + fnv(st.seed + i + st.mode).toString(36) + i;
    /* 테두리: 단순 / 티켓 풀 / 카드마다(해시 반반) + 카드별 뒤집기 */
    var edgeIx = 1 + (fnv(st.seed + '|' + i + '|edge') % 10), useTicket = st.edge === 'ticket' ? true : st.edge === 'simple' ? false : fnv(st.seed + '|' + i + '|edgeOn') % 2 === 0;
    if (st.flip[i]) useTicket = !useTicket;
    var art = '', print = '', notes = [], m = st.mode, a, artBg = fill, grain = '<i class="tc-grain"></i>' + (Math.abs(lum(paper.bg) - fin.L) < 0.12 ? '<i class="lab-frame' + (paper.dark ? ' on-dark' : '') + '"></i>' : '');
    var printCol = paper.dark ? '#FFFFFF' : (paper.ink || '#272727');
    if (m === '1') { a = logoArt(r, issuer, c, id, st.logo); art = SVG('lab-main', a.svg) + grain; notes.push('기관 로고 · ' + a.note); }
    else if (m === '2' || m === '4a') {
      /* 그림 칸: 마감 채움 위에 문서 그림 (이전과 같음) */
      a = m === '4a' ? simpleArt(r, spec, c) : motifArt(r, spec, c); art = SVG('lab-main', a.svg) + grain; notes.push('그림 칸: 문서 그림 · ' + a.note);
      if (m === '4a') {
        /* 카드 전체 인쇄: 수학 모양을 낮은 알파로, 기울이면 빛 닿는 곳만 색이 바뀌며 비침 */
        var ps = mathShape(r, st.sym, st.deg, 360, 540);
        print = SHAPE('lab-bg', ps, fill) + '<div class="lab-layer lab-refl lab-spot">' + SHAPE('', ps, fill) + '</div>';
        notes.push('카드 전체 인쇄: 수학 모양'); notes = notes.concat(ps.notes);
      }
    } else {
      /* 그림 칸: 수학 모양 (마감 채움 + 결) */
      var sh = mathShape(r, st.sym, st.deg); artBg = 'transparent';
      art = SHAPE('lab-main', sh, fill, Math.abs(lum(paper.bg) - fin.L) < 0.35 ? (paper.dark ? 'dark' : true) : false, true); notes.push('그림 칸: 수학 모양'); notes = notes.concat(sh.notes);
      if (m === '4b') { var mp = motifPrint(r, spec, printCol, paper.bg); print = '<div class="lab-layer lab-bg">' + mp.svg + '</div><div class="lab-layer lab-refl lab-spot">' + mp.svg + '</div>'; notes.push('카드 전체 인쇄: 문서 그림 ' + mp.note); }
    }
    notes.push('종이: ' + paper.name);
    var o = { type: spec.type, issuer: issuer, issuerName: nameOf(issuer), titleFirst: true, foot2: true, title: spec.name, name: pick(r, NAMES), rid: spec.id, look: look,
      art: art, artBg: artBg, print: print || null, paper: { bg: paper.bg, ink: paper.ink }, edge: useTicket ? edgeIx : 0 };
    return { o: o, spec: spec, fin: fin, notes: notes, edgeName: useTicket ? IB._edgeNames()[edgeIx - 1] : '단순' };
  }

  /* ---------- 화면 ---------- */
  function stateOf(Q) { return { seed: Q.get('seed') || 'ibang', mode: Q.get('mode') || '2', sym: Q.get('sym') || 'auto', edge: Q.get('edge') || 'mixed', type: Q.get('type') || 'all', n: +(Q.get('n') || 12), size: Q.get('size') || 's', deg: Q.get('deg') || 'auto', logo: Q.get('logo') || 'auto', flip: {} }; }
  var fixSym = function (o) { if (/^(line|radial)$/.test(o.sym)) o.sym = 'auto'; return o; };
  window.LAB = { build: build, state: function (q) { return fixSym(stateOf(q)); }, rng: rngOf, pick: pick, rr: rr };
  var Q = new URLSearchParams(location.search);
  if (!document.getElementById('grid')) return;
  var st = { seed: Q.get('seed') || 'ibang', mode: Q.get('mode') || '2', sym: Q.get('sym') || 'auto', edge: Q.get('edge') || 'mixed', type: Q.get('type') || 'all', n: +(Q.get('n') || 12), size: Q.get('size') || 's', deg: Q.get('deg') || 'auto', logo: Q.get('logo') || 'auto', flip: {} };
  fixSym(st);
  var grid = document.getElementById('grid'), seedIn = document.getElementById('seed');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function sync() {
    var q = new URLSearchParams({ seed: st.seed, mode: st.mode, logo: st.logo, sym: st.sym, deg: st.deg, edge: st.edge, type: st.type, n: st.n, size: st.size });
    history.replaceState(null, '', '?' + q);
    document.querySelectorAll('[data-k]').forEach(function (b) { b.setAttribute('aria-pressed', String(st[b.dataset.k]) === b.dataset.v ? 'true' : 'false'); });
    document.getElementById('symRow').classList.toggle('off', st.mode === '1' || st.mode === '2');
    document.getElementById('degRow').classList.toggle('off', st.mode === '1' || st.mode === '2');
    document.getElementById('logoRow').classList.toggle('off', st.mode !== '1');
    seedIn.value = st.seed; grid.className = 'lab-grid size-' + st.size;
    document.getElementById('packLink').href = 'pack.html?' + q;
  }
  function render() {
    sync(); var html = '';
    for (var i = 0; i < st.n; i++) {
      var c = build(st, i);
      html += '<figure class="lab-item"><div class="lab-card">' + IB.ticket(c.o) + '</div><figcaption>' +
        '<b>' + esc(c.spec.id + ' ' + c.spec.name) + '</b><span>' + esc(c.spec.type === '질병' ? '진단서' : c.spec.type) + ' · ' + esc(c.o.issuerName) + ' <s>' + esc(c.o.issuer) + '</s></span>' +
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
