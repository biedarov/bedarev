/* LQ in Lang 2.0: the card with the curve on the home page and the page #lq. The model is model.js, the people of the Earth are data.json (made by design/lq). */
(function () {
const base = document.currentScript.src.replace(/lq\.js.*$/, ''), ver = document.currentScript.src.split('?')[1] || '';
let D, M, C, Cq, V, R, ready; const memo = new Map();
const load = () => ready ??= Promise.all([new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + 'model.js?' + ver; s.onload = ok; s.onerror = no; document.head.append(s); }), fetch(base + 'data.json?' + ver).then(r => { if (!r.ok) throw r.status; return r.json(); })]).then(([, d]) => {
  D = d; M = window.LQM; const tb = t => ({p0: t.p0, a: t.a, q: t.x.map((x, i) => [d.g[i], x])}); C = M.makeModel(M.CENTRAL); Cq = tb(d.c); V = d.d.map(x => [M.makeModel(x.P), tb(x)]); R = Object.fromEntries(Object.entries(d.reg).map(([k, t]) => [k, tb(t)]));
}).catch(e => { ready = null; throw e; });
/* words known on the site -> how much of C1 it is: the steps are the site's own levels */
const WAY = {de: [[0, 0], [1001, .13], [2110, .26], [3685, .5], [5493, .73], [7993, 1], [11000, 1.45]], ja: [[0, 0], [800, .11], [1500, .22], [3500, .38], [6000, .6], [10000, .95]], zh: [[0, 0], [300, .06], [500, .1], [1000, .2], [2000, .38], [3600, .62], [5400, .88], [11000, 1.35]]};
const byWords = (id, n) => { const w = WAY[id]; for (let i = 1; i < w.length; i++) if (n <= w[i][0]) return w[i - 1][1] + (w[i][1] - w[i - 1][1]) * (n - w[i - 1][0]) / (w[i][0] - w[i - 1][0]); return w.at(-1)[1]; };
const norm = (rows, words) => rows.map(r => r.lv === 'auto' ? {id: r.id, lv: 'x', f: byWords(r.id, words[r.id] || 0)} : r).filter(r => r.f == null || r.f > .004);
const lqOf = rows => M.score(Cq, C.compute(rows, true).lu);
function full(rows) {   // the score, the range of 48 other models, the regions
  const k = JSON.stringify(rows); if (memo.has(k)) return memo.get(k); const r = C.compute(rows, true), s = M.score(Cq, r.lu), a = V.map(([m, t]) => M.score(t, m.compute(rows, true).lu).lq).sort((x, y) => x - y);
  const o = {...r, ...s, lo: Math.min(s.lq, a[Math.floor(a.length * .1)]), hi: Math.max(s.lq, a[Math.ceil(a.length * .9) - 1]), reg: Object.fromEntries(Object.entries(R).map(([k, t]) => [k, 1 - M.upperTail(t, r.lu)]))}; if (memo.size > 40) memo.clear(); memo.set(k, o); return o;
}
const sp = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' '), pc = v => { const p = v * 100; return (p >= 99.995 ? '99.99' : p >= 99.9 ? p.toFixed(2) : p >= 10 ? p.toFixed(1) : p.toFixed(1)).replace(/\.0$/, '') + '%'; };
const oneOf = u => { const n = 1 / u; return n < 10 ? n.toFixed(1).replace(/\.0$/, '') : sp(n < 100 ? n : n < 1000 ? Math.round(n / 5) * 5 : +n.toPrecision(2)); };
/* the bell: everything left of him is filled */
function bell(w, h, o, big) {
  const x0 = 52, x1 = Math.max(156, Math.min(200, o.lq + 14)), pt = big ? 26 : 8, pb = big ? 30 : 19, X = v => (v - x0) / (x1 - x0) * w, Y = v => h - pb - Math.exp(-(((v - 100) / 15) ** 2) / 2) * (h - pb - pt), line = (a, b) => { let s = ''; for (let v = a; v < b; v += .75) s += (s ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(v).toFixed(1); return s + 'L' + X(b).toFixed(1) + ' ' + Y(b).toFixed(1); }, b = h - pb, me = X(o.lq), my = Y(o.lq), id = big ? 'lqG' : 'lqg';
  const tk = big ? [55, 70, 85, 100, 115, 130, 145, 160, 175, 190].filter(v => v < x1 - 3) : [70, 100, 130];
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" data-x0="${x0}" data-x1="${x1}"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="var(--ink)" stop-opacity=".03"/><stop offset="1" stop-color="var(--ink)" stop-opacity="${big ? .2 : .24}"/></linearGradient></defs>
    ${big ? tk.map(v => `<path class="lg" d="M${X(v).toFixed(1)} ${Y(v).toFixed(1)}V${b}"/>`).join('') + `<rect class="lr" x="${X(o.lo).toFixed(1)}" y="${pt}" width="${(X(o.hi) - X(o.lo)).toFixed(1)}" height="${b - pt}" rx="6"/>` : ''}
    <path class="la" d="${line(x0, o.lq)}V${b}H0Z" fill="url(#${id})"/><path class="lb" d="M0 ${b}H${w}"/><path class="lc" d="${line(x0, x1)}"/>
    <path class="lm" d="M${me.toFixed(1)} ${(my - (big ? 34 : 16)).toFixed(1)}V${b}"/><circle class="ld" cx="${me.toFixed(1)}" cy="${my.toFixed(1)}" r="${big ? 7 : 5}"/>
    ${tk.map(v => `<text x="${X(v).toFixed(1)}" y="${h - (big ? 9 : 4)}">${v}</text>`).join('')}${big ? `<text class="you" x="${me.toFixed(1)}" y="${(my - 42).toFixed(1)}">вы</text>` : ''}</svg>`;
}
/* the card on the home page */
async function card(el, rows, words) {
  await load(); if (!el.isConnected) return; const o = full(norm(rows, words)), w = el.clientWidth, h = el.clientHeight;
  el.innerHTML = `<div class="lt"><span>LQ</span><b>${Math.round(o.lq)}</b></div><div class="lp"><b>${pc(1 - o.u)}</b>людей ниже</div>${bell(w, Math.max(84, h - 88), o)}`;
  el.lqd = {w, h: Math.max(84, h - 88), lq: o.lq, x1: Math.max(156, Math.min(200, o.lq + 14))};
  el.setAttribute('aria-label', `LQ ${Math.round(o.lq)}, выше, чем у ${pc(1 - o.u)} людей`);
}
/* the dot walks from the beginning of the curve to his place, the field behind it fills, the numbers count with it. t0 = when it starts; called again after a redraw it goes on */
function run(el, t0) {
  const d = el.lqd, sv = el.querySelector('svg'), T = 1700; if (!d || !sv || performance.now() > t0 + T) return;
  const x0 = 52, b = d.h - 19, X = v => (v - x0) / (d.x1 - x0) * d.w, Y = v => b - Math.exp(-(((v - 100) / 15) ** 2) / 2) * (b - 8), me = X(d.lq), my = Y(d.lq), q = c => sv.querySelector(c), n = el.querySelector('.lt b'), p = el.querySelector('.lp b'), end = [n.textContent, p.textContent];
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, erf = z => { const t = 1 / (1 + .3275911 * Math.abs(z)), r = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z); return z < 0 ? -r : r; }, below = v => (1 + erf((v - 100) / 15 / Math.SQRT2)) / 2, top = +end[1].replace('%', '') / 100 / below(d.lq);
  const N = 60, V = Array.from({length: N + 1}, (_, i) => x0 + (d.lq - x0) * ease(i / N)), an = (e, k) => { const a = e.animate(V.map(k), {duration: T, fill: 'backwards'}); a.currentTime = performance.now() - t0; };
  q('.lm').style.cssText = `transform-box:view-box;transform-origin:${me}px ${b}px`;
  an(q('.ld'), v => ({transform: `translate(${X(v) - me}px,${Y(v) - my}px)`})); an(q('.lm'), v => ({transform: `translateX(${X(v) - me}px) scaleY(${(b - Y(v) + 16) / (b - my + 16)})`})); an(q('.la'), v => ({clipPath: `polygon(0px -20px,${X(v)}px -20px,${X(v)}px ${d.h}px,0px ${d.h}px)`}));
  const tick = () => { if (!n.isConnected) return; const t = (performance.now() - t0) / T; if (t >= 1) { n.textContent = end[0]; p.textContent = end[1]; return; } const v = x0 + (d.lq - x0) * ease(Math.max(0, t)); n.textContent = Math.round(v); p.textContent = (below(v) * top * 100).toFixed(1).replace(/\.0$/, '') + '%'; requestAnimationFrame(tick); }; tick();
}
/* the page */
const TIER = [[0, 'Монолингв'], [95, 'Билингв'], [112, 'Мультилингв'], [127, 'Полиглот'], [147, 'Гиперполиглот'], [165, 'Меццофанти']], REG = [['ua', 'Украина'], ['eu', 'Европа'], ['na', 'США, Канада, Британия, Австралия'], ['cn', 'Китай'], ['ea', 'Япония, Корея, Тайвань'], ['in', 'Индия'], ['af', 'Африка южнее Сахары'], ['la', 'Латинская Америка']];
const AUTO = new Set(['de', 'ja', 'zh']);
async function page(el, st) {   // st: {rows, words, save(rows), way(id)}
  await load(); let rows = st.rows.map(r => ({...r})); const words = st.words;
  const levels = id => M.LV[M.BY[id].sys].map(x => x[0]), name = id => M.BY[id].n;
  const nextOf = r => { if (r.lv === 'nat') return null; const L = M.LV[M.BY[r.id].sys], f = r.lv === 'auto' ? byWords(r.id, words[r.id] || 0) : C.frac(M.BY[r.id].sys, r.lv), t = L.find(x => x[1] > f + .004); return t ? {lv: t[0]} : null; };
  const draw = () => {
    if (!el.isConnected) return; const nr = norm(rows, words), o = full(nr), tier = TIER.filter(t => o.lq >= t[0]).at(-1)[1], cost = {}; o.steps.forEach(s => cost[o.it[s.j].L.id] = s); const mx = Math.max(1, ...o.steps.map(s => s.cost));
    const gain = rows.map(r => { const n = nextOf(r); return n && {id: r.id, lv: n.lv, d: lqOf(norm(rows.map(x => x === r ? {id: r.id, lv: n.lv} : x), words)).lq - o.lq}; }).filter(Boolean).sort((a, b) => b.d - a.d), gm = Math.max(.1, ...gain.map(g => g.d));
    const nn = D.n, five = 1 - nn[0] - nn[1] - nn[2] - nn[3], ppl = [['один язык', nn[0]], ['два', nn[1]], ['три', nn[2]], ['четыре', nn[3]], ['пять и больше', five]];
    el.innerHTML = `<div class="stack lqs"><section class="card lqc"><div class="lqn"><span class="lk">LQ · ${tier}</span><b>${Math.round(o.lq)}</b><p>Выше, чем у <strong>${pc(1 - o.u)}</strong> взрослых Земли.<br>Такой один из <strong>${oneOf(o.u)}</strong>.</p><small>Точность: ${Math.round(o.lo)}–${Math.round(o.hi)}</small></div><div class="lqb"></div><div class="lqt" hidden></div></section>
      <div class="lqg"><section class="card"><div class="hd"><b>Мои языки</b><span>часы, которых они стоят</span></div>${rows.map((r, i) => { const s = cost[r.id], L = levels(r.id), h = s ? s.cost : 0, first = s && s.root; return `<div class="lrw"><b>${name(r.id)}</b><select data-i="${i}" aria-label="Уровень: ${name(r.id)}">${AUTO.has(r.id) ? `<option value="auto"${r.lv === 'auto' ? ' selected' : ''}>${st.way(r.id)}</option>` : ''}${L.map(l => `<option${r.lv === l ? ' selected' : ''}>${l}</option>`).join('')}<option value="nat"${r.lv === 'nat' ? ' selected' : ''}>родной</option></select><i class="br"><u style="width:${(h / mx * 100).toFixed(1)}%"></u></i><em>${first ? 'основа' : sp(h) + ' ч'}</em><button data-x="${i}" aria-label="Убрать: ${name(r.id)}">×</button></div>`; }).join('')}
        <select class="add" aria-label="Добавить язык"><option value="">+ добавить язык</option>${M.LANGS.filter(l => !rows.some(r => r.id === l.id)).sort((a, b) => a.n.localeCompare(b.n, 'ru')).map(l => `<option value="${l.id}">${l.n}</option>`).join('')}</select></section>
      <section class="card"><div class="hd"><b>Выше, чем у…</b><span>люди от 15 лет</span></div>${REG.map(([k, n]) => `<div class="rrw two"><b>${n}</b><i>один из ${oneOf(1 - o.reg[k])}</i><em>${pc(o.reg[k])}</em></div>`).join('')}</section>
      <section class="card"><div class="hd"><b>Что поднимет LQ</b><span>следующий уровень</span></div>${gain.map(g => `<div class="rrw"><b>${name(g.id)}, ${g.lv}</b><i class="br"><u style="width:${(Math.max(0, g.d) / gm * 100).toFixed(1)}%"></u></i><em>+${Math.max(0, g.d).toFixed(1)}</em></div>`).join('')}</section>
      <section class="card"><div class="hd"><b>На скольких языках говорят люди</b><span>могут вести разговор</span></div>${ppl.map(([n, v]) => `<div class="rrw"><b>${n}</b><i class="br"><u style="width:${(v / nn[0] * 100).toFixed(2)}%"></u></i><em>${(v * 100).toFixed(1)}%</em></div>`).join('')}<p class="nt">12% взрослых не умеют читать. Язык, выученный на слух, им засчитан частично.</p></section></div>
      <section class="card lqh"><div class="hd"><b>Откуда цифры</b></div><div><p>Каждый язык переведён в часы: сколько понадобилось бы взрослому, чтобы дойти до этого уровня. Похожие языки помогают друг другу, поэтому украинский после русского стоит мало, а японский много. Первый родной язык ничего не стоит: он есть у каждого.</p><p>Потом через ту же формулу прошли 600 тысяч условных людей. Их языки, уровни и грамотность взяты по странам из переписей и опросов. 100 значит середина человечества, каждые 15 баллов это один шаг редкости.</p><p>Немецкий, японский и китайский считаются сами по словам, которые вы знаете на этом сайте. Это только словарь, речь и грамматику сайт не проверял. По многим странам опросов нет, там стоит оценка. Поэтому рядом с числом указана точность.</p><p class="src">Данные: <a href="https://www.afrobarometer.org/wp-content/uploads/2022/02/afropaperno172_linguistic_diversity_in_africa1.pdf" target="_blank" rel="noopener">Afrobarometer, 20 стран Африки</a>, <a href="https://en.wikipedia.org/wiki/Multilingualism_in_India" target="_blank" rel="noopener">перепись Индии</a>, <a href="https://ec.europa.eu/eurostat/statistics-explained/index.php/Foreign_language_skills_statistics" target="_blank" rel="noopener">Eurostat</a>, <a href="https://europa.eu/eurobarometer/surveys/detail/2979" target="_blank" rel="noopener">Евробарометр</a>, <a href="https://unicode.org/cldr/charts/49/supplemental/language_territory_information.html" target="_blank" rel="noopener">Unicode CLDR</a>, <a href="https://ourworldindata.org/grapher/cross-country-literacy-rates" target="_blank" rel="noopener">грамотность, ЮНЕСКО</a>, <a href="https://en.wikibooks.org/wiki/Language_Learning_Difficulty_for_English_Speakers" target="_blank" rel="noopener">часы FSI</a>.</p></div></section></div>`;
    const b = el.querySelector('.lqb'), t = el.querySelector('.lqt'), put = () => { b.innerHTML = bell(b.clientWidth, b.clientHeight, o, true); }; put(); draw.put = put;
    b.onpointermove = e => { const r = b.getBoundingClientRect(), s = b.firstElementChild, x0 = +s.dataset.x0, x1 = +s.dataset.x1, k = (e.clientX - r.left) / r.width, v = x0 + (x1 - x0) * k, up = .5 * erfc((v - 100) / 15 / Math.SQRT2); t.hidden = false; t.style.left = b.offsetLeft + k * b.offsetWidth + 'px'; t.innerHTML = `<b>${Math.round(v)}</b>${v >= 100 ? 'один из ' + oneOf(up) : 'выше ' + pc(1 - up)}`; };
    b.onpointerleave = () => t.hidden = true;
    el.querySelectorAll('.lrw select').forEach(s => s.onchange = () => { rows[+s.dataset.i].lv = s.value; st.save(rows); draw(); });
    el.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { rows.splice(+x.dataset.x, 1); st.save(rows); draw(); });
    el.querySelector('.add').onchange = e => { const id = e.target.value; if (!id) return; rows.push({id, lv: AUTO.has(id) ? 'auto' : levels(id)[Math.min(2, levels(id).length - 1)]}); st.save(rows); draw(); };
  };
  const erfc = x => { const z = Math.abs(x), t = 1 / (1 + .5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : 2 - r; };
  draw(); return () => draw.put?.();
}
window.LangLQ = {card, run, page, load};
})();
