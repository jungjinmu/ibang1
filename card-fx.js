/* 카드 질감 · 반사 (실험실에서 만들어 실제 발급 카드에도 씀)
   - 그림 칸 유광(빛 점 · 띠가 기울기를 따라감), 이방뭐야 · 발급 기관 로고만 은박(기울이면 무지개), 발급 번호 Geist Mono
   - 질감 6가지: 매끈 · 그레인 · 고운 망점 · 하프톤 · 주사선 · 디더 그라데이션
   IB.ticket이 o.labFx가 있으면 CardFx.fx로 덧씌우고, 캔버스로 다시 그리는 질감은 화면에 들어오면 저절로 그림(MutationObserver) */
(function(){
  /* 반사 성질: 그림 칸은 유광(빛 점 · 띠가 기울기를 따라감), 아래쪽 로고 · 번호는 홀로그램 포일(기울이면 색이 돎), 종이는 무광.
     카드 HTML(IB.ticket)을 받아 실험실에서만 덧씌움 */
  let FXN=0;
  /* 필름 그레인 + 디더링 무늬: 캔버스로 한 번 만들어 CSS 변수로 (그림 모양대로만 덮임)
     그레인 = 픽셀마다 밝기 무작위(부드러운 잡음), 디더 = 4×4 베이어 행렬 점(규칙적인 망점) */
  (function(){
    try{
      const c=document.createElement('canvas'),x=c.getContext('2d'); c.width=c.height=128;
      const g=x.createImageData(128,128); let s=7;
      for(let p=0;p<g.data.length;p+=4){s=(s*16807)%2147483647;const v=128+(s%97)-48;g.data[p]=g.data[p+1]=g.data[p+2]=v;g.data[p+3]=255;}
      x.putImageData(g,0,0); const grain=c.toDataURL();
      const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; c.width=c.height=4; const d=x.createImageData(4,4);
      for(let k=0;k<16;k++){const v=BAYER[k]<8?0:255;d.data[k*4]=d.data[k*4+1]=d.data[k*4+2]=v;d.data[k*4+3]=255;}
      x.putImageData(d,0,0);
      document.documentElement.style.setProperty('--lab-grain',"url('"+grain+"')");
      document.documentElement.style.setProperty('--lab-dither',"url('"+c.toDataURL()+"')");
    }catch(e){}
  })();
  /* 유광 층은 그림 모양대로만: 그림 SVG를 그대로 마스크로 써서 종이 부분엔 빛이 안 닿게 */
  const dataUrl=svg=>"url('data:image/svg+xml,"+encodeURIComponent(svg).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29')+"')";
  function gloss(html){
    const g=html.indexOf('tc-art tc-gen'); if(g<0)return html;
    const shapeMask=html.slice(g).match(/class="lab-shape" style="[^"]*?(-webkit-mask:[^"]*)"/);
    let mask='';
    if(shapeMask){ mask=shapeMask[1].replace(/&quot;/g,'"'); }
    else{
      const a=html.indexOf('<svg',g); if(a<0)return html;
      let depth=0,k=a,end=-1;
      const re=/<svg\b|<\/svg>/g; re.lastIndex=a; let m;
      while((m=re.exec(html))){ depth+=m[0]==='</svg>'?-1:1; if(!depth){end=m.index+6;break;} }
      if(end<0)return html;
      let svg=html.slice(a,end); if(!/xmlns=/.test(svg))svg=svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
      const u=dataUrl(svg); mask='-webkit-mask:'+u+' 50% 50%/100% 100% no-repeat;mask:'+u+' 50% 50%/100% 100% no-repeat;';
      void k;
    }
    /* 그림 칸 div 끝(</div>) 바로 앞에 넣음: 첫 번째 tc-gen 열린 태그 뒤의 짝 닫힘을 찾음 */
    const open=html.indexOf('>',g)+1; let depth=1,i=open; const re2=/<div\b|<\/div>/g; re2.lastIndex=open; let m2;
    while((m2=re2.exec(html))){ depth+=m2[0]==='</div>'?-1:1; if(!depth){i=m2.index;break;} }
    const m=mask.replace(/"/g,'&quot;');
    return html.slice(0,i)+'<i class="lab-grain" aria-hidden="true" style="'+m+'"></i><i class="lab-gloss" aria-hidden="true" style="'+m+'"></i>'+html.slice(i);
  }
  function fx(html,o){
    const f=o&&o.labFx; if(!f)return html;
    const id='labfoil'+(FXN++), cls=' lab-fx lab-'+f.kind+' lab-tex-'+(f.tex||'grain');
    html=html.replace(/(class="tkx tk-card)([^"]*")([^>]*?style=")/,'$1'+cls+'$2 data-tex="'+(f.tex||'grain')+'" data-lo="'+(f.lo||'')+'" data-hi="'+(f.mid||f.hi||'')+'"$3--hue0:'+(f.hue||0)+';');
    html=gloss(html);
    const at=html.indexOf('<div class="tc-foot');
    if(at<0)return html;
    const open=html.indexOf('>',at)+1;
    const defs='<svg class="lab-foil-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop class="lf1" offset="0"/><stop class="lf2" offset=".5"/><stop class="lf3" offset="1"/></linearGradient></defs></svg>';
    return html.slice(0,at)+html.slice(at,open)+defs+html.slice(open).replace(/currentColor/g,'url(#'+id+')');
  }
  /* 디더 그라데이션: 그림 SVG를 캔버스에 그려 색만 다시 칠함. 모양 가장자리는 원래 벡터 마스크로 잘라 매끈하게(통째 픽셀화 없음) */
  const BAYER8=(()=>{const m=[[0]];for(let n=1;n<8;n*=2){const o=[];for(let y=0;y<2*n;y++){o.push([]);for(let x=0;x<2*n;x++){const q=[[0,2],[3,1]][Math.floor(y/n)][Math.floor(x/n)];o[y].push(4*m[y%n][x%n]+q);}}m.splice(0,m.length,...o);}return m;})();
  const hex=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
  /* 무늬는 모두 캔버스에 그려 이미지로: 작게 보일 때 브라우저가 부드럽게 줄여서 물결무늬(모아레)가 안 생김
     디더 그라데이션 = 두 색 베이어 디더(가장자리는 원래 벡터 마스크), 하프톤 = 점, 주사선 = 가로줄 */
  function raster(root){
    root.querySelectorAll('.lab-fx[data-tex="bit"],.lab-fx[data-tex="halftone"],.lab-fx[data-tex="scan"]').forEach(card=>{
      const svg=card.querySelector('.tc-gen>svg'); if(!svg||card.dataset.rastered)return; card.dataset.rastered='1';
      const tex=card.dataset.tex, src=new XMLSerializer().serializeToString(svg).replace(/^<svg(?![^>]*xmlns=)/,'<svg xmlns="http://www.w3.org/2000/svg"');
      const img=new Image();
      img.onload=()=>{try{
        /* 실제로 보이는 크기(기기 픽셀)에 맞춰 그림: 점 · 줄 간격이 정수 픽셀이라 늘이거나 줄일 일이 없음 */
        const box=card.querySelector('.tc-gen').getBoundingClientRect(), dpr=window.devicePixelRatio||1, s=Math.max(0.2,box.width/316);
        const W2=Math.max(80,Math.round(box.width*dpr)), H2=Math.round(W2*270/316), u=dpr*s, out=document.createElement('canvas'); out.width=W2; out.height=H2; const ox=out.getContext('2d');
        let masked=false;
        if(tex==='bit'){
          const step=Math.max(2,Math.round(2*u)), w=Math.ceil(W2/step), h=Math.ceil(H2/step), a=document.createElement('canvas'); a.width=w; a.height=h; const ax=a.getContext('2d');
          ax.fillStyle=card.dataset.hi||'#888'; ax.fillRect(0,0,w,h); ax.drawImage(img,0,0,w,h);
          const d=ax.getImageData(0,0,w,h), p=d.data, lo=hex(card.dataset.lo||'#000000'), hi=hex(card.dataset.hi||'#ffffff');
          let mn=1,mx=0; for(let k=0;k<p.length;k+=4){const L=(0.299*p[k]+0.587*p[k+1]+0.114*p[k+2])/255;mn=Math.min(mn,L);mx=Math.max(mx,L);}
          const span=Math.max(0.05,mx-mn);
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4, L=((0.299*p[k]+0.587*p[k+1]+0.114*p[k+2])/255-mn)/span, c=L>(BAYER8[y%8][x%8]+0.5)/64?hi:lo; p[k]=c[0];p[k+1]=c[1];p[k+2]=c[2];p[k+3]=255;}
          ax.putImageData(d,0,0); ox.imageSmoothingEnabled=false; ox.drawImage(a,0,0,w*step,h*step); masked=true;
        }else{
          ox.drawImage(img,0,0,W2,H2); ox.globalCompositeOperation='source-atop'; ox.fillStyle='rgba(0,0,0,.2)';
          if(tex==='halftone'){const c=Math.max(4,Math.round(4*u)),r=c*0.3;for(let y=c/2;y<H2;y+=c)for(let x=(y/c%2?c/2:0)+c/2;x<W2;x+=c){ox.beginPath();ox.arc(x,y,r,0,Math.PI*2);ox.fill();}}
          else{const per=Math.max(3,Math.round(3.5*u)),th=Math.max(1,Math.round(per*0.4));for(let y=0;y<H2;y+=per)ox.fillRect(0,y,W2,th);}
        }
        const url=out.toDataURL(), el=document.createElement('img'); el.src=url; el.alt=''; el.className='lab-raster';
        const g=card.querySelector('.lab-gloss'); if(masked&&g){el.style.webkitMask=g.style.webkitMask||g.style.mask;el.style.mask=g.style.mask||g.style.webkitMask;}
        svg.replaceWith(el);
      }catch(e){}};
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);
    });
  }
  /* 질감: 카드마다 시드로 하나. 덮개(그레인 · 고운 망점 · 하프톤 · 주사선)는 CSS, 디더 그라데이션은 그림 색을 캔버스로 다시 칠함, 매끈은 덮개 없이 원래 그라데이션 */
  const TEX=[['plain','매끈',25],['grain','그레인',20],['fine','고운 망점',15],['halftone','하프톤',10],['scan','주사선',10],['bit','디더 그라데이션',20]];
  const TEX_KO=Object.fromEntries(TEX.map(t=>[t[0],t[1]]));
  function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  /* 시드 문자열 → 질감 (가중치 그대로) */
  function texFor(seed){let v=fnv(seed+'|tex')%100;for(const [k,,w] of TEX){if((v-=w)<0)return k;}return 'grain';}
  /* 새로 붙은 카드도 알아서: 디더 · 하프톤 · 주사선은 그린 뒤 크기에 맞춰 다시 그림 */
  let queued=false;
  function sweep(){queued=false;raster(document);}
  function start(){try{new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(sweep);}}).observe(document.documentElement,{childList:true,subtree:true});sweep();}catch(e){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  window.CardFx={fx,raster,TEX,TEX_KO,texFor};
})();
