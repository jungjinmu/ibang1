/* Cubic polynomial boundaries with linear x(t), for the math artwork. */
(function(root){
  const profiles=[
    [[18,170,12,35],[145,264,112,232]],
    [[222,22,13,57],[222,246,187,57]],
    [[20,100,134,66],[171,133,224,252]],
    [[55,4,174,30],[195,108,260,140]],
    [[12,58,108,31],[12,230,265,31]],
    [[205,70,18,24],[205,251,139,24]],
    [[32,80,90,78],[32,260,270,235]],
    [[70,9,118,20],[70,169,255,200]],
    [[14,18,146,84],[182,219,261,254]],
    [[244,52,4,86],[244,198,133,86]],
    [[26,174,112,38],[168,226,230,246]],
    [[24,186,40,62],[160,270,194,231]],
    [[32,123,105,57],[218,247,187,253]],
    [[37,192,12,46],[193,255,169,212]]
  ];
  const fmt=n=>Number(n.toFixed(2));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const evaluate=(p,t)=>{const u=1-t;return u*u*u*p[0]+3*u*u*t*p[1]+3*u*t*t*p[2]+t*t*t*p[3];};
  function fit(top,bottom){
    const ys=[];
    for(let j=0;j<=100;j++){ys.push(evaluate(top,j/100),evaluate(bottom,j/100));}
    const lo=Math.min(...ys), hi=Math.max(...ys), scale=246/Math.max(hi-lo,1);
    const adjust=p=>p.map(y=>12+(y-lo)*scale);
    return [adjust(top),adjust(bottom)];
  }
  function curve(y,reverse=false){
    return reverse ? 'C208 '+fmt(y[2])+' 108 '+fmt(y[1])+' 8 '+fmt(y[0])
      : 'C108 '+fmt(y[1])+' 208 '+fmt(y[2])+' 308 '+fmt(y[3]);
  }
  function band(top,bottom){
    return 'M8 '+fmt(top[0])+' '+curve(top)+' L308 '+fmt(bottom[3])+' '+curve(bottom,true)+' Z';
  }
  function soften(top,bottom,bandCount,thicken){
    const center=mix(top,bottom,.5);
    const averageWidth=bottom.reduce((sum,y,i)=>sum+y-top[i],0)/4;
    const slope=center[3]-center[0];
    const axis=center.map((_,i)=>center[0]+slope*i/3);
    const spine=mix(axis,center,.78);
    const verticalTravel=Math.max(...spine)-Math.min(...spine);
    // Give steep ribbons and multi-band silhouettes more material before fitting.
    const widthFloor=Math.max(averageWidth*.92, verticalTravel*(.43+.22*bandCount), 58+20*bandCount);
    const width=bottom.map((y,i)=>{
      const originalWidth=y-top[i];
      return thicken
        ? Math.max(widthFloor,(originalWidth*.68+averageWidth*.32)*1.26)
        : originalWidth*.80+averageWidth*.20;
    });
    return [spine.map((y,i)=>y-width[i]/2),spine.map((y,i)=>y+width[i]/2)];
  }
  function art(r,index,colors,title='',pointSymmetric=false){
    const [a,b,c]=colors, k='math'+index;
    let top,bottom;
    if(pointSymmetric){
      const symmetricProfiles=[[15,90,10,175],[22,170,35,155],[55,-20,166,110],[28,100,112,235],
        [34,156,13,62],[48,8,171,95]];
      top=/여운.*남기기/.test(title) ? symmetricProfiles[0] : symmetricProfiles[Math.floor(r()*symmetricProfiles.length)];
      bottom=top.slice().reverse().map(y=>270-y);
    } else if(/대화 개근/.test(title)){
      top=[12,2,48,223]; bottom=[12,245,270,255];
    } else if(/단톡방 실세/.test(title)){
      top=[16,70,70,18]; bottom=[142,236,275,153];
    } else if(/외계인/.test(title)){
      top=[18,220,190,20]; bottom=[110,270,245,125];
    } else {
      const preset=profiles[(index*3+Math.floor(r()*3))%profiles.length];
      const delta=Array.from({length:4},()=> (r()-.5)*8);
      top=preset[0].map((v,i)=>v+delta[i]);
      bottom=preset[1].map((v,i)=>Math.max(top[i],v+delta[i]));
    }
    const bandRoll=r();
    const bandCount=bandRoll<.88 ? 1 : bandRoll<.98 ? 2 : 3;
    const [previewTop,previewBottom]=fit(...soften(top,bottom,bandCount,false));
    const bandShare=bandCount===3 ? .23 : bandCount===2 ? .41 : 1;
    const thickness=Array.from({length:21},(_,i)=>
      (evaluate(previewBottom,i/20)-evaluate(previewTop,i/20))*bandShare);
    const narrowest=Math.min(...thickness);
    const typical=thickness.reduce((sum,value)=>sum+value,0)/thickness.length;
    const thicken=bandCount===1 ? narrowest<55 || typical<78 : narrowest<40 || typical<49;
    const sections=bandCount===3 ? (thicken ? [[0,.26],[.37,.63],[.74,1]] : [[0,.23],[.385,.615],[.77,1]])
      : bandCount===2 ? (thicken ? [[0,.44],[.56,1]] : [[0,.41],[.59,1]]) : [[0,1]];
    [top,bottom]=thicken ? fit(...soften(top,bottom,bandCount,true)) : [previewTop,previewBottom];
    const smallestShare=Math.min(...sections.map(([start,end])=>end-start));
    const minimumWidth=(bandCount===1 ? 64 : bandCount===2 ? 49 : 43)/smallestShare;
    // Discard an edge pair that still tapers and use a broad ribbon with the same flow.
    if (top.some((y,i)=>bottom[i]-y<minimumWidth)){
      const centers=mix(top,bottom,.5);
      const travel=Math.max(...centers)-Math.min(...centers);
      const midrange=(Math.max(...centers)+Math.min(...centers))/2;
      const scale=Math.min(1,(246-minimumWidth)/Math.max(travel,1));
      const spine=centers.map(y=>135+(y-midrange)*scale);
      top=spine.map(y=>y-minimumWidth/2);
      bottom=spine.map(y=>y+minimumWidth/2);
    }
    const d=sections.map(([start,end])=>band(mix(top,bottom,start),mix(top,bottom,end))).join(' ');
    const geometry = `<path d="${d}"/>`;
    const flip=!/상임 민원인|여운.*남기기|대화 개근|단톡방 실세|외계인/.test(title)&&r()<.5;
    return `<svg viewBox="0 0 316 270" aria-hidden="true" data-math-symmetry="${pointSymmetric?'point':'asymmetric'}" data-thickness-adjusted="${thicken}">
      <defs>
        <linearGradient id="${k}g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
        <radialGradient id="${k}l" cx="24%" cy="18%" r="68%"><stop stop-color="${a}"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
        <clipPath id="${k}c">${geometry}</clipPath>
      </defs>
      <g ${flip?'transform="translate(316 0) scale(-1 1)"':''}>
        <g clip-path="url(#${k}c)"><rect width="316" height="270" fill="url(#${k}g)"/>
          <rect width="316" height="270" fill="url(#${k}l)"/></g>
      </g>
    </svg>`;
  }
  root.AbstractMath={art};
})(globalThis);
