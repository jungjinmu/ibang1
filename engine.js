/* 이방뭐야 인증서 발급 엔진 (목업용). 브라우저와 node 둘 다에서 동작. */
(function (root) {
  'use strict';

  // ---------- 공통 유틸 ----------
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const pct = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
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
  // Candidate groups are non-overlapping, with a maximum recorded span of 1 minute.
  // Same author, consecutive text messages; media / other speakers end a group.
  function splitCandidates(chat){
    const out=[],m=chat.msgs;
    for(let i=0;i<m.length;){
      if(m[i].type!=='text'||!m[i].text.trim()){i++;continue;}
      let j=i+1;
      while(j<m.length&&m[j].a===m[i].a&&m[j].type==='text'&&m[j].text.trim()&&m[j].t-m[i].t<=1)j++;
      if(j-i>=3)out.push({id:'R012:'+i+':'+j,person:m[i].a,start:m[i].t,end:m[j-1].t,messages:m.slice(i,j).map(x=>x.text)});
      i=j;
    }
    return out;
  }
  // A supplied AI result contains only candidate IDs judged to contain one split sentence.
  // No text or unvalidated model counts enter the certificate result.
  function splitCounts(chat,confirmed){
    const counts=Array(chat.people.length).fill(0);
    if(!Array.isArray(confirmed))return null;
    const accepted=new Set(confirmed.filter(x=>typeof x==='string'));
    for(const g of splitCandidates(chat))if(accepted.has(g.id))counts[g.person]++;
    return counts;
  }
  // AI pilot counts positive, individually verified evidence only. Keyword
  // filters are candidate generators, not awards or a representative sample.
  const AI_EVENT_RULES=Object.freeze({
    R028:{min:3,days:0,pattern:/잃어|잃었|어디.*(?:뒀|두었|놓았)|분실|두고 왔|놓고 왔|못 찾/u},
    R029:{min:10,days:5,pattern:/괜찮|힘내|고생|수고|걱정|챙겨|잘 쉬|푹 쉬|잘 먹|조심|아프/u},
    R031:{min:5,days:0,pattern:/할게|해줄게|해 줄게|갈게|올게|약속|보낼게|줄게|하겠|하자/u},
    R033:{min:5,days:0,pattern:/불만|건의|민원|불편|문제|왜.*안|개선|해 줘|해줘|바꿔/u},
    R055:{min:10,days:5,pattern:/기뻐|슬퍼|서운|속상|화나|행복|불안|무서|외로|답답|고마|좋아|싫어|기분/u}
  });
  function aiCandidates(chat){
    const out=[],eligible=chat.people.map(()=>({n:0,d:new Set()}));
    for(const m of chat.msgs){const p=eligible[m.a];p.n++;p.d.add(Math.floor(m.t/1440));}
    const allowed=i=>eligible[i].n>=ELIGIBILITY.messages&&eligible[i].d.size>=ELIGIBILITY.days;
    // Fair deterministic round-robin of rule/person buckets. Bound prompt size;
    // no participant names or literal timestamps are needed by the model.
    const buckets=new Map(),seen=new Set();
    const push=(g)=>{const k=g.rule+'|'+g.person;if(!buckets.has(k))buckets.set(k,[]);const a=buckets.get(k);if(a.length<15)a.push(g);};
    for(const g of splitCandidates(chat))if(allowed(g.person)&&g.messages.length<=12&&g.messages.every(s=>s.length<=180))push({...g,rule:'R012'});
    for(let i=0;i<chat.msgs.length;i++){
      const m=chat.msgs[i];if(m.type!=='text'||!allowed(m.a)||!m.text.trim()||m.text.length>180)continue;
      for(const [rule,def] of Object.entries(AI_EVENT_RULES)){
        if(!def.pattern.test(m.text))continue;
        const key=rule+'|'+m.a+'|'+m.text.normalize('NFKC').replace(/\s+/gu,'').toLowerCase();
        if(seen.has(key))continue;seen.add(key);
        push({id:rule+':'+i,rule,person:m.a,start:m.t,messages:[m.text]});
      }
    }
    const queues=[...buckets.values()];let more=true;
    while(more&&out.length<60){
      more=false;for(const q of queues){if(q.length&&out.length<60){out.push(q.shift());more=true;}}
    }
    return out;
  }
  function aiPositiveEvals(chat,SPEC,confirmed,eligible){
    if(!Array.isArray(confirmed))return [];
    const valid=new Set(confirmed.filter(id=>typeof id==='string')),groups=new Map();
    for(const c of aiCandidates(chat)){
      if(c.rule==='R012'||!valid.has(c.id)||!eligible[c.person])continue;
      const k=c.rule+'|'+c.person;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c);
    }
    const out=[];
    for(const cs of groups.values()){
      const {rule,person}=cs[0],def=AI_EVENT_RULES[rule],days=new Set(cs.map(c=>Math.floor(c.start/1440))).size;
      if(cs.length<def.min||days<def.days||!SPEC[rule])continue;
      out.push({it:{id:rule,key:'ai:'+rule,scope:'person',kind:'thr',thr:def.min,unit:'건',est:'AI 확인 후보의 보수적 최소 건수(전체 대화 전수 판정 아님)'},s:SPEC[rule],target:person,v:cs.length,pass:true,reason:'',margin:Math.min(1,Math.log(cs.length/def.min)/Math.log(10)),stats:[['AI 확인 사건',cs.length+'건'],['확인된 활동일',days+'일']]});
    }
    return out;
  }
  // Rule-specific evidence plans. No model-produced counts or rankings.
  // Bounded plans fail closed on incomplete coverage; only positive event rules
  // can use a conservative minimum. All message payloads stay transient.
  const AI_V2_RULES=Object.freeze(['R009','R012','R017','R018','R019','R028','R029','R030','R031','R032','R033','R036','R046','R047','R048','R053','R054','R055','R058','R059','R060','R061','R070','R073','R074','R077','R086','R087','R090','R100','R104','R105','R107','R109','R110','R111']);
  const AI_LABELS=new Set(['yes','no','na','unknown']);
  const AI_PLAN_CAP=5000;
  const aiNormalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
  const aiWords=s=>[...new Set(aiNormalize(s).match(/[가-힣]{2,}|[a-z]{3,}/gu)||[])];
  const aiPair=(a,b)=>'pair:'+Math.min(a,b)+':'+Math.max(a,b);
  function prepareAI(chat){
    const msgs=chat.msgs;
    const last=msgs[msgs.length-1]?.t??0,first=msgs[0]?.t??0;
    const fullMonths=monthComparisons({},Math.floor(first/1440),Math.floor(last/1440)).full.map(x=>x.m);
    const active=chat.people.map(()=>({n:0,d:new Set()}));
    for(const m of msgs){active[m.a].n++;active[m.a].d.add(Math.floor(m.t/1440));}
    const eligible=active.map(p=>p.n>=ELIGIBILITY.messages&&p.d.size>=ELIGIBILITY.days);
    const sessions=[],sessionAt=Array(msgs.length);
    for(let i=0;i<msgs.length;i++){
      if(!i||msgs[i].t-msgs[i-1].t>=SESSION_GAP)sessions.push({start:i,end:i,members:new Set()});
      const s=sessions[sessions.length-1];s.end=i;s.members.add(msgs[i].a);sessionAt[i]=sessions.length-1;
    }
    const starts=chat.people.map(()=>0);
    for(const s of sessions)starts[msgs[s.start].a]++;
    return {last,fullMonths,eligible,sessions,sessionAt,starts};
  }
  function aiRulePlans(chat){
    const prepared=prepareAI(chat);
    return AI_V2_RULES.map(rule=>aiRulePlan(chat,rule,prepared));
  }
  function aiRulePlan(chat,rule,prepared=prepareAI(chat)){
    if(!AI_V2_RULES.includes(rule))throw Error('지원하지 않는 AI 규칙');
    const msgs=chat.msgs,n=chat.people.length,duo=n===2,cases=[],seen=new Set();
    const {last,fullMonths,eligible,sessions,sessionAt,starts}=prepared;
    let complete=true,applicable=true,total=0;
    const textAt=i=>msgs[i]?.type==='text'&&typeof msgs[i].text==='string'&&msgs[i].text.trim();
    const line=(i,t)=>'P'+msgs[i].a+' @+'+(msgs[i].t-t)+'m: '+(textAt(i)?msgs[i].text:'[media]');
    // Context is bounded and untruncated; overlong cases are recorded as
    // unavailable instead of silently changing the meaning of the evidence.
    function add(subject,kind,indices,meta={},key=''){
      if(typeof subject==='number'&&!eligible[subject])return;
      if(key&&seen.has(key))return;if(key)seen.add(key);
      total++;
      if(cases.length>=AI_PLAN_CAP){complete=false;return;}
      indices=[...new Set(indices)].filter(i=>i>=0&&i<msgs.length).sort((a,b)=>a-b);
      const base=indices.length?msgs[indices[0]].t:0;
      const lines=indices.map(i=>(i===meta.anchor?'[anchor] ':i===meta.reply?'[reply] ':'')+line(i,base));
      if(meta.token&&lines.length)lines[0]='[focus: '+meta.token+'] '+lines[0];
      const available=lines.length>0&&lines.length<=12&&lines.every(x=>x.length<=180);
      cases.push({id:rule+':'+(total-1),rule,subject,kind,person:typeof subject==='number'?subject:0,messages:available?lines:[],available,...meta});
    }
    const span=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,j)=>a+j);
    // Mark full-context requirements unavailable if the observed context is too long.
    const whole=(a,b)=>b-a+1<=12?span(a,b):[];
    const context=(i,j)=>whole(Math.max(0,i-1),Math.min(msgs.length-1,j+1));
    const atSession=i=>sessions[sessionAt[i]];
    const inDuo=['R017','R018','R019','R046','R047','R048','R053','R077','R104','R086','R111'];
    if(inDuo.includes(rule)&&!duo)applicable=false;
    if(rule==='R111'&&duo&&!eligible.every(Boolean))applicable=false;
    if(rule==='R036'&&n<3||rule==='R090'&&n<4||rule==='R061'&&n<3||rule==='R073'&&n<3)applicable=false;
    if(!applicable)return {rule,cases,total,complete:false,applicable,eligible,sessions:0};
    if(rule==='R012'){
      for(const g of splitCandidates(chat)){
        const m=g.id.match(/^R012:(\d+):(\d+)$/);if(!m)continue;
        add(g.person,'split',whole(+m[1],+m[2]-1),{day:Math.floor(g.start/1440)});
      }
    }else if(['R028','R029','R031','R033','R055'].includes(rule)){
      // One event per participant/session and normalized anchor. The model must
      // exclude repeat reports of the same incident in the supplied context.
      const def=AI_EVENT_RULES[rule];
      for(let i=0;i<msgs.length;i++)if(textAt(i)&&def.pattern.test(msgs[i].text)){
        const m=msgs[i],s=atSession(i);
        add(m.a,'event',whole(Math.max(s.start,i-2),Math.min(s.end,i+2)),{day:Math.floor(m.t/1440),session:sessionAt[i],anchor:i},m.a+'|'+sessionAt[i]+'|'+aiNormalize(m.text));
      }
    }else if(['R009','R070','R058','R090','R100','R036'].includes(rule)){
      // Sender changes are *possible* direct replies, not platform reply metadata.
      // AI decides directness; all observed candidates are needed for a rank/rate.
      for(let i=1;i<msgs.length;i++){
        const p=msgs[i-1],m=msgs[i];
        if(p.a===m.a||m.t-p.t>=SESSION_GAP||!textAt(i-1)||!textAt(i))continue;
        const subject=rule==='R036'?aiPair(p.a,m.a):['R058','R100'].includes(rule)?m.a:p.a;
        if(rule==='R036'&&(!eligible[p.a]||!eligible[m.a]))continue;
        add(subject,'reply',context(i-1,i),{anchor:i-1,reply:i,responder:m.a,laugh:/ㅋ/u.test(m.text),laughOnly:/^\s*ㅋ+\s*$/u.test(m.text),from:p.a,to:m.a});
      }
    }else if(['R017','R018','R046','R047','R053'].includes(rule)){
      // All possible text anchors, including questions without a question mark.
      // A right-censored 24h (or 7d) observation cannot prove nonresponse.
      let end=0,restartEnd=0;
      for(let i=0;i<msgs.length;i++){
        if(!textAt(i))continue;
        const m=msgs[i],recipient=1-m.a,subject=['R018','R047'].includes(rule)?m.a:recipient;
        const horizon=rule==='R047'?7*1440:1440;
        if(last<m.t+horizon)continue;
        end=Math.max(i,end);while(end+1<msgs.length&&msgs[end+1].t<=m.t+1440)end++;
        let indices=whole(i,end);
        if(rule==='R047'){
          restartEnd=Math.max(end,restartEnd);while(restartEnd+1<msgs.length&&msgs[restartEnd+1].t<=m.t+7*1440)restartEnd++;
          indices=whole(i,restartEnd);
        }
        add(subject,rule==='R053'?'support':rule==='R047'?'restart':'question',indices,{anchor:i,from:m.a,to:recipient,day:Math.floor(m.t/1440),hasResponse:indices.some(j=>j>i&&msgs[j].a===recipient&&msgs[j].t-m.t<=1440),hasRestart:rule==='R047'&&indices.some(j=>j>i&&msgs[j].a===m.a&&msgs[j].t-m.t>1440&&atSession(j).start===j)});
      }
    }else if(['R019','R048','R077','R104'].includes(rule)){
      const delays=[];
      for(let i=1;i<msgs.length;i++){
        const p=msgs[i-1],m=msgs[i];
        if(p.a===m.a||m.t-p.t<SESSION_GAP||!textAt(i-1)||!textAt(i))continue;
        const indices=whole(Math.max(0,i-2),Math.min(msgs.length-1,i+2));
        add(m.a,'delay',indices,{anchor:i,day:Math.floor(m.t/1440),gap:m.t-p.t});
        delays.push({i,subject:m.a,normalized:aiNormalize(m.text)});
      }
      if(rule==='R104'){
        const same=new Map();
        for(const d of delays){const k=d.subject+'|'+d.normalized;if(!same.has(k))same.set(k,[]);same.get(k).push(d);}
        for(const ds of same.values())if(ds.length>=3){
          // Exact same reply text is only a candidate for a repeated excuse;
          // three independent delayed episodes must be confirmed by AI.
          const chosen=ds.slice(0,3),indices=chosen.flatMap(d=>[d.i-1,d.i]);
          add(chosen[0].subject,'repeat',indices,{anchors:chosen.map(d=>d.i)});
        }
      }
    }else if(['R030','R032','R054','R061','R086','R105','R109','R110'].includes(rule)){
      for(let k=0;k<sessions.length;k++){
        const s=sessions[k],indices=whole(s.start,s.end),day=Math.floor(msgs[s.start].t/1440),month=dayInfo(day).mo;
        if(rule==='R105'&&k===sessions.length-1)continue;
        if(rule==='R086'){if(fullMonths.includes(month)&&s.members.size===2)add('pair','session',indices,{session:k,day,month});continue;}
        for(const a of s.members){
          if(rule==='R061'&&s.members.size<3)continue;
          add(a,'session',indices,{session:k,day,month});
        }
      }
    }else if(rule==='R107'){
      for(let i=1;i<msgs.length;i++){
        const p=msgs[i-1],m=msgs[i];if(p.a===m.a||m.t-p.t>10||!textAt(i-1)||!textAt(i))continue;
        if(!/잘\s*자|자러|자야|자겠|잘게|잠\s*잘|취침|굿나잇/u.test(p.text))continue;
        add(m.a,'sleep',context(i-1,i),{session:sessionAt[i],anchor:i});
      }
    }else if(rule==='R073'||rule==='R074'){
      const words=new Map();
      for(let i=0;i<msgs.length;i++)if(textAt(i)){
        for(const token of aiWords(msgs[i].text)){
          let w=words.get(token);if(!w){w={first:i,people:new Map()};words.set(token,w);}
          if(!w.people.has(msgs[i].a))w.people.set(msgs[i].a,i);
        }
      }
      for(const [token,w] of words){
        if(rule==='R073'&&w.people.size>=3){
          const owner=msgs[w.first].a;
          add(owner,'phrase',[w.first,...[...w.people].filter(([a])=>a!==owner).slice(0,2).map(([,i])=>i)],{token,day:Math.floor(msgs[w.first].t/1440),reusers:w.people.size-1},owner+'|'+token);
        }else if(rule==='R074'){
          for(const [a,i] of w.people)add(a,'dictionary',[i],{token},a+'|'+token);
        }
      }
    }else if(rule==='R111'){
      for(let i=0;i<msgs.length;i++)if(textAt(i))add(msgs[i].a,'meeting',whole(Math.max(atSession(i).start,i-1),Math.min(atSession(i).end,i+1)),{anchor:i,session:sessionAt[i]});
    }else if(['R059','R060','R087'].includes(rule)){
      // Longitudinal candidate retrieval by repeated lexical anchors; exact
      // token overlap is only a retrieval aid. Semantic outcome is confirmed
      // from dated messages. Unmatched topics are not evidence of nonfulfillment.
      const topics=new Map(),ignore=new Set(['그래','진짜','그냥','우리','오늘','내일','있어','하는','이거','저거','그거','같아','ㅋㅋ','아니','근데','하고','이제','정말','다시','거기','여기','보낼게','보냈어','해줄게','할게','갈게','올게','약속']);
      for(let i=0;i<msgs.length;i++)if(textAt(i)){
        for(const token of aiWords(msgs[i].text)){
          if(ignore.has(token)||token.length<3)continue;
          let t=topics.get(token);if(!t){t={bySession:new Map(),overflow:false};topics.set(token,t);}
          const k=sessionAt[i];if(!t.bySession.has(k)){if(t.bySession.size<80)t.bySession.set(k,i);else t.overflow=true;}
        }
      }
      if(rule==='R059'){
        const promises=new Set();
        for(let i=0;i<msgs.length;i++)if(textAt(i)&&AI_EVENT_RULES.R031.pattern.test(msgs[i].text)){
          const m=msgs[i],anchor=m.a+'|'+sessionAt[i]+'|'+aiNormalize(m.text);if(promises.has(anchor))continue;promises.add(anchor);
          const next=new Set();
          for(const token of aiWords(m.text)){
            const topic=topics.get(token);if(!topic)continue;if(topic.overflow)complete=false;
            for(const j of topic.bySession.values())if(j>i)next.add(j);
          }
          const later=[...next].sort((a,b)=>a-b);
          if(later.length>10){complete=false;continue;}
          if(later.length)add(m.a,'promise',[i,...later],{anchor:i,day:Math.floor(m.t/1440)});
        }
      }else{
        const unique=new Set();
        for(const t of topics.values()){
          if(t.overflow){complete=false;continue;}
          const indices=[...t.bySession.values()];if(indices.length<(rule==='R060'?2:3))continue;
          const a=indices[0],b=indices[indices.length-1],days=(msgs[b].t-msgs[a].t)/1440;if(days<14)continue;
          if(indices.length>12){complete=false;continue;}
          const k=indices.join(',');if(unique.has(k))continue;unique.add(k);
          add(rule==='R087'?'room':msgs[b].a,'topic',indices,{anchor:a,end:b,days,discussions:indices.length,session:sessionAt[b]});
        }
      }
    }
    return {rule,cases,total,complete,applicable,eligible,fullMonths,starts};
  }
  function aiRulePage(chat,rule,offset=0,limit=60){
    if(!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||limit>60)throw Error('잘못된 AI 페이지');
    const p=aiRulePlan(chat,rule),page=p.cases.filter(c=>c.available).slice(offset,offset+limit);
    return {rule,offset,total:p.total,available:p.cases.filter(c=>c.available).length,complete:p.complete,applicable:p.applicable,groups:page.map(({id,kind,person,messages})=>({id,rule,kind,person,messages}))};
  }
  const AI_MIN_EVENTS = Object.freeze({
    R012:[5,0],R028:[3,0],R029:[10,5],R031:[5,0],R033:[5,0],
    R054:[3,0],R055:[10,5],R060:[2,0],R061:[5,0],R107:[3,0]
  });
  const aiCountUnit=(rule,c)=>rule==='R012'?c.id:c.session;
  function aiRuleEval(chat,SPEC,rule,decisions,dictionaryVerified=[],prepared){
    const p=aiRulePlan(chat,rule,prepared),s=SPEC[rule];
    if(!s||!p.applicable||!Array.isArray(decisions))return {evals:[],complete:false};
    const available=new Map(p.cases.filter(c=>c.available).map(c=>[c.id,c])),labels=new Map(),conflicts=new Set();
    for(const d of decisions){
      if(!d||!available.has(d.id)||!AI_LABELS.has(d.label))continue;
      if(labels.has(d.id)&&labels.get(d.id)!==d.label)conflicts.add(d.id);
      else labels.set(d.id,d.label);
    }
    for(const id of conflicts)labels.delete(id);
    for(const c of p.cases){
      const l=labels.get(c.id);
      if((['R017','R018'].includes(rule)&&l==='no'&&!c.hasResponse)||(rule==='R046'&&l==='yes'&&!c.hasResponse)||(rule==='R053'&&l==='yes'&&!c.hasResponse)||(rule==='R047'&&l==='yes'&&!c.hasRestart)||(rule==='R070'&&l==='yes'&&!c.laugh)||(rule==='R100'&&l==='yes'&&!c.laughOnly))labels.delete(c.id);
    }
    const known=c=>labels.has(c.id)&&labels.get(c.id)!=='unknown';
    const label=c=>labels.get(c.id)||'unknown';
    const full=p.complete&&p.cases.every(known),groups=new Map(),evals=[];
    for(const c of p.cases){if(!groups.has(c.subject))groups.set(c.subject,[]);groups.get(c.subject).push(c);}
    const distinct=(xs,key)=>new Set(xs.map(c=>c[key])).size;
    const rate=(a,b)=>b?100*a/b:0;
    const evidenceNote='AI 의미 판정·관측 후보 기반 추정; 실제 플랫폼 답장/읽음 메타데이터 아님. 키워드 후보는 전수 의미 판정이 아님';
    const emit=(target,v,thr,unit,pass,stats,rank=false)=>{
      if(!Number.isFinite(v))return;
      const margin=pass?Math.max(0,Math.min(1,Math.log(Math.max(v,thr)/Math.max(1,thr))/Math.log(10))):0;
      evals.push({it:{id:rule,key:'ai:'+rule,scope:typeof target==='number'?'person':'room',kind:rank?'max':'thr',thr,unit,est:evidenceNote},s,target,v,pass,reason:pass?'':'기준 미달',margin,stats,rank});
    };
    const ratios={R017:[20,5,25],R018:[20,5,25],R030:[20,10,50],R046:[20,0,95],R048:[5,3,60],R053:[5,3,60],R058:[30,0,90],R059:[5,5,90],R070:[30,0,40],R077:[5,3,60],R100:[20,5,25],R105:[20,5,25],R109:[20,10,50]};
    const rankings=[];
    for(const [subject,cs] of groups){
      const yes=cs.filter(c=>label(c)==='yes'),valid=cs.filter(c=>['yes','no'].includes(label(c))),allKnown=full;
      if(AI_MIN_EVENTS[rule]){
        const [min,days]=AI_MIN_EVENTS[rule],count=new Set(yes.map(c=>aiCountUnit(rule,c))).size;
        const d=distinct(yes,'day'),pass=count>=min&&d>=days;
        if(pass||allKnown)emit(subject,count,min,'건',pass,[['AI 확인 사건',count+'건'],...(days?[['확인 활동일',d+'일']]:[])]);
      }else if(ratios[rule]){
        if(!allKnown)continue;
        const [min,positive,threshold]=ratios[rule];
        let a=yes.length,b=valid.length;
        if(rule==='R070')a=valid.filter(c=>label(c)==='yes'&&c.laugh).length;
        if(rule==='R100')a=yes.filter(c=>c.laughOnly).length;
        const v=rate(a,b);emit(subject,v,threshold,'%',b>=min&&a>=positive&&v>=threshold,[['유효 기회',b+'건'],['조건 충족',a+'건'],['비율',r1(v)+'%']]);
      }else if(rule==='R019'||rule==='R032'||rule==='R047'||rule==='R110'){
        if(!allKnown)continue;
        const min=rule==='R110'?10:5,a=yes.length,b=valid.length;
        emit(subject,a,3,'건',b>=min&&a>=3,[['유효 기회',b+'건'],['조건 충족',a+'건']]);
      }else if(rule==='R009'||rule==='R090'||rule==='R036'){
        if(!allKnown)continue;
        const direct=yes.length,laugh=yes.filter(c=>c.laugh).length,responders=distinct(yes,'responder');
        const v=rule==='R009'?laugh:direct,ok=rule==='R009'?direct>=20&&laugh>=10:rule==='R090'?direct>=20&&responders>=3:direct>=30;
        rankings.push({subject,v,ok,stats:[['직접 응답',direct+'건'],...(rule==='R009'?[['웃음 응답',laugh+'건']]:rule==='R090'?[['반응한 사람',responders+'명']]:[])]});
      }else if(rule==='R073'){
        const a=distinct(yes,'token');if(a>=2||allKnown)emit(subject,a,2,'개',a>=2,[['재사용 확인 표현',a+'개']]);
      }else if(rule==='R074'){
        // An AI suggestion alone is not a dictionary check. Manual verification
        // is explicitly required by the existing catalog.
        const verified=new Set(Array.isArray(dictionaryVerified)?dictionaryVerified:[]);
        const a=distinct(yes.filter(c=>verified.has(c.id)),'token');
        if(a>=10)emit(subject,a,10,'개',true,[['사전·수동 확인 표현',a+'개']]);
      }else if(rule==='R104'){
        const delay=valid.filter(c=>c.kind==='delay'),anchors=new Set(delay.map(c=>c.anchor));
        const repeated=yes.filter(c=>c.kind==='repeat'&&c.anchors.every(i=>anchors.has(i)));
        if(delay.length>=5&&repeated.length)emit(subject,3,3,'회',true,[['확인 지연 답장',delay.length+'건'],['동일 사유 반복',3+'회']]);
      }else if(rule==='R086'){
        if(!allKnown)continue;
        const months=p.fullMonths,rows=months.map(m=>{const a=yes.filter(c=>c.month===m).length,b=valid.filter(c=>c.month===m).length;return {a,b,v:rate(a,b)};});
        const v=rows.length?Math.min(...rows.map(x=>x.v)):0;
        emit(subject,v,70,'%',rows.length>=3&&rows.every(x=>x.b>=5&&x.v>=70),[['완전 관측 월',rows.length+'개월'],['최저 월 긍정률',r1(v)+'%']]);
      }else if(rule==='R087'){
        if(!allKnown)continue;
        const a=yes.length;emit(subject,a,1,'건',a>=1,[['미결 사안 확인',a+'건'],['최장 관측 기간',r1(Math.max(0,...yes.map(c=>c.days)))+'일']]);
      }
    }
    if(full&&rankings.length){
      const qualified=rankings.filter(r=>r.ok),top=Math.max(0,...qualified.map(r=>r.v));
      for(const r of rankings){
        const pass=r.ok&&r.v===top;
        emit(r.subject,r.v,rule==='R009'?10:rule==='R090'?20:30,'건',pass,r.stats,true);
        if(pass){const other=rankings.filter(x=>x.subject!==r.subject);const second=Math.max(0,...other.map(x=>x.v));const ev=evals[evals.length-1];ev.margin=top>0?clamp01((top-second)/top):0;ev.tie=qualified.filter(x=>x.v===top).length>1;}
      }
    }
    if(rule==='R111'&&full){
      const meeting=[0,0],meetingSessions=new Set();for(const c of p.cases)if(label(c)==='yes'){const k=c.subject+'|'+c.session;if(!meetingSessions.has(k)){meetingSessions.add(k);meeting[c.subject]++;}}
      const starts=p.starts,nt=starts[0]+starts[1],mt=meeting[0]+meeting[1];
      const v=Math.max(...[0,1].map(i=>Math.min(rate(starts[i],nt),rate(meeting[i],mt))));
      emit('pair',v,80,'%',nt>=10&&mt>=10&&v>=80,[['선톡',starts.join(' : ')],['만남 제안',meeting.join(' : ')],['같은 한쪽 최소 지분',r1(v)+'%']]);
    }
    return {evals,complete:full&&!['R028','R029','R031','R033','R055','R059','R060','R073','R074','R087','R104','R107'].includes(rule)};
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

  // ---------- 항목 규칙 ----------
  // kind: max(1위) · min(최단) · thr(기준 이상). val: 판정 수치. ok: 최소 표본. thr: 강도 계산 기준값. key: 같은 기록 묶음.
  const r1 = (x) => Math.round(x * 10) / 10;
  const ratio = (a, b) => (b ? a / b : 0);
  const I = [];
  const add = (o) => I.push(Object.assign({ scope: 'person', mode: 'all', rare: null, fun: null }, o));
  // 웃음
  add({ id: 'R007', key: 'kk', kind: 'max', val: (p) => p.kk, ok: (p) => p.kk >= 50, thr: 50, unit: '개', stats: (p, c) => [['ㅋ 총개수', p.kk], ['방 전체 ㅋ 지분', Math.round(ratio(p.kk, c.kkTotal) * 100) + '%']] });
  add({ id: 'R008', key: 'kk', kind: 'max', val: (p) => p.kk, ok: (p) => p.kk >= 50, thr: 50, unit: '개', stats: (p, c) => [['ㅋ 총개수', p.kk], ['방 전체 ㅋ 지분', Math.round(ratio(p.kk, c.kkTotal) * 100) + '%']] });
  add({ id: 'R069', key: 'kkRun', kind: 'max', val: (p) => p.kkRun, ok: (p) => p.kkRun >= 10, thr: 10, unit: '연속', stats: (p) => [['최장 ㅋ', p.kkRun + '연속']] });
  add({ id: 'R039', key: 'kkDays', kind: 'max', val: (p) => p.kkDays.size, ok: (p) => p.kkDays.size >= 10, thr: 10, unit: '일', stats: (p) => [['웃음 활동일', p.kkDays.size + '일']] });
  add({ id: 'R040', key: 'kkMonth', kind: 'max', val: (p) => Math.max(0, ...Object.values(p.kkMonth)), ok: (p) => Math.max(0, ...Object.values(p.kkMonth)) >= 30, thr: 30, unit: '개', stats: (p) => { const e = Object.entries(p.kkMonth).sort((a, b) => b[1] - a[1])[0] || ['-', 0]; return [['최고의 달', e[0].split('-')[1] + '월'], ['그 달 웃음 메시지', e[1]]]; } });
  add({ id: 'R072', key: 'kkMulti', kind: 'thr', val: (p) => p.kkMulti, ok: () => true, thr: 5, unit: '건', stats: (p) => [['ㅋ 덩어리 2개 이상', p.kkMulti + '건']] });
  add({ id: 'R071', scope: 'pair', key: 'relay', kind: 'thr', val: (q) => q.relay, ok: () => true, thr: 6, unit: '회', stats: (q) => [['웃음 릴레이 최장', q.relay + '회']] });
  // 문장부호
  add({ id: 'R004', key: 'q', kind: 'max', val: (p) => p.q, ok: (p) => p.q >= 20, thr: 20, unit: '개', stats: (p) => [['물음표', p.q]] });
  add({ id: 'R116', key: 'q', kind: 'max', val: (p) => p.q, ok: (p) => p.q >= 20, thr: 20, unit: '개', stats: (p) => [['물음표', p.q]] });
  add({ id: 'R005', key: 'ex', kind: 'max', val: (p) => p.ex, ok: (p) => p.ex >= 20, thr: 20, unit: '개', stats: (p) => [['느낌표', p.ex]] });
  add({ id: 'R099', key: 'ex', kind: 'max', val: (p) => p.ex, ok: (p) => p.ex >= 20, thr: 20, unit: '개', stats: (p) => [['느낌표', p.ex]] });
  add({ id: 'R117', key: 'ex', kind: 'max', val: (p) => p.ex, ok: (p) => p.ex >= 20, thr: 20, unit: '개', stats: (p) => [['느낌표', p.ex]] });
  add({ id: 'R006', key: 'mix', kind: 'thr', val: (p) => ratio(p.mix, p.text) * 100, ok: (p) => p.mix >= 5, thr: 2, unit: '%', stats: (p) => [['?! 메시지', p.mix], ['비율', r1(ratio(p.mix, p.text) * 100) + '%']] });
  add({ id: 'R119', key: 'mix', kind: 'thr', val: (p) => ratio(p.mix, p.text) * 100, ok: (p) => p.mix >= 5, thr: 2, unit: '%', stats: (p) => [['?! 메시지', p.mix], ['비율', r1(ratio(p.mix, p.text) * 100) + '%']] });
  add({ id: 'R003', key: 'tilde', kind: 'thr', val: (p) => ratio(p.tilde, p.text) * 100, ok: (p) => p.tilde >= 10, thr: 10, unit: '%', stats: (p) => [['물결 끝맺음', p.tilde], ['비율', r1(ratio(p.tilde, p.text) * 100) + '%']] });
  add({ id: 'R118', key: 'ell', kind: 'thr', val: (p) => ratio(p.ell, p.text) * 100, ok: (p) => p.ell >= 10, thr: 15, unit: '%', stats: (p) => [['말줄임 끝맺음', p.ell], ['비율', r1(ratio(p.ell, p.text) * 100) + '%']] });
  add({ id: 'R068', key: 'punct', kind: 'thr', val: (p) => ratio(p.punct, p.text) * 100, ok: (p) => p.punct >= 20, thr: 40, unit: '%', stats: (p) => [['문장부호 메시지', p.punct], ['비율', r1(ratio(p.punct, p.text) * 100) + '%']] });
  add({ id: 'R115', key: 'punct', kind: 'thr', val: (p) => ratio(p.punct, p.text) * 100, ok: (p) => p.punct >= 20, thr: 40, unit: '%', stats: (p) => [['문장부호 메시지', p.punct], ['비율', r1(ratio(p.punct, p.text) * 100) + '%']] });
  // 언어
  add({ id: 'R002', key: 'gg', kind: 'thr', val: (p) => ratio(p.gg, p.text) * 100, ok: (p) => p.gg >= 10, thr: 2, unit: '%', stats: (p) => [['ㄱㄱ 단독', p.gg]] });
  add({ id: 'R067', key: 'cho', kind: 'thr', val: (p) => ratio(p.cho, p.text) * 100, ok: (p) => p.cho >= 10, thr: 10, unit: '%', stats: (p) => [['초성 메시지', p.cho], ['비율', r1(ratio(p.cho, p.text) * 100) + '%']] });
  add({ id: 'R113', key: 'cho', kind: 'thr', val: (p) => ratio(p.cho, p.text) * 100, ok: (p) => p.cho >= 10, thr: 10, unit: '%', stats: (p) => [['초성 메시지', p.cho], ['비율', r1(ratio(p.cho, p.text) * 100) + '%']] });
  add({ id: 'R001', key: 'spellGood', kind: 'thr', val: (p) => ratio(p.checked - p.typo, p.checked) * 100, ok: (p) => p.checked >= 50, thr: 98, unit: '%', stats: (p) => [['검사 메시지', p.checked], ['정확도', r1(ratio(p.checked - p.typo, p.checked) * 100) + '%']] });
  add({ id: 'R066', key: 'spellGood', kind: 'thr', val: (p) => ratio(p.checked - p.typo, p.checked) * 100, ok: (p) => p.checked >= 50, thr: 98, unit: '%', stats: (p) => [['검사 메시지', p.checked], ['정확도', r1(ratio(p.checked - p.typo, p.checked) * 100) + '%']] });
  add({ id: 'R098', key: 'spellBad', kind: 'thr', val: (p) => ratio(p.typo, p.checked) * 100, ok: (p) => p.checked >= 50 && p.typo >= 10, thr: 20, unit: '%', stats: (p) => [['틀린 메시지', p.typo], ['오류율', r1(ratio(p.typo, p.checked) * 100) + '%']] });
  add({id:'R038',key:'spacing',kind:'thr',val:p=>ratio(p.spacingCorrect,p.spacingChecked)*100,ok:p=>p.spacingChecked>=20,thr:95,unit:'%',stats:p=>[['검사 표현',p.spacingChecked],['올바른 표현',p.spacingCorrect],['정확도',r1(ratio(p.spacingCorrect,p.spacingChecked)*100)+'%']]});
  add({id:'R012',key:'splitSentence',kind:'thr',val:p=>p.splitConfirmed,ok:p=>p.splitConfirmed!=null,thr:5,unit:'회',est:'분 단위 기록 및 AI 문장 연결 판정',stats:p=>[['AI 확인 분할 전송',p.splitConfirmed==null?'미심사':p.splitConfirmed+'회']]});
  // 분량
  add({ id: 'R010', key: 'msgs', kind: 'max', val: (p) => p.msgs, ok: (p) => p.msgs >= 100, thr: 100, unit: '개', stats: (p, c) => [['메시지', p.msgs], ['방 지분', Math.round(ratio(p.msgs, c.total) * 100) + '%']] });
  add({ id: 'R011', key: 'long200', kind: 'thr', val: (p) => ratio(p.long200, p.text) * 100, ok: (p) => p.long200 >= 5, thr: 5, unit: '%', stats: (p) => [['200자 이상', p.long200 + '개']] });
  add({ id: 'R075', key: 'maxLen', kind: 'max', val: (p) => p.maxLen, ok: (p) => p.maxLen >= 300, thr: 300, unit: '자', stats: (p) => [['가장 긴 말풍선', p.maxLen + '자']] });
  add({ id: 'R042', key: 'dayMax', kind: 'max', val: (p) => Math.max(0, ...Object.values(p.perDay)), ok: (p) => Math.max(0, ...Object.values(p.perDay)) >= 100, thr: 100, unit: '개', stats: (p) => { const e = Object.entries(p.perDay).sort((a, b) => b[1] - a[1])[0]; return [['폭주한 날', dateLabel(+e[0])], ['그날 메시지', e[1]]]; } });
  add({ id: 'R091', key: 'days', kind: 'max', val: (p) => p.days.size, ok: (p) => p.days.size >= 10, thr: 10, unit: '일', stats: (p, c) => [['활동일', p.days.size + '일'], ['참여율', Math.round(ratio(p.days.size, c.roomDays) * 100) + '%']] });
  add({ id: 'R062', key: 'weeks', kind: 'thr', mode: 'group', val: (p) => p.weekStreak, ok: () => true, thr: 8, unit: '주', stats: (p) => [['연속 참여', p.weekStreak + '주']] });
  // 이모지 · 사진
  add({ id: 'R041', key: 'emoTypes', kind: 'thr', val: (p) => p.emoSet.size, ok: () => true, thr: 20, unit: '종', stats: (p) => [['고유 이모지', p.emoSet.size + '종']] });
  add({ id: 'R013', key: 'emoticon', kind: 'thr', val: (p) => ratio(p.emoticon, p.msgs) * 100, ok: (p) => p.emoticon >= 10, thr: 15, unit: '%', stats: (p) => [['이모티콘', p.emoticon], ['비율', r1(ratio(p.emoticon, p.msgs) * 100) + '%']] });
  add({ id: 'R121', key: 'emoticon', kind: 'thr', val: (p) => ratio(p.emoticon, p.msgs) * 100, ok: (p) => p.emoticon >= 10, thr: 15, unit: '%', stats: (p) => [['이모티콘', p.emoticon], ['비율', r1(ratio(p.emoticon, p.msgs) * 100) + '%']] });
  add({ id: 'R014', key: 'photos', kind: 'max', val: (p) => p.photos, ok: (p) => p.photos >= 10, thr: 10, unit: '장', stats: (p) => [['사진', p.photos + '장']] });
  add({ id: 'R015', key: 'photos', kind: 'max', val: (p) => p.photos, ok: (p) => p.photos >= 10, thr: 10, unit: '장', stats: (p) => [['사진', p.photos + '장']] });
  add({ id: 'R016', key: 'photoMB', kind: 'thr', val: (p) => p.photos * 2, ok: (p) => p.photos >= 20, thr: 50, unit: 'MB', stats: (p) => [['사진', p.photos + '장'], ['추정 용량', p.photos * 2 + 'MB (1장 2MB 가정)']] });
  // 세션 · 시간
  add({ id: 'R020', key: 'sess', kind: 'max', val: (p) => p.sess, ok: (p) => p.sess >= 10, thr: 10, unit: '회', stats: (p, c) => [['선톡', p.sess + '회'], ['지분', Math.round(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R021', key: 'sess', kind: 'max', val: (p) => p.sess, ok: (p) => p.sess >= 10, thr: 10, unit: '회', stats: (p, c) => [['선톡', p.sess + '회'], ['지분', Math.round(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R022', key: 'sess', kind: 'max', val: (p) => p.sess, ok: (p) => p.sess >= 10, thr: 10, unit: '회', stats: (p, c) => [['선톡', p.sess + '회'], ['새벽 메시지', p.dawn]] });
  add({ id: 'R078', key: 'sessShare', kind: 'thr', val: (p, c) => ratio(p.sess, c.sessions) * 100, ok: (p) => p.sess >= 10, thr: 50, unit: '%', stats: (p, c) => [['선톡', p.sess + '회'], ['점유율', Math.round(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R106', key: 'sessLow', kind: 'thr', mode: 'group', dir: 'low', val: (p, c) => ratio(p.sess, c.sessions) * 100, ok: (p) => p.joined >= 20, thr: 5, unit: '%', stats: (p, c) => [['참여 세션', p.joined], ['선톡 지분', r1(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R024', key: 'amFirst', kind: 'thr', val: (p) => ratio(p.amFirst, p.days.size) * 100, ok: (p) => p.amFirst >= 7, thr: 20, unit: '%', stats: (p) => [['오전 첫 메시지', p.amFirst + '일']] });
  add({ id: 'R025', key: 'wkFirst', kind: 'thr', val: (p, c) => ratio(p.wkFirst, c.wkDays) * 100, ok: (p) => p.wkFirst >= 4, thr: 30, unit: '%', stats: (p, c) => [['주말 첫 메시지', p.wkFirst + '일'], ['비율', Math.round(ratio(p.wkFirst, c.wkDays) * 100) + '%']] });
  add({ id: 'R026', key: 'dawnDays', kind: 'max', val:p=>ratio(p.dawnDays.size,p.days.size)*100, ok:p=>p.dawnDays.size>=10, thr:null, unit:'%', stats:p=>[['새벽 활동일',p.dawnDays.size+'일'],['활동일 대비',r1(ratio(p.dawnDays.size,p.days.size)*100)+'%']] });
  add({ id: 'R079', key: 'dawnShare', kind: 'thr', val:p=>ratio(p.dawn,p.msgs)*100, ok:p=>p.dawn>=20, thr:40, unit:'%', stats:p=>[['새벽 메시지',p.dawn],['비율',r1(ratio(p.dawn,p.msgs)*100)+'%']] });
  add({ id: 'R080', key: 'h2', kind: 'thr', val:p=>ratio(p.h2Days.size,p.days.size)*100, ok:p=>p.h2Days.size>=5, thr:20, unit:'%', stats:p=>[['02시 활동일',p.h2Days.size+'일'],['활동일 대비',r1(ratio(p.h2Days.size,p.days.size)*100)+'%']] });
  add({ id: 'R049', key: 'early', kind: 'thr', val: (p) => p.early, ok: (p) => p.earlyDays.size >= 5, thr: 10, unit: '개', stats: (p) => [['05~06시 메시지', p.early], ['일수', p.earlyDays.size + '일']] });
  add({ id: 'R050', key: 'dawnLong', kind: 'max', val:p=>p.dawnLongSess, ok:p=>p.dawnLongSess>=3, thr:3, unit:'회', stats:p=>[['새벽까지 이어진 긴 대화',p.dawnLongSess+'회']] });
  add({ id: 'R081', key: 'eve', kind: 'thr', val: (p) => ratio(p.eve, p.msgs) * 100, ok: (p) => p.eve >= 20, thr: 50, unit: '%', stats: (p) => [['저녁 메시지', p.eve], ['비율', Math.round(ratio(p.eve, p.msgs) * 100) + '%']] });
  add({ id: 'R102', key: 'absent', kind: 'thr', mode: 'group', val: (p) => p.maxGap, ok: (p, c) => c.roomDays >= 10, thr: 30, unit: '일', stats: (p) => [['최장 비활동', p.maxGap + '일']] });
  add({id:'R052',key:'weekdayPattern',kind:'thr',val:p=>ratio(p.weekdayPattern.wins,p.weekdayPattern.weeks)*100,ok:p=>p.weekdayPattern.weeks>=8,thr:60,unit:'%',est:'관측 범위 내 완전한 월~일 주 기준, 기록 연속성 가정',stats:p=>[['최다 요일',p.weekdayPattern.weekday?p.weekdayPattern.weekday+'요일':'없음'],['해당 요일 단독 최다 주',p.weekdayPattern.wins+'주'],['관측 주',p.weekdayPattern.weeks+'주'],['비율',r1(ratio(p.weekdayPattern.wins,p.weekdayPattern.weeks)*100)+'%']]});
  // 답장 (1:1 전용)
  add({ id: 'R043', key: 'replyMed', kind: 'min', mode: 'duo', val: (p) => median(p.replies), ok: (p) => p.replies.length >= 30, thr: null, unit: '분', stats: (p) => [['답장 중앙값', median(p.replies) + '분'], ['답장 수', p.replies.length]] });
  add({ id: 'R044', key: 'reply1', kind: 'thr', mode: 'duo', val: (p) => ratio(p.replies.filter((x) => x <= 1).length, p.replies.length) * 100, ok: (p) => p.replies.length >= 30, thr: 70, unit: '%', est: '분 단위 기록이라 1분 이내로 추정', stats: (p) => [['1분 이내 답장', Math.round(ratio(p.replies.filter((x) => x <= 1).length, p.replies.length) * 100) + '%']] });
  add({ id: 'R045', key: 'replySteady', kind: 'thr', mode: 'duo', val: (p) => (median(p.replies) <= 1 && pct(p.replies, 0.9) <= 5 ? 100 : 0), ok: (p) => p.replies.length >= 30, thr: 100, unit: '', stats: (p) => [['중앙값', median(p.replies) + '분'], ['90% 구간', pct(p.replies, 0.9) + '분 이내']] });
  add({ id: 'R051', key: 'wkReply', kind: 'thr', mode: 'duo', val: (p) => ratio(p.wkReplies, p.replies.length) * 100, ok: (p) => p.replies.length >= 30, thr: 50, unit: '%', stats: (p) => [['주말 답장 비율', Math.round(ratio(p.wkReplies, p.replies.length) * 100) + '%']] });
  add({ id: 'R114', key: 'oneSyl', kind: 'thr', mode: 'duo', val: (p) => ratio(p.oneSylR, p.replies.length) * 100, ok: (p) => p.replies.length >= 30, thr: 30, unit: '%', stats: (p) => [['한 음절 답장', p.oneSylR], ['비율', r1(ratio(p.oneSylR, p.replies.length) * 100) + '%']] });
  add({ id: 'R120', key: 'kSingle', kind: 'thr', mode: 'duo', val: (p) => ratio(p.kSingleR, p.replies.length) * 100, ok: (p) => p.replies.length >= 30 && p.kSingleR >= 10, thr: 20, unit: '%', stats: (p) => [['ㅋ 한 글자 답장', p.kSingleR]] });
  add({ id:'R103', key:'longReply', kind:'thr', mode:'duo', val:p=>ratio(p.longReply,p.replyTurns)*100, ok:p=>p.replies.length>=20&&p.replyTurns>=20&&p.longReply>=5, thr:25, unit:'%', est:'읽음 여부를 알 수 없는 답장 공백 추정', stats:p=>[['긴 답장 공백',p.longReply],['비율',r1(ratio(p.longReply,p.replyTurns)*100)+'%']] });
  // 키워드 (A+)
  const kwItem = (id, k, thr, label, minDays) => add({ id: id, key: 'kw_' + k, kind: 'thr', val: (p) => p.kw[k] || 0, ok: (p) => (p.kwDays[k] ? p.kwDays[k].size : 0) >= (minDays || 0), thr: thr, unit: '개', stats: (p) => [[label, (p.kw[k] || 0) + '개'], ['언급일', (p.kwDays[k] ? p.kwDays[k].size : 0) + '일']] });
  kwItem('R027', 'animal', 10, '동물 이야기', 5); kwItem('R082', 'alcohol', 10, '술 이야기', 5); kwItem('R083', 'music', 10, '음악 이야기', 5);
  kwItem('R056', 'thanks', 10, '감사 표현', 5); kwItem('R057', 'cheer', 10, '응원 표현', 5); kwItem('R085', 'hello', 10, '안부 질문', 5); kwItem('R108', 'battery', 5, '배터리 언급', 3);
  add({ id: 'R084', key: 'kw_dogDays', kind: 'thr', val: (p) => (p.kwDays.dog ? p.kwDays.dog.size : 0), ok: () => true, thr: 5, unit: '일', stats: (p) => [['강아지 언급일', (p.kwDays.dog ? p.kwDays.dog.size : 0) + '일'], ['언급 수', p.kw.dog || 0]] });
  add({ id: 'R034', key: 'kw_settle', kind: 'thr', val: (p) => p.kw.settle || 0, ok: (p) => (p.kwSess.settle ? p.kwSess.settle.size : 0) >= 3, thr: 10, unit: '개', stats: (p) => [['정산 메시지', p.kw.settle || 0]] });
  add({ id: 'R035', key: 'kw_account', kind: 'thr', val: (p) => p.kw.account || 0, ok: (p) => (p.kwSess.account ? p.kwSess.account.size : 0) >= 3, thr: 5, unit: '개', stats: (p) => [['계좌 · 송금 안내', p.kw.account || 0]] });
  add({ id: 'R088', key: 'kw_amountSettle', kind: 'thr', val: (p) => p.kw.amountSettle || 0, ok: (p) => (p.kwSess.amountSettle ? p.kwSess.amountSettle.size : 0) >= 3, thr: 5, unit: '개', stats: (p) => [['금액 + 정산', p.kw.amountSettle || 0]] });
  add({ id: 'R089', key: 'settleStart', kind: 'max', val: (p) => p.settleStart, ok: (p) => p.settleStart >= 3, thr: 3, unit: '회', stats: (p) => [['정산 시작', p.settleStart + '회']] });
  // 쌍 (1:1)
  add({ id: 'R092', scope: 'pair', key: 'balance', kind: 'thr', val: (q) => (q.share0 >= 0.4 && q.share0 <= 0.6 ? 100 - Math.abs(q.share0 - 0.5) * 200 : 0), ok: (q) => q.messages >= 100, thr: 80, unit: '', stats: (q) => [['지분', Math.round(q.share0 * 100) + ' : ' + (100 - Math.round(q.share0 * 100))], ['메시지', q.messages]] });
  add({ id: 'R093', scope: 'pair', key: 'overlap', kind: 'thr', val: (q) => q.overlap * 100, ok: (q) => q.both >= 20, thr: 70, unit: '%', stats: (q) => [['공동 활동일', q.both + '일'], ['중첩률', Math.round(q.overlap * 100) + '%']] });
  add({ id: 'R037', scope: 'pair', key: 'longterm', kind: 'thr', val: (q) => q.span, ok: (q) => q.months >= 6 && q.maxGap <= 60, thr: 180, unit: '일', stats: (q) => [['관측 기간', q.span + '일'], ['공동 활동 월', q.months + '개월']] });
  add({ id: 'R063', scope: 'pair', key: 'restart', kind: 'thr', val: (q) => q.restarts, ok: () => true, thr: 2, unit: '회', stats: (q) => [['30일 공백 후 재개', q.restarts + '회']] });
  // 방
  add({ id: 'R094', scope: 'room', key: 'first', kind: 'thr', val: (r) => 1, ok: () => true, thr: 1, unit: '', fixed: 0.35, stats: (r) => [['첫 말풍선', dateLabel(Math.floor(r.first.t / 1440))]] });
  add({ id: 'R095', scope: 'room', key: 'total', kind: 'thr', val: (r) => r.total, ok: () => true, thr: 10000, unit: '개', stats: (r) => [['누적 메시지', r.total]] });
  add({ id: 'R064', scope: 'room', key: 'streak', kind: 'thr', val: (r) => r.streak, ok: () => true, thr: 7, unit: '일', stats: (r) => [['최장 연속 대화일', r.streak + '일']] });
  // Final formerly DATA-dependent rules.
  const comparisonStats=x=>x?[['비교 기간',x.from.join('·')+'월 → '+x.to.join('·')+'월'],['초기 월평균',r1(x.before)],['후기 월평균',r1(x.after)],['증감률',x.growth==null?'비교 불가':r1(x.growth)+'%']]:[['비교 기간','관측 월 부족']];
  add({id:'R065',scope:'room',key:'growth',kind:'thr',val:r=>r.comparisons.growth?.growth??null,ok:r=>r.comparisons.growth?.growth!=null,thr:20,unit:'%',est:'관측 범위에 포함된 연속 6개월 중 최대 성장',stats:r=>comparisonStats(r.comparisons.growth)});
  add({id:'R096',scope:'room',key:'total40k',kind:'thr',val:r=>r.total,ok:()=>true,thr:40001,unit:'개',stats:r=>[['관측 메시지',r.total]]});
  add({id:'R097',scope:'room',key:'yearGrowth',kind:'thr',val:r=>r.comparisons.year?.growth??null,ok:r=>r.comparisons.year?.growth!=null,thr:20,unit:'%',est:'최초 및 최종 완전 관측 3개월 비교',stats:r=>comparisonStats(r.comparisons.year)});
  add({id:'R101',key:'spam',kind:'thr',val:p=>p.spamGroups,ok:()=>true,thr:5,unit:'회',est:'분 단위·정규화 동일 본문 기준',stats:p=>[['반복 전송 묶음',p.spamGroups+'회']]});
  add({id:'R112',scope:'room',key:'decline',kind:'thr',val:r=>r.comparisons.drop?.growth==null?null:-r.comparisons.drop.growth,ok:r=>r.comparisons.drop?.growth!=null&&r.comparisons.drop.before>=100,thr:50,unit:'%',est:'최종 완전 관측 6개월 비교',stats:r=>comparisonStats(r.comparisons.drop)});
  add({id:'R023',key:'silenceBreak',kind:'thr',val:p=>p.silenceBreak,ok:()=>true,thr:7,unit:'일',stats:p=>[['종료한 최장 공백',r1(p.silenceBreak)+'일']]});
  // 미구현 (AI 단계 · 데이터 없음)
  const PENDING = {
    AI: ['R012', 'R009', 'R017', 'R018', 'R019', 'R028', 'R029', 'R030', 'R031', 'R032', 'R033', 'R046', 'R047', 'R048', 'R053', 'R054', 'R055', 'R058', 'R059', 'R060', 'R061', 'R070', 'R073', 'R074', 'R077', 'R086', 'R087', 'R090', 'R100', 'R104', 'R105', 'R107', 'R109', 'R110', 'R111', 'R036'],
    DATA: []
  };

  // ---------- 발급 ----------
  const DOC_ORDER = ['칭호', '고발서', '질병', '표창장', '인증서'];
  const THEME={"R007":"laugh","R008":"laugh","R069":"laugh","R039":"laugh","R040":"laugh","R072":"laugh","R071":"laugh","R009":"laugh","R070":"laugh","R073":"laugh","R100":"laugh","R120":"laugh","R004":"style","R116":"style","R005":"style","R099":"style","R117":"style","R006":"style","R119":"style","R003":"style","R118":"style","R068":"style","R115":"style","R002":"style","R067":"style","R113":"style","R001":"style","R066":"style","R098":"style","R038":"style","R074":"style","R114":"style","R012":"volume","R010":"volume","R011":"volume","R075":"volume","R042":"volume","R095":"volume","R096":"volume","R101":"volume","R091":"attendance","R062":"attendance","R102":"attendance","R052":"attendance","R064":"attendance","R093":"attendance","R041":"media","R013":"media","R121":"media","R014":"media","R015":"media","R016":"media","R020":"initiation","R021":"initiation","R022":"initiation","R078":"initiation","R106":"initiation","R024":"initiation","R025":"initiation","R023":"initiation","R063":"initiation","R061":"initiation","R026":"night","R079":"night","R080":"night","R049":"night","R050":"night","R081":"night","R107":"night","R043":"reply","R044":"reply","R045":"reply","R051":"reply","R103":"reply","R017":"reply","R018":"reply","R019":"reply","R046":"reply","R047":"reply","R048":"reply","R058":"reply","R077":"reply","R104":"reply","R105":"reply","R027":"interest","R082":"interest","R083":"interest","R084":"interest","R108":"interest","R028":"interest","R029":"care","R030":"care","R053":"care","R054":"care","R055":"care","R056":"care","R057":"care","R085":"care","R086":"care","R109":"care","R031":"organization","R032":"organization","R033":"organization","R034":"organization","R035":"organization","R088":"organization","R089":"organization","R059":"organization","R060":"organization","R087":"organization","R110":"organization","R036":"relationship","R037":"relationship","R090":"relationship","R092":"relationship","R111":"relationship","R065":"growth","R097":"growth","R112":"growth","R094":"growth"};
  const FUN={"R007":3,"R008":3,"R069":3,"R039":1,"R040":1,"R072":3,"R071":2,"R009":2,"R070":2,"R073":3,"R100":3,"R120":3,"R004":2,"R116":3,"R005":2,"R099":3,"R117":3,"R006":2,"R119":3,"R003":2,"R118":3,"R068":2,"R115":3,"R002":3,"R067":3,"R113":3,"R001":2,"R066":1,"R098":3,"R038":1,"R074":3,"R114":3,"R012":3,"R010":2,"R011":2,"R075":2,"R042":2,"R095":1,"R096":1,"R101":3,"R091":1,"R062":1,"R102":2,"R052":1,"R064":1,"R093":1,"R041":1,"R013":2,"R121":3,"R014":2,"R015":2,"R016":3,"R020":2,"R021":3,"R022":2,"R078":3,"R106":3,"R024":2,"R025":2,"R023":2,"R063":2,"R061":2,"R026":2,"R079":1,"R080":2,"R049":1,"R050":1,"R081":2,"R107":3,"R043":1,"R044":1,"R045":1,"R051":1,"R103":3,"R017":3,"R018":3,"R019":3,"R046":1,"R047":2,"R048":2,"R058":1,"R077":2,"R104":3,"R105":3,"R027":3,"R082":3,"R083":3,"R084":3,"R108":3,"R028":3,"R029":2,"R030":2,"R053":2,"R054":2,"R055":2,"R056":2,"R057":2,"R085":2,"R086":2,"R109":3,"R031":3,"R032":3,"R033":3,"R034":2,"R035":3,"R088":3,"R089":3,"R059":2,"R060":2,"R087":2,"R110":3,"R036":2,"R037":2,"R090":3,"R092":2,"R111":3,"R065":1,"R097":1,"R112":3,"R094":1};
  const TRAIT_ALIAS={"R014":"photoVolume","R015":"photoVolume","R016":"photoVolume","R020":"sessionStart","R021":"sessionStart","R022":"sessionStart","R078":"sessionStart","R095":"roomVolume","R096":"roomVolume","R065":"roomGrowth","R097":"roomGrowth","R043":"replySpeed","R044":"replySpeed","R045":"replySpeed"};
  const trait=e=>TRAIT_ALIAS[e.s.id]||e.it.key||e.s.id;
  const theme=e=>THEME[e.s.id]||e.it.key||e.s.id;
  const W = { margin:0.30, rare:0.40, fun:0.30 };

  const QUOTAS=Object.freeze({commendations:2,certificates:3,diagnoses:1,issuerRecipients:2});
  const TOP_MENTIONS={tieStat:'언급일',rankText:'관련 메시지 수 최다 1명, 동률이면 언급일 비교'};
  const ROOM_EXCLUSIVE=Object.freeze({
    R027:TOP_MENTIONS, R082:TOP_MENTIONS, R083:TOP_MENTIONS,
    R066:{tieStat:'검사 메시지',rankText:'정확도 최고 1명, 동률이면 검사 수 비교',base:'검사 메시지 50개 이상, 정확도 98% 이상'},
    R078:{rankText:'선톡 점유율 최고 1명'},
    R084:{tieStat:'언급 수',rankText:'언급일 최다 1명, 동률이면 메시지 수 비교'}
  });
  const sortE=(a,b)=>(b.score||0)-(a.score||0)||DOC_ORDER.indexOf(a.s.type)-DOC_ORDER.indexOf(b.s.type)||a.s.id.localeCompare(b.s.id)||String(a.target).localeCompare(String(b.target));
  function issuersOf(s) { return s.issuers.split(',').map(x=>x.trim()); }
  function roomCriteria(s){
    const rule=s&&ROOM_EXCLUSIVE[s.id];
    return rule?{...s,crit:(rule.base||s.crit)+'. 방 대표는 '+rule.rankText+'. 최종 동률이면 미발급.'}:s;
  }
  function roomRecipients(result,db){
    const candidates=new Map(),prior=new Map(),recipients=new Map();
    const exclusive=id=>Object.hasOwn(ROOM_EXCLUSIVE,id);
    function record(id,name){
      if(!exclusive(id)||typeof name!=='string')return;
      if(!prior.has(id))prior.set(id,new Set());
      prior.get(id).add(name);
    }
    const prefix=result.fp+'|';
    for(const key of Object.keys(db.serials||{})){
      if(!key.startsWith(prefix))continue;
      const parts=key.slice(prefix.length).split('|');
      const last=parts.length-1,rule=/^(R\d{3}|S\d{2}|OBS|DEF)$/.test(parts[last])?last:last-1;
      record(parts[rule],parts.slice(0,rule).join('|'));
    }
    for(const rows of Object.values(roomApplications(result,db)))if(Array.isArray(rows)){
      for(const {person,id} of rows)record(id,result.people[person]?.name);
    }
    for(const p of result.people)for(const c of p.automatic||[])record(c.main.s.id,p.name);
    for(const e of result.evals){
      if(!e.pass||typeof e.target!=='number'||!exclusive(e.s.id))continue;
      if(!candidates.has(e.s.id))candidates.set(e.s.id,[]);
      candidates.get(e.s.id).push(e);
    }
    for(const [id,entries] of candidates){
      const issued=prior.get(id);
      if(issued?.size){
        const owner=issued.size===1?entries.find(e=>issued.has(result.people[e.target]?.name)):null;
        recipients.set(id,{target:owner?.target,reason:'기존 방 대표 발급 기록이 있어요.'});
        continue;
      }
      const {tieStat}=ROOM_EXCLUSIVE[id];
      const support=e=>tieStat?Number.parseInt(e.stats.find(([label])=>label===tieStat)?.[1],10)||0:0;
      const compare=(a,b)=>b.v-a.v||support(b)-support(a);
      entries.sort(compare);
      const tied=entries.length>1&&compare(entries[0],entries[1])===0;
      recipients.set(id,tied?{reason:'공동 1위라 방 대표를 발급하지 않았어요.'}:{target:entries[0].target,reason:'다른 참여자가 방 대표로 선정됐어요.'});
    }
    return recipients;
  }
  function roomBlock(e,recipients){
    const choice=recipients.get(e.s.id);
    return choice&&choice.target!==e.target?choice.reason:'';
  }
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
  function roomApplications(result,db){return db.applications?.[result.fp]||{};}
  function appliedCards(result,TD,db,issuer,recipient){
    const prior=roomApplications(result,db)[issuer];
    if(!Array.isArray(prior))return [];
    const look=makeLook(result.fp,TD,db);
    return prior.flatMap(({person,id})=>{
      if(recipient!=null&&person!==recipient)return [];
      const p=result.people[person],e=p?.evals.find(e=>e.pass&&e.s.id===id&&issuersOf(e.s).includes(issuer));
      return e?[{person,name:p.name,main:e,issuer,look:look(p.name,e,issuer)}]:[];
    });
  }
  function issuedApplications(result,TD,db,recipient){
    if(result.recap)return [];
    return Object.keys(roomApplications(result,db)).flatMap(issuer=>appliedCards(result,TD,db,issuer,recipient));
  }
  function issuerOptions(result,db,recipient){
    if(result.recap)return [];
    const ledger=roomApplications(result,db),used=new Set(),map=new Map(),recipients=roomRecipients(result,db);
    for(const p of result.people)for(const c of p.automatic||[])used.add(p.i+'|'+trait(c.main));

    for(const rows of Object.values(ledger))if(Array.isArray(rows))for(const r of rows){const e=result.people[r.person]?.evals.find(e=>e.s.id===r.id);if(e)used.add(r.person+'|'+trait(e));}
    for(const p of result.people){
      if(!p.eligible||(recipient!=null&&p.i!==recipient))continue;
      for(const e of p.evals.filter(e=>e.pass&&!roomBlock(e,recipients)).sort(sortE)){
        for(const issuer of issuersOf(e.s)){
          if(!map.has(issuer))map.set(issuer,new Map());
          const people=map.get(issuer);
          if(!used.has(p.i+'|'+trait(e))&&!people.has(p.i))people.set(p.i,e);
        }
      }
    }
    for(const issuer of Object.keys(ledger))if(!map.has(issuer))map.set(issuer,new Map());
    return [...map].map(([issuer,people])=>{
      const prior=(ledger[issuer]||[]).filter(r=>recipient==null||r.person===recipient);
      const applied=prior.length>0;
      const candidates=applied?prior:[...people.values()].sort(sortE).slice(0,recipient==null?QUOTAS.issuerRecipients:1).map(e=>({person:e.target,id:e.s.id}));
      return {issuer,applied,count:candidates.length,candidates};
    }).filter(x=>x.applied||x.count>0).sort((a,b)=>a.issuer.localeCompare(b.issuer,'ko'));
  }
  function applyIssuer(result,TD,db,issuer,recipient){
    const opt=issuerOptions(result,db,recipient).find(x=>x.issuer===issuer);
    if(!opt)throw Error('해당 기관의 추가 발급 자격자가 없습니다.');
    if(!opt.applied){
      db.applications??={};db.applications[result.fp]??={};
      const prior=db.applications[result.fp][issuer]||[];
      db.applications[result.fp][issuer]=[...prior,...opt.candidates.map(x=>({...x}))];
    }
    return appliedCards(result,TD,db,issuer,recipient);
  }
  function participation(p,look){
    return {kind:p.eligible?'default':'observer',title:'대화 참여 인증서',issuer:'단톡방 인사처',type:'인증서',
      copy:'이 방의 대화에 참여한 기록을 인증합니다.',stats:[['메시지',p.msgs],['활동일',p.days+'일']],
      reason:'메시지 1개 이상이 기록된 참여자',look:look(p.name,{s:{id:p.eligible?'DEF':'OBS',type:'인증서'}})};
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
  function issueScenePack(result,TD,db,cards){
    const look=makeLook(result.fp+'|set-a',TD,db);
    return cards.flatMap((card,index)=>{
      const spec=root.Recap?.catalog[card.award];
      if(!spec||!card.recipients?.length)return [];
      const evidence=card.evidence;
      const main={s:{...spec,name:card.title,copy:'대화 장면을 바탕으로 이 상을 수여합니다.'},
        it:{kind:'story'},stats:evidence?.stats||[['대화 날짜',card.dates.join(' · ')]]};
      return [{main,issuer:spec.issuers,scene:true,quote:card.quote,citation:card.citation,evidence,name:card.recipients.join(' · '),look:look(String(index),main)}];
    });
  }
  function issueHighlights(result,TD,db){
    const look=makeLook(result.fp,TD,db);
    return result.highlights.map(main=>{
      const name=result.people[main.target].name;
      return {main,issuer:main.s.issuers,name,look:look(name,main)};
    });
  }
  function issue(){throw Error('기관별 신청을 이용해 주세요.');}
  function snapshot(result,cards){
    const {chat,c,fp,people,shared,battle,evals,pending,isDuo,deferred,recap,highlights}=result;
    const cleanBattle=battle?{...battle,rounds:battle.rounds.map(({show,...r})=>({...r,showA:r.a==null?'':show(r.a),showB:r.b==null?'':show(r.b)}))}:null;
    return JSON.parse(JSON.stringify({
      version:SNAPSHOT_VERSION,cards:cards.map(({excerpt,word,domain,...card})=>card),result:{chat:{room:{name:chat.room.name},people:chat.people,msgs:[{t:chat.msgs[0].t},{t:chat.msgs[chat.msgs.length-1].t}]},
      c:{room:{total:c.room.total}},fp,people,shared,battle:cleanBattle,evals,pending,isDuo,deferred,recap,highlights}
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
    const result={chat,c,fp,people,shared:[],battle,evals,highlights:[],pending:{AI:[],DATA:[]},isDuo,deferred:true,recap:true};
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
  function run(chat, SPEC, TD, db, options = {}) {
    const stage=options.stage||(()=>{}); stage(1);
    const c = options.computed || compute(chat); stage(2); const N = chat.people.length; const isDuo = N === 2;
    const M = c.M;
    const pilotIds=Array.isArray(options.ai?.confirmed)?new Set(options.ai.confirmed):null;
    const pilotSplit=pilotIds?aiCandidates(chat).filter(g=>g.rule==='R012'&&pilotIds.has(g.id)).map(g=>g.id):null;
    const split=splitCounts(chat,options.ai?.R012??pilotSplit);
    M.forEach((p,i)=>{p.splitConfirmed=split?split[i]:null;});
    M.forEach(p=>{p.joined=0;});
    for(const session of c.sessions)for(const member of session.members)M[member].joined++;
    const ctx = { total: c.room.total, kkTotal: M.reduce((a, p) => a + p.kk, 0), sessions: c.sessions.length, roomDays: c.room.days, wkDays: c.room.wkDays };
    const eligible = M.map(p=>p.msgs>=ELIGIBILITY.messages&&p.days.size>=ELIGIBILITY.days);
    // 방 지문: 처음 50개 메시지의 작성자 순서 + 시각, 비밀값 섞어서
    const fp = fnv('ibang-salt|' + chat.msgs.slice(0, 50).map((m) => m.a + '@' + m.t).join(',')).toString(16);
    const evals = [];
    const spec = (id) => SPEC[id];
    for (const it of I) {
      const s = roomCriteria(spec(it.id)); if (!s) continue;
      if(it.id==='R012'&&!split)continue;
      if (it.mode === 'duo' && !isDuo) { evals.push({ it, s, target: null, pass: false, reason: '1:1 대화 전용 (단톡방은 답장 대상을 알 수 없어요)' }); continue; }
      if (it.mode === 'group' && isDuo) { evals.push({ it, s, target: null, pass: false, reason: '단톡방 전용' }); continue; }
      if (it.scope === 'pair') {
        if (!isDuo) { evals.push({ it, s, target: null, pass: false, reason: '1:1 대화 전용' }); continue; }
        const v = it.val(c.pair, ctx), ok = it.ok(c.pair, ctx), pass = ok && v >= it.thr;
        evals.push({ it, s, target: 'pair', v, pass, reason: pass ? '' : !ok ? '최소 표본 미달' : '기준 ' + it.thr + it.unit + ' 미달', margin: pass ? clamp01(Math.log(v / it.thr) / Math.log(10)) : 0, stats: it.stats(c.pair, ctx) });
        continue;
      }
      if (it.scope === 'room') {
        const v = it.val(c.room, ctx), ok = it.ok(c.room,ctx)&&v!=null, pass = ok&&v >= it.thr;
        evals.push({ it, s, target: 'room', v, pass, reason: pass ? '' : !ok ? '최소 표본 미달' : '기준 ' + fmt(it.thr) + it.unit + ' 미달', margin: it.fixed != null ? it.fixed : pass ? clamp01(Math.log(v / it.thr) / Math.log(10)) : 0, stats: it.stats(c.room, ctx) });
        continue;
      }
      const vals = M.map((p, i) => (eligible[i] ? it.val(p, ctx) : null));
      const oks = M.map((p, i) => eligible[i] && vals[i] != null && it.ok(p, ctx));
      if (it.kind === 'thr') {
        M.forEach((p, i) => {
          if (!eligible[i]) return; const v = vals[i];
          const pass = oks[i] && (it.dir === 'low' ? v <= it.thr : v >= it.thr);
          const margin = !pass ? 0 : it.dir === 'low' ? clamp01((it.thr - v) / it.thr) : clamp01(Math.log(Math.max(v, 1e-9) / it.thr) / Math.log(10));
          if(it.id==='R012'&&pilotIds&&!Array.isArray(options.ai?.R012)&&!pass)return;
          evals.push({ it, s, target: i, v, pass, reason: pass ? '' : !oks[i] ? '최소 표본 미달' : '기준 ' + it.thr + it.unit + ' ' + (it.dir === 'low' ? '초과' : '미달'), margin, stats: it.stats(p, ctx) });
        });
      } else {
        const cand = M.map((p, i) => i).filter((i) => oks[i]);
        if (cand.length < 1 || M.filter((p, i) => eligible[i]).length < 2) { M.forEach((p, i) => { if (eligible[i]) evals.push({ it, s, target: i, v: vals[i], pass: false, reason: cand.length ? '비교할 자격자가 2명 미만' : '최소 표본 미달', margin: 0, stats: it.stats(p, ctx) }); }); continue; }
        const better = (a, b) => (it.kind === 'max' ? a > b : a < b);
        let best = null; cand.forEach((i) => { if (best == null || better(vals[i], best)) best = vals[i]; });
        const others = M.map((p, i) => i).filter((i) => eligible[i] && vals[i] !== best && vals[i] != null).map((i) => vals[i]);
        const second = others.length ? others.reduce((a, b) => (better(a, b) ? a : b)) : null;
        const margin = second == null ? 0.5 : it.kind === 'max' ? clamp01((best - second) / best) : clamp01((second - best) / second);
        M.forEach((p, i) => {
          if (!eligible[i]) return; const win = oks[i] && vals[i] === best; const tie = win && cand.filter((j) => vals[j] === best).length > 1;
          evals.push({ it, s, target: i, v: vals[i], pass: win, tie: tie, reason: win ? (tie ? '공동 1위' : '') : !oks[i] ? '최소 표본 미달' : '1위 아님 (1위 ' + fmt(r1(best)) + it.unit + ')', margin: win ? margin : 0, stats: it.stats(p, ctx), rank: true });
        });
      }
    }
    for(const e of evals){if(e.s.id==='R064'&&e.target==='room')e.runs=c.room.dayRuns;else if(e.s.id==='R062'&&typeof e.target==='number')e.runs=M[e.target].weekRuns;}
    evals.push(...aiPositiveEvals(chat,SPEC,options.ai?.confirmed,eligible));
    const aiFinished=new Set(Array.isArray(options.ai?.R012)?['R012']:[]);
    let preparedAI;
    for(const [rule,decisions] of Object.entries(options.ai?.decisions||{})){
      if(!AI_V2_RULES.includes(rule))continue;
      const r=aiRuleEval(chat,SPEC,rule,decisions,options.ai?.dictionaryVerified,preparedAI??=prepareAI(chat));
      // A v2 assessment supersedes old partial positive evidence for this rule.
      for(let i=evals.length-1;i>=0;i--)if(evals[i].s.id===rule)evals.splice(i,1);
      evals.push(...r.evals);if(r.complete)aiFinished.add(rule);
    }
    stage(3);
    // Rarity is a configured prior, not a chatroom qualification rate.
    for(const e of evals){
      if(!e.pass)continue;
      const prior=Number.isFinite(e.it.rare)?clamp01((e.it.rare-1)/2):0.5;
      e.parts={margin:e.margin,rare:prior,fun:((FUN[e.s.id]??2)-1)/2};
      e.score=W.margin*e.parts.margin+W.rare*e.parts.rare+W.fun*e.parts.fun;
    }
    const look=makeLook(fp,TD,db);
    const card=e=>({main:e,issuer:issuersOf(e.s)[0],versions:[],look:look(typeof e.target==='number'?chat.people[e.target]:e.target,e)});
    const selectedBy=new Map(),traitsBy=new Map(),themesBy=new Map(),awardPeople=new Set(),awardThemes=new Set();
    const get=(map,k)=>{if(!map.has(k))map.set(k,new Set());return map.get(k);};
    // Respect already-issued applications when recalculating the same room.
    for(const rows of Object.values(db.applications?.[fp]||{}))if(Array.isArray(rows))for(const r of rows){
      const prior=evals.find(e=>e.target===r.person&&e.s.id===r.id);
      if(prior){get(traitsBy,r.person).add(trait(prior));get(themesBy,r.person).add(theme(prior));}
    }
    function select(pool,award=false){
      const candidates=pool.filter(e=>!get(traitsBy,e.target).has(trait(e)));
      const reuse=e=>Number(get(themesBy,e.target).has(theme(e)))+Number(award&&awardPeople.has(e.target))+Number(award&&awardThemes.has(theme(e)));
      candidates.sort((a,b)=>b.score-a.score||b.parts.margin-a.parts.margin||reuse(a)-reuse(b)||sortE(a,b));
      const e=candidates[0];if(!e)return null;
      get(traitsBy,e.target).add(trait(e));get(themesBy,e.target).add(theme(e));
      if(!selectedBy.has(e.target))selectedBy.set(e.target,[]);selectedBy.get(e.target).push(e);
      if(award){awardPeople.add(e.target);awardThemes.add(theme(e));}
      return e;
    }
    const recipients=roomRecipients({fp,evals,people:chat.people.map(name=>({name}))},db);
    const passedAll=evals.filter(e=>{
      if(!e.pass)return false;
      const note=roomBlock(e,recipients);
      if(note)e.roomNote=note;
      return !note;
    }),awards=[];
    const commendations=passedAll.filter(e=>e.s.type==='표창장');
    for(let i=0;i<QUOTAS.commendations;i++){const e=select(commendations,true);if(e)awards.push(e);}
    // Within each round, compare qualified evidence across the available recipients.
    const personal=passedAll.filter(e=>typeof e.target==='number');
    const order=M.map((_,i)=>i).filter(i=>eligible[i]);
    for(const type of ['인증서','질병','인증서','인증서']){
      const remaining=new Set(order);
      while(remaining.size){
        const chosen=select(personal.filter(e=>remaining.has(e.target)&&e.s.type===type));
        if(!chosen)break;remaining.delete(chosen.target);
      }
    }
    for(const i of order){
      const best=personal.filter(e=>e.target===i).sort(sortE)[0];
      if(best&&['칭호','고발서'].includes(best.s.type))select(personal.filter(e=>e.target===i&&['칭호','고발서'].includes(e.s.type)));
    }
    const people=chat.people.map((name,i)=>{
      const mine=evals.filter(e=>e.target===i);
      const res={name,i,eligible:eligible[i],msgs:M[i].msgs,days:M[i].days.size,evals:mine,rep:null,list:[],automatic:[],fallback:null};
      const selected=selectedBy.get(i)||[];
      if(selected.length){
        res.automatic=selected.sort(sortE).map(card);res.rep=res.automatic[0];res.list=res.automatic.slice(1);
      }
      if(res.msgs>0&&!res.automatic.some(c=>c.main.s.type==='인증서'))res.fallback=participation(res,look);
      return res;
    });
    stage(4);
    const sharedEval=awards.filter(e=>typeof e.target!=='number');
    const sharedPool=passedAll.filter(e=>(e.target==='pair'||e.target==='room'||(typeof e.target==='string'&&e.target.startsWith('pair:')))&&e.s.type!=='표창장');
    for(let next=select(sharedPool);next;next=select(sharedPool))sharedEval.push(next);
    const shared=sharedEval.sort(sortE).map(card);
    // 1:1 대결
    let battle = null;
    if (isDuo && eligible[0] && eligible[1]) battle = verdict(M, c, chat);
    stage(5);
    const result={chat,c,fp,people,shared,battle,evals,pending:{AI:PENDING.AI.filter(id=>!aiFinished.has(id)),DATA:PENDING.DATA},isDuo};
    result.applyIssuer=(issuer,recipient)=>applyIssuer(result,TD,db,issuer,recipient);
    return result;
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

  const api = { ROOMS, gen, compute, statsCards, statCandidates, splitCandidates, aiCandidates, AI_V2_RULES, AI_MIN_EVENTS, aiCountUnit, aiRulePlan, aiRulePlans, aiRulePage, aiRuleEval, spacingCounts, weekdayPattern, monthComparisons, spamCounts, run, runRecap, snapshot, issue, issuePerson, issueScenePack, issueHighlights, issuerOptions, applyIssuer, issuedApplications, QUOTAS, trait, theme, I, fmt, dateLabel, W, ELIGIBILITY, SNAPSHOT_VERSION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
