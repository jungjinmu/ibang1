const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require('playwright');
const {sparseZIP}=require('./zip.test');
const {version}=require('./version.json');

function serve(sceneRequests){
 const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json'};
 return http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/ibang/test-scene-recap'&&req.method==='POST'){
   const body=[];
   for await(const chunk of req)body.push(chunk);
   const payload=JSON.parse(Buffer.concat(body).toString('utf8'));
   sceneRequests.push(payload);
   res.writeHead(200,{'content-type':'application/json'});
   res.end(JSON.stringify({drafts:payload.personal.flatMap(card=>card.category==='두 글자 속기사상'?
    [{id:card.id,title:'두 글자 통화 결재상',citation:'질문은 한 줄. 답은 두 글자.'}]:[])}));
   return;
  }
  const asset=path.resolve(__dirname,url.pathname.replace(/^\/ibang\//,''));
  if(!url.pathname.startsWith('/ibang/')||!asset.startsWith(__dirname+'/')){res.writeHead(404);res.end();return;}
  try{
   let payload=await fs.readFile(asset);
   if(url.pathname==='/ibang/analysis-worker.js')payload=payload.toString().replace(
    'https://cbmilwqzeugfhniqnpxv.supabase.co/functions/v1/scene-recap','/ibang/test-scene-recap');
   res.writeHead(200,{'content-type':mime[path.extname(asset).slice(1)]||'application/octet-stream'});res.end(payload);
  }catch{res.writeHead(404);res.end();}
 });
}
function instagramFixture(directory,prefix,preferredHTML=false){
 const start=new Date(2026,1,10,2).getTime();
 const make=(title,days)=>({
  title,participants:[{name:'Fixture A'},{name:'Fixture B'}],
  messages:Array.from({length:days*40},(_,i)=>({
   sender_name:i%2?'Fixture B':'Fixture A',
   timestamp_ms:start+Math.floor(i/40)*86400000+i%40*60000,content:'Synthetic private fixture ㅋㅋ ㅋ'
  }))
 });
 const data=make('Preferred fixture',6);
 for(const [i,m] of data.messages.entries()){
  if(!(i%2)&&i%40<8)m.content='ㄱㄱ';
  if(i%40>=8&&i%40<12)m.content='구름콕';
 }
 // A local scene: Fixture A announces focus mode, then comes back nine minutes later.
 const focusAt=start+5*86400000+41*60000;
 data.messages.push({sender_name:'Fixture A',timestamp_ms:focusAt,content:'나 공부하러 간다 폰 끈다'},
  {sender_name:'Fixture A',timestamp_ms:focusAt+9*60000,content:'근데 이거 봤어?'});
 data.participants.push({name:'Fixture C'});
 data.messages.splice(7,0,{sender_name:'Fixture C',timestamp_ms:start+7*60000,content:'Synthetic appearance'});
 const notice='<div class="_a6-g"><h2 class="_a6-h">Synthetic export notice</h2></div>';
 const html=data.messages.map(m=>{
  const day=new Date(m.timestamp_ms),minute=String(day.getMinutes()).padStart(2,'0');
  return '<div class="_a6-g"><h2 class="_a6-h _a6-i">'+m.sender_name+'</h2>'+
   '<div class="_a6-p">'+m.content+'</div><div class="_a6-o">Feb '+day.getDate()+', 2026 2:'+minute+' am</div></div>';
 }).join('');
 const chosen=preferredHTML?Buffer.from('<title>'+data.title+'</title>'+notice+html):Buffer.from(JSON.stringify(data));
 return sparseZIP([
  {name:'your_instagram_activity/messages/inbox/chosen_1/message_1.'+(preferredHTML?'html':'json'),bytes:chosen,method:8},
  {name:'your_instagram_activity/messages/inbox/other_2/message_1.json',bytes:Buffer.from(JSON.stringify(make('Other fixture',1)))}
 ],directory,prefix);
}
async function verify(browser,base,width,archive){
 const page=await browser.newPage({viewport:{width,height:850},locale:'ko-KR',serviceWorkers:'allow'});
 const errors=[],sealed=new Map();
 let edgeDown=false,publicAI=0,counter=0;
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const nativeFetch=window.fetch;
  window.fetch=(resource,options)=>{
   if(typeof resource==='string'&&resource.endsWith('/functions/v1/certificate-links'))resource='/ibang/test-certificate-links';
   return nativeFetch(resource,options);
  };
 });
 await page.route('https://**',route=>{
  if(new URL(route.request().url()).pathname.endsWith('/ai-pilot'))publicAI++;
  return route.abort();
 });
 let readCount=0;
 await page.route('**/test-certificate-links',async route=>{
  if(edgeDown)return route.fulfill({status:503,json:{error:'Unavailable'}});
  const payload=route.request().postDataJSON();
  if(payload.code){readCount++;return route.fulfill({json:{payload:sealed.get(payload.code)}});}
  const code=String(++counter).padStart(22,'0');
  sealed.set(code,payload.payload);
  return route.fulfill({status:201,json:{code}});
 });
 let manifest={version},versionStatus=200,versionRequests=0;
 await page.route('**/version.json',route=>{
  versionRequests++;
  return route.fulfill({status:versionStatus,json:manifest});
 });
 const fullWidth=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 try{
  await page.goto(base+'index.html?lang=ko');
  assert.equal(await fullWidth(),true);
  const versionNumber=page.locator('#siteVersionNumber'),checkVersion=page.locator('#siteVersionCheck');
  const versionStatusText=page.locator('#siteVersionStatus'),openNewVersion=page.locator('#siteVersionUpdate');
  assert.equal(await versionNumber.textContent(),version);
  await page.waitForFunction(()=>!document.querySelector('#siteVersionCheck').disabled);
  assert.equal(versionRequests,1);
  assert.equal(await openNewVersion.isVisible(),false);
  await checkVersion.click();
  await versionStatusText.getByText('최신 버전입니다.').waitFor();
  const [major,minor,patch]=version.split('.');
  manifest={version:[major,minor,+patch+1].join('.')};
  await checkVersion.click();
  await versionStatusText.getByText('새 버전 '+manifest.version).waitFor();
  assert.equal(await versionNumber.textContent(),version);
  assert.equal(new URL(page.url()).searchParams.has('v'),false);
  await Promise.all([
   page.waitForURL(url=>url.searchParams.get('v')===manifest.version),
   openNewVersion.click()
  ]);
  assert.equal(new URL(page.url()).searchParams.get('lang'),'ko');
  await versionStatusText.getByText('새 버전 '+manifest.version).waitFor();
  manifest={version:'invalid'};
  await checkVersion.click();
  await versionStatusText.getByText('버전을 확인할 수 없어요.').waitFor();
  assert.equal(await openNewVersion.isVisible(),false);
  versionStatus=503;
  await page.goto(base+'index.html?lang=en');
  await page.waitForFunction(()=>!document.querySelector('#siteVersionCheck').disabled);
  assert.equal(await versionNumber.textContent(),version);
  assert.equal(await versionStatusText.textContent(),'');
  await page.getByRole('button',{name:'Check for updates'}).click();
  await versionStatusText.getByText('Could not check for updates.').waitFor();
  await page.goto(base+'index.html?lang=ko');

  await page.locator('[data-open]:visible').first().click();
  await page.locator('[data-app="instagram"]').click();
  assert.match(await page.locator('#uploadFiles').getAttribute('accept'),/\.zip/);
  await page.locator('#uploadFiles').setInputFiles(archive);
  assert.ok(await page.locator('#uploadFiles').evaluate(input=>input.files[0].size>256*1024**2));
  await page.locator('#uploadGo').click();
  await page.getByRole('button',{name:/Preferred fixture/}).waitFor();
  await page.locator('#threadCancel').click();
  await page.waitForFunction(()=>!document.querySelector('#uploadGo').disabled);
  await page.locator('#uploadGo').click();
  await page.getByRole('button',{name:/Preferred fixture/}).click();
  await page.waitForURL('**/stats.html?room=upload*');
  await page.waitForFunction(()=>document.getElementById('stage').textContent.startsWith('심사 완료'));
  assert.equal((await page.locator('#roomName').textContent()).trim(),'Preferred fixture');
  assert.equal(await fullWidth(),true);
  const session=await page.evaluate(()=>ChatStorage.read(ChatStorage.id()));
  assert.equal('raw' in session,false);
  assert.equal(session.pool,'test');
  assert.equal(session.snapshot.result.deferred,true);
  assert.ok(session.snapshot.result.people.every(p=>p.automatic.length===0));
  assert.equal(session.snapshot.result.recap,true);
  const focusId=session.snapshot.result.evals.find(e=>e.s.family==='resolution'&&e.pass)?.s.id;
  assert.ok(focusId);
  assert.ok(session.snapshot.result.evals.every(e=>/^C\d{2,3}$/.test(e.s.id)));
  assert.equal(await page.evaluate(()=>localStorage.getItem('ibang-issuance-live')),null);
  assert.doesNotMatch(JSON.stringify(session),/Synthetic private fixture|구름콕|"quotes"/);
  await page.locator('#go').click();
  await page.waitForURL('**/certs.html?room=upload*');
  await page.locator('#people button').first().waitFor();
  assert.equal(new URL(page.url()).hash,'');
  assert.equal(await page.locator('#people button').count(),3);
  await page.getByRole('heading',{name:'발급받을 사람을 선택해 주세요.'}).waitFor();
  const ledgerBeforeSelection=await page.evaluate(()=>Object.keys(IB.loadDB('test').serials));
  assert.ok(ledgerBeforeSelection.every(key=>!key.includes('|Fixture ')));
  assert.equal(await page.locator('#pack').isVisible(),false);
  await page.locator('#people button').filter({hasText:'Fixture C'}).click();
  await page.locator('.pk-name').filter({hasText:'Fixture C'}).waitFor();
  await page.emulateMedia({colorScheme:'dark'});
  for(let opening=0;opening<3;opening++){
   if(opening)await page.locator('#pkReplay').click();
   await page.getByRole('button',{name:'팩 열기',exact:true}).click();
   await page.waitForFunction(()=>{
    const info=document.querySelector('.pk-review .pk-info');
    return info&&Number(getComputedStyle(info).opacity)>.98&&info.querySelector('[data-recap-chart]');
   },null,{timeout:6000});
   assert.equal(await page.locator('.pk-info .ti-title').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
   assert.match(await page.locator('.pk-info .ti').textContent(),/통계자료.*판단기준/);
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  await page.emulateMedia({colorScheme:null});
  assert.equal(await page.locator('#rep [data-ib-box]').count(),1);
  assert.match(await page.locator('#rep').textContent(),/대화 참여 인증서/);
  assert.doesNotMatch(await page.locator('#people').textContent(),/자격 미달/);
  assert.equal(await fullWidth(),true);
  const ledgerAfterSelection=await page.evaluate(()=>Object.keys(IB.loadDB('test').serials));
  assert.deepEqual(ledgerAfterSelection.filter(key=>!ledgerBeforeSelection.includes(key)),[session.snapshot.result.fp+'|Fixture C|C00']);

  const ledgerUpdates=await page.evaluate(async()=>{
   const before=IB.loadDB('test').counter;
   const update=()=>IB.withIssuanceDB('test',async db=>{
    await new Promise(resolve=>setTimeout(resolve,10));
    db.counter++;
    if(!IB.saveDB(db,'test'))throw Error('Could not persist test issuance');
    return db.counter-before;
   });
   return await Promise.all([update(),update()]);
  });
  assert.deepEqual(ledgerUpdates,[1,2]);
  const memeWinner=session.snapshot.result.people.find(person=>person.evals.some(card=>card.s.id==='C17')).name;
  await page.locator('#people button').filter({hasText:memeWinner}).click();
  await page.locator('.pk-name').filter({hasText:memeWinner}).waitFor();
  const meme=await page.evaluate(name=>{
   const card=Object.values(IB._t).find(c=>c.name===name&&c.rid==='C17');
   const shared=IB.readCertLink(new URL(IB.certLink(card)).hash);
   return {quotes:card.detail.quotes,markup:IB.ticketInfo(card),shared,art:card.art,print:card.print,
    sharedHasSameArt:IB.labArtwork.badge(shared).art===card.art};
  },memeWinner);
  assert.deepEqual(meme.quotes,[{text:'구름콕'}]);
  assert.match(meme.markup,/<blockquote>구름콕<\/blockquote>/);
  assert.doesNotMatch(JSON.stringify(meme.shared),/구름콕|"quotes"/);
  assert.match(meme.art,/lab-shape/);
  assert.equal(meme.print,undefined);
  assert.equal(meme.sharedHasSameArt,true);
  await page.locator('#pkSkip').click();
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  const shortWinner=session.snapshot.result.people.find(person=>person.evals.some(card=>card.s.id===focusId)).name;
  if(shortWinner!==memeWinner){
   await page.locator('#people button').filter({hasText:shortWinner}).click();
   await page.locator('.pk-name').filter({hasText:shortWinner}).waitFor();
  }
  const storyLink=await page.evaluate(([name,id])=>{
   const card=Object.values(IB._t).find(c=>c.name===name&&c.rid===id);
   return IB.readCertLink(new URL(IB.certLink(card)).hash);
  },[shortWinner,focusId]);
  assert.equal(storyLink.name,'수상자');
  assert.equal(storyLink.room,'');
  assert.match(storyLink.detail.crit,/결심을 말한/);
  assert.doesNotMatch(JSON.stringify(storyLink),/공부하러 간다|이거 봤어/);
  assert.notEqual(shortWinner,memeWinner);
  if(await page.locator('#pkSkip').isVisible()){
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  await page.locator('#people button').filter({hasText:'Fixture C'}).click();
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on')&&document.querySelector('#rep').textContent.includes('대화 참여 인증서'));
  await page.evaluate(()=>{
   IB.shortenLink=async ()=>{window.didShortenRecap=true;throw Error('unexpected');};
   IB.shareLink=async url=>{window.lastShared=url;return 'shared';};
  });
  const participationShare=page.locator('#rep [data-ib-link]');
  if(await participationShare.isVisible())await participationShare.click();
  else{
   await page.locator('#rep .tk-tap').click();
   await page.locator('.tk-focus [data-ib-link]').click();
  }
  await page.waitForFunction(()=>window.lastShared);
  assert.equal(await page.evaluate(()=>Boolean(window.didShortenRecap)),false);
  await page.goto(await page.evaluate(()=>window.lastShared));
  await page.locator('#headline').getByText(/수상자/).waitFor();
  assert.match(await page.locator('#headline').textContent(),/대화 참여 인증서/);

  const long=await page.evaluate(()=>IB.certLink({
   rid:'R010',issuer:SPEC.R010.issuers,name:'Fixture A',room:'Preferred fixture',
   stats:[['메시지','120개']],look:{finish:TD.finishes[0][0],serial:230}
  }));
  await page.goto(long);
  await page.reload();
  await page.locator('#headline').getByText(/Fixture A/).waitFor();
  await page.evaluate(()=>{IB.shareLink=async url=>{window.lastShared=url;return 'shared';};});
  await page.locator('#acts [data-ib-link]').click();
  await page.waitForFunction(()=>window.lastShared);
  const short=await page.evaluate(()=>window.lastShared);
  assert.match(new URL(short).hash,/^#t=[\w-]{22}\.[\w-]{22}$/);
  await page.goto(base+'index.html');
  await page.goto(short);
  await page.locator('#headline').getByText(/Fixture A/).waitFor();
  assert.equal(await fullWidth(),true);
  assert.equal(readCount,1);
  edgeDown=true;
  await page.evaluate(()=>{IB.shareLink=async url=>{window.lastShared=url;return 'shared';};});
  await page.locator('#acts [data-ib-link]').click();
  await page.waitForFunction(()=>window.lastShared);
  assert.ok(!(await page.evaluate(()=>window.lastShared)).includes('#t='));
  const legacy=Buffer.from(JSON.stringify({id:'R010',t:'칭호',i:'기관',ti:'Legacy fixture',n:'Fixture A',r:'Fixture room',
    s:[['횟수','1']],l:{f:'블랙 크롬',n:1,e:1,s:123}})).toString('base64url');
  await page.goto(base+'certificate.html#c='+legacy);
  // Fragment-only navigation of a static shared page is intentionally reloaded
  // as it would be from a fresh link, tab, or OS share sheet.
  await page.reload();
  await page.locator('#headline').getByText(/Legacy fixture/).waitFor();
  assert.equal(publicAI,0);
  assert.deepEqual(errors,[]);
  console.log('Version check, upload, stats, certificates, links and public AI isolation passed at '+width+'px');
 }finally{await page.close();}
}
async function verifyRecapWriter(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:850},locale:'ko-KR',serviceWorkers:'block'});
 let sent=0;
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/functions/v1/ai-pilot',async route=>{
  const p=route.request().postDataJSON();
  assert.equal(p.version,6);
  if(p.check) {
   await route.fulfill({json:{version:6,ready:true,privateUploads:false}});
   return;
  }
  sent++;
  assert.equal(p.synthetic,true);
  assert.ok(p.awards.length);
  assert.ok(p.awards.every(e=>Object.keys(e).sort().join(',')==='award,facts'&&e.facts.every(f=>Number.isInteger(f.value))));
  await route.fulfill({json:{version:6,jokes:p.awards.map(e=>({award:e.award,joke:'올해의 공식 웃음 기록으로 남았습니다.'}))}});
 });
 try{
  const anon='header.'+Buffer.from(JSON.stringify({role:'anon'})).toString('base64url')+'.signature';
  await page.goto(base+'ai-test.html#key='+anon+'&token='+'a'.repeat(64));
  await page.locator('#sample').selectOption('group');
  await page.locator('#loadSample').click();
  await page.locator('#coverage').getByText(/집계만/).waitFor();
  // The numeric-only writer accepts the retired count certificates (C01–C10 aggregates) only.
  // With those retired, the sample has nothing to send and the page says so instead of calling the server.
  await page.locator('#status').getByText('문구를 쓸 발급 근거가 없습니다.').waitFor();
  await page.locator('#approve').check();
  assert.equal(await page.locator('#send').isDisabled(),true);
  assert.equal(sent,0);
  assert.deepEqual(errors,[]);
  console.log('Private numeric-only recap writer stays idle without count certificates at 390px');
 }finally{await page.close();}
}
async function verifyScenePack(browser,base,sceneRequests,width){
 const page=await browser.newPage({viewport:{width,height:850},locale:'ko-KR',serviceWorkers:'allow',reducedMotion:'reduce'});
 const before=sceneRequests.length;
 await page.route('https://**',route=>route.abort());
 try{
  await page.goto(base+'index.html?lang=ko');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.locator('[data-open]:visible').first().click();
  await page.locator('[data-app="kakao"]').click();
  await page.locator('#uploadFiles').setInputFiles({name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from([
   'Date,User,Message','2026-07-01 13:00:00,Fixture Chat A,통화 괜찮아?',
   '2026-07-01 13:00:11,Fixture Chat B,ㅇㅋ','2026-07-01 13:00:20,Fixture Chat A,010-0000-1234',
   '2026-07-01 13:00:21,Fixture Chat A,ㅇㅋ 두 글자면 충분한 거였네'
  ].join('\n'))});
  await page.locator('#sceneWriter').check();
  await page.locator('#uploadGo').click();
  await page.waitForURL('**/stats.html?room=upload*writer=scene*');
  await page.waitForFunction(()=>!document.getElementById('go').disabled);
  assert.equal(sceneRequests.length,before+1);
  const sent=sceneRequests.at(-1);
  assert.equal(sent.consented,true);
  assert.doesNotMatch(JSON.stringify(sent),/Fixture Chat A|Fixture Chat B|010-0000-1234/);
  const written=sent.personal.find(card=>card.category==='두 글자 속기사상');
  assert.equal(written.recipient,'P2');
  assert.ok(written.exchange.some(([,text])=>text==='ㅇㅋ'));
  await page.locator('#go').click();
  await page.waitForURL('**/certs.html?room=upload*');
  assert.equal(await page.locator('[data-ai-pack], [data-highlights]').count(),0);
  await page.locator('#people button').filter({hasText:'Fixture Chat B'}).click();
  for(let i=0;i<2;i++){
   if(i)await page.locator('#pkReplay').click();
   await page.getByRole('button',{name:'팩 열기',exact:true}).click();
   const info=page.locator('.pk-info');
   await info.locator('[data-recap-chart="C01"]').getByText('두 글자 결재 과정').waitFor();
   assert.match(await info.locator('.ti-who').textContent(),/^Fixture Chat B/);
   assert.equal(await info.locator('.ti-title').textContent(),'두 글자 통화 결재상');
   assert.ok(await info.locator('.recap-scene-metrics').isVisible());
   assert.match(await info.textContent(),/질문은 한 줄\. 답은 두 글자\./);
   assert.match(await info.textContent(),/2026-07-01/);
   assert.match(await info.locator('.ti-quotes blockquote').allTextContents().then(values=>values.join(' ')),/두 글자면 충분한 거였네/);
   assert.equal(await info.locator('.recap-viz blockquote').count(),0);
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  const privateCheck=await page.evaluate(async()=>{
   const card=Object.values(IB._t).find(o=>o.detail?.privateTitle&&o.rid==='C01');
   const shared=IB.readCertLink(new URL(IB.certLink(card)).hash);
   const {snapshot}=await ChatStorage.read(ChatStorage.id());
   return {shared,snapshot,math:card.art.includes('lab-shape'),cropped:card.print};
  });
  assert.equal(privateCheck.shared.name,'수상자');
  assert.doesNotMatch(JSON.stringify(privateCheck),/두 글자 통화 결재상|질문은 한 줄|답은 두 글자|ㅇㅋ|충분한 거였네/);
  assert.equal(privateCheck.math,true);
  assert.equal(privateCheck.cropped,undefined);
  await page.locator('#people button').filter({hasText:'Fixture Chat A'}).click();
  await page.getByRole('button',{name:'팩 열기',exact:true}).click();
  assert.doesNotMatch(await page.locator('.pk-info .ti-title').textContent(),/두 글자 통화 결재상|속기사상/);
  await page.goto(base+'lab/index.html?mode=3');
  assert.equal(await page.getByRole('button',{name:'수학 모양',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#grid .lab-shape').count(),12);
  assert.equal(await page.locator('#grid .lab-watermark').count(),12);
  console.log('Luna title and citation on an exclusive personal pack, separate quotes and charts, link privacy and Lab passed at '+width+'px');
 }finally{await page.close();}
}
async function verifyLargeLocalScenes(browser,base,sceneRequests){
 const page=await browser.newPage({viewport:{width:390,height:850},locale:'ko-KR',serviceWorkers:'allow',reducedMotion:'reduce'});
 const before=sceneRequests.length;
 await page.route('https://**',route=>route.abort());
 try{
  await page.goto(base+'index.html?lang=ko');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.locator('[data-open]:visible').first().click();
  await page.locator('[data-app="kakao"]').click();
  await page.locator('#uploadFiles').setInputFiles({name:'large.csv',mimeType:'text/csv',buffer:Buffer.from([
   'Date,User,Message','2026-07-01 13:00:00,Fixture A,도착했어!',
   '2026-07-01 13:00:05,Fixture B,어딘데?','2026-07-01 13:00:11,Fixture A,골목 입구',
   '2026-07-01 13:00:29,Fixture B,드디어 너 찾았다',
   '2026-07-01 15:00:00,Fixture A,택시비 3만원이었어',
   '2026-07-01 15:00:05,Fixture B,보내줄게',
   '2026-07-01 15:00:10,Fixture A,송금 말고 간식 사 줘',
   '2026-07-02 13:00:00,Fixture A,'+'x'.repeat(1_280_000)
  ].join('\n'))});
  await page.locator('#sceneWriter').check();
  await page.locator('#uploadGo').click();
  await page.waitForURL('**/stats.html?room=upload*');
  assert.equal(new URL(page.url()).searchParams.get('writer'),'scene');
  await page.locator('#go').click();
  await page.waitForURL('**/certs.html?room=upload*');
  const owner=await page.evaluate(async()=>{
   const {snapshot}=await ChatStorage.read(ChatStorage.id());
   return snapshot.result.people.find(p=>p.evals.some(e=>e.s.id==='C11')).name;
  });
  await page.locator('#people button').filter({hasText:owner}).click();
  await page.getByRole('button',{name:'팩 열기',exact:true}).click();
  await page.locator('.pk-review .pk-info .ti-title').waitFor();
  const chart=page.locator('.pk-info [data-recap-chart="C11"]');
  for(let i=0;i<4;i++){
   if(await chart.isVisible())break;
   await page.locator('#pkNext').click();
  }
  await chart.getByText('도착부터 발견까지').waitFor();
  assert.deepEqual(await page.locator('.pk-info .ti-quotes blockquote').allTextContents(),['도착했어!','어딘데?','드디어 너 찾았다']);
  assert.match(await page.locator('.pk-info .ti-copy').textContent(),/어딘데\?.*드디어 너 찾았다/);
  await page.locator('#pkSkip').click();
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  await page.locator('#people button').filter({hasText:'Fixture B'}).click();
  await page.locator('#repLbl').getByText(/Fixture B/).waitFor();
  assert.equal(sceneRequests.length,before+1);
  const reduced=sceneRequests.at(-1).personal.flatMap(card=>card.exchange);
  assert.ok(reduced.length<=7);
  assert.doesNotMatch(JSON.stringify(reduced),/Fixture A|Fixture B|xxxxxxxx/);
  console.log('Large-file opt-in sends only ranked scene rows and keeps individual packs at 390px');
 }finally{await page.close();}
}
async function main(){
 const sceneRequests=[],server=serve(sceneRequests);
 const fixtures=await fs.mkdtemp(path.join(os.tmpdir(),'ibang-browser-archives-'));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.IBANG_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const base='http://127.0.0.1:'+server.address().port+'/ibang/';
  await verify(browser,base,1280,instagramFixture(fixtures,5*1024**3));
  await verify(browser,base,390,instagramFixture(fixtures,300*1024**2,true));
  await verifyRecapWriter(browser,base);
  await verifyScenePack(browser,base,sceneRequests,1280);
  await verifyScenePack(browser,base,sceneRequests,390);
  await verifyLargeLocalScenes(browser,base,sceneRequests);
 }finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await fs.rm(fixtures,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
