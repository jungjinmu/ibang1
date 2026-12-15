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
    C01: milestone('두 글자 응답 기록', [['초성 단독 응답', 10], ['사용일', 3]]),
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
    C03: milestone('사진 제출 기록', [['확인된 사진', 10]]),
    C04: milestone('정산 알림 기록', [['확인된 정산 알림', 1]]),
    C05: timeline('예고부터 후속 관측까지', ['대화량 예고', '같은 사람이 다시 언급'], ['후속 언급까지', '그 사이 메시지']),
    C06: timeline('방문 기록', ['입장', '퇴장'], ['기록상 체류']),
    C07: timeline('화제가 꺾인 순간', ['취침·기상 보고', '다른 참여자가 기술 용어로 반응'], ['반응까지', '경과 시간']),
    C08(facts) {
      const game = facts.has('재확인까지');
      if (!game && !facts.has('답 공개까지')) return null;
      return timeline('대화가 이어진 순서', game ? ['게임 제안', '다른 안건', '시작 재확인'] : ['퀴즈 제안', '다른 참여자의 추측', '출제자가 답 공개'],
        [game ? '재확인까지' : '답 공개까지', '그 사이 메시지'])(facts);
    },
    C09: timeline('지나친 역부터 이동 경과까지', ['역을 지나쳤다고 알림', '같은 사람이 이동 경과 보고'], ['경과 보고까지', '경과 시간']),
    C10(facts) {
      const peak = facts.number('메시지'), average = facts.number('활동일 평균');
      if (peak == null) return null;
      if (average == null) return milestone('최고 영업일 기록', [['메시지', 20]])(facts);
      const scale = Math.max(peak, average) || 1;
      return ['평소와 최고 영업일',
        meter('최고 영업일', facts.text('메시지'), peak, scale) + meter('활동일 평균', facts.text('활동일 평균'), average, scale)];
    }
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

  IB.recapChart = function (id, stats, detail = {}) {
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
