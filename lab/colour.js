/* 색 고르기: 메인 색(색상각 하나)을 무작위로 뽑고, OKLCH 공간에서 수학적으로 팔레트를 만듦.
   - 밝기(L)와 '그 밝기 · 색상에서 낼 수 있는 가장 진한 채도' 대비 비율로 정해서, 어떤 색상이든 같은 정도로 선명함
   - 배색: 유사색 · 보색 · 분할보색 · 단색 · 삼각
   - 종이: 밝은 종이 / 어두운 종이 / 네온(거의 검은 종이 + 형광색 + 빛 번짐)
   - 글자색은 종이와 대비가 6:1 이상이 될 때까지 밝기를 밀어냄
   결과는 예전 고정 팔레트와 같은 모양 [이름, 종이, 글자, a, b, c] (a → b → c 가 그림 그라데이션) */
(function (root) {
  const lin = v => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  const unlin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  function oklchToRgb(L, C, h) {
    const hr = h * Math.PI / 180, a = C * Math.cos(hr), b = C * Math.sin(hr);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  const inGamut = rgb => rgb.every(v => v >= -0.0005 && v <= 1.0005);
  /* 이 밝기 · 색상에서 화면에 낼 수 있는 가장 진한 채도 (이분 탐색) */
  function maxChroma(L, h) {
    let lo = 0, hi = 0.4;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (inGamut(oklchToRgb(L, mid, h))) lo = mid; else hi = mid; }
    return lo;
  }
  const wrap = h => ((h % 360) + 360) % 360;
  const hex = rgb => '#' + rgb.map(v => Math.round(Math.min(1, Math.max(0, lin(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, '0')).join('');
  /* L: 밝기 0~1, k: 최대 채도 대비 비율 0~1, h: 색상각 */
  function col(L, k, h) { h = wrap(h); return hex(oklchToRgb(L, maxChroma(L, h) * k, h)); }
  /* 이 색상에서 채도가 가장 높아지는 밝기 (노랑은 0.95쯤, 파랑은 0.45쯤). 이걸 기준으로 밝기를 정해야
     노랑을 어둡게 해서 생기는 올리브 · 겨자 같은 탁한 색이 안 나옴 */
  const PEAK = {};
  function peak(h) {
    const key = Math.round(wrap(h)); if (PEAK[key]) return PEAK[key];
    let best = 0.7, bc = 0;
    for (let L = 0.4; L <= 0.97; L += 0.01) { const c = maxChroma(L, key); if (c > bc) { bc = c; best = L; } }
    return (PEAK[key] = best);
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* 형광: 채도가 가장 높은 밝기에서 조금 밝게 */
  function neon(h, lift = 0.04) { return col(clamp(peak(h) + lift, 0.72, 0.94), 1, h); }
  /* 그림 세 색: a 밝은 쪽, b 가장 진한 쪽, c 깊은 쪽. 모두 그 색상의 '가장 진한 밝기' 근처에서 */
  const lightA = (h, j) => col(clamp(peak(h) + 0.1 + j, 0.82, 0.95), 0.7, h);
  const midB = (h, j) => col(clamp(peak(h) - 0.02 + j, 0.55, 0.86), 1, h);
  const deepC = (h, j) => col(clamp(peak(h) - 0.16 + j, 0.42, 0.74), 0.95, h);
  function luminance(x) { const n = parseInt(x.slice(1), 16); return 0.2126 * unlin((n >> 16) / 255) + 0.7152 * unlin(((n >> 8) & 255) / 255) + 0.0722 * unlin((n & 255) / 255); }
  function contrast(x, y) { const a = luminance(x), b = luminance(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  /* 종이와 대비가 모자라면 글자 밝기를 종이 반대쪽으로 밀어냄 */
  function inkFor(bg, L, k, h, dark) {
    let ink = col(L, k, h);
    for (let i = 0; i < 20 && contrast(ink, bg) < 6; i++) { L += dark ? 0.02 : -0.02; ink = col(Math.min(0.99, Math.max(0.12, L)), k, h); }
    return ink;
  }
  const HUE_KO = [[15, '분홍'], [45, '빨강'], [75, '주황'], [115, '노랑'], [135, '연두'], [165, '초록'], [200, '청록'], [240, '하늘'], [280, '파랑'], [310, '보라'], [340, '자주'], [360, '분홍']];
  const hueName = h => { h = wrap(h); for (const [end, n] of HUE_KO) if (h < end) return n; return '분홍'; };
  /* 배색: 메인 색상에서 a · b · c 색상각을 어떻게 벌릴지 */
  const SCHEMES = [
    ['유사색', h => [h - 32, h, h + 32]],
    ['유사색', h => [h + 28, h, h - 28]],
    ['보색', h => [h, h, h + 180]],
    ['분할보색', h => [h + 150, h, h - 150]],
    ['단색', h => [h, h, h]],
    ['삼각', h => [h + 120, h, h - 120]]
  ];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /* kind: 'light' | 'dark' | 'neon' */
  function palette(r, kind) {
    const h = r() * 360, [scheme, spread] = pick(r, SCHEMES), [ha, hb, hc] = spread(h), jitter = () => (r() - 0.5) * 0.06;
    let bg, ink, a, b, c, glow = null, label;
    if (kind === 'neon') {
      const pair = r() < 0.5;               /* 형광 두 색(분홍 + 청록 같은 보색) 또는 이웃 세 색 */
      const hs = pair ? [h, h, h + 180] : [h - 40, h, h + 45];
      bg = col(0.15 + jitter() * 0.5, 0.35, h + 180 * (r() < 0.3));
      a = neon(hs[0], 0.08); b = neon(hs[1]); c = neon(hs[2], -0.02);
      ink = inkFor(bg, 0.93, 0.55, h, true); glow = b;
      label = hueName(h) + ' 네온' + (pair ? ' · 보색' : '');
    } else if (kind === 'dark') {
      bg = col(0.22 + jitter(), 0.42, hb + (r() < 0.25 ? 180 : 0));
      a = lightA(ha, jitter()); b = midB(hb, jitter() + 0.04); c = deepC(hc, jitter() + 0.06);
      ink = inkFor(bg, 0.94, 0.25, h, true);
      label = hueName(h) + ' 밤 · ' + scheme;
    } else {
      const tinted = r() < 0.3;             /* 30%는 색이 확실히 있는 종이 */
      bg = col(tinted ? 0.92 + jitter() * 0.5 : 0.968, tinted ? 0.42 : 0.24, h + (r() < 0.35 ? 180 : 0));
      a = lightA(ha, jitter()); b = midB(hb, jitter()); c = deepC(hc, jitter());
      ink = inkFor(bg, 0.32, 0.85, hb, false);
      label = hueName(h) + ' · ' + scheme + (tinted ? ' · 색종이' : '');
    }
    const p = [label, bg, ink, a, b, c];
    p.kind = kind; p.hue = Math.round(wrap(h)); p.glow = glow;
    return p;
  }
  root.LabColour = { palette, col, neon, peak, contrast, maxChroma };
})(globalThis);
