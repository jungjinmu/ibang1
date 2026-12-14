importScripts('share-inbox.js?v=1');

const scope=self.registration.scope;
const target=new URL('share-target',scope);
const transfers=new Map();

self.addEventListener('message',event=>{
 const {type,token,kind,value}=event.data||{};
 const operation=type==='put-recap-value'?'put':type==='get-recap-value'?'get':null;
 const port=event.ports[0];
 if(!operation||!port||(kind!=='file'&&kind!=='quotes'))return;
 const source=new URL(event.source?.url||scope),base=new URL(scope);
 const uploadPage=kind==='file'&&operation==='put';
 const paths=uploadPage?[base.pathname,new URL('index.html',scope).pathname]:
   [new URL(kind==='file'||operation==='put'?'stats.html':'certs.html',scope).pathname];
 if(source.origin!==base.origin||!paths.includes(source.pathname)||
    (!uploadPage&&source.searchParams.get('room')!=='upload')||typeof token!=='string'||!/^[a-f0-9-]{36}$/.test(token)){
  port.postMessage(null);return;
 }
 if(operation==='get'){
  const transfer=transfers.get(token);
  if(transfer?.kind!==kind){port.postMessage(null);return;}
  transfer.clear();
  port.postMessage(transfer.value);
  return;
 }
 if(!value||typeof value!=='object'||transfers.has(token)||(kind==='file'&&(!(value instanceof File)||value.size>1_280_000))){
  port.postMessage(null);return;
 }
 // Hold this worker only until the next page consumes the transfer or the short deadline expires.
 event.waitUntil(new Promise(resolve=>{
  const clear=()=>{clearTimeout(timer);transfers.delete(token);resolve();};
  const timer=setTimeout(clear,20000);
  transfers.set(token,{kind,value,clear});
 }));
 port.postMessage(true);
});
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method==='POST'&&url.origin===target.origin&&url.pathname===target.pathname){
  event.respondWith(ShareInbox.receive(event.request,scope));
 }
});
