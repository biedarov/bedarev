/* cave: the star, the member card's guilloche drawn from its seed, the seal and the devices' patterns.
   The pattern is a picture of the card, not its key: it only says «this is your card». Same seed, same picture, on any device. */
(() => {
  const STAR = 'M661 1239 c-91 -236 -168 -429 -172 -429 -3 0 -55 53 -115 118 -59 64 -113 122 -120 128 -9 7 -46 6 -125 -3 -62 -8 -115 -16 -118 -19 -3 -3 88 -98 202 -212 l208 -208 -115 -299 c-64 -164 -114 -300 -113 -302 2 -1 115 81 252 182 137 102 252 185 255 185 3 0 97 -75 209 -166 111 -91 205 -164 207 -161 3 2 -18 131 -46 285 l-50 280 62 59 c35 33 131 122 213 198 83 77 152 143 153 147 2 4 -25 8 -60 8 -34 0 -85 3 -113 6 l-50 5 -119 -105 c-66 -58 -121 -104 -122 -103 -2 1 -35 182 -74 402 -39 220 -74 408 -78 417 -5 11 -62 -126 -171 -413z m153 -510 c4 -23 -2 -32 -52 -67 l-57 -40 -32 27 -31 26 61 160 62 160 22 -120 c12 -66 24 -132 27 -146z';
  // the star alone, in a 146 x 168 box
  const star = (cls = '') => `<svg class="${cls}" viewBox="0 0 146 168" aria-hidden="true"><path transform="translate(0,168) scale(.1,-.1)" d="${STAR}"/></svg>`;
  // «c★ve»: Unbounded letters, the a is the star, sized as in the Bedarev logo (star = 1.69 x-heights, standing on the baseline)
  const starInk = () => `<svg viewBox="1.09 1.3 143.72 163.96" aria-hidden="true"><path transform="translate(0,168) scale(.1,-.1)" d="${STAR}"/></svg>`;
  const mark = (cls = '') => `<span class="cvmark ${cls}" aria-label="cave">c<i>${starInk()}</i>ve</span>`;
  // any word set the same way: its first «a» is the star (b★nk, pl★n)
  const word = (w, cls = '') => { const i = w.indexOf('a'); return `<span class="cvmark ${cls}" aria-label="${w}">${i < 0 ? w : w.slice(0, i) + '<i>' + starInk() + '</i>' + w.slice(i + 1)}</span>`; };

  // seeded random (xmur3 + sfc32): a picture, not a secret
  function rng(seed) {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    const nx = () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; };
    let a = nx(), b = nx(), c = nx(), d = nx();
    return () => { a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0; let t = (a + b) | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; d = d + 1 | 0; t = t + d | 0; c = c + t | 0; return (t >>> 0) / 4294967296; };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const f = n => n.toFixed(2);

  // one closed rosette line
  function rose(cx, cy, R, A, p, B, q, ph, rot, steps) {
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * Math.PI * 2;
      const r = R + A * Math.cos(p * t) + B * Math.cos(q * t + ph);
      const x = cx + r * Math.cos(t + rot), y = cy + r * Math.sin(t + rot);
      d += (i ? 'L' : 'M') + f(x) + ' ' + f(y);
    }
    return d + 'Z';
  }

  /* back(seed, {w, h}): the card's back as SVG (viewBox w x h, default 856 x 540, the ID-1 card at 10 px/mm). */
  function back(seed, o = {}) {
    const W = o.w || 856, H = o.h || 540, r = rng(String(seed));
    const cx = W / 2, cy = H / 2;
    let s = '';
    // 1. the frame: waves along a rounded rectangle, phase and count from the seed
    const fw = 3 + Math.floor(r() * 3), fk = pick(r, [38, 46, 54, 62]), fa = 3 + r() * 3;
    for (let j = 0; j < fw; j++) {
      const inset = 22 + j * 4.2, per = 2 * (W + H - 4 * inset);
      let d = '';
      for (let i = 0; i <= 900; i++) {
        let u = i / 900 * per, x, y, nx, ny;
        const w = W - 2 * inset, h = H - 2 * inset;
        if (u < w) { x = inset + u; y = inset; nx = 0; ny = 1; }
        else if ((u -= w) < h) { x = W - inset; y = inset + u; nx = -1; ny = 0; }
        else if ((u -= h) < w) { x = W - inset - u; y = H - inset; nx = 0; ny = -1; }
        else { u -= w; x = inset; y = H - inset - u; nx = 1; ny = 0; }
        const a = fa * Math.sin(i / 900 * Math.PI * 2 * fk + j * 1.3);
        d += (i ? 'L' : 'M') + f(x + nx * a) + ' ' + f(y + ny * a);
      }
      s += `<path d="${d}" class="g1"/>`;
    }
    // 2. the central rosette: n turned copies of one curve
    const p = pick(r, [5, 6, 7, 8, 9, 11, 12]), q = p * pick(r, [2, 3]) + pick(r, [-1, 1, 0]);
    const n = 28 + Math.floor(r() * 20), R = 112 + r() * 24, A = 30 + r() * 26, B = 8 + r() * 14, ph = r() * 6.28;
    for (let i = 0; i < n; i++) s += `<path d="${rose(cx, cy, R, A, p, B, q, ph, i * 2 * Math.PI / (n * p), 720)}" class="g2"/>`;
    // 3. an outer ring band
    const p2 = pick(r, [14, 16, 18, 20, 24]), n2 = 10 + Math.floor(r() * 8), R2 = 196 + r() * 14;
    for (let i = 0; i < n2; i++) s += `<path d="${rose(cx, cy, R2, 10 + r() * 2, p2, 4, p2 * 3, i * 0.5, i * Math.PI / (n2 * p2), 900)}" class="g3"/>`;
    // 4. a still heart: rings
    const k = 3 + Math.floor(r() * 4);
    for (let i = 0; i < k; i++) s += `<circle cx="${cx}" cy="${cy}" r="${f(18 + i * 7 + r() * 3)}" class="g3"/>`;
    // 5. the seed's fingerprint, printed small
    const fp = (o.fp || '').toUpperCase();
    if (fp) s += `<text x="${W - 40}" y="${H - 38}" class="gt" text-anchor="end">${fp}</text>`;
    if (o.no) s += `<text x="40" y="${H - 38}" class="gt">${o.no}</text>`;
    return `<svg class="cvback" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
  }

  // the star inside another svg: its top-left at x, y and h tall
  const starIn = (x, y, h, cls = '') => `<svg class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(h * 146 / 168)}" height="${f(h)}" viewBox="0 0 146 168"><path transform="translate(0,168) scale(.1,-.1)" d="${STAR}"/></svg>`;

  /* the seal: a round dark seal with a guilloche and the star in the middle; the ring around it draws while it is checked */
  function seal() {
    let g = '';
    const n = 16, p = 7;
    for (let i = 0; i < n; i++) g += `<path d="${rose(60, 60, 31, 8.5, p, 3, 2 * p + 1, .8, i * 2 * Math.PI / (n * p), 420)}"/>`;
    return `<svg class="sg" viewBox="0 0 120 120" aria-hidden="true"><circle class="ring" cx="60" cy="60" r="57" transform="rotate(-90 60 60)"/><circle class="disk" cx="60" cy="60" r="50"/><circle class="rim" cx="60" cy="60" r="46.5"/><g class="gl">${g}</g><circle class="hub" cx="60" cy="60" r="14.5"/>${starIn(51.6, 50.6, 19, 'sst')}</svg>`;
  }

  /* a device's pattern: one seed, one picture; three of them must be easy to tell apart at a glance */
  function glyph(seed) {
    const r = rng(String(seed));
    const p = pick(r, [3, 4, 5, 6, 7, 8, 9]), q = p * pick(r, [2, 3]) + pick(r, [-1, 0, 1]);
    const n = pick(r, [5, 8, 12, 16]), R = 22 + r() * 6, A = 6 + r() * 9, B = 2 + r() * 4.5, ph = r() * 6.28;
    let s = '';
    for (let i = 0; i < n; i++) s += `<path d="${rose(50, 50, R, A, p, B, q, ph, i * 2 * Math.PI / (n * p), 480)}"/>`;
    const k = 1 + Math.floor(r() * 3);
    for (let i = 0; i < k; i++) s += `<circle cx="50" cy="50" r="${f(3.5 + i * 3.5)}"/>`;
    return `<svg class="glyph" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".7">${s}</g></svg>`;
  }

  window.CAVE = { star, mark, word, back, rng, rose, starIn, seal, glyph };
})();
