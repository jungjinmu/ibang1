/* Evidence-based public certificates. Message content stays in the local scan. */
(function(root){
  'use strict';
  const sceneAwards=typeof module!=='undefined'&&module.exports?require('./scene-awards'):root.SceneAwards;
  const sceneBank=typeof module!=='undefined'&&module.exports?require('./scene-bank'):root.SceneBank;
  const moments=typeof module!=='undefined'&&module.exports?require('./moments'):root.Moments;
  if(moments&&sceneAwards)Object.assign(sceneAwards.labels,moments.labels);
  /* 장면 사전의 그림 캡션(역할 이름)을 기존 장면과 같은 자리에서 쓰도록 합침 */
  if(sceneBank&&sceneAwards)Object.assign(sceneAwards.labels,sceneBank.labels);
  const entries=[
    ['C00','대화 참여 인증서','인증서','단톡방 인사처','기록된 메시지 1개 이상'],
    ['C01','두 글자 속기사상','인증서','국립채팅언어원','질문에 두 글자로 답한 뒤 질문자가 같은 표현을 다시 언급한 장면'],
    ['C02','올해의 밈','인증서','ㅋㅋ학회','같은 짧은 표현이 방에서 5회·3일 이상 반복되고 2명 이상이 사용, 수상자는 2회 이상 발신'],
    ['C04','정산의 정산상','인증서','단톡금융감독원','비용 언급 뒤 다른 참여자의 송금 제안과 최초 발신자의 대안 제시'],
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
    ['C17','단톡 공식 말투 등재상','인증서','ㅋㅋ학회','3음절 이상 같은 말투를 2명 이상이 서로 다른 3일 이상에 총 20회 이상 썼고 수상자가 8회 이상 사용']
  ];
  if(sceneBank)entries.push(...sceneBank.entries);
  const catalog=Object.freeze(Object.fromEntries(entries.map(([id,name,type,issuers,crit])=>
    [id,Object.freeze({id,name,type,issuers,crit})])));
  const digits=new Intl.NumberFormat('ko-KR');
  const n=value=>digits.format(value);
  const dateLabel=day=>{const d=new Date(Date.UTC(2026,0,1+day));return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일';};
  const dayOf=minute=>Math.floor(minute/1440);
  /* 단톡 말투 등재상: 3음절 이상 말투만. 끝에 ㅇ 받침만 붙인 말(넹 · 좋앙 · 알겠엉)은 말투가 아니라 받침 장난이라 뺌 (Hans) */
  const WORD=/^[가-힣](?:[가-힣 ]{1,10})[가-힣]$/u;
  const cute=w=>{const c=w.charCodeAt(w.length-1)-0xac00;return c>=0&&c%28===21&&/[요네어아해지게야라여유오우으]$/u.test(String.fromCharCode(0xac00+c-21));};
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
    consequence:/다음.{0,6}(?:정거장|정류장|역)|와\s*버림|돌아가|걸어가야/u
  };
  const OUTSIDE_NOISE=/공사장|공사\s*소리|층간\s*소음|스피커\s*음량|콘서트장|노래방|도로\s*소음/u;
  const LIMIT=5,FILL=3;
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
      if(ref.kind==='text')return [{...(ref.role?{role:ref.role}:{}),...(ref.who?{who:ref.who}:{}),text:ref.text,...(ref.at?{at:ref.at}:{})}];
      if(ref.kind==='enter'||ref.kind==='leave'){
        const time=new Date(((ref.second%86400+86400)%86400)*1000).toISOString().slice(11,19);
        return [{event:ref.kind,at:time,...(ref.who?{who:ref.who}:{})}];
      }
      const m=chat.msgs[Number.isInteger(ref)?ref:ref.index];
      if(!m)return [];
      const who=chat.people[m.a]||'',d=new Date(Date.UTC(2026,0,1)+m.t*60000+(m.second||0)*1000),p2=v=>String(v).padStart(2,'0');
      const at=p2(d.getUTCMonth()+1)+'-'+p2(d.getUTCDate())+' '+p2(d.getUTCHours())+':'+p2(d.getUTCMinutes())+':'+p2(d.getUTCSeconds());
      if(m.type==='text')return m.text.trim()?[{who,text:excerpt(m.text),at}]:[];
      return [{who,event:m.type==='photo'?'photo':'media',count:m.photoCount||undefined,at}];
    });
  }

  function hit(id,person,rank,stats,copy,sequence=0){
    const s=catalog[id];
    return {s:{...s,copy},it:{id,key:id,scope:person==='room'?'room':'person',kind:'story',unit:'',est:'내보내기 파일에서 확인한 기록'},
      target:person,v:rank,score:rank,pass:true,reason:'',stats,sequence};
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
  function analyze(chat,{deadline=Infinity,now=()=>performance.now(),withQuotes=false,fp='',book=null}={}){
    const expired=()=>now()>=deadline;
    const evidence=withQuotes?new WeakMap():null,privateCopy=withQuotes?new WeakMap():null;
    const windows=new WeakMap();
    const bind=(candidate,refs,rows)=>{
      if(evidence)evidence.set(candidate,refs);
      windows.set(candidate,rows||refs.map(ref=>Number.isInteger(ref)?ref:ref?.index).filter(Number.isInteger));
      return candidate;
    };
    const staticHits=new Map();
    const output=(complete,hits)=>({complete,evals:[...hits.values()],windowFor:candidate=>windows.get(candidate)||[],...(evidence?{
      quoteFor:(candidate,rows)=>quoteRows(chat,candidate?evidence.get(candidate):rows),
      citationFor:candidate=>privateCopy.get(candidate),
    }:{})});
    const finishStatic=()=>output(false,staticHits);
    if(expired())return finishStatic();
    /* 새 발급: 규칙이 순간을 찾고, 점수 모델이 고르고, 이름과 문구를 붙임. 시간의 3분의 2까지만 씀 */
    const started=now(),share=Number.isFinite(deadline)?started+(deadline-started)*.66:Infinity;
    for(const m of moments?.issue(chat,{fp,book,deadline:share,now})||[]){
      const candidate={s:{id:m.id,name:m.name,type:'인증서',issuers:m.issuer,crit:m.crit,copy:m.copy,sceneType:m.sceneType,steps:m.steps,moment:m.family,viz:m.viz,fact:m.fact,sub:m.sub,carry:m.carry},
        it:{id:m.id,key:m.id,scope:'person',kind:'story',unit:'',est:'내보내기 파일에서 확인한 기록'},target:m.target,v:m.score,score:m.score,pass:true,reason:'',stats:m.stats,sequence:m.sequence};
      privateCopy?.set(candidate,m.report);
      staticHits.set(m.id+'/'+m.target,bind(candidate,m.quotes.map(quote=>({...quote,kind:'text'})),m.rows));
    }
    const msgs=chat.msgs;
    const hits=new Map(staticHits);
    function add(candidate,refs){
      const key=candidate.s.id+'/'+candidate.target,previous=hits.get(key);
      if(!previous||candidate.score>previous.score||(candidate.score===previous.score&&candidate.sequence<previous.sequence))hits.set(key,bind(candidate,refs));
    }
    const lexical=new Map(),syllables=new Map();
    const posts=Object.fromEntries(Object.keys(TAGS).map(key=>[key,[]]));
    const names=new Set([...chat.people,chat.room.name].flatMap(name=>name.trim().split(/\s+/u)).filter(Boolean));
    for(let i=0;i<msgs.length;i++){
      if((i&1023)===0&&expired())return finishStatic();
      const m=msgs[i];
      if(m.type!=='text')continue;
      const txt=m.text.trim(),near=txt.slice(0,512),day=dayOf(m.t);
      for(const [key,regex] of Object.entries(TAGS)){
        if(!regex.test(near))continue;
        posts[key].push(i);
      }
      const term=txt.length<=13?txt.normalize('NFC').replace(/^[\s,.!?~…]+|[\s,.!?~…]+$/gu,''):'';
      if(WORD.test(term)&&term.replace(/\s/g,'').length>=3&&!cute(term)&&!COMMON.has(term)&&!names.has(term)){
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
      if(r.count<20||r.days.size<3||r.people.size<2)continue;
      const rare=Math.min(...Array.from(word,c=>syllables.get(c.charCodeAt(0))||1));
      const rank=r.count**2/rare;
      for(const [person,uses] of r.people){
        if(uses<8)continue;
        const weight=rank*uses/r.count;
        if(weight>(memes.get(person)?.weight??0))memes.set(person,{...r,weight,word,uses});
      }
    }
    for(const [i,meme] of memes){
      const days=[...meme.days];
      const candidate=hit('C17',i,.82,[['같은 표현이 나온 횟수',meme.count],['사용한 사람',meme.people.size+'명'],['본인 사용',meme.uses],
          ['사용일',days.length+'일'],['첫 사용일',dateLabel(days[0])],['마지막 사용일',dateLabel(days[days.length-1])]],
          n(meme.people.size)+'명이 돌려 쓰는 말투입니다. 이 방의 공식 말투로 등재합니다.');
      add(candidate,[meme.first.get(i)]);
      privateCopy?.set(candidate,meme.word+' 말투가 방에서 '+n(meme.count)+'번 나왔고 그중 '+n(meme.uses)+'번이 이분. 퍼뜨린 사람으로 등재합니다.');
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
      if(start==null||event.a==null||event.a>=chat.people.length)continue;
      const duration=event.second-start;
      if(duration<=0||duration>600)continue;
      add(hit('C06',event.a,.99-duration/10000,[['관측 날짜',formatDate(start/60)],['기록상 체류',duration+'초']],
        '체류 '+n(duration)+'초. 출석부에는 입장과 퇴장 도장을 둘 다 남겼습니다.',i),
        [{kind:'enter',second:start,who:chat.people[event.a]},{kind:'leave',second:event.second,who:chat.people[event.a]}]);
    }
    for(const scene of sceneAwards?.fromChat(chat,{deadline,now})||[]){
      const previous=hits.get(scene.award+'/'+scene.target);
      if(previous?.s.sceneType&&previous.score>=scene.score)continue;
      const candidate=hit(scene.award,scene.target,scene.score,scene.stats,scene.copy,scene.sequence);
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
      privateCopy?.set(candidate,b.family==='laugh_record'?[{h:'한 줄',lead:'올해의 포커페이스',t:b.cite}]:b.cite);
      hits.set(key,bind(candidate,b.quotes.map(quote=>({...quote,kind:'text'})),b.rows));
    }
    return output(true,hits);
  }
  function assignRoom(evals,peopleCount,windowFor){
    const options=Array.from({length:peopleCount},()=>[]);
    const order=(a,b)=>b.score-a.score||a.sequence-b.sequence||a.s.id.localeCompare(b.s.id)||a.target-b.target;
    const assigned=options.map(()=>[]),types=new Set(),rows=new Set(),used=new Map();
    /* 새 발급 카드는 이미 사람마다 골라져 있으므로 그대로 먼저 줌. 예전 장면은 3장이 안 될 때만 빈자리를 채움 */
    const same={상습:'complaint',들킴:'resolution'},skip=c=>c.s.family&&assigned[c.target].some(m=>same[m.s.moment]===c.s.family);
    for(const candidate of evals.filter(c=>c.s.moment).sort(order)){assigned[candidate.target]?.push(candidate);types.add(candidate.s.id);for(const id of windowFor(candidate))rows.add(id);}
    const room=assigned.map(mine=>mine.length?Math.max(0,FILL-mine.length):LIMIT);
    for(const candidate of evals.slice().sort(order))if(!candidate.s.moment&&options[candidate.target]&&room[candidate.target]&&!skip(candidate))options[candidate.target].push(candidate);
    const caps=sceneBank?.caps,over=c=>caps&&((c.s.family&&(used.get('f:'+c.s.family)||0)>=caps.family)||(c.s.kind&&caps.kind[c.s.kind]!=null&&(used.get('k:'+c.s.kind)||0)>=caps.kind[c.s.kind]));
    const recipients=options.map((pool,i)=>({pool,i})).filter(({pool})=>pool.length)
      .sort((a,b)=>a.pool.length-b.pool.length||order(a.pool[0],b.pool[0]));
    const available=candidate=>!types.has(candidate.s.id)&&!over(candidate)&&!windowFor(candidate).some(id=>rows.has(id));
    for(let round=0;round<LIMIT;round++){
      for(const {pool,i} of recipients){
        if(round>=room[i])continue;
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
  const api={catalog,analyze,assignRoom};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Recap=api;
})(typeof self!=='undefined'?self:globalThis);
