self.window=self;importScripts('storage.js?v=20261211-pools1','data.js?v=20261211-11a','engine.js?v=20261214-quotes1','recap.js?v=3','ai-pilot.js?v=20261211-14a');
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
    self.postMessage({done:true,version:Engine.SNAPSHOT_VERSION,db:data.db,...(data.key==='upload'||ai?{snapshot:Engine.snapshot(result,cards)}:{}),
      ...(result.quotes?{quotes:result.quotes}:{})});
  }catch(e){self.postMessage({error:e.message||'심사 오류'});}
};
