/* 고른 모양 묶음 두 가지 (무작위 생성 대신 손으로 그린 목록에서 고름)
   - 좌우대칭: 문 · 아치 · 아치 홈 · 왕관. 곡선은 원호나 2차 곡선만 써서 변곡점이 없음(볼록하거나 오목하기만)
   - 날카로움: 모서리가 뾰족한 모양. 사선 띠 · 물결 띠 · 꺾쇠 · 쐐기 · 네 꼭지 별 · 나비넥타이 · 깃발 · 렌즈 · 톱니
   그림 칸 316×270. 좌우대칭은 색도 위(밝음) → 아래(어두움)로 칠해서 대칭을 유지 */
(function (root) {
  const W = 316, H = 270, B = 256, T = 14, CX = 158;
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /* 둥근 문: 세로 벽 + 반원 지붕. x0..x1, 꼭대기 top */
  const roundGate = (x0, x1, top, base = B) => { const rad = (x1 - x0) / 2; return `M${x0} ${base}V${top + rad}A${rad} ${rad} 0 0 1 ${x1} ${top + rad}V${base}Z`; };
  const MIRROR = [
    ['둥근 문', r => roundGate(...pick(r, [[64, 252], [44, 272], [84, 232]]), T)],
    ['포물선 문', r => { const [x0, x1] = pick(r, [[48, 268], [68, 248]]), ys = pick(r, [96, 120, 140]); return `M${x0} ${B}V${ys}Q${CX} ${2 * T - ys} ${x1} ${ys}V${B}Z`; }],
    ['뾰족 문', r => { const [x0, x1] = pick(r, [[56, 260], [74, 242]]), ys = pick(r, [110, 136]), yq = pick(r, [36, 56]); return `M${x0} ${B}V${ys}Q${x0} ${yq} ${CX} ${T}Q${x1} ${yq} ${x1} ${ys}V${B}Z`; }],
    ['쌍문', r => { const w = pick(r, [118, 128]), g = pick(r, [14, 22]); return roundGate(CX - g / 2 - w, CX - g / 2, T) + roundGate(CX + g / 2, CX + g / 2 + w, T); }],
    ['세 아치', r => { const s = pick(r, [72, 64]); return roundGate(CX - 62, CX + 62, T) + roundGate(CX - 74 - s, CX - 74, 96) + roundGate(CX + 74, CX + 74 + s, 96); }],
    ['문틀', r => { const ow = pick(r, [236, 256]), iw = pick(r, [104, 124]); return roundGate(CX - ow / 2, CX + ow / 2, T) + roundGate(CX - iw / 2, CX + iw / 2, pick(r, [84, 104])); }],
    /* 아치 홈: 칸 전체를 휘어진 띠 하나가 가로지름(홈 위아래 모두 2차 곡선, 같은 굽음) */
    ['아치 홈', r => { const y = pick(r, [125, 140, 110]), t = pick(r, [39, 48]), bend = pick(r, [58, 72]); return `M0 0H${W}V${y}Q${CX} ${y - bend} 0 ${y}Z` + `M0 ${y + t}Q${CX} ${y + t - bend} ${W} ${y + t}V${H}H0Z`; }],
    ['왕관', r => { const n = pick(r, [3, 5]), w = (W - 2 * T) / (n - 1) / 2, mid = pick(r, [110, 130]); let d = `M${T} ${B}V${T}`; for (let k = 0; k < n - 1; k++) { const x = T + 2 * w * k; d += `L${x + w} ${mid}L${x + 2 * w} ${T}`; } return d + `V${B}Z`; }]
  ];
  const SHARP = [
    ['사선 띠', r => { const t = pick(r, [78, 92]), y0 = pick(r, [16, 30]), y1 = pick(r, [104, 124]); return `M0 ${y0}C120 ${y0} 160 ${y1} ${W} ${y1}V${y1 + t}C160 ${y1 + t} 120 ${y0 + t} 0 ${y0 + t}Z`; }],
    ['꺾쇠', r => { const t = pick(r, [86, 104]), dip = pick(r, [196, 214]); return `M${T} 20H${T + t}L${CX} ${dip - t * 1.15}L${W - T - t} 20H${W - T}L${CX} ${dip + 40}Z`; }],
    /* 물결 띠: 위아래가 180° 돌린 짝인 S곡선, 양 끝은 칸 가장자리에서 뾰족하게 잘림 */
    ['물결 띠', r => { const v = pick(r, [99, 112]); return `M0 0C35 ${v - 19} 60 ${v} 92 ${v}C150 ${v} 215 0 268 0C292 0 308 20 316 38V270C281 ${270 - v + 19} 256 ${270 - v} 224 ${270 - v}C166 ${270 - v} 101 270 48 270C24 270 8 250 0 232Z`; }],
    ['쐐기', r => { const q = pick(r, [[250, 210], [214, 236]]); return `M${T} ${B}H${W - T}V${T}Q${q[0]} ${q[1]} ${T} ${B}Z`; }],
    ['네 꼭지 별', r => { const k = pick(r, [14, 26]); return `M${CX} 6Q${CX + k} ${135 - k} ${W - 8} 135Q${CX + k} ${135 + k} ${CX} 264Q${CX - k} ${135 + k} 8 135Q${CX - k} ${135 - k} ${CX} 6Z`; }],
    ['나비넥타이', r => { const g = pick(r, [8, 14]); return `M${T} 22L${CX - g} 135L${T} 248Z` + `M${W - T} 22L${CX + g} 135L${W - T} 248Z`; }],
    ['깃발', r => { const n = pick(r, [222, 196]); return `M${T} 30H${W - T}L${n} 135L${W - T} 240H${T}Z`; }],
    ['렌즈', r => { const s = pick(r, [[40, 40], [70, 20]]); return `M20 250Q${s[0]} ${s[1]} 296 20Q${W - s[0]} ${H - s[1]} 20 250Z`; }],
    ['톱니', r => { const n = pick(r, [3, 4]), w = (W - 2 * T) / n, lo = pick(r, [112, 132]); let d = `M${T} ${B}V${lo}`; for (let k = 0; k < n; k++) d += `L${T + w * (k + 1)} 36V${lo}`; return d.replace(/V\d+$/, '') + `V${B}Z`; }]
  ];
  /* 부드러운 모양(Arc 카드 참고): 잎 · 물결 모서리 · 물결 아래 · 물결 양 모서리 · 물결 띠 · 우표 · 다리 · 원. 색은 여러 겹 번진 색(메쉬) */
  /* 모서리마다 반지름이 다른 사각형: [왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래] */
  const rrect = (x, y, w, h, [a, b, c, d]) => `M${x + a} ${y}H${x + w - b}${b ? `A${b} ${b} 0 0 1 ${x + w} ${y + b}` : ''}V${y + h - c}${c ? `A${c} ${c} 0 0 1 ${x + w - c} ${y + h}` : ''}H${x + d}${d ? `A${d} ${d} 0 0 1 ${x} ${y + h - d}` : ''}V${y + a}${a ? `A${a} ${a} 0 0 1 ${x + a} ${y}` : ''}Z`;
  /* 물결 모서리: 위 가장자리 x0에서 오른쪽 가장자리 y1까지 대각선을 따라 반원을 번갈아(안 · 밖) 이어 붙임 */
  function wavyCorner(x0, y1, n) {
    let d = `M8 0H${x0}`;
    const dx = (W - x0) / n, dy = y1 / n, rad = Math.hypot(dx, dy) / 2;
    for (let k = 0; k < n; k++) d += `A${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 ${k % 2 ? 0 : 1} ${(x0 + dx * (k + 1)).toFixed(1)} ${(dy * (k + 1)).toFixed(1)}`;
    return d + `V${H}H0V8A8 8 0 0 1 8 0Z`;
  }
  /* 물결 선: 지금 점에서 (x2,y2)까지 반원 n개를 안 · 밖 번갈아 이음. flip이면 첫 반원 방향을 반대로 */
  function waveTo(x1, y1, x2, y2, n, flip = 0) {
    const dx = (x2 - x1) / n, dy = (y2 - y1) / n, rad = (Math.hypot(dx, dy) / 2).toFixed(1); let d = '';
    for (let k = 0; k < n; k++) d += `A${rad} ${rad} 0 0 ${(k + flip) % 2 ? 0 : 1} ${(x1 + dx * (k + 1)).toFixed(1)} ${(y1 + dy * (k + 1)).toFixed(1)}`;
    return d;
  }
  /* 물결 모양들: 아래 가장자리 · 양쪽 모서리 · 위아래 물결 띠 · 우표(네 변 모두) */
  const WAVES = [
    ['물결 아래', r => { const y = pick(r, [188, 204]), n = pick(r, [4, 5, 6]); return `M0 0H${W}V${y}` + waveTo(W, y, 0, y, n) + 'Z'; }],
    ['물결 양 모서리', r => { const x0 = pick(r, [140, 160]), y1 = pick(r, [104, 120]), n = pick(r, [3, 4]); return `M0 0H${x0}` + waveTo(x0, 0, W, y1, n) + `V${H}H${W - x0}` + waveTo(W - x0, H, 0, H - y1, n) + 'Z'; }],
    ['물결 띠', r => { const t = pick(r, [56, 70]), b = pick(r, [204, 214]), n = pick(r, [4, 5]); return `M0 ${t}` + waveTo(0, t, W, t, n) + `V${b}` + waveTo(W, b, 0, b, n, n % 2) + 'Z'; }],
    ['우표', r => { const m = 16, nx = pick(r, [8, 10]), ny = pick(r, [6, 8]); return `M${m} ${m}` + waveTo(m, m, W - m, m, nx) + waveTo(W - m, m, W - m, H - m, ny, nx % 2) + waveTo(W - m, H - m, m, H - m, nx, (nx + ny) % 2) + waveTo(m, H - m, m, m, ny, ny % 2) + 'Z'; }]
  ];
  const SOFT = [
    ['잎', r => { const R = pick(r, [150, 170]); return pick(r, [0, 1]) ? rrect(T, T, W - 2 * T, B - T, [R, 6, R, 6]) : rrect(T, T, W - 2 * T, B - T, [6, R, 6, R]); }],
    ['물결 모서리', r => wavyCorner(pick(r, [128, 150]), pick(r, [200, 222]), pick(r, [4, 5]))],
    ...WAVES,
    ['다리', r => { const y = pick(r, [120, 134]), t = pick(r, [30, 38]), bend = pick(r, [44, 56]); return `M0 0H${W}V${y}Q${CX} ${y - bend} 0 ${y}Z` + `M0 ${y + t}Q${CX} ${y + t - bend} ${W} ${y + t}V${H}H0Z`; }],
    ['원', r => { const rad = pick(r, [118, 126]); return `M${CX - rad} 135A${rad} ${rad} 0 1 0 ${CX + rad} 135A${rad} ${rad} 0 1 0 ${CX - rad} 135Z`; }]
  ];
  /* 메쉬: 바탕 한 색 위에 큰 원형 번짐 세 개(밝은 색 · 깊은 색 · 덤 색)를 겹침 */
  function mesh(r, k, colors) {
    const [a, b, c, e = a] = colors, spots = [[a, 0.7], [c, 0.75], [e, 0.5]].map(([col, rad]) => [col, Math.round(r() * 100), Math.round(r() * 100), rad]);
    return { defs: spots.map(([col, x, y, rad], j) => `<radialGradient id="${k}m${j}" cx="${x}%" cy="${y}%" r="${rad * 100}%"><stop stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join(''),
      fill: `<rect width="${W}" height="${H}" fill="${b}"/>` + spots.map((_, j) => `<rect width="${W}" height="${H}" fill="url(#${k}m${j})"/>`).join('') };
  }
  function art(r, index, colors, kind) {
    if (kind === 'soft') {
      const [name, make] = pick(r, SOFT), d = make(r), flip = name !== '원' && r() < 0.5, k = kind + index, m = mesh(r, k, colors);
      const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" data-pool="soft"><defs>${m.defs}<clipPath id="${k}c"><path clip-rule="evenodd" d="${d}"/></clipPath></defs>
        <g ${flip ? `transform="translate(${W} 0) scale(-1 1)"` : ''}><g clip-path="url(#${k}c)">${m.fill}</g></g></svg>`;
      return { svg, note: name + (flip ? ' · 좌우 반전' : '') };
    }
    const pool = kind === 'mirror' ? MIRROR : SHARP, [name, make] = pick(r, pool), d = make(r);
    const flip = kind !== 'mirror' && r() < 0.5, [a, b, c] = colors, k = kind + index;
    const grad = kind === 'mirror' ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="1"';
    const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" data-pool="${kind}">
      <defs><linearGradient id="${k}g" ${grad}><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
        <clipPath id="${k}c"><path clip-rule="evenodd" d="${d}"/></clipPath></defs>
      <g ${flip ? `transform="translate(${W} 0) scale(-1 1)"` : ''}><rect width="${W}" height="${H}" fill="url(#${k}g)" clip-path="url(#${k}c)"/></g></svg>`;
    return { svg, note: name + (flip ? ' · 좌우 반전' : '') };
  }
  root.ShapePools = { art, mirror: MIRROR.map(m => m[0]), sharp: SHARP.map(m => m[0]), soft: SOFT.map(m => m[0]) };
})(globalThis);
