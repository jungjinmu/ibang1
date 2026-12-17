/* 고른 모양 묶음 두 가지 (무작위 생성 대신 손으로 그린 목록에서 고름)
   - 좌우대칭: 문 · 아치 · 돔 · 그릇 · 왕관. 곡선은 원호나 2차 곡선만 써서 변곡점이 없음(볼록하거나 오목하기만)
   - 날카로움: 모서리가 뾰족한 모양. 사선 띠 · 물결 띠 · 꺾쇠 · 번개 · 쐐기 · 네 꼭지 별 · 나비넥타이 · 깃발 · 렌즈 · 톱니
   그림 칸 316×270. 좌우대칭은 색도 위(밝음) → 아래(어두움)로 칠해서 대칭을 유지 */
(function (root) {
  const W = 316, H = 270, B = 256, T = 14, CX = 158;
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /* 둥근 문: 세로 벽 + 반원 지붕. x0..x1, 꼭대기 top */
  const roundGate = (x0, x1, top, base = B) => { const rad = (x1 - x0) / 2; return `M${x0} ${base}V${top + rad}A${rad} ${rad} 0 0 1 ${x1} ${top + rad}V${base}Z`; };
  /* 반원 띠(무지개 한 줄): 가운데 cx, 바닥 base, 바깥 반지름 R(가로) · Ry(세로), 안쪽 r · ry */
  const archBand = (cx, base, R, Ry, r, ry) => `M${cx - R} ${base}A${R} ${Ry} 0 0 1 ${cx + R} ${base}H${cx + r}A${r} ${ry} 0 0 0 ${cx - r} ${base}Z`;
  const MIRROR = [
    ['둥근 문', r => roundGate(...pick(r, [[64, 252], [44, 272], [84, 232]]), T)],
    ['포물선 문', r => { const [x0, x1] = pick(r, [[48, 268], [68, 248]]), ys = pick(r, [96, 120, 140]); return `M${x0} ${B}V${ys}Q${CX} ${2 * T - ys} ${x1} ${ys}V${B}Z`; }],
    ['뾰족 문', r => { const [x0, x1] = pick(r, [[56, 260], [74, 242]]), ys = pick(r, [110, 136]), yq = pick(r, [36, 56]); return `M${x0} ${B}V${ys}Q${x0} ${yq} ${CX} ${T}Q${x1} ${yq} ${x1} ${ys}V${B}Z`; }],
    ['쌍문', r => { const w = pick(r, [118, 128]), g = pick(r, [14, 22]); return roundGate(CX - g / 2 - w, CX - g / 2, T) + roundGate(CX + g / 2, CX + g / 2 + w, T); }],
    ['세 아치', r => { const s = pick(r, [72, 64]); return roundGate(CX - 62, CX + 62, T) + roundGate(CX - 74 - s, CX - 74, 96) + roundGate(CX + 74, CX + 74 + s, 96); }],
    ['문틀', r => { const ow = pick(r, [236, 256]), iw = pick(r, [104, 124]); return roundGate(CX - ow / 2, CX + ow / 2, T) + roundGate(CX - iw / 2, CX + iw / 2, pick(r, [84, 104])); }],
    ['겹 아치', r => pick(r, [[144, 238, 96, 176, 70, 128, 24, 58], [148, 242, 108, 190, 80, 150, 40, 100]]).reduce((d, v, k, a) => k % 4 ? d : d + archBand(CX, B, a[k], a[k + 1], a[k + 2], a[k + 3]), '')],
    ['돔', r => { const rx = pick(r, [112, 126]); return `M${CX - rx} 198A${rx} 184 0 0 1 ${CX + rx} 198Z` + `M22 ${pick(r, [212, 208])}H294V${B}H22Z`; }],
    ['그릇', r => { const t = pick(r, [56, 70]); return `M${T} ${T}Q${T} ${B} ${CX} ${B}Q${W - T} ${B} ${W - T} ${T}H${W - T - t}Q${W - T - t} ${B - t} ${CX} ${B - t}Q${T + t} ${B - t} ${T + t} ${T}Z`; }],
    ['왕관', r => { const n = pick(r, [3, 5]), w = (W - 2 * T) / (n - 1) / 2, mid = pick(r, [110, 130]); let d = `M${T} ${B}V${T}`; for (let k = 0; k < n - 1; k++) { const x = T + 2 * w * k; d += `L${x + w} ${mid}L${x + 2 * w} ${T}`; } return d + `V${B}Z`; }]
  ];
  const SHARP = [
    ['사선 띠', r => { const t = pick(r, [78, 92]), y0 = pick(r, [16, 30]), y1 = pick(r, [104, 124]); return `M0 ${y0}C120 ${y0} 160 ${y1} ${W} ${y1}V${y1 + t}C160 ${y1 + t} 120 ${y0 + t} 0 ${y0 + t}Z`; }],
    ['꺾쇠', r => { const t = pick(r, [86, 104]), dip = pick(r, [196, 214]); return `M${T} 20H${T + t}L${CX} ${dip - t * 1.15}L${W - T - t} 20H${W - T}L${CX} ${dip + 40}Z`; }],
    /* 물결 띠: 위아래가 180° 돌린 짝인 S곡선, 양 끝은 칸 가장자리에서 뾰족하게 잘림 */
    ['물결 띠', r => { const v = pick(r, [99, 112]); return `M0 0C35 ${v - 19} 60 ${v} 92 ${v}C150 ${v} 215 0 268 0C292 0 308 20 316 38V270C281 ${270 - v + 19} 256 ${270 - v} 224 ${270 - v}C166 ${270 - v} 101 270 48 270C24 270 8 250 0 232Z`; }],
    ['번개', () => `M196 8L58 150H146L104 262L262 104H172L226 8Z`],
    ['쐐기', r => { const q = pick(r, [[250, 210], [214, 236]]); return `M${T} ${B}H${W - T}V${T}Q${q[0]} ${q[1]} ${T} ${B}Z`; }],
    ['네 꼭지 별', r => { const k = pick(r, [14, 26]); return `M${CX} 6Q${CX + k} ${135 - k} ${W - 8} 135Q${CX + k} ${135 + k} ${CX} 264Q${CX - k} ${135 + k} 8 135Q${CX - k} ${135 - k} ${CX} 6Z`; }],
    ['나비넥타이', r => { const g = pick(r, [8, 14]); return `M${T} 22L${CX - g} 135L${T} 248Z` + `M${W - T} 22L${CX + g} 135L${W - T} 248Z`; }],
    ['깃발', r => { const n = pick(r, [222, 196]); return `M${T} 30H${W - T}L${n} 135L${W - T} 240H${T}Z`; }],
    ['렌즈', r => { const s = pick(r, [[40, 40], [70, 20]]); return `M20 250Q${s[0]} ${s[1]} 296 20Q${W - s[0]} ${H - s[1]} 20 250Z`; }],
    ['톱니', r => { const n = pick(r, [3, 4]), w = (W - 2 * T) / n, lo = pick(r, [112, 132]); let d = `M${T} ${B}V${lo}`; for (let k = 0; k < n; k++) d += `L${T + w * (k + 1)} 36V${lo}`; return d.replace(/V\d+$/, '') + `V${B}Z`; }]
  ];
  function art(r, index, colors, kind) {
    const pool = kind === 'mirror' ? MIRROR : SHARP, [name, make] = pick(r, pool), d = make(r);
    const flip = kind !== 'mirror' && r() < 0.5, [a, b, c] = colors, k = kind + index;
    const grad = kind === 'mirror' ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="1"';
    const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" data-pool="${kind}">
      <defs><linearGradient id="${k}g" ${grad}><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
        <clipPath id="${k}c"><path clip-rule="evenodd" d="${d}"/></clipPath></defs>
      <g ${flip ? `transform="translate(${W} 0) scale(-1 1)"` : ''}><rect width="${W}" height="${H}" fill="url(#${k}g)" clip-path="url(#${k}c)"/></g></svg>`;
    return { svg, note: name + (flip ? ' · 좌우 반전' : '') };
  }
  root.ShapePools = { art, mirror: MIRROR.map(m => m[0]), sharp: SHARP.map(m => m[0]) };
})(globalThis);
