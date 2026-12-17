/* Ads and measurement run only for production analysis sessions. */
(function(root){
'use strict';
const metricsEndpoint='https://cbmilwqzeugfhniqnpxv.supabase.co/functions/v1/analysis-start';
const validClient=value=>typeof value==='string'&&/^ca-pub-\d{16}$/.test(value);
const validUnit=value=>typeof value==='string'&&/^\d{1,16}$/.test(value);

function create(config,live){
 const client=live&&validClient(config?.adsenseClient)?config.adsenseClient:'';
 const seen=new WeakSet(),slots=new Map(),inFlight=new Set();
 let scriptAdded=false;
 function loadScript(){
  if(scriptAdded)return;
  const script=document.createElement('script');
  script.async=true;
  script.crossOrigin='anonymous';
  const url=new URL('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
  url.searchParams.set('client',client);
  script.src=url.href;
  document.head.append(script);
  scriptAdded=true;
 }
 function mount(element,{unit,format}){
  if(seen.has(element))return;
  seen.add(element);
  loadScript();
  const ad=document.createElement('ins');
  ad.className='adsbygoogle';
  ad.style.display='block';
  ad.dataset.adClient=client;
  ad.dataset.adSlot=unit;
  ad.dataset.adFormat=format;
  ad.dataset.fullWidthResponsive='true';
  element.replaceChildren(ad);
  try{(root.adsbygoogle=root.adsbygoogle||[]).push({});}
  catch{element.dataset.adFailed='true';element.replaceChildren();}
 }
 const observer=client&&root.IntersectionObserver?new root.IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting||entry.intersectionRatio<0.5||entry.target.hidden||document.visibilityState!=='visible')continue;
   const placement=slots.get(entry.target);
   if(!placement)continue;
   observer.unobserve(entry.target);
   slots.delete(entry.target);
   mount(entry.target,placement);
  }
 },{threshold:0.5}):null;

 function observe(element,unit,format){
  if(!observer||!element||!validUnit(unit))return false;
  if(seen.has(element)||slots.has(element))return true;
  slots.set(element,{unit,format});
  observer.observe(element);
  return true;
 }
 function placements(cardSlots,banner){
  return {
   cards:cardSlots.map((element,i)=>{const units=config?.statsCardUnits||[];return observe(element,units[i%Math.max(1,units.length)],'horizontal');}), // 통계 카드마다 광고 하나 (Hans 요청)
   bottom:observe(banner,config?.bottomBannerUnit,'rectangle')
  };
 }
 async function recordStart(session){
  if(!live||config?.measureStarts!==true||!config.metricsPublicKey||!session)return;
  // A separate random ID deduplicates delivery across reloads. The analysis
  // session ID is used only as a local sessionStorage key and is never sent.
  const key='ibang-analysis-start:'+session;
  if(inFlight.has(key))return;
  inFlight.add(key);
  try{
   const previous=root.sessionStorage.getItem(key);
   if(previous==='sent')return;
   const id=previous||root.crypto.randomUUID();
   root.sessionStorage.setItem(key,id);
   const response=await root.fetch(metricsEndpoint,{method:'POST',
    headers:{'Content-Type':'application/json',apikey:config.metricsPublicKey},body:JSON.stringify({id}),credentials:'omit',
    referrerPolicy:'no-referrer',keepalive:true});
   if(response.ok)root.sessionStorage.setItem(key,'sent');
  }catch{}finally{inFlight.delete(key);}
 }
 return {placements,recordStart};
}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.IBStatsMonetization=api;
})(typeof self!=='undefined'?self:globalThis);
