(function(){
  const palettes = [
    ['Saffron', '#faf5e4', '#652c65', '#edb94a', '#cb743f', '#ad3974'],
    ['Atlantic', '#f7f2df', '#18394e', '#56c9d6', '#28799a', '#233e66'],
    ['Peach', '#fbede0', '#773c43', '#ffc486', '#ed7051', '#ae3859'],
    ['Lichen', '#f2efd9', '#384c36', '#d0db71', '#729b52', '#345b50'],
    ['Lilac', '#f1eaf3', '#514184', '#f4a7cb', '#a78add', '#5c56a1'],
    ['After hours', '#222638', '#eee6d8', '#fc8564', '#a04d91', '#414987'],
    ['Lagoon', '#e9f0e4', '#235450', '#b0e5a0', '#42a998', '#326e93'],
    ['Cobalt', '#f3eee2', '#28458b', '#85adff', '#416be3', '#49339a'],
    ['Rose', '#f8e9e4', '#743550', '#ffb296', '#e85a81', '#9d3b70'],
    ['Amber', '#f8f0d8', '#684625', '#f9d962', '#e99b37', '#c55c36'],
    ['Plum', '#eee9f1', '#49325e', '#d8a6df', '#9965b1', '#594b91'],
    ['Ocean', '#263641', '#dcece8', '#5bc3b7', '#397d9a', '#304570'],
    ['Persimmon', '#f8eadb', '#743a29', '#ffb270', '#eb6741', '#a2383e'],
    ['Iris', '#eeebf4', '#423d7d', '#a5b9ff', '#7565d6', '#493e9c'],
    ['Moss', '#e9ebda', '#3e5031', '#b9cd70', '#708c49', '#405941'],
    ['Berry', '#292234', '#f3dfdf', '#ff8c9e', '#b34d85', '#66438d'],
    ['Sandstone', '#f4ebdc', '#644731', '#edc18a', '#c28959', '#8c594b'],
    ['Glacier', '#e5eff0', '#254c61', '#8de1e0', '#4a9cbf', '#4265a3'],
    ['Fig', '#f1e6e8', '#623952', '#efa8b6', '#bd688d', '#794c83'],
    ['Spruce', '#20362f', '#e0ebdb', '#8fd2a1', '#489a79', '#376a74'],
    ['Lemon', '#f8f2d7', '#635024', '#f6dc5b', '#d8a443', '#a46b38'],
    ['Denim', '#e7eaf0', '#314674', '#89aef0', '#537fba', '#424b91'],
    ['Coral', '#f9e8df', '#783f43', '#ffb997', '#e97868', '#b34668'],
    ['Dusk', '#272938', '#ede3dd', '#f2a77d', '#a96797', '#57539e']
  ];
  const darkPalettes = palettes.filter(([name]) => ['After hours','Ocean','Berry','Dusk'].includes(name));
  const lightPalettes = palettes.filter(palette => !darkPalettes.includes(palette));
  const legacyIcons = ['stairs','first','twins','grid','split','arch'];

  const types={point:'점대칭',asym:'비대칭',geometry:'기하 도형',arches:'두더지 아치',icon:'기존 아이콘'};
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
    slots[i]=pair%7===0 ? 'geometry' : (math++%6===0 ? 'asym' : 'point');
    candidate++;
  }
  function design(state,i,spec,rng,legacyArtwork){
    const key=state.seed+'|'+spec.id;
    const random=rng(key+'|design|'+i);
    const offset=state.cert==='R082'?0:Math.floor(rng(state.seed+'|layout')()*100);
    const dedicated=state.mode==='5';
    const rule=dedicated ? certificateRule(spec.id) : undefined;
    const type=(dedicated && certificateType(spec.id))||state.fam||slots[(offset+i)%100];
    const pool=[0,2].includes((i+offset)%5) ? darkPalettes : lightPalettes;
    const palette=pool[Math.floor(random()*pool.length)];
    const [name,bg,ink,a,b,c]=palette;
    const colors=[a,b,c];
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
      art=SelectedGeometry.render(id,colors);
      label+=' '+id;
    }else if(type==='arches'||type==='icon'){
      const icon=type==='arches' ? (i%2?'molesReverse':'moles') : legacyIcons[variant%legacyIcons.length];
      art=KeywordShapes.svg(icon,i,palette.slice(1)).svg;
    }else{
      art=AbstractMath.art(random,i,colors,spec.name,type==='point');
    }
    return {art,bg,ink,name,label,type};
  }
  window.LabDesign={types,design,certificateType};
})();
