(function(){
  const legacyIcons = ['stairs','first','twins','grid','split','arch'];

  const types={point:'점대칭',mirror:'좌우대칭',sharp:'날카로움',soft:'부드러움',asym:'비대칭',geometry:'기하 도형',arches:'두더지 아치',icon:'기존 아이콘'};
  const legacyIds=new Set([
    'R010','R011','R012','R013','R021','R022','R023','R024','R025','R026',
    'R036','R037','R042','R049','R050','R051','R061','R063','R075',
    'R079','R080','R081','R083','R085','R091','R092','R093','R094','R101','R107','R111'
  ]);
  function certificateRule(id){
    if(id==='R006')return 'coaster';
    if(['R007','R008','R009'].includes(id))return 'smile';
    if(id==='R016')return 'bars';
    if(legacyIds.has(id))return 'legacy';
  }
  function certificateType(id){
    if(id==='R082')return 'arches';
    const rule=certificateRule(id);
    if(!rule)return '';
    return rule==='coaster'||rule==='smile'?'asym':'icon';
  }
  function smileArtwork(random,index,colors){
    const depth=92+Math.round(random()*46);
    const left=15+Math.round(random()*26);
    const right=18+Math.round(random()*28);
    const thickness=64+Math.round(random()*35);
    const middle=(left+right)/2+depth;
    const path='M8 '+left+' Q158 '+middle+' 308 '+right+' V'+(right+thickness)+' Q158 '+(middle+thickness)+' 8 '+(left+thickness)+' Z';
    const id='lab-smile-'+index;
    return '<svg viewBox="0 0 316 270" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="1" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".55" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient></defs><path fill="url(#'+id+')" d="'+path+'"/></svg>';
  }
  const slots = Array(100);
  SelectedGeometry.ids.forEach((id,i)=>{slots[Math.round((i+1)*100/23)]='geometry'});
  let candidate=0, math=0;
  for(let i=0;i<100;i++){
    if(slots[i])continue;
    const pair=Math.floor(candidate/2);
    const m=pair%7===0 ? -1 : math++%6;
    slots[i]=m<0 ? 'geometry' : m===0 ? 'asym' : m===1 ? 'mirror' : m===2 ? 'soft' : m===4 ? 'sharp' : 'point';
    candidate++;
  }
  function preferredPaper(title){
    if(/새벽|심야|한밤|밤샘|밤늦|늦은\s*밤|야간|자정|취침/.test(title))return 'dark';
    if(/아침|기상|오전|모닝|개장/.test(title))return 'light';
    return null;
  }
  function design(state,i,spec,rng,legacyArtwork){
    const key=state.seed+'|'+spec.id;
    const random=rng(key+'|design|'+i);
    const offset=state.cert==='R082'?0:Math.floor(rng(state.seed+'|layout')()*100);
    const dedicated=state.mode==='5';
    const rule=dedicated ? certificateRule(spec.id) : undefined;
    const type=(dedicated && certificateType(spec.id))||state.fam||slots[(offset+i)%100];
    /* 다섯 장마다 0번은 네온, 2번은 어두운 종이, 나머지는 밝은 종이. 색은 메인 색상 하나에서 수학적으로 (colour.js) */
    const slot=(i+offset)%5;
    random(); /* 예전 고정 팔레트 고르기에 쓰던 난수: 같은 시드의 모양이 그대로 나오게 */
    const paper=preferredPaper(spec.name);
    const kind=paper||(slot===0?'neon':slot===2?'dark':'light');
    const colourRandom=rng(key+'|colour|'+i);
    const palette=type==='soft' && !paper
      ? LabColour.arc(colourRandom) : LabColour.palette(colourRandom,kind);
    const [name,bg,ink,a,b,c]=palette;
    const colors=[a,b,c].concat(palette.extra||[]);
    let art,label=types[type];
    const variant=Math.floor(rng(key+'|variant')()*100)+i;
    if(rule==='smile'){
      art=smileArtwork(random,i,colors);
      label='아래로 볼록한 곡선';
    }else if(rule){
      art=legacyArtwork(random,spec.id,rule,colors);
      label={legacy:'기존 아이콘',bars:'막대그래프',coaster:'단일 롤러코스터 곡선'}[rule];
    }else if(type==='geometry'){
      const ids=SelectedGeometry.ids;
      const id=ids[variant%ids.length];
      art=SelectedGeometry.render(id,colors,i);
      label+=' '+id;
    }else if(type==='arches'||type==='icon'){
      const icon=type==='arches' ? (i%2?'molesReverse':'moles') : legacyIcons[variant%legacyIcons.length];
      art=KeywordShapes.svg(icon,i,palette.slice(1)).svg;
    }else if(type==='mirror'||type==='sharp'||type==='soft'){
      const m=ShapePools.art(random,i,colors,type);
      art=m.svg; label+=' '+m.note;
    }else{
      art=AbstractMath.art(random,i,colors,spec.name,type==='point');
    }
    return {art,bg,ink,name,label,type,kind:palette.kind,hue:palette.hue,colors};
  }
  window.LabDesign={types,design,certificateType};
})();
