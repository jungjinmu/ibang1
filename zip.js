/* Read matching chat entries from a local ZIP without loading attachments. */
(function(root){
'use strict';
const MIB=1024*1024,MAX_WHATSAPP_ZIP=256*MIB,MAX_TEXT=64*MIB,MAX_DIRECTORY=32*MIB;
const fail=msg=>{throw Error(msg);};
const RANGE_ERROR='ZIP 데이터 범위 오류';
const SPLIT_ERROR='분할 ZIP은 지원하지 않습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.';
const U32_MAX=0xffffffff,U16_MAX=0xffff;
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c>>>0;
});
function crc32(bytes){let c=0xffffffff;for(const x of bytes)c=CRC_TABLE[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
const view=bytes=>new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
function uint64(v,offset){
 const value=Number(v.getBigUint64(offset,true));
 if(!Number.isSafeInteger(value))fail(RANGE_ERROR);
 return value;
}
async function bytesAt(file,offset,length){
 if(offset<0||offset>file.size||length>file.size-offset)fail(RANGE_ERROR);
 const bytes=new Uint8Array(await file.slice(offset,offset+length).arrayBuffer());
 if(bytes.length!==length)fail(RANGE_ERROR);
 return bytes;
}
async function archiveDirectory(file,allowZip64){
 if(file.size<22)fail('ZIP 크기 또는 형식이 올바르지 않습니다.');
 const tailStart=Math.max(0,file.size-65557);
 const tail=await bytesAt(file,tailStart,file.size-tailStart),v=view(tail);
 let end=-1;
 for(let i=tail.length-22;i>=0;i--){
  if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===tail.length){end=i;break;}
 }
 if(end<0)fail('ZIP 중앙 디렉터리를 찾을 수 없습니다.');
 const disk=v.getUint16(end+4,true),directoryDisk=v.getUint16(end+6,true);
 const diskCount=v.getUint16(end+8,true),count=v.getUint16(end+10,true);
 const size=v.getUint32(end+12,true),offset=v.getUint32(end+16,true),boundary=tailStart+end;
 if(disk||directoryDisk||diskCount!==count)fail(SPLIT_ERROR);
 const needsZip64=count===U16_MAX||size===U32_MAX||offset===U32_MAX;
 if(!needsZip64&&offset+size===boundary)return {count,size,offset,boundary};
 if(!allowZip64||boundary<20){
  if(needsZip64)fail('왓츠앱 ZIP64 압축을 풀고 _chat.txt를 직접 선택해 주세요.');
  fail('ZIP 중앙 디렉터리가 올바르지 않습니다.');
 }
 const locatorAt=boundary-20,locator=view(await bytesAt(file,locatorAt,20));
 if(locator.getUint32(0,true)!==0x07064b50)fail('ZIP 중앙 디렉터리가 올바르지 않습니다.');
 if(locator.getUint32(4,true)||locator.getUint32(16,true)!==1)fail(SPLIT_ERROR);
 const recordAt=uint64(locator,8);
 if(locatorAt-recordAt<56)fail(RANGE_ERROR);
 const record=view(await bytesAt(file,recordAt,56));
 if(record.getUint32(0,true)!==0x06064b50||uint64(record,4)!==locatorAt-recordAt-12)fail(RANGE_ERROR);
 if(record.getUint32(16,true)||record.getUint32(20,true)||uint64(record,24)!==uint64(record,32))fail(SPLIT_ERROR);
 return {count:uint64(record,32),size:uint64(record,40),offset:uint64(record,48),boundary:recordAt};
}
function zip64Entry(v,start,end,entry,allowed){
 if(entry.plain!==U32_MAX&&entry.packed!==U32_MAX&&entry.offset!==U32_MAX&&entry.disk!==U16_MAX)return;
 if(!allowed)fail('왓츠앱 ZIP64 압축을 풀고 _chat.txt를 직접 선택해 주세요.');
 // ZIP64 extra values appear in header order and only replace sentinel fields.
 for(let p=start;p+4<=end;){
  const id=v.getUint16(p,true),limit=p+4+v.getUint16(p+2,true);
  if(limit>end)fail(RANGE_ERROR);
  p+=4;
  if(id!==1){p=limit;continue;}
  for(const key of ['plain','packed','offset']){
   if(entry[key]===U32_MAX){
    if(p+8>limit)fail(RANGE_ERROR);
    entry[key]=uint64(v,p);p+=8;
   }
  }
  if(entry.disk===U16_MAX){
   if(p+4>limit)fail(RANGE_ERROR);
   entry.disk=v.getUint32(p,true);
  }
  return;
 }
 fail(RANGE_ERROR);
}
async function findEntries(input,accept,{allowZip64=false,maxEntries=30000}={}){
 const file=input instanceof Blob?input:new Blob([input]);
 const {count,size,offset,boundary}=await archiveDirectory(file,allowZip64);
 if(count>maxEntries||size>MAX_DIRECTORY)fail('ZIP 항목이 너무 많습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.');
 if(size!==boundary-offset)fail('ZIP 중앙 디렉터리가 올바르지 않습니다.');
 const bytes=await bytesAt(file,offset,size),v=view(bytes),decoder=new TextDecoder(),entries=[];
 let p=0;
 for(let i=0;i<count;i++){
  if(p+46>size||v.getUint32(p,true)!==0x02014b50)fail('ZIP 항목 형식 오류');
  const nameAt=p+46,extraAt=nameAt+v.getUint16(p+28,true),extraEnd=extraAt+v.getUint16(p+30,true);
  const next=extraEnd+v.getUint16(p+32,true);
  if(next>size)fail('ZIP 항목 길이 오류');
  const nameBytes=bytes.subarray(nameAt,extraAt),name=decoder.decode(nameBytes).replace(/\\/g,'/');
  if(!name.startsWith('__MACOSX/')&&accept(name)){
   const entry={file,name,nameBytes:nameBytes.slice(),directoryOffset:offset,
    flags:v.getUint16(p+8,true),method:v.getUint16(p+10,true),crc:v.getUint32(p+16,true),
    packed:v.getUint32(p+20,true),plain:v.getUint32(p+24,true),disk:v.getUint16(p+34,true),offset:v.getUint32(p+42,true)};
   zip64Entry(v,extraAt,extraEnd,entry,allowZip64);
   entries.push(entry);
  }
  p=next;
 }
 if(p!==size)fail('ZIP 디렉터리 크기 오류');
 return entries;
}
async function inflate(blob,limit){
 let ds;
 try{ds=new DecompressionStream('deflate-raw');}catch{fail('이 브라우저는 ZIP 압축 해제를 지원하지 않습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.');}
 const reader=blob.stream().pipeThrough(ds).getReader();
 const out=new Uint8Array(limit);let n=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>limit){await reader.cancel();fail('ZIP 압축 해제 크기 오류');}out.set(value,n);n+=value.length;}
 }finally{reader.releaseLock();}
 if(n!==limit)fail('ZIP 압축 해제 크기 오류');
 return out;
}
async function readEntry(e,decompress=inflate){
 if(e.disk)fail(SPLIT_ERROR);
 if(e.flags&0x2041)fail('암호화된 ZIP 대화 파일은 지원하지 않습니다.');
 if(e.method!==0&&e.method!==8)fail('지원하지 않는 ZIP 압축 방식입니다.');
 if(e.plain>MAX_TEXT||e.packed>MAX_TEXT+MIB)fail('채팅 텍스트가 64MB를 초과합니다.');
 if(e.directoryOffset-e.offset<30)fail(RANGE_ERROR);
 const local=view(await bytesAt(e.file,e.offset,30));
 if(local.getUint32(0,true)!==0x04034b50||local.getUint16(6,true)!==e.flags||local.getUint16(8,true)!==e.method)fail('ZIP 로컬 헤더 오류');
 const nameLength=local.getUint16(26,true),start=e.offset+30+nameLength+local.getUint16(28,true);
 if(nameLength!==e.nameBytes.length||e.packed>e.directoryOffset-start)fail(RANGE_ERROR);
 const localName=await bytesAt(e.file,e.offset+30,nameLength);
 if(!localName.every((byte,i)=>byte===e.nameBytes[i]))fail('ZIP 파일 이름 불일치');
 if(e.method===0&&e.packed!==e.plain)fail(RANGE_ERROR);
 const data=e.file.slice(start,start+e.packed);
 const bytes=e.method===0?new Uint8Array(await data.arrayBuffer()):await decompress(data,e.plain);
 if(!(bytes instanceof Uint8Array)||bytes.length!==e.plain||crc32(bytes)!==e.crc)fail('ZIP 채팅 파일이 손상되었습니다.');
 return bytes;
}
async function readChat(input,decompress){
 if((input.size??input.byteLength)>MAX_WHATSAPP_ZIP)fail('왓츠앱 ZIP은 256MB까지 읽을 수 있어요.');
 const entries=await findEntries(input,name=>/(?:^|\/)_chat\.txt$/i.test(name));
 if(!entries.length)fail('ZIP 안에 WhatsApp _chat.txt가 없습니다. 다른 압축 파일은 먼저 풀어 주세요.');
 if(entries.length>1)fail('ZIP 안에 여러 _chat.txt가 있습니다. 한 대화만 선택해 주세요.');
 return readEntry(entries[0],decompress);
}
const INSTAGRAM=/(?:^|\/)messages\/(?:inbox|archived_threads|message_requests|filtered_threads)\/([^/]+)\/message_(\d+)\.(json|html?)$/i;
async function instagramThreads(input){
 const threads=new Map();
 for(const entry of await findEntries(input,name=>INSTAGRAM.test(name),{allowZip64:true,maxEntries:250000})){
  if(entry.name.split('/').some(part=>part==='..'||part==='.')||entry.name.startsWith('/'))continue;
  const [,folder,index,format]=entry.name.match(INSTAGRAM);
  const id=entry.name.slice(0,entry.name.lastIndexOf('/'));
  if(!threads.has(id))threads.set(id,{id,title:folder.replace(/_\d+$/,'')||folder,json:[],html:[]});
  threads.get(id)[format.toLowerCase()==='json'?'json':'html'].push({...entry,index:Number(index)});
 }
 return [...threads.values()].map(({id,title,json,html})=>({
  id,title,entries:(json.length?json:html).sort((a,b)=>a.index-b.index)
 }));
}
/* 카카오톡 모바일 내보내기 ZIP: 사진 · 동영상은 건드리지 않고 .txt · .csv 만 */
async function kakaoEntries(input){
 return (await findEntries(input,name=>/\.(?:txt|csv)$/i.test(name)&&!/(?:^|\/)(?:\._|_chat\.txt$)/i.test(name),{allowZip64:true,maxEntries:250000})).filter(e=>!e.name.startsWith('/')&&!e.name.split('/').includes('..'));
}
const api={readChat,readEntry,instagramThreads,kakaoEntries,INSTAGRAM,crc32,MAX_TEXT};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChatZip=api;
})(typeof self!=='undefined'?self:this);
