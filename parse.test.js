const assert=require('node:assert/strict'),P=require('./parse.js'),E=require('./engine.js');
const mk=(text,name='chat.txt')=>[{text,name}];
const examples=[
 ['kakao',mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n두번째 줄\n[나] [오전 9:01] 사진')],
 ['kakao',mk('2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 사진')],
 ['kakao',mk('Date,User,Message\n2026-01-02 09:00:00,가,"안녕, 친구"\n2026-01-02 09:01:00,나,사진','chat.csv')],
 ['line',mk('2026/01/02(금)\n09:00\t가\t안녕\n09:01\t나\t사진')],
 ['whatsapp',mk('02/01/2026, 09:00 - 가: 안녕\n02/01/2026, 09:01 - 나: <Media omitted>')],
 ['whatsapp',mk('[02/01/2026, 9:00:00 AM] 가: 안녕\n[02/01/2026, 9:01:00 AM] 나: 사진')],
 ['instagram',mk(JSON.stringify({title:'우리 방',participants:[{name:'가'},{name:'나'}],messages:[{sender_name:'나',timestamp_ms:new Date(2026,0,2,9,1).getTime(),photos:[{}]},{sender_name:'가',timestamp_ms:new Date(2026,0,2,9,0).getTime(),content:'안녕'}]}),'message_1.json')]
];
for(const [format,files] of examples){
 const chat=P.parse(files,format,'dmy');assert.equal(chat.people.length,2);assert.equal(chat.msgs.length,2);
 assert.equal(chat.msgs[1].type,'photo');assert.equal(chat.msgs[1].t-chat.msgs[0].t,1);
 assert.equal(E.statsCards(chat).length,3);
}
for(const k of ['group','duo']){const c=E.gen(E.ROOMS[k]);const cards=E.statsCards(c);assert.equal(cards.length,8);assert.equal(cards[2].total,c.msgs.length);}
assert.throws(()=>P.parse(mk('garbage'),'kakao'));
console.log('parser/statistics fixtures passed');

const empty=P.parse(mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n[나] [오전 9:00] 안녕'),'auto');
const emptyCards=E.statsCards(empty);assert.equal(emptyCards.length,3);assert.equal(emptyCards[0].kind,'opening');assert.equal(emptyCards[2].total,2);
const m=[];for(let i=0;i<24;i++){const t=i*1440+480;m.push({a:0,t,type:'text',text:'안녕'},{a:1,t:t+1,type:'text',text:'안녕'},{a:0,t:t+20,type:'text',text:'안녕'},{a:1,t:t+380,type:'text',text:'안녕'});}
const metrics=E.compute({room:{name:'test'},people:['A','B'],msgs:m}).M;
assert.equal(metrics[1].longReply,24);
assert.equal(metrics[0].longReply,0);
console.log('empty-card and R103 fixtures passed');

const ctx= {window:{}};require('vm').runInNewContext(require('fs').readFileSync(__dirname+'/data.js','utf8'),ctx);
const ledger={serials:{},counter:0},original=E.gen(E.ROOMS.duo),result=E.runRecap(original,ctx.window.TD,ledger),snap=E.snapshot(result,E.statsCards(original));
assert.equal(snap.result.chat.msgs.length,2);assert.equal(Object.hasOwn(snap.result.chat.msgs[0],'text'),false);assert.equal(Object.hasOwn(snap.result.c,'M'),false);assert.equal(typeof snap.result.battle.rounds[0].showA,'string');
console.log('raw-free snapshot fixtures passed');

const adaptiveMsgs=[];
for(let i=0;i<120;i++)adaptiveMsgs.push({a:i%3,t:600+i,type:'text',text:i<6?'축하해':'ㅋㅋㅋㅋ 테스트 https://example.org @나 hello'});
const adaptive={room:{name:'테스트'},people:['가','나','다'],msgs:adaptiveMsgs};
const candidates=E.statCandidates(adaptive),kinds=candidates.pool.map(c=>c.kind);
assert.equal(candidates.fixed.map(c=>c.kind).join(','),'opening,peakPeriod,total');
assert.equal(kinds.includes('photos'),false);assert.equal(kinds.includes('percentile'),false);
assert.equal(kinds.includes('echo'),false);assert.equal(kinds.includes('domain'),false);assert.equal(kinds.includes('linker'),false);assert.equal(kinds.includes('tagged'),true);
assert.equal(E.statsCards(adaptive).length,8);
const old=P.parse(mk('2025년 12월 1일 월요일\n[가] [오전 9:00] 최초\n2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n[나] [오전 9:01] 사진 5장'),'kakao');
assert.equal(old.room.firstObserved.text,'최초');assert.equal(old.msgs[1].photoCount,5);assert.equal(old.msgs.length,2);
console.log('adaptive statistics fixtures passed');

const spacing=E.spacingCounts('할 수 있다, 할수 있다. 몇 개 몇개 하는 중 하는중. https://example.com/할수있다');
assert.equal(spacing.checked,6);assert.equal(spacing.correct,3);
const weeklyMsgs=[];
for(let w=0;w<8;w++){
 const monday=4+w*7;
 for(let j=0;j<15;j++)weeklyMsgs.push({a:0,t:(monday+4)*1440+500+j,type:'text',text:'할 수 있다'});
 weeklyMsgs.push({a:1,t:monday*1440+480,type:'text',text:'안녕'},{a:1,t:(monday+6)*1440+480,type:'text',text:'안녕'});
}
weeklyMsgs.sort((a,b)=>a.t-b.t);
const weekly={room:{name:'요일'},people:['가','나'],msgs:weeklyMsgs},wm=E.compute(weekly).M[0];
assert.equal(wm.weekdayPattern.weeks,8);assert.equal(wm.weekdayPattern.wins,8);assert.equal(wm.weekdayPattern.weekday,'금');assert.equal(wm.spacingChecked,120);
console.log('spacing and weekday fixtures passed');

const complete=E.monthComparisons({1:100,2:100,3:100,4:150,5:150,6:150,7:50,8:50,9:50},0,272);
assert.equal(complete.full.length,9);assert.equal(complete.growth.growth,50);assert.equal(complete.year.growth,-50);assert.equal(Math.round(complete.drop.growth),-67);
assert.equal(E.monthComparisons({1:100},1,30).full.length,0);
assert.equal(E.monthComparisons({4:100,5:100,6:100},0,180).growth,null);
const repeat=[];for(let d=0;d<8;d++){for(let j=0;j<15;j++)repeat.push({a:0,t:d*1440+Math.floor(j/3)*3,type:'text',text:j%3===0?'안녕!':'안녕'});repeat.push({a:1,t:d*1440+60,type:'text',text:'> 인용'});}
repeat.push({a:0,t:16*1440,type:'text',text:'돌아옴'});
const rc={room:{name:'반복'},people:['가','나'],msgs:repeat};
assert.equal(E.spamCounts(rc)[0],40);
console.log('repeat fixtures passed');
console.log('remaining DATA fixtures passed');

const invited=P.parse(mk('2025년 12월 1일 오전 9:00, 가님이 나님을 초대했습니다.\n2025년 12월 1일 오전 9:01, 나 : 첫 인사\n2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 반가워'),'kakao');
assert.equal(invited.room.firstMessage.text,'첫 인사');assert.equal(Object.hasOwn(E.statsCards(invited)[0],'excerpt'),false);
assert.equal(E.statsCards(invited)[0].day,'2025. 12. 1.');
assert.equal(E.statsCards(invited)[0].firstName,'나');
const invitedCSV=P.parse(mk('Date,User,Message\n2026-01-02 09:00:00,가,가님이 나님을 초대했습니다.\n2026-01-02 09:01:00,나,안녕\n2026-01-02 09:02:00,가,반가워','chat.csv'),'kakao');
assert.equal(invitedCSV.room.firstMessage.text,'안녕');assert.equal(E.statsCards(invitedCSV)[0].firstName,'나');assert.equal(invitedCSV.msgs.length,2);
const invitedSimple=P.parse(mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 초대\n[나] [오전 9:01] 첫 인사\n[가] [오전 9:02] 안녕'),'kakao');
assert.equal(invitedSimple.room.firstMessage.text,'첫 인사');assert.equal(E.statsCards(invitedSimple)[0].firstName,'나');
const statFixture=(rows, size=3)=>({
 room:{name:'통계 테스트'},people:Array.from({length:size},(_,i)=>'테스트 '+i),
 msgs:rows.map(([a,t,text])=>({a,t,type:'text',text}))
});
const poolFor=chat=>E.statCandidates(chat).pool;
const matching=(chat,kind)=>poolFor(chat).find(card=>card.kind===kind);
const stats=statFixture([
 [0,0,'가'.repeat(1001)], [1,1,'나'.repeat(1000)], [0,2,'이거 봐'],
 [1,3,'ㅋㅋ'], [1,3,'ㅋㅋㅋ'], [2,4,'ㅋㅋ'], [1,1444,'안녕'],
 [0,1445,'정산 총액 50,000원'], [0,1446,'정산 총액 50,000원'],
 [0,1447,'정산 인당 25,000원씩'], [0,1448,'정산 총액 10만원 취소']
]);
assert.equal(matching(stats,'longest').v,1000);
assert.equal(matching(stats,'drip').count,2);
assert.equal(Object.hasOwn(matching(stats,'drip'),'quote'),false);
const localDrip=E.statsCards(stats,E.compute(stats),{withDripQuote:true}).find(card=>card.kind==='drip');
assert.equal(localDrip.quote,'이거 봐');
const peakDay=E.statCandidates(stats).fixed.find(card=>card.kind==='peakPeriod');
assert.equal(peakDay.period,'day');
assert.deepEqual(Array.from(peakDay.days,day=>day.chars),[null,null,null,2011,46,null,null]);
assert.equal(matching(stats,'silence').minutes,1440);
assert.match(matching(stats,'silence').startLabel,/00:04$/);
assert.match(matching(stats,'silence').endLabel,/00:04$/);
assert.notEqual(matching(stats,'silence').startLabel,matching(stats,'silence').endLabel);
const settlement=matching(stats,'settlement');
assert.deepEqual([settlement.total,settlement.count,settlement.price],[50000,1,25000]);
assert.equal(JSON.stringify(settlement).includes('정산 총액'),false);
assert.equal(matching({...stats,people:[...stats.people,'넷']},'drip'),undefined);
assert.equal(matching(statFixture([[0,0,'농담'],[1,1,'ㅋㅋ']],2),'drip'),undefined);
const volume=statFixture(Array.from({length:120},(_,i)=>[i%3,i%60,'hello world']));
volume.msgs.sort((a,b)=>a.t-b.t);
assert.equal(matching(volume,'english'),undefined);
assert.ok(matching(volume,'hours'));
assert.equal(matching({...volume,msgs:volume.msgs.slice(1)},'hours'),undefined);
const photos=statFixture([[0,0,'첫 인사'],[1,1,'응']]);
photos.msgs.push({a:0,t:2,type:'photo',photoCount:99});
assert.equal(matching(photos,'photos'),undefined);
photos.msgs[2].photoCount=100;
assert.equal(matching(photos,'photos').total,100);
assert.equal(E.statCandidates(photos).fixed[2].stackMeters,3*0.0091);

console.log('invitation and emoticon exclusion fixtures passed');

// Sparse longer sessions must not suppress a qualifying shorter session.
// Cross midnight with 19 five-minute steps + duplicates at the last minute.
const midnightRows=['Date,User,Message'];
for(let i=0;i<13;i++)midnightRows.push('2026-01-01 '+String(Math.floor(i*10/60)).padStart(2,'0')+':'+String(i*10%60).padStart(2,'0')+':00,'+(i%2?'나':'가')+',긴 간격');
for(let i=0;i<19;i++){const mins=23*60+30+i*5,day=2+Math.floor(mins/1440),h=Math.floor(mins%1440/60),mi=mins%60;midnightRows.push('2026-01-0'+day+' '+String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')+':00,'+(i%2?'나':'가')+',대화');}
midnightRows.push('2026-01-03 01:00:00,나,마지막','2026-01-03 01:00:00,가,마지막');
const midnight=P.parse(mk(midnightRows.join('\n'),'chat.csv'),'kakao');
const continuousCard=E.statCandidates(midnight).pool.find(x=>x.kind==='continuous');
assert.equal(continuousCard.minutes,90);
assert.equal(continuousCard.count,21);
assert.equal(continuousCard.startLabel,'2026. 1. 2. 23:30');
assert.equal(continuousCard.endLabel,'2026. 1. 3. 01:00');
assert.equal(continuousCard.maxGap,5);
assert.equal(continuousCard.memberCount,2);
assert.equal(continuousCard.end-continuousCard.start,continuousCard.minutes);
const gapFixture={room:{name:'gap'},people:['가','나'],msgs:[]};
for(let i=0;i<20;i++)gapFixture.msgs.push({a:i%2,t:i*10,type:'text',text:'대화'});
gapFixture.msgs.push({a:0,t:201,type:'text',text:'다음 대화'});
const gapCard=E.statCandidates(gapFixture).pool.find(x=>x.kind==='continuous');
assert.equal(gapCard.minutes,190);assert.equal(gapCard.count,20);assert.equal(gapCard.maxGap,10);
console.log('longest conversation qualification, midnight and same-minute fixtures passed');

const averageChat={room:{name:'평균 비교'},people:['가','나'],msgs:[{a:0,t:0,type:'text',text:'시작'}]};
let averageTime=0;
for(let i=0;i<20;i++){
  averageTime+=5;averageChat.msgs.push({a:1,t:averageTime,type:'text',text:'답장'});
  averageTime+=i===19?200:1;averageChat.msgs.push({a:0,t:averageTime,type:'text',text:'답장'});
}
// Add same-sender messages on separate days to meet common eligibility without adding reply samples.
const replyPadding=[];
for(let d=1;d<=4;d++)for(let j=0;j<100;j++)replyPadding.push({a:d%2,t:d*1440+j,type:'text',text:'기록'});
const shortReplyChat={...averageChat,msgs:averageChat.msgs.slice(0,-2).concat(replyPadding)};
averageChat.msgs.push(...replyPadding);
const averageResult=E.runRecap(averageChat,ctx.window.TD,{serials:{},counter:0});
const averageRound=averageResult.battle.rounds.find(r=>r.k==='reply');
assert.equal(averageRound.a,219/20);assert.equal(averageRound.b,5);assert.equal(averageRound.res,'B');
assert.equal(averageRound.show(averageRound.a),'11분');
const averageSaved=E.snapshot(averageResult,E.statsCards(averageChat));
assert.equal(averageSaved.version,E.SNAPSHOT_VERSION);assert.equal(averageSaved.result.battle.rounds.find(r=>r.k==='reply').showA,'11분');
assert.equal(E.runRecap(shortReplyChat,ctx.window.TD,{serials:{},counter:0}).battle.rounds.find(r=>r.k==='reply').res,'skip');
console.log('1:1 arithmetic mean fixtures passed');

const shortFixture={room:{name:'단답 비율'},people:['가','나'],msgs:[]};
for(let d=0;d<3;d++)for(let a=0;a<2;a++)for(let j=0;j<50;j++){
 const text=j<(a?10:25)?'가 나 다 라 마':j<(a?30:35)?'가'.repeat(60):'가'.repeat(6);
 shortFixture.msgs.push({a,t:d*1440+a*60+j,type:'text',text});
}
shortFixture.msgs.push({a:0,t:3*1440,type:'photo',photoCount:1},{a:1,t:3*1440+1,type:'emoticon'});
const shortResult=E.runRecap(shortFixture,ctx.window.TD,{serials:{},counter:0});
const shortRound=shortResult.battle.rounds.find(r=>r.k==='long');
assert.equal(shortRound.shortA,50);assert.equal(shortRound.shortB,20);
assert.equal(shortRound.a,20);assert.equal(shortRound.b,40);assert.equal(shortRound.res,'B');
const shortSnap=E.snapshot(shortResult,E.statsCards(shortFixture));
assert.equal(shortSnap.result.battle.rounds.find(r=>r.k==='long').shortA,50);
assert.equal(shortSnap.result.battle.rounds.find(r=>r.k==='long').shortB,20);
const privacyCards=E.statCandidates(adaptive);
for(const c of privacyCards.fixed.concat(privacyCards.pool))for(const k of ['excerpt','word','domain'])assert.equal(Object.hasOwn(c,k),false);
for(const k of ['word','drip'])assert.equal(privacyCards.pool.some(c=>c.kind===k),true);
const localWord=E.statCandidates(adaptive,E.compute(adaptive),{withWord:true}).pool.find(c=>c.kind==='word');
assert.equal(typeof localWord.word,'string');
assert.equal(localWord.observedDays,1);
assert.equal(Object.hasOwn(E.snapshot(shortResult,[localWord]).cards[0],'word'),false);
assert.equal(Object.hasOwn(E.snapshot(shortResult,[localDrip]).cards[0],'quote'),false);
assert.deepEqual(Array.from(E.snapshot(shortResult,[peakDay]).cards[0].days,day=>day.chars),Array.from(peakDay.days,day=>day.chars));
const privacySnap=E.snapshot(shortResult,[{kind:'opening',excerpt:'PRIVATE_EXCERPT'},{kind:'word',word:'PRIVATE_WORD',count:12},{kind:'domain',domain:'PRIVATE_DOMAIN',count:5}]);
assert.equal(JSON.stringify(privacySnap.cards).includes('PRIVATE_'),false);
assert.equal(privacySnap.cards[1].count,12);
console.log('Claude handoff: short ratios and aggregate-only statistics passed');

const runsChat={room:{name:'연속 기록'},people:['가','나','다'],msgs:[]};
const observed=[0,1,2,5,6,7,8,9,10,11,12,40,41,56,63,70,77,84,91,98,105,112];
for(const day of observed)for(let j=0;j<10;j++)runsChat.msgs.push({a:0,t:day*1440+600+j,type:'text',text:'가 나 다'});
runsChat.msgs.push({a:1,t:112*1440+700,type:'photo',photoCount:1});
assert.equal(JSON.stringify(E.compute(runsChat).room.dayRuns),JSON.stringify([[0,3],[5,8],[40,2],[56,1],[63,1],[70,1],[77,1],[84,1],[91,1],[98,1],[105,1],[112,1]]));
const runsCards=E.statsCards(runsChat),peakRun=runsCards.find(c=>c.kind==='peakPeriod');
assert.equal(peakRun.monthlyChars.length,12);
assert.equal(JSON.stringify(peakRun.monthlyChars),JSON.stringify([330,90,120,120,0,0,0,0,0,0,0,0]));
assert.equal(peakRun.monthlyChars.reduce((a,b)=>a+b,0),peakRun.totalChars);
const runsSnap=E.snapshot(E.runRecap(runsChat,ctx.window.TD,{serials:{},counter:0}),runsCards);
assert.equal(runsSnap.version,E.SNAPSHOT_VERSION);
assert.equal(JSON.stringify(runsSnap.cards.find(c=>c.kind==='peakPeriod').monthlyChars),JSON.stringify(peakRun.monthlyChars));
console.log('day runs and monthly character aggregates passed');

// HTML is inert, chronological and supports both known Meta layout families.
const metaBlock=(sender,date,body)=>'<div class="_a6-g"><div class="_a6-h _a6-i">'+sender+'</div><div class="_a6-p">'+body+'</div><div class="_a6-o"><div class="_a72d">'+date+'</div></div></div>';
const metaPage=(title,body)=>'<!DOCTYPE html><html><head><title>'+title+'</title><style>.x{color:red}</style></head><body>'+body+'</body></html>';
const meta1=metaPage('우리 &amp; 방',metaBlock('나','Jan 2, 2026 9:01:10am','<a href="photos/1.jpg"><img src="photos/1.jpg"></a><img src="photos/2.jpg">')+metaBlock('가','Jan 2, 2026 9:00:55am','<div>안녕 &amp; &#x1f600;<br>두번째 줄</div><script>bad()</script>'));
const meta2=metaPage('우리 &amp; 방',metaBlock('나','2026년 1월 2일 오전 9:00:05','먼저')+metaBlock('가','Dec 31, 2025 11:59:59pm','과거'));
const metaChat=P.parse([{name:'message_1.html',text:meta1},{name:'message_2.html',text:meta2}],'auto');
assert.equal(metaChat.room.name,'우리 & 방');
assert.equal(metaChat.room.firstMessage.text,'과거');
assert.equal(metaChat.msgs.length,3);
assert.equal(metaChat.msgs[0].text,'먼저');
assert.equal(metaChat.msgs[1].text,'안녕 & 😀\n두번째 줄');
assert.equal(metaChat.msgs[2].photoCount,2);
assert.equal(metaChat.msgs[2].type,'photo');
const newMetaBlock=(sender,date,body)=>'<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2 class="_3-95 _2pim _a6-h _a6-i">'+sender+'</h2><div class="_3-95 _a6-p">'+body+'</div><div class="_3-94 _a6-o">'+date+'</div></div>';
const notice='<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"> <h2 class="_a6-h">일부 메시지를 볼 수 없습니다.</h2> </div>';
const directDate=newMetaBlock('가','Jan 2, 2026 9:00:55 am','나중에');
const directDate2=newMetaBlock('나','Jan 2, 2026 9:00:10 am','먼저');
const directChat=P.parse(mk(metaPage('합성 방',notice+directDate+directDate2+notice),'message_1.html'),'instagram');
assert.deepEqual(directChat.msgs.map(m=>m.text),['먼저','나중에']);
assert.equal(directChat.room.firstMessage.text,'먼저');
assert.equal(P.parse(mk(metaPage('합성 방',directDate+directDate2+
  newMetaBlock('가','invalid timestamp','읽어야 하는 메시지')),'message_1.html'),'instagram').msgs.length,2);
assert.throws(()=>P.parse(mk(metaPage('합성 방',directDate+
  newMetaBlock('가','invalid timestamp','x')+newMetaBlock('나','invalid timestamp','y')),'message_1.html'),'instagram'),/구조 또는 날짜/);
const legacyBlock=(sender,date,body)=>'<div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder"><div class="_3-96 _2pio _2lek _2lel">'+sender+'</div><div class="_3-96 _2let">'+body+'</div><div class="_3-94 _2lem">'+date+'</div></div>';
const legacy=P.parse(mk(metaPage('Legacy',legacyBlock('A','2 January 2026, 9:00 AM','<div>문자</div>')+legacyBlock('B','2 January 2026, 9:01 AM','<img src="stickers/abc.webp">')),'message_1.html'),'instagram');
assert.equal(legacy.msgs[1].type,'emoticon');
const asset=P.parse(mk(metaPage('Media',metaBlock('A','Jan 2, 2026 9:00 am','<a href="https://example.org/photos/1">link</a>')+metaBlock('B','Jan 2, 2026 9:01 am','<video src="videos/1.mp4"></video>')),'message_1.html'),'instagram');
assert.equal(asset.msgs[0].type,'text');assert.equal(asset.msgs[1].photoCount,0);assert.equal(asset.msgs[1].type,'photo');
assert.throws(()=>P.parse(mk('<html><p>unrelated</p></html>','message_1.html'),'instagram'));
assert.throws(()=>P.parse([{name:'message_1.html',text:meta1},{name:'message_2.html',text:metaPage('Other room',metaBlock('A','Jan 2, 2026 9:00am','x'))}],'instagram'));
assert.throws(()=>P.parse([{name:'message_1.html',text:meta1},{name:'message_1.html',text:meta2}],'instagram'));
assert.throws(()=>P.parse([{name:'message_1.html',text:meta1},{name:'message_2.json',text:'{}'}],'instagram'));
assert.throws(()=>P.parse(mk(meta1,'message_1.html'),'kakao'));
console.log('Instagram HTML parser fixtures passed');

/* 카카오톡 방 이름 */
const kBody='2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 반가워\n';
const kRoom=(text,name)=>P.parse(mk(text,name),'kakao').room.name;
assert.equal(kRoom('﻿지우 님과 카카오톡 대화\n저장한 날짜 : 2026-01-03 10:00:00\n\n'+kBody),'지우');
assert.equal(kRoom('야식 원정대 6 님과 카카오톡 대화\n저장한 날짜 : 2026년 1월 3일 오전 10:00\n\n'+kBody,'KakaoTalk_20260103_1000_12_345_group.txt'),'야식 원정대');
assert.equal(kRoom('방 2 님과 카카오톡 대화\n'+kBody),'방 2');
assert.equal(kRoom('가, 나, 다, 라 님과 카카오톡 대화\n'+kBody),'가, 나 외 2명');
assert.equal(kRoom('KakaoTalk Chats with Jiwoo\nDate Saved : 2026-01-03 10:00:00\n\n'+kBody),'Jiwoo');
assert.equal(kRoom(kBody,'KakaoTalk_20260102_0930_12_345_group.txt'),'가 · 나');
assert.equal(kRoom(kBody,'Talk_2026.1.2 09:30-1.txt'),'가 · 나');
assert.equal(kRoom(kBody,'대학 동기.txt'),'대학 동기');
assert.equal(kRoom(kBody+'2026년 1월 2일 오전 9:02, 다 : 나도\n','KakaoTalk_Chats_2026-01-03_10.00.00.txt'),'가, 나 외 1명');
assert.equal(kRoom('Date,User,Message\n2026-01-02 09:00:00,가,안녕\n2026-01-02 09:01:00,나,반가워','KakaoTalk_Chat_우리 가족_2026-01-03-10-00-00.csv'),'우리 가족');
assert.equal(P.kakaoFileName('KakaoTalk_Chat_야식 원정대.txt'),'야식 원정대');
console.log('KakaoTalk room name fixtures passed');
