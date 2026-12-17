/* Scene bank: specific certificates found on the device from the room's own lines (no AI call).
   Each detector finds a small exchange — a plan and its cancellation, a goodnight followed by more chat,
   the same question asked twice months apart, the line that made everyone laugh — and returns
   who it belongs to, the rows it used, quotes (local only) and public numbers.
   Public fields (title, copy, stats) never contain chat text; quotes and the private citation stay on the device. */
(function (root) {
  'use strict';
  const BASE = Date.UTC(2026, 0, 1);
  const pad = n => String(n).padStart(2, '0');
  const stampOf = m => { const d = new Date(BASE + m.t * 60000 + (m.second || 0) * 1000); return pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()); };
  const timeOf = m => m.t + (Number.isInteger(m.second) ? m.second / 60 : 0);
  const dayOf = m => Math.floor(m.t / 1440), hourOf = m => Math.floor((m.t % 1440) / 60), monthOf = m => new Date(BASE + m.t * 60000).getUTCMonth();
  const dateLabel = d => { const x = new Date(BASE + d * 86400000); return (x.getUTCMonth() + 1) + '월 ' + x.getUTCDate() + '일'; };
  const span = m => { m = Math.max(0, m); if (m < 1) return '1분 미만'; if (m < 60) return Math.round(m) + '분'; if (m < 1440) { const h = Math.floor(m / 60), r = Math.round(m % 60); return h + '시간' + (r ? ' ' + r + '분' : ''); } return Math.round(m / 1440) + '일'; };
  const clockOf = m => { const h = hourOf(m), mi = m.t % 60; return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + '시 ' + pad(mi) + '분'; };
  const num = n => new Intl.NumberFormat('ko-KR').format(n);
  const SAFE = /https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+82[- ]?|0)1[016789][- ]?\d{3,4}[- ]?\d{4}/giu;
  const excerpt = (s, n) => { const a = Array.from(s.trim().replace(SAFE, '[가림]')); return a.length > n ? a.slice(0, n).join('') + '…' : a.join(''); };
  const inline = (s, n = 38) => '「' + excerpt(s.replace(/\s+/g, ' ').replace(/[「」]/g, ''), n) + '」';
  function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }

  /* ---------- 화제 사전: 제목에 들어가는 이름은 우리 사전의 이름(대화 원문이 아님) ---------- */
  const TOPICS = [
    ['chicken', '치킨', 'food', '치킨|치맥|교촌|굽네|푸라닭|bhc|BHC'], ['pizza', '피자', 'food', '피자'], ['tteok', '떡볶이', 'food', '떡볶|엽떡|엽기떡'],
    ['mala', '마라탕', 'food', '마라탕|마라샹궈|꿔바로우'], ['ramen', '라면', 'food', '라면|라멘'], ['meat', '고기', 'food', '삼겹살|소고기|갈비|고깃집|목살|고기\\s*(?:먹|굽|집)'],
    ['gopchang', '곱창', 'food', '곱창|막창|대창'], ['sushi', '초밥', 'food', '초밥|스시|오마카세|횟집|(?<![가-힣])회\\s*(?:먹|뜨|한\\s*접시)'], ['burger', '햄버거', 'food', '햄버거|버거킹|맥도날드|맥날|맘스터치|롯데리아|쉐이크쉑'],
    ['chinese', '중국집', 'food', '짜장면|짜장|짬뽕|탕수육|중국집'], ['gukbap', '국밥', 'food', '국밥|순대국|해장국|감자탕'], ['jokbal', '족발', 'food', '족발|보쌈'],
    ['pasta', '파스타', 'food', '파스타|스파게티'], ['dessert', '디저트', 'food', '케이크|케익|마카롱|디저트|베이커리|빵집|크로플|붕어빵|탕후루|빙수'], ['cafe', '카페', 'food', '카페|커피|스벅|스타벅스|라떼|아아\\s*(?:마시|한\\s*잔)'],
    ['bubble', '버블티', 'food', '버블티|공차|흑당'], ['latenight', '야식', 'food', '야식'], ['delivery', '배달', 'food', '배민|쿠팡이츠|요기요|배달\\s*(?:시키|시켜|먹|ㄱ)'],
    ['tonkatsu', '돈까스', 'food', '돈까스|돈가스|카츠'], ['pho', '쌀국수', 'food', '쌀국수|분짜'], ['kimbap', '김밥', 'food', '김밥'], ['buffet', '뷔페', 'food', '뷔페|애슐리|빕스'],
    ['brunch', '브런치', 'food', '브런치'], ['dak', '닭갈비', 'food', '찜닭|닭갈비|닭발'], ['dumpling', '만두', 'food', '만두'], ['noodle', '냉면', 'food', '냉면|밀면|칼국수|우동'],
    ['curry', '카레', 'food', '카레|커리'], ['icecream', '아이스크림', 'food', '아이스크림|배라|베라|배스킨'],
    ['soju', '소주', 'drink', '소주|쏘주|참이슬|처음처럼'], ['beer', '맥주', 'drink', '맥주|생맥'], ['wine', '와인', 'drink', '와인'], ['highball', '하이볼', 'drink', '하이볼|위스키|칵테일'],
    ['makgeolli', '막걸리', 'drink', '막걸리|파전'], ['drink', '술', 'drink', '(?<![가-힣])술\\s*(?:먹|마시|한\\s*잔|약속|자리|각|ㄱ)|한\\s*잔\\s*(?:하|해|ㄱ|콜)|술집|포차|이자카야'],
    ['jeju', '제주도', 'travel', '제주'], ['busan', '부산', 'travel', '부산|해운대|광안리'], ['gangneung', '강릉', 'travel', '강릉|속초|양양'], ['yeosu', '여수', 'travel', '여수|통영|남해'],
    ['gyeongju', '경주', 'travel', '경주|전주|안동'], ['japan', '일본', 'travel', '일본|도쿄|오사카|후쿠오카|교토|삿포로|오키나와'],
    ['overseas', '해외여행', 'travel', '해외\\s*여행|유럽|태국|방콕|다낭|베트남|대만|홍콩|발리|괌|싱가포르|뉴욕|파리'], ['beach', '바다', 'travel', '바다|해수욕'],
    ['camping', '캠핑', 'travel', '캠핑|글램핑|차박'], ['pension', '펜션', 'travel', '펜션|에어비앤비|숙소\\s*(?:잡|예약)'], ['hocance', '호캉스', 'travel', '호캉스|호텔'], ['trip', '여행', 'travel', '여행'],
    ['lol', '롤', 'game', '(?<![가-힣])롤\\s*(?:ㄱ|하|한\\s*판|각|켜)|칼바람|협곡|듀오\\s*(?:ㄱ|하)'], ['pubg', '배그', 'game', '배그|배틀그라운드'], ['valorant', '발로란트', 'game', '발로란트|발로\\s*(?:ㄱ|하|한)'],
    ['overwatch', '오버워치', 'game', '오버워치|옵치'], ['maple', '메이플', 'game', '메이플'], ['minecraft', '마인크래프트', 'game', '마인크래프트|마크\\s*(?:ㄱ|하|서버)'],
    ['boardgame', '보드게임', 'game', '보드게임|보드\\s*카페|할리갈리|루미큐브|마피아\\s*게임'], ['pcbang', '피시방', 'game', '피시방|피방|pc방|PC방'], ['game', '게임', 'game', '게임\\s*(?:ㄱ|하자|할래|한\\s*판)|한\\s*판\\s*(?:ㄱ|하자|할래)|스팀'],
    ['karaoke', '노래방', 'play', '노래방|코노|코인\\s*노래'], ['escape', '방탈출', 'play', '방탈출'], ['movie', '영화', 'play', '영화|CGV|cgv|메가박스|롯데시네마'],
    ['concert', '콘서트', 'play', '콘서트|공연|페스티벌|팬미팅|뮤지컬'], ['themepark', '놀이공원', 'play', '놀이공원|롯데월드|에버랜드|롯월'], ['exhibit', '전시회', 'play', '전시회|전시\\s*(?:보|가)|미술관|박물관|팝업'],
    ['bowling', '볼링', 'play', '볼링|당구|포켓볼|다트'], ['picnic', '한강 피크닉', 'play', '피크닉|한강|돗자리|소풍'], ['netflix', '넷플릭스', 'play', '넷플|넷플릭스|정주행|왓챠|티빙'],
    ['photo', '인생네컷', 'play', '인생네컷|네컷|포토이즘'],
    ['gym', '헬스', 'sport', '헬스|웨이트|하체\\s*(?:하|날)|운동\\s*(?:가|하|ㄱ)'], ['running', '러닝', 'sport', '러닝|달리기|조깅|마라톤'], ['swim', '수영', 'sport', '수영'],
    ['hiking', '등산', 'sport', '등산|북한산|관악산|(?<![가-힣])산\\s*(?:가자|타자)'], ['climbing', '클라이밍', 'sport', '클라이밍|볼더링'], ['pilates', '필라테스', 'sport', '필라테스|요가'],
    ['soccer', '풋살', 'sport', '축구|풋살'], ['basketball', '농구', 'sport', '농구'], ['tennis', '테니스', 'sport', '테니스|배드민턴|탁구'], ['bike', '자전거', 'sport', '자전거|따릉이'],
    ['exam', '시험공부', 'study', '시험\\s*공부|중간고사|기말고사|시험\\s*(?:기간|준비)'], ['library', '도서관', 'study', '도서관|스카|스터디\\s*카페|독서실'],
    ['studygroup', '스터디', 'study', '스터디|모각공|모각코|공부\\s*(?:하자|ㄱ|할래|같이)'], ['assignment', '과제', 'study', '과제|레포트|팀플'], ['cert', '자격증', 'study', '토익|토플|오픽|자격증'],
    ['meetup', '모임', 'meet', '모임|정모|번개'], ['reunion', '동창회', 'meet', '동창회|동문회'], ['yearend', '연말 파티', 'meet', '송년회|연말\\s*파티|크리스마스\\s*파티|신년회'],
    ['bdayparty', '생일 파티', 'meet', '생일\\s*파티|생파'], ['housewarm', '집들이', 'meet', '집들이'], ['meal', '밥 약속', 'meet', '(?<![가-힣])밥\\s*(?:먹자|한\\s*번|약속)|점심\\s*(?:먹자|같이)|저녁\\s*(?:먹자|같이)'],
    ['shopping', '쇼핑', 'shop', '쇼핑|아울렛|백화점|더현대'], ['oliveyoung', '올리브영', 'shop', '올리브영|올영'], ['daiso', '다이소', 'shop', '다이소|이케아'], ['market', '시장 구경', 'shop', '플리마켓|시장\\s*(?:구경|가자)']
  ].map(([key, label, group, pattern]) => ({ key, label, group, pattern }));
  const TOPIC_RE = new RegExp(TOPICS.map(t => '(' + t.pattern.replace(/\((?!\?)/g, '(?:') + ')').join('|'), 'u');
  function topicOf(text) {
    const m = TOPIC_RE.exec(text); if (!m) return null;
    for (let i = 1; i < m.length; i++) if (m[i] !== undefined) return TOPICS[i - 1];
    return null;
  }
  const GROUPS = ['food', 'drink', 'travel', 'game', 'play', 'sport', 'study', 'meet', 'shop'];
  const CREW = { food: '미식 원정대', drink: '음주 원정대', travel: '여행단', game: '게임 파티', play: '놀이 원정대', sport: '운동 동호회', study: '스터디', meet: '모임 준비위원회', shop: '쇼핑 원정대' };

  /* ---------- 말 모양 ---------- */
  const RX = {
    propose: /(?:하자|먹자|가자|마시자|보자|놀자|치자|타자|뛰자|할래|갈래|먹을래|마실래|볼래|칠래|콜\s*\?|ㄱㄱ|ㄱ\?|고고|어때\s*\??\s*$|가즈아|각이다|각\s*$|땡긴다|땡겨|먹고\s*싶|가고\s*싶|하고\s*싶)/u,
    cancel: /(?:못\s*갈|못\s*가겠|못\s*갈\s*듯|못\s*할\s*듯|못\s*하겠|취소|파토|빠질게|빠져야|안\s*될\s*것\s*같|안될듯|안\s*될\s*듯|무산|미루자|미뤄야|연기하자|다음에\s*(?:가|하|먹|보)자|담에\s*(?:가|하|먹|보)자|다음\s*주로|담주로|오늘은\s*안\s*되|오늘\s*안\s*될)/u,
    done: /(?:먹었|다녀왔|갔다\s*왔|왔다|왔어|도착|먹는\s*중|하는\s*중|맛있|개맛|존맛|드디어|성공)/u,
    question: /(?:\?|？|[가-힣](?:니|냐|나요|까|까요|어요|냥)\s*$)/u,
    laugh: /ㅋ{3,}|ㅎ{3,}|웃기|개웃|빵\s*터|🤣|😂/u,
    laughOnly: /^[ㅋㅎㄱ\s!?~.ㅠㅜ😂🤣]+$/u,
    plea: /(?:아무도\s*없|대답\s*좀|답\s*좀\s*해|왜\s*(?:대답|답)\s*(?:안|을\s*안)|읽씹|씹(?:냐|혔|네|는\s*거)|무시하|나만\s*진심|\?{3,}|대답해)/u,
    saidBefore: /(?:아까\s*말했|내가\s*(?:말했|얘기했|말한)|전에\s*말했|몇\s*번(?:을|째)\s*말|이미\s*말했|위에\s*(?:있|써|썼)|스크롤|말했잖|얘기했잖)/u,
    omw: /(?:거의\s*다\s*(?:왔|옴)|다\s*와\s*가|곧\s*도착|가는\s*중|출발했|지금\s*나가|[5오]\s*분만|금방\s*(?:가|감)|버스\s*탔|지하철\s*탔)/u,
    arrive: /(?:도착|다\s*왔(?:어|다|음)|왔어\s*$|입구(?:야|임|에)|어디\s*있어)/u,
    menuAsk: /(?:뭐\s*먹(?:지|을까|냐|어\s*\?)|메뉴\s*(?:추천|정해|골라)|점심\s*뭐|저녁\s*뭐|야식\s*뭐)/u,
    snow: /(?:첫\s*눈|눈\s*(?:온다|와\s*$|와!|내린다|내려|펑펑|쌓))/u,
    bday: /(?:생일\s*(?:축하|ㅊㅋ)|생축|해피\s*버스?데이|happy\s*birthday|HBD)/iu,
    promise: /(?:다음에\s*(?:밥|술|한\s*번|한번|꼭)|담에\s*(?:밥|술|한\s*번|한번|꼭)|언제\s*(?:밥|한\s*번|한번)|조만간\s*(?:보|만나|밥|한\s*번)|나중에\s*밥)/u,
    lastTime: /(?:(?:진짜|이게|이번이|오늘이|이번\s*판이)\s*마지막|마지막\s*(?:판|잔|한\s*판|한\s*잔|으로))/u,
    oneMore: /(?:한\s*판\s*더|한\s*잔\s*더|하나\s*더|진짜\s*마지막|마지막\s*(?:판|잔|한\s*판))/u,
    typo: /^(?:\*\S.{0,14}|\S.{0,14}\*|오타\s*ㅋ*|오타였|\S{1,8}\s*\*)$/u,
    firstLine: /\S/u
  };
  /* 말빚: 약속 종류마다 그 약속을 그대로 다시 꺼내는 말만 추심으로 인정 */
  const OWE = [
    { say: /(?<![가-힣])(?:내가\s*(?:쏠게|쏜다|살게|산다|사\s*줄게|낼게)|다음에\s*(?:내가\s*)?(?:살게|쏠게|낼게))/u,
      chase: /(?:쏜다며|쏜다매|쏜다면서|산다며|산다매|산다면서|사\s*준다며|낸다며|언제\s*(?:쏴|쏠\s*거|사\s*줘|사\s*줄|살\s*거|낼\s*거))/u },
    { say: /(?<![가-힣])(?:갚을게|갚는다|갚아\s*줄게|입금할게|송금할게|이체할게|(?:돈|만\s*원|천\s*원|\d+\s*원|계좌|더치|N빵|엔빵|정산).{0,12}보낼게|(?:돈|만\s*원|천\s*원|\d+\s*원|계좌|더치|N빵|엔빵|정산).{0,12}보내\s*줄게)/u,
      chase: /(?:언제\s*(?:갚|입금|송금|이체|정산)|돈\s*(?:언제|줘|갚아|안\s*(?:줬|보냈|갚))|입금\s*(?:언제|안\s*했|아직)|갚는다며|갚는다매|보낸다며|입금한다며|정산\s*(?:언제|안\s*했|아직))/u }
  ];
  /* 장문에 대한 무성의한 답 */
  const LOW = /^(?:ㅇ+|ㅇㅋ|ㅇㅎ|ㅇㅈ|ㄹㅇ|ㄴ+|ㄷㄷ|ㅁㅊ|응+|웅+|엉|어+|음+|흠+|헐|헉|오+|아+|와|ㅋ{1,4}|ㅎ{1,4}|ㅠ+|ㅜ+|넵|네|넹|굿|ok|okay|그래|\?+|\.+|…|ㅗ)[.!?~ㅋㅎ]*$/iu;
  const RESOLVE = [
    { kind: 'diet', say: /(?<![가-힣])(?:다이어트\s*(?:시작|한다|해야|중)|살\s*빼(?:야|자|려|는\s*중)|야식\s*끊|오늘부터\s*(?:굶|안\s*먹)|식단\s*(?:시작|해야|한다))/u, breach: t => /(?:먹|시켰|시킴|주문|배달|땡|맛있)/u.test(t) && topicOf(t)?.group === 'food', min: 60, max: 7 * 1440 },
    { kind: 'drink', say: /(?<![가-힣])(?:금주\s*(?:선언|한다|할게|할거|해야|하자|중|시작|도전|들어|모드|\d+일)|술\s*(?:끊|안\s*마시|줄이)|당분간\s*술)/u, breach: t => /(?:마시|먹|한\s*잔|ㄱㄱ|콜|가자)/u.test(t) && topicOf(t)?.group === 'drink', min: 60, max: 14 * 1440 },
    { kind: 'game', say: /(?<![가-힣])(?:게임\s*(?:끊|접|삭제|안\s*해)|롤\s*(?:끊|접|삭제)|겜\s*(?:접|끊))/u, breach: t => /(?:하자|ㄱ|한\s*판|들어와|접속|돌리|할래)/u.test(t) && topicOf(t)?.group === 'game', min: 60, max: 14 * 1440 },
    { kind: 'sleep', say: /(?:일찍\s*잘|이제\s*(?:자야|잔다|잘게|잠)|자러\s*(?:간|감|갈게|가야)|먼저\s*잘게|굿\s*나잇|굿나잇|굿밤|잘\s*자\s*~*!*$|ㅂㅂ\s*잘|나\s*잔다|잔다\s*~*$)/u, breach: () => true, min: 20, max: 240, night: true },
    { kind: 'focus', say: /(?<![가-힣])(?:공부하러\s*(?:간|감|갈게)|과제하러|폰\s*(?:끈|끌게|꺼\s*둘|꺼둘|압수)|집중\s*모드|도서관\s*(?:간다|감|갈게)|일하러\s*(?:간다|감|갈게))/u, breach: () => true, min: 5, max: 180 },
    { kind: 'money', say: /(?<![가-힣])(?:돈\s*아껴|절약|무지출|이번\s*달\s*(?:거지|아껴|진짜\s*아)|소비\s*줄|지름\s*금지|통장\s*지키)/u, breach: t => /(?:샀|질렀|결제|주문했|시켰|구매|지름)/u.test(t), min: 60, max: 5 * 1440 }
  ];
  const COMPLAINTS = [
    ['hungry', /배\s*고파|배고프|배고픔|배고팡/u], ['sleepy', /졸려|졸리|잠\s*와|잠온다/u], ['tired', /피곤|지친다|힘들다|힘드네|힘들어/u],
    ['gohome', /집\s*가고\s*싶|퇴근하고\s*싶|집에\s*가고\s*싶|하교하고\s*싶/u], ['hatework', /(?:출근|학교\s*가기|일하기|회사\s*가기)\s*싫/u], ['broke', /돈\s*없|거지(?:다|야|됨|임)|텅장|월급\s*언제/u],
    ['weather', /추워|춥다|더워|덥다|얼어\s*죽|쪄\s*죽/u], ['doomed', /망했|망함|망했다|끝났다\s*나/u], ['bored', /심심/u], ['gained', /살\s*쪘|살쪘|돼지\s*됐|확\s*찐/u]
  ];
  const COMMON = new Set(['그래', '아니', '안녕', '진짜', '뭐야', '근데', '그럼', '일단', '오케이', '그니까', '그냥', '그치', '아하', '고마워', '사랑해', '잘자', '좋아', '알겠어', '화이팅', '미안', '나도',
    '맞아', '어때', '대박', '레전드', '인정', '몰라', '배고파', '이거', '그러게', '뭔데', '그래요', '왔어', '뭐함', '뭐해', '어디야', '굿나잇', '맞지', '아냐', '응응', '웅웅', '오키', '오키오키', '네네', '넵',
    '그러니까', '그러게요', '그니까요', '아 진짜', '그래서', '그치만', '아니야', '알았어', '고마워요', '미안해', '수고해', '잘했어', '감사합니다', '수고하셨습니다', '좋아요', '알겠습니다', '확인했습니다', '헐 대박', '아 진짜', '아니 근데', '사진', '이모티콘', '동영상', '삭제된 메시지입니다']);

  /* ---------- 카탈로그: 종류마다 번호 하나 (방 안에서 한 번만 발급) ---------- */
  const FAMILY = {};
  const CAT = [];
  let next = 20;
  function family(key, def) { FAMILY[key] = def; def.key = key; def.ids = {}; for (const v of def.variants || ['']) { const id = 'C' + next++; def.ids[v] = id; CAT.push({ id, family: key, variant: v }); } }
  const PLAN_STEPS = { setup: '제안', reply: '그 사이', payoff: '결말', reaction: '반응' };
  family('plan_cancel', {
    variants: GROUPS, type: '고발서', issuer: '말빚청산사무소', name: '계획 무산 통지서', kind: 'plan', score: .85,
    crit: '같은 화제의 제안 뒤 48시간 안에 다른 참여자가 취소 의사를 남긴 기록', label: ['제안부터 무산까지', { setup: '제안', payoff: '취소 통보', reaction: '반응' }],
    titles: ['{T} 계획 무산 통지서', '{T} {crew} 해산 명령서', '{T} 약속 파토 고발장', '{T} 일정 긴급 취소 확인서', '{T} 계획 백지화 처분서'],
    copy: ['{T} 계획이 접수 {gap} 만에 취소됐습니다. 사유서는 아직 도착하지 않았습니다.', '{crew}가 출발 전에 해산했습니다. 해산 명령은 이분 명의로 나갔습니다.', '{T} 일정은 이번에도 계획 단계에서 멈췄습니다. 담당자를 고발합니다.'],
    cite: ['{Q1}라는 제안이 올라오고 {gap} 뒤 {Q2}. {T} 계획은 서류로만 남았습니다.', '{Q1} → {Q2}. 기획부터 취소까지 {gap}이 걸렸습니다.']
  });
  family('plan_retract', {
    variants: GROUPS, type: '고발서', issuer: '대화징계위원회', name: '제안 자진 철회서', kind: 'plan', score: .84,
    crit: '같은 사람이 제안하고 48시간 안에 스스로 취소한 기록', label: ['혼자 올리고 혼자 내린 안건', { setup: '본인 제안', payoff: '본인 취소', reaction: '반응' }],
    titles: ['{T} 제안 자진 철회서', '{T} 셀프 부결 확인서', '{T} 원맨 기획·취소 인증서', '{T} 발의자 직권 취소 통지'],
    copy: ['{T}을 제안한 사람이 {gap} 뒤 직접 취소했습니다. 발의와 부결을 한 사람이 처리했습니다.', '{T} 안건은 제안자 본인의 반대로 부결됐습니다. 찬성표도 본인 것이었습니다.'],
    cite: ['{Q1}라고 해 놓고 {gap} 뒤 {Q2}. 자기 안건에 거부권을 썼습니다.', '본인 제안 {Q1}, 본인 결정 {Q2}. 회의는 1인으로 충분했습니다.']
  });
  family('plan_again', {
    variants: GROUPS, type: '인증서', issuer: '디지털기록관리청', name: '결의안 재상정 기록', kind: 'plan', score: .88,
    crit: '같은 사람이 같은 화제를 2주 이상 간격을 두고 다시 제안한 기록', label: ['그때 그 제안, 다시', { setup: '첫 제안', payoff: '다시 제안' }],
    titles: ['{T} 결의안 재상정 기록', '{T} 얘기 재방송 확인서', '또 {T} 인증서', '{T} 데자뷔 확인서', '{T} 안건 {n}차 상정 기록'],
    copy: ['{first}에 올라온 {T} 안건이 {last}에 다시 상정됐습니다. 그 사이 {d}일이 지났습니다.', '{T} 제안이 {n}번째 접수됐습니다. 담당자는 같은 사람입니다.', '같은 사람이 {d}일 만에 같은 {T} 얘기를 꺼냈습니다. 기록은 다 남아 있습니다.'],
    cite: ['{first}: {Q1}\n{last}: {Q2}\n같은 사람, 같은 {T}, {d}일 간격.', '{d}일 전에도 {Q1}라고 했습니다. 이번에는 {Q2}.']
  });
  family('plan_wish', {
    variants: GROUPS, type: '칭호', issuer: '대화취향조사원', name: '숙원사업 지정서', kind: 'plan', score: .83,
    crit: '같은 화제가 서로 다른 3일 이상 제안된 방의 숙원사업 중 가장 많이 제안한 사람', label: ['숙원사업 연혁', { setup: '첫 제안', payoff: '최근 제안' }],
    titles: ['{T} 숙원사업 지정서', '{T} 영원한 계획 등재증', '{T} 장기 미집행 안건 보고서', '{T} 추진위원장 임명장', '{T} 제안 최다 발의자 인증서'],
    copy: ['{T}은 이 방에서 {n}번 제안됐습니다. 첫 제안은 {first}, 가장 최근은 {last}.', '{T} 안건이 {days}일에 걸쳐 {n}번 상정됐습니다. 추진위원장은 이분입니다.'],
    cite: ['첫 제안 {Q1}부터 최근 {Q2}까지, {T}은 {n}번 제안됐습니다.', '{first}의 {Q1}. {last}에도 {Q2}. 숙원사업으로 지정합니다.']
  });
  family('plan_done', {
    variants: GROUPS, type: '표창장', issuer: '대화자산운용', name: '숙원사업 완수 표창', kind: 'plan', score: .9,
    crit: '서로 다른 날 2번 이상 제안된 화제가 3일 이상 지나 실제로 이뤄졌다는 기록', label: ['계획부터 달성까지', { setup: '처음 제안', payoff: '달성 보고' }],
    titles: ['{T} 숙원사업 완수 표창', '{T} 프로젝트 준공식 기념장', '드디어 {T} 달성 인증서', '{T} {d}일 만의 결실 표창'],
    copy: ['{first}에 시작된 {T} 계획이 {d}일 만에 이뤄졌습니다. 그 사이 제안만 {n}번이었습니다.', '말로만 {n}번 오가던 {T}, 드디어 실행됐습니다. 집행 책임자에게 이 표창을 드립니다.'],
    cite: ['{first}의 {Q1}. {d}일 뒤 {Q2}. 약속이 지켜진 드문 사례입니다.', '시작은 {Q1}, 끝은 {Q2}. 걸린 시간 {d}일.']
  });
  family('plan_ignored', {
    variants: GROUPS, type: '인증서', issuer: '읽씹피해자연대', name: '제안 무응답 확인서', kind: 'plan', score: .8,
    crit: '같은 화제의 제안 뒤 30분 이상 다른 참여자의 메시지가 없던 기록', label: ['제안과 정적', { setup: '제안', payoff: '다음 메시지' }],
    titles: ['{T} 제안 무응답 확인서', '{T} 발의 정족수 미달 통지', '{T} 혼자 신난 기록증', '{T} 공지 수신 확인 불가 통지서'],
    copy: ['{T} 제안 뒤 {gap} 동안 아무도 답하지 않았습니다. 정족수 미달로 자동 폐기됐습니다.', '{T} 안건이 올라왔지만 찬반 투표 없이 {gap}이 흘렀습니다.'],
    cite: ['{Q1}. 그 뒤 {gap} 동안 방은 조용했습니다.', '{Q1}라는 제안 뒤 처음 나온 말은 {gap} 뒤의 {Q2}.']
  });
  family('resolution', {
    variants: RESOLVE.map(r => r.kind), type: '고발서', issuer: '대화징계위원회', name: '공약 파기 판결문', kind: 'resolution', score: .86,
    crit: '결심을 말한 같은 사람이 정해진 시간 안에 그 결심과 맞지 않는 메시지를 남긴 기록', label: ['공약과 그 다음', { setup: '공약', payoff: '파기 현장' }],
    byVariant: {
      diet: { titles: ['다이어트 공약 파기 판결문', '식단 결심 {gap} 만의 철회서', '"오늘부터 다이어트" 번복 확인서'], copy: ['다이어트를 선언하고 {gap} 뒤 음식 얘기로 돌아왔습니다.', '식단 공약의 유효기간은 {gap}이었습니다.'] },
      drink: { titles: ['금주 선언 무효 확인서', '술 끊는다던 사람 복귀 통지서'], copy: ['금주를 선언하고 {gap} 뒤 술자리에 참석 의사를 밝혔습니다.', '금주 기간 {gap}. 기록 보존을 위해 이 문서를 발급합니다.'] },
      game: { titles: ['게임 은퇴 번복 공고', '접는다던 게임 복귀 확인서'], copy: ['게임 은퇴를 발표하고 {gap} 만에 복귀했습니다.', '은퇴식은 열렸고 복귀전은 {gap} 뒤에 열렸습니다.'] },
      sleep: { titles: ['굿나잇 후 복귀 확인서', '잘 자 다음 메시지 판결문', '취침 선언 위반 고발장', '잔다던 사람 {gap} 뒤 생존 신고서'], copy: ['자러 간다고 하고 {gap} 뒤 다시 나타났습니다. 그 뒤로 {n}개를 더 보냈습니다.', '{clock}에 잔다고 했습니다. 다음 메시지는 {gap} 뒤였습니다.'] },
      focus: { titles: ['폰 끈다더니 복귀 확인서', '집중 모드 {gap} 만에 해제 통지', '공부하러 간 사람 귀환 보고서'], copy: ['집중하겠다고 떠난 지 {gap} 만에 돌아왔습니다.', '폰을 끈다는 공지의 유효기간은 {gap}이었습니다.'] },
      money: { titles: ['절약 공약 파기 판결문', '무지출 선언 무효 확인서', '통장 지킴이 사임 통지서'], copy: ['절약을 선언하고 {gap} 뒤 결제 소식을 전했습니다.', '무지출 기간 {gap}. 통장이 이 문서를 요청했습니다.'] }
    },
    cite: ['{Q1}라고 했습니다. {gap} 뒤 {Q2}.', '공약: {Q1}\n{gap} 뒤: {Q2}']
  });
  family('complaint', {
    variants: COMPLAINTS.map(c => c[0]), type: '질병', issuer: '채팅질병관리청', name: '상습 증상 진단서', kind: 'complaint', score: .76,
    crit: '같은 증상을 서로 다른 3일 이상, 5번 이상 신고한 기록', label: ['증상 경과', { setup: '첫 신고', payoff: '최근 신고' }],
    byVariant: {
      hungry: { titles: ['만성 배고픔 진단서', '배고파 연간 보고서', '공복 경보 상습 발령 진단서'], copy: ['배고프다는 신고가 {n}건 접수됐습니다. {first}에 시작해 {last}까지 이어졌습니다.'] },
      sleepy: { titles: ['만성 졸음 진단서', '졸려 연간 보고서'], copy: ['졸리다는 보고가 {days}일에 걸쳐 {n}번 들어왔습니다. 아직 완치되지 않았습니다.'] },
      tired: { titles: ['만성 피로 진단서', '힘들다 연간 보고서'], copy: ['피곤하다는 진술이 {n}번 확인됐습니다. 첫 진술은 {first}입니다.'] },
      gohome: { titles: ['집 가고 싶다 증후군 진단서', '귀가 욕구 상습 신고 확인서'], copy: ['집에 가고 싶다는 말이 {days}일에 걸쳐 {n}번 나왔습니다.'] },
      hatework: { titles: ['출근 거부 증후군 진단서', '가기 싫다 연간 보고서'], copy: ['가기 싫다는 신고가 {n}건 접수됐습니다. 그래도 매번 간 것으로 보입니다.'] },
      broke: { titles: ['만성 텅장 진단서', '돈 없다 연간 보고서'], copy: ['돈이 없다는 신고가 {n}번 들어왔습니다. 첫 신고는 {first}입니다.'] },
      weather: { titles: ['날씨 불만 상습 신고 진단서', '춥다 덥다 연간 보고서'], copy: ['날씨 민원이 {days}일에 걸쳐 {n}건 접수됐습니다. 기상청에 전달하겠습니다.'] },
      doomed: { titles: ['상습 망함 선언 진단서', '망했다 연간 보고서'], copy: ['망했다는 선언이 {n}번 나왔습니다. 그래도 이 방은 아직 있습니다.'] },
      bored: { titles: ['만성 심심 진단서', '심심해 연간 보고서'], copy: ['심심하다는 신고가 {n}건. 이 방이 그 해결책이었습니다.'] },
      gained: { titles: ['체중 보고 상습 진단서', '살쪘다 연간 보고서'], copy: ['살이 쪘다는 보고가 {n}번 들어왔습니다. 첫 보고 {first}, 최근 보고 {last}.'] }
    },
    cite: ['첫 신고 {first}: {Q1}\n최근 신고 {last}: {Q2}\n총 {n}건.', '{Q1}로 시작해 {Q2}까지, {days}일 동안 {n}번.']
  });
  family('joke', {
    variants: ['1', '2', '3'], type: '표창장', issuer: 'ㅋㅋ학회', name: '올해의 드립', kind: 'joke', score: .93,
    crit: '한 메시지 뒤 10분 안에 다른 참여자들이 웃음으로 답한 수와 이어진 ㅋ 개수로 매긴 순위', label: ['드립과 반응', { setup: '문제의 한마디', reaction: '웃음 반응' }],
    byVariant: {
      1: { titles: ['올해의 드립 대상', '이 방 최고 시청률 발언 표창', '단톡 웃음 1위 표창'] },
      2: { titles: ['드립 최우수상', '웃음 유발 우수 발언 표창'] },
      3: { titles: ['드립 장려상', '웃음 지분 인정 표창'] }
    },
    copy: ['이 한마디에 {n}명이 웃었습니다. 뒤따른 ㅋ는 {k}개입니다.', '{date}의 발언이 방 안 웃음 순위 {rank}위에 올랐습니다. 웃은 사람 {n}명.'],
    cite: ['{Q1}. 이 말에 {Q2}까지 나왔습니다.', '문제의 발언: {Q1}\n반응: {Q2}']
  });
  const SINGLES = {
    laugh_record: { type: '인증서', issuer: 'ㅋㅋ학회', name: '웃음 참기 실패 확인서', score: .82, crit: '다른 참여자의 메시지에 ㅋ 15개 이상으로 답한 기록 중 가장 긴 것',
      label: ['웃음 참기 실패 현장', { setup: '원인 제공', reaction: '웃음' }], titles: ['웃음 참기 실패 확인서', 'ㅋ {k}개 연속 발사 기록증', '단일 웃음 최장 기록 인증서'],
      copy: ['한 메시지에 ㅋ {k}개. 원인 제공자는 따로 있습니다.', '{date}, 참지 못한 웃음이 ㅋ {k}개로 기록됐습니다.'], cite: ['{P1} 한마디에 ㅋ {k}개를 쏟아냄.', '{P1}라는 말에 웃음 참기 실패, ㅋ {k}개.'] },
    silence: { type: '인증서', issuer: '관계기상청', name: '분위기 정리 담당 확인서', score: .83, crit: '대화가 활발하던 중 이 메시지 뒤로 3시간 이상 아무도 말하지 않은 기록 중 가장 긴 것',
      label: ['활발하던 방이 멈춘 순간', { setup: '직전 대화', payoff: '마지막 한마디' }], titles: ['분위기 정리 담당 확인서', '대화 종결자 임명장', '정적 {gap} 유발 확인서'],
      copy: ['직전 10분 동안 {n}개가 오가던 방이 이 메시지 뒤로 {gap} 동안 조용했습니다.', '이분의 한마디 뒤 방은 {gap} 동안 휴업했습니다.'], cite: ['{Q2}. 그 뒤로 {gap} 동안 아무도 말이 없었습니다.', '활발하던 대화 끝에 {Q2}. 다음 메시지까지 {gap}.'] },
    reviver: { type: '표창장', issuer: '단톡방 인사처', name: '심폐소생 표창', score: .82, crit: '3일 이상 멈춘 방에 다시 말을 건 기록 중 가장 오래 멈췄던 것',
      label: ['멈춘 방이 다시 뛴 순간', { setup: '재개 메시지', payoff: '첫 응답' }], titles: ['단톡방 심폐소생 표창', '{d}일 정적 해제 표창', '잠든 방 기상 담당 임명장'],
      copy: ['{d}일 동안 멈춘 방을 다시 깨웠습니다. 첫 응답은 {gap} 뒤 도착했습니다.', '방 맥박이 {d}일 동안 없었습니다. 이분이 다시 뛰게 했습니다.'], cite: ['{d}일의 정적을 깬 말: {Q1}\n첫 응답: {Q2}', '{Q1}. {d}일 만의 첫 마디였습니다.'] },
    plea: { type: '인증서', issuer: '읽씹피해자연대', name: '답변 대기 민원 접수증', score: .86, crit: '질문 뒤 10분 이상 답이 없자 같은 사람이 답을 재촉한 기록',
      label: ['질문과 재촉', { setup: '질문', payoff: '재촉' }], titles: ['답변 대기 민원 접수증', '질문 방치 피해 확인서', '대답 좀 해 인증서'],
      copy: ['질문을 올리고 {gap} 기다리다 재촉에 나섰습니다. 민원이 접수됐습니다.', '{gap} 동안 답이 없던 질문에 대한 공식 민원입니다.'], cite: ['{Q1}. {gap} 뒤 {Q2}.', '질문: {Q1}\n{gap} 뒤: {Q2}'] },
    long_short: { type: '인증서', issuer: '국립채팅언어원', name: '장문 대비 단답 확인서', score: .84, crit: '직접 쓴 120자 이상 메시지에 바로 다음 참여자가 10분 안에 ㅇㅇ · ㅋ 같은 한두 글자로 답한 기록',
      label: ['장문과 단답', { setup: '장문', reply: '단답' }], titles: ['장문 대비 단답 확인서', '{n}자 원고 {k}자 심사평 인증서', '요약의 신 임명장'],
      copy: ['{n}자짜리 메시지에 {k}자로 답했습니다. 압축률 {pct}%.', '긴 글을 {k}자로 정리했습니다. 심사는 빨랐습니다.'], cite: ['{n}자: {Q1}\n답: {Q2}', '{Q1}… 에 대한 답은 {Q2}.'] },
    typo: { type: '인증서', issuer: '국립채팅언어원', name: '오타 정정 공고', score: .74, crit: '메시지 뒤 2분 안에 같은 사람이 * 표시로 고친 기록',
      label: ['오타와 정정', { setup: '원문', payoff: '정정' }], titles: ['오타 정정 공고', '셀프 교정 인증서', '정정 보도 확인서'],
      copy: ['{gap} 만에 정정 보도를 냈습니다. 신속한 대응에 감사드립니다.'], cite: ['원문: {Q1}\n정정: {Q2}', '{Q1}를 {Q2}로 바로잡았습니다.'] },
    radio: { type: '칭호', issuer: '대화문화진흥원', name: '1인 라디오 방송 허가증', score: .8, crit: '다른 사람 없이 혼자 12개 이상 연달아 보낸 뒤 20분 넘게 답이 없던 기록',
      label: ['1인 방송 편성표', { setup: '방송 시작', payoff: '방송 종료' }], titles: ['1인 라디오 방송 허가증', '혼자 {n}연타 생방송 인증서', '독백 {gap} 편성 확인서'],
      copy: ['혼자 {n}개를 연달아 보냈고, 청취자 반응은 없었습니다. 방송 시간 {gap}.', '{n}개짜리 독백 방송이 {date}에 송출됐습니다.'], cite: ['오프닝: {Q1}\n클로징: {Q2}\n그 사이 {n}개.', '{Q1}로 시작한 방송은 {Q2}로 끝났습니다.'] },
    night_essay: { type: '인증서', issuer: '새벽대화보존회', name: '새벽 감성 원고 접수증', score: .78, crit: '새벽 1~5시에 보낸 80자 이상 메시지 중 가장 긴 것',
      label: ['새벽 원고', { setup: '새벽 원고' }], titles: ['새벽 감성 원고 접수증', '{clock} 원고 {n}자 접수 확인서', '새벽 문학상 응모 확인서'],
      copy: ['{clock}에 {n}자 원고가 접수됐습니다. 아침에 다시 읽었는지는 확인되지 않았습니다.'], cite: ['{clock}에 도착한 {n}자: {Q1}'] },
    first_word: { type: '인증서', issuer: '디지털기록관리청', name: '이 방 첫 마디 기록', score: .72, crit: '내보낸 대화에서 가장 먼저 기록된 메시지',
      label: ['기록의 시작', { setup: '첫 마디' }], titles: ['이 방 첫 마디 기록', '기록 1호 발언 인증서', '개국 선언문 보존 확인서'],
      copy: ['이 방의 기록은 {date} {clock}, 이분의 한마디로 시작됐습니다.'], cite: ['기록 1호: {Q1}'] },
    echo: { type: '인증서', issuer: '국립채팅언어원', name: '복사 붙여넣기 성대모사 확인서', score: .8, crit: '다른 참여자의 메시지를 2분 안에 똑같이 따라 보낸 기록',
      label: ['원본과 복제', { setup: '원본', reply: '따라 하기' }], titles: ['복사 붙여넣기 성대모사 확인서', '앵무새 인증서', '같은 말 2중창 기록'],
      copy: ['남의 말을 {gap} 만에 글자 하나 안 틀리고 따라 했습니다.'], cite: ['원본: {Q1}\n복제: {Q2}'] },
    menu: { type: '인증서', issuer: '대화취향조사원', name: '메뉴 선정 위원회 회의록', score: .86, crit: '메뉴 질문 뒤 1시간 안에 서로 다른 음식 3가지 이상이 나온 기록',
      label: ['메뉴 회의', { setup: '안건 상정', reply: '후보 접수', payoff: '마지막 후보' }], titles: ['메뉴 선정 위원회 회의록', '점심 안건 {n}개 후보 심의록', '뭐 먹지 회의 소집 확인서'],
      copy: ['메뉴 안건을 올리자 {gap} 동안 후보 {n}개가 접수됐습니다. 의견 낸 사람 {k}명.', '뭐 먹을지 묻는 질문 하나로 {n}개 메뉴가 경합했습니다.'], cite: ['안건: {Q1}\n후보: {Q2}\n마지막 후보: {Q3}', '{Q1}에서 시작한 회의, 후보 {n}개.'] },
    snow: { type: '인증서', issuer: '관계기상청', name: '첫눈 속보 확인서', score: .8, crit: '겨울철 처음으로 눈 소식을 전한 메시지',
      label: ['첫눈 속보', { setup: '속보' }], titles: ['첫눈 속보 확인서', '단톡 기상특보 1호 발령자 인증서', '첫눈 제보 1등 확인서'],
      copy: ['{date} {clock}, 이 방에 첫눈 속보가 들어왔습니다. 기상청보다 빨랐을 수도 있습니다.'], cite: ['{date} 속보: {Q1}'] },
    birthday: { type: '표창장', issuer: '다정표창협회', name: '생일 축하 1등 도착 표창', score: .82, crit: '여러 사람이 생일을 축하한 날 가장 먼저 축하한 메시지',
      label: ['축하 행렬', { setup: '첫 축하', payoff: '다음 축하' }], titles: ['생일 축하 1등 도착 표창', '축하 선발대 임명장', '생일 알람보다 빠른 사람 인증서'],
      copy: ['{date} 생일 축하 행렬의 맨 앞에 섰습니다. 두 번째 축하는 {gap} 뒤에 도착했습니다.', '{n}명이 축하한 날, 첫 번째 주자였습니다.'], cite: ['1등: {Q1}\n2등: {Q2} ({gap} 뒤)'] },
    empty_promise: { type: '고발서', issuer: '말빚청산사무소', name: '다음에 밥 한번 미이행 내역서', score: .82, crit: '다음에 보자는 약속을 서로 다른 날 2번 이상 한 기록',
      label: ['다음에 한번 연혁', { setup: '첫 약속', payoff: '최근 약속' }], titles: ['다음에 밥 한번 미이행 내역서', '언젠가 약속 {n}건 체납 고발장', '조만간 보자 연간 보고서'],
      copy: ['다음에 보자는 약속이 {n}건 쌓였습니다. 첫 약속은 {first}입니다.', '조만간이 {d}일째 이어지고 있습니다.'], cite: ['{first}: {Q1}\n{last}: {Q2}\n총 {n}건.'] },
    last_time: { type: '고발서', issuer: '대화징계위원회', name: '마지막의 마지막 확인서', score: .85, crit: '마지막이라고 한 뒤 3시간 안에 같은 사람이 한 번 더를 말한 기록',
      label: ['마지막 연장전', { setup: '마지막 선언', payoff: '연장 선언' }], titles: ['마지막의 마지막 확인서', '진짜 마지막 번복 고발장', '마지막 판 연장 허가증'],
      copy: ['마지막이라고 하고 {gap} 뒤 한 번 더를 외쳤습니다.'], cite: ['{Q1}. {gap} 뒤 {Q2}.'] },
    debt: { type: '고발서', issuer: '말빚청산사무소', name: '채권 추심 통지서', score: .86, crit: '내겠다·갚겠다는 말 뒤 30일 안에 다른 참여자가 그 약속을 다시 꺼낸 기록',
      label: ['약속과 추심', { setup: '약속', payoff: '추심' }], titles: ['채권 추심 통지서', '쏜다며 확인서', '말빚 {d}일 연체 고지서'],
      copy: ['약속하고 {gap} 뒤 추심이 들어왔습니다. 연체료는 정이 받습니다.', '말로 진 빚이 {gap} 동안 남아 있었습니다.'], cite: ['약속: {Q1}\n{gap} 뒤 추심: {Q2}'] },
    qmark: { type: '인증서', issuer: '국립채팅언어원', name: '해석 불가 판정서', score: .8, crit: '8자 이상 메시지에 다른 참여자가 물음표만으로 답한 기록',
      label: ['발언과 물음표', { setup: '발언', reply: '물음표' }], titles: ['해석 불가 판정서', '물음표 하나 답변 확인서', '번역기 필요 인증서'],
      copy: ['{n}자를 보냈는데 돌아온 답은 물음표 {k}개였습니다.'], cite: ['발언: {Q1}\n답: {Q2}'] },
    same_question: { type: '인증서', issuer: '디지털기록관리청', name: '같은 질문 재접수 확인서', score: .87, crit: '같은 사람이 2일 이상 간격으로 같은 질문을 다시 한 기록',
      label: ['같은 질문, 다른 날', { setup: '첫 질문', payoff: '다시 질문' }], titles: ['같은 질문 재접수 확인서', '질문 재방송 인증서', '{d}일 전에도 물어본 사람 확인서'],
      copy: ['{first}에 했던 질문을 {last}에 똑같이 다시 했습니다. 간격 {d}일.'], cite: ['{first}: {Q1}\n{last}: {Q2}'] },
    said_before: { type: '인증서', issuer: '디지털기록관리청', name: '기억력 감사 결과 통지서', score: .88, crit: '질문 뒤 다른 참여자가 이미 말했다고 답한 기록',
      label: ['질문과 지적', { setup: '질문', payoff: '이미 말했다는 답' }], titles: ['기억력 감사 결과 통지서', '스크롤 의무 위반 확인서', '이미 말한 걸 또 물은 사람 인증서'],
      copy: ['질문 {gap} 만에 이미 말한 내용이라는 지적을 받았습니다. 스크롤 교육을 권고합니다.'], cite: ['질문: {Q1}\n답: {Q2}'] },
    on_my_way: { type: '고발서', issuer: '답장속도측정소', name: '거의 다 왔어 인증서', score: .87, crit: '곧 도착한다는 말 뒤 도착까지 20분 이상 걸린 기록',
      label: ['거의 다 왔다부터 도착까지', { setup: '거의 다 왔다', payoff: '도착' }], titles: ['거의 다 왔어 인증서', '5분만 {gap} 확인서', '도착 예정 시각 위반 고발장'],
      copy: ['거의 다 왔다고 한 뒤 {gap} 만에 도착했습니다.', '{n}번째 거의 다 왔어. 이번에는 {gap}이 걸렸습니다.'], cite: ['{Q1}. {gap} 뒤 {Q2}.'] },
    repeated_line: { type: '칭호', issuer: '국립칭호수여원', name: '말버릇 등록증', score: .84, crit: '같은 사람이 같은 문장을 서로 다른 3개월 이상, 5번 이상 보낸 기록',
      label: ['말버릇 연혁', { setup: '처음', payoff: '최근' }], titles: ['말버릇 공식 등록증', '{m}개월 연속 같은 말 인증서', '이 문장 저작권 인정서'],
      copy: ['같은 말을 {m}개월에 걸쳐 {n}번 했습니다. 첫 사용 {first}, 최근 사용 {last}.'], cite: ['{Q1}를 {n}번. 첫 사용 {first}, 최근 {last}.'] }
  };
  for (const [key, def] of Object.entries(SINGLES)) family(key, Object.assign({ kind: key }, def));
  const ENTRIES = CAT.map(({ id, family: fam }) => { const def = FAMILY[fam]; return [id, def.name, def.type, def.issuer, def.crit]; });
  const LABELS = {};
  for (const def of Object.values(FAMILY)) LABELS['bank:' + def.key] = def.label;

  /* ---------- 글 채우기 ---------- */
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (all, k) => v[k] != null ? String(v[k]) : all);
  function texts(fam, variant, vars, seed) {
    const def = FAMILY[fam], over = def.byVariant && def.byVariant[variant] || {};
    const titles = over.titles || def.titles, copy = over.copy || def.copy, cite = over.cite || def.cite;
    const h = fnv(seed);
    return { title: fill(titles[h % titles.length], vars), copy: fill(copy[(h >>> 8) % copy.length], vars), cite: fill(cite[(h >>> 16) % cite.length], vars) };
  }

  /* ---------- 찾기 ---------- */
  function find(chat, { deadline = Infinity, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) } = {}) {
    const msgs = chat.msgs, N = msgs.length, out = [], expired = () => now() >= deadline;
    const TX = new Array(N), TOP = new Array(N);
    for (let i = 0; i < N; i++) {
      if ((i & 2047) === 0 && expired()) return out;
      const m = msgs[i];
      if (m.type !== 'text' || !m.text) continue;
      const t = m.text.trim(); if (!t) continue;
      TX[i] = t;
      if (t.length <= 300) TOP[i] = topicOf(t);
    }
    const q = (i, role) => ({ role, who: chat.people[msgs[i].a] || '', text: excerpt(TX[i] || '', 140), at: stampOf(msgs[i]) });
    const between = (a, b) => timeOf(msgs[b]) - timeOf(msgs[a]);
    const people = new Set();
    function emit(fam, variant, target, score, rows, roles, stats, vars) {
      const def = FAMILY[fam], id = def.ids[variant != null ? variant : ''];
      if (!id || !Number.isInteger(target)) return;
      const ONE = typeof module !== 'undefined' && module.exports ? require('./one-liner') : root.OneLiner;
      const Q = {}; rows.forEach((r, k) => { if (TX[r]) { Q['Q' + (k + 1)] = inline(TX[r]); const p = ONE && ONE.clean ? ONE.clean(TX[r]) : null; if (p) Q['P' + (k + 1)] = p; } }); /* P1… = 「」 없이 문장에 넣을 원문 */
      if (fam === 'laugh_record' && !Q.P1) return; /* 웃게 만든 말이 없으면 내지 않음 (Hans: 무엇 때문에 웃었는지가 있어야 함) */
      const v = Object.assign({}, vars, Q), tx = texts(fam, variant, v, id + '|' + target + '|' + rows[0]);
      const quotes = rows.map((r, k) => TX[r] ? q(r, roles[k]) : null).filter(Boolean);
      out.push({ id, family: fam, kind: def.kind, sceneType: 'bank:' + fam, steps: [...new Set(roles)], target, score: Math.min(.995, score), rows: [...new Set(rows)], quotes, stats,
        title: tx.title, copy: tx.copy, cite: tx.cite, category: def.name, sequence: rows[0] });
      people.add(target);
    }
    const sceneStats = (a, b, extra) => { const s = [['대화 날짜', [...new Set([dayOf(msgs[a]), dayOf(msgs[b])])].map(dateLabel).join(' · ')], ['장면 경과', span(between(a, b))]]; return extra ? s.concat(extra) : s; };

    /* 1) 계획: 제안 · 취소 · 재상정 · 숙원 · 달성 · 무응답 */
    const proposals = [];
    for (let i = 0; i < N; i++) if (TOP[i] && RX.propose.test(TX[i])) proposals.push(i);
    const pIndex = new Set(proposals);
    for (const p of proposals) {
      if (expired()) return out;
      const m = msgs[p], T = TOP[p], start = timeOf(m);
      // 취소: 48시간 · 80개 안, 그 사이 다른 제안이 없을 때
      for (let j = p + 1; j < N && j < p + 80; j++) {
        if (timeOf(msgs[j]) - start > 2880) break;
        if (pIndex.has(j) && TOP[j] && TOP[j].key !== T.key) break;
        if (TX[j] && RX.cancel.test(TX[j])) {
          const self = msgs[j].a === m.a, gap = span(between(p, j));
          const vars = { T: T.label, crew: CREW[T.group], gap };
          emit(self ? 'plan_retract' : 'plan_cancel', T.group, msgs[j].a, (self ? .84 : .85) + Math.max(0, .04 - between(p, j) / 36000), [p, j], ['setup', 'payoff'],
            sceneStats(p, j, [['장면 참여 인원', (self ? 1 : 2) + '명']]), vars);
          break;
        }
      }
      // 무응답: 다음 다른 사람 메시지까지 30분 이상
      let k = p + 1; while (k < N && msgs[k].a === m.a && timeOf(msgs[k]) - start < 30) k++;
      if (k < N && msgs[k].a !== m.a && timeOf(msgs[k]) - start >= 30 && timeOf(msgs[k]) - start <= 360 && hourOf(m) >= 9 && hourOf(m) <= 22 && !RX.promise.test(TX[p])) {
        const gap = span(timeOf(msgs[k]) - start);
        emit('plan_ignored', T.group, m.a, .78 + Math.min(.06, (timeOf(msgs[k]) - start) / 6000), [p, k], ['setup', 'payoff'], [['대화 날짜', dateLabel(dayOf(m))], ['무응답 시간', gap]], { T: T.label, gap });
      }
    }
    const byTopic = new Map();
    for (const p of proposals) { const k = TOP[p].key; if (!byTopic.has(k)) byTopic.set(k, []); byTopic.get(k).push(p); }
    for (const [key, list] of byTopic) {
      const T = TOP[list[0]];
      // 재상정: 같은 사람, 14일 이상 간격
      const mine = new Map(); for (const p of list) { const a = msgs[p].a; if (!mine.has(a)) mine.set(a, []); mine.get(a).push(p); }
      for (const [a, ps] of mine) {
        let best = null;
        for (let x = 1; x < ps.length; x++) { const d = dayOf(msgs[ps[x]]) - dayOf(msgs[ps[x - 1]]); if (d >= 14 && (!best || d > best.d)) best = { a: ps[x - 1], b: ps[x], d, n: x + 1 }; }
        if (best) emit('plan_again', T.group, a, .86 + Math.min(.08, best.d / 1500), [best.a, best.b], ['setup', 'payoff'],
          [['첫 제안', dateLabel(dayOf(msgs[best.a]))], ['다시 제안', dateLabel(dayOf(msgs[best.b]))], ['간격', best.d + '일'], ['같은 제안', ps.length + '회']],
          { T: T.label, first: dateLabel(dayOf(msgs[best.a])), last: dateLabel(dayOf(msgs[best.b])), d: best.d, n: best.n });
      }
      // 숙원: 서로 다른 3일 이상
      const days = new Set(list.map(p => dayOf(msgs[p])));
      if (days.size >= 3) {
        const count = new Map(); list.forEach(p => count.set(msgs[p].a, (count.get(msgs[p].a) || 0) + 1));
        const lead = [...count].sort((x, y) => y[1] - x[1])[0][0], first = list[0], last = list[list.length - 1];
        emit('plan_wish', T.group, lead, .8 + Math.min(.1, list.length / 100), [first, last], ['setup', 'payoff'],
          [['제안 횟수', list.length + '회'], ['제안한 날', days.size + '일'], ['제안한 사람', count.size + '명'], ['첫 제안', dateLabel(dayOf(msgs[first]))], ['최근 제안', dateLabel(dayOf(msgs[last]))]],
          { T: T.label, n: list.length, days: days.size, first: dateLabel(dayOf(msgs[first])), last: dateLabel(dayOf(msgs[last])) });
      }
      // 달성: 2일 이상 제안 + 3일 이상 지난 뒤 같은 화제의 달성 말
      if (days.size >= 2) {
        const first = list[0], from = list.find(p => dayOf(msgs[p]) !== dayOf(msgs[first])) ?? list[1];
        for (let j = from + 1; j < N; j++) {
          if ((j & 4095) === 0 && expired()) return out;
          if (!TOP[j] || TOP[j].key !== key || pIndex.has(j) || !RX.done.test(TX[j])) continue;
          const d = dayOf(msgs[j]) - dayOf(msgs[first]); if (d < 3) continue;
          const n = list.filter(p => p < j).length;
          emit('plan_done', T.group, msgs[j].a, .88 + Math.min(.08, d / 1500), [first, j], ['setup', 'payoff'],
            [['첫 제안', dateLabel(dayOf(msgs[first]))], ['달성', dateLabel(dayOf(msgs[j]))], ['걸린 기간', d + '일'], ['그 사이 제안', n + '회']],
            { T: T.label, first: dateLabel(dayOf(msgs[first])), d, n });
          break;
        }
      }
    }

    /* 2) 공약 파기 */
    for (const R of RESOLVE) {
      if (expired()) return out;
      const done = new Set();
      for (let i = 0; i < N; i++) {
        if (!TX[i] || !R.say.test(TX[i])) continue;
        const a = msgs[i].a, key = a + '|' + dayOf(msgs[i]); if (done.has(key)) continue;
        if (R.night && !(hourOf(msgs[i]) >= 21 || hourOf(msgs[i]) <= 4)) continue;
        const t0 = timeOf(msgs[i]);
        for (let j = i + 1; j < N; j++) {
          const dt = timeOf(msgs[j]) - t0; if (dt > R.max) break;
          if (msgs[j].a !== a || !TX[j]) continue;
          if (R.say.test(TX[j])) { if (R.kind === 'sleep') break; continue; }
          if (dt < R.min) { if (R.kind === 'sleep' || R.kind === 'focus') break; continue; }
          if (!R.breach(TX[j])) continue;
          let after = 0; for (let k = j; k < N && timeOf(msgs[k]) - timeOf(msgs[j]) < 120; k++) if (msgs[k].a === a) after++;
          done.add(key);
          emit('resolution', R.kind, a, .84 + Math.min(.1, after / 300) + (R.kind === 'sleep' ? Math.min(.04, after / 500) : 0), [i, j], ['setup', 'payoff'],
            sceneStats(i, j, [['복귀 후 메시지', after + '개']]), { gap: span(dt), n: after, clock: clockOf(msgs[i]) });
          break;
        }
      }
    }

    /* 3) 상습 증상 */
    for (const [kind, rx] of COMPLAINTS) {
      if (expired()) return out;
      const per = new Map();
      for (let i = 0; i < N; i++) if (TX[i] && TX[i].length <= 80 && rx.test(TX[i])) { const a = msgs[i].a; if (!per.has(a)) per.set(a, []); per.get(a).push(i); }
      for (const [a, list] of per) {
        const days = new Set(list.map(i => dayOf(msgs[i])));
        if (list.length < 5 || days.size < 3) continue;
        const f = list[0], l = list[list.length - 1];
        emit('complaint', kind, a, .74 + Math.min(.12, list.length / 250), [f, l], ['setup', 'payoff'],
          [['신고 횟수', list.length + '회'], ['신고한 날', days.size + '일'], ['첫 신고', dateLabel(dayOf(msgs[f]))], ['최근 신고', dateLabel(dayOf(msgs[l]))]],
          { n: list.length, days: days.size, first: dateLabel(dayOf(msgs[f])), last: dateLabel(dayOf(msgs[l])) });
      }
    }

    /* 4) 웃음: 드립 순위 · 웃음 참기 실패 */
    const jokes = [];
    let record = null;
    for (let i = 0; i < N; i++) {
      if ((i & 4095) === 0 && expired()) return out;
      const t = TX[i]; if (!t || RX.laughOnly.test(t) || t.replace(/[ㅋㅎ\s]/g, '').length < 4) continue;
      const a = msgs[i].a, t0 = timeOf(msgs[i]), laughers = new Set(); let k = 0, top = -1, topK = 0;
      for (let j = i + 1; j < N && j <= i + 8; j++) {
        if (timeOf(msgs[j]) - t0 > 10) break;
        if (msgs[j].a === a || !TX[j]) continue;
        if (RX.laugh.test(TX[j])) { laughers.add(msgs[j].a); const kk = (TX[j].match(/ㅋ/g) || []).length; k += kk; if (kk >= topK) { topK = kk; top = j; } }
      }
      if (laughers.size && top >= 0) jokes.push({ i, a, n: laughers.size, k, top, s: laughers.size * 10 + Math.min(k, 60) / 3 });
      if (top >= 0 && topK >= 15 && (!record || topK > record.k)) record = { i, j: top, k: topK };
    }
    jokes.sort((x, y) => y.s - x.s || x.i - y.i);
    const jokeBy = new Set(); let rank = 0;
    for (const J of jokes) {
      if (rank >= 3) break; if (jokeBy.has(J.a) || J.n < 1 || J.k < 6) continue;
      jokeBy.add(J.a); rank++;
      emit('joke', String(rank), J.a, .95 - rank * .025, [J.i, J.top], ['setup', 'reaction'],
        [['웃은 사람', J.n + '명'], ['이어진 ㅋ', J.k + '개'], ['대화 날짜', dateLabel(dayOf(msgs[J.i]))], ['웃음 순위', rank + '위']],
        { n: J.n, k: J.k, date: dateLabel(dayOf(msgs[J.i])), rank });
    }
    if (record) emit('laugh_record', '', msgs[record.j].a, .8 + Math.min(.1, record.k / 600), [record.i, record.j], ['setup', 'reaction'],
      [['한 메시지의 ㅋ', record.k + '개'], ['대화 날짜', dateLabel(dayOf(msgs[record.j]))]], { k: record.k, date: dateLabel(dayOf(msgs[record.j])) });

    /* 5) 흐름: 분위기 정리 · 심폐소생 · 1인 방송 */
    let silent = null, revive = null;
    for (let i = 1; i < N - 1; i++) {
      const gap = timeOf(msgs[i + 1]) - timeOf(msgs[i]);
      if (gap >= 4320 && TX[i + 1] && (!revive || gap > revive.gap)) revive = { i: i + 1, gap };
      if (gap < 180 || gap > 480 || !TX[i] || i < 6 || Array.from(TX[i].replace(/\s/g, '')).length < 6 || RX.laughOnly.test(TX[i])) continue;
      const h = hourOf(msgs[i]); if (h < 10 || h > 17 || RESOLVE[3].say.test(TX[i])) continue;
      let busy = 0; for (let k = i - 1; k >= 0 && timeOf(msgs[i]) - timeOf(msgs[k]) <= 10; k--) busy++;
      const authors = new Set(); for (let k = Math.max(0, i - busy); k <= i; k++) authors.add(msgs[k].a);
      if (busy >= 6 && authors.size >= 2 && (!silent || gap > silent.gap)) silent = { i, gap, busy };
    }
    if (silent) { let prev = silent.i - 1; while (prev > 0 && (msgs[prev].a === msgs[silent.i].a || !TX[prev])) prev--;
      emit('silence', '', msgs[silent.i].a, .81 + Math.min(.08, silent.gap / 9000), [prev, silent.i], ['setup', 'payoff'],
        [['대화 날짜', dateLabel(dayOf(msgs[silent.i]))], ['이후 정적', span(silent.gap)], ['직전 10분 메시지', silent.busy + '개']], { gap: span(silent.gap), n: silent.busy }); }
    if (revive) { let r = revive.i + 1; while (r < N && (msgs[r].a === msgs[revive.i].a || !TX[r])) r++;
      const d = Math.round(revive.gap / 1440), rows = r < N ? [revive.i, r] : [revive.i];
      emit('reviver', '', msgs[revive.i].a, .8 + Math.min(.1, d / 300), rows, ['setup', 'payoff'],
        [['멈춰 있던 기간', d + '일'], ['다시 뛴 날', dateLabel(dayOf(msgs[revive.i]))]].concat(r < N ? [['첫 응답까지', span(between(revive.i, r))]] : []),
        { d, gap: r < N ? span(between(revive.i, r)) : '한참' }); }
    let radio = null;
    for (let i = 0; i < N;) {
      let j = i; while (j + 1 < N && msgs[j + 1].a === msgs[i].a && timeOf(msgs[j + 1]) - timeOf(msgs[j]) <= 5) j++;
      const len = j - i + 1, quiet = j + 1 < N ? timeOf(msgs[j + 1]) - timeOf(msgs[j]) : 0;
      if (len >= 12 && quiet >= 20 && chat.people.length >= 2 && TX[i] && TX[j] && (!radio || len > radio.len)) radio = { i, j, len };
      i = j + 1;
    }
    if (radio) emit('radio', '', msgs[radio.i].a, .78 + Math.min(.1, radio.len / 300), [radio.i, radio.j], ['setup', 'payoff'],
      [['연속 메시지', radio.len + '개'], ['방송 시간', span(between(radio.i, radio.j))], ['대화 날짜', dateLabel(dayOf(msgs[radio.i]))]],
      { n: radio.len, gap: span(between(radio.i, radio.j)), date: dateLabel(dayOf(msgs[radio.i])) });

    /* 6) 짧은 장면 여러 가지 */
    const firstText = TX.findIndex(Boolean);
    if (firstText >= 0 && N >= 200) emit('first_word', '', msgs[firstText].a, .7, [firstText], ['setup'], [['기록 시작', dateLabel(dayOf(msgs[firstText]))]], { date: dateLabel(dayOf(msgs[firstText])), clock: clockOf(msgs[firstText]) });
    const essays = new Map(), promises = new Map(), seenQ = new Map(), lines = new Map(), omwCount = new Map();
    let snowDone = false, bdayDay = -1;
    for (let i = 0; i < N; i++) {
      if ((i & 4095) === 0 && expired()) return out;
      const t = TX[i]; if (!t) continue;
      const m = msgs[i], a = m.a, t0 = timeOf(m), h = hourOf(m), mo = monthOf(m);
      // 질문 → 재촉
      if (RX.plea.test(t)) {
        for (let k = i - 1; k >= 0 && t0 - timeOf(msgs[k]) <= 180; k--) {
          if (msgs[k].a !== a) break;
          if (TX[k] && RX.question.test(TX[k]) && t0 - timeOf(msgs[k]) >= 10) { emit('plea', '', a, .85 + Math.min(.08, (t0 - timeOf(msgs[k])) / 3000), [k, i], ['setup', 'payoff'], sceneStats(k, i), { gap: span(t0 - timeOf(msgs[k])) }); break; }
        }
      }
      // 이미 말했잖아
      if (RX.saidBefore.test(t)) {
        for (let k = i - 1; k >= 0 && k >= i - 6; k--) if (msgs[k].a !== a && TX[k] && RX.question.test(TX[k])) { emit('said_before', '', msgs[k].a, .87, [k, i], ['setup', 'payoff'], sceneStats(k, i), { gap: span(t0 - timeOf(msgs[k])) }); break; }
      }
      // 장문 → 단답: 직접 쓴 긴 말(붙여 넣은 가사 · 공지 · 링크 제외)에 바로 다음 사람이 무성의하게 답한 장면
      if (Array.from(t).length >= 120 && !/https?:\/\//i.test(t)) {
        const lines = t.split(/\n+/).filter(Boolean), pasted = lines.length >= 4 && Array.from(t).length / lines.length < 24;
        const k = i + 1;
        if (!pasted && k < N && msgs[k].a !== a && TX[k] && timeOf(msgs[k]) - t0 <= 10 && LOW.test(TX[k].replace(/\s/g, ''))) {
          const n = Array.from(t).length, short = Array.from(TX[k].replace(/\s/g, '')).length;
          emit('long_short', '', msgs[k].a, .83 + Math.min(.08, n / 4000), [i, k], ['setup', 'reply'], [['원문 길이', n + '자'], ['답장 길이', short + '자'], ['대화 날짜', dateLabel(dayOf(m))]], { n, k: short, pct: Math.max(1, Math.round(short / n * 1000) / 10) });
        }
      }
      // 오타 정정
      if (i > 0 && msgs[i - 1].a === a && TX[i - 1] && t0 - timeOf(msgs[i - 1]) <= 2 && RX.typo.test(t) && !RX.laughOnly.test(t)) emit('typo', '', a, .74, [i - 1, i], ['setup', 'payoff'], sceneStats(i - 1, i), { gap: span(t0 - timeOf(msgs[i - 1])) });
      // 따라 하기
      if (i > 0 && msgs[i - 1].a !== a && TX[i - 1] === t && t.length >= 3 && !RX.laughOnly.test(t) && !COMMON.has(t) && t0 - timeOf(msgs[i - 1]) <= 2) emit('echo', '', a, .8, [i - 1, i], ['setup', 'reply'], sceneStats(i - 1, i), { gap: span(t0 - timeOf(msgs[i - 1])) });
      // 물음표 하나
      if (/^\?{1,3}$/.test(t) && i > 0 && msgs[i - 1].a !== a && TX[i - 1] && Array.from(TX[i - 1]).length >= 8 && !RX.question.test(TX[i - 1])) emit('qmark', '', msgs[i - 1].a, .79, [i - 1, i], ['setup', 'reply'], sceneStats(i - 1, i), { n: Array.from(TX[i - 1]).length, k: t.length });
      // 메뉴 회의
      if (RX.menuAsk.test(t)) {
        const foods = new Set(), who = new Set(); let lastRow = -1, cand = -1;
        for (let k = i + 1; k < N && k <= i + 40 && timeOf(msgs[k]) - t0 <= 60; k++) { const T = TOP[k]; if (T && T.group === 'food' && !foods.has(T.key)) { foods.add(T.key); who.add(msgs[k].a); if (cand < 0) cand = k; lastRow = k; } }
        if (foods.size >= 3) emit('menu', '', a, .84 + Math.min(.08, foods.size / 60), [i, cand, lastRow], ['setup', 'reply', 'payoff'], sceneStats(i, lastRow, [['나온 메뉴', foods.size + '개'], ['의견 낸 사람', who.size + '명']]), { n: foods.size, k: who.size, gap: span(between(i, lastRow)) });
      }
      // 첫눈
      if (!snowDone && RX.snow.test(t) && (mo >= 10 || mo <= 2)) { snowDone = true; emit('snow', '', a, .8, [i], ['setup'], [['속보 날짜', dateLabel(dayOf(m))], ['속보 시각', clockOf(m)]], { date: dateLabel(dayOf(m)), clock: clockOf(m) }); }
      // 생일 축하 1등
      if (RX.bday.test(t) && dayOf(m) !== bdayDay) {
        const others = []; for (let k = i + 1; k < N && timeOf(msgs[k]) - t0 <= 720; k++) if (msgs[k].a !== a && TX[k] && RX.bday.test(TX[k])) others.push(k);
        if (others.length) { bdayDay = dayOf(m); const who = new Set(others.map(k => msgs[k].a)); emit('birthday', '', a, .82, [i, others[0]], ['setup', 'payoff'], sceneStats(i, others[0], [['축하한 사람', (who.size + 1) + '명']]), { date: dateLabel(dayOf(m)), gap: span(between(i, others[0])), n: who.size + 1 }); }
      }
      // 마지막의 마지막
      if (RX.lastTime.test(t)) for (let k = i + 1; k < N && timeOf(msgs[k]) - t0 <= 180; k++) if (msgs[k].a === a && TX[k] && RX.oneMore.test(TX[k]) && timeOf(msgs[k]) - t0 >= 3) { emit('last_time', '', a, .85, [i, k], ['setup', 'payoff'], sceneStats(i, k), { gap: span(between(i, k)) }); break; }
      // 말빚 추심
      { const O = OWE.find(o => o.say.test(t));
        if (O) for (let k = i + 1; k < N && timeOf(msgs[k]) - t0 <= 43200; k++) if (msgs[k].a !== a && TX[k] && O.chase.test(TX[k]) && timeOf(msgs[k]) - t0 >= 60) { emit('debt', '', a, .85 + Math.min(.08, (timeOf(msgs[k]) - t0) / 300000), [i, k], ['setup', 'payoff'], sceneStats(i, k), { gap: span(between(i, k)), d: dayOf(msgs[k]) - dayOf(m) }); break; } }
      // 거의 다 왔어
      if (RX.omw.test(t)) {
        for (let k = i + 1; k < N && timeOf(msgs[k]) - t0 <= 240; k++) if (msgs[k].a === a && TX[k] && RX.arrive.test(TX[k]) && !RX.omw.test(TX[k])) {
          const dt = timeOf(msgs[k]) - t0; if (dt >= 20) { const c = (omwCount.get(a) || 0) + 1; omwCount.set(a, c); emit('on_my_way', '', a, .85 + Math.min(.1, dt / 1200), [i, k], ['setup', 'payoff'], sceneStats(i, k, [['이번이', c + '번째']]), { gap: span(dt), n: c }); } break; }
      }
      // 새벽 원고
      if (h >= 1 && h <= 4) { const n = Array.from(t).length; if (n >= 80 && (!essays.has(a) || n > essays.get(a).n)) essays.set(a, { i, n }); }
      // 다음에 밥 한번
      if (RX.promise.test(t)) { if (!promises.has(a)) promises.set(a, []); promises.get(a).push(i); }
      // 같은 질문
      if (RX.question.test(t) && t.length >= 6 && t.length <= 60) {
        const key = a + '|' + t.replace(/[\s?？!.~ㅋㅎ]/g, '');
        if (key.length > 6) { const prev = seenQ.get(key); if (prev != null && dayOf(m) - dayOf(msgs[prev]) >= 2) { const d = dayOf(m) - dayOf(msgs[prev]); emit('same_question', '', a, .86 + Math.min(.08, d / 1500), [prev, i], ['setup', 'payoff'], [['첫 질문', dateLabel(dayOf(msgs[prev]))], ['다시 질문', dateLabel(dayOf(m))], ['간격', d + '일']], { first: dateLabel(dayOf(msgs[prev])), last: dateLabel(dayOf(m)), d }); } seenQ.set(key, i); }
      }
      // 말버릇
      if (t.length <= 24 && (t.replace(/\s/g, '').length >= 6 || /\S\s+\S/.test(t) && t.length >= 5) && !RX.laughOnly.test(t) && !COMMON.has(t) && !COMMON.has(t.replace(/[\s?!.~ㅋㅎㅠ]+$/u, '')) && !/^[ㄱ-ㅎㅏ-ㅣ\s]+$/.test(t)) {
        const key = a + '|' + t; let L = lines.get(key); if (!L) { L = { list: [], months: new Set() }; lines.set(key, L); } L.list.push(i); L.months.add(mo);
      }
    }
    for (const [a, { i, n }] of essays) emit('night_essay', '', a, .76 + Math.min(.08, n / 3000), [i], ['setup'], [['보낸 시각', clockOf(msgs[i])], ['원고 길이', n + '자'], ['대화 날짜', dateLabel(dayOf(msgs[i]))]], { clock: clockOf(msgs[i]), n });
    for (const [a, list] of promises) { const days = new Set(list.map(i => dayOf(msgs[i]))); if (days.size < 2) continue; const f = list[0], l = list[list.length - 1], d = dayOf(msgs[l]) - dayOf(msgs[f]);
      emit('empty_promise', '', a, .8 + Math.min(.08, list.length / 60), [f, l], ['setup', 'payoff'], [['약속 횟수', list.length + '회'], ['첫 약속', dateLabel(dayOf(msgs[f]))], ['최근 약속', dateLabel(dayOf(msgs[l]))]], { n: list.length, first: dateLabel(dayOf(msgs[f])), last: dateLabel(dayOf(msgs[l])), d }); }
    for (const [key, L] of lines) { if (L.list.length < 5 || L.months.size < 3) continue; const a = Number(key.split('|')[0]), f = L.list[0], l = L.list[L.list.length - 1];
      emit('repeated_line', '', a, .8 + Math.min(.1, L.months.size / 60 + L.list.length / 400 + key.length / 300), [f, l], ['setup', 'payoff'], [['사용 횟수', L.list.length + '회'], ['사용한 달', L.months.size + '개월'], ['첫 사용', dateLabel(dayOf(msgs[f]))], ['최근 사용', dateLabel(dayOf(msgs[l]))]],
        { n: L.list.length, m: L.months.size, first: dateLabel(dayOf(msgs[f])), last: dateLabel(dayOf(msgs[l])) }); }
    return out;
  }

  /* 방 안 배정 상한: 같은 종류는 2장, 계획 묶음은 5장 */
  const CAPS = { family: 2, kind: { plan: 5, complaint: 2, resolution: 3 } };
  const count = () => {
    let titles = 0;
    for (const def of Object.values(FAMILY)) {
      const variants = Object.keys(def.ids);
      for (const v of variants) {
        const over = def.byVariant && def.byVariant[v] || {}, ts = over.titles || def.titles || [];
        const perTopic = def.kind === 'plan' ? TOPICS.filter(t => t.group === v).length : 1;
        titles += ts.length * perTopic;
      }
    }
    return { certificates: CAT.length, topics: TOPICS.length, titles };
  };
  const api = { entries: ENTRIES, labels: LABELS, find, topicOf, caps: CAPS, families: FAMILY, count };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SceneBank = api;
})(typeof self !== 'undefined' ? self : globalThis);
