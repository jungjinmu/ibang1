/* 이방뭐야 티켓 (디자인 담당)
   IB.ticket(o)      전체 인증서 티켓 HTML (캔버스 Ticket 컴포넌트와 같은 구조)
   IB.issuerLogo()   발급 기관 로고 27종
   IB.noise()        이름 칸 노이즈 패턴 100종
   IB.tilt(root)     3D 기울임: PC는 마우스를 바라보고, 모바일은 터치로 끌면 기울고 놓으면 흔들리며 돌아옴 */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = 0;
  var T = function (k, v) { if (IB.t) return IB.t(k, v); return k.replace(/\{(\w+)\}/g, function (_, x) { return v[x]; }); };
  var C = function (s) { return IB.tc ? IB.tc(s) : s; };

  /* ---------- 발급 기관 로고 ---------- */
  var MARKS = {
    rings: '<g fill="none" stroke-width="2.4"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/></g>',
    gavel: '<g fill="none" stroke-width="2.4"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M7.5 16.5l9-9"/></g>',
    star: '<path stroke="none" d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.3l7.1-.7z"/>',
    lens: '<g fill="none" stroke-width="2.4"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></g>',
    dots: '<g stroke="none"><circle cx="4.5" cy="12" r="2.8"/><circle cx="12" cy="12" r="2.8"/><circle cx="19.5" cy="12" r="2.8"/></g>',
    eye: '<path fill="none" stroke-width="2.2" d="M2 12c3-5.5 6.5-8 10-8s7 2.5 10 8c-3 5.5-6.5 8-10 8s-7-2.5-10-8z"/><circle stroke="none" cx="12" cy="12" r="3.4"/>',
    arrow: '<g fill="none" stroke-width="2.4"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 15.5l7-7M10 8.5h5.5V14"/></g>',
    moon: '<path stroke="none" d="M15.5 2.5a9.5 9.5 0 1 0 6 16A8.2 8.2 0 0 1 15.5 2.5z"/>',
    smile: '<circle fill="none" stroke-width="2.2" cx="12" cy="12" r="9.5"/><circle stroke="none" cx="8.8" cy="10" r="1.5"/><circle stroke="none" cx="15.2" cy="10" r="1.5"/><path fill="none" stroke-width="2.2" d="M8 14.5c2.2 2.4 5.8 2.4 8 0"/>',
    bolt: '<path stroke="none" d="M13.5 1.5L4 14h7l-1 8.5L20 9h-7z"/>',
    kieuk: '<path fill="none" stroke-width="2.8" d="M5 4.5h13.5V20M5 12h13.5"/>',
    shield: '<path stroke="none" d="M12 1.8l8.5 3.2v6.3c0 5.2-3.6 9.3-8.5 11-4.9-1.7-8.5-5.8-8.5-11V5z"/>',
    sun: '<path stroke="none" d="M4.5 17a7.5 7.5 0 0 1 15 0z"/><path fill="none" stroke-width="2.2" d="M12 3v3M4.4 7.4l2.1 2.1M19.6 7.4l-2.1 2.1M2 20.5h20"/>',
    bars: '<g stroke="none"><rect x="3" y="13" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="13" rx="1"/><rect x="16" y="3" width="5" height="18" rx="1"/></g>',
    gem: '<path stroke="none" d="M6.5 3h11l4.5 6.5L12 22 2 9.5z"/>',
    scale: '<g fill="none" stroke-width="2.2"><path d="M12 3v18M7 21h10M4 7h16"/><path d="M4 7l-2.5 6h5zM20 7l-2.5 6h5z"/></g>',
    envelope: '<g fill="none" stroke-width="2.2"><rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M3 6l9 7 9-7"/></g>',
    pen: '<path stroke="none" d="M12 2l6 8-6 12-6-12z"/><circle cx="12" cy="11" r="1.8" fill="#FFFFFF" stroke="none" opacity="0.9"/>',
    megaphone: '<path stroke="none" d="M3 9.5h4l10-5.5v16L7 14.5H3z"/><path fill="none" stroke-width="2.2" d="M7 15l1.5 5.5M20 9.5v5"/>',
    medal: '<path stroke="none" d="M7 2h4l1.5 5h-4zM17 2h-4l-1.5 5h4z"/><circle fill="none" stroke-width="2.2" cx="12" cy="15" r="6.8"/><path stroke="none" d="M12 10.8l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/>',
    pill: '<g fill="none" stroke-width="2.3" transform="rotate(-40 12 12)"><rect x="2.5" y="7.5" width="19" height="9" rx="4.5"/><path d="M12 7.5v9"/><path stroke="none" fill="currentColor" d="M12 7.5H7a4.5 4.5 0 0 0 0 9h5z"/></g>',
    bubble: '<g fill="none" stroke-width="2.2"><path d="M4 3.5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H4a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2z"/><path d="M7 9h10M7 12.5h6"/></g>',
    spark: '<path stroke="none" d="M12 1.5c.8 5.6 3.4 8.6 9.5 10.5-6.1 1.9-8.7 4.9-9.5 10.5-.8-5.6-3.4-8.6-9.5-10.5 6.1-1.9 8.7-4.9 9.5-10.5z"/>',
    clock: '<g fill="none" stroke-width="2.4"><circle cx="12" cy="13" r="8.5"/><path d="M12 8.5V13l3 2M9 2h6"/></g>',
    clipboard: '<rect fill="none" stroke-width="2.2" x="4" y="4" width="16" height="18" rx="2"/><rect stroke="none" x="8.5" y="2" width="7" height="4" rx="1"/><path fill="none" stroke-width="2.2" d="M8 12l2 2 4-4M8 18h8"/>',
    coin: '<circle fill="none" stroke-width="2.3" cx="12" cy="12" r="9.5"/><path fill="none" stroke-width="2" d="M7.5 7.5l2 9 2.5-7 2.5 7 2-9M6.5 11h11"/>',
    floppy: '<path fill="none" stroke-width="2.2" d="M3.5 4.5a1 1 0 0 1 1-1h12.5l3.5 3.5v12.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><rect stroke="none" x="7" y="3.5" width="8" height="5.5" rx="0.5"/><rect fill="none" stroke-width="2" x="6.5" y="13" width="11" height="7.5" rx="1"/>'
  };
  /* 기관 → 로고. data.js(TD.issuerMark)에 없는 기관도 같은 로고가 나오도록 여기에도 둠 */
  var ISSUER_MARK = { '국립칭호수여원': 'medal', '대화징계위원회': 'gavel', '채팅질병관리청': 'pill', '국립채팅언어원': 'bubble', 'ㅋㅋ학회': 'kieuk', '대화문화진흥원': 'spark', '이모티콘표준원': 'smile', '답장속도측정소': 'bolt', '읽씹피해자연대': 'scale', '선처요청본부': 'pen', '선톡진흥공사': 'arrow', '새벽대화보존회': 'moon', '채팅근로감독청': 'clock', '대화취향조사원': 'clipboard', '다정표창협회': 'star', '관계기상청': 'sun', '감정감정원': 'gem', '말빚청산사무소': 'envelope', '단톡민 청원게시판': 'megaphone', '단톡금융감독원': 'coin', '단톡방 인사처': 'dots', '쌍방인증원': 'rings', '우정보증보험': 'shield', '대화자산운용': 'bars', '디지털기록관리청': 'floppy' };
  var ISSUER_ORDER = Object.keys(ISSUER_MARK);
  IB.issuerMarkOf = function (issuer) { return ISSUER_MARK[issuer] || (window.TD && TD.issuerMark && TD.issuerMark[issuer]) || 'eye'; };
  IB.issuerLogo = function (issuer, size, label) {
    var m = MARKS[IB.issuerMarkOf(issuer)] || MARKS.eye, s = size || 16;
    return '<svg class="ib-logo" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ' + (label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true"') + '>' + m + '</svg>';
  };

  /* 기관 로고 정사각형 (캔버스 '발급 기관 25곳' 보드): 기관 대표 마감 색 위에 로고 */
  var ISSUER_TAG = {"국립칭호수여원": "칭호를 공식 부여합니다", "대화징계위원회": "채팅 위반 기록을 유머로 고발합니다", "채팅질병관리청": "가상 채팅 질환을 분류합니다", "국립채팅언어원": "채팅 언어를 연구합니다", "ㅋㅋ학회": "ㅋ의 학문적 가치를 연구합니다", "대화문화진흥원": "풍부한 대화문화를 장려합니다", "이모티콘표준원": "비언어적 표현을 표준화합니다", "답장속도측정소": "답장의 속도와 안정성을 측정합니다", "읽씹피해자연대": "답장받지 못한 메시지를 대변합니다", "선처요청본부": "늦은 답장의 설명과 수습을 심사합니다", "선톡진흥공사": "먼저 연락하는 사람을 지원합니다", "새벽대화보존회": "새벽 대화의 기록을 보존합니다", "채팅근로감독청": "채팅 근무 실적을 관리합니다", "대화취향조사원": "대화 소재와 관심사를 조사합니다", "다정표창협회": "다정함을 표창합니다", "관계기상청": "대화의 감정 기후를 관측합니다", "감정감정원": "대화에 드러난 감정 표현을 감정합니다", "말빚청산사무소": "말로 발생한 약속의 이행을 관리합니다", "단톡민 청원게시판": "단톡방의 숙원사업을 처리합니다", "단톡금융감독원": "정산과 금융 표현을 감독합니다", "단톡방 인사처": "채팅방의 숨은 공로자를 발굴합니다", "쌍방인증원": "대화의 상호성을 인증합니다", "우정보증보험": "오래 이어진 교류를 기념합니다", "대화자산운용": "누적 대화량을 자산으로 평가합니다", "디지털기록관리청": "디지털 대화 기록을 보존합니다"};
  IB._edgeNames = function () { return EDGES.map(function (e) { return e.name; }); };
  IB.issuerTag = function (issuer) { return ISSUER_TAG[issuer] || ''; };
  IB.issuerBadge = function (issuer, size) {
    var s = size || 64, F = (window.TD && TD.finishes) || [], fin = window.TD && TD.issuerFinish && TD.issuerFinish[issuer], f = null;
    for (var i = 0; i < F.length; i++) if (F[i][0] === fin) { f = F[i]; break; }
    var bg = f ? f[1] : '#111111', ink = f ? f[3] : '#FFFFFF';
    return '<span class="ib-badge" style="width:' + s + 'px;height:' + s + 'px;border-radius:' + Math.round(s * 0.22) + 'px;background:' + bg + ';color:' + ink + '">' + IB.issuerLogo(issuer, Math.round(s * 0.53)) + '</span>';
  };

  /* ---------- 노이즈 (Noise 컴포넌트 이식) ---------- */
  IB.noise = function (n, color) {
    n = Math.max(1, Math.min(100, Math.round(n || 1)));
    var kind = (n - 1) % 5, k = Math.floor((n - 1) / 5), id = 'ibn' + (++uid);
    var bands = function (c) { var a = []; for (var i = 0; i < c; i++) a.push(i % 2); return a.join(' '); };
    var p = { ptype: 'fractalNoise', pfreq: '0.01', poct: 1, bands: '0 0', pk: 0, gk: 0.4, op: 0.16 + (k % 3) * 0.03 };
    var extra = '';
    if (kind === 0) Object.assign(p, { pfreq: (0.005 + (k % 10) * 0.0008).toFixed(4), poct: 2, bands: bands(8 + (k % 5) * 2), pk: 0.9, gk: 0.35 });
    else if (kind === 1) Object.assign(p, { pfreq: (0.008 + (k % 10) * 0.001).toFixed(4), poct: 3, bands: bands(16 + (k % 4) * 4), pk: 0.7, gk: 0.35 });
    else if (kind === 2) Object.assign(p, { pfreq: (0.002 + (k % 5) * 0.0005).toFixed(4) + ' ' + (0.02 + (k % 4) * 0.006).toFixed(3), poct: 2, bands: bands(10 + (k % 4) * 2), pk: 0.85, gk: 0.35 });
    else if (kind === 3) Object.assign(p, { ptype: 'turbulence', pfreq: (0.006 + (k % 8) * 0.0012).toFixed(4), poct: 3, bands: bands(4 + (k % 3) * 2), pk: 0.8, gk: 0.35 });
    else {
      var g = k % 5, vv = Math.floor(k / 5), sw = (0.7 + vv * 0.25).toFixed(2), f = function (x) { return x.toFixed(2); };
      var pat = function (w, h, rot, d, fill, stroke, swd) { return '<pattern id="' + id + 'p" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse" patternTransform="rotate(' + rot + ')"><path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + swd + '"/></pattern><rect width="100%" height="100%" fill="url(#' + id + 'p)"/>'; };
      if (g === 0) {
        var C = [['50%', '50%'], ['15%', '25%'], ['85%', '75%'], ['0%', '100%']][vv], gap = 8 + vv * 3, rings = '';
        for (var r = gap; r < 420; r += gap) rings += '<circle cx="' + C[0] + '" cy="' + C[1] + '" r="' + r + '"/>';
        extra = '<g fill="none" stroke="' + color + '" stroke-width="' + sw + '">' + rings + '</g>';
      } else if (g === 1) {
        var s = 12 + vv * 5;
        extra = pat(s, s, [0, 15, 30, 0][vv], 'M' + s / 2 + ' 0L' + s + ' ' + s / 2 + 'L' + s / 2 + ' ' + s + 'L0 ' + s / 2 + 'Z', 'none', color, sw);
      } else if (g === 2) {
        var rr = 6 + vv * 2.5, hh = rr * Math.sqrt(3);
        extra = pat(f(3 * rr), f(hh), [0, 30, 90, 15][vv], 'M0 ' + f(hh / 2) + 'L' + f(rr / 2) + ' 0L' + f(1.5 * rr) + ' 0L' + f(2 * rr) + ' ' + f(hh / 2) + 'L' + f(1.5 * rr) + ' ' + f(hh) + 'L' + f(rr / 2) + ' ' + f(hh) + 'ZM' + f(2 * rr) + ' ' + f(hh / 2) + 'L' + f(3 * rr) + ' ' + f(hh / 2), 'none', color, sw);
      } else if (g === 3) {
        var s3 = 7 + vv * 2.5, r3 = s3 * (0.16 + vv * 0.05), c = s3 / 2;
        extra = pat(s3, s3, vv % 2 ? 45 : 0, 'M' + (c - r3) + ' ' + c + 'a' + r3 + ' ' + r3 + ' 0 1 0 ' + 2 * r3 + ' 0a' + r3 + ' ' + r3 + ' 0 1 0 ' + -2 * r3 + ' 0', color, 'none', 0);
      } else {
        var cnt = 28 + vv * 12, X = [0.5, 0.15, 0.85, 0.5][vv] * 308, Y = [0.5, 1.1, -0.1, 1.4][vv] * 150, d = '';
        for (var i = 0; i < cnt; i++) { var a = i / cnt * Math.PI * 2; d += 'M' + X.toFixed(1) + ' ' + Y.toFixed(1) + 'L' + (X + Math.cos(a) * 600).toFixed(1) + ' ' + (Y + Math.sin(a) * 600).toFixed(1); }
        extra = '<path d="' + d + '" stroke="' + color + '" stroke-width="' + (0.6 + vv * 0.2).toFixed(2) + '" fill="none"/>';
      }
    }
    return '<svg class="tk-noise" aria-hidden="true" preserveAspectRatio="none" style="opacity:' + p.op + '"><filter id="' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="' + n * 7 + '" stitchTiles="stitch" result="gt"/>' +
      '<feColorMatrix in="gt" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.3 0 0 0 -0.5" result="ga"/>' +
      '<feTurbulence type="' + p.ptype + '" baseFrequency="' + p.pfreq + '" numOctaves="' + p.poct + '" seed="' + (n * 13 + 5) + '" stitchTiles="stitch" result="pt"/>' +
      '<feColorMatrix in="pt" type="matrix" values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" result="pg"/>' +
      '<feComponentTransfer in="pg" result="pb"><feFuncR type="discrete" tableValues="' + p.bands + '"/></feComponentTransfer>' +
      '<feConvolveMatrix in="pb" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" divisor="1" preserveAlpha="true" result="pe"/>' +
      '<feColorMatrix in="pe" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="pa"/>' +
      '<feComposite in="pa" in2="ga" operator="arithmetic" k1="0" k2="' + p.pk + '" k3="' + p.gk + '" k4="0" result="a"/>' +
      '<feFlood flood-color="' + color + '" result="f"/><feComposite in="f" in2="a" operator="in"/></filter>' +
      '<rect width="100%" height="100%" filter="url(#' + id + ')"/>' + extra + '</svg>';
  };

  /* ---------- 마감(색) · 반사광 ---------- */
  var HL = {
    W: ['rgba(255,255,255,.55)', 'rgba(255,255,255,.12)'], R: ['rgba(255,80,160,.32)', 'rgba(255,210,60,.32)', 'rgba(60,255,180,.32)', 'rgba(80,150,255,.32)', 'rgba(180,90,255,.28)'],
    A: ['rgba(80,255,170,.34)', 'rgba(80,200,255,.3)', 'rgba(170,110,255,.24)'], G: ['rgba(255,240,180,.6)', 'rgba(255,200,90,.25)'], C: ['rgba(0,255,230,.32)', 'rgba(140,120,255,.28)', 'rgba(255,0,200,.26)'],
    T: ['rgba(150,255,240,.45)', 'rgba(0,190,210,.2)'], P: ['rgba(255,200,225,.55)', 'rgba(255,120,180,.22)'], B: ['rgba(200,235,255,.55)', 'rgba(120,180,255,.22)'], V: ['rgba(220,190,255,.55)', 'rgba(150,120,255,.22)'],
    E: ['rgba(190,255,215,.5)', 'rgba(60,220,140,.22)'], O: ['rgba(255,205,150,.55)', 'rgba(255,130,60,.22)'], S: ['rgba(255,170,120,.45)', 'rgba(255,90,140,.3)', 'rgba(170,90,255,.2)'],
    F: ['rgba(255,235,130,.5)', 'rgba(255,130,40,.3)', 'rgba(230,40,70,.2)'], K: ['rgba(225,232,255,.55)', 'rgba(150,160,195,.2)'], L: ['rgba(235,255,130,.5)', 'rgba(140,225,40,.2)'],
    Y: ['rgba(255,250,170,.6)', 'rgba(255,220,80,.2)'], Q: ['rgba(255,232,245,.6)', 'rgba(215,232,255,.42)', 'rgba(230,255,242,.28)']
  };
  var HMAP = { '블랙 크롬': 'A', '실버 크롬': 'K', '골드 포일': 'G', '로즈골드': 'P', '코퍼': 'O', '티타늄 블루': 'B', '건메탈': 'T', '바이올렛 크롬': 'V', '홀로그램': 'R', '오일 슬릭': 'C', '펄': 'Q', '크림 페이퍼': 'W', '크라프트': 'O', '민트': 'E', '라일락': 'V', '코발트': 'T', '시그널 오렌지': 'Y', '레드 스탬프': 'F', '네온 그린': 'L', '네온 핑크': 'P', '형광 옐로': 'W', '사선 스트라이프': 'K', '체커보드': 'W', '모눈종이': 'B', '도트': 'O', '기요셰 그린': 'E', '기요셰 블루': 'B', '듀오톤 선셋': 'S', '듀오톤 오션': 'A', '듀오톤 라임': 'L', '프로스트': 'K', '스모크': 'Q', '마블': 'Q', '버건디': 'G', '포레스트': 'L', '네이비 골드': 'G', '신문지': 'W', '블루프린트': 'T', '선플레어': 'F', '무지개 크롬': 'R', '에메랄드 크롬': 'E', '사파이어 크롬': 'B', '루비 크롬': 'F', '샴페인 골드': 'G', '아이스 블루': 'K', '피치 펄': 'S', '라벤더 홀로': 'Q', '카본': 'C', '체리': 'P', '올리브': 'Y', '앤티크 골드': 'G', '화이트 골드': 'Q', '골드 기요셰': 'G', '플래티넘': 'K', '브러시드 실버': 'W', '실버 기요셰': 'K', '실버 펄': 'Q' };
  var PATBG = ['골드 기요셰', '실버 기요셰', '사선 스트라이프', '체커보드', '모눈종이', '도트', '기요셰 그린', '기요셰 블루', '마블', '신문지', '블루프린트'];
  var POOL_AWARD = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
  var isLight = function (hex) { var m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return false; var n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150; };
  var finishIndex = function (name) { var F = (window.TD && TD.finishes) || []; for (var i = 0; i < F.length; i++) if (F[i][0] === name) return i; return 0; };

  /* ---------- 테두리 10종 ---------- */
  var hole = function (x, y, r) { return 'radial-gradient(circle ' + r + 'px at ' + x + ' ' + y + ',#0000 98%,#000 100%)'; };
  var PY = 'calc(100% - 84px)';
  var EDGES = [
    { name: '둥근 홈', radius: '6px', mask: [hole('0', '0', 18), hole('100%', '0', 18), hole('0', '100%', 18), hole('100%', '100%', 18)].join(','), i: true },
    { name: '각진 컷', radius: '0', clip: 'polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)' },
    { name: '사이드 반원', radius: '18px', mask: [hole('0', PY, 14), hole('100%', PY, 14)].join(','), i: true },
    { name: '지그재그', radius: '0', mask: 'conic-gradient(from 135deg at top,#0000,#000 1deg 89deg,#0000 90deg) top/16px 51% repeat-x,conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) bottom/16px 51% repeat-x' },
    { name: '스캘럽', radius: '0', mask: 'radial-gradient(circle 8px at 0 50%,#0000 98%,#000 100%) 0 0/51% 22px repeat-y,radial-gradient(circle 8px at 100% 50%,#0000 98%,#000 100%) 100% 0/51% 22px repeat-y' },
    { name: '라운드', radius: '26px' },
    { name: '펀치 홀', radius: '20px', mask: 'radial-gradient(circle 4px at 8px ' + PY + ',#0000 98%,#000 100%) 0 0/16px 100% repeat-x' },
    { name: '홈 + 반원', radius: '0', mask: [hole('0', '0', 16), hole('100%', '0', 16), hole('0', '100%', 16), hole('100%', '100%', 16), hole('0', PY, 12), hole('100%', PY, 12)].join(','), i: true },
    { name: '우표', radius: '0', mask: 'radial-gradient(circle 5px at 50% 0,#0000 98%,#000 100%) 0 0/14px 100% repeat-x,radial-gradient(circle 5px at 50% 100%,#0000 98%,#000 100%) 0 0/14px 100% repeat-x,radial-gradient(circle 5px at 0 50%,#0000 98%,#000 100%) 0 0/100% 14px repeat-y,radial-gradient(circle 5px at 100% 50%,#0000 98%,#000 100%) 0 0/100% 14px repeat-y', i: true },
    { name: 'V컷', radius: '4px', clip: 'polygon(0 0,100% 0,100% calc(100% - 98px),calc(100% - 14px) calc(100% - 84px),100% calc(100% - 70px),100% 100%,0 100%,0 calc(100% - 70px),14px calc(100% - 84px),0 calc(100% - 98px))' }
  ];

  /* ---------- 문서 종류 ---------- */
  var DOCS = {
    '칭호': { name: '칭 호 수 여 증', sub: 'TITLE · 칭호', reason: '수여 사유', stamp: '칭호', kicker: '부여 칭호', rule: '1px solid currentColor', track: '2px', size: 28, award: '칭호 수여 · ' },
    '표창장': { name: '표 창 장', sub: 'COMMENDATION', reason: '공적 사항', stamp: '표창', kicker: '위 사람은 아래 공적으로 표창함', rule: '3px double currentColor', track: '6px', size: 24, award: '표창 대상 · ' },
    '인증서': { name: '인 증 서', sub: 'CERTIFICATE', reason: '인증 내용', stamp: '인증', kicker: '인증 항목', rule: '1px solid currentColor', track: '6px', size: 24, award: '인증 대상 · ' },
    '고발서': { name: '고 발 장', sub: 'COMPLAINT · 가상', reason: '고발 사실', stamp: '고발', kicker: '고발 내용', rule: '2px solid currentColor', track: '6px', size: 22, award: '피고발인 ', red: true, fk: '적용 조항', notice: '※ 오락용 가상 문서이며 실제 법적 효력이나 판정이 없습니다.' },
    '질병': { name: '진 단 서', sub: 'DIAGNOSIS · 가상', reason: '소견', stamp: '진단', kicker: '진단명', rule: '1px dashed currentColor', track: '6px', size: 24, award: '진단 대상 · ', fk: '분류 코드', notice: '※ 오락용 가상 진단이며 실제 의학적 판정이 아닙니다.' }
  };
  var p2 = function (x) { return String(x).padStart(2, '0'); };

  var num = function (v) { var n = Number(v); return isFinite(n) ? n : null; };
  var show = function (v, u) { var n = num(v); if (n == null) return '–'; var r = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10; return r.toLocaleString('ko-KR') + (u || ''); };
  /* 연속 기록: [ 앞 구간 ] ✕ 쉰 날 [ 최장 구간 ] ✕ 쉰 날 [ 뒤 구간 ]
     d.runs = 시간순 [{ n: 길이, a: '시작', b: '끝' }], d.runUnit = '일' | '주' */
  function streak(d) {
    var R = d.runs; if (!R || !R.length) return '';
    var bi = 0; R.forEach(function (r, k) { if (r.n > R[bi].n) bi = k; });
    var pick = [bi - 1, bi, bi + 1].filter(function (k) { return k >= 0 && k < R.length; });
    var max = Math.max.apply(null, pick.map(function (k) { return R[k].n; })), u = d.runUnit || '일';
    var out = '', prev = null;
    pick.forEach(function (k) {
      var r = R[k];
      if (prev != null) { var gap = r.gapBefore; out += '<div class="tk-x" title="끊긴 기간"><b>✕</b><small>' + (gap != null ? gap + u + ' 쉼' : '쉼') + '</small></div>'; }
      out += '<div class="tk-run' + (k === bi ? ' best' : '') + '" style="flex:' + Math.max(0.32, r.n / max).toFixed(3) + '"><i></i><b>' + r.n + u + '</b><small>' + esc(r.a) + (r.b && r.b !== r.a ? '–' + esc(r.b) : '') + '</small></div>';
      prev = k;
    });
    return '<section><div class="tk-mono tk-k tk-row"><span>연속 기록</span><span>최장 ' + R[bi].n + u + ' · 총 ' + (d.runTotal || R.length) + '번 이어짐</span></div><div class="tk-runs">' + out + '</div></section>';
  }
  /* 기준 대비 반원 게이지: 기준을 몇 배로 넘겼나 */
  function gauge(d) {
    var me = (d.ranks || []).filter(function (x) { return x.me; })[0], thr = num(d.thr), v = me ? num(me.v) : null;
    if (thr == null || v == null || thr === 0) return '';
    var ratio = d.lower ? (v ? thr / v : 3) : v / thr, t = Math.max(0, Math.min(1, ratio / 3)), ang = Math.PI * (1 - t);
    var x = 60 + Math.cos(ang) * 44, y = 58 - Math.sin(ang) * 44, x1 = 60 + Math.cos(Math.PI * 2 / 3) * 44, y1 = 58 - Math.sin(Math.PI * 2 / 3) * 44;
    return '<section class="tk-gauge"><svg viewBox="0 0 120 66" aria-hidden="true"><path d="M16 58A44 44 0 0 1 104 58" class="g0"/><path d="M16 58A44 44 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" class="g1"/>' +
      '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + (60 + Math.cos(Math.PI * 2 / 3) * 34).toFixed(1) + '" y2="' + (58 - Math.sin(Math.PI * 2 / 3) * 34).toFixed(1) + '" class="g2"/>' +
      '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5"/></svg><div><div class="tk-mono tk-k">기준 대비</div><b>' + (ratio >= 10 ? '10배+' : (Math.round(ratio * 10) / 10) + '배') + '</b><span>기준 ' + show(thr, d.unit) + (d.lower ? ' 이하' : ' 이상') + ' · 내 기록 ' + show(v, d.unit) + '</span></div></section>';
  }
  /* 방 안에서의 위치: 모두의 기록 막대, 받는 사람 강조, 기준선 */
  function ranks(d, name) {
    var R = (d.ranks || []).filter(function (x) { return num(x.v) != null; }); if (R.length < 2) return '';
    var max = Math.max.apply(null, R.map(function (x) { return num(x.v); }).concat([num(d.thr) || 0])) || 1;
    var thr = num(d.thr), mePos = 0; R.forEach(function (x, k) { if (x.me) mePos = k + 1; });
    return '<section><div class="tk-mono tk-k tk-row"><span>방 안에서의 위치</span><span>' + R.length + '명 중 ' + mePos + '위</span></div><div class="tk-ranks">' +
      R.slice(0, 8).map(function (x) { return '<div class="' + (x.me ? 'me' : '') + '"><span>' + esc(x.name) + '</span><i><em style="width:' + Math.max(2, num(x.v) / max * 100).toFixed(1) + '%"></em></i><b>' + esc(x.label || show(x.v, d.unit)) + '</b></div>'; }).join('') +
      (thr != null && thr <= max ? '<s style="left:calc(64px + (100% - 124px) * ' + (thr / max).toFixed(3) + ')" title="발급 기준"></s>' : '') + '</div>' +
      (thr != null ? '<div class="tk-row tk-ends"><span>' + (d.lower ? '짧을수록 유리' : '많을수록 유리') + '</span><span>┆ 발급 기준 ' + show(thr, d.unit) + '</span></div>' : '') + '</section>';
  }
  /* 판정 강도 구성: 압도도 · 희귀도 · 재미 (가중치를 곱한 몫) */
  function compose(d, sc, has) {
    if (!has) return '';
    var p = d.parts || {}, w = d.weights || { margin: 0.6, rare: 0.25, fun: 0.15 };
    var seg = [['압도도', (p.margin || 0) * w.margin, 'a'], ['희귀도', (p.rare || 0) * w.rare, 'b'], ['재미', (p.fun || 0) * w.fun, 'c']];
    return '<section><div class="tk-mono tk-k tk-row"><span>판정 강도</span><span>' + sc.toFixed(2) + ' / 1.00</span></div><div class="tk-stack">' +
      seg.map(function (x) { return '<i class="' + x[2] + '" style="width:' + (x[1] * 100).toFixed(1) + '%"></i>'; }).join('') + '</div>' +
      '<div class="tk-legend">' + seg.map(function (x) { return '<span class="' + x[2] + '"><i></i>' + x[0] + ' ' + x[1].toFixed(2) + '</span>'; }).join('') + '</div><div class="tk-row tk-ends"><span>아슬아슬</span><span>압도적</span></div></section>';
  }

  /* ---------- 카드 (단순형) ----------
     크림색 종이 + 문서 종류별 모양 창(그 카드의 마감 색) + 이름 · 칭호 + 아래 태그 줄.
     수치 · 사유 · 그래프는 카드 밖 오른쪽 정보판(IB.ticketInfo)으로.
     o: { look, type, issuer, title, name, room, rid, stats:[[k,v]...], copy, compact, detail:{ crit, score, parts, stats, est, ranks, thr, unit, lower, runs } } */
  var INK = { '칭호': '#7A4E00', '표창장': '#5B2A86', '인증서': '#0039C4', '고발서': '#B4122B', '질병': '#0B5E58' };
  var SHAPE = { '칭호': 'sun', '표창장': 'arch', '인증서': 'bridge', '고발서': 'cut', '질병': 'capsule' };
  /* 모양 창: 316×270 기준 SVG 마스크. 같은 종류 안에서도 발급 순번으로 좌우 · 위치가 달라짐 */
  function shapeMask(kind, v) {
    var W = 316, H = 270, r = 8, p;
    var rr = function (x, y, w, h, k) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + k + '"/>'; };
    if (kind === 'arch') p = '<path d="M0 158A158 158 0 0 1 316 158V262Q316 270 308 270H8Q0 270 0 262Z"/>';
    else if (kind === 'bridge') { var a = [60, 40, 80][v % 3]; p = '<path d="M8 0H308Q316 0 316 8V' + (118 + a / 4) + 'Q158 ' + (118 - a) + ' 0 ' + (118 + a / 4) + 'V8Q0 0 8 0Z"/><path d="M0 ' + (152 + a / 4) + 'Q158 ' + (152 - a) + ' 316 ' + (152 + a / 4) + 'V262Q316 270 308 270H8Q0 270 0 262Z"/>'; }
    else if (kind === 'sun') { var cx = [158, 104, 212][v % 3]; p = '<circle cx="' + cx + '" cy="100" r="96"/>' + rr(0, 212, W, 58, r); }
    else if (kind === 'capsule') p = v % 2 ? rr(0, 0, W, 124, 62) + rr(0, 146, W, 124, 62) : rr(0, 0, 148, H, 74) + rr(168, 0, 148, H, 74);
    else { var m = v % 2; p = '<path d="' + (m ? 'M8 0H308Q316 0 316 8V180L0 92V8Q0 0 8 0Z' : 'M8 0H308Q316 0 316 8V92L0 180V8Q0 0 8 0Z') + '"/><path d="' + (m ? 'M0 128L316 216V262Q316 270 308 270H8Q0 270 0 262Z' : 'M0 216L316 128V262Q316 270 308 270H8Q0 270 0 262Z') + '"/>'; }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><g fill="#000">' + p + '</g></svg>';
    var u = "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + "')";
    return '-webkit-mask:' + u + ' 0 0/100% 100% no-repeat;mask:' + u + ' 0 0/100% 100% no-repeat;';
  }
  /* 마감 채움: 종이 마감은 단색, 무늬 마감은 홀로 무늬 + 바탕 그라데이션 (실험실도 같은 걸 씀) */
  IB.finishFill = function (look) {
    look = look || {}; var fname = look.finish || '블랙 크롬', holo = look.holo || '';
    return look.paper ? look.bg : PATBG.indexOf(fname) >= 0 && holo ? (/\)\s*[^,]*$/.test(holo) && !/,#[0-9a-f]+$/i.test(holo) ? holo + ',' + look.bg : holo) : look.bg;
  };
  function displayedTitle(o) { return o.detail?.privateTitle || o.title || ''; }
  /* 발급 카드 디자인 = 실험실 '수학·다각형' + '카드마다 해시' 테두리(Hans 결정).
     카드마다 같은 결과: 규칙 번호 · 제목 · 일련번호로 시드를 만듦(이름은 공유 링크에서 가려지므로 뺌 → 링크에서도 같은 그림).
     LabDesign(lab/design.js 등)이 있는 페이지에서만. 없으면 예전 모양 창 */
  function hashOf(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(s) { var a = hashOf(s); return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  IB.issueDesign = function (o) {
    var look = o.look || {}, title = o.detail && o.detail.privateTitle ? o.title : (o.title || '');
    var key = (o.rid || '') + '|' + title + '|' + (look.serial || 0), seed = 'issue|' + hashOf(key);
    var d = window.LabDesign.design({ seed: seed, mode: '3', fam: null, cert: '' }, hashOf(key + '|slot') % 100, { id: o.rid || 'X', name: title }, rngOf, null);
    var edge = o.edge != null ? o.edge : (hashOf(seed + '|edgeOn') % 2 === 0 ? 1 + hashOf(seed + '|edge') % 10 : 0);
    var c = d.colors || [];
    return { art: d.art, artBg: d.bg, paper: { bg: d.bg, ink: d.ink }, edge: edge, titleFirst: true, foot2: true,
      labFx: { kind: d.kind, hue: d.hue, tex: window.CardFx ? window.CardFx.texFor(seed) : 'plain', lo: c[2], hi: c[0], mid: c[1] } };
  };
  function ticketHtml(o) {
    if (o.art == null && IB.labArtwork && /^C\d{2,3}$/.test(o.rid || '')) {
      o = Object.assign({}, o, IB.labArtwork.badge(o));
    }
    var look = o.look || {}, dc = DOCS[o.type] || DOCS['인증서'], type = DOCS[o.type] ? o.type : '인증서';
    var fname = look.finish || '블랙 크롬', paper = !!look.paper, holo = look.holo || '';
    var bg = IB.finishFill(look);
    var serial = look.serial || 0, no = String(serial).padStart(7, '0'), rid = o.rid || '';
    var name = o.name || '', nameSize = name.length > 8 ? 24 : name.length > 5 ? 30 : 36;
    var ink = INK[type], stamp = IB.lang && IB.lang !== 'ko' ? T('도장 ' + dc.stamp) : dc.stamp;
    var title = displayedTitle(o);
    var titleHtml = o.detail?.privateTitle ? '<span data-snap-text="' + esc(o.title) + '">' + esc(title) + '</span>' : esc(title);
    var label = o.issuer + ' 발급 ' + dc.name.replace(/ /g, '') + ' · ' + title + ' · ' + name;
    var tid = 't' + (++uid); (IB._t = IB._t || {})[tid] = o;
    /* 선택: o.edge 1~10이면 티켓 테두리 풀의 모양(실험용). 없으면 단순 둥근 모서리 */
    var ed = o.edge > 0 ? EDGES[Math.min(10, o.edge) - 1] : null, edStyle = ed ? 'border-radius:' + ed.radius + ';' +
      (ed.mask ? '-webkit-mask:' + ed.mask + ';mask:' + ed.mask + ';' + (ed.i ? '-webkit-mask-composite:source-in;mask-composite:intersect;' : '') : '') + (ed.clip ? 'clip-path:' + ed.clip + ';' : '') : '';
    /* 선택: o.art(그림 HTML)가 있으면 종류별 모양 창 대신 그 그림 (실험용) */
    /* 부제(o.sub): 짧은 공개 문구. 숫자와 정해진 낱말만이라 저장 이미지와 링크에도 나감. 한 줄 설명은 오른쪽 상세에만 */
    var subHtml = o.sub ? '<div class="tc-sub">' + esc(o.sub) + '</div>' : '';
    var artHtml = o.art != null ? '<div class="tc-art tc-gen" style="background:' + (o.artBg || bg) + '">' + o.art + '</div>'
      : '<div class="tc-art" style="background:' + bg + ';' + shapeMask(SHAPE[type], serial + (rid.length ? rid.charCodeAt(rid.length - 1) : 0)) + '"><i class="tc-grain"></i></div>';
    return '<div class="tk3d tk-simple' + (o.compact ? ' tk-compact' : '') + (ed && (ed.mask || ed.clip) ? ' tk-cut' : '') + '" data-tid="' + tid + '"><i class="tk-sh" aria-hidden="true"></i>' +
      '<div class="tkx tk-card' + (o.print ? ' tc-printed' : '') + '" role="img" aria-label="' + esc(label) + '" style="--ink:' + (o.paper && o.paper.ink || ink) + ';' + (o.paper ? 'background:' + o.paper.bg + ';' : '') + edStyle + '">' +
        /* 선택: o.print = 카드 전체에 깔리는 인쇄 무늬 (실험용) */
        (o.print ? '<div class="tc-print" aria-hidden="true">' + o.print + '</div>' : '') +
        '<div class="tk-sheen"></div><div class="tk-glare"></div>' + artHtml +
        (o.titleFirst
          /* 실험용: 문서 이름이 크게, 받는 사람 이름이 아래 작게 */
          ? '<div class="tc-name tc-name2 tk-title" style="font-size:' + (title.length > 12 ? 23 : title.length > 8 ? 27 : title.length > 5 ? 31 : 35) + 'px">' + titleHtml + '</div><div class="tc-title tk-name">' + esc(name) + '</div>' + subHtml
          : '<div class="tc-name tk-name" style="font-size:' + nameSize + 'px">' + esc(name) + '</div><div class="tc-title tk-title">' + titleHtml + '</div>') +
        (o.foot2
          /* 실험용 아래 줄: 왼쪽 이방뭐야 · 발급번호, 오른쪽 기관 로고만 */
          ? '<div class="tc-foot tc-foot2"><div class="tc-brand"><span class="tk-mono">' + T('제 2026-{no}호', { no: no }) + '</span><b role="img" aria-label="이방뭐야">' + (IB.mark ? IB.mark(30) : '이방뭐야') + '</b></div>' +
            '<div class="tc-logo">' + IB.issuerLogo(o.issuer, 40, o.issuerName || o.issuer) + '</div>'
          : '<div class="tc-foot">' +
          '<div class="tc-left"><div class="tk-stamp"><div><b data-no-i18n style="font-size:' + (stamp.length >= 5 ? 9.5 : stamp.length === 4 ? 11 : 13) + 'px;letter-spacing:' + (stamp.length >= 4 ? 0 : 1) + 'px">' + stamp + '</b><i class="tk-mono">' + esc(rid) + '</i></div></div>' +
            '<div class="tc-tag"><b>' + esc(T(dc.stamp)) + '</b><i aria-hidden="true"></i><span class="tk-mono">' + T('제 2026-{no}호', { no: no }) + '</span></div></div>' +
          '<div class="tc-iss">' + IB.issuerLogo(o.issuer, 18) + '<span>' + esc(o.issuerName || C(o.issuer)) + '</span></div>') +
        '</div>' +
        (dc.notice ? '<div class="tc-notice">' + dc.notice + '</div>' : '') +
      '</div></div>';
  }
  /* 발급 카드: 실험실 디자인(그림 · 종이 · 테두리 · 제목 먼저 · 아래 줄)을 입히고, 질감 · 반사(card-fx.js)를 덧씌움 */
  IB.ticket = function (o) {
    if (o.art == null && !o.oldArt && window.LabDesign) {
      try { o = Object.assign({}, o, IB.issueDesign(o)); } catch (e) {}
    }
    var html = ticketHtml(o);
    return o.labFx && window.CardFx ? window.CardFx.fx(html, o) : html;
  };

  /* ---------- 오른쪽 정보판: 문서 종류마다 다른 그래프 ---------- */
  var pct = function (v) { return Math.round(v * 100) + '%'; };
  function me(d) { return (d.ranks || []).filter(function (x) { return x.me; })[0] || null; }
  function sorted(d) { var R = (d.ranks || []).filter(function (x) { return num(x.v) != null; }).slice(); R.sort(function (a, b) { return d.lower ? a.v - b.v : b.v - a.v; }); return R; }
  function mainNum(o) { var d = o.detail || {}, m = me(d); if (m && num(m.v) != null) return { v: num(m.v), u: d.unit || '' }; var s = (o.stats || [])[0]; if (!s) return null; var x = /(-?[\d,.]+)\s*(.*)$/.exec(String(s[1])); return x ? { v: parseFloat(x[1].replace(/,/g, '')), u: x[2] } : null; }
  function bigNum(o, cls) { var n = mainNum(o); if (!n) return ''; return '<div class="ti-big ' + (cls || '') + '"><b data-count>' + show(n.v, '') + '</b><span>' + esc(n.u) + '</span></div>'; }
  /* 표창장: 시상대 */
  function podium(o) {
    var d = o.detail || {}, R = sorted(d); if (R.length < 2) return bigNum(o);
    var top = R.slice(0, 3), max = Math.max.apply(null, top.map(function (x) { return d.lower ? 1 / Math.max(x.v, 1e-6) : x.v; })) || 1;
    var order = top.length === 3 ? [1, 0, 2] : [1, 0], a = R[0], b = R[1];
    var gap = d.lower ? (a.v ? b.v / a.v : 0) : (b.v ? a.v / b.v : 0);
    return '<div class="ti-viz ti-podium">' + order.map(function (k) {
      var x = top[k]; if (!x) return ''; var h = (d.lower ? 1 / Math.max(x.v, 1e-6) : x.v) / max;
      return '<div class="pd' + (x.me ? ' me' : '') + '" style="--h:' + Math.max(0.3, h).toFixed(3) + ';--d:' + (k === 0 ? 0.5 : k * 0.18) + 's"><span class="pd-n">' + esc(x.name) + '</span><b>' + show(x.v, d.unit) + '</b><i><em>' + (k + 1) + '</em></i></div>';
    }).join('') + '</div>' +
      (gap > 1 ? '<p class="ti-line">' + T('2위 {name}보다 {x}배', { name: esc(b.name), x: (Math.round(gap * 10) / 10) }) + (gap >= 3 ? ' · ' + T('사실상 독주') : '') + '</p>' : a.v === b.v ? '<p class="ti-line">' + T('공동 1위') + '</p>' : '');
  }
  /* 칭호: 방 전체에서 내 몫 (도넛) */
  function share(o) {
    var d = o.detail || {}, R = sorted(d), m = me(d); if (R.length < 2 || !m || d.lower) return bigNum(o);
    var sum = R.reduce(function (s, x) { return s + Math.max(0, num(x.v)); }, 0); if (!sum) return bigNum(o);
    var f = Math.max(0, m.v) / sum, C2 = 2 * Math.PI * 52, others = R.filter(function (x) { return !x.me; }).slice(0, 3);
    return '<div class="ti-viz ti-share"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="52" class="s0"/><circle cx="64" cy="64" r="52" class="s1" style="--c:' + C2.toFixed(1) + ';--f:' + (C2 * (1 - f)).toFixed(1) + '"/></svg>' +
      '<div class="sh-c"><b data-count>' + Math.round(f * 100) + '</b><span>%</span></div>' +
      '<div class="sh-l"><p>' + T('방 전체 기록 중 {name}의 몫', { name: esc(m.name) }) + '</p>' +
      others.map(function (x) { return '<div><span>' + esc(x.name) + '</span><b>' + pct(Math.max(0, x.v) / sum) + '</b></div>'; }).join('') + '</div></div>';
  }
  /* 인증서: 기준선을 넘기는 막대 */
  function pass(o) {
    var d = o.detail || {}, m = me(d), thr = num(d.thr), n = mainNum(o); if (thr == null || !n) return bigNum(o) + ranks(d, o.name);
    var v = n.v, ratio = d.lower ? (v ? thr / v : 3) : v / thr, scale = Math.max(v, thr) * 1.15 || 1;
    return '<div class="ti-viz ti-pass"><div class="ps-row"><b data-count>' + show(v, '') + '</b><span>' + esc(d.unit || n.u) + '</span><em class="ps-stamp">PASS</em></div>' +
      '<div class="ps-bar"><i style="--w:' + (Math.min(v, scale) / scale).toFixed(3) + '"></i><s style="left:' + (thr / scale * 100).toFixed(1) + '%"><span>' + T('기준') + ' ' + show(thr, d.unit) + '</span></s></div>' +
      '<p class="ti-line">' + (d.lower ? T('기준보다 {x}배 빠름', { x: Math.round(ratio * 10) / 10 }) : T('기준의 {x}배', { x: ratio >= 10 ? '10+' : Math.round(ratio * 10) / 10 })) + '</p></div>' + ranks(d, o.name);
  }
  /* 진단서: 모니터 + 중증도 */
  function monitor(o) {
    var d = o.detail || {}, n = mainNum(o), sev = 1 + ((o.look && o.look.serial) || 0) % 5;
    var path = 'M0 40H40L48 40L54 14L62 64L70 30L76 40H120L128 40L134 8L142 70L150 26L156 40H200L208 40L214 18L222 60L230 34L236 40H320';
    return '<div class="ti-viz ti-monitor"><svg viewBox="0 0 320 80" preserveAspectRatio="none" aria-hidden="true"><path class="ecg" d="' + path + '"/><path class="ecg2" pathLength="400" d="' + path + '"/></svg>' +
      '<div class="mn-read"><div><span>' + T('수치') + '</span><b data-count>' + (n ? show(n.v, '') : '–') + '</b><small>' + esc(n ? (d.unit || n.u) : '') + '</small></div>' +
      '<div><span>' + T('중증도') + '</span><div class="mn-sev">' + [1, 2, 3, 4, 5].map(function (k) { return '<i class="' + (k <= sev ? 'f' : '') + '" style="--k:' + k + '"></i>'; }).join('') + '</div><small>' + sev + ' / 5</small></div></div></div>' + ranks(d, o.name);
  }
  /* 고발장: 용의자 라인업 */
  function lineup(o) {
    var d = o.detail || {}, R = (d.ranks || []).filter(function (x) { return num(x.v) != null; }); if (R.length < 2) return bigNum(o, 'red');
    var max = Math.max.apply(null, R.map(function (x) { return x.v; })) || 1;
    return '<div class="ti-viz ti-lineup"><div class="lu-grid">' + R.slice(0, 6).map(function (x, k) {
      return '<div class="lu' + (x.me ? ' me' : '') + '" style="--h:' + Math.max(0.12, x.v / max).toFixed(3) + ';--d:' + (k * 0.08).toFixed(2) + 's"><i></i><b>' + show(x.v, '') + '</b><span>' + esc(x.name) + '</span>' + (x.me ? '<em>' + T('피고발인') + '</em>' : '') + '</div>';
    }).join('') + '</div><p class="ti-line">' + T('단위') + ': ' + esc(d.unit || '건') + '</p></div>';
  }
  var VIZ = { '표창장': podium, '칭호': share, '인증서': pass, '질병': monitor, '고발서': lineup };
  function quoteStack(rows, sceneType, more) {
    var names = window.SceneAwards?.labels[sceneType]?.[1], MAX = /^moment:(?:할부|감정|일정|총무)$/.test(sceneType || '') ? 8 : 5, shown = rows.length > MAX ? rows.slice(0, MAX - 1).concat(rows[rows.length - 1]) : rows, left = more || rows.length - shown.length;
    var prev = '';
    return '<section class="ti-quotes ti-stack' + (shown.length > 5 ? ' many' : '') + '" data-snap-hide><h3 class="recap-label">' + T('본인 발언') + '</h3><ol>' + shown.map(function (r, i) {
      var m = /^(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(r.at || ''), when = m ? (+m[1]) + '월 ' + (+m[2]) + '일' + (m[3] ? ' ' + m[3] : '') : r.at || '', role = names && r.role && names[r.role], same = when === prev; prev = when; if (same) when = '';
      return '<li style="--i:' + i + '">' + (role || when ? '<small>' + (role ? '<b>' + esc(T(role)) + '</b>' : '') + (when ? '<time>' + esc(when) + '</time>' : '') + '</small>' : '') + '<p>' + esc(r.text) + '</p></li>';
    }).join('') + '</ol>' + (left > 0 ? '<span class="ti-stack-more">' + T(more ? '외 {n}일 더' : '외 {n}번 더', { n: left }) + '</span>' : '') + '</section>';
  }
  /* 한 줄이 있는 카드는 원문을 접어 둠: 한눈에 보이는 건 한 줄과 그림 하나 (Hans: 인용이 많으면 안 읽힘) */
  function srcWrap(d, html) {
    if (!html || !(d.report && d.report[0] && d.report[0].h === '한 줄')) return html;
    return '<details class="ti-src" open data-snap-hide><summary>' + T('대화 원문 보기') + '</summary>' + html + '</details>';
  }
  function quoteSection(rows,sceneType,me,more) {
    if (!rows || !rows.length) return '';
    /* 한 사람 말만 모은 인용은 대화방이 아니라 말풍선 더미로 */
    var who = rows[0].who;
    if (rows.every(function (r) { return r.text && r.who === who; })) return quoteStack(rows, sceneType, more);
    /* 대화방처럼 보여 주기 (기기 안에서만, 저장 이미지에서는 빠짐) */
    if (IB.chat && rows.some(function (r) { return r.who; })) {
      var roleNames = window.SceneAwards?.labels[sceneType]?.[1];
      return '<section class="ti-quotes ti-chat" data-snap-hide><h3 class="recap-label">' + T('실제 대화') + '</h3>' + IB.chat(rows, { me: me, roles: roleNames, compact: true }) + '</section>';
    }
    var events = {enter:'입장',leave:'퇴장',photo:'사진 첨부',media:'미디어 첨부'};
    var roles = window.SceneAwards?.labels[sceneType]?.[1];
    return '<section class="ti-quotes" data-snap-hide><h3 class="recap-label">' + T('실제 대화 인용') + '</h3>' +
      rows.map(function (row) {
        if (row.text) return '<div class="ti-quote">' +
          (roles?.[row.role] || row.at ? '<div class="ti-quote-meta"><span>' + esc(T(roles?.[row.role] || '대화 기록')) + '</span>' +
            (row.at ? '<time>' + esc(row.at) + '</time>' : '') + '</div>' : '') +
          '<blockquote>' + esc(row.text) + '</blockquote></div>';
        if (!Object.hasOwn(events, row.event)) return '';
        return '<p class="ti-quote-event"><span>' + T('내보내기 기록') + '</span><b>' + T(events[row.event]) + '</b>' +
          (row.at ? '<time>' + esc(row.at) + '</time>' : row.count ? '<strong>× ' + esc(row.count) + '</strong>' : '') + '</p>';
      }).join('') + '</section>';
  }
  IB.ticketInfo = function (o, opt) {
    opt = opt || {}; var d = o.detail || {}, type = DOCS[o.type] ? o.type : '인증서', dc = DOCS[type], sc = Number(d.score), has = isFinite(sc) && d.score != null;
    var recap = /^C\d{2,3}$/.test(o.rid || '') && IB.recapChart;
    var stats = recap ? (o.stats || []) : (o.stats || []).slice(0, 4);
    /* 그림 위에 숫자 세 개(kpi)를 이미 보여 준 카드는 통계자료를 되풀이하지 않음 */
    var moreStats = d.viz && d.viz.kpi ? [] : recap && IB.recapStatRows ? IB.recapStatRows(stats, d) : stats;
    var statRows = moreStats.length ? (recap ? '<h3 class="recap-label">' + T('통계자료') + '</h3>' : '') + '<div class="ti-stats">' + moreStats.map(function (s) { return '<div' + (recap && /날짜$|^(첫|마지막) 사용일$/.test(s[0]) ? ' class="ti-stat-date"' : '') + '><span>' + esc(recap ? T(s[0]) : s[0]) + '</span><b' + (recap ? '' : ' data-count') + '>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>' : '';
    var sense = (d.report || []).find(function (r) { return r.h === '상식 대조' && r.t; });
    var fact = d.fact ? '<aside class="ti-fact"><b>' + T('알면 좋은 상식') + '</b><p>' + (sense ? '<span data-snap-hide>' + esc(sense.t) + ' </span>' : '') + esc(d.fact) + '</p></aside>' : '';
    return '<div class="ti ti-' + SHAPE[type] + (recap ? ' ti-recap' : '') + '" style="--ink:' + INK[type] + '">' +
      '<div class="ti-hd">' + (o.issuer && IB.issuerBadge ? '<span class="ti-badge">' + IB.issuerBadge(o.issuer, recap ? 40 : 56) + '</span>' : '') +
        '<span class="ti-org"><b>' + esc(o.issuerName || C(o.issuer || '')) + '</b><span>' + esc(T(dc.name.replace(/ /g, ''))) + (IB.issuerTag && o.issuer ? ' · ' + esc(IB.issuerTag(o.issuer)) : '') + '</span></span>' +
        (opt.total ? '<span class="ti-n">' + opt.i + ' / ' + opt.total + '</span>' : '') + '</div>' +
      '<h2 class="ti-title">' + esc(displayedTitle(o)) + '</h2>' +
      '<p class="ti-who">' + esc(o.name || '') + (o.room ? ' · ' + T('{room}에서', { room: esc(o.room) }) : '') + '</p>' +
      (d.report && d.report[0] && d.report[0].h === '한 줄' ? '<p class="ti-line" data-snap-hide>' + (d.report[0].lead ? '<b>' + esc(d.report[0].lead) + ':</b> ' : '') + esc(d.report[0].t) + '</p>' + ((d.carry || o.carry) ? '<p class="ti-carry"><b>' + T('2027년으로 이월') + '</b><span>' + esc(d.carry || o.carry) + '</span></p>' : '') : d.report ? '<dl class="ti-lead" data-snap-hide>' + d.report.filter(function (r) { return r.h !== '상식 대조' && r.h !== '이름'; }).map(function (r) { return '<div><dt>' + esc(T(r.h)) + '</dt><dd>' + esc(r.t) + '</dd></div>'; }).join('') + '</dl>' :
        o.copy || d.privateCopy ? '<p class="ti-copy"' + (d.privateCopy ? ' data-snap-hide' : '') + '>' + esc(d.privateCopy || o.copy) + '</p>' : '') +
      (recap ? '<div class="ti-cols">' + [recap(o.rid, stats, d) + (d.scene && !d.sceneType ? '' : statRows), srcWrap(d, quoteSection(d.quotes, d.sceneType, o.name, d.viz && d.viz.t === 'days' && !/모음/.test(d.sceneType || '') ? d.viz.v.length - (d.quotes || []).length : 0)) + fact].filter(Boolean).map(function (x) { return '<div class="ti-col">' + x + '</div>'; }).join('') + '</div>' : (VIZ[type] || bigNum)(o)) +
      (d.scene && !d.sceneType ? stats.map(function (s) { return '<p class="ti-est ti-scene-date"><b>' + esc(T(s[0])) + '</b> ' + esc(s[1]) + '</p>'; }).join('') : recap ? '' : statRows) +
      (d.crit ? '<div class="ti-crit"><span>' + T(recap ? '판단기준' : '발급 기준') + '</span>' + esc(d.crit) + '</div>' : '') +
      (recap ? '' : '<div class="ti-more">' + streak(d) + compose(d, sc, has) + '</div>') +
      (d.est ? '<p class="ti-est">' + esc(d.est) + '</p>' : '') +
      (dc.notice ? '<p class="ti-est">' + dc.notice + '</p>' : '') +
    '</div>';
  };
  /* 정보판 움직이기: 숫자 올라감, 막대 · 도넛 · 시상대 차오름 */
  IB.infoPlay = function (root) {
    var el = root && root.querySelector('.ti'); if (!el) return;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
    if (reduce) return;
    el.querySelectorAll('[data-count]').forEach(function (b, j) {
      var m = /^([^\d-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/.exec(b.textContent); if (!m) return;
      var to = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = 0; if (!isFinite(to) || !to) return;
      var f = function (v) { return m[1] + v.toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3]; };
      b.textContent = f(0);
      setTimeout(function () { requestAnimationFrame(function st(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - p, 3); b.textContent = f(dec ? Math.round(to * e * Math.pow(10, dec)) / Math.pow(10, dec) : Math.round(to * e)); if (p < 1) requestAnimationFrame(st); }); }, 180 + j * 70);
    });
  };

  /* ---------- 3D 기울임 + 흔들림 ----------
     PC: 마우스를 올린 티켓만 움직임 (마우스 쪽을 바라봄). 나가면 흔들리며 제자리.
         크기·위치는 올릴 때 한 번만 읽고, 움직임은 transform만 바꿈.
     모바일: 목록의 티켓은 작게, 손가락에 반응하지 않음(스크롤 방해 없음).
             톡 누르면 크게 열리는 3D 보기(IB.focus)에서만 끌어서 기울임.
             끌기 방향을 먼저 보고, 세로로 움직이면 스크롤, 가로로 움직이면 기울임. */
  var live = [], running = false, reduce = false, fine = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  var MAX = 11, K = 0.12, D = 0.78;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wake(c) { if (live.indexOf(c) < 0) { live.push(c); c.el.classList.add('tk-live'); } if (!running) { running = true; requestAnimationFrame(step); } }
  function aim(c, px, py) {
    var r = c.rect || (c.rect = c.el.getBoundingClientRect()), u = clamp((px - r.left) / r.width, 0, 1), v = clamp((py - r.top) / r.height, 0, 1);
    /* 상세보기를 펼친 긴 카드는 조금만 기울임 */
    var m = c.el.classList.contains('tk-open') ? Math.min(c.max, 2.5) : c.max;
    c.ty = (u - 0.5) * 2 * m; c.tx = -(v - 0.5) * 2 * m; c.u = u; c.v = v;
  }
  function release(c) { c.tx = 0; c.ty = 0; c.u = 0.5; c.v = 0.5; c.on = false; c.rect = null; wake(c); }
  function step() {
    for (var i = 0; i < live.length; i++) {
      var c = live[i];
      c.vx = (c.vx + (c.tx - c.x) * K) * D; c.vy = (c.vy + (c.ty - c.y) * K) * D; c.x += c.vx; c.y += c.vy;
      var rest = !c.on && Math.abs(c.x) < 0.05 && Math.abs(c.y) < 0.05 && Math.abs(c.vx) < 0.02 && Math.abs(c.vy) < 0.02;
      if (rest || !c.el.isConnected) {
        c.x = c.y = c.vx = c.vy = 0; c.inner.style.transform = ''; if (c.sh) c.sh.style.transform = ''; if (c.glare) { c.glare.style.opacity = ''; c.glare.style.transform = ''; } if (c.sheen) c.sheen.style.transform = '';
        ['--tu', '--tv', '--ta'].forEach(function (k) { c.inner.style.removeProperty(k); });
        c.el.classList.remove('tk-live'); live.splice(i--, 1); continue;
      }
      c.inner.style.transform = 'rotateX(' + c.x.toFixed(2) + 'deg) rotateY(' + c.y.toFixed(2) + 'deg)';
      /* 그림자는 카드와 반대쪽으로 살짝 밀려서 같이 기울어 보이게 */
      if (c.sh) c.sh.style.transform = 'translate3d(' + (-c.y * 1.6).toFixed(1) + 'px,' + (c.x * 1.6).toFixed(1) + 'px,0)';
      var amt = Math.min(1, Math.hypot(c.x, c.y) / c.max);
      if (c.glare) { c.glare.style.transform = 'translate3d(' + ((c.u - 0.5) * 60).toFixed(1) + '%,' + ((c.v - 0.5) * 60).toFixed(1) + '%,0)'; c.glare.style.opacity = (0.1 + amt * 0.5).toFixed(2); }
      if (c.sheen) c.sheen.style.transform = 'translate3d(' + (c.y * -1.2).toFixed(1) + '%,0,0)';
      /* 빛이 닿는 위치 · 기울기 세기를 CSS 변수로 (반사 레이어용) */
      var st = c.inner.style; st.setProperty('--tu', (0.5 + c.y / (2 * c.max)).toFixed(3)); st.setProperty('--tv', (0.5 - c.x / (2 * c.max)).toFixed(3)); st.setProperty('--ta', amt.toFixed(3));
    }
    if (live.length) requestAnimationFrame(step); else running = false;
  }
  function card(el, max) {
    var inner = el.querySelector('.tkx'); if (!inner) return null;
    var zone = el.closest && el.closest('[data-ib-tilt]'); if (zone && !max) max = +zone.getAttribute('data-ib-tilt') || MAX;
    return el._tilt || (el._tilt = { el: el, inner: inner, glare: inner.querySelector('.tk-glare'), sh: el.querySelector('.tk-sh'), sheen: inner.querySelector('.tk-sheen'), x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, u: 0.5, v: 0.5, on: false, max: max || MAX });
  }
  /* 손가락으로 끌어 기울이기 (3D 보기, 단독 인증서 페이지) */
  function touchTilt(el) {
    var c = card(el, 16); if (!c || c.touch) return; c.touch = 1;
    var t0 = null, mode = null;
    el.addEventListener('touchstart', function (e) { if (e.target.closest('button,a')) return; var p = e.touches[0]; t0 = { x: p.clientX, y: p.clientY }; mode = null; c.rect = el.getBoundingClientRect(); }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!t0) return; var p = e.touches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y;
      if (!mode) { if (Math.hypot(dx, dy) < 6) return; mode = Math.abs(dx) > Math.abs(dy) * 0.8 ? 'tilt' : 'scroll'; if (mode === 'tilt') { c.on = true; wake(c); } }
      if (mode !== 'tilt') return;
      e.preventDefault();
      c.ty = clamp(dx / c.rect.width * 60, -c.max, c.max); c.tx = clamp(-dy / c.rect.height * 60, -c.max, c.max);
      c.u = clamp((p.clientX - c.rect.left) / c.rect.width, 0, 1); c.v = clamp((p.clientY - c.rect.top) / c.rect.height, 0, 1);
    }, { passive: false });
    var end = function () { t0 = null; if (mode === 'tilt') release(c); mode = null; };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  function setup(el) {
    if (el._setup) return; el._setup = 1;
    if (el.closest('[data-ib-static]')) return;
    if (fine) {
      var c = card(el); if (!c) return;
      el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; c.rect = el.getBoundingClientRect(); c.on = true; aim(c, e.clientX, e.clientY); wake(c); });
      el.addEventListener('pointermove', function (e) { if (c.on) aim(c, e.clientX, e.clientY); }, { passive: true });
      el.addEventListener('pointerleave', function () { release(c); });
      /* 목록의 카드는 PC에서도 눌러서 크게 보기 (수치 · 그래프는 카드 밖 정보판에) */
      if (el.closest('[data-ib-box]') && !el.closest('[data-ib-solo]')) tapable(el);
      return;
    }
    if (el.closest('[data-ib-solo]')) { touchTilt(el); return; }
    tapable(el);
  }
  /* 작은 카드: 키보드로도 열 수 있게 */
  function tapable(el) {
    el.classList.add('tk-tap');
    if (el.hasAttribute('tabindex')) return;
    var o = IB._t && IB._t[el.dataset.tid];
    el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', (o ? displayedTitle(o) : '인증서') + ' 크게 보기');
  }

  /* ---------- 모바일 3D 보기: 목록의 작은 티켓을 누르면 크게 ---------- */
  var focusEl = null, opener = null;
  IB.focus = function (tid) {
    var o = IB._t && IB._t[tid]; if (!o || focusEl) return;
    opener = document.activeElement;
    focusEl = document.createElement('div'); focusEl.className = 'tk-focus'; focusEl.setAttribute('role', 'dialog'); focusEl.setAttribute('aria-modal', 'true'); focusEl.setAttribute('aria-label', displayedTitle(o) + ' 크게 보기');
    focusEl.innerHTML = '<button type="button" class="tk-focus-x" aria-label="닫기">✕</button><div class="tk-focus-in"><div class="tk-focus-card" data-ib-box data-ib-solo>' + IB.ticket(o) +
      '<div class="tk-focus-acts"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-ib-link>링크 공유</button></div></div>' +
      '<aside class="tk-focus-info">' + IB.ticketInfo(o) + '</aside></div>';
    document.body.appendChild(focusEl); document.documentElement.classList.add('tk-noscroll');
    var t = focusEl.querySelector('.tk3d'); IB.fit(focusEl); setup(t); IB.infoPlay(focusEl.querySelector('.tk-focus-info'));
    requestAnimationFrame(function () { focusEl.classList.add('on'); });
    focusEl.addEventListener('click', function (e) { if (e.target === focusEl || e.target.closest('.tk-focus-x')) history.back(); });
    try { history.pushState({ ibFocus: 1 }, ''); } catch (e) {}
    focusEl.querySelector('.tk-focus-x').focus({ preventScroll: true });
  };
  function closeFocus() { if (!focusEl) return; var f = focusEl; focusEl = null; f.classList.remove('on'); document.documentElement.classList.remove('tk-noscroll'); setTimeout(function () { f.remove(); }, 250);
    if (opener && opener.isConnected) { try { opener.focus({ preventScroll: true }); } catch (e) {} } opener = null; }
  addEventListener('popstate', closeFocus);
  addEventListener('keydown', function (e) {
    if (focusEl && e.key === 'Escape') { history.back(); return; }
    /* 크게 보기 안에서만 Tab이 돌게 */
    if (focusEl && e.key === 'Tab') {
      var f = [].filter.call(focusEl.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || !focusEl.contains(document.activeElement))) { z.focus(); e.preventDefault(); }
      else if (!e.shiftKey && (document.activeElement === z || !focusEl.contains(document.activeElement))) { a.focus(); e.preventDefault(); }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('tk-tap')) { e.preventDefault(); IB.focus(e.target.dataset.tid); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.tk-tap'); if (!t || e.target.closest('button,a')) return;
    IB.focus(t.dataset.tid);
  });

  /* 칸이 360px보다 좁으면 티켓 전체를 비율대로 줄임 (3장 나란히, 모바일 작은 카드) */
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (es) { es.forEach(function (e) { var w = e.contentRect.width, x = e.target.querySelector('.tkx'); if (x && w) x.style.zoom = Math.min(1, w / 360).toFixed(4); }); }) : null;
  IB.fit = function (root) { if (!ro) return; (root || document).querySelectorAll('.tk3d').forEach(function (el) { if (!el._fit) { el._fit = 1; ro.observe(el); } }); };
  IB.tilt = function (root) {
    IB.fit(root);
    if (reduce) { (root || document).querySelectorAll('.tk3d').forEach(function (el) { if (!fine && !el.closest('[data-ib-static],[data-ib-solo]')) tapable(el); }); return; }
    (root || document).querySelectorAll('.tk3d').forEach(setup);
  };
})();
/* 새로 그려진 티켓에 자동으로 기울임 연결 (화면 스크립트를 건드리지 않도록) */
(function () {
  var go = function () { IB.tilt(document); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  var pend = false;
  new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; go(); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
/* 상세보기 펼치기/접기 */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.tk-more-btn'); if (!b) return;
  var t = b.closest('.tk3d'), open = !t.classList.contains('tk-open');
  t.classList.toggle('tk-open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? '접기' : '상세보기';
});
/* 사진 저장 · 링크 공유 버튼 (data-ib-photo / data-ib-link, 가장 가까운 티켓 대상) */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-ib-photo],[data-ib-link]'); if (!b) return;
  var box = b.closest('[data-ib-box]') || b.parentElement, t = box && box.querySelector('.tk3d'); if (!t) return;
  var o = IB._t && IB._t[t.dataset.tid]; if (!o) return;
  if (b.hasAttribute('data-ib-photo')) {
    if (!IB.snap) return; b.disabled = true; var txt = b.textContent; b.textContent = '저장 중…';
    IB.snap(t, { width: 360, filename: 'ibangmwoya-' + (o.look && o.look.serial || 'ticket'), title: o.title })
      .then(function (r) { if (r === 'saved') IB.toast('사진을 저장했어요'); })
      .catch(function () { IB.toast('이 브라우저에서는 사진 저장이 안 돼요. 화면을 캡처해 주세요.'); })
      .then(function () { b.disabled = false; b.textContent = txt; });
  } else {
    if (!IB.certLink) return;
    // 짧은 주소: IB.shortenLink(긴 주소)가 있으면 1.5초까지 기다렸다가 짧은 주소로, 아니면 긴 주소로. 결산 카드도 짧게(Hans 요청)
    var long = IB.certLink(o), wait = IB.shortenLink ? Promise.race([IB.shortenLink(long).catch(function () { return long; }), new Promise(function (r) { setTimeout(function () { r(long); }, 1500); })]) : Promise.resolve(long);
    wait.then(function (url) { return IB.shareLink(url, o.title); })
      .then(function (r) { if (r === 'copied') IB.toast('링크를 복사했어요'); })
      .catch(function () { IB.toast('링크를 만들 수 없어요'); });
  }
});
