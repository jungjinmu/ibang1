self.window=self;importScripts('storage.js?v=20261211-pools1','data.js?v=20261211-11a','engine.js?v=20261215-personal2',
  'scene-seeds.js?v=1','scene-selector.js?v=2','scene-awards.js?v=3','scene-bank.js?v=1','recap.js?v=7','ai-pilot.js?v=20261211-14a');

async function requestPersonalDrafts(chat,plan){
  importScripts('supabase/functions/scene-recap/flow.js?v=3');
  const encoder=new TextEncoder(),mask=IbangAB.maskPersonal(chat.people,chat.room.name);
  const passes=new Map(),ordered=plan.map(entry=>{
    const target=Number(entry.key.split('/')[1]);
    const round=passes.get(target)||0;
    passes.set(target,round+1);
    return {entry,target,round};
  }).sort((a,b)=>a.round-b.round);
  const cards=[],keys=new Map(),run=crypto.randomUUID();
  const bodyFor=cards=>JSON.stringify({consented:true,run,personal:cards});
  for(const {entry,target} of ordered){
    if(cards.length>=IbangAB.PERSONAL_LIMIT)break;
    const exchange=entry.rows.slice(0,32).flatMap(id=>{
      const row=chat.msgs[id];
      const source=row?.type==='text'?row.text:row?.attachment;
      return source?.trim()?[['P'+(row.a+1),mask(source.trim().slice(0,240)).slice(0,300)]]:[];
    });
    const card={id:cards.length+1,recipient:'P'+(target+1),category:entry.category,
      stats:entry.stats.map(pair=>pair.map(value=>String(value).slice(0,60))),exchange};
    if(encoder.encode(bodyFor([...cards,card])).length>40_000)continue;
    cards.push(card);
    keys.set(card.id,entry.key);
  }
  if(!IbangAB.validPersonal(cards))return {};
  const response=await fetch('https://cbmilwqzeugfhniqnpxv.supabase.co/functions/v1/scene-recap',{
    method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
    referrerPolicy:'no-referrer',signal:AbortSignal.timeout(55_000),body:bodyFor(cards)
  });
  if(!response.ok)return {};
  const reserved=plan.map(card=>card.category).concat(chat.people.map(name=>name+'의 대화 참여 인증서'));
  const drafts=IbangAB.personalDrafts(cards,await response.json(),reserved);
  return Object.fromEntries(drafts.filter(({title,citation})=>mask(title)===title&&mask(citation)===citation)
    .map(({id,title,citation})=>[keys.get(id),{title,citation}]));
}
self.onmessage=async({data})=>{
  try{
    let chat;
    if(data.key==='upload'){
      await ChatStorage.prune();
      const row=await ChatStorage.read(data.session);
      if(row.snapshot&&row.snapshot.version!==Engine.SNAPSHOT_VERSION)throw Error('발급 기준이 업데이트되었습니다. 대화 파일을 다시 올려 주세요.');
      if(row.snapshot){self.postMessage({cards:row.snapshot.cards,version:Engine.SNAPSHOT_VERSION});self.postMessage({done:true,cached:true,version:Engine.SNAPSHOT_VERSION});return;}
      chat=row.raw;
    }else chat=Engine.gen(Engine.ROOMS[data.key]);
    const deadline=performance.now()+9000;
    self.postMessage({stage:1});
    const computed=Engine.compute(chat),cards=Engine.statsCards(chat,computed);
    self.postMessage({cards,version:Engine.SNAPSHOT_VERSION});
    let ai=null;
    if(data.key!=='upload'&&data.aiPilot){try{
      if(data.aiPilot.rule){
        const page=await AIPilot.evaluateRulePage(Engine,data.key,data.aiPilot);
        if(page){
          ai={decisions:{[page.rule]:[...(Array.isArray(data.aiPilot.priorDecisions)?data.aiPilot.priorDecisions:[]),...page.decisions]}};
          self.postMessage({aiStatus:'classified',aiPage:page});
        }
      }else ai=await AIPilot.evaluateSynthetic(Engine,data.key,data.aiPilot);
      if(!data.aiPilot.rule||!ai)self.postMessage({aiStatus:ai?'confirmed':'skipped'});
    }catch{self.postMessage({aiStatus:'unavailable'});}}
    if(!data.aiPilot)self.postMessage({stage:2});
    const stage=n=>{if(n>1)self.postMessage({stage:n});};
    const result=data.aiPilot?Engine.run(chat,SPEC,TD,data.db,{computed,ai,stage}):Engine.runRecap(chat,TD,data.db,{computed,deadline,stage,withQuotes:data.key==='upload'});
    const scenePending=data.key==='upload'&&data.sceneConsent===true&&Boolean(result.scenePlan?.length);
    self.postMessage({done:true,version:Engine.SNAPSHOT_VERSION,db:data.db,...(data.key==='upload'||ai?{snapshot:Engine.snapshot(result,cards)}:{}),
      ...(result.quotes?{quotes:result.quotes,citations:result.citations}:{}),scenePending});
    if(scenePending){
      const drafts=await requestPersonalDrafts(chat,result.scenePlan).catch(()=>({}));
      self.postMessage({sceneDone:true,drafts});
    }
  }catch(e){self.postMessage({error:e.message||'심사 오류'});}
};
