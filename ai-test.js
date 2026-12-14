/* Private, explicit-preview AI testing. Credentials and evidence stay in memory. */
(function(root){
'use strict';
const origin='https://cbmilwqzeugfhniqnpxv.supabase.co';
function publicKey(key){
 if(typeof key!=='string'||key.length>5000)return false;
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
 try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}
}
function legacyAnon(key){
 return typeof key==='string'&&key.split('.').length===3&&publicKey(key);
}
function readLink(hash){
 const p=new URLSearchParams(String(hash||'').replace(/^#/,''));
 const apikey=p.get('key'),linkToken=p.get('token');
 if(!legacyAnon(apikey)||!(/^[0-9a-f]{64}$/.test(linkToken||'')))return null;
 return {apikey,linkToken};
}
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function createLink(apikey,base){
 if(!legacyAnon(apikey))throw Error('Supabase legacy anon JWT 키를 입력하세요.');
 const linkToken=hex(crypto.getRandomValues(new Uint8Array(32)));
 const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(linkToken))));
 return {digest,url:base+'#'+new URLSearchParams({key:apikey,token:linkToken}).toString()};
}
function redact(s,names){
 // Best-effort minimization, not a guarantee of anonymization.
 for(const name of [...new Set(names)].filter(n=>typeof n==='string'&&n.trim().length>=2).sort((a,b)=>b.length-a.length)){
   s=s.split(name).join('[이름]');
 }
 return s.replace(/https?:\/\/[^\s<>"']+/giu,'[링크]')
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu,'[이메일]')
  .replace(/(?:\+82[- .]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}/gu,'[전화번호]')
  .replace(/\b\d{6}[- ]?[1-4]\d{6}\b/gu,'[식별번호]');
}
const MAX_CALLS=60,MAX_PER_RULE=120,MAX_GROUPS=48,MAX_BYTES=20000;
const validKey=s=>!!s&&legacyAnon(s.apikey)&&/^[0-9a-f]{64}$/.test(s.linkToken||'');
function sampleEvenly(items,n){
 if(n<=0)return [];
 if(n===1)return items.slice(0,1);
 if(items.length<=n)return items;
 return Array.from({length:n},(_,i)=>items[Math.floor(i*(items.length-1)/(n-1))]);
}
// An entire bundle has to fit. Sending fewer cases than the rule's minimum
// consumes the budget without being able to establish a passing result.
function minEventBundles(Engine,plans){
 const bundles=[];
 for(const p of plans){
   const requirement=Engine.AI_MIN_EVENTS[p.rule];
   if(!requirement)continue;
   const [minimum,days]=requirement,subjects=new Map();
   for(const c of p.cases){
     if(!c.available)continue;
     if(!subjects.has(c.subject))subjects.set(c.subject,new Map());
     const events=subjects.get(c.subject),unit=Engine.aiCountUnit(p.rule,c);
     if(!events.has(unit))events.set(unit,c);
   }
   for(const events of subjects.values()){
     if(events.size<minimum)continue;
     const candidates=sampleEvenly([...events.values()],80),selected=new Set(),distinctDays=new Set();
     for(const c of candidates){
       if(distinctDays.size>=days)break;
       if(!distinctDays.has(c.day)){distinctDays.add(c.day);selected.add(c);}
     }
     if(distinctDays.size<days)continue;
     for(const c of sampleEvenly(candidates.filter(c=>!selected.has(c)),minimum-selected.size)){
       if(selected.size>=minimum)break;
       selected.add(c);
     }
     if(selected.size===minimum)bundles.push([...selected]);
   }
 }
 return bundles;
}
function makeBudgetPlan(Engine,chat,privateTest){
 const plans=Engine.aiRulePlans(chat),coverage={},targets={},encoder=new TextEncoder();
 for(const p of plans){
   coverage[p.rule]={total:p.total,available:p.cases.filter(c=>c.available).length,applicable:p.applicable,
     complete:p.complete,selected:0,sent:0,received:0,yes:0,no:0,na:0,unknown:0};
 }
 const body={version:5,runId:crypto.randomUUID(),consent:true,synthetic:!privateTest,
   ...(privateTest?{privateTest:true,participantConsent:true}:{}),contexts:[]};
 let planned=[];
 for(const bundle of minEventBundles(Engine,plans)){
   const rows=bundle.map(c=>({c,messages:privateTest?c.messages.map(s=>redact(s,chat.people)):c.messages}));
   if(rows.some(r=>r.messages.some(line=>!line||line.length>180)))continue;
   const groups=new Map();
   for(const {c,messages} of planned.concat(rows)){
     const key=JSON.stringify(c.messages);
     if(!groups.has(key))groups.set(key,{messages,checks:new Map()});
     const group=groups.get(key),checkKey=JSON.stringify([c.rule,c.person,c.kind]);
     if(!group.checks.has(checkKey))group.checks.set(checkKey,{task:c.rule,person:c.person,kind:c.kind,uses:[]});
     group.checks.get(checkKey).uses.push({id:c.id,rule:c.rule});
   }
   let nextId=0;const mapped={},contexts=[];
   for(const {messages,checks} of groups.values()){
     contexts.push({messages,checks:[...checks.values()].map(({uses,...check})=>{
       const id='c'+nextId++;mapped[id]=uses;return {id,...check};
     })});
   }
   if(nextId>18||encoder.encode(JSON.stringify({...body,contexts})).length>2250)continue;
   body.contexts=contexts;
   Object.assign(targets,mapped);
   planned=planned.concat(rows);
   if(nextId===18)break;
 }
 for(const {c} of planned)coverage[c.rule].selected++;
 return {batches:planned.length?[body]:[],coverage,targets};
}
function makePlan(Engine,chat,privateTest,version=4){
 if(version===5)return makeBudgetPlan(Engine,chat,privateTest);
 const coverage={},queues=[],encoder=new TextEncoder();
 const common={version,consent:true,synthetic:!privateTest,...(privateTest?{privateTest:true,participantConsent:true}:{})};
 for(const p of version===4?Engine.aiRulePlans(chat):Engine.AI_V2_RULES.map(rule=>Engine.aiRulePlan(chat,rule))){
   const {rule}=p;
   const available=p.cases.filter(c=>c.available);
   const chosen=sampleEvenly(available,MAX_PER_RULE);
   const row=coverage[rule]={total:p.total,available:available.length,applicable:p.applicable,complete:p.complete,selected:0,sent:0,received:0,yes:0,no:0,na:0,unknown:0};
   const groups=[];
   for(const {id,kind,person,messages,to,laugh} of chosen){
     const g={id,rule,kind,person,messages:messages.map(s=>privateTest?redact(s,chat.people):s)};
     // Redaction can increase length. Never truncate context or create false evidence.
     if(g.messages.some(s=>s.length<1||s.length>180))continue;
     groups.push(version===4?{...g,to,laugh,evidenceKey:JSON.stringify(messages)}:g);
   }
   queues.push({groups,index:0,row});
 }
 if(version===4)return sharedPlan(queues,coverage,common,encoder);
 const batches=[];let body={...common,groups:[]};
 let more=true;
 outer:while(more){
   more=false;
   for(const q of queues){
     if(q.index>=q.groups.length)continue;
     more=true;const g=q.groups[q.index++];
     const candidate={...common,groups:[...body.groups,g]};
     if(body.groups.length>=MAX_GROUPS||encoder.encode(JSON.stringify(candidate)).length>MAX_BYTES){
       if(body.groups.length)batches.push(body);
       if(batches.length>=MAX_CALLS)break outer;
       body={...common,groups:[]};
     }
     if(encoder.encode(JSON.stringify({...common,groups:[g]})).length>MAX_BYTES)continue;
     body.groups.push(g);q.row.selected++;
   }
 }
 if(batches.length<MAX_CALLS&&body.groups.length)batches.push(body);
 return {batches,coverage};
}
const DIRECT=new Set(['R009','R036','R070']);
const QUESTION=new Set(['R017','R018','R046']);
function sharedPlan(queues,coverage,common,encoder){
 const byEvidence=new Map(),targets={},batches=[];
 let serial=0,remaining=true;
 while(remaining){
   remaining=false;
   for(const q of queues){
     if(q.index>=q.groups.length)continue;
     remaining=true;
     const g=q.groups[q.index++];
     let context=byEvidence.get(g.evidenceKey);
     if(!context)byEvidence.set(g.evidenceKey,context={messages:g.messages,checks:new Map()});
     const task=DIRECT.has(g.rule)?'directReply':QUESTION.has(g.rule)?'questionAnswered':g.rule;
     const person=task==='questionAnswered'?g.to:task==='directReply'?0:g.person;
     const key=JSON.stringify([task,person,g.kind]);
     let check=context.checks.get(key);
     if(!check)context.checks.set(key,check={id:'c'+serial++,task,person,kind:g.kind,uses:[]});
     check.uses.push({id:g.id,rule:g.rule,laugh:g.laugh});
   }
 }
 let body={...common,contexts:[]},count=0;
 for(const {messages,checks} of byEvidence.values()){
   const context={messages,checks:[...checks.values()].map(({uses,...check})=>check)};
   const candidate={...common,contexts:[...body.contexts,context]};
   if(body.contexts.length>=MAX_GROUPS||count+checks.size>96||encoder.encode(JSON.stringify(candidate)).length>MAX_BYTES){
     if(body.contexts.length)batches.push(body);
     if(batches.length>=MAX_CALLS)break;
     body={...common,contexts:[]};count=0;
   }
   body.contexts.push(context);count+=checks.size;
   for(const check of checks.values()){
     targets[check.id]=check.uses;
     for(const use of check.uses)coverage[use.rule].selected++;
   }
 }
 if(body.contexts.length&&batches.length<MAX_CALLS)batches.push(body);
 return {batches,coverage,targets};
}
function project(use,label){
 if(['yes','no'].includes(label)&&['R017','R018'].includes(use.rule))return label==='yes'?'no':'yes';
 if(DIRECT.has(use.rule)&&label==='no')return 'na';
 if(use.rule==='R070'&&label==='yes'&&!use.laugh)return 'no';
 return label;
}
const entries=body=>body.version>=4?body.contexts.flatMap(c=>c.checks):body.groups;
async function checkAccess(key,privateFile,request=fetch,version=4){
 if(!validKey(key))throw Error('비공개 테스트 링크가 필요합니다.');
 const r=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:key.apikey,Authorization:'Bearer '+key.apikey,'x-ai-test-token':key.linkToken,'Content-Type':'application/json'},body:JSON.stringify({version,check:true}),signal:AbortSignal.timeout(15000)});
 let data;try{data=await r.json();}catch{throw Error('접근 점검 실패 ('+r.status+')');}
 if(!r.ok)throw Object.assign(Error('접근 점검 실패 ('+r.status+'): '+String(data.error||'unknown').slice(0,80)),{code:data.error,status:r.status});
 if(data.version!==version||data.ready!==true)throw Error('최신 Edge Function 재배포 필요');
 if(privateFile&&!data.privateUploads)throw Error('AI_PRIVATE_UPLOAD_ENABLED=true 설정 필요');
 return true;
}
async function supportedVersion(key,privateFile,request=fetch){
 try{await checkAccess(key,privateFile,request,4);return 4;}
 catch(e){if(e.status!==400||e.code!=='invalid_test_request')throw e;}
 await checkAccess(key,privateFile,request,3);return 3;
}
async function submit(body,key,request=fetch,onUsage=()=>{}){
 if(!validKey(key))throw Error('비공개 테스트 링크가 필요합니다.');
 if(!entries(body).length)throw Error('보낼 후보가 없습니다.');
 const response=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:key.apikey,Authorization:'Bearer '+key.apikey,'x-ai-test-token':key.linkToken,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
 let data;try{data=await response.json();}catch{throw Error('AI 응답 오류 ('+response.status+')');}
 if(!response.ok){const e=Error('AI 요청 실패 ('+response.status+'): '+String(data.error||'unknown').slice(0,80));e.status=response.status;e.code=data.error;throw e;}
 const ids=new Set(entries(body).map(g=>g.id)),seen=new Set();
 if(data.version!==body.version||!Array.isArray(data.decisions)||data.decisions.length!==ids.size)throw Object.assign(Error('불완전한 AI 응답'),{status:502,code:'ai_missing_labels'});
 if(body.version===5&&data.usage)onUsage(data.usage);
 return data.decisions.map(d=>{
   if(!d||!ids.has(d.id)||seen.has(d.id)||!['yes','no','na','unknown'].includes(d.label))throw Object.assign(Error('잘못된 AI 판정'),{status:502,code:'ai_invalid_result'});
   seen.add(d.id);return {id:d.id,label:d.label};
 });
}
async function runPlan(plan,key,{request=fetch,onProgress=()=>{},shouldStop=()=>false}={}){
 if(!validKey(key))throw Error('비공개 테스트 링크가 필요합니다.');
 const coverage=Object.fromEntries(Object.entries(plan.coverage).map(([rule,row])=>[rule,{...row}]));
 const decisions=Object.fromEntries(Object.entries(coverage).filter(([,row])=>row.applicable).map(([rule])=>[rule,[]]));
 const total=plan.batches.length,queue=plan.batches.map((body,root)=>({body,root,depth:0}));
 const remaining=plan.batches.map(()=>1),failed=new Set(),sent=new Set(),received=new Set();
 let cursor=0,finished=0,attempted=0,error=null,firstFailure=null,retries=0,usage=null;
 const budgeted=plan.batches[0]?.version===5,callLimit=budgeted?1:MAX_CALLS;
 const stats=()=>({decisions,coverage,finished,attempted,total,error:error||firstFailure,failed:failed.size,retries,usage,stopped:shouldStop(),unresolved:total-finished});
 try{await checkAccess(key,plan.batches.some(b=>b.synthetic===false),request,plan.batches[0]?.version||4);}
 catch(e){error=e.message;return stats();}
 function settle(root,ok){
   if(!ok)failed.add(root);
   remaining[root]--;
   if(remaining[root]===0&&!failed.has(root))finished++;
 }
 async function worker(){
   while(!error&&!shouldStop()&&cursor<queue.length&&attempted<callLimit){
     const job=queue[cursor++],{body,root,depth}=job;attempted++;
     if(depth)retries++;
     for(const g of entries(body))for(const use of plan.targets?.[g.id]||[g])if(!sent.has(use.id)){sent.add(use.id);coverage[use.rule].sent++;}
     try{
       const ds=await submit(body,key,request,v=>{usage=v;});
       for(const d of ds){
         for(const use of plan.targets?.[d.id]||[{id:d.id,rule:d.id.split(':')[0]}]){
           if(received.has(use.id))continue;received.add(use.id);
           const label=body.version===4?project(use,d.label):d.label,row=coverage[use.rule];
           decisions[use.rule].push({id:use.id,label});row.received++;row[label]++;
         }
       }
       settle(root,true);
     }catch(e){
       // Quota, permissions and bad request are fatal. Model failures are local.
       const transient=e.status===502||e.status===503||e.status===504||!e.status;
       if(!transient){error=e.message||'AI 요청 오류';settle(root,false);}
       else {
         const field=body.version>=4?'contexts':'groups',items=body[field],n=items.length;
         const split=n>1&&['ai_incomplete','ai_missing_labels','ai_invalid_result','ai_output_limit','ai_content_filter','ai_no_result'].includes(e.code);
         const children=split?[
           {...body,[field]:items.slice(0,Math.ceil(n/2))},
           {...body,[field]:items.slice(Math.ceil(n/2))}
         ]:[body];
         // Reserve capacity for all original queued requests; bounded recovery.
         if(!budgeted&&depth<2&&queue.length+children.length<=callLimit&&!shouldStop()){
           remaining[root]+=children.length-1;
           for(const child of children)queue.push({body:child,root,depth:depth+1});
         }else{settle(root,false);if(!firstFailure)firstFailure=e.message||'AI 요청 오류';}
       }
     }
     onProgress(stats());
   }
 }
 await Promise.all(Array.from({length:Math.min(3,total)},worker));
 return stats();
}
function recapPlan(entries,privateFile){
 return {version:6,runId:crypto.randomUUID(),consent:true,synthetic:!privateFile,
  ...(privateFile?{privateTest:true,participantConsent:true}:{}),awards:entries.map(({award,facts})=>({award,facts}))};
}
async function submitRecap(body,key,request=fetch){
 if(!validKey(key)||body.version!==6||!body.awards.length)throw Error('전송할 결산 후보가 없습니다.');
 const response=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:key.apikey,Authorization:'Bearer '+key.apikey,
  'x-ai-test-token':key.linkToken,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
 let data;try{data=await response.json();}catch{throw Error('AI 응답 오류 ('+response.status+')');}
 if(!response.ok)throw Error('AI 결산 요청 실패 ('+response.status+'): '+String(data.error||'unknown').slice(0,80));
 const ids=new Set(body.awards.map(e=>e.award));
 if(data.version!==6||!Array.isArray(data.jokes)||data.jokes.length!==ids.size||
  data.jokes.some(e=>!e||!ids.delete(e.award)||typeof e.joke!=='string'))throw Error('유효하지 않은 AI 문구 응답');
 return data;
}
const api={validKey,readLink,createLink,redact,makePlan,checkAccess,supportedVersion,submit,runPlan,recapPlan,submitRecap,MAX_CALLS,MAX_PER_RULE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PrivateAI=api;
})(typeof self!=='undefined'?self:globalThis);
