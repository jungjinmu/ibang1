/* Asymmetric abstract forms for the keyword study. */
(function(root){
  const p=d=>`<path d="${d}" fill-rule="evenodd" clip-rule="evenodd"/>`;
  const c=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const shapes={
    moles:p('M10 246 V102 A68 68 0 0 1 146 102 V246 Z M169 246 V129 A68 68 0 0 1 305 129 V246 Z'),
    molesReverse:p('M10 246 V126 A69 69 0 0 1 148 126 V246 Z M172 246 V93 A66 66 0 0 1 304 93 V246 Z'),
    question:p('M25 238 V147 C25 65 89 20 175 20 H291 V66 H186 C118 66 76 103 76 162 V238 Z'),
    bang:p('M94 238 L151 22 H255 L172 238 Z M189 64 L150 209 H165 L218 64 Z'),
    laugh:p('M24 73 L176 24 L204 69 L52 118 Z M65 136 L218 87 L246 132 L93 181 Z M107 200 L260 151 L288 196 L135 245 Z'),
    moon:p('M198 17 C89 25 24 82 24 158 C24 211 71 251 133 251 H288 C179 234 120 191 120 132 C120 78 148 42 198 17 Z'),
    sun:p('M25 202 C42 93 109 34 198 34 C240 34 274 46 298 65 L298 202 Z M16 218 H298 V244 H16 Z'),
    stairs:p('M24 247 V175 H91 V123 H157 V72 H226 V24 H292 V247 Z'),
    continuous:p('M16 165 C87 51 158 28 300 36 L300 84 C178 80 112 111 52 213 Z M71 220 C136 117 201 96 300 104 V152 C220 148 161 169 105 247 Z'),
    stack:p('M26 59 L241 24 L290 66 L75 101 Z M26 114 L241 79 L290 121 L75 156 Z M26 169 L241 134 L290 176 L75 211 Z'),
    peak:p('M14 243 C62 233 93 189 123 111 C144 56 153 22 177 22 C194 22 203 49 218 88 C246 164 266 212 302 239 L302 250 H14 Z'),
    first:c(77,80,36)+p('M119 247 C121 135 194 58 296 43 V247 Z'),
    target:p('M18 247 C18 106 109 24 248 24 H298 V55 H247 C130 55 52 123 52 247 Z M72 247 C72 140 139 77 247 77 H298 V107 H247 C160 107 103 159 103 247 Z M124 247 C124 171 171 129 247 129 H298 V160 H247 C189 160 154 192 154 247 Z'),
    twins:p('M16 234 C27 129 80 51 163 23 L148 201 Z M164 244 L179 72 C237 52 279 55 300 64 V207 Z'),
    wave:p('M10 25 C100 112 202 124 306 57 V141 C220 207 106 202 10 113 Z'),
    loop:p('M298 41 C174 10 63 59 26 148 C4 202 59 251 145 250 L267 240 L261 208 L148 218 C85 220 45 196 61 155 C95 80 185 45 298 74 Z'),
    clock:p('M286 38 C171 17 65 67 26 163 C13 198 19 226 32 249 L71 226 C57 204 59 185 69 163 C105 91 190 53 286 76 Z M202 123 L286 100 V126 L207 151 Z'),
    grid:p('M21 56 L141 23 L141 119 L21 151 Z M155 20 L294 20 L294 111 L155 119 Z M21 164 L141 132 V241 L21 249 Z M155 132 L294 124 V221 L155 241 Z'),
    split:p('M17 27 H147 C141 84 124 158 93 245 H17 Z M173 27 H300 V245 H121 C150 161 167 83 173 27 Z'),
    dots:p('M22 191 L68 177 V230 L22 244 Z M102 121 L150 106 V179 L102 195 Z M187 43 L245 24 V117 L187 137 Z'),
    ribbon:p('M0 22 C105 70 211 -20 316 24 V72 C211 28 105 118 0 70 Z M0 112 C105 160 211 70 316 114 V162 C211 118 105 208 0 160 Z M0 202 C105 250 211 160 316 204 V252 C211 208 105 298 0 250 Z'),
    arch:p('M20 246 C20 101 99 23 233 23 H296 V246 H249 V70 H224 C129 70 67 131 67 246 Z'),
    circle:p('M16 246 C43 121 121 38 249 22 L300 22 V139 C211 139 154 171 114 246 Z'),
    abstract:p('M16 27 C104 104 217 105 300 43 V207 C214 247 106 240 16 174 Z')
  };
  const palettes=[
    ['#faf5e4','#652c65','#edb94a','#cb743f','#ad3974'],
    ['#f7f2df','#18394e','#56c9d6','#28799a','#233e66'],
    ['#222638','#eee6d8','#fc8564','#a04d91','#414987'],
    ['#f1eaf3','#514184','#f4a7cb','#a78add','#5c56a1'],
    ['#f2efd9','#384c36','#d0db71','#729b52','#345b50'],
    ['#f3eee2','#28458b','#85adff','#416be3','#49339a'],
    ['#263641','#dcece8','#5bc3b7','#397d9a','#304570']
  ];
  function svg(shape,index,palette=palettes[index%palettes.length]){
    const [paper,ink,a,b,c]=palette, k='shape'+index;
    return {paper,ink,svg:`<svg viewBox="0 0 316 270" aria-hidden="true">
      <defs><linearGradient id="${k}g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <radialGradient id="${k}l" cx="20%" cy="18%" r="65%"><stop stop-color="${a}"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
      <clipPath id="${k}c">${shapes[shape]||shapes.abstract}</clipPath>
      <filter id="${k}n"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="3" stitchTiles="stitch"/></filter></defs>
      <g clip-path="url(#${k}c)"><rect width="316" height="270" fill="url(#${k}g)"/><rect width="316" height="270" fill="url(#${k}l)"/>
      <rect width="316" height="270" filter="url(#${k}n)" opacity=".07" style="mix-blend-mode:soft-light"/></g></svg>`};
  }
  root.KeywordShapes={svg};
})(globalThis);
