/* Shared file handoff between the service worker and the first page. */
(function(root){
'use strict';
const DB='ibang-share-inbox',STORE='receipts',TTL=15*60*1000,MIB=1048576;
const MAX_POST=257*MIB;
const receipt=id=>typeof id==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
function valid(files){
 if(!files.length)return false;
 const extensions=files.map(f=>f instanceof File&&f.size>0?(f.name.match(/\.([^.]+)$/)?.[1]||'').toLowerCase():'');
 if(extensions.some(e=>!['txt','csv','zip','json','html','htm'].includes(e)))return false;
 if(extensions.includes('zip'))return files.length===1&&files[0].size<=256*MIB;
 const formats=new Set(extensions.map(e=>e==='htm'?'html':e));
 if(files.length>1&&!(formats.size===1&&['json','html','txt'].includes(extensions[0]==='htm'?'html':extensions[0])))return false;
 return files.every(f=>f.size<=64*MIB)&&files.reduce((n,f)=>n+f.size,0)<=128*MIB;
}
function open(){
 return new Promise((resolve,reject)=>{
  const req=root.indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}
async function transaction(apply){
 const db=await open();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite');let result;
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(tx.error||Error('Share storage interrupted'));
  apply(tx.objectStore(STORE),value=>{result=value;});
 });}finally{db.close();}
}
function sweep(store,now){
 const req=store.openCursor();
 req.onsuccess=()=>{
  const row=req.result;
  if(row){if(row.value.expiresAt<=now)row.delete();row.continue();}
 };
}
function save(files){
 const id=root.crypto.randomUUID(),now=Date.now();
 return transaction((store,done)=>{
  sweep(store,now);store.add({id,expiresAt:now+TTL,files});done(id);
 });
}
function take(id){
 if(!receipt(id))return Promise.resolve(null);
 return transaction((store,done)=>{
  const req=store.get(id);
  req.onsuccess=()=>{
   const row=req.result;
   if(row)store.delete(id);
   done(row?.expiresAt>Date.now()?row.files:null);
  };
 });
}
const prune=()=>transaction(store=>sweep(store,Date.now()));
async function receive(request,scope,put=save){
 const destination=new URL('index.html',scope);
 try{
  if(Number(request.headers.get('content-length'))>MAX_POST)throw Error('Share too large');
  const form=await request.formData(),files=form.getAll('files');
  if(!valid(files))throw Error('Invalid files');
  destination.searchParams.set('shared','1');
  destination.searchParams.set('receipt',await put(files));
 }catch{
  destination.search='?shared=error';
 }
 return Response.redirect(destination.href,303);
}
const api={receipt,valid,save,take,prune,receive};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShareInbox=api;
})(typeof self!=='undefined'?self:globalThis);
