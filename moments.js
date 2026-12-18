/* Issuing pipeline: rules find moments → a small model scores them → up to 5 per person are named and worded.
   Runs on the device. Public fields (name, copy, stats, viz) never contain chat text; quotes and citations stay local. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const D = node ? require('./moment-rules') : root.MomentRules, MODEL = node ? require('./moment-model') : root.MomentModel, TEXT = node ? require('./issue-text') : root.IssueText, GATHER = node ? require('./gather') : root.Gather, ONE = node ? require('./one-liner') : root.OneLiner;
  const X = s => new RegExp(s, 'u'), BASE = Date.UTC(2026, 0, 1), DAY = 1440;
  const R = { no: X(D.no), bad: X(D.bad), priv: X(D.priv), neg: X(D.neg), o2: X(D.o2), broke: X(D.broke), spend: X(D.spend), badev: X(D.badev), pos: X(D.pos), ot: X(D.ot), bad0: X(D.bad0), ask: X(D.ask), me: X(D.me), hi: X(D.hi), bday: X(D.bday), low: X(D.low) };
  const TOP = Object.entries(D.top).map(([k, p]) => [k, X(p)]);
  const SHAPES = D.shapes.map(([k, a, b, lo, hi, neg]) => ({ k, a: X(a), b: X(b), lo: lo * 60, hi: hi * 60, neg }));
  const DEN = D.den.map(([t, a, b]) => [t, X(a), X(b)]), ADV = D.adv.map(([t, a, b]) => [t, X(a), b && X(b)]);
  const THEMES = D.themes.map(([k, say, p, v]) => ({ k, say, re: X(p), v }));
  const KB = { words: new Map(Object.entries(D.kb.words)), expr: Object.entries(D.kb.expr).map(([k, p]) => [k, X(p)]), violate: D.kb.violate, p: Object.fromEntries(Object.entries(D.kb.p).map(([k, p]) => [k, X(p)])), ng: X(D.kb.ng), ot: X(D.kb.ot) };
  const TAIL = /^(?:이|가|은|는|을|를|도|만|에|에서|이랑|랑|로|으로|까지|부터|나|이나|의|나도|이라|라|집|좀|한잔|한판|ㄱ+|고|하\S*|해\S*|했\S*|함|할\S*|한\S*|먹\S*|마\S*|사\S*|샀\S*|시\S*|땡\S*|끊\S*|접\S*|타\S*|탔\S*|보\S*|봤\S*|볼\S*|가\S*|갔\S*|갈\S*|ㅋ+|ㅠ+)?$/u;
  const OWN = new Map(Object.entries(D.own));
  const INVITE = /(?:할|갈|볼|놀|먹을|마실|살) ?사람|놀아줘|심심|(?:^|\s)ㄱ\?|[하가먹보]자$|할래\??$|갈래\??$|ㄱㄱ\?|오세요|모집|구함|구해요|배고프|배고파|졸려|만나자/u;
  const START = /(?:할|갈|볼|놀|먹을|마실|살) ?사람|놀아줘|심심|ㄱ\?|할래|갈래|ㄱㄱ\?|오세요|모집|구함|구해요|들어와|하자$|가자$|해볼까|할까\??$/u;
  const END = /안 ?(?:켜|됨|돼|되|나와|들어|해|할)|못 ?|나가[졌짐]|아무도|없(?:냐|네|음|어)|포기|자야|잔다|담에|다음에|귀찮|ㅠ|망|걍 |결국|끝|그냥|혼자|내일 ?하/u;
  const CALL = ['심심', '배고', '졸려', '놀아', '배그', '롤', '술', '밥', '피방', '축구', '볼링', '영화', '노래방', '마크', '발로'];
  const WHY = { 그만둠: '그만두겠다고 해놓고 다시 함', 싫다면서: '싫다고 해놓고 계속함', 계획: '하겠다고 해놓고 안 함', '긍정 해석': '안 좋은 상황을 억지로 좋게 봄', 부정: '아니라고 해놓고 스스로 증명함', 조언: '남에게 조언해 놓고 본인은 반대로 함', '남 욕': '남을 흉봐 놓고 본인도 똑같이 함', 마지막: '마지막이라고 해놓고 또 함', '돈 없음': '돈 없다고 해놓고 돈을 씀',
    부탁: '사라졌다 돌아와서 부탁부터 함', 인사: '사라졌다 돌아와서 태연하게 인사함', 참견: '사라졌다 돌아오자마자 끼어듦', 기타: '한참 사라졌다가 뜬금없는 말로 돌아옴' };
  /* 상식 사전의 관계 → 이름에 쓸 틀과 주제 */
  const KBSHAPE = { 금주: ['그만둠', '술'], 금연: ['그만둠', '담배'], '게임 끊기': ['그만둠', '게임'], 'SNS 끊기': ['그만둠', '인스타'], '다이어트 → 먹음': ['이탈', '고칼로리'], '다이어트 → 술': ['이탈', '고칼로리'], '절약 → 지출': ['돈 없음', '돈'], '절약 → 비싼 것': ['돈 없음', '쇼핑'], '절약 → 술': ['돈 없음', '술'], '절약 → 외식': ['돈 없음', '음식'],
    '공부 → 게임': ['이탈', '게임'], '공부 → SNS': ['이탈', 'SNS'], '공부 → 영상': ['이탈', '영상'], '공부 → 놀기': ['이탈', '놀기'], '공부 → 술': ['이탈', '술'], '주식 끊기': ['그만둠', '주식'], '운동 → 포기': ['이탈', '운동'], '운동 → 먹음': ['이탈', '고칼로리'], '카페인 끊기': ['그만둠', '커피'], '솔로 선언 → 연애': ['이탈', '연애'], '야식 끊기': ['그만둠', '음식'] };

  /* ---------- 점수 모델 ---------- */
  const W = {};
  for (const k of ['funny', 'sense']) { const s = typeof atob === 'function' ? atob(MODEL[k].w) : Buffer.from(MODEL[k].w, 'base64').toString('latin1'), a = new Int8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); W[k] = a; }
  const MASK = (1 << MODEL.bits) - 1;
  const hash = (s, h = 0x811c9dc5) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
  const QSEED = hash('q'), CSEED = hash('c'), WC = MODEL.ctx || 0;
  /* 글자 조각 → 칸 번호별 값 (칸마다 1 + log 횟수, 길이 1로 맞춤) */
  const bag = (text, seed, top, into, weight) => {
    const tf = new Map();
    for (const word of text.split(/\s+/)) { if (!word) continue; const a = [' ', ...word, ' ']; for (let n = 1; n <= top; n++) for (let i = 0; i + n <= a.length; i++) { if (n === 1 && a[i] === ' ') continue; const g = a.slice(i, i + n).join(''); tf.set(g, (tf.get(g) || 0) + 1); } }
    const v = new Map(); for (const [g, n] of tf) { const b = hash(g, seed) & MASK; v.set(b, (v.get(b) || 0) + 1 + Math.log(n)); }
    let norm = 0; for (const x of v.values()) norm += x * x; norm = Math.sqrt(norm) || 1;
    for (const [b, x] of v) into.set(b, (into.get(b) || 0) + weight * x / norm);
  };
  /* ctx: 학습 때와 같은 꼴의 주변 메시지 글 ('나: … / A: ★…'). family: 종류별 눈금 맞춤 */
  function logits(head, quotes, ctx, family) {
    const f = new Map(); bag(quotes.join(' '), QSEED, 4, f, 1); if (ctx && WC) bag(ctx, CSEED, 3, f, WC);
    const r = {};
    for (const k of ['funny', 'sense']) { let z = 0; for (const [b, x] of f) z += W[k][b] * x; for (const h of head) if (h) z += W[k][hash('h' + h) & MASK] * .4; z = z * MODEL[k].s + MODEL[k].b; const a = MODEL[k].aff && family && MODEL[k].aff[family]; r[k] = a ? a[0] * z + a[1] : z; }
    return r;
  }
  const sig = z => 1 / (1 + Math.exp(-z));
  /* 합격선. 사람과 함께 판정한 순간 3,146개에서 고름. 폭주 · 무시당함은 사례가 적어 규칙 조건을 더 좁힘 */
  const GATE = { 들킴: { funny: .3, sense: .5 }, 상습: { funny: .3, sense: .5 }, 유행어: { funny: .4, sense: 0 }, 잠수: { funny: .6, sense: 0 }, 무시당함: { funny: .3, sense: 0 }, 폭주: { funny: .55, sense: 0 } };
  /* 종류마다 점수의 뜻이 달라서, 실제로 웃겼던 비율로 맞춤 */
  const CAL = { 들킴: [.10, .75], 상습: [.30, .45], 유행어: [.20, .5], 잠수: [.05, .36], 무시당함: [.15, .1], 폭주: [.05, .5] };

  /* 누가 봐도 어긋난 두 말은 점수가 낮아도 통과. 판정한 순간들에서 이 꼴은 14개 중 13개가 웃김 (표본이 작음) */
  const SURE = { 그만둠: [/(?:끊는다|끊을 ?(?:거|래|게)|끊었|끊어야|끊음|접는다|접을 ?(?:거|래|게)|접었|접음|은퇴|지웠|지움|삭제했)/u, /(?:(?<![ㄱ-ㅎ])ㄱㄱ?$|[가하먹마보]자|마시자|땡[기긴김]|[하먹마]고 ?싶|마시고 ?싶|하러|먹으러|마시러|는 ?중|마심|한 ?판|한잔)/u],
    계획: [/(?:부터 |이제 |오늘은 |꼭 |진짜 ).{0,12}(?:한다|할 ?거|할게|해야|시작|간다|갈 ?거|가야|뺀다|뺄)|시작한다|부터 ?시작/u, /(?:안 ?(?:했|갔)|하기 ?싫|가기 ?싫|하나도 ?안|못 ?(?:했|갔))/u],
    조언: [/^(?:.{0,12} )?(?:공부 ?(?:해라|하셈|해$)|술.{0,4}적당히|일찍 ?자(?:라|셈))/u, /(?:하기 ?싫|안 ?잤|못 ?잤|마시|소주|한잔)/u] };
  const MAYBE = /면$|면 |라고|라며|했던|어제|예전|\?|너 |니가|형 |애들|걔|쟤|[가-힣]{2,3}(?:야|아) /u;
  const TOPRE = new Map(TOP);
  const sure = (shape, topic, a, b) => { const r = SURE[shape], t = TOPRE.get(topic); return !!r && !!t && t.test(a) && (t.test(b) || shape === '조언') && r[0].test(a) && r[1].test(b) && !MAYBE.test(a) && !MAYBE.test(b); };

  const span = m => m < 60 ? Math.max(1, Math.round(m)) + '분' : m < DAY ? Math.round(m / 60) + '시간' : Math.round(m / DAY) + '일';
  const dayOf = m => Math.floor(m.t / DAY), num = n => new Intl.NumberFormat('ko-KR').format(n);
  const dateLabel = m => { const d = new Date(BASE + m.t * 60000); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; };
  const pad = n => String(n).padStart(2, '0');
  const stampOf = m => { const d = new Date(BASE + m.t * 60000 + (m.second || 0) * 1000); return pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()); };
  const clock = m => pad(Math.floor(m.t % DAY / 60)) + ':' + pad(Math.floor(m.t % 60));
  const WD = '목금토일월화수', HOUR = ['새벽', '오전', '오후', '저녁', '밤'];   // 2026-01-01은 목요일
  const hourOf = t => Math.floor(((t % DAY) + DAY) % DAY / 60), hourName = h => h === 0 ? '밤 12시' : h === 12 ? '낮 12시' : HOUR[h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : h < 21 ? 3 : 4] + ' ' + ((h % 12) || 12) + '시', sayHour = t => hourName(hourOf(t)), sayDay = t => WD[((Math.floor(t / DAY) % 7) + 7) % 7] + '요일', isLate = t => { const h = hourOf(t); return h >= 23 || h < 5; };
  const dayLabel = d => dateLabel({ t: d * DAY }), longSpan = m => m < 60 ? Math.max(1, Math.round(m)) + '분' : m < DAY ? Math.floor(m / 60) + '시간' + (Math.round(m % 60) ? ' ' + Math.round(m % 60) + '분' : '') : span(m);
  const timeOf = m => m.t + (Number.isInteger(m.second) ? m.second / 60 : 0);

  /* ---------- 1. 규칙으로 후보 찾기 ---------- */
  function find(chat, { deadline = Infinity, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) } = {}) {
    const out = [], late = () => now() >= deadline;
    const names = new Set();
    for (const p of chat.people) { const n = String(p).trim(); for (const w of [n, ...n.split(/[\s/_·()-]+/u)]) { if (w.length >= 2) names.add(w); if (/^[가-힣]{3}$/u.test(w)) names.add(w.slice(1)); } }
    const nameRe = names.size ? new RegExp([...names].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gu') : null;
    const clean = t => { t = t.replace(/https?:\/\/\S+/g, '[링크]').replace(/[\w.+-]+@[\w-]+\.\w+/g, '[메일]').replace(/\d[\d\- ]{6,}\d/g, '[번호]').replace(/@\S+/g, '@○○'); if (nameRe) t = t.replace(nameRe, '○○'); return Array.from(t.replace(/(○○){2,}/g, '○○')).slice(0, 90).join(''); };
    // 글이 있는 메시지만. row = 원래 위치
    const M = [];
    for (let i = 0; i < chat.msgs.length; i++) { const m = chat.msgs[i]; if (m.type !== 'text' || !m.text) continue; const x = m.text.trim(); if (!x || R.no.test(x) || /선물 ?받(?:기|으러)|지금 바로 .{0,12}가기/u.test(x)) continue; M.push({ a: m.a, t: timeOf(m), x, row: i, m }); }
    const N = M.length; if (N < 20) return out;
    const small = N < 100;   // 아주 짧은 대화: 그 자리에서 증명되는 순간만 찾고, 방 전체를 세는 카드는 만들지 않음
    const mine = new Map(), at = new Int32Array(N); for (let i = 0; i < N; i++) { const a = M[i].a; if (!mine.has(a)) mine.set(a, []); at[i] = mine.get(a).length; mine.get(a).push(i); }
    const people = [...mine].filter(([, l]) => l.length >= 10).length, group = people > 2;
    const closed = new Map(), GRAVE = /죽어 ?버리고 ?싶|자해|뛰어내리|목숨/u,
      hush = i => { let v = closed.get(i); if (v === undefined) closed.set(i, v = R.bad.test(M[i].x) || R.priv.test(M[i].x) || GRAVE.test(M[i].x)); return v; };
    /* '아까 그건 자막이야', '하자는 거 아님': 본인이 거둬들인 말은 증거로 쓰지 않음 */
    const VOID = /(?:하자는|한다는|했다는|간다는|산다는|라는|하는) ?(?:거|게|말|뜻|얘기) ?(?:아님|아니|ㄴㄴ)|(?:자막|대사|가사|인용|복붙|예문|광고 ?문구|소설|드립)(?:이야|임|인데|이었|였|이라|이에요|입니다)(?=$|\s|[ㅋㅎ.~!])|(?:농담|장난|뻥|구라)(?:이야|임|이었|이지|이에요|입니다)(?=$|\s|[ㅋㅎ.~!])/u;
    for (let i = 0; i < N; i++) { if (M[i].x.length > 60 || !VOID.test(M[i].x)) continue; const I = mine.get(M[i].a), tail = /^(?:아 ?)?(?:농담|장난|뻥|구라|드립)/u.test(M[i].x), key = (M[i].x.match(/[가-힣A-Za-z]+/gu) || []).filter(w => !/^(?:아|지금|하자는|거|아님|위에|아까|그거|두|줄|내가|나|그|이)$/u.test(w)).map(w => w.length > 2 ? w.slice(0, 2) : w); closed.set(i, true);
      for (let k = at[i] - 1, c = 0; k >= 0 && M[i].t - M[I[k]].t <= 60; k--, c++) if ((tail && c === 0) || key.some(w => M[I[k]].x.includes(w))) closed.set(I[k], true); }
    const near = (i, n = 5) => { for (let j = Math.max(0, i - n); j <= Math.min(N - 1, i + n); j++) if (hush(j)) return true; return false; };
    const inline = i => '「' + Array.from(M[i].x.replace(/\s+/g, ' ').replace(/[「」]/g, '').replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\d[\d\- ]{7,}\d/g, '[가림]')).reduce((s, c, k, all) => k < 16 || all.length <= 18 ? s + c : k === 16 ? s.trim() + '…' : s, '') + '」';
    const quote = (i, role) => ({ role, who: chat.people[M[i].a] || '', text: Array.from(M[i].x.replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\d[\d\- ]{7,}\d/g, '[가림]')).slice(0, 140).join(''), at: stampOf(M[i].m) });
    const G = (a, b) => M[b].t - M[a].t;
    const LAUGH = /ㅋ{2,}|ㅎ{2,}|웃기|😂|🤣/u, speakers = (a, b, not) => { const z = new Set(); for (let j = a; j < b; j++) if (M[j].a !== not) z.add(M[j].a); return z.size; };
    /* 두 시점 사이를 n칸으로 나눠 셈. 가장 붐빈 칸도 돌려줌 */
    const bin = (a, b, n, test) => { const v = new Array(n).fill(0), S = Math.max(1, G(a, b)); for (let j = a + 1; j < b; j++) if (!test || test(M[j])) v[Math.min(n - 1, Math.floor(G(a, j) / S * n))]++; const top = v.indexOf(Math.max(...v)); return { v, top, when: M[a].t + (top + .5) / n * S }; };
    /* 학습 입력(mkpool.py ser)과 같은 꼴: 앞 두 인용 주변 메시지, 본인은 '나', 나머지는 A, B…, 인용 줄에 ★ */
    const around = (idx, family) => { const n = family === '상습' ? 2 : family === '유행어' ? 3 : 5, me = M[idx[0]].a, star = new Set(idx), anchors = family === '잠수' ? [idx[idx.length - 1]] : [...new Set(idx.slice(0, 2))];
      return anchors.map(c => { const mp = new Map([[me, '나']]), s = []; let prev = '';
        for (let z = Math.max(0, c - n); z <= Math.min(N - 1, c + n); z++) { const a = M[z].a; if (!mp.has(a)) mp.set(a, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[(mp.size - 1) % 26]); const u = mp.get(a); s.push((u === prev ? '' : u + ': ') + (star.has(z) ? '★' : '') + Array.from(clean(M[z].x).replace(/\n/g, ' ')).slice(0, 60).join('')); prev = u; }
        return s.join(' / '); }).join(' '); };
    function emit(o, head, idx, roles) {
      const z = logits(head, idx.map(i => clean(M[i].x)), around(idx, o.family), o.family), plain = o.family === '들킴' && sure(o.shape, o.topic, M[idx[0]].x, M[idx[1]].x), f = plain ? Math.max(.7, sig(z.funny)) : sig(z.funny), s = sig(z.sense), g = GATE[o.family], c = CAL[o.family];
      if (small && !['들킴'].includes(o.family)) return false;
      if (f < g.funny || (!plain && s < g.sense)) return false;
      out.push(Object.assign(o, { target: M[idx[o.own ?? 0]].a, funny: f, sense: s, score: c[0] + c[1] * f, rows: [...new Set(idx.map(i => M[i].row))], quotes: idx.map((i, k) => quote(i, roles[k])), ix: idx.slice() }));
      return true;
    }

    /* 잠수 */
    if (group) for (const [, I] of mine) {
      if (I.length < 8 || late()) continue;
      for (let k = 1; k < I.length; k++) {
        const a = I[k - 1], b = I[k], d = G(a, b) / DAY, o = b - a - 1; if (d < 5 || o < 80) continue;
        const q = []; for (let j = b; j < N && j < b + 10 && q.length < 4; j++) if (M[j].a === M[b].a && G(b, j) < 6) q.push(j);
        const t = q.find(j => !R.low.test(M[j].x) && M[j].x.length >= 3 && M[j].x.length <= 40); if (t === undefined || q.some(j => R.bday.test(M[j].x)) || near(t)) continue;
        const kind = R.ask.test(M[t].x) ? '부탁' : R.hi.test(M[t].x) ? '인사' : R.me.test(M[t].x) ? '참견' : '기타';
        let prev = -1; for (let j = a, c = 0; j >= 0 && c < 12; j--, c++) if (M[j].a === M[b].a && M[j].x.length >= 2 && !R.low.test(M[j].x)) { prev = j; break; }
        if (prev >= 0 && (M[prev].x.length > 60 || hush(prev))) prev = -1;
        const next = q.find(j => j > t && M[j].x.length >= 2 && M[j].x.length <= 60), idx = [...(prev >= 0 ? [prev] : []), t, ...(next !== undefined ? [next] : [])];
        const days = Math.round(d), bins = bin(a, b, 24).v, gone = { people: speakers(a + 1, b, M[b].a), times: 0, longest: true, greet: 0 };
        const perDay = new Map(); for (let j = a + 1; j < b; j++) { const x = Math.floor(M[j].t / DAY); perDay.set(x, (perDay.get(x) || 0) + 1); }
        const [pd, pn] = [...perDay].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0]; gone.peak = dayLabel(pd); gone.pn = pn;
        for (let z = 1; z < I.length; z++) { const dz = G(I[z - 1], I[z]) / DAY; if (dz < 5 || I[z] - I[z - 1] - 1 < 80) continue; if (z <= k) gone.times++; if (dz > d) gone.longest = false; }
        { const z = new Set(); for (let j = b + 1; j < N && G(b, j) <= 5; j++) if (M[j].a !== M[b].a) z.add(M[j].a); gone.greet = z.size; }
        /* 없는 동안 방이 그 사람을 찾은 말(이름 + 어디 · 죽었 · 살아 …): '침묵을 깼다'가 아니라 '방이 찾았다'는 일로 만듦 */
        const gn = (() => { const w = String(chat.people[M[b].a] || '').normalize('NFC').split(/[\s/_·()\-.\d]+/u).filter(x => /^[가-힣]{2,5}$/u.test(x))[0] || ''; return w.length >= 3 ? w.slice(-2) : w; })();
        let ms = 0, qs = -1; if (gn.length >= 2) for (let j = a + 1; j < b; j++) { if (M[j].a === M[b].a || hush(j)) continue; const x = M[j].x; if (!x.includes(gn) || !/어디|죽|살아|뭐함|뭐하|잠수|연락|탈주|나갔|실종|행방|안 ?보|없네|없냐|보고 ?싶/u.test(x)) continue; ms++; if (qs < 0 && x.length <= 22 && !/https?:|@/u.test(x)) qs = j; }
        const sw = qs >= 0 ? (() => { const w = String(chat.people[M[qs].a] || '').split(/\s+/)[0]; return /^[가-힣]{3}$/u.test(w) ? w.slice(1) : /^[가-힣]{2,4}$/u.test(w) ? w : ''; })() : '';
        emit({ family: '잠수', kind, shape: '', topic: '', group: '잠수/' + kind, degree: days, own: prev >= 0 ? 1 : 0, pay: t,
          vars: { d: days, n: num(o), first: dateLabel(M[a].m), last: dateLabel(M[b].m) }, cite: Object.assign({ Q1: inline(t) }, prev >= 0 ? { Q0: inline(prev) } : {}),
          ...(qs >= 0 ? { look: { QS: '「' + M[qs].x.replace(/\s+/g, ' ').trim() + '」', sn: sw, ms } } : {}),
          f: { d: days, o, prev: prev >= 0, people: gone.people, pn: gone.pn, times: gone.times, longest: gone.longest, late: isLate(M[b].t), greet: gone.greet, hello: /안녕|하이|ㅎㅇ|미안|죄송|오랜만|ㅈㅅ/u.test(M[t].x) },
          say: { d0: prev >= 0 ? dateLabel(M[prev].m) : '', h0: prev >= 0 ? sayHour(M[prev].t) : '', h1: sayHour(M[b].t), w1: sayDay(M[b].t), people: gone.people, per: num(Math.max(1, Math.round(o / days))), read: longSpan(o * 2 / 60), peak: gone.peak, pn: num(gone.pn), times: gone.times, greet: gone.greet },
          stats: [['사라진 기간', days + '일'], ['그 사이 메시지', o], ['마지막 목격', dateLabel(M[a].m)], ['귀환일', dateLabel(M[b].m)]], viz: { t: 'gap', v: bins, a: dateLabel(M[a].m), b: dateLabel(M[b].m), kpi: [['사라진 기간', days + '일'], ['놓친 메시지', num(o) + '개'], ['다 읽는 데', longSpan(o * 2 / 60)]], note: '본인이 없는 동안 ' + gone.peak + '에 가장 붐볐고, 그날 하루에만 ' + num(gone.pn) + '개가 오갔다.' } },
          ['잠수', WHY[kind]], idx, [...(prev >= 0 ? ['setup'] : []), 'payoff', 'reaction']);
      }
    }

    /* 상습 */
    for (const T of THEMES) {
      if (late()) return out;
      const by = new Map();
      for (let i = 0; i < N; i++) { const x = M[i].x; if (x.length < 3 || x.length >= 30 || !T.re.test(x) || (T.v ? R.bad0 : R.ot).test(x) || /대신|말고/u.test(x) || R.bad.test(x)) continue; if (!by.has(M[i].a)) by.set(M[i].a, []); by.get(M[i].a).push(i); }
      for (const [a, all] of by) {
        if (mine.get(a).length < 60) continue;
        const I = [], days = new Set(); for (const i of all) { const d = Math.floor(M[i].t / DAY); if (!days.has(d)) { days.add(d); I.push(i); } }
        if (I.length < 4) continue;
        const word = i => M[i].x.replace(/[^가-힣]/gu, ''), J = [0, I.length - 1], seen = new Set([word(I[0]), word(I[I.length - 1])]);
        for (const at of [Math.floor(I.length / 3), Math.floor(2 * I.length / 3)]) { let best = -1; for (let z = 0; z < I.length && best < 0; z++) for (const j of [at + z, at - z]) if (j > 0 && j < I.length - 1 && !J.includes(j) && !seen.has(word(I[j]))) { best = j; break; } if (best < 0) best = J.includes(at) || at < 1 ? -1 : at; if (best > 0) { J.push(best); seen.add(word(I[best])); } }
        J.sort((p, q) => p - q); const P = J.map(j => I[j]); if (P.length < 3 || P.some(i => near(i, 2))) continue;
        const D0 = I.map(i => Math.floor(M[i].t / DAY)), gaps = D0.slice(1).map((x, z) => x - D0[z]), mode = list => { const c = new Map(); for (const x of list) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0]; };
        const [hr] = mode(I.map(i => hourOf(M[i].t))), hs = I.filter(i => { const x = Math.abs(hourOf(M[i].t) - hr); return Math.min(x, 24 - x) <= 1; }).length / I.length, [wd, wn] = mode(I.map(i => sayDay(M[i].t))), [mo, mn] = mode(I.map(i => dateLabel(M[i].m).split(' ')[0])), mid = (D0[0] + D0[D0.length - 1]) / 2, h1n = D0.filter(x => x <= mid).length;
        const others = [...by].filter(([p]) => p !== a).map(([, l]) => new Set(l.map(i => Math.floor(M[i].t / DAY))).size);
        const f = I[0], l = I[I.length - 1], d = Math.max(1, Math.floor(M[l].t / DAY) - Math.floor(M[f].t / DAY));
        /* 가장 몰린 구간: 3 · 5 · 7 · 10 · 14일 창 중 (횟수 / √일수)가 가장 큰 것. 한 해 전체 대신 이 구간을 씀 (Hans: '10일 동안 26번'처럼) */
        const TT = all.map(i => M[i].t / DAY); let win = { n: 0, d: 1, s: 0 };
        for (let z = 0, e = 0; z < TT.length; z++) for (const L of [3, 5, 7, 10, 14]) { e = z; while (e + 1 < TT.length && TT[e + 1] - TT[z] < L) e++; const n = e - z + 1, sc = n / Math.sqrt(L); if (sc > win.n / Math.sqrt(win.d)) win = { n, d: L, s: z }; }
        emit({ family: '상습', kind: T.k, shape: '', topic: '', group: '상습/' + T.k, degree: I.length, vars: { n: I.length, d, first: dateLabel(M[f].m), last: dateLabel(M[l].m), wn: win.n, wd: win.d, wfirst: dateLabel(M[all[win.s]].m) },
          cite: Object.assign(Object.fromEntries(P.map((i, k) => ['Q' + (k + 1), inline(i)])), { QL: inline(P[P.length - 1]) }),
          f: { n: I.length, d, q: P.length, vary: new Set(P.map(word)).size >= 3, every: d / (I.length - 1), max: Math.max(...gaps), min: Math.min(...gaps), hourShare: hs, wn, mn, h1n, h2n: I.length - h1n, all: all.length, rank: others.filter(x => x > I.length).length + 1, rivals: others.filter(x => x >= 2).length },
          say: { every: Math.round(d / (I.length - 1)), max: Math.max(...gaps), min: Math.min(...gaps), hour: hourName(hr) + ' 무렵', wday: wd, wn, month: mo, mn, h1n, h2n: I.length - h1n, all: all.length, next: Math.max(2, Math.round(d / (I.length - 1))), rivals: others.filter(x => x >= 2).length, n5: (Math.floor(I.length / 5) + 1) * 5 },
          stats: [['같은 발언을 한 날', I.length + '일'], ['기간', d + '일'], ['첫 발언일', dateLabel(M[f].m)], ['최근 발언일', dateLabel(M[l].m)]],
          viz: { t: 'days', v: D0, kpi: [['접수일', I.length + '일'], ['평균 간격', Math.max(1, Math.round(d / (I.length - 1))) + '일'], ['최장 휴식', Math.max(...gaps) + '일']], note: hs >= .4 ? '주로 ' + hourName(hr) + ' 무렵에 나왔다.' : mo + '에 가장 많았고, 그달에만 ' + mn + '일이다.' } }, ['상습', T.say + ' 말을 여러 날 반복함'], P, P.map((_, k) => k === 0 ? 'setup' : k === P.length - 1 ? 'payoff' : 'reply'));
      }
    }

    /* 유행어 */
    {
      const use = new Map();
      for (let i = 0; i < N; i++) { const x = M[i].x; if (x.length > 60) continue; const ws = new Set(); for (const w of x.match(/[가-힣]+/gu) || []) { const v = OWN.has(w) ? w : OWN.has(w.slice(0, -1)) ? w.slice(0, -1) : ''; if (v) ws.add(v); } for (const v of ws) { if (!use.has(v)) use.set(v, new Map()); const u = use.get(v); if (!u.has(M[i].a)) u.set(M[i].a, []); u.get(M[i].a).push(i); } }
      for (const [w, u] of use) {
        const [a, I] = [...u].sort((p, q) => q[1].length - p[1].length)[0], I0 = mine.get(a), n = I.length, rest = [...u.values()].reduce((s, l) => s + l.length, 0) - n;
        if (n < 4 || n / (n + rest) < .6) continue;
        const seen = new Set(), P = []; for (const i of I.slice().sort((p, q) => Math.abs(M[p].x.length - 14) - Math.abs(M[q].x.length - 14) || p - q)) { if (M[i].x.length > 40 || seen.has(M[i].x) || near(i, 1)) continue; seen.add(M[i].x); P.push(i); if (P.length === 3) break; }
        if (P.length < 2) continue; P.sort((p, q) => p - q);
        const std = D.own[w] || '', stdn = std.length > 1 ? I0.filter(i => M[i].x.includes(std)).length : 0, dc = new Map(); for (const i of I) { const x = Math.floor(M[i].t / DAY); dc.set(x, (dc.get(x) || 0) + 1); }
        const firstUse = Math.min(...[...u.values()].map(l => l[0])), months = new Array(12).fill(0); for (const i of I) months[new Date(BASE + M[i].t * 60000).getUTCMonth()]++; const best = months.indexOf(Math.max(...months));
        emit({ family: '유행어', kind: '', shape: '', topic: '', group: '유행어/' + w, degree: n, vars: { n: num(n), m: num(rest) }, cite: { W: '「' + w + '」', Q1: inline(P[0]), Q2: inline(P[1]) },
          f: { n, mine: M[firstUse].a === a, days: dc.size, top: Math.max(...dc.values()), std: std.length > 1 && std !== w, stdn, fans: u.size - 1, rate: Math.round(I0.length / n) },
          say: { first: dateLabel(M[firstUse].m), last: dateLabel(M[I[n - 1]].m), pct: Math.round(n / (n + rest) * 100), days: dc.size, top: Math.max(...dc.values()), fans: u.size - 1, rate: num(Math.round(I0.length / n)), n2: num((Math.floor(n / 50) + 1) * 50), ...(std.length > 1 && std !== w ? { stdq: '‘' + std + '’', stdn: num(stdn) } : {}) },
          stats: [['본인 사용', n + '회'], ['나머지 전원', rest + '회'], ['방 안 점유율', Math.round(n / (n + rest) * 100) + '%']], viz: { t: 'share', v: [n, rest], m: months, kpi: [['본인', num(n) + '번'], ['나머지 전원', num(rest) + '번'], ['사용한 날', dc.size + '일']], note: (best + 1) + '월에 가장 많이 썼다. 그달에만 ' + months[best] + '번이다.' } }, ['유행어', '이 사람만 유독 자주 쓰는 말투'], P, ['setup', 'reply', 'payoff']);
      }
    }
    /* 여러 말을 모은 순간 (gather.js) */
    if (GATHER) out.push(...GATHER.find({ chat, M, N, mine, at, group, G, hush, quote, inline, dateLabel, dayLabel, clock, span, longSpan, num, hourName, sayHour, late, bin, stampOf, small,
      fun: q => sig(logits([], q.map(clean)).funny), months: I => { const v = new Array(12).fill(0); for (const i of I) v[new Date(BASE + M[i].t * 60000).getUTCMonth()]++; return v; } }));
    if (late()) return out;
    /* 시스템 안내(초대 · 나감 · added)를 인용한 카드는 버림 */
    { const SYS = /\b(?:added|removed|left the group|joined|reacted)\b|님이 .{0,40}(?:초대|나갔|들어왔)/u; for (let k = out.length - 1; k >= 0; k--) if (out[k].quotes && out[k].quotes.some(q => SYS.test(q.text))) out.splice(k, 1); }
    const tok = t => t.match(/[가-힣]{2,6}/gu) || [];

    /* 무시당함 */
    if (N >= 300) { const last = new Map();
      for (let i = 0; i < N; i++) {
        if ((i & 4095) === 0 && late()) return out;
        const x = M[i].x, a = M[i].a; if (x.length > 25 || !INVITE.test(x) || R.bad.test(x) || (last.has(a) && M[i].t - last.get(a) < 120)) continue;
        const key = CALL.find(w => x.includes(w)) || tok(x)[0]; if (!key || ['사람', '할사람', '갈사람'].includes(key)) continue;
        const I = mine.get(a), rep = []; for (let k = at[i] + 1; k < I.length && G(i, I[k]) <= 180; k++) if (G(i, I[k]) >= 5 && M[I[k]].x.length <= 40 && M[I[k]].x.includes(key) && INVITE.test(M[I[k]].x) && (!rep.length || G(rep[rep.length - 1], I[k]) >= 1)) rep.push(I[k]);
        if (!rep.length) continue;
        let m0 = 0, heard = false; for (let j = i + 1; j < rep[0]; j++) { if (M[j].a === a) continue; m0++; if (m0 <= 60 && (M[j].x.includes(key) || /^(?:ㄱ+|ㅇㅋ|나도|저도|콜|가자|하자|고|ㅇㅇ|와|ㄱㅊ)/u.test(M[j].x))) { heard = true; break; } }
        if (heard || m0 < 6) continue;
        const P = [i, ...rep.slice(0, 3)], e = P[P.length - 1]; if (near(i) || near(e)) continue; last.set(a, M[i].t);
        const S = Math.max(1, G(i, e)), bins = bin(i, e, 24, m => m.a !== a).v, o = bins.reduce((x, y) => x + y, 0), ppl = speakers(i + 1, e, a);
        let after = -1; for (let j = e + 1; j < N && G(e, j) <= 60; j++) if (M[j].a !== a && (M[j].x.includes(key) || /^(?:ㄱ+$|ㅇㅋ|나도|저도|콜|가자|하자|고$|ㅇㅇ)/u.test(M[j].x))) { after = G(e, j); break; }
        const kind = ['배고', '졸려', '심심'].includes(key) ? key : /사람|ㄱ\?|자$|래\??$|모집|구함/u.test(x) ? '모집' : '';
        emit({ family: '무시당함', kind, shape: '', topic: '', group: '무시당함/' + (kind || key), degree: P.length, vars: { n: P.length, m: num(o), gap: span(S) }, cite: { Q1: inline(i), QL: inline(e) },
          f: { n: P.length, g: S, people: ppl, after, late: isLate(M[i].t) }, say: { h1: sayHour(M[i].t), people: ppl, each: Math.max(1, Math.round(S / (P.length - 1))), ...(after >= 0 ? { after: span(Math.max(1, after)) } : {}) },
          stats: [['요청 횟수', P.length + '회'], ['걸린 시간', span(S)], ['그 사이 다른 메시지', o], ['날짜', dateLabel(M[i].m)]], viz: { t: 'gap', v: bins, a: clock(M[i].m), b: clock(M[e].m), p: P.map(j => Math.round(G(i, j) / S * 1000) / 1000), kpi: [['요청', P.length + '번'], ['기다린 시간', span(S)], ['지나간 메시지', num(o) + '개']], note: '그동안 ' + (ppl > 1 ? ppl + '명이 다른 이야기를 이어 갔다.' : '상대방은 다른 이야기를 이어 갔다.') } },
          ['무시당함', '같은 말을 반복하는데 대화는 다른 얘기로 흘러감'], P, ['setup', ...P.slice(1, -1).map(() => 'reply'), 'payoff']);
      }
    }

    /* 폭주 */
    { const last = new Map(), avg = new Map(); for (const [a, I] of mine) avg.set(a, I.length / new Set(I.map(i => Math.floor(M[i].t / DAY))).size);
      for (let i = 0; i < N; i++) {
        if ((i & 4095) === 0 && late()) return out;
        const x = M[i].x, a = M[i].a; if (x.length < 4 || x.length > 25 || !START.test(x) || R.bad.test(x) || (last.has(a) && M[i].t - last.get(a) < 180)) continue;
        const I = mine.get(a), S = []; for (let k = at[i] + 1; k < I.length && G(i, I[k]) <= 90; k++) S.push(I[k]);
        const av = avg.get(a); if (S.length < 15 || S.length < 3 * av) continue;
        const P = S.slice(8).filter(j => END.test(M[j].x) && M[j].x.length >= 4 && M[j].x.length <= 40 && !M[j].x.includes('?') && !R.bad.test(M[j].x)); if (!P.length) continue;
        const key = new Set(tok(x)), same = P.filter(j => tok(M[j].x).some(w => key.has(w))), e = (same.length ? same : P).at(-1); if (near(i) || near(e)) continue;
        const bins = new Array(18).fill(0); for (const j of [i, ...S]) bins[Math.min(17, Math.floor(G(i, j) / 5))]++;
        const av1 = Math.max(1, Math.round(av)), ratio = Math.round(S.length / av1), until = S[S.length - 1]; let rest = 0; for (let j = i + 1; j <= until; j++) if (M[j].a !== a) rest++;
        const chars = S.reduce((x, j) => x + Array.from(M[j].x.replace(/\s/g, '')).length, 0), peak = Math.max(...bins), pk = bins.indexOf(peak);
        if (emit({ family: '폭주', kind: '', shape: '', topic: '', group: '폭주', degree: S.length / av1, vars: { n: num(S.length), m: num(av1), x: ratio }, cite: { Q1: inline(i), Q2: inline(e) },
          f: { pm: S.length / 90, each: 5400 / S.length, peak, chars, share: S.length / (S.length + rest) * 100, others: rest, late: isLate(M[i].t) }, say: { first: dateLabel(M[i].m), h1: sayHour(M[i].t), pm: Math.max(1, Math.round(S.length / 90)), each: Math.round(5400 / S.length), peak, chars: num(chars), pages: num(Math.max(1, Math.round(chars / 200))), share: Math.round(S.length / (S.length + rest) * 100), others: num(rest) },
          stats: [['90분 동안', S.length + '개'], ['평소 하루', av1 + '개'], ['날짜', dateLabel(M[i].m)], ['시작 시각', clock(M[i].m)]], viz: { t: 'burst', v: bins, a: clock(M[i].m), b: clock({ t: M[i].m.t + 90 }), kpi: [['90분 동안', num(S.length) + '개'], ['평소 하루', num(av1) + '개'], ['원고지로', num(Math.max(1, Math.round(chars / 200))) + '장']], note: (pk ? '시작하고 ' + pk * 5 + '분 뒤부터 5분 동안이 절정이다. ' : '시작하자마자 첫 5분이 절정이다. ') + '이때만 ' + peak + '개를 보냈다.' } }, ['폭주', '가볍게 말을 꺼냈다가 혼자 폭주함'], [i, e], ['setup', 'payoff'])) last.set(a, M[i].t);
      }
    }

    /* 들킴: 같은 사람의 두 말이 같은 주제에서 어긋남 */
    const strict = N < 300;   // 짧은 대화에서는 누가 봐도 어긋난 두 말(SURE)만
    const memo = new Array(N), top = i => memo[i] || (memo[i] = TOP.filter(([, r]) => r.test(M[i].x)).map(([k]) => k));
    const wide = new Array(N), ctx = i => { if (wide[i]) return wide[i]; const z = new Set(top(i)); for (let j = Math.max(0, i - 3); j < Math.min(N, i + 3); j++) if (M[j].a === M[i].a && Math.abs(M[j].t - M[i].t) <= 1.5) for (const t of top(j)) z.add(t); return wide[i] = z; };
    const usable = i => M[i].x.length <= 40 && !R.bad.test(M[i].x), O2 = new Int8Array(N), other = i => O2[i] ? O2[i] === 1 : (O2[i] = R.o2.test(M[i].x) ? 1 : 2) === 1;
    const taken = new Set();
    function caught(shape, topic, why, label, i, j) {
      const key = shape + i; if (taken.has(key) || taken.has('r' + shape + j) || near(i) || near(j)) return;
      const g = G(i, j), between = M[j].row - M[i].row - 1, me = at[j] - at[i] - 1, all = j - i - 1, B = bin(i, j, 24), witness = (() => { const z = new Set(); for (let x = i + 1; x < N && G(i, x) <= 10; x++) if (M[x].a !== M[i].a) z.add(M[x].a); return z.size; })();
      let laugh = false; for (let x = j + 1; x < Math.min(N, j + 4) && G(j, x) <= 5; x++) if (M[x].a !== M[j].a && LAUGH.test(M[x].x)) laugh = true;
      if (strict && !sure(shape, topic, M[i].x, M[j].x)) return;
      if (emit({ family: '들킴', kind: '', shape, topic, group: shape + '/' + (TEXT.groupOf(topic) || topic), degree: g, vars: { gap: span(g), T: topic && topic !== '기타' ? topic : '본 안건', n: num(between), first: dateLabel(M[i].m), last: dateLabel(M[j].m) }, cite: { Q1: inline(i), Q2: inline(j) }, know: known(i, j),
        f: { g, me, others: all - me, wit: witness, laugh, late2: isLate(M[j].t), sameDay: Math.floor(M[i].t / DAY) === Math.floor(M[j].t / DAY), w1: sayDay(M[i].t), w2: sayDay(M[j].t) },
        say: { h1: sayHour(M[i].t), h2: sayHour(M[j].t), w1: sayDay(M[i].t), w2: sayDay(M[j].t), me: num(me), others: num(all - me), wit: witness, mins: num(Math.max(1, Math.round(g))), ramen: num(Math.floor(g / 4)), films: num(Math.floor(g / 120)), short3: span(Math.max(1, 4320 - g)), over3: span(Math.max(1, g - 4320)) },
        stats: [['첫 발언', dateLabel(M[i].m)], ['다음 발언', dateLabel(M[j].m)], ['간격', span(g)], ['그 사이 메시지', between]], viz: { t: 'two', g: span(g), v: B.v, kpi: [['간격', longSpan(g)], ['그 사이 메시지', num(all) + '개'], ['그중 본인', num(me) + '개']], note: all >= 10 ? '두 발언 사이에 이 방은 ' + dateLabel({ t: B.when }) + ' ' + sayHour(B.when) + ' 무렵 가장 바빴다.' : '두 발언은 거의 붙어 있다.', a: g < DAY ? clock(M[i].m) : dateLabel(M[i].m), b: g < DAY ? clock(M[j].m) : dateLabel(M[j].m) } }, ['들킴', why, label], [i, j], ['setup', 'payoff'])) { taken.add(key); taken.add('r' + shape + j); }
    }
    const con = new Array(N), concepts = i => { if (con[i]) return con[i]; const r = new Set();
      for (const w of M[i].x.toLowerCase().match(/[가-힣a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ]+/gu) || []) for (let L = Math.min(8, w.length); L > 0; L--) { const v = KB.words.get(w.slice(0, L)); if (v && TAIL.test(w.slice(L))) { for (const c of v) r.add(c); break; } }
      for (const [c, p] of KB.expr) if (p.test(M[i].x)) r.add(c); return con[i] = r; };
    /* 상식 사전에서 인용 속 낱말 찾기. 뜻과 낱말이 같은 것(공부 = 공부)은 쓸모가 없어 건너뜀 */
    function lookup(i) { for (const w of M[i].x.toLowerCase().match(/[가-힣a-zA-Z0-9]+/gu) || []) for (let L = Math.min(8, w.length); L > 1; L--) { const k = w.slice(0, L), v = KB.words.get(k); if (v && TAIL.test(w.slice(L))) { const c = v.find(x => x !== k && !['음식', '지출', '비싼것'].includes(x)) || v.find(x => x !== k); if (c) return [k, TEXT.conceptName(c)]; break; } } return null; }
    const PRICE = Object.entries(D.kb.price || {});
    function known(i, j) {
      const a = lookup(i), b = lookup(j), p = PRICE.find(([k]) => M[j].x.includes(k)), v = {}; let mode = '';
      if (a && b && a[0] !== b[0]) { mode = a[1] === b[1] ? 'same' : 'two'; v.k1 = '‘' + a[0] + '’'; v.c1 = a[1]; v.k2 = '‘' + b[0] + '’'; v.c2 = b[1]; } else if (b) { mode = 'one'; v.k2 = '‘' + b[0] + '’'; v.c2 = b[1]; }
      if (p) { v.pk = '‘' + p[0] + '’'; v.p1 = num(p[1][0]); v.p2 = num(p[1][1]); }
      return mode || p ? { mode, pk: !!p, v } : null;
    }
    const lastKb = new Map(), VA = new Set(KB.violate.map(v => v[1]));
    for (let i = 0; i < N; i++) {
      if ((i & 255) === 0 && late()) break;
      const x = M[i].x, a = M[i].a; if (!usable(i) || x.includes('?')) continue; const I = mine.get(a), ot = other(i);
      const fwd = function* (lo, hi) { for (let k = at[i] + 1; k < I.length && G(i, I[k]) <= hi; k++) if (G(i, I[k]) >= lo) yield I[k]; };
      for (const S of SHAPES) {
        if (!S.a.test(x) || (ot && S.k !== '남 욕')) continue;
        const direct = top(i).length > 0, T = direct ? top(i) : [...ctx(i)]; if (!T.length) continue; const left = new Map(T.map(t => [t, 0]));
        for (const j of fwd(S.lo, S.hi)) { if (!left.size) break; const y = M[j].x; if (!usable(j) || y.includes('?') || !S.b.test(y) || (S.neg && R.neg.test(y)) || other(j)) continue;
          for (const t of [...left.keys()]) { if (!ctx(j).has(t) || !(direct || top(j).includes(t))) continue; caught(S.k, t, WHY[S.k], t, i, j); const n = left.get(t) + 1; if (n >= 3) left.delete(t); else left.set(t, n); } }
      }
      if (!ot && R.broke.test(x)) for (const j of fwd(1.8, 4320)) if (usable(j) && R.spend.test(M[j].x) && !M[j].x.includes('?') && !other(j) && !R.neg.test(M[j].x)) { caught('돈 없음', '돈', WHY['돈 없음'], '돈', i, j); break; }
      if (!ot && R.badev.test(x)) for (let j = i + 1; j < Math.min(N, i + 7); j++) if (M[j].a === a && G(i, j) <= 6 && usable(j) && R.pos.test(M[j].x) && !M[j].x.includes('?') && !/안 ?좋|안 ?괜/u.test(M[j].x)) { const t = [...ctx(i)][0] || ''; caught('긍정 해석', t, WHY['긍정 해석'], t, i, j); break; }
      if (!ot) for (const [t, p, q] of DEN) if (p.test(x)) for (const j of fwd(1.8, DAY)) if (usable(j) && q.test(M[j].x) && !/안 ?|못/u.test(M[j].x) && !other(j)) { caught('부정', t, WHY.부정, t, i, j); break; }
      for (const [t, p, q] of ADV) if (p.test(x)) for (const j of fwd(3, q ? 4320 : 1200)) { if (!usable(j)) continue; const h = Math.floor(M[j].t % DAY / 60), h0 = Math.floor(M[i].t % DAY / 60); if (q ? q.test(M[j].x) && !other(j) : h >= 2 && h < 5 && (h0 >= 21 || h0 < 2)) { caught('조언', t, WHY.조언, t, i, j); break; } }
      if (x.length <= 45 && !KB.ot.test(x)) { const C = concepts(i); if (C.size) for (const [nm, ca, pa, cb, pb, h] of KB.violate) {
        if (!C.has(ca) || !KB.p[pa].test(x) || (pa === '시작' && KB.ng.test(x)) || (lastKb.has(nm + a) && M[i].t - lastKb.get(nm + a) < DAY)) continue;
        for (const j of fwd(3, h * 60)) { const y = M[j].x; if (!usable(j) || !concepts(j).has(cb) || !KB.p[pb].test(y) || KB.ot.test(y) || (pb !== '안함' && KB.ng.test(y))) continue;
          lastKb.set(nm + a, M[i].t); const [sh, t] = KBSHAPE[nm]; caught(sh, t, nm.includes('→') ? '‘' + nm + '’: 한 말과 행동이 다름' : '‘' + nm + '’ 해놓고 반대로 함', '', i, j); break; }
      } }
    }
    /* 장면 넓혀 읽기: 두 박자 카드도 앞뒤 대화를 더 읽어 그 장면의 세 번째 박자를 찾음 (Hans: 더 긴 구간을 보고 더 복잡한 이야기를)
       - 반응(QR): 결과가 나온 직후 8분 · 5개 안에서 다른 사람이 한 말. 받아치는 말(역시 · 그럴 줄 · 뭐야 …)만
       - 계기(QT): 결과 바로 앞 30분 안에서 다른 사람이 한 말 (변심 · 들킴만: 누가 무슨 말로 마음을 돌렸나) */
    const RX = /역시|그럴 ?줄|그렇지|그치|그럼 ?그렇|또 |또$|양심|뭐야|뭐임|뭐냐|뭔데|미친|미쳤|어이|레전드|ㄹㅇ|실화|헐|구라|거짓|믿|말이 ?되|노답|ㅉㅉ|에휴|하이고|아이고|어휴|웃기|개웃|이럴 ?줄|그러면 ?그렇|그 ?말 ?할 ?줄|알았다|알았어|알고 ?있었|맞지|봐봐|거봐|거 ?봐|ㄱㅂ|ㅋㅋ.*\?|\?\?/u;
    const tidy = z => { if (hush(z)) return ''; const t = M[z].x.replace(/\n/g, ' ').replace(/^[ㅋㅎㅠㅜ.!?~\s]+|[ㅋㅎㅠㅜ.!~\s]+$/gu, '').trim(); return t.length >= 2 && t.length <= 24 && (t.match(/[가-힣]/gu) || []).length >= 2 && !/https?:|@|\d{5,}/u.test(t) ? t : ''; };
    const nick = a => { const n = String(chat.people[a] || '').trim().split(/\s+/)[0]; return /^[가-힣]{3}$/u.test(n) ? n.slice(1) : /^[가-힣]{2,4}$/u.test(n) ? n : null; };
    const SCENE = new Set(['들킴', '변심', '평정심', '내로남불', '자백', '자답', '김칫국', '취침', '잠수', '주가', '협상']);
    /* 한 마디가 여러 줄로 끊겨 온 경우(지금 / 과외 하다가 / 망했거든) 앞뒤 1분 안의 같은 사람 줄을 붙여 한 문장으로 인용 */
    const lone = j => R.low.test(M[j].x) || hush(j) || (M[j].x.match(/[가-힣]/gu) || []).length < 2 || /[ㄱ-ㅎ]{2,}/u.test(M[j].x);
    const burst = i => { const me = M[i].a, P = [i]; let len = M[i].x.length; const seen = new Set([M[i].x.trim()]);
      if (M[i].x.trim().length < 12) for (let j = i - 1, c = 0; j >= 0 && c < 2 && M[j].a === me && G(j, j + 1) <= 1; j--, c++) { const x = M[j].x.trim(); if (lone(j) || seen.has(x) || x.length > 14 || len + x.length > 24) break; P.unshift(j); seen.add(x); len += x.length; }
      if (M[i].x.trim().length < 6) for (let j = i + 1, c = 0; j < N && c < 2 && M[j].a === me && G(j - 1, j) <= 1; j++, c++) { const x = M[j].x.trim(); if (lone(j) || seen.has(x) || len + x.length > 24) break; P.push(j); seen.add(x); len += x.length; }
      if (P.length === 1) return null; const t = P.map(j => M[j].x.replace(/\s+/g, ' ').trim()).join(' ').replace(/[「」]/g, '');
      return /https?:|@|\d{8,}/u.test(t) ? null : '「' + t + '」'; };
    for (const m of out) { if (!m.ix || !m.cite || !SCENE.has(m.family)) continue; const pay = m.pay != null ? m.pay : m.ix[m.ix.length - 1], old = inline(pay), nw = burst(pay); if (!nw) continue;
      for (const key of Object.keys(m.cite)) if (/^Q[0-9L]$/.test(key) && key !== 'Q1' && m.cite[key] === old) m.cite[key] = nw; if (m.family === '잠수' && m.cite.Q1 === old) m.cite.Q1 = nw; }
    for (const m of out) { const vm = m.vars && m.vars.m != null ? +String(m.vars.m).replace(/,/g, '') : NaN; if (!isNaN(vm) && (m.family === '유행어' || m.family === '무시당함')) m.f = Object.assign({}, m.f, { m: vm });
      if (m.look) { m.cite.QS = m.look.QS; m.say = Object.assign({}, m.say, { ms: m.look.ms }, m.look.sn ? { sn: m.look.sn } : {}); m.f = Object.assign({}, m.f, { ms: m.look.ms }); delete m.look; }
      if (m.family === '잠수' && m.cite) { const q = String(m.cite.Q1 || ''); m.f = Object.assign({}, m.f, { food: /(?:^|[\s「])밥(?=[\s」먹]|$)|배고|먹을 ?사람|밥 ?먹|먹자|치킨|라면|피자|야식|떡볶이|국밥/u.test(q), bye: /갈게|올게|간다|잘게|잘자|수고|감사|ㅂㅂ|바이|나중에|이따|금방|볼게|연락|바로|곧 ?감|가보|들어가|자러|출발/u.test(String(m.cite.Q0 || '')), ask: /\?」$|[냐니]」$|사람」$|어디|뭐해|누구 ?(?:있|옴|가)/u.test(q) }); } }
    const PERS = /와라|오자|가자|ㄱㄱ|고고|빨리|같이|제발|오면|와야|먹자|마시자|하자|가즈아|나와|올래|갈래|안 ?오|안 ?가|기다릴|기다림|너 ?없|너만|보고 ?싶|벌점|출석|마지막/u;
    const toks = z => new Set((M[z].x.match(/[가-힣]{2,}/gu) || []).map(w => w.slice(0, 2)));
    const nearT = (z, pay, i0) => { const a = toks(z), b = new Set([...toks(pay), ...toks(i0)]); return PERS.test(M[z].x) || [...a].some(w => b.has(w)); };
    for (const m of out) { if (!SCENE.has(m.family) || !m.ix) continue; const pay = m.pay != null ? m.pay : m.ix[m.ix.length - 1], me = M[pay].a; let best = null;
      { let bn = 0; for (let z = m.ix[0] + 1; z < pay; z++) if (M[z].a !== me && !lone(z)) bn++;
        let asked = false; for (let z = pay - 1; z >= 0 && G(z, pay) <= 15; z--) if (M[z].a !== me && /\?|냐|니$|어디|뭐해|뭐함|언제|왜/u.test(M[z].x)) { asked = true; break; }
        const h = hourOf(M[pay].t), hp = h >= 1 && h < 6 ? sayHour(M[pay].t) : null;
        m.say = Object.assign({}, m.say, { bn }, hp ? { hp } : {}); m.f = Object.assign({}, m.f, { bn, self: !asked && m.family === '들킴' && /그만둠|계획|이탈|마지막/u.test(m.shape || '') }); }
      { const tp = toks(pay); for (let z = pay + 1; z < Math.min(N, pay + 9) && G(pay, z) <= 10; z++) { if (M[z].a === me) continue; const t = tidy(z); if (!t) continue; const echo = M[z].x.replace(/\s/g, '') === M[pay].x.replace(/\s/g, ''), call = /^[가-힣]{1,4}[아야]$/u.test(t) || nick(M[z].a) === t;
          if (echo || call) continue; const hit = RX.test(M[z].x) || (m.family === '잠수' && /살아|죽었|누구|오랜만|돌아|생존|부활/u.test(M[z].x)); if (!hit && (m.family === '잠수' || t.length < 6 || ![...toks(z)].some(w => tp.has(w)))) continue; best = z; break; } }
      { const who = new Set(); for (let z = pay + 1; z < Math.min(N, pay + 16) && G(pay, z) <= 5; z++) if (M[z].a !== me && /ㅋㅋ|ㅎㅎ|^ㅋ+$|개웃|웃기/u.test(M[z].x)) who.add(M[z].a); if (who.size >= 2) m.say = Object.assign({}, m.say, { lc: who.size }); }
      if (best != null && nick(M[best].a)) { m.cite.QR = '「' + tidy(best) + '」'; m.say = Object.assign({}, m.say, { rn: nick(M[best].a) }); }
      if (m.family === '변심' || m.family === '들킴') { const i0 = m.ix[0]; for (let z = pay - 1; z > i0 && G(z, pay) <= 30; z--) { if (M[z].a === me) continue; if (!nearT(z, pay, i0)) continue; const t = tidy(z); if (t && nick(M[z].a)) { m.cite.QT = '「' + t + '」'; m.say = Object.assign({}, m.say, { tn: nick(M[z].a) }); } break; } } }
    return out;
  }

  /* ---------- 2. 사람마다 최대 5장 고르기 ---------- */
  const LIMIT = 5, PER_FAMILY = 2;
  /* 앞뒤가 어긋나는 장면(한 말 → 반대 행동)을 먼저. 횟수만 센 카드는 사람마다 2장까지, 숫자가 클 때만 (Hans: 사진 속 첫 버전처럼 한 장면이 웃겨야 함) */
  const TURN = new Set(['증언', '들킴', '변심', '자백', '자답', '취침', '주가', '협상', '내로남불', '평정심', '김칫국']), COUNT = new Set(['모음', '할부', '집착', '유행어', '상습', '폭주', '호명', '감정', '총무', '이모티콘']);
  const MIN = { 모음: 40, 할부: 8, 집착: 10, 유행어: 8, 무시당함: 3, 호명: 20 };
  /* 한 줄의 결과 부분에 넣을 대화 낱말이 있어야 하는 종류. 없으면 '정반대 말을 함' 같은 흐린 문장이 되므로 내지 않음 */
  const PAY = { 잠: /(?:안|못) ?(?:자|잤|잠)|밤 ?새|밤샜|아직 ?(?:안|깨)|잠이 ?안|새벽 ?[2-5]시/u, 공부: /술|롤|게임|놀(?:다|러|자|고|았|았)|유튜브|넷플|옵치|오버워치|피시방|pc방|노래방|한판|한 판|배그|발로/iu, /* 공부는 원래 싫은 것: '공부하기 싫다'는 어긋남이 아님 (Hans). 실제 딴짓만 */
    시험: /술|롤|게임|놀(?:다|러|자|고|았)|유튜브|넷플|옵치|오버워치|피시방|pc방|노래방|한판|배그/iu, 과제: /술|롤|게임|놀(?:다|러|자|고|았)|유튜브|넷플|옵치|오버워치|피시방|pc방|노래방|한판|배그/iu,
    술: /술|맥주|소주|한잔|한 잔|마시|먹으러|취|생맥|하이볼|막걸리/u, 운동: /치킨|피자|라면|야식|술|누워|안 ?(?:감|갔)|포기|째/u, 다이어트: /먹|치킨|피자|라면|떡볶이|야식|마라|햄버거|케이크|술/u,
    게임: /롤|게임|옵치|오버워치|배그|발로|한판|한 판|랭|겜/u, 돈: /사|샀|질렀|결제|주문|술|먹|쏜다|플렉스/u };
  const NEEDQ = { 들킴: 'Q2', 변심: 'Q2', 상습: 'QL', 평정심: 'Q2', 김칫국: 'Q3' };
  const plain = m => { if (!ONE || !ONE.clean) return true; const c = m.cite || {};
    if (m.family === '잠수') return !!ONE.clean(c.Q1) || +String((m.vars || {}).n || 0).replace(/,/g, '') >= 300; /* 돌아온 첫마디가 없으면 건너뛴 메시지가 300개 이상일 때만 */
    if (m.family === '상습') { const v = m.vars || {}; if (!(v.wn >= 6 && v.wn / v.wd >= 1.5)) return false; } /* 가장 몰린 구간에서 하루 1.5번 이상, 6번 이상일 때만. 숫자는 지어내지 않음 (Hans: 231일에 36번도 적음) */
    if (m.family === '호명') { const f = m.f || {}; if (!(f.back * 4 <= f.n)) return false; } /* 부른 횟수가 돌아온 횟수의 4배 이상일 때만 (Hans: 무관심은 더 한쪽으로 쏠려야) */
    if (m.family === '집착' && ONE.nounish && !ONE.nounish(ONE.clean(c.W))) return false; /* 화제가 낱말 조각이면 안 냄 */
    if (m.family === '들킴' && TOPRE.has(m.topic) && !TOPRE.get(m.topic).test(ONE.clean(c.Q1) || '')) return false; /* 첫 말에 그 주제가 직접 나와야 함 */
    if (m.family === '들킴' && PAY[m.topic] && !PAY[m.topic].test(ONE.clean(c.Q2) || '')) return false; /* 결과가 주제와 맞게 어긋나야 함: 일찍 잔다더니 → 지각 안함 같은 건 안 냄 */
    return !NEEDQ[m.family] || !!ONE.clean(c[NEEDQ[m.family]]); };
  /* 종류별 웃김 비율: Hans가 완성된 한 줄 353장을 판정한 결과(result_v3, 웃김 113장)를 종류마다 평균 쪽으로 6장만큼 당겨 씀.
     순서는 이 비율이 먼저, 같은 종류 안에서는 점수 모델(score)로. 15% 미만(폭주 · 상습 · 할부)은 그 사람 카드가 하나도 없을 때만 채움 */
  const RATE = { 증언: .6, 주가: .63, 들킴: .56, 유행어: .56, 김칫국: .55, 자답: .49, 평정심: .43, 내로남불: .42, 협상: .42, 자백: .42, 변심: .36, 잠수: .35, 감정: .32, 총무: .3, 이모티콘: .3, 호명: .29, 무시당함: .27, 집착: .26, 취침: .25, 모음: .22, 폭주: .15, 상습: .13, 할부: .11 };
  const FILL = new Set(['폭주', '상습', '할부']);
  /* 같은 종류 안에서의 차이도 Hans 판정(v3)에서 가져옴: 잠수는 돌아온 첫마디가 복귀 · 인사 · 생존을 말하면 웃김 9/13, 아니면 19/67.
     변심은 3시간 안 6/12, 넘으면 0/4. 취침은 40개 미만 0/6. 들킴은 1시간 안 6/7. 점수 모델은 완성 카드 판정과 종류 안에서 맞지 않아 동점일 때만 씀 */
  const BACK = /살아|죽|부활|오랜만|년만|기상|복귀|잘못|데뷔|하이|안녕|여보|ㅎㅇ|얘들아|들아$|왔다|등장|생존|누가 ?(?:날|저를)/u;
  const within = m => { const c = m.cite || {}, g = +m.degree || 0;
    if (m.family === '잠수') return BACK.test((ONE && ONE.clean && ONE.clean(c.Q1)) || '') ? .57 : .29;
    if (m.family === '변심') return g > 180 ? .19 : .44;
    if (m.family === '취침') return g < 40 ? .16 : .35;
    if (m.family === '들킴') return g <= 60 ? .61 : .51;
    return RATE[m.family] != null ? RATE[m.family] : .32; };
  /* Hans: '이런 일이 있었다'(장면)가 웃기고 '너는 ~하는 사람'(횟수 · 잠수)은 안 웃김. 장면 카드를 먼저, 횟수 카드는 장면이 하나도 없는 사람만 */
  const EV = m => TURN.has(m.family) || (m.family === '잠수' && !!(m.cite && m.cite.QS)); /* 잠수도 방이 그 사람을 찾은 말이 있으면 장면 */
  const rank = m => (EV(m) ? 1 : 0) + within(m) + .05 * m.score;
  function choose(list, people) {
    const by = Array.from({ length: people }, () => []), rows = new Set();
    for (const m of list.slice().sort((x, y) => rank(y) - rank(x) || x.rows[0] - y.rows[0])) {
      if ((MIN[m.family] && +String(m.degree || 0).replace(/,/g, '') < MIN[m.family]) || !plain(m)) continue;
      const mine = by[m.target]; if (!mine || mine.length >= LIMIT || mine.filter(x => x.family === m.family).length >= (TURN.has(m.family) ? 3 : PER_FAMILY) || mine.some(x => x.group === m.group) || m.rows.some(r => rows.has(r))) continue;
      if (COUNT.has(m.family) && mine.filter(x => COUNT.has(x.family)).length >= 2) continue; if ((FILL.has(m.family) || within(m) < .2) && mine.length >= 1) continue; if (!EV(m) && mine.some(EV)) continue; if (m.family === '모음' && mine.some(x => x.family === '모음')) continue;
      mine.push(m); for (const r of m.rows) rows.add(r);
    }
    return by;
  }

  /* ---------- 3. 이름 붙이기와 겹침 방지 ---------- */
  // book = { 방지문: { name:[], line:[], quote:[] } }. 대화 내용은 없고 이름 · 문장 · 인용의 짧은 코드만 있음
  const KEEP = 40;
  function issue(chat, { fp, book, ...opt } = {}) {
    const chosen = choose(find(chat, opt), chat.people.length), used = { name: new Set(), line: new Set() }, quoted = new Set(), mine = { name: [], line: [], quote: [] }, cards = [];
    /* 같은 방을 다시 올리면 처음과 같은 카드가 나와야 하므로, 이 방이 이미 쓴 코드는 막지 않음 */
    const own = (book && book[fp]) || {}, has = { name: new Set(own.name), line: new Set(own.line), quote: new Set(own.quote) }; let after = false;
    for (const [k, b] of Object.entries(book || {})) { if (k === fp) { after = true; continue; } for (const [key, set] of [['name', used.name], ['line', used.line], ['quote', quoted]]) for (const c of b[key] || []) if (!(after && has[key].has(c))) set.add(c); }
    let id = 200;
    // 점수 높은 장부터 이름을 먼저 고름
    const order = chosen.flatMap((l, p) => l.map((m, k) => ({ m, p, k }))).sort((x, y) => x.k - y.k || y.m.score - x.m.score);
    /* 올해의: 방에서 그 종류 1등(들킴은 가장 빨리 뒤집힌 사람)은 항상, 나머지는 3장 중 1장꼴. 나머지 이름은 여러 꼴(issue-text.js FORMS) */
    const crown = new Set(), best = new Map(); for (const { m } of order) { const b = best.get(m.family), v = m.family === '들킴' ? -m.degree : m.degree; if (!b || v > b[1]) best.set(m.family, [m, v]); }
    for (const [m] of best.values()) if (TEXT.fnv((fp || '') + '|b|' + m.group) % 2 === 0) crown.add(m);
    for (const { m } of order) if (TEXT.fnv((fp || '') + '|y|' + m.group + '|' + m.rows[0]) % 3 === 0) crown.add(m);
    for (const { m, p, k } of order) {
      const qc = TEXT.code(m.quotes.map(q => q.text).join('|')); if (quoted.has(qc)) continue;
      const seed = TEXT.fnv((fp || '') + '|' + p + '|' + m.group + '|' + m.rows[0]), src = { family: m.family, kind: m.kind, shape: m.shape, topic: m.topic, degree: m.degree, vars: m.vars, quotes: m.cite, text: m.quotes.map(q => q.text).join(' '), at: m.quotes.map(q => q.at), f: m.f, say: Object.assign({}, m.say, m.know?.v), know: m.know, year: crown.has(m) };
      let w = TEXT.write(src, seed, used);
      // 문장을 다 쓴 사람: 이름은 절대 겹치지 않게 두고 문장만 다시 씀
      const fullCode = x => 'c' + TEXT.code(x.copy);
      if (!w || used.line.has(fullCode(w))) { w = null; for (let z = 0; z < 80; z++) { const x = TEXT.write(src, (seed + Math.imul(z, 0x9e3779b1)) >>> 0, { name: used.name, line: new Set() }); if (!x) break; if (!used.line.has(fullCode(x))) { w = x; break; } } }
      if (!w || id > 999) continue;
      w.codes.line.push(fullCode(w));
      for (const c of w.codes.name) { used.name.add(c); mine.name.push(c); } for (const c of w.codes.line) { used.line.add(c); mine.line.push(c); } mine.quote.push(qc);
      cards.push({ id: 'C' + id++, target: p, rank: k, score: .9961 + m.score * .0035, name: w.name, issuer: w.issuer, crit: w.crit, copy: w.copy, sub: w.sub || '', carry: w.carry || '', report: w.report, fact: w.fact, stats: m.stats, viz: m.viz, quotes: m.quotes, rows: m.rows, family: m.family, group: m.group, sceneType: 'moment:' + m.family, steps: [...new Set(m.quotes.map(q => q.role))], sequence: m.rows[0], funny: m.funny });
    }
    if (book && fp && mine.name.length) { book[fp] = mine; const keys = Object.keys(book); for (const k of keys.slice(0, Math.max(0, keys.length - KEEP))) delete book[k]; }
    return cards;
  }
  const LABELS = { ...Object.fromEntries(Object.entries(GATHER ? GATHER.text.LABELS : {}).map(([k, v]) => ['moment:' + k, v])), 'moment:들킴': ['두 발언 사이', { setup: '첫 발언', payoff: '다음 발언' }], 'moment:상습': ['발언 달력', { setup: '첫 발언', reply: '중간 발언', payoff: '최근 발언' }], 'moment:잠수': ['부재 기록', { setup: '사라지기 전', payoff: '돌아온 첫마디', reaction: '이어서 한 말' }], 'moment:무시당함': ['요청과 그 주변', { setup: '첫 요청', reply: '다시 요청', payoff: '마지막 요청' }], 'moment:유행어': ['방 안 사용량', { setup: '사용 예', reply: '사용 예', payoff: '사용 예' }], 'moment:폭주': ['90분의 기록', { setup: '첫마디', payoff: '마지막 말' }] };
  const api = { find, choose, issue, logits, labels: LABELS, text: TEXT, model: MODEL.v };
  if (node) module.exports = api; else root.Moments = api;
})(typeof self !== 'undefined' ? self : globalThis);
