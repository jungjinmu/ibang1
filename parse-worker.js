importScripts('parse.js?v=20261217-gather1','zip.js?v=20261217-gather1');
const MAX_TOTAL=128*1024*1024,MAX_PREVIEW=128*1024*1024,MAX_PREVIEW_THREAD=24*1024*1024;
let archive=null;
function decode(bytes){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le').decode(b);
  if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return new TextDecoder('euc-kr',{fatal:true}).decode(b);}
}
const archiveFile=async e=>({name:e.name.split('/').pop(),path:e.name,text:decode(e.raw?await e.file.arrayBuffer():await ChatZip.readEntry(e))});
async function extract(thread){
  if(thread.entries.reduce((n,e)=>n+e.plain,0)>MAX_TOTAL)throw Error('전체 텍스트 파일은 128MB까지 읽을 수 있어요.');
  if(thread.entries.some(e=>e.plain>ChatZip.MAX_TEXT))throw Error('텍스트 파일이 64MB를 초과합니다.');
  if(thread.app==='kakao'){const files=[];for(const e of thread.entries)files.push(await archiveFile(e));return ChatParser.parse(files,'auto');}
  if(new Set(thread.entries.map(e=>e.index)).size!==thread.entries.length)throw Error('중복된 Instagram 메시지 파일이 있습니다. 같은 방의 각 message 파일을 한 번씩 선택하세요.');
  const files=[];
  for(const e of thread.entries)files.push(await archiveFile(e));
  return ChatParser.parse(files,'instagram');
}
/* 방 목록 미리보기: 방마다 올해(2026) 메시지·참여자 수와 상태(ok/old/solo/empty/bad/unknown). */
async function preview(threads){
  let budget=MAX_PREVIEW;
  const list=[];
  for(const {id,title,entries,app} of threads){
    const row={id,title,files:entries.length,state:'unknown'};list.push(row);
    const size=entries.reduce((n,e)=>n+e.plain,0);
    if(size>Math.min(budget,MAX_PREVIEW_THREAD))continue;
    budget-=size;
    try{
      const files=[];for(const e of entries)files.push(await archiveFile(e));
      const p=app==='kakao'?ChatParser.kakaoPreview(files):ChatParser.instagramPreview(files);
      Object.assign(row,p,{title:p.title||title});
    }catch(e){row.state='bad';row.error=e.message||'';} // 한 방이 깨져도 다른 방은 고를 수 있어야 합니다.
  }
  return list;
}
/* 방이 하나면 바로, 여러 개면 목록을 보여 주고 고르게 함 */
async function offer(threads,choose){
  if(threads.length===1){self.postMessage({chat:await extract(threads[0])});return;}
  if(!choose)throw Error('대화방이 여러 개 있습니다. 한 대화방의 파일을 선택해 주세요.');
  archive=new Map(threads.map(t=>[t.id,t]));
  self.postMessage({threads:await preview(threads)});
}
const kakaoThreads=entries=>ChatParser.kakaoGroups(entries.map(e=>({name:e.name.split('/').pop(),path:e.name,e}))).map(g=>({id:g.id,title:g.title,app:'kakao',entries:g.files.map(f=>f.e)}));
/* 폴더: 대화 파일만 골라 ZIP과 같은 방식으로 읽음 */
function folderThreads(files,paths){
  const insta=new Map(),text=[];
  files.forEach((file,i)=>{
    const name=(paths[i]||file.name).normalize('NFC'),m=('/'+name).match(/(?:^|\/)([^/]+)\/message_(\d+)\.(json|html?)$/i),e={raw:true,file,name,plain:file.size};
    if(m){const id=name.slice(0,name.lastIndexOf('/'));if(!insta.has(id))insta.set(id,{id,title:m[1].replace(/_\d+$/,'')||m[1],json:[],html:[]});insta.get(id)[m[3].toLowerCase()==='json'?'json':'html'].push({...e,index:+m[2]});}
    else if(/\.(?:txt|csv)$/i.test(name))text.push(e);
  });
  return [...[...insta.values()].map(t=>({id:t.id,title:t.title,entries:(t.json.length?t.json:t.html).sort((a,b)=>a.index-b.index)})),...kakaoThreads(text)];
}
self.onmessage=async ({data})=>{
  try{
    if(Object.hasOwn(data,'thread')){
      const thread=archive?.get(data.thread);
      if(!thread){archive=null;throw Error('대화방을 다시 선택해 주세요.');}
      // 고른 방이 실패해도 ZIP을 다시 올리지 않고 다른 방을 고를 수 있게 archive를 남겨 둡니다.
      try{const chat=await extract(thread);archive=null;self.postMessage({chat});}
      catch(e){self.postMessage({error:e.message||'파일을 읽을 수 없습니다.',failedThread:data.thread});}
      return;
    }
    archive=null;
    if(!Array.isArray(data.files)||!data.files.length)throw Error('파일을 선택해 주세요.');
    const zips=data.files.filter(f=>/\.zip$/i.test(f.name)),format=data.format,paths=data.paths||[];
    /* 폴더에서 왔거나, 나뉜 카카오톡 .txt를 여러 개 고른 경우 */
    const texts=!zips.length&&data.files.length>1&&data.files.every(f=>/\.(?:txt|csv)$/i.test(f.name))&&['auto','kakao'].includes(format);
    if(!zips.length&&(paths.some(Boolean)||texts)){
      const threads=folderThreads(data.files,paths);
      if(!threads.length)throw Error('폴더 안에 대화 파일(.txt · .csv · message_1.json)이 없습니다.');
      if(threads.length===1&&threads[0].entries.length===1&&threads[0].app==='kakao'){const e=threads[0].entries[0];if(e.plain>ChatZip.MAX_TEXT)throw Error('텍스트 파일이 64MB를 초과합니다.');self.postMessage({chat:ChatParser.parse([await archiveFile(e)],format,data.order)});return;}
      await offer(threads,data.chooseInstagram);return;
    }
    if(zips.length){
      if(data.files.length!==1||!['auto','whatsapp','instagram','kakao'].includes(format))throw Error('ZIP 파일은 하나만 선택해 주세요.');
      const f=zips[0];
      const threads=format==='whatsapp'||format==='kakao'?[]:await ChatZip.instagramThreads(f);
      if(threads.length===1){self.postMessage({chat:await extract(threads[0])});return;}
      if(threads.length>1){
        if(!data.chooseInstagram)throw Error('Instagram ZIP에 대화방이 여러 개 있습니다. 압축을 풀고 한 대화방의 메시지 파일을 선택해 주세요.');
        archive=new Map(threads.map(t=>[t.id,t]));
        self.postMessage({threads:await preview(threads)});return;
      }
      if(format==='instagram')throw Error('Instagram ZIP 안에 대화방 메시지 파일이 없습니다.');
      if(format!=='whatsapp'){const entries=await ChatZip.kakaoEntries(f);if(entries.length){await offer(kakaoThreads(entries),data.chooseInstagram);return;}if(format==='kakao')throw Error('ZIP 안에 카카오톡 대화 파일(.txt · .csv)이 없습니다.');}
      const bytes=await ChatZip.readChat(f);
      self.postMessage({chat:ChatParser.parse([{name:f.name.replace(/\.zip$/i,'.txt'),text:decode(bytes)}],'whatsapp',data.order)});
      return;
    }
    let total=0;const files=[];
    for(const f of data.files){
      if(f.size>ChatZip.MAX_TEXT)throw Error('텍스트 파일이 64MB를 초과합니다.');
      total+=f.size;if(total>MAX_TOTAL)throw Error('전체 텍스트 파일이 128MB를 초과합니다.');
      const bytes=await f.arrayBuffer();
      if(bytes.byteLength>ChatZip.MAX_TEXT)throw Error('텍스트 파일이 64MB를 초과합니다.');
      files.push({name:f.name,path:f.webkitRelativePath||'',text:decode(bytes)});
    }
    self.postMessage({chat:ChatParser.parse(files,format,data.order)});
  }catch(e){archive=null;self.postMessage({error:e.message||'파일을 읽을 수 없습니다.'});}
};
