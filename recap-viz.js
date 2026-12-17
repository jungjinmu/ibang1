/* Certificate-specific figures based on the structured evidence carried by the card. */
(function () {
  'use strict';
  const IB = window.IB = window.IB || {};
  const escape = value => String(value).replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
  const label = text => escape(IB.t ? IB.t(text) : text);

  function figure(id, title, html) {
    return '<figure class="ti-viz recap-viz" data-recap-chart="' + id + '"><figcaption>' + label(title) + '</figcaption>' + html + '</figure>';
  }

  function meter(name, shown, actual, scale, minimum) {
    const width = actual / scale * 100;
    const marker = minimum == null ? '' : '<s style="--mark:' + (minimum / scale * 100) + '%"></s>';
    const bar = '<div class="recap-track" aria-hidden="true"><i style="--fill:' + width + '%"></i>' + marker + '</div>';
    return '<div class="recap-meter"><div><span>' + label(name) + '</span><b>' + shown + '</b></div>' + bar +
      (minimum == null ? '' : '<small>' + label('기준') + ' ' + minimum + '</small>') + '</div>';
  }

  function milestone(title, metrics) {
    return facts => {
      const bars = metrics.map(([key, minimum]) => {
        const actual = facts.number(key);
        return actual == null ? '' : meter(key, facts.text(key), actual, Math.max(actual, minimum) * 1.18, minimum);
      }).join('');
      return bars ? [title, bars] : null;
    };
  }

  function timeline(title, steps, evidence = []) {
    return facts => [title, '<ol class="recap-timeline">' + steps.map(step => '<li>' + label(step) + '</li>').join('') + '</ol>' +
      '<dl class="recap-evidence">' + evidence.filter(key => facts.has(key)).map(key =>
        '<div><dt>' + label(key) + '</dt><dd>' + facts.text(key) + '</dd></div>').join('') + '</dl>'];
  }

  const charts = {
    C00: milestone('대화 참여 기록', [['메시지', 1]]),
    C02(facts) {
      const ownLabel = facts.has('수상자 사용') ? '수상자 사용' : '본인 사용';
      const total = facts.number('같은 표현이 나온 횟수'), own = facts.number(ownLabel);
      if (!total || own == null || own > total) return null;
      const share = own / total * 100;
      const others = total - own;
      return ['밈 사용 비중', '<div class="recap-split" style="--share:' + share + '%" aria-hidden="true"></div>' +
        '<dl class="recap-evidence recap-legend"><div><dt>' + label(ownLabel) + '</dt><dd>' + own + '</dd></div>' +
        '<div><dt>' + label('다른 참여자 사용') + '</dt><dd>' + others + '</dd></div></dl>'];
    },
    C05: timeline('예고부터 후속 관측까지', ['대화량 예고', '같은 사람이 다시 언급'], ['후속 언급까지', '그 사이 메시지']),
    C06: timeline('방문 기록', ['입장', '퇴장'], ['기록상 체류']),
    C07: timeline('화제가 꺾인 순간', ['취침·기상 보고', '다른 참여자가 기술 용어로 반응'], ['반응까지', '경과 시간']),
    C08(facts) {
      const game = facts.has('재확인까지');
      if (!game && !facts.has('답 공개까지')) return null;
      return timeline('대화가 이어진 순서', game ? ['게임 제안', '다른 안건', '시작 재확인'] : ['퀴즈 제안', '다른 참여자의 추측', '출제자가 답 공개'],
        [game ? '재확인까지' : '답 공개까지', '그 사이 메시지'])(facts);
    },
    C09: timeline('지나친 역부터 이동 경과까지', ['역을 지나쳤다고 알림', '같은 사람이 이동 경과 보고'], ['경과 보고까지', '경과 시간'])
  };
  charts.C17=charts.C02;
  const sceneMetrics=new Set(['장면 경과','확인한 메시지','장면 참여 인원','경과 시간','기록상 체류','같은 표현이 나온 횟수']);
  IB.recapStatRows=(stats,detail)=>window.SceneAwards?.labels[detail.sceneType]&&detail.steps?.length
    ?stats.filter(([key])=>!sceneMetrics.has(key)):stats;

  function sceneChart(id, detail, stats) {
    const story = window.SceneAwards?.labels[detail.sceneType];
    if (!story || !detail.steps?.length) return '';
    const [title, captions] = story;
    const steps = detail.steps.filter(key => Object.hasOwn(captions, key));
    const path = '<ol class="recap-timeline">' + steps.map(key => '<li>' + label(captions[key]) + '</li>').join('') + '</ol>';
    const evidence='<dl class="recap-evidence recap-scene-metrics">' + stats.filter(([key])=>sceneMetrics.has(key))
      .map(([key,value])=>'<div><dt>'+label(key)+'</dt><dd>'+escape(value)+'</dd></div>').join('')+'</dl>';
    return figure(id, title, evidence + path);
  }

  /* 발급 엔진이 잰 숫자만 그림 (viz). 장식용 모양은 없음 */
  function momentChart(id, detail) {
    const v = detail.viz, story = window.SceneAwards?.labels[detail.sceneType]; if (!v || !story) return '';
    const A = 'var(--ti-accent,#F86227)', ends = (a, b) => '<div class="mv-ends"><span>' + a + '</span><span>' + b + '</span></div>';
    const svg = (w, h, inner, alt) => '<svg class="mv" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escape(alt) + '">' + inner + '</svg>';
    const peak = list => list.indexOf(Math.max(...list)), tag = (x, text) => '<text x="' + Math.max(14, Math.min(306, x)).toFixed(1) + '" y="10" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">' + escape(text) + '</text>';
    /* 막대: 가장 높은 칸에 숫자를 적고 색을 줌 */
    const plot = (list, low) => { const max = Math.max(1, ...list), w = 320 / list.length, top = peak(list); return tag((top + .5) * w, list[top]) + list.map((n, i) => '<rect x="' + (i * w + 1.5).toFixed(1) + '" y="' + (104 - n / max * 88).toFixed(1) + '" width="' + (w - 3).toFixed(1) + '" height="' + (n ? Math.max(3, n / max * 88) : 0).toFixed(1) + '" rx="2" fill="' + (i === top ? A : 'currentColor') + '" opacity="' + (i === top ? 1 : low) + '"/>').join(''); };
    let html = '';
    if (v.t === 'two') html = svg(320, 126, plot(v.v, .28) + '<line x1="8" x2="312" y1="116" y2="116" stroke="currentColor" stroke-width="2.5" stroke-dasharray="2 6" stroke-linecap="round" opacity=".5"/><circle cx="8" cy="116" r="8" fill="currentColor"/><circle cx="312" cy="116" r="8" fill="' + A + '"/>' + (v.g ? '<text x="160" y="100" text-anchor="middle" font-size="26" font-weight="900" fill="' + A + '" paint-order="stroke" stroke="var(--ti-card,#fff)" stroke-width="6">' + escape(v.g) + ' ' + label('뒤') + '</text>' : ''), '두 발언 사이의 방 전체 메시지') + ends(label('첫 발언') + ' ' + v.a, label('다음 발언') + ' ' + v.b);
    else if (v.t === 'gap') html = svg(320, 126, plot(v.v, .28) + '<line x1="4" x2="316" y1="116" y2="116" stroke="' + A + '" stroke-width="3" stroke-linecap="round"/>' + (v.p || [0, 1]).map(p => '<circle cx="' + (8 + p * 304).toFixed(1) + '" cy="116" r="7" fill="' + A + '"/>').join(''), '다른 사람들의 메시지와 본인 기록') + ends(v.a, v.b) +
        '<div class="mv-key"><span><i></i>' + label('다른 참여자의 메시지') + '</span><span><i class="me"></i>' + label(v.p ? '본인의 요청' : '본인의 침묵') + '</span></div>';
    else if (v.t === 'days') {
      const on = new Set(v.v), from = Math.floor(v.v[0] / 7), to = Math.max(from + 12, Math.floor(v.v[v.v.length - 1] / 7)), n = to - from + 1, w = 320 / n, size = Math.min(w - 1.2, 16); let cells = '', last = -1, lastX = -40;
      const at = d => new Date(Date.UTC(2026, 0, 1 + d)), name = d => (at(d).getUTCMonth() + 1) + '월 ' + at(d).getUTCDate() + '일';
      for (let k = 0; k < n; k++) { const mo = at((from + k) * 7).getUTCMonth(); if (mo !== last) { last = mo; if (k * w - lastX >= 26 && k * w < 300) { lastX = k * w; cells += '<text x="' + lastX.toFixed(1) + '" y="10" font-size="11" font-weight="800" fill="currentColor" opacity=".7">' + (mo + 1) + '월</text>'; } }
        for (let d = 0; d < 7; d++) { const hit = on.has((from + k) * 7 + d); cells += '<rect x="' + (k * w).toFixed(1) + '" y="' + (18 + d * (size + 2)).toFixed(1) + '" width="' + size.toFixed(1) + '" height="' + size.toFixed(1) + '" rx="' + Math.min(3, size / 4).toFixed(1) + '" fill="' + (hit ? A : 'currentColor') + '" opacity="' + (hit ? 1 : .13) + '"/>'; } }
      html = svg(320, Math.ceil(18 + 7 * (size + 2)), cells, on.size + '일') + ends(label('첫 발언') + ' ' + name(v.v[0]), label('최근 발언') + ' ' + name(v.v[v.v.length - 1]));
    } else if (v.t === 'share') {
      const all = v.v[0] + v.v[1], pct = v.v[0] / all * 100, m = v.m || [], used = m.map((x, i) => x ? i : -1).filter(i => i >= 0);
      html = svg(320, 34, '<rect width="320" height="34" rx="7" fill="currentColor" opacity=".2"/><rect width="' + (pct * 3.2).toFixed(1) + '" height="34" rx="7" fill="' + A + '"/><text x="12" y="23" font-size="15" font-weight="900" fill="#fff">' + Math.round(pct) + '%</text>', Math.round(pct) + '%') +
        '<div class="mv-key"><span><i class="me"></i>' + label('본인') + ' ' + v.v[0] + '</span><span><i></i>' + label('다른 참여자') + ' ' + v.v[1] + '</span></div>' + (used.length > 1 ? '<div class="mv-gapline"></div>' + svg(320, 108, plot(m, .5), '월별 사용 횟수') + ends('1월', '12월') : '');
    } else if (v.t === 'burst') html = svg(320, 106, plot(v.v, .5), '5분마다 보낸 메시지') + ends(label('시작') + ' ' + v.a, label('90분 뒤') + ' ' + v.b);
    else if (v.t === 'bars') {
      const max = Math.max(1, ...v.v), w = 320 / v.v.length, top = peak(v.v), few = v.v.length <= 8;
      html = svg(320, 126, v.v.map((n, i) => { const h = n ? Math.max(4, n / max * 82) : 2, x = (i + .5) * w; return '<rect x="' + (i * w + w * .12).toFixed(1) + '" y="' + (104 - h).toFixed(1) + '" width="' + (w * .76).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="' + (i === top ? A : 'currentColor') + '" opacity="' + (i === top ? 1 : .32) + '"/>' +
        (few || i === top ? '<text x="' + x.toFixed(1) + '" y="' + (98 - h).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">' + escape(n + (v.u || '')) + '</text>' : '') + (few || i === 0 || i === v.v.length - 1 ? '<text x="' + x.toFixed(1) + '" y="121" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" opacity=".75">' + escape(v.l[i] || '') + '</text>' : ''); }).join(''), v.kpi ? v.kpi[0].join(' ') : '');
    } else if (v.t === 'chips') html = '<ol class="mv-chips">' + v.v.map((x, i) => '<li' + (i === v.v.length - 1 ? ' class="me"' : '') + '>' + escape(x) + '</li>').join('') + '</ol>';
    if (html && v.kpi) html = '<div class="mv-kpi">' + v.kpi.map(([k, x]) => '<div><span>' + label(k) + '</span><b>' + escape(x) + '</b></div>').join('') + '</div>' + html;
    if (html && v.note) html += '<p class="mv-note">' + escape(v.note) + '</p>';
    return html ? figure(id, story[0], html) : '';
  }

  IB.recapChart = function (id, stats, detail = {}) {
    const moment = momentChart(id, detail);
    if (moment) return moment;
    const scene = sceneChart(id, detail, stats || []);
    if (scene) return scene;
    if (detail.scene && detail.sceneType !== 'meme_usage') {
      const dates = (stats || []).find(([key]) => key === '대화 날짜')?.[1];
      return dates ? figure(id, '장면이 기록된 날', '<ol class="recap-timeline">' +
        String(dates).split(' · ').map(date => '<li>' + escape(date) + '</li>').join('') + '</ol>') : '';
    }
    const chart = Object.hasOwn(charts, id) && charts[id];
    const values = new Map(stats || []);
    if (!chart || values.has('장면 경과')) {
      const result = timeline('장면 기록', [], ['대화 날짜','장면 경과','장면 참여 인원','확인한 메시지'])({
        has: key => values.has(key), text: key => escape(values.get(key))
      });
      return values.has('확인한 메시지') ? figure(id, ...result) : '';
    }
    const result = chart({
      has: key => values.has(key),
      text: key => escape(values.get(key)),
      number(key) {
        const match = /^([\d,]+(?:\.\d+)?)(?:\s*(?:건|회|명|장|일))?$/.exec(String(values.get(key)));
        if (!match) return null;
        const value = Number(match[1].replace(/,/g, ''));
        return Number.isFinite(value) ? value : null;
      }
    });
    return result ? figure(id, ...result) : '';
  };
})();
