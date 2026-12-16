/* 카카오톡 모바일 내보내기: 나뉜 파일 · 폴더 · ZIP */
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),zlib=require('node:zlib');
const P=require('./parse.js');
const part=(n,lines)=>'﻿Talk_2026.12.16 14:50-'+n+'.txt\r\n저장한 날짜 : 2026. 12. 16. 19:21\r\n\r\n\r\n\r\n'+lines.join('\r\n');
const A1=part(1,['2026년 4월 4일 토요일','2026. 4. 4. 10:00, 지우 : 첫째 조각','2026. 4. 4. 10:01, 서연 : 응','2026. 4. 4. 10:02: 서연님이 공지를 바꿨습니다.']),A2=part(2,['2026년 10월 7일 수요일','2026. 10. 7. 10:00, 지우 : 둘째 조각','2026. 10. 7. 10:02, 서연 : 끝']),
 B=part(1,['2026년 5월 1일 금요일','2026. 5. 1. 9:00, 민재 : 다른 방','2026. 5. 1. 9:01, 하늘 : 맞아']);
const nA=n=>'Talk_2026.12.16 14:50-'+n+'.txt',texts=c=>c.msgs.map(m=>m.text);
/* 시각이 붙은 날짜 머리줄은 앞 메시지에 붙지 않음 */
{const c=P.parse([{name:'KakaoTalk_x.txt',text:'방 카카오톡 대화\n저장한 날짜 : 2026년 12월 17일 오전 2:29\n\n\n2026년 6월 1일 오후 11:28\n2026년 6월 1일 오후 11:28, 지우 : 안녕\n\n2026년 6월 2일 오후 5:18\n2026년 6월 2일 오후 5:18, 서연 : 응'}],'auto');assert.deepEqual(texts(c),['안녕','응']);}
/* 순서가 뒤섞여도 번호대로 */
assert.deepEqual(texts(P.parse([{name:nA(2),text:A2},{name:nA(1),text:A1}],'auto')),['첫째 조각','응','둘째 조각','끝']);
const ten=P.kakaoGroups([10,2,1].map(n=>({name:nA(n)})));assert.deepEqual(ten[0].files.map(f=>f.name),[1,2,10].map(nA));
assert.throws(()=>P.parse([{name:nA(1),text:A1},{name:'Talk_2026.5.1 09:10-1.txt',text:B}],'kakao'),/하나만/);
assert.equal(P.kakaoGroups([{name:'가족-2.txt'},{name:'가족.txt'}]).length,2,'번호로 끝나는 방 이름은 조각이 아님');
/* 작은 ZIP 만들기 */
function zip(entries){const C=require('./zip.js').crc32,loc=[],dir=[];let off=0;for(const [name,text] of entries){const n=Buffer.from(name),d=Buffer.from(text),z=zlib.deflateRawSync(d),crc=C(d),h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(z.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);
 const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(z.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(off,42);loc.push(h,n,z);dir.push(c,n);off+=30+n.length+z.length;}
 const D=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(entries.length,8);e.writeUInt16LE(entries.length,10);e.writeUInt32LE(D.length,12);e.writeUInt32LE(off,16);return Buffer.concat([...loc,D,e]);}
/* 워커를 그대로 돌림 */
function worker(){const out=[],ctx={console,Blob,File,Uint8Array,Uint32Array,DataView,BigInt,TextDecoder,TextEncoder,DecompressionStream,ReadableStream,Map,Set,Object,Error,performance,postMessage:m=>out.push(m)};ctx.self=ctx;vm.createContext(ctx);ctx.importScripts=(...l)=>l.forEach(f=>vm.runInContext(fs.readFileSync(__dirname+'/'+f.split('?')[0],'utf8'),ctx));vm.runInContext(fs.readFileSync(__dirname+'/parse-worker.js','utf8'),ctx);return async data=>{out.length=0;await ctx.onmessage({data});return JSON.parse(JSON.stringify(out[0]));};}
(async()=>{
 const run=worker(),f=(n,t)=>new File([t],n),base={chooseInstagram:true,format:'auto',order:'dmy'};
 let r=await run({...base,files:[new File([zip([[nA(1),A1],[nA(2),A2],['photo.jpg','x']])],'받은파일.zip')]});assert.deepEqual(texts(r.chat),['첫째 조각','응','둘째 조각','끝'],JSON.stringify(r).slice(0,200));
 r=await run({...base,format:'kakao',files:[new File([zip([[nA(1),A1]])],'a.zip')]});assert.equal(r.chat.msgs.length,2);
 r=await run({...base,files:[f(nA(2),A2),f(nA(1),A1)]});assert.equal(r.chat.msgs.length,4);
 r=await run({...base,files:[f('KakaoTalkChats.txt',A1)],paths:['KakaoTalk_Chats_2026-12-16_19.21.00/KakaoTalkChats.txt']});assert.equal(r.chat.msgs.length,2);
 /* 방이 여러 개면 고르기 */
 r=await run({...base,files:[f(nA(1),A1),f(nA(2),A2),f('Talk_2026.5.1 09:10-1.txt',B)],paths:['톡/'+nA(1),'톡/'+nA(2),'톡/Talk_2026.5.1 09:10-1.txt']});
 assert.deepEqual(r.threads.map(t=>[t.title,t.messages,t.files,t.state]),[['지우 · 서연',4,2,'ok'],['민재 · 하늘',2,1,'ok']]);
 r=await run({thread:r.threads[1].id});assert.deepEqual(texts(r.chat),['다른 방','맞아']);
 r=await run({...base,files:[f('a.csv','x')],paths:['b/a.csv'],format:'kakao'});assert.ok(r.error);
 r=await run({...base,format:'kakao',files:[new File([zip([['photo.jpg','x']])],'a.zip')]});assert.match(r.error,/카카오톡 대화 파일/);
 const W=worker();r=await W({...base,files:[f('message_1.json',JSON.stringify({title:'t',participants:[{name:'a'},{name:'b'}],messages:[{sender_name:'a',timestamp_ms:Date.UTC(2026,3,4),content:'hi'},{sender_name:'b',timestamp_ms:Date.UTC(2026,3,5),content:'yo'}]}))],paths:['inbox/room_1/message_1.json']});assert.equal(r.chat.msgs.length,2);
 console.log('KakaoTalk split files, folders, ZIPs and several rooms passed');
})().catch(e=>{console.error(e);process.exit(1);});
