/* Evidence-based public certificates. Message content stays in the local scan. */
(function(root){
  'use strict';
  const sceneAwards=typeof module!=='undefined'&&module.exports?require('./scene-awards'):root.SceneAwards;
  const sceneBank=typeof module!=='undefined'&&module.exports?require('./scene-bank'):root.SceneBank;
  /* 장면 사전의 그림 캡션(역할 이름)을 기존 장면과 같은 자리에서 쓰도록 합침 */
  if(sceneBank&&sceneAwards)Object.assign(sceneAwards.labels,sceneBank.labels);
  const entries=[
    ['C00','대화 참여 인증서','인증서','단톡방 인사처','기록된 메시지 1개 이상'],
    ['C01','두 글자 속기사상','인증서','국립채팅언어원','지정 초성 단독 메시지 10개 이상, 서로 다른 3일 이상에 발신'],
    ['C02','올해의 밈','인증서','ㅋㅋ학회','같은 짧은 표현이 방에서 5회·3일 이상 반복되고 2명 이상이 사용, 수상자는 2회 이상 발신'],
    ['C03','증거자료 과다제출상','인증서','디지털기록관리청','내보내기에서 확인된 사진 10장 이상'],
    ['C04','정산의 정산상','인증서','단톡금융감독원','카카오톡 정산 알림 양식과 금액 항목이 함께 있는 메시지 1건 이상'],
    ['C05','말이 씨가 됐습니다상','인증서','대화취향조사원','대화량 예고와 같은 사람이 8시간 안에 대화량을 다시 언급한 기록'],
    ['C06','잠깐 들렀습니다상','인증서','단톡방 인사처','수상자에 대한 명시적 초대·입장 기록 뒤 10분 안에 같은 사람의 퇴장 기록 확인'],
    ['C07','그 얘기가 왜 여기서 나와상','인증서','국립채팅언어원','취침·기상 시각을 함께 말한 뒤 5분·12메시지 안에 다른 참여자가 기술 용어로 반응'],
    ['C08','말은 그렇게 했지만상','인증서','대화취향조사원','퀴즈 제안에서 다른 참여자의 추측을 거쳐 제안자가 답을 공개하거나, 게임 제안과 시작 재확인 사이에 다른 안건이 등장'],
    ['C09','한 정거장 더 갑니다상','인증서','디지털기록관리청','정류장·역을 지나쳤다는 언급과 5분·14메시지 안에 같은 사람이 남긴 이동 결과'],
    ['C11','순간이동 출석상','인증서','단톡방 인사처','도착 기록 뒤 위치 확인과 서로를 찾았다는 기록'],
    ['C12','조식 안건 심의상','인증서','대화취향조사원','같은 날 조식을 선호한다는 말과 조식을 제외하자는 말'],
    ['C13','첫 과목은 밥상','인증서','대화취향조사원','시험 자료를 보낸 사람이 같은 날 식사 후 공부를 제안'],
    ['C14','약속 정정 공고상','인증서','대화취향조사원','시간을 정한 뒤 다른 참여자가 변경을 제안하고 최초 제안자가 수락'],
    ['C15','추천인 바로 교체상','인증서','ㅋㅋ학회','추천에 다른 참여자가 이의를 제기한 뒤 추천자가 동의하거나 원래 제안을 거둠'],
    ['C16','기념일 환불 창구상','인증서','단톡금융감독원','기념일을 언급한 사람이 같은 날 교환권·상품권의 만료·미사용·환불을 언급'],
    ['C17','단톡 사전 등재상','인증서','ㅋㅋ학회','같은 표현을 2명 이상이 서로 다른 3일 이상에 총 5회 이상 보냈고 수상자가 2회 이상 사용']
  ];
  if(sceneBank)entries.push(...sceneBank.entries);
  const catalog=Object.freeze(Object.fromEntries(entries.map(([id,name,type,issuers,crit])=>
    [id,Object.freeze({id,name,type,issuers,crit})])));
  const digits=new Intl.NumberFormat('ko-KR');
  const n=value=>digits.format(value);
  const dateLabel=day=>{const d=new Date(Date.UTC(2026,0,1+day));return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일';};
  const dayOf=minute=>Math.floor(minute/1440);
  const SHORT=/^(?:ㅋㅋ|ㅎㅎ|ㄱㄱ|ㅇㅇ|ㅇㅋ|ㅎㅇ|ㄹㅇ|ㄴㄴ|ㅇㅈ|ㅂㅂ)$/u;
  const WORD=/^[가-힣]{2,6}$/u;
  const COMMON=new Set(['그래','아니','안녕','진짜','뭐야','근데','그럼','일단','오케이','그니까','그냥','그치','아하','고마워','사랑해','잘자','좋아','알겠어','화이팅','미안','나도','맞아','왜요','어때','대박','헐','레전드','인정','엥','몰라','아닝','배고파','이거','그러게','뭔데','그래요','왔어','머야','뭐함','뭐해','어디야','밥먹어','굿나잇','맞지','아냐','엥','그러냐','근디']);
  const TAGS={
    noise:/시끄러|시끄럽|말.{0,17}많|대화량|알림.{0,12}(?:많|폭발)/u,
    forecast:/예상|예언|예측|왠지|것\s*같/u,
    observation:/많네|많다|시끄럽네|시끄러워|시끄럽다|예상대로/u,
    sleep:/\d{1,2}\s*시에?\s*(?:자|잤).{0,35}\d{1,2}\s*시에?\s*(?:일어나|일어났|깼)/u,
    analogy:/평행\s*이동|동형\s*사상|시차|리셋|수렴|좌표|공식|타임\s*슬립/u,
    guess:/뭐\s*먹게|뭐게|맞[혀춰]\s*봐|무슨\s*맛일까/u,
    answer:/정답|내가\s*사랑하는|사실은|사실\s/u,
    game:/(?:끝말잇기|스무\s*고개|초성퀴즈).{0,12}(?:하자|할래|하실|ㄱ)/u,
    detour:/그러기\s*전에|(?:전화번호|연락처|번호).{0,20}(?:주면|알려|줘)|일단\s*먼저/u,
    restart:/(?:시작|하자).{0,16}(?:아니|언제|안\s*해)|(?:언제|아직).{0,10}시작/u,
    transit:/(?:역|정거장|역앞|정류장).{0,10}(?:놓쳤|지나|못\s*내)|잘못\s*내림/u,
    consequence:/다음.{0,6}(?:정거장|정류장|역)|와\s*버림|돌아가|걸어가야/u,
    payment:/^정산 내용을 확인해주세요\.[\s\S]*?정산금액\s*:\s*[\d,]+\s*원/u
  };
  const OUTSIDE_NOISE=/공사장|공사\s*소리|층간\s*소음|스피커\s*음량|콘서트장|노래방|도로\s*소음/u;
  const LIMIT=5;
  const timeOf=m=>Number.isInteger(m.second)?m.t+m.second/60:m.t;
  const since=(end,start)=>Math.max(0,Math.round(end-start));
  const minutes=m=>m>=60?(Math.floor(m/60)+'시간'+(m%60?' '+m%60+'분':'')):m+'분';
  const elapsed=(end,start)=>since(end,start) ? minutes(since(end,start)) : '1분 미만';
  const formatDate=m=>dateLabel(dayOf(m));

  function quoteRows(chat,refs=[]){
    function excerpt(value){
      const text=Array.from(value.trim());
      return text.length>140?text.slice(0,140).join('')+'…':text.join('');
    }
    return refs.flatMap(ref=>{
      if(ref==null)return [];
      if(ref.kind==='text')return [ref.role?{role:ref.role,text:ref.text,at:ref.at}:{text:ref.text}];
      if(ref.kind==='enter'||ref.kind==='leave'){
        const time=new Date(((ref.second%86400+86400)%86400)*1000).toISOString().slice(11,19);
        return [{event:ref.kind,at:time}];
      }
      const m=chat.msgs[Number.isInteger(ref)?ref:ref.index];
      if(!m)return [];
      if(ref.kind==='payment'){
        const match=m.text.match(/^정산 내용을 확인해주세요\.|정산금액\s*:\s*[\d,]+\s*원/gmu);
        return match?[{text:excerpt(match.slice(0,2).join('\n'))}]:[];
      }
      if(m.type==='text')return m.text.trim()?[{text:excerpt(m.text)}]:[];
      return [{event:m.type==='photo'?'photo':'media',count:m.photoCount||undefined}];
    });
  }

  function hit(id,person,rank,stats,copy,sequence=0){
    const s=catalog[id];
    return {s:{...s,copy},it:{id,key:id,scope:person==='room'?'room':'person',kind:'story',unit:'',est:'내보내기 파일에서 확인한 기록'},
      target:person,v:rank,score:rank,pass:true,reason:'',stats,sequence};
  }
  function staticCandidates(chat,expired,bind){
    const best=new Map(),photos=chat.people.map(()=>0);
    const firstPhotos=[];
    for(let i=0;i<chat.msgs.length;i++){
      if((i&2047)===0&&expired())return best;
      const m=chat.msgs[i];
      if(m.type==='photo'){
        photos[m.a]+=m.photoCount??1;
        if(firstPhotos[m.a]==null&&m.photoCount!==0)firstPhotos[m.a]=i;
      }
    }
    photos.forEach((count,i)=>{
      if(count>=10)best.set('C03/'+i,bind(hit('C03',i,.63,[['확인된 사진',count]],
        '사진 '+n(count)+'장. 단톡방 사진첩 편집권을 드립니다.'),[firstPhotos[i]]));
    });
    return best;
  }
  function firstLater(posts,msgs,from,maxRows,maxMinutes,predicate=()=>true){
    const until=timeOf(msgs[from])+maxMinutes;
    let l=0,h=posts.length;
    while(l<h){const mid=(l+h)>>>1;if(posts[mid]<=from)l=mid+1;else h=mid;}
    for(let x=l;x<posts.length&&x<l+16;x++){
      const to=posts[x];
      if(to>from+maxRows||timeOf(msgs[to])>until)break;
      if(predicate(to))return to;
    }
    return -1;
  }
  function analyze(chat,{deadline=Infinity,now=()=>performance.now(),withQuotes=false}={}){
    const expired=()=>now()>=deadline;
    const evidence=withQuotes?new WeakMap():null,privateCopy=withQuotes?new WeakMap():null;
    const windows=new WeakMap();
    const bind=(candidate,refs,rows)=>{
      if(evidence)evidence.set(candidate,refs);
      windows.set(candidate,rows||refs.map(ref=>Number.isInteger(ref)?ref:ref?.index).filter(Number.isInteger));
      return candidate;
    };
    /* 숫자만 세는 '너는 이런 사람' 문서(사진 수 · 초성 수 · 정산 알림 수)는 발급하지 않음 */
    const staticHits=new Map();
    const output=(complete,hits)=>({complete,evals:[...hits.values()],windowFor:candidate=>windows.get(candidate)||[],...(evidence?{
      quoteFor:(candidate,rows)=>quoteRows(chat,candidate?evidence.get(candidate):rows),
      citationFor:candidate=>privateCopy.get(candidate),
    }:{})});
    const finishStatic=()=>output(false,staticHits);
    if(expired())return finishStatic();
    const msgs=chat.msgs;
    const hits=new Map(staticHits);
    function add(candidate,refs){
      const key=candidate.s.id+'/'+candidate.target,previous=hits.get(key);
      if(!previous||candidate.score>previous.score||(candidate.score===previous.score&&candidate.sequence<previous.sequence))hits.set(key,bind(candidate,refs));
    }
    const people=chat.people.map(()=>({short:0,days:new Set(),payments:0,firstPayment:null}));
    const lexical=new Map(),syllables=new Map();
    const posts=Object.fromEntries(Object.keys(TAGS).map(key=>[key,[]]));
    const names=new Set([...chat.people,chat.room.name].flatMap(name=>name.trim().split(/\s+/u)).filter(Boolean));
    for(let i=0;i<msgs.length;i++){
      if((i&1023)===0&&expired())return finishStatic();
      const m=msgs[i];
      if(m.type!=='text')continue;
      const txt=m.text.trim(),near=txt.slice(0,512),p=people[m.a],day=dayOf(m.t);
      if(SHORT.test(txt)){p.short++;p.days.add(day);p.shortIndex??=i;}
      for(const [key,regex] of Object.entries(TAGS)){
        if(!regex.test(near))continue;
        posts[key].push(i);
        if(key==='payment'){p.payments++;if(p.firstPayment==null){p.firstPayment=m.t;p.paymentIndex=i;}}
      }
      const term=txt.length<=13?txt.normalize('NFC').replace(/^[\s,.!?~…]+|[\s,.!?~…]+$/gu,''):'';
      if(WORD.test(term)&&!COMMON.has(term)&&!names.has(term)){
        let row=lexical.get(term);
        if(!row){row={count:0,days:new Set(),people:new Map(),first:new Map()};lexical.set(term,row);}
        row.count++;row.days.add(day);row.people.set(m.a,(row.people.get(m.a)||0)+1);
        if(!row.first.has(m.a))row.first.set(m.a,i);
      }
      for(let j=0;j<near.length;j++){
        const code=near.charCodeAt(j);
        if(code>=0xac00&&code<=0xd7a3)syllables.set(code,(syllables.get(code)||0)+1);
      }
    }
    const memes=new Map();
    let checked=0;
    for(const [word,r] of lexical){
      if((checked++&1023)===0&&expired())return finishStatic();
      if(r.count<5||r.days.size<3||r.people.size<2)continue;
      const rare=Math.min(...Array.from(word,c=>syllables.get(c.charCodeAt(0))||1));
      const rank=r.count**2/rare;
      for(const [person,uses] of r.people){
        if(uses<2)continue;
        const weight=rank*uses/r.count;
        if(weight>(memes.get(person)?.weight??0))memes.set(person,{...r,weight,word,uses});
      }
    }
    for(const [i,meme] of memes){
      const days=[...meme.days];
      const candidate=hit('C17',i,.82,[['같은 표현이 나온 횟수',meme.count],['사용한 사람',meme.people.size+'명'],['본인 사용',meme.uses],
          ['사용일',days.length+'일'],['첫 사용일',dateLabel(days[0])],['마지막 사용일',dateLabel(days[days.length-1])]],
          n(meme.people.size)+'명이 돌려 쓴 표현입니다. 이 정도면 단톡방 사전에 올려도 되겠습니다.');
      add(candidate,[meme.first.get(i)]);
      privateCopy?.set(candidate,'「'+meme.word+'」 '+n(meme.count)+'회 중 '+n(meme.uses)+'회가 이분 몫. 단톡방 사전이 나온다면 이 항목에는 이름을 올리겠습니다.');
    }
    function scenes(seeds,visit){
      for(let j=0;j<seeds.length;j++){
        if((j&255)===0&&expired())return false;
        visit(seeds[j]);
      }
      return true;
    }
    if(!scenes(posts.forecast,from=>{
      const m=msgs[from];
      if(!TAGS.noise.test(m.text)||OUTSIDE_NOISE.test(m.text))return;
      const to=firstLater(posts.observation,msgs,from,Infinity,480,j=>
        msgs[j].a===m.a&&timeOf(msgs[j])-timeOf(m)>=1&&TAGS.noise.test(msgs[j].text)&&!OUTSIDE_NOISE.test(msgs[j].text));
      if(to<0)return;
      const gap=since(timeOf(msgs[to]),timeOf(m));
      add(hit('C05',m.a,.96,[['예고 날짜',formatDate(m.t)],['후속 언급까지',minutes(gap)],['그 사이 메시지',to-from-1]],
        '예보 접수 후 '+n(to-from-1)+'건이 오갔습니다. 후속 관측까지 같은 사람이 담당했습니다.',from),[from,to]);
    }))return finishStatic();
    if(!scenes(posts.sleep,from=>{
      const m=msgs[from],to=firstLater(posts.analogy,msgs,from,12,5,j=>msgs[j].a!==m.a);
      if(to>=0)add(hit('C07',msgs[to].a,.97,[['관측 날짜',formatDate(m.t)],['반응까지',to-from+'번째 메시지'],['경과 시간',elapsed(timeOf(msgs[to]),timeOf(m))]],
        '취침·기상 보고에 기술 용어로 답했습니다. 생활 기록이 전공 과제가 됐습니다.',from),[from,to]);
    }))return finishStatic();
    if(!scenes(posts.guess,from=>{
      const m=msgs[from],to=firstLater(posts.answer,msgs,from,36,12,j=>msgs[j].a===m.a);
      if(to<0)return;
      const guess=msgs.slice(from+1,to).findIndex(reply=>reply.a!==m.a&&reply.type==='text'&&/\?|(?:인가|일까|지\??)$/u.test(reply.text.trim()));
      if(guess<0)return;
      add(hit('C08',m.a,.94,[['관측 날짜',formatDate(m.t)],['답 공개까지',minutes(since(timeOf(msgs[to]),timeOf(m)))],['그 사이 메시지',to-from-1]],
        '퀴즈를 출제하고 추측을 접수했습니다. 마침내 출제자가 정답을 공개했습니다.',from),[from,from+1+guess,to]);
    }))return finishStatic();
    if(!scenes(posts.game,from=>{
      const m=msgs[from],other=firstLater(posts.detour,msgs,from,36,12);
      const to=other<0?-1:firstLater(posts.restart,msgs,other,36,15);
      if(to>=0)add(hit('C08',m.a,.95,[['관측 날짜',formatDate(m.t)],['재확인까지',minutes(since(timeOf(msgs[to]),timeOf(m)))],['그 사이 메시지',to-from-1]],
        '게임을 제안했는데 도중에 다른 안건이 접수됐습니다. 시작 버튼은 다시 찾는 중이었습니다.',from),[from,other,to]);
    }))return finishStatic();
    if(!scenes(posts.transit,from=>{
      const m=msgs[from],to=firstLater(posts.consequence,msgs,from,14,5,j=>msgs[j].a===m.a);
      if(to>=0)add(hit('C09',m.a,.93,[['관측 날짜',formatDate(m.t)],['경과 보고까지',to-from+'번째 메시지'],['경과 시간',elapsed(timeOf(msgs[to]),timeOf(m))]],
        '지나친 역을 보고한 뒤 이동 경과까지 속보로 전했습니다.',from),[from,to]);
    }))return finishStatic();
    const entriesByPerson=new Map();
    for(const [i,event] of (chat.membership||[]).entries()){
      if((i&255)===0&&expired())return finishStatic();
      if(event.kind==='enter'){entriesByPerson.set(event.a,event.second);continue;}
      const start=entriesByPerson.get(event.a);
      entriesByPerson.delete(event.a);
      if(start==null||!people[event.a])continue;
      const duration=event.second-start;
      if(duration<=0||duration>600)continue;
      add(hit('C06',event.a,.99-duration/10000,[['관측 날짜',formatDate(start/60)],['기록상 체류',duration+'초']],
        '체류 '+n(duration)+'초. 출석부에는 입장과 퇴장 도장을 둘 다 남겼습니다.',i),
        [{kind:'enter',second:start},{kind:'leave',second:event.second}]);
    }
    for(const scene of sceneAwards?.fromChat(chat,{deadline,now})||[]){
      const previous=hits.get(scene.award+'/'+scene.target);
      if(previous?.s.sceneType&&previous.score>=scene.score)continue;
      const aggregate=previous&&['C01','C04'].includes(scene.award)?previous.stats:[];
      const candidate=hit(scene.award,scene.target,scene.score,[...scene.stats,...aggregate],scene.copy,scene.sequence);
      candidate.s={...candidate.s,crit:scene.criterion,sceneType:scene.sceneType,steps:scene.steps,sceneRank:scene.rank};
      if(scene.citation)privateCopy?.set(candidate,scene.citation);
      hits.set(scene.award+'/'+scene.target,bind(candidate,scene.quotes.map(quote=>({...quote,kind:'text'})),scene.rows));
    }
    /* 장면 사전: 방의 실제 대화에서 찾은 구체적인 장면들 */
    for(const b of sceneBank?.find(chat,{deadline,now})||[]){
      const key=b.id+'/'+b.target,previous=hits.get(key);
      if(previous&&previous.score>=b.score)continue;
      const candidate=hit(b.id,b.target,b.score,b.stats,b.copy,b.sequence);
      candidate.s={...candidate.s,name:b.title,category:b.category,sceneType:b.sceneType,steps:b.steps,family:b.family,kind:b.kind};
      privateCopy?.set(candidate,b.cite);
      hits.set(key,bind(candidate,b.quotes.map(quote=>({...quote,kind:'text'})),b.rows));
    }
    return output(true,hits);
  }
  function choose(evals,person){
    const sorted=evals.filter(e=>e.target===person).sort((a,b)=>b.score-a.score||a.sequence-b.sequence||a.s.id.localeCompare(b.s.id));
    const chosen=[], beats=new Set();
    for(const e of sorted){
      if(e.s.sceneType&&beats.has(e.sequence))continue;
      chosen.push(e);
      if(e.s.sceneType)beats.add(e.sequence);
      if(chosen.length===LIMIT)break;
    }
    if(chosen.length===LIMIT&&chosen.every(e=>e.s.sceneType)){
      const recurring=sorted.find(e=>!e.s.sceneType&&['C01','C03','C04','C17'].includes(e.s.id));
      if(recurring)chosen[LIMIT-1]=recurring;
    }
    return chosen;
  }
  function assignRoom(evals,peopleCount,windowFor){
    const options=Array.from({length:peopleCount},()=>[]);
    const order=(a,b)=>b.score-a.score||a.sequence-b.sequence||a.s.id.localeCompare(b.s.id)||a.target-b.target;
    for(const candidate of evals.slice().sort(order))options[candidate.target]?.push(candidate);
    const assigned=options.map(()=>[]),types=new Set(),rows=new Set(),used=new Map();
    const caps=sceneBank?.caps,over=c=>caps&&((c.s.family&&(used.get('f:'+c.s.family)||0)>=caps.family)||(c.s.kind&&caps.kind[c.s.kind]!=null&&(used.get('k:'+c.s.kind)||0)>=caps.kind[c.s.kind]));
    const recipients=options.map((pool,i)=>({pool,i})).filter(({pool})=>pool.length)
      .sort((a,b)=>a.pool.length-b.pool.length||order(a.pool[0],b.pool[0]));
    const available=candidate=>!types.has(candidate.s.id)&&!over(candidate)&&!windowFor(candidate).some(id=>rows.has(id));
    for(let round=0;round<LIMIT;round++){
      for(const {pool,i} of recipients){
        const candidate=pool.find(available);
        if(!candidate)continue;
        assigned[i].push(candidate);
        types.add(candidate.s.id);
        for(const k of ['f:'+candidate.s.family,'k:'+candidate.s.kind])if(!k.endsWith(':undefined'))used.set(k,(used.get(k)||0)+1);
        for(const id of windowFor(candidate))rows.add(id);
      }
    }
    return {assigned,rows};
  }
  function highlights(evals) {
    const titles=new Set();
    return evals.filter(e=>e.s.sceneType).sort((a,b)=>a.s.sceneRank-b.s.sceneRank).filter(e=>{
      if(titles.has(e.s.id)||titles.size===5)return false;
      titles.add(e.s.id);
      return true;
    });
  }
  const factKinds=Object.freeze({'초성 단독 응답':'count','사용일':'days','같은 표현이 나온 횟수':'count','사용한 사람':'people',
    '본인 사용':'own_count','확인된 사진':'count','확인된 정산 알림':'count','그 사이 메시지':'between',
    '기록상 체류':'seconds','반응까지':'turns','경과 보고까지':'turns','메시지':'count'});
  const validJoke=value=>typeof value==='string'&&value.trim().length>=8&&value.length<=90&&/^[가-힣ㄱ-ㅎㅏ-ㅣ ,.?!…]+$/u.test(value);
  function writerPlan(result){
    const chosen=Array.from(new Set(result.people.flatMap(person=>person.evals).concat(result.shared.map(c=>c.main))));
    const ordered=chosen.sort((a,b)=>b.score-a.score||a.s.id.localeCompare(b.s.id)||a.sequence-b.sequence);
    const seen=new Set(),entries=[];
    for(const e of ordered){
      if(!/^C0\d$/.test(e.s.id)||seen.has(e.s.id))continue;
      const facts=e.stats.flatMap(([key,value])=>{
        const kind=factKinds[key],digits=/^(\d+)(?:명|일|초|번째 메시지)?$/u.exec(String(value));
        return kind&&digits?[{kind,value:Number(digits[1])}]:[];
      });
      if(!facts.length)continue;
      seen.add(e.s.id);entries.push({target:e.target,award:e.s.id,facts});
      if(entries.length===8)break;
    }
    return entries;
  }
  function applyDrafts(result,plan,drafts){
    if(!result.recap||!Array.isArray(drafts))return;
    const permitted=new Map(plan.map(e=>[e.award,e.target]));
    for(const entry of drafts){
      if(!entry||!permitted.has(entry.award)||!validJoke(entry.joke))continue;
      const target=permitted.get(entry.award);
      const e=result.evals.find(e=>e.s.id===entry.award&&e.target===target);
      if(e){e.s={...e.s,shareCopy:e.s.shareCopy||e.s.copy,copy:entry.joke.trim()};}
    }
  }
  const api={catalog,analyze,choose,assignRoom,highlights,writerPlan,applyDrafts};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Recap=api;
})(typeof self!=='undefined'?self:globalThis);
