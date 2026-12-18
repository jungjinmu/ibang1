/* 이방뭐야 통계 카드 인포그래픽 (디자인 담당)
   IB.statViz(card) → 카드 앞면에 넣을 작은 그림 HTML. 카드가 이미 가진 숫자만 씀.
   색은 모두 currentColor라 카드 색을 따라감. */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var wrap = function (h, label) { return '<div class="sv" role="img" aria-label="' + esc(label) + '">' + h + '</div>'; };

  // 100% 막대: 강조 구간 + 나머지
  function meter(share, a, b) {
    share = Math.max(0, Math.min(100, +share || 0));
    return '<div class="sv-meter"><i style="--w:' + share.toFixed(1) + '%"></i></div><div class="sv-ends"><span>' + esc(a) + '</span><span>' + esc(b) + '</span></div>';
  }
  // 점 격자: total개 중 on개 채움
  function dots(on, total, cols, size) {
    var s = '', r = size || 3, gap = r * 2 + 2, rows = Math.ceil(total / cols);
    for (var k = 0; k < total; k++) { var x = (k % cols) * gap + r, y = Math.floor(k / cols) * gap + r; s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (k < on ? '' : ' class="off"') + '/>'; }
    return '<svg class="sv-dots" viewBox="0 0 ' + (cols * gap) + ' ' + (rows * gap) + '" preserveAspectRatio="xMinYMin meet">' + s + '</svg>';
  }

  var decimal = function (n, digits) {
    if (n > 0 && n < Math.pow(10, -digits)) return '< ' + Math.pow(10, -digits);
    return n.toLocaleString('ko-KR', {maximumFractionDigits: digits});
  };
  var drawing = function (content, viewBox) {
    return '<svg class="sv-drawing" viewBox="' + (viewBox || '0 0 240 80') +
      '" aria-hidden="true" fill="currentColor">' + content + '</svg>';
  };
  // A display scenario, not battery telemetry. Each hour uses 10% of one full charge.
  IB.estimateChatBattery = function (minutes) {
    return Math.round(minutes / 60 * 10);
  };
  function reference(c) {
    switch(c.kind){
      case 'total': return {label:'아파트 약',value:decimal(c.stackMeters / 3, 0)+'층',unit:'층당 3m 기준'};
      case 'word': return {label:'하루 평균 약',value:decimal(c.count / c.observedDays, 1)+'회',unit:'대화 기록 '+fmt(c.observedDays)+'일 기준'};
      case 'continuous': return {label:'1분에 약',value:decimal(c.count / c.minutes, 1)+'개',unit:'예상 배터리 소모 약 '+IB.estimateChatBattery(c.minutes)+'%p'};
      case 'longest': {
        var seconds=Math.round(c.v / 5);
        var duration=seconds>=60?Math.floor(seconds/60)+'분 '+seconds%60+'초':seconds+'초';
        return {label:'음성 메시지로 읽으면',value:'약 '+duration,displayValue:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
      }
      case 'median':
        return c.longestChars>0&&c.median>0
          ? {label:'최장 말풍선 1개에',value:'약 '+decimal(c.longestChars / c.median,1)+'개',unit:'평소 말풍선(중앙값) 기준'}
          : {label:'20자 채팅 한 줄의',value:'약 '+decimal(c.median / 20,1)+'줄',unit:'1줄 20자 가정'};
      case 'silence': return {label:'어벤져스: 엔드게임',value:'약 '+decimal(c.minutes / 181, 1)+'회',unit:'1회 3시간 1분 기준'};
      default: return {label:'운동장 약',value:decimal(c.lineMeters / 400, 1)+'바퀴',unit:'400m 트랙 기준'};
    }
  }
  IB.statComparison = reference;
  function comparison(c, art) {
    var info = reference(c);
    return wrap('<div class="sv-comparison">'+art+'<div class="sv-reading"><span>'+info.label+
      '</span><strong>'+esc(info.displayValue||info.value)+'</strong>'+(info.unit?'<small>'+esc(info.unit)+'</small>':'')+'</div></div>',
      info.label+' '+info.value+(info.unit?' · '+info.unit:''));
  }
  function infographic(label, content, viewBox = '0 0 240 100') {
    return '<div class="sv review-viz" role="img" aria-label="' + label +
      '"><svg viewBox="' + viewBox + '" aria-hidden="true">' + content + '</svg></div>';
  }

  function tower() {
    const bubbles = Array.from({ length: 7 }, (_, i) => {
      const x = 13 + i % 2 * 5;
      const y = 8 + i * 13;
      const width = 42 + i * 2;
      // The bubble and tail form a single contour so their color and alpha stay identical.
      const shape = 'M4 0h' + (width - 8) + 'q4 0 4 4v2q0 4-4 4H15l-8 3v-3H4Q0 10 0 6V4Q0 0 4 0Z';
      return '<path transform="translate(' + x + ' ' + y + ')" d="' + shape + '" opacity="' +
        (0.48 + i * 0.075).toFixed(3) + '"/>';
    }).join('');
    return '<svg class="sv-drawing" viewBox="0 0 112 104" aria-hidden="true">' + bubbles +
      '<path class="sv-outline" d="M100 10v84M96 15l4-5 4 5m-8 74 4 5 4-5M8 100h100"/>' +
      '<path class="sv-outline" d="M72 96V57h15v39m-11-32h7m-7 6h7m-7 6h7m-7 6h7m-7 6h7"/></svg>';
  }

  function runningTrack() {
    const lanes = Array.from({ length: 4 }, (_, i) =>
      '<rect class="sv-outline" x="' + (8 + 6 * i) + '" y="' + (20 + 6 * i) +
      '" width="' + (112 - 12 * i) + '" height="' + (64 - 12 * i) + '" rx="' + (32 - 6 * i) + '"/>'
    ).join('');
    return '<svg class="sv-drawing" viewBox="0 0 128 104" aria-hidden="true">' + lanes +
      '<path class="sv-outline" d="M74 66v18"/></svg>';
  }

  function chickenBox() {
    const drumstick = '<path d="M-6 51v14l-4 3a5 5 0 0 0 6 8l4-3 4 3a5 5 0 0 0 6-8l-4-3V51"/>' +
      '<path class="review-chicken-crust" d="M-19 8C-23 13-24 19-22 24c-4 5-4 10-1 15 1 6 6 9 11 11' +
      ' 2 5 7 8 12 6 7 3 13-2 15-7 7-3 10-8 9-14 3-6 2-12-2-16 1-6-3-11-8-13C7-1 0-2-6 1c-5-1-10 2-13 7Z"/>' +
      '<path class="review-chicken-texture" d="m-13 17 3-2m14 8 3 2m-18 10 2 3m20 4 3-3m-8-26 2 1"/>';
    return infographic('바삭한 닭다리 두 개가 담긴 치킨 상자',
      '<g class="review-chicken" stroke-linecap="round" stroke-linejoin="round">' +
      '<g transform="translate(92 13) rotate(-15) scale(.86)">' + drumstick + '</g>' +
      '<g transform="translate(148 6) rotate(16)">' + drumstick + '</g>' +
      '<path class="review-chicken-crust" d="M67 83h106l-9 23q-2 7-10 7H86q-8 0-10-7Z"/>' +
      '<path class="review-chicken-texture" d="M72 91h96m-65 8 8 5 9-5 9 5 8-5"/>' +
      '<path d="m53 34 7 4m-8 11 7-1m122-20-6 5m11 8h-8" fill="none"/>' +
      '</g>', '30 0 180 120');
  }

  function celebrityMark() {
    return infographic('굵은 골뱅이와 양옆의 강조선',
      '<g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M145 84a41 41 0 1 1 17-35c0 14-7 23-16 23-7 0-10-5-9-12l5-23"/>' +
      '<ellipse cx="122" cy="51" rx="15" ry="19" transform="rotate(24 122 51)"/>' +
      '<path stroke-width="3.5" d="m67 28-12-8m9 24H49m16 15-9 6m116-38 12-8m-8 25h15m-16 15 9 6"/>' +
      '</g>', '24 -5 192 110');
  }

  function laughterLength(meters) {
    const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
    const scale = Math.max(120, meters) * 1.04;
    const markers = [['버스', 12], ['수영장', 50], ['달리기', 100]];
    const ticks = markers.map(([label, length]) =>
      '<span class="review-ruler-tick" style="--position:' + (length / scale * 100).toFixed(2) + '%">' +
      '<b></b>' + label + '<small>' + length + 'm</small></span>'
    ).join('');

    const poolCount = meters / 50;
    const visiblePools = Math.min(4, Math.ceil(poolCount));
    const poolIcons = Array.from({ length: visiblePools }, (_, i) => {
      const width = 52 * Math.max(0, Math.min(1, poolCount - i));
      return '<g transform="translate(' + (5 + i * 60) + ' 5)" fill="none" stroke="currentColor" stroke-width="2">' +
        '<rect width="52" height="28" rx="5" opacity=".62"/>' +
        '<rect width="' + width.toFixed(2) + '" height="28" rx="4" fill="currentColor" opacity=".28" stroke="none"/>' +
        '<path d="M8 9q4-4 9 0t9 0t9 0t9 0M8 19q4-4 9 0t9 0t9 0t9 0" opacity=".8"/>' +
        '</g>';
    }).join('');
    const more = poolCount > visiblePools ? '<text x="249" y="22" font-size="18">+</text>' : '';
    const iconWidth = visiblePools * 60 + (more ? 23 : 2);
    const comparison = '50m 수영장 약 ' + format.format(poolCount) + '개 길이';
    const scaleLabel = '길이 비교. ' + markers.map(([label, length]) => label + ' ' + length + 'm').join(', ');
    return '<div class="sv review-laugh">' +
      '<div class="review-ruler" role="img" aria-label="' + scaleLabel + '">' +
      '<div class="review-ruler-bar"><span style="--length:' + (meters / scale * 100).toFixed(2) + '%"></span></div>' + ticks + '</div>' +
      '<div class="review-pool">' +
      '<svg viewBox="0 0 ' + iconWidth + ' 38" aria-hidden="true">' + poolIcons + more + '</svg>' +
      '<strong>' + comparison + '</strong></div></div>';
  }

  function bellCurve(topPercent) {
    const points = Array.from({ length: 241 }, (_, i) => {
      const z = (i - 120) / 30;
      const density = Math.exp(-z * z / 2);
      return { x: 12 + i * 0.9, y: 75 - 59 * density, density };
    });
    let tail = 0;
    let cut = points.length - 1;
    const target = points.reduce((sum, point) => sum + point.density, 0) * topPercent / 100;
    while (cut > 0 && tail < target) tail += points[cut--].density;
    const coords = ({ x, y }) => x.toFixed(1) + ' ' + y.toFixed(1);
    const line = (list) => list.map(coords).join('L');
    const { x, y } = points[cut];
    return infographic('정규분포에서 오른쪽 꼬리 상위 ' + topPercent + '%',
      '<path d="M' + line(points.slice(cut)) + 'L228 75H' + x + 'Z" opacity=".30"/>' +
      '<path class="sv-outline" d="M' + line(points) + 'M12 75H228"/>' +
      '<path class="sv-outline" d="M' + x + ' ' + y + 'V75" stroke-dasharray="3 4"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="3"/>' +
      '<text x="228" y="94" text-anchor="end">상위 ' + topPercent + '%</text>');
  }

  function weekHistogram(days, esc) {
    const max = Math.max(1, ...days.map(({ chars }) => chars));
    const format = new Intl.NumberFormat('ko-KR');
    const bars = days.map(({ date, chars }, i) => {
      const x = 12 + i * 31;
      const height = 55 * chars / max;
      const tick = '<text x="' + (x + 15) + '" y="92" text-anchor="middle"' +
        (i === 3 ? ' font-weight="900"' : '') + '>' + esc(date) + '</text>';
      if (chars == null) return '<path class="sv-outline" d="M' + (x + 11) + ' 67h8"/>' + tick;
      return '<rect x="' + x + '" y="' + (75 - height) + '" width="30" height="' + height +
        '" opacity="' + (i === 3 ? 1 : 0.36) + '"><title>' + esc(date) + ' · ' +
        format.format(chars) + '자</title></rect><text x="' + (x + 15) + '" y="92" text-anchor="middle"' +
        (i === 3 ? ' font-weight="900"' : '') + '>' + esc(date) + '</text>';
    }).join('');
    const labels = days.map(({ date, chars }) => date + ' ' + (chars == null ? '관측 범위 밖' : format.format(chars) + '자'));
    return infographic('최다 활동일 전후 7일 글자 수. ' + esc(labels.join(', ')),
      '<path class="sv-outline" d="M12 75H228"/>' + bars);
  }

  IB.statViz = function (c) {
    switch (c.kind) {
      case 'total': return comparison(c, tower());
      case 'chars': return comparison(c, runningTrack());
      case 'settlement': return chickenBox();
      case 'shortLong': {
        var sizes=[c.short,c.middle,c.long];
        return wrap('<div class="sv-split">'+sizes.map(function(v,i){return '<i style="width:'+v+'%;opacity:'+([1,.45,.2][i])+'"></i>';}).join('')+'</div><div class="sv-legend"><span>단답 '+decimal(c.short,1)+'%</span><span>중간 '+decimal(c.middle,1)+'%</span><span>장문 '+decimal(c.long,1)+'%</span></div>','메시지 길이별 비율');
      }
      case 'opening': { // 1년 365칸 중 지난 날
        var d = Math.min(365, c.dplus || 0);
        return wrap(dots(d, 365, 37, 3.2) + '<div class="sv-ends"><span>1월 1일</span><span>' + d + ' / 365일</span></div>', '1년 365일 중 ' + d + '일');
      }
      case 'peakPeriod': {
        if (c.period !== 'month') return c.days ? weekHistogram(c.days, esc) : '';
        var maxChars=Math.max(1,...c.monthlyChars), peakMonth=Number.parseInt(c.label,10);
        var months=c.monthlyChars.map(function(value,index){
          var h=value / maxChars * 54, x=6+index*19;
          return '<rect x="'+x+'" y="'+(61-h)+'" width="12" height="'+h+'" rx="2" opacity="'+(index+1===peakMonth?1:.36)+'"/>'+
            '<text x="'+(x+6)+'" y="76" text-anchor="middle" font-size="8">'+(index+1)+'</text>';
        }).join('');
        return wrap(drawing('<path class="sv-outline" d="M4 61h231"/>'+months),c.label+' 글자 수가 가장 많았던 달');
      }
      case 'photoDay': {
        var camera='<g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">'+
          '<path d="M85 25h15l7-10h26l7 10h15a9 9 0 0 1 9 9v27a9 9 0 0 1-9 9H85a9 9 0 0 1-9-9V34a9 9 0 0 1 9-9Z"/>'+
          '<circle cx="120" cy="47" r="14"/></g>';
        return wrap(drawing(camera)+meter(c.share,'이날 촬영 '+fmt(c.total)+'장','전체의 '+decimal(c.share,1)+'%'),'사진이 가장 많았던 날');
      }
      case 'laugh': return laughterLength(c.meters);
      case 'photos': { // 폴라로이드 더미
        var n2 = Math.min(5, Math.max(2, Math.ceil(Math.log10((c.total || 1) + 1) * 2))), s2 = '';
        for (var j = 0; j < n2; j++) s2 += '<g transform="translate(' + (16 + j * 34) + ' ' + (20 + (j % 2) * 8) + ') rotate(' + ((j % 2 ? 7 : -6) + j) + ')"><rect width="58" height="66" rx="3" class="pol"/><rect x="5" y="5" width="48" height="44" class="pic"/></g>';
        return wrap('<svg class="sv-pol" viewBox="0 0 230 110">' + s2 + '</svg>', '사진 ' + fmt(c.total) + '장');
      }
      case 'drip': { // 반응한 사람 수만큼 웃는 얼굴
        var k2 = Math.min(12, c.count || 0), f = '';
        for (var q = 0; q < k2; q++) f += '<span class="sv-face" style="animation-delay:' + (q * 0.08) + 's">ㅋ</span>';
        return wrap('<div class="sv-faces">' + f + '</div><div class="sv-ends"><span>2분 안에 웃은 사람</span><span>' + c.count + '명</span></div>', c.count + '명 반응');
      }
      case 'continuous':
        return comparison(c,drawing('<circle class="sv-outline" cx="53" cy="50" r="39"/><path class="sv-outline" d="M53 18v7m32 25h-7M53 82v-7M21 50h7m25 0V31m0 19 17 10"/><circle cx="53" cy="50" r="4"/>','0 0 106 100'));
      case 'silence':
        return comparison(c,drawing('<rect class="sv-outline" x="7" y="20" width="100" height="66" rx="10"/><path class="sv-outline" stroke-dasharray="5 6" d="M17 29h80m-80 48h80"/><path d="M47 38l24 15-24 15z"/>','0 0 114 106'));
      case 'longest':
        return comparison(c,drawing('<rect class="sv-outline" x="4" y="28" width="110" height="48" rx="19"/><circle cx="26" cy="52" r="12"/><path fill="#ffeedb" d="M23 46l8 6-8 6z"/><path class="sv-outline" d="M46 49v6m7-10v14m7-23v32m7-25v18m7-30v42m7-26v10m7-13v16m7-23v30m7-18v6"/>','0 0 118 104'));
      case 'median':
        return comparison(c,drawing('<rect class="sv-outline" x="9" y="13" width="101" height="41" rx="12"/><path class="sv-outline" d="M25 54v8l10-8m-10-28h68m-68 8h61m-61 8h44"/><rect x="13" y="71" width="19" height="15" rx="5"/><rect x="38" y="71" width="19" height="15" rx="5"/><rect x="63" y="71" width="19" height="15" rx="5"/><circle cx="91" cy="79" r="1.5"/><circle cx="98" cy="79" r="1.5"/><circle cx="105" cy="79" r="1.5"/>','0 0 117 100'));
      case 'word':
        return comparison(c,drawing('<rect class="sv-outline" x="13" y="23" width="84" height="67" rx="10"/><path class="sv-outline" d="M13 41h84M33 16v15m43-15v15"/><path d="M35 53h15v12H39l-5 8v-8zm24 0h15v12H63l-5 8v-8z"/>','0 0 110 106'));
      case 'tagged': return celebrityMark();
      case 'percentile': return bellCurve(c.topPercent);
      default: return '';
    }
  };
})();
