'use strict';
const assert=require('node:assert/strict');
const Recap=require('./recap.js');
const Engine=require('./engine.js');
const Parser=require('./parse.js');
const SceneAwards=require('./scene-awards.js');
const AB=require('./supabase/functions/scene-recap/flow.js');
global.window={};
require('./data.js');
const {TD}=window;
delete global.window;

const lines=[
 'Date,User,Message',
 '2026-01-01 12:00:10,Synthetic A,Synthetic A invited Synthetic C.',
 '2026-01-01 12:00:25,Synthetic C,비밀 시험 문장',
 '2026-01-01 12:01:11,Synthetic C,Synthetic C left this chatroom.',
 '2026-01-01 12:02:10,Synthetic A,"정산 내용을 확인해주세요.\n정산금액 : 12,000원"'
];
for(let day=1;day<=3;day++)for(const person of ['Synthetic A','Synthetic B']){
  const date='2026-01-0'+day;
  for(let i=0;i<4;i++){
    lines.push(date+' 18:0'+i+':00,'+person+',ㄱㄱ');
    lines.push(date+' 18:0'+i+':10,'+person+',구름콕');
  }
  lines.push(date+' 19:00:00,'+person+',4 photos');
}
lines.push(
 '2026-01-04 01:00:00,Synthetic A,1시에 자서 9시에 일어났어',
 '2026-01-04 01:01:00,Synthetic B,수면 평행이동',
 '2026-01-04 13:00:00,Synthetic A,여기 상당히 시끄러울 것으로 예상',
 '2026-01-04 13:02:00,Synthetic B,확인할게',
 '2026-01-04 15:01:00,Synthetic A,이 방 말 진짜 많네',
 '2026-01-04 15:30:00,Synthetic B,나 지금 뭐 먹게?',
 '2026-01-04 15:31:00,Synthetic A,붕어빵인가?',
 '2026-01-04 15:32:00,Synthetic B,정답은 호떡',
 '2026-01-04 15:40:00,Synthetic A,정류장을 지나버렸어',
 '2026-01-04 15:41:00,Synthetic A,다음 정거장 도착',
 '2026-01-05 14:00:00,Synthetic A,도착했어!',
 '2026-01-05 14:00:05,Synthetic B,어딘데?',
 '2026-01-05 14:00:13,Synthetic A,골목 입구',
 '2026-01-05 14:00:24,Synthetic B,드디어 너 찾았다',
 '2026-01-06 12:00:00,Synthetic A,조식은 필수',
 '2026-01-06 13:05:00,Synthetic B,조식은 포기하고 자자',
 '2026-01-07 12:00:00,Synthetic A,File: 기말고사자료-SYNTHETIC.pdf',
 '2026-01-07 14:00:00,Synthetic A,밥부터 먹고 공부하자',
 '2026-01-08 13:00:00,Synthetic A,6시에 만나자',
 '2026-01-08 13:00:10,Synthetic B,6시 말고 7시는 어때',
 '2026-01-08 13:00:20,Synthetic A,좋아',
 '2026-01-08 16:00:00,Synthetic A,이 식당 추천해',
 '2026-01-08 16:00:05,Synthetic B,그건 좀 별로',
 '2026-01-08 16:00:15,Synthetic A,추천 취소'
);
const chat=Parser.parse([{name:'synthetic.csv',text:lines.join('\n')}],'kakao');
const db={serials:{},counter:0},computed=Engine.compute(chat);
const stages=[];
const result=Engine.runRecap(chat,TD,db,{computed,stage:n=>stages.push(n)});
assert.deepEqual(stages,[3,4,5]);
assert.ok(result.recap);
assert.equal(result.people.find(p=>p.name==='Synthetic C').msgs,1);
assert.deepEqual(chat.membership,[{a:0,kind:'enter',second:43210},{a:0,kind:'leave',second:43271}]);
const award=(id,name)=>result.evals.find(e=>e.s.id===id&&(name==null||chat.people[e.target]===name));
for(const id of ['C02','C05','C06','C08','C09','C11','C12','C13','C14','C15','C17'])assert.ok(award(id),id);
// Count-only 'you are this' documents are retired.
for(const id of ['C01','C03','C04'])assert.equal(award(id),undefined,id);
assert.equal(award('C10'),undefined);
assert.deepEqual(result.shared,[]);
assert.deepEqual(award('C06','Synthetic C').stats.at(-1),['기록상 체류','61초']);
for(const name of ['Synthetic A','Synthetic B'])assert.ok(award('C17',name));
const memeFacts=Object.fromEntries(award('C17','Synthetic A').stats);
assert.equal(memeFacts['사용일'],'3일');
assert.equal(memeFacts['첫 사용일'],'1월 1일');
assert.equal(memeFacts['마지막 사용일'],'1월 3일');
assert.equal(Object.fromEntries(result.evals.find(e=>e.s.sceneType==='technical_analogy').stats)['장면 경과'],'1분');
assert.equal(Object.fromEntries(award('C09').stats)['장면 경과'],'1분');
assert.equal(Object.fromEntries(award('C11').stats)['장면 경과'],'24초');
const evidence=Recap.analyze(chat,{withQuotes:true});
for(const card of evidence.evals)assert.ok(evidence.quoteFor(card).length,card.s.id);
const quote=id=>evidence.quoteFor(evidence.evals.find(e=>e.s.id===id));
assert.deepEqual(evidence.quoteFor(evidence.evals.find(e=>e.s.id==='C17')),[{text:'구름콕'}]);
assert.deepEqual(quote('C06'),[{event:'enter',at:'12:00:10'},{event:'leave',at:'12:01:11'}]);
assert.deepEqual(evidence.quoteFor(evidence.evals.find(e=>e.s.sceneType==='technical_analogy')).map(x=>x.text),
  ['1시에 자서 9시에 일어났어','수면 평행이동']);
assert.deepEqual(quote('C08').map(x=>x.text),['나 지금 뭐 먹게?','붕어빵인가?','정답은 호떡']);
assert.deepEqual(quote('C11').map(x=>[x.role,x.text]),[
  ['setup','도착했어!'],['reply','어딘데?'],['payoff','드디어 너 찾았다']
]);
assert.deepEqual(quote('C13').map(x=>x.text),['File: 기말고사자료-SYNTHETIC.pdf','밥부터 먹고 공부하자']);
for(const person of result.people)assert.ok(person.evals.length<=5);
assert.ok(result.evals.every(e=>/^C\d{2,3}$/.test(e.s.id)));
assert.equal(Engine.issuerOptions(result,db,0).length,0);
assert.throws(()=>Engine.applyIssuer(result,TD,db,'국립채팅언어원',0));

const visit=Engine.issuePerson(result,TD,db,chat.people.indexOf('Synthetic C'));
assert.equal(visit.automatic[0].main.s.id,'C06');
const serial=visit.automatic[0].look.serial;
assert.equal(Engine.issuePerson(result,TD,db,chat.people.indexOf('Synthetic C')).automatic[0].look.serial,serial);
assert.deepEqual(result.highlights,[]);
const assigned=result.people.flatMap(person=>person.evals);
assert.equal(new Set(assigned.map(card=>card.s.id)).size,assigned.length);
const scarce={s:{id:'C01'},target:1,score:.86,sequence:2};
const flexible=[{s:{id:'C01'},target:0,score:.99,sequence:0},{s:{id:'C03'},target:0,score:.90,sequence:1},
 {s:{id:'C04'},target:0,score:.88,sequence:2}];
assert.deepEqual(Recap.assignRoom([...flexible,scarce],2,card=>[card.sequence]).assigned,[[flexible[1]],[scarce]]);
const fallback=Engine.runRecap({room:{name:'빈 근거'},people:['가','나'],msgs:[
 {a:0,t:0,type:'text',text:'안녕'},{a:1,t:1,type:'text',text:'안녕'}
]},TD,{counter:0,serials:{}});
assert.equal(Engine.issuePerson(fallback,TD,{counter:0,serials:{}},0).fallback.rid,'C00');
const snap=Engine.snapshot(result,Engine.statsCards(chat,computed));
assert.equal(snap.version,Engine.SNAPSHOT_VERSION);
assert.match(JSON.stringify(snap),/"recap":true/);
assert.doesNotMatch(JSON.stringify(snap),/비밀 시험 문장|구름콕|정답은 호떡|12,000원|기말고사자료-SYNTHETIC|드디어 너 찾았다/);
const live=Engine.runRecap(chat,TD,{serials:{},counter:0},{computed,withQuotes:true});
assert.ok(Object.values(live.quotes).some(rows=>rows.some(x=>x.text==='구름콕')));
assert.equal(live.scenePlan.every(card=>live.quotes[card.key]),true);
const claimed=live.scenePlan.flatMap(card=>card.rows);
assert.equal(new Set(claimed).size,claimed.length);
assert.match(Object.values(live.citations).join('\n'),/골목|찾았다/);
assert.doesNotMatch(JSON.stringify(Engine.snapshot(live,[])),/구름콕|"quotes"|드디어 너 찾았다|"scenePlan"|"citations"/);
const outbound=SceneAwards.writingPacket(chat,[{award:'C11',target:chat.people.indexOf('Synthetic B'),
 rows:evidence.windowFor(evidence.evals.find(e=>e.s.id==='C11'&&chat.people[e.target]==='Synthetic B'))}],AB.prepare);
assert.ok(outbound.packet.messages.length<chat.msgs.length);
assert.equal(AB.chunks(outbound.packet.messages).length,1);
assert.doesNotMatch(JSON.stringify(outbound.packet),/Synthetic A|Synthetic B|Synthetic C|비밀 시험 문장/);
const finder=chat.people.indexOf('Synthetic B');
const matched=SceneAwards.assignDrafts([{award:'C06',quote:'드디어 너 찾았다',dates:['2026-01-05'],recipients:['P'+(finder+1)],citation:'확인된 문구'}],outbound);
assert.equal(matched['C11/'+finder],'확인된 문구');
assert.equal(Object.keys(matched).length,1);
const mask=AB.maskPersonal(['Synthetic A','Synthetic B'],'Fixture Room');
assert.equal(mask('Synthetic B, Fixture Room, 010-0000-1234'),'P2, [room], [phone]');
const personal=[{id:1,recipient:'P1',category:'밈 인증',stats:[['메시지','3']],exchange:[['P1','이미 보낸 문장']]},
 {id:2,recipient:'P2',category:'사진 인증',stats:[],exchange:[]}];
assert.ok(AB.validPersonal(personal));
assert.equal(AB.validPersonal([...personal,personal[0]]),false);
const draft={id:1,title:'회의록 압축 장인상',citation:'말풍선 대신 압축 파일을 제출했습니다.'};
assert.deepEqual(AB.personalDrafts(personal,{drafts:[
 {...draft,id:999},{...draft,title:'이미 보낸 문장'},draft,{...draft,id:2,title:'회의록 압축 장인상!'}
]}),[draft]);
assert.deepEqual(Recap.analyze(chat,{deadline:1,now:()=>1}).evals,[]);

const paired={room:{name:'관측'},people:['가','나'],msgs:[
 {a:0,t:0,type:'text',text:'이 방 꽤 시끄러울 것으로 예상'},
 {a:1,t:1,type:'text',text:'동의'},
 {a:0,t:60,type:'text',text:'공사장 소리가 시끄럽네'}
]};
assert.ok(!Recap.analyze(paired).evals.some(e=>e.s.id==='C05'));
const aiRows=[
 [1,'2026-01-01 10:00:00','P1','전화 괜찮아?'],
 [2,'2026-01-01 10:00:05','P2','ㅇㅋ'],
 [3,'2026-01-01 10:00:15','P1','ㅇㅋ 두 글자면 충분한가'],
 ...Array.from({length:6},(_,i)=>[4+i,'2026-01-0'+(2+i%3)+' 10:00:00',i%2?'P2':'P1','구름콕'])
];
const aiShort={award:'C01',quote:'ㅇㅋ',dates:['2026-01-01'],recipients:['P2']};
const aiMeme={award:'C02',quote:'구름콕',dates:['2026-01-04'],recipients:['P2']};
const [shortScene,memeScene]=SceneAwards.enrichAI([aiShort,aiMeme],aiRows);
assert.deepEqual(shortScene.evidence.quotes.map(q=>q.role),['setup','reply','payoff']);
assert.equal(Object.fromEntries(memeScene.evidence.stats)['수상자 사용'],3);
assert.equal(Object.fromEntries(memeScene.evidence.stats)['같은 표현이 나온 횟수'],6);
assert.deepEqual(SceneAwards.enrichAI([aiShort],[...aiRows,[20,'2026-01-01 11:00:05','P2','ㅇㅋ']]),[aiShort]);
const plan=Recap.writerPlan(result);
assert.ok(plan.length>0&&plan.length<=8);
assert.doesNotMatch(JSON.stringify(plan),/Synthetic|구름콕|호떡|비밀 시험 문장/);
const candidate=plan[0],e=result.evals.find(e=>e.target===candidate.target&&e.s.id===candidate.award),copy=e.s.copy;
Recap.applyDrafts(result,plan,[{award:candidate.award,joke:'숫자 123이나 https://example.test'}]);
assert.equal(e.s.copy,copy);
Recap.applyDrafts(result,plan,[{award:candidate.award,joke:'올해 대화의 전설로 기록되었습니다.'}]);
assert.equal(e.s.copy,'올해 대화의 전설로 기록되었습니다.');
assert.equal(e.s.shareCopy,copy);
// Scene bank: specific scenes quoted from the room, found on the device.
const bankChat={room:{name:'장면'},people:['가','나','다'],msgs:[
 {a:0,t:1200,type:'text',text:'이번 주말에 치킨 먹자'},{a:1,t:1201,type:'text',text:'콜'},{a:2,t:1500,type:'text',text:'미안 나 이번 주는 못 갈 듯'},
 {a:1,t:1380+22*60,type:'text',text:'나 이제 잘게 굿나잇'},{a:0,t:1380+22*60+1,type:'text',text:'잘자'},{a:1,t:1380+22*60+48,type:'text',text:'근데 아까 그 영상 봤어?'},
 {a:0,t:30*1440+600,type:'text',text:'치킨 먹자 진짜 이번엔'}
]};
const bank=Engine.runRecap(bankChat,TD,{serials:{},counter:0},{withQuotes:true});
const bankAward=fam=>bank.evals.find(e=>e.s.family===fam);
assert.equal(bank.chat.people[bankAward('plan_cancel').target],'다');
assert.match(bankAward('plan_cancel').s.name,/치킨/);
assert.equal(bank.chat.people[bankAward('resolution').target],'나');
assert.equal(bank.chat.people[bankAward('plan_again').target],'가');
assert.ok(Object.values(bank.quotes).some(rows=>rows.some(x=>x.text==='근데 아까 그 영상 봤어?')));
assert.match(Object.values(bank.citations).join('\n'),/못 갈 듯/);
for(const e of bank.evals)assert.doesNotMatch([e.s.name,e.s.copy,JSON.stringify(e.stats)].join(' '),/[「」]|못 갈 듯|영상 봤어/);
assert.doesNotMatch(JSON.stringify(Engine.snapshot(bank,[])),/못 갈 듯|영상 봤어|이번엔/);
console.log('Exclusive personal assignments, validated Luna titles, stable issuance, deadlines and text-free storage passed');
