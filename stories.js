/* Local annual highlights. Evidence consists of counts and timestamps, never excerpts. */
(function (root) {
  'use strict';

  const DAY=1440, START=Date.UTC(2026,0,1), MS_DAY=86400000;
  const date=day=>new Date(START+day*MS_DAY);
  const dayOf=t=>Math.floor(t/DAY);
  const monthOf=day=>date(day).getUTCMonth()+1;
  const monthStart=month=>(Date.UTC(2026,month-1,1)-START)/MS_DAY;
  const clock=t=>String(Math.floor(t%DAY/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  const when=t=>{const d=date(dayOf(t));return `${d.getUTCMonth()+1}월 ${d.getUTCDate()}일 ${clock(t)}`;};
  const percent=x=>Math.round(x*100)+'%';
  const ratio=(a,b)=>b?a/b:0;
  const round=x=>Math.round(x*10)/10;
  const median=values=>{
    const ordered=values.slice().sort((a,b)=>a-b),mid=Math.floor(ordered.length/2);
    return ordered.length%2?ordered[mid]:(ordered[mid-1]+ordered[mid])/2;
  };
  // Shrink estimates from sparse observations before comparing rates.
  function lowerRate(hits,total){
    const p=hits/total,z=1.96,square=z*z;
    return (p+square/(2*total)-z*Math.sqrt((p*(1-p)+square/(4*total))/total))/(1+square/total);
  }
  function stronger(a,b){return b.margin-a.margin||b.v-a.v||a.s.id.localeCompare(b.s.id);}
  const labels={first:'올해의 첫마디',resume:'올해의 침묵 파괴자',days:'올해의 출석왕',night:'올해의 새벽반',
    style:'올해의 말버릇',long:'올해의 장문',laugh:'올해의 웃음 버튼',pair:'올해의 티키타카',
    interest:'올해의 과몰입',organization:'올해의 총무',care:'올해의 응원봉',photos:'올해의 사진첩',
    burst:'올해의 채팅 폭주',change:'올해의 반전'};
  const catalog={
    S01:['first','칭호','선톡진흥공사','서로 다른 5일 이상·대화 시작 8회 이상'],
    S02:['resume','표창장','디지털기록관리청','3일 이상 조용했던 뒤 다른 사람도 다시 참여한 재개 2회 이상'],
    S03:['days','인증서','채팅근로감독청','연속으로 완전히 관측된 주 4주 이상, 각 주에 최소 하루 발신'],
    S04:['night','인증서','새벽대화보존회','새벽 발신일 5일 이상, 관측 활동일 대비 비율 하한 30% 이상'],
    S05:['style','질병','채팅질병관리청','텍스트 40개 이상, 단답을 쓴 날 5일 이상, 5자 이하 비율 하한 60% 이상'],
    S06:['long','인증서','국립채팅언어원','텍스트 40개 이상, 단답 비율 60% 이상, 최장 300자 이상·평소 중앙값의 12배 이상'],
    S07:['laugh','표창장','ㅋㅋ학회','3인 이상 방에서 한 메시지 후 2분·10메시지 안에 서로 다른 2명 이상이 웃음 단독 발신'],
    S08:['pair','인증서','쌍방인증원','같은 두 사람이 10분 이하 간격으로 12개 이상 연속 교대 발신'],
    S09:['interest','인증서','대화취향조사원','배터리·충전 관련 표현 10개 이상·5일 이상, 다른 사람보다 언급 비율이 뚜렷함'],
    S10:['organization','표창장','단톡금융감독원','정산 표현과 금액 표현을 함께 남긴 서로 다른 세션 4개 이상'],
    S11:['care','표창장','다정표창협회','감사·응원·안부 중 한 종류의 표현 10개 이상, 서로 다른 6일 이상'],
    S12:['photos','인증서','디지털기록관리청','확인된 사진 12장 이상, 서로 다른 5일에 발신'],
    S13:['burst','고발서','대화징계위원회','10분 미만 개인 발신량 12개 이상, 해당 방 메시지 절반 이상, 본인의 평소 하루 발신량의 2배 이상'],
    S14:['change','인증서','대화자산운용','길이가 같은 두 월초 구간(각 14~28일)에서 하루 평균 2배 이상·증가분 20개 이상, 증가가 여러 날에 분산'],
    S15:['pair','인증서','답장속도측정소','1:1에서 두 비교 구간에 발신자 전환이 각각 20회 이상, 중앙값 절반 이하·3분 이상 감소']
  };
  function entry(target,id,name,stats,detail,signal,support,key=id){
    const [category,type,issuers,crit]=catalog[id];
    const margin=Math.min(.96,.35+.15*Math.log1p(signal)+.09*Math.log1p(support));
    const subject=labels[category];
    return {s:{id,name,type,issuers,crit,category:subject,copy:detail+(type==='질병'||type==='고발서'?' ※ 오락용 가상 문서':'')},
      it:{id,key,scope:'person',kind:'story',unit:'',est:'내보내기 파일에 담긴 기록 기준'},target,v:support,pass:true,margin,stats};
  }

  function scan(chat,computed,expired){
    const messages=chat.msgs,people=chat.people.length;
    const state=computed.M.map(p=>p.msgs>=100&&p.days.size>=3?{
      short:0,shortDays:new Set(),lengths:new Uint32Array(301),longest:{length:0},
      starts:0,startDays:new Set(),startSlots:Array(4).fill(0),resumes:0,resume:null,
      photoDays:new Set(),weekendPhotos:0,burst:null,typicalDay:median(Object.values(p.perDay)),window:[],head:0,duet:null,laugh:null,replies:new Map()
    }:null);
    let left=0,anchor=null,duet=null,resume=null;
    const burstPeople=new Set();
    const daySlots=['새벽','오전','오후','밤'];
    function finishResume(){
      if(!resume?.rejoined)return;
      const p=state[resume.person];
      p.resumes++;
      if(!p.resume||resume.minutes>p.resume.minutes)p.resume=resume;
    }
    function finishMinute(room){
      for(const author of burstPeople){
        const p=state[author],count=p.window.length-p.head,share=count/room;
        if(count<12||share<.5||count<2*p.typicalDay)continue;
        if(!p.burst||count>p.burst.count||(count===p.burst.count&&share>p.burst.share)){
          p.burst={count,room,time:p.window[p.head],share};
        }
      }
      burstPeople.clear();
    }
    for(let i=0;i<messages.length;i++){
      if((i&2047)===0&&expired())return null;
      const m=messages[i],p=state[m.a],prior=messages[i-1],gap=prior?m.t-prior.t:Infinity;
      const day=dayOf(m.t),hour=Math.floor(m.t%DAY/60);
      if(prior&&m.t!==prior.t)finishMinute(i-left);
      while(m.t-messages[left].t>=10)left++;
      if(gap>=3*DAY){
        finishResume();
        resume=prior&&p?{person:m.a,minutes:gap,time:m.t,rejoined:false}:null;
      }
      if(resume&&m.t-resume.time>120){finishResume();resume=null;}
      if(resume&&resume.person!==m.a)resume.rejoined=true;
      if(prior&&prior.a!==m.a&&gap<=10){
        const a=Math.min(prior.a,m.a),b=Math.max(prior.a,m.a);
        if(!duet||duet.a!==a||duet.b!==b)duet={a,b,count:2,time:prior.t};
        else duet.count++;
        for(const person of [a,b]){
          const member=state[person];
          if(member&&duet.count>(member.duet?.count||0))member.duet={count:duet.count,time:duet.time,other:person===a?b:a};
        }
      }else duet=null;
      if(p){
        if(prior&&gap>=360){p.starts++;p.startDays.add(day);p.startSlots[Math.floor(hour/6)]++;}
        const queue=p.window;
        while(p.head<queue.length&&m.t-queue[p.head]>=10)p.head++;
        queue.push(m.t);
        if(p.head>1024&&p.head*2>queue.length){queue.splice(0,p.head);p.head=0;}
        burstPeople.add(m.a);
        if(people===2&&prior&&prior.a!==m.a&&gap<360){
          if(!p.replies.has(day))p.replies.set(day,[]);
          p.replies.get(day).push(gap);
        }
        if(m.type==='photo'&&(m.photoCount??1)>0){
          p.photoDays.add(day);
          const weekday=date(day).getUTCDay();
          if(weekday===0||weekday===6)p.weekendPhotos+=m.photoCount??1;
        }
      }
      if(anchor&&(m.t-anchor.time>2||i-anchor.index>10))anchor=null;
      if(m.type!=='text'){anchor=null;continue;}
      const text=m.text;
      if(p){
        const length=Array.from(text.replace(/\s/gu,'')).length;
        p.lengths[Math.min(length,300)]++;
        if(length<=5){p.short++;p.shortDays.add(day);}
        if(length>p.longest.length)p.longest={length,time:m.t};
      }
      if(/^\s*[ㅋㅎ!?.,~\s]+$/u.test(text)){
        if(anchor&&m.a!==anchor.person&&/ㅋ{2,}/u.test(text)){
          anchor.responders.add(m.a);
          const target=state[anchor.person];
          if(anchor.responders.size>(target.laugh?.count||0))target.laugh={count:anchor.responders.size,time:anchor.time};
        }
      }else{
        anchor=people>=3&&p&&text.trim().length>=4?{index:i,person:m.a,time:m.t,responders:new Set()}:null;
      }
    }
    finishMinute(messages.length-left);
    finishResume();
    return {state,daySlots};
  }

  function completeWindows(first,last){
    const windows=[];
    for(let m=1;m<=11;m++){
      const before=monthStart(m),after=monthStart(m+1);
      const days=Math.min(after-before,monthStart(m+2)-after,last-after,28);
      // Leave out the first and last observed dates, which can be partial.
      if(before>first&&days>=14)windows.push({before,after,days,month:m+1});
    }
    return windows;
  }
  function growth(p,windows){
    let best;
    for(const w of windows){
      const diffs=[];
      let before=0,after=0,activeDays=0;
      for(let i=0;i<w.days;i++){
        const a=p.perDay[w.before+i]||0,b=p.perDay[w.after+i]||0;
        before+=a;after+=b;diffs.push(b-a);if(b>0)activeDays++;
      }
      if(before<10||after<30||after-before<20||after<2*before||activeDays<5)continue;
      const delta=(after-before)/w.days;
      const variance=diffs.reduce((s,d)=>s+(d-delta)**2,0)/(w.days-1);
      const score=delta/Math.sqrt(Math.max(variance,1)/w.days);
      if(score>=2.5&&(!best||score>best.score))best={...w,before,after,score,activeDays};
    }
    return best;
  }
  function replyChange(p,windows){
    let strongest;
    for(const w of windows){
      const before=[],after=[];
      for(let i=0;i<w.days;i++){
        for(const v of p.replies.get(w.before+i)||[])before.push(v);
        for(const v of p.replies.get(w.after+i)||[])after.push(v);
      }
      if(before.length<20||after.length<20)continue;
      const a=median(before),b=median(after);
      if(a-b<3||b>a/2)continue;
      // Count a separation in the empirical distributions, not just in their summaries.
      const faster=after.filter(v=>v<=a/2).length;
      const slower=before.filter(v=>v>a/2).length;
      const support=lowerRate(faster,after.length)+lowerRate(slower,before.length);
      if(support>=1.05&&(!strongest||support>strongest.support))strongest={...w,a,b,support,before:before.length,after:after.length};
    }
    return strongest;
  }
  function observedWeeks(days,first,last){
    let run=0,best=0;
    for(let start=first+1;start+6<last;start++){
      if(date(start).getUTCDay()!==1)continue;
      let active=false;
      for(let d=start;d<start+7;d++)if(days.has(d))active=true;
      run=active?run+1:0;best=Math.max(best,run);
    }
    return best;
  }
  function analyze(chat,computed,{deadline=Infinity,now=()=>performance.now()}={}){
    const expired=()=>now()>=deadline;
    const scanResult=scan(chat,computed,expired);
    if(!scanResult)return {evals:[],complete:false};
    const {state,daySlots}=scanResult,evals=[];
    const first=dayOf(chat.msgs[0].t),last=dayOf(chat.msgs[chat.msgs.length-1].t);
    const windows=completeWindows(first,last);
    const roomBattery=computed.M.reduce((sum,p)=>sum+(p.kw.battery||0),0);
    for(let i=0;i<state.length;i++){
      if(expired())return {evals:[],complete:false};
      const s=state[i],p=computed.M[i];
      if(!s)continue;
      const add=(...args)=>evals.push(entry(i,...args));
      if(s.starts>=8&&s.startDays.size>=5){
        const slot=s.startSlots.indexOf(Math.max(...s.startSlots)),rate=lowerRate(s.startSlots[slot],s.starts);
        const prefix=rate>=.5?daySlots[slot]+' ':'';
        const times=['00:00~05:59','06:00~11:59','12:00~17:59','18:00~23:59'];
        add('S01',prefix+'개장 담당 임명장',[['시작한 대화',s.starts+'회'],['시작한 날짜',s.startDays.size+'일'],['방 전체 비중',percent(ratio(s.starts,computed.sessions.length-1))],
          ...(prefix?[[times[slot]+' 시작',s.startSlots[slot]+'회']]:[])],
          `6시간 이상 쉬었던 뒤 새로 열린 대화를 ${s.startDays.size}일에 걸쳐 ${s.starts}번 시작했어요.`,s.startDays.size/3,s.starts,'sessionStart');
      }
      if(s.resumes>=2&&s.resume){
        const d=Math.floor(s.resume.minutes/DAY);
        add('S02',`${d}일 정적 해제 명령서`,[['다른 사람도 이어 말한 재개',s.resumes+'회'],['가장 긴 공백',d+'일'],['재개 시각',when(s.resume.time)]],
          `${d}일 넘게 조용했던 방에 먼저 말을 걸었고, 두 시간 안에 다른 사람도 대화에 들어왔어요.`,d/7,s.resumes,'silenceBreak');
      }
      const weeks=observedWeeks(p.days,first,last);
      if(weeks>=4)add('S03',`${weeks}주 연속 개근 도장첩`,[['연속 출석',weeks+'주'],['전체 활동일',p.days.size+'일']],
        `완전히 관측된 월요일~일요일 기준으로 ${weeks}주 연속 말풍선을 남겼어요.`,weeks/4,p.days.size,'weeks');
      if(p.dawnDays.size>=5&&lowerRate(p.dawnDays.size,p.days.size)>=.3){
        const h2=p.h2Days.size>=5&&p.h2Days.size>=p.dawnDays.size/2;
        add('S04',h2?'오전 두 시 시민증':'심야 주파수 사용허가증',[['새벽 활동일',p.dawnDays.size+'일'],['새벽 두 시 활동일',p.h2Days.size+'일'],['전체 활동일',p.days.size+'일']],
          `메시지를 보낸 날 ${p.days.size}일 중 ${p.dawnDays.size}일은 00:00~06:59에도 등장했어요.`,p.dawnDays.size/5,p.days.size,'dawnDays');
      }
      if(p.text>=40){
        const brief=ratio(s.short,p.text);
        let typical=0,seen=0;
        for(;typical<s.lengths.length;typical++){seen+=s.lengths[typical];if(seen*2>=p.text)break;}
        const length=s.longest.length;
        if(brief>=.6&&length>=300&&length>=12*Math.max(typical,1)){
          add('S06',`${length.toLocaleString('ko-KR')}자 말풍선 증축 허가서`,[['5자 이하 메시지',percent(brief)],['평소 길이 중앙값',typical+'자'],['최장 메시지',length+'자'],['발신 시각',when(s.longest.time)]],
            `텍스트의 ${percent(brief)}는 다섯 글자 이내. ${when(s.longest.time)}에는 한 번에 ${length}자를 보냈어요.`,length/Math.max(typical,8),p.text,'maxLen');
        }else if(s.shortDays.size>=5&&lowerRate(s.short,p.text)>=.6){
          add('S05','문장 축소 진단서',[['5자 이하 메시지',s.short+'개'],['텍스트 전체',p.text+'개'],['단답 비율',percent(brief)],['단답 발신일',s.shortDays.size+'일']],
            `공백을 빼면 텍스트 열 개 중 약 ${Math.round(10*brief)}개가 다섯 글자를 넘지 않았어요.`,brief*4,s.shortDays.size,'shortText');
        }
      }
      if(s.laugh?.count>=2)add('S07',`${s.laugh.count}인 웃음 유발 공로상`,[['이어서 웃음을 보낸 사람',s.laugh.count+'명'],['관측 시각',when(s.laugh.time)]],
        `한 메시지 뒤 2분과 10메시지 이내에 다른 ${s.laugh.count}명이 ㅋㅋ를 남겼어요. 인접 순서로 세었어요.`,s.laugh.count,s.laugh.count,'reaction');
      if(s.duet?.count>=12)add('S08',`${s.duet.count}연속 말풍선 왕복 운행증`,[['두 사람의 교대 메시지',s.duet.count+'개'],['시작 시각',when(s.duet.time)]],
        `같은 두 사람이 다른 발신자 없이 ${s.duet.count}개를 번갈아 보냈어요. 메시지 간격은 각각 10분 이내였어요.`,s.duet.count/4,s.duet.count,'duet');
      const battery=p.kw.battery||0;
      const batteryDays=p.kwDays.battery?.size||0;
      const otherPosts=chat.msgs.length-p.msgs;
      if(battery>=10&&batteryDays>=5&&otherPosts>=100&&lowerRate(battery,p.msgs)>2*ratio(roomBattery-battery,otherPosts)){
        add('S09','충전기 수배단 명예회원증',[['배터리·충전 표현',battery+'건'],['언급일',batteryDays+'일']],
          `${batteryDays}일에 걸쳐 배터리·충전 관련 표현을 ${battery}건 남겼어요. 방의 다른 메시지보다 언급 비율이 뚜렷하게 높았어요.`,batteryDays/3,battery,'kw_battery');
      }
      const settlements=p.kwSess.amountSettle?.size||0;
      if(settlements>=4)add('S10','영수증 최종 승인권 표창장',[['금액이 포함된 정산 메시지',p.kw.amountSettle+'건'],['서로 다른 세션',settlements+'개']],
        `서로 다른 ${settlements}개 대화에서 금액과 정산 표현을 함께 남겼어요.`,settlements/2,settlements,'kw_amountSettle');
      const topics=[['thanks','고마움'],['cheer','응원'],['hello','안부']].map(([key,label])=>({key,label,n:p.kw[key]||0,days:p.kwDays[key]?.size||0}));
      const care=topics.filter(t=>t.n>=10&&t.days>=6).sort((a,b)=>b.days-a.days||b.n-a.n)[0];
      if(care)add('S11',`${care.label} 우편배달 공로상`,[[care.label+' 관련 메시지',care.n+'건'],['서로 다른 날',care.days+'일']],
        `${care.days}일에 걸쳐 ${care.label} 관련 표현을 ${care.n}번 남겼어요.`,care.days/3,care.n,'kw_'+care.key);
      if(p.photos>=12&&s.photoDays.size>=5){
        const title=s.weekendPhotos>=p.photos*.7&&s.weekendPhotos>=10?'주말 단톡 사진관 개업증':`사진 ${p.photos}장 반입 허가증`;
        add('S12',title,[['확인된 사진',p.photos+'장'],['사진을 보낸 날',s.photoDays.size+'일'],['주말 사진',s.weekendPhotos+'장']],
          `${s.photoDays.size}일에 걸쳐 확인 가능한 사진 ${p.photos}장을 보냈어요.`,s.photoDays.size/3,p.photos,'photoVolume');
      }
      const peak=s.burst;
      if(peak){
        const month=monthOf(dayOf(peak.time));
        add('S13',`${month}월 대화 폭주 고발장`,[['10분 미만 개인 발신',peak.count+'개'],['당시 방 메시지',peak.room+'개'],['평소 활동일 중앙값',s.typicalDay+'개'],['시작 시각',when(peak.time)]],
          `평소 활동일에는 하루 중앙값 ${s.typicalDay}개. ${when(peak.time)}에는 10분도 되기 전에 ${peak.count}개를 보냈어요.`,peak.count/s.typicalDay,peak.count,'chatBurst');
      }
      if(expired())return {evals:[],complete:false};
      const changed=growth(p,windows);
      if(changed){
        const prev=round(changed.before/changed.days),next=round(changed.after/changed.days);
        add('S14',`${changed.month}월 수다 이월분 신고 접수증`,[['비교 구간','각 월 1~'+changed.days+'일'],['이전 월 하루 평균',prev+'개'],[changed.month+'월 하루 평균',next+'개'],['바뀐 달의 활동일',changed.activeDays+'일']],
          `${changed.month-1}월엔 하루 ${prev}개, ${changed.month}월엔 하루 ${next}개. 같은 길이로 비교한 기록이에요.`,changed.score,changed.after,'volumeChange');
      }
      if(chat.people.length===2){
        const replies=replyChange(s,windows);
        if(replies)add('S15',`${replies.month}월 회신 지연 정산서`,[['비교 구간','각 월 1~'+replies.days+'일'],['이전 간격 중앙값',replies.a+'분'],['이후 간격 중앙값',replies.b+'분'],['관측 표본',replies.before+' → '+replies.after+'건']],
          `1:1에서 발신자가 바뀐 간격의 중앙값이 ${replies.a}분에서 ${replies.b}분으로 줄었어요.`,replies.support*3,replies.after,'replySpeed');
      }
    }
    return {evals:evals.sort(stronger),complete:true};
  }

  const api={analyze};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Stories=api;
})(typeof self!=='undefined'?self:this);
