/* 이방뭐야 공통: 로고, 미니 티켓, 주소 파라미터 */
window.IB = Object.assign(window.IB || {}, {
  mark: function (size) {
    var s = size ? ' width="' + size + '" height="' + size + '"' : '';
    var id = 'ibm' + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="0 0 48 48"' + s + ' aria-hidden="true"><defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48"><rect width="48" height="48" fill="#fff"/><path d="M36 11.5v25" stroke="#000" stroke-width="2.4" stroke-dasharray="2.4 2.8" stroke-linecap="round"/><ellipse cx="15" cy="24" rx="5" ry="6.4" fill="#000"/><ellipse cx="27" cy="24" rx="5" ry="6.4" fill="#000"/></mask></defs><path d="M7 7h34a4 4 0 0 1 4 4v7.8a5.2 5.2 0 0 0 0 10.4V37a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-7.8a5.2 5.2 0 0 0 0-10.4V11a4 4 0 0 1 4-4z" fill="currentColor" mask="url(#' + id + ')"/><circle cx="17.5" cy="22.2" r="2.8" fill="currentColor"/><circle cx="29.5" cy="22.2" r="2.8" fill="currentColor"/></svg>';
  },
  esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
  miniTicket: function (o) {
    var e = IB.esc;
    return '<div class="mt" style="background:' + o.bg + ';color:' + o.ink + '"><div class="h"><span>' + e(o.issuer) + '</span><span>No.' + o.serial + '</span></div>' +
      '<div class="d">' + e(o.doc) + '</div><div class="n">' + e(o.room) + '</div><div class="t">' + e(o.title) + '</div>' +
      '<div class="s"><span>이방뭐야 발급</span><b>#' + o.serial.toLocaleString('ko-KR') + '</b></div></div>';
  },
  /* 맥락 신경망(ctx-model.bin)이 사이트에 들어가면 true 로. 홈 · 업로드 창의 보안 문구가 신경망 문장으로 바뀜 */
  contextModel: false,
  isProductionSite: function(url=location){
    return url.origin==='https://thisbang.com'||(url.origin==='https://knmseo.github.io'&&url.pathname.startsWith('/ibang/'));
  },
  issuancePool: function(room,pool){
    return room==='upload'&&pool==='live'&&IB.isProductionSite()?'live':'test';
  },
  storeChat: function(chat){return ChatStorage.storeChat(chat,IB.issuancePool('upload','live'));},
  sessionId: function(){return ChatStorage.id();},
  readSession: function(){return ChatStorage.read(ChatStorage.id());},
  clearSession: function(){return ChatStorage.clear();},
  loadDB: function(pool){
    const scope=IB.issuancePool('upload',pool);
    try{
      const raw=localStorage.getItem('ibang-issuance-'+scope);
      const d=JSON.parse(raw??(scope==='test'?localStorage.getItem('ibang-sim-db'):null));
      if(d&&d.serials&&Number.isSafeInteger(d.counter))return d;
    }catch(e){}
    return {serials:{},counter:38411};
  },
  saveDB: function(db,pool){
    const scope=IB.issuancePool('upload',pool);
    try{localStorage.setItem('ibang-issuance-'+scope,JSON.stringify(db));return true;}catch(e){return false;}
  },
  withIssuanceDB: async function(pool,operation){
    const scope=IB.issuancePool('upload',pool);
    const run=()=>operation(IB.loadDB(scope));
    const locks=globalThis.navigator?.locks;
    return locks?locks.request('ibang-issuance-'+scope,run):run();
  },
  /* 대화 인용을 채팅 화면처럼: rows = [{who, text | media | event, at, role}] · opt.me = 오른쪽에 둘 사람, opt.roles = 역할 이름.
     기기 안에서만 그리고, 저장 이미지에서는 data-snap-hide로 빠짐 */
  chat: function (rows, opt) {
    opt = opt || {}; var e = IB.esc, out = '', prevWho = null, prevDay = null;
    var hue = function (n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return h % 360; };
    var ev = { enter: '입장', leave: '퇴장', photo: '사진', media: '미디어' };
    (rows || []).forEach(function (r) {
      var m = /^(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(r.at || ''), day = m ? m[1] + '-' + m[2] : null, time = m ? m[3] + ':' + m[4] : (/^\d{2}:\d{2}/.test(r.at || '') ? r.at.slice(0, 5) : '');
      if (day && day !== prevDay && !opt.noDays) { out += '<p class="ibc-day">' + (+m[1]) + '월 ' + (+m[2]) + '일</p>'; prevWho = null; }
      if (day) prevDay = day;
      if (r.event && !r.text) { out += '<p class="ibc-ev">' + e((r.who ? r.who + ' · ' : '') + (ev[r.event] || '기록')) + (r.count ? ' × ' + e(r.count) : '') + (time ? ' · ' + time : '') + '</p>'; prevWho = null; return; }
      var who = r.who || '', me = opt.me && who === opt.me, cont = who === prevWho, role = opt.roles && r.role && opt.roles[r.role];
      out += '<div class="ibc-row ' + (me ? 'ibc-r' : 'ibc-l') + (cont ? ' ibc-cont' : '') + '">' +
        (me ? '' : '<span class="ibc-av" aria-hidden="true" style="--h:' + hue(who) + '">' + e(Array.from(who)[0] || '?') + '</span>') +
        '<div class="ibc-col">' + (!me && !cont && who ? '<b class="ibc-name">' + e(who) + '</b>' : '') + (role ? '<span class="ibc-role">' + e(role) + '</span>' : '') +
        '<div class="ibc-line"><p class="ibc-b' + (r.text ? '' : ' ibc-media') + '">' + e(r.text || r.media || '미디어') + '</p>' + (time ? '<time>' + time + '</time>' : '') + '</div></div></div>';
      prevWho = who;
    });
    return '<div class="ibc' + (opt.compact ? ' ibc-compact' : '') + '">' + out + '</div>';
  },
  room: function () {
    var r = new URLSearchParams(location.search).get('room');
    return r === 'upload' ? 'upload' : r === 'duo' ? 'duo' : 'group';
  }
});

/* 보안 문구: 신경망이 켜졌을 때만 신경망 문장을 보임 */
(function(){function apply(){var on=!!(window.IB&&IB.contextModel);document.querySelectorAll('[data-nn]').forEach(function(e){e.hidden=(e.getAttribute('data-nn')==='on')!==on;});}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();}})();
