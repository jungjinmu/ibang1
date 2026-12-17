/* 여러 말을 모아야 보이는 순간 찾기. 한 줄짜리 우연이 아니라 흩어진 말 · 이어진 말을 묶음. moments.js가 부름.
   돌려주는 모양은 moments.js의 다른 순간과 같음. 공개 값(vars, stats, viz)에는 대화 글을 넣지 않음. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, T = node ? require('./gather-text') : root.GatherText;
  const DAY = 1440, EMPTY = /^[ㅋㅎㅠㅜㅇㄴㅂㅅ.?!~^@;,\s]+$/u, QUIET = 360;
  const FEEL = [['더위', /덥|더워|더울/u], ['추위', /춥|추워/u], ['슬픔', /슬프|슬퍼|울고 ?싶|서럽|눈물/u], ['분노', /화가 ?난|화난|화나|빡[치쳐친]|열받|짜증/u], ['공포', /무섭|무서워|무섲|두렵|쫄/u], ['졸음', /졸리|졸려|피곤/u], ['배고픔', /배고/u], ['기쁨', /좋다|행복|신난|신나|재밌다|재밋다|즐겁/u], ['절망', /망했|살려|죽겠|끝났다|조졌/u], ['지루함', /심심|귀찮/u], ['외로움', /외롭|외로워/u], ];
  const ME = '^(?:(?:나|난|저|전|걍|그냥|음|음걍|아|하|오늘|오늘은|내일|그럼|진짜|아니|이번엔|ㅅㅂ)[은는도]? ?)*', X = t => new RegExp(t, 'u');
  const NO_A = X(ME + '(?:안|못) ?(?:간다|가[ㅋㅎ~.!ㅠㅜ]*$|갈래|갈게|갈란다|갈 ?거|감[ㅋㅎ~.!ㅠㅜ]*$|갈듯|가겠)|' + ME + '(?:안 ?가고 ?싶|가기 ?싫)');
  const GO_A = /(?<![안못] ?)(?:갈게[요용염ㅋㅎ~.!]*$|간다[ㅋㅎ~.!]*$|갈래[ㅋㅎ~.!]*$|가야지|가야겠|가는 ?중|출발했|출발함|지금 ?출발)/u;
  const NO_E = X(ME + '(?:밥|술|야식|저녁|점심)?(?:은|도|을)? ?(?:안|못) ?(?:먹을래|먹어[ㅋㅎ~.!ㅠㅜ]*$|먹는다|먹을 ?거|먹을게|마셔[ㅋㅎ~.!ㅠㅜ]*$|마신다|마실래|마실 ?거)');
  const GO_E = /(?<![안못] ?)(?:먹을래[ㅋㅎ~.!]*$|먹는다[ㅋㅎ~.!]*$|먹을게[요ㅋㅎ~.!]*$|마신다[ㅋㅎ~.!]*$|마실래[ㅋㅎ~.!]*$|마시러|먹으러|시켰|시켯|먹는 ?중|마시는 ?중)/u;
  const NO_D = X(ME + '안 ?(?:할래|한다|할 ?거|할게|할란다)[ㅋㅎ~.!요임야]*$'), GO_D = X(ME + '(?:알겠어|알았어|ㅇㅋ|오케이)? ?(?:할게|한다|할래|해볼게)[요ㅋㅎ~.!]*$');
  const FLIPS = [[NO_A, GO_A, DAY, '가기'], [NO_E, GO_E, 720, '먹기'], [NO_D, GO_D, 90, '하기']];
  const OTHER = /\?|라고|라며|다며|대[요]?$|면$|면 |냐$|니$|너|쟤|걔|사람|순간|애들|엄마|아빠|누나|[가-힣]{2,3}(?:이는|이가|이도) /u;
  const SLEEP = /^(?:나|난|이제|저|전|먼저|진짜|아|오늘은|슬슬)? ?(?:먼저 ?|이제 ?|진짜 ?)?(?:잘게|잘께|잔다|잘래|자야겠|자야지|자러 ?(?:간다|갈게|감)|잠자러|굿나잇|굿밤|주무세요|ㅂ2|자겠습니다|잡니다)[요ㅋㅎㅠㅜ~.!ㄹㅂ\s]*$/u;
  const LATE = /늦|지각|도착(?=할|해|까지)|뒤에? ?(?:도착|감|갈|가)|있다가|이따|기다려|가는 ?중|뛰|분 ?만(?=$|\s|[ㅋ~.]|요)|분 ?컷|분 ?내로/u, MIN = /(?:^|[^\d:.])(\d{1,3}) ?분(?!위|기|석|류|실|명|량|배|야)/u;
  const BOLD = /낭만 ?(?:있|잇)|추억이 ?(?:될|된|지)|체력은? ?(?:ㄱㄴ|문제|괜)|걱정 ?(?:ㄴ|마|하지)|하나도 ?안 ?(?:무|힘|추|더|어)|개 ?쉽|껌이|껌임|식은 ?죽|문제 ?없|자신 ?(?:있|잇)|할 ?만 ?(?:하|해|함)|안 ?힘들|이 ?정도는|쌉가능|오히려 ?좋|각이다|무조건 ?(?:이|된|붙|됨)|가뿐|여유[다있임]/u;
  const REAL = /살려|힘들다|힘들어|힘드네|죽겠|못 ?하겠|못 ?해 ?먹|너무 ?(?:덥|춥|힘|무섭|무서|아프|어렵|피곤)|망했[어다네음]|망햇[어다네음]|좆됐|ㅈ됐|조졌|울고 ?싶|토할|토 ?나|지쳤|지친다/u;
  /* 누구나 흔히 쓰는 말. 여러 방에 두루 나온 것만 추림 */
  /* 불면용: 잔다는 말로 시작하는 짧은 말 (뒤에 말이 조금 붙어도 됨) */
  const SLEEP2 = /^(?:나 ?|난 ?|이제 ?|그럼 ?|진짜 ?|먼저 ?)*(?:잔다|잘게|잘께|자러|잘래|자야지|자야겠|굿밤|굿나잇|잘자)/u;
  /* 창시용: 어느 방에나 있는 말투 · 맞장구 · 감탄은 방에서 태어난 말이 아님 (일반 낱말만, 직접 적은 목록) */
  const PLAIN = /^(?:그리고|그래서|그러면|그럼|그런데|근데|아니면|아니야|아니지|아니|아닌가|아닌데|맞는데|맞아|맞음|맞네|맞지|그러게|그니까|그러니까|그치|그쵸|어차피|애초에|아무래도|갑자기|진지하게|솔직히|생각해보니까|잠시만|잠깐만|오케이|오키|알겠어|알았어|알겠음|감사합니다|고맙다|고마워|미안|미안해|죄송합니다|힘내|힘내라|화이팅|파이팅|배고파|배고프다|졸려|졸리다|피곤해|심심해|심심하다|안녕|안녕하세요|하이|하이요|잘자|굿밤|수고|수고했어|고생했어|축하해|축하|대박|미쳤다|미쳤네|미친|레전드|진짜|진짜로|정말|ㄹㅇ|인정|그래|그럴듯|좋아|좋다|좋네|좋지|싫어|몰라|모르겠다|모르겠음|왜|뭐야|뭐지|뭐임|뭐함|뭐해|어디|어디야|언제|누구|가자|고고|나도|저도|나는|너는|일단|근데진짜|아니근데|아근데|근데지금|근데뭐|나근데|웃기네|웃기다|개웃기네|ㅈㄴ웃기네|귀엽다|귀여워|무섭다|부럽다|아쉽다|다행이다|큰일났다|망했다|화난다|짜증나|어쩔까|어쩔래|어떡해|어떡하지|됐다|됐어|했어|했음|했다|갔다|왔다|간다|온다|먹자|자자|하자|보자|가즈아|ㅇㅋ|ㄱㄱ|ㄴㄴ|시끄러|시끄러워|조용|조용히해|닥쳐|꺼져|나와|나와라|들어와|들어와라|빨리|빨리와|어서와|환영|ㅎㅇ|ㅂㅂ|ㅂㅇ|바이|잘가|조심히가|도착|출발|밥먹자|밥|점심|저녁|아침|퇴근|출근|등교|하교)[?!~.]*$/u;
  /* 돌아온 사람의 첫마디 중 Hans 판정에서 웃김 비율이 높았던 꼴: 복귀 · 인사 · 생존을 말함 */
  const BACK = /살아|죽|부활|오랜만|년만|기상|복귀|잘못|데뷔|하이|안녕|여보|ㅎㅇ|얘들아|들아$|왔다|등장|생존|누가 ?(?:날|저를)/u;
  const COMMON = new Set('가는거 가는게 가는데 가는중 가능한 가려고 가야지 가지고 간다고 갈거임 감사합니다 갑자기 갔는데 갔다가 같기도 같아서 같은거 같은데 개소리야 개웃기네 거기서 거기에 고등학교 고마워 고맙다 고민중 공부를 괜찮아 괜찮은데 괜찮음 교수님 궁금해서 귀엽네 귀찮아서 그걸로 그것도 그나마 그니까 그대로 그래그래 그래도 그래서 그랫는데 그러게 그러고 그러냐 그러네 그러니까 그러다가 그러면 그런가 그런거 그런데 그런듯 그럴걸 그럴까 그렇게 그렇고 그렇네 그렇다고 그렇지 그리고 그정도 그정도로 그정도면 금요일 금요일에 기다려 기분이 기숙사 기억이 까먹음 끝까지 끝나고 끝나면 끝나서 나가면 나가서 나근데 나머지 나머지는 나보고 나보다 나오고 나오면 나와서 나왔는데 나중에 나지금 나한테 남자가 내년에 내려서 내일부터 내일은 내친구 너한테 넘어서 누구랑 누구야 누군데 누군지 느낌이 다같이 다른거 다음날 다음에 다음주 다음주에 다행이네 다행이다 담주에 당연하지 당연히 대부분 데이트 도대체 도착함 동아리 되는거 되는데 되니까 되잖아 둘이서 드디어 들어가 들어가면 들어가서 들어서 들어옴 들었는데 들으면 때문에 똑같이 레전드 마시고 마시면 마음에 마음이 마지막 마지막에 만나고 만나면 만나서 만나자 만약에 많아서 많은데 말안되네 말하면 맞긴한데 맞긴함 맞긴해 맞는데 먹으면 몇시에 모두가 모르겟다 모르겟음 모르겠네 모르겠는데 모르겠다 모르겠음 모르고 모르는 모르는데 모르지 목요일 목요일에 몰라서 못하고 못해서 무조건 문제가 문제는 물어볼게 물어봄 물어봐 뭐라고 뭐하냐 미안하다 미안한데 미안해 밥먹고 버리고 보내고 보내면 보내줘 보냈습니다 보는데 보니까 보여줘 봤는데 부럽다 분까지 분위기 빠르게 사라짐 사람도 사람들 사람들이 사람은 사람을 사람이 상관없음 상당히 생각보다 생각하고 생각해 생각해보니까 서울대 솔직히 수능끝나고 수업이 수요일 술먹고 스토리 시간은 시간을 시간이 시간표 시까지 시반에 시부터 시쯤에 시험이 신기하네 실제로 심심해 심지어 싶은데 아근데 아는데 아니고 아니근데 아니냐 아니네 아니다 아니라 아니라고 아니면 아니뭐 아니야 아니요 아니잖아 아니지 아닌가 아닌데 아닐걸 아닐까 아닙니다 아마도 아맞다 아무것도 아무도 아무래도 아무리 아뭐야 아빠가 아이고 아직도 아침에 안녕하세요 안되고 안되나 안되냐 안되네 안되는데 안되면 안되지 안된다 안될듯 안하고 안하면 안하지 안해도 안해서 안했는데 않을까 알려줌 알려줘 알빠노 알아서 알았는데 앞에서 앞으로 애들은 애들이 애들이랑 애초에 얘들아 어느정도 어디냐 어디로 어디서 어디야 어디임 어딘데 어떤데 어떻게 어쩐지 어차피 어카냐 언제까지 언제임 얼굴이 얼마나 엄마가 없긴해 없는데 없는디 없다고 없어서 없으면 없잖아 에바야 에바임 에반데 여기서 여기에 여자가 여자는 여자랑 여자친구 여친이 역대급 연락을 열심히 옆에서 예전에 오는데 오늘도 오늘부터 오늘은 오랜만에 오케이 오히려 왔는데 우리가 우리과 우리는 우리도 우리랑 웃기네 월요일 월요일에 유튜브 이걸로 이것도 이라고 이래서 이러고 이러네 이러면 이런거 이런식으로 이렇게 이름이 이번에 이번엔 이번주 이상한 이유가 이정도면 이후로 이후에 인생이 인스타 일어나서 일어남 일요일 일요일에 일정이 잇는데 있긴한데 있는거 있는게 있는데 있다가 있다고 있던데 있어서 있어요 있었는데 있었음 있으니까 있으면 있을까 있잖아 자기가 자체가 작년에 재밌게 재밌겠다 저녁에 저렇게 저번에 적당히 전까지 정도로 제대로 조금만 좋겠다 좋아요 좋아하는 좋아함 좋은데 죄송합니다 주말에 주변에 중간에 지금까지 지금도 지금은 지하철 진지하게 진짜로 집가서 집에서 찍어서 찐으로 차라리 천천히 최근에 최대한 축하한다 충분히 친구가 친구들 친구들이랑 친구랑 클릭하세요 토요일 토요일에 편하게 하나도 하나만 하는거 하는게 하는데 하니까 하다가 하던데 하려고 하루에 하루종일 하면서 하지만 학교에서 한다고 한명은 한번도 한번만 한시간 할거임 합니다 해볼게 해야됨 해야지 햇는데 했는데 화요일 화이팅 화장실 확실히 힘든데 힘들다 힘들어'.split(' '));
  const SURNAME = /^[김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류진지엄채원천방공현함변염여추도소석선설길연위표명기반]/u;
  const PART = /(?:에서는|에서도|이라는|이랑|에서|에는|에도|으로|까지|부터|처럼|보다|한테|이나|이는|이가|은|는|이|가|을|를|도|만|에|의|로|랑|나|야|과|와)$/u, VERB = /(?:다|요|네|지|고|서|면|데|까|자|게|래|냐|니|함|음|임|됨|든|해|돼|어|아|려|던|겠|했|한|할|히|듯|죠|용|노|누|걸|줄|거|건|하|되)$/u;
  const DULL = /^(?:내가|나는|너무|정말|그냥|거기|여기|저기|어디|어느|이거|저거|그거|무슨|지금|아까|방금|먼저|다시|하지|말고|해서|했어|있어|없어|찾음|찾았다|찾았|있었어|있었네|파일|폴더|올린|사람|누구야|알아)$/u, OWNED = /내 ?(?:것|거|꺼)도|나도 ?(?:그랬|그러|했네|썼네|똑같)|(?:^|\s)(?:범인 ?)?(?:나|저)(?:네|였네|였구나|였음|였다)/u, BANNED = /([가-힣A-Za-z]{2,10}) ?(?:좀 ?|제발 ?|절대 ?)?([가-힣])[가-힣]{0,2}지 ?(?:마|말)(?!구|할)/u;
  const DATE = /(\d{1,2}) ?월 ?(?:(\d{1,2}) ?일?|초|중순|말|막주)|(?<![\d./])(1[0-2]|[1-9])\/([12]\d|3[01]|[1-9])(?![\d/])/gu;

  function find(x) {
    const { chat, M, N, mine, at, group, G, hush, quote, inline, dateLabel, dayLabel, clock, span, longSpan, num, hourName, sayHour, late, fun, bin, months, small } = x, out = [];
    const SLUR = /[미개잡씹썅쌍]친?년|년들|창녀|뚱녀|게이|레즈|장애|애미|느금|한남|김치녀|죽이고 ?싶|짱깨|흑인|병신/u, ok = i => !hush(i) && M[i].x.length <= 60 && !SLUR.test(M[i].x), dayOf = i => Math.floor(M[i].t / DAY), total = N, people = [...mine.keys()];
    const key = s => s.replace(/[^가-힣a-zA-Z0-9ㄱ-ㅎ]/gu, '').replace(/(.)\1{2,}/gu, '$1$1');
    const secs = m => span(m), lasts = (a, b) => secs(G(a, b));
    /* 같은 사람이 1분 안에 이어 보낸 앞뒤 조각까지 한 말로 봄 (최대 3조각) */
    const phrase = i => { let a = i, b = i; const same = (p, q) => p >= 0 && q < N && M[p].a === M[q].a && M[q].t - M[p].t <= 1 && M[q].row - M[p].row <= 1 && ok(p) && ok(q) && M[p].x.length <= 12 && M[q].x.length <= 14 && !EMPTY.test(M[p].x) && !EMPTY.test(M[q].x);
      if (M[i].x.length <= 8) { if (same(i, i + 1)) b = i + 1; if (same(a - 1, a) && M[a - 1].x.length <= 8) a--; } return [a, b]; };
    const said = (i, role, joined) => { const q = quote(i, role); if (joined) { const [a, b] = phrase(i); if (b > a) { const t = []; for (let j = a; j <= b; j++) t.push(M[j].x.replace(/\s+/g, ' ')); if (!/\d[\d\- ]{7,}\d|https?:/u.test(t.join(' '))) q.text = t.join(' '); } } return q; };
    const roles = n => Array.from({ length: n }, (_, k) => k === 0 ? 'setup' : k === n - 1 ? 'payoff' : 'reply');
    const put = (o, a, idx, score, opt = {}) => { const P = idx, R = opt.roles || roles(P.length), quotes = opt.quotes || P.map((i, k) => said(i, R[k], opt.joined));
      const c = { Q1: inline(P[0]), QL: inline(P[P.length - 1]) }; if (P.length > 2) c.Q2 = inline(P[1]); if (P.length > 3) c.Q3 = inline(P[2]);
      out.push(Object.assign({ shape: '', topic: '', kind: '', group: o.family }, o, { target: a, funny: score, sense: 1, score, rows: [...new Set(P.map(i => M[i].row))], quotes, cite: Object.assign(c, o.cite), ix: P.slice() })); };
    const share = (n, rest, I, kpi, note) => ({ t: 'share', v: [n, rest], m: months(I), kpi, note });
    const monthNote = (I, tail) => { const m = months(I), b = m.indexOf(Math.max(...m)); return (b + 1) + '월에 가장 많았다. 그달에만 ' + num(m[b]) + tail; };
    /* 서로 다른 말 고르기: 점수 모델로 고른 뒤 시간순 */
    const pickQ = (I, n, lo = 2, hi = 34, real = false) => { const seen = new Set(), c = []; for (const i of I) { const k = key(M[i].x); if (!ok(i) || M[i].x.length < lo || M[i].x.length > hi || EMPTY.test(M[i].x) || k.length < 2 || /https?:|\d{5,}|@\S+$/u.test(M[i].x) || (real && (M[i].x.match(/[가-힣]/gu) || []).length < 2) || seen.has(k)) continue; seen.add(k); c.push(i); if (c.length > 160) break; }
      if (c.length <= n) return c; const s = new Map(c.map(i => [i, fun([M[i].x]) + Math.min(M[i].x.length, 16) * .012])), r = c.slice().sort((p, q) => s.get(q) - s.get(p) || p - q), got = [];
      for (const i of r) { if (got.length >= n) break; if (got.some(j => Math.abs(M[j].t - M[i].t) < 3 && c.length > n * 2)) continue; got.push(i); } return got.sort((p, q) => p - q); };

    /* 결정적인 말이 끝에 있는 문장은 뒤쪽을 남김 */
    const tail = j => { const t = Array.from(M[j].x.replace(/[「」\n]/gu, ' ').trim()); return t.length <= 18 ? inline(j) : '「…' + t.slice(-15).join('').trim() + '」'; };
    const past = s => { for (const c of s) { const k = c.charCodeAt(0) - 0xac00; if (k >= 0 && k < 11172 && k % 28 === 20) return true; } return false; }, lead = c => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? Math.floor(k / 588) : -1; };
    const nouns = s => new Set((s.match(/[가-힣A-Za-z]{2,10}/gu) || []).map(w => w.replace(PART, '')).filter(w => w.length >= 2 && !COMMON.has(w) && !DULL.test(w)));
    const two = (i, j, kind, vars, f, note) => ({ kind, degree: G(i, j), vars, f, stats: [[kind === '자답' ? '질문' : '첫 발언', G(i, j) < DAY ? clock(M[i].m) : dateLabel(M[i].m)], [kind === '자답' ? '답' : '다음 발언', G(i, j) < DAY ? clock(M[j].m) : dateLabel(M[j].m)], ['간격', span(G(i, j))]],
      viz: { t: 'two', g: span(G(i, j)), v: bin(i, j, 24).v, kpi: [['간격', longSpan(G(i, j))], ['그 사이 메시지', num(j - i - 1) + '개'], ['본인 발언', num(M.slice(i, j + 1).filter(m => m.a === M[i].a).length) + '개']], note, a: G(i, j) < DAY ? clock(M[i].m) : dateLabel(M[i].m), b: G(i, j) < DAY ? clock(M[j].m) : dateLabel(M[j].m) } });

    /* 자백: 하지 말라고 해 놓고 같은 일을 함 · 남을 지적했는데 본인 것도 그랬음. 같은 대상이 두 말에 모두 나와야 함 */
    for (const [a, I] of mine) { let got = null;
      for (let k = 0; k < I.length; k++) { const j = I[k], y = M[j].x; if ((k & 2047) === 0 && late()) return out; if (y.length > 40 || !ok(j) || /\?|너|니가|걔|쟤|라고 |다고 /u.test(y)) continue;
        const own = OWNED.test(y), did = !own && /(?:^|\s)(?:나|난|내가|저|제가)(?=\s|[는도])/u.test(y) && past(y); if (!own && !did) continue; const Y = nouns(y); if (!Y.size) continue;
        for (let z = k - 1; z >= 0 && G(I[z], j) <= (own ? 60 : 3 * DAY) && k - z <= 400; z--) { const i = I[z], s = M[i].x; if (s.length > 60 || !ok(i) || G(i, j) < 1) continue;
          if (did) { const m = BANNED.exec(s); if (!m) continue; const obj = m[1].replace(PART, ''); if (obj.length < 2 || COMMON.has(obj) || !y.includes(obj)) continue; const L = lead(m[2][0]), after = y.slice(y.indexOf(obj) + obj.length); if (![...after].some((c, q) => lead(c) === L && past(after.slice(q, q + 2)))) continue; }
          else { if (!/누구|누가|왜|어떻게|어케|뭐냐|짜증|좀 /u.test(s) || /^(?:나|내|난)/u.test(s)) continue; if (![...Y].some(w => s.includes(w))) continue; }
          const sc = .8 - Math.min(.08, G(i, j) / DAY * .03); if (!got || sc > got.sc) got = { i, j, sc, kind: own ? '지적' : '경고' }; break; } }
      if (!got) continue; const { i, j } = got, g = G(i, j); put(Object.assign({ family: '자백' }, two(i, j, got.kind, { gap: span(g) }, { g, warn: got.kind === '경고' }, '첫 발언은 ' + sayHour(M[i].t) + ', 다음 발언은 ' + sayHour(M[j].t) + '에 나왔다.'), { say: { h1: sayHour(M[i].t), n: num(j - i - 1) }, cite: { Q1: inline(i), Q2: tail(j) } }), a, [i, j], got.sc, {}); }

    /* 내로남불: 남의 쓸데없는 말 · 도배를 뭐라 하더니 3일 안에 본인이 1분 안에 짧은 말을 8개 이상 몰아 보냄 (사진 속 첫 버전 '올해의 내로남불') */
    const CRITIC = /의미 ?없는 ?(?:대화|말|얘기|짓)|쓸데 ?없는 ?(?:말|대화|얘기|소리)|도배 ?(?:그만|좀|하지|하냐|ㄴㄴ)|그만 ?(?:좀 ?)?보내|조용히 ?(?:좀|해)|알림 ?(?:개 ?많|좀|미쳤|폭탄)|카톡 ?(?:좀 ?)?그만|(?:뻘|헛)소리 ?(?:그만|좀|하지)/u;
    for (const [a, I] of mine) { let got = null;
      for (let k = 0; k < I.length && !got; k++) { const i = I[k], s = M[i].x; if (s.length > 50 || !ok(i) || !CRITIC.test(s)) continue;
        for (let z = k + 1; z < I.length && G(i, I[z]) <= 3 * DAY; z++) { const b0 = I[z]; if (G(i, b0) < 10) continue; let e = z; while (e + 1 < I.length && M[I[e + 1]].t - M[I[e]].t <= 1 && M[I[e + 1]].t - M[b0].t <= 2) e++;
          const B = I.slice(z, e + 1); if (B.length < 8) { z = e; continue; } const avg = B.reduce((x, q) => x + M[q].x.length, 0) / B.length; if (avg > 5) { z = e; continue; } got = { i, B }; break; } }
      if (!got) continue; const { i, B } = got, w = [...new Set(B.map(q => M[q].x.trim()).filter(x => x && x.length <= 6))].slice(0, 3), g = G(i, B[0]), d = M[B[B.length - 1]].t - M[B[0]].t;
      put(Object.assign({ family: '내로남불' }, two(i, B[0], '내로남불', { gap: span(g), n: B.length, sec: d < 1 ? '1분 안에' : span(Math.max(1, d)) + ' 동안' }, { n: B.length }, '뭐라 한 지 ' + span(g) + ' 뒤에 ' + B.length + '개를 몰아 보냈다.'),
        { say: { bw: w.join(', ') }, cite: { Q1: inline(i), Q2: inline(B[0]) } }), a, [i, B[0], B[Math.floor(B.length / 2)], B[B.length - 1]], .82, {}); }

    /* 평정심: 남에게 진정하라 · 조급해하지 말라더니 7일 안에 본인이 급해짐 (사진 속 첫 버전 '올해의 평정심') */
    const CALM = /조급해 ?하지|조급할 ?필요|침착해|침착하게|진정해|진정 ?좀|릴렉스|멘탈 ?(?:잡|챙)|걱정 ?(?:마|ㄴㄴ|하지 ?마)|여유 ?가져|느긋하게 ?해/u, PANIC = /좆됐|ㅈ됐|망했|망함|폭망|미치겠|어떡하|어떡해|어떻게 ?하냐|큰일|급하다|급해|빨리 ?해야|멘붕|ㅈ망/u;
    for (const [a, I] of mine) { let got = null;
      for (let k = 0; k < I.length && !got; k++) { const i = I[k], s = M[i].x; if (s.length > 50 || !ok(i) || !CALM.test(s) || PANIC.test(s)) continue;
        for (let z = k + 1; z < I.length && G(i, I[z]) <= 7 * DAY; z++) { const j = I[z], y = M[j].x; if (G(i, j) < 30 || y.length > 40 || !ok(j) || !PANIC.test(y) || /\?|너|니가|걔|ㅋ|ㅎㅎ|큰일 ?(?:없|아니)|안 ?망/u.test(y)) continue; got = { i, j }; break; } }
      if (!got) continue; const { i, j } = got, g = G(i, j);
      put(Object.assign({ family: '평정심' }, two(i, j, '평정심', { gap: span(g) }, { g }, '진정하라고 한 지 ' + span(g) + ' 뒤에 본인이 급해졌다.'), { cite: { Q1: inline(i), Q2: tail(j) } }), a, [i, j], .8, {}); }

    /* 김칫국: 큰돈(1,000만원 이상) 얘기가 나오자 1시간 안에 쓸 궁리를 함 → 14일 안에 방에서 무산 소식 (사진 속 첫 버전 '올해의 시계') */
    if (!small) { const BIG = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(억|천만|만\s?원|만)(?!\s?(?:회|명|번|개|뷰|년|원짜리|명이|살))/u, DREAM = /살 ?수 ?있|사야지|사면 ?되|뽑자|뽑을|뽑아야|서민 ?탈출|부자 ?(?:되|됐|각)|건물주|플렉스|플렉스|한턱|쏜다|쏘자|퇴사 ?(?:각|해야|한다)|은퇴|명품|시계 ?(?:사|하나)|차 ?(?:사|뽑)|집 ?(?:사|산다)/u, FAIL = /0원|무산|없던 ?일|날아갔|물 ?건너|엎어졌|파토|(?:계약|입찰|투자|사업|매출|돈|금액|견적|수주).{0,8}(?:안 ?됐|안 ?됨|망|0|없|떨어|취소|무산)/u;
      let got = null;
      for (let i = 0; i < N && !got; i++) { const s = M[i].x; if (s.length > 60 || !ok(i)) continue; const m = BIG.exec(s); if (!m) continue; let v = parseFloat(m[1].replace(/,/g, '')); const u = m[2].replace(/\s/g, ''); v = u === '억' ? v * 10000 : u === '천만' ? v * 1000 : v; if (v < 1000) continue;
        for (let j = i + 1; j < N && G(i, j) <= 60; j++) { const y = M[j].x; if (y.length > 40 || !ok(j) || !DREAM.test(y) || /\?$/u.test(y)) continue;
          for (let k = j + 1; k < N && G(j, k) <= 14 * DAY; k++) { const z = M[k].x; if (G(j, k) < 60 || z.length > 40 || !ok(k) || !FAIL.test(z)) continue; got = { i, j, k, v }; break; } break; } }
      if (got) { const { i, j, k, v } = got, amt = v >= 10000 ? (Math.round(v / 1000) / 10).toString().replace(/\.0$/, '') + '억' : num(Math.round(v)) + '만원';
        put({ family: '김칫국', kind: '', degree: G(j, k), vars: { gap: span(G(j, k)), amt }, f: { g: G(j, k) }, say: { h1: sayHour(M[i].t) },
          stats: [['나온 금액', amt], ['쓸 궁리까지', span(Math.max(1, G(i, j)))], ['무산 소식까지', span(G(j, k))]],
          viz: { t: 'two', g: span(G(j, k)), v: bin(j, k, 24).v, kpi: [['나온 금액', amt], ['쓸 궁리까지', span(Math.max(1, G(i, j)))], ['무산까지', span(G(j, k))]], note: amt + ' 얘기에서 무산 소식까지 ' + span(G(j, k)) + '.', a: G(j, k) < DAY ? clock(M[j].m) : dateLabel(M[j].m), b: G(j, k) < DAY ? clock(M[k].m) : dateLabel(M[k].m) },
          cite: { Q1: inline(i), Q2: inline(j), Q3: inline(k) } }, M[j].a, [i, j, k], .86, { quotes: [said(i, 'setup'), said(j, 'reply'), said(k, 'payoff')] }); } }

    /* 자답: 물어보고 본인이 먼저 찾음. 그 사이 남이 답했을 수 있으면 만들지 않음 */
    for (const [a, I] of mine) { let got = null;
      for (let k = 0; k < I.length; k++) { const i = I[k], s = M[i].x; if (s.length > 40 || !ok(i) || !/(?:어디|어느|뭐였|몇 ?번|언제였|누구였|이름이 ?뭐)/u.test(s) || !/\?|지$|더라|어$|냐$|음$/u.test(s)) continue; const O = nouns(s); if (!O.size) continue;
        for (let z = k + 1; z < I.length && G(i, I[z]) <= 30; z++) { const j = I[z], y = M[j].x; if (y.length > 60 || !ok(j) || /\?|안 |못 |찾았어$/u.test(y) && !/[^\s]{2,}.*찾/u.test(y) || !/찾았|찾음|찾앗|찾았다|알아냈|여기 ?있[었네]|있었네|있었어|있었음/u.test(y)) continue; if (![...O].some(w => y.includes(w)) && G(i, j) > 10) break;
          let clear = true; for (let q = i + 1; q < j && clear; q++) { if (M[q].a === a) continue; const t = /^([가-힣]{2,8}?)(?:은|는|도) /u.exec(M[q].x); if (t && ![...O].some(w => t[1].includes(w))) continue; if ([...O].some(w => M[q].x.includes(w)) || /거기|그거|그 ?폴더|여기|저기|위에|아래|있어|있음|있을|일걸|아마|링크|https?/u.test(M[q].x)) clear = false; }
          for (let r = M[i].row + 1; r < M[j].row && clear; r++) if (chat.msgs[r].type !== 'text' && chat.msgs[r].type !== 'emoticon' && chat.msgs[r].a !== a) clear = false;
          if (clear && (!got || G(i, j) > got.g)) got = { i, j, g: G(i, j) }; break; } }
      if (!got) continue; const { i, j, g } = got, o = j - i - 1; put(Object.assign({ family: '자답' }, two(i, j, '자답', { gap: g < 1 ? '1분' : span(g) }, { g, o }, '질문과 답이 모두 본인에게서 나왔다.'), { say: { n: num(o) }, cite: { Q1: inline(i), Q2: inline(j) } }), a, [i, j], .66, {}); }

    /* 모음: 이 사람만 유독 자주 하는 말 */
    const counts = new Map(people.map(a => [a, mine.get(a).length]));
    { const hit = T.KINDS.map(() => new Map());
      for (let i = 0; i < N; i++) { if ((i & 2047) === 0 && late()) return out; const s = M[i].x; if (s.length > 60 || EMPTY.test(s) && !/[ㅠㅜㅇ]{2}|\?{3}|ㄷㄷ/u.test(s)) continue; for (let k = 0; k < hit.length; k++) { const K = T.KINDS[k]; if (!K.re.test(s) || (K.no && K.no.test(s))) continue; const h = hit[k], a = M[i].a; if (!h.has(a)) h.set(a, []); h.get(a).push(i); } }
      if (!small) T.KINDS.forEach((K, k) => { const h = hit[k]; if (!h.size) return; const [a, I] = [...h].sort((p, q) => q[1].length - p[1].length || p[0] - q[0])[0], n = I.length, all = [...h.values()].reduce((s, l) => s + l.length, 0), rest = all - n, me = counts.get(a);
        if (n < K.min || me < 15) return; const lift = (n / me) / ((rest + .5) / Math.max(1, N - me)); if (group ? lift < 1.35 : lift < 1.2) return;
        let P = pickQ(I, 5, 5); if (P.length < 3) P = pickQ(I, 5); if (P.length < 3) return; const dc = new Map(); for (const i of I) dc.set(dayOf(i), (dc.get(dayOf(i)) || 0) + 1); const [pd, top] = [...dc].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0], days = [...dc.keys()].sort((p, q) => p - q);
        const good = P.reduce((s, i) => s + fun([M[i].x]), 0) / P.length, score = Math.min(.72, .34 + .07 * Math.min(3, Math.log2(Math.max(1, lift))) + .03 * Math.min(4, Math.log2(n / K.min + 1)) + .25 * good);
        put({ family: '모음', kind: K.key, group: '모음/' + K.key, degree: n, vars: { n: num(n), first: dateLabel(M[I[0]].m), last: dateLabel(M[I[n - 1]].m) }, f: { n, rest, k: dc.size, top },
          say: { all: num(all), rest: num(rest), pct: Math.round(n / all * 100), k: dc.size, top, peak: dayLabel(pd) },
          stats: [['본인', n + '번'], ['나머지 전원', rest + '번'], ['나온 날', dc.size + '일']],
          viz: dc.size >= 4 ? { t: 'days', v: days, kpi: [['횟수', num(n) + '번'], ['나머지 전원', num(rest) + '번'], ['나온 날', dc.size + '일']], note: dayLabel(pd) + ' 하루에만 ' + top + '번 나왔다.' } : share(n, rest, I, [['본인', num(n) + '번'], ['나머지 전원', num(rest) + '번'], ['방 안 점유율', Math.round(n / all * 100) + '%']], dayLabel(pd) + ' 하루에만 ' + top + '번 나왔다.') }, a, P, score, { joined: true });
      }); }
    if (late()) return out;

    /* 할부: 한 문장을 여러 번에 나눠 보냄 */
    { const best = new Map();
      for (let i = 0; i < N;) { let j = i; while (j + 1 < N && M[j + 1].a === M[i].a && M[j + 1].row === M[j].row + 1 && M[j + 1].t - M[j].t <= 1) j++;
        if (j - i >= 5) for (let s = i; s + 5 <= j; s++) { let e = s; while (e <= j && M[e].x.length <= 12 && !EMPTY.test(M[e].x) && ok(e) && e - s < 12 && !/https?:|정산/u.test(M[e].x)) e++; const n = e - s; if (n < 6) continue;
          const c = M.slice(s, e).reduce((z, m) => z + Array.from(m.x.replace(/\s/g, '')).length, 0), uniq = new Set(M.slice(s, e).map(m => key(m.x))).size, calm = M.slice(s, e).filter(m => /^[ㄱ-ㅎ]+$/u.test(m.x)).length; if (uniq < n - 1 || calm > 1 || c / n < 1.6) { continue; }
          const v = n + (c / n < 5 ? 1 : 0), b = best.get(M[i].a); if (!b || v > b.v) best.set(M[i].a, { v, s, e, n, c }); s = e; }
        i = j + 1; }
      [...best].sort((p, q) => q[1].v - p[1].v || p[0] - q[0]).slice(0, group ? 2 : 1).forEach(([a, b], r) => { const P = []; for (let i = b.s; i < b.e; i++) P.push(i); const len = P.map(i => Array.from(M[i].x.replace(/\s/g, '')).length), d = G(P[0], P[P.length - 1]), top = Math.max(...len);
        put({ family: '할부', degree: b.n, vars: { n: b.n, sec: d < 1 ? '1분 이내' : span(d) }, f: { n: b.n }, say: { c: b.c, per: (b.c / b.n).toFixed(1).replace('.0', ''), m: b.n - 1, sec: span(d), h1: sayHour(M[P[0]].t) },
          stats: [['나눠 보낸 횟수', b.n + '번'], ['전체 글자 수', b.c + '자'], ['걸린 시간', d < 1 ? '1분 이내' : span(d)]],
          viz: { t: 'bars', v: len, l: len.map((_, k) => (k + 1) + '회'), u: '자', kpi: [['나눈 횟수', b.n + '번'], ['전체 글자', b.c + '자'], ['걸린 시간', d < 1 ? '1분 이내' : span(d)]], note: '가장 긴 조각이 ' + top + '자, 가장 짧은 조각은 ' + Math.min(...len) + '자이다.' } }, a, P, .5 + Math.min(.16, (b.n - 6) * .03) - r * .12, {}); }); }

    /* 변심: 안 간다 → 갈게요. 사이에 남이 한 말까지 보여 줌 */
    { const used = new Set();
      for (const [a, I] of mine) { let got = null;
        for (let k = 0; k < I.length; k++) { const i = I[k], s = M[i].x; if ((k & 1023) === 0 && late()) return out; if (s.length > 22 || !ok(i) || OTHER.test(s)) continue;
          for (const [no, yes, hi, kind] of FLIPS) { if (!no.test(s)) continue;
            for (let z = k + 1; z < I.length && G(i, I[z]) <= hi; z++) { const j = I[z], y = M[j].x; if (y.length > 22 || !ok(j) || OTHER.test(y) || /안 |못 |안[가-힣]|담에|다음|내일|나중|집/u.test(y) || !yes.test(y)) continue;
              const g = G(i, j), o = j - i; if (o > 120 || (kind === '하기' && o > 30)) break; const sc = .8 - Math.min(.3, g / DAY * .3) - Math.min(.1, o * .002) - (kind === '하기' ? .12 : 0); if (!got || sc > got.sc) got = { i, j, g, sc, kind }; break; } } }
        if (!got || used.has(got.i)) continue; used.add(got.i); const { i, j, g } = got, mid = []; for (let z = i + 1; z < j; z++) if (M[z].a !== a && ok(z) && !EMPTY.test(M[z].x) && M[z].x.length >= 2 && M[z].x.length <= 40) mid.push(z);
        const pickMid = mid.slice(-3), idx = [i, ...pickMid, j], lastMid = pickMid[pickMid.length - 1], B = bin(i, j, 24);
        put({ family: '변심', kind: got.kind, degree: g, vars: { gap: secs(g) }, cite: Object.assign({ Q1: inline(i), Q2: inline(j) }, lastMid !== undefined ? { QM: inline(lastMid) } : {}), f: { g, mid: lastMid !== undefined && G(lastMid, j) <= 10, same: dayOf(i) === dayOf(j) }, say: { h1: sayHour(M[i].t), cup: Math.max(1, Math.round(g / 3)) },
          stats: [['첫 결정', clock(M[i].m)], ['바뀐 결정', clock(M[j].m)], ['유지 시간', secs(g)]], viz: { t: 'two', g: span(g), v: B.v, kpi: [['유지 시간', longSpan(g)], ['그 사이 메시지', num(j - i - 1) + '개'], ['설득한 사람', new Set(mid.map(z => M[z].a)).size + '명']], note: g < 10 ? '마음을 바꾸는 데 ' + secs(g) + ' 걸렸다.' : '첫 결정은 ' + sayHour(M[i].t) + ', 바뀐 결정은 ' + sayHour(M[j].t) + '에 나왔다.', a: g < DAY ? clock(M[i].m) : dateLabel(M[i].m), b: g < DAY ? clock(M[j].m) : dateLabel(M[j].m) } }, a, idx, got.sc, {}); } }

    /* 취침: 잔다고 하고 계속 말함 */
    for (const [a, I] of mine) { let got = null;
      for (let k = 0; k < I.length; k++) { const i = I[k]; if (M[i].x.length > 18 || !SLEEP.test(M[i].x)) continue; const S = []; for (let z = k + 1; z < I.length && G(i, I[z]) <= 120; z++) S.push(I[z]); const real = S.filter(j => ok(j) && !EMPTY.test(M[j].x) && !/잘자|ㅂㅂ|바이|빠이/u.test(M[j].x)); if (real.length < 4) continue; const v = Math.min(30, S.length); if (!got || v > got.v) got = { i, S, real, v }; }
      if (!got) continue; const { i, S, real } = got, end = S[S.length - 1], P = [i, ...pickQ(real.slice(0, -1), 3, 3, 40, true), real[real.length - 1]], d = G(i, end), bins = new Array(12).fill(0); for (const j of S) bins[Math.min(11, Math.floor(G(i, j) / 10))]++; let lastBin = bins.length; while (lastBin > 4 && !bins[lastBin - 1]) lastBin--;
      put({ family: '취침', degree: S.length, vars: { n: S.length }, cite: { Q2: inline(P[1]) }, f: { n: S.length, far: hourName(0) && sayHour(M[i].t) !== sayHour(M[end].t) }, say: { span: secs(d), h1: sayHour(M[i].t), h2: sayHour(M[end].t) },
        stats: [['인사 시각', clock(M[i].m)], ['실제 마지막', clock(M[end].m)], ['그 뒤 메시지', S.length + '개']], viz: { t: 'bars', v: bins.slice(0, lastBin), l: bins.slice(0, lastBin).map((_, k) => k * 10 + '분'), u: '개', kpi: [['인사 시각', clock(M[i].m)], ['마지막 발언', clock(M[end].m)], ['그 뒤 메시지', S.length + '개']], note: '인사 뒤 ' + secs(d) + ' 동안 자리를 지켰다.' } }, a, P, .6 + Math.min(.16, S.length * .01), {}); }

    /* 협상: 2분 늦는다 → 5분..? */
    for (const [a, I] of mine) { let got = null; const H = [];
      for (const i of I) { const s = M[i].x, m = s.length <= 30 && MIN.exec(s); if (m && ok(i) && !/대[;요ㅋ.~]*$|엄마|아빠|누나|분에|분 ?(?:도착|출발|기차|버스|차|꺼|부터|까지|시작|영상|짜리)|시간|시 /u.test(s)) H.push([i, +m[1], LATE.test(s), s.length]); }
      for (let k = 0; k < H.length; k++) { const [i, v0, l0] = H[k]; if (!l0 || v0 < 1 || v0 > 60 || /전에|전 |지났|됐|컵라면|몇/u.test(M[i].x)) continue; const R = [H[k]]; for (let z = k + 1; z < H.length && G(i, H[z][0]) <= 150; z++) { const [j, v, l, len] = H[z]; if (v > R[R.length - 1][1] && v <= 180 && (l || /^(?:아니|한|아|음|그럼|아마)? ?\d{1,3} ?분[.\s?!~ㅋㅎㅠㅜ정도쯤만뒤요]*$/u.test(M[j].x)) && !/전에|전 /u.test(M[j].x)) R.push(H[z]); } if (R.length < 2) continue; if (new Set(R.map(r => M[r[0]].x)).size < R.length) continue; const v = R.length * 2 + Math.log2(R[R.length - 1][1] / v0); if (!got || v > got.v) got = { R, v }; }
      if (!got) continue; const R = got.R.slice(0, 5), P = R.map(r => r[0]), v0 = R[0][1], v1 = R[R.length - 1][1];
      put({ family: '협상', degree: v1 - v0, vars: { a: v0, b: v1, n: R.length }, f: { n: R.length }, say: { span: lasts(P[0], P[P.length - 1]), diff: v1 - v0 }, stats: [['최초 견적', v0 + '분'], ['최종 견적', v1 + '분'], ['수정 횟수', (R.length - 1) + '번']],
        viz: { t: 'bars', v: R.map(r => r[1]), l: R.map(r => clock(M[r[0]].m)), u: '분', kpi: [['최초 견적', v0 + '분'], ['최종 견적', v1 + '분'], ['늘어난 시간', (v1 - v0) + '분']], note: '처음 말한 시간의 ' + (Math.round(v1 / v0 * 10) / 10) + '배가 되었다.' } }, a, P, .72, { joined: true }); }

    /* 감정: 10분 안에 세 가지 이상 */
    for (const [a, I] of mine) { const H = []; for (const i of I) { if (M[i].x.length > 16 || !ok(i) || /\?|안 ?(?:무|덥|춥|졸)|[가-힣]겠지|면 /u.test(M[i].x)) continue; const f = FEEL.find(([, r]) => r.test(M[i].x)); if (f) H.push([i, f[0]]); } let got = null;
      for (let k = 0; k < H.length; k++) { const W = []; for (let z = k; z < H.length && G(H[k][0], H[z][0]) <= 10; z++) W.push(H[z]); const kinds = [...new Set(W.map(w => w[1]))]; if (kinds.length < 3 || (W.length < 4 && G(W[0][0], W[W.length - 1][0]) > 3)) continue; const v = kinds.length * 3 + Math.min(6, W.length); if (!got || v > got.v) got = { W: W.slice(0, 7), kinds, v }; }
      if (!got) continue; const W = got.W, P = W.map(w => w[0]).filter((i, k, z) => z.findIndex(j => key(M[j].x) === key(M[i].x)) === k), seq = W.map(w => w[1]).filter((x, k, z) => !k || z[k - 1] !== x), d = G(P[0], P[P.length - 1]), kinds = [...new Set(seq)]; if (P.length < 3 || kinds.length < 3) continue;
      put({ family: '감정', degree: kinds.length, vars: { k: kinds.length, n: P.length, span: secs(d) }, f: { n: P.length }, say: { h1: sayHour(M[P[0]].t), feels: seq.slice(0, 5).join(', ') }, stats: [['감정', kinds.length + '종'], ['걸린 시간', secs(d)], ['메시지', P.length + '개']],
        viz: { t: 'chips', v: seq.slice(0, 7), kpi: [['감정', kinds.length + '종'], ['걸린 시간', d < 1 ? '1분 이내' : span(d)], ['메시지', P.length + '개']], note: '출발은 ' + seq[0] + ', 도착은 ' + seq[Math.min(6, seq.length - 1)] + '이다.' } }, a, P, .62 + Math.min(.16, (kinds.length - 3) * .06 + P.length * .01), {}); }
    if (late()) return out;

    /* 호명: 남의 이름을 유독 자주 부름 */
    if (!small && group && people.length <= 60) {
      const given = chat.people.map(p => { const w = String(p).normalize('NFC').split(/[\s/_·()\-.\d]+/u).filter(s => /^[가-힣]{2,5}$/u.test(s))[0] || ''; return w.length >= 3 ? w.slice(-2) : w; }), dup = new Set(given.filter((g, i) => g && given.indexOf(g) !== i)), BAN = /^(?:오빠|언니|누나|엄마|아빠|선배|사람|하나|나은|우리|이제|하자|가자|보라|사랑|하루|지금|오늘|진짜|소리|나라|미소|이슬|은하|아라|가을|여름|겨울|다정|다운|유리|아름|한별|세상|시원|자유|정리|정도|정상|사진|동생|이상|지수|수지|수업|주연|도움|영화|자기|전화|고수|주인|주소|기사|수정|인정|정보|대표|시작)$/u;
      const CALL = given.map(g => g && g.length === 2 && !dup.has(g) ? BAN.test(g) ? new RegExp(g + '(?:아|야|오빠|언니|누나|형|이(?=[가는도랑를한]))', 'u') : new RegExp(g, 'u') : null), tab = new Map(), sum = new Array(given.length).fill(0), reT = given.map(g => g ? 1 : 0);
      for (let i = 0; i < N; i++) { const s = M[i].x; if (s.length > 60 || !/[가-힣]{2}/u.test(s)) continue; for (let b = 0; b < CALL.length; b++) { if (!CALL[b] || !CALL[b].test(s)) continue; sum[b]++; const k = M[i].a + '/' + b; if (!tab.has(k)) tab.set(k, []); tab.get(k).push(i); } }
      for (const a of people) { let got = null; for (let b = 0; b < CALL.length; b++) { if (b === a || !CALL[b]) continue; const I = tab.get(a + '/' + b); if (!I || I.length < 5) continue; const r = I.length / sum[b], exp = counts.get(a) / Math.max(1, N - (counts.get(b) || 0)); if (r < .22 || r / exp < (r < .35 ? 1.6 : 1.25)) continue; const v = I.length * r; if (!got || v > got.v) got = { b, I, v, r, lift: r / exp }; }
        if (!got) continue; const { b, I } = got, B = given[b], P = pickQ(I.filter(i => key(M[i].x).length > 3), 5, 4, 34); if (P.length < 3) continue; const back = (tab.get(b + '/' + a) || []).length, n = I.length, self = (tab.get(b + '/' + b) || []).length;
        put({ family: '호명', group: '호명', degree: n, vars: { n: num(n) }, f: { n, back, self }, say: { B, all: num(sum[b]), back, pct: Math.round(got.r * 100) }, stats: [['호명', n + '번'], ['방 전체', sum[b] + '번'], ['돌아온 호명', back + '번']],
          viz: share(n, sum[b] - n, I, [['본인이 부른 횟수', num(n) + '번'], ['나머지 전원', num(sum[b] - n) + '번'], ['돌아온 호명', num(back) + '번']], monthNote(I, '번 불렀다.')) }, a, P, .5 + Math.min(.12, (got.lift - 1) * .05) + Math.min(.06, n * .003), { joined: true }); } }

    /* 집착: 흔하지 않은 낱말 하나를 자꾸 꺼냄 */
    { const use = new Map(), nameSet = chat.people.map(String);
      for (let i = 0; i < N; i++) { if ((i & 4095) === 0 && late()) return out; const s = M[i].x; if (s.length > 80 || /https?:|정산/u.test(s)) continue; const ws = new Set(); for (const w of s.match(/[가-힣]{3,8}/gu) || []) { const k = w.replace(PART, ''); if (k.length < 3 || /웃김|웃기|시발|씨발|ㅅㅂ|[실시]$|[가-힣]가$|올라|내려/u.test(k) || /(?:형|누나|언니|오빠|선배|햄|님|씨|쌤|때|애|놈|들|여|라|학부|학과)$/u.test(k) || (k.length === 3 && SURNAME.test(k)) || k.length > 6 || COMMON.has(k) || COMMON.has(w) || VERB.test(k)) continue; ws.add(k); } for (const k of ws) { if (!use.has(k)) use.set(k, new Map()); const u = use.get(k), a = M[i].a; if (!u.has(a)) u.set(a, []); u.get(a).push(i); } }
      const cand = []; let tries = N > 30000 ? 400 : 0; for (const [w, u] of use) { if ([...u.values()].every(l => l.length < 3)) continue; if (u.size * 3 < 60 && tries < 400) { tries++; u.clear(); for (let i = 0; i < N; i++) if (M[i].x.length <= 80 && M[i].x.includes(w)) { if (!u.has(M[i].a)) u.set(M[i].a, []); u.get(M[i].a).push(i); } } const [a, I] = [...u].sort((p, q) => q[1].length - p[1].length)[0], n = I.length; if (n < 5 || counts.get(a) < 20) continue; const all = [...u.values()].reduce((s, l) => s + l.length, 0); if (n / all < .4 || hush(I[0]) || nameSet.some(p => p.includes(w) || w.includes(p) || (p.length > 2 && w.includes(p.slice(-2))))) continue; const lift = (n / counts.get(a)) / ((all - n + .5) / Math.max(1, N - counts.get(a))), dc = new Set(I.map(dayOf)).size; if (lift < 1.5 || dc < 2) continue; cand.push({ w, a, I, n, all, dc, v: Math.log2(n) * Math.min(3, Math.log2(lift + 1)) * (1 + Math.min(1, dc / 6)) }); }
      const took = new Set(); if (!small) for (const c of cand.sort((p, q) => q.v - p.v || (p.w < q.w ? -1 : 1))) { if (took.has(c.a)) continue; const P = pickQ(c.I, 5, 5); if (P.length < 3) continue; took.add(c.a); const { I, n, all } = c, rest = all - n;
        put({ family: '집착', degree: n, vars: { n: num(n), first: dateLabel(M[I[0]].m), last: dateLabel(M[I[n - 1]].m) }, cite: { W: '‘' + c.w + '’' }, f: { n, rest, k: c.dc }, say: { all: num(all), rest: num(rest), k: c.dc }, stats: [['본인', n + '번'], ['나머지 전원', rest + '번'], ['나온 날', c.dc + '일']],
          viz: share(n, rest, I, [['본인', num(n) + '번'], ['나머지 전원', num(rest) + '번'], ['나온 날', c.dc + '일']], monthNote(I, '번 나왔다.')) }, c.a, P, .46 + Math.min(.16, c.v * .012), { joined: true }); } }

    /* 일정: 며칠 안에 날짜 후보를 잔뜩 냄 */
    for (const [a, I] of mine) { const H = []; for (const i of I) { const s = M[i].x; if (s.length > 50 || !ok(i) || /원|번호|시험 ?범위/u.test(s)) continue; DATE.lastIndex = 0; const d = []; let m; while ((m = DATE.exec(s))) d.push(m[0].replace(/\s|일$/gu, '').replace('월', '/')); if (d.length) H.push([i, d]); } let got = null;
      for (let k = 0; k < H.length; k++) { const set = new Map(); for (let z = k; z < H.length && G(H[k][0], H[z][0]) <= 7 * DAY; z++) for (const d of H[z][1]) if (!set.has(d)) set.set(d, H[z][0]); const P = [...new Set(set.values())]; if (set.size < 4 || P.length < 4) continue; if (!got || set.size > got.n) { const by = new Map(); for (const i of set.values()) by.set(i, (by.get(i) || 0) + 1); got = { n: set.size, P, by }; } }
      if (!got) continue; const P = got.P.length > 6 ? [...got.P.slice(0, 5), got.P[got.P.length - 1]] : got.P, d = G(P[0], got.P[got.P.length - 1]), B = new Array(Math.min(8, got.P.length)).fill(0); got.P.forEach((i, k) => B[Math.floor(k * B.length / got.P.length)] += got.by.get(i)); const cum = B.reduce((z, v) => (z.push((z[z.length - 1] || 0) + v), z), []);
      put({ family: '일정', degree: got.n, vars: { n: got.n }, f: { n: got.n }, say: { span: secs(d) }, stats: [['날짜 후보', got.n + '개'], ['걸린 시간', secs(d)], ['확정', '확인 불가']], viz: { t: 'bars', v: cum, l: cum.map((_, k) => (k + 1) + '차'), u: '개', kpi: [['날짜 후보', got.n + '개'], ['걸린 시간', secs(d)], ['하루 최다', Math.max(...[...got.P.reduce((z, i) => z.set(dayOf(i), (z.get(dayOf(i)) || 0) + 1), new Map()).values()]) + '건']], note: '메시지 ' + got.P.length + '개에 날짜 ' + got.n + '개가 나왔다.' } }, a, P, .58 + Math.min(.14, (got.n - 4) * .02), { joined: true }); }

    /* 총무: 정산 요청. 원문 안내문 대신 금액만 보여 줌 */
    { const by = new Map(); let all = 0; chat.msgs.forEach((m, r) => { if (m.type !== 'text' || !m.text || !/정산 ?내용을 ?확인|정산을 ?요청/u.test(m.text)) return; const w = /정산 ?금액\s*:\s*([\d,]+) ?원/u.exec(m.text); if (!w) return; all++; if (!by.has(m.a)) by.set(m.a, []); by.get(m.a).push([r, +w[1].replace(/,/g, ''), m]); });
      for (const [a, W] of [...by].sort((p, q) => q[1].length - p[1].length).slice(0, 1)) { if (W.length < 2) continue; const v = W.map(w => w[1]), sum = v.reduce((x, y) => x + y, 0), use = W.length > 6 ? [...W.slice(0, 5), W[W.length - 1]] : W, st = x.stampOf;
        out.push({ family: '총무', kind: '', shape: '', topic: '', group: '총무', degree: W.length, target: a, funny: .62, sense: 1, score: .62 + Math.min(.12, W.length * .015), vars: { n: W.length }, f: { n: W.length, all, min: Math.min(...v) }, say: { sum: num(sum), all, max: num(Math.max(...v)), min: num(Math.min(...v)) }, cite: {},
          rows: use.map(w => w[0]), quotes: use.map((w, k) => ({ role: roles(use.length)[k], who: chat.people[a] || '', text: '정산 요청 ' + num(w[1]) + '원', at: st(w[2]) })), stats: [['정산 요청', W.length + '번'], ['방 전체', all + '건'], ['담당 비율', Math.round(W.length / all * 100) + '%']],
          viz: { t: 'bars', v: v.slice(0, 10).map(x => Math.round(x / 1000) / 10), l: v.slice(0, 10).map((_, k) => (k + 1) + '차'), u: '만', kpi: [['정산 요청', W.length + '번'], ['방 전체', all + '건'], ['담당 비율', Math.round(W.length / all * 100) + '%']], note: '가장 큰 금액은 ' + (v.indexOf(Math.max(...v)) + 1) + '차에 나왔다.' } }); } }

    /* 종결 · 재개: 여섯 시간 넘게 조용해진 자리 */
    { const cut = []; for (let i = 1; i < N; i++) if (M[i].t - M[i - 1].t >= QUIET) cut.push(i); const all = cut.length;
      if (!small && all >= 6) for (const [family, pos, tail] of [['종결', -1, '번 멈췄다.'], ['재개', 0, '번 다시 시작되었다.']]) { const by = new Map(); for (const c of cut) { const i = c + pos, a = M[i].a; if (!by.has(a)) by.set(a, []); by.get(a).push([i, M[c].t - M[c - 1].t]); }
        const c = [...by].map(([a, W]) => ({ a, W, n: W.length, lift: (W.length / all) / (counts.get(a) / N) })).filter(o => o.n >= 4 && o.lift >= 1.1 && counts.get(o.a) >= 15).sort((p, q) => q.n * q.lift - p.n * p.lift)[0]; if (!c) continue;
        const good = c.W.filter(([i]) => ok(i) && !EMPTY.test(M[i].x) && M[i].x.length <= 34), P = pickQ(good.map(w => w[0]), 5, 3, 34, true); if (P.length < 3) continue; const big = good.filter(w => P.includes(w[0])).sort((p, q) => q[1] - p[1])[0], n = c.n;
        put({ family, degree: n, vars: { n: num(n) }, cite: { QB: inline(big[0]) }, f: { n }, say: { all: num(all), pct: Math.round(n / all * 100), len: span(big[1]) }, stats: [[family === '종결' ? '마지막 말' : '첫마디', n + '번'], ['방 전체', all + '번'], ['비율', Math.round(n / all * 100) + '%']],
          viz: share(n, all - n, c.W.map(w => w[0]), [['본인', num(n) + '번'], ['나머지 전원', num(all - n) + '번'], ['최장 침묵', span(big[1])]], '방은 올해 6시간 이상 ' + num(all) + tail) }, c.a, P, (family === '종결' ? .46 : .42) + Math.min(.1, (c.lift - 1) * .08), {}); } }

    /* 이모티콘: 남의 말 → 그림 */
    { const by = new Map(); let all = 0; chat.msgs.forEach((m, r) => { if (m.type !== 'emoticon') return; all++; if (!by.has(m.a)) by.set(m.a, []); by.get(m.a).push(r); }); const c = [...by].sort((p, q) => q[1].length - p[1].length)[0];
      if (!small && c && c[1].length >= 5 && c[1].length / all >= .35 && counts.get(c[0]) >= 10) { const [a, R] = c, rowAt = new Map(M.map((m, i) => [m.row, i])), pair = []; for (const r of R) { const i = rowAt.get(r - 1); if (i !== undefined && M[i].a !== a && ok(i) && !EMPTY.test(M[i].x) && M[i].x.length >= 3 && M[i].x.length <= 34 && chat.msgs[r].t - M[i].t <= 30) pair.push([i, r]); }
        if (pair.length >= 2) { const top = pair.map(p => [...p, fun([M[p[0]].x])]).sort((p, q) => q[2] - p[2]).slice(0, 2).sort((p, q) => p[0] - q[0]), n = R.length, Q = top.flatMap(([i, r]) => [quote(i, 'setup'), { role: 'payoff', who: chat.people[a] || '', text: '(이모티콘)', at: x.stampOf(chat.msgs[r]) }]), mm = new Array(12).fill(0); for (const r of R) mm[new Date(Date.UTC(2026, 0, 1) + chat.msgs[r].t * 60000).getUTCMonth()]++; const b = mm.indexOf(Math.max(...mm));
          out.push({ family: '이모티콘', kind: '', shape: '', topic: '', group: '이모티콘', degree: n, target: a, funny: .5, sense: 1, score: .5 + Math.min(.1, n / counts.get(a) * .5), vars: { n: num(n) }, f: { n, prev: true, rate: Math.round((counts.get(a) + n) / n) }, say: { all: num(all), rate: num(Math.round((counts.get(a) + n) / n)) }, cite: { QP: inline(top[top.length - 1][0]) }, rows: top.flatMap(t => [M[t[0]].row, t[1]]), quotes: Q,
            stats: [['본인', n + '개'], ['나머지 전원', (all - n) + '개'], ['점유율', Math.round(n / all * 100) + '%']], viz: { t: 'share', v: [n, all - n], m: mm, kpi: [['본인', num(n) + '개'], ['나머지 전원', num(all - n) + '개'], ['점유율', Math.round(n / all * 100) + '%']], note: (b + 1) + '월에 가장 많았다. 그달에만 ' + mm[b] + '개를 보냈다.' } }); } } }

    /* 현실: 자신 있게 말한 뒤 사흘 안에 무너짐 */
    for (const [a, I] of mine) { const A = [], B = []; for (const i of I) { const s = M[i].x; if (s.length < 4 || s.length > 26 || !ok(i) || OTHER.test(s)) continue; if (BOLD.test(s) && !REAL.test(s)) A.push(i); else if (REAL.test(s)) B.push(i); } let got = null;
      for (const i of A) for (const j of B) { const g = G(i, j); if (g < 2) continue; if (g > 2 * DAY) break; const v = fun([M[i].x, M[j].x]) - g / DAY * .05; if (!got || v > got.v) got = { i, j, g, v }; }
      if (!got || got.v < .3) continue; const { i, j, g } = got, after = []; for (let z = j + 1; z < N && G(j, z) <= 3 && after.length < 2; z++) if (M[z].a === a && ok(z) && !EMPTY.test(M[z].x) && M[z].x.length >= 3 && M[z].x.length <= 20) after.push(z);
      const idx = [i, j, ...after], v = bin(i, j, 24).v; put({ family: '현실', degree: g, vars: { gap: span(g) }, cite: { Q1: inline(i), Q2: inline(j) }, f: { g }, say: { h1: sayHour(M[i].t), first: dateLabel(M[i].m) }, stats: [['예상', dateLabel(M[i].m)], ['현실', dateLabel(M[j].m)], ['간격', span(g)]],
        viz: { t: 'two', g: span(g), v, kpi: [['버틴 시간', longSpan(g)], ['그 사이 메시지', num(j - i - 1) + '개'], ['무너진 시각', clock(M[j].m)]], note: '예상은 ' + sayHour(M[i].t) + ', 현실은 ' + sayHour(M[j].t) + '에 접수되었다.', a: g < DAY ? clock(M[i].m) : dateLabel(M[i].m), b: g < DAY ? clock(M[j].m) : dateLabel(M[j].m) } }, a, idx, .45 + got.v * .4, { roles: ['setup', ...idx.slice(1, -1).map(() => 'reply'), 'payoff'] }); }
    /* ── 긴 이야기: 한 장면이 아니라 한 해에 걸쳐 되풀이된 일. 횟수 + 비율 + 기록 하나 ── */
    /* 부활: 5일 넘게 사라졌다 돌아온 게 세 번 이상. 돌아올 때마다 한 첫마디 셋을 나란히 놓음 */
    if (group && !small) for (const [a, I] of mine) { if (I.length < 20) continue; if (late()) return out; const Gp = [];
      for (let k = 1; k < I.length; k++) { const p = I[k - 1], b = I[k], d = G(p, b) / DAY, o = b - p - 1; if (d >= 5 && o >= 50) Gp.push({ b, d: Math.floor(d), o }); }
      if (Gp.length < 3) continue;
      const W = Gp.filter(g => ok(g.b) && M[g.b].x.length >= 2 && M[g.b].x.length <= 20 && !EMPTY.test(M[g.b].x) && !/@|https?:|\d{4,}|\n|sent a |sticker|photo|이모티콘|사진|^\(.*\)$/iu.test(M[g.b].x)).map(g => Object.assign({ s: fun([M[g.b].x]) + Math.min(g.d, 120) * .01 + (BACK.test(M[g.b].x) ? .3 : 0) - Math.max(0, M[g.b].x.length - 12) * .02 }, g)).sort((p, q) => q.s - p.s || p.b - q.b).filter((g, k, l) => l.findIndex(h => key(M[h.b].x) === key(M[g.b].x)) === k || g.d >= 14).slice(0, 3).sort((p, q) => p.d - q.d || p.b - q.b); /* 가장 오래 비운 복귀를 맨 뒤에: 한 줄의 마지막이 가장 셈 */
      const sum0 = Gp.reduce((x, g) => x + g.d, 0); if (W.length < 3 || sum0 < 30) continue;
      const sum = Gp.reduce((x, g) => x + g.d, 0), max = Math.max(...Gp.map(g => g.d)), miss = Gp.reduce((x, g) => x + g.o, 0), show = Gp.slice().sort((p, q) => q.d - p.d || p.b - q.b).slice(0, 6).sort((p, q) => p.b - q.b);
      put({ family: '부활', degree: Gp.length, vars: { k: Gp.length, sum: num(sum), d: max, n: num(miss) }, f: { k: Gp.length, sum, max }, say: { d1: W[0].d, d2: W[1].d, d3: W[2].d },
        stats: [['사라진 횟수', Gp.length + '번'], ['합친 기간', num(sum) + '일'], ['가장 길었던 때', max + '일']],
        viz: { t: 'bars', v: show.map(g => g.d), l: show.map(g => dateLabel(M[g.b].m)), u: '일', kpi: [['사라진 횟수', Gp.length + '번'], ['합친 기간', num(sum) + '일'], ['밀린 메시지', num(miss) + '개']], note: '돌아온 날과 그때까지 비운 날수. 가장 길었던 건 ' + max + '일.' },
        cite: { Q1: inline(W[0].b), Q2: inline(W[1].b), Q3: inline(W[2].b) } }, a, W.map(g => g.b), .72 + Math.min(.12, Gp.length * .015), {}); }

    /* 불면: 잔다고 한 밤이 다섯 번 이상인데 그중 열에 넷 이상은 10개 넘게 더 보냄. 기록은 가장 많이 더 보낸 밤 */
    if (!small) for (const [a, I] of mine) { const Nt = []; let lastT = -1e9;
      for (let k = 0; k < I.length; k++) { const i = I[k]; if (M[i].x.length > 14 || !SLEEP2.test(M[i].x) || M[i].t - lastT < 360) continue; lastT = M[i].t; let c = 0, e = i; for (let z = k + 1; z < I.length && G(i, I[z]) <= 120; z++) { c++; e = I[z]; } Nt.push({ i, c, e }); }
      const talk = Nt.filter(n => n.c >= 10); if (Nt.length < 5 || talk.length < 3 || talk.length / Nt.length < .4) continue;
      const rec = talk.slice().sort((p, q) => q.c - p.c || p.i - q.i)[0], show = Nt.slice(-8); if (rec.c < 20) continue;
      put({ family: '불면', degree: talk.length, vars: { n: Nt.length, m: talk.length, max: rec.c, pct: Math.round(talk.length / Nt.length * 100) }, f: { n: Nt.length, m: talk.length, max: rec.c }, say: { h1: sayHour(M[rec.i].t), h2: sayHour(M[rec.e].t), span: secs(G(rec.i, rec.e)) },
        stats: [['잔다고 한 밤', Nt.length + '번'], ['10개 넘게 더 보낸 밤', talk.length + '번'], ['최고 기록', rec.c + '개']],
        viz: { t: 'bars', v: show.map(n => n.c), l: show.map(n => dateLabel(M[n.i].m)), u: '개', kpi: [['잔다고 한 밤', Nt.length + '번'], ['더 떠든 밤', talk.length + '번'], ['최고 기록', rec.c + '개']], note: '잔다고 한 뒤 2시간 동안 더 보낸 메시지 수. 최근 ' + show.length + '번.' } },
        a, [rec.i, rec.e], .74 + Math.min(.1, talk.length * .01), {}); }

    /* 번복: 안 간다고 한 게 네 번 이상, 그중 셋 이상은 하루 안에 결국 감 */
    if (!small) for (const [a, I] of mine) { let r = 0, f = 0, best = null, lastT = -1e9; const [NO, GO, HI] = FLIPS[0];
      for (let k = 0; k < I.length; k++) { const i = I[k], s = M[i].x; if (s.length > 22 || !ok(i) || OTHER.test(s) || M[i].t - lastT < 180 || !NO.test(s)) continue; lastT = M[i].t; r++;
        for (let z = k + 1; z < I.length && G(i, I[z]) <= HI; z++) { const j = I[z], y = M[j].x; if (y.length > 22 || !ok(j) || OTHER.test(y) || /안 |못 |안[가-힣]|담에|다음|내일|나중|집/u.test(y) || !GO.test(y)) continue; f++; const g = G(i, j); if (!best || g < best.g) best = { i, j, g }; break; } }
      if (r < 4 || f < 3 || f / r < .3) continue;
      put({ family: '번복', degree: f, vars: { n: r, m: f, best: span(best.g), pct: Math.round(f / r * 100) }, f: { n: r, m: f, g: best.g }, say: {},
        stats: [['안 간다고 한 횟수', r + '번'], ['그러고 간 횟수', f + '번'], ['가장 빨리 뒤집은 기록', span(best.g)]],
        viz: { t: 'share', v: [f, r - f], m: months(I), kpi: [['안 간다', r + '번'], ['결국 감', f + '번'], ['최단 기록', span(best.g)]], note: '안 간다고 한 ' + r + '번 가운데 ' + f + '번은 하루 안에 갔다.' } },
        a, [best.i, best.j], .74 + Math.min(.1, f * .015), {}); }

    /* 창시: 한 사람이 처음 쓴 짧은 한마디(2~8자)가 세 명 이상에게 번져 한 달 넘게 쓰임. 방에서 태어난 말만: 앞쪽 15%(적어도 2,000개) 동안 아무도 안 썼어야 함 */
    if (group && !small && N >= 2500) { const W = new Map(), born = Math.max(1200, Math.floor(N * .12)), names = new Set((chat.people || []).flatMap(p => [p, p.slice(-2), p.slice(0, 3)]).map(key));
      for (let i = 0; i < N; i++) { if ((i & 8191) === 0 && late()) return out; const x = M[i].x; if (x.length < 2 || x.length > 8) continue; const kx = key(x); if (kx.length < 3 || kx.length > 7 || !/[가-힣]{2}/u.test(kx) || COMMON.has(kx) || PLAIN.test(kx) || PLAIN.test(kx.replace(/[ㄱ-ㅎ]/gu, '').replace(/^(?:아|와|오|어|헐|엥|음|흠)(?=[가-힣]{2})/u, '')) || names.has(kx)) continue;
        let w = W.get(kx); if (!w) W.set(kx, w = { n: 0, first: i, ppl: new Map() }); w.n++; w.ppl.set(M[i].a, (w.ppl.get(M[i].a) || 0) + 1); w.last = i; }
      const C = [];
      for (const [kx, w] of W) { if (w.n < 12 || w.ppl.size < 3 || /(?:게요|어요|아요|세요|해요|니다|이요|네요|는데|인데|거든|잖아)$|^[가-힣]{2,3}[아야]$|ㅈ같|ㅅㅂ|시발|씨발|좆|아니지$|아닌데$/u.test(kx) || w.first < born || !ok(w.first) || SURNAME.test(kx) && kx.length === 3) continue; const who = M[w.first].a, own = w.ppl.get(who) || 0, d = Math.round(G(w.first, w.last) / DAY); if (w.n - own < 5 || d < 21) continue;
        const second = (() => { for (let z = w.first + 1; z < N; z++) if (M[z].a !== who && M[z].x.length <= 8 && key(M[z].x) === kx) return z; return -1; })(); if (second < 0) continue;
        C.push({ kx, w, who, own, d, second, sc: w.ppl.size * 2 + Math.min(w.n, 80) / 10 }); }
      const seen = new Set();
      for (const c of C.sort((p, q) => q.sc - p.sc)) { if (seen.has(c.who)) continue; seen.add(c.who); const { w, who, own, d, second } = c, mm = new Array(12).fill(0); for (let i = w.first; i <= w.last; i++) if (M[i].x.length <= 8 && key(M[i].x) === c.kx) mm[Math.min(11, Math.max(0, new Date(Date.UTC(2026, 0, 1) + M[i].t * 60000).getUTCMonth()))]++;
        put({ family: '창시', degree: w.n, vars: { n: num(w.n), people: w.ppl.size, d, own, first: dateLabel(M[w.first].m), rest: num(w.n - own), gap: span(Math.max(1, G(w.first, second))) }, f: { n: w.n, people: w.ppl.size, d }, say: { W: inline(w.first) },
          stats: [['처음 나온 날', dateLabel(M[w.first].m)], ['따라 쓴 사람', (w.ppl.size - 1) + '명'], ['지금까지', num(w.n) + '번']],
          viz: { t: 'bars', v: mm, l: mm.map((_, k) => (k + 1) + '월'), u: '', kpi: [['처음 나온 날', dateLabel(M[w.first].m)], ['쓴 사람', w.ppl.size + '명'], ['지금까지', num(w.n) + '번']], note: '달마다 방에서 이 말이 나온 횟수.' },
          cite: { Q1: inline(w.first), Q2: inline(second), W: inline(w.first) } }, who, [w.first, second], .7 + Math.min(.15, w.ppl.size * .02), {}); }
    }

    /* 주가: 며칠 사이 방에서 큰 돈 숫자가 오르내림 (사진 속 첫 버전 '올해의 주가'). 단위는 만원.
       예) 100 → 900 → 3,000 → 500 → 0 (지어낸 예). 10일 안에 5번 이상, 최고가 300만원 이상, 50만원 미만 금액은 빼고(0원은 셈), 최고의 5분의 1 이상 차이, 끝은 최고의 절반 이하 */
    if (!small) { const AMT = /(?:^|[^\d.,])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(억|천만|백만|만\s?원|만|원)(?![가-힣]{0,1}(?:대|짜리|씩|어치|이상|이하|정도))/u, H = [];
      for (let i = 0; i < N; i++) { const s = M[i].x; if (s.length > 70 || !ok(i) || /%|퍼센트|점|등|위|살|명|개월|년|월 |일 /u.test(s)) continue; const m = AMT.exec(s); if (!m) continue;
        let v = parseFloat(m[1].replace(/,/g, '')); const u = m[2].replace(/\s/g, ''); v = u === '억' ? v * 10000 : u === '천만' ? v * 1000 : u === '백만' ? v * 100 : u === '원' ? v / 10000 : v; if (!(v >= 0) || v > 1e6 || (v > 0 && v < 50)) continue; H.push([i, v]); } /* 50만원 미만 물건값은 빼고 큰돈과 0원만 */
      let best = null;
      for (let k = 0; k < H.length; k++) { const R = []; for (let z = k; z < H.length && G(H[k][0], H[z][0]) <= 10 * DAY; z++) { if (R.length && R[R.length - 1][1] === H[z][1]) continue; R.push(H[z]); }
        for (let e = R.length; e >= 5; e--) { const S = R.slice(0, e), v = S.map(r => r[1]), top = Math.max(...v), lo = Math.min(...v), last = v[v.length - 1], ti = v.indexOf(top);
          const nz = v.filter(x => x > 0); if (top < 300 || new Set(v).size < 4 || top < lo * 5 + 1 || last > top / 2 || ti === 0 || ti === v.length - 1 || top > Math.min(...nz) * 100) continue; /* 0원을 뺀 최저와 최고가 100배 넘게 벌어지면 다른 얘기 숫자가 섞인 것 */
          const sc = S.length + Math.log10(top / (lo + 1)) + (last === 0 ? 3 : 0); if (!best || sc > best.sc) best = { S, sc }; } }
      if (best) { const S = best.S.slice(0, 12), v = S.map(r => r[1]), P = S.map(r => r[0]), by = new Map(); for (const i of P) by.set(M[i].a, (by.get(M[i].a) || 0) + 1);
        const a = [...by].sort((p, q) => q[1] - p[1])[0][0], fmt = x => x >= 1 ? num(Math.round(x)) : x === 0 ? '0' : String(Math.round(x * 10000)) + '원', top = Math.max(...v);
        const pick = P.length <= 6 ? P : [P[0], P[v.indexOf(top)], P[P.length - 2], P[P.length - 1]].filter((x, k, l) => l.indexOf(x) === k).sort((p, q) => p - q);
        put({ family: '주가', degree: S.length, vars: { n: S.length, span: lasts(P[0], P[P.length - 1]), top: num(Math.round(top)), last: fmt(v[v.length - 1]) + (v[v.length - 1] >= 1 || v[v.length - 1] === 0 ? (v[v.length - 1] ? '만원' : '원') : '') }, f: { n: S.length, zero: v[v.length - 1] === 0 },
          say: { series: v.map(fmt).join(' → '), seriesA: (() => { const pi = P[v.indexOf(top)]; let note = ''; for (let z = pi + 1; z < Math.min(N, pi + 4) && G(pi, z) <= 3; z++) { const y = M[z].x.replace(/[ㅋㅎㅠㅜ?!.~\s]+$/u, ''); if (M[z].a !== M[pi].a && y.length >= 3 && y.length <= 14 && ok(z) && !/\d|https?:|\n|ㅂㅅ/u.test(y) && !EMPTY.test(y) && /[?!ㅋ]|와|헐|미친|대박|지랄|부자|탈출|좋[겠겟]|개꿀|실화|진짜/u.test(M[z].x)) { note = y; break; } } return note ? v.map((x, q) => fmt(x) + (q === v.indexOf(top) ? '(' + note + ')' : '')).join(' → ') : ''; })() }, stats: [['최고가', num(Math.round(top)) + '만원'], ['마지막', fmt(v[v.length - 1]) + (v[v.length - 1] >= 1 ? '만원' : '')], ['걸린 시간', lasts(P[0], P[P.length - 1])]],
          viz: { t: 'bars', v: v.map(x => Math.round(x)), l: S.map(r => dateLabel(M[r[0]].m)), u: '만원', kpi: [['최고가', num(Math.round(top)) + '만원'], ['마지막', fmt(v[v.length - 1])], ['오르내린 횟수', S.length + '번']], note: '최고가 ' + num(Math.round(top)) + '만원에서 ' + fmt(v[v.length - 1]) + (v[v.length - 1] >= 1 ? '만원' : '') + '으로 마감했다.' } },
          a, pick, .86, {}); } }

    /* Claude가 실제 방 158개에서 뽑은 카드 292장을 판정한 결과(웃김 비율)로 종류마다 점수와 최소 조건을 맞춤.
       일정 0% · 현실 19%(오작동 62%) · 종결 6% · 재개 12%는 내지 않음. 모음은 10번 미만이면 10%, 30번 이상이면 47% */
    const PRIOR = { 창시: .8, 부활: .8, 불면: .8, 번복: .8, 김칫국: .86, 내로남불: .84, 평정심: .8, 주가: .86, 변심: .8, 자백: .75, 취침: .68, 감정: .62, 집착: .46, 자답: .5, 할부: .42, 협상: .45, 호명: .48, 총무: .5, 이모티콘: .4 };
    return out.filter(o => {
      if (/^(?:일정|현실|종결|재개)$/.test(o.family)) return false;
      const n = +String(o.degree || 0).replace(/,/g, '');
      if (o.family === '모음') { if (n < 10) return false; o.score = Math.min(.66, .22 + .3 * Math.min(1, (n - 10) / 50) + (o.score - .5) * .3); return true; }
      if (o.family === '호명' && n < 30) return false;
      if (o.family === '취침' && n < 20) return false;
      if (PRIOR[o.family] != null) o.score = PRIOR[o.family] + Math.max(-.08, Math.min(.08, (o.score - .6) * .4));
      return true;
    });
  }
  const api = { find, text: T };
  if (node) module.exports = api; else root.Gather = api;
})(typeof self !== 'undefined' ? self : globalThis);
