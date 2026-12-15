/* Local analysis sessions; raw chat is atomically replaced by derived results.
   `local` keeps the few quoted messages shown on this device (never uploaded, same 24-hour expiry). */
(function(root){
  const TTL=24*60*60*1000, KEY='ibang-session-id', POOL_KEY='ibang-session-pool', DB='ibang-local-analysis', STORE='sessions';
  function open(){
    return new Promise((resolve,reject)=>{
      if(!root.indexedDB){reject(Error('IndexedDB를 사용할 수 없습니다.'));return;}
      const req=root.indexedDB.open(DB,1);
      req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('다른 탭의 데이터베이스 연결을 닫아 주세요.'));
    });
  }
  async function tx(mode,fn){
    const db=await open();
    try{return await new Promise((resolve,reject)=>{
      const t=db.transaction(STORE,mode),s=t.objectStore(STORE);let result;
      t.oncomplete=()=>resolve(result);t.onabort=()=>reject(t.error||Error('저장 작업이 취소되었습니다.'));t.onerror=()=>reject(t.error||Error('저장 오류'));
      try{fn(s,v=>{result=v;});}catch(e){try{t.abort();}catch(_){}reject(e);}
    });}finally{db.close();}
  }
  function id(){return root.sessionStorage.getItem(KEY);}
  function pool(){
    const session=id();
    return session&&root.sessionStorage.getItem(POOL_KEY)===session+':live'?'live':'test';
  }
  function get(session){return tx('readonly',(s,done)=>{const r=s.get(session);r.onsuccess=()=>done(r.result);});}
  function remove(session){return tx('readwrite',s=>{s.delete(session);});}
  function prune(){
    const now=Date.now();
    return tx('readwrite',s=>{const r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(c.value.expiresAt<=now)c.delete();c.continue();};});
  }
  async function read(session){
    if(!session)throw Error('대화 파일을 다시 올려 주세요.');
    const r=await get(session);
    if(!r||r.expiresAt<=Date.now()){if(r)await remove(session);throw Error('분석 세션이 만료되었습니다. 다시 올려 주세요.');}
    return r;
  }
  async function storeRecord(record){
    await prune();
    const prev=id(),session=root.crypto.randomUUID?root.crypto.randomUUID():Array.from(root.crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    await tx('readwrite',s=>{s.put({id:session,expiresAt:Date.now()+TTL,...record});});
    const previousPool=root.sessionStorage.getItem(POOL_KEY);
    try{
      root.sessionStorage.setItem(POOL_KEY,session+':'+record.pool);
      root.sessionStorage.setItem(KEY,session);
    }catch(e){
      try{
        if(previousPool===null)root.sessionStorage.removeItem(POOL_KEY);
        else root.sessionStorage.setItem(POOL_KEY,previousPool);
      }catch(_){}
      await remove(session);throw e;
    }
    root.sessionStorage.removeItem('ibang-upload');
    if(prev&&prev!==session)await remove(prev);
    return session;
  }
  const storeChat=(chat,pool)=>storeRecord({raw:chat,pool:pool==='live'?'live':'test'});
  const storeSnapshot=snapshot=>storeRecord({snapshot,pool:'test'});
  function complete(session,snapshot,local){
    return tx('readwrite',(s,done)=>{
      const r=s.get(session);
      r.onsuccess=()=>{
        const row=r.result;
        if(!row||row.expiresAt<=Date.now()){done(false);return;}
        if(!row.snapshot)s.put({id:session,expiresAt:Date.now()+TTL,snapshot,...(local?{local}:{}),pool:row.pool==='live'?'live':'test'});
        done(true);
      };
    });
  }
  async function clear(){
    const session=id();if(session)await remove(session);
    root.sessionStorage.removeItem(KEY);root.sessionStorage.removeItem(POOL_KEY);root.sessionStorage.removeItem('ibang-upload');root.sessionStorage.removeItem('ibang-certificate');
  }
  root.ChatStorage={id,pool,read,storeChat,storeSnapshot,complete,prune,clear};
})(typeof self!=='undefined'?self:this);
