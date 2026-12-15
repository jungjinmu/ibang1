/* Convert local exchange evidence to cards. Quotes are handed off separately from the snapshot. */
(function (root) {
  'use strict';
  const selector=typeof module!=='undefined'&&module.exports?require('./scene-selector'):root.SceneSelector;
  const base=Date.UTC(2026,0,1);
  const dateFor=m=>new Date(base+m.t*60000+(m.second||0)*1000).toISOString().slice(0,19).replace('T',' ');
  const rules={
    short_reply_exchange:['C01','reply','질문에 두 글자로 답한 뒤 질문자가 같은 표현을 다시 언급한 장면',
      '속기록은 두 글자, 심사평은 그보다 길었습니다.','질문은 정식 안건이었고, 답변서는 두 글자였습니다.'],
    payment_bargain:['C04','setup','비용 언급 뒤 다른 참여자의 송금 제안과 최초 발신자의 대안 제시',
      '송금으로 끝날 줄 알았는데, 정산 창구에서 협상 테이블이 열렸습니다.','돈을 보내겠다는 사람과 다른 걸 받겠다는 사람이 만났습니다.'],
    prediction_callback:['C05','setup','대화량 예고 뒤 같은 사람이 8시간 이내 대화량을 다시 언급한 기록',
      '예보와 후속 관측을 한 사람이 처리했습니다. 기상청보다 결재가 빨랐습니다.','채팅방 예보를 냈고, 현장 중계까지 맡았습니다.'],
    technical_analogy:['C02','payoff','취침·기상 시각을 함께 말한 뒤 다른 참여자가 기술 용어로 받아친 장면',
      '수면 상담인 줄 알았는데 풀이 과정이 제출됐습니다.','자는 시간만 말했는데 전공 과목이 열렸습니다.'],
    story_reversal:['C07','payoff','한 참여자의 이야기 뒤 다른 참여자가 자기 예상과 달랐다는 반응을 남긴 장면',
      '듣는 쪽은 이미 결말을 정해 뒀고, 말하는 쪽은 다른 장르를 준비해 왔습니다.','도입부에서 장르를 골랐다가 결말에서 다시 선택했습니다.'],
    guess_and_reveal:['C08','setup','퀴즈 제안에 다른 참여자가 응답한 뒤 제안자가 답을 공개한 장면',
      '출제와 채점을 한 사람이 맡았습니다. 이의신청도 같은 창구입니다.','채팅방에서 문제를 냈고 출제자가 정답 발표까지 직접 진행했습니다.'],
    game_detour:['C08','setup','게임 제안 뒤 다른 안건이 등장하고 대화 중 시작을 다시 확인한 장면',
      '게임은 대기 중인데 회의 안건만 하나 늘었습니다.','시작 버튼을 누르기 전에 사전 회의가 열렸습니다.'],
    travel_mishap:['C09','setup','역이나 정류장을 놓친 뒤 같은 사람이 이동 경과를 전한 장면',
      '정류장 하나를 지나쳤고, 채팅방에는 후속 속보가 도착했습니다.','내릴 곳은 놓쳤지만 경과 보고는 제때 올라왔습니다.'],
    meeting_found:['C11','payoff','도착을 알린 뒤 위치 확인을 거쳐 서로를 찾았다는 메시지가 나온 장면',
      '도착은 했습니다. 동행이 로딩되기까지 위치 확인이 한 번 더 필요했습니다.','둘 다 도착했는데 서로를 찾는 데 한 라운드가 더 필요했습니다.'],
    preference_and_opposition:['C12','setup','같은 날 조식의 중요성을 말한 뒤 조식을 포기하거나 제외하자는 말이 나온 장면',
      '숙소를 고르다가 조식 안건이 본회의에 올라갔습니다.','찬성 측은 조식을 챙겼고, 반대 측은 조식 없는 일정표를 냈습니다.'],
    study_day_meal_plan:['C13','setup','시험 자료를 보낸 사람이 같은 날 식사를 먼저 하고 공부하자는 계획을 말한 장면',
      '공부 계획은 접수됐습니다. 첫 과목은 일단 밥이었습니다.','시험 자료는 도착했고, 첫 일정은 식사로 배정됐습니다.'],
    appointment_revision:['C14','reply','시간을 정한 뒤 상대가 변경을 제안하고 최초 제안자가 수락',
      '약속 시간을 정하고 바로 정정 공고가 나갔습니다.'],
    recommendation_reversed:['C15','setup','추천에 이의가 들어온 뒤 추천자가 자신의 제안을 거둔 장면',
      '추천했던 사람이 철회 공지까지 직접 맡았습니다.'],
    milestone_logistics:['C16','payoff','기념일을 언급한 사람이 같은 날 교환권의 만료·미사용·환불을 언급',
      '기념일 얘기는 끝나지 않았는데 교환권 쪽은 먼저 결산에 들어갔습니다.']
  };
  const labels={
    short_reply_exchange:['두 글자 결재 과정',{setup:'질문',reply:'두 글자 답변',payoff:'상대의 심사평'}],
    payment_bargain:['송금 협상 기록',{setup:'비용 언급',reply:'송금 제안',payoff:'새 거래 조건',reaction:'후속 반응'}],
    prediction_callback:['예보와 현장 중계',{setup:'대화량 예고',payoff:'후속 관측',reaction:'후속 반응'}],
    technical_analogy:['수면 보고의 전공 과목',{setup:'수면 보고',payoff:'기술 용어 등장',reaction:'후속 반응'}],
    story_reversal:['예상이 깨진 순서',{setup:'이야기 도입',payoff:'실제 전개',reaction:'예상과 달랐다는 반응'}],
    guess_and_reveal:['출제부터 정답 공개까지',{setup:'퀴즈 출제',reply:'다른 참여자의 응답',payoff:'출제자의 답',reaction:'후속 반응'}],
    game_detour:['게임 시작 대기표',{setup:'게임 제안',reply:'다른 안건',payoff:'시작 재확인',reaction:'후속 반응'}],
    travel_mishap:['정류장 속보',{setup:'정류장을 놓침',payoff:'이동 경과',reaction:'후속 반응'}],
    meeting_found:['도착부터 발견까지',{setup:'도착 메시지',reply:'위치 확인',payoff:'서로를 발견'}],
    preference_and_opposition:['조식 안건 진행표',{setup:'조식 찬성',payoff:'조식 제외 제안'}],
    study_day_meal_plan:['공부 계획의 첫 일정',{setup:'시험 자료',payoff:'밥부터 먹자는 계획'}],
    appointment_revision:['약속 정정 이력',{setup:'처음 시간',reply:'변경 제안',payoff:'수정안 수락'}],
    recommendation_reversed:['추천 철회 기록',{setup:'추천',reply:'이의 제기',payoff:'추천 철회'}],
    milestone_logistics:['기념일부터 환불 문의까지',{setup:'기념일 언급',payoff:'교환권 후속 기록',reaction:'후속 반응'}]
  };

  // Secondary recipients also spoke at a decisive beat. The caption follows their role in the exchange.
  const supportingRole={short_reply_exchange:'payoff',payment_bargain:'reply',technical_analogy:'setup',meeting_found:'setup',
    story_reversal:'reaction',preference_and_opposition:'payoff',appointment_revision:'setup'};
  const inlineQuote=value=>{
    const clean=value.trim().replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+82[- ]?|0)1[016789][- ]?\d{3,4}[- ]?\d{4}/giu,'[가림]')
      .replace(/\s+/g,' ').replace(/[「」]/g,'');
    const chars=Array.from(clean);
    return '「'+chars.slice(0,45).join('')+(chars.length>45?'…':'')+'」';
  };
  function localCitation(kind,quotes,role) {
    const q=Object.fromEntries(quotes.map(({role,text})=>[role,inlineQuote(text)]));
    const {setup,reply,payoff,reaction}=q;
    if(!setup||!payoff)return null;
    switch(kind){
      case 'short_reply_exchange':return reply&&(role==='reply'
        ? setup+'에 '+reply+'로 끝냈습니다. 답은 두 글자였는데 상대 심사평은 '+payoff+'까지 갔습니다.'
        : reply+'라는 답에 '+payoff+'로 심사평을 남겼습니다. 답변보다 심사평이 길었습니다.');
      case 'payment_bargain':return reply&&(role==='reply'
        ? setup+'에 '+reply+'라며 돈을 내겠다고 했지만, 돌아온 답은 '+payoff+'. 돈 내는 쪽이 설득까지 해야 했습니다.'
        : setup+'에서 '+reply+'까지 나왔는데 '+payoff+'로 거래 조건을 바꿨습니다. 송금 버튼은 아직 대기 중입니다.');
      case 'technical_analogy':return role==='payoff'
        ? setup+'에 내놓은 해설은 '+payoff+'. 수면 보고에 풀이 과정까지 붙었습니다.'
        : setup+'라는 수면 보고가 '+payoff+'라는 해설을 받았습니다. 자고 일어났더니 전공 수업이 열렸습니다.';
      case 'meeting_found':return reply&&(role==='payoff'
        ? setup+' 이후 '+reply+'가 오갔고, '+payoff+'로 출석 체크를 끝냈습니다.'
        : setup+'라고 도착을 알렸는데 '+reply+'부터 다시 시작했습니다. 출석부는 '+payoff+'에서 닫혔습니다.');
      case 'story_reversal':return reaction
        ? (role==='reaction'?reaction+'라며 기대를 털어놨습니다. 실제로 도착한 결말은 '+payoff+'.':setup+'로 이야기를 열고 '+payoff+'로 끝냈습니다. 관객 평은 '+reaction+'.')
        : null;
      case 'guess_and_reveal':return setup+(reply?'에 '+reply+'가 접수됐고, ':'에서 시작한 문제에 ')+'출제자가 '+payoff+'를 공개했습니다. 채점 권한까지 한 손에 쥐었습니다.';
      case 'game_detour':return reply&&setup+'로 게임을 열려다 '+reply+'가 끼어들었습니다. 결국 '+payoff+'. 시작 버튼 누르기가 첫 문제였습니다.';
      case 'travel_mishap':return setup+' 이후 속보는 '+payoff+'. 정류장은 놓쳤고 후속 보도는 챙겼습니다.';
      case 'prediction_callback':return setup+'로 예보를 내고 '+payoff+'로 후속 관측까지 직접 맡았습니다.';
      case 'preference_and_opposition':return setup+'로 조식 안건이 올라갔습니다. 후속 발언은 '+payoff+'. 호텔보다 먼저 조식이 심사대에 올랐습니다.';
      case 'study_day_meal_plan':return setup+'를 올린 뒤 '+payoff+'로 일정이 정리됐습니다. 공부 계획표의 첫 칸부터 구체적이었습니다.';
      case 'appointment_revision':return reply&&setup+'가 최초 공지였습니다. '+reply+'가 들어오고 '+payoff+'로 개정안이 통과됐습니다.';
      case 'recommendation_reversed':return reply&&setup+'를 추천했다가 '+reply+'를 듣고 '+payoff+'. 추천부터 철회까지 한 창구에서 처리했습니다.';
      case 'milestone_logistics':return setup+'로 기념일 얘기를 시작했고, 후속 보고는 '+payoff+'. 축하와 정산이 같은 날 접수됐습니다.';
      default:return null;
    }
  }
  const preferredLines={
    short_reply_exchange:{setup:/[?？]|(?:돼|될까|어때)\s*$/u},
    payment_bargain:{setup:/\d[\d,.]*\s*(?:만\s*)?원|정산|택시비/u,reply:/보내|송금|이체|입금/u,payoff:/말고|필요\s*없|대신|조건/u},
    meeting_found:{setup:/도착|다\s*왔|내렸/u,reply:/어디|어딘|어딨|안\s*보여/u,payoff:/봤|봣|찾았|찾음|만났|보인다/u},
    technical_analogy:{setup:/시에?\s*(?:자|잤)/u,payoff:/평행\s*이동|동형\s*사상|시차|리셋|수렴|좌표|공식|타임\s*슬립/u},
    guess_and_reveal:{payoff:/정답|사실|땡|틀렸|맞았/u},
    travel_mishap:{payoff:/다음|와\s*버림|돌아가|걸어가야/u}
  };

  function factsFor(scene, rows) {
    const get=id=>rows.get(id);
    const role=ids=>ids?.map(get).find(Boolean);
    const start=role(scene.beats.setup),end=role(scene.beats.payoff);
    const stats=start&&end?[
      ['대화 날짜',[...new Set([start[1].slice(0,10),end[1].slice(0,10)])].join(' · ')],
      ['장면 경과',duration(Date.parse(end[1].replace(' ','T')+'Z')-Date.parse(start[1].replace(' ','T')+'Z'))]
    ]:[];
    const active=new Set(Object.values(scene.beats).flat().map(id=>get(id)?.[2]).filter(Boolean));
    stats.push(['장면 참여 인원',active.size+'명'],['확인한 메시지',scene.rowIds.length]);
    const steps=Object.keys(labels[scene.kind][1]).filter(key=>role(scene.beats[key]));
    const quotes=steps.flatMap(key=>{
      const sources=scene.beats[key].map(get).filter(Boolean);
      const cue=preferredLines[scene.kind]?.[key];
      const source=(cue&&sources.find(row=>cue.test(row[3])))||(key==='payoff'||key==='reaction'?sources.at(-1):sources[0]);
      const text=Array.from(source[3].trim());
      return text.length?[{role:key,text:text.length>140?text.slice(0,140).join('')+'…':text.join(''),at:source[1].slice(5,19)}]:[];
    });
    return {stats,steps,quotes};
  }

  function duration(ms) {
    if(ms<60000)return Math.max(0,Math.round(ms/1000))+'초';
    const mins=Math.floor(ms/60000);
    return mins<60?mins+'분':Math.floor(mins/60)+'시간'+(mins%60?' '+mins%60+'분':'');
  }

  function fromChat(chat, options) {
    const rows=[];
    for(const [i,m] of chat.msgs.entries()){
      if((i&1023)===0&&options.now()>=options.deadline)return [];
      const text=m.type==='text'?m.text:m.attachment;
      if(!text)continue;
      rows.push([i,dateFor(m),'P'+(m.a+1),text]);
    }
    const result=selector.rankScenes(rows,options);
    if(!result.complete)return [];
    const index=new Map(rows.map(row=>[row[0],row]));
    const order=[...new Set([...result.shortlist,...result.ranked])],found=new Map();
    for(const [i,scene] of order.entries()){
      if((i&127)===0&&options.now()>=options.deadline)break;
      const rule=rules[scene.kind];
      if(!rule)continue;
      const [award,targetRole,criterion,...copy]=rule;
      const seen=new Set();
      let facts;
      for(const role of [targetRole,supportingRole[scene.kind]].filter(Boolean)){
        const key=scene.beats[role]?.[0],target=chat.msgs[key]?.a;
        if(!Number.isInteger(target)||seen.has(target))continue;
        seen.add(target);
        const slot=award+'/'+target;
        const score=.86+.13*scene.score/55-(role===targetRole?0:.025);
        if(found.get(slot)?.score>=score)continue;
        facts??=factsFor(scene,index);
        found.set(slot,{award,target,score,sequence:scene.rowIds[0],rank:i+1,criterion,copy:copy[key%copy.length],
          sceneType:scene.kind,citation:localCitation(scene.kind,facts.quotes,role),rows:scene.rowIds,...facts});
      }
    }
    return [...found.values()];
  }

  const aiKinds={
    C01:['short_reply_exchange'], C02:['technical_analogy'], C04:['payment_bargain'],
    C05:['prediction_callback'], C06:['meeting_found'], C07:['story_reversal','technical_analogy'],
    C08:['game_detour','guess_and_reveal']
  };

  function memeEvidence(card, rows) {
    const term=card.quote?.trim();
    if(!term||!/^[가-힣ㄱ-ㅎㅏ-ㅣ]{2,12}$/u.test(term))return null;
    const uses=rows.filter(row=>row[3].trim()===term);
    const days=new Set(uses.map(row=>row[1].slice(0,10)));
    const actors=new Set(uses.map(row=>row[2]));
    if(uses.length<5||days.size<3||actors.size<2)return null;
    const own=uses.filter(row=>card.recipients.includes(row[2])).length;
    if(own<2)return null;
    return {sceneType:'meme_usage',criterion:'같은 표현을 2명 이상이 서로 다른 3일 이상에 총 5회 이상 보냈고 수상자가 2회 이상 사용',
      stats:[['대화 날짜',card.dates.join(' · ')],['같은 표현이 나온 횟수',uses.length],['사용한 사람',actors.size+'명'],
        ['수상자 사용',own],['사용일',days.size+'일']]};
  }

  function enrichAI(cards, rows) {
    const result=selector.rankScenes(rows,{deadline:performance.now()+1500});
    if(!result.complete)return cards;
    const index=new Map(rows.map(row=>[row[0],row]));
    return cards.map(card=>{
      if(!card.quote||!aiKinds[card.award])return card;
      const meme=card.award==='C02'&&memeEvidence(card,rows);
      if(meme)return {...card,evidence:meme};
      const matches=rows.filter(row=>card.dates.includes(row[1].slice(0,10))&&row[3].includes(card.quote));
      const exact=matches.filter(row=>row[3]===card.quote);
      const anchors=exact.length?exact:matches;
      if(anchors.length!==1)return card;
      const id=anchors[0][0];
      const candidate=result.ranked.find(scene=>aiKinds[card.award].includes(scene.kind)&&
        Object.values(scene.beats).some(ids=>ids.includes(id)));
      if(!candidate)return card;
      return {...card,evidence:{sceneType:candidate.kind,criterion:rules[candidate.kind][2],...factsFor(candidate,index)}};
    });
  }

  function writingPacket(chat, windows, prepare) {
    const used=new Set(), leaders=[], rest=[], rows=new Map(), accepted=[];
    const limit=32_000, encoder=new TextEncoder();
    let bytes=0;
    for(const scene of windows){
      const list=used.has(scene.target)?rest:leaders;
      list.push(scene);
      used.add(scene.target);
    }
    for(const scene of leaders.concat(rest)){
      if(accepted.length>=16)break;
      const add=[];
      for(const id of scene.rows){
        if(rows.has(id))continue;
        const m=chat.msgs[id], source=m.type==='text'?m.text:m.attachment;
        if(source)add.push([id,[dateFor(m),chat.people[m.a],Array.from(source.trim()).slice(0,400).join('')]]);
      }
      const cost=add.reduce((total,[,row])=>total+encoder.encode(JSON.stringify(row)).length+1,0);
      if(bytes+cost>limit)continue;
      for(const [id,row] of add)rows.set(id,row);
      bytes+=cost;
      accepted.push(scene);
    }
    const ids=[...rows.keys()].sort((a,b)=>a-b);
    const prepared=prepare([['Date','User','Message'],...ids.map(id=>rows.get(id))],{participantNames:chat.people});
    if(!prepared)return null;
    const original=new Map(ids.map((id,i)=>[i+1,id]));
    return {...prepared,original,accepted};
  }

  function assignDrafts(cards, input) {
    const citations={};
    for(const card of cards){
      if(!card.quote||!card.citation)continue;
      const matches=input.packet.messages.filter(row=>card.dates.includes(row[1].slice(0,10))&&row[3].includes(card.quote));
      const exact=matches.filter(row=>row[3]===card.quote);
      const anchors=exact.length?exact:matches;
      if(anchors.length!==1)continue;
      const id=input.original.get(anchors[0][0]);
      const award=card.award==='C06'?'C11':card.award;
      for(const scene of input.accepted){
        if(scene.award!==award||!scene.rows.includes(id)||!card.recipients.includes('P'+(scene.target+1)))continue;
        const key=scene.award+'/'+scene.target;
        citations[key]??=card.citation;
      }
    }
    return citations;
  }

  const api={fromChat,enrichAI,writingPacket,assignDrafts,labels};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SceneAwards=api;
})(typeof self!=='undefined'?self:globalThis);
