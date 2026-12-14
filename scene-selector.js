/* Local evidence selection. All IDs refer to the input CSV rows. */
(function (root) {
  'use strict';
  const SECOND=1000, MINUTE=60000;
  const SHORT=/^(?:ㅋㅋ|ㅎㅎ|ㄱㄱ|ㅇㅇ|ㅇㅋ|ㅎㅇ|ㄹㅇ|ㄴㄴ|ㅇㅈ|ㅂㅂ)$/u;
  const REACTION=/[ㅋㅎ]{3,}|맞긴|인정|라니|진짜\?|미쳤|레전드/u;
  const ASK=/\?|(?:할래|해도\s*(?:돼|되|됨)|갈까|하자|할까|있어|되는지|어때)(?:요|요\?)?$/u;
  const MONEY=/(?:\d[\d,.]*\s*(?:만\s*)?원|정산|송금|더치페이|택시비|결제)/u;
  const OFFER=/보내\s*(?:줄|드릴|줘|드려|달|야|주)|부쳐|이체|송금|입금/u;
  const TRADE=/(?:돈|송금|정산|보내).{0,28}(?:말고|필요\s*없|대신)|(?:그|이)\s*대신|조건이\s*있/u;
  const ARRIVAL=/(?:^|\s)(?:도착(?:했|함|햇|이야|했어)?|다\s*왔(?:어|다)|내렸(?:어|다))(?:$|[\s!.~])/u;
  const LOCATION=/어디(?:야|임|에|쯤|서|에요|있|로|더라|내린|인데)|어딘데|어딨|못\s*찾|안\s*보여/u;
  const FOUND=/(?:너|널|네가|니가|서로|상대).{0,10}(?:봤어|봣어|보였|보인다|찾았|찾음)|(?:서로|드디어)\s*만났/u;
  const EXPECTED=/줄\s*알|예상과\s*다르|뜬금|반전|갑자기\s*왜/u;
  const OPEN=/길래|(?:봤|봣|보)는데|듣고|갔는데|보니까|처음엔|한참|그런데/u;
  const SLEEP=/\d{1,2}\s*시에?\s*(?:자|잤).{0,35}\d{1,2}\s*시에?\s*(?:일어나|일어났|깼)/u;
  const TECH=/평행\s*이동|동형\s*사상|시차|리셋|수렴|좌표|공식|타임\s*슬립/u;
  const QUIZ=/뭐\s*먹게|뭐게|맞[혀춰]\s*봐|무슨\s*맛일까/u;
  const REVEAL=/정답|내가\s*사랑하는|사실은|(?:땡|틀렸|맞았)[.!~]?/u;
  const GAME=/(?:끝말잇기|스무\s*고개|초성퀴즈).{0,12}(?:하자|할래|하실|ㄱ)/u;
  const DETOUR=/그러기\s*전에|(?:전화번호|연락처|번호).{0,20}(?:주면|알려|줘)|일단\s*먼저/u;
  const RESTART=/(?:시작|하자).{0,16}(?:아니|언제|안\s*해)|(?:언제|아직).{0,10}시작/u;
  const MISSED=/(?:역|정거장|역앞|정류장).{0,10}(?:놓쳤|지나|못\s*내)|잘못\s*내림/u;
  const TRAVEL=/다음.{0,6}(?:정거장|정류장|역)|와\s*버림|돌아가|걸어가야/u;
  const NOISE=/시끄러|시끄럽|말.{0,17}많|대화량|알림.{0,12}(?:많|폭발)/u;
  const OUTSIDE_NOISE=/공사장|공사\s*소리|층간\s*소음|스피커\s*음량|콘서트장|노래방|도로\s*소음/u;
  const isRoomNoise=text=>NOISE.test(text)&&!OUTSIDE_NOISE.test(text);
  const PREDICT=/예상|예언|예측|왠지|것\s*같/u;
  const OBSERVE=/많네|많다|시끄럽네|시끄러워|시끄럽다|예상대로/u;
  const MILESTONE=/(?:백|100|200|300)\s*일|기념일|\d+\s*주년/u;
  const VOUCHER=/(?:교환권|기프티콘|상품권).{0,35}(?:환불|만료|안\s*써|까먹)/u;
  const APPOINT=/\d{1,2}\s*시(?:\s*반|\s*\d{1,2}\s*분)?(?:에|쯤|까지)?\s*(?:만나|보자|집합)/u;
  const RESCHEDULE=/(?:말고|대신|바꾸|미루|당기).{0,16}\d{1,2}\s*시|\d{1,2}\s*시.{0,16}(?:로\s*바꾸|는\s*어때|로\s*미루)/u;
  const AGREE=/^(?:응|ㅇㅋ|오케이|좋아|그래|알겠어|그러자)(?:[\s!.~]|$)|그렇게\s*(?:하자|해)/u;
  const RECOMMEND=/추천(?:해|함|할게)|이거\s*(?:꼭|진짜)\s*(?:봐|먹어|해)/u;
  const OBJECTION=/별로|싫어|비추|그건\s*좀|왜\s*굳이/u;
  const WALKBACK=/취소|그럼\s*(?:빼|하지\s*말|안\s*해)|(?:그래|맞아).{0,12}(?:별로|비추)/u;
  const JOIN=/^.+ invited (P[1-9]\d*)\.$|^(P[1-9]\d*) joined this chatroom\.$/u;
  const LEAVE=/^(P[1-9]\d*) left this chatroom\.$/u;
  const encoder=new TextEncoder();
  const seedSource=typeof module!=='undefined'&&module.exports?require('./scene-seeds'):root.SceneSeeds;
  // The legacy frame names carry the original evidence roles. Normalize them for the common ranker.
  const seedRoles={
    brief_membership:['short_visit',{setup:'entry',reply:'farewell',payoff:'exit'}],
    membership_settlement:['membership_settlement',{setup:'entry',reply:'notice',payoff:'exit'}],
    settlement_notice:['settlement_notice',{record:'first'}],
    prompt_guess_reveal:['guess_and_reveal',{setup:'prompt',payoff:'reveal',reaction:'reaction'}],
    proposal_detour_restart:['game_detour',{setup:'proposal',reply:'detour',payoff:'restart'}],
    mundane_event_technical_analogy:['technical_analogy',{setup:'event',payoff:'analogy'}],
    reported_mishap_reaction:['travel_mishap',{setup:'event',payoff:'consequence',reaction:'correction'}],
    prediction_observation:['prediction_callback',{setup:'setup',payoff:'later'}],
    preference_and_opposition:['preference_and_opposition',{setup:'setup',payoff:'later'}],
    milestone_and_logistics:['milestone_logistics',{setup:'setup',payoff:'later'}],
    study_day_meal_plan:['study_day_meal_plan',{setup:'setup',payoff:'later'}],
    shared_catchphrase:['shared_catchphrase',{setup:'first',payoff:'variants'}],
    quiet_window:['quiet_window',{context:'middle'}]
  };

  function indexRows(input,expired) {
    let sorted=true;
    const rows=[];
    for (let i=0;i<input.length;i++){
      if((i&511)===0&&expired())return null;
      const [id,date,actor,text]=input[i];
      const time=Date.parse(date.replace(' ','T')+'Z');
      if(!Number.isFinite(time))continue;
      if(rows.length&&time<rows.at(-1).time)sorted=false;
      const trimmed=text.trim();
      const search=trimmed.slice(0,512).normalize('NFC');
      rows.push({id,actor,day:date.slice(0,10),time,text:trimmed,search,join:search.match(JOIN),leave:search.match(LEAVE)});
    }
    if(!sorted)rows.sort((a,b)=>a.time-b.time||a.id-b.id);
    return rows;
  }

  function turnsFrom(rows,expired) {
    const turns=[];
    let episode=0;
    for(const [index,row] of rows.entries()){
      if((index&511)===0&&expired())return null;
      const prev=turns.at(-1),gap=prev?row.time-prev.end:Infinity;
      if(gap>20*MINUTE)episode++;
      if(prev&&gap<=25*SECOND&&prev.actor===row.actor&&!row.join&&!row.leave&&!prev.system&&
         prev.rows.length<8&&prev.text.length+row.search.length<500){
        prev.rows.push(row);
        prev.text+='\n'+row.search;
        prev.end=row.time;
      }else{
        turns.push({actor:row.actor,day:row.day,start:row.time,end:row.time,episode,text:row.search,rows:[row],system:row.join||row.leave});
      }
    }
    return turns;
  }

  function lowerBound(indices,turns,time){
    let low=0,high=indices.length;
    while(low<high){
      const mid=(low+high)>>>1;
      if(turns[indices[mid]].start<time)low=mid+1;
      else high=mid;
    }
    return low;
  }

  function detect(turns,expired){
    const found=[];
    function near(anchor,match,{minutes=5,limit=12,back=false}={}){
      const base=turns[anchor];
      for(let step=1;step<=limit;step++){
        const index=anchor+(back?-step:step),turn=turns[index];
        if(!turn||turn.episode!==base.episode||Math.abs(turn.start-base.start)>minutes*MINUTE)break;
        if(!turn.system&&match(turn,index))return index;
      }
      return -1;
    }
    const different=anchor=>turn=>turn.actor!==turns[anchor].actor;
    const same=anchor=>turn=>turn.actor===turns[anchor].actor;
    const textMatch=re=>turn=>re.test(turn.text);
    const both=(a,b)=>turn=>a(turn)&&b(turn);
    const nextReaction=anchor=>near(anchor,both(different(anchor),textMatch(REACTION)),{minutes:2,limit:4});

    // A beat can name individual rows within a grouped turn.
    function add(kind,beats,spans,{anchor,specificity,reaction=0}){
      const rowIds=new Set();
      for(const [start,end] of spans)for(let i=start;i<=end;i++)for(const row of turns[i].rows)rowIds.add(row.id);
      const actors=[...new Set(spans.flatMap(([start,end])=>turns.slice(start,end+1).map(turn=>turn.actor)))];
      const markers=Object.fromEntries(Object.entries(beats).flatMap(([role,value])=>{
        if(value===-1)return [];
        return [[role,Array.isArray(value)?value:turns[value].rows.map(row=>row.id)]];
      }));
      if(!markers.setup||!markers.payoff||Object.values(markers).some(ids=>ids.some(id=>!rowIds.has(id))))return;
      // A validated setup and payoff admit the scene. Rank admitted scenes by the strength of the pattern and response.
      const features={anchor:25*anchor,specificity:20*specificity,reaction:10*reaction};
      const score=Math.round(Object.values(features).reduce((a,b)=>a+b)*10)/10;
      found.push({kind,score,features,beats:markers,actors,rowIds:[...rowIds],elapsedMs:turns[spans.at(-1)[1]].end-turns[spans[0][0]].start});
    }

    const observations=[],vouchers=[],callbacks=[],milestones=[],entries=new Map();
    for(const [i,t] of turns.entries()){
      if((i&127)===0&&expired())return {found,complete:false};
      const row=t.rows[0];
      if(t.system){
        if(row.join){entries.set(row.join[1]||row.join[2],i);continue;}
        const who=row.leave[1],entry=entries.get(who);
        entries.delete(who);
        if(entry==null||t.start-turns[entry].start>10*MINUTE)continue;
        const reply=near(i,turn=>turn.actor===who,{back:true,limit:5});
        const spans=i-entry<=20?[[entry,i]]:[[entry,Math.min(i,entry+4)],[Math.max(entry+5,i-6),i]];
        add('short_visit',{setup:entry,reply:reply>=entry&&(i-entry<=20||reply>=i-6)?reply:-1,payoff:i},spans,{anchor:.96,specificity:.84,reaction:.6});
        continue;
      }

      const short=t.rows.find(r=>SHORT.test(r.search));
      if(short){
        const setup=near(i,both(different(i),textMatch(ASK)),{back:true,minutes:6,limit:2});
        if(setup>=0){
          const payoff=near(i,turn=>turn.actor===turns[setup].actor&&
            turn.text.includes(short.search)&&turn.text.replaceAll(short.search,'').replace(/[\sㅋㅎ!?.,~…]/gu,'').length>=3,{minutes:3,limit:3});
          if(payoff>=0)add('short_reply_exchange',{setup,reply:[short.id],payoff},[[setup,payoff]],
            {anchor:.97,specificity:.92,reaction:.9});
        }
      }
      if(MONEY.test(t.text)){
        const reply=near(i,both(different(i),textMatch(OFFER)),{minutes:6,limit:9});
        const payoff=reply<0?-1:near(reply,both(same(i),textMatch(TRADE)),{minutes:5,limit:10});
        if(payoff>=0){
          const prior=turns[i-1]?.episode===t.episode&&t.start-turns[i-1].end<MINUTE?i-1:i;
          const reaction=near(payoff,both(different(i),textMatch(/싫|안돼|제발|ㅋㅋ/u)),{minutes:2,limit:2});
          add('payment_bargain',{setup:i,reply,payoff,reaction},[[prior,Math.max(payoff,reaction)]],
            {anchor:.96,specificity:/[0-9]/.test(t.text)?.95:.8,reaction:reaction>=0?.85:.7});
        }
      }
      if(ARRIVAL.test(t.text)){
        const locating=near(i,both(different(i),textMatch(LOCATION)),{minutes:7,limit:9});
        const payoff=locating<0?-1:near(locating,textMatch(FOUND),{minutes:7,limit:14});
        if(payoff>=0)add('meeting_found',{setup:i,reply:locating,payoff},[[i,payoff]],
          {anchor:.97,specificity:.92,reaction:.8});
      }
      if(EXPECTED.test(t.text)){
        const last=near(i,different(i),{back:true,minutes:3,limit:3});
        if(last>=0){
          const story=turns[last],opening=story.rows.findIndex(r=>OPEN.test(r.search));
          if(opening>=0&&opening<story.rows.length-1){
            add('story_reversal',{setup:[story.rows[opening].id],payoff:story.rows.slice(opening+1).map(r=>r.id),reaction:i},[[last,i]],
              {anchor:.94,specificity:.9,reaction:1});
          }else{
            const setup=near(last,both(same(last),textMatch(OPEN)),{back:true,minutes:3,limit:3});
            if(setup>=0)add('story_reversal',{setup,payoff:last,reaction:i},[[setup,i]],
              {anchor:.82,specificity:.84,reaction:.93});
          }
        }
      }
      if(SLEEP.test(t.text)){
        const payoff=near(i,both(different(i),textMatch(TECH)),{minutes:5,limit:8});
        if(payoff>=0){
          const reaction=nextReaction(payoff);
          add('technical_analogy',{setup:i,payoff,reaction},[[i,Math.max(payoff,reaction)]],
            {anchor:.99,specificity:.99,reaction:reaction>=0?1:.75});
        }
      }
      if(QUIZ.test(t.text)){
        const reply=near(i,different(i),{minutes:12,limit:12});
        const payoff=reply<0?-1:near(reply,both(same(i),textMatch(REVEAL)),{minutes:12,limit:14});
        if(payoff>=0){
          const reaction=nextReaction(payoff);
          add('guess_and_reveal',{setup:i,reply,payoff,reaction},[[i,Math.max(payoff,reaction)]],
            {anchor:.9,specificity:.83,reaction:reaction>=0?1:.65});
        }
      }
      if(GAME.test(t.text)){
        const reply=near(i,textMatch(DETOUR),{minutes:12,limit:12});
        const payoff=reply<0?-1:near(reply,textMatch(RESTART),{minutes:15,limit:14});
        if(payoff>=0)add('game_detour',{setup:i,reply,payoff},[[i,payoff]],{anchor:.96,specificity:.89,reaction:.78});
      }
      if(MISSED.test(t.text)){
        const payoff=near(i,both(same(i),textMatch(TRAVEL)));
        if(payoff>=0){
          const reaction=nextReaction(payoff);
          add('travel_mishap',{setup:i,payoff,reaction},[[i,Math.max(payoff,reaction)]],
            {anchor:.94,specificity:.86,reaction:reaction>=0?.95:.65});
        }
      }
      if(APPOINT.test(t.text)){
        const reply=near(i,both(different(i),textMatch(RESCHEDULE)),{minutes:10,limit:12});
        const payoff=reply<0?-1:near(reply,both(same(i),textMatch(AGREE)),{minutes:5,limit:6});
        if(payoff>=0)add('appointment_revision',{setup:i,reply,payoff},[[i,payoff]],
          {anchor:.89,specificity:.9,reaction:.72});
      }
      if(RECOMMEND.test(t.text)){
        const reply=near(i,both(different(i),textMatch(OBJECTION)),{minutes:5,limit:8});
        const payoff=reply<0?-1:near(reply,both(same(i),textMatch(WALKBACK)),{minutes:3,limit:6});
        if(payoff>=0)add('recommendation_reversed',{setup:i,reply,payoff},[[i,payoff]],
          {anchor:.9,specificity:.88,reaction:.8});
      }
      if(MILESTONE.test(t.text))milestones.push(i);
      if(VOUCHER.test(t.text))vouchers.push(i);
      if(isRoomNoise(t.text)){
        if(PREDICT.test(t.text))callbacks.push(i);
        if(OBSERVE.test(t.text))observations.push(i);
      }
    }

    // Longer links preserve two separate windows and require both a topic and the same author.
    const links=[
      ['prediction_callback',callbacks,observations,8,false],
      ['milestone_logistics',milestones,vouchers,16,true]
    ];
    for(const [kind,setups,outcomes,hours,sameDay] of links){
      for(const [i,setup] of setups.entries()){
        if((i&127)===0&&expired())return {found,complete:false};
        const from=turns[setup],start=lowerBound(outcomes,turns,from.start+MINUTE);
        for(let j=start;j<Math.min(start+16,outcomes.length);j++){
          const outcome=outcomes[j],later=turns[outcome];
          if(later.start-from.start>hours*60*MINUTE||(sameDay&&from.day!==later.day))break;
          if(from.actor!==later.actor)continue;
          const reaction=nextReaction(outcome);
          const spans=[[setup,reaction<0?outcome:reaction]];
          if(from.episode!==later.episode||outcome-setup>20)spans.splice(0,1,[setup,setup],[outcome,Math.max(outcome,reaction)]);
          add(kind,{setup,payoff:outcome,reaction},spans,{anchor:.87,specificity:.82,reaction:reaction>=0?.95:.55});
          break;
        }
      }
    }
    return {found,complete:true};
  }

  function sceneFromSeed(seed,indexed) {
    const [kind,roles]=seedRoles[seed.frame];
    const selected=new Set(seed.spans.flatMap(([start,end])=>indexed.slice(start,end+1)));
    const evidence=[...selected].sort((a,b)=>a.time-b.time||a.id-b.id);
    const beats={};
    for(const [role,legacyRole] of Object.entries(roles)){
      const value=seed.beats[legacyRole];
      const ids=(Array.isArray(value)?value:[value]).filter(index=>selected.has(indexed[index]))
        .map(index=>indexed[index].id);
      if(ids.length)beats[role]=ids;
    }
    const features={
      anchor:Math.min(seed.score,100)/4,
      specificity:beats.setup&&beats.payoff?16:beats.record?14:3,
      reaction:beats.reaction?8:beats.reply?5:0
    };
    const score=Math.round(Object.values(features).reduce((a,b)=>a+b)*10)/10;
    return {kind,score,features,beats,rowIds:evidence.map(row=>row.id),actors:[...new Set(evidence.map(row=>row.actor))],
      elapsedMs:evidence.at(-1).time-evidence[0].time,source:'seed'};
  }

  function combineSeeds(direct,seeds,indexed) {
    const rowOrder=new Map(indexed.map((row,i)=>[row.id,i]));
    for(const original of seeds){
      const seed=sceneFromSeed(original,indexed);
      const match=direct.find(scene=>scene.source!=='seed'&&scene.kind===seed.kind&&
        ['setup','payoff'].every(role=>seed.beats[role]?.some(id=>scene.beats[role]?.includes(id))));
      if(!match){
        direct.push(seed);
        continue;
      }
      match.rowIds=[...new Set([...match.rowIds,...seed.rowIds])].sort((a,b)=>rowOrder.get(a)-rowOrder.get(b));
      match.actors=[...new Set([...match.actors,...seed.actors])];
      for(const [role,ids] of Object.entries(seed.beats)){
        match.beats[role]=[...new Set([...(match.beats[role]||[]),...ids])];
      }
      match.elapsedMs=indexed[rowOrder.get(match.rowIds.at(-1))].time-indexed[rowOrder.get(match.rowIds[0])].time;
      match.source='both';
    }
  }

  function candidateOrder(ranked,diversify){
    if(!diversify)return ranked;
    const leaders=[], kinds=new Set(), rest=[];
    for(const scene of ranked){
      if(scene.kind==='quiet_window'||kinds.has(scene.kind))rest.push(scene);
      else {
        kinds.add(scene.kind);
        leaders.push(scene);
      }
    }
    return leaders.concat(rest);
  }

  function rankScenes(rows,{limit=24,maxBytes=30000,deadline=Infinity,now=()=>performance.now(),includeSeeds=true}={}){
    const expired=()=>now()>=deadline;
    const indexed=indexRows(rows,expired);
    const turns=indexed&&turnsFrom(indexed,expired);
    if(!turns)return {complete:false,ranked:[],shortlist:[],evidenceBytes:0};
    let {found,complete}=detect(turns,expired);
    if(includeSeeds&&complete){
      const seeds=seedSource.collectSeeds(indexed,expired,isRoomNoise);
      complete=seeds.complete;
      combineSeeds(found,seeds.candidates,indexed);
    }
    found.sort((a,b)=>b.score-a.score||a.elapsedMs-b.elapsedMs||a.rowIds[0]-b.rowIds[0]);
    const source=new Map(rows.map(row=>[row[0],row]));
    const ranked=found.map((scene,i)=>({...scene,rank:i+1}));
    const shortlisted=[], kept=new Map();
    let evidenceBytes=0;
    for(const scene of candidateOrder(ranked,includeSeeds)){
      if(shortlisted.length>=limit)break;
      if(expired()){
        complete=false;
        break;
      }
      if(shortlisted.some(previous=>{
        const overlap=scene.rowIds.filter(id=>previous.rowIds.includes(id)).length;
        if(scene.source||previous.source)return scene.kind===previous.kind&&overlap===scene.rowIds.length;
        const threshold=scene.kind===previous.kind?Math.min:Math.max;
        return overlap*2>=threshold(scene.rowIds.length,previous.rowIds.length);
      }))continue;
      const extra=scene.rowIds.flatMap(id=>kept.has(id)?[]:[source.get(id)]);
      const size=encoder.encode(JSON.stringify({candidates:[...shortlisted,scene],messages:[...kept.values(),...extra]})).length;
      if(size>maxBytes)continue;
      for(const row of extra)kept.set(row[0],row);
      evidenceBytes=size;
      shortlisted.push(scene);
    }
    return {complete,ranked,shortlist:shortlisted,evidenceBytes};
  }

  const api={rankScenes};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SceneSelector=api;
})(typeof self!=='undefined'?self:globalThis);
