/* Browser/Node parsers. Input is exported text, not uploaded to a server. */
(function(root){
'use strict';
const BASE=Date.UTC(2026,0,1), END=Date.UTC(2027,0,1);
const clean=s=>String(s??'').replace(/^\uFEFF/,'').replace(/[\u200e\u200f\u202a-\u202e]/g,'');
function stamp(y,m,d,h=0,mi=0,ap=''){
  y=+y;m=+m;d=+d;h=+h;mi=+mi;
  if(y<100)y+=2000;
  if(ap){if(h<1||h>12)return null;h=h%12+(/오후|pm/i.test(ap)?12:0);}
  if(h>23||mi>59||m<1||m>12||d<1||d>31)return null;
  const ms=Date.UTC(y,m-1,d,h,mi),dt=new Date(ms);
  return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?Math.floor((ms-BASE)/60000):null;
}
const MONTH={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
/* 영어 설정 카카오톡: 'Mar 1, 2026' · 'March 1, 2026' · 'Sunday, March 1, 2026' */
function enDate(s){const x=clean(s).trim().match(/^(?:[A-Za-z]+,\s*)?([A-Za-z]{3,9})\.?\s+(\d{1,2}),\s*(\d{4})$/);if(!x)return null;const m=MONTH[x[1].toLowerCase()]||MONTH[x[1].toLowerCase().slice(0,3)];return m?[+x[3],m,+x[2]]:null;}
function date(s,order='ymd'){
  const en=enDate(s);if(en)return en;
  const x=clean(s).trim().match(/^(\d{1,4})[.\/년-]\s*(\d{1,2})[.\/월-]\s*(\d{1,4})(?:일|\.)?/);
  if(!x)return null;
  if(x[1].length===4||order==='ymd')return [+x[1],+x[2],+x[3]];
  return order==='dmy'?[+x[3],+x[2],+x[1]]:[+x[3],+x[1],+x[2]];
}
function time(s){
  const x=clean(s).trim().match(/^(?:(오전|오후|AM|PM)\s*)?(\d{1,2}):(\d{2})(?::\d{2})?\s*(오전|오후|AM|PM)?$/i);
  return x?[+x[2],+x[3],x[1]||x[4]||'']:null;
}
function combine(d,t){return d&&t?stamp(...d,...t):null;}
const isInvitation=s=>/^(?:초대(?:했습니다|하였습니다|되었습니다)?[.!]?|[^\n]+님이\s+[^\n]*초대(?:했습니다|하였습니다|했어요|하셨습니다)[.!]?|[^\n]+님을\s+초대(?:했습니다|하였습니다)[.!]?|(?:you|.+?) (?:invited|added) .+?(?: to (?:the|this) (?:group|chat))?[.!]?)$/iu.test(String(s??'').trim());
function classification(s){
  const a=clean(s).trim();
  if(/^(?:삭제된 메시지입니다\.?|메시지가 삭제되었습니다\.?|This message was deleted|You deleted this message|This message was unsent)$/i.test(a))return null;
  if(/^(?:사진(?:\s*\d+장)?|photo|\d+\s+photos?|동영상|파일(?::.*)?|음성메시지|<Media omitted>|<attached:.*>|image omitted|video omitted|audio omitted|document omitted|画像|写真|動画)$/i.test(a))return 'photo';
  if(/^(?:[\[<(（]\s*)?(?:이모티콘|스티커|emoticon|sticker(?: omitted)?|スタンプ)(?:\s*[\])>）])?$/iu.test(a))return 'emoticon';
  return 'text';
}
/* 봇: 이름이 봇이거나, 말의 대부분이 '/' 명령 직후 1분 안의 응답인 참여자 */
const COMMAND=/^\s*[\/!][^\s\/]/u;
function botNames(rows){
  const total=new Map(),answer=new Map();let lastCmd=null;
  for(const r of rows){
    if(!Number.isFinite(r.t)||!r.name)continue;
    const n=clean(r.name).trim(),text=typeof r.text==='string'?r.text:'';
    if(COMMAND.test(text)){lastCmd={t:r.t,name:n};continue;}
    total.set(n,(total.get(n)||0)+1);
    if(lastCmd&&lastCmd.name!==n&&r.t-lastCmd.t<=1)answer.set(n,(answer.get(n)||0)+1);
  }
  const bots=new Set();
  for(const [n,c] of total){
    if(/(?:봇|bot)$|^(?:봇|bot)\b/iu.test(n.replace(/\s+/g,''))){bots.add(n);continue;}
    const a=answer.get(n)||0;if(a>=3&&a/c>=.5)bots.add(n);
  }
  return bots;
}
function finalize(rows,name){
  let firstObserved=null,firstMessage=null;
  const people=[],map=new Map(),msgs=[],membership=[];
  rows.sort((a,b)=>(a.sortTime??a.t*60)-(b.sortTime??b.t*60));
  const bots=botNames(rows);
  for(const r of rows){
    if(!Number.isFinite(r.t)||!r.name)continue;
    if(bots.has(clean(r.name).trim())||typeof r.text==='string'&&COMMAND.test(r.text)&&!r.membership)continue;
    const type=r.type||classification(r.text);if(!type)continue;
    const n=clean(r.name).trim();if(!n)continue;
    const invitation=type==='text'&&isInvitation(r.text);
    if(r.membership&&r.t>=0&&r.t<(END-BASE)/60000&&Number.isInteger(r.second)){
      membership.push({name:r.membership.name,kind:r.membership.kind,second:r.t*60+r.second});
    }
    if(r.membership?.kind==='leave')continue;
    const system=invitation||r.membership;
    const observed={t:r.t,name:n,type:system?'system':type,...(type==='text'&&!system?{text:Array.from(clean(r.text)).slice(0,180).join('')}:{})};
    if(!firstObserved)firstObserved=observed;
    if(system)continue;
    if(!firstMessage)firstMessage=observed;
    if(r.t<0||r.t>=(END-BASE)/60000)continue;
    if(!map.has(n)){map.set(n,people.length);people.push(n);}
    const photoMatch=clean(r.text).trim().match(/^사진(?:\s*(\d+)장)?$|^(?:(\d+)\s+photos?|photo|画像|写真|image omitted)$/i);
    const photoCount=type==='photo'?(Number.isInteger(r.photoCount)?r.photoCount:photoMatch?Number(photoMatch[1]||photoMatch[2]||1):0):undefined;
    const attachment=type==='photo'&&/^File:/i.test(r.text)?clean(r.text).slice(0,512):null;
    msgs.push({a:map.get(n),t:r.t,type,...(Number.isInteger(r.second)?{second:r.second}:{}),
      ...(type==='text'?{text:clean(r.text)}:{}),...(type==='photo'?{photoCount}:{}),...(attachment?{attachment}:{})});
  }
  /* 무엇이 모자란지 따로 알려 줌: 줄을 못 읽음 / 2026년 메시지가 없음 / 한 사람만 말함 */
  if(msgs.length<2||people.length<2){
    const read=rows.filter(r=>Number.isFinite(r.t)&&r.name).length,years=[...new Set(rows.filter(r=>Number.isFinite(r.t)).map(r=>new Date(BASE+r.t*60000).getUTCFullYear()))].sort();
    if(!read)throw Error('대화 줄을 읽지 못했어요. 카카오톡 \'대화 내보내기\'로 받은 원본 파일인지 확인해 주세요.');
    if(!msgs.length)throw Error('2026년 메시지가 없어요. 이 파일에는 '+years.join(' · ')+'년 대화만 있어요.');
    throw Error('2026년에 말한 사람이 1명뿐이에요. 참여자 2명 이상이 대화한 방이 필요해요.');
  }
  const events=membership.filter(e=>map.has(e.name)).map(({name,kind,second})=>({a:map.get(name),kind,second}));
  return {room:{name:clean(name||'우리 방').trim()||'우리 방',firstObserved,firstMessage},people,msgs,...(events.length?{membership:events}:{})};
}
function csv(s){
  const rows=[];let row=[],v='',quoted=false;
  for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='"'){if(quoted&&s[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}
    else if(!quoted&&ch===','){row.push(v);v='';}
    else if(!quoted&&ch==='\n'){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v='';}
    else v+=ch;
  }
  if(v||row.length){row.push(v.replace(/\r$/,''));rows.push(row);}if(quoted)throw Error('CSV 따옴표 형식 오류');return rows;
}
function kakaoCSV(s){
  const rows=csv(clean(s)),headers=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
  const idx=keys=>headers.findIndex(h=>keys.includes(h));
  const di=idx(['date','datetime','time','날짜','시간','일시']), ni=idx(['user','name','sender','이름','보낸 사람','사용자']), mi=idx(['message','text','메시지','내용']);
  if(Math.min(di,ni,mi)<0)throw Error('카카오톡 CSV의 날짜/이름/메시지 열을 찾을 수 없습니다.');
  return rows.map(r=>{
    const x=(r[di]||'').match(/^(\d{4}[-.\/]\s*\d{1,2}[-.\/]\s*\d{1,2})[ T]\s*(.*)$/);
    const name=clean(r[ni]).trim(),text=r[mi]||'',notice=clean(text).trim();
    const seconds=x?.[2].match(/:\d{2}:(\d{2})(?:\s*(?:AM|PM|오전|오후))?\s*$/i)?.[1];
    const second=seconds!=null&&+seconds<60?+seconds:null,t=x?combine(date(x[1]),time(x[2])):null;
    let membership;
    if(name&&notice===name+' left this chatroom.')membership={kind:'leave',name};
    else if(name&&notice===name+' joined this chatroom.')membership={kind:'enter',name};
    else if(name&&notice.startsWith(name+' invited ')&&notice.endsWith('.')){
      const members=notice.slice(name.length+9,-1).trim();
      if(members&&!/ and |, /u.test(members))membership={kind:'enter',name:members};
    }
    return {t,name,text,second,sortTime:t==null?null:t*60+(second??0),membership};
  });
}
function lines(s,format,order){
  const rows=[];let day=null,last=null;
  function push(t,name,text){last={t,name,text};rows.push(last);}
  for(const l of clean(s).split(/\r?\n/)){
    let x;
    if(format==='kakao'){
      x=l.match(/^\s*(?:-+\s*)?(\d{4}[.년\/-]\s*\d{1,2}[.월\/-]\s*\d{1,2}(?:일|\.)?)(?:\s*[가-힣]{1,4}요일)?(?:\s+(?:오전|오후)\s*\d{1,2}:\d{2})?\s*(?:-+)?\s*$/);
      if(x){day=date(x[1]);if(last)last.text=last.text.replace(/\n+$/,'');last=null;continue;}
      x=l.match(/^\s*(?:-+\s*)?((?:[A-Za-z]+,\s*)?[A-Za-z]{3,9}\.?\s+\d{1,2},\s*\d{4})\s*(?:-+)?\s*$/);
      if(x&&enDate(x[1])){day=enDate(x[1]);if(last)last.text=last.text.replace(/\n+$/,'');last=null;continue;}
      x=l.match(/^((?:[A-Za-z]+,\s*)?[A-Za-z]{3,9}\.?\s+\d{1,2},\s*\d{4})(?:,|\s+at)\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\s*,\s*(.+?)\s*:\s?(.*)$/i);
      if(x&&enDate(x[1])){push(combine(enDate(x[1]),time(x[2])),x[3],x[4]);continue;}
      x=l.match(/^\[([^\]]+)\]\s*\[([^\]]+)\]\s?(.*)$/);
      if(x&&day){push(combine(day,time(x[2])),x[1],x[3]);continue;}
      x=l.match(/^(\d{4}[.년\/-]\s*\d{1,2}[.월\/-]\s*\d{1,2}(?:일|\.)?)(?:\s*[가-힣]{1,4}요일)?\s+((?:오전|오후|AM|PM)?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?)\s*,\s*(.+?)\s*:\s?(.*)$/i);
      if(x){push(combine(date(x[1]),time(x[2])),x[3],x[4]);continue;}
      x=l.match(/^(\d{4}[.년\/-]\s*\d{1,2}[.월\/-]\s*\d{1,2}(?:일|\.)?)\s+((?:오전|오후|AM|PM)?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?)\s*,\s*(.+)$/i);
      if(x&&isInvitation(x[3])){push(combine(date(x[1]),time(x[2])),'시스템',x[3]);last=null;continue;}
    }else if(format==='line'){
      x=l.match(/^(\d{4}[.\/-]\s*\d{1,2}[.\/-]\s*\d{1,2})(?:\s*[（(]?.*?[）)]?)?$/);
      if(x){day=date(x[1]);last=null;continue;}
      x=l.match(/^([^\t]+)\t([^\t]+)\t(.*)$/);
      if(x&&day){push(combine(day,time(x[1])),x[2],x[3]);continue;}
    }else if(format==='whatsapp'){
      x=l.match(/^\[?(\d{1,4}[.\/-]\d{1,2}[.\/-]\d{1,4}),?\s+((?:\d{1,2}:\d{2}(?::\d{2})?)(?:\s*[AP]M)?)\]?\s*(?:-\s*)?(.*)$/i);
      if(x){const y=x[3].match(/^(.+?):\s(.*)$/);last=null;if(y)push(combine(date(x[1],order),time(x[2])),y[1],y[2]);continue;}
    }
    if(isInvitation(l)){last=null;continue;}
    if(/(?:님이 (?:들어왔습니다|나갔습니다|초대했습니다)|메시지가 삭제되었습니다|end-to-end encrypted|joined using|left the group)/i.test(l)){last=null;continue;}
    /* 24시간제 모바일 내보내기의 안내 줄: '2026. 4. 4. 16:03: ○○님이 …' (보낸 사람 없음) */
    if(format==='kakao'&&/^\d{4}[.년]\s*\d{1,2}[.월]\s*\d{1,2}[.일]?\s+(?:오전|오후)?\s*\d{1,2}:\d{2}:\s/.test(l)){last=null;continue;}
    if(last)last.text+='\n'+l;
  }
  return rows;
}
function decodeMeta(s){s=String(s??'');if(!/[\u0080-\u00ff]/.test(s)||/[\u0100-\uffff]/.test(s))return s;try{return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s,c=>c.charCodeAt(0)));}catch(e){return s;}}

// Meta HTML exports are data, never DOM: parse a limited inert tree in Worker.
// No navigation, script execution, image loading, or browser HTML rendering.
const HTML_ENTITIES={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',ndash:'–',mdash:'—',hellip:'…',copy:'©',reg:'®',lrm:'',rlm:''};
function htmlDecode(s){
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi,(all,k)=>{
    if(k[0]!=='#')return HTML_ENTITIES[k.toLowerCase()]??all;
    const n=k[1]?.toLowerCase()==='x'?parseInt(k.slice(2),16):parseInt(k.slice(1),10);
    return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'\ufffd';
  });
}
function htmlTree(source){
  const root={tag:'root',attrs:{},children:[]},stack=[root],voids=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
  const skip=new Set(['script','style','template','noscript','iframe','object','svg']);
  const tokens=/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-z][\w:-]*(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+|</gi;
  let tok,ignored=null,depth=0;
  while((tok=tokens.exec(source))){
    const raw=tok[0];
    if(raw.startsWith('<!'))continue;
    const match=raw.match(/^<(\/?)([a-z][\w:-]*)/i);
    if(ignored){
      if(match&&match[2].toLowerCase()===ignored){
        if(match[1]){if(--depth===0)ignored=null;}else if(!/\/>$/.test(raw))depth++;
      }
      continue;
    }
    if(!match){stack[stack.length-1].children.push(htmlDecode(raw));continue;}
    const tag=match[2].toLowerCase();
    if(match[1]){
      for(let i=stack.length-1;i>0;i--)if(stack[i].tag===tag){stack.length=i;break;}
      continue;
    }
    if(skip.has(tag)){if(!/\/>$/.test(raw)){ignored=tag;depth=1;}continue;}
    const attrs=Object.create(null),rest=raw.slice(match[0].length,-1),re=/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let a;while((a=re.exec(rest)))attrs[a[1].toLowerCase()]=htmlDecode(a[2]??a[3]??a[4]??'');
    const node={tag,attrs,children:[]};stack[stack.length-1].children.push(node);
    if(!voids.has(tag)&&!/\/>$/.test(raw)){if(stack.length>=128)throw Error('Instagram HTML 구조가 너무 깊습니다.');stack.push(node);}
  }
  return root;
}
const isNode=n=>typeof n==='object'&&n!==null;
const hasClass=(n,k)=>isNode(n)&&(n.attrs.class||'').split(/\s+/).includes(k);
function htmlWalk(n,fn){
  if(!isNode(n))return;
  fn(n);for(const child of n.children)if(isNode(child))htmlWalk(child,fn);
}
function htmlFind(n,test){let out=null;htmlWalk(n,x=>{if(!out&&test(x))out=x;});return out;}
const htmlBlocks=new Set(['div','p','li','section','article','blockquote','h1','h2','h3']);
function htmlText(n){
  if(!isNode(n))return n;
  if(n.tag==='br')return '\n';
  if(['img','video','audio','source','hr'].includes(n.tag)||hasClass(n,'_a6-q')||hasClass(n,'_a6-r'))return '';
  const parts=[];
  for(const child of n.children){
    const v=htmlText(child);
    if(!v||!isNode(child)&&/^\s*$/.test(v)&&v.includes('\n'))continue;
    if(isNode(child)&&htmlBlocks.has(child.tag)){
      if(parts.length&&!parts[parts.length-1].endsWith('\n'))parts.push('\n');
      parts.push(v);if(!v.endsWith('\n'))parts.push('\n');
    }else parts.push(v);
  }
  return parts.join('').replace(/\n{3,}/g,'\n\n');
}
function metaDate(s){
  s=clean(s).replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
  let m=s.match(/^(\d{4})\s*[년年./-]\s*(\d{1,2})\s*[월月./-]\s*(\d{1,2})(?:일|日|\.)?(?:\s*\([^)]*\))?,?\s+(.+)$/);
  if(m)return combine([+m[1],+m[2],+m[3]],time(m[4]));
  const names=['january','february','march','april','may','june','july','august','september','october','november','december'];
  const month=x=>names.findIndex(n=>n===x.toLowerCase()||n.slice(0,3)===x.toLowerCase().replace(/\.$/,''))+1;
  m=s.match(/^([a-z]{3,9}\.?)\s+(\d{1,2}),?\s+(\d{4}),?\s+(.*)$/i);
  if(m)return combine([+m[3],month(m[1]),+m[2]],time(m[4]));
  m=s.match(/^(\d{1,2})\s+([a-z]{3,9}\.?),?\s+(\d{4}),?\s+(.*)$/i);
  if(m)return combine([+m[3],month(m[2]),+m[1]],time(m[4]));
  return null;
}
function instagramHTML(files){
  const rows=[];let name='',folder=null;
  for(const f of files){
    const root=htmlTree(clean(f.text)),title=htmlFind(root,n=>n.tag==='title')||htmlFind(root,n=>n.tag==='h1'||hasClass(n,'_a70e')||hasClass(n,'_a6-h')&&n.tag==='header');
    const current=title?clean(htmlText(title)).trim():'';
    const path=String(f.path||'').replace(/\\/g,'/'),parent=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';
    if(parent){if(folder!==null&&folder!==parent)throw Error('같은 Instagram 대화방의 파일만 선택하세요.');folder=parent;}
    if(current&&name&&current!==name)throw Error('같은 Instagram 대화방의 파일만 선택하세요.');
    if(current)name=current;
    let found=0,invalid=0;
    htmlWalk(root,n=>{
      const modern=hasClass(n,'_a6-g'),legacy=hasClass(n,'pam')&&hasClass(n,'_2lej');
      if(!modern&&!legacy)return;
      const sender=htmlFind(n,x=>modern?hasClass(x,'_a6-h'):hasClass(x,'_2lel')&&hasClass(x,'_2lek'));
      const dateNode=modern
        ? htmlFind(n,x=>hasClass(x,'_a72d'))||n.children.find(x=>hasClass(x,'_a6-o'))
        : htmlFind(n,x=>hasClass(x,'_2lem'));
      const body=htmlFind(n,x=>modern?hasClass(x,'_a6-p'):hasClass(x,'_2let'));
      // Export notices use the message box style but contain only a heading.
      if(modern&&!body&&!dateNode&&sender?.tag==='h2'&&!hasClass(sender,'_a6-i')){
        const content=n.children.filter(x=>isNode(x)||x.trim());
        if(content.length===1&&content[0]===sender)return;
      }
      if(!sender||!dateNode||!body){invalid++;return;}
      const person=clean(htmlText(sender)).trim(),t=metaDate(htmlText(dateNode));
      if(t===null||!person){invalid++;return;}
      found++;
      let photoCount=0,media=false,sticker=false;const photos=new Set();
      htmlWalk(body,x=>{
        const src=String(x.attrs.src||x.attrs.href||'').split(/[?#]/)[0].replace(/\\/g,'/');
        if(!src||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(src))return;
        if(/(?:^|\/)stickers?\//i.test(src)){sticker=true;return;}
        if(/(?:^|\/)(?:photos?|images?)\//i.test(src)){
          if(x.tag==='img'||x.tag==='a'){photos.add(src.replace(/^(?:\.\/)+/,''));media=true;}
        }else if(/(?:^|\/)(?:videos?|audio|audio_files|files|gifs?)\//i.test(src)||['video','audio','source'].includes(x.tag))media=true;
      });
      photoCount=photos.size;
      const value=clean(htmlText(body)).trim();
      if(!value&&!media&&!sticker)return;
      // A genuine media message is counted once; explicit photo assets are counted separately.
      const type=media?'photo':sticker?'emoticon':classification(value);
      if(type){const sec=+(htmlText(dateNode).match(/\d{1,2}:\d{2}:(\d{2})/)?.[1]||0);rows.push({t,sortTime:t*60+sec,name:person,text:value,type,photoCount});}
    });
    // 알 수 없는 상자 몇 개(통화 기록, 새 알림 등)는 건너뛰고, 절반 넘게 못 읽을 때만 멈춥니다.
    if(!found||invalid>found)throw Error('Instagram HTML 메시지 구조 또는 날짜를 읽을 수 없습니다. 같은 대화방의 message_*.html 파일을 확인하거나 JSON 형식으로 다시 내보내 주세요.');
  }
  return {rows,name};
}
function instagram(files){
  const rows=[];let name='',signature=null;
  for(const f of files){const j=JSON.parse(clean(f.text));if(!Array.isArray(j.messages))throw Error('Instagram message_*.json 파일을 선택하세요.');
    const sig=(j.participants||[]).map(p=>decodeMeta(p.name)).sort().join('\u0000');
    if(signature!==null&&sig!==signature)throw Error('같은 대화방의 JSON 파일만 선택하세요.');signature=sig;
    name=name||decodeMeta(j.title||'');
    for(const m of j.messages){if(!m.sender_name||!Number.isFinite(m.timestamp_ms)||m.is_unsent)continue;
      const dt=new Date(m.timestamp_ms),t=stamp(dt.getFullYear(),dt.getMonth()+1,dt.getDate(),dt.getHours(),dt.getMinutes());
      const media=['photos','videos','audio_files','files','gifs'].some(k=>m[k]?.length);
      const type=media?'photo':m.sticker?'emoticon':m.content?'text':null;
      if(type)rows.push({t,sortTime:t*60+dt.getSeconds()+dt.getMilliseconds()/1000,name:decodeMeta(m.sender_name),text:decodeMeta(m.content||''),type,photoCount:Array.isArray(m.photos)?m.photos.length:0});
    }
  }
  return {rows,name};
}
/* 카카오톡 방 이름: 내보내기 머리말 → PC 파일 이름 → 사람이 붙인 파일 이름 → 참여자 */
const KAKAO_HEAD=[
  /^(.+?)\s*님과\s*카카오톡\s*대화$/,
  /^(.+?)\s*카카오톡\s*대화$/,
  /^KakaoTalk\s+Chats?\s+with\s+(.+?)$/i,
  /^Chats?\s+with\s+(.+?)\s+(?:on|in)\s+KakaoTalk$/i,
  /^(.+?)\s*(?:さん)?との(?:カカオトーク|KakaoTalk)(?:の)?(?:トーク|会話|チャット)?(?:履歴)?$/i
];
function kakaoHead(s){
  const top=clean(s).split(/\r?\n/,8).map(l=>l.trim()).filter(Boolean).slice(0,3);
  for(const l of top)for(const re of KAKAO_HEAD){const m=l.match(re);if(m&&m[1].trim())return m[1].trim();}
  return '';
}
function kakaoFileName(fileName){
  const b=clean(fileName).replace(/^.*[\\/]/,'').replace(/\.[^.]+$/,'').trim();
  const pc=b.match(/^KakaoTalk_?Chat_(.+?)(?:_\d{4}-\d{2}-\d{2}(?:[-_ ]\d{1,2}){2,3})?$/i);
  if(pc)return pc[1].trim();
  if(!b||/^(?:kakao\s*talk|talk_|chat|message|export|대화|카카오톡\s*대화)/i.test(b)||/\d{6,}|\d{4}[.\-_]\d{1,2}[.\-_]\d{1,2}/.test(b)||!/[\p{L}]/u.test(b))return '';
  return b;
}
function kakaoRoomName(head,people){
  let n=clean(head).replace(/^["'“”‘’「『]+|["'“”‘’」』]+$/g,'').replace(/\s+/g,' ').trim();
  const count=n.match(/^(.+?)\s+(\d{1,4})$/);
  if(count&&+count[2]>=3&&people.length<=+count[2])n=count[1].trim();
  const parts=n.split(/\s*,\s*/).filter(Boolean);
  if(parts.length>=3)n=parts[0]+', '+parts[1]+' 외 '+(parts.length-2)+'명';
  return Array.from(n).length>30?Array.from(n).slice(0,29).join('')+'…':n;
}
function peopleRoomName(people){
  return people.length===2?people[0]+' · '+people[1]:people[0]+', '+people[1]+' 외 '+(people.length-2)+'명';
}
function parse(files,format='auto',order='dmy'){
  if(!Array.isArray(files)||!files.length)throw Error('파일을 선택해 주세요.');
  const first=files[0],s=clean(first.text);let name='',rows;
  if(format==='auto'){
    if(/\.(json|html?)$/i.test(first.name))format='instagram';
    else if(/\.csv$/i.test(first.name))format='kakao';
    else if(/^\[.+?\]\s*\[(?:오전|오후|\d)/m.test(s)||/\d{4}년\s*\d+월\s*\d+일.*(?:오전|오후)/m.test(s)||/^저장한 날짜\s*:/m.test(s.slice(0,600))||/^\d{4}[.년-]\s*\d{1,2}[.월-]\s*\d{1,2}[.일]?\s+(?:오전|오후)?\s*\d{1,2}:\d{2}(?::\d{2})?,\s.+?\s:\s/m.test(s)||/^(?:Saved Date|Date Saved)\s*:/m.test(s.slice(0,600))||/^\[.+?\]\s*\[\d{1,2}:\d{2}\s*[AP]M\]/m.test(s)||/^(?:[A-Za-z]+,\s*)?[A-Za-z]{3,9}\.?\s+\d{1,2},\s*\d{4}(?:,|\s+at)\s+\d{1,2}:\d{2}\s*[AP]M,\s.+?\s:\s/m.test(s))format='kakao';
    else if(/^\d{1,2}:\d{2}\t/m.test(s))format='line';
    else format='whatsapp';
  }
  if(format==='instagram'){
    const html=files.every(f=>/\.html?$/i.test(f.name)),json=files.every(f=>/\.json$/i.test(f.name));
    if(!html&&!json)throw Error('Instagram JSON 또는 HTML 파일 중 한 형식만 선택하세요.');
    if(new Set(files.map(f=>f.name.toLowerCase())).size!==files.length)throw Error('중복된 Instagram 메시지 파일이 있습니다. 같은 방의 각 message 파일을 한 번씩 선택하세요.');
    const r=html?instagramHTML(files):instagram(files);rows=r.rows;name=r.name;
  }
  else{
    /* 카카오톡 모바일은 큰 대화를 1MB씩 …-1.txt, …-2.txt 로 나눔. 같은 방의 조각은 번호 순서대로 이어 읽음 */
    if(files.length!==1&&(format!=='kakao'||kakaoGroups(files).length!==1))throw Error('텍스트/CSV는 대화방 파일 하나만 선택하세요.');
    if(files.length>1){files=kakaoGroups(files)[0].files;}
    if(format==='kakao'&&!/\.(txt|csv)$/i.test(first.name)||['line','whatsapp'].includes(format)&&!/\.txt$/i.test(first.name))throw Error('선택한 앱과 파일 형식이 맞지 않습니다.');
    if(format==='kakao'){rows=kakaoRows(files,order);const chat=finalize(rows,'');const head=kakaoHead(files[0].text)||kakaoFileName(files[0].name);chat.room.name=head?kakaoRoomName(head,chat.people)||peopleRoomName(chat.people):peopleRoomName(chat.people);return chat;}
    else if(format==='line'||format==='whatsapp')rows=lines(s,format,order);
    else throw Error('지원하지 않는 형식입니다.');
  }
  return finalize(rows,name||first.name.replace(/\.[^.]+$/,'').replace(/^message_\d+$/,'우리 방'));
}
function kakaoRows(files,order){const rows=[];for(const f of files)for(const r of /\.csv$/i.test(f.name)?kakaoCSV(clean(f.text)):lines(clean(f.text),'kakao',order))rows.push(r);return rows;}
/* 파일 이름으로 방을 나눔: 폴더와 '-번호'를 뺀 이름이 같으면 한 방. 반환: [{id,title,files:[번호 순]}] */
function kakaoGroups(files){
  const map=new Map();
  for(const f of files){
    const path=(f.path||f.name).normalize('NFC'),cut=path.lastIndexOf('/')+1,base=path.slice(cut).replace(/\.(?:txt|csv)$/i,''),part=base.match(/^(.*)-(\d{1,3})$/);
    const split=part&&/^(?:talk_|kakaotalk)|\d{1,2}[:_\-. ]\d{2}$/i.test(part[1]),stem=split?part[1]:base,id=path.slice(0,cut)+stem;
    if(!map.has(id))map.set(id,{id,folder:path.slice(0,cut).replace(/\/$/,'').split('/').pop(),stem,list:[]});
    map.get(id).list.push({f,n:split?+part[2]:0});
  }
  return [...map.values()].map(g=>({id:g.id,title:kakaoFileName(g.stem+'.txt')||kakaoFileName((g.folder||'')+'.txt')||g.stem,files:g.list.sort((a,b)=>a.n-b.n).map(x=>x.f)}));
}
function kakaoPreview(files){
  const rows=kakaoRows(files,'dmy'),p=previewRows(rows,kakaoHead(files[0].text));
  if(!p.title&&p.people>1){const who=[...new Set(rows.filter(r=>Number.isFinite(r.t)&&r.t>=0&&r.name!=='시스템').map(r=>r.name))];if(who.length>1)p.title=peopleRoomName(who);}
  return p;
}
function instagramPreview(input){
  const files=Array.isArray(input)?input:[input];
  const {rows,name}=files.every(f=>/\.json$/i.test(f.name))?instagram(files):instagramHTML(files);
  return previewRows(rows,name);
}
function previewRows(rows,name){
  const all=new Set(),year=new Set(),Y=(END-BASE)/60000;let last=null,messages=0,messagesAll=0;
  for(const r of rows){
    if(!Number.isFinite(r.t)||r.type==='text'&&isInvitation(r.text))continue;
    all.add(r.name);messagesAll++;last=Math.max(last??r.t,r.t);
    if(r.t>=0&&r.t<Y){year.add(r.name);messages++;}
  }
  const state=!messagesAll?'empty':!messages?'old':year.size<2||messages<2?'solo':'ok';
  return {title:name,people:year.size,messages,peopleAll:all.size,messagesAll,state,last:last===null?'':new Date(BASE+last*60000).toISOString().slice(0,10)};
}
const api={parse,instagramPreview,kakaoPreview,kakaoGroups,kakaoHead,kakaoFileName,kakaoRoomName,csv};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChatParser=api;
})(typeof self!=='undefined'?self:this);
