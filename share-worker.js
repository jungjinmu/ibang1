importScripts('share-inbox.js?v=1');

const scope=self.registration.scope;
const target=new URL('share-target',scope);

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method==='POST'&&url.origin===target.origin&&url.pathname===target.pathname){
  event.respondWith(ShareInbox.receive(event.request,scope));
 }
});
