'use strict';
const assert=require('node:assert/strict');
const AB=require('./supabase/functions/scene-recap/flow');
const Parser=require('./parse');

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
 console.log('Set A masks CSV locally, covers overlapping rows and validates recipients, quotes and dates');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
