/* 좌우대칭(선대칭) 그림: 예전 실험실의 다항식 아치 · 지붕 · 물결 지붕을 다시 씀.
   가운데 세로축 기준 u = |x − 가운데| / 반폭, 윗변 y = p(u). 1차 항을 빼서 가운데가 꺾이지 않게(매끈한 꼭대기).
   35%는 같은 방식의 곡선으로 홈을 파서 두 덩어리로 나눔. 면적이 그림 칸의 40% 미만이면 다시 뽑음. */
(function (root) {
  const W = 316, H = 270, N = 120;
  const f1 = x => Math.round(x * 10) / 10, pt = (x, y) => f1(x) + ' ' + f1(y);
  const rr = (r, a, b) => a + r() * (b - a), pick = (r, a) => a[Math.floor(r() * a.length)];
  function polyN(r, d) { const a = []; for (let k = 0; k <= d; k++) a.push(rr(r, -1, 1)); if (Math.abs(a[d]) < 0.35) a[d] = a[d] < 0 ? -0.6 : 0.6; return a; }
  const pv = (a, x) => a.reduceRight((s, c) => s * x + c, 0);
  function norm(fn, lo, hi) { let mn = Infinity, mx = -Infinity; for (let i = 0; i <= 120; i++) { const v = fn(lo + (hi - lo) * i / 120); mn = Math.min(mn, v); mx = Math.max(mx, v); } const d = mx - mn || 1; return x => (fn(x) - mn) / d; }
  function band(top, bot, acc) {
    const segs = []; let cur = null;
    for (let i = 0; i <= N; i++) { const x = W * i / N, t = top(x), b = bot(x); if (b - t > 0.5) { if (!cur) segs.push(cur = []); cur.push([x, t, b]); acc.area += (b - t) * W / N; } else cur = null; }
    return segs.map(sg => 'M' + sg.map(q => pt(q[0], q[1])).join('L') + 'L' + sg.slice().reverse().map(q => pt(q[0], q[2])).join('L') + 'Z').join('');
  }
  function shape(r) {
    const cx = W / 2, acc = { area: 0 }, deg = pick(r, [2, 2, 4, 4, 3]), a = polyN(r, deg);
    a[1] = 0;
    const top = norm(u => pv(a, u), 0, 1), span = rr(r, 0.55, 0.95) * H, flip = r() < 0.2, cut = r() < 0.35;
    const U = x => Math.abs(x - cx) / cx, T = x => { const v = top(U(x)); return (flip ? 1 - v : v) * span; };
    let d, note = deg + '차 곡선';
    if (cut) {
      const c = norm((p => u => pv(p, u))(polyN(r, 2 + Math.floor(r() * 3))), 0, 1);
      const cy = rr(r, 0.5, 0.72) * H, amp = rr(r, 0.12, 0.3) * H, gap = rr(r, 0.07, 0.12) * H, C = x => cy - amp / 2 + c(U(x)) * amp;
      d = band(T, x => C(x) - gap / 2, acc) + band(x => C(x) + gap / 2, () => H, acc); note += ' · 홈';
    } else d = band(T, () => H, acc);
    return { d, note, fill: acc.area / (W * H) };
  }
  function art(r, index, colors) {
    let best = null;
    for (let i = 0; i < 10; i++) { const s = shape(r); if (!best || s.fill > best.fill) best = s; if (s.fill >= 0.4) { best = s; break; } }
    const [a, b, c] = colors, k = 'mirror' + index;
    /* 그라데이션도 세로로: 좌우대칭이 색에서도 유지되게 */
    const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" data-math-symmetry="mirror">
      <defs><linearGradient id="${k}g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
        <radialGradient id="${k}l" cx="50%" cy="12%" r="60%"><stop stop-color="${a}"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
        <clipPath id="${k}c"><path d="${best.d}"/></clipPath></defs>
      <g clip-path="url(#${k}c)"><rect width="${W}" height="${H}" fill="url(#${k}g)"/><rect width="${W}" height="${H}" fill="url(#${k}l)"/></g></svg>`;
    return { svg, note: best.note + ' · 면적 ' + Math.round(best.fill * 100) + '%' };
  }
  root.MirrorMath = { art };
})(globalThis);
