(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const HAN = /[㐀-鿿]/, zh = s => esc(s).replace(/([㐀-鿿〇，。？！：]+)/g, '<span class="zh">$1</span>');
const app = $('#app');
const I = {
  play: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.8v12.4c0 .6.7 1 1.2.7l10-6.2c.5-.3.5-1.1 0-1.4l-10-6.2C3.7.8 3 1.2 3 1.8z"/></svg>',
  chk: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg>',
  pen: '<svg class="pen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-label="писать"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>'
};
let PLAN, WORDS, LES, PIN, AMAP, CH = null;
const today = () => { const d = new Date(Date.now() - 4 * 36e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- state ---------- */
const DEF = () => ({v: 2, done: {}, doneOn: {}, tests: {}, srs: {}, time: {}, timer: null, settings: {theme: 'dark'}});
let S = DEF(), store = {save: async () => {}}, saveT;
const LS = 'lcm40-state-v2';
try { const t = localStorage.getItem(LS); if (t) S = Object.assign(DEF(), JSON.parse(t)); } catch (e) {}
const persist = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} clearTimeout(saveT); saveT = setTimeout(() => store.save(S).catch(() => {}), 500); window.stSchedule?.(); };
let busy = false;
(async () => { try {
  const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  const ref = db.collection('/l/data/users/' + id).doc('state40v2');
  const snap = await Promise.race([ref.get(), new Promise(r => setTimeout(() => r('t'), 10000))]); if (snap === 't') return;
  if (snap?.exists && snap.data()?.v === 2) S = Object.assign(DEF(), JSON.parse(JSON.stringify(snap.data()))); else await ref.set(JSON.parse(JSON.stringify(S)));
  store = {save: s => ref.set(JSON.parse(JSON.stringify(s)))}; theme(); setLang(SITE && !(matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) ? SITE : S.lang || SITE || 'zh'); brandTo(LANGS[S.lang]); if (!busy && PLAN) refresh();
} catch (e) {} })();
function syncGi(){ $$('#gi button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === '1') === (S.settings.girl !== false))); }
function theme(){ syncGi?.(); const t = S.settings.theme === 'light' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; $$('#th button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === t)); }
theme();

/* ---------- audio ---------- */
const PACKS = {}; let audio = null;
const SIL = 'data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAyAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAACWAB6enp6enp6enp6enp6enp6enp6enp6enqmpqampqampqampqampqampqampqampqam09PT09PT09PT09PT09PT09PT09PT09PT0/////////////////////////////////8AAAAATGF2YzYzLjEuAAAAAAAAAAAAAAAAJAJxAAAAAAAAAlj7+oWZAAAAAAAAAAAAAAAAAP/zQMQAAAADSAAAAABMQU1FMy4xMDBVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxFsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
/* sound through Web Audio, not an <audio> element: it is mixed with music from other apps instead of pausing it
   (iPhone: the «ambient» audio session; Android and the computer: no media session, no audio focus).
   One context, unlocked by the first tap or key; <audio> only where Web Audio cannot play. */
let AC = null;
const actx = () => {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) {}
  if (!AC) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return null; try { AC = new K(); } catch (e) { return null; } }
  if (AC.state !== 'running') AC.resume?.().catch(() => {});
  return AC; };
['touchend', 'pointerdown', 'keydown'].forEach(ev => addEventListener(ev, e => { if (e.target?.closest?.('.jw')) return;   /* the map makes no sound; switching sound on takes 70 ms */ const c = actx(); if (!c) return;
  try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {} }, {capture: true, passive: true}));
/* a handle that reads like <audio> (src, currentTime, paused, ended, dataset, pause()): the tone wave and the quiz watch it */
const sndH = () => {
  let node = null, el = null, t0 = 0, dur = 0;
  const a = {src: SIL, dataset: {}, ended: false, stopped: false,
    get paused() { return el ? el.paused : !node || a.ended || a.stopped; },
    get currentTime() { return el ? el.currentTime : node ? Math.min(dur, Math.max(0, AC.currentTime - t0)) : 0; },
    pause() { a.stopped = true; try { node?.stop(); } catch (e) {} try { el?.pause(); } catch (e) {} },
    async load(b64, onend) {
      const url = 'data:audio/mpeg;base64,' + b64, done = () => { a.ended = true; onend?.(); };
      try {
        const c = actx(); if (!c) throw 0;
        const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const buf = await new Promise((ok, bad) => c.decodeAudioData(u.buffer, ok, bad));
        for (let n = 0; c.state !== 'running' && n < 8; n++) { actx(); await new Promise(r => setTimeout(r, 40)); }
        if (c.state !== 'running') throw 0;
        if (a.stopped) return;
        node = c.createBufferSource(); node.buffer = buf; node.connect(c.destination); dur = buf.duration;
        node.onended = () => { if (!a.stopped) done(); }; t0 = c.currentTime + .02; node.start(t0); a.src = url;
      } catch (e) {
        if (a.stopped) return; el = new Audio(url); el.onended = done; a.src = url; return el.play();
      }
    }};
  return a;
};
function playRef(ref, btn){
  if (!ref) return; try { audio?.pause(); } catch (e) {}
  $$('.play.on').forEach(b => b.classList.remove('on')); btn?.classList.add('on');
  const a = audio = sndH(); actx();
  const [k, f] = ref.split('/');
  PACKS[k] ??= fetch(`/l/audio/pack_${k}.json`, {cache: 'no-cache'}).then(r => r.json()).catch(e => { delete PACKS[k]; throw e; });
  PACKS[k].then(p => { if (audio !== a || !p[f]) { a.dataset.gone = 1; return; } return a.load(p[f], () => btn?.classList.remove('on')); }).catch(() => { a.dataset.gone = 1; btn?.classList.remove('on'); });
  return a;
}
const sayT = (t, b) => playRef(AMAP?.l[t], b), sayW = (h, b) => playRef(AMAP?.w[h]?.[0], b);
let touched = false; addEventListener('pointerdown', () => touched = true, true); addEventListener('keydown', () => touched = true, true);
const bindPlay = root => $$('.play[data-t]', root).forEach(b => b.onclick = e => { e.stopPropagation(); sayT(b.dataset.t, b); });

/* ---------- plan ---------- */
const info = d => PLAN.days[d - 1];
const PLAN_START = '2026-11-23', dateOfDay = d => addDays(PLAN_START, d - 1);
const dIdx = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
const schedDay = () => Math.max(1, Math.min(40, dIdx(PLAN_START, today()) + 1));   // the plan day that falls on today
const words = d => WORDS.filter(w => w.d === d);
/* ---------- plan: one model for every language ----------
   Day 1 = the language's start date. Topics due by plan day k = tgtD(lang, k); words come from Anki.
   «День N» = the first plan day not finished yet; the gap to today's date is the debt. */
const LP = () => ({zh: {start: PLAN_START, days: 40}, ja: {start: JA_START, days: JA_DAYS}, de: {start: DE_START, days: DE_DAYS}});
const pDayOf = (lang = S.lang, now = Date.now()) => { const p = LP()[lang]; return Math.max(1, Math.min(p.days, dIdx(p.start, isoD(dayDate(dayNo(now)))) + 1)); };
const tgtD = (lang, k) => lang === 'zh' ? zhOrder().filter(x => x.day <= k).length : lang === 'ja' ? jaTgtD(k) : deTgtD(k);
/* a plan day is done when its grammar topics AND its new Anki words are done (Chinese: and its part of the phonetics video).
   Anki REVIEWS never count: you may move on with reviews left. New words: zh = the day's deck has no new cards left;
   ja/de = words introduced in Anki since the plan began >= the plan's share for that day (all words spread evenly to 1 January).
   The word numbers live in S.wk (from Anki on the computer, synced to the phone with the rest). */
function zhSyncDays(Z = akOn() ? AK : null){ const A = Z?.langs?.zh; if (A?.days) for (const [d, dk] of Object.entries(A.days)) if (dk.nw === 0 && dk.tot > 0) (S.done[d] ??= {}).a2 = true; }
const PH_PARTS = () => Math.ceil(PLAN.phonetics.syllables.sec / 60 / PLAN.phonetics.syllables.perDay);   // the one long video in 10-minute parts
const PH_DAYS = () => PLAN.phonetics.syllables.until || PH_PARTS();   // 10 minutes of it every plan day up to day 20, the parts going round
const wordNeed = (lang, k) => { const w = S.wk?.[lang]; return w ? Math.ceil(w.total * Math.min(k, LP()[lang].days) / LP()[lang].days) : 0; };   // new words that should be started by the end of plan day k
function wordsDone(lang, k){
  if (lang === 'zh') return !words(k).length || !!S.done[k]?.a2;
  const w = S.wk?.[lang]; return !w || w.since >= wordNeed(lang, k);   // no Anki numbers yet: the words cannot be judged
}
function dayDone(lang, k, L = learnedN(lang)){
  if (tgtD(lang, k) > L || !wordsDone(lang, k)) return false;
  return true;   // phonetics no longer holds a plan day (5 Dec): the tone-pair videos go by the calendar, one a day
}
function planCur(lang = S.lang, now = Date.now()){ if (lang === 'zh') zhSyncDays(); const L = learnedN(lang), s = pDayOf(lang, now); for (let k = 1; k <= s; k++) if (!dayDone(lang, k, L)) return k; return s; }
/* the date each plan day was finished (for the calendar and the statistics: a late day stays a debt of ITS day) */
function noteDays(lang = S.lang){
  if (!gTopics(lang).length) return; const dd = ((S.dd ??= {})[lang] ??= {}), L = learnedN(lang), s = pDayOf(lang); let ch = false;
  const cs = gMem(lang).cards, T = gTopics(lang);
  for (const k in dd) if (!dayDone(lang, +k, L)) { delete dd[k]; ch = true; }   // a day that is not finished after all (its words were not counted before) loses its date
  for (let k = 1; k <= s; k++) { if (!dayDone(lang, k, L)) break; if (dd[k]) continue;
    // the day of its last topic (first time learned); a day without topics counts on its own date or with the day before it
    const ns = T.slice(k > 1 ? tgtD(lang, k - 1) : 0, tgtD(lang, k)).map(t => cs[t.id]).filter(Boolean).map(c => c.born ?? dayNo(c.first ?? c.last));   // born = the day the topic was first learned
    const own = addDays(LP()[lang].start, k - 1), d = ns.length ? isoD(dayDate(Math.max(...ns))) : (dd[k - 1] && dd[k - 1] > own ? dd[k - 1] : own);
    dd[k] = d > today() ? today() : d; ch = true; }
  if (ch) persist();
}
function track(){}   // the old 40-day ticks are gone; kept so older calls stay harmless
const learned = d => !!S.done[d]?.a2;
/* manual ticks (when Anki is not connected): per language and date */
const tickOn = (lang, id) => !!S.tick?.[lang]?.[today()]?.[id];
const tickSet = (lang, id, on) => { (((S.tick ??= {})[lang] ??= {})[today()] ??= {})[id] = on; };
/* Chinese phonetics, by the CURRENT plan day (planCur, the day you are on): days 1-8 the syllables video in 10-minute parts,
   twice through; days 9-20 one tone-pair video a day (1, 2, 3, 4 going round). The row says only which video: no counters. */
function phonRows(){
  const P = PLAN.phonetics.pairs, v = PLAN.phonetics.syllables, k = planCur('zh'), done = !!S.done[k]?.ph3;
  if (k <= v.until) { const parts = PH_PARTS(), p = (k - 1) % parts + 1, st = (p - 1) * v.perDay;
    return [{id: 'ph3', d: k, man: true, done, t: `Слоги · часть ${p}`, links: [[v.video + '&t=' + st * 60 + 's', 'смотреть']], sec: Math.min(p * v.perDay * 60, v.sec) - st * 60}]; }
  const i = k - P.from; if (!P || i < 0 || i >= P.order.length) return [];
  const x = P.videos[P.order[i] - 1];
  return [{id: 'ph3', d: k, man: true, done, t: `Тоновые пары · часть ${P.order[i]}`, links: [[x.video, 'смотреть']], sec: x.sec}];
}
/* Anki rows: the same for every language; with Anki connected they tick themselves, without it by hand. Words never hold the plan day. */
function lexRows(lang){
  const A = akOn() ? AK.langs[lang] : null, t = A ? akTargets(AK) : {}, R = [];
  R.push({id: 'a1', t: 'Anki · повторения', man: !A, done: A ? A.due === 0 && A.rated > 0 : tickOn(lang, 'a1'), note: A ? (A.due ? 'осталось ' + A.due : 'готово') : ''});
  if (lang === 'zh') {
    const pd = planCur('zh');   // the day you are on: its words, and any older ones still new
    const owed = []; for (let d = 1; d <= pd; d++) if (words(d).length && !S.done[d]?.a2) owed.push(d);
    const left = A?.days ? Object.entries(A.days).filter(([d]) => +d <= pd).reduce((a, [, x]) => a + (x.nn || 0), 0) : owed.reduce((a, d) => a + words(d).length, 0);
    R.push({id: 'a2', t: 'Anki · новые слова', man: !A, go: '#words', done: A?.days ? left === 0 : !owed.length, note: left ? 'осталось ' + left : 'готово'});
  } else {
    const w = S.wk?.[lang], cd = planCur(lang), left = w ? Math.max(0, wordNeed(lang, cd) - w.since) : null;
    R.push({id: 'a2', t: w ? `Anki · новые слова · день ${cd}` : 'Anki · новые слова', man: !w, go: '#words', done: w ? left === 0 : tickOn(lang, 'a2'), note: w ? (left ? 'осталось ' + left : 'готово') : ''});
    if (lang === 'ja' && A && t.jaK) R.push({id: 'a3', t: `Anki · ${t.jaK} ${pl(t.jaK, 'новый кандзи', 'новых кандзи', 'новых кандзи')}`, done: A.kIntro >= t.jaK, note: A.kIntro >= t.jaK ? 'готово' : 'осталось ' + (t.jaK - A.kIntro)});
  }
  return R;
}
/* words known / all, for the rings and the statistics */
// the home ring: words STARTED in Anki (on review or learning) of all words: the number that shows the pace of a 40-day plan
// (5 Dec: «learned» = 21+ days stays near zero for weeks and is shown only in the Word List)
const wordStats = (lang = S.lang) => lang === 'ja' ? (JA ? {known: JA.words.filter(w => w.s && w.s !== 'new').length, total: JA.words.length} : {known: 0, total: 1})
  : lang === 'de' ? (DE ? {known: DE.words.filter(w => w.s && w.s !== 'new').length, total: DE.words.length} : {known: 0, total: 1}) : {known: WORDS.filter(w => stZh(w) !== 'new').length, total: WORDS.length};

/* ---------- time: per language and day (the day ends at 04:00) ----------
   S.time[date][lang] = {anki, phon, gram} in seconds. Anki comes from Anki's own review log, phonetics = length of the
   ticked video, grammar = time on the grammar pages while you are actually doing something (no input for 90 s = not counted). */
const TL = (date, lang = S.lang) => ((S.time[date] ??= {})[lang] ??= {});
// grammar minutes are kept per device («gram:<device>») and added up, so the phone and the computer never overwrite each other
const DEV = localStorage.getItem('lcm-dev') || (() => { const d = Math.random().toString(36).slice(2, 8); try { localStorage.setItem('lcm-dev', d); } catch (e) {} return d; })();
const sec = (date, k, lang = S.lang) => { const o = S.time[date]?.[lang]; if (!o) return 0; if (k !== 'gram' && k !== 'self') return o[k] || 0; let t = 0; for (const x in o) if (x === k || x.startsWith(k + ':')) t += o[x] || 0; return t; };
const dayT = (date, lang = S.lang) => ['anki', 'phon', 'gram', 'self'].reduce((a, k) => a + sec(date, k, lang), 0);
const h2 = (s, p = 2) => (s / 3600).toFixed(p);
const add = (k, s, lang = S.lang) => { const o = TL(today(), lang), key = k === 'gram' || k === 'self' ? k + ':' + DEV : k; o[key] = (o[key] || 0) + s; };
let tk = Date.now(), lastAct = 0;
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, () => lastAct = Date.now(), {passive: true, capture: true}));
setInterval(() => { const now = Date.now(); if (document.visibilityState === 'visible' && now - lastAct < 90e3) { const g = /^#(s|t-|lessons|jsheet|jmap|pinyin)/.test(location.hash) ? 'gram' : /^#(write|words|hard)/.test(location.hash) ? 'self' : null; if (g) { add(g, Math.min(10, (now - tk) / 1000)); persist(); } } tk = now; }, 5000);
/* one-time clean-up (25 Nov): the old timer counted grammar while a page was merely open, and one bucket held all three languages.
   Grammar minutes before 25 November go (nobody studied then, the pages were open); phonetics belongs to Chinese;
   Anki is filled in again from Anki's own log by language. The old state is kept in localStorage «lcm40-backup-v2». */
/* the phonetics watched 23 Nov - 4 Dec without ticks (5 Dec): days 1-8 the syllables parts, days 9-12 tone pairs 1-4.
   «phon» of that date is raised to the video length (never added: running it again changes nothing; the merge keeps the larger). */
function phonPast(){
  const L = [600, 600, 600, 469, 600, 600, 600, 469, 1113, 1052, 1138, 1256];
  L.forEach((v, i) => { const o = TL(addDays('2026-11-23', i), 'zh'); if (!(o.phon >= v)) o.phon = v; });
}
function migrateTime(X){
  const S0 = S; if (X) S = X;
  try { migrate1(); } finally { if (X) S = S0; }
}
function migrate1(){
  if (S.tv === 3) return;
  try { if (!localStorage.getItem('lcm40-backup-v2')) localStorage.setItem('lcm40-backup-v2', JSON.stringify(S)); } catch (e) {}
  const T = {};
  for (const [d, o] of Object.entries(S.time || {})) {
    if (d < '2026-11-23' || !o || typeof o !== 'object') continue;
    if (['zh', 'ja', 'de'].some(l => o[l] && typeof o[l] === 'object')) { T[d] = o; continue; }   // already per language
    const day = dayNo(Date.parse(d + 'T12:00:00')), cnt = {}; let all = 0;
    for (const l of ['zh', 'ja', 'de']) { const g = S.mem?.[l]?.log?.[day]; cnt[l] = g ? g.n + g.r : 0; all += cnt[l]; }
    T[d] = {};
    if (o.phon) T[d].zh = {phon: o.phon};
    if (o.gram && all && d >= '2026-11-25') for (const l of ['zh', 'ja', 'de']) if (cnt[l]) (T[d][l] ??= {}).gram = o.gram * cnt[l] / all;
  }
  S.time = T; S.timer = null; S.tv = 3;
}

/* ---------- view swap: one crossfade between sections ---------- */
let first = true, curSec = '';
let QUIET = false;   // true while a refresh repaints the page the user is already looking at
/* a background redraw (cloud sync every 15 s, Anki) keeps every scroll position: the word list must not jump to the top */
const SCR = '.list,.panel,.gk,.st,.fly';
const refresh = () => {
  const els = () => [document.documentElement, document.body, ...app.querySelectorAll(SCR)];   // the page itself may scroll as html or as body
  const sc = els().map(e => e.scrollTop), hash = location.hash;
  QUIET = true; try { route(true); } finally { QUIET = false; }
  const back = () => { if (location.hash !== hash) return; els().forEach((e, i) => { if (sc[i] && !e.scrollTop) e.scrollTop = sc[i]; }); };   // only where the redraw reset it, never against your own scrolling
  back(); requestAnimationFrame(back); setTimeout(back, 60); setTimeout(back, 450);   // the page may be painted later (view transition, 400 ms safety net)
};
let lastHtml = '', lastCls = '';
function show(html, cls = '', after, sec = ''){
  curSec = sec;
  if (QUIET && html === lastHtml && cls === lastCls) return;   // a background sync brought nothing new for this page: leave it alone
  lastHtml = html; lastCls = cls;
  let painted = false;
  const paint = () => { if (painted) return; painted = true; const hn = $('.hnav'), nv = $('nav'); if (hn.parentNode !== nv) nv.insertBefore(hn, nv.lastElementChild);
    app.className = cls; app.classList.toggle('still', QUIET); app.innerHTML = html; const slot = $('#hslot'); if (slot) slot.appendChild(hn); document.body.classList.toggle('athome', !!slot); after?.(); };
  if (QUIET) return paint();   // a background redraw: no cross-fade, no animations
  if (first || !document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { first = false; return paint(); }
  try { const vt = document.startViewTransition(paint); vt.updateCallbackDone?.catch(paint); vt.finished?.catch(() => {}); vt.ready?.catch(() => {}); } catch (e) { paint(); }
  setTimeout(paint, 400);   // safety net: the page is drawn even if the browser skips the transition
}

/* ---------- grammar line on the home page ---------- */
const RV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg>';

/* ---------- illustration ---------- */
const GIRL = {zh: '/l/img/girl_zh.webp', de: '/l/img/girl_de2.webp', ja: '/l/img/girl_ja.webp'};
const peek = () => { const k = GIRL[S.lang] ? S.lang : 'zh'; return `<div class="peek ${k}" aria-hidden="true"><div class="pk"><img src="${GIRL[k]}" alt=""></div></div>`; };
function reveal(pk, img){ let done = false; const go = () => { if (done) return; done = true; requestAnimationFrame(() => pk.classList.add('up')); setTimeout(() => pk.classList.add('up'), 60); };
  setTimeout(go, 300); img?.decode?.().then(go).catch(go); }
function setGirl(on){
  S.settings.girl = on; S.setAt = Date.now(); persist(); $$('#gi button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === '1') === on));
  const top = $('.top'); if (!top) return;
  if (!on) { const pk = $('.pk', top); if (pk) { pk.classList.add('out'); pk.classList.remove('up'); }
    setTimeout(() => { $('.peek', top)?.remove(); top.classList.add('nogirl'); }, pk ? 650 : 0); }
  else if (!$('.peek', top)) { top.classList.remove('nogirl');
    setTimeout(() => { top.insertAdjacentHTML('afterbegin', peek()); reveal($('.pk', top), $('.peek img', top)); }, 750); }
}

/* ---------- home: the same page in every language ---------- */
function homePlan(lang){
  const P = gPlanHead(), m = gMem(lang), cur = planCur(lang), debt = pDayOf(lang) - cur, next = P.nw.map(t => [t, 'новая']);
  // all reviews are ONE row: the topics listed through a middle dot; it opens the session (reviews come first there)
  const vn = vNow(lang), rv = P.due.length ? `<a class="task" href="#s"><span class="gc ${memClass(Math.min(...P.due.map(t => m.cards[t.id] ? memOf(m.cards[t.id], vn) : 1)))}" style="flex:none"></span><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Повторение · ${P.due.map(t => esc(plainJ(t.t))).join(' · ')}</b><span class="r"><span>${P.due.length} ${pl(P.due.length, 'тема', 'темы', 'тем')}</span></span></a>` : '';
  const row = x => `<div class="task ${x.done ? 'done' : ''}" ${x.go ? `data-go="${x.go}"` : ''}><button class="chk" data-k="${x.id}" data-d="${x.d || ''}" ${x.man ? '' : 'disabled'} aria-label="${esc(x.t)}">${I.chk}</button><b>${esc(x.t)}</b><span class="r">${x.note ? `<span>${x.note}</span>` : ''}${(x.links || []).map(([u, l]) => `<a class="mini" href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`).join('')}</span></div>`;
  const ph = lang === 'zh' ? phonRows() : [];
  return `<section class="plan" aria-label="Сегодня">
    <div class="day"><h1 class="num">День ${cur}<span>/${LP()[lang].days}</span></h1><p class="mute" style="margin-top:8px">${P.date}${debt > 0 ? ` · <span class="tbad">долг ${debt} ${pl(debt, 'день', 'дня', 'дней')}</span>` : ''}</p>${hardBtn(lang)}${lang === 'zh' ? writeBtn() : ''}
</div>
    <div class="tasks">${ph.length ? `<div class="grp"><div class="gh"><span class="eye">фонетика</span></div>${ph.map(row).join('')}</div>` : ''}
      <div class="grp"><div class="gh"><span class="eye">лексика</span></div>${lexRows(lang).map(row).join('')}</div>
      <div class="grp q"><div class="gh"><span class="eye">${next.length || rv ? 'грамматика на очереди' : 'грамматика'}</span></div>
      ${next.length || rv ? rv + next.map(([t, k]) => { const c = m.cards[t.id]; return `<a class="task" href="#t-${t.id}"><span class="gc ${c ? memClass(memOf(c)) : ''}" style="flex:none"></span><b>${rich(t.t)}</b><span class="r">${k === 'новая' ? '' : `<span>${k}${c ? ' · ' + pct(memOf(c)) + '%' : ''}</span>`}</span></a>`; }).join('')
        : `<div class="task done"><span class="chk">${I.chk}</span><b>Грамматика готова</b><span class="r"><span>${learnedN(lang)} из ${gTopics(lang).length}</span></span></div>`}</div></div></section>`;
}
/* the world: one started word = one open cell; the script comes only when it is needed */
const WORLD = '/lang/world/', WORLD_V = 45; let worldP = null; const worldJs = () => worldP ??= new Promise((ok, no) => { const c = document.createElement('script'); c.src = WORLD + 'world.js?v=' + WORLD_V; c.onload = ok; c.onerror = no; document.head.append(c); });
function world(lang = S.lang){
  const s = $('#wslot'); if (!s || lang === 'ja' && !JA || lang === 'de' && !DE || !s.offsetWidth) return;   // hidden in a narrow window: comes with the resize
  worldJs().then(() => LangWorld.mount(s, wordStats(lang).known, lang)).then(v => { if (!v) return; if (COVER) uncover(v); if (wantMap) { wantMap = false; growMap(v); } }).catch(() => { worldP = null; });
}
/* The way from cave (22 Dec, the owner: «просто cave и моментально картинка lang»). Every visit to the home page leaves a picture of it in this browser
   (lcm-shot-<language>: its HTML and the drawn map); script #boot puts it up before the first paint, the real page takes its place without a change. */
let COVER = window.LB?.cover || null, coverJw = null, shotT = 0, wantMap = false;
const SHOT_V = window.LB?.v || '';
function coverMap(){ const s = $('#wslot'); if (!COVER || !s) return; coverJw ??= window.LB.jw; s.before(COVER); s.classList.add('cover'); if (coverJw && !s.firstChild) s.append(coverJw); }
function uncover(v){ const t0 = Date.now(), c0 = COVER; let n = 0; const go = () => { if (!COVER || COVER !== c0) return; if (document.prerendering) return document.addEventListener('prerenderingchange', () => setTimeout(go, 60), {once: true});
    if ($('.bfly') || document.documentElement.classList.contains('mo')) { n = 0; return setTimeout(go, 60); }
    if ((v.busy?.() || n < 3) && Date.now() - t0 < 5000 + (window.LB.act || 0)) { n = v.busy?.() ? 0 : n + 1; return setTimeout(go, 40); }
    const s = $('#wslot'), c = COVER; COVER = coverJw = null; if (!s) return c.remove(); s.classList.add('lit');
    Promise.all($$('canvas', s).flatMap(x => x.getAnimations()).map(a => a.finished.catch(() => {}))).then(() => { c.remove(); s.classList.remove('cover', 'lit'); }); }; go(); }   // the picture goes when the living map has really come up, not by the clock
/* the other language: its last picture of the map stands in the card at once, the living map takes its place when it is ready */
async function coverFrom(k){ COVER = coverJw = null; if (window.LB) window.LB.jw = null; let s = null; try { s = JSON.parse(localStorage.getItem('lcm-shot-' + k)); } catch (e) {}
  const t = s && s.v === SHOT_V && s.html ? new DOMParser().parseFromString(s.html, 'text/html') : null, im = t?.querySelector('.mshot'), jw = t?.querySelector('.wslot .jw'), c = im ? document.importNode(im, true) : document.createElement('div'); if (!im) c.className = 'mshot blank'; else await Promise.race([c.decode().catch(() => {}), new Promise(r => setTimeout(r, 200))]);
  return () => { COVER = c; coverJw = im && jw ? document.importNode(jw, true) : null; }; }
let holdWorld = false;   // while the cards are moving the map is not built: it would take the frames
function shotLater(ms = 4000){ clearTimeout(shotT); shotT = setTimeout(takeShot, ms); }
function takeShot(){
  const v = window.LangWorld?.view, s = $('#wslot'), hn = $('.hnav'); if (!s || !app.classList.contains('home') || innerWidth < 861) return;
  if (document.hidden || COVER || !v || v.el.parentNode !== s || v.busy() || v.cam.mode !== 'near' || $('.pfly,.bfly') || !hn || hn.parentNode.id !== 'hslot') return shotLater(5000);
  const lg = S.lang, cs = $$('canvas', s), k = Math.min(1, 1000 / cs[0].width), c = document.createElement('canvas'); c.width = Math.round(cs[0].width * k); c.height = Math.round(cs[0].height * k); const g = c.getContext('2d', {willReadFrequently: true}); let left = 12;
  const grab = () => { if (!s.isConnected || S.lang !== lg) return; v.put(s, wordStats(S.lang).known); requestAnimationFrame(() => {   // right after the map has drawn its frame: only then its picture can be read
    g.clearRect(0, 0, c.width, c.height); cs.forEach(x => g.drawImage(x, 0, 0, c.width, c.height)); if (g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] < 250) { if (left--) setTimeout(grab, 30); return; }
    const a = app.cloneNode(true), w = a.querySelector('#wslot'); a.querySelector('#hslot').innerHTML = ''; w.classList.remove('lit'); w.classList.add('cover');
    a.querySelectorAll('img').forEach(i => i.setAttribute('decoding', 'sync')); w.insertAdjacentHTML('beforebegin', '<img class="mshot" alt="" decoding="sync" data-s="@@">');
    const html = a.innerHTML, sw = $('.v2sw'), o = {v: SHOT_V, html: html.replace('data-s="@@"', () => 'src="' + c.toDataURL('image/webp', .82) + '"'), sw: sw ? sw.outerHTML : '', css: $('#jw-css')?.textContent || ''};
    try { localStorage.setItem('lcm-shot-' + lg, JSON.stringify(o)); } catch (e) { ['zh', 'ja', 'de'].forEach(l => localStorage.removeItem('lcm-shot-' + l)); }   // no room: only his progress matters
  }); };
  grab();
}
/* Map in the panel: the world over the whole screen; closing it (its button, Esc, back) leaves the home page as it stood */
const growMap = v => setTimeout(() => { if (location.hash !== '#map' || v.el.classList.contains('full')) return; v.el.querySelector('.big')?.click();
  const o = new MutationObserver(() => { if (v.el.classList.contains('full')) return; o.disconnect(); if (location.hash === '#map') { history.replaceState(null, '', '#home'); routeLast = 'map'; routeCur = 'home'; tabs('home'); } }); o.observe(v.el, {attributes: true, attributeFilter: ['class']}); }, 30);
function mapPage(){ if (!$('#wslot')) { wantMap = true; return home(); } const v = window.LangWorld?.view; if (v && v.el.isConnected) growMap(v); else { wantMap = true; world(); } }
/* the narrow column of statistics. Levels: the same numbers as the worlds of words (world/plan.json, world/de|zh/plan.json) */
const WLV = {ja: [['N5', 800], ['N4', 700], ['N3', 2000], ['N2', 2500], ['N1', 4000]], de: [['A1', 1001], ['A2', 1109], ['B1', 1575], ['B2', 1808], ['C1', 2500], ['C2', 3007]], zh: [['HSK 1', 300], ['HSK 2', 200], ['HSK 3', 500], ['HSK 4', 1000], ['HSK 5', 1600], ['HSK 6', 1800], ['HSK 7–9', 5600]]};
function wayOf(lang){ const n = wordStats(lang).known, L = WLV[lang]; let a = 0; for (let i = 0; i < L.length; i++) { const b = a + L[i][1]; if (n < b || i === L.length - 1) return {n: Math.min(n, b), a, b, lv: L[i][0], next: L[i + 1]?.[0]}; a = b; } }
function tcol(lang){
  const w = wayOf(lang), t = today(), A = AK?.langs?.[lang], on = akOn() ? A : null, rd = A?.rd, hh = x => Math.max(6, x / mx * 100).toFixed(0), d7 = Array.from({length: 7}, (_, i) => addDays(t, i - 6)), v = d7.map(d => dayT(d, lang)), mx = Math.max(1800, ...v), sum = v.reduce((a, x) => a + x, 0);
  const st = lang === 'zh' ? WORDS.map(stZh) : ((lang === 'ja' ? JA : DE)?.words || []).map(x => x.s || 'new'), nn = st.filter(x => x === 'new').length, nl = st.filter(x => x === 'learning').length, nk = st.length - nn - nl;
  const days = Object.keys(S.time).filter(d => dayT(d, lang) >= 60), best = Math.max(0, ...days.map(d => dayT(d, lang))), all = k => Object.keys(S.time).reduce((a, d) => a + sec(d, k, lang), 0);
  const over = ds => rd ? ds.reduce((o, d) => (rd[d] || []).forEach((x, i) => o[i] += x) || o, [0, 0, 0, 0]) : null, T = on && over([t]), ok = x => x && x[2] ? pct(x[3] / x[2]) : null, keep = ok(over(d7));   // keep = what he still knew at the reviews of the last seven days; Anki by day: answers, «again», reviews, reviews right
  const since = A?.since, pace = since != null ? since / Math.max(1, dIdx(LP()[lang].start, t) + 1) : null, gone = lang === 'zh' ? on?.intro : lang === 'ja' ? (on?.wIntro != null ? on.wIntro + (on.kIntro || 0) : null) : on?.wIntro;
  const un = (x, u, p = 0) => x == null ? '—' : txN(x, p).replace(',', '.') + (u ? `<small>${u}</small>` : ''), n3 = (x, n) => `<div><b>${x}</b><span>${n}</span></div>`;
  const kinds = [['Anki', all('anki')], ['граммат.', all('gram')], [lang === 'zh' ? 'фонетика' : 'слова', lang === 'zh' ? all('phon') : all('self')]];
  return `<a class="card lqk" id="lqk" href="#lq">${lqHtml}</a><div class="tcol">
    <a class="card wk" href="#stats" aria-label="Неделя и сегодня" title="В среднем ${Math.round(sum / 420)} мин в день"><div class="n3">${n3(un(T ? T[0] : on?.rated), 'ответов')}${n3(un(ok(T), '%'), 'верно')}${n3(un(gone), 'новых')}</div>
      <div class="bs">${v.map((x, i) => `<i class="${i === 6 ? 't' : x ? '' : 'z'}" style="height:${hh(x)}%;animation-delay:${200 + i * 45}ms" title="${d7[i].slice(8)}.${d7[i].slice(5, 7)} · ${Math.round(x / 60)} мин"></i>`).join('')}<em style="--h:${hh(v[6])}">${Math.round(v[6] / 60)} м</em></div><div class="ds">${d7.map((d, i) => `<span${i === 6 ? ' class="t"' : ''}>${'вс пн вт ср чт пт сб'.split(' ')[new Date(d + 'T12:00:00').getDay()]}</span>`).join('')}</div></a>
    <a class="card" href="#stats" aria-label="Слова"><div class="hd"><b>Слова</b><span>${txN(st.length)}</span></div><div class="sp"><i style="--v:${nk};--c:var(--ink)"></i><i style="--v:${nl};--c:var(--mute)"></i><i style="--v:${nn};--c:var(--line)"></i></div>
      <div class="n3">${n3(txN(nk), 'знаю')}${n3(txN(nl), 'учу')}${n3(txN(w.b - w.n), w.next ? 'до ' + w.next : 'до конца')}</div><div class="n3 low">${n3(txN(nn), 'не начато')}${n3(un(A?.mat), '21+ дней')}${n3(un(pace, '', 1), 'в день')}</div></a>
    <a class="card" href="#stats" aria-label="Всего"><div class="hd"><b>Всего</b><span>${h2(kinds.reduce((a, k) => a + k[1], 0), 1)} ч</span></div><div class="n3">${kinds.map(k => n3(un(k[1] / 3600, 'ч', 1), k[0])).join('')}</div>
      <div class="n3">${n3(days.length, 'занятий')}${n3(un(keep, '%'), 'удержание')}${n3(un(best / 60, 'м'), 'рекорд')}</div></a></div>`;
}
/* the LQ (site40/lq): his own languages are kept in the settings (they sync); the three of the site count themselves by the words he knows */
const LQ = '/lang/lq/', LQ_V = 3; let lqP = null;
const LQ0 = [{id: 'ru', lv: 'nat'}, {id: 'uk', lv: 'nat'}, {id: 'en', lv: 'C1'}, {id: 'de', lv: 'auto'}, {id: 'ja', lv: 'auto'}, {id: 'zh', lv: 'auto'}];
const lqRows = () => Array.isArray(S.settings.lq) && S.settings.lq.length ? S.settings.lq : LQ0;
const lqWords = () => { const k = a => (a || []).filter(x => x && x !== 'new' && x !== 'learning').length; return {de: k(DE?.words.map(w => w.s)), ja: k(JA?.words.map(w => w.s)), zh: k(WORDS.map(stZh))}; };
const lqLib = () => lqP ??= Promise.all([loadJa(), loadDe(), new Promise((ok, no) => { const c = document.createElement('script'); c.src = LQ + 'lq.js?v=' + LQ_V; c.onload = ok; c.onerror = no; document.head.append(c); })]).catch(e => { lqP = null; throw e; });
let lqHtml = window.LB?.lqk || '';
/* the page opened anew: the dot walks along the curve to where he stands (not on the way from cave, there the card comes with its picture). A redraw on the way goes on from the same moment */
let lqRun = window.LB?.from || calm() ? 0 : -1;
const lqCard = () => { const el = $('#lqk'); if (el && el.offsetWidth) lqLib().then(() => LangLQ.card(el, lqRows(), lqWords())).then(() => { if (!el.isConnected) return; lqHtml = el.innerHTML; if (lqRun < 0) lqRun = performance.now() + 350; if (lqRun) LangLQ.run(el, lqRun); }).catch(() => {}); };
let lqFit = null;
function lqPage(){
  show('<div class="lqpg"></div>', 'axwide', () => { const el = $('.lqpg'); lqLib().then(() => LangLQ.page(el, {rows: lqRows(), words: lqWords(), way: id => { const w = wayOf(id); return w.lv + ', ' + txN(lqWords()[id]) + ' слов'; }, save: r => { S.settings.lq = r.map(x => ({id: x.id, lv: x.lv})); S.setAt = Date.now(); persist(); }})).then(f => lqFit = f).catch(() => { el.innerHTML = '<p class="mute" style="text-align:center;margin-top:20vh">Не удалось загрузить LQ. Обновите страницу.</p>'; }); });
}
/* phone: the queue shows as many whole rows as the screen holds (desktop: 7) */
function fitQ(){
  const g = $('.grp.q'); if (!g) return; const ts = [...g.querySelectorAll('.task')];
  ts.forEach((t, i) => t.style.display = innerWidth > 600 && i >= 7 ? 'none' : '');
  if (innerWidth > 600) return;
  const bot = g.getBoundingClientRect().bottom; ts.forEach(t => { if (t.getBoundingClientRect().bottom > bot + 1) t.style.display = 'none'; });
}
addEventListener('resize', () => { fitQ(); lqCard(); if (location.hash === '#lq') lqFit?.(); if ($('#wslot') && !$('#wslot .jw') && !window.LangWorld?.view?.el.classList.contains('full')) world(); });
function home(){
  const lang = S.lang, t = today(), tod = dayT(t), yes = dayT(addDays(t, -1)), tot = Object.keys(S.time).reduce((a, k) => a + dayT(k), 0), W = wordStats(lang);
  const ring = (v, max, lab, to) => { const r = 70, C = 2 * Math.PI * r; return `<a class="ring" href="#${to}"><svg viewBox="0 0 156 156"><circle class="tr" cx="78" cy="78" r="${r}"/><circle class="pr" cx="78" cy="78" r="${r}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - Math.min(1, v / max))}"/></svg><div class="c"><b class="num" data-count="${v}">0</b>${lab ? `<small>${lab}</small>` : ''}</div></a>`; };
  const hr = new Date().getHours(), hi = hr < 5 ? 'Доброй ночи' : hr < 12 ? 'Доброе утро' : hr < 18 ? 'Добрый день' : 'Добрый вечер', dd = new Date();
  show(`<div class="stack jah">
    <header class="hello"><h1><small>${hi}.</small>${LANGS[lang]}</h1><div class="today">${dd.toLocaleDateString('ru', {weekday: 'long'})}, <b>${dd.toLocaleDateString('ru', {day: 'numeric', month: 'long'})}</b><div id="hslot"></div></div></header>
    <div class="board">
      <div class="card me"><div class="rtile">${ring(W.known, W.total, 'слов', 'words') + ring(learnedN(lang), gTopics(lang).length || 1, 'тем', 'lessons')}</div>${homePlan(lang)}</div>
      <section class="card top ${S.settings.girl === false ? 'nogirl' : ''}" aria-label="Статистика">${S.settings.girl === false ? '' : peek()}
        <div class="nums">
          <div class="fr"><div class="frac"><b class="num">${h2(tod, 1)}<i>${tod > yes ? '↑' : tod && tod < yes ? '↓' : ''}</i></b><span>часы</span></div>
            <div class="frac"><b class="num">${h2(tot, 1)}</b><span>total</span></div></div>
          ${calHtml()}
        </div></section>
      <section class="wslot" id="wslot" aria-label="Мир слов"></section>
      ${tcol(lang)}
    </div>${akCode || !SITE ? '' : '<button class="sybar">Синхронизация с другим устройством не настроена · <u>ввести код</u></button>'}</div>`, 'home', () => {
    if (app.classList.contains('still')) { $$('.pr').forEach(c => c.style.strokeDashoffset = c.dataset.to); $$('[data-count]').forEach(el => el.textContent = el.dataset.count); }
    else setTimeout(() => {
      $$('.pr').forEach(c => c.style.strokeDashoffset = c.dataset.to);
      $$('[data-count]').forEach(el => { const to = +el.dataset.count, t0 = performance.now(); const f = n => { const p = Math.min(1, (n - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    }, 180);
    fitQ(); coverMap(); if (!holdWorld) world(lang); lqCard(); shotLater();
    const tp = $('.top'); let pim = $('.peek img'), pk = $('.pk');
    if (pk) { if (app.classList.contains('still')) pk.classList.add('up'); else reveal(pk, pim); }
    if (tp && pim && matchMedia('(hover:hover)').matches) { tp.onmousemove = e => { const r = tp.getBoundingClientRect(); pim.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * -10 + 'px'); pim.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * -6 + 'px'); };
      tp.onmouseleave = () => { pim.style.setProperty('--px', '0px'); pim.style.setProperty('--py', '0px'); }; }
    $$('.chk[data-k]').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.disabled) return; const k = b.dataset.k, d = +b.dataset.d; let on;
      if (d) { const x = phonRows().find(r => r.id === k && r.d === d); on = !S.done[d]?.[k]; (S.done[d] ??= {})[k] = on; stamp('done:' + d + ':' + k); if (x?.sec) { const o = TL(t, 'zh'); o.phon = Math.max(0, (o.phon || 0) + (on ? x.sec : -x.sec)); } }   // a watched part counts its length   // a watched video counts its length
      else { on = !tickOn(lang, k); tickSet(lang, k, on); stamp('tick:' + lang + ':' + today() + ':' + k); if (k === 'ph3') { const x = phonRows()[0]; if (x?.sec) { const o = TL(t, 'zh'); o.phon = Math.max(0, (o.phon || 0) + (on ? x.sec : -x.sec)); } } if (lang === 'zh' && k === 'a2') { const pd = planCur('zh'); for (let j = 1; j <= pd; j++) if (on || j === pd) { (S.done[j] ??= {}).a2 = on; stamp('done:' + j + ':a2'); } } }
      persist(); b.closest('.task').classList.toggle('done', on); setTimeout(() => refresh(), 400); });
    $$('.task[data-go]').forEach(r => r.onclick = e => { if (!e.target.closest('a,button')) location.hash = r.dataset.go; });
    $('.sybar') && ($('.sybar').onclick = e => { e.stopPropagation(); pop.classList.remove('hide'); akUI(); setTimeout(() => $('#syi')?.focus(), 50); });
  });
}

/* ---------- handwriting cells ---------- */
const sym = new Set();
function symbol(c){ if (sym.has(c) || !CH?.[c]) return; sym.add(c);
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'); s.id = 'c' + c.codePointAt(0).toString(16); s.setAttribute('viewBox', '0 0 1024 1024');
  s.innerHTML = `<g transform="translate(0,900) scale(1,-1)">${CH[c].s.map(p => `<path d="${p}"/>`).join('')}</g>`; $('#sprite').appendChild(s); }
const G = '<line class="g" x1="512" y1="0" x2="512" y2="1024"/><line class="g" x1="0" y1="512" x2="1024" y2="512"/>';
const wide = () => matchMedia('(min-width:1500px)').matches;
function cells(h, size){ const z = size || (wide() ? 36 : 28);
  return `<span class="cells">${[...h].map(c => CH?.[c] ? (symbol(c), `<span class="cell" style="width:${z}px;height:${z}px"><svg viewBox="0 0 1024 1024">${G}<use class="k" href="#c${c.codePointAt(0).toString(16)}" x="70" y="70" width="884" height="884"/></svg></span>`)
    : `<span class="cell" style="width:${z}px;height:${z}px"><svg viewBox="0 0 1024 1024">${G}</svg><span class="t" style="font-size:${z * .55}px">${esc(c)}</span></span>`).join('')}</span>`; }
let charsP; const loadChars = () => charsP ??= fetch('/l/data/chars.json').then(r => r.json()).then(x => CH = x);

/* ---------- Word List: one page for every language (a second tab for the script's signs where there are any) ---------- */
const strip = s => s.normalize('NFD').replace(new RegExp('[\\u0300-\\u036f]', 'g'), '').toLowerCase().replace(/[\s']/g, '');
const WF = {zh: {tab: 'w', grp: 0, st: 'all', q: ''}, ja: {tab: 'w', grp: 0, st: 'all', q: ''}, de: {tab: 'w', grp: 0, st: 'all', q: ''}};
const stZh = w => AK?.langs?.zh?.st?.[w.h] || 'new';   // the last Anki data, even of an earlier day; never a guess from the plan days
const WLA = {
  zh: {cls: '', grp: 'день', tabs: [['w', 'Слова'], ['c', 'Иероглифы']], rd: 'чтение', rdc: 'py', ph: 'pinyin · english', load: () => (loadTones(), loadChars()), ok: () => !!CH,
    groups: () => PLAN.days.filter(x => !x.review).map(x => x.d), title: () => '',
    items: tab => { if (tab === 'w') return WORDS.map(w => ({g: w.d, word: cells(w.h), rd: esc(w.p) + (w.a ? ' ' + I.pen : ''), tr: esc(w.e), st: stZh(w), s: w.h + ' ' + strip(w.p) + ' ' + w.e.toLowerCase(), h: w.h}));
      const fd = new Map(), sc = {}; for (const w of WORDS) for (const c of w.h) if (CH[c]) { if (!fd.has(c)) fd.set(c, w.d); const x = stZh(w); sc[c] = sc[c] === 'known' || x === 'known' ? 'known' : sc[c] === 'learning' || x === 'learning' ? 'learning' : 'new'; }
      return [...fd].map(([c, d]) => ({g: d, word: cells(c, wide() ? 38 : 30), rd: esc((CH[c].py || []).join(', ')), tr: esc(CH[c].def), st: sc[c], s: c + ' ' + (CH[c].py || []).map(strip).join(' ') + ' ' + (CH[c].def || '').toLowerCase(), c})); } },
  ja: {cls: 'jp', grp: 'урок', tabs: [['w', 'Слова'], ['c', 'Кандзи']], rd: 'чтение', rdc: 'py ja', ph: 'かな · english', load: () => loadJa(), ok: () => !!JA,
    groups: () => [...new Set(JA.words.map(w => w.l))].sort((a, b) => a - b), title: () => '',
    items: tab => (tab === 'w' ? JA.words : JA.chars).map((w, i) => ({g: w.l, word: jaCells(w.h), rd: w.r ? esc(w.r.replace(PT, '$1')) : '', tr: jaE(w.e), st: w.s, s: w.h + ' ' + (w.r || '') + ' ' + w.e.toLowerCase(), i, say: w.h.replace(PT, '$1')})) },   // audio keyed by the written form: the voice reads kanji right, kana alone it splits wrongly
  de: {cls: 'de', grp: 'урок', tabs: [['w', 'Слова']], rd: 'мн. число', rdc: 'dp', ph: 'deutsch · русский', load: () => loadDe(), ok: () => !!DE,
    groups: () => [...new Set(DE.words.map(w => w.l))].sort((a, b) => a - b), title: g => DE.titles[g] || '',
    items: () => DE.words.map((w, i) => ({g: w.l, word: deW(w), rd: esc(w.p || ''), tr: esc(w.e), st: w.s, s: w.k, i, say: (w.a ? w.a + ' ' : '') + w.h})) }
};
const WAT = {};   // where each language's Word List was left
function wordlist(arg){
  const lang = S.lang, A = WLA[lang], F = WF[lang];
  if (arg?.startsWith('d')) F.grp = +arg.slice(1);
  if (arg?.startsWith('b')) F.grp = 0;
  if (!A.tabs.some(x => x[0] === F.tab)) F.tab = 'w';
  const seg = (id, val, opts) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${val === v}">${l}</button>`).join('')}</div>`;
  const opts = () => `<option value="0">все</option>${(A.ok() ? A.groups() : []).map(g => `<option value="${g}" ${F.grp === g ? 'selected' : ''}>${g}</option>`).join('')}`;
  show(`<div class="wl ${A.cls}">
    <div class="side"><div class="tabs">${A.tabs.map(([v, l]) => `<button data-tab="${v}" aria-pressed="${F.tab === v}">${l}</button>`).join('')}</div>
      <div class="card filters">
        <label><span class="eye">${A.grp}</span><select id="fg">${opts()}</select></label>
        <label><span class="eye">статус</span>${seg('fs', F.st, [['all', 'все'], ['known', 'знаю'], ['learn', 'учу']])}</label>
        <label><span class="eye">поиск</span><input type="text" id="fq" value="${esc(F.q)}" placeholder="${A.ph}"></label>
        ${lang === 'zh' ? '<div class="wbox"><span class="eye">прописи</span><div class="wbar" id="wbar"></div></div>' : ''}
      </div></div>
    <section class="card list" id="list"></section></div>`, '', () => {
    $$('.tabs button').forEach(b => b.onclick = () => { F.tab = b.dataset.tab; $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); wlRender(); });
    $('#fg').onchange = e => { F.grp = +e.target.value; wlRender(); };
    $$('#fs button').forEach(b => b.onclick = () => { F.st = b.dataset.v; $$('#fs button').forEach(x => x.setAttribute('aria-pressed', x === b)); wlRender(); });
    $('#fq').oninput = e => { F.q = e.target.value; wlRender(); };
    Promise.resolve(A.load()).then(() => { const sel = $('#fg'); if (sel && sel.options.length < 2) sel.innerHTML = opts(); wlRender(); const w = $('.wl'); if (!w) return; if (!arg && WAT[lang]) w.scrollTop = WAT[lang]; w.onscroll = () => { WAT[lang] = w.scrollTop; }; });
  });
}
function wlRender(){
  const lang = S.lang, A = WLA[lang], F = WF[lang], L = $('#list'); if (!L || !A.ok() || !$('.wl')) return; hideFly(true);
  const q = F.q.trim().toLowerCase(), qa = lang === 'de' ? deKey(q) : q, qb = strip(q);   // a search looks through every group
  const all = A.items(F.tab); all.forEach((x, n) => x.n = n);
  const list = all.filter(x => (q || !F.grp || x.g === F.grp) && (F.st === 'all' || (F.st === 'known' ? x.st === 'known' : x.st !== 'known')) && (!q || x.s.includes(qa) || x.s.includes(qb)));
  const cnt = {}; list.forEach(x => cnt[x.g] = (cnt[x.g] || 0) + 1);
  const unit = F.tab === 'w' ? pl(list.length, 'слово', 'слова', 'слов') : lang === 'ja' ? 'кандзи' : pl(list.length, 'знак', 'знака', 'знаков');
  let h = `<div class="wct"><b>${list.length}</b> ${unit} · ${AK?.langs?.[lang] && AK.langs[lang].mat == null && lang === 'zh' ? `<span class="tok">начато ${list.filter(x => x.st !== 'new').length}</span> · <span class="mute">«знаю» посчитается, когда откроешь Anki на компьютере</span>` : `<span class="tok">знаю ${list.filter(x => x.st === 'known').length}</span>`}${AK?.langs?.[lang]?.mat != null ? ` · <span class="mute">из них зрелых (от 21 дня) ${AK.langs[lang].mat}</span>` : ''}${!AK ? ' · <span class="mute">нет данных Anki</span>' : AK.day !== today() ? ` · <span class="mute">Anki на ${new Date(AK.at).toLocaleString('ru', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</span>` : ''}</div><div class="lh"><span class="eye">${F.tab === 'w' ? 'слово' : 'знак'}</span><span class="eye pl">${A.rd}</span><span class="eye x">перевод</span></div>`, cur = null;
  for (const x of list) {
    if (x.g !== cur) { cur = x.g; const ti = A.title(cur); h += `<div class="dh" data-g="${cur}"><b>${A.grp.toUpperCase()} ${cur}</b>${ti ? `<span lang="${lang}">${esc(ti)}</span>` : ''}<span class="num">· ${cnt[cur]}</span></div>`; }
    const pk = lang === 'zh' ? (x.h || x.c) : null;
    h += `<div class="row ${x.st === 'known' ? 'learned' : ''} ${x.rd ? '' : 'nr'}" data-n="${x.n}">${x.word}${x.rd ? `<span class="${A.rdc}">${x.rd}</span>` : ''}<span class="en">${x.tr}</span>${pk ? `<button class="wpk2 ${wSel().includes(pk) ? 'on' : ''}" data-pk="${esc(pk)}" aria-label="в прописи"><svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg></button>` : ''}</div>`;
  }
  L.innerHTML = list.length ? h : h + '<p class="mute" style="padding:18px">Ничего не найдено.</p>'; L.scrollTop = 0;
  $$('.row', L).forEach(r => { const x = all[+r.dataset.n]; r.onmouseenter = () => { if (matchMedia('(hover:hover)').matches) wlFly(r, x); }; r.onclick = () => wlFly(r, x, true); });
  L.onmouseleave = () => { if (matchMedia('(hover:hover)').matches) hideFly(); };
  $$('.wpk2', L).forEach(b => b.onclick = e => { e.stopPropagation(); const on = !b.classList.contains('on'); b.classList.toggle('on', on); wPick(b.dataset.pk, on); wBar(); });
  wBar();
}
/* the bar under the Word List: how many characters are picked, and the way to the прописи */
function wBar(){
  const b = $('#wbar'); if (!b) return;
  const n = wChars().length, w = wSel().length;
  b.innerHTML = n ? `<span class="wt">${w} ${pl(w, 'слово', 'слова', 'слов')} · ${n} ${pl(n, 'иероглиф', 'иероглифа', 'иероглифов')}</span><button class="x" id="wbx">сбросить</button><a href="#write">Писать</a>`
    : `<span class="wt mute">отметь слова галочкой</span><a href="#write" aria-disabled="true">Писать</a>`;
  $('#wbx', b) && ($('#wbx', b).onclick = () => { S.wsel = {list: [], at: Date.now()}; persist(); $$('.wpk2.on').forEach(x => x.classList.remove('on')); wBar(); });
}
function wlFly(r, x, tap){
  if (S.lang === 'zh') { if (x.h) r.dataset.h = x.h; else r.dataset.c = x.c; return openFly(r, tap); }
  const was = flyKey; S.lang === 'ja' ? jaFly(r, x.i) : deFly(r, x.i);
  if (tap && x.say) say(x.say, S.lang);   // sound only on a click, never on hover
}
/* ---------- tone wave (Chinese words of days 1-5): the pitch of the very recording you hear, on Chao's five levels ----------
   solid = the voice (Praat, every 10 ms), dashed = the textbook shape of each syllable's tone (after sandhi);
   while the word plays, a marker runs along the curve in time with the sound */
let TONES = null, tonesP = null;
const loadTones = () => tonesP ??= fetch('/l/data/tones.json', {cache: 'no-cache'}).then(r => r.json()).then(x => TONES = x).catch(() => { tonesP = null; });
const TREF = {1: [[0, 5], [1, 5]], 2: [[0, 3], [1, 5]], 3: [[0, 2], [.55, 1], [1, 4]], 4: [[0, 5], [1, 1]]};
function toneSvg(h){
  const T = TONES?.words?.[h]; if (!T) return '';
  const W = 312, H = 128, L = 22, R = 8, top = 10, bot = 30, [a, b] = T.t, X = t => L + (t - a) / (b - a) * (W - L - R), Y = v => top + (5 - Math.max(.4, Math.min(5.6, v))) / 4 * (H - top - bot);
  let g = '';
  for (let lv = 1; lv <= 5; lv++) g += `<line x1="${L}" x2="${W - R}" y1="${Y(lv)}" y2="${Y(lv)}" class="tg"/><text x="${L - 8}" y="${Y(lv) + 3.5}" class="tl">${lv}</text>`;
  // each syllable: where its voice really is (the reference tone is drawn only there, the border sits in the gap between voices)
  const bs = [a, ...T.s, b], V = T.y.map((_, i) => { const i0 = Math.round((bs[i] - a) / TONES.step), i1 = Math.round((bs[i + 1] - a) / TONES.step); let f = -1, l = -1;
    for (let k = i0; k <= i1 && k < T.f.length; k++) if (T.f[k] != null) { if (f < 0) f = k; l = k; } return f < 0 ? [bs[i], bs[i + 1]] : [a + f * TONES.step, a + l * TONES.step]; });
  T.y.forEach(([py, tn], i) => {
    const x0 = X(V[i][0]), x1 = X(V[i][1]), last = i === T.y.length - 1, xb = i ? (X(V[i - 1][1]) + x0) / 2 : 0;
    if (i) g += `<line x1="${xb}" x2="${xb}" y1="${top}" y2="${H - bot}" class="tb"/>`;
    const prev = T.y[i - 1]?.[1], ref = tn === 5 ? [[0, {1: 2, 2: 3, 3: 4, 4: 1.5}[prev] || 3], [1, ({1: 2, 2: 3, 3: 4, 4: 1.5}[prev] || 3) - .3]] : tn === 3 && !last ? [[0, 2], [1, 1]] : TREF[tn];
    if (ref) g += `<polyline class="tr" points="${ref.map(([f, v]) => `${(x0 + f * (x1 - x0)).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
    g += `<text x="${(x0 + x1) / 2}" y="${H - 9}" class="tp">${esc(py)}</text>`;
  });
  let d = '', pen = false;
  T.f.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(a + i * TONES.step).toFixed(1)} ${Y(v).toFixed(1)}`; pen = true; });
  return `<div class="tw"><svg id="tws" viewBox="0 0 ${W} ${H}" role="img" aria-label="Тоны слова">${g}<path class="tv" d="${d}"/><line id="twp" class="tph" x1="0" x2="0" y1="${top}" y2="${H - bot}"/><circle id="twd" class="tdot" r="4.5" cx="-10" cy="-10"/></svg>
    <p>высота голоса в этой записи · пунктир — тон по учебнику${T.y.some(x => x[2]) ? ' · ' + T.y.filter(x => x[2]).map(x => x[2] + ' → ' + x[0]).join(', ') + ': тон меняется рядом с соседним' : ''}</p></div>`;
}
function toneRun(h){
  const T = TONES?.words?.[h], sv = $('#tws'); if (!T || !sv) return;
  const a0 = T.t[0], b0 = T.t[1], W = 312, H = 128, L = 22, R = 8, top = 10, bot = 30, X = t => L + (t - a0) / (b0 - a0) * (W - L - R), Y = v => top + (5 - Math.max(.4, Math.min(5.6, v))) / 4 * (H - top - bot);
  const me = audio, ph = $('#twp', sv), dot = $('#twd', sv), t0 = performance.now();
  const f = () => {
    if (!sv.isConnected || audio !== me || performance.now() - t0 > 6000) { sv.classList.remove('run'); return; }
    if (me.src === SIL || me.src.length < 800) return requestAnimationFrame(f);   // the recording is still loading
    const t = me.currentTime, on = t >= a0 - .03 && t <= b0 + .05 && !me.paused;
    sv.classList.toggle('run', on);
    if (on) { const tc = Math.max(a0, Math.min(b0, t)), x = X(tc), i = Math.round((tc - a0) / TONES.step), v = T.f[i] ?? T.f.slice(0, i).reverse().find(z => z != null);
      ph.setAttribute('x1', x); ph.setAttribute('x2', x); if (v != null) { dot.setAttribute('cx', x); dot.setAttribute('cy', Y(v)); } }
    if (me.ended) { sv.classList.remove('run'); return; }
    requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
let wrs = [], flyT, flyKey;
const fly = $('#fly');
fly.onmouseenter = () => clearTimeout(flyT);
fly.onmouseleave = () => hideFly();
document.addEventListener('scroll', () => { if (fly.classList.contains('on') && innerWidth > 860) hideFly(true); }, {passive: true, capture: true});
function hideFly(now){ clearTimeout(flyT); const go = () => { fly.classList.remove('on'); $$('.row.sel').forEach(x => x.classList.remove('sel')); flyKey = null; wrs.forEach(w => { try { w.pauseAnimation(); } catch (e) {} }); };
  now ? go() : (flyT = setTimeout(go, 350)); }
/* literal meaning by characters (content/literal_zh.tsv): 电 электричество + 脑 мозг; «~» = taken by sound from another language */
const ltHtml = w => w.lt ? `<p class="flt">${w.lt.map(([c, g]) => `<i${g[0] === '~' ? ' class="snd"' : ''}><span class="zh">${esc(c)}</span>${esc(g.replace(/^~/, ''))}</i>`).join('<em>+</em>')}</p>` : '';
function openFly(r, tap){
  clearTimeout(flyT);
  const key = r.dataset.h || r.dataset.c;
  if (key === flyKey) { if (tap && AMAP?.w[key]) { sayW(key, $('#fp')); toneRun(key); } return; }   // a click on the open row plays it again
  flyKey = key;
  $$('.row.sel').forEach(x => x.classList.remove('sel')); r.classList.add('sel');
  const w = WORDS.find(x => x.h === key) || {h: key, p: (CH[key].py || []).join(', '), e: CH[key].def};
  const chs = [...w.h].filter(c => CH[c]), n = chs.length, wasOn = fly.classList.contains('on');
  fly.innerHTML = `<div class="fh"><button class="play" id="fp" aria-label="Послушать">${I.play}</button><div><b>${esc(w.p)}</b><span>${esc(w.e)}</span>${ltHtml(w)}</div></div>${r.dataset.h ? toneSvg(w.h) : ''}
    <div class="fchars" style="grid-template-columns:repeat(${Math.min(n, 4) || 1},1fr)">${chs.map((c, i) => `<div class="fchar"><div class="wr" style="max-width:${n > 2 ? 90 : n === 2 ? 140 : 220}px"><svg class="gg" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="50" y1="0" x2="50" y2="100" stroke="var(--dim)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><line x1="0" y1="50" x2="100" y2="50" stroke="var(--dim)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/></svg><div class="hw" id="hw${i}"></div></div>
      <dl><dt>черт</dt><dd class="num">${CH[c].s.length}</dd><dt>ключ</dt><dd><span class="zh">${esc(CH[c].rad)}</span> ${esc(CH[c].radm)}</dd></dl></div>`).join('')}</div>`;
  if (innerWidth > 860) {
    const L = $('#list').getBoundingClientRect(), R = r.getBoundingClientRect(), hgt = fly.offsetHeight || 320;
    if (!wasOn) fly.style.transition = 'none';
    fly.style.left = Math.min(L.right + 20, innerWidth - 356) + 'px';
    fly.style.top = Math.max(56, Math.min(innerHeight - hgt - 16, R.top - 40)) + 'px';
    if (!wasOn) { void fly.offsetWidth; fly.style.transition = ''; }
  }
  fly.classList.add('on');
  const play = () => { sayW(w.h, $('#fp')); toneRun(w.h); };
  $('#fp').onclick = play;
  if (r.dataset.h && !TONES) loadTones().then(() => { if (flyKey === key && !$('#tws') && TONES?.words?.[w.h]) { $('.fh', fly).insertAdjacentHTML('afterend', toneSvg(w.h)); } });
  wrs.forEach(x => { try { x.pauseAnimation(); } catch (e) {} }); wrs = [];
  if (window.HanziWriter) { const cs = getComputedStyle(document.documentElement);
    chs.forEach((c, i) => { const el = $('#hw' + i), z = el.clientWidth || 140;
      const hw = HanziWriter.create(el, c, {width: z, height: z, padding: z * .07, showCharacter: false, showOutline: true, outlineColor: cs.getPropertyValue('--line').trim(), strokeColor: cs.getPropertyValue('--ink').trim(),
        strokeAnimationSpeed: 1.2, delayBetweenStrokes: 160, delayBetweenLoops: 1400, charDataLoader: (ch, ok) => ok({strokes: CH[ch].s, medians: CH[ch].m, radStrokes: CH[ch].r})});
      setTimeout(() => hw.loopCharacterAnimation(), 250 + i * 450); wrs.push(hw); }); }
  if (tap && AMAP?.w[w.h]) play();   // sound only on a click in the row, never on hover
}

/* ---------- Japanese word list (from the user's Anki deck; known = card in review) ---------- */
let JA = null, jaP = null;
const loadJa = () => (loadAmx('ja'), jaP ??= fetch('/l/data/ja_words.json', {cache: 'no-cache'}).then(r => r.json()).then(x => { x.words.sort((a, b) => a.l - b.l); x.chars.sort((a, b) => a.l - b.l); JA = x; akApply(); }).catch(() => {}));
const jaLessonsDone = () => { let n = 0; for (let l = 1; l <= 23; l++) { const ws = JA.words.filter(w => w.l === l); if (ws.length && ws.every(w => w.s === 'known')) n++; } return n; };
const JF = {tab: 'w', lesson: 0, st: 'all', q: ''};
const ST = {known: 'выучено', learning: 'учу', new: 'новое'};
/* particles such as (〜を), (person に) are written without brackets */
const PT = /[(（]((?!=)(?:[~〜～][^()（）]*|[^()（）]*[をにがとの]))[)）]/g;
const jaE = e => esc(e).replace(PT, (m, x) => `<span class="pt ja">${x.replace(/[~～]/g, '〜')}</span>`);
const KJ = /[\u3005\u3040-\u30ff\u3400-\u9fff〜～]/;
function jaCells(h, size){ const z = size || (wide() ? 36 : 28); h = h.replace(PT, '$1').replace(/[~～]/g, '〜');   // every sign in a cell of the same size, long words go on to the next line
  return `<span class="cells">${(h.match(/[\u3005\u3040-\u30ff\u3400-\u9fff〜～]|[^\u3005\u3040-\u30ff\u3400-\u9fff〜～]+/g) || []).map(c => !KJ.test(c) ? (c.trim() ? `<span class="lat">${esc(c.trim())}</span>` : '') : `<span class="cell" style="width:${z}px;height:${z}px"><svg viewBox="0 0 1024 1024">${G}</svg><span class="t ja" style="font-size:${z * .62}px">${esc(c)}</span></span>`).join('')}</span>`; }
function jaFly(r, i){
  clearTimeout(flyT);
  const tab = WF.ja.tab, key = 'ja' + tab + i; if (key === flyKey) return; flyKey = key;
  $$('.row.sel').forEach(x => x.classList.remove('sel')); r.classList.add('sel');
  const w = (tab === 'w' ? JA.words : JA.chars)[i], wasOn = fly.classList.contains('on');
  fly.innerHTML = `<div class="fh"><div><b class="ja" style="font-family:'Klee One',var(--zh);font-size:22px">${esc((w.r || w.h).replace(PT, '$1'))}</b><span>${jaE(w.e)}</span></div></div>
    <div style="padding:18px;display:flex;justify-content:center">${jaCells(w.h, 56).replace('class="cells"', 'class="cells" style="justify-content:center"')}</div>
    ${w.x ? `<div style="padding:0 18px 14px;font-size:13px"><span class="eye">пример</span><p class="ja" style="font-family:'Klee One',var(--zh);font-size:16px;margin-top:4px">${esc(w.x)}</p></div>` : ''}
    <div style="padding:10px 18px 16px;border-top:1px solid var(--line);font-size:12px;color:var(--mute)">${ST[w.s]}${w.s === 'known' ? ` · интервал ${w.iv} дн.` : ''} · урок ${w.l}</div>`;
  if (innerWidth > 860) {
    const L = $('#list').getBoundingClientRect(), R = r.getBoundingClientRect(), hgt = fly.offsetHeight || 260;
    if (!wasOn) fly.style.transition = 'none';
    fly.style.left = Math.min(L.right + 20, innerWidth - 356) + 'px';
    fly.style.top = Math.max(56, Math.min(innerHeight - hgt - 16, R.top - 40)) + 'px';
    if (!wasOn) { void fly.offsetWidth; fly.style.transition = ''; }
  }
  fly.classList.add('on');
}

/* ---------- German word list (Motive A1–B1, 30 lessons; known comes from the «Знаю» column of the xlsx) ---------- */
let DE = null, deP = null;
const deKey = s => strip(s).replace(/ß/g, 'ss');
const loadDe = () => (loadAmx('de'), deP ??= fetch('/l/data/de_words.json', {cache: 'no-cache'}).then(r => r.json()).then(x => { x.words.forEach(w => w.k = deKey((w.a || '') + w.h + '|' + (w.p || '') + '|' + w.e)); DE = x; akApply(); }).catch(() => {}));
const deLessonsDone = () => { let n = 0; for (let l = 1; l <= 30; l++) { const ws = DE.words.filter(w => w.l === l); if (ws.length && ws.every(w => w.s === 'known')) n++; } return n; };
const DF = {lesson: 1, st: 'all', q: ''};
const deW = w => `<span class="dw" lang="de">${w.a ? `<i>${esc(w.a)}</i>` : ''}${esc(w.h)}</span>`;
function deFly(r, i){
  clearTimeout(flyT);
  const key = 'de' + i; if (key === flyKey) return; flyKey = key;
  $$('.row.sel').forEach(x => x.classList.remove('sel')); r.classList.add('sel');
  const w = DE.words[i], wasOn = fly.classList.contains('on');
  const line = (t, v) => v ? `<div style="padding:12px 18px 0;font-size:13.5px"><span class="eye">${t}</span><p style="margin-top:3px;overflow-wrap:anywhere" lang="de">${esc(v)}</p></div>` : '';
  fly.innerHTML = `<div class="fh"><div style="min-width:0"><b class="dw" lang="de" style="overflow-wrap:anywhere;hyphens:auto">${w.a ? `<i>${esc(w.a)}</i>` : ''}${esc(w.h)}</b><span style="color:var(--ink);font-size:14px">${esc(w.e)}</span></div></div>
    ${line('мн. число', w.p)}${line('Австрия / Швейцария', w.v)}
    <div style="padding:12px 18px 16px;${w.p || w.v ? 'margin-top:14px;border-top:1px solid var(--line);' : ''}font-size:12px;color:var(--mute)">${ST[w.s]} · урок ${w.l} · ${esc(w.c)}</div>`;
  if (innerWidth > 860) {
    const L = $('#list').getBoundingClientRect(), R = r.getBoundingClientRect(), hgt = fly.offsetHeight || 200;
    if (!wasOn) fly.style.transition = 'none';
    fly.style.left = Math.min(L.right + 20, innerWidth - 356) + 'px';
    fly.style.top = Math.max(56, Math.min(innerHeight - hgt - 16, R.top - 40)) + 'px';
    if (!wasOn) { void fly.offsetWidth; fly.style.transition = ''; }
  }
  fly.classList.add('on');
}

/* ---------- Lessons: the shell stays, only the centre panel changes ---------- */
/* ---------- grammar: Genki's system in both languages ----------
   Every topic (zh: a lesson of the 40-day plan, ja: a Genki topic) has an FSRS-5 memory card.
   «Сегодня» = reviews due (weakest first) + new topics; a new topic is read, then all its questions;
   a review asks part of them. The share right on the first try sets the grade — no self-rating:
   <60% «не закрепилось» (back at the end of the session), <80% «слабо», <100% «хорошо», 100% on a review «отлично».
   The day ends at 04:00. */
const DAYMS = 864e5, ROLL = 4;
const dayNo = (ts = Date.now()) => Math.floor((ts - new Date(ts).getTimezoneOffset() * 6e4 - ROLL * 36e5) / DAYMS);
const dayDate = n => new Date(n * DAYMS + ROLL * 36e5 + new Date(n * DAYMS + ROLL * 36e5).getTimezoneOffset() * 6e4);
const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WDAY = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const fmtDay = n => { const d = dayDate(n); return d.getDate() + ' ' + MON[d.getMonth()]; };
const pl = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const pct = r => Math.round(r * 100);
const FW = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const FF = 19 / 81, FDEC = -0.5, FTARGET = 0.9;
const clampN = (x, a, b) => Math.min(b, Math.max(a, x));
const fd0 = g => clampN(FW[4] - Math.exp(FW[5] * (g - 1)) + 1, 1, 10);
const retention = (s, t) => Math.pow(1 + FF * Math.max(0, t) / s, FDEC);
const memOf = (c, now = Date.now()) => c.relearn ? 0 : retention(c.S, (now - c.last) / DAYMS);
const ivDays = s => Math.max(1, Math.round(s / FF * (Math.pow(FTARGET, 1 / FDEC) - 1)));
function fsrs(card, g, now = Date.now()){
  const td = dayNo(now);
  if (!card) { const s = FW[g - 1]; return {S: s, D: fd0(g), last: now, due: td + ivDays(s), reps: 1, lapses: g === 1 ? 1 : 0, born: td, relearn: g === 1}; }
  const t = (now - card.last) / DAYMS, R = retention(card.S, t);
  let D = card.D - FW[6] * (g - 3); D = card.D + (D - card.D) * (10 - card.D) / 9; D = clampN(FW[7] * fd0(4) + (1 - FW[7]) * D, 1, 10);
  let s;
  if (dayNo(card.last) === td) s = card.S * Math.exp(FW[17] * (g - 3 + FW[18]));
  else if (g === 1) s = Math.min(card.S, FW[11] * Math.pow(card.D, -FW[12]) * (Math.pow(card.S + 1, FW[13]) - 1) * Math.exp(FW[14] * (1 - R)));
  else s = card.S * (1 + Math.exp(FW[8]) * (11 - card.D) * Math.pow(card.S, -FW[9]) * (Math.exp(FW[10] * (1 - R)) - 1) * (g === 2 ? FW[15] : 1) * (g === 4 ? FW[16] : 1));
  s = clampN(s, 0.1, 36500);
  return {...card, S: s, D, last: now, due: td + ivDays(s), reps: card.reps + 1, lapses: card.lapses + (g === 1 ? 1 : 0), relearn: g === 1};
}
const memClass = r => r >= 0.97 ? 'm5' : r >= 0.9 ? 'm4' : r >= 0.8 ? 'm3' : r >= 0.65 ? 'm2' : 'm1';
const gMem = (lang = S.lang) => { const m = ((S.mem ??= {})[lang] ??= {cards: {}, log: {}, start: dayNo(), perDay: 5}); return m; };
const dueLabel = c => { if (c.relearn) return 'сегодня, в конце занятия'; const d = c.due - dayNo(); return d <= 0 ? 'сегодня' : d === 1 ? 'завтра' : fmtDay(c.due); };
/* old Chinese progress (lesson tests) becomes memory cards once */
function migrateZh(){ const m = gMem('zh'); if (m.migrated) return; m.migrated = true;
  Object.entries(S.tests || {}).forEach(([id, t]) => { if (LES[id] && t.best >= Math.ceil(t.total * .8) && !m.cards[id]) m.cards[id] = fsrs(null, 3, Date.parse((t.date || today()) + 'T12:00:00')); }); }

/* ---------- topics of each language ---------- */
let JG = null, JQ = null, jgP = null, JT = {}, JFB = {}, JFF = new Set();
const loadJg = () => jgP ??= Promise.all(['/l/data/ja_grammar.json', '/l/data/ja_questions.json'].map(u => fetch(u, {cache: 'no-cache'}).then(r => r.json()))).then(([g, q]) => {
  JG = g; JQ = q; g.lessons.forEach(l => l.topics.forEach((t, i) => { t.lesson = l.n; t.num = i + 1; t.title = t.t; t.q = q[t.id] || []; t.eye = `Genki ${l.n <= 12 ? 'I' : 'II'} · урок ${l.n} · ${l.name}`; t.no = t.id; JT[t.id] = t; }));
  Object.values(JT).forEach(t => (t.from || []).forEach(f => JT[f] && (JT[f].to ??= []).push(t.id)));
  Object.keys(g.furi).sort((a, b) => b.length - a.length).forEach(k => { (JFB[k[0]] ??= []).push(k); JFF.add(k[0]); });
}).catch(() => { jgP = null; });
const zhOrder = () => PLAN.days.flatMap(d => d.lessons.map(id => ({id, day: d.d}))).filter(x => LES[x.id]);
/* Chinese topics in the shared format (data/zh_topics.json, built from lessons.json); questions stay in lessons.json */
const ZTT = {}; let ZK = {};
function buildZT(zt){ ZK = zt.kinds || {}; zhOrder().forEach(({id, day}, i) => { const L = LES[id], x = zt.topics[id] || {};
  ZTT[id] = {...x, id, day, no: i + 1, t: x.t || L.title, title: x.t || L.title, q: L.q, grp: L.g, eye: `день ${day} · ${PLAN.groups.find(g => g.id === L.g)?.name || ''}`}; }); }
function gTopics(lang = S.lang){
  if (lang === 'ja') return JG ? Object.values(JT) : [];
  if (lang === 'de') return DG ? DG.all : [];
  return zhOrder().map(({id}) => ZTT[id]).filter(Boolean);
}
const gTopic = id => S.lang === 'de' ? DGT[id] : S.lang === 'ja' ? JT[id] : ZTT[id];
const gKinds = () => (S.lang === 'ja' ? JG?.kinds : S.lang === 'de' ? DG?.kinds : ZK) || {};
/* books on the «Сегодня» page: zh = grammar groups split in two cards, ja = Genki I and II */
function gBooks(){
  if (S.lang === 'ja') return JG ? [{name: 'Genki I', rows: JG.lessons.filter(l => l.n <= 12)}, {name: 'Genki II', rows: JG.lessons.filter(l => l.n > 12)}].map(b => ({name: b.name, rows: b.rows.map(l => ({n: l.n, name: l.name, ids: l.topics.map(t => t.id)}))})) : [];
  if (S.lang === 'de') return DG ? [{name: DG.book, rows: DG.sections.map((s, i) => ({n: i + 1, name: s.name, ids: s.topics.map(t => t.id)}))}] : [];
  const ord = zhOrder(), rows = PLAN.groups.map((g, i) => ({n: i + 1, name: g.name, ids: ord.filter(x => LES[x.id].g === g.id).map(x => x.id)})).filter(r => r.ids.length), h = Math.ceil(rows.length / 2);
  return [{name: 'Грамматика', rows}];   // Chinese grammar is one list
}
const BASE_JA = 12;   // Genki I goes without a daily limit (as in Genki), then perDay new topics
/* with a debt the day's grammar is the OWED day's: its reviews and its memory are counted on that day's date, and a review done
   now is scheduled from that date (2 days after yesterday's owed day = tomorrow). The lessons list keeps the real today's values. */
const vNow = (lang = S.lang) => Date.now() - Math.max(0, pDayOf(lang) - planCur(lang)) * DAYMS;
function duePool(lang = S.lang, now = vNow(lang)){
  const m = gMem(lang), td = dayNo(now);
  return gTopics(lang).filter(t => { const c = m.cards[t.id]; return c && (c.relearn || c.due <= td); }).sort((a, b) => memOf(m.cards[a.id], now) - memOf(m.cards[b.id], now));
}
function newPool(lang = S.lang, now = vNow(lang)){
  const m = gMem(lang), td = dayNo(now), left = gTopics(lang).filter(t => !m.cards[t.id]);
  return left.slice(0, Math.max(0, tgtD(lang, planCur(lang, now)) - (gTopics(lang).length - left.length)));   // one plan day at a time; owed days come one after another
}
/* Japanese plan: day 1 = 23 November; Genki I (lessons 1–12) by 1 December, Genki II by 1 January */
/* Japanese plan: day 1 = 23 November, all 137 Genki topics by 1 January, spread evenly (as German): ~3.4 a day.
   (The old rule «Genki I by 1 December» could not be met under the 4-a-day cap and asked for 4 topics every day.) */
const JA_START = '2026-11-23', JA_END = '2027-01-01', JA_DAYS = 40;
const jaTgtD = k => JG ? Math.ceil(gTopics('ja').length * Math.min(k, JA_DAYS) / JA_DAYS) : 0;
const learnedN = (lang = S.lang) => gTopics(lang).filter(t => gMem(lang).cards[t.id]).length;
function overallMem(lang = S.lang, now = Date.now()){ const cs = Object.values(gMem(lang).cards); return cs.length ? cs.reduce((a, c) => a + memOf(c, now), 0) / cs.length : null; }
const rowMem = (ids, now = Date.now()) => { const m = gMem(), cs = ids.map(id => m.cards[id]).filter(Boolean); return cs.length ? cs.reduce((a, c) => a + memOf(c, now), 0) / cs.length : null; };   // over the learned topics, like the ring
const passed = id => !!gMem('zh').cards[id];
const gramDueN = (lang = S.lang) => duePool(lang).length;

/* ---------- Japanese text: readings over kanji, [..] = the key part ---------- */
const JP_RUN = /[぀-ヿ㐀-鿿々〜ー]+(?:\{[^}]+\}[぀-ヿ㐀-鿿々〜ー]*)*/g, isKj = c => /[㐀-鿿々]/.test(c);
function furiTpl(v){ const o = []; for (let i = 0; i < v.length; i++) { if (v[i + 1] === '{') { const e = v.indexOf('}', i); o.push([v[i], v.slice(i + 2, e)]); i = e; } else o.push([v[i], null]); } return o; }
function furiTok(run){
  const o = []; let i = 0;
  while (i < run.length) {
    if (run[i + 1] === '{' && isKj(run[i])) { const e = run.indexOf('}', i); o.push([run[i], run.slice(i + 2, e)]); i = e + 1; continue; }
    if (!JG || (!isKj(run[i]) && !JFF.has(run[i]))) { o.push([run[i], null]); i++; continue; }
    const hit = (JFB[run[i]] || []).find(k => run.startsWith(k, i));
    if (!hit) { o.push([run[i], null]); i++; continue; }
    const v = JG.furi[hit]; v.includes('{') ? o.push(...furiTpl(v)) : o.push([hit, v]); i += hit.length;
  }
  return o;
}
const furiH = run => furiTok(run).map(([t, r]) => r ? `<ruby>${t}<rt>${r}</rt></ruby>` : t).join('');
const jpH = s => s.replace(JP_RUN, m => `<span class="ja" lang="ja">${furiH(m)}</span>`);
const zhH = s => s.replace(/([㐀-鿿〇，。？！：、；]+)/g, '<span class="zh say">$1</span>');
const tgH = s => S.lang === 'ja' ? jpH(s) : S.lang === 'zh' ? zhH(s) : s;
const rich = s => String(s ?? '').split(/(\[[^\]]*\])/).map(p => p.startsWith('[') && p.endsWith(']') && p.length > 2 ? `<span class="hl">${tgH(esc(p.slice(1, -1)))}</span>` : tgH(esc(p))).join('');
const plainJ = s => String(s ?? '').replace(/\[|\]/g, '').replace(/\{[^}]*\}/g, '');
const sayJa = text => { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; const v = speechSynthesis.getVoices().find(x => /^ja/i.test(x.lang)); if (v) u.voice = v; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
const speak = (text, tag) => { try { const u = new SpeechSynthesisUtterance(text); u.lang = tag; const v = speechSynthesis.getVoices().find(x => x.lang.replace('_', '-').toLowerCase().startsWith(tag.slice(0, 2))); if (v) u.voice = v; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
/* sound, the same everywhere: recorded neural voices (zh Xiaoxiao, ja Nanami, de Katja) for every word and every phrase of the
   grammar; the system voice only for something that has no recording */
const AMX = {}, amxP = {};
const loadAmx = lang => amxP[lang] ??= fetch(`/l/audio/map_${lang}.json`, {cache: 'no-cache'}).then(r => r.json()).then(m => AMX[lang] = m).catch(() => { delete amxP[lang]; });
const say = (text, lang = S.lang, btn) => { text = String(text || '').trim(); if (!text) return;
  if (lang === 'zh') { if (AMAP?.l[text]) return sayT(text, btn); if (AMAP?.w[text]) return sayW(text, btn); return speak(text, 'zh-CN'); }
  const go = () => AMX[lang]?.[text] ? playRef(AMX[lang][text], btn) : speak(text, lang === 'ja' ? 'ja-JP' : 'de-DE');
  if (AMX[lang]) return go();
  try { audio?.pause(); } catch (e) {} actx();   // unlocks the sound inside the click while the map loads
  loadAmx(lang).then(go); };
const bindSay = V => V.addEventListener('click', e => { const s = e.target.closest('.ja,.say'); if (!s || e.target.closest('a,button')) return; const c = s.cloneNode(true); $$('rt', c).forEach(r => r.remove()); say(c.textContent); });
const tTitle = t => rich(t.t);

/* ---------- written answers: romaji turns into kana, kanji are compared by their reading ---------- */
const KANA = {a:'あ',i:'い',u:'う',e:'え',o:'お',ka:'か',ki:'き',ku:'く',ke:'け',ko:'こ',ga:'が',gi:'ぎ',gu:'ぐ',ge:'げ',go:'ご',sa:'さ',si:'し',shi:'し',su:'す',se:'せ',so:'そ',za:'ざ',zi:'じ',ji:'じ',zu:'ず',ze:'ぜ',zo:'ぞ',ta:'た',ti:'ち',chi:'ち',tu:'つ',tsu:'つ',te:'て',to:'と',da:'だ',di:'ぢ',du:'づ',de:'で',do:'ど',na:'な',ni:'に',nu:'ぬ',ne:'ね',no:'の',ha:'は',hi:'ひ',fu:'ふ',hu:'ふ',he:'へ',ho:'ほ',ba:'ば',bi:'び',bu:'ぶ',be:'べ',bo:'ぼ',pa:'ぱ',pi:'ぴ',pu:'ぷ',pe:'ぺ',po:'ぽ',ma:'ま',mi:'み',mu:'む',me:'め',mo:'も',ya:'や',yu:'ゆ',yo:'よ',ra:'ら',ri:'り',ru:'る',re:'れ',ro:'ろ',wa:'わ',wo:'を',kya:'きゃ',kyu:'きゅ',kyo:'きょ',gya:'ぎゃ',gyu:'ぎゅ',gyo:'ぎょ',sha:'しゃ',shu:'しゅ',sho:'しょ',sya:'しゃ',syu:'しゅ',syo:'しょ',ja:'じゃ',ju:'じゅ',jo:'じょ',zya:'じゃ',zyu:'じゅ',zyo:'じょ',cha:'ちゃ',chu:'ちゅ',cho:'ちょ',tya:'ちゃ',tyu:'ちゅ',tyo:'ちょ',nya:'にゃ',nyu:'にゅ',nyo:'にょ',hya:'ひゃ',hyu:'ひゅ',hyo:'ひょ',bya:'びゃ',byu:'びゅ',byo:'びょ',pya:'ぴゃ',pyu:'ぴゅ',pyo:'ぴょ',mya:'みゃ',myu:'みゅ',myo:'みょ',rya:'りゃ',ryu:'りゅ',ryo:'りょ','-':'ー',xtu:'っ',ltu:'っ'};
// final=true: хвостовая n становится ん (при проверке)
function romajiToKana(input, final) {
  const s = input.toLowerCase(); let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!/[a-z'-]/.test(c)) { out += c; i++; continue; }
    if (c === 'n') {
      const nx = s[i + 1];
      if (nx === 'n') { out += 'ん'; i += /[aiueoy]/.test(s[i + 2] || '') ? 1 : 2; continue; }
      if (nx === "'") { out += 'ん'; i += 2; continue; }
      if (nx && !/[aiueoy]/.test(nx)) { out += 'ん'; i++; continue; }
      if (nx === undefined) { if (final) { out += 'ん'; i++; continue; } out += c; i++; continue; }
    }
    if (c !== 'n' && c === s[i + 1] && /[bcdfghjkmpqrstvwxyz]/.test(c)) { out += 'っ'; i++; continue; }
    let done = false;
    for (const len of [3, 2, 1]) {
      const k = s.slice(i, i + len);
      if (KANA[k]) { out += KANA[k]; i += len; done = true; break; }
    }
    if (!done) { out += c; i++; }
  }
  return out;
}
const toRd = s => String(s).replace(/\{[^}]*\}|\[|\]/g, '').replace(JP_RUN, m => furiTok(m).map(([t, r]) => r || t).join(''));
const normAnswer = s => toRd(romajiToKana(String(s), true).replace(/[\s　。．.、,，？?！!「」…・]/g, '')).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お');
const normDe = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[.,!?;:«»„“"–—-]/g, ' ').replace(/\s+/g, ' ').trim();
// equally correct Japanese: ごろ = ごろに, へ = に before «go / come / return», いえ = うち, «私は» at the start may be left out;
// an extra は after 明日 / 昨日 / 毎日 … is fine too (a missing one is not: in some topics は is the point). Kana here are already normalised (は→わ, へ→え)
const JA_WHEN_WA = /(あした|きのう|きょう|けさ|こんばん|まいにち|まいばん|まいあさ|しゅうまつ|せんしゅう|らいしゅう|らいねん)わ/g;
const jaSame = k => k.replace(/^わたしわ/, '').replace(/ごろに/g, 'ごろ').replace(/(^|[^い])いえ(?=[にでえお])/g, '$1うち').replace(/え(?=いっしょに|い[きくっかけこ]|かえ[りるっらろ]|き[まてた]|く[るれ]|こ[ならよ])/g, 'に');
const writeOk = (typed, q) => { if (S.lang === 'de') { const u = normDe(typed); return !!u && [...q.a, ...(q.r || [])].some(x => normDe(x) === u); } const u = normAnswer(typed); return !!u && [...q.a, ...(q.r || [])].some(x => { const w = normAnswer(x); return w === u || jaSame(w) === jaSame(u) || jaSame(w) === jaSame(u.replace(JA_WHEN_WA, '$1')); }); };
// phone: while typing, the question card is exactly the part of the screen above the keyboard
if (window.visualViewport) { const vvFit = () => { const on = document.activeElement?.id === 'wa'; document.documentElement.style.setProperty('--vvh', (on ? visualViewport.height : innerHeight) + 'px'); if (on && innerWidth <= 860) window.scrollTo(0, 0); };
  visualViewport.addEventListener('resize', vvFit); document.addEventListener('focusin', () => setTimeout(vvFit, 250)); document.addEventListener('focusout', () => setTimeout(vvFit, 120)); }

/* ---------- pages ---------- */
function gNeed(fn){ if (S.lang === 'ja' && !JG) { show('<p class="mute" style="text-align:center;margin-top:30vh">Загружаю грамматику…</p>', '', null, 'g'); loadJg().then(() => JG && route(true)); return false; } if (S.lang === 'de' && !DG) { show('<p class="mute" style="text-align:center;margin-top:30vh">Загружаю грамматику…</p>', '', null, 'g'); loadDg().then(() => DG && route(true)); return false; } return true; }
/* German grammar: «Grammatik aktiv A1–B1», same system as zh/ja (no questions yet: reading a topic counts) */
let DG = null, dgP = null; const DGT = {};
const loadDg = () => dgP ??= fetch('/l/data/de_grammar.json', {cache: 'no-cache'}).then(r => r.json()).then(x => { x.all = x.sections.flatMap((s, i) => s.topics.map(t => Object.assign(t, {sec: s.name, secN: i + 1, title: t.t, q: t.q || [], no: t.n, eye: `${s.name} · глава ${t.n} · ${t.lv}`, src: `${x.book} · «${t.ex}» · стр. ${t.p}–${t.p + 1}`}))); x.all.forEach(t => DGT[t.id] = t); DG = x; }).catch(() => { dgP = null; });
const deDay = (now = Date.now()) => Math.max(1, Math.min(DE_DAYS, dIdx(DE_START, isoD(dayDate(dayNo(now)))) + 1));
const deTgtD = k => DG ? Math.ceil(DG.all.length * Math.min(k, DE_DAYS) / DE_DAYS) : 0;   // topics that should be done by the end of plan day k
function deCur(now = Date.now()){ const L = learnedN('de'), s = deDay(now); for (let k = 1; k <= s; k++) if (deTgtD(k) > L) return k; return s; }   // first unfinished day
const deTopicTarget = (now = Date.now()) => deTgtD(deDay(now));
function gRing(m, big){ const r = 62, C = 2 * Math.PI * r, v = m === null ? 0 : m;
  return `<div class="ring gring ${big ? '' : 'sm'} ${m === null ? '' : memClass(m)}"><svg viewBox="0 0 140 140"><circle class="tr" cx="70" cy="70" r="${r}"/><circle class="pr" cx="70" cy="70" r="${r}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - v)}"/></svg><div class="c"><b class="num">${m === null ? '—' : pct(m)}<i>%</i></b><small>память</small></div></div>`; }
function gPlanHead(){
  const due = duePool(), nw = newPool(), td = dayNo(), d = dayDate(td), log = gMem().log[td] || {n: 0, r: 0}, did = log.n + log.r;
  const head = due.length + nw.length ? [due.length ? `${due.length} ${pl(due.length, 'повторение', 'повторения', 'повторений')}` : '', nw.length ? `${nw.length} ${pl(nw.length, 'новая тема', 'новые темы', 'новых тем')}` : ''].filter(Boolean).join(' и ') : 'Грамматика на сегодня готова';
  const mins = Math.max(1, Math.round(nw.length * 3 + due.length * 1.5));
  const sub = due.length + nw.length ? `≈ ${mins} мин${did ? ` · сделано сегодня ${did}` : ''}` : `${learnedN()} из ${gTopics().length} тем пройдено`;
  return {due, nw, did, head, sub, date: `${WDAY[d.getDay()]}, ${d.getDate()} ${MONF[d.getMonth()]}`};
}
function gToday(){
  if (!gNeed()) return;
  if (S.lang === 'zh') migrateZh();
  const P = gPlanHead(), m = overallMem(), now = Date.now(), cs = Object.values(gMem().cards);
  const later = m === null ? '' : `<dl>${[[1, 'завтра'], [7, 'через неделю'], [30, 'через месяц']].map(([n, l]) => `<div><dt>${l}</dt><dd class="num">${pct(cs.reduce((a, c) => a + memOf(c, now + n * DAYMS), 0) / cs.length)}%</dd></div>`).join('')}</dl>`;
  const cell = id => { const c = gMem().cards[id], t = gTopic(id), r = c ? memOf(c, now) : null, due = c && (c.relearn || c.due <= dayNo());
    const tip = (t.no ?? '') + ' ' + plainJ(t.t) + ' · ' + (c ? `${pct(r)}%, повтор ${dueLabel(c)}` : 'ещё не пройдена');
    return `<a class="gc ${c ? memClass(r) : ''} ${due ? 'due' : ''}" href="#t-${id}" aria-label="${esc(tip)}"></a>`; };
  const book = b => { const ids = b.rows.flatMap(r => r.ids), n = ids.filter(id => gMem().cards[id]).length, bm = rowMem(ids);
    return `<section class="card gbook"><h2>${esc(b.name)}<small class="num">${n}/${ids.length} тем${bm === null ? '' : ' · память ' + pct(bm) + '%'}</small></h2><div class="gbar"><i style="width:${n / ids.length * 100}%"></i></div>
      ${b.rows.map(r => { const rm = rowMem(r.ids); return `<div class="grow"><span class="n num">${r.n}</span><span class="nm" title="${esc(r.name)}">${esc(r.name)}</span><span class="gcs">${r.ids.map(cell).join('')}</span><span class="p num">${rm === null ? '' : pct(rm) + '%'}</span></div>`; }).join('')}</section>`; };
  const extra = S.lang === 'ja' ? '<a class="btn" href="#jsheet">Шпаргалка</a><a class="btn" href="#jmap">Карта форм</a>' : S.lang === 'de' ? '' : '<a class="btn" href="#pinyin">Правила пиньиня</a>';
  show(`<div class="gk"><div class="gtop" ${m === null ? 'style="grid-template-columns:1fr"' : ''}>
      <section class="card gplan"><h1>${P.head}</h1><p class="mute">${P.sub}</p>
        <div class="acts">${P.due.length + P.nw.length ? `<a class="btn main" href="#s">${P.did ? 'Продолжить' : 'Начать'}</a>` : ''}${extra}</div></section>
      ${m === null ? '' : `<section class="card gmem">${gRing(m, true)}${later}</section>`}</div>
    <div class="gbooks" ${gBooks().length === 1 ? 'style="grid-template-columns:1fr"' : ''}>${gBooks().map(book).join('')}</div>${gList()}
</div>`, '', null, 'g');
}
const GOPEN = new Set();
function gList(){
  const m = gMem(), now = Date.now(), B = gBooks(), all = B.flatMap(b => b.rows.flatMap(r => r.ids)), n = all.filter(id => m.cards[id]).length, om = rowMem(all);
  const cv = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  const sq = id => { const c = m.cards[id], due = c && (c.relearn || c.due <= dayNo()); return `<span class="gc ${c ? memClass(memOf(c, now)) : ''} ${due ? 'due' : ''}"></span>`; };
  const ti = id => { const c = m.cards[id], t = gTopic(id); return `<a class="gti" href="#t-${id}">${sq(id)}<span class="tt">${tTitle(t)}</span><span class="st">${c ? pct(memOf(c, now)) + '% · ' + dueLabel(c) : ''}</span></a>`; };
  const row = (r, key) => { const rm = rowMem(r.ids), op = GOPEN.has(key);
    return `<div class="gr ${op ? 'open' : ''}" data-k="${key}"><button class="grb" aria-expanded="${op}"><span class="n num">${r.n}</span><span class="nm">${esc(r.name)}</span><span class="sq">${r.ids.map(sq).join('')}</span><span class="p num">${rm === null ? '' : pct(rm) + '%'}</span>${cv}</button>
      <div class="gt"><div>${r.ids.map(ti).join('')}</div></div></div>`; };
  return `<section class="card gl"><div class="glh"><h2>Грамматика</h2><small class="num">${n}/${all.length} тем${om === null ? '' : ' · память ' + pct(om) + '%'}</small></div><div class="gbar"><i style="width:${n / all.length * 100}%"></i></div>
    ${B.map(b => (B.length > 1 ? `<div class="gsec">${esc(b.name)}</div>` : '') + b.rows.map(r => row(r, S.lang + r.n)).join('')).join('')}</section>`;
}
document.addEventListener('click', e => { const b = e.target.closest('.grb'); if (!b) return; const r = b.parentElement, k = r.dataset.k, op = !r.classList.contains('open');
  r.classList.toggle('open', op); b.setAttribute('aria-expanded', op); op ? GOPEN.add(k) : GOPEN.delete(k); });
{ const gf = $('#gfly'); let gfT = null, gfId = null;
  const hide = now => { clearTimeout(gfT); const go = () => { gf.classList.remove('on'); gfId = null; }; now ? go() : (gfT = setTimeout(go, 160)); };
  const card = id => { const t = gTopic(id), c = gMem().cards[id], r = c ? memOf(c) : null;
    let head, sub, rule, ex = '';
    head = rich(t.t); sub = esc(t.eye || ''); rule = rich(t.g || '') + (t.r ? `<span class="gr2">${rich(t.r)}</span>` : '');
    { const row = [].concat(t.v || [])[0]?.r?.[0]; if (row) ex = `<div class="gx"><b>${cellH(row[0])}</b>${row.length > 1 ? `<span>${rich(row[row.length - 1])}</span>` : ''}</div>`; }
    const st = c ? [[`<b class="num ${memClass(r)}">${pct(r)}%</b>`, 'память'], [`<b>${dueLabel(c)}</b>`, 'повтор'], [`<b class="num">${c.reps}</b>`, 'оценок']]
      : [['<b>—</b>', 'память'], ['<b>новая</b>', 'статус'], [`<b class="num">${t.q.length}</b>`, 'вопросов']];
    return `<div class="fh"><span class="gc ${c ? memClass(r) : ''}"></span><div><b>${head}</b><span>${sub}</span></div></div>
      <div class="gfb">${rule ? `<div class="gr1">${rule}</div>` : ''}${ex}</div><div class="gfs">${st.map(([v, l]) => `<div>${v}<span>${l}</span></div>`).join('')}</div>`; };
  document.addEventListener('mouseover', e => {
    if (!matchMedia('(hover:hover)').matches || innerWidth <= 860) return;
    const a = e.target.closest?.('.gbook a.gc'); if (!a) { if (gfId && !e.target.closest?.('.gcs')) hide(); return; }
    const id = a.getAttribute('href').slice(3); clearTimeout(gfT); if (id === gfId) return; gfId = id;
    try { gf.innerHTML = card(id); } catch (er) { return; }
    const rc = a.getBoundingClientRect(), w = 310, h = gf.offsetHeight || 220, up = rc.top - h - 12 > 52;
    if (!gf.classList.contains('on')) gf.style.transition = 'opacity .18s ease,transform .18s ease';   // first show: no slide from the old place
    gf.style.left = Math.max(12, Math.min(innerWidth - w - 12, rc.left + rc.width / 2 - w / 2)) + 'px'; gf.style.top = (up ? rc.top - h - 12 : rc.bottom + 12) + 'px';
    requestAnimationFrame(() => gf.style.transition = '');
    gf.classList.add('on');
  });
  document.addEventListener('mouseout', e => { if (gfId && e.target.closest?.('.gbook a.gc') && !e.relatedTarget?.closest?.('.gbook a.gc')) hide(); });   // off the squares: gone at once (a short grace only for the gap between two squares)
  addEventListener('hashchange', () => hide(true)); document.addEventListener('scroll', () => gfId && hide(true), {passive: true, capture: true}); }
/* the topic itself */
// an ending or prefix alone (-e, -(e)n, ¨-er, un-, ab-…) or a vowel change (a → ä) has no recording: said alone «-e» is the
// letter name and «-er» the word «er» (16 Dec). Same test as tools/de_speak.py de_cell_silent.
const deSilent = c => { c = c.replace(/[\[\]¨…]/g, '').trim(); if (/^[a-zäöü]{1,2}\s*→\s*[a-zäöü]{1,2}$/.test(c)) return true;
  const p = c.split(/[,\/;]/).map(x => x.trim()).filter(Boolean); return p.length > 0 && p.every(x => x.startsWith('-') || x.endsWith('-')); };
const cellH = c => S.lang === 'de' && /[A-Za-zÄÖÜäöüß]/.test(c) && !/[А-Яа-яЁё]/.test(c) && !deSilent(c) ? `<span class="say">${rich(c)}</span>` : rich(c);   // German cells can be listened to
const jgTable = tb => `${tb.cap ? `<div class="jcap">${rich(tb.cap)}</div>` : ''}<div class="jtw"><table>${tb.h.some(Boolean) ? `<thead><tr>${tb.h.map(h => `<th>${rich(h)}</th>`).join('')}</tr></thead>` : ''}<tbody>${tb.r.map(r => `<tr>${r.map(c => `<td>${cellH(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const jChip = id => JT[id] ? `<a class="jt" href="#t-${id}"><span>${rich(JT[id].t)}</span><em>${id}</em></a>` : '';
function topicBody(id, side = true){
  const t = gTopic(id), k = gKinds()[t.k], sec = (lab, html) => `<section class="jsec"><span class="eye">${lab}</span>${html}</section>`;
  const chip = x => { const o = gTopic(x); return o ? `<a class="jt" href="#t-${x}"><span>${rich(o.t)}</span><em>${o.no ?? x}</em></a>` : ''; };
  return `<div class="ph"><span class="eye">${esc(t.eye || '')}${k ? ' · ' + esc(k.name) : ''}</span><h1>${rich(t.t)}</h1>${t.g && plainJ(t.g).replace(/\s/g, '') !== plainJ(t.t).replace(/\s/g, '') ? `<div class="g">${rich(t.g)}</div>` : ''}</div>
  <div class="body jgr ${S.lang === 'de' ? 'dgr' : ''}">
    ${t.r ? `<div class="jrule"><span class="eye">Правило</span>${rich(t.r)}</div>` : ''}
    ${t.o ? sec('Откуда', `<p>${rich(t.o)}</p>`) : ''}
    ${t.v ? sec('Все варианты', [].concat(t.v).map(jgTable).join('')) : ''}
    ${t.e ? sec('Исключения', `<ul>${t.e.map(x => `<li>${rich(x)}</li>`).join('')}</ul>`) : ''}
    ${t.c ? sec('Сравнение', jgTable(t.c)) : ''}
    ${side ? topicSide(id) : ''}
    ${t.src ? `<p class="jsrc">${rich(t.src)}</p>` : ''}</div>`;
}
function topicSide(id){
  const t = gTopic(id), k = gKinds()[t.k], chip = x => { const o = gTopic(x); return o ? `<a class="jt" href="#t-${x}"><span>${rich(o.t)}</span><em>${o.no ?? x}</em></a>` : ''; };
  return `${t.from?.length ? `<div class="jlinks"><span>Опирается на</span>${t.from.map(chip).join('')}</div>` : ''}
    ${t.to?.length ? `<div class="jlinks"><span>Ведёт к</span>${t.to.map(chip).join('')}</div>` : ''}
    ${k ? `<div class="jhow"><span class="eye">как учить</span><p>${rich(k.how)}</p></div>` : ''}`;
}
/* computer: the topic in three columns (chosen 2 Dec, variant B) — the topics of its group | the topic | memory and the button.
   One scroll for the page; both side columns stay in place. Phones and narrow windows keep the single panel. */
const DESK = () => matchMedia('(min-width:1100px) and (hover:hover) and (pointer:fine)').matches;
function panelPage(html, after){ show(`<div class="gkw"><section class="card panel gpanel" id="P"><div class="pv">${html}</div></section></div>`, '', () => { const P = $('#P'); bindPlay(P); bindSay(P); fitPanel(P); after?.(P.firstElementChild); }, 'g'); }
function gTopicPage(id){
  if (!gNeed()) return;
  const all = gTopics(), i = all.findIndex(t => t.id === id); if (i < 0) { location.hash = 'lessons'; return; }
  const prev = all[i - 1], next = all[i + 1], c = gMem().cards[id], m = gMem().cards, now = Date.now();
  const n = gTopic(id).q.length, btn = n ? `<button class="btn main" id="gtest">К вопросам · ${Math.min(c ? REV_N : NEW_N, n)}</button>` : `<button class="btn main" id="gtest">${c ? 'Повторил' : 'Прочитал'}</button>`;
  const bind = V => {
    // straight to the questions: the topic is already on the screen, no second reading page
    const go = () => { SS = newSession([{id, mode: c ? (c.relearn ? 'relearn' : 'review') : 'new'}], true); SS.phase = 'quiz'; location.hash = 's'; if (location.hash === '#s') route(); };
    $('#gtest', V).onclick = go;
    keys(e => { if (e.target.closest?.('input,textarea')) return; const to = x => x && (location.hash = 't-' + x.id);
      if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'ArrowRight') to(next); else if (e.key === 'ArrowLeft') to(prev); else if (e.key === 'Escape') location.hash = 'lessons'; });
  };
  const arrows = `<span class="pa"><a href="${prev ? '#t-' + prev.id : '#'}" ${prev ? '' : 'aria-disabled="true"'} aria-label="Предыдущая тема">←</a><span>${S.lang === 'ja' ? id : i + 1}</span><a href="${next ? '#t-' + next.id : '#'}" ${next ? '' : 'aria-disabled="true"'} aria-label="Следующая тема">→</a></span>`;
  if (DESK()) {
    const rows = gBooks().flatMap(b => b.rows), row = rows.find(x => x.ids.includes(id)) || {name: '', ids: [id]};
    const item = x => { const o = gTopic(x), cc = m[x], due = cc && (cc.relearn || cc.due <= dayNo()); return o ? `<a class="tl3 ${x === id ? 'on' : ''}" href="#t-${x}"><span class="gc ${cc ? memClass(memOf(cc, now)) : ''} ${due ? 'due' : ''}"></span><span>${rich(o.t)}</span></a>` : ''; };
    const big = c ? `<div class="tmem"><b class="num">${pct(memOf(c, now))}%</b><span>память</span></div>
      <dl class="tdl"><dt>повтор</dt><dd>${dueLabel(c)}</dd><dt>прочность</dt><dd>${c.S < 10 ? c.S.toFixed(1) : Math.round(c.S)} дн.</dd><dt>оценок / забыл</dt><dd>${c.reps} / ${c.lapses}</dd></dl>`
      : `<div class="tmem"><b class="num tnew">Новая</b><span>ещё не пройдена · ${n ? Math.min(NEW_N, n) + ' ' + pl(Math.min(NEW_N, n), 'вопрос', 'вопроса', 'вопросов') : 'без вопросов'}</span></div>`;
    show(`<div class="tp3">
      <aside class="card tp-l"><a class="tback" href="#lessons">← Сегодня</a><span class="eye">${esc(row.name)}</span>
        <div class="tlist">${row.ids.map(item).join('')}</div>
        <span class="eye" style="margin-top:14px">все группы</span>
        <div class="tlist tg3">${rows.filter(x => x !== row).map(x => `<a class="tl3" href="#t-${x.ids.find(y => !m[y]) || x.ids[0]}"><span>${esc(x.name)}</span><em>${x.ids.filter(y => m[y]).length}/${x.ids.length}</em></a>`).join('')}</div></aside>
      <section class="card tp-c">${topicBody(id, false)}</section>
      <aside class="card tp-r"><div class="tnav">${arrows}</div>${big}${btn}<div class="tsd">${topicSide(id)}</div></aside>
    </div>`, '', () => { const P = $('.tp3'); bindPlay(P); bindSay(P); bind(P); }, 'g');
    return;
  }
  const met = c ? `<div class="gmet">${[[pct(memOf(c)) + '%', 'память'], [(c.S < 10 ? c.S.toFixed(1) : Math.round(c.S)) + ' дн.', 'прочность'], [dueLabel(c), 'повтор'], [c.reps + ' / ' + c.lapses, 'оценок / забыл']].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join('')}</div>` : '';
  panelPage(`<div class="pbar"><a href="#lessons">← Сегодня</a>${arrows}</div>
    ${topicBody(id)}<div class="body" style="padding-top:0">${met}<div class="gacts">${btn}</div></div>`, bind);
}
/* ---------- session ---------- */
const NEW_N = 8, REV_N = 4;
let SS = null;
const newSession = (queue, single) => ({lang: S.lang, queue, i: 0, done: 0, missed: 0, began: Date.now(), phase: null, single: !!single});
function buildQueue(){ const m = gMem().cards, d = duePool(); return [...d.filter(t => !m[t.id].relearn).map(t => ({id: t.id, mode: 'review'})), ...newPool().map(t => ({id: t.id, mode: 'new'})), ...d.filter(t => m[t.id].relearn).map(t => ({id: t.id, mode: 'relearn'}))]; }   // a failed topic comes back at the end
function gSession(){
  if (!gNeed()) return;
  if (!SS || SS.lang !== S.lang) { const q = buildQueue(); if (!q.length) { location.hash = 'lessons'; return; } SS = newSession(q); }
  if (SS.i >= SS.queue.length) return gNext();
  const it = SS.queue[SS.i], t = gTopic(it.id), card = gMem().cards[it.id];
  if (it.mode === 'new' && !card && SS.phase !== 'quiz') {
    SS.phase = 'read';
    return panelPage(`<div class="pbar"><span class="mute">Тема ${SS.i + 1} из ${SS.queue.length} · новая</span><a href="#lessons">Выйти</a></div>${topicBody(it.id)}
      <div class="gfoot"><span></span><button class="btn main" id="gq">${t.q.length ? 'К вопросам' : 'Прочитал'} · Enter</button></div>`, V => {
      const go = () => { SS.phase = 'quiz'; route(); };
      $('#gq', V).onclick = go; keys(e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    });
  }
  // the questions: all of a new topic (up to NEW_N), part of them in a review
  const n = it.mode === 'new' ? NEW_N : REV_N, qs = shuffle(t.q).slice(0, n);
  if (!qs.length) { rateTopic(it, 3, 1); toast(`${plainJ(t.t)} · пройдена`); return gNext(); }
  panelPage('', () => quiz(qs.map((q, k) => ({q, key: it.id + ':' + k})), {title: `${plainJ(t.t)} · тема ${SS.i + 1} из ${SS.queue.length}`, back: '#s', end: ok => {
    const sc = ok / qs.length, fresh = !gMem().cards[it.id], g = sc < 0.6 ? 1 : sc < 0.8 ? 2 : sc < 1 ? 3 : fresh ? 3 : 4;
    const c = rateTopic(it, g, sc);
    // no result page: the score shows for a moment and the next topic opens (or the home page when the day's grammar is done)
    toast(`<b class="${g >= 3 ? 'tok' : 'tbad'}">${ok}/${qs.length} · ${['', 'не закрепилось', 'слабо', 'хорошо', 'отлично'][g]}</b> ${esc(plainJ(t.t))} · ${g === 1 ? 'вернётся в конце' : 'повтор ' + dueLabel(c)}`, true);
    return gNext; }}));
}
/* after a topic: the next one of today's queue, or home */
function gNext(){
  if (SS && !SS.single && SS.i < SS.queue.length) return route();
  const left = buildQueue(); SS = null;
  if (left.length) { SS = newSession(left); if (location.hash === '#s') route(); else location.hash = 's'; return; }
  toast('Грамматика на сегодня готова', true); location.hash = 'home';
}
let toastT = null;
function toast(html, ok){ const el = $('#toast'); el.innerHTML = html; el.classList.toggle('good', !!ok); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
function rateTopic(it, g, sc){
  const m = gMem(), now = Date.now(), was = m.cards[it.id], c = fsrs(was || null, g, Math.max(vNow(), was?.last || 0)); c.first = was?.first ?? (was ? was.last : now); if (!was) c.born = dayNo(now); m.cards[it.id] = c;   // scheduled from the owed day's date; «born» stays the real day (a late day is still late)
  const td = dayNo(now), lg = m.log[td] ??= {n: 0, r: 0}; it.mode === 'new' ? lg.n++ : lg.r++;
  SS.done++; if (g <= 2) SS.missed++; if (g === 1) SS.queue.push({id: it.id, mode: 'relearn'});
  SS.i++; SS.phase = null; add('gram', 0); track(); persist(); return c;
}
/* ---------- Japanese cheat sheet and form map ---------- */
let jsHide = false, jsOpen = new Set(), JMV = 0;
function jgSheet(){
  if (S.lang !== 'ja') { location.hash = 'lessons'; return; } if (!gNeed()) return;
  const total = JG.sheet.reduce((a, g) => a + g.items.length, 0);
  show(`<div class="gk"><div class="gtop1"><a class="btn" href="#lessons">← Сегодня</a><div><span class="eye">шпаргалка</span><h1>Вся грамматика на одном экране</h1></div><span class="sp"></span><button class="btn" id="jsh"></button><button class="btn" id="jss">Показать всё</button></div>
    <div class="jsheet jgr">${JG.sheet.map((g, gi) => `<section class="card"><h2>${esc(g.h)}${g.ex ? ` <span class="ja" lang="ja">${furiH(g.ex)}</span>` : ''}</h2>
      ${g.items.map(([jp, ru, id], ii) => `<div class="r"><a href="#t-${id}">${rich(jp)}</a><button data-k="${gi}:${ii}"></button></div>`).join('')}</section>`).join('')}</div>
    <div class="jlinks jgr" style="margin-top:18px"><span>Коротко не объяснить, читай целиком</span>${JG.sheetLong.map(([n, id]) => `<a class="jt" href="#t-${id}"><span>${rich(n)}</span><em>${id}</em></a>`).join('')}</div></div>`, '', () => {
    const X = $('.gk'); bindSay(X);
    const paint = () => { $('#jsh').textContent = jsHide ? `Открыто ${jsOpen.size} из ${total}` : 'Скрыть значения'; $('#jsh').classList.toggle('main', jsHide); $('#jss').hidden = !jsHide;
      $$('.r button', X).forEach(b => { const [g, ii] = b.dataset.k.split(':'), on = !jsHide || jsOpen.has(b.dataset.k); b.className = on ? '' : 'closed'; b.innerHTML = on ? rich(JG.sheet[g].items[ii][1]) : '?'; }); };
    $('#jsh').onclick = () => { jsHide = !jsHide; jsOpen.clear(); paint(); }; $('#jss').onclick = () => { jsHide = false; jsOpen.clear(); paint(); };
    $$('.r button', X).forEach(b => b.onclick = () => { if (!jsHide) return; jsOpen.has(b.dataset.k) ? jsOpen.delete(b.dataset.k) : jsOpen.add(b.dataset.k); paint(); });
    paint(); }, 'g');
}
function jgMap(){
  if (S.lang !== 'ja') { location.hash = 'lessons'; return; } if (!gNeed()) return;
  const M = JG.map;
  const base = r => `<section class="card base"><div class="bh"><b class="ja" lang="ja">${furiH(r.title)}</b><span><strong>${esc(r.name)}</strong> — ${rich(r.sub)}</span></div>
    ${M.why[r.name] ? `<p class="why">${rich(M.why[r.name])}</p>` : ''}<div class="forms">${r.items.map(([jp, ru, id]) => `<a href="#t-${id}"><span class="ja" lang="ja">${furiH(jp)}</span><small>${rich(ru)}</small></a>`).join('')}</div></section>`;
  show(`<div class="gk"><div class="gtop1"><a class="btn" href="#lessons">← Сегодня</a><div><span class="eye">карта форм</span><h1>Одна форма — всё, что к ней цепляется</h1></div></div>
    <div class="seg" id="jmv" style="flex-wrap:wrap;margin-bottom:16px;width:max-content;max-width:100%">${M.verbs.map((x, i) => `<button data-v="${i}" class="ja" lang="ja" style="flex:none;padding:0 14px;font-size:13px">${esc(x.label)}</button>`).join('')}</div>
    <div class="jmap jgr" id="jmb"></div></div>`, '', () => {
    const X = $('.gk'); bindSay(X);
    const draw = () => { $('#jmb').innerHTML = M.verbs[JMV].rows.map(base).join('') + M.other.map(g => `<h2 class="gt">${esc(g.name)}</h2>${g.rows.map(base).join('')}`).join('');
      $$('#jmv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === JMV)); };
    $$('#jmv button').forEach(b => b.onclick = () => { JMV = +b.dataset.v; draw(); }); draw(); }, 'g');
}
function pinyin(){
  if (S.lang !== 'zh') { location.hash = 'lessons'; return; }
  panelPage(`<div class="pbar"><a href="#lessons">← Сегодня</a></div><div class="ph"><span class="eye">справочник</span><h1>${esc(PIN.title)}</h1></div><div class="body">
    ${PIN.sections.map(s => `<div><h2 style="font-size:15px;margin-bottom:8px">${esc(s.title)}</h2>${s.text ? `<div class="m" style="color:var(--ink)">${s.text}</div>` : ''}
      ${s.table ? `<div style="overflow-x:auto;margin-top:8px"><table style="border-collapse:collapse;width:100%;font-size:12.5px"><tr>${s.table.head.map(x => `<th class="eye" style="text-align:left;padding:5px 10px 5px 0;border-bottom:1px solid var(--line)">${esc(x)}</th>`).join('')}</tr>${s.table.rows.map(r => `<tr>${r.map(c => `<td style="padding:5px 10px 5px 0;border-bottom:1px solid var(--line);vertical-align:top">${zh(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}
      ${(s.ex || []).map(e => `<div class="ex"><button class="play" data-t="${esc(e[0])}" aria-label="Послушать">${I.play}</button><span class="zh">${esc(e[0])}</span><small>${esc(e[1])}<i>${esc(e[2])}</i></small></div>`).join('')}</div>`).join('')}</div>`);
}
/* the centre panel height follows its content, animated */
let panelRO = null;
function fitPanel(P){
  const pv = P.firstElementChild; if (!pv) return; panelRO?.disconnect();
  // while the height animates to new content (an answer's feedback line), no scrollbar flashes: it shows only when the content is taller than the screen
  const set = () => { if (!pv.isConnected) return; const max = P.parentElement.clientHeight, need = pv.offsetHeight + 2; P.style.height = Math.min(need, max) + 'px'; P.style.overflowY = innerWidth > 860 && need <= max ? 'hidden' : ''; };
  set(); panelRO = new ResizeObserver(set); panelRO.observe(pv);
}

/* ---------- Anki link (AnkiConnect, add-on 2055492159, on this computer) ----------
   With Anki open, the site reads: cards due and answered today per deck, today's Anki time, the state of every word
   (known = card in review). «Anki · повторения» and «Anki · N новых слов» tick themselves; word lists and the
   Japanese/Chinese word rings take the state from Anki. Without Anki the site works as before (manual ticks). */
// 8765 is AnkiConnect's default; on this computer it is taken, so AnkiConnect is set to 8766 (webBindPort)
const AK_PORTS = [8766, 8765], AK_DECK = {zh: 'Mandarin', ja: 'Japanese', de: 'German'};
let AK = null, akBusy = false, akErr = '', AK_URL = null;
try { const t = JSON.parse(localStorage.getItem('lcm-anki') || 'null'); if (t?.langs) AK = t; } catch (e) {}   // the last Anki data of any day (word marks); today's numbers check akOn()
let akQ = Promise.resolve();
function akCall(action, params = {}, ms = 8000){ const run = akQ.then(() => akCall1(action, params, ms)); akQ = run.catch(() => {}); return run; }
/* in parts: one answer about everything is up to 40 MB, and reading it stopped the page for 0.1-0.2 s */
async function akRevs(cards, t0){ const o = []; for (let i = 0; i < cards.length; i += 120) for (const c of Object.values(await akCall('getReviewsOfCards', {cards: cards.slice(i, i + 120)}))) for (const r of c) if (r.id >= t0) o.push(r); return o; }
async function akNotes(ids){ const o = []; for (let i = 0; i < ids.length; i += 300) for (const n of await akCall('notesInfo', {notes: ids.slice(i, i + 300)})) o.push(n); return o; }
async function akCall1(action, params, ms){
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(AK_URL, {method: 'POST', body: JSON.stringify({action, version: 6, params}), signal: c.signal}); const j = await r.json(); if (j.error) throw new Error(j.error); return j.result; }
  finally { clearTimeout(t); }
}
const akClean = s => String(s || '').replace(/\[sound:[^\]]*\]/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const akFields = n => Object.entries(n.fields).sort((a, b) => a[1].order - b[1].order).map(([k, v]) => [k, akClean(v.value)]);
async function akSync(){
  if (akBusy) return; akBusy = true;
  try {
    if (!AK_URL) { for (const p of AK_PORTS) { AK_URL = 'http://127.0.0.1:' + p; try { if (await akCall('version', {}, 2000) >= 6) break; } catch (e) {} AK_URL = null; } if (!AK_URL) throw new Error('нет связи'); }
    const td = new Date(); td.setHours(ROLL, 0, 0, 0); if (Date.now() < td.getTime()) td.setDate(td.getDate() - 1);
    const out = {day: today(), at: Date.now(), langs: {}}, names = await akCall('deckNames'), bd = {};
    for (const [lang, deck] of Object.entries(AK_DECK)) {
      if (!names.some(n => n === deck || n.startsWith(deck + '::'))) continue;
      const q = `"deck:${deck}"`;
      // one request at a time: AnkiConnect serves a single connection and refuses the rest
      // Anki time by language and day since the plan began (Anki's own log, the day ends at 04:00 like here)
      const span = Math.min(365, dIdx(PLAN_START, today()) + 1), t0 = Date.parse(PLAN_START + 'T04:00:00');
      const due = await akCall('findCards', {query: q + ' is:due'}), rated = await akCall('findCards', {query: q + ' rated:1'}), ratedAll = await akCall('findCards', {query: q + ' rated:' + span}),
        all = ratedAll.length ? await akRevs(ratedAll, t0) : [], revs = all.filter(r => r.id >= td.getTime()), nids = await akCall('findNotes', {query: q}),
        revN = await akCall('findNotes', {query: q + ' is:review'}), lrnN = await akCall('findNotes', {query: q + ' is:learn'}), matN = await akCall('findNotes', {query: q + ' prop:ivl>=21'});   // learned = interval of 21+ days (5 Dec): one pass out of the learning steps is not «learned»
      const rd = {}; all.forEach(r => { const k = isoD(dayDate(dayNo(r.id))), x = rd[k] ??= [0, 0, 0, 0]; x[0]++; if (r.ease === 1) x[1]++; if (r.type === 1) { x[2]++; if (r.ease > 1) x[3]++; } });   // per day: answers, «again», reviews, reviews right
      const bl = bd[lang] = {}; all.forEach(r => { const k = isoD(dayDate(dayNo(r.id))); bl[k] = (bl[k] || 0) + (r.time || 0) / 1000; });
      const L = out.langs[lang] = {due: due.length, rated: rated.length, secs: Math.round(revs.reduce((a, r) => a + (r.time || 0), 0) / 1000)};
      if (lang === 'zh') {   // every day deck up to today's plan day: are its new cards done?
        const want = {}; for (let d = 1; d <= schedDay(); d++) { const dn = names.find(n => new RegExp(`^${deck}::Day ${String(d).padStart(2, '0')}( |$)`).test(n)); if (dn) want[dn] = d; }
        L.days = {}; if (Object.keys(want).length) Object.values(await akCall('getDeckStats', {decks: Object.keys(want)})).forEach(st => { const d = +(/Day ([0-9]+)/.exec(st.name) || [])[1]; if (d) L.days[d] = {nw: st.new_count + st.learn_count, nn: st.new_count, tot: st.total_in_deck}; });
        L.intro = (await akCall('findCards', {query: q + ' introduced:1'})).length;   // Anki gives the short name «Day 01 · …»
      }
      if (lang === 'ja') {   // words (not kanji): still new, and introduced today
        L.wNew = (await akCall('findCards', {query: q + ' -note:Kanji is:new'})).length; L.wIntro = (await akCall('findCards', {query: q + ' -note:Kanji introduced:1'})).length;
        L.kNew = (await akCall('findCards', {query: q + ' note:Kanji is:new'})).length; L.kIntro = (await akCall('findCards', {query: q + ' note:Kanji introduced:1'})).length;
        L.since = (await akCall('findCards', {query: q + ' introduced:' + span})).length; L.newAll = L.wNew + L.kNew;
      }
      if (lang === 'de') { L.wNew = (await akCall('findCards', {query: q + ' is:new'})).length; L.wIntro = (await akCall('findCards', {query: q + ' introduced:1'})).length; L.since = (await akCall('findCards', {query: q + ' introduced:' + span})).length; L.newAll = L.wNew; }
      // word states by note: zh = Hanzi field; ja words = Kanji or reading, ja kanji = third field of «Kanji» notes
      const rv = new Set(revN), lr = new Set(lrnN), info = await akNotes(nids), st = {}, kst = {};
      for (const n of info) { if (!n || !n.fields) continue; const f = akFields(n), s = rv.has(n.noteId) ? 'known' : lr.has(n.noteId) ? 'learning' : 'new', get = k => (f.find(x => x[0] === k) || [])[1];
        if (lang === 'zh') { const h = get('Hanzi'); if (h) st[h] = s; }
        else if (n.modelName === 'Kanji') { const k = f[2]?.[1]; if (k) kst[k] = s; }
        else { const k = get('Kanji') || get('Back'); if (k) st[k] = s; } }
      L.st = st; L.mat = matN.length; if (lang === 'ja') L.kst = kst;   // marks: «знаю» = on review in Anki (6 Dec: 21+ days marked only 5 words); 21+ days only counted
      L.rd = rd; L.started = new Set([...revN, ...lrnN]).size; L.revd = revN.length;
      try { L.hard = await akHard(q, lang); } catch (e) {}
    }
    try { out.plan = await akPlan(out); } catch (e) { out.plan = {err: e.message}; }
    out.bd = Object.fromEntries(Object.entries(bd).map(([l, o]) => [l, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]))]));
    AK = out; akErr = ''; hardSave(out);
    try { localStorage.setItem('lcm-anki', JSON.stringify(AK)); } catch (e) {}
    akCloudPut();
    // Anki time goes into today's hours (the larger of the timer and Anki's own count)
    akTime(out.bd); akWords(out);
    akApply(); track(); persist();
    bgRedraw();
  } catch (e) { AK_URL = null; akErr = e.name === 'AbortError' || /fetch|network|Failed/i.test(e.message) ? 'нет связи' : e.message; akCloudGet(); }
  finally { akBusy = false; akUI(); }
}
/* Anki plan: on every sync each language's «new cards per day» is set to what the plan asks for today, debt included.
   Only the site's own presets are touched (never Default): zh «LCM · План дня» on Mandarin (you study from the top deck),
   de «DE · План дня» on German, ja «JA · План дня» on Japanese with «JA · Слова» / «JA · Kanji» splitting words and kanji. */
const DE_START = '2026-11-23', DE_END = '2027-01-01', DE_DAYS = dIdx(DE_START, DE_END) + 1;   // German: day 1 = 23 November … day 40 = 1 January, like the other two
const deDaysLeft = () => Math.max(1, dIdx(today(), DE_END) + 1);   // today included, as in Japanese
const akTargets = A => {
  const t = {}, zh = A.langs.zh, de = A.langs.de, ja = A.langs.ja;
  if (zh?.days) { zhSyncDays(A); const cd = planCur('zh'); t.zh = Object.entries(zh.days).filter(([d]) => +d <= cd).reduce((a, [, x]) => a + (x.nn || 0), 0) + (zh.intro || 0); }   // new words of every day deck up to today's date + today's (words go by the calendar, not by the grammar)
  if (de?.wNew != null) t.de = Math.ceil((de.wNew + de.wIntro) / deDaysLeft());
  if (ja?.wNew != null) { const dl = Math.max(1, dIdx(today(), JA_END) + 1); t.jaW = Math.ceil((ja.wNew + ja.wIntro) / dl); t.jaK = Math.ceil((ja.kNew + ja.kIntro) / dl); }
  return t;
};
// AnkiConnect's newer API (/api/v1, JSON-RPC) can list presets by name; the old one cannot
async function akPresetId(name){ try { const r = await fetch(AK_URL + '/api/v1', {method: 'POST', body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'deckPresets.list', params: {}})}); const j = await r.json(); return +((j.result || []).find(p => p.name === name)?.id || 0); } catch (e) { return 0; } }
async function akPreset(decks, name, perDay, own){
  let conf = null, changed = false;
  for (const d of decks) {
    let c; try { c = await akCall('getDeckConfig', {deck: d}); } catch (e) { continue; } if (!c || !c.id) continue;
    if (!conf) {
      if (c.name === name) conf = c;
      else if (own) { conf = c; conf.name = name; changed = true; }   // the site's own preset: rename in place
      else {   // a new preset for this deck; the new AnkiConnect refuses to clone onto a name that exists, so an existing one is found by name
        const id = (await akCall('cloneDeckConfigId', {name, cloneFrom: c.id}).catch(() => 0)) || await akPresetId(name); if (!id) continue;
        await akCall('setDeckConfigId', {decks: [d], configId: id}); conf = await akCall('getDeckConfig', {deck: d}); }
    } else if (c.id !== conf.id) await akCall('setDeckConfigId', {decks: [d], configId: conf.id});
  }
  if (!conf || conf.id === 1 || conf.name === 'Default') return null;   // never touch the shared Default preset
  if (conf.new.perDay !== perDay) { conf.new.perDay = perDay; changed = true; }
  if (changed) await akCall('saveDeckConfig', {config: conf});
  return perDay;
}
async function akPlan(A){
  const t = akTargets(A), done = {};
  if (t.zh != null) done.zh = await akPreset(['Mandarin'], 'LCM · План дня', t.zh, true);
  if (t.de != null) done.de = await akPreset(['German'], 'DE · План дня', t.de);
  if (t.jaW != null) { done.jaW = await akPreset(['Japanese::Japanese: A'], 'JA · Слова', t.jaW); done.jaK = await akPreset(['Japanese::Japanese: Kanji A'], 'JA · Kanji', t.jaK, true);
    done.ja = await akPreset(['Japanese'], 'JA · План дня', t.jaW + t.jaK); }
  return done;
}
const akOn = () => !!AK && AK.day === today();
/* Anki on the phone: the computer with Anki puts its snapshot in the cloud after every sync; a device without Anki reads it back.
   The secret code lives in localStorage «lcm-sync»; the phone gets it once through the link #sync=… shown in the computer's Anki settings. */
const AK_CLOUD = 'https://esaapwjyheyfmxcsndjf.supabase.co/rest/v1/rpc/', AK_KEY = 'sb_publishable_ufy0tVtVNtXVPH_Zp7cqkg_GnjmKLQl';
let akCode = localStorage.getItem('lcm-sync') || '';
{ const m = /^#sync=([A-Za-z0-9]{12,64})$/.exec(location.hash); if (m) { akCode = m[1]; try { localStorage.setItem('lcm-sync', akCode); } catch (e) {} history.replaceState(null, '', location.pathname + location.search + (document.documentElement.dataset.site ? '' : '#home')); } }   // SITE is declared further down
const akNewCode = () => { const a = new Uint8Array(15); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); };
const akRpc = (fn, body) => fetch(AK_CLOUD + fn, {method: 'POST', headers: {apikey: AK_KEY, 'Content-Type': 'application/json'}, body: JSON.stringify(body)}).then(r => { if (!r.ok) throw new Error('cloud ' + r.status); return r.text(); }).then(t => t ? JSON.parse(t) : null);
function akCloudPut(){ if (!akOn()) return; if (!akCode) { akCode = akNewCode(); try { localStorage.setItem('lcm-sync', akCode); } catch (e) {} stDirty = true; stSync(); } akRpc('lcm_put', {p_code: akCode, p_data: AK}).catch(() => {}); }
async function akCloudGet(){
  if (!akCode) return;
  let d = null; try { d = await akRpc('lcm_get', {p_code: akCode}); } catch (e) { return; }
  if (!d || (AK && AK.at >= d.at)) return;   // the newest Anki data wins, of any day (word states); today's numbers still need akOn()
  AK = d; hardSave(d); try { localStorage.setItem('lcm-anki', JSON.stringify(AK)); } catch (e) {}
  akTime(d.bd); akWords(d);
  akApply(); track(); persist(); akUI(); bgRedraw();
}
/* ---------- the whole progress in the cloud: phone and computer show the same ----------
   Every change goes up at once, on top of the revision this device saw last; if another device wrote in between, the
   two are merged and written again. A device pulls when it opens, when you come back to it and every 15 s.
   The secret code (localStorage «lcm-sync») is the same one Anki's snapshot uses. Merge rules: a grammar card — the later
   review; counts and hours — the larger; a tick — the later change (S.ts); the date a plan day was done — the earlier. */
let stRev = +(localStorage.getItem('lcm-st-rev') || 0), stBusy = false, stDirty = false, stT = null, stOk = null, stApplying = false;
const stamp = key => { (S.ts ??= {})[key] = Date.now(); };
function mergeS(a, b){
  const o = JSON.parse(JSON.stringify(a)), ta = a.ts || {}, tb = b.ts || {}, obj = x => x && typeof x === 'object';
  for (const [l, m] of Object.entries(b.mem || {})) { if (!obj(m)) continue; const x = (o.mem ??= {})[l] ??= {cards: {}, log: {}, start: m.start, perDay: m.perDay}; x.cards ??= {}; x.log ??= {};
    for (const [id, c] of Object.entries(m.cards || {})) { const y = x.cards[id]; if (!y || (c.last || 0) > (y.last || 0)) x.cards[id] = c; }
    for (const [d, g] of Object.entries(m.log || {})) { const y = x.log[d] || {n: 0, r: 0}; x.log[d] = {n: Math.max(y.n || 0, g.n || 0), r: Math.max(y.r || 0, g.r || 0)}; }
    if (m.migrated) x.migrated = true; if (m.start && (!x.start || m.start < x.start)) x.start = m.start; }
  if ((b.tv || 0) >= 3) for (const [d, ls] of Object.entries(b.time || {})) for (const [l, ks] of Object.entries(ls || {})) { if (!obj(ks)) continue;
    const t = ((o.time ??= {})[d] ??= {})[l] ??= {}; if (!obj(t)) continue; for (const [k, v] of Object.entries(ks)) if (!(t[k] >= v)) t[k] = v; }
  for (const [d, ks] of Object.entries(b.done || {})) for (const [k, v] of Object.entries(ks || {})) { const key = 'done:' + d + ':' + k;
    if ((tb[key] || 0) > (ta[key] || 0) || o.done?.[d]?.[k] === undefined) ((o.done ??= {})[d] ??= {})[k] = v; }
  for (const [l, ds] of Object.entries(b.tick || {})) for (const [d, ks] of Object.entries(ds || {})) for (const [k, v] of Object.entries(ks || {})) { const key = 'tick:' + l + ':' + d + ':' + k;
    if ((tb[key] || 0) > (ta[key] || 0) || o.tick?.[l]?.[d]?.[k] === undefined) (((o.tick ??= {})[l] ??= {})[d] ??= {})[k] = v; }
  o.ts = {...ta}; for (const k in tb) if ((tb[k] || 0) > (ta[k] || 0)) o.ts[k] = tb[k];
  for (const [l, ds] of Object.entries(b.dd || {})) for (const [k, v] of Object.entries(ds || {})) { const x = (o.dd ??= {})[l] ??= {}; if (!x[k] || v < x[k]) x[k] = v; }
  if ((b.setAt || 0) > (a.setAt || 0)) { o.settings = {...o.settings, ...b.settings}; o.setAt = b.setAt; }
  if (b.wsel && (b.wsel.at || 0) > (o.wsel?.at || 0)) o.wsel = b.wsel;
  for (const [c, n] of Object.entries(b.wr || {})) if ((b.wrT?.[c] || 0) > (o.wrT?.[c] || 0) || (o.wr?.[c] === undefined)) { (o.wr ??= {})[c] = n; (o.wrT ??= {})[c] = b.wrT?.[c] || 0; }   // each character's count: the newer one
  for (const [l, w] of Object.entries(b.wk || {})) if (!o.wk?.[l] || (w.at || 0) > (o.wk[l].at || 0)) (o.wk ??= {})[l] = w;   // Anki word numbers: the newer snapshot
  o.tv = Math.max(a.tv || 0, b.tv || 0); o.lang = a.lang;   // each device keeps the language it is on
  return o;
}
const stSave = () => { try { localStorage.setItem(LS, JSON.stringify(S)); localStorage.setItem('lcm-st-rev', String(stRev)); } catch (e) {} };
async function stPull(){
  if (!akCode) return false;
  let r; try { r = await akRpc('lcm_state_get', {p_code: akCode}); stOk = true; } catch (e) { stOk = false; return false; }
  if (!r || !r.data) { stRev = 0; stDirty = true; return false; }
  if (r.rev === stRev) return false;
  const before = JSON.stringify(S), remote = r.data;
  migrateTime(remote);   // an older device's state is cleaned the same way before it is merged
  const merged = Object.assign(DEF(), mergeS(S, remote));
  S = merged; stRev = r.rev; stSave(); theme();
  if (JSON.stringify(mergeS(remote, S)) !== JSON.stringify(remote)) stDirty = true;   // this device had something the cloud did not
  return JSON.stringify(S) !== before;
}
async function stPush(){
  if (!akCode) return; if (stBusy) { stDirty = true; return; }
  stBusy = true; stDirty = false;
  try {
    for (let k = 0; k < 4; k++) {
      const r = await akRpc('lcm_state_put', {p_code: akCode, p_data: S, p_base: stRev}); stOk = true;
      if (r?.ok) { stRev = r.rev; stSave(); break; }
      stRev = -1; await stPull(); stApply();   // another device wrote in between: take it in and write again
    }
  } catch (e) { stOk = false; stDirty = true; }
  finally { stBusy = false; if (stDirty) window.stSchedule(3000); stUI(); }
}
window.stSchedule = (ms = 800) => { if (!akCode || stApplying) return; stDirty = true; clearTimeout(stT); stT = setTimeout(() => { stT = null; stPush(); }, ms); };
/* NO background redraw (asked many times, 4 Dec): synced or Anki data only mark the page stale; it is redrawn when the user
   opens another page (route draws from fresh data) or comes back to the tab. Never on a timer while the user looks at it. */
let bgStale = false; const BOOT = Date.now(); const bgRedraw = () => { if (Date.now() - BOOT < 20000) { bgStale = false; stApplyNow(); } else bgStale = true; };   // the first data right after opening the page is drawn at once; later only marked
function bgFlush(){ if (!bgStale) return; bgStale = false; stApplyNow(); }
function stApply(){ bgRedraw(); }
function stApplyNow(){ if (!busy && !SS && PLAN && /^#?(home|words.*|lessons|hard)?$/.test(location.hash.replace('#', ''))) { stApplying = true; try { refresh(); } finally { stApplying = false; } } }
async function stSync(){ const ch = await stPull(); if (ch) stApply(); if (stDirty) stPush(); stUI(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') stSync().then(bgFlush); else if (stT) { clearTimeout(stT); stT = null; stPush(); } });
setInterval(() => { if (document.visibilityState === 'visible' && !stBusy) stSync(); }, 15e3);
function stJoin(code){
  code = String(code || '').trim().replace(/^.*#sync=/, ''); if (!/^[A-Za-z0-9]{12,64}$/.test(code)) return false;
  akCode = code; try { localStorage.setItem('lcm-sync', code); } catch (e) {} stRev = 0; stDirty = true; stSync(); return true;
}
function stUI(){
  $$('.sybar').forEach(b => b.hidden = !!akCode);
  const el = $('#sy'); if (!el) return;
  const join = ph => `<div class="syj"><input id="syi" placeholder="${ph}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="mini" id="syb">подключить</button></div>`;
  el.innerHTML = akCode ? `<span class="akdot ${stOk ? 'on' : ''}"></span><span>${stOk === false ? 'Нет связи с облаком' : stOk ? 'Включена · всё сохранено' : 'Подключаюсь…'}</span>
      <p class="akh">Код: <b class="sycode">${esc(akCode)}</b> <button class="mini" id="syc">скопировать</button><br>На другом устройстве вставь этот код сюда же — прогресс станет общим.</p>${join('код с другого устройства')}`
    : `<span class="akdot"></span><span>Не настроена</span><p class="akh">Вставь код с компьютера: там ⚙ Settings → синхронизация.</p>${join('код с компьютера')}`;
  $('#syc', el) && ($('#syc', el).onclick = e => { e.stopPropagation(); navigator.clipboard?.writeText(akCode).then(() => e.target.textContent = 'скопировано', () => prompt('Код', akCode)); });
  $('#syb', el).onclick = e => { e.stopPropagation(); const i = $('#syi', el); if (!stJoin(i.value)) { i.value = ''; i.placeholder = 'неверный код'; } else stUI(); };
}
/* Anki's minutes go into the hours of their language and day (Anki's log is the truth: it replaces what was there) */
function akTime(bd){ if (!bd) return; for (const [l, o] of Object.entries(bd)) { if (!o || typeof o !== 'object' || !['zh', 'ja', 'de'].includes(l)) continue; for (const [k, v] of Object.entries(o)) TL(k, l).anki = v; } }
/* the words of the plan: total = words new when the plan began (still new + started since), since = started since day 1 */
function akWords(A){ for (const l of ['ja', 'de']) { const x = A?.langs?.[l]; if (x?.since != null && x.newAll != null) (S.wk ??= {})[l] = {since: x.since, total: x.since + x.newAll, at: A.at}; } }
/* word states from Anki override the ones baked into the site */
function akApply(){
  const ja = AK?.langs?.ja;
  if (ja && JA) { JA.words.forEach(w => { const s = ja.st?.[w.h]; if (s) w.s = s; }); JA.chars.forEach(c => { const s = ja.kst?.[c.h]; if (s) c.s = s; }); }
  const de = AK?.langs?.de;   // German cards keep the word with its article in «Back»
  if (de?.st && DE) DE.words.forEach(w => { const s = de.st[(w.a ? w.a + ' ' : '') + w.h] || de.st[w.h]; if (s) w.s = s; });
}
/* ---------- трудные слова: forgotten after being learned (lapses), tagged leech, or stuck in learning ----------
   Read from Anki on every sync and kept in the snapshot (so the phone has it too) and in localStorage «lcm-hard»
   (so the list stays when Anki is closed). Dates are ISO days, shown as «N дн.» at render time. */
async function akHard(q, lang){
  const ids = await akCall('findCards', {query: q + ' (prop:lapses>=1 OR tag:leech OR (is:learn prop:reps>=4))'}); if (!ids.length) return [];
  const info = []; for (let i = 0; i < ids.length; i += 40) info.push(...await akCall('cardsInfo', {cards: ids.slice(i, i + 40)}));   /* a card is 50 KB: all at once were 41 MB in one piece */
  const rl = await akCall('getReviewsOfCards', {cards: ids.map(String)});
  const day = ms => isoD(dayDate(dayNo(ms))), add = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoD(d); }, out = [];
  for (const c of info) {
    if (!c || !c.fields) continue;
    const f = akFields(c), get = k => (f.find(x => x[0] === k) || [])[1];
    const w = lang === 'zh' ? get('Hanzi') : c.modelName === 'Kanji' ? f[2]?.[1] : get('Kanji') || get('Back') || f[0]?.[1]; if (!w) continue;
    const r = get('Pinyin') || get('Reading') || get('Kana') || '';
    const m = get('Meaning') || get('English') || get('Translation') || (f.find(([k, v]) => v && v !== w && v !== r && !/^(Key|Example|Audio|Day|Write)/.test(k)) || [])[1] || '';
    const log = (rl[c.cardId] || []).slice().sort((a, b) => a.id - b.id); if (!log.length) continue;
    const fails = log.filter(x => x.ease === 1), rv = log.filter(x => x.type === 1), last = log[log.length - 1];
    out.push({w, r: r.slice(0, 40), m: m.slice(0, 80), l: c.lapses || 0, a: fails.length, k: day(log[0].id), f: fails.length ? day(fails[fails.length - 1].id) : null,
      p: rv.length ? Math.round(rv.filter(x => x.ease > 1).length / rv.length * 100) : null,
      n: c.queue < 0 ? null : last.ivl > 0 ? add(day(last.id), last.ivl) : today(),   // n = next review day, null = suspended
      c: log.length, iv: c.interval > 0 ? c.interval : 0, e: c.factor ? Math.round(c.factor / 10) : null, lr: day(last.id), fd: fails.map(x => day(x.id))});
  }
  return out.sort((x, y) => y.l - x.l || y.a - x.a || (y.f || '').localeCompare(x.f || '')).slice(0, 300);
}
function hardSave(A){ try { const o = JSON.parse(localStorage.getItem('lcm-hard') || '{}'); for (const [l, x] of Object.entries(A?.langs || {})) if (x?.hard) o[l] = {at: A.at, list: x.hard}; localStorage.setItem('lcm-hard', JSON.stringify(o)); } catch (e) {} }
const hardOf = lang => { if (akOn() && AK.langs[lang]?.hard) return {at: AK.at, list: AK.langs[lang].hard}; try { return JSON.parse(localStorage.getItem('lcm-hard') || '{}')[lang] || null; } catch (e) { return null; } };
const hardBtn = lang => { const h = hardOf(lang); return `<a class="hardb" href="#hard"><i${h?.list?.length ? '' : ' class="off"'}></i>трудные слова${h?.list ? `<b>${h.list.length}</b>` : ''}</a>`; };
/* the page #hard: numbers, two charts and the whole numbered table (sort by any column, filters, search) */
let hardSort = {k: 'l', d: -1}, hardF = {f: 'all', q: ''};
function hardPage(){
  const lang = S.lang, h = hardOf(lang), A = akOn() ? AK.langs[lang] : null, t = today(), LN = {zh: 'китайский', ja: 'японский', de: 'немецкий'}[lang];
  const list = h?.list || [], N = list.length, zh = lang === 'zh';
  const ago = iso => { if (!iso) return '—'; const n = dIdx(iso, t); return n <= 0 ? 'сегодня' : n === 1 ? 'вчера' : n + ' дн.'; };
  const next = iso => { if (!iso) return '<span class="mute">пауза</span>'; const n = dIdx(t, iso); return n < 0 ? `<span class="tbad" title="просрочено на ${-n} дн.">просрочено</span>` : n === 0 ? '<span class="twarn">сегодня</span>' : n === 1 ? 'завтра' : 'через ' + n + ' дн.'; };
  const ivs = d => !d ? '<span class="mute">учу</span>' : d < 30 ? d + ' дн.' : d < 365 ? (d / 30).toFixed(1).replace('.0', '') + ' мес.' : (d / 365).toFixed(1) + ' г.';
  const head = `<div class="hph"><div><a class="mini" href="#home">← главная</a><span class="eye">anki · ${LN}${h?.at ? ' · ' + (isoD(new Date(h.at)) === t ? 'обновлено ' + new Date(h.at).toTimeString().slice(0, 5) : 'на ' + new Date(h.at).toLocaleDateString('ru', {day: 'numeric', month: 'short'})) : ''}</span></div>
    <h1>Трудные слова <span>${N}</span></h1></div>`;
  if (!N) return show(`<div class="hp">${head}<div class="card hpe"><p class="mute">${h ? 'Пока трудных слов нет: ни одно не забыто после выучивания.' : 'Список берётся из Anki. Открой Anki на компьютере — после связи с сайтом всё появится здесь (и на телефоне).'}</p></div></div>`);

  // ---- numbers
  const lapses = list.reduce((a, x) => a + x.l, 0), fails = list.reduce((a, x) => a + x.a, 0), learned = list.filter(x => x.l > 0);
  const dueN = list.filter(x => x.n && dIdx(t, x.n) <= 0).length, avgP = (() => { const v = list.filter(x => x.p != null); return v.length ? Math.round(v.reduce((a, x) => a + x.p, 0) / v.length) : null; })();
  const rd = A?.rd || {}, sumRd = (from, to) => Object.entries(rd).filter(([d]) => d >= from && d <= to).reduce((a, [, x]) => [a[0] + x[2], a[1] + x[3]], [0, 0]);
  const r30 = sumRd(addDays(t, -29), t), deckRet = r30[0] ? Math.round(r30[1] / r30[0] * 100) : null;
  const fd = {}; list.forEach(x => (x.fd || []).forEach(d => fd[d] = (fd[d] || 0) + 1));
  const inRange = (a, b) => Object.entries(fd).filter(([d]) => d >= a && d <= b).reduce((s, [, n]) => s + n, 0);
  const f7 = inRange(addDays(t, -6), t), f7p = inRange(addDays(t, -13), addDays(t, -7));
  const started = A?.started, worst = list.slice().sort((x, y) => y.l - x.l || y.a - x.a)[0];
  const kp = (v, l, sub, cls = '') => `<div class="card k hk ${cls}"><b class="num">${v}</b><span class="eye">${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const kpis = kp(N, 'трудных слов', started ? `${Math.round(N / started * 100)}% из ${started} начатых` : '') +
    kp(lapses, 'забыто после выучивания', learned.length ? `в среднем ×${(lapses / learned.length).toFixed(1)} на слово` : '', lapses ? 'bad' : '') +
    kp(fails, 'всего «не вспомнил»', `за 7 дней ${f7}${f7p || f7 ? ` ${f7 > f7p ? '<span class="tbad">↑</span>' : f7 < f7p ? '<span class="tok">↓</span>' : '='} (неделей раньше ${f7p})` : ''}`) +
    kp(avgP == null ? '—' : avgP + '%', 'верно у трудных', deckRet != null ? `по всей колоде ${deckRet}% за 30 дн.` : '') +
    kp(dueN, 'ждут сегодня', dueN ? 'открой Anki — они уже в очереди' : 'на сегодня всё', dueN ? 'warn' : '') +
    kp(`<span class="${zh ? 'zh' : ''}">${esc(worst.w)}</span>`, 'хуже всех', `×${worst.l} · ${worst.a} ошибок · ${esc(worst.m).slice(0, 34)}`);

  // ---- chart 1: «не вспомнил» per day (hard words) with the deck's share of right answers as a line
  const start = Object.keys(fd).concat(Object.keys(rd)).sort()[0] || t, days = []; for (let d = start; d <= t; d = addDays(d, 1)) days.push(d);
  const show30 = days.slice(-30), Wc = 640, Hc = 180, step = (Wc - 74) / show30.length, bw = Math.max(4, Math.min(34, step * .62)), mx = Math.max(2, ...show30.map(d => fd[d] || 0)), Yp = v => Hc - 24 - v * (Hc - 46);
  let bars = '', line = [];
  show30.forEach((d, i) => { const x = 34 + i * step + (step - bw) / 2, v = fd[d] || 0, hh = v / mx * (Hc - 46); if (v) bars += `<rect x="${x}" y="${Hc - 24 - hh}" width="${bw}" height="${hh}" rx="2" class="hb"><title>${d.slice(8)}.${d.slice(5, 7)} · не вспомнил ${v}</title></rect>`;
    const r = rd[d]; if (r && r[2]) line.push([x + bw / 2, Yp(r[3] / r[2]), Math.round(r[3] / r[2] * 100), d]);
    if (step >= 30 || i % Math.ceil(30 / step) === 0) bars += `<text x="${x + bw / 2}" y="${Hc - 8}" text-anchor="middle">${d.slice(8)}.${d.slice(5, 7)}</text>`; });
  for (let k = 0; k <= mx; k += Math.max(1, Math.ceil(mx / 4))) { const y = Hc - 24 - k / mx * (Hc - 46); bars = `<line x1="30" x2="${Wc - 40}" y1="${y}" y2="${y}" class="hg"/><text x="24" y="${y + 3}" text-anchor="end">${k}</text>` + bars; }
  if (Object.keys(rd).length) [0, .5, 1].forEach(v => bars += `<text x="${Wc - 34}" y="${Yp(v) + 3}" class="hpc2">${v * 100}%</text>`);
  const lineSvg = line.length > 1 ? `<polyline class="hl" points="${line.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>` + line.map(p => `<circle class="hd" cx="${p[0]}" cy="${p[1]}" r="2.6"><title>${p[3].slice(8)}.${p[3].slice(5, 7)} · верно ${p[2]}% (вся колода)</title></circle>`).join('') : '';
  // ---- chart 2: how many times forgotten
  const grp = [['учу', x => !x.l], ['×1', x => x.l === 1], ['×2', x => x.l === 2], ['×3', x => x.l === 3], ['×4+', x => x.l >= 4]].map(([n, f]) => [n, list.filter(f).length]), gm = Math.max(1, ...grp.map(g => g[1]));
  const dist = grp.map(([n, v], i) => `<div class="hdr"><span>${n}</span><span class="t"><i class="${i >= 3 ? 'b' : i === 2 ? 'w' : ''}" style="width:${v / gm * 100}%"></i></span><b class="num">${v}</b></div>`).join('');

  // ---- table
  const lt = zh ? Object.fromEntries(WORDS.filter(w => w.lt).map(w => [w.h, w.lt])) : {};
  const cols = [['i', '№', ''], ['w', 'слово', ''], ['m', 'перевод', 'c-m'], ...(zh ? [['lt', 'дословно', 'c-lt']] : []), ['k', 'впервые · назад', 'c-k'], ['c', 'показов', 'c-c'],
    ['a', 'ошибок', 'c-a'], ['l', 'забыл', ''], ['p', 'верно', 'c-p'], ['iv', 'интервал', 'c-iv'], ['f', 'провал · назад', 'c-f'], ['n', 'снова', '']];
  const val = (x, k) => k === 'w' || k === 'm' ? (x[k] || '').toLowerCase() : k === 'k' || k === 'f' ? (x[k] ? -dIdx(x[k], t) : -1e4) : k === 'n' ? (x.n ? dIdx(t, x.n) : 1e4) : k === 'p' ? (x.p ?? 101) : k === 'i' || k === 'lt' ? 0 : (x[k] ?? 0);
  const FIL = {all: ['все', () => true], due: ['ждут сегодня', x => x.n && dIdx(t, x.n) <= 0], l2: ['забыл ×2+', x => x.l >= 2], lrn: ['ещё учу', x => !x.l], week: ['провал за 7 дн.', x => x.f && dIdx(x.f, t) <= 6]};
  const rows = () => {
    const q = hardF.q.trim().toLowerCase(), f = FIL[hardF.f][1];
    const r = list.filter(x => f(x) && (!q || [x.w, x.r, x.m].some(v => (v || '').toLowerCase().includes(q)))).sort((x, y) => { const a = val(x, hardSort.k), b = val(y, hardSort.k); return (a < b ? -1 : a > b ? 1 : 0) * hardSort.d || y.l - x.l || y.a - x.a; });
    $('#hpn').textContent = r.length === N ? `${N} ${pl(N, 'слово', 'слова', 'слов')}` : `${r.length} из ${N}`;
    $('#hpt').innerHTML = `<thead><tr>${cols.map(([k, n, c]) => `<th class="${c}${k === 'i' || k === 'lt' ? ' ns' : ''}${hardSort.k === k ? ' on' : ''}" ${k === 'i' || k === 'lt' ? '' : `data-s="${k}"`}>${n}${hardSort.k === k ? (hardSort.d < 0 ? ' ↓' : ' ↑') : ''}</th>`).join('')}</tr></thead><tbody>${r.map((x, i) => `<tr>
      <td class="num mute">${i + 1}</td><td><b class="say${zh ? ' zh' : ''}" data-l="${lang}">${esc(x.w)}</b>${x.r ? `<span class="hr">${esc(x.r)}</span>` : ''}</td>
      <td class="c-m mute"><div class="cut" title="${esc(x.m)}">${esc(x.m)}</div></td>${zh ? `<td class="c-lt"><div class="cut">${lt[x.w] ? lt[x.w].map(([c, g]) => `<span class="zh">${esc(c)}</span> ${esc(g.replace(/^~/, ''))}`).join(' <em>+</em> ') : ''}</div></td>` : ''}
      <td class="c-k num">${ago(x.k)}</td><td class="c-c num">${x.c ?? '—'}</td><td class="c-a num">${x.a}</td>
      <td><span class="hwl ${x.l >= 3 ? 'l3' : x.l === 2 ? 'l2' : x.l ? '' : 'l0'}">${x.l ? '×' + x.l : 'учу'}</span></td>
      <td class="c-p num ${x.p != null && x.p < 50 ? 'tbad' : ''}">${x.p == null ? '—' : x.p + '%'}</td><td class="c-iv num">${ivs(x.iv)}</td>
      <td class="c-f num">${ago(x.f)}</td><td class="num">${next(x.n)}</td></tr>`).join('')}</tbody>`;
  };
  show(`<div class="hp">${head}
    <div class="hpk">${kpis}</div>
    <div class="hpc"><div class="card"><div class="sth"><span class="eye">«не вспомнил» по дням</span><span class="calg" style="margin:0"><span><i class="ib"></i>трудные слова</span>${lineSvg ? '<span><i class="il"></i>верно, вся колода</span>' : ''}</span></div>
      <div class="chart" style="margin-top:10px"><svg viewBox="0 0 ${Wc} ${Hc}" role="img" aria-label="Ошибки по дням">${bars}${lineSvg}</svg></div></div>
      <div class="card"><span class="eye">сколько раз забыто</span><div class="hdist">${dist}</div><p class="mute hpn2">«Забыл» — сколько раз не вспомнил слово, которое уже было выучено. «Учу» — ещё не выучено, но 4+ показов не помогли.</p></div></div>
    <div class="card hpl"><div class="hpb"><div class="hpf">${Object.entries(FIL).map(([k, [n, f]]) => `<button class="${hardF.f === k ? 'on' : ''}" data-f="${k}">${n}<span>${list.filter(f).length}</span></button>`).join('')}</div>
      <input id="hpq" placeholder="поиск: слово, чтение, перевод" value="${esc(hardF.q)}" autocomplete="off" spellcheck="false"><span class="mute num" id="hpn"></span></div>
      <div class="hptw"><table id="hpt" class="hpt"></table></div></div>
  </div>`, '', () => {
    rows();
    $('#hpq').oninput = e => { hardF.q = e.target.value; rows(); };
    $('.hpf').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; hardF.f = b.dataset.f; $$('.hpf button').forEach(x => x.classList.toggle('on', x === b)); rows(); };
    $('#hpt').onclick = e => { const s = e.target.closest('[data-s]'); if (!s) return; const k = s.dataset.s; hardSort = hardSort.k === k ? {k, d: -hardSort.d} : {k, d: ['w', 'm', 'n', 'p'].includes(k) ? 1 : -1}; rows(); };
  });
}
const wKnown = w => AK?.langs?.zh?.st?.[w.h] === 'known';
function akUI(){
  const el = $('#ak'); if (!el) return;
  el.innerHTML = akOn() ? `<span class="akdot on"></span><span>Подключено · ${new Date(AK.at).toTimeString().slice(0, 5)}</span><button class="mini" id="akr">обновить</button>`
    : `<span class="akdot"></span><span>${akBusy ? 'Ищу Anki…' : akErr && akErr !== 'нет связи' ? 'Ошибка: ' + esc(akErr) : 'Anki не найден'}</span><button class="mini" id="akr">ещё раз</button><p class="akh">Нужен AnkiConnect: в Anki «Инструменты → Дополнения → Получить дополнения», код <b>2055492159</b>, в его Config поставь <b>"webBindPort": 8766</b> (8765 занят) и добавь адрес сайта в <b>webCorsOriginList</b>. Перезапусти Anki и держи его открытым.</p>`;
  $('#akr', el).onclick = e => { e.stopPropagation(); akSync(); akUI(); };
  stUI();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(akSync, window.LB?.from && performance.now() - (window.LB.act || 0) < 900 ? 900 : 0); });
setInterval(() => { if (document.visibilityState === 'visible') akSync(); }, 5 * 60e3);

/* ---------- calendar: the days of the plan ---------- */
const isoD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const EXAM = '2027-06-01', EASTER = '2027-03-22';
function calHtml(){
  // the calendar starts on the plan's first day; a plan day's cell shows how much of THAT day is done, even if it is done later
  const P0 = LP()[S.lang]?.start || null, ND = LP()[S.lang]?.days || 0;
  const pDay = ds => P0 && ds >= P0 ? dIdx(P0, ds) + 1 : 0, cur = null;   // the frame marks today
  const pFrac = k => { if (!gTopics().length || k > ND) return 0; const L = learnedN(S.lang); if (dayDone(S.lang, k, L)) return 1;   // the whole day: topics, new words (and zh phonetics)
    const a = k > 1 ? tgtD(S.lang, k - 1) : 0, b = tgtD(S.lang, k), ft = b > a ? Math.max(0, Math.min(1, (L - a) / (b - a))) : 1, w = S.wk?.[S.lang], wa = k > 1 ? wordNeed(S.lang, k - 1) : 0, wb = wordNeed(S.lang, k);
    const fw = S.lang === 'zh' ? (wordsDone('zh', k) ? 1 : 0) : w && wb > wa ? Math.max(0, Math.min(1, (w.since - wa) / (wb - wa))) : 1; return Math.min(.95, (ft + fw) / 2); };
  const t = today(), start = P0 && P0 < t ? P0 : t, d0 = new Date(start + 'T12:00:00'); d0.setDate(d0.getDate() - (d0.getDay() + 6) % 7);   // from Monday
  const end = new Date(EXAM + 'T12:00:00'); end.setDate(end.getDate() + (7 - end.getDay()) % 7);
  const m = gMem(), planDone = new Set(Object.values(S.doneOn || {})), MS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  let cells = '', months = '', wk = 0, lastM = -1, lastW = -9, left = 0;
  for (const d = new Date(d0); d <= end; d.setDate(d.getDate() + 1)) {
    const ds = isoD(d), dow = (d.getDay() + 6) % 7;
    if (dow === 0) { const e = new Date(d); e.setDate(e.getDate() + 6); const m1 = e.getDate() <= 7 ? e.getMonth() : -1;   // this week holds the 1st of a month
      const lab = m1 >= 0 && m1 !== lastM && wk - lastW >= 3 ? MS[m1] : ''; if (lab) { lastM = m1; lastW = wk; } months += `<span>${lab}</span>`; wk++; }
    let cls = '', tip = `${d.getDate()} ${MS[d.getMonth()]}`;
    if (ds < start || ds > EXAM) cls = 'out';
    else {
      const g = m.log[dayNo(d.getTime())], gn = g ? g.n + g.r : 0, mins = dayT(ds) / 60, sc = mins + gn * 3;
      const k = pDay(ds), pf = k && ds <= t ? pFrac(k) : null;
      if (pf !== null) { cls = pf >= 1 ? 'l4' : ds < t ? 'miss' : pf >= .6 ? 'l3' : pf >= .3 ? 'l2' : pf > 0 ? 'l1' : ''; tip += ` · день ${k} · ${pf >= 1 ? 'сделан' : (ds < t ? 'долг · ' : '') + 'сделано ' + Math.round(pf * 100) + '%'}`; }   // a past day that is not finished is a debt, however much of it is done
      else cls = ds > t ? 'fut' : sc >= 80 ? 'l4' : sc >= 40 ? 'l3' : sc >= 15 ? 'l2' : sc > 0 ? 'l1' : '';
      if (sc > 0) tip += ` · ${Math.round(mins)} мин${gn ? ` · тем ${gn}` : ''}`;
      if (ds >= t) left++;
    }
    if (ds === (cur || t)) cls += ' cur';
    if (ds === EASTER) { cls += ' eas'; tip += ' · пасхальные каникулы'; }
    if (ds === EXAM) { cls += ' exam'; tip += ' · экзамен'; }
    cells += `<i class="${cls}" style="animation-delay:${wk * 12 + dow * 6}ms" title="${tip}"></i>`;
  }
  return `<div class="cal2" aria-label="Календарь до 1 июня" style="--wk:${wk}"><div class="cm">${months}</div><div class="cg">${cells}</div></div>`;
}

/* ---------- quiz ---------- */
let keyH = null;
const keys = fn => { if (keyH) removeEventListener('keydown', keyH); keyH = fn; if (fn) addEventListener('keydown', fn); };
function quiz(items, o){
  busy = true; const P = $('#P .pv') || $('#P'); let i = 0, ok = 0; const res = [];
  const step = () => {
    if (i >= items.length) { keys(null); busy = false; const msg = o.end(ok);
      if (typeof msg === 'function') return msg();   // the caller moves on by itself
      P.innerHTML = `<div class="quiz"><span class="eye">${esc(o.title)}</span><span class="big num ${ok / items.length >= .8 ? 'tok' : ok / items.length < .6 ? 'tbad' : ''}">${ok}/${items.length}</span><p style="font-weight:800">${esc(msg)}</p><p><a class="btn main" href="${o.back}">Дальше</a></p></div>`;
      refit();
      if (o.back === location.hash) P.querySelector('a').onclick = e => { e.preventDefault(); route(); }; return; }
    const {q, key} = items[i], me = i; let ans = false;
    // after ANY answer the sentence is played first (5 Dec); a right answer moves on only when it has been heard
    const HZQ = /[一-鿿][一-鿿，。？！、…]*/g, qSay = () => { if (S.lang !== 'zh') return null;
      if (q.k === 'listen') return q.zh; if (q.k === 'fill') return q.zh.replace('＿', q.o[q.a]); if (q.k === 'order') return q.t.join('');
      if (q.k === 'choice') { const a = q.o[q.a]; if (/[一-鿿]/.test(a)) return a; const m = q.q.match(HZQ); return m ? m.reduce((x, y) => y.length > x.length ? y : x) : null; } return null; };
    const next = () => { if (i !== me) return; i++; step(); };
    const fin = (good, extra = '') => { if (ans) return; ans = true; res[i] = good; if (good) ok++;
      const own = $('#wok', P) || $('#ock', P);   // write / order: their own button turns into «Дальше», no second one
      if (own) own.textContent = 'Дальше';
      $('#fb').innerHTML = (good ? '<b class="tok">Верно</b> ' : '<b class="tbad">Неверно</b> ') + extra + (good ? '' : `${own ? '' : ' <button class="btn main nx" id="nx">Дальше</button>'} <button class="btn ovr" id="ovr" title="Мой ответ тоже правильный">Засчитать</button>`); bindPlay(P);
      $('#nx', P) && ($('#nx', P).onclick = next);
      $('#ovr', P) && ($('#ovr', P).onclick = () => { if (i !== me || res[i]) return; res[i] = true; ok++; $('#wa', P)?.classList.replace('wrong', 'right'); $$('.o.wrong', P).forEach(x => x.classList.remove('wrong')); next(); });
      const t = qSay(), a = t && AMAP?.l[t] ? sayT(t) : null;
      if (good) { if (!a) return setTimeout(next, 900); const t0 = Date.now(), w = () => { if (i !== me) return; if (audio !== a || (a.ended && a.src !== SIL) || a.dataset.gone || Date.now() - t0 > 10000) return setTimeout(next, 450); setTimeout(w, 120); }; setTimeout(w, 300); } };
    const JA = S.lang === 'ja', DEq = S.lang === 'de', LC = JA ? 'ja' : DEq ? 'de' : 'zh', tx = x => JA || DEq ? rich(x) : esc(x), sent = q.ja ?? q.de ?? q.zh;
    const opts = (arr, allZh) => { const ord = shuffle(arr.map((x, j) => [x, j])); return [ord, `<div class="opts">${ord.map(([x, j], n) => `<button class="o ${allZh || HAN.test(x) ? LC : ''} in" style="animation-delay:${n * 50}ms" data-j="${j}"><kbd>${n + 1}</kbd><span>${tx(x)}</span></button>`).join('')}</div>`]; };
    let ord = [], body = '';
    if (q.k === 'choice') { const r = opts(q.o); ord = r[0]; body = `<div class="qp">${JA || DEq ? rich(q.q) : zh(q.q)}</div>${r[1]}`; }
    if (q.k === 'listen') { const r = opts(q.o); ord = r[0]; body = `<div style="display:flex;gap:14px;align-items:center"><button class="play" id="qa" style="width:52px;height:52px" aria-label="Послушать">${I.play}</button><span class="qp">Что прозвучало?</span></div>${r[1]}`; }
    if (q.k === 'fill') { const r = opts(q.o, true); ord = r[0]; body = `<div class="qp">${esc(q.ru)}</div><div class="qz ${LC}" id="qz">${esc(sent).replace('＿', '<span style="display:inline-block;min-width:48px;border-bottom:2px solid var(--ink)">&nbsp;</span>')}</div>${r[1]}`; }
    if (q.k === 'write') body = `<div class="qp">${esc(q.ru)}</div>${q.ja || q.de ? `<div class="qz ${LC}" id="qz">${rich(q.ja || q.de)}</div>` : ''}<div class="wf"><input id="wa" class="${DEq ? 'de' : 'ja'}" lang="${DEq ? 'de' : 'ja'}" enterkeyhint="go" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="ответ" aria-label="Ответ"><button class="btn main" id="wok">Проверить</button></div>`;
    if (q.k === 'order') { const all = shuffle([...q.t, ...(q.x || [])]);
      body = `<div class="qp">${esc(q.ru)}</div><div class="tiles" id="ans"></div><div class="tiles pool" id="pool">${all.map((x, n) => `<button class="tile ${JA ? 'ja' : ''}" data-n="${n + 1}"><kbd>${n + 1}</kbd>${esc(x)}</button>`).join('')}</div><p class="oc"><button class="btn main" id="ock">Проверить</button></p><p class="hint">цифра — взять · Backspace — убрать · Enter — проверить</p>`; }
    P.innerHTML = `<div class="quiz"><div class="qtop"><div class="bar">${items.map((_, k) => `<i class="${k < i ? (res[k] ? 'ok' : 'no') : k === i ? 'cur' : ''}"></i>`).join('')}</div><a class="qx" href="${o.exit || (o.back === '#s' ? '#lessons' : o.back)}">Выйти</a></div>${body}<p class="fb" id="fb"></p></div>`;
    const pick = j => { if (ans) return; const good = j === q.a;
      $$('.o', P).forEach(x => { x.disabled = true; if (+x.dataset.j === q.a) x.classList.add('right'); }); if (!good) $(`.o[data-j="${j}"]`, P).classList.add('wrong');
      let ex = ''; if (q.k === 'listen') ex = `<span class="zh">${esc(q.zh)}</span>`;
      if (q.k === 'fill') { const full = sent.replace('＿', q.o[q.a]); $('#qz').textContent = full; ex = JA || DEq ? '' : `<button class="play" data-t="${esc(full)}" style="display:inline-grid;vertical-align:middle;width:26px;height:26px" aria-label="Послушать">${I.play}</button>`; }
      fin(good, ex + (good ? '' : '')); };
    refit();
    $('.qx', P).onclick = () => { keys(null); busy = false; };
    $$('.o', P).forEach(b => b.onclick = () => pick(+b.dataset.j));
    if (q.k === 'listen') { $('#qa').onclick = () => sayT(q.zh, $('#qa')); if (touched) setTimeout(() => sayT(q.zh, $('#qa')), 200); }
    const check = () => { if (ans) return next(); const got = $$('#ans .tile', P).map(t => t.lastChild.textContent).join(DEq ? ' ' : ''), want = q.t.join(DEq ? ' ' : ''); if (!got) return;
      $$('.tile', P).forEach(t => t.disabled = true);
      fin(got === want, `<span class="${LC}" style="font-size:17px">${esc(want)}</span> ${JA || DEq ? '' : `<button class="play" data-t="${esc(want)}" style="display:inline-grid;vertical-align:middle;width:26px;height:26px" aria-label="Послушать">${I.play}</button>`}${got === want ? '' : ''}`); };
    const move = t => { if (ans) return; ($('#pool').contains(t) ? $('#ans') : $('#pool')).appendChild(t); };
    $$('.tile', P).forEach(t => t.onclick = () => move(t));
    if ($('#ock', P)) $('#ock', P).onclick = check;
    if (q.k === 'write') { const W = $('#wa', P), wcheck = () => { if (ans) return next(); if (!W.value.trim()) return W.focus(); if (!DEq) W.value = romajiToKana(W.value, true); const good = writeOk(W.value, q);
        W.readOnly = true; W.classList.add(good ? 'right' : 'wrong');
        fin(good, `<span class="${LC}" style="font-size:18px">${rich(q.a[0])}</span>`); };
      W.oninput = () => { if (!DEq && /[a-z]/i.test(W.value)) { const p = W.selectionStart === W.value.length; W.value = romajiToKana(W.value, false); if (p) W.setSelectionRange(W.value.length, W.value.length); } };
      W.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); wcheck(); } };
      $('#wok', P).onclick = wcheck; setTimeout(() => W.focus({preventScroll: true}), 60); }
    keys(e => { if (e.target.closest?.('input,select,textarea')) return;
      if (ans && e.key === 'Enter') { e.preventDefault(); return next(); }
      if (q.k === 'order') { if (/^[1-9]$/.test(e.key)) { const t = $$('#pool .tile', P).find(x => x.dataset.n === e.key); t && move(t); }
        if (e.key === 'Backspace') { e.preventDefault(); const l = $('#ans').lastElementChild; l && move(l); }
        if (e.key === 'Enter') { e.preventDefault(); check(); } }
      else { const n = +e.key; if (n >= 1 && n <= ord.length) pick(ord[n - 1][1]); if (e.key === ' ' && q.k === 'listen') { e.preventDefault(); sayT(q.zh, $('#qa')); } } });
  };
  step();
}
const refit = () => { const P = $('#P'); if (P && P.firstElementChild) fitPanel(P); };

/* ---------- statistics ---------- */
/* ======================= Statistics (#stats): the Anki deck of the site's current language, as answers to five questions =======================
   1 do I make it by the deadline · 2 what my pace will cost in daily reviews · 3 what one learned word costs · 4 where memory is lost ·
   5 how much I forget against how much I learn. One page, one scroll, the site's own cards.
   Data: the deck's whole review log (getReviewsOfCards in chunks) + card counts, kept in IndexedDB «lcm-tx» (works with Anki closed);
   full reload once in 20 h, otherwise only cards answered since the last look; every 30 s while the page is open.
   «Выучено» = the card's interval is at least a day (Anki's review queue). */
const TX = {data: {}, calc: {}, busy: false, ok: null, msg: '', live: 0, timer: null};
const AXS = {sig: '', simN: null};
const AX_EXAM = '2027-06-01';
const txDB = (() => { let p; const db = () => p ??= new Promise((ok, no) => { const r = indexedDB.open('lcm-tx', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const go = (mode, f) => db().then(d => new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }));
  return {get: k => go('readonly', s => s.get(k)), set: (k, v) => go('readwrite', s => s.put(v, k))}; })();
const txN = (v, d = 0) => v == null || !isFinite(v) ? '—' : (+v).toLocaleString('ru', {minimumFractionDigits: d, maximumFractionDigits: d});
const txDl = (v, d = 0, inv = false, u = '') => v == null || !isFinite(v) ? '' : Math.abs(v) < Math.pow(10, -d) / 2 ? `<span class="mute">0${u}</span>`
  : `<span class="${(v > 0) !== !!inv ? 'tok' : 'tbad'}">${v > 0 ? '▲' : '▼'} ${txN(Math.abs(v), d)}${u}</span>`;
const txDay = dn => dayDate(dn).toLocaleDateString('ru', {day: 'numeric', month: 'short'}).replace('.', '');
const txHM = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const txRet = (ok, n) => n ? ok / n * 100 : null;
const isoDn = iso => dayNo(Date.parse(iso + 'T12:00:00'));

/* ---------- Anki ---------- */
async function akEnsure(){
  for (const u of [AK_URL, ...AK_PORTS.map(p => 'http://127.0.0.1:' + p)]) { if (!u) continue; AK_URL = u; try { if (await akCall('version', {}, 2500) >= 6) return true; } catch (e) {} }
  AK_URL = null; return false;
}
async function txFetch(lang, full){
  const deck = AK_DECK[lang], q = `"deck:${deck}"`, old = TX.data[lang], say = m => { TX.msg = m; txStatus(); };
  const since = old?.at ? dIdx(isoD(dayDate(dayNo(old.at))), today()) + 1 : 999;
  if (!old || since > 300) full = true;
  const D = full ? {v: 1, lang, cards: {}, rl: {}, at: 0, full: 0} : old;
  const ids = await akCall('findCards', {query: q + (full ? ' -is:new' : ' rated:' + since)}, 30000);
  for (let i = 0; i < ids.length; i += 250) {
    if (ids.length > 250) say(`читаю историю ответов · ${Math.min(i + 250, ids.length)} из ${ids.length}`);
    const r = await akCall('getReviewsOfCards', {cards: ids.slice(i, i + 250).map(String)}, 90000);
    for (const [cid, v] of Object.entries(r || {})) D.rl[cid] = (v || []).filter(Boolean).map(e => [e.id, e.ease, e.ivl, e.lastIvl, e.factor, e.time, e.type]).sort((a, b) => a[0] - b[0]);
  }
  if (full || !D.fsAt || Date.now() - D.fsAt > 3e5 || (lang === 'ja' && !D.kan)) {
    const cnt = async x => (await akCall('findCards', {query: q + ' ' + x}, 30000)).length;
    D.nAll = await cnt(''); D.nNew = await cnt('is:new'); D.nSusp = await cnt('is:suspended');
    D.susp = await akCall('findCards', {query: q + ' is:suspended'}, 30000);
    if (lang === 'ja') D.kan = await akCall('findCards', {query: q + ' note:Kanji'}, 30000);   // Japanese: kanji cards are counted apart from words
    try { D.dr = (await akCall('getDeckConfig', {deck}))?.desiredRetention || .9; } catch (e) {}
    D.fsAt = Date.now();
  }
  D.at = Date.now(); if (full) D.full = D.at;
  TX.data[lang] = D; delete TX.calc[lang];
  txDB.set('tx:' + lang, D).catch(() => {});
}
async function txLoad(mode){
  if (TX.busy) return; TX.busy = true; txStatus();
  const l = S.lang;
  try {
    if (!TX.data[l]) { const c = await txDB.get('tx:' + l).catch(() => null); if (c?.v === 1) TX.data[l] = c; }
    if (mode !== 'auto') stDraw();
    if (!await akEnsure()) { TX.ok = false; TX.msg = ''; return; }
    TX.ok = true; const D = TX.data[l];
    await txFetch(l, mode === 'full' || !D || Date.now() - (D.full || 0) > 20 * 36e5);
    TX.msg = ''; TX.live = Date.now();
  } catch (e) { TX.ok = false; TX.msg = 'Anki не ответил: ' + (e.name === 'AbortError' ? 'слишком долго' : e.message); }
  finally { TX.busy = false; if (mode === 'auto' && $('.st.axp')) TX.stale = true; else { TX.stale = false; stDraw(); } txStatus(); if (S.lang !== l && location.hash === '#stats') setTimeout(txLoad, 0); }
}

/* ---------- one pass over the log ---------- */
function txCalc(lang){
  const D = TX.data[lang]; if (!D) return null;
  const T0 = Date.now(), key = (D.at || 0) + '|' + Math.floor(T0 / 6e4);
  if (TX.calc[lang]?.key === key) return TX.calc[lang];
  const td = dayNo(T0), susp = new Set((D.susp || []).map(String)), days = new Map(), ev = [], cur = [], ans = [];
  const day = dn => { let x = days.get(dn); if (!x) days.set(dn, x = {n: 0, ms: 0, ry: [0, 0], rm: [0, 0], nw: 0, again: 0}); return x; };
  const fc = {}; let back = 0, backOver = 0;
  const rb = [[0, 0], [0, 0], [0, 0], [0, 0]], rb30 = [[0, 0], [0, 0], [0, 0], [0, 0]], hr = Array.from({length: 24}, () => [0, 0]);
  let d0 = td, ySame = 0;
  for (const [cid, L] of Object.entries(D.rl)) {
    if (!L?.length) continue;
    let prev = 0, due = null, seen = false;
    for (const [ms, ease, ivl, lastIvl, , tm, ty] of L) {
      const dn = dayNo(ms), now = ivl > 0 ? ivl : 0; if (dn < d0) d0 = dn;
      if (ease > 0) {
        const x = day(dn), t = Math.min(tm || 0, 120000); x.n++; x.ms += t; if (ease === 1) x.again++; ans.push([ms, ease, ty, t]);
        if (ty === 1) { const r = lastIvl >= 21 ? x.rm : x.ry, k = lastIvl <= 2 ? 0 : lastIvl <= 7 ? 1 : lastIvl <= 21 ? 2 : 3, h = new Date(ms).getHours();
          r[0]++; if (ease > 1) r[1]++; rb[k][0]++; if (ease > 1) rb[k][1]++; if (dn >= td - 29) { rb30[k][0]++; if (ease > 1) rb30[k][1]++; } if (dn >= td - 59) { hr[h][0]++; if (ease > 1) hr[h][1]++; } }
        if (!seen && ty === 0) x.nw++; seen = true;
        if (dn === td - 1 && ms <= T0 - 864e5) ySame++;
      }
      if ((now > 0) !== (prev > 0)) ev.push([ms, now > 0 ? 1 : -1, 0, cid]); if ((now >= 21) !== (prev >= 21)) ev.push([ms, 0, now >= 21 ? 1 : -1, cid]);
      prev = now; due = now > 0 ? dn + now : ivl < 0 ? dn : null;
    }
    const sp = susp.has(String(cid)); cur.push({ivl: prev, due, sp});
    if (!sp && due !== null) { if (due <= td) { back++; if (due < td) backOver++; } else fc[due - td] = (fc[due - td] || 0) + 1; }
  }
  ev.sort((a, b) => a[0] - b[0]); ans.sort((a, b) => a[0] - b[0]);
  const N = td - d0 + 1, E = {n: 0, ms: 0, ry: [0, 0], rm: [0, 0], nw: 0, again: 0}, K = [], KK = D.kan ? [] : null, kan = new Set((D.kan || []).map(String)), MT = [], gain = [], loss = [], dayArr = [];
  let v = 0, mv = 0, kv = 0, ei = 0;
  for (let i = 0; i < N; i++) { const dn = d0 + i, o = v, om = mv, ok = kv; let g = 0, l = 0;
    while (ei < ev.length && dayNo(ev[ei][0]) <= dn) { const e = ev[ei++]; v += e[1]; mv += e[2]; if (kan.has(String(e[3]))) kv += e[1]; if (e[1] > 0) g++; else if (e[1] < 0) l++; }
    K.push([o, v]); KK?.push([ok, kv]); MT.push([om, mv]); gain.push(g); loss.push(l); dayArr.push(days.get(dn) || E); }
  // retention by the place of the answer in a sitting (a pause of 30 min starts a new one); reviews of learned words only
  const pos = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]]; let k = 0, last = 0;
  for (const [ms, ease, ty] of ans) { if (ms - last > 30 * 6e4) k = 0; k++; last = ms; if (ty !== 1) continue; const b = k <= 25 ? 0 : k <= 50 ? 1 : k <= 100 ? 2 : k <= 150 ? 3 : 4; pos[b][0]++; if (ease > 1) pos[b][1]++; }
  return TX.calc[lang] = {key, ev, D, td, d0, N, K, KK, KW: KK ? K.map((x, i) => [x[0] - KK[i][0], x[1] - KK[i][1]]) : K, MT, fc, back, backOver, dr: D.dr || .9, gain, loss, day: dayArr, cur, rb, rb30, hr, pos, ySame};
}
const stKn = (C, o) => C.KK ? `слова ${txDl(o.wD) || '0'} · кандзи ${txDl(o.kD) || '0'}` : `начато ${txDl(o.kB - o.kA) || '0'}`;   // growth over a span, words and kanji apart
const txAgg = (C, a, b) => { const o = {n: 0, ms: 0, nw: 0, ry: [0, 0], rm: [0, 0], g: 0, l: 0};
  for (let dn = Math.max(a, C.d0); dn <= Math.min(b, C.td); dn++) { const j = dn - C.d0, d = C.day[j]; o.n += d.n; o.ms += d.ms; o.nw += d.nw; o.ry[0] += d.ry[0]; o.ry[1] += d.ry[1]; o.rm[0] += d.rm[0]; o.rm[1] += d.rm[1]; }
  { const A = new Map(), B = new Map(), F = new Set(); for (const e of C.ev) { if (!e[1]) continue; const dn = dayNo(e[0]); if (dn > b) break; if (dn < a) A.set(e[3], e[1] > 0); else if (e[1] < 0) F.add(e[3]); B.set(e[3], e[1] > 0); }
    for (const [c, on] of B) if (on && !A.get(c)) o.g++; o.l = F.size; }   // each word once: gained = not learned at the start, learned at the end; forgotten = words forgotten at least once in the span
  o.r = txRet(o.ry[1] + o.rm[1], o.ry[0] + o.rm[0]); o.kA = C.K[Math.max(0, Math.min(C.N - 1, a - C.d0))][0]; o.kB = C.K[Math.max(0, Math.min(C.N - 1, b - C.d0))][1];
  o.wD = C.KW[Math.max(0, Math.min(C.N - 1, b - C.d0))][1] - C.KW[Math.max(0, Math.min(C.N - 1, a - C.d0))][0]; o.kD = o.kB - o.kA - o.wD; return o; };

/* future load: every card keeps coming back with its interval growing ×2.5; a miss (1 − retention) costs one more answer the next day;
   a new word costs 3 answers on its first day, then starts at 1 day */
function stSim(C, perDay, H = 60){
  const r = (txAgg(C, C.td - 29, C.td).r ?? 85) / 100, load = new Array(H + 1).fill(0);
  const chain = (d, ivl, w) => { let I = Math.max(1, ivl); while (d <= H) { load[d] += w; if (d + 1 <= H) load[d + 1] += w * (1 - r); I = Math.max(1, Math.round(I * 2.5)); d += I; } };
  for (const c of C.cur) { if (c.sp || c.due == null) continue; const d = Math.max(0, c.due - C.td); c.ivl > 0 ? chain(d, c.ivl, 1) : (load[d] += 2); }
  for (let s = 1; s <= H; s++) { load[s] += perDay * 3; chain(s + 1, 1, perDay); }
  return load;
}

/* ---------- the page ---------- */
function stats(){
  const lang = S.lang, W = wordStats(lang), nL = gTopics(lang).length, nl = learnedN(lang), P = LP()[lang], t = today();
  const tot = Object.keys(S.time).reduce((a, k) => a + dayT(k), 0), gm = overallMem(lang);
  const gRows = gBooks().flatMap(b => b.rows.map(r => ({name: r.n + ' · ' + r.name, n: r.ids.length, p: r.ids.filter(id => gMem(lang).cards[id]).length})));
  // hours of THIS language, every day from the plan's start to today
  const ds = []; for (let d = P.start; d <= t; d = addDays(d, 1)) ds.push(d);
  const show21 = ds.slice(-21), mx = Math.max(.5, ...show21.map(d => dayT(d) / 3600)), Wd = 900, H = 170, bw = Math.min(30, (Wd - 40) / Math.max(show21.length, 1) - 6);
  const KC = [['anki', 'var(--ink)', 'Anki'], ['phon', 'var(--mute)', 'фонетика'], ['gram', 'var(--ok)', 'грамматика'], ['self', 'var(--dim)', 'иероглифы и слова']].filter(([k]) => k !== 'phon' || lang === 'zh');
  let bars = '';
  show21.forEach((d, i) => { let y = H - 20; const x = 30 + i * (bw + 6);
    KC.forEach(([k, c]) => { const hh = sec(d, k) / 3600 / mx * (H - 40); if (hh > .5) { y -= hh; bars += `<rect x="${x}" y="${y}" width="${bw}" height="${hh}" rx="3" fill="${c}"><title>${d.slice(8)}.${d.slice(5, 7)} · ${k} ${Math.round(sec(d, k) / 60)} мин</title></rect>`; } });
    bars += `<text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${d.slice(8)}.${d.slice(5, 7)}</text>`; });
  // the plan by day: a debt belongs to the day it was owed on
  noteDays(lang); const dd = S.dd?.[lang] || {}, past = Math.min(P.days, dIdx(P.start, t) + 1); let onT = 0, late = 0, owed = 0;
  for (let k = 1; k <= past; k++) { const ds1 = addDays(P.start, k - 1); if (dd[k]) dd[k] <= ds1 ? onT++ : late++; else if (ds1 < t) owed++; }
  show(`<div class="st">${statTabs('main')}
    <div class="card k"><b class="num">${W.known}<span>/${W.total}</span></b><span class="eye">слова</span></div>
    <div class="card k"><b class="num">${nl}<span>/${nL}</span></b><span class="eye">темы</span></div>
    <div class="card k"><b class="num">${h2(tot, 1)}<span> ч</span></b><span class="eye">время</span></div>
    <div class="card k mem"><b class="num">${gm === null ? '—' : pct(gm)}<span>${gm === null ? '' : '%'}</span></b><span class="eye">память грамматики</span></div>
    <div class="card wide"><div class="sth"><span class="eye">план по дням · день ${planCur(lang)} из ${P.days}</span><span class="mute">${owed ? `<span class="tbad">долг ${owed} ${pl(owed, 'день', 'дня', 'дней')}</span>` : 'без долгов'}</span></div><div style="margin-top:14px">${calHtml()}</div></div>
    <div class="card wide"><div class="sth"><span class="eye">часы по дням</span><span class="calg" style="margin:0">${KC.map(([, c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</span></div><div class="chart" style="margin-top:12px"><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Часы по дням">${bars}</svg></div></div>
    <div class="card wide"><span class="eye">грамматика</span><div style="margin-top:10px">${gRows.map((g, i) =>
      `<div class="gb"><span>${esc(g.name)}</span><span class="t"><i style="width:${g.p / g.n * 100}%;animation-delay:${200 + i * 40}ms"></i></span><span class="num mute">${g.p}/${g.n}</span></div>`).join('')}</div></div>
  </div>`);
}

const statTabs = a => `<div class="stt"><a href="#stats"${a === 'main' ? ' class="on"' : ''}>Обзор</a><a href="#stats-anki"${a === 'anki' ? ' class="on"' : ''}>Анализ Anki</a></div>`;
function stAnki(){
  AXS.sig = '';
  const ld = txLoad();
  stDraw(true);
  clearInterval(TX.timer);
  TX.timer = setInterval(() => { if (location.hash !== '#stats') { clearInterval(TX.timer); TX.timer = null; return; } if (document.visibilityState === 'visible' && !TX.busy) txLoad('auto'); }, 30000);
  return ld;
}
function stDraw(first){
  if (location.hash !== '#stats') return;
  const C = txCalc(S.lang), el = $('.st.axp');
  const sig = C ? [S.lang, C.N, Object.keys(C.D.rl).length, C.day[C.N - 1].n, C.K[C.N - 1][1], !!C.KK, C.D.nAll, AXS.simN].join('|') : 'none|' + TX.busy + '|' + TX.ok;
  if (!first && el && sig === AXS.sig) return;
  AXS.sig = sig;
  if (first || !el) return show(stHtml(C), 'axwide', stBind);
  const sc = el.scrollTop; el.outerHTML = stHtml(C); const n = $('.st.axp'); n.scrollTop = sc; stBind();
}
const stStatus = () => { const D = TX.data[S.lang];
  const t = TX.busy ? (TX.msg || 'смотрю, что нового в Anki…') : TX.msg ? TX.msg : TX.ok === false ? `Anki закрыт${D?.at ? ' · данные на ' + new Date(D.at).toLocaleString('ru', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : ''}` : TX.live ? 'Anki · обновлено в ' + txHM(TX.live) + (TX.stale ? ' · есть новые ответы' : '') : '';
  return `<span class="akdot ${TX.ok ? 'on' : ''}"></span>${esc(t)}${TX.busy ? '' : ` <button class="mini" data-a="live">обновить</button>`}`; };
function txStatus(){ const el = $('#axst'); if (el) el.innerHTML = stStatus(); }
const stCard = (q, answer, body, cls = '') => `<section class="card wide stq ${cls}"><span class="eye">${q}</span><p class="sta">${answer}</p>${body}</section>`;
function stHtml(C){
  const head = `<p class="axst" id="axst">${stStatus()}</p>`;
  if (!C) return `<div class="st axp">${head}<div class="card wide"><p class="mute">${TX.busy ? 'Загружаю историю из Anki — в первый раз это до полуминуты…' : 'Пока нет данных. Открой Anki на этом компьютере и нажми «обновить».'}</p></div></div>`;
  return `<div class="st axp">${head}${stTiles(C)}${stChart(C)}${stForecast(C)}${stRetention(C)}${stDeadline(C)}${stLoad(C)}${stCost(C)}${stLeak(C)}${stWhere(C)}</div>`;
}

/* 1 · do I make it */
function stDeadline(C){
  const lang = S.lang, D = C.D, i = C.N - 1, known = C.K[i][1], t = C.td;
  const target = lang === 'zh' ? WORDS.length : Math.max(1, (D.nAll || 0) - (D.nSusp || 0));
  const endIso = lang === 'zh' ? addDays(PLAN_START, 39) : lang === 'ja' ? JA_END : DE_END, end = isoDn(endIso), left = Math.max(1, end - t);
  const span = Math.min(14, C.N - 1), pace = span > 0 ? (known - C.K[i - span][1]) / span : 0, paceP = C.N > 28 ? (C.K[i - 14][1] - C.K[i - 28][1]) / 14 : null;
  const proj = Math.round(known + pace * left), need = Math.max(0, (target - known) / left), exam = isoDn(AX_EXAM), projE = Math.round(known + pace * Math.max(0, exam - t));
  const ok = proj >= target;
  const answer = known >= target ? `Всё уже начато: ${txN(known)} из ${txN(target)}.`
    : ok ? `Успеваешь. При темпе <b>+${txN(pace, 1)}</b> в день к ${txDay(end)} будет около <b>${txN(Math.min(proj, target))}</b> из ${txN(target)}.`
    : `Не успеваешь. При темпе <b>+${txN(pace, 1)}</b> в день к ${txDay(end)} будет около <b>${txN(Math.max(known, proj))}</b> из ${txN(target)} — не хватит <b class="tbad">${txN(target - Math.max(known, proj))}</b>. Нужно <b>+${txN(Math.ceil(need))}</b> в день.`;
  // chart: the line so far, my pace to the deadline (dashed), what is needed (green dashed), the target
  const from = Math.max(C.d0, t - 60), Wd = 900, H = 230, PL = 6, PR = 60, PT = 16, PB = 24, X = dn => PL + (dn - from) / Math.max(1, end - from) * (Wd - PL - PR);
  const vals = []; for (let dn = from; dn <= t; dn++) vals.push(C.K[dn - C.d0][1]);
  const lo = 0, hi = Math.max(target, proj, ...vals) * 1.05, Y = v => PT + (H - PT - PB) * (1 - (v - lo) / (hi - lo));
  let g = ''; [0, .25, .5, .75, 1].forEach(f => { const v = Math.round(hi * f); g += `<line class="g" x1="${PL}" x2="${Wd - PR}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${Wd - PR + 6}" y="${(Y(v) + 3.5).toFixed(1)}">${txN(v)}</text>`; });
  const every = Math.max(1, Math.round((end - from) / 8)); for (let dn = from; dn <= end; dn += every) g += `<text x="${X(dn).toFixed(1)}" y="${H - 6}" text-anchor="middle">${txDay(dn)}</text>`;
  const line = vals.map((v, k) => (k ? 'L' : 'M') + X(from + k).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
  const body = `<div class="chart axc"><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Прогноз к сроку">${g}
      <line class="tgt" x1="${PL}" x2="${Wd - PR}" y1="${Y(target)}" y2="${Y(target)}"/><text class="tgtt" x="${PL + 4}" y="${Y(target) - 6}">цель ${txN(target)}</text>
      <line class="now" x1="${X(t)}" x2="${X(t)}" y1="${PT}" y2="${H - PB}"/>
      <path class="area" d="${line}L${X(t).toFixed(1)} ${Y(0)}L${X(from).toFixed(1)} ${Y(0)}Z"/><path class="ln" d="${line}"/>
      <line class="${ok ? 'pace' : 'pace bad'}" x1="${X(t)}" y1="${Y(known)}" x2="${X(end)}" y2="${Y(Math.max(0, proj))}"/>
      ${!ok && known < target ? `<line class="need" x1="${X(t)}" y1="${Y(known)}" x2="${X(end)}" y2="${Y(target)}"/>` : ''}
      <circle cx="${X(t)}" cy="${Y(known)}" r="4"/></svg></div>
    <div class="stkv">${[['начато сейчас', txN(known), C.KK ? `из ${txN(target)}: слова ${txN(C.KW[i][1])}, кандзи ${txN(C.KK[i][1])}` : `из ${txN(target)}`], ['темп за 2 недели', (pace >= 0 ? '+' : '') + txN(pace, 1) + ' / день', paceP != null ? txDl(pace - paceP, 1, false, ' к прошлым 2 нед.') : ''],
      ['нужно до ' + txDay(end), '+' + txN(need, 1) + ' / день', `осталось ${left} ${pl(left, 'день', 'дня', 'дней')}`], ['к экзамену 1 июня', '≈ ' + txN(Math.min(target, Math.max(known, projE))), projE >= target ? (C.KK ? 'все слова и кандзи' : 'все слова') : `при этом темпе`]]
      .map(([l, v, s]) => `<div><span class="eye">${l}</span><b class="num">${v}</b><small>${s}</small></div>`).join('')}</div>
    <div class="calg"><span><i style="background:var(--ink)"></i>начато</span><span><i style="background:${ok ? 'var(--ok)' : 'var(--bad)'}"></i>если учить как сейчас</span>${!ok && known < target ? '<span><i style="background:var(--warn)"></i>как нужно, чтобы успеть</span>' : ''}</div>`;
  return stCard('успеваю ли к сроку', answer, body);
}

/* 2 · what the pace will cost */
function stLoad(C){
  const i = C.N - 1, a14 = txAgg(C, C.td - 13, C.td), spa = a14.n ? a14.ms / a14.n / 1e3 : 10, newNow = Math.round(a14.nw / 14);
  const known = C.K[i][1], lang = S.lang, D = C.D, target = lang === 'zh' ? WORDS.length : Math.max(1, (D.nAll || 0) - (D.nSusp || 0)), end = isoDn(lang === 'zh' ? addDays(PLAN_START, 39) : lang === 'ja' ? JA_END : DE_END);
  const need = Math.max(0, Math.ceil((target - known) / Math.max(1, end - C.td)));
  const om = new Map(); [[10, ''], [20, ''], [30, ''], [need, 'чтобы успеть'], [newNow, 'как сейчас']].forEach(([n, l]) => om.set(n, om.get(n) ? om.get(n) + (l ? ', ' + l : '') : l)); const opts = [...om].sort((a, b) => a[0] - b[0]);
  const sel = AXS.simN ?? need;
  const sims = opts.map(([n, l]) => ({n, l, L: stSim(C, n)})), min = v => v * spa / 60;
  const at = (L, d) => L[d], peak = L => Math.max(...L.slice(1));
  const cur = sims.find(s => s.n === sel) || sims[0];
  const answer = `Если брать <b>${cur.n}</b> ${pl(cur.n, 'новое слово', 'новых слова', 'новых слов')} в день, через неделю будет около <b>${txN(min(at(cur.L, 7)))} мин</b> Anki в день, через месяц — <b>${txN(min(at(cur.L, 30)))} мин</b>.`;
  const Wd = 900, H = 210, PL = 6, PR = 60, PT = 14, PB = 24, mx = Math.max(10, ...sims.map(s => min(peak(s.L)))) * 1.08, X = d => PL + (d - 1) / 59 * (Wd - PL - PR), Y = v => PT + (H - PT - PB) * (1 - v / mx);
  let g = ''; [0, .25, .5, .75, 1].forEach(f => { const v = mx * f; g += `<line class="g" x1="${PL}" x2="${Wd - PR}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${Wd - PR + 6}" y="${(Y(v) + 3.5).toFixed(1)}">${txN(v)} мин</text>`; });
  [1, 7, 14, 21, 30, 40, 50, 60].forEach(d => g += `<text x="${X(d).toFixed(1)}" y="${H - 6}" text-anchor="middle">${txDay(C.td + d)}</text>`);
  const lines = sims.map(s => `<path class="${s.n === cur.n ? 'ln' : 'ln2'}" d="${s.L.slice(1).map((v, k) => (k ? 'L' : 'M') + X(k + 1).toFixed(1) + ' ' + Y(min(v)).toFixed(1)).join('')}"/>`).join('');
  const body = `<div class="seg stseg">${sims.map(s => `<button data-n="${s.n}" aria-pressed="${s.n === cur.n}">${s.n} в день${s.l ? ` <span>${s.l}</span>` : ''}</button>`).join('')}</div>
    <div class="chart axc"><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Нагрузка">${g}${lines}</svg></div>
    <table class="axt"><tr><th>новых в день</th><th>через неделю</th><th>через 2 недели</th><th>через месяц</th><th>самый тяжёлый день</th></tr>
      ${sims.map(s => `<tr class="${s.n === cur.n ? 'on' : ''}"><td>${s.n}${s.l ? ` <span class="mute">· ${s.l}</span>` : ''}</td>${[7, 14, 30].map(d => `<td class="num">${txN(min(at(s.L, d)))} мин <span class="mute">· ${txN(at(s.L, d))} отв.</span></td>`).join('')}<td class="num">${txN(min(peak(s.L)))} мин</td></tr>`).join('')}</table>
    <p class="axfoot">Считается по твоим цифрам: ${txN(spa, 1)} с на ответ, удержание за месяц, каждое слово возвращается с интервалом в 2,5 раза длиннее прошлого. Это оценка, не точный прогноз Anki.</p>`;
  return stCard('во что обойдётся темп', answer, body);
}

/* 3 · what one learned word costs */
function stCost(C){
  const t = C.td, W = []; for (let w = 0; w < 8; w++) { const b = t - w * 7, a = b - 6; if (b < C.d0) break; const o = txAgg(C, a, b); W.push({a, b, o, net: o.kB - o.kA, min: o.ms / 6e4}); }
  const cost = w => w.net > 0 ? w.min / w.net : null, perH = w => w.min > 0 ? w.net / (w.min / 60) : null;
  const w0 = W[0], w1 = W[1], c0 = cost(w0), c1 = w1 ? cost(w1) : null;
  const answer = c0 == null ? `За эту неделю начатых слов не прибавилось — потрачено ${txN(w0.min)} мин.`
    : `Одно начатое слово стоит <b>${txN(c0, 1)} мин</b>${c1 != null ? `, неделю назад стоило ${txN(c1, 1)} мин — ${c0 < c1 ? '<span class="tok">дешевле</span>' : c0 > c1 ? '<span class="tbad">дороже</span>' : 'так же'}` : ''}. За час Anki прибавляется ${txN(perH(w0), 1)} слова.`;
  const body = `<table class="axt"><tr><th>неделя</th><th>время</th><th>новых</th><th>начато</th><th>мин/слово</th><th>слов/час</th></tr>
    ${W.map((w, k) => `<tr class="${k ? '' : 'on'}"><td>${k ? `${txDay(w.a)} — ${txDay(w.b)}` : '7 дней'}</td><td class="num">${txN(w.min)} мин</td><td class="num">${txN(w.o.nw)}</td><td class="num ${w.net < 0 ? 'tbad' : ''}">${w.net > 0 ? '+' : ''}${txN(w.net)}</td><td class="num"><b>${cost(w) == null ? '—' : txN(cost(w), 1)}</b></td><td class="num">${perH(w) == null ? '—' : txN(perH(w), 1)}</td></tr>`).join('')}</table>`;
  return stCard('сколько стоит одно слово', answer, body, 'half');
}

/* 4 · learn vs forget */
function stLeak(C){
  const t = C.td, W = []; for (let w = 7; w >= 0; w--) { const b = t - w * 7, a = b - 6; if (b < C.d0) continue; const o = txAgg(C, a, b); W.push({a, b, g: o.g, l: o.l}); }
  const w0 = W[W.length - 1], share = w0.g ? w0.l / w0.g * 100 : null;
  const answer = !w0.g && !w0.l ? 'За неделю ничего не начато и не забыто.' : `За неделю начато <b class="tok">+${txN(w0.g)}</b>, забыто <b class="tbad">−${txN(w0.l)}</b>${share != null ? ` — на каждые 10 новых ${txN(share / 10, 1)} старых теряется` : ''}.`;
  const Wd = 440, H = 200, PT = 14, PB = 24, mid = PT + (H - PT - PB) * .6, mx = Math.max(1, ...W.map(w => Math.max(w.g, w.l))), st = Wd / W.length, bw = st * .5, sc = v => v / mx * (mid - PT);
  const bars = W.map((w, k) => { const x = k * st + (st - bw) / 2; return `<g><title>${txDay(w.a)} — ${txDay(w.b)}: начато +${w.g}, забыто −${w.l}</title><rect class="up" x="${x}" y="${(mid - sc(w.g)).toFixed(1)}" width="${bw}" height="${sc(w.g).toFixed(1)}" rx="2"/><rect class="dn" x="${x}" y="${mid}" width="${bw}" height="${(sc(w.l) * .66).toFixed(1)}" rx="2"/>
    ${w.g ? `<text x="${x + bw / 2}" y="${(mid - sc(w.g) - 4).toFixed(1)}" text-anchor="middle">+${w.g}</text>` : ''}${w.l ? `<text x="${x + bw / 2}" y="${(mid + sc(w.l) * .66 + 11).toFixed(1)}" text-anchor="middle">−${w.l}</text>` : ''}<text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${txDay(w.a)}</text></g>`; }).join('');
  return stCard('сколько забываю', answer, `<div class="chart axc"><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Начато и забыто по неделям"><line class="g" x1="0" x2="${Wd}" y1="${mid}" y2="${mid}"/>${bars}</svg></div><div class="calg"><span><i style="background:var(--ok)"></i>стало начатым</span><span><i style="background:var(--bad)"></i>было начато и забыто</span></div>`, 'half');
}

/* 5 · where memory is lost */
function stWhere(C){
  const row = (l, ok, n) => { const p = txRet(ok, n); return `<div class="gb"><span>${l}</span><span class="t"><i style="width:${p ?? 0}%;background:${p == null ? 'var(--line)' : p >= 85 ? 'var(--ok)' : p >= 70 ? 'var(--warn)' : 'var(--bad)'}"></i></span><span class="num">${p == null ? '—' : txN(p) + '%'}</span></div>`; };
  const AGE = ['через 1–2 дня', 'через 3–7 дней', 'через 1–3 недели', 'через 3 недели и больше'], POS = ['ответы 1–25', '26–50', '51–100', '101–150', 'после 150'];
  const pick = (arr, lab) => arr.map((x, k) => [lab[k], txRet(x[1], x[0]), x[0]]).filter(x => x[2] >= 15);
  const ages = pick(C.rb, AGE), pos = pick(C.pos, POS), hrs = C.hr.map((x, h) => [h, txRet(x[1], x[0]), x[0]]).filter(x => x[2] >= 15);
  const worst = [...ages.map(x => ['age', ...x]), ...pos.map(x => ['pos', ...x])].sort((a, b) => a[2] - b[2])[0];
  const bestH = hrs.slice().sort((a, b) => b[1] - a[1])[0], worstH = hrs.slice().sort((a, b) => a[1] - b[1])[0];
  const posDrop = pos.length > 1 ? pos[0][1] - pos[pos.length - 1][1] : null;
  const parts = [];
  if (posDrop != null && posDrop >= 5) parts.push(`к концу длинной сессии (${pos[pos.length - 1][0]}) удержание падает с ${txN(pos[0][1])}% до <b class="tbad">${txN(pos[pos.length - 1][1])}%</b>`);
  if (worst && worst[0] === 'age') parts.push(`хуже всего вспоминаешь слова ${worst[1]} — <b class="tbad">${txN(worst[2])}%</b>`);
  if (bestH && worstH && bestH[1] - worstH[1] >= 8) parts.push(`лучшее время — ${bestH[0]}:00 (${txN(bestH[1])}%), худшее — ${worstH[0]}:00 (${txN(worstH[1])}%)`);
  const answer = parts.length ? parts.join('; ').replace(/^./, c => c.toUpperCase()) + '.' : 'Пока ответов мало, чтобы увидеть, где теряется память.';
  const hrSvg = (() => { if (!hrs.length) return ''; const Wd = 900, H = 160, PT = 14, PB = 22, st = Wd / 24, bw = st * .62, Y = p => PT + (H - PT - PB) * (1 - (Math.max(40, p) - 40) / 60);
    return `<div class="chart axc"><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Удержание по часам">${[50, 70, 90].map(p => `<line class="g" x1="0" x2="${Wd}" y1="${Y(p)}" y2="${Y(p)}"/>`).join('')}${C.hr.map((x, h) => { const p = txRet(x[1], x[0]), xx = h * st + (st - bw) / 2;
      return `<g><title>${h}:00 — удержание ${p == null ? '—' : txN(p, 1) + '%'}, ответов ${x[0]}</title>${x[0] >= 15 ? `<rect class="${p >= 85 ? 'up' : p >= 70 ? 'mid' : 'dn'}" x="${xx}" y="${Y(p).toFixed(1)}" width="${bw}" height="${(H - PB - Y(p)).toFixed(1)}" rx="2"/><text x="${xx + bw / 2}" y="${(Y(p) - 4).toFixed(1)}" text-anchor="middle">${txN(p)}</text>` : ''}<text x="${xx + bw / 2}" y="${H - 5}" text-anchor="middle">${h}</text></g>`; }).join('')}</svg></div>`; })();
  const body = `<div class="stw"><div><span class="eye">по тому, когда слово было повторено</span>${C.rb.map((x, k) => row(AGE[k], x[1], x[0])).join('')}</div>
      <div><span class="eye">по месту в сессии</span>${C.pos.map((x, k) => row(POS[k], x[1], x[0])).join('')}</div></div>
    ${hrSvg ? `<span class="eye sth2">по часам · последние 60 дней</span>${hrSvg}` : ''}<p class="axfoot">Удержание — сколько начатых слов вспомнил на повторении. Показаны только группы, где хотя бы 15 ответов.</p>`;
  return stCard('где теряется память', answer, body);
}
/* the parts of the earlier Anki tab that stay: four numbers, one chart by day, the forecast, the retention table */
function stTiles(C){
  const i = C.N - 1, x = C.day[i], K = C.K[i], M = C.MT[i], t = C.td, dr = C.dr * 100, w7 = txAgg(C, t - 6, t), p7 = txAgg(C, t - 13, t - 7);
  const tile = (v, unit, label, sub, cls = '') => `<div class="card k ${cls}"><b class="num">${v}${unit ? `<span>${unit}</span>` : ''}</b><span class="eye">${label}</span><small class="axk">${sub}</small></div>`;
  const dayCh = d => d ? `${txDl(d)} за сегодня` : '<span class="mute">за сегодня без изменений</span>';
  return `<div class="sttiles">${(C.KK ? tile(txN(C.KW[i][1]), '/' + txN(C.D.nAll - C.D.kan.length), 'начато слов', `${C.KW[i][1] !== C.KW[i][0] ? txDl(C.KW[i][1] - C.KW[i][0]) + ' · ' : ''}кандзи ${txN(C.KK[i][1])} из ${txN(C.D.kan.length)}${C.KK[i][1] !== C.KK[i][0] ? ' ' + txDl(C.KK[i][1] - C.KK[i][0]) : ''}`) : tile(txN(K[1]), '', 'начато', dayCh(K[1] - K[0]))) + tile(txN(M[1]), '', 'зрелые · от 21 дня', dayCh(M[1] - M[0]))
    + tile(w7.r == null ? '—' : txN(w7.r, 1), w7.r == null ? '' : '%', 'удержание · 7 дней', w7.r != null && p7.r != null ? `${txDl(w7.r - p7.r, 1, false, ' п.п.')} к прошлой неделе` : `цель ${txN(dr)}%`, w7.r == null ? '' : w7.r >= dr ? 'kgood' : w7.r < dr - 10 ? 'kbad' : 'kmid')
    + tile(txN(x.n), '', 'ответов сегодня', `${txDl(x.n - C.ySame)} к этому часу вчера`)}</div>`;
}
function stChart(C){
  const m = AXS.m || 'known', P = AXS.p ?? 30, n = P ? Math.min(P, C.N) : C.N, s = C.N - n, Wd = 900, H = 210, PL = 6, PR = 50, PT = 14, PB = 24, pw = Wd - PL - PR, ph = H - PT - PB, st = pw / n, cx = j => PL + st * (j + .5), dr = C.dr * 100;
  const val = j => { const d = C.day[s + j]; return m === 'known' ? C.KW[s + j][1] : m === 'ans' ? d.n : m === 'min' ? Math.round(d.ms / 6e4) : txRet(d.ry[1] + d.rm[1], d.ry[0] + d.rm[0]); };
  const vals = Array.from({length: n}, (_, j) => val(j)), nn = vals.filter(v => v != null);
  let lo = m === 'ret' ? Math.min(dr - 10, ...nn) : 0, hi = m === 'ret' ? 100 : Math.max(1, ...nn); if (m === 'known' && nn.length) { lo = Math.max(0, Math.min(...nn) - (Math.max(...nn) - Math.min(...nn)) * .15 - 1); hi = Math.max(...nn) + (Math.max(...nn) - lo) * .08 + 1; }
  const Y = v => PT + ph * (1 - (v - lo) / (hi - lo || 1));
  let g = ''; for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g += `<line class="g" x1="${PL}" x2="${Wd - PR}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${Wd - PR + 6}" y="${(Y(v) + 3.5).toFixed(1)}">${txN(v)}${m === 'ret' ? '%' : m === 'min' ? ' мин' : ''}</text>`; }
  const every = Math.max(1, Math.ceil(n / 12)); for (let j = 0; j < n; j++) if ((n - 1 - j) % every === 0) g += `<text x="${cx(j).toFixed(1)}" y="${H - 6}" text-anchor="middle">${txDay(C.d0 + s + j)}</text>`;
  let body = '';
  if (m === 'min') { const bw = Math.max(1, Math.min(26, st * .66));
    vals.forEach((v, j) => { if (!v) return; const hT = v / (hi - lo) * ph; body += `<rect class="bar" x="${(cx(j) - bw / 2).toFixed(1)}" y="${(PT + ph - hT).toFixed(1)}" width="${bw.toFixed(1)}" height="${hT.toFixed(1)}" rx="2"/><text x="${cx(j).toFixed(1)}" y="${(PT + ph - hT - 4).toFixed(1)}" text-anchor="middle">${n <= 31 ? v : ''}</text>`; }); }
  else if (m === 'ans') { const bw = Math.max(1, Math.min(26, st * .66));
    vals.forEach((v, j) => { if (!v) return; const d = C.day[s + j], hA = d.again / (hi - lo) * ph, hT = v / (hi - lo) * ph, x0 = cx(j) - bw / 2;
      body += `<rect class="bar" x="${x0.toFixed(1)}" y="${(PT + ph - hT).toFixed(1)}" width="${bw.toFixed(1)}" height="${(hT - hA).toFixed(1)}" rx="2"/>${hA ? `<rect class="dn" x="${x0.toFixed(1)}" y="${(PT + ph - hA).toFixed(1)}" width="${bw.toFixed(1)}" height="${hA.toFixed(1)}"/>` : ''}`; }); }
  else { if (m === 'ret') body += `<line class="tgt" x1="${PL}" x2="${Wd - PR}" y1="${Y(dr)}" y2="${Y(dr)}"/><text class="tgtt" x="${PL + 4}" y="${Y(dr) - 5}">цель ${txN(dr)}%</text>`;
    let d = '', pen = false; vals.forEach((v, j) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + cx(j).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
    if (m === 'known' && nn.length) body += `<path class="area" d="${d}L${cx(n - 1).toFixed(1)} ${PT + ph}L${cx(vals.findIndex(v => v != null)).toFixed(1)} ${PT + ph}Z"/>`;
    body += `<path class="ln" d="${d}"/>`;
    if (n <= 62) vals.forEach((v, j) => { if (v == null) return; const up = m === 'known' ? C.KW[s + j][1] - C.KW[s + j][0] : 0; body += `<circle class="${up > 0 ? 'cu' : up < 0 ? 'cd' : ''}" cx="${cx(j).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${up ? 3.4 : 2.4}"/>`; }); }
  const sel = AXS.sel && AXS.sel[1] >= C.d0 + s ? [Math.max(AXS.sel[0], C.d0 + s), AXS.sel[1]] : null;
  const band = sel ? `<rect class="selb" x="${(PL + st * (sel[0] - C.d0 - s)).toFixed(1)}" y="${PT}" width="${(st * (sel[1] - sel[0] + 1)).toFixed(1)}" height="${ph}"/>` : '';
  const hit = `<rect class="hitall" x="${PL}" y="${PT}" width="${pw}" height="${ph}"/>`;
  STG = {PL, st, n, s, Wd, H, PT, ph};
  const lastV = vals[n - 1];
  if (sel) { const o = txAgg(C, sel[0], sel[1]), nd = sel[1] - sel[0] + 1;
    var selTot = `<span class="stsel">${txDay(sel[0])} — ${txDay(sel[1])} · ${nd} ${pl(nd, 'день', 'дня', 'дней')}: <span class="mute">${stKn(C, o)} · ответов</span> ${txN(o.n)} <span class="mute">· удержание</span> ${o.r == null ? '—' : txN(o.r, 1) + '%'} <span class="mute">· время</span> ${txN(o.ms / 6e4)} мин <button class="mini" data-a="unsel">сбросить</button></span>`; }
  const tot = sel ? selTot : m === 'known' ? `${txN(lastV)} <span class="mute">${C.KK ? pl(lastV, 'слово', 'слова', 'слов') + ' ' : ''}${txDl(lastV - vals[0])} за ${n} ${pl(n, 'день', 'дня', 'дней')}${C.KK ? ` · кандзи ${txN(C.KK[C.N - 1][1])} ${txDl(C.KK[C.N - 1][1] - C.KK[s][1])}` : ''}</span>`   : m === 'min' ? (() => { const t = nn.reduce((a, v) => a + v, 0), act = nn.filter(v => v > 0).length; return `${txN(t)} мин <span class="mute">за ${n} ${pl(n, 'день', 'дня', 'дней')} · в среднем ${txN(act ? t / act : 0)} мин в день занятий</span>`; })() : m === 'ans' ? `${txN(nn.reduce((a, v) => a + v, 0))} <span class="mute">ответов за ${n} ${pl(n, 'день', 'дня', 'дней')}</span>` : (() => { const o = txAgg(C, C.d0 + s, C.td); return `${o.r == null ? '—' : txN(o.r, 1) + '%'} <span class="mute">за ${n} ${pl(n, 'день', 'дня', 'дней')}</span>`; })();
  return `<section class="card wide stq"><div class="sth"><span class="eye">по дням</span><div class="stctl"><div class="seg">${[['known', 'Начато'], ['min', 'Время'], ['ans', 'Ответы'], ['ret', 'Удержание']].map(([k, l]) => `<button data-m="${k}" aria-pressed="${m === k}">${l}</button>`).join('')}</div>
      <div class="seg">${[[7, 'Неделя'], [30, 'Месяц'], [0, 'Всё']].map(([k, l]) => `<button data-p="${k}" aria-pressed="${P === k}">${l}</button>`).join('')}</div></div></div>
    <p class="axtot num">${tot}</p><div class="chart axc stday"><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="По дням">${band}${g}${body}${hit}</svg><div class="stro" hidden></div><div class="stvl" hidden></div></div>
    <p class="axfoot">Наведи на день — его цифры. Протяни мышью по графику — итоги за выделенные дни.</p></section>`;
}
function stForecast(C){
  const R = Array.from({length: 14}, (_, k) => k ? C.fc[k] || 0 : C.back), top = Math.max(4, ...R.slice(1)) * 1.25, W = 440, H = 170, PB = 22, PT = 16, st = W / 14, bw = st * .62;
  const bars = R.map((v, k) => { const h = Math.min(v, top) / top * (H - PB - PT), x = k * st + (st - bw) / 2;
    return `<g><title>${k ? txDay(C.td + k) : 'сегодня'}: ${v}${k ? '' : `, из них просрочено ${C.backOver}`}</title><rect class="${k ? 'bar' : 'mid'}" x="${x.toFixed(1)}" y="${(H - PB - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>${v ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - PB - h - 4).toFixed(1)}" text-anchor="middle">${v}</text>` : ''}${k % 2 === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle">${k ? txDay(C.td + k) : 'сег.'}</text>` : ''}</g>`; }).join('');
  const s7 = R.slice(1, 8).reduce((a, v) => a + v, 0);
  return `<section class="card stq half"><div class="sth"><span class="eye">прогноз повторений</span><span class="mute">сейчас ${txN(C.back)}${C.backOver ? ` · <span class="tbad">просрочено ${txN(C.backOver)}</span>` : ''} · за неделю ${txN(s7)}</span></div><div class="chart axc"><svg viewBox="0 0 ${W} ${H}">${bars}</svg></div></section>`;
}
function stRetention(C){
  const t = C.td, dr = C.dr * 100, rc = p => p == null ? '' : p >= dr ? 'tok' : p < dr - 10 ? 'tbad' : 'twarn';
  const rows = [['сегодня', t, t], ['вчера', t - 1, t - 1], ['7 дней', t - 6, t], ['30 дней', t - 29, t], ['всё время', C.d0, t]].map(([n, a, b]) => { const o = txAgg(C, a, b), y = txRet(o.ry[1], o.ry[0]), m = txRet(o.rm[1], o.rm[0]);
    return `<tr class="on"><td>${n}</td><td class="num">${txN(o.n)}</td><td class="num ${rc(y)}">${y == null ? '—' : txN(y) + '%'}</td><td class="num ${rc(m)}">${m == null ? '—' : txN(m) + '%'}</td><td class="num ${rc(o.r)}"><b>${o.r == null ? '—' : txN(o.r) + '%'}</b></td></tr>`; }).join('');
  return `<section class="card stq half"><div class="sth"><span class="eye">удержание</span><span class="mute">цель ${txN(dr)}%</span></div><table class="axt"><tr><th></th><th>ответов</th><th>молодые</th><th>зрелые</th><th>всего</th></tr>${rows}</table><p class="axfoot">молодые — слова с интервалом до 21 дня, зрелые — от 21</p></section>`;
}
let STG = null;
function stDayHtml(C, dn){ const j = dn - C.d0, d = C.day[j], k = C.K[j], r = txRet(d.ry[1] + d.rm[1], d.ry[0] + d.rm[0]);
  return `<b>${dayDate(dn).toLocaleDateString('ru', {weekday: 'short', day: 'numeric', month: 'long'})}</b>${C.KK ? `<span>слов <b>${txN(C.KW[j][1])}</b> ${txDl(C.KW[j][1] - C.KW[j][0])}</span><span>кандзи <b>${txN(C.KK[j][1])}</b> ${txDl(C.KK[j][1] - C.KK[j][0])}</span>` : `<span>начато <b>${txN(k[1])}</b> ${txDl(k[1] - k[0]) || ''}</span>`}<span>ответов <b>${d.n}</b>${d.again ? ` · «снова» ${d.again}` : ''}</span><span>удержание <b>${r == null ? '—' : txN(r, 1) + '%'}</b></span><span>новых ${d.nw} · ${txN(d.ms / 6e4)} мин</span>`; }
function stChartBind(){
  const box = $('.stday'), sv = box && $('svg', box), ro = box && $('.stro', box), vl = box && $('.stvl', box), C = txCalc(S.lang); if (!sv || !C || !STG) return;
  const at = e => { const r = sv.getBoundingClientRect(), k = r.width / STG.Wd, x = (e.clientX - r.left) / k; return {k, j: Math.max(0, Math.min(STG.n - 1, Math.floor((x - STG.PL) / STG.st))), x}; };
  let drag = null;
  box.onmousemove = e => { const {k: kv, j} = at(e), k = kv / ((box.getBoundingClientRect().width / box.offsetWidth) || 1), dn = C.d0 + STG.s + j, cx = (STG.PL + STG.st * (j + .5)) * k;   // k in the page's own pixels (it is drawn at --z)
    vl.hidden = ro.hidden = false; vl.style.left = cx + 'px'; vl.style.top = STG.PT * k + 'px'; vl.style.height = STG.ph * k + 'px';
    ro.innerHTML = drag ? (() => { const a = Math.min(drag, dn), b = Math.max(drag, dn), o = txAgg(C, a, b); return `<b>${txDay(a)} — ${txDay(b)}</b><span>${stKn(C, o)}</span><span>ответов <b>${txN(o.n)}</b></span><span>удержание <b>${o.r == null ? '—' : txN(o.r, 1) + '%'}</b></span>`; })() : stDayHtml(C, dn);
    const w = ro.offsetWidth, bw = box.clientWidth; ro.style.left = Math.min(bw - w - 4, Math.max(4, cx + 14 + w > bw ? cx - w - 14 : cx + 14)) + 'px'; ro.style.top = STG.PT * k + 'px'; };
  box.onmouseleave = () => { if (!drag) vl.hidden = ro.hidden = true; };
  box.onmousedown = e => { if (e.button) return; e.preventDefault(); drag = C.d0 + STG.s + at(e).j;
    const up = ev => { removeEventListener('mouseup', up); const b = C.d0 + STG.s + at(ev).j, a = drag; drag = null; AXS.sel = a === b ? null : [Math.min(a, b), Math.max(a, b)]; AXS.sig = ''; stDraw(); };
    addEventListener('mouseup', up); };
}
function stBind(){
  const el = $('.st.axp'); if (!el) return; stChartBind();
  el.onclick = e => { const b = e.target.closest('[data-n],[data-a],[data-m],[data-p]'); if (!b) return;
    if (b.dataset.n != null) { AXS.simN = +b.dataset.n; return stDraw(); }
    if (b.dataset.m != null) { AXS.m = b.dataset.m; AXS.sig = ''; return stDraw(); }
    if (b.dataset.a === 'unsel') { AXS.sel = null; AXS.sig = ''; return stDraw(); }
    if (b.dataset.p != null) { AXS.p = +b.dataset.p; AXS.sel = null; AXS.sig = ''; return stDraw(); }
    if (!TX.busy) txLoad(b.dataset.a === 'full' ? 'full' : 'live'); };
}

/* ---------- other languages ---------- */
{ const m = $('.menu'), hl = $('.menu .hl');
  const to = el => { hl.style.left = el.offsetLeft + 'px'; hl.style.width = el.offsetWidth + 'px'; hl.style.opacity = 1; };
  $$('.lang', m).forEach(el => el.addEventListener('mouseenter', () => to(el)));
  m.addEventListener('mouseleave', () => { hl.style.opacity = 0; }); }
const PC = () => matchMedia('(hover: hover) and (pointer: fine)').matches;   // a computer with a mouse: no language switch there
{ const bw = $('.bw');
  const touch = () => matchMedia('(hover: none)').matches;
  // everywhere (mouse and touch): one click on the name goes home, a second tap within 0.4 s opens the languages
  let lastTap = 0;
  $('.brand', bw).addEventListener('click', e => { if (PC()) return; const now = Date.now();   // computer: the name only goes home
    if (now - lastTap < 400) { e.preventDefault(); e.stopImmediatePropagation(); bw.classList.add('open'); bw.classList.remove('shut'); lastTap = 0; return; } lastTap = now; }, true);
  document.addEventListener('click', e => { if (bw.classList.contains('open') && !$('.brand', bw).contains(e.target)) bw.classList.remove('open'); });
  bw.addEventListener('click', e => { if (e.target.closest('.brand')) return; bw.classList.add('shut'); bw.classList.remove('open'); document.activeElement?.blur(); });
  bw.addEventListener('mouseleave', () => bw.classList.remove('shut')); }
/* German and Japanese reuse the Mandarin site as a template for now: the switch renames the site.
   On bedarev.com/l/ every language has its own address (data-site is set there); on claude.ai it is only a state. */
const LANGS = {zh: 'mandarin', de: 'german', ja: 'japanese'}, LK = Object.keys(LANGS);
const SITE = document.documentElement.dataset.site;
const LBASE = /^\/lang\//.test(location.pathname) ? '/lang/' : '/l/';   // Lang 2.0 lives at /lang/<language>/
/* opened from the iPhone home screen: the app lives at the address it was added from. Moving to /l/german/ would leave it
   (iOS then shows a bar with ✕ and the site's address), so there the language changes without changing the address,
   and the app opens on the language used last. */
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function calm(){ return matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden; }
function setLang(k){
  S.lang = LANGS[k] ? k : 'zh';
  document.title = LANGS[S.lang][0].toUpperCase() + LANGS[S.lang].slice(1);
  $$('.lang[data-lang]').forEach(a => a.classList.toggle('on', a.dataset.lang === S.lang));
}
/* the title rolls letter by letter: the old word leaves upwards, the new one comes from below (or the other way round) */
let brandN = 0;
function brandTo(name, dir){
  const b = $('nav .brand'), me = ++brandN; b.getAnimations().forEach(a => a.cancel());
  if (!dir || calm()) { b.textContent = name; return; }
  const spans = t => [...t].map(c => `<i aria-hidden="true">${c}</i>`).join(''), w0 = b.offsetWidth;
  b.setAttribute('aria-label', name); b.innerHTML = spans(b.textContent);
  $$('i', b).forEach((el, i) => el.animate([{transform: 'none', opacity: 1}, {transform: `translateY(${-115 * dir}%) rotate(${-8 * dir}deg)`, opacity: 0}], {duration: 190, delay: i * 14, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards'}));
  setTimeout(() => { if (me !== brandN) return;
    b.innerHTML = spans(name); const w1 = b.offsetWidth;
    b.animate([{width: w0 + 'px'}, {width: w1 + 'px'}], {duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)'});
    $$('i', b).forEach((el, i) => el.animate([{transform: `translateY(${115 * dir}%) rotate(${8 * dir}deg)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: 520, delay: i * 32, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'backwards'}));
    setTimeout(() => { if (me === brandN) b.textContent = name; }, 560 + name.length * 32);
  }, 230);
}
/* the page (22 Dec 2026): the same motion as on the way from cave. The cards stay where they are, what stood in them goes out, the other language comes in: script #boot, LB.turn */
let switching = false, swN = 0, mapShut = null;
function switchLang(k, push){
  if (!LANGS[k]) return;
  const mv = window.LangWorld?.view; if (mv && k !== S.lang && mv.el.classList.contains('full')) {   // the map over the whole screen folds back into its card first, then the language changes
    if (!mapShut) { const t0 = Date.now(); mv.el.querySelector('.big')?.click(); const go = () => { if (mv.el.classList.contains('full') && Date.now() - t0 < 1500) return setTimeout(go, 30); const [q, p] = mapShut; mapShut = null; if (mv.el.classList.contains('full')) mv.el.remove(); switchLang(q, p); }; setTimeout(go, 30); }
    mapShut = [k, push]; return; }
  if (k === S.lang && !switching) { if (push) { if (location.hash && location.hash !== '#home') location.hash = 'home'; else route(); } return; }
  const dir = LK.indexOf(k) > LK.indexOf(S.lang) ? 1 : -1, me = ++swN, soft = !calm() && !!document.startViewTransition && !!window.LB?.turn && innerWidth > 860, here = !!$('.hello') && app.classList.contains('home');
  window.LB?.stop?.(); clearTimeout(shotT); switching = true; setLang(k); persist(); brandTo(LANGS[k], here ? 0 : dir); hideFly(true); keys(null);
  if (push && !STANDALONE) try { history.pushState(null, '', (SITE ? LBASE + LANGS[k] + '/' : location.pathname + location.search) + (SITE ? '' : '#home')); } catch (e) {}
  else if (push && location.hash && location.hash !== '#home') try { history.replaceState(null, '', location.pathname + location.search + '#home'); } catch (e) {}
  const stay = soft && here && /^#?(home)?$/.test(location.hash), need = k === 'ja' ? Promise.all([loadJa(), loadJg()]) : k === 'de' ? Promise.all([loadDe(), loadDg()]) : Promise.resolve();
  Promise.all([need.catch(() => {}), coverFrom(k), stay ? lqLib().catch(() => {}) : 0]).then(([, cover]) => { if (me !== swN) return;
    const draw = () => { if (me !== swN) return false; switching = false; swUntil = 0; cover(); if (stay) QUIET = true; try { route(stay); } finally { QUIET = false; } first = false; swUntil = Date.now() + 1400; };   // draw first, then hold off background redraws
    if (!stay) { holdWorld = false; return draw(); }
    holdWorld = true; window.LB.turn(dir, draw, () => { if (me === swN) { holdWorld = false; world(k); } });
  });
}
$$('.lang[data-lang]').forEach(a => { const k = a.dataset.lang; a.href = SITE && !STANDALONE ? LBASE + LANGS[k] + '/' : '#home';
  a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); $('.bw').blur?.(); document.activeElement?.blur(); switchLang(k, true); }); });
if (SITE) addEventListener('popstate', () => { const k = LK.find(x => location.pathname.startsWith(LBASE + LANGS[x])); if (k && k !== S.lang) switchLang(k, false); });
setLang((STANDALONE ? S.lang : SITE) || S.lang || 'zh'); brandTo(LANGS[S.lang]);
/* Lang 2.0 (2026-12-21): only the owner (the Patriarch of cave) sees it. One button goes between lang and Lang 2.0 on the
   same language and the same page, to compare them (also Numpad 0 on the computer). Both keep one progress (localStorage). */
{ const OWNER = '6cb182ec-1141-4d99-bff6-c6c9aa7941f2', V2 = /^\/lang\/|\/v2\.html$/.test(location.pathname);
  const owner = () => { if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return true;
    try { const t = JSON.parse(localStorage.getItem('sb-esaapwjyheyfmxcsndjf-auth-token') || 'null'), me = JSON.parse(localStorage.getItem('cave-self') || 'null');
      return !!((t && t.user && t.user.id === OWNER) || (me && me.uid === OWNER)); } catch (e) { return false; } };
  if (owner()) {
    const go = () => { try { V2 ? sessionStorage.setItem('lang1', '1') : sessionStorage.removeItem('lang1'); } catch (e) {}   /* 2.0 is his main version: 1.0 opens only by this switch */
      location.href = (SITE ? (V2 ? '/l/' : '/lang/') + LANGS[S.lang] + '/' : location.pathname.replace(/[^/]*$/, V2 ? '' : 'v2.html')) + location.hash; };
    const w = document.createElement('div'); w.className = 'v2sw'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Версия lang');
    w.innerHTML = `<button aria-pressed="${!V2}">1.0</button><button aria-pressed="${V2}">2.0</button>`;
    w.onclick = e => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-pressed') !== 'true') go(); };
    window.LB?.sw?.remove(); document.body.appendChild(w);
    addEventListener('keydown', e => { if (e.code === 'Numpad0' && !e.target.closest?.('input,textarea,select')) { e.preventDefault(); go(); } });
  } }


// Word List (zh): the ↓ key brings today's plan day to the top, just under the column header; once there, ↓ scrolls as usual
function wlToday(){
  let d; try { d = planCur('zh'); } catch (e) { return false; }   // the plan may still be loading
  const hs = $$('.dh[data-g]'), h = hs.filter(x => +x.dataset.g <= d).pop() || hs[0]; if (!h || !h.offsetParent) return false;
  // whichever box really scrolls in this layout: the list itself, the Word List block, or the whole page
  let sc = h.parentElement;
  while (sc && !(sc.scrollHeight > sc.clientHeight + 2 && (sc === document.documentElement || /(auto|scroll)/.test(getComputedStyle(sc).overflowY)))) sc = sc.parentElement;
  sc = sc || document.scrollingElement || document.documentElement; const page = sc === document.body || sc === document.documentElement;
  // where the day header must stop: under the top bar (page scroll) and under the sticky column header
  let top = page ? 0 : sc.getBoundingClientRect().top;
  const nav = $('nav'); if (page && nav && /sticky|fixed/.test(getComputedStyle(nav).position)) top = Math.max(top, nav.getBoundingClientRect().bottom);
  // the column header counts only where it really sticks: its scrolling box is the one we move
  let lh = $('.lh'), lp = lh?.parentElement; while (lp && lp !== document.documentElement && getComputedStyle(lp).overflowY === 'visible') lp = lp.parentElement;
  if (!lh || !lh.offsetParent || getComputedStyle(lh).position !== 'sticky' || !(lp === sc || (page && (lp === document.body || lp === document.documentElement)))) lh = null;
  if (lh) top += lh.getBoundingClientRect().height + (parseFloat(getComputedStyle(lh).top) || 0);
  const y = Math.round(h.getBoundingClientRect().top - top);
  if (y <= 2) return false;
  sc.scrollTo({top: sc.scrollTop + y, behavior: 'smooth'});
  // when the scroll stops: line it up exactly (the list moves by a few pixels once its header sticks)
  let done = false; const fix = () => { if (done) return; done = true; const t = lh ? lh.getBoundingClientRect().bottom : top, z = Math.round(h.getBoundingClientRect().top - t); if (Math.abs(z) > 1) sc.scrollBy({top: z, behavior: 'instant'}); };
  (sc === document.documentElement ? window : sc).addEventListener('scrollend', fix, {once: true}); setTimeout(fix, 1500);
  return true;
}
addEventListener('keydown', e => { if (e.key !== 'ArrowDown' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || S.lang !== 'zh' || !location.hash.startsWith('#words') || e.target.closest?.('input,textarea,select')) return; if (wlToday()) e.preventDefault(); });
addEventListener('keydown', e => { if (busy || location.hash === '#write' || e.target.closest?.('input,textarea,select')) return; const k = {Numpad7: 'zh', Numpad8: 'de', Numpad9: 'ja'}[e.code]; if (k) { e.preventDefault(); switchLang(k, true); } });   // numpad 7 8 9 = languages (kept on the computer: the user wants it)

/* ---------- settings ---------- */
const pop = $('#pop');
$('#gear').onclick = e => { e.stopPropagation(); if (pop.classList.contains('hide')) { const b = $('#gear').getBoundingClientRect(), n = $('#gear').closest('.hnav')?.getBoundingClientRect() || b, right = Math.max(16, innerWidth - n.right), top = n.bottom + 8; if (b.width && innerWidth > 860) { pop.style.right = right + 'px'; pop.style.top = top + 'px'; pop.style.maxHeight = innerHeight - top - 16 + 'px'; } else pop.removeAttribute('style'); } pop.classList.toggle('hide'); akUI(); };   // opens right under the panel it belongs to
$$('#th button').forEach(b => b.onclick = () => { S.settings.theme = b.dataset.v; S.setAt = Date.now(); theme(); persist(); hideFly(true); });
$$('#gi button').forEach(b => { b.setAttribute('aria-pressed', (b.dataset.v === '1') === (S.settings.girl !== false)); b.onclick = () => setGirl(b.dataset.v === '1'); });
document.addEventListener('click', e => { if (!pop.contains(e.target) && e.target.id !== 'gear') pop.classList.add('hide');
  if (innerWidth <= 860 && fly.classList.contains('on') && !fly.contains(e.target) && !e.target.closest('.row')) hideFly(true); });
document.addEventListener('keydown', e => {
  const h = location.hash.slice(1), inp = e.target.closest?.('input,textarea,select');
  if (e.key === 'Escape') {
    const open = !pop.classList.contains('hide') || fly.classList.contains('on'); pop.classList.add('hide'); hideFly(true); if (open || e.defaultPrevented) return;
    if (inp?.id === 'fq') { if (inp.value) { inp.value = ''; inp.oninput({target: inp}); } else inp.blur(); return; }
    if (inp) return; if (/^(words|lessons|stats|hard)/.test(h)) location.hash = 'home'; else if (/^(jsheet|jmap|pinyin)/.test(h)) location.hash = 'lessons'; return; }
  if (h.startsWith('words') && !inp && !e.ctrlKey && !e.metaKey && !e.altKey && !e.code.startsWith('Numpad') && (e.key === '/' || e.key.length === 1 && /\p{L}/u.test(e.key))) { const q = $('#fq'); if (!q) return; if (e.key === '/') e.preventDefault(); q.focus({preventScroll: true}); q.select(); }
});

/* ---------- прописи: free writing on Chinese practice paper (田字格) over the whole screen ----------
   No checking: you write anywhere, as much as you like. Every cell of the grid you write in counts once for the character
   (S.wr[char], synced). The hint (a faint character in each cell + the stroke order on the left) goes on and off with H. */
const wSel = () => S.wsel?.list || [];
const wChars = () => { const o = []; for (const w of wSel()) for (const c of w) if (/[\u3400-\u9fff]/.test(c) && !o.includes(c)) o.push(c); return o; };
function wPick(h, on){ const L = wSel().filter(x => x !== h); if (on) L.push(h); S.wsel = {list: L, at: Date.now()}; persist(); }
const writeBtn = () => { const n = wChars().length; return `<a class="hardb wrb" href="${n ? '#write' : '#words'}"><i class="off"></i>учить иероглифы${n ? `<b>${n}</b>` : ''}</a>`; };
const WR = {c: null, ink: {}, cur: null, model: null};
let routeCur = '', routeLast = 'home';
function writePage(){
  const lang = S.lang, back = () => { location.hash = routeLast && routeLast !== 'write' ? routeLast : 'home'; };
  if (lang !== 'zh') { location.hash = 'home'; return; }
  if (!CH) { loadChars().then(() => location.hash === '#write' && writePage()); return; }
  const chars = wChars();
  if (!chars.length) {
    show(`<div class="wpe"><div><p>Отметь слова в Word List — их иероглифы появятся здесь.</p><a class="btn main" href="#words">Открыть Word List</a></div></div>`, '', () => keys(e => { if (e.key === 'Escape') back(); }));
    return;
  }
  if (!chars.includes(WR.c)) WR.c = chars[0];
  const st = S.settings, COLS = 10, hint = () => st.wrHint !== false;   // always 10 cells in a row; as many rows as the height holds
  show(`<div class="wp">
    <aside class="wpl"><div class="wpm" id="wpm"><svg class="gr" viewBox="0 0 100 100" preserveAspectRatio="none"><line class="g" x1="50" y1="0" x2="50" y2="100"/><line class="g" x1="0" y1="50" x2="100" y2="50"/></svg><div class="hw" id="wph"></div></div>
      <div class="wpi" id="wpi" title="послушать"></div>
      <div class="wps" id="wps"></div>
      <div class="wpk"><button id="wkh">H подсказка</button> · <button id="wkc">C стереть</button><br><kbd>Ctrl Z</kbd> назад · <kbd>↑ ↓</kbd> знак<br><button id="wke">Esc выход</button></div></aside>
    <div class="wpz" id="wpz"><svg id="wpg"></svg><canvas id="wpc"></canvas></div></div>`, '', () => {
    const Z = $('#wpz'), cv = $('#wpc'), ctx = cv.getContext('2d'), G = $('#wpg');
    let geo = {z: 100, ox: 0, oy: 0, w: 0, h: 0}, drawing = null;
    const ink = () => WR.ink[WR.c] ??= [];
    const cellsOf = L => new Set(L.map(k => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of k.p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return Math.floor((a + b) / 2) + ',' + Math.floor((c + d) / 2); }));
    const cnt = c => (S.wr || {})[c] || 0;
    const bump = (c, d) => { if (!d) return; (S.wr ??= {})[c] = Math.max(0, cnt(c) + d); (S.wrT ??= {})[c] = Date.now(); persist(); list(); };   // wrT: when each count changed (sync keeps the newer)
    function list(){
      $('#wps').innerHTML = chars.map(c => `<button class="wpr ${c === WR.c ? 'on' : ''}" data-c="${c}"><b>${c}</b><span>${esc((CH[c]?.py || [])[0] || '')}</span><em class="${cnt(c) ? 'n' : ''}">${cnt(c)}</em></button>`).join('');
      $$('#wps .wpr').forEach(b => b.onclick = () => pick(b.dataset.c));
    }
    function info(){
      const c = WR.c, w = WORDS.find(x => x.h.includes(c));
      $('#wpi').innerHTML = `<b>${esc((CH[c]?.py || []).join(', '))}</b><span>${esc(CH[c]?.def || '')}</span>${w && w.h !== c ? `<span>${esc(w.h)} · ${esc(w.p)} · ${esc(w.e)}</span>` : ''}`;
      $('#wpi').onclick = () => { const ww = WORDS.find(x => x.h === c) || w; if (ww) sayW(ww.h); };
      try { WR.model?.pauseAnimation(); } catch (e) {} $('#wph').innerHTML = ''; $('#wpm').style.visibility = hint() ? '' : 'hidden';
      if (window.HanziWriter && CH[c] && hint()) { const el = $('#wph'), z = el.clientWidth || 190, cs = getComputedStyle(document.documentElement);
        WR.model = HanziWriter.create(el, c, {width: z, height: z, padding: z * .08, showCharacter: false, showOutline: true, outlineColor: cs.getPropertyValue('--line').trim(), strokeColor: cs.getPropertyValue('--ink').trim(),
          strokeAnimationSpeed: 1, delayBetweenStrokes: 220, delayBetweenLoops: 1600, charDataLoader: (ch, ok) => ok({strokes: CH[ch].s, medians: CH[ch].m, radStrokes: CH[ch].r})});
        WR.model.loopCharacterAnimation(); }
      $('#wkh').classList.toggle('off', !hint());
    }
    function grid(){
      const R = Z.getBoundingClientRect(), pad = 16, z = Math.floor((R.width - 2 * pad) / COLS), rws = Math.max(1, Math.floor((R.height - 2 * pad) / z));
      geo = {z, w: R.width, h: R.height, ox: Math.round((R.width - COLS * z) / 2), oy: Math.round((R.height - rws * z) / 2), rws};
      const c = WR.c, hex = c.codePointAt(0).toString(16); if (CH[c]) symbol(c);
      const hk = !hint() ? '' : CH[c] ? `<use class="k" href="#c${hex}" x="${z * .08}" y="${z * .08}" width="${z * .84}" height="${z * .84}"/>` : `<text class="k" x="${z / 2}" y="${z * .8}" font-size="${z * .78}" text-anchor="middle">${esc(c)}</text>`;
      G.innerHTML = `<defs><pattern id="wpp" x="${geo.ox}" y="${geo.oy}" width="${z}" height="${z}" patternUnits="userSpaceOnUse">${hk}<line class="g" x1="${z / 2}" y1="0" x2="${z / 2}" y2="${z}"/><line class="g" x1="0" y1="${z / 2}" x2="${z}" y2="${z / 2}"/><rect class="b" x="0" y="0" width="${z}" height="${z}"/></pattern></defs><rect x="${geo.ox}" y="${geo.oy}" width="${COLS * z}" height="${geo.rws * z}" fill="url(#wpp)"/><rect class="b" x="${geo.ox}" y="${geo.oy}" width="${COLS * z}" height="${geo.rws * z}"/>`;
      const dpr = devicePixelRatio || 1; cv.width = Math.round(R.width * dpr); cv.height = Math.round(R.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    }
    const X = x => geo.ox + x * geo.z, Y = y => geo.oy + y * geo.z;
    function seg(k, i){   // one piece of a stroke: a smooth curve through the midpoints, width from the pen's pressure
      const P = k.p, a = P[i - 1], b = P[i], z = geo.z, base = Math.max(1.6, z * .026);   // a pen line, not a brush
      ctx.lineWidth = Math.max(1.2, base * (k.pen ? .5 + b[2] : 1));
      ctx.beginPath();
      if (i === 1) ctx.moveTo(X(a[0]), Y(a[1])); else { const o = P[i - 2]; ctx.moveTo(X((o[0] + a[0]) / 2), Y((o[1] + a[1]) / 2)); }
      ctx.quadraticCurveTo(X(a[0]), Y(a[1]), X((a[0] + b[0]) / 2), Y((a[1] + b[1]) / 2)); ctx.stroke();
    }
    function dot(k){ const a = k.p[0]; ctx.beginPath(); ctx.arc(X(a[0]), Y(a[1]), Math.max(.9, geo.z * .013), 0, 7); ctx.fill(); }
    function paint(){
      ctx.clearRect(0, 0, geo.w, geo.h); const col = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const k of ink()) { if (k.p.length < 2) dot(k); for (let i = 1; i < k.p.length; i++) seg(k, i); }
    }
    const pt = e => { const R = cv.getBoundingClientRect(); return [(e.clientX - R.left - geo.ox) / geo.z, (e.clientY - R.top - geo.oy) / geo.z, e.pressure || .5]; };
    cv.onpointerdown = e => { if (e.button > 0) return; e.preventDefault(); cv.setPointerCapture(e.pointerId);
      drawing = {p: [pt(e)], pen: e.pointerType === 'pen'}; ink().push(drawing); paint(); };
    cv.onpointermove = e => { if (!drawing) return; for (const ev of (e.getCoalescedEvents?.() || [e])) { const q = pt(ev), l = drawing.p[drawing.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) * geo.z < 1.2) continue; drawing.p.push(q); seg(drawing, drawing.p.length - 1); } };
    const up = () => { if (!drawing) return; const L = ink(), before = cellsOf(L.slice(0, -1)).size; drawing = null; bump(WR.c, cellsOf(L).size - before); };
    cv.onpointerup = up; cv.onpointercancel = up;
    function pick(c){ if (!c || c === WR.c) return; WR.c = c; list(); info(); grid(); $('.wpr.on')?.scrollIntoView({block: 'nearest'}); }
    const undo = () => { const L = ink(); if (!L.length) return; const before = cellsOf(L).size; L.pop(); bump(WR.c, cellsOf(L).size - before); paint(); };
    const clear = () => { WR.ink[WR.c] = []; paint(); };   // what was written stays counted
    const toggleHint = () => { st.wrHint = !hint(); S.setAt = Date.now(); persist(); info(); grid(); };
    $('#wkh').onclick = toggleHint; $('#wkc').onclick = clear; $('#wke').onclick = back;
    keys(e => {
      if (e.key === 'Escape') { e.preventDefault(); back(); return; }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyH') toggleHint();
      else if (e.code === 'KeyC' || e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); clear(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); pick(chars[chars.indexOf(WR.c) + 1]); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); pick(chars[chars.indexOf(WR.c) - 1]); }
    });
    const ro = new ResizeObserver(() => { if (!Z.isConnected) return ro.disconnect(); grid(); }); ro.observe(Z);
    list(); info(); grid();
  });
}
/* ---------- router ---------- */
let swUntil = 0, swDefer = null;
const tabs = tab => $$('nav a[data-tab],.hnav a[data-tab]').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
function route(silent){
  bgStale = false;   // the new page is drawn from the current data anyway
  document.body.classList.toggle('sess', location.hash === '#s' || (location.hash.startsWith('#t-') && !DESK()));   // computer: the topic page keeps the menu
  document.body.classList.toggle('wfull', location.hash === '#write');   // прописи: the whole screen
  window.LB?.ground?.(!document.body.matches('.sess,.wfull'));
  if (!PLAN || switching) return;
  if (silent && Date.now() < swUntil) return;   // the switch has just drawn this language with its data: a second redraw would only restart the animations
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  if (h !== routeCur) { routeLast = routeCur; routeCur = h; }   // Esc on the прописи goes back where you came from
  const tab = /^(lesson|pinyin|review|start|s$|t-|jsheet|jmap)/.test(h) ? 'lessons' : h.startsWith('words') ? 'words' : h.startsWith('stats') ? 'stats' : h;
  tabs(tab); if (h === 'home' && routeLast === 'map' && !silent && $('#wslot')) return;   // the map closed: the home page is still there
  keys(null); busy = false; hideFly(true);
  if (silent) { first = true; curSec = ''; }
  if (h.startsWith('words')) return wordlist(h.split('-')[1]);
  if (h === 'lessons') return gToday();
  if (h.startsWith('lesson-')) { location.replace('#t-' + h.slice(7)); return; }
  if (h === 'review' || h === 'start') { location.replace('#s'); return; }
  if (h.startsWith('t-')) return gTopicPage(h.slice(2));
  if (h === 's') return gSession();
  if (h === 'jsheet') return jgSheet();
  if (h === 'jmap') return jgMap();
  if (h === 'pinyin') return pinyin();
  if (h === 'stats') return stAnki();
  if (h === 'stats-anki') { location.replace('#stats'); return; }
  if (h === 'lq') return lqPage();
  if (h === 'map') return silent ? home() : mapPage();
  if (h === 'hard') return hardPage();
  if (h === 'write') return writePage();
  home();
}
const FROM = !!window.LB?.from;
addEventListener('hashchange', () => route());
const getJ = (u, n = 0) => fetch(u, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 600 * (n + 1))).then(() => getJ(u, n + 1)); });   // a short break in the network is not a dead page: three more tries
Promise.all(['/l/data/plan.json', '/l/data/words.json', '/l/data/lessons.json', '/l/data/pinyin.json', '/l/audio/map.json', '/l/data/zh_topics.json'].map(u => getJ(u)))
  .then(([p, w, l, pin, am, zt]) => { PLAN = p; WORDS = w.words; LES = l.lessons; PIN = pin; AMAP = am; buildZT(zt);
    const need = S.lang === 'ja' ? [loadJa(), loadJg()] : S.lang === 'de' ? [loadDe(), loadDg()] : [];   // the language on screen loads before the first paint
    migrateTime(); phonPast(); try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {}
    if (FROM) need.push(Promise.race([Promise.all([lqLib(), worldJs()]), new Promise(r => setTimeout(r, 1800))]));   // its pieces first, so nothing comes in later
    Promise.all(need).catch(() => {}).then(() => window.LB?.stop ? window.LB.air : 0).then(() => { if (FROM && /^#?(home)?$/.test(location.hash)) { QUIET = true; try { route(); } finally { QUIET = false; } first = false; window.LB.panel?.(); } else route(); loadChars(); loadJa(); loadDe(); const sync = () => { akSync(); stSync(); };
      if (document.prerendering) document.addEventListener('prerenderingchange', () => setTimeout(sync, 900), {once: true}); else if (FROM) setTimeout(sync, 700); else sync(); /* a page that was not prepared ahead is ready in the middle of the flight: it draws itself only when the cards have landed; cave prepares three pages ahead: Anki is asked only by the one that is opened, when its panel has settled */ }); })
  .catch(() => { app.innerHTML = '<p class="mute" style="text-align:center;margin-top:30vh">Не удалось загрузить данные. <a href="#" onclick="location.reload();return false" style="color:var(--ink);text-decoration:underline;text-underline-offset:3px">Обновить страницу</a></p>'; });
})();
