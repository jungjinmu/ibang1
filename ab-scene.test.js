'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const AB=require('./supabase/functions/scene-recap/flow');
const Parser=require('./parse');

async function personalEndpoint(){
 const calls=[];
 const env={SCENE_RECAP_ENABLED:'true',SCENE_RECAP_DAILY_CALLS:'20',SUPABASE_URL:'https://quota.invalid',
  SUPABASE_SERVICE_ROLE_KEY:'fixture',OPENAI_API_KEY:'fixture'};
 const draft={id:1,title:'말풍선 압축 기술상',citation:'통화 허락을 초성 두 개로 처리했습니다.'};
 let handler;
 const source=fs.readFileSync(__dirname+'/supabase/functions/scene-recap/index.ts','utf8').replace(/^import .*;$/m,'');
 vm.runInNewContext(stripTypeScriptTypes(source),{
  IbangAB:AB,Deno:{env:{get:key=>env[key]},serve:fn=>{handler=fn;}},
  Response,AbortSignal,TextDecoder,
  fetch:async(url,options)=>{
   const body=JSON.parse(options.body);
   calls.push([url,body]);
   if(url.startsWith(env.SUPABASE_URL))return Response.json('reserved');
   return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',
    text:JSON.stringify({drafts:[draft,{...draft,id:99}]})}]}]});
  }
 });
 const payload={consented:true,run:crypto.randomUUID(),personal:[{id:1,recipient:'P2',category:'두 글자 속기사상',
  stats:[['응답','2자']],exchange:[['P1','통화 가능해?'],['P2','ㅇㅋ']]}]};
 const send=(origin,body)=>handler(new Request('https://scene.invalid',{
  method:'POST',headers:{Origin:origin},body:JSON.stringify(body)
 }));
 assert.equal((await send('https://third-party.invalid',payload)).status,403);
 assert.equal((await send('https://thisbang.com',{...payload,consented:false})).status,400);
 assert.deepEqual(calls,[]);
 const response=await send('https://thisbang.com',payload);
 assert.equal(response.status,200);
 assert.equal(response.headers.get('access-control-allow-origin'),'https://thisbang.com');
 assert.deepEqual(await response.json(),{drafts:[draft]});
 assert.equal(calls.length,2);
 assert.equal(calls[0][1].p_calls,1);
 assert.equal(calls[1][1].model,'gpt-6-luna');
 assert.equal(calls[1][1].store,false);
 assert.equal(calls[1][1].text.format.name,'personal');
}

async function personalQuota(){
 const {PGlite}=require('@electric-sql/pglite'),db=new PGlite();
 try {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for(const name of ['20261215000100_scene_recap_quota.sql','20261215000300_scene_recap_personal_quota.sql']){
   await db.exec(fs.readFileSync(__dirname+'/supabase/migrations/'+name,'utf8'));
  }
  const reserve=async(id,calls,limit=3)=>(await db.query('select public.ibang_reserve_scene_recap($1,$2,$3) as result',
   [id,calls,limit])).rows[0].result;
  const run=crypto.randomUUID();
  await db.exec('set role anon');
  await assert.rejects(reserve(run,1),{code:'42501'});
  await db.exec('set role service_role');
  assert.equal(await reserve(run,1),'reserved');
  assert.equal(await reserve(run,1),'duplicate');
  assert.equal(await reserve(crypto.randomUUID(),2),'reserved');
  assert.equal(await reserve(crypto.randomUUID(),1),'limited');
  assert.equal(await reserve(crypto.randomUUID(),1,21),'limited');
 }finally{await db.close();}
}

async function main(){
 const prepared=AB.prepare(Parser.csv([
  'Date,User,Message',
  '2026-07-01 01:00:02,Example A,질문 하나',
  '2026-07-01 01:00:12,Example B,ㅇㅋ',
  '2026-07-01 01:00:40,Example A,Example B 연락 010-5555-0000',
  '2026-07-01 01:00:59,Example B,그냥 시계가 먼저 퇴근한 거야'
 ].join('\n')));
 assert.ok(prepared);
 assert.deepEqual(prepared.packet.messages[2],[3,'2026-07-01 01:00:40','P1','P2 연락 [phone]']);
 assert.deepEqual(prepared.packet.facts.shortReplies,{'P2\u0001ㅇㅋ':1});
 assert.ok(!JSON.stringify(prepared.packet).includes('Example B'));
 const batches=AB.chunks(prepared.packet.messages);
 const calls=[];
 const result=await AB.fullArm(prepared.packet,batches,async (kind,body)=>{
  calls.push(kind);
  assert.equal(AB.requestBody(kind,'gpt-6-luna',body).store,false);
  if(kind==='nominate'){
   assert.equal(body.context_allowed,false);
   assert.deepEqual(body.messages,prepared.packet.messages);
   return {nominations:[
    {award_id:'short',recipients:['P1','P2'],ids:[1,2],reason:'두 글자 답'},
    {award_id:'meme',recipients:['P2'],ids:[4],reason:'시계의 퇴근'},
    {award_id:'twist',recipients:['P3'],ids:[99],reason:'근거 없음'}
   ]};
  }
  assert.equal(body.limit,5);
  assert.deepEqual(body.messages.map(x=>x[0]),[1,2,4]);
  return {cards:[
   {award_id:'short',recipients:['P1','P2'],ids:[1,2],citation:'질문은 한 줄. 답은 두 글자.',quote:'ㅇㅋ',quote_id:2},
   {award_id:'meme',recipients:['P2'],ids:[4],citation:'업무 종료를 선언했습니다.',quote:'시계가 먼저 퇴근',quote_id:4},
   {award_id:'twist',recipients:['P1'],ids:[4],citation:'잘못된 인용',quote:'대화에 없는 말',quote_id:4},
   {award_id:'photo',recipients:['P2'],ids:[3],citation:'작성 단계에 안 간 행',quote:'',quote_id:0}
  ]};
 });
 assert.deepEqual(calls,['nominate','write']);
 assert.deepEqual(result.map(x=>[x.title,x.quote,x.dates]),[
  ['두 글자 속기사상','ㅇㅋ',['2026-07-01']],
  ['올해의 밈','시계가 먼저 퇴근',['2026-07-01']]
 ]);
 const many=Array.from({length:110},(_,i)=>[i+1,'2026-07-01 01:00:00','P1','긴 대화'.repeat(200)]);
 const batches2=AB.chunks(many);
 assert.ok(batches2.length>1);
 assert.deepEqual(batches2[0].slice(-8),batches2[1].slice(0,8));
 await personalEndpoint();
 if(process.argv.includes('--sql'))await personalQuota();
 console.log('Set A quote validation and one-call personal titles passed');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
