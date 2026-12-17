/* 색 고르기: 메인 색(색상각 하나)을 무작위로 뽑고, OKLCH 공간에서 수학적으로 팔레트를 만듦.
   - 밝기(L)와 '그 밝기 · 색상에서 낼 수 있는 가장 진한 채도' 대비 비율로 정해서, 어떤 색상이든 같은 정도로 선명함
   - 그림은 한 색의 어두운 → 밝은 단계(색상 흐름 최대 80°)
   - 종이: 밝은 종이 / 어두운 종이 / 네온(거의 검은 종이 + 형광색). 빛 번짐 없음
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
  function neon(h, lift = 0.04) { return col(clamp(peak(h) + lift, 0.7, 0.9), 0.78, h); } /* 형광도 채도 78%까지만: 덜 촌스럽게 */
  /* 그림 세 색: a 밝은 쪽, b 가장 진한 쪽, c 깊은 쪽. 모두 그 색상의 '가장 진한 밝기' 근처에서 */
  const lightA = (h, j) => col(clamp(peak(h) + 0.1 + j, 0.82, 0.95), 0.48, h);
  const midB = (h, j) => col(clamp(peak(h) - 0.04 + j, 0.55, 0.84), 0.68, h);
  const deepC = (h, j) => col(clamp(peak(h) - 0.18 + j, 0.4, 0.72), 0.66, h);
  function luminance(x) { const n = parseInt(x.slice(1), 16); return 0.2126 * unlin((n >> 16) / 255) + 0.7152 * unlin(((n >> 8) & 255) / 255) + 0.0722 * unlin((n & 255) / 255); }
  function contrast(x, y) { const a = luminance(x), b = luminance(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  /* 종이와 대비가 모자라면 글자 밝기를 종이 반대쪽으로 밀어냄 */
  function inkFor(bg, L, k, h, dark, need = 6) {
    let ink = col(L, k, h);
    for (let i = 0; i < 20 && contrast(ink, bg) < need; i++) { L += dark ? 0.02 : -0.02; ink = col(Math.min(0.99, Math.max(0.12, L)), k, h); }
    return ink;
  }
  const HUE_KO = [[15, '분홍'], [45, '빨강'], [75, '주황'], [115, '노랑'], [135, '연두'], [165, '초록'], [200, '청록'], [240, '하늘'], [280, '파랑'], [310, '보라'], [340, '자주'], [360, '분홍']];
  const hueName = h => { h = wrap(h); for (const [end, n] of HUE_KO) if (h < end) return n; return '분홍'; };
  /* 그림은 한 색의 어두운 → 밝은 단계. 색상은 많아야 80°까지만 흐름(대부분 20° 이하 = 거의 한 색).
     a 밝은 쪽 · b 가운데 · c 어두운 쪽. 종이도 같은 색상에서 */
  /* kind: 'light' | 'dark' | 'neon' */
  function palette(r, kind) {
    const h = r() * 360, span = r() < 0.6 ? r() * 20 : 20 + r() * 60, dir = r() < 0.5 ? -1 : 1, jitter = () => (r() - 0.5) * 0.06;
    const ha = h + dir * span / 2, hc = h - dir * span / 2;
    let bg, ink, a, b, c, label = hueName(h) + (span > 30 && hueName(ha) !== hueName(hc) ? ' (' + hueName(hc) + '→' + hueName(ha) + ')' : '');
    if (kind === 'neon') {
      bg = col(0.15 + jitter() * 0.5, 0.35, h);
      a = neon(ha, 0.08); b = neon(h); c = col(clamp(peak(hc) - 0.12, 0.5, 0.8), 1, hc);
      ink = inkFor(bg, 0.93, 0.3, h, true); label += ' 네온';
    } else if (kind === 'dark') {
      bg = col(0.22 + jitter(), 0.28, h);
      a = lightA(ha, jitter()); b = midB(h, jitter() + 0.04); c = deepC(hc, jitter() + 0.06);
      ink = inkFor(bg, 0.94, 0.25, h, true); label += ' 밤';
    } else {
      const tinted = r() < 0.3;             /* 30%는 색이 확실히 있는 종이 */
      bg = col(tinted ? 0.93 + jitter() * 0.5 : 0.968, tinted ? 0.2 : 0.1, h);
      a = lightA(ha, jitter()); b = midB(h, jitter()); c = deepC(hc, jitter());
      ink = inkFor(bg, 0.32, 0.55, h, false); if (tinted) label += ' 색종이';
    }
    const p = [label + ' · ' + Math.round(span) + '°', bg, ink, a, b, c];
    p.kind = kind; p.hue = Math.round(wrap(h));
    return p;
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /* Arc 카드 참고 팔레트: 크림 · 흰 종이 위에 진한 한 색 글자, 그림은 두세 색이 번진 메쉬.
     [이름, 종이, 글자, 밝은 a, 바탕 b, 깊은 c, 덤 e] */
  const ARC = [
    ['노을', '#FFFCEB', '#D9261C', '#EE9A7E', '#CB4D12', '#B8380C', '#D98A2E'],
    ['석양', '#FFFCEB', '#6B2C8B', '#F7B733', '#E36F42', '#C8226F', '#F4AC1A'],
    ['민트', '#FFFCEF', '#0F8F72', '#E3ECE9', '#8ECCC7', '#2FAF8F', '#C9E4DD'],
    ['마법사', '#FFFCF0', '#B8189E', '#41A68E', '#376F96', '#772295', '#3FA08F'],
    ['라벤더 구슬', '#FFFFFF', '#4A2FA0', '#F1EEFC', '#B49CF0', '#9E65E8', '#EB70E2'],
    ['박하 구슬', '#FFFFFF', '#1F6B78', '#F6F4FF', '#C3F5F7', '#D6C8F5', '#A8EFE2'],
    ['하늘 구슬', '#FFFFFF', '#2A4F96', '#FAFCFF', '#C6CFFC', '#7DB6F0', '#E3DDFB'],
    ['분홍 구슬', '#FFFFFF', '#A8324F', '#FDEEF1', '#F3A6B5', '#E26F89', '#F8C9D3']
  ];
  /* 60%는 위 목록, 40%는 같은 방식으로 만듦: 메인 색상 + 30~70° 옆 색상, 크림 종이, 진한 메인 색 글자 */
  function arc(r) {
    if (r() < 0.6) { const q = pick(r, ARC), p = q.slice(0, 6); p.extra = q[6]; p.kind = 'light'; p.hue = 0; return p; }
    const h = r() * 360, h2 = h + (r() < 0.5 ? -1 : 1) * (25 + r() * 25), bg = '#FFFCEB', soft = (L, k, hh) => col(clamp(peak(hh) + L, 0.45, 0.93), k, hh);
    const p = [hueName(h) + ' · ' + hueName(h2) + ' 번짐', bg, inkFor(bg, 0.5, 1, h, false, 4.5), soft(0.12, 0.42, h2), soft(-0.04, 0.58, h), soft(-0.14, 0.62, h)];
    p.extra = soft(0, 0.6, h2); p.kind = 'light'; p.hue = Math.round(wrap(h));
    return p;
  }
  root.LabColour = { arc, palette, col, neon, peak, contrast, maxChroma };
})(globalThis);
