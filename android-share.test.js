const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');

async function test(){
 const server=http.createServer(async(req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.slice('/ibang/'.length)||'index.html';
  const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json'};
  try{
   const body=await fs.readFile(__dirname+'/'+name);
   res.writeHead(200,{'content-type':mime[name.split('.').pop()]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  const base='http://127.0.0.1:'+server.address().port+'/ibang/';
  browser=await chromium.launch({executablePath:process.env.IBANG_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36'});
  await page.route('https://**',route=>route.abort());
  await page.goto(base+'index.html');
  await page.waitForFunction(()=>navigator.serviceWorker.controller&&IBUpload.caps.share);
  const manifest=await (await page.request.get(base+'manifest.webmanifest')).json();
  assert.equal(manifest.share_target.action,'./share-target');
  assert.equal(manifest.share_target.method,'POST');
  await page.evaluate(async()=>{
   const form=document.createElement('form'),input=document.createElement('input'),dt=new DataTransfer();
   form.method='POST';form.action='share-target';form.enctype='multipart/form-data';
   input.type='file';input.name='files';dt.items.add(new File(['synthetic chat'],'chat.txt',{type:'text/plain'}));input.files=dt.files;
   form.append(input);document.body.append(form);setTimeout(()=>form.submit(),0);
  });
  await page.waitForFunction(()=>document.querySelector('#uploadFiles')?.files.length===1);
  assert.equal(await page.locator('#uploadFiles').evaluate(el=>el.files[0].name),'chat.txt');
  assert.equal(await page.locator('#pick').evaluate(el=>el.open),true);
  assert.equal(await page.locator('#uploadForm').evaluate(el=>el.hidden),false);
  assert.equal(await page.locator('#uploadGo').isEnabled(),true);
  assert.equal(new URL(page.url()).search,'');
  const replay=await page.evaluate(async()=>{
   const id=await ShareInbox.save([new File(['x'],'test.zip')]);
   const reads=await Promise.all([ShareInbox.take(id),ShareInbox.take(id)]);
   const form=new FormData();form.append('files',new File(['x'],'wrong.exe'));
   const r=await ShareInbox.receive(new Request(location.href,{method:'POST',body:form}),new URL('./',location.href));
   return {count:reads.filter(Boolean).length,type:reads.find(Boolean)[0].name,status:r.status,redirect:r.headers.get('Location')};
  });
  assert.equal(replay.count,1);
  assert.equal(replay.type,'test.zip');
  assert.equal(replay.status,303);
  assert.equal(new URL(replay.redirect).search,'?shared=error');
  console.log('Android share target POST, IndexedDB file handoff, replay protection and rejection passed in Chromium');
 }finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
 }
}
test().catch(e=>{console.error(e);process.exitCode=1;});
