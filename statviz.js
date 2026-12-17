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
      case 'continuous': return {label:'1분에 약',value:decimal(c.count / c.minutes, 1)+'개',unit:'예상 배터리 소모 약 '+IB.estimateChatBattery(c.minutes)+'%p',note:'시간당 10%p 소모 가정'};
      case 'longest': {
        var seconds=Math.round(c.v / 5);
        var duration=seconds>=60?Math.floor(seconds/60)+'분 '+seconds%60+'초':seconds+'초';
        return {label:'음성 메시지로 읽으면',value:'약 '+duration,displayValue:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),unit:'초당 5자 가정'};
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
      '</span><strong>'+esc(info.displayValue||info.value)+'</strong><small>'+esc(info.unit)+'</small>'+(info.note?'<small class="sv-assumption">'+esc(info.note)+'</small>':'')+'</div></div>',
      info.label+' '+info.value+' · '+info.unit+(info.note?' · '+info.note:''));
  }
  function tower() {
    var layers = '';
    for (var i = 0; i < 7; i++) {
      var y = 8 + i * 13, x = 13 + (i % 2) * 5, width = 42 + i * 2;
      layers += '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="10" rx="4" opacity="'+(0.48+i*0.075)+'"/>'+
        '<path d="M'+(x+7)+' '+(y+7)+'v6l8-6Z"/>';
      for (var j = 0; j < 3; j++) layers += '<circle cx="'+(x+17+j*9)+'" cy="'+(y+5)+'" r="1.2" fill="#ffe45c"/>';
    }
    return drawing(layers+'<path class="sv-outline" d="M100 10v84M96 15l4-5 4 5m-8 74 4 5 4-5M8 100h100"/><path class="sv-outline" d="M72 96V57h15v39m-11-32h7m-7 6h7m-7 6h7m-7 6h7m-7 6h7"/>','0 0 112 104');
  }
  function track() {
    var lanes = '<rect x="8" y="20" width="112" height="64" rx="32" opacity=".18"/>';
    for (var i = 0; i < 4; i++) lanes += '<rect class="sv-outline" x="'+(8+i*6)+'" y="'+(20+i*6)+'" width="'+(112-i*12)+'" height="'+(64-i*12)+'" rx="'+(32-i*6)+'"/>';
    return drawing(lanes+'<path class="sv-outline" d="M74 70v14M68 74l5 4-5 4"/><path d="M39 40h24v13H39z"/><path class="sv-outline" d="M38 40v24m-6 0h12"/>','0 0 128 104');
  }
  function graphic(shape, label) {
    return wrap(drawing(shape)+'<div class="sv-legend"><span>'+esc(label)+'</span></div>',label);
  }

  IB.statViz = function (c) {
    switch (c.kind) {
      case 'total': return comparison(c, tower());
      case 'chars': return comparison(c, track());
      case 'settlement': {
        var chickens = Math.floor(c.total / c.price);
        return graphic('<path class="sv-outline" d="M86 23h68l-7 42H93zM79 23h82M102 15h36M103 41h34m-30 10h26"/>','정산액 ÷ 한 마리 가격 = '+fmt(chickens)+'마리');
      }
      case 'shortLong': {
        var sizes=[c.short,c.middle,c.long];
        return wrap('<div class="sv-split">'+sizes.map(function(v,i){return '<i style="width:'+v+'%;opacity:'+([1,.45,.2][i])+'"></i>';}).join('')+'</div><div class="sv-legend"><span>단답 '+decimal(c.short,1)+'%</span><span>중간 '+decimal(c.middle,1)+'%</span><span>장문 '+decimal(c.long,1)+'%</span></div>','메시지 길이별 비율');
      }
      case 'opening': { // 1년 365칸 중 지난 날
        var d = Math.min(365, c.dplus || 0);
        return wrap(dots(d, 365, 37, 3.2) + '<div class="sv-ends"><span>1월 1일</span><span>' + d + ' / 365일</span></div>', '1년 365일 중 ' + d + '일');
      }
      case 'peakPeriod': {
        if (c.period !== 'month' || !c.monthlyChars) {
          return wrap(meter(c.share, c.label, '전체 글자 수의 '+decimal(c.share,1)+'%'), '가장 활발했던 날의 비중');
        }
        var maxChars=Math.max(1,...c.monthlyChars), peakMonth=Number.parseInt(c.label,10);
        var months=c.monthlyChars.map(function(value,index){
          var h=value / maxChars * 54, x=6+index*19;
          return '<rect x="'+x+'" y="'+(61-h)+'" width="12" height="'+h+'" rx="2" opacity="'+(index+1===peakMonth?1:.36)+'"/>'+
            '<text x="'+(x+6)+'" y="76" text-anchor="middle" font-size="8">'+(index+1)+'</text>';
        }).join('');
        return wrap(drawing('<path class="sv-outline" d="M4 61h231"/>'+months),c.label+' 글자 수가 가장 많았던 달');
      }
      case 'photoDay': {
        var camera='<rect class="sv-outline" x="68" y="20" width="104" height="49" rx="9"/>'+
          '<path class="sv-outline" d="M92 20l7-8h42l7 8"/><circle class="sv-outline" cx="120" cy="45" r="17"/>'+
          '<circle cx="120" cy="45" r="8" opacity=".45"/><circle cx="154" cy="32" r="3"/>';
        return wrap(drawing(camera)+meter(c.share,'이날 촬영 '+fmt(c.total)+'장','전체의 '+decimal(c.share,1)+'%'),'사진이 가장 많았던 날');
      }
      case 'laugh': { // 웃음 줄자 vs 랜드마크
        var m = c.meters || 0, marks = [['버스', 12], ['수영장', 50], ['축구장', 105], ['남산타워', 236], ['63빌딩', 250], ['에펠탑', 330], ['롯데타워', 555]];
        var max = Math.max(m, 60) * 1.15, near = marks.filter(function (x) { return x[1] < max; }).slice(-3);
        return wrap('<div class="sv-ruler"><i style="--w:' + (m / max * 100).toFixed(1) + '%"></i>' + near.map(function (x) { return '<span style="left:' + (x[1] / max * 100).toFixed(1) + '%"><b></b>' + x[0] + '</span>'; }).join('') + '</div>', '웃음 길이 ' + m.toFixed(1) + 'm');
      }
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
      case 'tagged':
        return graphic('<text x="120" y="69" text-anchor="middle" font-size="78" font-weight="900">@</text><path class="sv-outline" d="M68 18l-9-6m6 25H52m119-19 9-6m-6 25h13"/>',fmt(c.count)+'번 받은 멘션');
      case 'percentile': return wrap(meter(100 - c.topPercent, '하위', '상위 ' + Math.round(c.topPercent) + '%'), '상위 ' + c.topPercent + '%');
      default: return '';
    }
  };
})();
