/* Approved shapes from the numbered geometry study. Coordinates use its 180 × 150 viewBox. */
(function(root){
  const designs = new Map([
    [1, "<circle cx=\"34.5\" cy=\"37.5\" r=\"17.5\"/><path transform=\"translate(57 20) rotate(180 58.5 58.5)\" d=\"M0 117 A117 117 0 0 1 117 0 V117 Z\"/>"],
    [3, "<circle cx=\"34\" cy=\"119\" r=\"18\"/><path transform=\"translate(58 19) rotate(90 59 59)\" d=\"M0 118 A118 118 0 0 1 118 0 V118 Z\"/>"],
    [4, "<circle cx=\"153\" cy=\"41\" r=\"21\"/><path transform=\"translate(12 20) rotate(270 58 58)\" d=\"M0 116 A116 116 0 0 1 116 0 V116 Z\"/>"],
    [5, "<circle cx=\"152\" cy=\"38\" r=\"20\"/><rect x=\"19\" y=\"18\" width=\"96\" height=\"119\"/>"],
    [6, "<circle cx=\"44.5\" cy=\"40.5\" r=\"22.5\"/><rect x=\"78\" y=\"18\" width=\"89\" height=\"123\"/>"],
    [10, "<path transform=\"translate(58 17) rotate(0 58 58)\" d=\"M0 116 A116 116 0 0 1 116 0 V116 Z\"/><rect x=\"15\" y=\"55\" width=\"29\" height=\"76\"/>"],
    [12, "<circle cx=\"40\" cy=\"40\" r=\"32\"/><rect x=\"82\" y=\"8\" width=\"90\" height=\"64\"/><path d=\"M8 80 A64 64 0 0 1 72 144 H8Z\"/><path d=\"M108 144 A64 64 0 0 1 172 80 V144Z\"/>"],
    [14, "<path d=\"M8 8 H72 A64 64 0 0 1 8 72Z\"/><circle cx=\"140\" cy=\"40\" r=\"32\"/><path d=\"M8 144 A32 32 0 0 1 72 144Z\"/><rect x=\"82\" y=\"80\" width=\"90\" height=\"64\"/>"],
    [19, "<circle cx=\"40\" cy=\"39\" r=\"31\"/><path transform=\"translate(108 8) rotate(270 32 32)\" d=\"M0 64 A64 64 0 0 1 64 0 V64 Z\"/><path transform=\"translate(8 80) rotate(90 32 32)\" d=\"M0 64 A64 64 0 0 1 64 0 V64 Z\"/><rect x=\"82\" y=\"80\" width=\"90\" height=\"64\"/>"],
    [20, "<path d=\"M8 8 H72 A32 32 0 0 1 8 8Z\"/><path d=\"M108 8 H172 V72 A64 64 0 0 1 108 8Z\"/><rect x=\"8\" y=\"80\" width=\"90\" height=\"64\"/><path d=\"M108 144 A32 32 0 0 1 172 144Z\"/>"],
    [21, "<rect x=\"18\" y=\"16\" width=\"47\" height=\"119\"/><rect x=\"75\" y=\"16\" width=\"87\" height=\"53\"/>"],
    [22, "<rect x=\"15\" y=\"17\" width=\"149\" height=\"44\"/><rect x=\"106\" y=\"72\" width=\"58\" height=\"64\"/>"],
    [23, "<rect x=\"16\" y=\"15\" width=\"69\" height=\"120\"/><path transform=\"translate(85 34) rotate(90 43 43)\" d=\"M0 43 A43 43 0 0 1 86 43 Z\"/>"],
    [27, "<rect x=\"20\" y=\"17\" width=\"53\" height=\"118\"/><path transform=\"translate(83 17) rotate(90 40 40)\" d=\"M0 80 A80 80 0 0 1 80 0 V80 Z\"/>"],
    [29, "<rect x=\"16\" y=\"12\" width=\"63\" height=\"51\"/><rect x=\"16\" y=\"72\" width=\"63\" height=\"66\"/><path transform=\"translate(88 47) rotate(0 45.5 45.5)\" d=\"M0 91 A91 91 0 0 1 91 0 V91 Z\"/>"],
    [34, "<path transform=\"translate(22 27) rotate(90 46 46)\" d=\"M0 92 A92 92 0 0 1 92 0 V92 Z\"/><rect x=\"114\" y=\"27\" width=\"49\" height=\"92\"/>"],
    [35, "<rect x=\"22\" y=\"25\" width=\"66\" height=\"110\"/><path transform=\"translate(88 69) rotate(0 33 33)\" d=\"M0 66 A66 66 0 0 1 66 0 V66 Z\"/>"],
    [36, "<rect x=\"31\" y=\"41\" width=\"76\" height=\"94\"/><path transform=\"translate(107 65) rotate(0 35 35)\" d=\"M0 70 A70 70 0 0 1 70 0 V70 Z\"/>"],
    [39, "<path transform=\"translate(22 33) rotate(180 44.5 44.5)\" d=\"M0 89 A89 89 0 0 1 89 0 V89 Z\"/><rect x=\"111\" y=\"70\" width=\"54\" height=\"52\"/><circle cx=\"152\" cy=\"57\" r=\"13\"/>"],
    [41, "<rect x=\"15\" y=\"15\" width=\"52\" height=\"120\"/><path transform=\"translate(81 13) rotate(180 45.5 45.5)\" d=\"M0 91 A91 91 0 0 1 91 0 V91 Z\"/><circle cx=\"134.5\" cy=\"124.5\" r=\"15.5\"/>"],
    [43, "<circle cx=\"41.5\" cy=\"41.5\" r=\"27.5\"/><rect x=\"15\" y=\"81\" width=\"52\" height=\"55\"/><path transform=\"translate(78 40) rotate(180 48.5 48.5)\" d=\"M0 97 A97 97 0 0 1 97 0 V97 Z\"/>"],
    [44, "<rect x=\"20\" y=\"20\" width=\"72\" height=\"117\"/><circle cx=\"127.5\" cy=\"42.5\" r=\"22.5\"/><path transform=\"translate(105 76) rotate(0 30.5 30.5)\" d=\"M0 61 A61 61 0 0 1 61 0 V61 Z\"/>"]
  ]);

  const centeredTransforms = new Map();
  function centerArtwork(id){
    if(centeredTransforms.has(id))return centeredTransforms.get(id);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.style.cssText='position:absolute;width:0;height:0;visibility:hidden;pointer-events:none';
    svg.innerHTML='<g>'+designs.get(id)+'</g>';
    document.body.append(svg);
    let bounds;
    try { bounds=svg.firstElementChild.getBBox(); } finally { svg.remove(); }
    const x=90-bounds.x-bounds.width/2;
    const y=75-bounds.y-bounds.height/2;
    const transform='translate('+x+' '+y+')';
    centeredTransforms.set(id,transform);
    return transform;
  }
  function render(id, [light, middle, dark], instance=id){
    const gradient = 'selected-geometry-' + instance;
    return '<svg viewBox="0 0 180 150" aria-hidden="true" data-geometry-id="' + id + '">' +
      '<defs><linearGradient id="' + gradient + '" x2="1" y2="1">' +
      '<stop stop-color="' + light + '"/><stop offset=".55" stop-color="' + middle +
      '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient></defs>' +
      '<g transform="'+centerArtwork(id)+'" fill="url(#' + gradient + ')">' + designs.get(id) + '</g></svg>';
  }

  root.SelectedGeometry = { ids: Object.freeze([...designs.keys()]), render };
})(globalThis);
