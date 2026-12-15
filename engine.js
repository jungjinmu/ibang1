/* 이방뭐야 인증서 발급 엔진 (목업용). 브라우저와 node 둘 다에서 동작. */
(function (root) {
  'use strict';

  // ---------- 공통 유틸 ----------
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const pct = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const fmt = (n) => (typeof n === 'number' ? (Number.isInteger(n) ? n.toLocaleString('ko-KR') : n.toLocaleString('ko-KR', { maximumFractionDigits: 1 })) : n);
  const BASE_DAY = Date.UTC(2026, 0, 1);
  function dayInfo(d) { const dt = new Date(BASE_DAY + d * 86400000); return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, da: dt.getUTCDate(), wd: dt.getUTCDay() }; }
  const dateLabel = (d) => { const x = dayInfo(d); return x.mo + '월 ' + x.da + '일'; };

  // ---------- 사전 ----------
  const TYPOS = [['됬', '됐'], ['몇일', '며칠'], ['할께', '할게'], ['어의없', '어이없'], ['금새', '금세'], ['왠만', '웬만'], ['오랫만', '오랜만'], ['희안', '희한'], ['역활', '역할'], ['어떻해', '어떡해'], ['설겆이', '설거지'], ['않되', '안 돼']];
  const KW = {
    dog: ['강아지', '댕댕이', '멍멍', '산책'], animal: ['강아지', '고양이', '냥이', '댕댕이', '햄스터', '동물원'],
    alcohol: ['소주', '맥주', '한잔', '술', '와인'], music: ['노래', '음악', '플리', '콘서트', '가수'], battery: ['배터리', '충전기', '폰 꺼질'],
    thanks: ['고마워', '감사', '땡큐', '고맙'], cheer: ['화이팅', '파이팅', '힘내', '응원'], hello: ['잘 지내', '밥은', '괜찮아?', '컨디션'],
    settle: ['인당', '각자', 'n빵', 'N빵', '정산'], account: ['계좌', '송금', '입금'], amount: ['원씩', '만원', '천원']
  };
  const hasAny = (t, list) => list.some((w) => t.indexOf(w) >= 0);
  const EMOJI_RE = /\p{Extended_Pictographic}/gu;
  const CHO_ONLY = /^[ㄱ-ㅎ]+$/;
  const ONE_SYL = ['응', '웅', '넵', '넹', 'ㅇㅇ', '네', '엉', 'ㅇㅋ'];

  // ---------- 샘플 대화 생성 ----------
  const P = (o) => Object.assign({ w: 1, start: 1, peak: 21, delay: 4, kk: 0.3, run: [2, 6], q: 0.12, ex: 0.08, mix: 0.01, tilde: 0.03, ell: 0.03, gg: 0.005, cho: 0.03, emoji: 0.01, emoticon: 0.04, photo: 0.006, long: 0.01, spread: 2, oneSyl: 0.06, typo: 0.02, kw: {}, gapFrom: null, gapLen: 0 }, o);
  const ROOMS = {
    group: {
      id: 'group', name: '야식 원정대', kind: 'group', seed: 7, days: 339, activity: 0.86, sessions: [1, 3], len: [6, 46],
      people: [
        P({ name: '지우', w: 1.5, start: 1.1, peak: 21, delay: 3, kk: 0.55, run: [3, 18], q: 0.1, emoji: 0.03, kw: { alcohol: 0.02 } }),
        P({ name: '서연', w: 1.1, start: 1.5, peak: 0, spread: 2, delay: 5, kk: 0.25, q: 0.22, ex: 0.06, kw: { hello: 0.03, thanks: 0.02 } }),
        P({ name: '민준', w: 1.0, start: 0.8, peak: 20, delay: 8, kk: 0.2, photo: 0.07, long: 0.03, kw: { music: 0.05, dog: 0.03 } }),
        P({ name: '하린', w: 1.0, start: 0.7, peak: 19, delay: 6, emoji: 0.22, emoticon: 0.2, ex: 0.22, mix: 0.04, kw: { thanks: 0.05, cheer: 0.05 } }),
        P({ name: '도윤', w: 0.9, start: 0.5, peak: 20, delay: 10, kk: 0.15, cho: 0.18, gg: 0.04, oneSyl: 0.2, typo: 0.12, ell: 0.12, kw: { settle: 0.05, account: 0.02, amount: 0.03, battery: 0.02 } }),
        P({ name: '유나', w: 0.015, start: 0.05, peak: 18, delay: 30, kk: 0.2, gapFrom: 140, gapLen: 45 })
      ]
    },
    duo: {
      id: 'duo', name: '우리 둘만의 방', kind: 'duo', seed: 11, days: 339, activity: 0.95, sessions: [1, 3], len: [8, 50], breaks: [[60, 4], [151, 5], [230, 3], [301, 6]],
      people: [
        P({ name: '지우', w: 1.25, start: 0.7, peak: 20, delay: 1, kk: 0.5, run: [3, 22], long: 0.06, oneSyl: 0.03, typo: 0.01, kw: { dog: 0.02 } }),
        P({ name: '서연', w: 1.0, start: 1.6, peak: 0, spread: 2, delay: 6, kk: 0.22, q: 0.2, long: 0.05, oneSyl: 0.14, emoji: 0.12, kw: { hello: 0.03, thanks: 0.03, music: 0.03 } })
      ]
    }
  };
  const BASE = ['오늘 뭐해', '나 지금 집 가는 중', '이거 봤어', '배고프다', '내일 시간 돼', '아 진짜 웃기다', '그거 어디서 샀어', '나도 그 생각 했는데', '잠깐만', '이따 연락할게', '헐 대박', '그래서 어떻게 됐어', '오늘 너무 피곤해', '주말에 뭐 할까', '그거 완전 내 스타일', '진짜로', '아 맞다', '나중에 얘기해 줄게', '야식 먹을 사람', '며칠 남았지', '할게 그럼', '어이없네', '금세 끝나', '웬만하면 가자', '오랜만이다', '희한하네', '역할 나누자', '어떡해', '설거지 해야 돼', '안 돼'];
  const LONGS = ['오늘 있었던 일 들어봐 아침에 버스를 놓쳐서 택시를 탔는데 기사님이 갑자기 라디오 사연을 읽어 주시는 거야 근데 그게 완전 우리 얘기 같아서 혼자 웃다가 내릴 곳을 지나쳤어 결국 걸어서 다시 돌아왔는데 그 길에서 우연히 예전 동아리 선배를 만나서 커피까지 마시고 왔다니까 하루가 이렇게 길 수가 있나 싶었어 진짜로 다음에 만나면 자세히 얘기해 줄게 기대해 그리고 그 선배가 너 안부도 물어봤어', '이번 주 일정 정리해 볼게 월요일은 과제 마감이고 화요일은 알바 끝나고 바로 스터디 수요일은 비어 있어서 그날 보면 좋을 것 같고 목요일은 가족 모임 금요일은 아직 모르겠어 혹시 수요일 안 되면 토요일 오후도 괜찮아 장소는 지난번 거기 말고 새로 생긴 데 가 보자 리뷰 보니까 디저트가 맛있대 시간은 일곱 시 어때'];
  const KWTEXT = { dog: ['강아지 산책 시켰어', '댕댕이 너무 귀여워'], animal: ['고양이 봤어'], alcohol: ['오늘 한잔 할까', '맥주 땡긴다'], music: ['이 노래 들어봐', '플리 공유해 줄게', '콘서트 예매했어'], battery: ['배터리 3퍼야', '충전기 있어?'], thanks: ['고마워 진짜', '감사합니다 ㅎㅎ'], cheer: ['화이팅!!', '힘내 내일 잘 될 거야'], hello: ['잘 지내지?', '밥은 먹었어?', '컨디션 괜찮아?'], settle: ['인당 얼마야', 'n빵 하자', '정산 해야지'], account: ['계좌 보내 줄게', '송금했어'], amount: ['1인 23,500원씩', '만원씩 내자'] };
  const EMOJIS = ['😂', '😭', '🥹', '❤️', '👍', '🔥', '✨', '🙏', '😎', '🤔', '🥲', '💀', '🎉', '😴', '🍜', '🍺', '🐶', '🎧', '📸', '🤣', '😡', '😳', '🫠', '🙌', '💯'];

  function makeText(r, p) {
    if (r() < p.photo) return { type: 'photo', text: '' };
    if (r() < p.emoticon) return { type: 'emoticon', text: '' };
    if (r() < p.oneSyl) return { type: 'text', text: pick(r, ONE_SYL) };
    if (r() < p.cho) return { type: 'text', text: pick(r, ['ㅇㅋ', 'ㄱㄱ', 'ㅎㅇ', 'ㄴㄴ', 'ㅇㅈ', 'ㄹㅇ', 'ㅂㅂ']) };
    if (r() < p.gg) return { type: 'text', text: 'ㄱㄱ' };
    let t = r() < p.long ? pick(r, LONGS) : pick(r, BASE);
    for (const k in p.kw) if (r() < p.kw[k]) t = pick(r, KWTEXT[k]);
    if (r() < p.typo) for (const [bad, good] of TYPOS) if (t.indexOf(good) >= 0) { t = t.replace(good, bad); break; }
    if (r() < p.kk) { const n = p.run[0] + Math.floor(r() * (p.run[1] - p.run[0] + 1)); t = (r() < 0.25 ? '' : t + ' ') + 'ㅋ'.repeat(n); if (r() < 0.05) t += ' 아 ' + 'ㅋ'.repeat(2 + Math.floor(r() * 4)); }
    if (r() < p.q) t += '?'; else if (r() < p.ex) t += '!'.repeat(1 + Math.floor(r() * 2)); else if (r() < p.mix) t += '?!'; else if (r() < p.tilde) t += '~'; else if (r() < p.ell) t += '...';
    if (r() < p.emoji) t += ' ' + pick(r, EMOJIS) + (r() < 0.3 ? pick(r, EMOJIS) : '');
    return { type: 'text', text: t.trim() };
  }
  function hourFrom(r, peak, spread) { const off = Math.round((r() + r() + r() - 1.5) * (spread || 2)); return ((peak + off) % 24 + 24) % 24; }
  function gen(room) {
    const r = rng(room.seed); const ppl = room.people; const msgs = [];
    const away = (p, d) => p.gapFrom != null && d >= p.gapFrom && d < p.gapFrom + p.gapLen;
    for (let d = 0; d < room.days; d++) {
      if (r() > room.activity) continue;
      if (room.breaks && room.breaks.some((b) => d >= b[0] && d < b[0] + b[1])) continue;
      const ns = room.sessions[0] + Math.floor(r() * (room.sessions[1] - room.sessions[0] + 1));
      const used = [];
      for (let s = 0; s < ns; s++) {
        const pool = ppl.filter((p) => !away(p, d)); if (!pool.length) continue;
        let tw = pool.reduce((a, p) => a + p.start, 0), x = r() * tw, starter = pool[0];
        for (const p of pool) { x -= p.start; if (x <= 0) { starter = p; break; } }
        let h = hourFrom(r, starter.peak, starter.spread); let guard = 0; while (used.some((u) => Math.abs(u - h) < 2) && guard++ < 6) h = (h + 21) % 24; used.push(h);
        let t = d * 1440 + h * 60 + Math.floor(r() * 50);
        const len = room.len[0] + Math.floor(r() * (room.len[1] - room.len[0]));
        let cur = starter;
        for (let i = 0; i < len; i++) {
          const m = makeText(r, cur); msgs.push({ a: ppl.indexOf(cur), t: t, type: m.type, text: m.text });
          let next = cur;
          if (r() < (ppl.length === 2 ? 0.55 : 0.65)) {
            const others = pool.filter((p) => p !== cur); let w2 = others.reduce((a, p) => a + p.w, 0), y = r() * w2; next = others[0];
            for (const p of others) { y -= p.w; if (y <= 0) { next = p; break; } }
            const dl = Math.max(0, Math.round(-Math.log(1 - r() * 0.98) * next.delay));
            t += dl;
          } else t += r() < 0.7 ? 0 : 1;
          cur = next;
        }
      }
    }
    msgs.sort((a, b) => a.t - b.t || 0);
    return { room: room, people: ppl.map((p) => p.name), msgs: msgs };
  }

  // ---------- 수치 계산 ----------
  const SESSION_GAP = 360;
  // Fixed expression sample, not a general Korean spelling checker.
  // Require Korean word boundaries; inspect occurrences, not whole messages.
  const SPACING_FORMS=[
    ['할수 있다','할 수 있다'],['할수있다','할 수 있다'],
    ['할것 같다','할 것 같다'],['할것같다','할 것 같다'],
    ['할줄 안다','할 줄 안다'],['할줄안다','할 줄 안다'],
    ['할때','할 때'],['할 수 밖에 없다','할 수밖에 없다'],
    ['할수밖에 없다','할 수밖에 없다'],['할수밖에없다','할 수밖에 없다'],
    ['몇개','몇 개'],['한지가 오래됐다','한 지가 오래됐다'],
    ['하는중','하는 중']
  ];
  const spacingMap=new Map();
  for(const [bad,good] of SPACING_FORMS){spacingMap.set(bad,false);spacingMap.set(good,true);}
  const spacingRE=new RegExp('(?<![\\p{L}\\p{N}])(?:'+[...spacingMap.keys()].sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\p{N}])','gu');
  function spacingCounts(text){
    let checked=0,correct=0;
    // Ignore URLs; do not judge spelling in links.
    for(const m of text.replace(/https?:\/\/\S+|www\.\S+/giu,'').matchAll(spacingRE)){checked++;if(spacingMap.get(m[0]))correct++;}
    return {checked,correct};
  }
  // Monday through Sunday fully inside the first/last observed date.
  // This assumes the export is continuous between those dates.
  function weekdayPattern(p,first,last){
    const start=first+((8-dayInfo(first).wd)%7), wins=Array(7).fill(0);
    let weeks=0;
    for(let d=start;d+6<=last;d+=7){
      const a=Array.from({length:7},(_,i)=>p.perDay[d+i]||0);
      const max=Math.max(...a);weeks++;
      if(max>0&&a.filter(x=>x===max).length===1)wins[a.indexOf(max)]++;
    }
    const n=Math.max(...wins);
    return {weeks,wins:n,weekday:n?['월','화','수','목','금','토','일'][wins.indexOf(n)]:null};
  }

  // A full calendar month is contained in the observed date span, not proof of export completeness.
  function monthComparisons(monthly,first,last){
    const full=[];
    for(let m=1;m<=12;m++){
      const a=(Date.UTC(2026,m-1,1)-BASE_DAY)/86400000,b=(Date.UTC(2026,m,1)-BASE_DAY)/86400000-1;
      if(a>=first&&b<=last)full.push({m,v:monthly[m]||0});
    }
    function compare(a,b){
      const avg=x=>x.reduce((s,v)=>s+v.v,0)/x.length;
      const before=avg(a),after=avg(b);
      return {before,after,from:a.map(x=>x.m),to:b.map(x=>x.m),growth:before>0?(after-before)/before*100:null};
    }
    let growth=null,year=null,drop=null;
    for(let i=0;i+6<=full.length;i++){
      const x=compare(full.slice(i,i+3),full.slice(i+3,i+6));
      if(x.growth!=null&&(!growth||x.growth>growth.growth))growth=x;
    }
    if(full.length>=6){
      year=compare(full.slice(0,3),full.slice(-3));
      drop=compare(full.slice(-6,-3),full.slice(-3));
    }
    return {full,growth,year,drop};
  }
  // Count non-overlapping consecutive same-author groups, 3+ normalized identical messages.
  // Text with explicit quote markers is excluded; export formats lack reliable quote metadata.
  function spamCounts(chat){
    const counts=Array(chat.people.length).fill(0),msgs=chat.msgs;
    function norm(m){
      if(m.type!=='text'||/^\s*(?:>|인용[:：]|답장[:：]|quoted:)/imu.test(m.text))return '';
      return m.text.normalize('NFKC').toLowerCase().replace(/\s+/gu,'').replace(/[.!?,~…]+$/gu,'');
    }
    for(let i=0;i<msgs.length;){
      const key=norm(msgs[i]);if(!key){i++;continue;}
      let j=i+1;
      while(j<msgs.length&&msgs[j].a===msgs[i].a&&msgs[j].t-msgs[i].t<=1&&norm(msgs[j])===key)j++;
      if(j-i>=3)counts[msgs[i].a]++;
      i=j;
    }
    return counts;
  }

  // Sorted consecutive activity units; use the same units for display and verdict.
  function consecutiveRuns(values){
    const runs=[];
    for(const v of [...new Set(values)].sort((a,b)=>a-b)){
      const last=runs[runs.length-1];
      if(last&&v===last[0]+last[1])last[1]++;
      else runs.push([v,1]);
    }
    return runs;
  }
  const longestRun=runs=>runs.reduce((max,r)=>Math.max(max,r[1]),0);
  function compute(chat) {
    const ppl = chat.people, msgs = chat.msgs, N = ppl.length;
    const M = ppl.map(() => ({ msgs: 0, text: 0, days: new Set(), kk: 0, kkRun: 0, kkDays: new Set(), kkMulti: 0, kkMonth: {}, q: 0, ex: 0, mix: 0, tilde: 0, ell: 0, gg: 0, cho: 0, punct: 0, emoMsgs: 0, emoSet: new Set(), emoticon: 0, photos: 0, long200: 0, maxLen: 0, sess: 0, dawn: 0, dawnDays: new Set(), h2Days: new Set(), early: 0, earlyDays: new Set(), eve: 0, amFirst: 0, wkFirst: 0, perDay: {}, kw: {}, kwDays: {}, kwSess: {}, settleStart: 0, typo: 0, checked: 0, spacingChecked:0, spacingCorrect:0, replies: [], wkReplies: 0, oneSylR: 0, kSingleR: 0, first: null, last: null, maxGap: 0, lastDay: null, weekSet: new Set(), dawnLongSess: 0 }));
    let sessions = []; let prev = null; let cur = null;
    msgs.forEach((m, idx) => {
      const p = M[m.a]; const d = Math.floor(m.t / 1440), mi = m.t % 1440, h = Math.floor(mi / 60); const di = dayInfo(d);
      if (!prev || m.t - prev.t >= SESSION_GAP) { cur = { start: m.t, end: m.t, starter: m.a, members: new Set(), n: 0, kw: {} }; sessions.push(cur); p.sess++; }
      cur.end = m.t; cur.members.add(m.a); cur.n++;
      p.msgs++; p.days.add(d); p.weekSet.add(Math.floor((d + 4) / 7)); p.perDay[d] = (p.perDay[d] || 0) + 1;
      if (p.first == null) p.first = d; if (p.lastDay != null && d - p.lastDay > p.maxGap) p.maxGap = d - p.lastDay; p.lastDay = d; p.last = d;
      if (h < 7) { p.dawn++; p.dawnDays.add(d); } if (h === 2) p.h2Days.add(d); if (h === 5 || h === 6) { p.early++; p.earlyDays.add(d); } if (h >= 18) p.eve++;
      if (m.type === 'photo') p.photos++; else if (m.type === 'emoticon') p.emoticon++;
      if (m.type === 'text') {
        const t = m.text; p.text++;
        const spacing=spacingCounts(t);p.spacingChecked+=spacing.checked;p.spacingCorrect+=spacing.correct;
        const runs = t.match(/ㅋ+/g) || []; const kc = runs.reduce((a, s) => a + s.length, 0);
        if (kc) { p.kk += kc; p.kkDays.add(d); const key = di.y + '-' + di.mo; p.kkMonth[key] = (p.kkMonth[key] || 0) + 1; }
        runs.forEach((s) => { if (s.length > p.kkRun) p.kkRun = s.length; }); if (runs.length >= 2) p.kkMulti++;
        p.q += (t.match(/\?/g) || []).length; p.ex += (t.match(/!/g) || []).length;
        if (/\?!|!\?/.test(t)) p.mix++; if (/~$/.test(t)) p.tilde++; if (/(\.\.\.|…)$/.test(t)) p.ell++;
        if (t === 'ㄱㄱ') p.gg++; if (CHO_ONLY.test(t.replace(/\s/g, ''))) p.cho++; if (/[?!~]|\.\.\./.test(t)) p.punct++;
        const em = t.match(EMOJI_RE) || []; if (em.length) { p.emoMsgs++; em.forEach((e) => p.emoSet.add(e)); }
        const len = t.replace(/\s/g, '').length; if (len >= 200) p.long200++; if (len > p.maxLen) p.maxLen = len;
        for (const k in KW) if (hasAny(t, KW[k])) { p.kw[k] = (p.kw[k] || 0) + 1; (p.kwDays[k] = p.kwDays[k] || new Set()).add(d); (p.kwSess[k] = p.kwSess[k] || new Set()).add(sessions.length); if (k === 'settle' && !cur.kw.settle) { cur.kw.settle = 1; p.settleStart++; } }
        if (hasAny(t, KW.settle) && hasAny(t, KW.amount)) { p.kw.amountSettle = (p.kw.amountSettle || 0) + 1; (p.kwSess.amountSettle = p.kwSess.amountSettle || new Set()).add(sessions.length); }
        let checkable = false, bad = false; for (const [b, g] of TYPOS) { if (t.indexOf(b) >= 0) { checkable = true; bad = true; } else if (t.indexOf(g) >= 0) checkable = true; }
        if (checkable) { p.checked++; if (bad) p.typo++; }
      }
      // 직접 응답: 1:1에서만 귀속
      if (N === 2 && prev && prev.a !== m.a && m.t - prev.t < SESSION_GAP) {
        const dl = m.t - prev.t; p.replies.push(dl); if (di.wd === 0 || di.wd === 6) p.wkReplies++;
        if (m.type === 'text') { if (ONE_SYL.indexOf(m.text) >= 0) p.oneSylR++; if (m.text === 'ㅋ') p.kSingleR++; }
      }
      prev = m;
    });
    // 읽음 여부는 알 수 없으므로 긴 답장 공백만 추정한다 (1:1).
    M.forEach(p=>{p.longReply=0;p.replyTurns=0;});
    if(N===2){
      const overlapsSleep=(a,b)=>{for(let d=Math.floor(a/1440);d<=Math.floor(b/1440);d++){if(a<d*1440+480&&b>d*1440+60)return true;}return false;};
      const baselines=M.map(p=>median(p.replies));
      for(let i=1;i<msgs.length;i++){
        const a=msgs[i-1],b=msgs[i];if(a.a===b.a)continue;
        const p=M[b.a],base=baselines[b.a],gap=b.t-a.t;
        if(overlapsSleep(a.t,b.t))continue;
        p.replyTurns++;
        if(base!=null&&gap>=360&&gap>=5*base)p.longReply++;
      }
    }
    // 하루 첫 메시지
    const byDay = {}; msgs.forEach((m) => { const d = Math.floor(m.t / 1440); if (!(d in byDay)) byDay[d] = m; });
    const roomDays = Object.keys(byDay).map(Number); let wkDays = 0;
    roomDays.forEach((d) => { const m = byDay[d]; const h = Math.floor((m.t % 1440) / 60); const wd = dayInfo(d).wd; if (h >= 7 && h < 12) M[m.a].amFirst++; if (wd === 0 || wd === 6) { wkDays++; M[m.a].wkFirst++; } });
    sessions.forEach((s) => { if (s.end - s.start >= 60) { const sh = Math.floor((s.start % 1440) / 60), eh = Math.floor((s.end % 1440) / 60); const crossesDawn = eh < 7 || sh < 7 || Math.floor(s.end / 1440) > Math.floor(s.start / 1440); if (crossesDawn) s.members.forEach((a) => M[a].dawnLongSess++); } });
    // 최장 연속 주
    M.forEach(p=>{p.weekRuns=consecutiveRuns(p.weekSet);p.weekStreak=longestRun(p.weekRuns);});
    const firstDay=Math.floor(msgs[0].t/1440),lastDay=Math.floor(msgs[msgs.length-1].t/1440);
    M.forEach(p=>{p.weekdayPattern=weekdayPattern(p,firstDay,lastDay);});
    // 방 수치
    const allDays = [...new Set(msgs.map((m) => Math.floor(m.t / 1440)))].sort((a, b) => a - b);
    const dayRuns=consecutiveRuns(allDays),streak=longestRun(dayRuns);
    let gap = 0, gapAfter = null; for (let i = 1; i < msgs.length; i++) { const g = msgs[i].t - msgs[i - 1].t; if (g > gap) { gap = g; gapAfter = msgs[i]; } }
    const monthly = {}; msgs.forEach((m) => { const x = dayInfo(Math.floor(m.t / 1440)); const k = x.mo; monthly[k] = (monthly[k] || 0) + 1; });
    const comparisons=monthComparisons(monthly,firstDay,lastDay),spam=spamCounts(chat);
    M.forEach((p,i)=>{p.spamGroups=spam[i];p.silenceBreak=gapAfter?.a===i?gap/1440:0;});
    const room = { comparisons, total: msgs.length, days: allDays.length, streak: streak, dayRuns, maxGapDays: gap / 1440, gapBreaker: gapAfter ? gapAfter.a : null, gapBreakDay: gapAfter ? Math.floor(gapAfter.t / 1440) : null, first: msgs[0], monthly: monthly, sessions: sessions.length, wkDays: wkDays };
    // 쌍 (1:1)
    let pair = null;
    if (N === 2) {
      const d0 = M[0].days, d1 = M[1].days; let both = 0; d0.forEach((d) => { if (d1.has(d)) both++; }); const union = new Set([...d0, ...d1]).size;
      let relay = 0, best = 0, lastA = -1; msgs.forEach((m) => { const lo = m.type === 'text' && /^ㅋ+$/.test(m.text); if (lo && m.a !== lastA) { relay++; lastA = m.a; } else if (lo) { relay = 1; lastA = m.a; } else { relay = 0; lastA = -1; } if (relay > best) best = relay; });
      let restarts = 0; for (let i = 1; i < msgs.length; i++) if (msgs[i].t - msgs[i - 1].t >= 30 * 1440) restarts++;
      const activityMonths=M.map(p=>new Set([...p.days].map(d=>dayInfo(d).mo)));
      const sharedMonths=[...activityMonths[0]].filter(m=>activityMonths[1].has(m)).length;
      pair = { both: both, overlap: union ? both / union : 0, relay: best, messages: msgs.length, share0: M[0].msgs / msgs.length, restarts: restarts, span: allDays.length ? allDays[allDays.length - 1] - allDays[0] : 0, months: sharedMonths, maxGap: gap / 1440 };
    }
    return { M: M, room: room, pair: pair, sessions: sessions };
  }

  // 3 fixed cards + up to 5 high-signal cards. All values derived locally.
  const isInvitation=s=>/^(?:초대(?:했습니다|하였습니다|되었습니다)?[.!]?|[^\n]+님이\s+[^\n]*초대(?:했습니다|하였습니다|했어요|하셨습니다)[.!]?|[^\n]+님을\s+초대(?:했습니다|하였습니다)[.!]?|(?:you|.+?) (?:invited|added) .+?(?: to (?:the|this) (?:group|chat))?[.!]?)$/iu.test(String(s??'').trim());
  const isEmoticonText=s=>{
    const t=String(s??'').trim();
    if(/^(?:[\[<(（]\s*)?(?:이모티콘|스티커|emoticon|sticker(?: omitted)?|スタンプ)(?:\s*[\])>）])?$/iu.test(t))return true;
    return /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(t)&&/^[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0e\ufe0f\u20e3\u{e0020}-\u{e007f}0-9#*\s]+$/u.test(t);
  };
  function statCandidates(chat, c=compute(chat), options={}) {
    const msgs=chat.msgs,P=chat.people,N=P.length, n=msgs.length;
    const names=P.map((name,i)=>({name,i}));
    const chars=Array(N).fill(0),links=Array(N).fill(0),eng=Array(N).fill(0),tags=Array(N).fill(0);
    const months=new Map(),days=new Map(),photoDays=new Map(),domains=new Map(),words=new Map(),hour=Array(24).fill(0),lengths=[];
    const add=(map,k,v=1)=>map.set(k,(map.get(k)||0)+v);
    const ranked=arr=>names.map(({name,i})=>({name,i,v:arr[i]})).sort((a,b)=>b.v-a.v||a.i-b.i);
    const sorted=map=>[...map].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])));
    const len=s=>Array.from(s.replace(/\s/gu,'')).length;
    const dateFull=t=>{const d=dayInfo(Math.floor(t/1440));return d.y+'. '+d.mo+'. '+d.da+'.';};
    const clock=t=>{const m=((t%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
    const when=t=>dateFull(t)+' '+clock(t);
    const pct=(v,total)=>total?100*v/total:0;
    const sum=a=>a.reduce((x,y)=>x+y,0);
    let kk=0,photos=0,short=0,long=0,longest=null,peak={count:0},left=0,echo=null,echoStart=0,drip=null,anchor=null,reactors=new Set(),gap=null,sessionStart=0,continuous=null,sessionMaxGap=0,sessionMembers=new Set();
    const tagNames=new Map();
    for(let i=0;i<N;i++){const k=P[i].normalize('NFC').toLowerCase();if(tagNames.has(k))tagNames.set(k,null);else tagNames.set(k,i);}
    let echoMembers=new Set();
    const first=chat.room.firstObserved||msgs[0];
    const validOpening=m=>m&&m.type!=='system'&&(m.type!=='text'||(!isInvitation(m.text)&&String(m.text??'').trim()));
    const firstMessage=[chat.room.firstMessage,first].find(validOpening)||msgs.find(validOpening)||null;
    const today=options.now instanceof Date?options.now:new Date();
    const todayDay=Math.floor((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-BASE_DAY)/86400000);
    const firstDay=Math.floor(first.t/1440);
    const stop=new Set(['그냥','근데','그리고','그래서','진짜','아니','나는','내가','너가','제가','이거','저거','그거','하는','있어','없어','것도','같아','오늘','내일','어제','ㅋㅋ','ㅎㅎ','the','and','you','for','that','this','with','are','was','have']);
    function closeDrip(){
      if(anchor&&reactors.size>=2&&(!drip||reactors.size>drip.count))drip={...anchor,count:reactors.size};
      anchor=null;reactors=new Set();
    }
    function closeContinuous(endIndex){
      if(endIndex<sessionStart)return;
      const start=msgs[sessionStart].t,end=msgs[endIndex].t,minutes=end-start,count=endIndex-sessionStart+1;
      if(minutes<60||count<20)return;
      if(!continuous||minutes>continuous.minutes||(minutes===continuous.minutes&&count>continuous.count)){
        continuous={minutes,start,end,count,startLabel:when(start),endLabel:when(end),maxGap:sessionMaxGap,memberCount:sessionMembers.size};
      }
    }
    for(let i=0;i<n;i++){
      const m=msgs[i],d=Math.floor(m.t/1440),h=Math.floor(m.t%1440/60),di=dayInfo(d);
      hour[h]++;
      while(m.t-msgs[left].t>=10)left++;
      if(i-left+1>peak.count)peak={count:i-left+1,start:msgs[left].t,end:m.t};
      if(i){
        const delta=m.t-msgs[i-1].t;
        if(!gap||delta>gap.minutes)gap={minutes:delta,t:m.t,name:P[m.a]};
        if(delta>10){closeContinuous(i-1);sessionStart=i;sessionMaxGap=0;sessionMembers=new Set();}
        else sessionMaxGap=Math.max(sessionMaxGap,delta);
      }
      sessionMembers.add(m.a);
      // Distinguish actual photos from generic media placeholders.
      const pc=m.type==='photo'?(Number.isInteger(m.photoCount)?m.photoCount:1):0;
      if(pc>0){photos+=pc;add(photoDays,d,pc);}
      if(m.type!=='text'){closeDrip();echoStart=i+1;echoMembers=new Set();continue;}
      const s=m.text,L=len(s);
      chars[m.a]+=L;lengths.push(L);add(months,di.mo,L);add(days,d,L);
      kk+=(s.match(/ㅋ/g)||[]).length;
      if(L<=5)short++;else if(L>=60)long++;
      if(!longest||L>longest.v)longest={v:L,name:P[m.a],t:m.t};
      const found=s.match(/https?:\/\/[^\s<>"']+|www\.[^\s<>"']+/giu)||[];
      for(let u of found){try{u=u.replace(/[.,!?;:)\]}]+$/,'');const parsed=new URL(/^www\./i.test(u)?'https://'+u:u);const host=parsed.hostname.toLowerCase().replace(/^www\./,'');if(host){add(domains,host);links[m.a]++;}}catch(_){}}
      const plain=s.replace(/https?:\/\/[^\s]+|www\.[^\s]+/giu,'');
      eng[m.a]+=(plain.match(/[A-Za-z]/g)||[]).length;
      const lower=plain.normalize('NFC').toLowerCase();
      for(const match of lower.matchAll(/@([\p{L}\p{N}_][\p{L}\p{N}_.-]*)/gu)){
        const target=tagNames.get(match[1]);if(target!==undefined&&target!==null&&target!==m.a)tags[target]++;
      }
      for(const token of lower.match(/[\p{L}]{2,}/gu)||[]){
        if(token.length<=24&&!stop.has(token)&&!/^([ㅋㅎㅠㅜ])\1*$/.test(token))add(words,token);
      }
      if(isEmoticonText(s)||isInvitation(s)||!s.trim()){echoStart=i+1;echoMembers=new Set();}
      else{
        if(i===0||msgs[i-1].type!=='text'||msgs[i-1].text!==s||echoStart>i){echoStart=i;echoMembers=new Set();}
        echoMembers.add(m.a);
        if(echoMembers.size>=2&&(!echo||i-echoStart+1>echo.count))echo={count:i-echoStart+1,t:msgs[echoStart].t,members:echoMembers.size};
      }
      // Consecutive laughter replies within 2 min / 10 messages; no reply metadata => heuristic.
      if(anchor&&(m.t-anchor.t>2||i-anchor.i>10))closeDrip();
      if(/ㅋ{2,}/u.test(s)&&anchor&&m.a!==anchor.a){reactors.add(m.a);}
      else if(!/^\s*[ㅋㅎ!?.,~\s]+\s*$/u.test(s)){closeDrip();anchor={i,a:m.a,name:P[m.a],t:m.t};}
    }
    closeDrip();closeContinuous(n-1);
    const totalChars=sum(chars),textCount=lengths.length,activeMonths=[...months].filter(x=>x[1]>0).length,period=activeMonths>=2?'month':'day',periodRows=sorted(period==='month'?months:days);
    const winner=periodRows[0],periodLabel=winner?(period==='month'?winner[0]+'월':dateFull(winner[0]*1440)):'기록 없음';
    const fixed=[
      {kind:'opening',room:chat.room.name,people:N,day:dateFull(first.t),dplus:Math.max(0,todayDay-firstDay),asOf:dateFull(todayDay*1440),firstType:firstMessage?.type||'text',firstName:firstMessage?(firstMessage.name||P[firstMessage.a]):null,estimated:true},
      {kind:'peakPeriod',period,label:periodLabel,chars:winner?.[1]||0,share:pct(winner?.[1]||0,totalChars),totalChars,monthlyChars:Array.from({length:12},(_,i)=>months.get(i+1)||0)},
      {kind:'total',total:n,people:N}
    ];
    const pool=[];
    // Score in [0, 100], thresholds reject thin samples. Category diversity penalty is applied by selector.
    function candidate(kind,category,score,ok,data){if(ok)pool.push({kind,category,score:Math.min(100,Math.round(score)),...data});}
    const charRank=ranked(chars),linkRank=ranked(links),engRank=ranked(eng),tagRank=ranked(tags);
    const domain=sorted(domains)[0],word=sorted(words)[0],photoDay=sorted(photoDays)[0];
    const topHour=Math.max(...hour),topHourIndex=hour.indexOf(topHour);
    const med=median(lengths), shortPct=pct(short,textCount),longPct=pct(long,textCount);
    candidate('chars','volume',Math.min(72,35+8*Math.log10(Math.max(1,totalChars))),totalChars>=1000,{total:totalChars,pages:Math.ceil(totalChars/200)});
    candidate('laugh','language',Math.min(85,40+11*Math.log10(Math.max(1,kk))),kk>=100,{total:kk,meters:kk*0.0045});
    candidate('photos','media',Math.min(78,40+12*Math.log10(Math.max(1,photos))),photos>=20,{total:photos});
    candidate('talker','people',45+Math.min(35,(pct(charRank[0].v,totalChars)-100/N)*1.4),totalChars>=500&&n>=30,{top:charRank.map(x=>({name:x.name,chars:x.v,share:pct(x.v,totalChars),messages:c.M[x.i].msgs})),total:totalChars});
    candidate('hours','time',40+Math.min(45,pct(topHour,n)),n>=100&&topHour>=10,{hours:hour,peakHour:topHourIndex});
    candidate('burst','time',55+18*Math.log10(Math.max(1,peak.count)),peak.count>=20,{...peak,label:when(peak.start)});
    candidate('drip','language',74+Math.min(25,drip?drip.count*6:0),!!drip&&N>=3,{...(drip||{}),label:drip?when(drip.t):''});
    candidate('photoDay','media',50+14*Math.log10(Math.max(1,photoDay?.[1]||0)),photos>=10&&photoDay?.[1]>=10,{total:photoDay?.[1]||0,label:photoDay?dateFull(photoDay[0]*1440):'',share:pct(photoDay?.[1]||0,photos)});
    // Global percentile requires a real population baseline; never fabricate.
    const reference=options.reference;
    if(reference?.length>=100){const valid=reference.filter(v=>Number.isFinite(v)&&v>=0);if(valid.length>=100)candidate('percentile','volume',85,true,{topPercent:100*valid.filter(v=>v>=n).length/valid.length,sampleSize:valid.length,metric:'messageCount'});}
    candidate('continuous','time',40+15*Math.log10(Math.max(1,continuous?.minutes||0)),!!continuous,{...continuous,label:continuous?.startLabel||''});
    candidate('word','language',Math.min(74,42+10*Math.log10(Math.max(1,word?.[1]||0))),word?.[1]>=10&&textCount>=50,{count:word?.[1]});
    candidate('shortLong','language',42+Math.abs(shortPct-longPct)*.5,textCount>=50&&(short>=10||long>=10),{short:shortPct,long:longPct,middle:Math.max(0,100-shortPct-longPct),shortMax:5,longMin:60});
    candidate('longest','language',40+15*Math.log10(Math.max(1,longest?.v||0)),longest?.v>=150,{...longest,label:longest?when(longest.t):''});
    candidate('median','language',42+Math.min(20,Math.abs((med||0)-15)),textCount>=100,{median:med});
    candidate('echo','language',65+Math.min(35,(echo?.count||0)*5),echo?.count>=4&&echo.members>=2,{...echo,label:echo?when(echo.t):''});
    candidate('domain','links',45+15*Math.log10(Math.max(1,domain?.[1]||0)),domain?.[1]>=5,{count:domain?.[1]});
    candidate('linker','links',45+15*Math.log10(Math.max(1,linkRank[0].v)),sum(links)>=8&&linkRank[0].v>=5,{name:linkRank[0].name,count:linkRank[0].v});
    candidate('silence','time',40+10*Math.log10(Math.max(1,(gap?.minutes||0)/60)),gap?.minutes>=1440,{...gap,label:gap?when(gap.t):''});
    candidate('english','people',40+15*Math.log10(Math.max(1,engRank[0].v)),engRank[0].v>=100&&sum(eng)>=150,{name:engRank[0].name,letters:engRank[0].v,share:pct(engRank[0].v,sum(eng))});
    candidate('tagged','people',45+15*Math.log10(Math.max(1,tagRank[0].v)),tagRank[0].v>=5,{name:tagRank[0].name,count:tagRank[0].v});
    return {fixed,pool};
  }
  function statsCards(chat,c=compute(chat),options={}){
    const {fixed,pool}=statCandidates(chat,c,options),chosen=[],counts={};
    const rest=pool.slice();
    while(rest.length&&chosen.length<5){
      rest.sort((a,b)=>(b.score-18*(counts[b.category]||0))-(a.score-18*(counts[a.category]||0))||a.kind.localeCompare(b.kind));
      const best=rest.shift();
      if(best.score-18*(counts[best.category]||0)<35)break;
      counts[best.category]=(counts[best.category]||0)+1;chosen.push(best);
    }
    return fixed.concat(chosen);
  }

  // ---------- 발급 ----------
  const ratio = (a, b) => (b ? a / b : 0);
  const r1 = (x) => Math.round(x * 10) / 10;
  function issuersOf(s) { return s.issuers.split(',').map(x=>x.trim()); }
  function makeLook(fp,TD,db) {
    const award = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
    const fins = TD.finishes; const main = fins.slice(0, 50).map((f) => f[0]); const paper = fins.slice(57).map((f) => f[0]);
    function look(who, e, issuer) {
      const h = fnv(fp + '|' + who + '|' + e.s.id); const pool = e.s.type === '표창장' ? award : e.s.type === '질병' ? paper : main;
      const fname = pool[h % pool.length]; const f = fins.find((x) => x[0] === fname);
      const key = fp + '|' + who + '|' + e.s.id + (issuer && issuer !== issuersOf(e.s)[0] ? '|' + issuer : ''); let fresh = false;
      if (!(key in db.serials)) { db.serials[key] = ++db.counter; fresh = true; }
      const art = 1 + (fnv(key + 'n') % 99), par = 1 + (fnv(key + 'm') % 20);
      return { finish: fname, bg: f[1], holo: f[2], ink: f[3], paper: e.s.type === '질병', noise: 1 + ((h >>> 7) % 100), edge: 1 + ((h >>> 14) % 10), serial: db.serials[key], fresh: fresh, article: '제' + art + '조 제' + par + '항' };
    }
    return look;
  }
  function issuePerson(result,TD,db,recipient){
    const p=result.people[recipient];
    if(!result.recap||!Number.isInteger(recipient)||!p)throw Error('발급받을 사람을 선택해 주세요.');
    const look=makeLook(result.fp,TD,db);
    const automatic=p.evals.map(main=>({main,issuer:issuersOf(main.s)[0],versions:[],look:look(p.name,main)}));
    const fallback=p.msgs>0&&!automatic.length?{kind:'observer',rid:'C00',title:'대화 참여 인증서',
      issuer:'단톡방 인사처',type:'인증서',copy:'이 방의 대화에 참여한 기록을 인증합니다.',
      stats:[['메시지',p.msgs],['활동일',p.days+'일']],reason:'기록된 메시지 1개 이상',
      look:look(p.name,{s:{id:'C00',type:'인증서'}})}:null;
    return {...p,automatic,rep:automatic[0]||null,list:automatic.slice(1),fallback};
  }
  function snapshot(result,cards){
    const {chat,c,fp,people,battle,evals,isDuo,deferred,recap}=result;
    const cleanBattle=battle?{...battle,rounds:battle.rounds.map(({show,...r})=>({...r,showA:r.a==null?'':show(r.a),showB:r.b==null?'':show(r.b)}))}:null;
    return JSON.parse(JSON.stringify({
      version:SNAPSHOT_VERSION,cards:cards.map(({excerpt,word,domain,...card})=>card),result:{chat:{room:{name:chat.room.name},people:chat.people,msgs:[{t:chat.msgs[0].t},{t:chat.msgs[chat.msgs.length-1].t}]},
      c:{room:{total:c.room.total}},fp,people,battle:cleanBattle,evals,isDuo,deferred,recap}
    }));
  }

  const ELIGIBILITY=Object.freeze({messages:100,days:3});
  const SNAPSHOT_VERSION=17;
  function runRecap(chat,TD,db,{computed,deadline=Infinity,stage=()=>{},withQuotes=false}={}){
    const recap=typeof module!=='undefined'&&module.exports?require('./recap.js'):root.Recap;
    const c=computed||compute(chat),M=c.M,isDuo=chat.people.length===2;
    const fp=fnv('ibang-salt|'+chat.msgs.slice(0,50).map(m=>m.a+'@'+m.t).join(',')).toString(16);
    const {evals,quoteFor,citationFor,windowFor}=recap.analyze(chat,{deadline,withQuotes});
    stage(3);
    const {assigned,rows:claimed}=recap.assignRoom(evals,chat.people.length,windowFor);
    const people=chat.people.map((name,i)=>({name,i,msgs:M[i].msgs,days:M[i].days.size,eligible:M[i].msgs>0,
      evals:assigned[i],rep:null,list:[],automatic:[],fallback:null}));
    stage(4);
    const battle=isDuo&&M.every(m=>m.msgs>=ELIGIBILITY.messages&&m.days.size>=ELIGIBILITY.days)?verdict(M,c,chat):null;
    stage(5);
    const result={chat,c,fp,people,battle,evals,isDuo,deferred:true,recap:true};
    if(!quoteFor)return result;
    const fallbackRows=new Map(people.filter(p=>p.msgs&&!p.evals.length).map(p=>[p.i,[]]));
    for(let id=0;id<chat.msgs.length;id++){
      const row=chat.msgs[id],source=fallbackRows.get(row.a);
      if(source&&!source.length&&row.type==='text'&&row.text.trim()&&!claimed.has(id))source.push(id);
    }
    const quotes={},citations={};
    const scenePlan=people.flatMap(p=>p.evals.length?p.evals.map(e=>{
      const key=e.s.id+'/'+p.i;
      quotes[key]=quoteFor(e);
      const copy=citationFor(e);
      if(copy)citations[key]=copy;
      return {key,category:e.s.name,stats:e.stats,rows:windowFor(e)};
    }):p.msgs?[{key:'C00/'+p.i,category:'대화 참여 인증서',stats:[['메시지',p.msgs],['활동일',p.days+'일']],rows:[]}]:[]);
    for(const [person,rows] of fallbackRows)quotes['C00/'+person]=quoteFor(null,rows);
    return {...result,quotes,citations,scenePlan};
  }
  // ---------- 1:1 대결 ----------
  const ROLES = { chars: ['수다 담당', '경청 담당'], start: ['먼저 연락 담당', '기다려 주는 담당'], reply: ['칼답 담당', '숙성 답장 담당'], kk: ['웃음 담당', '웃기는 담당'], dawn: ['새벽 담당', '아침 담당'], long: ['장문 담당', '요약 담당'], maxLen: ['편지 담당', '짧고 굵게 담당'], silence: ['침묵 깨기 담당', '돌아올 자리 담당'] };
  const COMBOS = { '먼저 연락 담당|칼답 담당': '핑퐁 콤비', '수다 담당|경청 담당': '라디오와 청취자', '새벽 담당|아침 담당': '시차 있는 사이', '장문 담당|요약 담당': '편지와 답장', '침묵 깨기 담당|돌아올 자리 담당': '언제 와도 그 자리', '웃음 담당|웃기는 담당': '개그맨과 관객', '편지 담당|짧고 굵게 담당': '소설가와 편집자', '칼답 담당|수다 담당': '쉴 틈 없는 수다방', '먼저 연락 담당|웃음 담당': '부르면 웃는 사이', '새벽 담당|칼답 담당': '야간 당직 콤비', '웃음 담당|장문 담당': '웃음과 진지함', '웃음 담당|먼저 연락 담당': '부르면 웃는 사이', '칼답 담당|새벽 담당': '야간 당직 콤비', '웃음 담당|침묵 깨기 담당': '다시 불러 주는 사이', '수다 담당|먼저 연락 담당': '말 많은 쪽, 먼저 거는 쪽' };
  function verdict(M, c, chat) {
    const chars = M.map((p) => 0); chat.msgs.forEach((m) => { if (m.type === 'text') chars[m.a] += m.text.replace(/\s/g, '').length; });
    const longR = M.map((p) => 0), shortR = M.map((p) => 0); chat.msgs.forEach((m) => { if (m.type !== 'text') return; const l = m.text.replace(/\s/g, '').length; if (l >= 60) longR[m.a]++; if (l <= 5) shortR[m.a]++; });
    const breaks = [0, 0]; for (let i = 1; i < chat.msgs.length; i++) if (chat.msgs[i].t - chat.msgs[i - 1].t >= 3 * 1440) breaks[chat.msgs[i].a]++;
    const avg = M.map(p => p.replies.length ? p.replies.reduce((sum,v)=>sum+v,0)/p.replies.length : null);
    const R = [
      { k: 'chars', name: '글자 수', a: chars[0], b: chars[1], hi: true, show: (v) => Math.round(v / 200) + '장', anim: '숫자 경쟁 · 원고지' },
      { k: 'start', name: '선톡', a: M[0].sess, b: M[1].sess, hi: true, show: (v) => v + '회', anim: '숫자 경쟁' },
      { k: 'reply', name: '답장 속도', a: avg[0], b: avg[1], hi: false, show: (v) => r1(v) + '분', anim: '스톱워치', skip: M[0].replies.length < 20 || M[1].replies.length < 20 },
      { k: 'kk', name: 'ㅋ 개수', a: M[0].kk, b: M[1].kk, hi: true, show: (v) => r1(v * 0.0045) + 'm', anim: '숫자 경쟁 · 이어 붙인 길이' },
      { k: 'dawn', name: '새벽', a: M[0].dawn, b: M[1].dawn, hi: true, show: (v) => v + '개', anim: '숫자 경쟁 · 밤 배경' },
      { k: 'long', name: '단답 vs 장문', a: ratio(longR[0], M[0].text) * 100, b: ratio(longR[1], M[1].text) * 100, shortA: M[0].text ? ratio(shortR[0], M[0].text) * 100 : null, shortB: M[1].text ? ratio(shortR[1], M[1].text) * 100 : null, hi: true, show: (v) => r1(v) + '%', anim: '줄다리기' },
      { k: 'maxLen', name: '가장 긴 말풍선', a: M[0].maxLen, b: M[1].maxLen, hi: true, show: (v) => v + '자', anim: '말풍선 늘어나기' },
      { k: 'silence', name: '침묵 깬 사람', a: breaks[0], b: breaks[1], hi: true, show: (v) => v + '회', anim: '타임라인', skip: breaks[0] + breaks[1] === 0 }
    ];
    let sa = 0, sb = 0; const best = [{ gap: -1 }, { gap: -1 }], worst = [{ gap: -1 }, { gap: -1 }];
    R.forEach((r) => {
      if (r.skip || r.a == null || r.b == null) { r.res = 'skip'; return; }
      const big = Math.max(r.a, r.b), small = Math.min(r.a, r.b); const rel = big ? (big - small) / big : 0;
      if (rel <= 0.02) { r.res = 'tie'; return; }
      const aWins = r.hi ? r.a > r.b : r.a < r.b; r.res = aWins ? 'A' : 'B'; r.rel = rel; if (aWins) sa++; else sb++;
      const w = aWins ? 0 : 1, l = 1 - w; if (rel > best[w].gap) best[w] = { gap: rel, k: r.k }; if (rel > worst[l].gap) worst[l] = { gap: rel, k: r.k };
    });
    const role = (who) => (best[who].k ? ROLES[best[who].k][0] : worst[who].k ? ROLES[worst[who].k][1] : '균형 담당');
    const ra = role(0), rb = role(1);
    const combo = COMBOS[ra + '|' + rb] || COMBOS[rb + '|' + ra] || ra + ' × ' + rb;
    return { rounds: R, sa, sb, ra, rb, combo, winner: sa === sb ? null : sa > sb ? 0 : 1 };
  }

  const api = { ROOMS, gen, compute, statsCards, statCandidates, spacingCounts, weekdayPattern, monthComparisons, spamCounts, runRecap, snapshot, issuePerson, fmt, dateLabel, ELIGIBILITY, SNAPSHOT_VERSION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
