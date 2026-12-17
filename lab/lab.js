/* 카드 디자인 실험실 (/lab/) — 해시 기반 랜덤 카드 그림 시험용. 서비스 화면에는 쓰지 않음.
   같은 시드 + 같은 설정이면 항상 같은 카드.
   인증서별 모양 · 수학 모양 · 문서 추상. 세 방식 모두 그림 뒤에 잘린 기관 로고를 깔음. */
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
  var W = 316, H = 270;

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
    var bgL = tones.length ? tones.reduce(function (s, t) { return s + lum(t); }, 0) / tones.length : 0.5;
    return { name: name, bg: f[1], holo: f[2], ink: f[3], paper: type === '질병', L: bgL };
  }

  /* ---------- 카드 종이 색: 크림만이 아니라 여러 가지 (어두운 종이는 글자를 밝게) ---------- */
  var PAPERS = [['크림', '#FFFCEB'], ['크림', '#FFFCEB'], ['모래', '#F5EEE1'], ['안개', '#F1F1EC'], ['복숭아', '#FDECE4'], ['민트', '#E9F4EC'], ['라벤더', '#EDEBFA'], ['하늘', '#E7F0FA'], ['버터', '#FFF4CC'],
    ['먹', '#1E1E1E', 1], ['남색', '#16213B', 1], ['숲', '#1D3528', 1], ['자두', '#36202B', 1]];
  var LIGHT_INK = { '칭호': '#F5D08A', '표창장': '#DCC8F2', '인증서': '#AFC6FF', '고발서': '#FFA3AF', '질병': '#93E6D9' };
  function paperFor(r, type, finL, night) {
    var p = pick(r, PAPERS);
    /* 새벽 · 밤 인증서는 어두운 종이 쪽으로 */
    if (night && finL >= 0.4 && r() < 0.7) p = pick(r, PAPERS.filter(function (q) { return q[2]; }));
    /* 어두운 종이 + 어두운 마감은 안 보이므로 밝은 종이로. 밝은 + 밝은은 그대로 두고 윤곽선으로 (크림 위 크림도 좋아서) */
    if (finL != null && p[2] && finL < 0.4) p = pick(r, PAPERS.filter(function (q) { return !q[2]; }));
    return { name: p[0], bg: p[1], dark: !!p[2], ink: p[2] ? LIGHT_INK[type] : null };
  }

  var MOTIF = { R001: 'hangul', R002: 'gg', R003: 'wave', R004: 'q', R005: 'ex', R006: 'mixed', R007: 'kkk', R008: 'kkk', R009: 'kkk', R010: 'bubbles', R011: 'scroll', R012: 'bell', R013: 'emoji', R014: 'camera', R015: 'camera', R016: 'camera', R017: 'unread', R018: 'unread', R019: 'sorry', R020: 'start', R021: 'door', R022: 'moon', R023: 'button', R024: 'sunrise', R025: 'clock', R026: 'radio', R027: 'paw', R028: 'umbrella', R029: 'heart', R030: 'sun', R031: 'contract', R032: 'clipboard', R033: 'ex', R034: 'receipt', R035: 'receipt', R036: 'duo', R037: 'duo', R038: 'hangul', R039: 'kkk', R040: 'kkk', R041: 'emoji', R042: 'bubbles', R043: 'bolt', R044: 'bolt', R045: 'bolt', R046: 'check', R047: 'start', R048: 'sorry', R049: 'sunrise', R050: 'moon', R051: 'clock', R052: 'clock', R053: 'heart', R054: 'sun', R055: 'emoji', R056: 'mail', R057: 'stick', R058: 'medal', R059: 'contract', R060: 'clipboard', R061: 'network', R062: 'clock', R063: 'duo', R064: 'clock', R065: 'growth', R066: 'hangul', R067: 'initial', R068: 'mixed', R069: 'gradcap', R070: 'kkk', R071: 'kkk', R072: 'kkk', R073: 'meme', R074: 'alien', R075: 'scroll', R077: 'sorry', R078: 'start', R079: 'moon', R080: 'clock', R081: 'moon', R082: 'cheers', R083: 'vinyl', R084: 'paw', R085: 'hello', R086: 'heart', R087: 'clipboard', R088: 'receipt', R089: 'receipt', R090: 'crown', R091: 'bubbles', R092: 'duo', R093: 'duo', R094: 'sprout', R095: 'coins', R096: 'bubbles', R097: 'growth', R098: 'redpen', R099: 'ex', R100: 'kkk', R101: 'stack', R102: 'zzz', R103: 'unread', R104: 'sorry', R105: 'scissors', R106: 'start', R107: 'moon', R108: 'battery', R109: 'heart', R110: 'clipboard', R111: 'duo', R112: 'decline', R113: 'initial', R114: 'onechar', R115: 'mixed', R116: 'q', R117: 'ex', R118: 'dots', R119: 'mixed', R120: 'kkk', R121: 'emoji' };
  /* ---------- 추상 기하 그림 (316×270) ----------
     아주 단순하게: 한 가지 색, 원 · 알약 · 사각 · 호 몇 개를 수학적으로(같은 크기 반복, 등간격, 등차, 대칭) 놓아
     의미만 슬쩍 보이게. 예) 쌍방 = 똑같은 알약 두 개 */
  var ab = {
    c: function (x, y, r, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    pill: function (x, y, len, th, rot, o) { return '<rect x="' + f1(x - len / 2) + '" y="' + f1(y - th / 2) + '" width="' + len + '" height="' + th + '" rx="' + th / 2 + '"' + (rot ? ' transform="rotate(' + rot + ' ' + x + ' ' + y + ')"' : '') + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    rect: function (x, y, w2, h2, rx, o, rot) { return '<rect x="' + x + '" y="' + y + '" width="' + w2 + '" height="' + h2 + '" rx="' + (rx || 0) + '"' + (rot ? ' transform="rotate(' + rot + ' ' + f1(x + w2 / 2) + ' ' + f1(y + h2 / 2) + ')"' : '') + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    p: function (d, o) { return '<path fill-rule="evenodd" d="' + d + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    s: function (d, w2, o) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w2 + '" stroke-linecap="round" stroke-linejoin="round"' + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    circ: function (x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z'; }
  };
  var T35 = '.35';
  /* 초승달: 큰 원(ax,ay,R)에서 작은 원(bx,by,r)을 뺀 모양 — 두 원의 교점을 구해 호 두 개로 */
  function crescent(ax, ay, R, bx, by, r) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy), a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R * R - a * a));
    var mx = ax + a * dx / d, my = ay + a * dy / d, x1 = mx + h * dy / d, y1 = my - h * dx / d, x2 = mx - h * dy / d, y2 = my + h * dx / d;
    return 'M' + f1(x1) + ' ' + f1(y1) + 'A' + R + ' ' + R + ' 0 1 0 ' + f1(x2) + ' ' + f1(y2) + 'A' + r + ' ' + r + ' 0 0 1 ' + f1(x1) + ' ' + f1(y1) + 'Z';
  }
  function grid(cols, rows, size, gap, skip, tone) { var w2 = cols * size + (cols - 1) * gap, h2 = rows * size + (rows - 1) * gap, x0 = (W - w2) / 2, y0 = (H - h2) / 2, o = ''; for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) { var k = j * cols + i; if (k === skip) continue; o += ab.rect(x0 + i * (size + gap), y0 + j * (size + gap), size, size, size * 0.18, k === tone ? T35 : 0); } return o; }
  function sectors(cx, cy, R, n, gap) { var o = ''; for (var k = 0; k < n; k++) { var a0 = k / n * 2 * Math.PI - Math.PI / 2, a1 = (k + 1) / n * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2, ox = Math.cos(am) * gap, oy = Math.sin(am) * gap; o += ab.p('M' + f1(cx + ox) + ' ' + f1(cy + oy) + 'L' + f1(cx + ox + Math.cos(a0) * R) + ' ' + f1(cy + oy + Math.sin(a0) * R) + 'A' + R + ' ' + R + ' 0 0 1 ' + f1(cx + ox + Math.cos(a1) * R) + ' ' + f1(cy + oy + Math.sin(a1) * R) + 'Z'); } return o; }
  function radial(cx, cy, n, r0, len, th) { var o = ''; for (var k = 0; k < n; k++) { var a = k / n * 360, rad = a * Math.PI / 180, d = r0 + len / 2; o += ab.pill(f1(cx + Math.cos(rad) * d), f1(cy + Math.sin(rad) * d), len, th, a); } return o; }
  var HEART = ab.rect(158 - 65, 160 - 65, 130, 130, 0, 0, 45) + ab.c(112, 114, 65) + ab.c(204, 114, 65);
  /* 인증서(문서 내용) 별 — 키는 MOTIF와 같음 */
  var ABS_DOC = {
    duo: ab.pill(118, 92, 230, 92, -24) + ab.pill(198, 178, 230, 92, -24),
    kkk: [60, 158, 256].map(function (x) { return ab.s('M' + (x - 38) + ' 118A38 38 0 0 0 ' + (x + 38) + ' 118', 26); }).join(''),
    gradcap: ab.rect(158 - 72, 104 - 72, 144, 144, 10, 0, 45) + ab.pill(158, 226, 230, 40),
    hangul: grid(4, 3, 56, 20),
    redpen: grid(4, 3, 56, 20, -1, 6),
    gg: [52, 135, 218].map(function (y) { return ab.c(158, y, 38); }).join(''),
    wave: [100, 182].map(function (y) { return ab.s('M10 ' + y + 'q37-46 74 0t74 0t74 0t74 0', 30); }).join(''),
    q: ab.s('M100 96A58 58 0 1 1 158 154V168', 34) + ab.c(158, 230, 22),
    ex: ab.pill(158, 100, 160, 54, 90) + ab.c(158, 230, 27),
    mixed: ab.s('M48 96A44 44 0 1 1 92 140V150', 26) + ab.c(92, 214, 18) + ab.pill(224, 104, 140, 44, 90) + ab.c(224, 216, 22),
    bubbles: ab.c(46, 214, 20) + ab.c(98, 170, 32) + ab.c(170, 118, 50) + ab.c(258, 70, 78, T35),
    meme: ab.rect(52, 36, 150, 150, 26, T35) + ab.rect(114, 84, 150, 150, 26),
    stack: [34, 82, 130, 178, 226].map(function (y) { return ab.pill(158, y, 280, 34); }).join(''),
    clipboard: [62, 135, 208].map(function (y) { return ab.c(58, y, 22) + ab.pill(186, y, 190, 40); }).join(''),
    scroll: [30, 66, 102, 138, 174, 210].map(function (y, k) { return ab.pill(k === 5 ? 110 : 158, y + 14, k === 5 ? 184 : 280, 22); }).join(''),
    bell: [86, 156, 226].map(function (r) { return ab.s('M14 ' + (256 - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (14 + r) + ' 256', 28); }).join('') + ab.c(14, 256, 30),
    emoji: ab.p(ab.circ(158, 135, 118) + 'M96 150A62 62 0 0 0 220 150A62 34 0 0 1 96 150Z'),
    camera: ab.p('M64 30H252Q286 30 286 64V206Q286 240 252 240H64Q30 240 30 206V64Q30 30 64 30Z' + ab.circ(158, 135, 74)) + ab.c(158, 135, 32),
    unread: ab.s('M86 70H200Q230 70 230 100V214Q230 244 200 244H86Q56 244 56 214V100Q56 70 86 70Z', 26) + ab.c(240, 58, 36),
    check: ab.s('M64 140L130 204L254 72', 50),
    sorry: ab.p('M30 200A90 90 0 0 1 210 200Z') + ab.p('M156 130A90 90 0 0 1 336 130Z', T35),
    start: ab.p('M72 26Q72 10 86 18L264 122Q276 135 264 148L86 252Q72 260 72 244Z'),
    door: ab.p('M96 270V116A62 62 0 0 1 220 116V270Z'),
    button: ab.s(ab.circ(158, 135, 104), 24) + ab.c(158, 135, 58),
    moon: ab.p(crescent(146, 135, 118, 210, 96, 100)),
    sunrise: ab.p('M38 196A120 120 0 0 1 278 196Z') + ab.pill(158, 236, 316, 30),
    clock: ab.p(ab.circ(158, 135, 118) + 'M150 46H166V142H150Z M152 128L230 172L222 186L144 142Z'),
    radio: ab.p(ab.circ(158, 135, 124) + ab.circ(158, 135, 94) + ab.circ(158, 135, 64) + ab.circ(158, 135, 34)),
    vinyl: ab.p(ab.circ(158, 135, 124) + ab.circ(158, 135, 94) + ab.circ(158, 135, 64) + ab.circ(158, 135, 34)),
    paw: ab.c(158, 178, 72) + [[62, 96], [112, 46], [204, 46], [254, 96]].map(function (q) { return ab.c(q[0], q[1], 28); }).join(''),
    umbrella: ab.p('M28 150A130 130 0 0 1 288 150Z') + ab.pill(158, 206, 118, 22, 90),
    heart: HEART,
    sun: ab.c(158, 135, 66) + radial(158, 135, 12, 86, 34, 16),
    contract: ab.s(ab.circ(116, 135, 72), 28) + ab.s(ab.circ(200, 135, 72), 28),
    receipt: sectors(158, 135, 118, 4, 8),
    bolt: ab.p('M188 8L74 152H150L122 262L246 104H168Z'),
    mail: ab.p('M44 50H272Q292 50 292 70V200Q292 220 272 220H44Q24 220 24 200V70Q24 50 44 50Z M44 66L158 150L272 66Z'),
    stick: ab.c(158, 86, 92, T35) + ab.c(158, 86, 42) + ab.pill(158, 200, 150, 52, 90),
    medal: ab.pill(118, 60, 140, 40, 62) + ab.pill(198, 60, 140, 40, -62) + ab.c(158, 176, 76),
    network: [[158, 40], [254, 110], [218, 226], [98, 226], [62, 110]].map(function (q) { return ab.s('M158 140L' + q[0] + ' ' + q[1], 10) + ab.c(q[0], q[1], 26); }).join('') + ab.c(158, 140, 34),
    growth: [60, 105, 150, 195].map(function (h2, k) { return ab.rect(34 + k * 68, 250 - h2, 50, h2, 10); }).join(''),
    decline: [195, 150, 105, 60].map(function (h2, k) { return ab.rect(34 + k * 68, 250 - h2, 50, h2, 10); }).join(''),
    initial: ab.s(ab.circ(94, 135, 64), 30) + ab.s('M188 74H262V206', 30),
    onechar: ab.c(158, 135, 44),
    dots: [62, 158, 254].map(function (x) { return ab.c(x, 135, 36); }).join(''),
    alien: ab.p('M158 14C88 14 56 70 56 120C56 190 120 256 158 256S260 190 260 120C260 70 228 14 158 14Z M84 116Q110 92 138 136Q106 150 84 116Z M232 116Q206 92 178 136Q210 150 232 116Z'),
    cheers: ab.p('M44 40H134L120 238H58Z', 0) .replace('<path', '<path transform="rotate(-10 89 139)"') + ab.p('M182 40H272L258 238H196Z').replace('<path', '<path transform="rotate(10 227 139)"'),
    crown: [70, 158, 246].map(function (x) { return ab.p('M' + (x - 54) + ' 196L' + x + ' 60L' + (x + 54) + ' 196Z'); }).join('') + ab.rect(16, 204, 284, 40, 12),
    sprout: ab.c(158, 206, 46) + ab.p('M158 160C158 92 214 50 276 50C276 116 222 160 158 160Z') + ab.p('M158 160C158 112 120 84 60 84C60 132 102 160 158 160Z', T35),
    coins: [212, 164, 116, 68].map(function (y) { return '<ellipse cx="158" cy="' + y + '" rx="118" ry="30"/>'; }).join(''),
    zzz: [[110, 214, 180], [166, 146, 140], [210, 80, 100]].map(function (q) { return ab.pill(q[0], q[1], q[2], 30); }).join(''),
    scissors: ab.p('M24 104Q24 86 42 86H150L128 184H42Q24 184 24 166Z') + ab.p('M168 86H274Q292 86 292 104V166Q292 184 274 184H146Z'),
    battery: ab.s('M44 66H246Q262 66 262 82V188Q262 204 246 204H44Q28 204 28 188V82Q28 66 44 66Z', 22) + ab.rect(276, 108, 20, 54, 6) + ab.rect(52, 90, 46, 90, 8),
    hello: ab.c(70, 190, 34) + ab.c(232, 96, 64) + ab.s('M100 168Q150 140 172 118', 16, T35)
  };
  var ABS_SVG = function (g, ink) { return '<g fill="' + ink + '" color="' + ink + '">' + g + '</g>'; };
  function docAbstract(spec, ink) { var key = MOTIF[spec.id] || 'bubbles'; return { svg: ABS_SVG(ABS_DOC[key] || ABS_DOC.bubbles, ink), note: '추상 · ' + key }; }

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
  var SHAPE = function (sh, fill, light) { var w = sh.w || W, h = sh.h || H;
    return '<div class="lab-shape" style="background:' + fill + ';' + shapeMaskCss(sh) + '"><i class="tc-grain"></i></div>' +
    (light ? '<svg class="lab-line" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="' + (sh.par || 'none') + '" aria-hidden="true"><g fill="none" stroke="' + (light === 'dark' ? 'rgba(255,255,255,.4)' : 'rgba(39,39,39,.28)') + '" stroke-width="1.2"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + (sh.inner || '<path d="' + sh.path + '"/>') + '</g></svg>' : ''); };

  /* ---------- 5. 인증서별 모양: 8가지 묶음 ----------
     인증서마다 묶음 하나(+ 변형)를 정해 두고, 시드로 비율 · 간격 · 모서리 · 방향만 바꿈.
     그림은 늘 한 덩어리(마감 채움), 모서리는 볼록한 곳만 골라서 둥글게 */
  var FAM_INFO = {
    stairs: ['계단', '쌓임 · 성장 · 연속'], twins: ['쌍둥이', '둘 · 쌍방 · 우정'], sky: ['달과 문', '시간대 · 새벽 · 따뜻함'], ribbon: ['리본', '감정 · 물결 · 롤러코스터'],
    kk: ['ㅋ 블록', '웃음 · 초성'], bubbles: ['말풍선', '말 많음 · 부호 · 이모티콘'], dial: ['시계', '답장 속도 · 기다림'], tiles: ['타일', '규칙 · 정산 · 정리']
  };
  var FAM_ORDER = ['stairs', 'twins', 'sky', 'ribbon', 'kk', 'bubbles', 'dial', 'tiles'];
  var FAM_OF = {
    R001: 'tiles', R002: 'kk:g', R003: 'ribbon', R004: 'bubbles:ask', R005: 'bubbles:bang', R006: 'ribbon:coaster', R007: 'kk', R008: 'kk', R009: 'kk', R010: 'bubbles:mono',
    R011: 'bubbles:long', R012: 'bubbles:spam', R013: 'bubbles', R014: 'tiles', R015: 'tiles', R016: 'stairs', R017: 'dial:slow', R018: 'dial:slow', R019: 'dial:slow', R020: 'dial:fast',
    R021: 'sky:night', R022: 'sky:night', R023: 'dial:slow', R024: 'sky:day', R025: 'sky:day', R026: 'sky:night', R027: 'tiles', R028: 'tiles', R029: 'sky:day', R030: 'sky:day',
    R031: 'tiles', R032: 'tiles', R033: 'tiles', R034: 'tiles', R035: 'tiles', R036: 'twins', R037: 'twins:equal', R038: 'tiles', R039: 'kk', R040: 'kk',
    R041: 'bubbles', R042: 'bubbles:spam', R043: 'dial:fast', R044: 'dial:fast', R045: 'dial:fast', R046: 'dial:fast', R047: 'stairs', R048: 'dial:slow', R049: 'sky:night', R050: 'sky:night',
    R051: 'sky:day', R052: 'tiles', R053: 'sky:day', R054: 'ribbon', R055: 'ribbon', R056: 'bubbles', R057: 'bubbles:bang', R058: 'tiles', R059: 'tiles', R060: 'tiles',
    R061: 'twins:three', R062: 'stairs', R063: 'twins', R064: 'stairs', R065: 'stairs', R066: 'tiles', R067: 'kk:g', R068: 'ribbon', R069: 'kk:two', R070: 'kk',
    R071: 'kk:two', R072: 'kk:two', R073: 'tiles', R074: 'tiles', R075: 'bubbles:long', R077: 'dial:slow', R078: 'dial:fast', R079: 'sky:night', R080: 'sky:night', R081: 'sky:night',
    R082: 'twins', R083: 'ribbon', R084: 'tiles', R085: 'bubbles', R086: 'ribbon', R087: 'dial:slow', R088: 'tiles', R089: 'tiles', R090: 'stairs', R091: 'bubbles',
    R092: 'twins:equal', R093: 'twins:equal', R094: 'bubbles', R095: 'stairs', R096: 'stairs', R097: 'stairs', R098: 'tiles', R099: 'bubbles:bang', R100: 'kk:two', R101: 'bubbles:spam',
    R102: 'dial:slow', R103: 'dial:slow', R104: 'dial:slow', R105: 'dial:slow', R106: 'dial:slow', R107: 'sky:night', R108: 'stairs:down', R109: 'sky:day', R110: 'tiles', R111: 'twins:unequal',
    R112: 'stairs:down', R113: 'kk:g', R114: 'bubbles:dots', R115: 'ribbon', R116: 'bubbles:ask', R117: 'bubbles:bang', R118: 'bubbles:dots', R119: 'ribbon:coaster', R120: 'kk', R121: 'bubbles'
  };
  var famOf = function (id) { var v = (FAM_OF[id] || 'tiles').split(':'); return { fam: v[0], v: v[1] || '' }; };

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
  /* 모서리 무늬: 몇 개만 둥글게 (그림 5처럼 한두 곳) */
  var CORNERS = [[1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 0]];
  var cornerR = function (r, k) { var c = pick(r, CORNERS); return c.map(function (x) { return x * k; }); };
  /* 점 집합에 변환: 좌우 반전 · 180° 회전 */
  var xf = function (P, mx, rot) { return P.map(function (p) { var x = p[0], y = p[1]; if (rot) { x = W - x; y = H - y; } if (mx) x = W - x; return [x, y]; }); };

  var GEN = {
    /* 1. 계단 — 기둥 n개, 높이는 등차. 붙은 계단 또는 띄운 막대. 하락(down)은 반대 방향 */
    stairs: function (r, v) {
      var n = pick(r, [2, 3, 3, 4]), m = pick(r, [0, 0, 16, 24]), b = rr(r, 0.24, 0.44), k = rr(r, 10, 24), sep = v === 'bars' || r() < 0.25, g = sep ? rr(r, 8, 14) : 0;
      var cw = (W - 2 * m - g * (n - 1)) / n, Hh = H - 2 * m, hs = [], i, out = '', rot = v !== 'bars' && r() < 0.5, mx = v === 'down';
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
    /* 5. ㅋ 블록 — 글자를 그대로 쓰지 않고 획을 떼어 놓은 막대 셋(윗줄 · 가운데 · 세로). ㄱㄱ은 윗줄+세로 둘 */
    kk: function (r, v) {
      var k = v === 'two' || v === 'g' ? 2 : 1, m = rr(r, 10, 24), gg = rr(r, 14, 24), gw = (W - 2 * m - gg * (k - 1)) / k, gh = H - 2 * m, out = '', st2 = pick(r, ['a', 'a', 'b']);
      var t = gh * rr(r, 0.26, 0.32) * (k > 1 ? 0.9 : 1), g = t * rr(r, 0.32, 0.48), rk = t * rr(r, 0.28, 0.5), midW = gw * rr(r, 0.5, 0.62), pillV = r() < 0.25;
      for (var j = 0; j < k; j++) {
        var x = m + j * (gw + gg), y = m, vx = x + midW + g, vw = gw - midW - g, R1 = cornerR(r, rk);
        out += PP(rectP(x, y, gw, t, R1));
        if (v === 'g') { var vt = y + t + g; vw = t * rr(r, 1, 1.25); vx = x + gw - vw; out += PP(pillV ? 'M' + pt(vx, vt) + 'H' + f1(vx + vw) + 'V' + f1(y + gh - vw / 2) + 'A' + f1(vw / 2) + ' ' + f1(vw / 2) + ' 0 0 1 ' + pt(vx, y + gh - vw / 2) + 'Z' : rectP(vx, vt, vw, gh - t - g, [0, 0, rk, rk])); continue; }
        var my = st2 === 'a' ? y + t + g : y + (gh - t) * rr(r, 0.45, 0.55), vy = st2 === 'a' ? my : y + t + g;
        out += PP(rectP(x, my, midW, t, [r() < 0.5 ? rk : 0, 0, 0, rk]));
        out += PP(pillV ? 'M' + pt(vx, vy) + 'H' + f1(vx + vw) + 'V' + f1(y + gh - vw / 2) + 'A' + f1(vw / 2) + ' ' + f1(vw / 2) + ' 0 0 1 ' + pt(vx, y + gh - vw / 2) + 'Z' : rectP(vx, vy, vw, y + gh - vy, [0, 0, rk, rk]));
      }
      return { inner: out, note: (v === 'g' ? 'ㄱㄱ 획 둘' : k + '글자 · 획 셋' + (st2 === 'a' ? '' : ' · 세로 길게')) + ' · 두께 ' + Math.round(t / H * 100) + '%' + (pillV ? ' · 세로 알약' : '') };
    },
    /* 6. 말풍선 — 둥근 막대 여러 줄(꼬리 모서리만 각짐). 혼잣말 · 도배 · 장문 · 말줄임(…) · 느낌표 · 물음표 */
    bubbles: function (r, v) {
      var m = rr(r, 12, 26), g = rr(r, 10, 16), iw = W - 2 * m, out = '', note, i;
      var bub = function (x, y, w, h, left, hole) { var k = h * rr(r, 0.32, 0.5), R = left ? [k, k, k, h * 0.08] : [k, k, h * 0.08, k]; return PP(rectP(x, y, w, h, R) + (hole || '')); };
      if (v === 'dots' || v === 'bang' || v === 'ask') {
        var bh = rr(r, 0.7, 0.84) * (H - 2 * m), bw = rr(r, 0.82, 1) * iw, bx = m + (iw - bw) * (r() < 0.5 ? 0 : 1), by = m + (H - 2 * m - bh) * rr(r, 0, 1), cx = bx + bw / 2, cy = by + bh / 2, hole;
        if (v === 'dots') { var dr = Math.min(bh * 0.13, bw * 0.07), sp = dr * rr(r, 2.8, 3.4); hole = [-1, 0, 1].map(function (q) { return circP(cx + q * sp, cy, dr); }).join(''); note = '말줄임 풍선(점 셋)'; }
        else if (v === 'bang') { var pw = bh * 0.15, ph = bh * 0.42, pd = pw * 0.62; hole = rectP(cx - pw / 2, cy - bh * 0.32, pw, ph, [pw / 2, pw / 2, pw / 2, pw / 2]) + circP(cx, cy + bh * 0.25, pd); note = '느낌표 풍선'; }
        else { var qr = bh * 0.2, qt = bh * 0.1, ri = qr - qt, c0 = cy - bh * 0.12; hole = 'M' + pt(cx - qr, c0) + 'A' + f1(qr) + ' ' + f1(qr) + ' 0 1 1 ' + pt(cx, c0 + qr) + 'L' + pt(cx, c0 + ri) + 'A' + f1(ri) + ' ' + f1(ri) + ' 0 1 0 ' + pt(cx - ri, c0) + 'Z' + rectP(cx - qt, c0 + ri, qt, qr - ri + bh * 0.08) + circP(cx - qt / 2, c0 + qr + bh * 0.08 + bh * 0.05 + qt * 0.65, qt * 0.65); note = '물음표 풍선'; }
        out = bub(bx, by, bw, bh, bx < W / 2 - bw / 2 + 1, hole);
        if (r() < 0.5) { var sh2 = H - 2 * m - bh - g; if (sh2 > 24) { var sw2 = iw * rr(r, 0.3, 0.45), ty = by < m + 2 ? by + bh + g : m; out += bub(bx < W / 2 - bw / 2 + 1 ? W - m - sw2 : m, ty, sw2, sh2, false); } }
        return { inner: out, note: note };
      }
      var n = v === 'spam' ? pick(r, [5, 6]) : v === 'long' ? 2 : pick(r, [3, 4, 4, 5]), h = (H - 2 * m - g * (n - 1)) / n, same = rr(r, 0.5, 0.78), lens = [];
      if (v === 'long') { var big = rr(r, 0.64, 0.74) * (H - 2 * m - g), first = r() < 0.5, h1 = first ? big : H - 2 * m - g - big, h2 = H - 2 * m - g - h1, L = r() < 0.5;
        out = bub(m + (L ? 0 : iw * (first ? 0.06 : 0.55)), m, iw * (first ? 0.94 : 0.45), h1, L) + bub(m + (L ? 0 : iw * (first ? 0.55 : 0.06)), m + h1 + g, iw * (first ? 0.45 : 0.94), h2, L);
        return { inner: out, note: '장문 풍선 + 짧은 풍선' };
      }
      for (i = 0; i < n; i++) lens.push(v === 'spam' ? same : v === 'mono' ? rr(r, 0.86, 1) - i * rr(r, 0.06, 0.12) : rr(r, 0.42, 0.9));
      var alt = v === 'mono' || v === 'spam' ? 0 : 1, start = r() < 0.5;
      for (i = 0; i < n; i++) { var left = alt ? (i % 2 === 0) === start : start, w = iw * lens[i]; out += bub(left ? m : W - m - w, m + i * (h + g), w, h, left); }
      return { inner: out, note: n + '줄 ' + (v === 'spam' ? '같은 풍선 반복' : v === 'mono' ? '한쪽 혼잣말' : '주고받기') };
    },
    /* 7. 시계 — 원에서 부채꼴을 뺌. 빠름(fast)은 조금, 느림(slow)은 많이. 두꺼운 고리 · 모서리 사분원도 */
    dial: function (r, v) {
      var kind = pick(r, ['pie', 'pie', 'ring', v === 'slow' ? 'quarter' : 'pie']), cut = v === 'slow' ? rr(r, 130, 240) : rr(r, kind === 'ring' ? 60 : 24, kind === 'ring' ? 90 : 70), a0 = -90 + Math.round(rr(r, -2, 4)) * 30, out, note;
      var arcPt = function (cx, cy, R, deg) { var a = deg * Math.PI / 180; return pt(cx + R * Math.cos(a), cy + R * Math.sin(a)); };
      if (kind === 'quarter') {
        var R = rr(r, 0.86, 0.98) * H, dr2 = rr(r, 0.12, 0.17) * H, c = pick(r, [[0, H], [W, H], [0, 0], [W, 0]]), sx = c[0] ? -1 : 1, sy = c[1] ? -1 : 1;
        out = PP('M' + pt(c[0], c[1]) + 'L' + pt(c[0] + sx * R, c[1]) + 'A' + f1(R) + ' ' + f1(R) + ' 0 0 ' + (sx * sy > 0 ? 1 : 0) + ' ' + pt(c[0], c[1] + sy * R) + 'Z') + PP(circP(W - c[0] - sx * (dr2 + 16), H - c[1] - sy * (dr2 + 16), dr2));
        return { inner: out, note: '모서리 사분원 + 점' };
      }
      var R2 = rr(r, 0.44, 0.5) * H, cx = W / 2 + rr(r, -40, 40), cy = H / 2, big = r() < 0.3;
      if (big) { R2 = rr(r, 0.56, 0.66) * H; cx = r() < 0.5 ? R2 * rr(r, 0.7, 0.9) : W - R2 * rr(r, 0.7, 0.9); cy = H / 2 + rr(r, -20, 20); }
      var a1 = a0 + cut, keep = 360 - cut;
      if (kind === 'ring') { var ri = R2 * rr(r, 0.42, 0.58), mid = (R2 + ri) / 2, tw = (R2 - ri) / 2;
        out = PP('M' + arcPt(cx, cy, R2, a1) + 'A' + f1(R2) + ' ' + f1(R2) + ' 0 ' + (keep > 180 ? 1 : 0) + ' 1 ' + arcPt(cx, cy, R2, a0) + 'A' + f1(tw) + ' ' + f1(tw) + ' 0 0 1 ' + arcPt(cx, cy, ri, a0) + 'A' + f1(ri) + ' ' + f1(ri) + ' 0 ' + (keep > 180 ? 1 : 0) + ' 0 ' + arcPt(cx, cy, ri, a1) + 'A' + f1(tw) + ' ' + f1(tw) + ' 0 0 1 ' + arcPt(cx, cy, R2, a1) + 'Z') + (r() < 0.6 ? PP(circP(cx, cy, ri * rr(r, 0.3, 0.45))) : '');
        note = '고리 · 빈 곳 ' + Math.round(cut) + '°'; void mid;
      } else { out = PP('M' + pt(cx, cy) + 'L' + arcPt(cx, cy, R2, a1) + 'A' + f1(R2) + ' ' + f1(R2) + ' 0 ' + (keep > 180 ? 1 : 0) + ' 1 ' + arcPt(cx, cy, R2, a0) + 'Z'); note = '부채꼴 뺀 원 · ' + Math.round(cut) + '°'; }
      return { inner: out, note: note + (big ? ' · 크게 잘림' : '') };
    },
    /* 8. 타일 — 2×2 또는 3×2 칸, 칸마다 사분원 · 반원 · 원 · 둥근 사각 중 두 가지. 가운데 기준 점대칭(180° 돌린 짝) */
    tiles: function (r) {
      var cr2 = pick(r, [[2, 2], [2, 2], [3, 2]]), C = cr2[0], R = cr2[1], m = pick(r, [0, 0, 12]), g = rr(r, 8, 14), tw = (W - 2 * m - g * (C - 1)) / C, th = (H - 2 * m - g * (R - 1)) / R;
      var kinds = ['q', 'q', 'half', 'sq', 'circ'], ka = pick(r, kinds), kb = pick(r, kinds.filter(function (q) { return q !== ka; })), out = '', used = [];
      var tile = function (x, y, kind, o) {
        if (kind === 'q') { var cx = x + (o % 2 ? tw : 0), cy = y + (o > 1 ? th : 0), sx = o % 2 ? -1 : 1, sy = o > 1 ? -1 : 1; return 'M' + pt(cx, cy) + 'L' + pt(cx + sx * tw, cy) + 'A' + f1(tw) + ' ' + f1(th) + ' 0 0 ' + (sx * sy > 0 ? 1 : 0) + ' ' + pt(cx, cy + sy * th) + 'Z'; }
        if (kind === 'half') { var hz = o % 2; return hz ? 'M' + pt(x, y + (o > 1 ? 0 : th)) + 'A' + f1(tw / 2) + ' ' + f1(th) + ' 0 0 ' + (o > 1 ? 0 : 1) + ' ' + pt(x + tw, y + (o > 1 ? 0 : th)) + 'Z' : 'M' + pt(x + (o > 1 ? tw : 0), y) + 'A' + f1(tw) + ' ' + f1(th / 2) + ' 0 0 ' + (o > 1 ? 0 : 1) + ' ' + pt(x + (o > 1 ? tw : 0), y + th) + 'Z'; }
        if (kind === 'circ') return circP(x + tw / 2, y + th / 2, Math.min(tw, th) / 2);
        var k = Math.min(tw, th) * 0.18; return rectP(x, y, tw, th, [k, k, k, k]);
      };
      for (var j = 0; j < R; j++) for (var i = 0; i < C; i++) {
        var ix = j * C + i, tw2 = (R - 1 - j) * C + (C - 1 - i); if (used[ix]) continue;
        var kind = r() < 0.5 ? ka : kb, o = Math.floor(r() * 4); used[ix] = used[tw2] = 1;
        var x = m + i * (tw + g), y = m + j * (th + g), x2 = m + (C - 1 - i) * (tw + g), y2 = m + (R - 1 - j) * (th + g);
        out += PP(tile(x, y, kind, o)); if (tw2 !== ix) out += PP(tile(x2, y2, kind, kind === 'half' ? (o + 2) % 4 : 3 - o));
      }
      return { inner: out, note: C + '×' + R + ' 타일 · ' + { q: '사분원', half: '반원', sq: '둥근 사각', circ: '원' }[ka] + ' + ' + { q: '사분원', half: '반원', sq: '둥근 사각', circ: '원' }[kb] + ' · 점대칭' };
    }
  };
  function famShape(r, id, force) {
    var f = famOf(id), fam = force && GEN[force] ? force : f.fam, v = force && force !== f.fam ? '' : f.v, g = GEN[fam](r, v);
    return { inner: g.inner, tf: g.tf || '', w: W, h: H, par: 'xMidYMid slice', fam: fam, v: v, sym: 'fam', notes: [FAM_INFO[fam][0] + (v ? ' · ' + v : '') + ' — ' + g.note] };
  }
  /* 작은 아이콘(선택 목록용): 묶음마다 고정 시드로 한 번 */
  var ICON_ID = { stairs: 'R095', twins: 'R092', sky: 'R079', ribbon: 'R006', kk: 'R007', bubbles: 'R010', dial: 'R043', tiles: 'R034' }, ICONS = {};
  function famIcon(fam) { if (!ICONS[fam]) { var s = famShape(rngOf('icon|' + fam), ICON_ID[fam], fam); ICONS[fam] = '<svg class="lab-ico" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><g fill="currentColor"' + (s.tf ? ' transform="' + s.tf + '"' : '') + '>' + s.inner + '</g></svg>'; } return ICONS[fam]; }

  /* ---------- 카드 하나 ---------- */
  var SVG = function (cls, inner) { return '<svg class="' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + inner + '</svg>'; };
  /* 카드에 쓸 인증서: 하나를 골랐으면 그것만, 아니면 종류 · 모양 묶음으로 거른 것 중에서 */
  function poolOf(st) {
    const available=SPEC;
    const one=available.find(s=>s.id===st.cert);
    if(one)return [one];
    const items=available.filter(s=>st.type==='all'||s.type===st.type);
    return items.length?items:available.slice();
  }
  function normalizeMode(st) {
    if(st.mode==='5'){
      st.fam='';
    }else if(!['point','mirror','sharp','soft','asym','geometry'].includes(st.fam)){
      st.fam='';
    }
    return st;
  }
  function legacyArtwork(random,id,rule,colors){
    const shape=rule==='bars'
      ? {inner:GEN.stairs(random,'bars').inner,par:'xMidYMid slice'}
      : famShape(random,id);
    const fill='radial-gradient(circle at 24% 18%,'+colors[0]+',transparent 68%),linear-gradient(135deg,'+colors[0]+','+colors[1]+' 55%,'+colors[2]+')';
    return SHAPE(shape,fill,false);
  }
  /* 반사 성질: 그림 칸은 유광(빛 점 · 띠가 기울기를 따라감), 아래쪽 로고 · 번호는 홀로그램 포일(기울이면 색이 돎), 종이는 무광.
     카드 HTML(IB.ticket)을 받아 실험실에서만 덧씌움 */
  let FXN=0;
  /* 필름 그레인 + 디더링 무늬: 캔버스로 한 번 만들어 CSS 변수로 (그림 모양대로만 덮임)
     그레인 = 픽셀마다 밝기 무작위(부드러운 잡음), 디더 = 4×4 베이어 행렬 점(규칙적인 망점) */
  (function(){
    try{
      const c=document.createElement('canvas'),x=c.getContext('2d'); c.width=c.height=128;
      const g=x.createImageData(128,128); let s=7;
      for(let p=0;p<g.data.length;p+=4){s=(s*16807)%2147483647;const v=128+(s%97)-48;g.data[p]=g.data[p+1]=g.data[p+2]=v;g.data[p+3]=255;}
      x.putImageData(g,0,0); const grain=c.toDataURL();
      const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; c.width=c.height=4; const d=x.createImageData(4,4);
      for(let k=0;k<16;k++){const v=BAYER[k]<8?0:255;d.data[k*4]=d.data[k*4+1]=d.data[k*4+2]=v;d.data[k*4+3]=255;}
      x.putImageData(d,0,0);
      document.documentElement.style.setProperty('--lab-grain',"url('"+grain+"')");
      document.documentElement.style.setProperty('--lab-dither',"url('"+c.toDataURL()+"')");
    }catch(e){}
  })();
  /* 유광 층은 그림 모양대로만: 그림 SVG를 그대로 마스크로 써서 종이 부분엔 빛이 안 닿게 */
  const dataUrl=svg=>"url('data:image/svg+xml,"+encodeURIComponent(svg).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29')+"')";
  function gloss(html){
    const g=html.indexOf('tc-art tc-gen'); if(g<0)return html;
    const shapeMask=html.slice(g).match(/class="lab-shape" style="[^"]*?(-webkit-mask:[^"]*)"/);
    let mask='';
    if(shapeMask){ mask=shapeMask[1].replace(/&quot;/g,'"'); }
    else{
      const a=html.indexOf('<svg',g); if(a<0)return html;
      let depth=0,k=a,end=-1;
      const re=/<svg\b|<\/svg>/g; re.lastIndex=a; let m;
      while((m=re.exec(html))){ depth+=m[0]==='</svg>'?-1:1; if(!depth){end=m.index+6;break;} }
      if(end<0)return html;
      let svg=html.slice(a,end); if(!/xmlns=/.test(svg))svg=svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
      const u=dataUrl(svg); mask='-webkit-mask:'+u+' 50% 50%/100% 100% no-repeat;mask:'+u+' 50% 50%/100% 100% no-repeat;';
      void k;
    }
    /* 그림 칸 div 끝(</div>) 바로 앞에 넣음: 첫 번째 tc-gen 열린 태그 뒤의 짝 닫힘을 찾음 */
    const open=html.indexOf('>',g)+1; let depth=1,i=open; const re2=/<div\b|<\/div>/g; re2.lastIndex=open; let m2;
    while((m2=re2.exec(html))){ depth+=m2[0]==='</div>'?-1:1; if(!depth){i=m2.index;break;} }
    const m=mask.replace(/"/g,'&quot;');
    return html.slice(0,i)+'<i class="lab-grain" aria-hidden="true" style="'+m+'"></i><i class="lab-gloss" aria-hidden="true" style="'+m+'"></i>'+html.slice(i);
  }
  function fx(html,o){
    const f=o&&o.labFx; if(!f)return html;
    const id='labfoil'+(FXN++), cls=' lab-fx lab-'+f.kind+' lab-tex-'+(f.tex||'grain');
    html=html.replace(/(class="tkx tk-card)([^"]*")([^>]*?style=")/,'$1'+cls+'$2 data-tex="'+(f.tex||'grain')+'" data-lo="'+(f.lo||'')+'" data-hi="'+(f.mid||f.hi||'')+'"$3--hue0:'+(f.hue||0)+';');
    html=gloss(html);
    const at=html.indexOf('<div class="tc-foot');
    if(at<0)return html;
    const open=html.indexOf('>',at)+1;
    const defs='<svg class="lab-foil-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop class="lf1" offset="0"/><stop class="lf2" offset=".5"/><stop class="lf3" offset="1"/></linearGradient></defs></svg>';
    return html.slice(0,at)+html.slice(at,open)+defs+html.slice(open).replace(/currentColor/g,'url(#'+id+')');
  }
  /* 디더 그라데이션: 그림 SVG를 캔버스에 그려 색만 다시 칠함. 모양 가장자리는 원래 벡터 마스크로 잘라 매끈하게(통째 픽셀화 없음) */
  const BAYER8=(()=>{const m=[[0]];for(let n=1;n<8;n*=2){const o=[];for(let y=0;y<2*n;y++){o.push([]);for(let x=0;x<2*n;x++){const q=[[0,2],[3,1]][Math.floor(y/n)][Math.floor(x/n)];o[y].push(4*m[y%n][x%n]+q);}}m.splice(0,m.length,...o);}return m;})();
  const hex=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
  /* 무늬는 모두 캔버스에 그려 이미지로: 작게 보일 때 브라우저가 부드럽게 줄여서 물결무늬(모아레)가 안 생김
     디더 그라데이션 = 두 색 베이어 디더(가장자리는 원래 벡터 마스크), 하프톤 = 점, 주사선 = 가로줄 */
  function raster(root){
    root.querySelectorAll('.lab-fx[data-tex="bit"],.lab-fx[data-tex="halftone"],.lab-fx[data-tex="scan"]').forEach(card=>{
      const svg=card.querySelector('.tc-gen>svg'); if(!svg||card.dataset.rastered)return; card.dataset.rastered='1';
      const tex=card.dataset.tex, src=new XMLSerializer().serializeToString(svg).replace(/^<svg(?![^>]*xmlns=)/,'<svg xmlns="http://www.w3.org/2000/svg"');
      const img=new Image();
      img.onload=()=>{try{
        /* 실제로 보이는 크기(기기 픽셀)에 맞춰 그림: 점 · 줄 간격이 정수 픽셀이라 늘이거나 줄일 일이 없음 */
        const box=card.querySelector('.tc-gen').getBoundingClientRect(), dpr=window.devicePixelRatio||1, s=Math.max(0.2,box.width/316);
        const W2=Math.max(80,Math.round(box.width*dpr)), H2=Math.round(W2*270/316), u=dpr*s, out=document.createElement('canvas'); out.width=W2; out.height=H2; const ox=out.getContext('2d');
        let masked=false;
        if(tex==='bit'){
          const step=Math.max(2,Math.round(2*u)), w=Math.ceil(W2/step), h=Math.ceil(H2/step), a=document.createElement('canvas'); a.width=w; a.height=h; const ax=a.getContext('2d');
          ax.fillStyle=card.dataset.hi||'#888'; ax.fillRect(0,0,w,h); ax.drawImage(img,0,0,w,h);
          const d=ax.getImageData(0,0,w,h), p=d.data, lo=hex(card.dataset.lo||'#000000'), hi=hex(card.dataset.hi||'#ffffff');
          let mn=1,mx=0; for(let k=0;k<p.length;k+=4){const L=(0.299*p[k]+0.587*p[k+1]+0.114*p[k+2])/255;mn=Math.min(mn,L);mx=Math.max(mx,L);}
          const span=Math.max(0.05,mx-mn);
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4, L=((0.299*p[k]+0.587*p[k+1]+0.114*p[k+2])/255-mn)/span, c=L>(BAYER8[y%8][x%8]+0.5)/64?hi:lo; p[k]=c[0];p[k+1]=c[1];p[k+2]=c[2];p[k+3]=255;}
          ax.putImageData(d,0,0); ox.imageSmoothingEnabled=false; ox.drawImage(a,0,0,w*step,h*step); masked=true;
        }else{
          ox.drawImage(img,0,0,W2,H2); ox.globalCompositeOperation='source-atop'; ox.fillStyle='rgba(0,0,0,.2)';
          if(tex==='halftone'){const c=Math.max(4,Math.round(4*u)),r=c*0.3;for(let y=c/2;y<H2;y+=c)for(let x=(y/c%2?c/2:0)+c/2;x<W2;x+=c){ox.beginPath();ox.arc(x,y,r,0,Math.PI*2);ox.fill();}}
          else{const per=Math.max(3,Math.round(3.5*u)),th=Math.max(1,Math.round(per*0.4));for(let y=0;y<H2;y+=per)ox.fillRect(0,y,W2,th);}
        }
        const url=out.toDataURL(), el=document.createElement('img'); el.src=url; el.alt=''; el.className='lab-raster';
        const g=card.querySelector('.lab-gloss'); if(masked&&g){el.style.webkitMask=g.style.webkitMask||g.style.mask;el.style.mask=g.style.mask||g.style.webkitMask;}
        svg.replaceWith(el);
      }catch(e){}};
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);
    });
  }
  /* 질감: 카드마다 시드로 하나. 덮개(그레인 · 고운 망점 · 하프톤 · 주사선)는 CSS, 디더 그라데이션은 그림 색을 캔버스로 다시 칠함, 매끈은 덮개 없이 원래 그라데이션 */
  const TEX=[['plain','매끈',25],['grain','그레인',20],['fine','고운 망점',15],['halftone','하프톤',10],['scan','주사선',10],['bit','디더 그라데이션',20]];
  const TEX_KO=Object.fromEntries(TEX.map(t=>[t[0],t[1]]));
  function texOf(st,i){
    if(TEX_KO[st.tex])return st.tex;
    let v=rngOf(st.seed+'|'+i+'|tex')()*100;
    for(const [k,,w] of TEX){if((v-=w)<0)return k;}
    return 'grain';
  }
  function build(st,i){
    const pool=poolOf(st);
    const order=rngOf(st.seed+'|selection');
    for(let end=pool.length-1;end>0;end--){
      const j=Math.floor(order()*(end+1));
      [pool[end],pool[j]]=[pool[j],pool[end]];
    }
    const spec=pool[i%pool.length];
    const r=rngOf(st.seed+'|'+i);
    const issuer=pick(r,[].concat(spec.issuers||[]).join(',').split(/\s*,\s*/).filter(Boolean))||'국립칭호수여원';
    const design=LabDesign.design(st,i,spec,rngOf,legacyArtwork);
    const edgeIx=1+fnv(st.seed+'|'+i+'|edge')%10;
    let ticket=st.edge==='ticket'||(st.edge==='mixed'&&fnv(st.seed+'|'+i+'|edgeOn')%2===0);
    if(st.flip[i])ticket=!ticket;
    const look={finish:design.name,bg:design.bg,ink:design.ink,paper:design.bg,serial:30000+fnv(st.seed+i)%9999};
    const o={type:spec.type,issuer,issuerName:nameOf(issuer),titleFirst:true,foot2:true,title:spec.name,
      name:pick(r,NAMES),rid:spec.id,look,art:design.art,artBg:design.bg,print:null,
      paper:{bg:design.bg,ink:design.ink},edge:ticket?edgeIx:0,labFx:{kind:design.kind,hue:design.hue,tex:texOf(st,i),lo:design.colors[2],hi:design.colors[0],mid:design.colors[1]}};
    return {o,spec,fin:{name:design.name},fam:design.type,paperName:design.name,
      notes:[design.label+' · '+design.name+' · '+TEX_KO[o.labFx.tex]],edgeName:ticket?IB._edgeNames()[edgeIx-1]:'단순'};
  }

  /* ---------- 화면 ---------- */
  /* 데모 수치: 오른쪽 정보판이 비지 않도록 시드로 만든 가짜 기록(실제 분석 아님) */
  var UNIT = { '칭호': '개', '표창장': '개', '인증서': '건', '고발서': '건', '질병': '개' };
  function demo(c, person, k, seed) {
    var r = rngOf(seed + '|demo|' + person + '|' + k), o = c.o, t = o.type, u = UNIT[t] || '개', pool = ['지우', '서연', '하린', '도윤', '수아', '예준'];
    var v = Math.round(rr(r, 40, 900)), others = pool.filter(function (p) { return p !== person; }).slice(0, 4);
    var ranks = [{ name: person, v: v, me: true }].concat(others.map(function (n) { return { name: n, v: Math.round(v * rr(r, 0.15, 0.85)) }; }));
    var d = { crit: c.spec.crit, unit: u, ranks: ranks, score: rr(r, 0.5, 0.95), parts: { margin: rr(r, 0.5, 1), rare: rr(r, 0.3, 1), fun: rr(r, 0.4, 1) } };
    if (t === '인증서') d.thr = Math.max(1, Math.round(v / rr(r, 2, 9)));
    o.name = person; o.room = '샘플 단톡방'; o.detail = d; o.copy = c.spec.copy || '';
    o.stats = [['기록', v.toLocaleString('ko-KR') + u], ['활동일', Math.round(rr(r, 12, 240)) + '일']];
    return o;
  }

  function stateOf(Q){
    const fam=Q.get('fam');
    return normalizeMode({seed:Q.get('seed')||'ibang',mode:Q.get('mode')==='5'?'5':'3',sym:'auto',edge:Q.get('edge')||'simple',
      type:Q.get('type')||'all',cert:Q.get('cert')||'',fam,tex:Q.get('tex')||'mixed',n:12,flip:{}});
  }
  var fixSym = function (o) { if (/^(line|radial)$/.test(o.sym)) o.sym = 'auto'; return o; };
  window.LAB = { demo: demo, build: build, fx: fx, raster: raster, state: function (q) { return fixSym(stateOf(q)); }, rng: rngOf, pick: pick, rr: rr, famOf: famOf, FAM: FAM_INFO };
  var Q = new URLSearchParams(location.search);
  if (!document.getElementById('grid')) return;
  var st = stateOf(Q);
  fixSym(st);
  var grid = document.getElementById('grid'), seedIn = document.getElementById('seed'), list = document.getElementById('certList'), famBox = document.getElementById('famBox'), certQ = document.getElementById('certQ');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  var TYPE_KO = { '칭호': '칭호', '표창장': '표창장', '인증서': '인증서', '고발서': '고발장', '질병': '진단서' };
  function query(extra) {
    var o = { seed: st.seed, mode: st.mode, sym: st.sym, edge: st.edge, type: st.type, tex: st.tex };
    if (st.cert) o.cert = st.cert; if (st.fam) o.fam = st.fam;
    return new URLSearchParams(Object.assign(o, extra || {}));
  }
  /* ---------- 왼쪽: 인증서 고르기 (모양 묶음 · 종류 · 검색) ---------- */
  function side() {
    famBox.innerHTML=st.mode==='5'?'':['','point','mirror','sharp','soft','asym','geometry'].map(id=>
      '<button type="button" data-fam="'+id+'" aria-pressed="'+(st.fam===id)+'">'+(LabDesign.types[id]||'전체')+'</button>').join('');
    var q = (certQ.value || '').trim().toLowerCase(), html = '<button type="button" class="lab-ci lab-all" data-cert="" aria-pressed="' + (!st.cert && st.type === 'all' && !st.fam) + '">전체에서 무작위</button>';
    ['칭호', '표창장', '인증서', '고발서', '질병'].forEach(function (t) {
      var items = SPEC.filter(function (s) { return s.type === t && (!q || (s.id + ' ' + s.name).toLowerCase().indexOf(q) >= 0); });
      if (!items.length) return;
      html += '<div class="lab-grp"><button type="button" class="lab-gh" data-type="' + t + '" aria-pressed="' + (!st.cert && st.type === t) + '">' + TYPE_KO[t] + ' <s>' + items.length + '</s></button>' +
        items.map(function (s) { return '<button type="button" class="lab-ci" data-cert="' + s.id + '" aria-pressed="' + (st.cert === s.id) + '">' + '<span>' + esc(s.name) + '</span><s>' + s.id.slice(1) + '</s></button>'; }).join('') + '</div>';
    });
    if (html.indexOf('lab-grp') < 0) html += '<p class="lab-empty">맞는 인증서가 없어요</p>';
    list.innerHTML = html;
  }
  function sync() {
    normalizeMode(st);
    var q = query();
    if(location.protocol!=='file:') history.replaceState(null, '', '?' + q);
    document.querySelectorAll('[data-k]').forEach(function (b) { b.setAttribute('aria-pressed', String(st[b.dataset.k]) === b.dataset.v ? 'true' : 'false'); });
    seedIn.value = st.seed; grid.className = 'lab-grid';
    document.getElementById('packLink').href = 'pack.html?' + q;
    var cur = st.cert && SPEC.filter(function (s) { return s.id === st.cert; })[0];
    document.getElementById('labNow').innerHTML = cur ? '<b>' + esc(cur.id + ' ' + cur.name) + '</b> · ' + esc(st.mode==='5'&&LabDesign.certificateType(cur.id)?'인증서 전용 아이콘':LabDesign.types[st.fam]||'수학·다각형') + '<button type="button" data-cert="" aria-label="선택 해제">✕</button>'
      : esc((st.type === 'all' ? '전체' : TYPE_KO[st.type]) + (st.fam ? ' · ' + LabDesign.types[st.fam] : '') + '에서 무작위 ' + st.n + '장');
    side();
  }
  function render() {
    sync(); var html = '';
    for (var i = 0; i < st.n; i++) {
      var c = build(st, i);
      html += '<figure class="lab-item"><div class="lab-card" data-i="' + i + '" role="button" tabindex="0" aria-label="' + esc(c.spec.name) + ' 크게 보기">' + fx(IB.ticket(c.o), c.o) + '</div><figcaption>' +
        (st.cert ? '' : '<b>' + esc(c.spec.id + ' ' + c.spec.name) + '</b>') +
        '<span class="lab-cap"><span>' + esc(c.notes[0]) + '</span>' +
        '<button type="button" class="lab-edge" data-i="' + i + '" aria-pressed="' + (c.o.edge ? 'true' : 'false') + '" title="테두리 · ' + esc(c.edgeName) + '" aria-label="테두리 바꾸기 · 지금 ' + esc(c.edgeName) + '">' + esc(c.edgeName) + '</button></span>' +
      '</figcaption></figure>';
    }
    grid.innerHTML = html; raster(grid);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (b) { st[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'edge') st.flip = {}; render(); return; }
    var ce = e.target.closest('[data-cert]');
    if (ce) { var id = ce.dataset.cert; if (!id && ce.classList.contains('lab-all')) { st.type = 'all'; st.fam = ''; } st.cert = id && st.cert === id ? '' : id; st.flip = {}; render(); return; }
    var ty = e.target.closest('[data-type]'); if (ty) { st.type = st.type === ty.dataset.type && !st.cert ? 'all' : ty.dataset.type; st.cert = ''; st.flip = {}; render(); return; }
    var fm = e.target.closest('[data-fam]'); if (fm) { st.fam = fm.dataset.fam;  st.flip = {}; render(); return; }
    var ed = e.target.closest('.lab-edge'); if (ed) { var i = +ed.dataset.i; st.flip[i] = !st.flip[i]; render(); return; }
    if (e.target.closest('#reroll')) { st.seed = Math.random().toString(36).slice(2, 8); st.flip = {}; render(); }
  });
  certQ.addEventListener('input', side);
  /* ---------- 카드 크게 보기: 왼쪽 카드, 오른쪽 수치 · 그래프 (여기서 정보판 디자인도 함께 다듬음) ---------- */
  var open = document.getElementById('labOpen'), openI = -1, lastFocus = null;
  function openCard(i) {
    var c = build(st, i); demo(c, c.o.name, i, st.seed);
    if (open.hidden) lastFocus = document.activeElement; openI = i;
    open.querySelector('.lab-open-card').innerHTML = fx(IB.ticket(c.o), c.o) +
      '<div class="lab-open-acts"><button type="button" data-ib-photo>PNG 저장</button><button type="button" data-lab-share>URL 공유</button></div>' +
      '<div class="lab-open-notes"><b>' + esc(c.spec.id + ' ' + c.spec.name) + '</b><span>' + esc(TYPE_KO[c.spec.type] + ' · ' + c.o.issuerName + ' · ' + c.fin.name + ' · 종이 ' + c.paperName) + '</span>' + c.notes.filter(Boolean).map(function (n) { return '<code>' + esc(n) + '</code>'; }).join('') + '</div>';
    raster(open); var info = open.querySelector('.lab-open-info'); info.innerHTML = IB.ticketInfo(c.o); info.scrollTop = 0;
    open.hidden = false; document.body.classList.add('lab-noscroll');
    if (IB.fit) IB.fit(open); if (IB.infoPlay) IB.infoPlay(info);
    if(location.protocol!=='file:') history.replaceState(null, '', '?' + query({ open: i }));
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
  var o0 = +Q.get('open'); if (Q.has('open') && o0 >= 0 && o0 < st.n) openCard(o0);
})();
