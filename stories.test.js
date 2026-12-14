'use strict';

const assert=require('node:assert/strict');
const Engine=require('./engine');
const Stories=require('./stories');
const Parser=require('./parse');
global.window={}; require('./data');
const {SPEC,TD}=window; delete global.window;

const day=(month,n)=>(Date.UTC(2026,month-1,n)-Date.UTC(2026,0,1))/86400000;
const message=(a,t,text)=>({a,t,type:'text',text});

function fixture({singleSpike=false}={}){
  const chat={room:{name:'합성 결산'},people:['표본 A','표본 B','표본 C'],msgs:[message(2,day(10,31)*1440,'PRIVATE_SENTINEL')]};
  for(const month of [11,12])for(let d=1;d<=21;d++){
    const start=day(month,d)*1440+600;
    const count=month===11?5:singleSpike?(d===8?140:5):15;
    for(let i=0;i<count;i++)chat.msgs.push(message(0,start+i*14,i%3===0?'ㅇㅇ~':i%3===1?'ㄱㄱ':'ㅇㅇ'));
    for(let i=0;i<6;i++)chat.msgs.push(message(1,start+i*50+2,(d<=8?'맥주 이야기':'관측용 표본 메시지')+(i%2?'????':'~~~')));
    if(d===3)chat.msgs.push(message(0,start+500,'가'.repeat(846)));
  }
  const peak=day(12,21)*1440+1220;
  for(let i=0;i<32;i++)chat.msgs.push(message(0,peak+i%6,'ㅇㅇ'));
  chat.msgs.sort((a,b)=>a.t-b.t);
  return chat;
}

function regression(){
  const chat=fixture(),computed=Engine.compute(chat);
  const story=Stories.analyze(chat,computed);
  const find=id=>story.evals.find(e=>e.s.id===id&&e.target===0);
  assert.equal(story.complete,true);
  assert.equal(find('S06').s.name,'846자 말풍선 증축 허가서');
  assert.match(find('S06').s.copy,/다섯 글자 이내/);
  assert.equal(find('S13').s.name,'12월 대화 폭주 고발장');
  assert.equal(find('S14').s.name,'12월 수다 이월분 신고 접수증');
  assert.match(find('S14').stats[0][1],/각 월 1~20일/);
  assert.equal(find('S05'),undefined,'the short baseline already appears in the long-message story');
  const spike=fixture({singleSpike:true});
  assert.ok(!Stories.analyze(spike,Engine.compute(spike)).evals.some(e=>e.s.id==='S14'&&e.target===0));
  const cutoff=Stories.analyze(chat,computed,{deadline:1,now:()=>1});
  assert.deepEqual(cutoff,{evals:[],complete:false});
  let timeChecks=0;
  assert.deepEqual(Stories.analyze(chat,computed,{deadline:1,now:()=>timeChecks++>=1?1:0}),{evals:[],complete:false});

  const db={serials:{},counter:0};
  const result=Engine.run(chat,SPEC,TD,db,{computed,stories:story.evals});
  const before=Object.keys(db.serials);
  assert.ok(before.every(key=>key.startsWith(result.fp+'|room|')||key.startsWith(result.fp+'|pair|')));
  assert.ok(result.people.every(p=>p.automatic.length===0&&p.fallback==null));
  const frozen=Engine.snapshot(result,Engine.statsCards(chat,computed)).result;
  assert.equal(frozen.deferred,true);
  assert.ok(!JSON.stringify(frozen).includes('PRIVATE_SENTINEL'));
  assert.ok(!JSON.stringify(frozen).includes('가'.repeat(100)));
  assert.throws(()=>Engine.issuePerson(frozen,TD,db,null),/사람을 선택/);
  const a=Engine.issuePerson(frozen,TD,db,0);
  assert.ok(a.automatic.length>=3);
  assert.ok(a.automatic.every(card=>card.main.target===0));
  assert.equal(new Set(a.automatic.map(card=>card.main.s.category)).size,a.automatic.length);
  const selected=Object.keys(db.serials).filter(key=>!before.includes(key));
  assert.ok(selected.every(key=>key.startsWith(result.fp+'|표본 A|')));
  assert.deepEqual(Engine.issuePerson(frozen,TD,db,0).automatic.map(c=>c.look.serial),a.automatic.map(c=>c.look.serial));

  assert.deepEqual(Engine.issuerOptions(frozen,db),[]);
  const bOptions=Engine.issuerOptions(frozen,db,1);
  const aOptions=Engine.issuerOptions(frozen,db,0);
  assert.ok(bOptions.length&&bOptions.every(option=>option.candidates.every(c=>c.person===1)));
  assert.ok(aOptions.every(option=>option.candidates.every(c=>c.person===0)));
  const mutuallyApplicable=bOptions.find(option=>aOptions.some(aOption=>aOption.issuer===option.issuer));
  assert.ok(mutuallyApplicable,'both people can apply separately to the same issuer');
  const issuer=mutuallyApplicable.issuer;
  assert.throws(()=>Engine.applyIssuer(frozen,TD,db,issuer),/자격자/);
  assert.ok(Engine.applyIssuer(frozen,TD,db,issuer,1).every(card=>card.person===1));
  assert.ok(Engine.applyIssuer(frozen,TD,db,issuer,0).every(card=>card.person===0));
  assert.equal(db.applications[frozen.fp][issuer].length,2);
  const fallback=Engine.issuePerson(frozen,TD,db,2);
  assert.equal(fallback.fallback.title,'대화 참여 인증서');
  assert.equal(fallback.automatic.length,0);
  console.log('Statistical stories, dynamic titles, deadline fallback, aggregate-only snapshots and recipient-scoped issuance passed');
}

function parsedKakaoReply(){
  const rows=['Date,User,Message','2026-10-31 18:00:00,표본 A,관측 시작'];
  const at=(month,d,h,m)=>`2026-${month}-${String(d).padStart(2,'0')} ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00`;
  for(const month of [11,12])for(let d=1;d<=19;d++){
    for(let h=9;h<=15;h++){
      rows.push(at(month,d,h,0)+',표본 B,관측 발신');
      rows.push(at(month,d,h,month===11?12:2)+',표본 A,관측 교대');
    }
  }
  const chat=Parser.parse([{name:'합성 카카오톡.csv',text:rows.join('\n')}],'kakao');
  const story=Stories.analyze(chat,Engine.compute(chat)).evals.find(e=>e.target===0&&e.s.id==='S15');
  assert.equal(story.s.name,'12월 회신 지연 정산서');
  assert.equal(story.stats[1][1],'12분');
  assert.equal(story.stats[2][1],'2분');
  assert.match(story.s.copy,/발신자가 바뀐 간격/);
  const group=fixture(),start=group.msgs.at(-1).t+200;
  group.msgs.push(message(0,start,'PRIVATE_JOKE'),message(1,start+1,'ㅋㅋ'),message(1,start+1,'ㅋㅋ'));
  assert.ok(!Stories.analyze(group,Engine.compute(group)).evals.some(e=>e.s.id==='S07'));
  group.msgs.push(message(2,start+2,'ㅋㅋ'));
  const laugh=Stories.analyze(group,Engine.compute(group)).evals.find(e=>e.s.id==='S07');
  assert.equal(laugh.s.name,'2인 웃음 유발 공로상');
  assert.ok(!JSON.stringify(laugh).includes('PRIVATE_JOKE'));
}

function benchmark(){
  for(const count of [15101,100000,300000]){
    const names=Array.from({length:16},(_,i)=>'합성 '+i),rows=['Date,User,Message'];
    for(let i=0;i<count;i++){
      const t=Math.floor(i*360*1440/count);
      const stamp=new Date(Date.UTC(2026,0,1)+t*60000).toISOString().slice(0,19).replace('T',' ');
      rows.push([stamp,names[i%names.length],i%101===0?'가'.repeat(500):i%9===0?'ㅋㅋ':'합성 분석 표본입니다.'].join(','));
    }
    const files=[{name:'합성 성능 표본.csv',text:rows.join('\n')}];
    const timings=[];
    let stories;
    for(let trial=0;trial<3;trial++){
      const start=performance.now();
      const chat=Parser.parse(files,'kakao');
      const afterParse=performance.now(),computed=Engine.compute(chat);
      const cards=Engine.statsCards(chat,computed),afterStats=performance.now();
      stories=Stories.analyze(chat,computed,{deadline:start+9000});
      const afterStory=performance.now();
      Engine.snapshot(Engine.run(chat,SPEC,TD,{counter:0,serials:{}},{computed,stories:stories.evals}),cards);
      timings.push({parse:afterParse-start,stats:afterStats-afterParse,story:afterStory-afterStats,total:performance.now()-start});
    }
    const median=key=>Math.round(timings.map(t=>t[key]).sort((a,b)=>a-b)[1]);
    assert.equal(stories.complete,true);
    console.log(`${count} messages: parse ${median('parse')} ms, core + statistics ${median('stats')} ms, stories ${median('story')} ms, total ${median('total')} ms; ${stories.evals.length} candidates`);
  }
}

regression();
parsedKakaoReply();
if(process.argv.includes('--benchmark'))benchmark();
