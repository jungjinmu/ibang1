importScripts('share-inbox.js?v=1');

const scope=self.registration.scope;
const target=new URL('share-target',scope);
const quoteTransfers=new Map();
const quoteSources={put:'stats.html',get:'certs.html'};

self.addEventListener('message',event=>{
 const {type,token,quotes}=event.data||{};
 const operation=type==='put-recap-quotes'?'put':type==='get-recap-quotes'?'get':null;
 const port=event.ports[0];
 if(!operation||!port)return;
 const source=new URL(event.source?.url||scope),allowed=new URL(quoteSources[operation],scope);
 if(source.origin!==allowed.origin||source.pathname!==allowed.pathname||
    source.searchParams.get('room')!=='upload'||typeof token!=='string'||!/^[a-f0-9-]{36}$/.test(token)){
  port.postMessage(null);return;
 }
 if(operation==='get'){
  const transfer=quoteTransfers.get(token);
  if(transfer)transfer.clear();
  port.postMessage(transfer?.quotes||null);
  return;
 }
 if(!quotes||typeof quotes!=='object'||quoteTransfers.has(token)){port.postMessage(null);return;}
 // Hold this worker only until the next page consumes the transfer or the short deadline expires.
 event.waitUntil(new Promise(resolve=>{
  const clear=()=>{clearTimeout(timer);quoteTransfers.delete(token);resolve();};
  const timer=setTimeout(clear,20000);
  quoteTransfers.set(token,{quotes,clear});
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
