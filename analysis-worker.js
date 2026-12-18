self.window=self;importScripts('storage.js?v=20261216-local2','data.js?v=20261211-11a','engine.js?v=20261218-stat-review',
  'scene-seeds.js?v=1','scene-selector.js?v=2','scene-awards.js?v=5','scene-bank.js?v=4','moment-rules.js?v=2','moment-model.js?v=4','trivia.js?v=9','one-liner.js?v=15','issue-report.js?v=11','gather-text.js?v=9','issue-text.js?v=17','gather.js?v=12','moments.js?v=20','recap.js?v=14');

self.onmessage=async({data})=>{
  try{
    let chat;
    if(data.key==='upload'){
      await ChatStorage.prune();
      const row=await ChatStorage.read(data.session);
      if(row.snapshot&&row.snapshot.version!==Engine.SNAPSHOT_VERSION)throw Error('발급 기준이 업데이트되었습니다. 대화 파일을 다시 올려 주세요.');
      if(row.snapshot){
        /* 기기 안에 남긴 첫 메시지를 첫 카드에 다시 붙임 */
        const range=row.snapshot.result.chat.msgs;
        const observedDays=Math.floor(range.at(-1).t/1440)-Math.floor(range[0].t/1440)+1;
        const cards=row.snapshot.cards.filter(c=>!['burst','domain','linker'].includes(c.kind)).map(c=>{
          if(c.kind==='opening'&&row.local?.opening)return {...c,messages:row.local.opening};
          if(c.kind==='drip'&&row.local?.dripQuote)return {...c,quote:row.local.dripQuote};
          if(c.kind==='word')return {...c,observedDays:c.observedDays||observedDays,word:row.local?.word};
          if(c.kind==='median'&&c.longestChars==null)return {...c,longestChars:row.snapshot.cards.find(card=>card.kind==='longest')?.v||0};
          return c;
        });
        self.postMessage({cards,version:Engine.SNAPSHOT_VERSION});self.postMessage({done:true,cached:true,version:Engine.SNAPSHOT_VERSION});return;}
      chat=row.raw;
    }else chat=Engine.gen(Engine.ROOMS[data.key]);
    const deadline=performance.now()+9000;
    self.postMessage({stage:1});
    const computed=Engine.compute(chat),cards=Engine.statsCards(chat,computed,{withWord:true,withDripQuote:true});
    self.postMessage({cards,version:Engine.SNAPSHOT_VERSION});
    self.postMessage({stage:2});
    const stage=n=>{if(n>1)self.postMessage({stage:n});};
    const result=Engine.runRecap(chat,TD,data.db,{computed,deadline,stage,withQuotes:data.key==='upload'});
    self.postMessage({done:true,version:Engine.SNAPSHOT_VERSION,db:data.db,...(data.key==='upload'?{snapshot:Engine.snapshot(result,cards)}:{}),
      ...(result.quotes?{quotes:result.quotes,citations:result.citations}:{})});
  }catch(e){self.postMessage({error:e.message||'심사 오류'});}
};
