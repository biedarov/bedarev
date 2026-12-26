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
    get duration() { return el ? el.duration || 0 : dur; },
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
        node = c.createBufferSource(); node.buffer = buf; node.connect(c.destination); dur = buf.duration; a.buf = buf;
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
    R.push({id: 'a2', t: 'Anki · новые слова', man: !w, go: '#words', done: w ? left === 0 : tickOn(lang, 'a2'), note: w ? (left ? 'осталось ' + left : 'готово') : ''});
    if (lang === 'ja' && A && (A.kNew || A.kIntro)) R.push({id: 'a3', t: 'Anki · новые кандзи', done: A.kLeft != null ? !A.kLeft : !A.kNew, note: A.kLeft ? 'осталось ' + A.kLeft : A.kLeft === 0 || !A.kNew ? 'готово' : ''});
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
const SCR = '.panel,.gk,.st';
const refresh = () => {
  const now = performance.now(), left = Math.max($('.jah') ? Math.max(introEnd, window.LB?.end || 0) : 0, MV.until) - now; if (left > 0) { clearTimeout(introT); introT = setTimeout(() => refresh(), left + 20); return; }   // never into the middle of the animations
  const els = () => [document.documentElement, document.body, ...app.querySelectorAll(SCR)];   // the page itself may scroll as html or as body
  const sc = els().map(e => e.scrollTop), hash = location.hash;
  QUIET = true; try { route(true); } finally { QUIET = false; }
  const back = () => { if (location.hash !== hash) return; els().forEach((e, i) => { if (sc[i] && !e.scrollTop) e.scrollTop = sc[i]; }); };   // only where the redraw reset it, never against your own scrolling
  back(); requestAnimationFrame(back); setTimeout(back, 60); setTimeout(back, 450);   // the page may be painted later (view transition, 400 ms safety net)
};
let lastHtml = '', lastCls = '', lastLang = document.querySelector('#app .jah') ? document.documentElement.dataset.site || S.lang : '';
/* the home page drawn again (its picture after a reload, new Anki data): what is the same stays untouched, so nothing can blink. The insides of the map, LQ, the panel's place and the girl are never touched here */
function morph(a, b){
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.id === 'wslot' || a.id === 'hslot' || a.id === 'lqk') return; if (a.classList.contains('peek')) { if (a.className !== b.className) a.replaceWith(b); return; }
  const ring = a.classList.contains('pr'); for (const x of [...a.attributes]) if (!b.hasAttribute(x.name) && !(ring && x.name === 'style')) a.removeAttribute(x.name);
  for (const x of [...b.attributes]) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  const A = [...a.childNodes].filter(n => !n.classList?.contains('mshot')), N = [...b.childNodes]; N.forEach((n, i) => A[i] ? morph(A[i], n) : a.append(n)); A.slice(N.length).forEach(n => n.remove());
}
/* ---------- motion ---------- things come one after another, the nearest to the finger first */
const MV = {ms: {} /* how long a page took to be built */, at: null, page: '', until: 0, word: 0, rows: 0}, MVE = 'cubic-bezier(.2,.75,.25,1)';
addEventListener('pointerdown', e => { MV.at = [e.clientX, e.clientY, performance.now()]; }, true); addEventListener('keydown', () => { MV.at = null; }, true);
/* which page it is: only a change of it is a turn, a new topic on the same page is not */
const mvKey = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'home'; return /^(t-|lesson)/.test(h) ? S.lang === 'ja' || h === 'lessons' ? 'lessons' : 't' : h === 'hard' ? 'stats' : h === 'map' ? 'home' : h.split('-')[0]; };
/* the blocks of a page: they stand ready and unseen, the function that is given back lets them go */
function mvCome(els, {dy = 26, wait = 50, span = 220, dur = 640} = {}){
  if (calm()) return () => {}; const p = MV.at && performance.now() - MV.at[2] < 1500 ? MV.at : [innerWidth * .72, 60];
  const L = els.map(e => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width && b.top < innerHeight).map(([e, b]) => [e, Math.hypot((b.left + b.right) / 2 - p[0], (b.top + b.bottom) / 2 - p[1])]), a = Math.min(...L.map(x => x[1])), z = Math.max(...L.map(x => x[1]), a + 1);
  const A = L.flatMap(([e, d]) => { const t = {delay: wait + span * (d - a) / (z - a), fill: 'backwards'}; return [e.animate([{opacity: .003}, {opacity: 1}], {...t, duration: dur * .45, easing: 'linear'}), e.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {...t, duration: dur, easing: MVE})]; });
  A.forEach(x => x.pause()); MV.until = performance.now() + wait + span + dur + 200; let gone = false; const go = () => { if (!gone) { gone = true; A.forEach(x => x.play()); } }; setTimeout(go, 600); return go; }
const mvBlocks = () => { const h = app.querySelector('.jah'), L = h ? [...h.querySelectorAll('.hello h1,.hello .today>:not(#hslot),.me,.board .top,.mshot,.wslot,.lqk,.tcol>.card'), ...h.children].filter(e => !e.matches('.hello,.board')) : [...app.querySelectorAll('.card,.sxhd,.gtop1')].filter(e => !e.parentElement.closest('.card') && !e.matches('.in,.pop')); return L.length || mvKey() === 'lq' ? L : [...app.children]; };
/* small things in a row: the parts of a word, the rows of a list */
function mvIn(els, {dy = 10, step = 26, max = 210, dur = 380, wait = 0, from = 0} = {}){ if (!calm()) els.forEach((e, i) => e.animate([{opacity: from, transform: `translateY(${dy}px)`}, {opacity: 1, transform: 'none'}], {duration: dur, delay: wait + Math.min(i * step, max), easing: MVE, fill: 'backwards'})); }
function mvRows(box, sel){ if (!box) return; const b = box.getBoundingClientRect(); mvIn($$(sel, box).map(e => [e, e.getBoundingClientRect()]).filter(([, q]) => q.height && q.bottom > b.top && q.top < b.bottom).sort((x, y) => x[1].top - y[1].top || x[1].left - y[1].left).map(x => x[0]), {dy: 8, step: 11, max: 190, dur: 340, from: .3}); }
const mvBars = (box, wait = 0) => { if (box && !calm()) $$('i', box).forEach((e, i) => e.animate([{transform: 'scaleY(0)'}, {transform: 'none'}], {duration: 640, delay: wait + i * 7, easing: MVE, fill: 'backwards'})); }, mvFirst = box => { if (!box || box.dataset.in || QUIET) return; box.dataset.in = 1; mvBars(box, MV.until > performance.now() ? 240 : 0); };
const mvWord = B => { const t = performance.now(), quick = t - MV.word < 170; MV.word = t; if (quick) return; mvIn([...$$('.wq,.wv-cl>b,.wv-d>b,.wv-p>*,.wv-m>span,.wv-o', B), ...(B.lastElementChild?.matches('svg,.tw') ? [B.lastElementChild] : [])], {step: 18, max: 130, from: .18}); mvIn($$('#wex .wx'), {wait: 40, step: 28, max: 140, from: .18}); };   // an arrow key held down: the words only change
const mvPop = e => { if (e && !calm()) e.animate([{transform: 'scale(.4)'}, {transform: 'scale(1.18)', offset: .55}, {transform: 'none'}], {duration: 340, easing: 'ease-out'}); };
/* the chosen one in a switch: its ground slides over from the place where it was before */
const GL = new Map();
function glide(){
  const seen = new Set(); for (const c of $$('.sw,.seg,.hnav')) { if (c.closest('#ff,.gw-q') || c.id === 'ff') continue; const a = [...c.children].find(e => e.matches('.on,[aria-selected=true],[aria-pressed=true],[aria-current=page]')); if (!a || !a.offsetWidth) continue;
    const k = c.id || (c.matches('.hnav') ? 'hnav' : c.className + (c.getAttribute('aria-label') || '')), n = [a.offsetLeft, a.offsetTop, a.offsetWidth, a.offsetHeight], o = GL.get(k); seen.add(k); GL.set(k, n);
    if (!o || QUIET || calm() || Math.abs(o[0] - n[0]) < 2 || Math.abs(o[1] - n[1]) > 2) continue; c.querySelector(':scope>i.gls')?.remove(); c.classList.remove('gliding'); c.classList.add('glr');
    const st = getComputedStyle(a), g = document.createElement('i'); g.className = 'gls'; g.setAttribute('aria-hidden', 'true'); Object.assign(g.style, {left: n[0] + 'px', top: n[1] + 'px', width: n[2] + 'px', height: n[3] + 'px', borderRadius: st.borderRadius, background: st.backgroundColor, boxShadow: st.boxShadow}); const ink = st.color, old = [...c.children].find(e => e !== a && Math.abs(e.offsetLeft - o[0]) < 3 && e !== g), mute = getComputedStyle(old || a).color;
    c.append(g); c.classList.add('gliding'); a.animate([{color: mute}, {color: ink}], {duration: 220, easing: 'ease-in'}); old?.animate([{color: ink}, {color: mute}], {duration: 220, easing: 'ease-out'}); const m = g.animate([{transform: `translateX(${o[0] - n[0]}px)`, width: o[2] + 'px'}, {transform: 'none', width: n[2] + 'px'}], {duration: 380, easing: MVE}); m.onfinish = m.oncancel = () => { g.remove(); if (c.querySelector(':scope>i.gls')) return; c.classList.remove('gliding'); void a.offsetWidth; c.classList.remove('glr'); }; }
  for (const k of [...GL.keys()]) if (!seen.has(k)) GL.delete(k); }
for (const t of ['click', 'keyup']) document.addEventListener(t, () => requestAnimationFrame(glide));
/* cubic-bezier(.45,.05,.35,1) in numbers */
const WV = p => { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (1.35 * (1 - m) ** 2 * m + 1.05 * (1 - m) * m * m + m ** 3 < p) a = m; else b = m; } return .15 * (1 - a) ** 2 * a + 3 * (1 - a) * a * a + a ** 3; };
/* day and night: the other light spreads as the same soft wave from the button he pressed. The old page is a still picture on top, the wave opens it */
function themeTo(v, b){
  const H = document.documentElement, set = () => { S.settings.theme = v; S.setAt = Date.now(); theme(); persist(); if (wlOn() && WLC) { $('#wbig').dataset.k = ''; wlShow(WLC, false, true); } }; if ((H.dataset.theme || 'dark') === v || calm() || !document.startViewTransition) return set();
  const q = b?.getBoundingClientRect(), x = q?.width ? (q.left + q.right) / 2 : innerWidth / 2, y = q?.width ? (q.top + q.bottom) / 2 : 0, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); H.classList.add('vth'); H.style.setProperty('--wx', Math.round(x) + 'px'); H.style.setProperty('--wy', Math.round(y) + 'px'); H.style.setProperty('--wd', 2 * Math.ceil(R / 8) + 'px'); window.LB?.ground?.(false); MV.until = performance.now() + 900; if (window.LB) window.LB.hush = performance.now() + 900;
  const me = MV.th = {}, vt = document.startViewTransition(() => { set(); H.style.viewTransitionName = 'day'; }), no = () => { if (MV.th !== me) return; H.classList.remove('vth'); H.style.viewTransitionName = ''; window.LB?.ground?.(!document.body.matches('.sess,.wfull')); }; vt.finished.then(no, no); vt.updateCallbackDone.catch(() => {}); vt.ready.then(() => { const N = 288, K = Array.from({length: N + 1}, (_, i) => Math.max(.012, (-40 + (1.165 * R + 40) * WV(i / N)) / (.11 * R))), run = (k, e) => H.animate(K.map(v => ({transform: `scale(${k(v)})`})), {duration: 720, fill: 'both', pseudoElement: `::view-transition-${e}(day)`}); H.animate([{opacity: 0}, {opacity: 1}], {duration: 200, easing: 'ease-in', fill: 'both', pseudoElement: '::view-transition-group(day)'});   /* so many steps that the picture inside stands still to a tenth of a pixel */ run(v => v, 'group'); run(v => 1 / v, 'new'); }, () => {}); }
/* the sheet of the writing page: what stood there goes out softly instead of vanishing */
function mvGhost(els){ if (calm() || !els[0]) return; const g = document.createElement('div'); g.className = 'mvg'; for (const e of els) { const c = e.cloneNode(true); if (e.tagName === 'CANVAS') { c.id = ''; if (e.width) c.getContext('2d').drawImage(e, 0, 0); } else { c.innerHTML = e.innerHTML.replaceAll('wpp', 'wppg'); } g.append(c); } els[0].parentNode.append(g);
  g.animate([{opacity: 1}, {opacity: 0}], {duration: 300, easing: 'ease', fill: 'forwards'}).onfinish = () => g.remove(); }
/* the page of the LQ: the dot walks to its place, the bars grow; after a change both go on from where they stood */
function lqMove(el, was, from, o){ if (calm()) return; if (!was && MV.vt) mvCome($$('.card', el), {wait: 0})(); const T = performance.now(); $$('.br u', el).forEach((u, i) => { const n = u.closest('.lrw,.rrw')?.firstElementChild.textContent.split(',')[0] + (u.closest('.card')?.querySelector('.hd b')?.textContent || ''), w = parseFloat(u.style.width) || 0, a = was ? was[n] ?? 0 : 0; if (w && Math.abs(a - w) > .3) u.animate([{transform: `scaleX(${a / w})`}, {transform: 'none'}], {duration: was ? 620 : 900, delay: was ? 0 : 160 + i * 28, easing: MVE, fill: 'backwards'}); });
  const v = $('.lqb svg', el); if (!v || was && Math.abs(from - o.lq) < .05) return; const b = v.viewBox.baseVal; v.dataset.d = JSON.stringify({w: b.width, h: b.height, x1: +v.dataset.x1, lq: o.lq, pb: 30, pt: 26, up: 34, from: was ? from : 52}); window.LB.lqRun(v.parentNode, T + (was ? 0 : 120)); }
const lqBars = el => Object.fromEntries($$('.br u', el).map(u => [u.closest('.lrw,.rrw')?.firstElementChild.textContent.split(',')[0] + (u.closest('.card')?.querySelector('.hd b')?.textContent || ''), parseFloat(u.style.width) || 0]));
function show(html, cls = '', after, sec = ''){
  curSec = sec;
  if (QUIET && html === lastHtml && cls === lastCls) return;   // a background sync brought nothing new for this page: leave it alone
  lastHtml = html; lastCls = cls;
  let painted = false;
  const P = MV.turn; if (P) { if (QUIET) P.run(); else { clearTimeout(P.t); MV.turn = null; if (P.key === 'stats' && mvKey() !== 'stats') SX.wait = null; } }   // he pressed on before the page before had come: that one is not built at all
  const had = MV.page, turn = !QUIET && (!!P || mvKey() !== had); MV.page = mvKey(); if (had && turn) first = false; let come = null;
  const paint = () => { if (painted) return; painted = true; const hn = $('.hnav'), nv = $('nav');
    if (QUIET && cls === 'home' && lastLang === S.lang && $('.jah', app) && hn.parentNode.id === 'hslot') { const o = document.createElement('div'); o.innerHTML = html; app.className = 'home still'; const f = o.firstElementChild; f.normalize(); app.firstElementChild.normalize(); morph(app.firstElementChild, f); return after?.(); }
    lastLang = cls === 'home' ? S.lang : ''; if (hn.parentNode !== nv) nv.insertBefore(hn, nv.lastElementChild);
    const girl = (QUIET || app.classList.contains('wait')) && $('.peek'); app.className = cls; app.classList.toggle('still', QUIET); app.innerHTML = html; if (girl) { const g = $('.peek'); if (g && g.className === girl.className) g.replaceWith(girl); }   /* the same picture element stays: a new one would blink */ const slot = $('#hslot'); if (slot) slot.appendChild(hn); document.body.classList.toggle('athome', !!slot); after?.(); glide(); if (come) come.go = mvCome(mvBlocks()); };
  if (QUIET) return paint();   // a background redraw: no cross-fade, no animations
  if (first || !document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { first = false; P?.out.forEach(a => a.cancel()); return paint(); }
  if (turn && innerWidth > 860) { come = {}; MV.vt = {}; const now = performance.now(), hn = $('.hnav'); MV.until = now + 1150; if (window.LB) window.LB.hush = now + 950;   // the map's air waits, the blocks need the video card
    const out = P?.out || [app, ...(cls === 'home' && hn.parentNode.id !== 'hslot' ? [hn] : [])].map(e => e.animate([{opacity: 1}, {opacity: 0}], {duration: 110, easing: 'linear', fill: 'forwards'})), at = P?.at ?? now;
    const me = MV.turn = {key: mvKey(), out, at, run: () => { clearTimeout(me.t); if (MV.turn === me) MV.turn = null; const t = performance.now(); try { paint(); } finally { out.forEach(a => a.cancel()); } MV.ms[me.key] = performance.now() - t; requestAnimationFrame(() => requestAnimationFrame(() => come.go?.())); }}; me.t = setTimeout(me.run, Math.max(0, at + Math.max(16, 104 - (MV.ms[me.key] ?? 40)) - now)); return; }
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
/* the kept pictures of the home page follow the switch at once, in every language: else she would stand there at the next visit and go only when the real page comes */
function shotGirl(on){ for (const k of LK) try { const n = 'lcm-shot-' + k, o = JSON.parse(localStorage.getItem(n)); if (!o?.html) continue; const d = document.createElement('template'); d.innerHTML = o.html; const t = d.content.querySelector('.card.top'); if (!t) continue;
  t.querySelector('.peek')?.remove(); t.classList.toggle('nogirl', !on); if (on) t.insertAdjacentHTML('afterbegin', `<div class="peek ${k}" aria-hidden="true"><div class="pk up"><img src="${GIRL[k]}" alt="" decoding="sync"></div></div>`); o.html = d.innerHTML; localStorage.setItem(n, JSON.stringify(o)); } catch (e) {} }
function setGirl(on){
  shotGirl(on);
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
    <div class="day"><h1 class="num">День ${cur}<span>/${LP()[lang].days}</span></h1><p class="mute" style="margin-top:8px">${P.date}${debt > 0 ? ` · <span class="tbad">долг ${debt} ${pl(debt, 'день', 'дня', 'дней')}</span>` : ''}</p><div class="hbs">${hardBtn(lang)}${lang === 'zh' ? writeBtn() : ''}</div>
</div>
    <div class="tasks">${ph.length ? `<div class="grp"><div class="gh"><span class="eye">фонетика</span></div>${ph.map(row).join('')}</div>` : ''}
      <div class="grp"><div class="gh"><span class="eye">лексика</span></div>${lexRows(lang).map(row).join('')}</div>
      <div class="grp q"><div class="gh"><span class="eye">${next.length || rv ? 'грамматика на очереди' : 'грамматика'}</span></div>
      ${next.length || rv ? rv + next.map(([t, k]) => { const c = m.cards[t.id]; return `<a class="task" href="#t-${t.id}"><span class="gc ${c ? memClass(memOf(c)) : ''}" style="flex:none"></span><b>${rich(t.t)}</b><span class="r">${k === 'новая' ? '' : `<span>${k}${c ? ' · ' + pct(memOf(c)) + '%' : ''}</span>`}</span></a>`; }).join('')
        : `<div class="task done"><span class="chk">${I.chk}</span><b>Грамматика готова</b><span class="r"><span>${learnedN(lang)} из ${gTopics(lang).length}</span></span></div>`}</div></div></section>`;
}
/* the world: one started word = one open cell; the script comes only when it is needed */
const WORLD = '/lang/world/', WORLD_V = 75; let worldP = null; const worldJs = () => worldP ??= new Promise((ok, no) => { const c = document.createElement('script'); c.src = WORLD + 'world.js?v=' + WORLD_V; c.onload = ok; c.onerror = no; document.head.append(c); });
function world(lang = S.lang){
  const s = $('#wslot'); if (!s || lang === 'ja' && !JA || lang === 'de' && !DE || !s.offsetWidth) return;   // hidden in a narrow window: comes with the resize
  worldJs().then(() => LangWorld.mount(s, wordStats(lang).known, lang, () => !!COVER)).then(v => { if (!v) return; if (COVER) uncover(v); else v.wake(); if (wantMap) { wantMap = false; growMap(v); } }).catch(() => { worldP = null; });
}
/* The way from cave (22 Dec, the owner: «просто cave и моментально картинка lang»). Every visit to the home page leaves a picture of it in this browser
   (lcm-shot-<language>: its HTML and the drawn map); script #boot puts it up before the first paint, the real page takes its place without a change. */
let COVER = window.LB?.cover || null, coverJw = null, shotT = 0, wantMap = false;
const SHOT_V = window.LB?.v || '';
function coverMap(){ const s = $('#wslot'); if (!COVER || !s) return; coverJw ??= window.LB.jw; if (COVER.nextSibling !== s) s.before(COVER); s.classList.add('cover'); if (coverJw && !s.firstChild) s.append(coverJw); }
function uncover(v, now){ const t0 = Date.now(), c0 = COVER; let n = 0; const go = () => { if (!COVER || COVER !== c0) return; if (document.prerendering) return document.addEventListener('prerenderingchange', () => setTimeout(go, 60), {once: true});
    if (!now && ($('.bfly') || c0.src && performance.now() < (window.LB?.end || 0)) || document.documentElement.classList.contains('mo')) { n = 0; return setTimeout(go, 60); }
    if ((v.loading() || n < 3) && Date.now() - t0 < (c0.src ? 20000 : 9000) + (window.LB.act || 0)) { n = v.loading() ? 0 : n + 1; return setTimeout(go, 16); }
    const s = $('#wslot'), c = COVER; COVER = coverJw = null; if (!s) return c.remove(); s.classList.toggle('bare', !c.src); s.classList.add('lit');
    Promise.all($$('canvas', s).flatMap(x => x.getAnimations()).map(a => a.finished.catch(() => {}))).then(() => { c.remove(); s.classList.remove('cover', 'lit', 'bare'); v.wake(); shotLater(1500); }); }; go(); }   // the picture goes when the living map has really come up, not by the clock
/* the other language: its last picture of the map stands in the card at once, the living map takes its place when it is ready */
function coverOf(k){ let s = null; try { s = JSON.parse(localStorage.getItem('lcm-shot-' + k)); } catch (e) {}   // a picture of an older version of the page is good enough for the map
  const t = s && s.html ? new DOMParser().parseFromString(s.html, 'text/html') : null, im = t?.querySelector('.mshot'), jw = t?.querySelector('.wslot .jw'), c = im ? document.importNode(im, true) : document.createElement('div'); if (!im) c.className = 'mshot blank';
  if (im && s.css && !$('#jw-css,#jw-css0')) { const e = document.createElement('style'); e.id = 'jw-css0'; e.textContent = s.css; document.head.append(e); }   // the look of its buttons, before world.js brings it
  return {k, im, set: () => { COVER = c; coverJw = im && jw ? document.importNode(jw, true) : null; }, seen: () => im ? Promise.race([c.decode().catch(() => {}), new Promise(r => setTimeout(r, 200))]) : null}; }
let PRE = null;   // the picture made ready while the page was loading
const coverNow = k => { const p = PRE?.k === k ? PRE : coverOf(k); PRE = null; return p.set; };
const mapHere = k => !!window.LangWorld?.ready?.(k), primeMap = k => { try { if (LANGS[k] && innerWidth > 860) window.LangWorld?.prime(k, k === 'ja' && !JA || k === 'de' && !DE ? null : wordStats(k).known); } catch (e) {} };   // the living map is ready: it needs no picture
async function coverFrom(k){ COVER = coverJw = null; if (window.LB) window.LB.jw = null; const p = coverOf(k); await p.seen(); return p.set; }
const mapSoon = (k, ms = 260) => new Promise(r => { const t0 = performance.now(), go = () => mapHere(k) || performance.now() - t0 > ms ? r() : setTimeout(go, 16); go(); });   // the map of the other language is nearly ready (it was begun under the mouse): so it comes in with its card
let holdWorld = false;   // while the cards are moving the map is not built: it would take the frames
function shotLater(ms = 4000){ clearTimeout(shotT); shotT = setTimeout(takeShot, ms); }
let shotW = null; const shotPack = (im, w, h) => new Promise((ok, no) => { shotW ??= new Worker(URL.createObjectURL(new Blob([`onmessage=async e=>{const [im,w,h]=e.data;try{const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true});for(const x of im){g.drawImage(x,0,0,w,h);x.close()}if(g.getImageData(w>>1,h>>1,1,1).data[3]<250)return postMessage('empty');const q=new OffscreenCanvas(24,16).getContext('2d',{willReadFrequently:true});q.drawImage(c,0,0,24,16);const d=q.getImageData(0,0,24,16).data;let lo=765,hi=0;for(let i=0;i<d.length;i+=4){const l=d[i]+d[i+1]+d[i+2];if(l<lo)lo=l;if(l>hi)hi=l}if(hi-lo<36)return postMessage('even');postMessage(new FileReaderSync().readAsDataURL(await c.convertToBlob({type:'image/webp',quality:.82})))}catch(x){postMessage('no')}}`], {type: 'text/javascript'}))); shotW.onmessage = e => ok(e.data); shotW.onerror = no; shotW.postMessage([im, w, h], im); });
function takeShot(){
  const v = window.LangWorld?.view, s = $('#wslot'), hn = $('.hnav'); if (!s || !app.classList.contains('home') || innerWidth < 861) return;
  if (document.hidden || COVER || $('.mshot') || !v || v.el.parentNode !== s || v.busy() || v.loading() || v.cam.mode !== 'near' || $('.pfly,.bfly') || !hn || hn.parentNode.id !== 'hslot') return shotLater(5000);
  const lg = S.lang, cs = $$('canvas', s), k = Math.min(1, 1000 / cs[0].width), W = Math.round(cs[0].width * k), H = Math.round(cs[0].height * k); let left = 12;
  const grab = () => { if (!s.isConnected || S.lang !== lg) return; v.put(s, wordStats(S.lang).known); requestAnimationFrame(async () => { try {   // right after the map has drawn its frame: only then its picture can be taken
    const im = await Promise.all(cs.map(x => createImageBitmap(x))), src = await shotPack(im, W, H); if (src === 'empty') { if (left--) setTimeout(grab, 30); return; } if (src === 'even') return shotLater(5000);   // one even colour = the map is not drawn (a very busy video card): such a picture would stand as an empty card at the next visit
    if (src === 'no' || !s.isConnected || S.lang !== lg || MV.turn || COVER || !$('#hslot') || $('.pfly,.bfly')) return;
    const a = app.cloneNode(true), w = a.querySelector('#wslot'); a.querySelectorAll('.mshot').forEach(e => e.remove());   /* a cover still going out must not get into the picture: it would lie over the map */ a.querySelector('#hslot').innerHTML = ''; w.classList.remove('lit'); w.classList.add('cover');
    a.querySelectorAll('img').forEach(i => i.setAttribute('decoding', 'sync')); w.insertAdjacentHTML('beforebegin', '<img class="mshot" alt="" decoding="sync" data-s="@@">');
    const html = a.innerHTML, sw = $('.v2sw'), o = {v: SHOT_V, k: window.LB.shape, html: html.replace('data-s="@@"', () => 'src="' + src + '"'), sw: sw ? sw.outerHTML : '', css: $('#jw-css')?.textContent || ''};
    try { localStorage.setItem('lcm-shot-' + lg, JSON.stringify(o)); } catch (e) { ['zh', 'ja', 'de'].forEach(l => localStorage.removeItem('lcm-shot-' + l)); }   // no room: only his progress matters
  } catch (e) {} }); };
  grab();
}
/* Map in the panel: the world over the whole screen; closing it (its button, Esc, back) leaves the home page as it stood */
const growMap = v => setTimeout(() => { if (location.hash !== '#map' || v.el.classList.contains('full')) return; v.el.querySelector('.big')?.click();
  const o = new MutationObserver(() => { if (v.el.classList.contains('full')) return; o.disconnect(); if (location.hash === '#map') { history.replaceState(null, '', '#home'); routeLast = 'map'; routeCur = 'home'; tabs('home'); } }); o.observe(v.el, {attributes: true, attributeFilter: ['class']}); }, 30);
let MAPO = null, mapBack = null;   // the open map: its place, the page under it
const mapTab = () => $('.hnav a[aria-current]')?.dataset.tab;
function mapOver(){
  if (MAPO) return; const s = document.createElement('div'), lang = S.lang, back = routeCur === 'map' ? null : routeCur || null, me = MAPO = {s, kh: keyH, tab: mapTab(), done: false}; s.id = 'mslot'; document.body.append(s); if (back) routeLast = back; routeCur = 'map'; mapBack = back; tabs('map'); keys(null); window.LB?.ground?.(false);
  let sz = null; try { sz = localStorage.getItem('lcm-world-size'); } catch (e) {} const size = () => { try { sz ? localStorage.setItem('lcm-world-size', sz) : localStorage.removeItem('lcm-world-size'); } catch (e) {} };   // the size of the map's card at home stays the one that is known
  const D = calm() ? 1 : 260, bg = s.animate([{opacity: 0}, {opacity: 1}], {duration: D, delay: back && mapHere(lang) ? 0 : back ? 140 : 0, fill: 'both', easing: 'ease-out'});
  const esc_ = e => { if (e.key === 'Escape' && !me.v) { e.stopImmediatePropagation(); shut(); } }, gone = () => { if (!me.v) shut(true); }; addEventListener('keydown', esc_, true); addEventListener('hashchange', gone);
  const shut = away => { if (me.done) return; me.done = true; MAPO = null; removeEventListener('keydown', esc_, true); removeEventListener('hashchange', gone); size(); const v = me.v, f = [s, v?.el].filter(Boolean).map(e => e.animate([{opacity: +getComputedStyle(e).opacity}, {opacity: 0}], {duration: D, fill: 'forwards', easing: 'ease-out'}));
    const end = () => { f.forEach(a => a.cancel()); s.remove(); }; if (v) { s.remove(); const t0 = performance.now(), w = () => v.el.classList.contains('full') && performance.now() - t0 < 1500 ? requestAnimationFrame(w) : end(); w(); } else { f[0].onfinish = end; if (f[0].playState === 'finished') end(); }
    window.LB?.ground?.(!document.body.matches('.sess,.wfull'));
    if (location.hash === '#map') { history.replaceState(null, '', '#' + (back || 'home')); if (back) { routeCur = back; routeLast = 'map'; if (me.tab) tabs(me.tab); keys(me.kh); if (me.stale) refresh(); } else route(); }
    else if (back && decodeURIComponent(location.hash.slice(1)) === back) { keys(me.kh); if (me.stale) refresh(); } };
  worldJs().then(() => LangWorld.here(s, wordStats(lang).known, lang) || LangWorld.mount(s, wordStats(lang).known, lang)).then(async () => { const v = window.LangWorld.view, t0 = performance.now(); if (me.done || !v) return shut(); size(); v.el.style.opacity = 0; while (!me.done && v.loading() && performance.now() - t0 < 5000) await new Promise(r => requestAnimationFrame(r)); v.el.style.opacity = ''; if (me.done) return;
    const b = v.el.querySelector('.big'); b.click(); if (!v.el.classList.contains('full')) return shut(); me.v = v; v.el.animate([{opacity: 0}, {opacity: 1}], {duration: D, easing: 'ease-out'}); v.wake();
    const o = new MutationObserver(() => { if (b.title.includes('Esc')) return; o.disconnect(); shut(); }); o.observe(b, {attributes: true, attributeFilter: ['title']}); }).catch(() => { worldP = null; shut(); });
}
document.addEventListener('pointerover', e => { if (e.target.closest?.('a[data-tab=map]') && innerWidth > 860 && !$('#wslot') && !mapHere(S.lang)) worldJs().then(() => primeMap(S.lang)).catch(() => {}); }, {passive: true});   // under the mouse it is already made ready
if (innerWidth > 860) setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (!$('#wslot') && !document.prerendering) worldJs().then(() => LangWorld.warm(S.lang)).catch(() => {}); }), 2500);   // its files are fetched in a quiet moment, nothing is drawn yet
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
    <a class="card wk" href="#stats" data-st="t" aria-label="Неделя и сегодня" title="В среднем ${Math.round(sum / 420)} мин в день"><div class="n3">${n3(un(T ? T[0] : on?.rated), 'ответов')}${n3(un(ok(T), '%'), 'верно')}${n3(un(gone), 'новых')}</div>
      <div class="bs">${v.map((x, i) => `<i class="${i === 6 ? 't' : x ? '' : 'z'}" style="height:${hh(x)}%" title="${d7[i].slice(8)}.${d7[i].slice(5, 7)} · ${Math.round(x / 60)} мин"></i>`).join('')}<em style="--h:${hh(v[6])}">${Math.round(v[6] / 60)} м</em></div><div class="ds">${d7.map((d, i) => `<span${i === 6 ? ' class="t"' : ''}>${'вс пн вт ср чт пт сб'.split(' ')[new Date(d + 'T12:00:00').getDay()]}</span>`).join('')}</div></a>
    <a class="card" href="#stats" data-st="w" aria-label="Слова"><div class="hd"><b>Слова</b><span>${txN(st.length)}</span></div><div class="sp"><i style="--v:${nk};--c:var(--ink)"></i><i style="--v:${nl};--c:var(--mute)"></i><i style="--v:${nn};--c:var(--line)"></i></div>
      <div class="n3">${n3(txN(nk), 'знаю')}${n3(txN(nl), 'учу')}${n3(txN(w.b - w.n), w.next ? 'до ' + w.next : 'до конца')}</div><div class="n3 low">${n3(txN(nn), 'не начато')}${n3(un(A?.mat), '21+ дней')}${n3(un(pace, '', 1), 'в день')}</div></a>
    <a class="card" href="#stats" data-st="t" aria-label="Всего"><div class="hd"><b>Всего</b><span>${h2(kinds.reduce((a, k) => a + k[1], 0), 1)} ч</span></div><div class="n3">${kinds.map(k => n3(un(k[1] / 3600, 'ч', 1), k[0])).join('')}</div>
      <div class="n3">${n3(days.length, 'занятий')}${n3(un(keep, '%'), 'удержание')}${n3(un(best / 60, 'м'), 'рекорд')}</div></a></div>`;
}
/* the LQ (site40/lq): his own languages are kept in the settings (they sync); the three of the site count themselves by the words he knows */
const LQ = '/lang/lq/', LQ_V = 10; let lqP = null;
const LQ0 = [{id: 'ru', lv: 'nat'}, {id: 'uk', lv: 'nat'}, {id: 'en', lv: 'C1'}, {id: 'de', lv: 'auto'}, {id: 'ja', lv: 'auto'}, {id: 'zh', lv: 'auto'}];
const lqMine = () => { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return true; try { const O = '6cb182ec-1141-4d99-bff6-c6c9aa7941f2', t = JSON.parse(localStorage.getItem('sb-esaapwjyheyfmxcsndjf-auth-token') || 'null'), m = JSON.parse(localStorage.getItem('cave-self') || 'null'); return t?.user?.id === O || m?.uid === O; } catch (e) { return false; } };   // his own languages are shown to him only, anyone else starts with the three of the site
const lqRows = () => Array.isArray(S.settings.lq) && S.settings.lq.length ? S.settings.lq : lqMine() ? LQ0 : LQ0.slice(3);
const lqWords = () => { const k = a => (a || []).filter(x => x && x !== 'new' && x !== 'learning').length; return {de: k(DE?.words.map(w => w.s)), ja: k(JA?.words.map(w => w.s)), zh: k(WORDS.map(stZh))}; };
const lqLib = () => lqP ??= Promise.all([loadJa(), loadDe(), new Promise((ok, no) => { const c = document.createElement('script'); c.src = LQ + 'lq.js?v=' + LQ_V; c.onload = ok; c.onerror = no; document.head.append(c); })]).catch(e => { lqP = null; throw e; });
let lqHtml = window.LB?.lqk || '';
/* the page opened anew: the dot walks along the curve to where he stands (not on the way from cave, there the card comes with its picture). A redraw on the way goes on from the same moment */
let lqRun = 0;   // the moment when everything on the page started
const lqCard = () => { const el = $('#lqk'); if (el && el.offsetWidth) return lqLib().then(() => LangLQ.card(el, lqRows(), lqWords())).then(() => { if (!el.isConnected) return; lqHtml = el.innerHTML; const t = lqRun < 0 ? 0 : Math.max(lqRun, window.LB.t0 || 0); if (t) window.LB.lqRun(el, t); }).catch(() => {}); };
let lqFit = null;
function lqPage(){
  show('<div class="lqpg"></div>', 'axwide', () => { const el = $('.lqpg'); lqLib().then(() => LangLQ.page(el, {bars: lqBars, move: lqMove, rows: lqRows(), words: lqWords(), way: id => { const w = wayOf(id); return w.lv + ', ' + txN(lqWords()[id]) + ' слов'; }, save: r => { S.settings.lq = r.map(x => ({id: x.id, lv: x.lv})); S.setAt = Date.now(); persist(); }})).then(f => lqFit = f).catch(() => { el.innerHTML = '<p class="mute" style="text-align:center;margin-top:20vh">Не удалось загрузить LQ. Обновите страницу.</p>'; }); });
}
/* phone: the queue shows as many whole rows as the screen holds (desktop: 7) */
function fitQ(){
  const g = $('.grp.q'); if (!g) return; const ts = [...g.querySelectorAll('.task')];
  ts.forEach((t, i) => t.style.display = innerWidth > 600 && i >= 7 ? 'none' : '');
  if (innerWidth > 600) return;
  const bot = g.getBoundingClientRect().bottom; ts.forEach(t => { if (t.getBoundingClientRect().bottom > bot + 1) t.style.display = 'none'; });
}
addEventListener('resize', () => { fitQ(); lqCard(); if (location.hash === '#lq') lqFit?.(); if ($('#wslot') && !$('#wslot .jw') && !window.LangWorld?.view?.el.classList.contains('full')) world(); });
/* one moment for all that moves: rings, numbers, calendar, bars, LQ and the girl wait (at most .7 s) for the slowest of them and start in the same frame; a background redraw waits until they have ended */
let introEnd = 0, introT = 0; const MOVE = window.LB.MOVE;
function together(){
  const root = $('.jah'), im = $('.peek img'), pk = $('.pk'); app.classList.add('wait'); lqRun = -1; introEnd = performance.now() + 700 + MOVE;
  const start = () => { if (!root.isConnected) return; if (document.prerendering) return document.addEventListener('prerenderingchange', start, {once: true});
    requestAnimationFrame(() => { if (!root.isConnected) return; lqRun = window.LB.play(); introEnd = window.LB.end; if (!holdWorld) world();   // under its picture the living map is built only now: it would take the frames
      }); };
  Promise.race([Promise.all([lqCard(), im?.decode?.().catch(() => {})]), new Promise(r => setTimeout(r, 700))]).then(start, start);
}
function home(){
  const lang = S.lang, t = today(), tod = dayT(t), yes = dayT(addDays(t, -1)), tot = Object.keys(S.time).reduce((a, k) => a + dayT(k), 0), W = wordStats(lang);
  const ring = (v, max, lab, to) => { const r = 70, C = 2 * Math.PI * r; return `<a class="ring" href="#${to}"><svg viewBox="0 0 156 156"><circle class="tr" cx="78" cy="78" r="${r}"/><circle class="pr" cx="78" cy="78" r="${r}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - Math.min(1, v / max))}"/></svg><div class="c"><b class="num" data-count="${v}">${v}</b>${lab ? `<small>${lab}</small>` : ''}</div></a>`; };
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
    else together();
    fitQ(); if (!COVER && !holdWorld && !mapHere(lang)) coverNow(lang)(); coverMap(); if (!holdWorld) { const v = !COVER && !QUIET && mapHere(lang) && LangWorld.here($('#wslot'), W.known, lang, () => !!COVER); if (!v) world(lang); else { v.wake(); if (wantMap) { wantMap = false; growMap(v); } } } if (app.classList.contains('still')) lqCard(); shotLater();
    const tp = $('.top'); let pim = $('.peek img'), pk = $('.pk');
    if (pk) { if (app.classList.contains('still')) pk.classList.add('up'); }   // otherwise together() shows her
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
function symbol(c, D = CH, id = 'c' + c.codePointAt(0).toString(16)){ if (sym.has(id) || !D?.[c]) return; sym.add(id);
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'); s.id = id; s.setAttribute('viewBox', '0 0 1024 1024');
  s.innerHTML = `<g transform="translate(0,900) scale(1,-1)">${D[c].s.map(p => `<path d="${p}"/>`).join('')}</g>`; $('#sprite').appendChild(s); }
const wide = () => matchMedia('(min-width:1500px)').matches;
let charsP, PH = {}; const loadChars = () => charsP ??= Promise.all([fetch('/l/data/chars.json').then(r => r.json()), fetch('/l/data/zh_phon.json').then(r => r.json()).catch(() => ({}))]).then(([x, y]) => { PH = y; return CH = x; });   // PH: the part that tells the sound: [part, its reading, its strokes]

/* ---------- the catalogue: one long list in groups, of which only the rows near the window are in the page ----------
   Knows nothing about words (the storage of bedarev math can take it as it is). box = the scrolling element.
   o.head(group) and o.row(item) give HTML; a row is as high as its text needs (measured once, remembered under o.key(item)), at least o.z; o.hh = the height of a group's name (it stays on top while its group passes), o.at(group) hears which group is on top.
   set([{g, items}]) draws, to(g) goes to a group, see(item) brings a row into sight, item(row element) = what the row stands for. */
function catalog(box, o){
  const v = document.createElement('div'); v.className = 'cat-v'; box.replaceChildren(v);
  let G = [], live = new Map(), was = -1e9, cur = null, fill = 0, idle = 0, moved = 0; const M = o.mem || {}, Z = M.Z ??= new Map(), SM = M.SM ??= new Map();
  const width = () => { if (M.wide !== box.clientWidth) { Z.clear(); SM.clear(); M.wide = box.clientWidth; } };
  const measure = xs => { width(); const need = xs.filter(x => !Z.has(o.key(x))); if (!need.length) return false;   // true: some row is higher than the usual one
    const m = document.createElement('div'); m.className = 'cat-m'; m.style.width = M.wide + 'px'; m.innerHTML = need.map(x => o.row(x, '')).join(''); box.append(m); const E = [...m.children]; let H = E.map(e => e.getBoundingClientRect().height);
    for (let l = 1; l <= (o.small || 0) && H.some(h => h > o.z + .5); l++) { E.forEach((e, i) => { if (H[i] > o.z + .5) { e.classList.remove('cat-s' + (l - 1)); e.classList.add('cat-s' + l); SM.set(o.key(need[i]), l); } }); H = E.map(e => e.getBoundingClientRect().height); }   // o.small: how many times the letters of a long row may become smaller before the row becomes higher
    m.remove(); let odd = false; need.forEach((x, i) => { const z = Math.max(o.z, Math.ceil(H[i])); Z.set(o.key(x), z); if (z !== o.z) odd = true; }); return odd; };
  const lay = groups => { let y = 0; G = groups.map(x => { let t = o.hh; const z = x.items.map(i => Z.get(o.key(i)) ?? o.z), ys = z.map(q => { const a = t; t += q; return a; }), s = {g: x.g, items: x.items, el: x.el, z, ys, top: y, h: t + (o.gap || 0)}; y += s.h; return s; }); };
  const where = x => { for (const s of G) { const i = s.items.indexOf(x); if (i >= 0) return [s.top + s.ys[i], s.z[i]]; } return null; };
  const topRow = () => { const t = box.scrollTop, s = G.findLast?.(s => s.top <= t + 1) || G[0]; if (!s) return null; let i = s.ys.findIndex((y, n) => s.top + y + s.z[n] > t + o.hh); if (i < 0) i = 0; return [s.items[i], t - s.top - (s.ys[i] ?? 0)]; }, back = a => { const p = a && where(a[0]); if (p && Math.abs(box.scrollTop - p[0] - a[1]) > .6) box.scrollTop = p[0] + a[1]; };   // the same row stays at the same place
  const shift = () => { const a = topRow(); lay(G); for (const s of G) s.el.style.height = s.h + 'px'; for (const [id, e] of live) if (e) { const [n, i] = id.split(':'); e.style.top = G[n].ys[i] + 'px'; e.style.height = G[n].z[i] + 'px'; } back(a); };
  const band = (a, b) => G.flatMap(s => s.top + s.h < a || s.top > b ? [] : s.items.filter((x, i) => { const y = s.top + s.ys[i]; return y + s.z[i] >= a && y <= b && !Z.has(o.key(x)); }));
  const sure = near => { for (let n = 0; n < 6; n++) { const t = box.scrollTop, need = band(t - near, t + box.clientHeight + near); if (!need.length) return; if (measure(need)) shift(); } };
  const rest = (ms = 0) => { clearTimeout(idle); idle = setTimeout(() => (window.requestIdleCallback || (f => setTimeout(() => f({timeRemaining: () => 5}), 30)))(step, {timeout: 1500}), Math.max(40, ms, o.wait?.() || 0)); };
  const step = dl => { if (!v.isConnected) return; if (performance.now() - moved < 250) return rest(260); let odd = false, more = true; do { const need = []; for (const s of G) { for (const x of s.items) if (!Z.has(o.key(x)) && need.push(x) >= 12) break; if (need.length >= 12) break; } if (!need.length) { more = false; break; } odd = measure(need) || odd; } while (dl.timeRemaining() > 3); if (odd) shift(); if (more) rest(); };
  const draw = force => {
    let st = box.scrollTop; const h = box.clientHeight; let k = 0; while (k < G.length - 1 && G[k + 1].top <= st + 80) k++;   // a name that is about to arrive on top counts already
    if (G[k] && G[k].g !== cur) o.at?.(cur = G[k].g);
    if (!force && Math.abs(st - was) < 90) return;
    const far = !force && Math.abs(st - was) > h * .8, near = far ? 60 : 700; clearTimeout(fill); if (far) fill = setTimeout(() => v.isConnected && draw(true), 90); sure(near); was = st = box.scrollTop;   // the slider is dragged fast: only what is seen, the rest when it rests
    const a = st - near, b = st + h + near, want = new Set();
    G.forEach((s, n) => { if (s.top + s.h < a || s.top > b) return; let html = '';
      for (let i = 0; i < s.items.length; i++) { const y = s.ys[i]; if (s.top + y + s.z[i] < a) continue; if (s.top + y > b) break; const id = n + ':' + i; want.add(id); if (!live.has(id)) { html += o.row(s.items[i], `data-s="${SM.get(o.key(s.items[i])) || 0}" data-r="${id}" style="top:${y}px;height:${s.z[i]}px"`); live.set(id, 0); } }
      if (html) s.el.insertAdjacentHTML('beforeend', html); });
    for (const id of live.keys()) if (!want.has(id)) { live.get(id)?.remove(); live.delete(id); }
    for (const id of want) if (!live.get(id)) live.set(id, G[id.split(':')[0]].el.querySelector(`[data-r="${id}"]`)); };
  box.addEventListener('scroll', () => { moved = performance.now(); if (v.isConnected) draw(); }, {passive: true});
  const again = () => { const a = topRow(); if (!a) return; api.set(G, true); back(a); draw(true); };
  const ro = new ResizeObserver(() => { if (!v.isConnected) return ro.disconnect(); M.wide && M.wide !== box.clientWidth ? again() : draw(true); }); ro.observe(box);
  const api = {
    set(groups, keep, later){ const st = keep ? box.scrollTop : 0; live = new Map(); cur = null; width(); lay(groups);
      v.innerHTML = G.map(s => `<section class="cat-g" style="height:${s.h}px"><header>${o.head(s)}</header></section>`).join(''); G.forEach((s, n) => s.el = v.children[n]);
      box.scrollTop = st; if (later) was = -1e9; else draw(true); rest(); },   // later: the one who calls goes to a place at once, it is drawn there
    to(g){ const s = G.find(x => x.g === g); if (s) { box.scrollTop = s.top; draw(true); } return !!s; },
    see(x, mid){ let p = where(x); if (!p) return false; const h = box.clientHeight, need = band(p[0] - h, p[0] + h); if (need.length && measure(need)) { shift(); p = where(x); } const t = box.scrollTop; const [y, z] = p; if (y < t + o.hh) box.scrollTop = mid ? y - h * .4 : y - o.hh; else if (y + z > t + h) box.scrollTop = mid ? y - h * .4 : y + z + 8 - h; draw(); return true; },
    fresh(){ Z.clear(); SM.clear(); again(); },   // the fonts have come: the texts may be a little wider
    draw, item: el => { const [n, i] = el.dataset.r.split(':'); return G[n]?.items[i]; }, row: x => { for (const el of live.values()) if (el && G[el.dataset.r.split(':')[0]].items[el.dataset.r.split(':')[1]] === x) return el; } };
  return api;
}

/* ---------- Word List (23 Dec 2026, the owner chose this form from three pictures): the list on the left, one word large on the right,
   up to five examples under it, from the easiest to a slightly harder one, each on another topic of the grammar.
   The examples (data/sent_*.json, made by content/sent/build.py) use only the words and the grammar of this site, the Japanese ones only the kanji of the deck.
   The filters stand to the right of the word, where the sheet is empty; above the list there is only the search. ---------- */
const strip = s => s.normalize('NFD').replace(new RegExp('[\\u0300-\\u036f]', 'g'), '').toLowerCase().replace(/[\s']/g, '');
const WF = {zh: {tab: 'w', st: 'all', q: '', on: {}}, ja: {tab: 'w', st: 'all', q: '', on: {}}, de: {tab: 'w', st: 'all', q: '', on: {}}};
const wlAll = F => !Object.values(F.on).some(Boolean), wlNone = F => { F.on = {}; };   // no filter at all
/* the signs he has to write by hand (Chinese only, he said): those of the 344 words the exam wants written (words.json: a) */
let HWS = null; const hwSet = () => HWS ??= new Set(WORDS.filter(w => w.a).flatMap(w => [...w.h])), hwWord = x => x.c ? hwSet().has(x.c) : !!x.w.a;
/* the words he forgets: in Anki they fell back at least once, or do not want to stay */
const wlBad = l => { const H = hardOf(l); return H && new Set(H.list.map(x => x.w)); };
const wlIsBad = (x, B) => x.c ? [...B].some(w => w.includes(x.c)) : B.has(x.w.h) || S.lang === 'de' && x.w.a && B.has(x.w.a + ' ' + x.w.h);
/* what a Japanese word is, by its written form and its translation: a verb of the う or the る group, an irregular one, an adjective with い or with な */
const jaKind = w => w.kd ??= (() => { if (/[(（]な[)）]/.test(w.h + (w.r || '')) || /[\u4e00-\u9fff]な$/.test(w.h)) return 'na'; const c = x => x.replace(/[(（][^)）]*[)）]/g, '').trim(), h = c(w.h), r = c(w.r || '') || h, e = w.e;
  if (/い$/.test(h) && !/(くせい|んせい|^[〜～]さい|はい|やさい|とけい|けいざい|ください|ぐらい|たいてい|手洗い|酔い|たらいい|違い|遣い|おととい|嫌い|なさい|は）ない)$/.test(h)) return 'i';
  if (!/[うくぐすつぬぶむる]$/.test(h) || /(ます|です)$/.test(h) || !/^(\(\d\) )?to |expression|^\((something|someone|a person|rain)|^there is|^the (rain|wind) |^water boils/.test(e)) return '';
  if (/(する|くる|来る)$/.test(h)) return 'su'; return /[いきぎしじちにひびみりえけげせぜてでねへべめれ]る$/.test(r) && !/(帰る|入る|知る|切る|走る|参る|しゃべる|^ける)$/.test(h) && !(h === 'いる' && /need/.test(e)) ? 'ru' : 'u'; })();
const deKind = w => w.kd ??= w.a ? '' : /(^| )sich\b|\(sich\)/.test(w.h) || /^[^A-ZÄÖÜ]*n$/.test(w.h) && /(ть|ти|чь)(ся|сь|\(ся\))?(?![а-яё])/.test(w.e) ? 'v' : /^[a-zäöüß]+$/.test(w.h) && /^[^ ,;(]*[а-яё](ый|ий|ой)(?![а-яё])/.test(w.e) && !/^(mein|dein|welche?r?|solche?r?|jede?r?|so|das|der|die|heim|halbtags|jeweils|irgendein)$/.test(w.h) ? 'a' : '';
const KAN = /[\u3005\u3400-\u9fff]/;
const wlBx = n => `<svg viewBox="0 0 ${n * 9 - 2} 8" style="width:${n * 9 - 2}px" aria-hidden="true">${Array.from({length: n}, (_, i) => `<rect x="${i * 9 + .7}" y=".7" width="5.6" height="6.6" rx="1.6"/>`).join('')}</svg>`;
/* the rows of filters: [name of the row, [key, what is written, what it says when the mouse rests, test]]. Within a row one of the chosen is enough, the rows add up */
const wlTn = x => x.tn ??= x.c ? (CH[x.c].py || []).map(toneNo) : x.w.p.split(/[\s'’-]+/).filter(Boolean).map(toneNo), wlLen = (n, w, last) => [n, wlBx(n), w, last ? x => wlLn(x) >= n : x => wlLn(x) === n], wlLn = x => S.lang === 'zh' ? [...x.h].length : [...x.w.h].filter(c => KAN.test(c)).length;
const wlRows = (l, tab) => [
  ['Статус', [['known', 'Знаю', '', x => x.st === 'known'], ['learning', 'Учу', 'Уже в Anki, но ещё не выучено', x => x.st === 'learning'], ['new', 'Новые', 'Ещё не начато', x => x.st === 'new'], ['bad', 'Забываю', 'В Anki забывались или долго не запоминаются', (x, B) => !!B && wlIsBad(x, B)]]],
  ...(l === 'zh' ? [['Тон', [['t1', 'ā', 'Есть 1 тон'], ['t2', 'á', 'Есть 2 тон'], ['t3', 'ǎ', 'Есть 3 тон'], ['t4', 'à', 'Есть 4 тон'], ['t5', 'a', 'Есть слог без тона']].map(([k, t, h], i) => [k, t, h, x => wlTn(x).includes(i + 1)])],
    tab === 'c' ? ['Черты', [[1, 5], [6, 8], [9, 11], [12, 99]].map(([a, b]) => ['s' + a, b > 50 ? a + '+' : `${a}–${b}`, b > 50 ? `От ${a} черт` : `От ${a} до ${b} черт`, x => { const n = CH[x.c].s.length; return n >= a && n <= b; }])] : ['Длина', [wlLen(1, 'Один иероглиф'), wlLen(2, 'Два иероглифа'), wlLen(3, 'Три иероглифа'), wlLen(4, 'Четыре и больше', true)]],
    ['Письмо', [['hw', 'От руки', 'На экзамене нужно уметь написать', x => hwWord(x)], ['wp', 'В прописях', 'Отмечено галочкой', (x, B, M) => M.has(wKey(x))]]]]
  : l === 'ja' ? [['Часть речи', [['u', 'う', 'Глаголы группы う: 飲む, 書く'], ['ru', 'る', 'Глаголы группы る: 食べる, 見る'], ['su', 'する', 'Глаголы する и くる'], ['i', 'い', 'Прилагательные на い'], ['na', 'な', 'Прилагательные на な']].map(([k, t, h]) => [k, t, h, x => jaKind(x.w) === k])],
    tab === 'c' ? ['Длина', [wlLen(1, 'Один кандзи'), wlLen(2, 'Два кандзи'), wlLen(3, 'Три кандзи и больше', true)]] : ['Запись', [['kj', '漢字', 'Пишется с кандзи', x => KAN.test(x.w.h)], ['hi', 'かな', 'Пишется хираганой', x => !KAN.test(x.w.h) && !/[ァ-ヺ]/.test(x.w.h)], ['ka', 'カナ', 'Пишется катаканой', x => !KAN.test(x.w.h) && /[ァ-ヺ]/.test(x.w.h)]]],
    ['Письмо', [['wp', 'В прописях', 'Отмечено галочкой', (x, B, M) => M.has(wKey(x))]]]]
  : [['Артикль', ['der', 'die', 'das'].map(a => [a, a, `Слова с артиклем ${a}`, x => (x.w.a || '').includes(a)])],
    ['Часть речи', [['v', 'Глаголы', '', x => deKind(x.w) === 'v'], ['sich', 'sich', 'Возвратные глаголы', x => /(^| )sich\b|\(sich\)/.test(x.w.h)], ['a', 'Прилаг.', 'Прилагательные', x => deKind(x.w) === 'a']]]])];
const wlFilt = (R, F, B, M) => { const A = R.map(([, o]) => o.filter(k => F.on[k[0]])); return (x, skip) => A.every((o, i) => i === skip || !o.length || o.some(k => k[3](x, B, M))); };
const stZh = w => AK?.langs?.zh?.st?.[w.h] || 'new';   // the last Anki data, even of an earlier day; never a guess from the plan days
/* a drawn sign in the list is one line (two when some strokes run the other way round), not a copy of all its strokes: ten times fewer elements, the list turns lighter */
const zhSnd = c => { const k = PH[c]?.[2] || [], a = CH[c].s; return k.length ? zhPath(c, a.filter((_, i) => !k.includes(i)), 'r') + `<g class="snd">${zhPath(c, a.filter((_, i) => k.includes(i)), 's')}</g>` : zhPath(c); };   // the sign with its sounding part in blue
const zhPs = {}, zhPath = (c, S_ = CH[c].s, key = '') => zhPs[c + key] ??= (() => { const w = ['', '']; for (const p of S_) { const n = p.match(/-?\d+(?:\.\d+)?/g).map(Number); let a = 0; for (let i = 0; i < n.length; i += 2) { const j = (i + 2) % n.length; a += n[i] * n[j + 1] - n[j] * n[i + 1]; } w[a > 0 ? 1 : 0] += p; } return w.filter(Boolean).map(d => `<path transform="matrix(1 0 0 -1 0 900)" d="${d}"/>`).join(''); })();
const zhWz = (h, hw, snd) => `<b class="wz zh${hw ? ' hww' : ''}"${[...h].length > 3 ? ` style="--s:${Math.floor(96 / [...h].length) - 1}px"` : ''}>${[...h].map(c => CH?.[c] ? `<svg viewBox="0 0 1024 1024">${snd ? zhSnd(c) : zhPath(c)}</svg>` : esc(c)).join('')}</b>`;
const jaPlain = h => h.replace(PT, '').replace(/[~～]/g, '〜').trim();
const WLA = {
  zh: {grp: 'День', gs: 'Дни', tabs: [['w', 'Слова'], ['c', 'Иероглифы']], load: () => (loadTones(), loadChars()), ok: () => !!CH, title: g => PLAN.days.find(x => x.d === g)?.theme || '', now: () => planCur('zh'),
    items: tab => { if (tab === 'w') return WORDS.map((w, n) => ({g: w.d, k: w.h, n, h: w.h, w, word: () => zhWz(w.h, w.a, 1), rd: esc(w.p), tr: esc(w.e), st: stZh(w), s: w.h + ' ' + strip(w.p) + ' ' + w.e.toLowerCase()}));
      const fd = new Map(), sc = {}; for (const w of WORDS) for (const c of w.h) if (CH[c]) { if (!fd.has(c)) fd.set(c, w.d); const x = stZh(w); sc[c] = sc[c] === 'known' || x === 'known' ? 'known' : sc[c] === 'learning' || x === 'learning' ? 'learning' : 'new'; }
      return [...fd].map(([c, d]) => ({g: d, k: c, c, h: c, w: {p: (CH[c].py || []).join(', '), e: CH[c].def}, word: () => zhWz(c, 0, 1), rd: esc((CH[c].py || []).join(', ')), tr: esc(CH[c].def), st: sc[c], s: c + ' ' + (CH[c].py || []).map(strip).join(' ') + ' ' + (CH[c].def || '').toLowerCase()})); } },
  ja: {grp: 'Урок', gs: 'Уроки', tabs: [['w', 'Слова'], ['c', 'Кандзи']], load: () => loadJa(), ok: () => !!JA, title: () => '',
    items: tab => (tab === 'w' ? JA.words : JA.chars).map(w => ({g: w.l, k: w.n, n: w.n, w, word: () => `<b class="wz ja">${esc(jaPlain(tab === 'w' && w.r || w.h))}</b>`, rd: w.r && tab !== 'w' ? `<span class="ja">${esc(jaPlain(w.r))}</span>` : '', tr: jaE(w.e.replace(/ ?\.( ?\.)+/g, '…')), st: w.s, s: w.h + ' ' + (w.r || '') + ' ' + w.e.toLowerCase(), say: w.h.replace(PT, '$1')})) },   // audio keyed by the written form: the voice reads kanji right, kana alone it splits wrongly
  de: {grp: 'Урок', gs: 'Уроки', tabs: [['w', 'Слова']], load: () => loadDe(), ok: () => !!DE, title: g => DE.titles[g] || '',
    items: () => DE.words.map((w, n) => ({g: w.l, k: n, n, w, word: () => deW(w.h.includes('/') ? {...w, h: w.h.replace(/\/(?=\S)/g, '/\u200b')} : w), rd: '', tr: esc(w.e).replace(/\+ (?=[A-Z])/g, '+\u00a0'), st: w.s, s: w.k, say: (w.a ? w.a + ' ' : '') + w.h})) }
};
const SENT = {}, senP = {}, loadSent = l => senP[l] ??= fetch(`/l/data/sent_${l}.json`, {cache: 'no-cache'}).then(r => r.json()).then(x => { SENT[l] = x; }).catch(() => { delete senP[l]; });
const WAT = {};   // where each language's Word List was left, by tab: the word and the place in the list
let CAT = null, WLL = [], WLC = null, hwN = 0;   // the list, its words in order, the word that is large now
const wlOn = () => !!CAT && $('.wv')?.dataset.l === S.lang;
function wordlist(arg){
  const lang = S.lang, A = WLA[lang], F = WF[lang], jump = /^d\d+$/.test(arg || '') ? +arg.slice(1) : 0;
  if (QUIET && wlOn()) return wlRender(true);   // a background sync: new numbers, nothing moves
  if (!A.tabs.some(x => x[0] === F.tab)) F.tab = 'w'; if (jump) { F.q = ''; wlNone(F); }
  WLC = null;
  show(`<div class="wv wv-${lang}" data-l="${lang}">
    <div class="card wv-l"><label class="wv-q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg><input type="text" id="fq" value="" placeholder="Поиск" aria-label="Поиск" autocomplete="off" spellcheck="false"><em id="fqn"></em></label><div class="wv-i" id="list"></div></div>
    <div class="wv-r"><div class="card wv-w" id="wbig"></div>
      <div class="card wv-f"><div class="${A.tabs.length > 1 ? 'sw' : 'xtb'}" id="wtb" role="tablist">${A.tabs.map(([v, l]) => `<button role="tab" data-tab="${v}" aria-selected="${F.tab === v}">${l}</button>`).join('')}</div>
        <div class="wv-k" id="ff"></div>
        <div class="wv-g"><div class="hd"><b></b><span></span></div><div id="fg" aria-label="${A.gs}"></div></div></div>
      <div class="card wv-x" id="wex"></div></div></div>`, 'wvm', () => {
    const L = $('#list'), C = $('.wv'), key = () => lang + F.tab, q = $('#fq'); q.value = F.q;
    const press = () => { $('#ff').innerHTML = wlRows(lang, F.tab).map(([n, o]) => `<div class="seg" role="group" aria-label="${n}">${o.map(([k, t, h]) => `<button data-k="${k}" aria-pressed="${!!F.on[k]}"${h ? ` title="${h}"` : ''}>${t}</button>`).join('')}</div>`).join(''); $$('#wtb button').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === F.tab)); };
    CAT = catalog(L, {z: 36, small: 3, hh: 36, gap: 10, mem: WLM, wait: () => MV.until - performance.now(), key: x => key() + x.k,
      head: s => { const ti = A.title(s.g); return `<b>${A.grp} ${s.g}</b>${ti ? `<span>${esc(ti)}</span>` : ''}<em>${s.items.length}</em>`; },
      row: (x, at) => `<div class="wi ${x.st} ${x.rd ? '' : 'nr'} ${x === WLC ? 'on' : ''} ${wCan(x) && wSel().includes(wKey(x)) ? 'wmk' : ''}" ${at}>${x.word()}${x.rd ? `<span class="wi-r">${x.rd}</span>` : ''}<span class="wi-t">${x.tr}</span>${wCan(x) ? '<button class="wi-k" aria-label="в прописи" title="В прописи"><svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg></button>' : ''}</div>`,
      at: g => F.q || wlMark(g) });
    L.addEventListener('scroll', () => { if (L.isConnected && !F.q && wlAll(F) && WAT[key()]) WAT[key()].y = L.scrollTop; }, {passive: true});
    L.onclick = e => { const r = e.target.closest('.wi'); if (!r) { if (e.target.closest('.cat-0 button')) { F.q = q.value = ''; wlNone(F); press(); MV.rows = 1; wlRender(); } return; }
      const x = CAT.item(r); if (e.target.closest('.wi-k')) { const on = !r.classList.contains('wmk'); r.classList.toggle('wmk', on); if (on) mvPop($('.wi-k svg', r)); wPick(wKey(x), on); const b = $('#ff [data-k=wp]'); if (b) b.disabled = !F.on.wp && !wSel().length; return; } wlShow(x, true); };
    if ($('#wtb')) $('#wtb').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === F.tab) return; F.tab = b.dataset.tab; const K = new Set(wlRows(lang, F.tab).flatMap(([, o]) => o.map(k => k[0]))); for (const k in F.on) if (!K.has(k)) delete F.on[k]; press(); WLC = null; MV.rows = 1; delete $('#fg').dataset.in; wlRender(); };
    press(); $('#ff').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k; F.on[k] = !F.on[k]; b.setAttribute('aria-pressed', F.on[k]); MV.rows = 1; wlRender(); };
    const fg = $('#fg'), over = e => { const b = e.target.closest('button'); wlTell(b ? +b.dataset.g : WLG.on); }; fg.onpointerover = over; fg.onpointerleave = () => wlTell(WLG.on);
    $('#fg').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = WLL.find(x => x.g === +b.dataset.g); if (x) { CAT.to(x.g); wlShow(x); wlMark(x.g); } };
    q.oninput = () => { F.q = q.value; wlRender(); };
    C.addEventListener('wheel', e => { if (e.ctrlKey || e.target.closest('.wv-i') || e.target.closest('#wex') && $('#wex').scrollHeight > $('#wex').clientHeight + 2 || innerWidth <= 860) return; L.scrollTop += e.deltaMode ? e.deltaY * 40 : e.deltaY; }, {passive: true});   // the right side fits the window: the wheel over it moves the list too
    $('#wbig').onclick = e => { if (e.target.closest('.play')) return wlPlay(); const b = e.target.closest('.wq[data-c]'); if (b) wlWrite([b]); };
    loadSent(lang).then(() => C.isConnected && WLC && wlEx());
    if (lang !== 'zh') (lang === 'ja' ? loadJg() : loadDg()).then(() => C.isConnected && WLC && wlEx());
    Promise.resolve(A.load()).then(() => { if (!C.isConnected || !A.ok()) return; wlFont(lang); if (jump) { WAT[lang + 'w'] = null; F.tab = 'w'; } wlRender(false, jump); });
  });
}
/* the fonts of the examples come in more than a hundred pieces; each one that arrives while he looks through the words would make the text jump. So all the pieces come at once, at the beginning */
const wlFP = {}, wlFont = l => { const f = {ja: '600 21px "Klee One"', zh: '600 21px "Noto Serif SC"'}[l]; if (f) loadSent(l).then(() => { wlFP[l] ??= document.fonts?.load(f, [...new Set(JSON.stringify(SENT[l]?.s || '') + (l === 'ja' ? JSON.stringify(JA.words) : ''))].filter(c => c > '\u2e00').join('')).then(() => { if (wlOn() && S.lang === l) CAT.fresh(); }).catch(() => { delete wlFP[l]; }); }); };
function wlRender(keep, jump){
  const lang = S.lang, A = WLA[lang], F = WF[lang]; if (!wlOn() || !A.ok()) return;
  const q = F.q.trim().toLowerCase().replace(/[～~]/g, '〜'), qa = lang === 'de' ? deKey(q) : q, qb = strip(q), all = A.items(F.tab), M = AK?.langs?.[lang], at = WAT[lang + F.tab], was = WLC?.k ?? at?.k;
  const bad = wlBad(lang), R = wlRows(lang, F.tab), mk = new Set(wSel()), ok = wlFilt(R, F, bad, mk);
  const list = all.filter(x => ok(x) && (!q || x.s.includes(qa) || (qb && x.s.includes(qb))));
  const by = new Map(), sum = new Map(); for (const x of all) { const s = sum.get(x.g) || sum.set(x.g, [0, 0]).get(x.g); s[0]++; if (x.st === 'known') s[1]++; } for (const x of list) by.has(x.g) ? by.get(x.g).push(x) : by.set(x.g, [x]);
  const gs = [...sum.keys()].sort((a, b) => a - b);
  WLL = gs.flatMap(g => by.get(g) || []);
  R.forEach(([, o], i) => { const P = all.filter(x => ok(x, i)); for (const k of o) $(`#ff [data-k="${k[0]}"]`).disabled = !F.on[k[0]] && !P.some(x => k[3](x, bad, mk)); }); $('#fqn').textContent = q || !wlAll(F) ? list.length : '';
  /* what Anki knows, for the one who asks: rest the mouse on «Знаю» */
  $('#ff [data-k=known]').title = [M?.mat != null && F.tab === 'w' ? `Зрелых слов (интервал от 21 дня): ${M.mat}.` : lang === 'zh' && M ? '«Знаю» посчитается, когда откроешь Anki на компьютере.' : '', !AK ? 'Нет данных Anki.' : AK.day !== today() ? `Данные Anki на ${new Date(AK.at).toLocaleString('ru', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}.` : ''].filter(Boolean).join(' ');
  const top = Math.max(...gs.map(g => sum.get(g)[0])); WLG = {sum, gs, grp: A.grp, on: WLG.on}; $('#fg').style.setProperty('--b', gs.length > 32 ? '1px' : '1.5px');
  $('#fg').innerHTML = gs.map(g => { const [n, k] = sum.get(g), t = A.title(g); return `<button data-g="${g}" ${by.has(g) ? '' : 'disabled'} aria-label="${esc(`${A.grp} ${g}${t ? ', ' + t : ''}: знаю ${k} из ${n}`)}"><i style="height:${Math.round(30 + 70 * n / top)}%"><u style="height:${Math.round(k / n * 100)}%"></u></i><em>${g}</em></button>`; }).join('');
  /* the same word stays large if it is still in the list; the first time: the day he is at (Chinese), the first lesson of which he knows less than a half */
  let x = !jump && (keep || !q) && was != null && list.find(x => x.k === was);
  if (!x && q) { const near = x => { const a = [x.h, x.w.h, x.w.r].filter(Boolean).map(y => (lang === 'de' ? deKey(y) : y.toLowerCase())), e = x.w.e?.toLowerCase().split(/[;,(]/).map(y => y.trim().replace(/^to /, '')) || []; if (lang === 'zh') a.push(strip(x.w.p)); return a.some(y => y === qa || y === qb) ? 0 : e.includes(q) ? 1 : a.some(y => y.startsWith(qa) || (qb && y.startsWith(qb))) ? 2 : 3; }; x = list.map(x => [near(x), x]).reduce((a, b) => b[0] < a[0] ? b : a, [9])[1]; }
  if (!x && !q && wlAll(F)) { let g = jump; if (!g) try { g = A.now?.(); } catch (e) {} g = gs.filter(y => y <= g).pop() || gs.find(y => sum.get(y)[1] < sum.get(y)[0] / 2) || gs[0]; x = by.get(g)?.[0]; }
  WLC = x || (keep && WLC) || (list.length ? WLL[0] : WLC);   // a background sync may take the large word out of the filter: it stays large
  CAT.set(gs.filter(g => by.has(g)).map(g => ({g, items: by.get(g)})), keep, !keep && list.length);
  if (!list.length) $('.cat-v').innerHTML = '<div class="cat-0">Ничего не найдено<button>Показать все</button></div>';
  else if (!keep) { if (!q && wlAll(F) && at?.k === WLC.k && at.y != null) { $('#list').scrollTop = at.y; CAT.draw(true); } if (WLC === WLL.find(y => y.g === WLC.g)) CAT.to(WLC.g); else CAT.see(WLC, true); }
  if (WLC) wlShow(WLC, false, true);
  mvFirst($('#fg')); if (MV.rows) { MV.rows = 0; mvRows($('#list'), '.wi,.cat-g>header'); }
}
const WLM = {};   // how high the rows of the list are
let WLG = {};   // the lessons of the bars: how many words, how many he knows
const wlTell = g => { const s = WLG.sum?.get(g), h = $('.wv-g .hd'); if (!s || !h) return; h.firstElementChild.textContent = `${WLG.grp} ${g}`; h.lastElementChild.textContent = `знаю ${s[1]} из ${s[0]}`; };
const wlMark = g => { WLG.on = g; const B = $$('#fg button'), at = WLG.gs?.indexOf(g) ?? -1, near = Math.ceil(16 / (($('#fg')?.clientWidth || 240) / B.length)); B.forEach((b, i) => { b.classList.toggle('on', i === at); b.classList.toggle('nm', i !== at && (i === 0 || +b.dataset.g % 5 === 0) && Math.abs(i - at) >= near && (i > 0 || B.length > 0)); }); wlTell(g); };   // the lesson in the grid: the one on top of the list, in a search the one of the large word
/* one word becomes the large one. play = he clicked it: its sound, the tone wave and the writing of the signs start together */
function wlShow(x, play, again){
  if (!x) return; const lang = S.lang, was = WLC, B = $('#wbig'); WLC = x; if (!B) return;
  if (was !== x || again) { if (was && was !== x) CAT.row(was)?.classList.remove('on'); const r = CAT.row(x); if (r) { $$('.wi.on').forEach(y => y !== r && y.classList.remove('on')); r.classList.add('on'); }
    if (wlAll(WF[lang]) && !WF[lang].q) WAT[lang + WF[lang].tab] = {k: x.k, y: $('#list').scrollTop};
    const id = lang + WF[lang].tab + x.k; if (B.dataset.k !== id || !play) { const nw = B.dataset.k && B.dataset.k !== id; B.dataset.k = id; hwN++; WZW = Math.max(240, B.clientWidth - 48); B.innerHTML = wlBig[lang](x); wlFit(); wlEx(); if (nw && !QUIET) mvWord(B); } }
  wlMark(x.g);
  if (play) { wlPlay(); if (lang === 'zh') wlWrite($$('.wq[data-c]', B)); }
}
const wlStep = d => { const i = WLL.indexOf(WLC), x = WLL[i < 0 ? 0 : i + d]; if (!x) return; CAT.see(x); wlShow(x); };
function wlPlay(){ const x = WLC, b = $('#wbig .play'); if (!x || !b) return; if (S.lang === 'zh') { sayW(x.h, b); toneRun(x.h); } else say(x.say, S.lang, b); }
/* every square has the same size, for every word: up to four in a row. What is longer is one line of large letters in the same place */
const WQZ = 100, wlLine = (t, cls) => `<div class="wv-c wv-cl"><b class="${cls}" data-fit="84">${t}</b></div>`;
let WZW = 499;   // the width of the word's place
const WQL = '<path class="wl0" d="M512 0V1024M0 512H1024"/>', wlPB = `<button class="play" aria-label="Послушать">${I.play}</button>`, wlSt = x => `<p class="wv-o">${{known: 'знаю', learning: 'учу', new: 'новое'}[x.st]}${x.st === 'known' && x.w.iv ? ` · интервал ${x.w.iv} ${pl(x.w.iv, 'день', 'дня', 'дней')}` : ''}</p>`;
const wlBig = {
  zh: x => { const cs = [...x.h], lt = x.w.lt || [], hw = !x.c && x.w.a ? ' hww' : '';
    return `${cs.length > 4 ? wlLine(esc(x.h), 'zh') : `<div class="wv-c${hw}">${cs.map(c => CH[c] ? `<button class="wq" data-c="${c}" title="${PH[c] ? `Звук подсказывает ${PH[c][0]} ${PH[c][1]}. ` : ''}Показать порядок черт"><svg viewBox="0 0 1024 1024">${WQL}<g class="wg" transform="translate(70 70) scale(.8633)">${zhSnd(c)}</g></svg></button>` : `<span class="wq"><i>${esc(c)}</i></span>`).join('')}</div>`}
      <div class="wv-p">${AMAP?.w[x.h] ? wlPB : '<span></span>'}<b data-fit="32">${esc(x.w.p)}</b><p class="wv-t">${esc(x.w.e)}</p></div>
      <div class="wv-m">${lt.length > 1 ? lt.map(([c, g]) => `<span${g[0] === '~' ? ' title="взято по звучанию"' : ''}><i class="zh">${esc(c)}</i>${esc(g.replace(/^~/, ''))}</span>`).join('') : ''}</div>${x.c || cs.length > 4 ? '' : toneSvg(x.h)}`; },
  ja: x => { const w = x.w, h = jaPlain(w.h), pt = [...w.h.matchAll(PT)].map(m => m[1].replace(/[~～]/g, '〜')).join(' '), seg = h.match(/[(（][^)）]*[)）]|[\u3005\u3040-\u30ff\u3400-\u9fff]|[^(（\u3005\u3040-\u30ff\u3400-\u9fff]+/g) || [], sq = s => KJ.test(s) && s.length === 1 && s !== '〜', n = seg.filter(sq).length, rest = seg.some(s => !sq(s) && s.trim()), rd = w.r ? jaPlain(w.r) : '';
    return `${n > 4 || rest ? wlLine(esc(h), 'ja') : `<div class="wv-c">${seg.filter(sq).map(s => `<span class="wq"><svg viewBox="0 0 1024 1024">${WQL}</svg><i class="ja">${s}</i></span>`).join('')}</div>`}
      <div class="wv-p">${wlPB}<b class="ja" data-fit="31">${pt ? `<small>${esc(pt)}</small>` : ''}${esc(rd || h)}</b><p class="wv-t">${jaE(w.e)}</p></div>${wlSt(x)}`; },
  de: x => { const w = x.w, m = [[w.p && 'мн. число', w.p], [w.v && 'Австрия, Швейцария', w.v]].filter(y => y[0]);
    return `<div class="wv-d" lang="de"><b data-fit="62" data-h="112">${w.a ? `<i>${esc(w.a)}</i> ` : ''}${esc(w.h)}</b></div><div class="wv-p">${wlPB}<p class="wv-t">${esc(w.e)}</p></div><div class="wv-m">${m.map(([t, v]) => `<span><em>${t}</em><b lang="de">${esc(v)}</b></span>`).join('')}</div>${wlSt(x)}`; }
};
/* long words get smaller letters until they fit their place, long translations and the parts of the word too: nothing on the card ever moves */
function wlFit(){ const T_ = $('#wbig .wv-t'), M = $('#wbig .wv-m'); if (T_) for (let f = 16; f > 11 && (T_.style.fontSize = f + 'px') && T_.offsetHeight > 50; f--); if (M) for (let f = 13.5; f > 8 && (M.style.fontSize = f + 'px') && M.scrollWidth > M.clientWidth + 1; f--);
  $$('#wbig [data-fit]').forEach(b => { const F = +b.dataset.fit, h = +b.dataset.h || 0, wide = () => b.scrollWidth > b.clientWidth + 1, go = (min, bad) => { let f = F; for (b.style.fontSize = f + 'px'; f > min && bad(); ) b.style.fontSize = (f = Math.max(min, Math.floor(f * .94))) + 'px'; return !bad(); };
  b.style.whiteSpace = 'nowrap'; if (go(h ? 38 : 12, wide) || !h) return; b.style.whiteSpace = ''; go(20, () => wide() || b.offsetHeight > h); }); }   // a German phrase that is too long for one line takes two or three
/* the signs are written one after another, stroke by stroke */
function wlWrite(bs){ if (!window.HanziWriter || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const me = ++hwN, cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const ws = bs.map(b => { const c = b.dataset.c, z = b.clientWidth; $('.wg', b)?.remove(); $('.hw', b)?.remove(); const el = document.createElement('span'); el.className = 'hw'; b.append(el);
    return HanziWriter.create(el, c, {width: z, height: z, padding: z * .0684, showCharacter: false, showOutline: true, outlineColor: v('--line'), strokeColor: v('--ink'), strokeAnimationSpeed: 1.7, delayBetweenStrokes: 70, radicalColor: v('--snd'), charDataLoader: (ch, ok) => ok({strokes: CH[ch].s, medians: CH[ch].m, radStrokes: PH[ch]?.[2] || []})}); });
  const go = i => { if (me === hwN && ws[i]) ws[i].animateCharacter({onComplete: () => go(i + 1)}); }; setTimeout(go, 120, 0); }
/* an example: Chinese with its pinyin above every word, Japanese with the reading above the kanji */
const wlZh = z => { const N = SENT.zh.names; return z.split('|').map(p => { const w = WORDS_[p] || N[p]; if (!w) return `<b class="wx-o">${esc(p)}</b>`; const y = w.split(' '), cs = [...p]; return `<span class="wx-w ${WLC.h === p || WLC.c && p.includes(WLC.c) ? 'on' : ''}">${y.length === cs.length ? cs.map((c, i) => `<b><i>${esc(y[i])}</i>${c}</b>`).join('') : `<b><i>${esc(w)}</i>${esc(p)}</b>`}</span>`; }).join(''); };
let WORDS_ = null;
function wlEx(){ const E = $('#wex'), D = SENT[S.lang], x = WLC; if (!E || !x) return; if (!D || S.lang !== 'zh' && !(S.lang === 'ja' ? JG : DG)) { E.innerHTML = ''; return; }
  if (S.lang === 'zh') WORDS_ ??= Object.fromEntries(WORDS.map(w => [w.h, w.p]));
  const fm = {zh: wlZh, ja: z => esc(z).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>'), de: esc}[S.lang];
  E.innerHTML = ((x.c ? D.c?.[x.c] : D.w[x.n]) || []).map(k => { const [t, z, r] = D.s[k], id = D.t[t], T = gTopic(id); return `<div class="wx"><p lang="${S.lang}">${fm(z)}</p><em>${esc(r)}</em>${T ? `<a href="#t-${id}" title="Открыть урок">${esc(plainJ(T.t))}</a>` : ''}</div>`; }).join(''); E.scrollTop = 0; }
/* ---------- tone wave (Chinese words of days 1-5): the pitch of the very recording you hear, on Chao's five levels ----------
   solid = the voice (Praat, every 10 ms), dashed = the textbook shape of each syllable's tone (after sandhi);
   while the word plays, a marker runs along the curve in time with the sound */
let TONES = null, tonesP = null;
const loadTones = () => tonesP ??= fetch('/l/data/tones.json', {cache: 'no-cache'}).then(r => r.json()).then(x => TONES = x).catch(() => { tonesP = null; });
const TREF = {1: [[0, 5], [1, 5]], 2: [[0, 3], [1, 5]], 3: [[0, 2], [.55, 1], [1, 4]], 4: [[0, 5], [1, 1]]};
const TPH = 104, TNO = {'\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4}, toneNo = p => { for (const c of p.normalize('NFD')) if (TNO[c]) return TNO[c]; return 5; };
/* one calm curve through the measured points of a syllable: least squares, up to the third power; the scratch at the beginning and the end of a voice is left out */
function toneFit(Q){
  const k = Math.min(3, Q.length - 1), go = L => { const A = Array.from({length: k + 1}, (_, i) => [...Array.from({length: k + 1}, (_, j) => L.reduce((a, [u]) => a + u ** (i + j), 0) + (i === j ? 1e-6 : 0)), L.reduce((a, [u, v]) => a + v * u ** i, 0)]);
    for (let i = 0; i <= k; i++) { let p = i; for (let q = i + 1; q <= k; q++) if (Math.abs(A[q][i]) > Math.abs(A[p][i])) p = q; [A[i], A[p]] = [A[p], A[i]]; for (let q = 0; q <= k; q++) if (q !== i) { const m = A[q][i] / A[i][i]; for (let c = i; c <= k + 1; c++) A[q][c] -= m * A[i][c]; } }
    const c = A.map((x, i) => x[k + 1] / x[i]); return u => c.reduce((a, x, i) => a + x * u ** i, 0); };
  const f = go(Q), D = Q.map(([u, v]) => Math.abs(v - f(u))), z = Math.max(.35, 2 * Math.sqrt(D.reduce((a, d) => a + d * d, 0) / D.length)), K = Q.filter((_, i) => D[i] <= z); return K.length > k + 3 && K.length < Q.length ? go(K) : f;
}
/* the boxes stand under the squares of the signs and are as wide; a curve goes from edge to edge of its box */
function toneGeo(h){
  const T = TONES?.words?.[h]; if (!T) return null;
  const n = T.y.length, [a, b] = T.t, bs = [a, ...T.s, b], st = TONES.step, Y = l => 15 + (5 - Math.max(.8, Math.min(5.3, l))) / 4 * (TPH - 34);
  const V = T.y.map((_, i) => { const i0 = Math.round((bs[i] - a) / st), i1 = Math.min(T.f.length - 1, Math.round((bs[i + 1] - a) / st) - (i < n - 1 ? 1 : 0)), K = []; for (let k = i0; k <= i1; k++) if (T.f[k] != null) K.push(k);
    if (K.length < 2) return {t0: bs[i], t1: bs[i + 1], f: K.length ? () => T.f[K[0]] : null}; const c = K.length > 10 ? Math.round(K.length * .08) : 0, L = K.slice(c, K.length - c), p = L[0], q = L[L.length - 1]; return {t0: a + p * st, t1: a + q * st, f: toneFit(L.map(k => [(k - p) / (q - p), T.f[k]]))}; });
  return {T, n, a, b, V, Y, X: i => i * (WQZ + 12)};
}
function toneSvg(h){
  const G = toneGeo(h); if (!G) return ''; const {T, n, V, X, Y} = G, w = n * (WQZ + 12) - 12, N = 28; let g = '';
  T.y.forEach(([py, tn, was], i) => { const x = X(i), pv = T.y[i - 1]?.[1], z = {1: 2, 2: 3, 3: 4, 4: 1.5}[pv] || 3, ref = tn === 5 ? [[0, z], [1, z - .3]] : tn === 3 && i < n - 1 ? [[0, 2], [1, 1]] : TREF[tn], o = was && toneNo(was);
    const pts = V[i].f ? Array.from({length: N + 1}, (_, k) => `${(x + WQZ * k / N).toFixed(1)} ${Y(V[i].f(k / N)).toFixed(1)}`) : [];
    g += `<clipPath id="tnc${i}"><rect x="${x + .5}" y=".5" width="${WQZ - 1}" height="${TPH - 1}" rx="11"/></clipPath><g clip-path="url(#tnc${i})">${pts.length ? `<path fill="url(#tng)" d="M${pts.join('L')}L${x + WQZ} ${TPH}L${x} ${TPH}Z"/>` : ''}${ref ? `<polyline class="tn-r" points="${ref.map(([f, l]) => `${(x + 9 + f * (WQZ - 18)).toFixed(1)},${Y(l).toFixed(1)}`).join(' ')}"/>` : ''}${pts.length ? `<path class="tn-v" d="M${pts.join('L')}"/>` : ''}</g><rect x="${x + .5}" y=".5" width="${WQZ - 1}" height="${TPH - 1}" rx="11" class="tn-f"/><text x="${x + WQZ / 2}" y="${TPH + 17}" class="tn-t">${o && o !== tn ? o + ' → ' : ''}${tn === 5 ? 'без тона' : tn + ' тон'}</text>`; });
  return `<div class="tw" title="Линия: голос в этой записи. Точки: тон по учебнику"><svg id="tws" width="${w}" height="${TPH + 22}" viewBox="0 0 ${w} ${TPH + 22}" role="img" aria-label="Тоны слова"><linearGradient id="tng" x1="0" y1="0" x2="0" y2="${TPH}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--ink)" stop-opacity=".34"/><stop offset="1" stop-color="var(--ink)" stop-opacity=".02"/></linearGradient>${g}<circle id="twd" class="tdot" r="5.5" cx="-20" cy="-20"/></svg></div>`;
}
function toneRun(h){
  const sv = $('#tws'), G = sv && toneGeo(h); if (!G) return;
  const me = audio, dot = $('#twd', sv), t0 = performance.now();
  const f = () => {
    if (!sv.isConnected || audio !== me || performance.now() - t0 > 6000) { sv.classList.remove('run'); return; }
    if (me.src === SIL || me.src.length < 800) return requestAnimationFrame(f);   // the recording is still loading
    const t = me.currentTime, on = t >= G.a - .03 && t <= G.b + .05 && !me.paused; sv.classList.toggle('run', on);
    if (on) { let i = 0; while (i < G.n - 1 && t > (G.V[i].t1 + G.V[i + 1].t0) / 2) i++; const v = G.V[i], u = Math.max(0, Math.min(1, (t - v.t0) / Math.max(.001, v.t1 - v.t0))); if (v.f) { dot.setAttribute('cx', G.X(i) + WQZ * u); dot.setAttribute('cy', G.Y(v.f(u))); } }
    if (me.ended) { sv.classList.remove('run'); return; }
    requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
/* ---------- Japanese word list (from the user's Anki deck; known = card in review) ---------- */
let JA = null, jaP = null;
const loadJa = () => (loadAmx('ja'), jaP ??= fetch('/l/data/ja_words.json', {cache: 'no-cache'}).then(r => r.json()).then(x => { [...x.words, ...x.chars].forEach((w, n) => w.n = n); x.words.sort((a, b) => a.l - b.l); x.chars.sort((a, b) => a.l - b.l); JA = x; akApply(); }).catch(() => {}));
const jaLessonsDone = () => { let n = 0; for (let l = 1; l <= 23; l++) { const ws = JA.words.filter(w => w.l === l); if (ws.length && ws.every(w => w.s === 'known')) n++; } return n; };
const JF = {tab: 'w', lesson: 0, st: 'all', q: ''};
const ST = {known: 'выучено', learning: 'учу', new: 'новое'};
/* particles such as (〜を), (person に) are written without brackets */
const PT = /[(（]((?!=)(?:[~〜～][^()（）]*|[^()（）]*[をにがとの]))[)）]/g;
const jaE = e => esc(e).replace(PT, (m, x) => `<span class="pt ja">${x.replace(/[~～]/g, '〜')}</span>`);
const KJ = /[\u3005\u3040-\u30ff\u3400-\u9fff〜～]/;
/* ---------- German word list (Motive A1–B1, 30 lessons; known comes from the «Знаю» column of the xlsx) ---------- */
let DE = null, deP = null;
const deKey = s => strip(s).replace(/ß/g, 'ss');
const loadDe = () => (loadAmx('de'), deP ??= fetch('/l/data/de_words.json', {cache: 'no-cache'}).then(r => r.json()).then(x => { x.words.forEach(w => w.k = deKey((w.a || '') + w.h + '|' + (w.p || '') + '|' + w.e)); DE = x; akApply(); }).catch(() => {}));
const deLessonsDone = () => { let n = 0; for (let l = 1; l <= 30; l++) { const ws = DE.words.filter(w => w.l === l); if (ws.length && ws.every(w => w.s === 'known')) n++; } return n; };
const DF = {lesson: 1, st: 'all', q: ''};
const deW = w => `<span class="dw" lang="de">${w.a ? `<i>${esc(w.a)}</i>` : ''}${esc(w.h)}</span>`;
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
let JPX = {}, JGV = {}, JG = null, JQ = null, jgP = null, JT = {}, JFB = {}, JFF = new Set();
const loadJg = () => jgP ??= Promise.all([...['/l/data/ja_grammar.json', '/l/data/ja_questions.json'].map(u => fetch(u, {cache: 'no-cache'}).then(r => r.json())), ...['/l/data/ja_plus.json', '/l/data/ja_view.json'].map(u => fetch(u, {cache: 'no-cache'}).then(r => r.json()).catch(() => ({})))]).then(([g, q, px, gv]) => {
  JG = g; JQ = q; JPX = px; JGV = gv; g.lessons.forEach(l => l.topics.forEach((t, i) => { t.lesson = l.n; t.num = i + 1; t.title = t.t; t.q = q[t.id] || []; t.eye = `Genki ${l.n <= 12 ? 'I' : 'II'} · урок ${l.n} · ${l.name}`; t.no = t.id; JT[t.id] = t; }));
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
const loadAmx = lang => amxP[lang] ??= Promise.all([fetch(`/l/audio/map_${lang}.json`, {cache: 'no-cache'}).then(r => r.json()), lang === 'ja' ? fetch('/l/audio/map_ja_s.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => ({})) : {}]).then(([m, x]) => AMX[lang] = {...x, ...m}).catch(() => { delete amxP[lang]; });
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
  if (S.lang === 'ja' && DESK()) return jWork();
  if (S.lang === 'zh') migrateZh();
  const P = gPlanHead(), m = overallMem(), now = Date.now(), cs = Object.values(gMem().cards);
  const later = m === null ? '' : `<dl>${[[1, 'завтра'], [7, 'через неделю'], [30, 'через месяц']].map(([n, l]) => `<div><dt>${l}</dt><dd class="num">${pct(cs.reduce((a, c) => a + memOf(c, now + n * DAYMS), 0) / cs.length)}%</dd></div>`).join('')}</dl>`;
  const cell = id => { const c = gMem().cards[id], t = gTopic(id), r = c ? memOf(c, now) : null, due = c && (c.relearn || c.due <= dayNo());
    const tip = (t.no ?? '') + ' ' + plainJ(t.t) + ' · ' + (c ? `${pct(r)}%, повтор ${dueLabel(c)}` : 'ещё не пройдена');
    return `<a class="gc ${c ? memClass(r) : ''} ${due ? 'due' : ''}" href="#t-${id}" aria-label="${esc(tip)}"></a>`; };
  const book = b => { const ids = b.rows.flatMap(r => r.ids), n = ids.filter(id => gMem().cards[id]).length, bm = rowMem(ids);
    return `<section class="card gbook"><h2>${esc(b.name)}<small class="num">${n}/${ids.length} тем${bm === null ? '' : ' · память ' + pct(bm) + '%'}</small></h2><div class="gbar"><i style="width:${n / ids.length * 100}%"></i></div>
      ${b.rows.map(r => { const rm = rowMem(r.ids); return `<div class="grow"><span class="n num">${r.n}</span><span class="nm" title="${esc(r.name)}">${esc(r.name)}</span><span class="gcs">${r.ids.map(cell).join('')}</span><span class="p num">${rm === null ? '' : pct(rm) + '%'}</span></div>`; }).join('')}</section>`; };
  const chip = id => { const c = gMem().cards[id], t = gTopic(id); return `<a class="jt" href="#t-${id}"><span>${rich(t.t)}</span><em>${c ? c.relearn ? 'снова' : pct(memOf(c, now)) + '%' : id}</em></a>`; };
  const line = (l, L, n) => L.length ? `<div class="jl-t"><small>${l}</small><p>${L.slice(0, n).map(t => chip(t.id)).join('')}${L.length > n ? `<span class="num">+${L.length - n}</span>` : ''}</p></div>` : '';
  const weak = S.lang === 'ja' && !P.due.length ? gTopics().filter(t => gMem().cards[t.id]).sort((a, b) => memOf(gMem().cards[a.id], now) - memOf(gMem().cards[b.id], now)).slice(0, P.nw.length ? 4 : 6) : [];
  const jl = S.lang === 'ja' ? line('Повторить', P.due, 6) + line('Новые', P.nw, 4) + line('Слабее всего', weak, 6) : '';
  const extra = S.lang === 'ja' ? '<a class="btn" href="#jmap">Карта форм</a>' : S.lang === 'de' ? '' : '<a class="btn" href="#pinyin">Правила пиньиня</a>';
  show(`<div class="gk"><div class="gtop" ${m === null ? 'style="grid-template-columns:1fr"' : ''}>
      <section class="card gplan${jl ? ' jl' : ''}"><h1>${P.head}</h1><p class="mute">${P.sub}</p>${jl ? `<div class="jl-r">${jl}</div>` : ''}
        <div class="acts">${P.due.length + P.nw.length ? `<a class="btn main" href="#s">${P.did ? 'Продолжить' : 'Начать'}</a>` : ''}${extra}</div></section>
      ${m === null ? '' : `<section class="card gmem">${gRing(m, true)}${later}</section>`}</div>
    <div class="gbooks" ${gBooks().length === 1 ? 'style="grid-template-columns:1fr"' : ''}>${gBooks().map(book).join('')}</div>${gList()}
</div>`, '', null, 'g');
}
/* ---------- Japanese grammar: one workspace (24 Dec) ----------
   on the left today and every topic, on the right the open topic as ONE page read from top to bottom:
   what it is, what changes, a sentence taken to pieces (it lights up piece by piece while it sounds), the common mistake, one more thing. */
let JWA = -1e4, JWT = null, JWS = null, JWH = null, JWN = 0, JWK = 0;   // the open topic, the way on (a new topic inside a session), the page's html, the sentence in pieces, the running light
const jwRows = () => gBooks().flatMap(b => b.rows), jwDue = c => c && (c.relearn || c.due <= dayNo());
const jwRun = ids => { SS = newSession(shuffle(ids).map(id => ({id, mode: gMem().cards[id].relearn ? 'relearn' : 'review'})), true); SS.lesson = true; SS.phase = 'quiz'; location.hash = 's'; };
const jwW = (e, max, min) => { let f = max; for (e.style.fontSize = f + 'px'; f > min && e.scrollWidth > e.clientWidth + 1;) e.style.fontSize = --f + 'px'; };
const jwHt = (e, max, min, h) => { let f = max; for (e.style.fontSize = f + 'px'; f > min && e.offsetHeight > h;) e.style.fontSize = (f -= .5) + 'px'; };
const jwN = i => JGV[i]?.w || JT[i].t;
const jwPlain = t => rich(t).replace(/<rt>.*?<\/rt>/g, '');
const jwTabs = k => `<div class="sw">${[['lessons', 'Темы', 't'], ['jmap', 'Карта форм', 'm']].map(([h, l, x]) => `<a href="#${h}" class="${x === k ? 'on' : ''}">${l}</a>`).join('')}</div>`;
/* what he knows. The questions answered here come first, then his own mark, then the lesson itself: a lesson is behind him when Anki has four fifths of its words and two thirds of its kanji */
const jaPassed = () => { const o = {}; if (JA) for (const [k, L, ok] of [['w', JA.words, x => x.s === 'known'], ['c', JA.chars, x => x.s && x.s !== 'new']]) for (const x of L) { const a = (o[x.l] ??= {w: [0, 0], c: [0, 0]})[k]; a[0]++; if (ok(x)) a[1]++; } return new Set(Object.keys(o).filter(l => o[l].w[1] >= o[l].w[0] * .8 && o[l].c[1] >= o[l].c[0] * .66).map(Number)); };
let JZ = {}; const jwKnow = () => { const M = gMem(), P = jaPassed(), now = Date.now(); JZ = {}; for (const t of gTopics()) { const c = M.cards[t.id], w = M.own?.[t.id]; JZ[t.id] = w && Math.abs(w) > (c?.last || 0) ? w > 0 ? 'known' : 'new' : c ? c.relearn || memOf(c, now) < .7 ? 'bad' : 'known' : P.has(+t.id.split('.')[0]) ? 'known' : 'new'; } return JZ; };
/* the filters: what the topic is made with (v a n p) and what it says; the verb forms come from the map */
const JABOUT = [['base', 'Основа'], ['thing', 'Вещь, место'], ['when', 'Время'], ['num', 'Сколько'], ['ask', 'Просьба'], ['may', 'Можно, надо'], ['why', 'Причина'], ['if', 'Условие'], ['want', 'Хочу, планы'], ['cmp', 'Сравнение'], ['say', 'Думаю, слышал'], ['who', 'Кто для кого']];
const JTAG = Object.fromEntries(`1.1 n base|1.2 p base|1.3 np thing|2.1 n thing|2.2 n thing|2.3 n thing|2.4 n thing|2.5 p base|2.6 n base|2.7 p base|3.1 v base|3.2 v when|3.3 p base,thing|3.4 p when|3.5 v want,ask|3.6 v num|3.7 v base|3.8 p base|4.1 nv thing|4.2 n thing|4.3 n base|4.4 v base|4.5 p base|4.6 n num,when|4.7 n num|4.8 p base|5.1 a base|5.2 a base|5.3 a thing|5.4 a want|5.5 v want|5.6 n num|6.1 v when|6.2 v ask|6.3 v when|6.4 v may|6.5 v may|6.6 van why|6.7 v ask,who|7.1 v when|7.2 v when|7.3 a thing|7.4 an base|7.5 v want|7.6 n num|8.1 van base|8.2 van base|8.3 van say|8.4 van say|8.5 v ask|8.6 v want|8.7 p base|8.8 n thing|9.1 van base|9.2 van base|9.3 van say|9.4 van say|9.5 v thing|9.6 v when|9.7 van why|10.1 an cmp|10.2 a cmp|10.3 a thing|10.4 v want|10.5 an cmp|10.6 n thing|10.7 p base|11.1 v want|11.2 v when|11.3 v when|11.4 np thing|12.1 van why|12.2 va cmp|12.3 v may|12.4 van why|12.5 v may|12.6 van say|13.1 v may|13.2 van why|13.3 a say|13.4 v want|13.5 n if|13.6 n num|14.1 n want|14.2 van say|14.3 n who|14.4 v ask|14.5 n num|15.1 v want|15.2 v want|15.3 v want|15.4 v thing|16.1 v who|16.2 v ask|16.3 v want,if|16.4 v when|16.5 v why|17.1 van say|17.2 van say|17.3 van if,when|17.4 v may|17.5 vn say|17.6 v when|18.1 v who|18.2 v who|18.3 v when|18.4 va if|18.5 v when|18.6 v if|19.1 v who|19.2 v ask|19.3 v why,who|19.4 v why|19.5 van say|20.1 v who|20.2 v who|20.3 v when|20.4 v say|20.5 n say,thing|20.6 v cmp|21.1 v who|21.2 v when|21.3 v when|21.4 a cmp|21.5 v want,ask|22.1 v who|22.2 v ask,who|22.3 v ask|22.4 va if|22.5 van why|22.6 n cmp|23.1 v who|23.2 va if|23.3 v want|23.4 v want|23.5 v when|23.6 v base`.split('|').map(x => { const [i, p, o] = x.split(' '); return [i, {p, o: o.split(',')}]; }));
const JFORMS = [['Основа', 'ます', 'Основа: 読み'], ['Словарная', 'る', 'Словарная форма: 読む'], ['ない-форма', 'ない', 'ない-форма: 読まない'], ['て-форма', 'て', 'て-форма: 読んで'], ['た-форма', 'た', 'た-форма: 読んだ'], ['Могу', 'える', 'Могу: 読める'], ['ば-форма', 'ば', 'ば-форма: 読めば'], ['Волевая', 'よう', 'Давай: 読もう'], ['Страдательная', 'られる', 'Со мной сделали: 読まれる'], ['Побудительная', 'させる', 'Заставить, разрешить: 読ませる']];
let JFT = null; const jwFt = () => JFT ??= (() => { const o = {'18.2': new Set(['て-форма']), '19.2': new Set(['Основа']), '20.2': new Set(['Основа']), '21.2': new Set(['て-форма'])}; for (const r of JG.map.verbs[0].rows) for (const x of r.items) (o[x[2]] ??= new Set()).add(r.name); return o; })();
const JFL = {q: '', on: {}}, JFR = [[[['known', 'Знаю', 'Вопросы здесь или урок в Anki'], ['bad', 'Забываю', 'Ошибся в вопросах или давно не повторял'], ['new', 'Новые', 'Ещё не проходил']], (i, k) => JZ[i] === k], [JFORMS, (i, k) => !!jwFt()[i]?.has(k)], [[['v', 'Глагол', 'Крепится к глаголу'], ['a', 'Прилаг.', 'Про прилагательные'], ['n', 'Сущ.', 'Про существительные и числа'], ['p', 'Частица', 'Частицы и конец фразы']], (i, k) => JTAG[i].p.includes(k)], [JABOUT, (i, k) => JTAG[i].o.includes(k)]];
const jwOk = (i, skip) => JFR.every(([K, t], r) => { if (r === skip) return true; const on = K.filter(k => JFL.on[r + k[0]]); return !on.length || on.some(k => t(i, k[0])); });
const jwFb = (r, K) => K.map(([k, l, h]) => `<button data-r="${r}" data-k="${k}" aria-pressed="${!!JFL.on[r + k]}"${h ? ` title="${esc(h)}"` : ''}>${l}</button>`).join('');
const JWI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
function jWork(id, sess){
  const keep = !!$('.gwk') && lastHtml === JWH, C = gMem().cards, P = gPlanHead(); JWS = sess || null; document.body.classList.remove('sess');
  const was = JWT; if (id) JWT = id; else if (!JWT || !JT[JWT]) JWT = P.nw[0]?.id || P.due[0]?.id || gTopics().filter(t => C[t.id]).pop()?.id || gTopics()[0].id;
  if (keep) { jwPlan(P); jwList(); jwShow(JWT, was !== JWT); return jwKeys(); }
  JWH = `<div class="wv gwk">
    <div class="card wv-l"><label class="wv-q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg><input type="text" id="jwf" placeholder="Поиск" aria-label="Поиск темы" autocomplete="off" spellcheck="false"><em id="jwfn"></em></label><div class="wv-i jw-i" id="jwl">${jwRows().map(x => `<section data-n="${x.n}"><header title="${esc(`Урок ${x.n}. ${x.name}`)}"><b>${x.n}</b><em></em><button title="Повторить урок" aria-label="Повторить урок ${x.n}">${RV}</button></header><div>${x.ids.map(i => `<a class="jw-r" data-id="${i}" href="#t-${i}"><b>${jwPlain(jwN(i))}</b><span>${jwPlain(JGV[i]?.s || JT[i].g || '')}</span></a>`).join('')}</div></section>`).join('')}<div class="cat-0" hidden>Таких тем нет<button>Сбросить</button></div></div></div>
    <div class="gw-w"><div class="card gw-h" id="jww"></div><div class="gw-b" id="gwb"></div></div>
    <div class="gw-r"><div class="card gw-f">${jwTabs('t')}
      <div id="jff">${[[0, 'Статус', JFR[0][0]], [2, 'Часть речи', JFR[2][0]], [1, 'Форма глагола', JFORMS], [3, 'О чём', JABOUT]].map(([r, n, K]) => `<h3>${n}${r ? '' : '<button id="jf0" hidden></button>'}</h3><div class="gw-q q${r}" role="group" aria-label="${n}">${jwFb(r, K)}</div>`).join('')}</div>
      <div class="wv-g"><div class="hd"><b></b><span></span></div><div id="fg" aria-label="Уроки"></div></div></div>
      <div class="card gw-d"><div class="hd"><b>Сегодня</b><span></span></div><div class="jw-n" id="jwn"></div><div id="jwb"></div></div></div></div>`;
  show(JWH, 'wvm', () => {
    const L = $('#jwl'), q = $('#jwf'), B = $('#gwb'); q.value = JFL.q; jwPlan(gPlanHead()); jwList(); jwShow(JWT, true); jwKeys(); loadAmx('ja'); if (!JA) loadJa().then(() => $('.gwk') && $('#jwl') && jwList());
    if (!QUIET && MV.until <= performance.now()) { mvRows(L, 'section header,.jw-r'); mvIn($$('.gw-f>.sw,#jff h3,#jff .gw-q,.gw-f .wv-g>.hd'), {dy: 7, step: 16, max: 150, dur: 340}); mvIn($$('.gw-d>*'), {dy: 7, step: 30, dur: 340}); }
    document.fonts?.load('600 21px "Klee One"', [...new Set(JSON.stringify(JPX) + JSON.stringify(JG))].filter(c => c > '\u2e00').join('')).then(() => $('.gwk') && jwShow(JWT)).catch(() => {});
    L.onclick = e => { const b = e.target.closest('header button'); if (b) return jwRun(jwRows().find(x => x.n == b.closest('section').dataset.n).ids.filter(i => gMem().cards[i])); const a = e.target.closest('.jw-r'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); jwGo(a.dataset.id); };
    const press = e => { const b = e.target.closest('.gw-q button'); if (!b || b.disabled) return; const k = b.dataset.r + b.dataset.k; JFL.on[k] = !JFL.on[k]; jwSift(); L.scrollTop = 0; MV.rows = 1; const a = $(`.jw-r[data-id="${JWT}"]`), f = $('.jw-r:not([hidden])', L); if (f && a.hidden) jwGo(f.dataset.id); else if (f) a.scrollIntoView({block: 'nearest'}); MV.rows = 0; mvRows(L, 'section:not([hidden]) header,.jw-r:not([hidden])'); }; $('#jff').onclick = press;
    q.oninput = () => { JFL.q = q.value; jwSift(); L.scrollTop = 0; if (!q.value) $(`.jw-r[data-id="${JWT}"]`).scrollIntoView({block: 'center'}); };
    q.onkeydown = e => { if (e.key === 'Enter') { const a = $('.jw-r:not([hidden])', L); if (a) { jwGo(a.dataset.id); q.blur(); } } if (e.key === 'Escape') { q.value = ''; q.oninput(); q.blur(); } if (e.key === 'ArrowDown') { e.preventDefault(); q.blur(); const a = $('.jw-r:not([hidden])', L); if (a) jwGo(a.dataset.id); } };
    $('#jf0').onclick = $('.cat-0 button', L).onclick = () => { JFL.q = q.value = ''; JFL.on = {}; jwSift(); $(`.jw-r[data-id="${JWT}"]`).scrollIntoView({block: 'center'}); };
    B.onclick = e => { const g = e.target.closest('a[data-id]'); if (g) { e.preventDefault(); return jwGo(g.dataset.id); } const x = e.target.closest('[data-x]'); if (x) return jwSay(+x.dataset.x); if (e.target.closest('#gws')) return jwSay(JWN);
      const s = e.target.closest('[data-say]'); if (s) { jwDark(); return say(s.dataset.say, 'ja'); } };
    const g = $('#fg'); g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = jwRows().find(x => x.n == b.dataset.g), V = x.ids.filter(i => !$(`.jw-r[data-id="${i}"]`).hidden); if (!V.length) return; jwGo(V[0]); $(`#jwl section[data-n="${x.n}"]`).scrollIntoView(); };
    g.onpointerover = e => { const b = e.target.closest('button'); jwTell(b ? +b.dataset.g : +JWT.split('.')[0]); }; g.onpointerleave = () => jwTell(+JWT.split('.')[0]);
  }, 'g');
}
const jwGo = id => { if (id === JWT) return; JWT = id; JWS = null; history.replaceState(history.state, '', '#t-' + id); jwShow(id, true); };
const jwAsk = () => { if (JWS) return JWS(); const c = gMem().cards[JWT]; SS = newSession([{id: JWT, mode: c ? c.relearn ? 'relearn' : 'review' : 'new'}], true); SS.phase = 'quiz'; if (location.hash === '#s') route(); else location.hash = 's'; };
function jwKeys(){ keys(e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return; const V = $$('.jw-r:not([hidden])'), i = V.findIndex(a => a.dataset.id === JWT), to = d => { e.preventDefault(); const a = V[i + d]; if (a) jwGo(a.dataset.id); }, n = JPX[JWT]?.x.length || 1;
  if (e.key === 'ArrowDown') to(1); else if (e.key === 'ArrowUp') to(-1); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); jwSay((JWN + (e.key === 'ArrowRight' ? 1 : n - 1)) % n); }
  else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) jwSay(JWN); } else if (e.key === 'Enter' && !e.repeat && !e.target.closest?.('a,button')) { e.preventDefault(); jwAsk(); } }); }
/* the marks in the list: a green dot is known, a yellow one is being forgotten; the bars of the lessons as in the Word List */
function jwList(){ jwKnow(); const C = gMem().cards, R = jwRows(), top = Math.max(...R.map(x => x.ids.length)); for (const x of R) { const s = $(`#jwl section[data-n="${x.n}"]`), n = x.ids.filter(i => JZ[i] === 'known').length; $('em', s).textContent = `${n}/${x.ids.length}`; $('button', s).style.visibility = x.ids.some(i => C[i]) ? '' : 'hidden'; for (const i of x.ids) { const a = $(`[data-id="${i}"]`, s); a.classList.toggle('done', JZ[i] === 'known'); a.classList.toggle('due', JZ[i] === 'bad'); } }
  $('#fg').style.setProperty('--b', '1.5px'); $('#fg').innerHTML = R.map(x => `<button data-g="${x.n}" aria-label="${esc(`Урок ${x.n}, ${x.name}`)}"><i style="height:${Math.round(30 + 70 * x.ids.length / top)}%"><u style="height:${Math.round(x.ids.filter(i => JZ[i] === 'known').length / x.ids.length * 100)}%"></u></i><em>${x.n}</em></button>`).join(''); if (JWT) jwBar(); jwSift(); mvFirst($('#fg')); }
const jwTell = g => { const x = jwRows().find(x => x.n === g), h = $('.gwk .wv-g .hd'); if (!x || !h) return; h.firstElementChild.innerHTML = `${g}<i>${esc(x.name)}</i>`; h.lastElementChild.textContent = `${x.ids.filter(i => JZ[i] === 'known').length}/${x.ids.length}`; };
const jwBar = () => { const les = +JWT.split('.')[0]; $$('#fg button').forEach(b => { const g = +b.dataset.g; b.classList.toggle('on', g === les); b.classList.toggle('nm', (g === 1 || g % 5 === 0) && Math.abs(g - les) > 1); }); jwTell(les); };
/* what is left in the list: the search and the filters together; in a group one hit is enough, the groups add up; what would leave nothing is switched off.
   The search looks at names and meanings first, at the texts and sentences only when no name fits; romaji finds kana */
function jwSift(){
  const L = $('#jwl'); if (!L) return; const A = $$('.jw-r', L), any = Object.values(JFL.on).some(Boolean), v = JFL.q.trim().toLowerCase(), k = romajiToKana(v, true); let n = 0;
  const hit = (i, all) => { const t = JT[i], p = JPX[i], x = (i + ' ' + plainJ([t.t, JGV[i]?.w, t.g, JGV[i]?.s, all && JGV[i]?.d].join(' ')) + ' ' + (all && p ? p.x.map(y => jxP(y[0]) + ' ' + y[1]).join(' ') : '')).toLowerCase(); return x.includes(v) || /[ぁ-ん]/.test(k) && !/[a-z]/.test(k) && x.includes(k); };
  const all = v && !A.some(a => hit(a.dataset.id)), F = new Set(A.map(a => a.dataset.id).filter(i => !v || hit(i, all)));
  $$('section', L).forEach(s => { let m = 0; $$('.jw-r', s).forEach(a => { const h = F.has(a.dataset.id) && jwOk(a.dataset.id); a.hidden = !h; if (h) m++; }); s.hidden = !m; const b = $(`#fg [data-g="${s.dataset.n}"]`); if (b) b.disabled = !m; n += m; }); $('.cat-0', L).hidden = !!n;
  $('#jwfn').textContent = v || any ? n : ''; const z = $('#jf0'); z.hidden = !any; z.textContent = 'сбросить';
  $$('#jff .gw-q button').forEach(b => { const r = +b.dataset.r, on = !!JFL.on[r + b.dataset.k]; b.setAttribute('aria-pressed', on); b.disabled = !on && !A.some(a => F.has(a.dataset.id) && jwOk(a.dataset.id, r) && JFR[r][1](a.dataset.id, b.dataset.k)); });
}
/* today: what waits, how well it is remembered, the button */
function jwPlan(P){
  const C = gMem().cards, m = overallMem(), now = Date.now(), nil = !P.due.length && !P.nw.length, mins = Math.max(1, Math.round(P.nw.length * 3 + P.due.length * 1.5)), old = gTopics().filter(t => C[t.id]);
  $('#jwn').innerHTML = [[P.nw.length, pl(P.nw.length, 'новая', 'новые', 'новых')], [P.due.length, 'повторить'], [m === null ? '—' : pct(m) + '<i>%</i>', 'память']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('.gw-d .hd span').textContent = nil ? 'готово' : `${mins} мин`; $('#jwb').innerHTML = `<button class="btn main">${nil ? 'Повторить слабые' : P.did ? 'Продолжить' : 'Начать'}</button>`; const b = $('#jwb button'); b.disabled = nil && !old.length;
  b.onclick = () => nil ? jwRun(old.sort((a, b) => memOf(C[a.id], now) - memOf(C[b.id], now)).slice(0, 8).map(t => t.id)) : JWS ? JWS() : location.hash = 's';
}
function jwShow(id, move){
  const t = JT[id], v = JGV[id] || {}, c = gMem().cards[id], p = JPX[id], W = $('#jww'), B = $('#gwb'); if (!t || !W) return; if (move) { JWN = v.i || 0; jwDark(); }
  $$('.jw-r.on').forEach(a => a.classList.remove('on')); const a = $(`.jw-r[data-id="${id}"]`); a.classList.add('on'); if (move) { const L = $('#jwl'), y = a.getBoundingClientRect(), o = L.getBoundingClientRect(); if (y.top < o.top - 60 || y.bottom > o.bottom + 60) a.closest('section').scrollIntoView(); a.scrollIntoView({block: 'nearest'}); }
  jwBar();
  const ja = x => /[А-Яа-яё]/i.test(plainJ(x)) ? '' : plainJ(x).replace(/[()（）]/g, ''), snd = p ? ja(p.m[1]) : '';
  const hd = (t, r) => `<div class="hd"><b>${t}</b>${r ? `<span>${r}</span>` : ''}</div>`;
  W.innerHTML = `<h1>${rich(jwN(id))}</h1><em>${rich(v.s || t.g || '')}</em><div class="gw-a"><button class="gw-k" id="jwk" aria-pressed="${JZ[id] === 'known'}" title="${c ? `Помню ${pct(memOf(c, Date.now()))}%. ` : ''}Отметить самому: знаю или нет">Знаю</button><button class="btn main" id="jwq">Вопросы</button></div><p>${rich(v.d || t.r || '')}</p>`;
  $('#jwk').onclick = () => { const k = JZ[id] !== 'known'; (gMem().own ??= {})[id] = k ? Date.now() : -Date.now(); persist(); jwList(); $('#jwk').setAttribute('aria-pressed', k); };
  const kl = `gw-b${v.t ? '' : ' not'}`, bh = `${v.t ? `<div class="card">${hd(rich(v.T || 'Как меняется'))}<div class="gw-t">${v.t.map(([u, m, d]) => `<div ${ja(m) ? `data-say="${esc(ja(m))}"` : ''}><small>${rich(u)}</small><b>${rich(m)}</b>${d ? `<i>${rich(d)}</i>` : ''}</div>`).join('')}</div></div>` : ''}
    ${p ? `<div class="card gw-f1">${hd('Во фразе')}<div class="gw-s" id="gws"></div><div class="gw-x">${p.x.map(([j, r], i) => `<button data-x="${i}"><span class="ja" lang="ja">${jxH(j)}</span><em>${esc(r)}</em></button>`).join('')}</div></div>
    <div class="gw-2${v.n?.length ? '' : ' one'}"><div class="card">${hd('Частая ошибка')}<div class="gw-m"><p class="no"><i>✗</i><span>${rich(p.m[0])}</span></p><p class="yes" ${snd ? `data-say="${esc(snd)}"` : ''}><i>✓</i><span>${rich(p.m[1])}</span></p></div><p class="gw-c">${rich(p.m[2])}</p></div>${v.n?.length ? `<div class="card">${hd('Ещё')}<div class="gw-n">${v.n.map(x => `<p>${rich(x)}</p>`).join('')}</div></div>` : ''}</div>` : ''}`;
  if (B._h !== bh || !B.firstElementChild) { B.className = kl; B.innerHTML = B._h = bh; } else $('.gw-2', B)?.classList.remove('long');
  { const h = $('h1', W), e = $('em', W); let f = 24; for (h.style.fontSize = f + 'px'; f > 15 && (h.scrollWidth > h.clientWidth + 1 || e.offsetHeight > 24);) h.style.fontSize = --f + 'px'; } $('#jwq').onclick = jwAsk; if ($('#gws')) jwCut(); jwTiles($('.gw-t', B)); { const M = $('.gw-2', B), Q = $$('.gw-m p>span', B), fit = () => Q.forEach(e => jwW(e, 15, 11)); fit(); if (Q.some(e => parseFloat(e.style.fontSize) < 14)) { M.classList.add('long'); fit(); } const n = $('.gw-n', B); if (n) jwHt(n, 12.5, 11, 98); }
  const on = performance.now(); if (move) JWA = on; const gone = (on - JWA) / 1000;   // JWA: when the topic began to come in
  if (gone < .46) [...$$('p', W), ...$$('.card>:not(.hd)', B)].forEach((e, k) => { if (e.classList.contains('jw-in')) return; e.classList.add('jw-in'); e.style.animationDelay = (Math.min(k, 5) * .03 - gone).toFixed(3) + 's'; });
}
/* the tiles: all of one size, as many in a row as the longest word allows, the rows even */
function jwTiles(G){ if (!G) return; const A = [...G.children], n = A.length; G.style.setProperty('--n', n); G.classList.add('fit'); const w = Math.max(...A.map(e => e.offsetWidth)); G.classList.remove('fit'); let k = Math.min(n, 6, Math.max(1, Math.floor((G.clientWidth + 8) / (w + 8)))); let f = k; while (f > 1 && n % f) f--; k = f > 1 && n / f <= 5 ? f : Math.ceil(n / Math.ceil(n / k)); if (n > 2 * k) k = Math.ceil(n / 2); G.style.setProperty('--n', k); for (let z = 16; z > 11 && [...G.querySelectorAll('b')].some(e => e.scrollWidth > e.parentNode.clientWidth - 16);) G.style.setProperty('--fz', --z + 'px'); G.closest('.gw-b')?.classList.toggle('two', n > k); }   // full rows first: a pair stands side by side
/* the sentence in pieces, its meaning under every piece */
function jwCut(){
  const x = JPX[JWT].x[JWN], b = JGV[JWT]?.b?.[JWN] || [[x[0], '']], S_ = $('#gws');
  S_.innerHTML = `<div class="gw-p">${b.map(([s, g, u]) => `<span class="${/^\[[^\]]*\]$/.test(s) ? 'gw-k' : ''}"><b><span class="ja" lang="ja">${jxH(s)}</span></b><i>${esc(g)}</i></span>${u ? `<u>${esc(u)}</u>` : ''}`).join('')}</div><p><button aria-label="Послушать">${JWI}</button>${esc(x[1])}</p>`;
  { const P = $('.gw-p', S_); let f = 20; for (P.style.setProperty('--f', f + 'px'); f > 13 && P.scrollWidth > P.clientWidth + 1;) P.style.setProperty('--f', --f + 'px'); } $$('.gw-x .ja').forEach(e => jwW(e, 15, 11));
  $$('.gw-x button').forEach((e, i) => e.classList.toggle('on', i === JWN));
}
const jwDark = () => { JWK++; $$('.gw-p .now').forEach(e => e.classList.remove('now')); $('.gw-s')?.classList.remove('run'); };
/* the sentence sounds, and the piece that is being said lights up: time goes to the pieces by their kana */
function jwSay(i){
  const x = JPX[JWT]?.x[i]; if (!x) return; jwDark(); if (i !== JWN) { JWN = i; jwCut(); $$('.gw-p>span').forEach((e, k) => { e.classList.add('jw-in'); e.style.animationDelay = k * .02 + 's'; }); }
  const S_ = $('.gw-s'), E = $$('.gw-p>span', S_), my = JWK, old = audio, at = performance.now(), b = JGV[JWT]?.b?.[i]; say(jxP(x[0]), 'ja'); if (!b) return; S_.classList.add('run');
  const W = b.map(([s, , u]) => [[...s.replace(/\[|\]/g, '').replace(/\{[^|{}]*\|([^{}]*)\}/g, '$1').replace(/[ゃゅょぁぃぅぇぉャュョァィゥェォ]/g, '')].length, u ? /、/.test(u) ? 1.6 : 2.6 : 0]); W.at(-1)[1] = 0; const sum = W.reduce((a, w) => a + w[0] + w[1], 0); let lim = null;
  const tick = () => { if (my !== JWK || !S_.isConnected) return; const a = audio; if (a === old || !a.duration) { if (performance.now() - at > 6000 || a !== old && a.dataset.gone) return jwDark(); return requestAnimationFrame(tick); }
    if (!lim) { lim = [0, a.duration]; if (a.buf) { const d = a.buf.getChannelData(0), r = a.buf.sampleRate; let p = 0, q = d.length - 1; while (p < q && Math.abs(d[p]) < .02) p += 16; while (q > p && Math.abs(d[q]) < .02) q -= 16; lim = [p / r, q / r]; } }
    if (a.ended || a.stopped) return jwDark(); const t = (a.currentTime - lim[0]) / (lim[1] - lim[0]) * sum; let s = 0, on = -1; W.forEach(([w, u], k) => { if (t >= s && t < s + w) on = k; s += w + u; }); E.forEach((e, k) => e.classList.toggle('now', k === on)); if (t > sum) return jwDark(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
/* ---------- the form map: a table, all of it on one screen; the colour says which forms he knows ---------- */
let JFG = 0, JFH = false;   // the part of the map that is open; meanings hidden
function jwForms(){
  const M = JG.map, jp = x => `<span class="ja" lang="ja">${jwPlain(x)}</span>`, row = r => ({t: `<span class="ja" lang="ja">${furiH(r.title)}</span>`, n: r.name.replace('-', '\u2011').replace('прилагательное', 'прил.'), why: `${rich(r.sub)}. ${rich(M.why[r.name] || '')}`, L: r.items.map(([j, e, id]) => [jp(j), rich(e), id])});
  const parts = [['Глагол', () => M.verbs[JMV].rows.map(row)], ['Остальное', () => { const L = M.other.flatMap(g => g.rows.map(row)); return [...L.filter(x => x.L.length > 4), ...L.filter(x => x.L.length <= 4)]; }]];
  show(`<div class="wv gwk gfm"><div class="card wv-w jf-w"><header><div class="seg" id="jfp">${parts.map(([n], i) => `<button data-i="${i}">${n}</button>`).join('')}</div><div class="seg" id="jfv">${M.verbs.map((x, i) => `<button data-v="${i}" class="ja" lang="ja">${esc(x.label)}</button>`).join('')}</div>
      <button class="jf-e" id="jfx" title="Спрятать значения и вспомнить самому" aria-label="Спрятать значения"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="no" d="M4 20 20 4"/></svg></button><p class="jf-k" id="jfk"></p>${jwTabs('m')}</header>
    <div class="jf-g" id="jfg"></div><footer><p id="jfy"></p></footer></div></div>`, 'wvm', () => {
    const G = $('#jfg'), Y = $('#jfy'); let R = [];
    const tell = i => { const x = R[i]; Y.innerHTML = x?.why ? `<b>${x.n}</b> ${x.why}` : ''; };
    const draw = move => { jwKnow(); R = parts[JFG][1](); G.className = `jf-g jf-m${JFH ? ' hide' : ''}`; G.innerHTML = R.map((x, i) => `<section class="${x.L.length <= 4 ? 'jf-2' : ''}" data-i="${i}"><h2>${x.t}<small>${x.n}</small></h2><div>${x.L.map(([j, e, id]) => `<a href="#t-${id}" class="${JZ[id] || 'new'}"><b>${j}</b><span>${e}</span></a>`).join('')}</div></section>`).join('');
      { const H = $$('.jf-2', G); if (H.length % 2) H.pop().classList.remove('jf-2'); H.forEach((e, i) => e.classList.toggle('jf-a', !(i % 2))); } $$('a', G).forEach(a => { if ([...a.children].some(e => e.scrollWidth > e.clientWidth)) a.classList.add('jf-x'); }); $$('#jfv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === JMV)); $$('#jfp button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === JFG)); $('#jfv').style.visibility = JFG ? 'hidden' : '';
      const N = k => R.flatMap(x => x.L).filter(x => (JZ[x[2]] || 'new') === k).length; $('#jfk').innerHTML = [['known', 'знаю'], ['bad', 'забываю'], ['new', 'новые']].filter(([k]) => k !== 'bad' || N(k)).map(([k, l]) => `<span class="${k}">${l}<b>${N(k)}</b></span>`).join('');
      $('#jfx').setAttribute('aria-pressed', JFH); tell(0); if (move) mvRows(G, 'section'); };
    G.onpointerover = e => { const x = e.target.closest('section'); if (x) tell(+x.dataset.i); };
    $('#jfp').onclick = e => { const b = e.target.closest('button'); if (b) { JFG = +b.dataset.i; draw(true); } }; $('#jfv').onclick = e => { const b = e.target.closest('button'); if (b) { JMV = +b.dataset.v; draw(true); } };
    $('#jfx').onclick = () => { JFH = !JFH; G.classList.toggle('hide', JFH); $$('.see', G).forEach(a => a.classList.remove('see')); $('#jfx').setAttribute('aria-pressed', JFH); };
    G.onclick = e => { const a = e.target.closest('a'); if (a && JFH && !a.classList.contains('see')) { e.preventDefault(); a.classList.add('see'); } };
    keys(e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const d = {ArrowRight: 1, ArrowLeft: -1}[e.key], n = M.verbs.length; if (d && !JFG) { e.preventDefault(); JMV = (JMV + d + n) % n; draw(true); } if (e.key === 'Escape') location.hash = 'lessons'; });
    draw(); if (!JA) loadJa().then(() => G.isConnected && draw()); document.fonts?.ready.then(() => G.isConnected && draw());
  }, 'g');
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
/* Japanese topics: sentences {漢字|かんじ} with [..] round the key part (data/ja_plus.json) */
const jxH = s => s.split(/(\[[^\]]*\])/).map(p => { const k = p[0] === '[', h = (k ? p.slice(1, -1) : p).replace(/\{([^|{}]*)\|([^{}]*)\}|([^{}]+)/g, (m, a, b, c) => c !== undefined ? esc(c) : `<ruby>${a}<rt>${b}</rt></ruby>`); return k ? `<span class="hl">${h}</span>` : h; }).join('');
const jxP = s => s.replace(/\[|\]/g, '').replace(/\{([^|{}]*)\|[^{}]*\}/g, '$1');
const jxB = t => `<button class="play" data-jsay="${esc(t)}" aria-label="Послушать">${I.play}</button>`;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-jsay]'); if (b) { e.preventDefault(); e.stopPropagation(); say(b.dataset.jsay, 'ja', b); } });
const jxEx = id => { const p = S.lang === 'ja' && JPX[id]; return p ? `<section class="jsec jx-s"><span class="eye">Примеры</span>${p.x.map(([j, t]) => `<div class="jx">${jxB(jxP(j))}<p class="ja" lang="ja">${jxH(j)}</p><p class="jx-r">${esc(t)}</p></div>`).join('')}</section>
    <section class="jsec"><span class="eye">Частая ошибка</span><div class="jx-m"><p class="no"><i>✗</i><span>${rich(p.m[0])}</span></p><p class="yes"><i>✓</i><span>${rich(p.m[1])}</span>${/[А-Яа-яё〜…→]/i.test(p.m[1]) ? '' : jxB(plainJ(p.m[1]).replace(/\[|\]/g, ''))}</p><p class="why">${rich(p.m[2])}</p></div></section>` : ''; };
const jxNo = id => { const n = S.lang === 'ja' && JPX[id]?.n; return n?.length ? `<section class="jsec"><span class="eye">Тонкости</span><ul>${n.map(x => `<li>${rich(x)}</li>`).join('')}</ul></section>` : ''; };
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
    ${jxEx(id)}
    ${t.o ? sec('Откуда', `<p>${rich(t.o)}</p>`) : ''}
    ${t.v ? sec('Все варианты', [].concat(t.v).map(jgTable).join('')) : ''}
    ${t.e ? sec('Исключения', `<ul>${t.e.map(x => `<li>${rich(x)}</li>`).join('')}</ul>`) : ''}
    ${t.c ? sec('Сравнение', jgTable(t.c)) : ''}
    ${jxNo(id)}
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
function gTopicPage(id, sess){
  if (!gNeed()) return;
  const all = gTopics(), i = all.findIndex(t => t.id === id); if (i < 0) { location.hash = 'lessons'; return; }
  if (S.lang === 'ja' && DESK()) return jWork(id, sess);
  const prev = all[i - 1], next = all[i + 1], c = gMem().cards[id], m = gMem().cards, now = Date.now();
  const n = gTopic(id).q.length, btn = n ? `<button class="btn main" id="gtest">К вопросам · ${Math.min(c ? REV_N : NEW_N, n)}</button>` : `<button class="btn main" id="gtest">${c ? 'Повторил' : 'Прочитал'}</button>`;
  const bind = V => {
    // straight to the questions: the topic is already on the screen, no second reading page
    const go = sess || (() => { SS = newSession([{id, mode: c ? (c.relearn ? 'relearn' : 'review') : 'new'}], true); SS.phase = 'quiz'; location.hash = 's'; if (location.hash === '#s') route(); });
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
    if (S.lang === 'ja' && DESK()) return gTopicPage(it.id, () => { SS.phase = 'quiz'; route(); });
    return panelPage(`<div class="pbar"><span class="mute">Тема ${SS.i + 1} из ${SS.queue.length} · новая</span><a href="#lessons">Выйти</a></div>${topicBody(it.id)}
      <div class="gfoot"><span></span><button class="btn main" id="gq">${t.q.length ? 'К вопросам' : 'Прочитал'} · Enter</button></div>`, V => {
      const go = () => { SS.phase = 'quiz'; route(); };
      $('#gq', V).onclick = go; keys(e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    });
  }
  if (S.lang === 'ja') return jqBlock();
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
/* ---------- Japanese questions (23 Dec) ----------
   A new topic goes from easy to hard: choose, fill the gap, put in order, write. Reviews mix up to four topics; every question is
   remembered in the topic's card (c.q: key -> [day, right?]): missed ones come first, then unseen, then the oldest, writing before choosing.
   A missed question comes back in the same session until it is right; the mark of the topic counts the first try only. */
const JQ_R = {choice: 0, fill: 1, order: 2, write: 3};
const jqKey = q => { const t = q.k + (q.q || '') + (q.ru || '') + (q.ja || '') + (q.t || []).join(''); let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
const jqLen = q => q.k === 'write' ? q.a[0].length : 0;
function jqPick(it){
  const t = gTopic(it.id), M = gMem().cards[it.id]?.q || {}, all = shuffle(t.q).map(q => ({q, id: it.id, key: jqKey(q), m: M[jqKey(q)]})), out = [], take = (L, n) => { for (const x of L) if (n > 0 && !out.includes(x)) { out.push(x); n--; } };
  if (it.mode === 'new') { const by = k => all.filter(x => x.q.k === k); take(by('choice'), 3); take(by('fill'), 1); take(by('order'), 1); take(by('write').sort((a, b) => jqLen(a.q) - jqLen(b.q)).filter((x, i, A) => i % Math.max(1, Math.floor(A.length / 3)) === 0), NEW_N - out.length); take(all, NEW_N - out.length);
    return out.sort((a, b) => JQ_R[a.q.k] - JQ_R[b.q.k] || jqLen(a.q) - jqLen(b.q)); }
  const old = all.sort((a, b) => (a.m ? a.m[0] : 0) - (b.m ? b.m[0] : 0)), hard = x => JQ_R[x.q.k] > 1;
  take(old.filter(x => x.m && !x.m[1]), 3); take(old.filter(hard), 3 - out.filter(hard).length); take(old.filter(x => !hard(x)), REV_N - out.length); take(old, REV_N - out.length);
  return out.slice(0, REV_N);
}
function jqBlock(){
  const its = [SS.queue[SS.i]]; if (its[0].mode !== 'new') for (let k = SS.i + 1; k < SS.queue.length && its.length < 4 && SS.queue[k].mode !== 'new'; k++) its.push(SS.queue[k]);
  const sets = its.map(jqPick), items = []; if (its.length === 1) items.push(...sets[0]); else for (let k = 0; k < REV_N; k++) shuffle(sets).forEach(x => x[k] && items.push(x[k]));
  jaQuiz(items, {mixed: its.length > 1, end: res => {
    const say = its.map(it => { const R = res.filter(x => x.id === it.id), sc = R.length ? R.filter(x => x.good).length / R.length : 1, fresh = !gMem().cards[it.id], g = sc < 0.6 ? 1 : sc < 0.8 ? 2 : sc < 1 ? 3 : fresh ? 3 : 4;
      const was = gMem().cards[it.id]?.q, c = rateTopic(it, g, sc); c.q = {...was}; R.forEach(x => c.q[x.key] = [dayNo(), x.good ? 1 : 0]); return {it, g, c, n: R.length, ok: R.filter(x => x.good).length}; });
    persist();
    if (say.length === 1) { const x = say[0]; toast(`<b class="${x.g >= 3 ? 'tok' : 'tbad'}">${x.ok}/${x.n} · ${['', 'не закрепилось', 'слабо', 'хорошо', 'отлично'][x.g]}</b> ${esc(plainJ(gTopic(x.it.id).t))} · ${x.g === 1 ? 'вернётся в конце' : 'повтор ' + dueLabel(x.c)}`, true); }
    else { const ok = say.reduce((a, x) => a + x.ok, 0), n = say.reduce((a, x) => a + x.n, 0), bad = say.filter(x => x.g < 3); toast(`<b class="${bad.length ? 'tbad' : 'tok'}">${ok}/${n}</b> ${bad.length ? 'слабее: ' + bad.map(x => esc(plainJ(gTopic(x.it.id).t))).join(', ') : 'все темы держатся'}`, true); }
    gNext(); }});
}
/* right answers in another word order or in an equally polite form are right too */
const JQ_ADV = /^(明日|今日|昨日|今朝|今晩|毎日|毎晩|毎朝|週末|今|来年|来週|先週|時々|全然|一緒に|あまり|よく|たくさん|たいてい|もう|まだ|ちょっと|とても|すぐ|もっと)$/;
function jqFree(a, tiles){
  const x = plainJ(a).replace(/[。？！\s]+$/, ''); if (/[、。」]|と(思|言)/.test(x)) return [];
  let C = tiles ? tiles.map(plainJ) : x.replace(/(?<=[ぁ-ん])(?=たけし)/g, '|').replace(/([ぁ-ん])(?=[一-龯々ァ-ヶA-Z])/g, '$1|').split('|').flatMap(c => { const m = c.match(/^(明日|今日|昨日|今朝|今晩|毎日|毎晩|毎朝|週末|来年|来週|先週|時々|全然|今)(?=[一-龯ァ-ヶ])/); return m && !/^今[年月週度]/.test(c) ? [m[1], c.slice(m[1].length)] : [c]; });
  const last = C.pop(), out = []; let g = '';
  for (const c of C) { const w = g + c; if (JQ_ADV.test(w)) { out.push(w); g = ''; continue; } if (/[ぁ-ん](んで|いで)$|[一-龯](んで|いで|って|て)$|て[もは]$|んで[もは]$|いで[もは]$/.test(c) || /(こと|よう|ため)に$/.test(c) || (/い$|な$/.test(c) || /[一-龯](い|な|き[なの])[一-龯]/.test(c)) && out.some(w => /が$/.test(w)) || /[うくぐすつぬぶむるたい]の[がはをに]$/.test(c) && out.length) return []; if (/(の|な|と|い)$/.test(c) && !/ない$/.test(c) || /^[^ぁ-ん]*[一-龯][いきぎしちにみりびえけせてねべめれ]に$/.test(c)) { g = w; continue; } if (!/(は|を|に|で|が|も|へ|より|ごろ|ぐらい)$/.test(c)) return []; out.push(w); g = ''; }
  const fin = normAnswer(g + last); if (!out.length || out.length > 4) return [];
  const res = [], P = (a, rest) => { if (!rest.length) return res.push(a.join('') + fin); rest.forEach((w, i) => P([...a, w], rest.filter((_, j) => j !== i))); }; P([], out.map(normAnswer)); return res;
}
const jqCan = k => jaSame(k).replace(/(く|じゃ|でわ)ありませんでした/g, (m, a) => (a === 'く' ? a : 'じゃ') + 'なかったです').replace(/(く|じゃ|でわ)ありません/g, (m, a) => (a === 'く' ? a : 'じゃ') + 'ないです').replace(/でわな(い|か)/g, 'じゃな$1').replace(/かふぇ/g, 'きっさてん');
const jqOk = (typed, q) => { if (writeOk(typed, q)) return true; const u = jqCan(normAnswer(typed)), v = jqCan(normAnswer(typed).replace(JA_WHEN_WA, '$1')); return !!u && [...q.a, ...(q.r || [])].some(x => { const w = jqCan(normAnswer(x)); return w === u || w === v; }) || !!u && q.a.some(a => jqFree(a).some(x => { const w = jqCan(x); return w === u || w === v; })); };
/* what was written against the right answer: the letters that differ are marked in both */
function jqDiff(got, want){
  const toks = s => { const o = []; let i = 0; s = String(s).replace(/\[|\]/g, ''); s.replace(JP_RUN, (m, at) => { if (at > i) [...s.slice(i, at)].forEach(c => o.push([c, null])); furiTok(m).forEach(x => o.push(x)); i = at + m.length; return m; }); [...s.slice(i)].forEach(c => o.push([c, null])); return o; };
  const seq = T => T.flatMap(([t, r], k) => [...(r || t)].filter(c => !/[\s。．、，？！?!]/.test(c)).map(c => [normAnswer(c) || c, k])), A = toks(got), B = toks(want), a = seq(A), b = seq(B), n = a.length, m = b.length, L = Array.from({length: n + 1}, () => new Uint8Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i][0] === b[j][0] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const xa = new Set(a.map((_, i) => i)), xb = new Set(b.map((_, i) => i)); for (let i = 0, j = 0; i < n && j < m;) if (a[i][0] === b[j][0]) { xa.delete(i++); xb.delete(j++); } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  const H = (T, q, X) => { const bad = new Set([...X].map(i => q[i][1])); return T.map(([t, r], k) => { const h = r ? `<ruby>${esc(t)}<rt>${r}</rt></ruby>` : esc(t); return bad.has(k) ? `<u>${h}</u>` : h; }).join(''); };
  return {got: H(A, a, xa), want: H(B, b, xb), d: xa.size + xb.size};
}
/* the task (small) and the phrase itself (large) */
function jqAsk(q){
  const t = q.q || q.ru || '', m = t.match(/^([^«»]*?):?\s*«(.+)»\.?\s*(.*)$/), kind = {choice: 'Выбери', fill: 'Вставь пропуск', order: 'Собери фразу', write: 'Напиши по-японски'}[q.k];
  if (q.k === 'write' && q.ja) return [t.replace(/\.$/, ''), rich(q.ja), 1];
  if (q.k === 'write' && !m) return [kind, rich(t)];
  if (q.k === 'fill' || q.k === 'order') return [kind, rich(t)];
  if (m && !/[«»]/.test(m[2])) return [[m[1].replace(/^Переведи/, kind).trim() || kind, m[3].replace(/^\(|\)$/g, '')].filter(Boolean).map(x => rich(x)).join(' · '), rich(m[2])];
  return [kind, rich(t)];
}
function jaQuiz(items, o){
  busy = true; const N = items.length, res = []; let i = 0, tm = null;
  let P; loadAmx('ja');
  const quit = () => { clearTimeout(tm); keys(null); busy = false; };
  const step = () => {
    clearTimeout(tm); if (!P.isConnected) return; if (i >= items.length) { quit(); return o.end(res); }
    const it = items[i], {q} = it, me = i, t = gTopic(it.id), [lab, big, isJ] = jqAsk(q); let ans = false, picked = false;
    const right = q.k === 'write' ? q.a[0] : q.k === 'fill' ? q.ja.replace('＿', q.o[q.a]) : q.k === 'order' ? q.t.join('') : q.o[q.a], snd = /[぀-ヿ㐀-鿿]/.test(right) && !/[А-Яа-яё…·→]/i.test(right) ? plainJ(right) : null;
    const next = () => { if (i !== me) return; i++; step(); };
    const ord = q.o ? shuffle(q.o.map((x, j) => [x, j])) : [], tiles = q.k === 'order' ? shuffle([...q.t, ...(q.x || [])]) : [];
    P.innerHTML = `<div class="jq-q"><small>${it.again ? 'Ещё раз · ' : ''}${lab}</small><h2 class="${isJ ? 'j' : ''}">${big}</h2></div>
      <div class="jq-a k-${q.k}">${q.k === 'fill' ? `<p class="jq-s ja" lang="ja">${rich(q.ja.split('＿')[0])}<b id="jgap"></b>${rich(q.ja.split('＿')[1])}</p>` : ''}
        ${q.o ? `<div class="jq-o ${q.k === 'fill' || q.o.every(x => plainJ(x).length < 7) ? 'row' : q.o.length % 2 || q.o.some(x => plainJ(x).length > 15) ? 'one' : ''}" style="--n:${q.o.length}">${ord.map(([x, j], n) => `<button data-j="${j}"><kbd>${n + 1}</kbd><span>${rich(x)}</span></button>`).join('')}</div>` : ''}
        ${q.k === 'order' ? `<div class="jq-t" id="jans"></div><div class="jq-t pool" id="jpool">${tiles.map((x, n) => `<button data-n="${n + 1}"><kbd>${n + 1}</kbd><span class="ja" lang="ja">${rich(x)}</span><i hidden>${esc(x)}</i></button>`).join('')}</div>` : ''}
        ${q.k === 'write' ? '<input id="jin" class="ja" lang="ja" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="ответ: romaji или かな" aria-label="Ответ">' : ''}</div>
      <div class="jq-f" id="jfb"></div><footer class="jq-b">${q.o ? '' : '<button class="btn main" id="jok">Проверить</button>'}</footer>`;
    if (me) $$('.jq-q,.jq-a', P).forEach(e => e.classList.add('jw-in')); { const h = $('.jq-q h2', P); jwHt(h, isJ ? 34 : 26, 15, 82); }
    const Q = $('#JQS'), sq = $$('.jq-g i', Q); sq.forEach((e, k) => e.className = k < res.length ? res[k].good ? 'ok' : 'no' : k === i ? 'cur' : ''); $('.jq-n b', Q).textContent = Math.min(i + 1, N); $('.jq-i', Q).innerHTML = '';
    const F = $('#jfb', P), B = $('.jq-b', P);
    const fin = (good, own) => {
      if (ans) return; ans = true; const R = {id: it.id, key: it.key, good}; if (!it.again) { res.push(R); $$('#JQS .jq-g i')[i].className = good ? 'ok' : 'no'; } if (!good && (it.again || 0) < 3) items.push({...it, again: (it.again || 0) + 1});
      let L = ''; if (!good && own) { const best = (q.k === 'write' ? q.a : [right]).map(a => jqDiff(own, a)).sort((x, y) => x.d - y.d)[0]; L = `<p class="no"><i>✗</i><span class="ja" lang="ja">${best.got}</span></p><p class="yes"><i>✓</i><span class="ja" lang="ja">${best.want}</span>${snd ? jxB(snd) : ''}</p>`; }
      else if (snd) L = `<p class="yes"><i>✓</i><span class="ja" lang="ja">${rich(right)}</span>${jxB(snd)}</p>`;
      F.innerHTML = L; $('.jq-i', Q).innerHTML = `<h3>${rich(t.t)}</h3><b>${rich(JGV[it.id]?.s || t.g || '')}</b><p>${rich(JGV[it.id]?.d || t.r || '')}</p>`; { const h = $('.jq-i h3', Q); jwHt(h, 18, 13, 46); jwW(h, parseFloat(h.style.fontSize), 12); } $$('.jq-f p>span', P).forEach(e => jwW(e, e.parentNode.className === 'no' ? 16 : 22, 12)); F.className = 'jq-f ' + (good ? 'good' : 'bad');
      B.innerHTML = `${!good && !q.o ? '<button class="btn" id="jovr" title="Мой ответ тоже правильный">Засчитать</button>' : ''}<button class="btn main" id="jnx">Дальше</button>`;
      $('#jnx', B).onclick = next;
      if ($('#jovr', B)) $('#jovr', B).onclick = () => { if (i !== me) return; R.good = true; if (items[items.length - 1].key === it.key && items.length - 1 > i) items.pop(); next(); };
      if (snd) say(snd, 'ja', $('.play', F)); const a = snd && AMX.ja?.[snd] ? audio : null, t0 = Date.now();
      if (good) { const w = () => { if (i !== me) return; const dt = Date.now() - t0; if (dt > 900 && (!a || audio !== a || a.ended || a.dataset.gone || dt > 9000)) return tm = setTimeout(next, a ? 350 : 0); tm = setTimeout(w, 100); }; w(); }
    };
    const pick = j => { if (ans) return; $$('.jq-o button', P).forEach(b => { b.disabled = true; b.classList.toggle('right', +b.dataset.j === q.a); b.classList.toggle('wrong', +b.dataset.j === j && j !== q.a); }); if (q.k === 'fill') { const g = $('#jgap', P); g.innerHTML = rich(q.o[q.a]); g.className = j === q.a ? 'good' : 'bad'; } fin(j === q.a); };
    $$('.jq-o button', P).forEach(b => b.onclick = () => pick(+b.dataset.j)); $('#JQS .jq-x').onclick = quit;
    const move = b => { if (ans || !b) return; const A = $$('.jq-t button', P), at = A.map(x => x.getBoundingClientRect()); ($('#jpool', P).contains(b) ? $('#jans', P) : $('#jpool', P)).appendChild(b);
      A.forEach((x, k) => { const y = x.getBoundingClientRect(), dx = at[k].left - y.left, dy = at[k].top - y.top; if (dx || dy) x.animate?.([{transform: `translate(${dx}px,${dy}px)`}, {transform: 'none'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)'}); }); };
    $$('.jq-t button', P).forEach(b => b.onclick = () => move(b));
    const check = () => { if (ans) return next(); if (q.k === 'order') { const got = $$('#jans button i', P).map(x => x.textContent).join(''); if (!got) return; const g = normAnswer(got); fin(got === right || jqFree(right, q.t).includes(g) && $$('#jans button', P).length === q.t.length, got); $$('.jq-t button', P).forEach(b => b.disabled = true); return; }
      const W = $('#jin', P); if (!W) return; if (!W.value.trim()) return W.focus(); W.value = romajiToKana(W.value, true); const good = jqOk(W.value, q); W.readOnly = true; W.className = 'ja ' + (good ? 'good' : 'bad'); fin(good, W.value); };
    if ($('#jok', B)) $('#jok', B).onclick = check;
    if (q.k === 'write') { const W = $('#jin', P); W.oninput = e => { if (e.isComposing || !/[a-z]/i.test(W.value)) return; const p = W.selectionStart === W.value.length; W.value = romajiToKana(W.value, false); if (p) W.setSelectionRange(W.value.length, W.value.length); }; setTimeout(() => W.isConnected && W.focus({preventScroll: true}), 40); }
    keys(e => { if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Enter') { if (e.repeat || e.target.closest?.('a')) return; e.preventDefault(); return ans ? next() : check(); }
      if (ans) { if (e.key === ' ' && snd) { e.preventDefault(); say(snd, 'ja', $('.play', F)); } return; } if (e.target.id === 'jin') return;
      if (q.k === 'order') { if (/^[1-9]$/.test(e.key)) move($(`#jpool [data-n="${e.key}"]`, P)); if (e.key === 'Backspace') { e.preventDefault(); move($('#jans', P).lastElementChild); } }
      else if (ord[+e.key - 1]) pick(ord[+e.key - 1][1]); });
  };
  show(`<div class="wv jq-w"><section class="card wv-w jq" id="JQ"></section><aside class="card jq-y" id="JQS"><header class="jq-n"><b></b><span>/ ${N}</span><a href="#lessons" class="jq-x">Выйти</a></header><div class="jq-g">${'<i></i>'.repeat(N)}</div><div class="jq-i"></div></aside></div>`, 'wvm', () => { P = $('#JQ'); step(); }, 'g');
}
/* after a topic: the next one of today's queue, or home */
function gNext(){
  if (SS && (!SS.single || SS.lesson) && SS.i < SS.queue.length) return route();
  if (SS?.lesson) { SS = null; location.hash = 'lessons'; return; }
  const left = buildQueue(); SS = null;
  if (left.length) { SS = newSession(left); if (location.hash === '#s') route(); else location.hash = 's'; return; }
  toast('Грамматика на сегодня готова', true); location.hash = S.lang === 'ja' ? 'lessons' : 'home';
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
function jgMap(){
  if (S.lang !== 'ja') { location.hash = 'lessons'; return; } if (!gNeed()) return; if (DESK()) return jwForms();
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
        if (names.includes('Japanese::Japanese: Kanji A')) L.kLeft = Object.values(await akCall('getDeckStats', {decks: ['Japanese::Japanese: Kanji A']})).reduce((a, x) => a + x.new_count, 0);
        L.since = (await akCall('findCards', {query: q + ' introduced:' + span})).length; L.newAll = L.wNew + L.kNew;
      }
      if (lang === 'de') { L.wNew = (await akCall('findCards', {query: q + ' is:new'})).length; L.wIntro = (await akCall('findCards', {query: q + ' introduced:1'})).length; L.since = (await akCall('findCards', {query: q + ' introduced:' + span})).length; L.newAll = L.wNew; }
      // word states by note: zh = Hanzi field; ja words = Kanji or reading, ja kanji = third field of «Kanji» notes
      const rv = new Set(revN), lr = new Set(lrnN), info = await akNotes(nids), st = {}, kst = {};
      for (const n of info) { if (!n || !n.fields) continue; const f = akFields(n), s = rv.has(n.noteId) ? 'known' : lr.has(n.noteId) ? 'learning' : 'new', get = k => (f.find(x => x[0] === k) || [])[1];
        if (lang === 'zh') { const h = get('Hanzi'); if (h) st[h] = s; }
        else if (n.modelName === 'Kanji') { const k = f[2]?.[1]; if (k) kst[k] = s; }
        else { const k = get('Kanji') || get('Back'); if (k) st[k] = s; } }
      L.st = st; L.mat = matN.length; if (lang === 'ja') { L.kst = kst; L.kr = 1; }   // marks: «знаю» = on review in Anki (6 Dec: 21+ days marked only 5 words); 21+ days only counted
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
  if (!akCode || Date.now() - (akCloudGet.t || 0) < 8000) return; akCloudGet.t = Date.now();   // asked a moment ago
  let d = null; try { d = await akRpc('lcm_get', {p_code: akCode}); } catch (e) { akCloudGet.t = 0; return; }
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
    for (const [id, w] of Object.entries(m.own || {})) if (Math.abs(w) > Math.abs(x.own?.[id] || 0)) (x.own ??= {})[id] = w;   // «знаю» marked by hand: the later mark wins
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
  for (const k of ['wsel', 'wselJ']) if (b[k] && (b[k].at || 0) > (o[k]?.at || 0)) o[k] = b[k];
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
let bgStale = false; const BOOT = Date.now(); const bgRedraw = () => { if (location.hash === '#lq') lqFit?.words?.(lqWords()); if (Date.now() - BOOT < 20000) { bgStale = false; stApplyNow(); } else bgStale = true; };   // the first data right after opening the page is drawn at once; later only marked
function bgFlush(){ if (!bgStale) return; bgStale = false; stApplyNow(); }
function stApply(){ bgRedraw(); }
function stApplyNow(){ if (!busy && !SS && PLAN && /^#?(home|words.*|lessons)?$/.test(location.hash.replace('#', ''))) { stApplying = true; try { refresh(); } finally { stApplying = false; } } }
async function stSync(){ const ch = await stPull(); if (ch) stApply(); if (stDirty) stPush(); stUI(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Promise.allSettled([stSync(), akCloudGet()]).then(bgFlush); else if (stT) { clearTimeout(stT); stT = null; stPush(); } });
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
  if (ja && JA) { JA.words.forEach(w => { const s = ja.st?.[w.h]; if (s) w.s = s; }); JA.chars.forEach(c => { const s = ja.kst?.[c.h]; if (s) c.s = s === 'learning' && !ja.kr ? 'known' : s; }); }
  const de = AK?.langs?.de;   // German cards keep the word with its article in «Back»
  if (de?.st && DE) DE.words.forEach(w => { const s = de.st[(w.a ? w.a + ' ' : '') + w.h] || de.st[w.h]; if (s) w.s = s; });
  if ($('.sx.ok') && SX.P?.G && !SX.P.G.snap && AK?.langs?.[S.lang]?.st) sxFill();   // the statistics opened before the first answer of Anki: now with the same count of known words as on the home page
}
/* ---------- трудные слова: forgotten after being learned (lapses), tagged leech, or stuck in learning ----------
   Read from Anki on every sync and kept in the snapshot (so the phone has it too) and in localStorage «lcm-hard»
   (so the list stays when Anki is closed). Dates are ISO days, shown as «N дн.» at render time. */
async function akHard(q, lang){
  const ids = await akCall('findCards', {query: q + ' (prop:lapses>=1 OR tag:leech OR (is:learn prop:reps>=4))'}); if (!ids.length) { sxHn(lang, 0); return []; }
  const info = []; for (let i = 0; i < ids.length; i += 40) info.push(...await akCall('cardsInfo', {cards: ids.slice(i, i + 40)}));   /* a card is 50 KB: all at once were 41 MB in one piece */
  const rl = await akCall('getReviewsOfCards', {cards: ids.map(String)});
  const day = ms => isoD(dayDate(dayNo(ms))), add = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoD(d); }, out = []; let hn = 0;
  for (const c of info) {
    if (!c || !c.fields) continue;
    const f = akFields(c), get = k => (f.find(x => x[0] === k) || [])[1];
    const w = lang === 'zh' ? get('Hanzi') : c.modelName === 'Kanji' ? f[2]?.[1] : get('Kanji') || get('Back') || f[0]?.[1]; if (!w) continue;
    const r = get('Pinyin') || get('Reading') || get('Kana') || '';
    const m = get('Meaning') || get('English') || get('Translation') || (f.find(([k, v]) => v && v !== w && v !== r && !/^(Key|Example|Audio|Day|Write)/.test(k)) || [])[1] || '';
    const log = (rl[c.cardId] || []).slice().sort((a, b) => a.id - b.id); if (!log.length) continue;
    const fails = log.filter(x => x.ease === 1), rv = log.filter(x => x.type === 1), last = log[log.length - 1]; if (c.queue !== -1 && sxDif(log.map(x => [x.id, x.ease, x.ivl, x.lastIvl, x.factor, x.time, x.type])).d >= SXH) hn++;
    out.push({w, r: r.slice(0, 40), m: m.slice(0, 80), l: c.lapses || 0, a: fails.length, k: day(log[0].id), f: fails.length ? day(fails[fails.length - 1].id) : null,
      p: rv.length ? Math.round(rv.filter(x => x.ease > 1).length / rv.length * 100) : null,
      n: c.queue < 0 ? null : last.ivl > 0 ? add(day(last.id), last.ivl) : today(),   // n = next review day, null = suspended
      c: log.length, iv: c.interval > 0 ? c.interval : 0, e: c.factor ? Math.round(c.factor / 10) : null, lr: day(last.id), fd: fails.map(x => day(x.id))});
  }
  sxHn(lang, hn); return out.sort((x, y) => y.l - x.l || y.a - x.a || (y.f || '').localeCompare(x.f || '')).slice(0, 300);
}
function hardSave(A){ try { const o = JSON.parse(localStorage.getItem('lcm-hard') || '{}'); for (const [l, x] of Object.entries(A?.langs || {})) if (x?.hard) o[l] = {at: A.at, list: x.hard}; localStorage.setItem('lcm-hard', JSON.stringify(o)); } catch (e) {} }
const hardOf = lang => { if (akOn() && AK.langs[lang]?.hard) return {at: AK.at, list: AK.langs[lang].hard}; try { return JSON.parse(localStorage.getItem('lcm-hard') || '{}')[lang] || null; } catch (e) { return null; } };
/* how many words are hard (difficulty from 5 of 10, the same rule as on the page #hard); counted at every look into Anki and on the page itself */
const hardN = lang => { try { return JSON.parse(localStorage.getItem('lcm-hn') || '{}')[lang] ?? null; } catch (e) { return null; } };
const hardBtn = lang => { const n = hardN(lang); return `<a class="hardb" href="#hard"><i${n ? '' : ' class="off"'}></i>трудные слова${n != null ? `<b>${n}</b>` : ''}</a>`; };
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
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastAct < 120e3) akCloudGet(); }, 30e3);   // answers from the phone: the Anki add-on puts them in the cloud within a minute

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
    cells += `<i class="${cls}" style="animation-delay:${Math.min(550, wk * 19 + dow * 7)}ms" title="${tip}"></i>`;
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
/* Data of the statistics: the deck's whole review log (getReviewsOfCards in chunks), the words themselves and card counts, kept in IndexedDB «lcm-tx» (works with Anki closed);
   full reload once in 20 h, otherwise only cards answered since the last look; every 30 s while the page is open.
   «В памяти» = the card's interval is at least a day (Anki's review queue). */
const TX = {data: {}, calc: {}, busy: false, ok: null, msg: '', live: 0, timer: null};
const txDB = (() => { let p; const db = () => p ??= new Promise((ok, no) => { const r = indexedDB.open('lcm-tx', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const go = (mode, f) => db().then(d => new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }));
  return {get: k => go('readonly', s => s.get(k)), set: (k, v) => go('readwrite', s => s.put(v, k))}; })();
const txN = (v, d = 0) => v == null || !isFinite(v) ? '—' : (+v).toLocaleString('ru', {minimumFractionDigits: d, maximumFractionDigits: d});
const txDay = dn => dayDate(dn).toLocaleDateString('ru', {day: 'numeric', month: 'short'}).replace('.', '');
const txHM = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const txRet = (ok, n) => n ? ok / n * 100 : null;
const isoDn = iso => dayNo(Date.parse(iso + 'T12:00:00'));

/* ---------- Anki ---------- */
async function akEnsure(){
  for (const u of [AK_URL, ...AK_PORTS.map(p => 'http://127.0.0.1:' + p)]) { if (!u) continue; AK_URL = u; try { if (await akCall('version', {}, 2500) >= 6) return true; } catch (e) {} }
  AK_URL = null; return false;
}
const txWord = (n, lang) => { const f = akFields(n), get = k => (f.find(x => x[0] === k) || [])[1], w = (lang === 'zh' ? get('Hanzi') : n.modelName === 'Kanji' ? f[2]?.[1] : get('Kanji') || get('Back')) || f[0]?.[1] || '';
  const r = get('Pinyin') || get('Reading') || get('Kana') || (lang === 'ja' && get('Back') !== w ? get('Back') : '') || '', m = get('Meaning') || get('English') || get('Translation') || (f.find(([k, v]) => v && v !== w && v !== r && !/^(Key|Example|Audio|Day|Write)/.test(k)) || [])[1] || '';
  const dx = document.createElement('textarea'); dx.innerHTML = m; return [w.slice(0, 60), r === w ? '' : r.slice(0, 40), dx.value.slice(0, 120)]; };
async function txFetch(lang, full){
  const deck = AK_DECK[lang], q = `"deck:${deck}"`, old = TX.data[lang], say = m => { TX.msg = m; txStatus(); };
  const since = old?.at ? dIdx(isoD(dayDate(dayNo(old.at))), today()) + 1 : 999;
  if (!old || since > 300) full = true;
  const D = full ? {v: 1, lang, cards: {}, rl: {}, at: 0, full: 0} : old;
  const ids = await akCall('findCards', {query: q + (full ? ' -is:new' : ' rated:' + since)}, 30000);
  const cnt0 = Object.fromEntries(ids.map(c => [c, old?.rl[c]?.length || 0]));
  for (let i = 0; i < ids.length; i += 250) {
    if (ids.length > 250) say(`читаю историю ответов, ${Math.min(i + 250, ids.length)} из ${ids.length}`);
    const r = await akCall('getReviewsOfCards', {cards: ids.slice(i, i + 250).map(String)}, 90000);
    for (const [cid, v] of Object.entries(r || {})) D.rl[cid] = (v || []).filter(Boolean).map(e => [e.id, e.ease, e.ivl, e.lastIvl, e.factor, e.time, e.type]).sort((a, b) => a[0] - b[0]);
  }
  const bare = Object.keys(D.rl).filter(c => !D.w?.[c]).length;   // the words behind the cards: asked once per card
  if (bare) { D.w ??= {}; const nn = await akCall('findNotes', {query: q + (bare > 40 || full ? ' -is:new' : ' rated:' + since)}, 30000);
    for (let i = 0; i < nn.length; i += 250) { if (nn.length > 250) say(`читаю слова, ${Math.min(i + 250, nn.length)} из ${nn.length}`); for (const n of await akCall('notesInfo', {notes: nn.slice(i, i + 250)}, 60000)) if (n?.fields) { const w = txWord(n, lang); for (const c of n.cards || []) D.w[c] = w; } } }
  if (full || !D.fsAt || Date.now() - D.fsAt > 3e5 || (lang === 'ja' && !D.kan)) {
    const cnt = async x => (await akCall('findCards', {query: q + ' ' + x}, 30000)).length;
    D.nAll = await cnt(''); D.nNew = await cnt('is:new'); D.nSusp = await cnt('is:suspended');
    D.susp = await akCall('findCards', {query: q + ' is:suspended'}, 30000);
    if (lang === 'ja') D.kan = await akCall('findCards', {query: q + ' note:Kanji'}, 30000);   // Japanese: kanji cards are counted apart from words
    D.fsAt = Date.now();
  }
  TX.fresh = !old || full || ids.some(c => (D.rl[c]?.length || 0) !== (cnt0[c] || 0)); D.at = Date.now(); if (full) D.full = D.at;
  TX.data[lang] = D; delete TX.calc[lang];
  txDB.set('tx:' + lang, D).catch(() => {});
}
async function txLoad(mode){
  if (TX.busy) return; TX.busy = true; TX.quiet = mode === 'auto'; TX.fresh = false; txStatus();
  const l = S.lang;
  try {
    if (!TX.data[l]) { const c = await txDB.get('tx:' + l).catch(() => null); if (c?.v === 1) TX.data[l] = c; }
    if (mode !== 'auto') stDraw();
    if (!await akEnsure()) { TX.ok = false; TX.msg = ''; return; }
    TX.ok = true; const D = TX.data[l];
    await txFetch(l, mode === 'full' || !D || Date.now() - (D.full || 0) > 20 * 36e5);
    TX.msg = ''; TX.live = Date.now();
  } catch (e) { TX.ok = false; TX.msg = 'Anki не ответил: ' + (e.name === 'AbortError' ? 'слишком долго' : e.message); }
  finally { TX.busy = false; if (mode === 'auto' && $('.sx.ok')) TX.stale ||= TX.fresh; else { TX.stale = false; stDraw(); } txStatus(); if (S.lang !== l && /^#(stats|hard)$/.test(location.hash)) setTimeout(txLoad, 0); }
}

/* ---------- one pass over the log ---------- */
function txCalc(lang){
  const D = TX.data[lang]; if (!D) return null;
  const T0 = Date.now(), key = (D.at || 0) + '|' + Math.floor(T0 / 6e4);
  if (TX.calc[lang]?.key === key) return TX.calc[lang];
  const td = dayNo(T0), ev = [];
  let d0 = td;
  for (const [cid, L] of Object.entries(D.rl)) {
    if (!L?.length) continue;
    let prev = 0;
    for (const [ms, , ivl] of L) {
      const dn = dayNo(ms), now = ivl > 0 ? ivl : 0; if (dn < d0) d0 = dn;
      if ((now > 0) !== (prev > 0)) ev.push([ms, now > 0 ? 1 : -1, 0, cid]); if ((now >= 21) !== (prev >= 21)) ev.push([ms, 0, now >= 21 ? 1 : -1, cid]);
      prev = now;
    }
  }
  ev.sort((a, b) => a[0] - b[0]);
  const N = td - d0 + 1, K = [];
  let v = 0, ei = 0;
  for (let i = 0; i < N; i++) { const dn = d0 + i, o = v;
    while (ei < ev.length && dayNo(ev[ei][0]) <= dn) v += ev[ei++][1];
    K.push([o, v]); }
  return TX.calc[lang] = {key, ev, D, td, d0, N, K, KK: !!D.kan};   // K = words in memory at the start and at the end of each day
}
/* ---------- the pages #stats and #hard (22 Dec 2026, the fourth version; the owner: «где удержание? где важная статистика? понадобавлял дерьма, которым я никогда пользоваться не буду») ----------
   Boards: overview, words, kanji (ja) or hanzi (zh), grammar, time, what he forgets (tones, accent, articles, kinds, similar words: he asked for them back on 23 Dec), hard words. Every board fits the window; ← → go from one to the next. No toys: only what decides what to study next:
   retention (the same numbers as Anki's true retention), what waits and what comes, strong and young stock, the forgetting curve, weak lessons, level and pace, time by kind.
   Words and kanji are never mixed (sxRev: w, k). Hard words: difficulty from 0 to 10 (sxDif); from 5 it is hard, from 7 very hard. SVG in real pixels, drawn once and again only when the size or the choice changes. */
const SXH = 5, SXV = 7, SX = {r: 30, iso: null, sel: null, f: 'all', k: 'd', dir: -1, q: '', pg: 0, t: sessionStorage.getItem('lcm-stt') || 'all', C: null, P: null, key: null, wait: null};
const sxW = n => pl(n, 'слово', 'слова', 'слов'), sxD = n => pl(n, 'день', 'дня', 'дней'), sxLD = dn => dayDate(dn).toLocaleDateString('ru', {day: 'numeric', month: 'long'}), sxCls = w => /[\u3040-\u30ff\u4e00-\u9fff]/.test(w) ? 'zh' : '';
const sxFor = n => n <= 0 ? ['учу', ''] : n < 45 ? [n, sxD(n)] : n < 365 ? [txN(n / 30.4), 'мес.'] : [txN(n / 365, 1), pl(Math.floor(n / 365), 'год', 'года', 'лет')], sxTm = ms => ms < 36e5 ? [txN(ms / 6e4), 'мин'] : [txN(ms / 36e5, ms < 36e6 ? 1 : 0), 'ч'], sxU = ([v, u]) => `${v}${u ? `<small>${u}</small>` : ''}`, sxS = ([v, u]) => v + (u ? ' ' + u : '');
const sxPc = v => v == null ? '—' : `${txN(v)}<small>%</small>`, sxLv = d => d >= SXV ? ['очень трудное', 'var(--bad)'] : d >= SXH ? ['трудное', 'var(--k-back)'] : d >= 2.5 ? ['обычное', 'var(--mute)'] : ['лёгкое', 'var(--mute)'];

/* the difficulty of a word, 0..10: how often he forgets it lately (35%, an answer loses half its weight in 60 days), how many times it fell (30%), the minutes it took (20%), how short it holds (15%) */
const sxDif = (L, now = Date.now()) => { let a = 0, b = 0, f = 0, t = 0, iv = 0; for (const e of L) { if (!(e[1] > 0) || e[0] > now) continue; t += Math.min(e[5] || 0, 12e4); iv = Math.max(0, e[2]); if (e[6] !== 1) continue; const w = Math.pow(.5, (now - e[0]) / DAYMS / 60); a += w; if (e[1] === 1) { b += w; f++; } }
  const p = [Math.min(1, (b + .3) / (a + 2) / .6), Math.min(1, Math.log2(1 + f) / Math.log2(13)), Math.min(1, Math.log2(1 + t / 6e4) / Math.log2(17)), 1 - Math.min(1, Math.log2(1 + iv) / Math.log2(91))]; return {d: Math.round((3.5 * p[0] + 3 * p[1] + 2 * p[2] + 1.5 * p[3]) * 10) / 10, p, f, t, iv}; };
const sxHn = (lang, n) => { try { localStorage.setItem('lcm-hn', JSON.stringify({...JSON.parse(localStorage.getItem('lcm-hn') || '{}'), [lang]: n})); } catch (e) {} };

/* ---------- the numbers ---------- */
const SXC = [['rep', 'Повторение'], ['new', 'Новые слова'], ['back', 'Забытые заново'], ['kan', 'Кандзи'], ['gram', 'Грамматика'], ['phon', 'Фонетика'], ['self', 'Слова на сайте']];
function sxPrep(C){
  if (C.sx) return C.sx; const D = C.D, lang = D.lang || S.lang, sp = new Set((D.susp || []).map(String)), kan = new Set((D.kan || []).map(String)), cs = [], now = Date.now(); let d0 = C.d0;
  for (const k of Object.keys(S.time)) if (dayT(k, lang) >= 60) d0 = Math.min(d0, isoDn(k)); d0 = Math.max(d0, C.td - 1500); const N = C.td - d0 + 1, days = Array.from({length: N}, () => ({c: {}, ms: 0, n: 0, nw: 0, y: [0, 0], m: [0, 0]})), hrs = [];
  for (const [id, L0] of Object.entries(D.rl)) { const L = (L0 || []).filter(e => e[1] > 0), n = L.length; if (!n) continue; const kn = kan.has(id); let seen = false;
    for (const e of L) { const dn = dayNo(e[0]), x = days[dn - d0], t = Math.min(e[5] || 0, 12e4); if (!x) continue; const k = kn ? 'kan' : e[6] === 0 ? 'new' : e[6] === 2 ? 'back' : 'rep'; x.c[k] = (x.c[k] || 0) + t; x.n++; if (e[1] === 1) x.bad = (x.bad || 0) + 1; x.at = (x.at || 0) + t; if (!seen && e[6] === 0) x.nw++; seen = true; const ok = e[1] > 1 ? 1 : 0, rv = e[6] === 1;
      hrs.push([dn, new Date(e[0]).getHours(), t, rv, ok]); if (rv) { const o = e[3] >= 21 ? x.m : x.y; o[0]++; o[1] += ok; } if (!(x.t0 <= e[0])) x.t0 = e[0]; if (!(x.t1 >= e[0])) x.t1 = e[0]; }
    if (sp.has(id)) continue; const w = D.w?.[id] || [], rv = L.filter(e => e[6] === 1), last = L[n - 1], iv = Math.max(0, last[2]), ld = dayNo(last[0]); cs.push({id, L, n, w: w[0] || '…', r: w[1] || '', m: w[2] || '', kan: kn, rv: rv.length, ok: rv.filter(e => e[1] > 1).length, lapse: rv.filter(e => e[1] === 1), due: iv > 0 ? ld + iv : ld, ...sxDif(L, now)}); }
  days.forEach((x, i) => { const k = isoD(dayDate(d0 + i)); for (const c of ['gram', 'phon', 'self']) { const v = sec(k, c, lang) * 1e3; if (v) x.c[c] = v; } x.ms = Object.values(x.c).reduce((a, v) => a + v, 0); });
  const M = new Array(C.N).fill(0); let v = 0, ei = 0; for (let i = 0; i < C.N; i++) { while (ei < C.ev.length && dayNo(C.ev[ei][0]) <= C.d0 + i) v += C.ev[ei++][2]; M[i] = v; }
  cs.sort((a, b) => b.d - a.d || b.t - a.t); return C.sx = {C, cs, d0, N, days, hrs, M, by: new Map(cs.map(c => [c.id, c])), hard: cs.filter(c => c.d >= SXH), T: cs.reduce((a, c) => a + c.t, 0)};
}
const sxFrom = P => Math.max(P.d0, SX.r ? P.C.td - SX.r + 1 : P.d0);
function sxSum(P, a, b){ const o = {c: {}, ms: 0, at: 0, n: 0, nw: 0, y: [0, 0], m: [0, 0], act: 0, best: 0, len: b - a + 1}; for (let d = Math.max(a, P.d0); d <= b; d++) { const x = P.days[d - P.d0]; for (const k in x.c) o.c[k] = (o.c[k] || 0) + x.c[k]; o.ms += x.ms; o.at += x.at || 0; o.n += x.n; o.nw += x.nw; for (const k of ['y', 'm']) { o[k][0] += x[k][0]; o[k][1] += x[k][1]; } if (x.ms >= 6e4) { o.act++; if (x.ms > o.best) { o.best = x.ms; o.bd = d; } } } o.r = o.y[0] + o.m[0] >= 20 ? (o.y[1] + o.m[1]) / (o.y[0] + o.m[0]) * 100 : null; return o; }

/* ---------- what he knows of the LANGUAGE (not of the cards): words by lesson, characters, topics ---------- */
const SXRU = Object.fromEntries('口 рот,亻 человек,人 человек,一 один,氵 вода,水 вода,艹 трава,女 женщина,讠 речь,言 речь,日 солнце,木 дерево,大 большой,十 десять,目 глаз,囗 ограда,宀 крыша,子 ребёнок,月 луна,心 сердце,忄 сердце,扌 рука,手 рука,土 земля,辶 путь,饣 еда,食 еда,钅 металл,金 металл,纟 нить,糸 нить,火 огонь,灬 огонь,王 нефрит,玉 нефрит,竹 бамбук,⺮ бамбук,田 поле,石 камень,门 дверь,车 повозка,雨 дождь,见 видеть,贝 деньги,足 нога,⻊ нога,走 идти,衣 одежда,衤 одежда,力 сила,刂 нож,刀 нож,又 рука,阝 холм,广 навес,疒 болезнь,犭 зверь,犬 собака,马 лошадь,鱼 рыба,鸟 птица,米 рис,禾 зерно,山 гора,小 малый,彳 шаг,攵 удар,页 голова,白 белый,黑 чёрный,穴 пещера,立 стоять,八 восемь,儿 ноги,冫 лёд,夕 вечер,尸 тело,巾 ткань,工 работа,弓 лук,戈 копьё,户 дверь,斤 топор,方 сторона,止 стоп,气 воздух,牛 корова,父 отец,生 жизнь,皿 посуда,礻 обряд,示 обряд,耳 ухо,虫 насекомое,行 идти,角 рог,里 деревня,青 синий,音 звук,高 высокий,丶 точка,丿 черта,乙 крючок,二 два,厶 свой,勹 обёртка,匕 ложка,卜 гадание,寸 вершок,夂 шаг,幺 нить,廴 шаг,毛 шерсть,爫 когти,羊 овца,老 старый,舌 язык,西 запад,身 тело,长 длинный,面 лицо,首 голова'.split(',').map(x => x.split(' ')));
const sxHan = s => [...new Set(String(s || '').match(/[\u3400-\u9fff]/g) || [])], sxNz = w => w.replace(/^\(?(der|die|das)\)?(\/(der|die|das|-?e))?\s+/, '').replace(/,.*$/, '').trim();
const sxTok = s => String(s).toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean), sxStem = t => t.length > 4 ? t.replace(/(est|sten|ten|en|em|er|es|et|te|st|e|n|t|s)$/, '') : t;
const SXFN = new Set('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner ich du er sie es wir ihr mich dich sich uns euch mir dir ihm ihnen ihn mein meine meinen meinem meiner meines dein deine deinen deinem deiner sein seine seinen seinem seiner ihre ihren ihrem ihrer unser unsere unseren unserem unserer euer eure ist sind bin bist seid war waren hat habe haben hast habt hatte hatten wird werden wurde wurden im am zum zur vom beim ins ans ja nein nicht und oder aber dass'.split(' '));
const SXNAME = {ja: 'Кандзи', zh: 'Иероглифы'};   // German has no characters of its own: five sections
/* the kind of a word, read from its form and translation */
const SXNO = /^(がくせい|だいがくせい|りゅうがくせい|やさい|とけい|けいざい|たいてい|ごめんなさい|二日酔い|お手洗い|間違い|無駄遣い)$|[〜～~]|ぐらい|ください|こと/;
const sxKind = (w, lang) => { const h = w.h, e = w.m || ''; if (lang === 'de') return w.a ? 'Существительные' : / /.test(h.replace(/^sich /, '')) || /[.!?]$/.test(h) ? 'Выражения' : /^(sich )?[a-zäöüß]+n$/.test(h) && /(ть|ться|чь|ти|тись)([\s,;(]|$)/.test(e) ? 'Глаголы' : 'Качества и связки';
  if (lang === 'zh') return /^to /.test(e) ? 'Глаголы' : /^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(w.r) ? 'Имена и места' : /[?!]$/.test(e) || h.length > 3 ? 'Выражения' : /\(MW|^(one|two|three|four|five|six|seven|eight|nine|ten|zero|hundred|thousand|half)\b/.test(e) ? 'Числа и счёт' : 'Предметы и качества';
  if (/^[\u30a0-\u30ffー・]+$/.test(h)) return 'Катакана'; if (/^(\([^)]*\) )?to /.test(e)) return 'Глаголы'; if (/な[)）]/.test(h) || !SXNO.test(h) && /い$/.test(h) && h.length > 2 && !/^[A-Z].*\.$/.test(e) || /^(好き|嫌い|大好き|大嫌い|元気|静か|暇|大変|親切|便利|上手|下手|有名|簡単|素敵|幸せ|最悪|不思議|安全|変|心配|貧乏|楽|意地悪|大切|不安|無理)$/.test(h)) return 'Прилагательные'; if (/[〜～~]/.test(h)) return 'Счёт и частицы'; if (/^[A-Z].*[.!?]$/.test(e)) return 'Выражения'; return 'Предметы и понятия'; };
/* every sentence of the course that asks for reading: ja = grammar tables and questions, zh = the example of every word, de = grammar tables and questions */
const SXS = {};
function sxSent(lang){ if (SXS[lang]) return SXS[lang]; const L = new Set();
  if (lang === 'zh') WORDS.forEach(w => w.x && L.add(w.x)); else if (lang === 'ja' ? !JG : !DG) return [];
  else for (const t of gTopics(lang)) { const add = s => { for (const x of plainJ(s).match(lang === 'ja' ? /[\u3040-\u30ff\u3400-\u9fffー、～〜]+[。？]/g : /[A-ZÄÖÜ][^.!?|·—]{8,90}[.!?]/g) || []) if (lang === 'ja' ? sxHan(x).length : !/[а-яё]/i.test(x)) L.add(x); };
    (Array.isArray(t.v) ? t.v : [t.v]).forEach(v => v?.r?.forEach(r => r.forEach(add))); (t.q || []).forEach(q => { if (q.k === 'order' && q.t) add(lang === 'ja' ? q.t.join('').replace(/\s/g, '') : q.t.join(' ')); else if (q.ja) add(q.ja.replace(/＿+/, q.o?.[q.a] ?? q.a?.[0] ?? '')); }); }
  return SXS[lang] = [...L].map(s => ({s, need: lang === 'de' ? [...new Set(sxTok(s))].filter(t => !SXFN.has(t)) : sxHan(s)})); }
const sxTone = p => String(p || '').normalize('NFD').toLowerCase().split(/[\s'’-]+/).filter(y => /[a-zü]/.test(y)).map(y => /\u0304/.test(y) ? 1 : /\u0301/.test(y) ? 2 : /\u030c/.test(y) ? 3 : /\u0300/.test(y) ? 4 : 5);
/* characters he KNOWS, day by day: the word is firm (interval of 21 days or more) and was not forgotten since. A card that waits for a repetition still counts: the owner wants one firm number that does not fall by itself (23 Dec).
   Japanese: only the deck «Kanji A», whose cards are WORDS written in kanji, not single characters. strong = known, young = learned but not firm yet; cards = firm words */
function sxHeld(P){ if (P.H) return P.H; const N = P.N, d0 = P.d0, td = P.C.td, m = new Map(), now = new Set(), was = new Set(); let cards = 0;
  for (const c of P.cs) { if (S.lang === 'ja' && !c.kan) continue; const hz = sxHan(c.w), L = c.L; let s = 0; L.forEach((e, i) => { s = e[2] >= 21 ? 2 : e[2] > 0 || s ? 1 : 0; if (!s) return; const a = Math.max(0, dayNo(e[0]) - d0), b = Math.min(N - 1, td - d0, i + 1 < L.length ? dayNo(L[i + 1][0]) - 1 - d0 : 1e9); for (const x of hz) { let r = m.get(x); if (!r) m.set(x, r = new Uint8Array(N)); for (let d = a; d <= b; d++) if (r[d] < s) r[d] = s; } }); if (s) hz.forEach(x => was.add(x)); if (s > 1) { cards++; hz.forEach(x => now.add(x)); } }
  const young = new Float64Array(N), strong = new Float64Array(N); for (const r of m.values()) for (let d = 0; d < N; d++) if (r[d]) (r[d] > 1 ? strong : young)[d]++; return P.H = {young, strong, now, was, cards}; }
/* days -> how many by the end of each day */
const sxCum = (a, d0, td) => { const o = new Array(Math.max(1, td - d0 + 1)).fill(0); for (const d of a) if (d != null && d <= td) o[Math.max(0, d - d0)]++; for (let i = 1; i < o.length; i++) o[i] += o[i - 1]; return o; }, sxIn = (a, x, y) => a.reduce((n, d) => n + (d != null && d >= x && d <= y ? 1 : 0), 0), sxRt = (a, m = 1) => a[0] >= m ? a[1] / a[0] * 100 : null;
function sxLang(P){
  const lang = S.lang, gk = (AK?.at || 0) + '|' + Object.values(gMem(lang).cards).reduce((a, c) => Math.max(a, c.last || 0), 0); if (P.G && P.gk === gk) return P.G; P.gk = gk; const td = P.C.td, d0 = P.cs.length ? P.C.d0 : P.C.d0 - 400, by = new Map(), kb = new Map(), mem = gMem(lang).cards;
  for (const c of P.cs) { const e = c.L.find(e => e[2] > 0); c.fl = e ? dayNo(e[0]) : null; const M = c.kan ? kb : by, k = lang === 'de' ? sxNz(c.w) : c.w; M.has(k) ? M.get(k).push(c) : M.set(k, [c]); }
  /* two cards may have the same spelling (der See, die See): the article or the translation tells which one is meant */
  const took = new Set(), eq = s => String(s || '').toLowerCase().replace(/[^\p{L}]/gu, ''), pick = (L, w) => { if (!L) return null; const F = L.filter(c => !took.has(c)), art = c => /^\(?(der|die|das)\)?\s/.exec(c.w)?.[1], ok = c => !w.a || !art(c) || art(c) === w.a, c = F.find(c => ok(c) && eq(c.m) === eq(w.e)) || F.find(c => w.a && art(c) === w.a) || F.find(ok) || null; if (c) took.add(c); return c; };
  /* German cards written a little differently: «der Liter, - (l)», «die Eltern (Pl.)», «sich bewerben um/bei» */
  const lk = s => sxNz(s).replace(/\([^)]*\)/g, '').replace(/^sich\s+|\s+sich$/g, '').replace(/^(\S+)\s+(mit|um|an|für|auf|vor|nach|über|bei)(\/\S+)?$/, '$1').replace(/\s*\/.*$/, '').replace(/\.\.\./g, '…').replace(/\s+/g, ' ').trim(), kl = new Map();
  if (lang === 'de') { const own = new Set((DE?.words || []).map(w => w.h)); for (const [k, L] of by) if (!own.has(k)) for (const c of L) { const q = lk(c.w.replace(/,\s*-\S*/, '')); kl.has(q) ? kl.get(q).push(c) : kl.set(q, [c]); } }
  const snap = !!AK?.langs?.[lang]?.st;   // the same count as on the home page and in the word list; the answers decide only while the snapshot of Anki is missing
  const mk = m => w => { const c = pick(m.get(w.h) || (lang === 'de' ? kl.get(lk(w.h)) : null), w), s = !snap && c?.fl != null ? 'known' : (lang === 'zh' ? stZh(w) : w.s) || 'new', o = {h: w.h, r: w.r || w.p || '', m: w.e || '', a: /^(der|die|das)$/.test(w.a || '') ? w.a : '', u: w.l || w.d || 1, s, c, fl: s === 'known' ? Math.max(d0, c?.fl ?? d0) : null}; o.k = sxKind({...o, a: w.a}, lang); return o; };
  const W = ((lang === 'ja' ? JA : lang === 'de' ? DE : {words: WORDS})?.words || []).map(mk(by)), K = lang === 'ja' ? (JA?.chars || []).map(mk(kb)) : [], kn = W.filter(w => w.fl != null), nU = lang === 'ja' ? 23 : lang === 'de' ? 30 : PLAN.days.length;
  const U = Array.from({length: nU}, (_, i) => ({n: i + 1, name: lang === 'ja' ? JG?.lessons[i]?.name : lang === 'de' ? DE?.titles?.[i + 1] : PLAN.days[i].theme, w: [], k: [], t: lang === 'ja' ? (JG?.lessons[i]?.topics || []).map(t => t.id) : lang === 'zh' ? PLAN.days[i].lessons.filter(id => ZTT[id]) : []})); W.forEach(w => U[w.u - 1]?.w.push(w)); if (lang === 'ja') K.forEach(w => U[w.u - 1]?.k.push(w));
  /* characters: the day he met them in a learned word, the words they open, how well those words are remembered */
  const H = sxHeld(P), ch = new Map(), see = (w, own) => { for (const c of sxHan(w.h)) { let x = ch.get(c); if (!x) ch.set(c, x = {c, w: [], fl: null, kf: null, lr: H.was.has(c), q: [0, 0], own: false}); if (own) x.own = true; if (w.fl != null) { if (!x.w.some(y => y.h === w.h)) x.w.push(w); } if (own && w.c?.fl != null) { x.kf = Math.min(x.kf ?? 1e9, w.c.fl); if (H.now.has(c)) x.fl = Math.min(x.fl ?? 1e9, w.c.fl); } if (w.c) { x.q[0] += w.c.rv; x.q[1] += w.c.ok; } } };
  if (lang !== 'de') { W.forEach(w => see(w, lang === 'zh')); if (lang === 'ja') K.forEach(w => see(w, true)); } const C = [...ch.values()], CK = C.filter(x => x.own);   // own = asked for by the course itself (ja: the kanji tables)
  /* sentences: readable from the day the last missing part was learned */
  const key = new Map(); if (lang === 'de') for (const w of kn) for (const t of sxTok(w.h)) for (const z of [t, sxStem(t)]) key.set(z, Math.min(key.get(z) ?? 1e9, w.fl)); const dn = n => lang === 'de' ? key.get(n) ?? key.get(sxStem(n)) ?? null : ch.get(n)?.fl ?? null;
  const R = sxSent(lang).map(x => { let d = d0, miss = []; for (const n of x.need) { const v = dn(n); if (v == null) miss.push(n); else d = Math.max(d, v); } return {s: x.s, miss, fl: miss.length ? null : d}; }), one = new Map(); for (const x of R) if (x.miss.length === 1) (one.get(x.miss[0]) || one.set(x.miss[0], []).get(x.miss[0])).push(x); const key1 = [...one].sort((a, b) => b[1].length - a[1].length || a[1][0].s.length - b[1][0].s.length)[0];
  /* grammar */
  const T = gTopics(lang).map(t => { const c = mem[t.id]; return {t, c, fl: c ? Math.max(P.d0, c.born ?? dayNo(c.first || c.last)) : null, r: c ? memOf(c) : null}; });
  /* the way: known words on the ladder of levels, with the day each level was reached and the day the next ones come at the pace of the last 30 days */
  const n = kn.length, L = WLV[lang], fs = kn.map(w => w.fl).sort((a, b) => a - b), back = Math.min(30, Math.max(7, td - d0 + 1)), pace = sxIn(fs, td - back + 1, td) / back; let a = 0; const LV = L.map(([name, c]) => { const x = {name, n: c, a, b: a + c}; a += c; x.p = Math.max(0, Math.min(1, (n - x.a) / c)); x.on = n >= x.b && P.cs.length ? fs[x.b - 1] : null; x.eta = n < x.b && pace > .05 ? td + Math.ceil((x.b - n) / pace) : null; return x; }), cur = LV.find(x => n < x.b) || LV[LV.length - 1];
  const kd = CK.map(x => x.kf), kN = kd.length, kP = sxIn(kd, td - back + 1, td) / back, wd = P.days.map((x, i) => [P.d0 + i, x.ms]).filter(x => x[1] >= 6e4).map(x => x[0]);
  return P.G = {lang, snap, W, K, kn, U, C, CK, ch, R, key1, T, LV, cur, n, pace, back, fs, kd, kN, kK: CK.filter(x => x.fl != null).length, kL: kd.filter(x => x != null).length, kP, wd, gd: T.map(x => x.fl), lrn: W.filter(w => w.s === 'learning' || !snap && w.c && w.fl == null).length};
}
/* a date some time ahead: near = day, far = month or year */
const sxWhen = dn => { const n = dn - dayNo(), d = dayDate(dn); return n < 45 ? txDay(dn) : n < 900 ? d.toLocaleDateString('ru', {month: 'short', year: 'numeric'}).replace(/\s?г\.?$/, '').replace('.', '') : n < 11000 ? d.getFullYear() + ' год' : 'не скоро'; };

/* ---------- what he REMEMBERS: retention, stock, forgetting, load. Two groups that are never mixed: w = words, k = the kanji deck.
   Retention = the share of right answers among the real repetitions (type 1), the same as Anki's own «true retention»; strong = holds 21 days and more ---------- */
const SXB = [[1, '1 день'], [3, '2–3'], [7, '4–7'], [14, '8–14'], [30, '15–30'], [60, '1–2 мес'], [120, '2–4 мес'], [1e9, 'дольше']];
function sxRev(P){ if (P.R) return P.R; const td = P.C.td, N = P.N, d0 = P.d0; return P.R = Object.fromEntries(['w', 'k'].map(g => { const cs = P.cs.filter(c => !!c.kan === (g === 'k')), z = () => new Float64Array(N), G = {cs, y0: z(), y1: z(), m0: z(), m1: z(), young: z(), strong: z(), ev: [], fc: new Array(31).fill(0), over: 0, today: 0};
  for (const c of cs) { let s = 0; for (const e of c.L) { const i = dayNo(e[0]) - d0; if (i < 0 || i >= N) continue; if (e[6] === 1) { const ok = e[1] > 1 ? 1 : 0; if (e[3] >= 21) { G.m0[i]++; G.m1[i] += ok; } else { G.y0[i]++; G.y1[i] += ok; } G.ev.push([i, e[3], ok, c]); } const n = e[2] >= 21 ? 2 : e[2] > 0 || s ? 1 : 0; if (n !== s) { if (s) G[s === 2 ? 'strong' : 'young'][i]--; if (n) G[n === 2 ? 'strong' : 'young'][i]++; s = n; } } const k = c.due - td; if (k < 0) G.over++; else if (!k) G.today++; else if (k <= 30) G.fc[k]++; }
  for (const k of ['young', 'strong']) for (let i = 1; i < N; i++) G[k][i] += G[k][i - 1]; return [g, G]; })); }
/* right answers from day index a to b: which = all, y (young) or m (strong) */
const sxRs = (G, a, b, w = 'a') => { let n = 0, k = 0; for (let i = Math.max(0, a); i <= b; i++) { if (w !== 'm') { n += G.y0[i]; k += G.y1[i]; } if (w !== 'y') { n += G.m0[i]; k += G.m1[i]; } } return {n, k, p: n ? k / n * 100 : null}; };
/* the same as a line: every point looks back over `win` days; too few answers = a gap */
const sxRoll = (G, a, N, win, w, min = 12) => Array.from({length: N - a}, (_, j) => { const r = sxRs(G, a + j - win + 1, a + j, w); return r.n >= min ? r.p : null; });

const sxSvg = (el, inner, label) => { el.innerHTML = `<svg viewBox="0 0 ${el.clientWidth} ${el.clientHeight}" role="img" aria-label="${label}">${inner}</svg>`; }, f1 = v => (+v).toFixed(1);
const sxTick = (mx, n = 3) => { const s = [1, 2, 5, 10, 15, 20, 25, 30, 40, 60, 120, 180, 240, 300, 600, 900, 1200, 1800].find(x => mx / x <= n + .4) || Math.ceil(mx / n / 600) * 600; return Array.from({length: Math.floor(mx / s) + 1}, (_, i) => i * s); };
const sxSm = (pts, t = .5) => { let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], m = (x1 - x0) * t; d += `C${f1(x0 + m)} ${f1(y0)} ${f1(x1 - m)} ${f1(y1)} ${f1(x1)} ${f1(y1)}`; } return d; };
const sxBins = P => { const a = sxFrom(P), b = P.C.td, wk = b - a > 95, o = []; if (!wk) for (let d = a; d <= b; d++) o.push([d, d]); else for (let e = b; e >= a; e -= 7) o.unshift([Math.max(a, e - 6), e]); return {wk, L: o.map(([x, y]) => ({a: x, b: y, s: sxSum(P, x, y)}))}; };
const SXD = {
  /* time: one bar = a day or a week, its parts = the kinds of study */
  time(el, P){ const W = el.clientWidth, H = el.clientHeight, PR = 46, PB = 24, PT = 10, {wk, L} = sxBins(P), ks = SXC.map(c => c[0]).filter(k => !SX.iso || k === SX.iso), val = s => ks.reduce((a, k) => a + (s.c[k] || 0), 0) / 6e4, mx = Math.max(5, ...L.map(x => val(x.s))) * 1.04, y = v => (H - PB - PT) * v / mx, st = (W - PR) / L.length, bw = Math.min(24, Math.max(2, st * (st > 14 ? .6 : .72))), base = H - PB, hrs = mx > 130; let g = '', lx = -99;
    for (const t of sxTick(mx)) g += `<line class="gln" x1="0" x2="${W - PR}" y1="${f1(base - y(t))}" y2="${f1(base - y(t))}"/>${t ? `<text x="${W}" y="${f1(base - y(t) + 4)}" text-anchor="end">${hrs ? txN(t / 60, t % 60 ? 1 : 0) + ' ч' : t + ' мин'}</text>` : ''}`;
    L.forEach((x, i) => { const cx = st * (i + .5), X = cx - bw / 2, on = ks.filter(k => x.s.c[k] > 0); let yy = base, s = ''; on.forEach((k, j) => { const h = y(x.s.c[k] / 6e4), top = j === on.length - 1, gap = !top && h > 4 ? 1.5 : 0, r = top ? Math.min(4, bw / 2, h) : 0; s += `<path d="M${f1(X)} ${f1(yy)}V${f1(yy - h + gap + r)}Q${f1(X)} ${f1(yy - h + gap)} ${f1(X + r)} ${f1(yy - h + gap)}H${f1(X + bw - r)}Q${f1(X + bw)} ${f1(yy - h + gap)} ${f1(X + bw)} ${f1(yy - h + gap + r)}V${f1(yy)}Z" fill="var(--k-${k})"/>`; yy -= h; });
      const d = dayDate(x.b), lb = wk ? (d.getDate() <= 7 ? d.toLocaleDateString('ru', {month: 'short'}).replace('.', '') : '') : (P.C.td - x.a) % (L.length > 45 ? 14 : L.length > 8 ? 7 : 1) === 0 ? x.a === P.C.td ? 'сегодня' : txDay(x.a) : ''; if (lb && cx - lx > 46) { lx = cx; g += `<text x="${f1(Math.max(lb === 'сегодня' ? 0 : 16, Math.min(W - PR, cx)))}" y="${H - 5}" text-anchor="${lb === 'сегодня' ? 'end' : 'middle'}" ${lb === 'сегодня' ? `class="b" dx="${f1(bw / 2)}"` : ''}>${lb}</text>`; }
      g += `<g class="bar" style="animation-delay:${Math.round(i / L.length * 380)}ms">${s}</g><rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${base}" fill="transparent"/>`; });
    sxSvg(el, g, 'Время занятий по видам'); el.tip = i => { const x = L[i], s = x.s; return `<b>${x.a === x.b ? sxLD(x.a) : `${txDay(x.a)} – ${txDay(x.b)}`}</b>${ks.filter(k => s.c[k] >= 3e4).map(k => `<p><i style="background:var(--k-${k})"></i>${SXC.find(c => c[0] === k)[1]}<b>${sxS(sxTm(s.c[k]))}</b></p>`).join('') || '<p>занятий не было</p>'}${ks.filter(k => s.c[k] >= 3e4).length > 1 ? `<p>всего<b>${sxS(sxTm(s.ms))}</b></p>` : ''}`; }; },
  /* how many words of which difficulty; the chosen word stands on the curve */
  dens(el, P){ const W = el.clientWidth, H = el.clientHeight, PB = 26, PT = 26, n = 100, V = new Float64Array(n + 1), bw = .32; for (const c of P.cs) for (let i = Math.max(0, Math.floor((c.d - 1.2) * 10)); i <= Math.min(n, Math.ceil((c.d + 1.2) * 10)); i++) { const z = (i / 10 - c.d) / bw; V[i] += Math.exp(-z * z / 2); }
    const mx = Math.max(...V), X = d => W * d / 10, Y = v => H - PB - (H - PB - PT) * Math.pow(v / mx, .62), d = [...V].map((v, i) => `${i ? 'L' : 'M'}${f1(X(i / 10))} ${f1(Y(v))}`).join(''), bot = H - PB, hx = X(SXH), K = `<linearGradient id="ID" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="var(--ink)" stop-opacity="A0"/><stop offset=".42" stop-color="var(--ink)" stop-opacity="A1"/><stop offset=".56" stop-color="var(--k-back)" stop-opacity="A2"/><stop offset=".78" stop-color="var(--bad)" stop-opacity="A3"/></linearGradient>`; SX.dv = {X, Y, V};
    sxSvg(el, `<defs>${K.replace('ID', 'sxgc').replace('A0', '.1').replace('A1', '.13').replace('A2', '.34').replace('A3', '.5')}${K.replace('ID', 'sxgd').replace('A0', '1').replace('A1', '1').replace('A2', '1').replace('A3', '1')}</defs><path class="fade" d="${d}L${W} ${bot}L0 ${bot}Z" fill="url(#sxgc)"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="url(#sxgd)" stroke-width="2.6" stroke-linejoin="round"/><line class="gln" x1="0" x2="${W}" y1="${bot}" y2="${bot}"/><line x1="${f1(hx)}" x2="${f1(hx)}" y1="${f1(Y(V[50]) - 30)}" y2="${bot}" stroke="var(--mute)" stroke-dasharray="2 5"/><text x="${f1(hx + 9)}" y="${f1(Y(V[50]) - 22)}">отсюда трудные</text>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<text class="${v === 5 ? 'b' : ''}" x="${f1(X(v))}" y="${H - 5}" text-anchor="${v ? v === 10 ? 'end' : 'middle' : 'start'}">${v}</text>`).join('')}<g class="cr" style="display:none"><line y1="${PT}" y2="${bot}" stroke="var(--ink)" stroke-width="1"/></g><g class="me"></g><rect class="hx" x="0" y="0" width="${W}" height="${bot}" fill="transparent"/>`, 'Сколько слов какой сложности');
    el.at = x => { const v = Math.max(0, Math.min(9, Math.floor(x / W * 10))), m = P.cs.filter(c => c.d >= v && (c.d < v + 1 || v === 9)).length, cr = $('.cr', el); cr.style.display = ''; cr.firstChild.setAttribute('transform', `translate(${f1(x)} 0)`); return `<b>от ${v} до ${v + 1}</b><p>${sxW(m)}<b>${txN(m)}</b></p><p>из всех<b>${txN(m / Math.max(1, P.cs.length) * 100)}%</b></p>`; }; sxDot(); },
  /* after how many days a hard word falls out */
  fall(el, P){ const W = el.clientWidth, H = el.clientHeight, B = SX.fb, PB = 22, PT = 20, mx = Math.max(1, ...B.map(b => b[2])), st = W / B.length, bw = Math.min(30, st * .62), all = Math.max(1, B.reduce((a, b) => a + b[2], 0)); sxSvg(el, B.map((b, i) => { const h = Math.max(3, (H - PB - PT) * b[2] / mx), x = st * (i + .5), top = b[2] === mx; return `<g class="bar" style="animation-delay:${i * 50}ms"><rect x="${f1(x - bw / 2)}" y="${f1(H - PB - h)}" width="${f1(bw)}" height="${f1(h)}" rx="${f1(Math.min(8, h / 2))}" fill="${top ? 'var(--k-back)' : 'color-mix(in srgb,var(--ink) 20%,transparent)'}"/></g>${top ? `<text class="b" x="${f1(x)}" y="${f1(H - PB - h - 7)}" text-anchor="middle">${txN(b[2] / all * 100)}%</text>` : ''}<text x="${f1(x)}" y="${H - 5}" text-anchor="middle">${b[0]}</text><rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${H}" fill="transparent"/>`; }).join(''), 'Через сколько дней выпадают трудные слова'); el.tip = i => `<b>${B[i][1]}</b><p>выпало<b>${txN(B[i][2])} ${pl(B[i][2], 'раз', 'раза', 'раз')}</b></p>`; },
  /* which share of the started words was hard, week by week */
  trend(el, P){ const W = el.clientWidth, H = el.clientHeight, L = SX.tr, PB = 22, PT = 14, mx = Math.max(2, ...L.map(x => x[1])) * 1.08, X = i => 3 + (W - 12) * i / Math.max(1, L.length - 1), Y = v => H - PB - (H - PB - PT) * v / mx, pts = L.map((x, i) => [X(i), Y(x[1])]); if (L.length < 2) return void (el.innerHTML = '<p class="s" style="margin:auto 0">Появится через неделю.</p>'); const d = sxSm(pts); sxSvg(el, `<defs><linearGradient id="sxge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--k-back)" stop-opacity=".28"/><stop offset="1" stop-color="var(--k-back)" stop-opacity="0"/></linearGradient></defs><path class="fade" d="${d}L${f1(X(L.length - 1))} ${H - PB}L3 ${H - PB}Z" fill="url(#sxge)"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="var(--k-back)" stroke-width="2.6" stroke-linecap="round"/><circle cx="${f1(X(L.length - 1))}" cy="${f1(pts[L.length - 1][1])}" r="5" fill="var(--k-back)" stroke="var(--c1)" stroke-width="2"/><text x="0" y="${H - 5}">${txDay(L[0][0])}</text><text class="b" x="${W}" y="${H - 5}" text-anchor="end">сегодня</text><rect class="hx" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`, 'Трудные слова по неделям'); el.at = x => { const i = Math.max(0, Math.min(L.length - 1, Math.round((x - 3) / (W - 12) * (L.length - 1)))); return `<b>${sxLD(L[i][0])}</b><p>трудных<b>${txN(L[i][1])}%</b></p><p>слов<b>${txN(L[i][2])}</b></p>`; }; },
  /* the way of one word: up = it holds longer, a red drop = forgotten */
  word(el, P){ const c = SX.sel; if (!c) return; const W = el.clientWidth, H = el.clientHeight, PB = 20, PT = 20, n = c.n, a = c.L[0][0], sp = Math.max(1, Date.now() - a), top = Math.max(1, ...c.L.map(e => Math.log2(1 + Math.max(0, e[2])))), X = i => 5 + (W - 14) * (.3 * (c.L[i][0] - a) / sp + .7 * i / Math.max(1, n)), Y = v => H - PB - (H - PB - PT) * Math.log2(1 + Math.max(0, v)) / top; let d = `M5 ${H - PB}`, f = '', dots = '', y = H - PB, hi = 0;
    c.L.forEach((e, i) => { const x = X(i), ny = Y(e[2]); if (e[2] > c.L[hi][2]) hi = i; if (e[6] === 1 && e[1] === 1) { d += `H${f1(x)}M${f1(x)} ${f1(ny)}`; f += `M${f1(x)} ${f1(y)}V${f1(ny)}`; dots += `<circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="var(--bad)" stroke="var(--c1)" stroke-width="1.5"/>`; } else d += `H${f1(x)}V${f1(ny)}`; y = ny; }); d += `H${W - 6}`; const mv = Math.max(0, c.L[hi][2]), hxx = X(hi);
    sxSvg(el, `<line class="gln" x1="0" x2="${W}" y1="${H - PB}" y2="${H - PB}"/><path d="${f}" stroke="var(--bad)" stroke-width="2" fill="none"/><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots}<circle cx="${W - 6}" cy="${f1(y)}" r="4.5" fill="var(--ink)" stroke="var(--c1)" stroke-width="2"/>${mv ? `<text class="b" x="${f1(Math.max(0, Math.min(W - 62, hxx)))}" y="${f1(Y(mv) - 8)}">${sxS(sxFor(mv))}</text>` : ''}<text x="0" y="${H - 3}">${txDay(dayNo(a))}</text><text x="${W}" y="${H - 3}" text-anchor="end">сегодня</text>`, 'Путь слова'); }
};
const sxPaint = one => { const P = SX.P; if (!P) return; $$('.sx .ch').forEach(el => { if (one && el.dataset.c !== one || !el.clientWidth) return; el.tip = el.at = null; SXD[el.dataset.c]?.(el, P); }); };
const sxDot = () => { const g = $('.sx .me'), c = SX.sel, v = SX.dv; if (!g || !v) return; if (!c) return void (g.innerHTML = ''); const x = v.X(c.d), y = v.Y(v.V[Math.round(c.d * 10)] || 0), w = c.w.length > 14 ? c.w.slice(0, 13) + '…' : c.w; g.innerHTML = `<circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="${sxLv(c.d)[1]}" stroke="var(--c1)" stroke-width="3"/><text class="b" x="${f1(x + (c.d > 9 ? 6 : 0))}" y="${f1(y - 24)}" text-anchor="${c.d > 9 ? 'end' : c.d < 1 ? 'start' : 'middle'}" style="font-size:14px;paint-order:stroke;stroke:var(--c1);stroke-width:5px;stroke-linejoin:round">${esc(w)}</text>`; };


/* ---------- the charts of the language ---------- */
const sxT = (x, y, s, a = 'start', st = '', c = '') => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${a}"${c ? ` class="${c}"` : ''}${st ? ` style="${st}"` : ''}>${s}</text>`, SXN = 'font:800 15px var(--display);letter-spacing:-.04em;fill:var(--ink)', sxInk = p => `color-mix(in srgb,var(--ink) ${p}%,transparent)`;
/* an area that grows over the days: a = values by day from d0; o.lv = level lines [[value, name]], o.c = colour, o.u = word in the tooltip */
function sxArea(el, a, d0, o){ const W = el.clientWidth, H = el.clientHeight, PB = 20, PT = 16, PR = 6, n = a.length, id = 'sxa' + el.dataset.c, top = a[n - 1], lv = (o.lv || []).filter(l => l[0] <= top * 1.35), mx = Math.max(5, top, ...lv.map(l => l[0])) * 1.06, X = i => (W - PR) * i / Math.max(1, n - 1), Y = v => H - PB - (H - PB - PT) * v / mx, bot = H - PB, d = a.map((v, i) => `${i ? 'L' : 'M'}${f1(X(i))} ${f1(Y(v))}`).join(''); let g = '', lx = -99;
  for (let i = 0; i < n; i++) { const D = dayDate(d0 + i); if (n > 75 ? D.getDate() !== 1 : i % 7) continue; const x = X(i); if (x - lx < 50 || x > W - 30) continue; lx = x; g += sxT(x, H - 4, n > 75 ? D.toLocaleDateString('ru', {month: 'short'}).replace('.', '') : txDay(d0 + i)); }
  sxSvg(el, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.c}" stop-opacity=".3"/><stop offset="1" stop-color="${o.c}" stop-opacity=".03"/></linearGradient></defs>${lv.map(([v, t, ok]) => `<line x1="0" x2="${W}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${ok ? o.c : 'var(--mute)'}" stroke-opacity=".5" stroke-dasharray="2 5"/>${sxT(2, Y(v) - 6, t, 'start', 'font-weight:800')}`).join('')}<line class="gln" x1="0" x2="${W}" y1="${bot}" y2="${bot}"/><path class="fade" d="${d}L${f1(X(n - 1))} ${bot}L0 ${bot}Z" fill="url(#${id})"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="${o.c}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${f1(X(n - 1))}" cy="${f1(Y(top))}" r="5" fill="${o.c}" stroke="var(--c1)" stroke-width="2"/>${g}<g class="cr" style="display:none"><line y1="${PT}" y2="${bot}" stroke="var(--ink)" stroke-width="1"/><circle r="4.5" fill="${o.c}" stroke="var(--c1)" stroke-width="2"/></g><rect class="hx" x="0" y="0" width="${W}" height="${bot}" fill="transparent"/>`, o.t);
  el.at = x => { const i = Math.max(0, Math.min(n - 1, Math.round(x / (W - PR) * (n - 1)))), cr = $('.cr', el), w = Math.max(0, i - 7); cr.style.display = ''; cr.children[0].setAttribute('transform', `translate(${f1(X(i))} 0)`); cr.children[1].setAttribute('transform', `translate(${f1(X(i))} ${f1(Y(a[i]))})`); return `<b>${sxLD(d0 + i)}</b><p>${o.u}<b>${txN(a[i])}</b></p><p>за неделю до этого<b>+${txN(a[i] - a[w])}</b></p>`; }; }
/* columns of unequal height, one per lesson: L = [{n, name, all, on, strong, rt}] */
function sxCols(el, L, o){ const W = el.clientWidth, H = el.clientHeight, PB = 18, PT = 6, mx = Math.max(1, ...L.map(x => x.all)), st = W / L.length, bw = Math.min(30, st * .74), Y = v => (H - PB - PT) * Math.pow(v / mx, .8), r = Math.min(6, bw / 2.4), ev = st < 17 ? st < 11 ? 5 : 2 : 1;
  sxSvg(el, `<defs>${L.map((x, i) => `<clipPath id="${o.id}${i}"><rect x="${f1(st * i + (st - bw) / 2)}" y="${f1(H - PB - Math.max(4, Y(x.all)))}" width="${f1(bw)}" height="${f1(Math.max(4, Y(x.all)))}" rx="${f1(r)}"/></clipPath>`).join('')}</defs>${L.map((x, i) => { const X = st * i + (st - bw) / 2, h = Math.max(4, Y(x.all)), b = H - PB, on = h * x.on / Math.max(1, x.all), str = h * x.strong / Math.max(1, x.all); return `<g clip-path="url(#${o.id}${i})"><rect x="${f1(X)}" y="${f1(b - h)}" width="${f1(bw)}" height="${f1(h)}" fill="${`color-mix(in srgb,${o.c} ${o.tint || 9}%,transparent)`}"/><g class="bar" style="animation-delay:${i * 14}ms"><rect x="${f1(X)}" y="${f1(b - on)}" width="${f1(bw)}" height="${f1(on)}" fill="${o.c}" fill-opacity=".42"/><rect x="${f1(X)}" y="${f1(b - str)}" width="${f1(bw)}" height="${f1(str)}" fill="${o.c}"/></g></g>${(i + 1) % ev && ev > 1 || ev === 5 && !i ? '' : sxT(st * (i + .5), H - 3, x.n, 'middle', x === o.bad ? 'fill:var(--k-back);font-weight:800' : '')}<rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${H}" fill="transparent"/>`; }).join('')}`, o.t); el.tip = i => o.tip(L[i]); }
Object.assign(SXD, {
  /* the way through the levels: a slope that rises, the walked part is filled */
  path(el, P){ const G = P.G, W = el.clientWidth, H = el.clientHeight, PB = 46, PT = 30, L = G.LV, n = L.length, sg = W / n, ix = L.indexOf(G.cur), me = (ix + G.cur.p) / n, q = u => .07 + .84 * Math.pow(u, 1.25) + .03 * Math.sin(u * 12.5 + .8), X = u => W * u, Y = u => H - PB - (H - PB - PT) * q(u), line = (a, b) => { const o = [], k = Math.max(2, Math.ceil((b - a) * W / 5)); for (let i = 0; i <= k; i++) { const u = a + (b - a) * i / k; o.push(`${i ? 'L' : 'M'}${f1(X(u))} ${f1(Y(u))}`); } return o.join(''); }, bot = H - PB, mx = X(me), my = Y(me), flip = mx > W - 150;
    sxSvg(el, `<defs><linearGradient id="sxp1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--ink)" stop-opacity=".55"/><stop offset="1" stop-color="var(--ink)"/></linearGradient><linearGradient id="sxp2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ink)" stop-opacity=".1"/><stop offset="1" stop-color="var(--ink)" stop-opacity=".03"/></linearGradient></defs>
      <path d="${line(me, 1)}L${W} ${bot}L${f1(mx)} ${bot}Z" fill="url(#sxp2)"/><path d="${line(me, 1)}" fill="none" stroke="var(--mute)" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round"/><path class="fade" d="${line(0, me)}L${f1(mx)} ${bot}L0 ${bot}Z" fill="url(#sxp1)"/>
      ${L.map((x, i) => `${i ? `<line x1="${f1(sg * i)}" x2="${f1(sg * i)}" y1="${f1(Y(i / n))}" y2="${H - 2}" stroke="${sxInk(12)}"/>` : ''}${sxT(sg * i + (i ? 10 : 0), H - 22, x.name, 'start', SXN + (i > ix ? ';fill:var(--mute)' : ''))}${sxT(sg * i + (i ? 10 : 0), H - 5, x.on != null ? 'с ' + txDay(x.on) + ' позади' : x === G.cur ? (sg < 125 ? '' : txN(x.p * 100) + '%, ') + 'до конца ' + txN(x.b - G.n) : x.eta != null && sxWhen(x.eta) !== 'не скоро' ? '≈ ' + sxWhen(x.eta) : txN(x.n) + ' ' + sxW(x.n))}<rect class="ht" data-i="${i}" x="${f1(sg * i)}" y="0" width="${f1(sg)}" height="${H}" fill="transparent"/>`).join('')}
      <line x1="${f1(mx)}" x2="${f1(mx)}" y1="${f1(my)}" y2="${bot}" stroke="var(--c1)" stroke-width="2"/><circle cx="${f1(mx)}" cy="${f1(my)}" r="15" fill="var(--ink)" fill-opacity=".13"/><circle cx="${f1(mx)}" cy="${f1(my)}" r="7" fill="var(--ink)" stroke="var(--c1)" stroke-width="3"/>${sxT(mx + (flip ? -4 : 0), my - 38, txN(G.n), flip ? 'end' : ix ? 'middle' : 'start', 'font:800 20px var(--display);letter-spacing:-.05em;fill:var(--ink)')}${sxT(mx + (flip ? -4 : 0), my - 22, sxW(G.n), flip ? 'end' : ix ? 'middle' : 'start')}`, 'Путь по уровням');
    el.tip = i => { const x = L[i]; return `<b>${x.name}</b><p>слов в уровне<b>${txN(x.n)}</b></p><p>уже знаю<b>${txN(x.p * x.n)}</b></p>${x.on != null ? `<p>пройден<b>${sxLD(x.on)}</b></p>` : `<p>в этом темпе<b>${x.eta != null ? sxWhen(x.eta) : '—'}</b></p>`}`; }; },
  /* how far along the great list of characters */
  ladder(el, P){ const W = el.clientWidth, H = el.clientHeight, G = P.G, L = G.lang === 'ja' ? [['N5', 80], ['N4', 250], ['N3', 620], ['N2', 1000], ['дзёё', 2136]] : [['1', 300], ['2', 600], ['3', 900], ['4', 1200], ['5', 1500], ['6', 1800], ['7–9', 3000]], b = G.lang === 'ja' ? G.kL : G.C.filter(x => x.fl != null).length, a = G.kK, n = L.length, X = v => { let p = 0; for (let i = 0; i < n; i++) { const [, e] = L[i], s = i ? L[i - 1][1] : 0; if (v <= e) return W * (i + (v - s) / (e - s)) / n; } return W; }, y = H - 42, h = Math.min(130, H - 52);
    sxSvg(el, `<defs><clipPath id="sxlc"><rect x="0" y="${f1(y - h)}" width="${W}" height="${h}" rx="${f1(Math.min(16, h / 2.4))}"/></clipPath><pattern id="sxlp" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="3" height="7" fill="var(--k-kan)" fill-opacity=".45"/></pattern></defs><g clip-path="url(#sxlc)"><rect x="0" y="${f1(y - h)}" width="${W}" height="${h}" fill="${sxInk(7)}"/>${b > a ? `<rect x="0" y="${f1(y - h)}" width="${f1(X(b))}" height="${h}" fill="url(#sxlp)"/>` : ''}<rect class="xgr" x="0" y="${f1(y - h)}" width="${f1(X(a))}" height="${h}" fill="var(--k-kan)"/>${L.slice(0, -1).map((x, i) => `<line x1="${f1(W * (i + 1) / n)}" x2="${f1(W * (i + 1) / n)}" y1="${f1(y - h)}" y2="${f1(y)}" stroke="var(--c1)" stroke-width="2"/>`).join('')}</g>${L.map(([t, v], i) => sxT(W * (i + 1) / n - 2, y + 19, t, 'end', 'font:800 13px var(--display);letter-spacing:-.03em;fill:' + ((b > a ? b : a) >= v ? 'var(--ink)' : 'var(--mute)')) + sxT(W * (i + 1) / n - 2, y + 35, txN(v), 'end')).join('')}`, 'Сколько знаков из большого списка'); },
  /* grammar: the way to the last day of the plan. Solid = passed, dashed = what is needed */
  gplan(el, P){ const o = SX.gp, W = el.clientWidth, H = el.clientHeight, PB = 18, PT = 24, a0 = o.a, b0 = Math.max(o.end, P.C.td + 1), X = d => 3 + (W - 9) * (d - a0) / (b0 - a0), Y = v => H - PB - (H - PB - PT) * v / Math.max(1, o.all), bot = H - PB, td = P.C.td; let d = '', v = 0; for (let i = a0; i <= td; i++) { v = sxIn(P.G.gd, 0, i); d += `${i > a0 ? 'L' : 'M'}${f1(X(i))} ${f1(Y(v))}`; } const x = X(td), y = Y(v), g = 'var(--k-gram)'; sxSvg(el, `<path d="M${f1(x)} ${f1(y)}L${f1(X(b0))} ${f1(Y(o.all))}L${f1(X(b0))} ${bot}L${f1(x)} ${bot}Z" fill="${g}" fill-opacity=".09"/><line class="gln" x1="0" x2="${W}" y1="${bot}" y2="${bot}"/><path d="M${f1(x)} ${f1(y)}L${f1(X(b0))} ${f1(Y(o.all))}" stroke="${g}" stroke-width="2.2" stroke-dasharray="1 6" stroke-linecap="round" fill="none"/>${v ? `<path class="fade" d="${d}L${f1(x)} ${bot}L${f1(X(a0))} ${bot}Z" fill="${g}" fill-opacity=".24"/>` : ''}<path class="draw" pathLength="1" d="${d}" fill="none" stroke="${g}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="${g}" stroke="var(--c1)" stroke-width="2.5"/><circle cx="${f1(X(b0))}" cy="${f1(Y(o.all))}" r="4.5" fill="var(--c1)" stroke="${g}" stroke-width="2.4"/>${sxT(x, H - 3, 'сегодня', x < 40 ? 'start' : 'middle', '', 'b')}${sxT(W, H - 3, txDay(b0), 'end')}${sxT(W, Y(o.all) - 11, txN(o.all) + ' ' + pl(o.all, 'тема', 'темы', 'тем'), 'end', 'font-weight:800;fill:var(--ink)')}`, 'Грамматика до последнего дня плана'); },
  gunits(el, P){ sxCols(el, SX.ug, {id: 'ug', c: 'var(--k-gram)', tint: 17, t: 'Темы по урокам', tip: x => `<b>${x.n}${x.name ? ' · ' + esc(x.name) : ''}</b><p>пройдено тем<b>${x.on} из ${x.all}</b></p>${x.rt != null ? `<p>помню<b>${txN(x.rt)}%</b></p>` : ''}`}); },
  kgrow(el, P){ const G = P.G; sxArea(el, sxCum(G.kd, P.C.d0, P.C.td), P.C.d0, {c: 'var(--k-kan)', u: 'знаков', t: 'Рост по дням'}); },
  /* retention by days: SX.re = {a: first day index, L: [{n, c, v: [per cent or null]}], all: average of the whole history} */
  ret(el, P){ const o = SX.re, W = el.clientWidth, H = el.clientHeight, PR = 48, PB = 22, PT = 12, n = o.L[0].v.length, V = o.L.flatMap(l => l.v).filter(v => v != null); if (!V.length) return void (el.innerHTML = '<p class="s" style="margin:auto">За это время повторений почти не было.</p>'); const lo = Math.max(0, Math.min(80, Math.floor((Math.min(...V) - 3) / 10) * 10)), X = i => (W - PR) * i / Math.max(1, n - 1), Y = v => H - PB - (H - PB - PT) * (v - lo) / (100 - lo), bot = H - PB; let g = '', lx = -99;
    for (let v = lo; v <= 100; v += 100 - lo > 50 ? 20 : 10) g += `<line class="gln" x1="0" x2="${W - PR}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/>${sxT(W, Y(v) + 4, v + '%', 'end')}`;
    for (let i = 0; i < n; i++) { const D = dayDate(P.d0 + o.a + i), last = i === n - 1; if (!last && (n > 120 ? D.getDate() !== 1 : (n - 1 - i) % (n > 45 ? 14 : n > 8 ? 7 : X(1) - X(0) < 62 ? 2 : 1))) continue; const x = X(i); if (!last && (x - lx < 52 || x > W - PR - 60)) continue; lx = x; g += sxT(last ? W - PR : Math.max(x, 0), H - 4, last ? 'сегодня' : n > 120 ? D.toLocaleDateString('ru', {month: 'short'}).replace('.', '') : txDay(P.d0 + o.a + i), last ? 'end' : i && x > 20 ? 'middle' : 'start', '', last ? 'b' : ''); }
    const seg = l => { const S = []; let c = null; l.v.forEach((v, i) => { if (v == null) return void (c = null); if (!c) S.push(c = []); c.push([X(i), Y(v)]); }); return S; }, pd = s => s.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('');
    sxSvg(el, `<defs><linearGradient id="sxrt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.L[0].c}" stop-opacity=".2"/><stop offset="1" stop-color="${o.L[0].c}" stop-opacity="0"/></linearGradient></defs>${g}${o.all != null && o.all > lo ? `<line x1="0" x2="${W - PR}" y1="${f1(Y(o.all))}" y2="${f1(Y(o.all))}" stroke="var(--mute)" stroke-dasharray="2 5"/>` : ''}${[seg(o.L[0]).flat()].map(s => `<path class="fade" d="${pd(s)}L${f1(s[s.length - 1]?.[0] ?? 0)} ${bot}L${f1(s[0]?.[0] ?? 0)} ${bot}Z" fill="url(#sxrt)"/>`).join('')}${o.L.slice().reverse().map(l => seg(l).slice(1).map((s, i) => { const a = seg(l)[i].at(-1), b = s[0]; return `<path class="fade" d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" fill="none" stroke="${l.c}" stroke-opacity=".5" stroke-width="2.4" stroke-dasharray=".1 7" stroke-linecap="round"/>`; }).join('') + seg(l).map(s => s.length < 2 ? `<circle cx="${f1(s[0][0])}" cy="${f1(s[0][1])}" r="2.5" fill="${l.c}"/>` : `<path class="draw" pathLength="1" d="${pd(s)}" fill="none" stroke="${l.c}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`).join('') + (l.v[n - 1] != null ? `<circle cx="${f1(X(n - 1))}" cy="${f1(Y(l.v[n - 1]))}" r="5" fill="${l.c}" stroke="var(--c1)" stroke-width="2"/>` : '')).join('')}<g class="cr" style="display:none"><line y1="${PT}" y2="${bot}" stroke="var(--ink)" stroke-width="1"/>${o.L.map(l => `<circle r="4.5" fill="${l.c}" stroke="var(--c1)" stroke-width="2"/>`).join('')}</g><rect class="hx" x="0" y="0" width="${W - PR}" height="${bot}" fill="transparent"/>`, 'Удержание по дням');
    el.at = x => { const i = Math.max(0, Math.min(n - 1, Math.round(x / (W - PR) * (n - 1)))), cr = $('.cr', el); cr.style.display = ''; cr.children[0].setAttribute('transform', `translate(${f1(X(i))} 0)`); o.L.forEach((l, k) => { const e = cr.children[k + 1]; e.style.display = l.v[i] == null ? 'none' : ''; if (l.v[i] != null) e.setAttribute('transform', `translate(${f1(X(i))} ${f1(Y(l.v[i]))})`); }); return `<b>${sxLD(P.d0 + o.a + i)}</b>${o.L.map(l => `<p><i style="background:${l.c}"></i>${l.n}<b>${l.v[i] == null ? '—' : txN(l.v[i]) + '%'}</b></p>`).join('')}`; }; },
  /* the day as a dial: the longer the ray, the better he remembers at that hour. Hours with few answers stay dots */
  clock(el, P){ const W = el.clientWidth, H = el.clientHeight, c = SX.hr, cx = W / 2, cy = H / 2, R1 = Math.min(W, H) / 2 - 15, R0 = R1 * .3, lo = Math.max(0, Math.floor(((c.wp ?? 60) - 14) / 10) * 10), q = (r, h) => { const a = h / 12 * Math.PI - Math.PI / 2; return `${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`; }, w = R0 * .24;
    sxSvg(el, `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R1)}" fill="none" class="gln"/>${c.p.map((p, h) => `<path class="fade" d="M${q(R0, h)}L${q(p == null ? R0 : Math.max(R0 + 1, R0 + (R1 - R0) * (p - lo) / (100 - lo)), h)}" stroke="${p == null ? 'var(--dim)' : h === c.best ? 'var(--ok)' : h === c.bad ? 'var(--bad)' : 'var(--ink)'}" stroke-width="${f1(p == null ? 3 : w)}" stroke-linecap="round"/><path class="ht" data-i="${h}" d="M${q(R0 * .7, h - .5)}L${q(R1 + 6, h - .5)}L${q(R1 + 6, h + .5)}L${q(R0 * .7, h + .5)}Z" fill="transparent"/>`).join('')}${[[0, 0, -R1 - 5], [6, R1 + 5, 4], [12, 0, R1 + 14], [18, -R1 - 5, 4]].map(([t, x, y]) => `<text x="${f1(cx + x)}" y="${f1(cy + y)}" text-anchor="${t === 6 ? 'start' : t === 18 ? 'end' : 'middle'}">${t}</text>`).join('')}`, 'Удержание по часам'); el.tip = h => { const x = c.h[h]; return `<b>${h}:00–${h + 1}:00</b><p>удержание<b>${c.p[h] == null ? '—' : txN(c.p[h]) + '%'}</b></p><p>повторений<b>${txN(x[1])}</b></p><p>занимался<b>${sxS(sxTm(x[0]))}</b></p>`; }; },
  /* the stock: strong below, young on top, day by day. SX.mt = {G, c} */
  mat(el, P){ const {G, c, a = 0, k} = SX.mt, W = el.clientWidth, H = el.clientHeight, PB = 20, PT = 8, n = P.N - a, st = i => G.strong[a + i], al = i => st(i) + G.young[a + i], mx = Math.max(5, ...Array.from({length: n}, (_, i) => al(i))) * 1.05, X = i => W * i / Math.max(1, n - 1), Y = v => H - PB - (H - PB - PT) * v / mx, bot = H - PB, p = f => Array.from({length: n}, (_, i) => `${i ? 'L' : 'M'}${f1(X(i))} ${f1(Y(f(i)))}`).join(''), back = f => Array.from({length: n}, (_, k) => { const i = n - 1 - k; return `L${f1(X(i))} ${f1(Y(f(i)))}`; }).join(''); let g = '', lx = -99;
    for (let i = 0; i < n; i++) { const D = dayDate(P.d0 + a + i); if (n > 75 ? D.getDate() !== 1 : i % 7) continue; const x = X(i); if (x - lx < 46 || x > W - 24) continue; lx = x; g += sxT(x, H - 4, n > 75 ? D.toLocaleDateString('ru', {month: 'short'}).replace('.', '') : txDay(P.d0 + a + i)); }
    sxSvg(el, `<path class="fade" d="${p(al)}${back(st)}Z" fill="${c}" fill-opacity=".26"/><path class="fade" d="${p(st)}L${W} ${bot}L0 ${bot}Z" fill="${c}" fill-opacity=".92"/><path class="draw" pathLength="1" d="${p(al)}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>${g}<g class="cr" style="display:none"><line y1="${PT}" y2="${bot}" stroke="var(--k-new)" stroke-width="1.5"/></g><rect class="hx" x="0" y="0" width="${W}" height="${bot}" fill="transparent"/>`, 'Запас по дням');
    el.at = x => { const i = Math.max(0, Math.min(n - 1, Math.round(x / W * (n - 1)))), cr = $('.cr', el); cr.style.display = ''; cr.children[0].setAttribute('transform', `translate(${f1(X(i))} 0)`); return `<b>${sxLD(P.d0 + a + i)}</b><p>всего<b>${txN(al(i))}</b></p><p>${k ? 'знаю' : 'крепкие'}<b>${txN(st(i))}</b></p><p>${k ? 'ещё учу' : 'молодые'}<b>${txN(al(i) - st(i))}</b></p>`; }; },
  /* the forgetting curve: how much is still there after so many days. SX.cv = {c, L: [{l, n, p}]} */
  forget(el, P){ const {c, L} = SX.cv, W = el.clientWidth, H = el.clientHeight, PB = 22, PT = 26, K = L.filter(x => x.p != null); if (K.length < 2) return void (el.innerHTML = '<p class="s" style="margin:auto">Кривая появится после первых недель повторений.</p>'); const lo = Math.max(0, Math.floor((Math.min(...K.map(x => x.p)) - 12) / 10) * 10), st = W / L.length, X = i => st * (i + .5), Y = v => H - PB - (H - PB - PT) * (v - lo) / (100 - lo), pts = L.map((x, i) => x.p == null ? null : [X(i), Y(x.p)]).filter(Boolean), d = sxSm(pts, .4), bot = H - PB, mn = Math.min(...K.map(x => x.p));
    sxSvg(el, `<defs><linearGradient id="sxfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".24"/><stop offset="1" stop-color="${c}" stop-opacity=".02"/></linearGradient></defs><line class="gln" x1="0" x2="${W}" y1="${bot}" y2="${bot}"/><path class="fade" d="${d}L${f1(pts[pts.length - 1][0])} ${bot}L${f1(pts[0][0])} ${bot}Z" fill="url(#sxfg)"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>${L.map((x, i) => `${x.p == null ? sxT(X(i), bot - 8, '—', 'middle') : `<circle cx="${f1(X(i))}" cy="${f1(Y(x.p))}" r="5" fill="${x.p === mn ? 'var(--k-back)' : c}" stroke="var(--c1)" stroke-width="2"/>${sxT(X(i), Y(x.p) - 13, txN(x.p) + '%', 'middle', `font-weight:800;font-size:12.5px;fill:${x.p === mn ? 'var(--k-back)' : 'var(--ink)'}`)}`}${sxT(X(i), H - 4, x.l, 'middle')}<rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${H}" fill="transparent"/>`).join('')}`, 'Кривая забывания'); el.tip = i => `<b>${L[i].t}</b><p>вспоминаю<b>${L[i].p == null ? '—' : txN(L[i].p) + '%'}</b></p><p>ответов<b>${txN(L[i].n)}</b></p>`; },
  /* what comes in the next 30 days. SX.fc = [{c, n, v: [31 numbers]}] */
  load(el, P){ const F = SX.fc, W = el.clientWidth, H = el.clientHeight, PB = 20, PT = 18, N = 30, st = W / N, bw = Math.min(15, st * .64), S = Array.from({length: N}, (_, i) => F.reduce((a, f) => a + f.v[i + 1], 0)), mx = Math.max(4, ...S), hi = S.indexOf(Math.max(...S)), td = P.C.td; sxSvg(el, `<line class="gln" x1="0" x2="${W}" y1="${H - PB}" y2="${H - PB}"/>` + S.map((t, i) => { const X = st * (i + .5) - bw / 2; let y = H - PB, g = ''; F.forEach(f => { const v = f.v[i + 1]; if (!v) return; const h = Math.max(2, (H - PB - PT) * v / mx); y -= h; g += `<rect x="${f1(X)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(Math.max(1.5, h - 1))}" rx="${f1(Math.min(3, h / 2))}" fill="${f.c}"/>`; }); return `<g class="bar" style="animation-delay:${i * 12}ms">${g}</g>${i === hi && t ? sxT(X + bw / 2, y - 6, txN(t), 'middle', '', 'b') : ''}${i === 0 || (i + 1) % 7 === 0 ? sxT(i ? X + bw / 2 : 0, H - 4, i ? txDay(td + i + 1) : 'завтра', i ? 'middle' : 'start') : ''}<rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${H}" fill="transparent"/>`; }).join(''), 'Сколько придёт повторений'); el.tip = i => `<b>${sxLD(td + i + 1)}</b>${F.map(f => `<p><i style="background:${f.c}"></i>${f.n}<b>${txN(f.v[i + 1])}</b></p>`).join('')}`; },
  /* retention lesson by lesson. SX.ls = {c, L: [{n, name, p, q, on, all}]} */
  less(el, P){ const {c, L} = SX.ls, W = el.clientWidth, H = el.clientHeight, PB = 18, PT = 17, K = L.filter(x => x.p != null).map(x => x.p).sort((a, b) => a - b), bad = K[Math.min(2, K.length - 1)], lo = Math.max(0, Math.min(50, Math.floor(((K[0] ?? 50) - 8) / 10) * 10)), st = W / L.length, bw = Math.min(30, st * .72), h = H - PB - PT, r = Math.min(7, bw / 2.5), num = st > 23; sxSvg(el, `<defs>${L.map((x, i) => `<clipPath id="sxl${i}"><rect x="${f1(st * (i + .5) - bw / 2)}" y="${PT}" width="${f1(bw)}" height="${f1(h)}" rx="${f1(r)}"/></clipPath>`).join('')}</defs>` + L.map((x, i) => { const X = st * (i + .5) - bw / 2, w = K.length > 5 && x.p != null && x.p <= bad, q = x.p == null ? 0 : Math.max(3, h * (x.p - lo) / (100 - lo)); return `<g clip-path="url(#sxl${i})"><rect x="${f1(X)}" y="${PT}" width="${f1(bw)}" height="${f1(h)}" fill="${sxInk(7)}"/>${q ? `<g class="bar" style="animation-delay:${i * 14}ms"><rect x="${f1(X)}" y="${f1(PT + h - q)}" width="${f1(bw)}" height="${f1(q)}" fill="${w ? 'var(--k-back)' : c}"/></g>` : ''}</g>${x.p != null && (num || w) ? sxT(X + bw / 2, 11, txN(x.p), 'middle', `font-weight:800;fill:${w ? 'var(--k-back)' : 'var(--ink)'}`) : ''}${sxT(X + bw / 2, H - 3, x.n, 'middle')}<rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${H}" fill="transparent"/>`; }).join(''), 'Удержание по урокам'); el.tip = i => { const x = L[i]; return `<b>${x.n}${x.name ? ' · ' + esc(x.name) : ''}</b><p>удержание<b>${x.p == null ? '—' : txN(x.p) + '%'}</b></p><p>повторений<b>${txN(x.q)}</b></p><p>знаю<b>${x.on} из ${x.all}</b></p>`; }; },
  /* answers day by day: right below, wrong on top */
  answ(el, P){ const W = el.clientWidth, H = el.clientHeight, {wk, L} = sxBins(P), v = L.map(x => { let n = 0, bad = 0; for (let d = x.a; d <= x.b; d++) { const q = P.days[d - P.d0]; if (q) { n += q.n; bad += q.bad || 0; } } return {n, bad}; }), PB = 20, PT = 16, mx = Math.max(5, ...v.map(x => x.n)), st = W / L.length, bw = Math.min(20, Math.max(2, st * .66)), hi = v.reduce((a, x, i) => x.n > v[a].n ? i : a, 0), Y = n => (H - PB - PT) * n / mx; let lx = -99; sxSvg(el, `<line class="gln" x1="0" x2="${W}" y1="${H - PB}" y2="${H - PB}"/>` + v.map((x, i) => { const X = st * (i + .5) - bw / 2, a = Y(x.n - x.bad), b = Y(x.bad), last = i === L.length - 1, d = dayDate(L[i].b), lb = last ? 'сегодня' : wk ? (d.getDate() <= 7 ? d.toLocaleDateString('ru', {month: 'short'}).replace('.', '') : '') : (P.C.td - L[i].a) % (L.length > 45 ? 14 : L.length > 8 ? 7 : 1) === 0 ? txDay(L[i].a) : ''; let t = ''; if (lb && (last || X - lx > 46 && X < W - 90)) { lx = X; t = sxT(last ? W : Math.max(14, X + bw / 2), H - 4, lb, last ? 'end' : 'middle', '', last ? 'b' : ''); } return `<g class="bar" style="animation-delay:${Math.round(i / L.length * 380)}ms">${x.n - x.bad ? `<rect x="${f1(X)}" y="${f1(H - PB - a)}" width="${f1(bw)}" height="${f1(Math.max(1.5, a - .5))}" rx="${f1(Math.min(3, a / 2, bw / 2))}" fill="var(--ink)"/>` : ''}${x.bad ? `<rect x="${f1(X)}" y="${f1(H - PB - a - b)}" width="${f1(bw)}" height="${f1(Math.max(1.5, b - 1))}" rx="${f1(Math.min(3, b / 2, bw / 2))}" fill="var(--bad)"/>` : ''}</g>${i === hi && x.n ? sxT(X + bw / 2, H - PB - a - b - 6, txN(x.n), 'middle', '', 'b') : ''}${t}<rect class="ht" data-i="${i}" x="${f1(st * i)}" y="0" width="${f1(st)}" height="${H}" fill="transparent"/>`; }).join(''), 'Ответы по дням'); el.tip = i => `<b>${L[i].a === L[i].b ? sxLD(L[i].a) : `${txDay(L[i].a)} – ${txDay(L[i].b)}`}</b><p>ответов<b>${txN(v[i].n)}</b></p><p>ошибок<b>${txN(v[i].bad)}</b></p>`; }
});
Object.assign(SXD, {
  /* the melody of a word: Chinese tones, Japanese accent. SX.tn = [{n: name, p, q, on, d: points or path}] */
  tones(el, P){ const W = el.clientWidth, H = el.clientHeight, T = SX.tn, w = W / T.length, h = H - 64, zh = P.G.lang === 'zh', K = T.filter(t => t.p != null), lo = K.length > 2 ? Math.min(...K.map(t => t.p)) : null, F = zh ? [[.14, .14, .14], [.66, .44, .08], [.42, .95, .28], [.06, .42, .94]] : null, J = [[[0, .78], [.26, .24], [1, .24]], [[0, .12], [.26, .2], [.56, .8], [1, .86]], [[0, .8], [.24, .18], [.56, .18], [.82, .82], [1, .86]], [[0, .8], [.24, .18], [.8, .18], [1, .88]]];
    sxSvg(el, T.map((t, i) => { const X = w * i, a = X + 12, b = X + w - 26, y = v => 14 + (h - 30) * v, bad = t.p != null && t.p === lo, c = bad ? 'var(--k-back)' : 'var(--ink)', f = zh ? F[i] : null, d = zh ? i === 2 ? `M${f1(a)} ${f1(y(f[0]))}C${f1(a + (b - a) * .25)} ${f1(y(1.02))} ${f1(a + (b - a) * .55)} ${f1(y(1.12))} ${f1(b)} ${f1(y(f[2]))}` : `M${f1(a)} ${f1(y(f[0]))}Q${f1((a + b) / 2)} ${f1(y(f[1]))} ${f1(b)} ${f1(y(f[2]))}` : sxSm(J[i].map(([u, v]) => [a + (b - a) * u, y(v)]), .5);
      return `<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".13" stroke-width="22" stroke-linecap="round"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>${sxT(X + 2, H - 26, t.p == null ? '—' : txN(t.p) + '%', 'start', `font:800 25px var(--display);letter-spacing:-.055em;fill:${c}`)}${sxT(X + 2, H - 7, t.n, 'start', 'font-size:12px')}<rect class="ht" data-i="${i}" x="${f1(X)}" y="0" width="${f1(w)}" height="${H}" fill="transparent"/>`; }).join(''), 'Мелодия слова'); el.tip = i => sxGT(T[i]); },
  /* two tones in a row: the row = the first, the column = the second. The five worst are orange. SX.tp */
  pairs(el, P){ const W = el.clientWidth, H = el.clientHeight, M = SX.tp, PL = 34, PT = 30, cw = (W - PL) / 5, rh = (H - PT) / 4, mx = Math.max(1, ...M.map(m => m.q)), R = Math.min(cw, rh) / 2 - 3, V = M.filter(m => m.p != null).map(m => m.p).sort((a, b) => a - b), bad = V.length > 8 ? V[4] : -1, sg = (x, y, i) => `<path d="M${f1(x)} ${f1(y)}${['m-8 0h16', 'm-7 6l14 -12', 'm-8 -5l8 9l8 -9', 'm-7 -6l14 12'][i]}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; let g = ''; for (let i = 0; i < 5; i++) g += i < 4 ? sg(PL + cw * (i + .5), 12, i) : sxT(PL + cw * 4.5, 16, 'лёгкий', 'middle'); for (let i = 0; i < 4; i++) g += sg(12, PT + rh * (i + .5), i);
    sxSvg(el, g + M.map((m, i) => { const X = PL + cw * (m.b - .5), Y = PT + rh * (m.a - .5), r = m.p == null ? 3 : Math.max(15, R * Math.sqrt(m.q / mx)), w = m.p != null && m.p <= bad; return `<circle class="xpo" style="animation-delay:${i * 18}ms;transform-origin:${f1(X)}px ${f1(Y)}px" cx="${f1(X)}" cy="${f1(Y)}" r="${f1(r)}" fill="${m.p == null ? sxInk(18) : w ? 'var(--k-back)' : 'var(--ink)'}"${m.p == null || w ? '' : ` fill-opacity="${(.45 + .5 * Math.max(0, Math.min(1, (m.p - 50) / 45))).toFixed(2)}"`}/>${m.p != null ? sxT(X, Y + 5, txN(m.p), 'middle', `font-weight:800;font-size:${r > 24 ? 15 : 12.5}px;fill:var(--c1)`) : ''}<rect class="ht" data-i="${i}" x="${f1(X - cw / 2)}" y="${f1(Y - rh / 2)}" width="${f1(cw)}" height="${f1(rh)}" fill="transparent"/>`; }).join(''), 'Пары тонов'); el.tip = i => sxGT(M[i]); },
  /* articles: the width = how many such nouns the course has, the height = how many he remembers. SX.ge */
  genus(el, P){ const W = el.clientWidth, H = el.clientHeight, L = SX.ge, gap = 12, all = Math.max(1, L.reduce((a, x) => a + x.all, 0)), h = H - 46; let x = 0; sxSvg(el, L.map((g, i) => { const w = (W - gap * 2) * g.all / all, X = x, fh = h * (g.p ?? 0) / 100; x += w + gap; return `<defs><clipPath id="sxg${i}"><rect x="${f1(X)}" y="0" width="${f1(w)}" height="${f1(h)}" rx="20"/></clipPath></defs><g clip-path="url(#sxg${i})"><rect x="${f1(X)}" y="0" width="${f1(w)}" height="${f1(h)}" fill="${g.c}" fill-opacity=".16"/><g class="bar"><rect x="${f1(X)}" y="${f1(h - fh)}" width="${f1(w)}" height="${f1(fh)}" fill="${g.c}"/></g></g>${sxT(X + 15, h - 18, g.k, 'start', `font:800 ${w > 130 ? 36 : 28}px var(--display);letter-spacing:-.06em;fill:${fh > 60 ? 'var(--c1)' : 'var(--ink)'}`)}${sxT(X + 2, H - 22, g.p == null ? '—' : txN(g.p) + '%', 'start', 'font:800 19px var(--display);letter-spacing:-.05em;fill:var(--ink)')}${sxT(X + 2, H - 4, `знаю ${txN(g.on)} из ${txN(g.all)}`)}<rect class="ht" data-i="${i}" x="${f1(X)}" y="0" width="${f1(w)}" height="${H}" fill="transparent"/>`; }).join(''), 'Артикли'); el.tip = i => sxGT(L[i]); },
  /* kinds of words: how well each is remembered, the dashed line = the average. SX.kn = {avg, L} */
  kinds(el, P){ const {avg, L} = SX.kn, W = el.clientWidth, H = el.clientHeight, n = L.length, LW = 158, RW = 66, w = W - LW - RW, st = H / n, bh = Math.min(16, st * .44), K = L.filter(x => x.p != null), lo = Math.min(...K.map(x => x.p)); sxSvg(el, L.map((x, i) => { const y = st * (i + .5), bad = K.length > 2 && x.p === lo; return `${sxT(0, y + 4.5, x.k, 'start', 'font-size:13px;font-weight:700;fill:var(--ink)')}<rect x="${LW}" y="${f1(y - bh / 2)}" width="${f1(w)}" height="${f1(bh)}" rx="${f1(bh / 2)}" fill="${sxInk(8)}"/>${x.p == null ? '' : `<rect class="xgr" style="transform-origin:${LW}px 0" x="${LW}" y="${f1(y - bh / 2)}" width="${f1(Math.max(bh, w * x.p / 100))}" height="${f1(bh)}" rx="${f1(bh / 2)}" fill="${bad ? 'var(--k-back)' : 'var(--ink)'}"/>`}${sxT(W, y + 5.5, x.p == null ? '—' : txN(x.p) + '%', 'end', `font:800 16px var(--display);letter-spacing:-.05em;fill:${bad ? 'var(--k-back)' : 'var(--ink)'}`)}<rect class="ht" data-i="${i}" x="0" y="${f1(st * i)}" width="${W}" height="${f1(st)}" fill="transparent"/>`; }).join('') + (avg == null ? '' : `<line x1="${f1(LW + w * avg / 100)}" x2="${f1(LW + w * avg / 100)}" y1="0" y2="${H}" stroke="var(--c1)" stroke-width="3"/><line x1="${f1(LW + w * avg / 100)}" x2="${f1(LW + w * avg / 100)}" y1="0" y2="${H}" stroke="var(--mute)" stroke-dasharray="2 4"/>`), 'Виды слов'); el.tip = i => sxGT(L[i]); },
  /* better or worse than his average: to the left = forgotten more often. SX.lo = {avg, L} */
  loll(el, P){ const {avg, L} = SX.lo, W = el.clientWidth, H = el.clientHeight, n = L.length, LW = 122, st = (H - 4) / n, K = L.filter(x => x.p != null); if (avg == null || !K.length) return void (el.innerHTML = '<p class="s" style="margin:auto">Пока мало повторений.</p>'); const mx = Math.max(4, ...K.map(x => Math.abs(x.p - avg))), cx = LW + (W - LW) / 2, hw = (W - LW) / 2 - 46; sxSvg(el, `<line class="gln" x1="${f1(cx)}" x2="${f1(cx)}" y1="0" y2="${H}"/>` + L.map((x, i) => { const y = st * (i + .5) + 2, d = x.p == null ? 0 : x.p - avg, X = cx + hw * d / mx, c = x.p != null && Math.round(x.p) < Math.round(avg) ? 'var(--k-back)' : 'var(--ink)'; return `${sxT(0, y + 4.5, x.k, 'start', 'font-size:12.5px;font-weight:700;fill:var(--ink)')}${x.p == null ? sxT(cx, y + 4, '—', 'middle') : `<line class="fade" x1="${f1(cx)}" x2="${f1(X)}" y1="${f1(y)}" y2="${f1(y)}" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cx="${f1(X)}" cy="${f1(y)}" r="6.5" fill="${c}" stroke="var(--c1)" stroke-width="2"/>${sxT(X + (d < 0 ? -12 : 12), y + 4.5, txN(x.p) + '%', d < 0 ? 'end' : 'start', `font-size:12.5px;font-weight:800;fill:${c}`)}`}<rect class="ht" data-i="${i}" x="0" y="${f1(st * i + 2)}" width="${W}" height="${f1(st)}" fill="transparent"/>`; }).join(''), 'Лучше и хуже среднего'); el.tip = i => sxGT(L[i]); },
  /* a few big groups side by side. SX.gc = [{k, s, p, q}] */
  gcol(el, P){ const L = SX.gc, W = el.clientWidth, H = el.clientHeight, gap = 14, w = (W - gap * (L.length - 1)) / L.length, h = H - 40, K = L.filter(x => x.p != null), lo = K.length > 1 ? Math.min(...K.map(x => x.p)) : null; sxSvg(el, L.map((x, i) => { const X = (w + gap) * i, bad = x.p != null && x.p === lo, fh = x.p == null ? 0 : h * x.p / 100, c = bad ? 'var(--k-back)' : 'var(--ink)'; return `<defs><clipPath id="sxq${i}"><rect x="${f1(X)}" y="0" width="${f1(w)}" height="${f1(h)}" rx="16"/></clipPath></defs><g clip-path="url(#sxq${i})"><rect x="${f1(X)}" y="0" width="${f1(w)}" height="${f1(h)}" fill="${sxInk(7)}"/><g class="bar"><rect x="${f1(X)}" y="${f1(h - fh)}" width="${f1(w)}" height="${f1(fh)}" fill="${c}"/></g></g>${sxT(X + w / 2, h - 14, x.p == null ? '—' : txN(x.p) + '%', 'middle', `font:800 ${w > 84 ? 22 : 17}px var(--display);letter-spacing:-.055em;fill:${fh > 40 ? 'var(--c1)' : 'var(--ink)'}`)}${sxT(X + w / 2, H - 22, x.k, 'middle', 'font-size:13px;font-weight:800;fill:var(--ink)')}${sxT(X + w / 2, H - 5, x.s, 'middle', 'font-size:12px')}<rect class="ht" data-i="${i}" x="${f1(X)}" y="0" width="${f1(w)}" height="${H}" fill="transparent"/>`; }).join(''), 'Группы'); el.tip = i => sxGT(L[i]); }
});

const stStatus = () => { const D = TX.data[S.lang];
  const t = TX.busy ? (TX.msg || 'смотрю, что нового в Anki…') : TX.msg ? TX.msg : TX.ok === false ? `Anki закрыт${!D?.at ? '' : dayNo(D.at) === dayNo(Date.now()) ? ', данные на ' + txHM(D.at) : ', данные от ' + txDay(dayNo(D.at))}` : TX.live ? (TX.stale ? 'есть новые ответы' : 'обновлено в ' + txHM(TX.live)) : '';
  return `<button class="sxup${TX.busy && !TX.quiet ? ' busy' : ''}${TX.ok === false ? ' off' : TX.ok && TX.live && !TX.stale && (!TX.busy || TX.quiet) ? ' ok' : ''}" data-a="live" aria-label="Обновить из Anki" title="${esc('Обновить из Anki' + (t ? ': ' + t : ''))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5"/><path d="M20 3.5v5h-5"/></svg></button>`; };   // the point: green = the answers are here, orange = being read or new ones wait, red = Anki is closed; the words are in the tip
function txStatus(){ const el = $('#axst'); if (!el) return; const d = document.createElement('div'); d.innerHTML = stStatus(); const a = $('.sxup', el), b = $('.sxup', d); if (!a) return void (el.innerHTML = d.innerHTML); a.className = b.className; a.title = b.title; }
/* ---------- the pages: boards that fit the window, nothing scrolls (version 7: retention and load first, no toys) ---------- */
const SXP = () => [['all', 'Обзор'], ['w', 'Слова'], ...(SXNAME[S.lang] ? [['k', SXNAME[S.lang]]] : []), ['g', 'Грамматика'], ['t', 'Время'], ['z', 'Забываю'], ['h', 'Трудные']];
const sxHead = (seg = '') => `<div class="sxhd"><div class="sxsw"><span id="axst">${stStatus()}</span><div class="sw" role="tablist" aria-label="Разделы статистики">${SXP().map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${SX.t === k}">${n}</button>`).join('')}</div></div>${seg}</div>`;
const sxC = (area, title, body, o = {}) => `<section class="card ${o.c || ''}" style="grid-area:${area}">${title ? `<div class="xh"><h2>${title}</h2>${o.r ? `<span>${o.r}</span>` : ''}</div>` : ''}${body}</section>`;
const sxCh = (k, st = '') => `<div class="ch" data-c="${k}"${st ? ` style="${st}"` : ''}></div>`, sxB = (v, u = '') => `<div class="v">${v}${u ? `<small>${u}</small>` : ''}</div>`, sxSig = (n, d = 0) => n > 0 ? '+' + txN(n, d) : n < 0 ? '−' + txN(-n, d) : '0';
const sxN1 = v => v < .05 ? '0' : txN(v, 1), sxF = (v, t, c = '') => `<div${c ? ` class="${c}"` : ''}><b>${v}</b><span>${t}</span></div>`, sxZ = w => S.lang === 'de' ? '' : ' class="zh"', sxKey1 = (c, t) => `<i style="background:${c}"></i>${t}`;
const sxPer = () => SX.r ? `за ${SX.r} дней` : 'за всё время';
/* retention of the chosen period with the change against the period before */
function sxRh(P, gs){ const e = P.N - 1, a = sxFrom(P) - P.d0, sum = (x, y) => gs.reduce((o, g) => { const r = sxRs(P.R[g], x, y); o.n += r.n; o.k += r.k; return o; }, {n: 0, k: 0}), now = sum(a, e), was = SX.r ? sum(a - SX.r, a - 1) : {n: 0}, p = now.n ? now.k / now.n * 100 : null, d = p != null && was.n >= 30 ? p - was.k / was.n * 100 : null; return {p, n: now.n, d}; }
const sxDl = (d, w) => d == null || Math.abs(d) < .5 ? '' : `<span class="${d > 0 ? 'up' : 'dn'}" title="к прошлым ${SX.r} дням">${sxSig(d)}%</span>${w ? ` к прошлым ${SX.r} дням` : ''}`;
const sxWin = () => SX.r === 7 ? 3 : SX.r === 30 ? 7 : SX.r === 90 ? 14 : 28;
function sxLines(P, L){ const a = Math.max(0, sxFrom(P) - P.d0), win = sxWin(); const line = (g, w) => { let v; for (const k of [win, 7, 14, 28]) { if (k < win) continue; v = sxRoll(P.R[g], a, P.N, k, w, w === 'm' ? 8 : 12); if (v.filter(x => x != null).length > v.length * .92) break; } return v; }; SX.re = {a, L: L.map(([g, w, n, c]) => ({n, c, v: line(g, w)}))}; const r = sxRs(P.R[L[0][0]], 0, P.N - 1, L[0][1]); SX.re.all = r.n > 50 ? r.p : null; }
/* the table of retention by term, like Anki's own */
const sxRT = (P, g) => { const G = P.R[g], e = P.N - 1, q = r => r.p == null ? '—' : txN(r.p) + '%'; return `<table class="xrt"><thead><tr><th></th><th>всего</th><th>молодые</th><th>крепкие</th><th>ответов</th></tr></thead><tbody>${[['сегодня', 0], ['7 дней', 6], ['30 дней', 29], ['90 дней', 89], ['всё время', 1e6]].map(([t, k]) => { const [a, y, m] = ['a', 'y', 'm'].map(w => sxRs(G, e - k, e, w)); return `<tr${a.p == null ? ' class="z"' : ''}><td>${t}</td><td>${a.p == null ? '<span>—</span>' : `<b>${q(a)}</b><u><i class="xgr" style="width:${a.p.toFixed(1)}%;background:${g === 'k' ? 'var(--k-kan)' : 'var(--ink)'}"></i></u>`}</td><td>${q(y)}</td><td>${q(m)}</td><td>${txN(a.n)}</td></tr>`; }).join('')}</tbody></table>`; };
const sxForget = (P, g) => { const B = SXB.map(([m, l], i) => ({m, l, t: i ? i === SXB.length - 1 ? 'дольше 4 месяцев' : 'через ' + l.replace('мес.', 'месяца') + (/мес/.test(l) ? '' : ' дней') : 'через 1 день', n: 0, k: 0})); for (const [, iv, ok] of P.R[g].ev) { if (iv < 1) continue; const b = B.find(b => iv <= b.m); b.n++; b.k += ok; } B.forEach(b => b.p = b.n >= 12 ? b.k / b.n * 100 : null); SX.cv = {c: g === 'k' ? 'var(--k-kan)' : 'var(--ink)', L: B}; };
const sxLoadC = (P, gs) => { SX.fc = gs.map(g => ({c: g === 'k' ? 'var(--k-kan)' : 'var(--ink)', n: g === 'k' ? 'кандзи' : 'слова', v: P.R[g].fc})); const s = k => gs.reduce((a, g) => a + P.R[g][k], 0), wk = gs.reduce((a, g) => a + P.R[g].fc.reduce((x, v) => x + v, 0), 0); return {over: s('over'), today: s('today'), now: s('over') + s('today'), avg: wk / 30}; };
const sxLessR = (P, g) => { const a = P.N - 90, m = new Map(); for (const [i, , ok, c] of P.R[g].ev) { let x = m.get(c); if (!x) m.set(c, x = [0, 0, 0, 0]); x[2]++; x[3] += ok; if (i >= a) { x[0]++; x[1] += ok; } } const L = P.G.U.filter(u => u[g].length).map(u => { const q = [0, 0, 0, 0]; u[g].forEach(w => { const x = w.c && m.get(w.c); if (x) x.forEach((v, i) => q[i] += v); }); const o = q[0] >= 12 ? [q[0], q[1]] : [q[2], q[3]]; return {n: u.n, name: u.name, all: u[g].length, on: u[g].filter(w => w.s === 'known').length, q: o[0], p: o[0] >= 8 ? o[1] / o[0] * 100 : null}; }), K = L.filter(x => x.p != null).sort((x, y) => x.p - y.p); SX.ls = {c: g === 'k' ? 'var(--k-kan)' : 'var(--ink)', L}; return K.length > 5 ? K.slice(0, 3) : []; };
const sxUn = () => S.lang === 'zh' ? 'день' : 'урок', sxCap = (P, g, o = '') => { const G = P.R[g], e = P.N - 1, c = g === 'k' ? 'var(--k-kan)' : 'var(--ink)'; SX.mt = {G, c, a: Math.max(0, P.C.d0 - P.d0)}; return `<div class="xs">${sxF(txN(G.strong[e]), sxKey1(c, 'крепкие'))}${sxF(txN(G.young[e]), sxKey1(`color-mix(in srgb,${c} 30%,transparent)`, 'молодые'))}${o}</div>`; };
const sxDy = s => { const v = s.ms / s.len; return v > 0 && v < 6e4 ? ['&lt;1', 'мин'] : sxTm(v); };
const sxEm = P => P.cs.length ? '' : '<p class="s" style="margin:auto">Появится, когда откроется Anki.</p>';

function sxAll(P){
  const G = P.G, td = P.C.td, ja = G.lang === 'ja', gs = ja ? ['w', 'k'] : ['w'], h = sxRh(P, gs), q = sxLoadC(P, gs), s = SX.s = sxSum(P, sxFrom(P), td), tn = G.T.filter(x => x.c).length, cur = G.cur, no = !P.cs.length; let st = 0; for (let i = P.N - 1; i >= 0; i--) { if (P.days[i].ms >= 6e4) st++; else if (i < P.N - 1) break; }
  sxLines(P, ja ? [['w', 'a', 'слова', 'var(--ink)'], ['k', 'a', 'кандзи', 'var(--k-kan)']] : [['w', 'a', 'слова', 'var(--ink)']]); const hw = sxRh(P, ['w']), hk = ja ? sxRh(P, ['k']) : null; const fact = (v, t, u) => `<div><b>${v}</b><span>${t}</span><em>${u}</em></div>`;
  return `<div class="sxb" style="grid-template-rows:minmax(0,.46fr) minmax(0,1.38fr) minmax(0,1.14fr)">
    ${sxC('1/1/2/25', '', fact(txN(G.n), 'слов знаю', `из ${txN(G.W.length)}`) + (ja ? fact(no ? '—' : txN(G.kL), 'кандзи выучено', no ? `из ${txN(G.kN)}` : `из ${txN(G.kN)}, твёрдо ${txN(G.kK)}`) : G.lang === 'zh' ? fact(no ? '—' : txN(G.kK), 'иероглифов знаю', `из ${txN(G.kN)}`) : '') + fact(tn, pl(tn, 'тема пройдена', 'темы пройдены', 'тем пройдено'), `из ${G.T.length}`) + fact(no ? '—' : txN(P.R.w.strong[P.N - 1]), 'слов крепко', 'держатся от 21 дня') + fact(no ? '—' : txN(P.hard.length), 'трудных', no ? 'сложность от 5' : `из ${txN(P.cs.length)}`) + fact(no ? '—' : sxU(sxDy(s)), 'в день', no ? 'времени' : sxPer()) + fact(no ? '—' : txN(st), `${sxD(st)} подряд`, no ? 'без пропуска' : st ? 'без пропуска' : 'сегодня ещё не занимался'), {c: 'sxfa xf7'})}
    ${sxC('2/1/3/16', '', `<div class="xp"><div><h2>Удержание</h2>${sxB(h.p == null ? '—' : txN(h.p), h.p == null ? '' : `% ${sxDl(h.d, 1)}`)}</div><div class="xs">${hk ? sxF(sxPc(hw.p), sxKey1('var(--ink)', 'слова')) + sxF(sxPc(hk.p), sxKey1('var(--k-kan)', 'кандзи')) : ''}${sxF(txN(h.n), 'повторений')}</div></div>${sxEm(P) || sxCh('ret', 'margin-top:12px')}`)}
    ${sxC('2/16/3/25', '', `<div class="xp"><div><h2>Ждут сейчас</h2>${sxB(P.cs.length ? txN(q.now) : '—')}</div><div class="xs">${sxF(txN(q.over), 'просрочено', q.over ? 'bad' : '')}${sxF('≈ ' + txN(q.avg), 'в день дальше')}</div></div>${sxEm(P) || sxCh('load', 'margin-top:12px')}`)}
    ${sxC('3/1/4/14', '', `<div class="xp"><div><h2>Уровень</h2>${sxB(cur.name, `${txN(cur.p * 100)}%`)}</div><div class="xs">${sxF(txN(cur.b - G.n), `слов до конца ${cur.name}`)}${sxF(sxN1(G.pace), 'новых в день')}${cur.eta != null ? sxF('≈ ' + sxWhen(cur.eta), 'в этом темпе') : ''}</div></div>${sxCh('path')}`)}
    ${sxC('3/14/4/25', '', `<div class="xp"><div><h2>Время</h2>${sxB(...sxTm(s.ms))}</div><div class="xkl">${SXC.filter(([k]) => s.c[k] > 3e4).map(([k, n]) => `<p><i style="background:var(--k-${k})"></i>${n}<b>${sxS(sxTm(s.c[k]))}</b></p>`).join('')}</div></div>${sxCh('time', 'margin-top:10px')}`)}</div>`;
}
/* words and kanji: the same questions, two pages, never mixed */
function sxWords(P){
  const G = P.G, h = sxRh(P, ['w']), q = sxLoadC(P, ['w']), bad = sxLessR(P, 'w'), td = P.C.td; sxLines(P, [['w', 'a', 'все слова', 'var(--ink)'], ['w', 'm', 'крепкие', 'var(--k-new)']]); sxForget(P, 'w');
  return `<div class="sxb" style="grid-template-rows:minmax(0,1.2fr) minmax(0,1.12fr) minmax(0,.76fr)">
    ${sxC('1/1/2/15', '', `<div class="xp"><div><h2>Удержание слов</h2>${sxB(h.p == null ? '—' : txN(h.p), h.p == null ? '' : `% ${sxDl(h.d, 1)}`)}</div><div class="xs">${sxF(txN(h.n), 'повторений')}<div class="lg"><p>${sxKey1('var(--ink)', 'все слова')}</p><p>${sxKey1('var(--k-new)', 'крепкие')}</p></div></div></div>${sxEm(P) || sxCh('ret', 'margin-top:12px')}`)}
    ${sxC('1/15/2/25', 'По срокам', sxRT(P, 'w'), {r: 'крепкие держатся от 21 дня'})}
    ${sxC('2/1/3/10', '', `<div class="xp"><div><h2>Знаю слов</h2>${sxB(txN(G.n), `из ${txN(G.W.length)}`)}</div>${sxCap(P, 'w', sxF(sxSig(sxIn(G.fs, td - 29, td)), 'за 30 дней'))}</div>${sxEm(P) || sxCh('mat', 'margin-top:12px')}`)}
    ${sxC('2/10/3/18', 'Кривая забывания', sxCh('forget', 'margin-top:8px'), {r: 'вспоминаю через … дней'})}
    ${sxC('2/18/3/25', '', `<div class="xp"><div><h2>Ждут сейчас</h2>${sxB(P.cs.length ? txN(q.now) : '—')}</div><div class="xs">${sxF(txN(q.over), 'просрочено', q.over ? 'bad' : '')}${sxF('≈ ' + txN(q.avg), 'в день')}</div></div>${sxEm(P) || sxCh('load', 'margin-top:10px')}`)}
    ${sxC('3/1/4/25', `Удержание по ${sxUn() === 'день' ? 'дням курса' : 'урокам'}`, sxCh('less', 'margin-top:8px'), {r: bad.length ? `повторить в первую очередь: ${sxUn()} <b class="or">${bad.map(x => x.n).join(', ')}</b>` : ''})}</div>`;
}
const sxHsk = n => { const L = [300, 600, 900, 1200, 1500, 1800, 3000], i = L.findIndex(v => n < v), a = i ? L[i - 1] : 0; return i < 0 ? ['HSK 9', 'все знаки'] : ['HSK ' + (i > 5 ? '7–9' : i + 1), `${txN((n - a) / (L[i] - a) * 100)}%`]; };
function sxKan(P){
  const G = P.G, td = P.C.td, H = sxHeld(P), e = P.N - 1, off = !P.cs.length, ja = G.lang === 'ja', stock = `<div class="xs">${ja ? sxF(off ? '—' : txN(G.kK), sxKey1('var(--k-kan)', 'твёрдо')) : ''}${sxF(off ? '—' : txN(H.young[e]), sxKey1('color-mix(in srgb,var(--k-kan) 30%,transparent)', 'ещё учу'))}</div>`, wk = G.W.filter(w => sxHan(w.h).length), wr = wk.filter(w => sxHan(w.h).every(c => G.ch.get(c)?.fl != null)).length; SX.mt = {G: H, k: 1, c: 'var(--k-kan)', a: Math.max(0, P.C.d0 - P.d0)};
  if (G.lang === 'ja') { const h = sxRh(P, ['k']), q = sxLoadC(P, ['k']), bad = sxLessR(P, 'k'); sxLines(P, [['k', 'a', 'все кандзи', 'var(--k-kan)'], ['k', 'm', 'крепкие', 'var(--k-new)']]); sxForget(P, 'k'); const hard = P.R.k.cs.filter(c => c.f).sort((a, b) => b.f - a.f || b.d - a.d).slice(0, 8);
    return `<div class="sxb" style="grid-template-rows:minmax(0,1.2fr) minmax(0,1.12fr) minmax(0,.76fr)">
    ${sxC('1/1/2/15', '', `<div class="xp"><div><h2>Удержание кандзи</h2>${sxB(h.p == null ? '—' : txN(h.p), h.p == null ? '' : `% ${sxDl(h.d, 1)}`)}</div><div class="xs">${sxF(txN(h.n), 'повторений')}<div class="lg"><p>${sxKey1('var(--k-kan)', 'все кандзи')}</p><p>${sxKey1('var(--k-new)', 'крепкие')}</p></div></div></div>${sxEm(P) || sxCh('ret', 'margin-top:12px')}`)}
    ${sxC('1/15/2/25', 'По срокам', sxRT(P, 'k'), {r: 'крепкие держатся от 21 дня'})}
    ${sxC('2/1/3/10', '', `<div class="xp"><div><h2>Выучено кандзи</h2>${sxB(off ? '—' : txN(G.kL), `из ${txN(G.kN)}`)}</div>${stock}</div>${sxEm(P) || sxCh('mat', 'margin-top:12px')}`)}
    ${sxC('2/10/3/18', 'Кривая забывания', sxCh('forget', 'margin-top:8px'), {r: 'вспоминаю через … дней'})}
    ${sxC('2/18/3/25', '', `<div class="xp"><div><h2>Ждут сейчас</h2>${sxB(P.cs.length ? txN(q.now) : '—')}</div><div class="xs">${sxF(txN(q.over), 'просрочено', q.over ? 'bad' : '')}${sxF('≈ ' + txN(q.avg), 'в день')}</div></div>${sxEm(P) || sxCh('load', 'margin-top:10px')}`)}
    ${sxC('3/1/4/11', 'Удержание по урокам', sxCh('less', 'margin-top:8px'), {r: bad.length ? `повторить: урок <b class="or">${bad.map(x => x.n).join(', ')}</b>` : ''})}
    ${sxC('3/11/4/18', 'Забываю чаще всего', hard.length ? `<div class="xhk x4">${hard.map(c => `<p title="${esc(c.r)}, ${esc(c.m)}"><b class="say zh">${esc(c.w)}</b><span>${c.f} ${pl(c.f, 'раз', 'раза', 'раз')}</span></p>`).join('')}</div>` : '<p class="s" style="margin:auto">Пока ничего.</p>', {r: '<a href="#hard">все трудные</a>'})}
    ${sxC('3/18/4/25', 'Знаков для JLPT', sxCh('ladder', 'margin-top:4px'), {r: off ? '' : (([a, b]) => `<b>${a}</b> ${b}`)(G.kL < 80 ? ['N5', txN(G.kL / .8) + '%'] : G.kL < 250 ? ['N4', txN((G.kL - 80) / 1.7) + '%'] : G.kL < 620 ? ['N3', txN((G.kL - 250) / 3.7) + '%'] : ['N2', txN(Math.min(100, (G.kL - 620) / 3.8)) + '%'])})}</div>`; }
  const weak = G.C.filter(x => x.q[0] >= 8 && x.w.length).map(x => ({...x, r: x.q[1] / x.q[0] * 100})).sort((a, b) => a.r - b.r).slice(0, 16), nx = []; for (const w of G.W) for (const c of sxHan(w.h)) if (!G.ch.get(c)?.lr && !nx.some(x => x.c === c) && nx.length < 12) nx.push({c, w}); const need = G.kP > .03 ? Math.ceil((G.kN - G.kL) / G.kP) : null;
  return `<div class="sxb" style="grid-template-rows:minmax(0,1fr) minmax(0,1fr)">
    ${sxC('1/1/2/14', '', `<div class="xp"><div><h2>Знаю иероглифов</h2>${sxB(off ? '—' : txN(G.kK), `из ${txN(G.kN)} в курсе`)}</div>${stock}</div>${sxEm(P) || sxCh('mat', 'margin-top:12px')}`)}
    ${sxC('1/14/2/25', 'Сколько нужно для HSK', `<div class="xl">${sxB(...sxHsk(G.kK))}<p class="s">знаков по уровням<br>нового HSK</p></div>${sxCh('ladder')}`)}
    ${sxC('2/1/3/14', 'Забываю чаще всего', `<div class="xhk xbg">${weak.map(x => `<p title="${esc(x.w.slice(0, 5).map(w => w.h).join(', '))}"><b class="say zh">${x.c}</b><span>${txN(x.r)}%</span></p>`).join('') || '<p class="s">Пока мало повторений.</p>'}</div>`, {r: 'удержание слов с этим знаком'})}
    ${sxC('2/14/3/25', 'Следующие по курсу', `<div class="xhk xbg x6 xfw">${nx.map(({c, w}) => `<p title="${esc(w.h)}, ${esc(w.m)}"><b class="say zh">${c}</b><span>${esc(CH?.[c]?.py?.[0] || '')}</span></p>`).join('')}</div>`, {r: nx.length ? `день ${[...new Set([nx[0].w.u, nx[nx.length - 1].w.u])].join('–')}` : ''})}</div>`;
}
function sxGram(P){
  const G = P.G, td = P.C.td, lang = G.lang, T = G.T, on = T.filter(x => x.c), tid = new Map(T.map(x => [x.t.id, x])), mem = on.length ? on.reduce((a, x) => a + x.r, 0) / on.length * 100 : null, grp = lang === 'de' ? (DG?.sections || []).map((s, i) => ({n: i + 1, name: s.name, t: s.topics.map(t => t.id)})) : G.U.filter(u => u.t.length); SX.ug = grp.map(u => { const L = u.t.map(i => tid.get(i)).filter(Boolean), o = L.filter(x => x.c); return {n: u.n, name: u.name, all: L.length, on: o.length, strong: o.filter(x => x.r >= .8).length, rt: o.length ? o.reduce((a, x) => a + x.r, 0) / o.length * 100 : null}; });
  const end = isoDn(LP()[lang].end || (lang === 'zh' ? addDays(PLAN_START, 39) : lang === 'ja' ? JA_END : DE_END)), left = Math.max(0, end - td), rest = T.length - on.length, w14 = sxIn(G.gd, td - 13, td) / 14, nxt = T.filter(x => !x.c).slice(0, on.length ? 4 : 5), weak = on.slice().sort((a, b) => a.r - b.r).slice(0, 5), due = on.filter(x => x.c.relearn || x.c.due <= td).length, ex = t => { const V = lang === 'ja' && JGV[t.id]; if (V) return (V.b[V.i] || V.b[0]).map(p => p[0].replace(/[\[\]]/g, '').replace(/\{([^|}]*)\|[^}]*\}/g, '$1') + (p[2] || '')).join(''); if (t.ex) return t.ex; const L = (Array.isArray(t.v) ? t.v : [t.v]).flatMap(v => v?.r || []).flat().map(x => plainJ(String(x))).filter(x => /[\u3040-\u9fff]/.test(x)); return L.find(x => /[。？！]/.test(x) && x.length < 26) || (t.q || []).map(q => q.k === 'order' && q.t ? q.t.join('').replace(/\s/g, '') : q.ja && q.o ? plainJ(q.ja.replace(/＿+/, q.o[q.a] ?? '')) : '').find(x => x && x.length < 26) || L.sort((a, b) => b.length - a.length)[0] || ''; }, lvl = lang === 'de' ? ['A1', 'A2', 'B1'].map(l => { const L = T.filter(x => x.t.lv === l); return {l, all: L.length, on: L.filter(x => x.c).length}; }).filter(x => x.all) : null;
  const okS = G.R.filter(x => x.fl != null).length, near = G.R.filter(x => x.miss.length === 1 && x.s.length < (lang === 'de' ? 46 : 17)).sort((a, b) => a.s.length - b.s.length).filter((x, i, L) => L.findIndex(y => y.miss[0] === x.miss[0]) === i).slice(0, 5), sxMiss = x => lang === 'de' ? esc(x.s).replace(new RegExp('(^|[^A-Za-zÄÖÜäöüß])(' + x.miss[0] + ')(?![A-Za-zÄÖÜäöüß])', 'i'), '$1<b>$2</b>') : esc(x.s).replaceAll(x.miss[0], `<b>${x.miss[0]}</b>`);
  SX.gp = {a: Math.min(td - 6, ...G.gd.filter(x => x != null)), end, all: T.length};
  { const v = new Array(31).fill(0); for (const x of on) { const d = x.c.due - td; if (d > 0 && d <= 30) v[d]++; } SX.fc = [{c: 'var(--k-gram)', n: 'темы', v}]; }
  const rp = on.reduce((a, x) => a + (x.c.reps || 0), 0), lp = on.reduce((a, x) => a + (x.c.lapses || 0), 0), gv = x => lang === 'ja' ? JGV[x.t.id] : null, li = (x, b) => { const t = gv(x)?.w ? rich(gv(x).w) : tTitle(x.t), g = gv(x)?.s || plainJ(x.t.g || ''); return `<a href="#t-${x.t.id}"><b${lang === 'de' && t.length > 38 ? ' style="font-size:.95em;letter-spacing:-.02em"' : ''}>${t}</b>${g && g.replace(/\s/g, '') !== t.replace(/<[^>]+>|\s/g, '') ? `<span>${esc(g)}</span>` : ''}${b}</a>`; };
  return `<div class="sxb" style="grid-template-rows:minmax(0,1fr) minmax(0,1.06fr)">
    ${sxC(on.length ? '1/1/2/9' : '1/1/3/9', 'Пройдено тем', `${sxB(txN(on.length), `из ${txN(T.length)}`)}<div class="xpl">${rest ? `<p class="s">${left ? `до ${sxLD(end)} <b>${left} ${sxD(left)}</b>` : `срок был ${sxLD(end)}`}</p>` : '<p class="s">Вся грамматика пройдена.</p>'}</div>${rest && left ? sxCh('gplan', 'margin:14px 0 18px') : ''}<div class="x2">${sxF(sxN1(w14), 'тем в день сейчас')}${sxF(rest && left ? txN(Math.ceil(rest / left)) : '—', 'нужно в день')}</div>`, {c: 'xgh'})}
    ${sxC(G.R.length ? '1/9/2/18' : '1/9/2/25', lang === 'de' ? 'По разделам' : lang === 'zh' ? 'По дням курса' : 'По урокам', sxCh('gunits', 'margin-top:12px'), {r: lvl ? lvl.map(x => `${x.l} <b>${x.on} из ${x.all}</b>`).join(', ') : 'сколько тем'})}
    ${G.R.length ? sxC('1/18/2/25', '', `<div class="xp"><div><h2>Читаю без словаря</h2>${sxB(txN(okS), `из ${txN(G.R.length)} фраз`)}</div></div>${near.length ? `<p class="s xnr">Не хватает одного ${lang === 'de' ? 'слова' : 'знака'}:</p><div class="xrd">${near.map(x => `<p class="${lang === 'de' ? '' : 'zh'}">${sxMiss(x)}</p>`).join('')}</div>` : ''}`) : ''}
    ${!on.length ? '' : sxC('2/1/3/9', '', `<div class="xp"><div><h2>Удержание</h2>${sxB(mem == null ? '—' : txN(mem), mem == null ? '' : '%')}</div><div class="xs">${sxF(txN(due), 'пора повторить', due ? 'bad' : '')}${sxF(rp ? txN(100 - lp / rp * 100) + '%' : '—', 'верных ответов')}</div></div>${sxCh('load', 'margin-top:12px')}`)}
    ${sxC(weak.length ? '2/9/3/17' : '2/9/3/25', on.length ? 'Дальше' : 'С чего начать', `<div class="xnx${weak.length ? '' : ' w'}">${nxt.map(x => li(x, ex(x.t) ? `<em class="${lang === 'de' ? '' : 'zh'}">${esc(plainJ(ex(x.t)))}</em>` : '')).join('') || '<p class="s">Новых тем нет.</p>'}</div>`)}
    ${weak.length ? sxC('2/17/3/25', 'Помню хуже всего', `<div class="xnx bad">${weak.map(x => li(x, `<i>${txN(x.r * 100)}%</i>`)).join('')}</div>`) : ''}</div>`;
}
const sxCats = P => { const lang = S.lang, s = SX.s; return SXC.filter(([k]) => P.days.some(d => d.c[k]) || k === 'rep' || k === 'new' || k === 'gram').map(([k, n]) => { const v = s.c[k] || 0; return `<button data-k="${k}" class="${v ? '' : 'z'}${SX.iso === k ? ' on' : ''}" aria-pressed="${SX.iso === k}"><i style="background:var(--k-${k})"></i>${n}<b>${v ? sxU(sxTm(v)) : '—'}</b></button>`; }).join(''); };
function sxTime(P){
  const td = P.C.td, a = sxFrom(P), n = td - a + 1, s = SX.s = sxSum(P, a, td), A = sxSum(P, P.d0, td), s0 = SX.r && a - SX.r >= P.d0 ? sxSum(P, a - SX.r, a - 1) : null, dt = s0 && s0.ms > 36e5 ? (s.ms / s0.ms - 1) * 100 : null;
  { let ha = a; if (P.hrs.reduce((k, x) => k + (x[0] >= a ? x[3] : 0), 0) < 200) ha = 0; SX.hall = !ha && a > P.d0; const h = Array.from({length: 24}, () => [0, 0, 0]); for (const [dn, H, t, rv, ok] of P.hrs) { if (dn < ha) continue; h[H][0] += t; if (rv) { h[H][1]++; h[H][2] += ok; } } const lim = Math.max(20, h.reduce((x, v) => x + v[1], 0) * .03), L = h.map((v, i) => [i, v[1] >= lim ? v[2] / v[1] * 100 : null]).filter(v => v[1] != null).sort((x, y) => y[1] - x[1]); SX.hr = {h, p: h.map(v => v[1] >= lim ? v[2] / v[1] * 100 : null), best: L.length > 2 ? L[0][0] : null, bad: L.length > 2 ? L[L.length - 1][0] : null, bp: L[0]?.[1], wp: L[L.length - 1]?.[1]}; }
  let st = 0, mxs = 0, run = 0; for (let i = P.N - 1; i >= 0; i--) { if (P.days[i].ms >= 6e4) st++; else if (i < P.N - 1) break; } for (const x of P.days) { run = x.ms >= 6e4 ? run + 1 : 0; mxs = Math.max(mxs, run); }
  const h = SX.hr, fact = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`, T = [0, 6, 29, 1e6].map(k => sxSum(P, Math.max(P.d0, td - k), td)), ks = SXC.filter(([k]) => T[3].c[k] || k === 'rep' || k === 'new' || k === 'gram'), cell = v => v >= 3e4 ? sxS(sxTm(v)) : '—', bad = P.days.slice(a - P.d0).reduce((x, d) => x + (d.bad || 0), 0);
  return `<div class="sxb" style="grid-template-rows:minmax(0,1.3fr) minmax(0,.4fr) minmax(0,1.04fr)">
    ${sxC('1/1/2/18', '', `<div class="l"><h2>Время</h2>${sxB(...sxTm(s.ms))}<p class="s">${SX.r ? `за ${n} ${sxD(n)}` : `с ${sxLD(a)}`}${dt != null && Math.abs(dt) >= 1 ? `<br><span class="${dt > 0 ? 'up' : 'dn'}">${sxSig(dt)}%</span> к прошлым ${SX.r} дням` : ''}</p><div class="sxct${SX.iso ? ' iso' : ''}">${sxCats(P)}</div></div>${sxCh('time')}`, {c: 'sxtm'})}
    ${sxC('1/18/2/25', 'Удержание по часам', `<div class="xl">${sxB(h.best == null ? '—' : h.best + ':00')}<p class="s">${h.best == null ? 'пока мало<br>повторений' : `лучше всего, <span class="up">${txN(h.bp)}%</span>,<br>а в ${h.bad}:00 <span class="dn">${txN(h.wp)}%</span>`}</p></div>${sxCh('clock', 'margin-top:10px')}`, {r: SX.hall ? 'за всё время' : ''})}
    ${sxC('2/1/3/25', '', fact(sxU(sxTm(A.ms)), 'за всё время') + fact(sxU(sxDy(s)), 'в среднем за день') + fact(`${txN(s.act)}<small>из ${n}</small>`, 'дней занимался') + fact(txN(st), `${sxD(st)} подряд`) + fact(txN(mxs), `${sxD(mxs)}, рекорд`) + fact(sxU(sxTm(A.best)), A.bd ? `лучший день, ${txDay(A.bd)}` : 'лучший день') + fact(P.G.n && P.cs.length ? sxU([txN(['new', 'rep', 'back'].reduce((x, k) => x + (A.c[k] || 0), 0) / 6e4 / P.G.n, 1), 'мин']) : '—', 'стоит одно слово'), {c: 'sxfa xf7 xft'})}
    ${sxC('3/1/4/13', '', `<table class="xrt k7"><thead><tr><th><h2>По видам</h2></th><th>сегодня</th><th>7 дней</th><th>30 дней</th><th>всё время</th></tr></thead><tbody>${ks.map(([k, nm]) => `<tr><td><i style="background:var(--k-${k})"></i>${nm}</td>${T.map((x, i) => `<td${i === 3 ? ' class="b"' : ''}>${cell(x.c[k])}</td>`).join('')}</tr>`).join('')}<tr class="sum"><td>Всего</td>${T.map(x => `<td>${cell(x.ms)}</td>`).join('')}</tr></tbody></table>`)}
    ${sxC('3/13/4/25', '', `<div class="xp"><div><h2>Ответы</h2>${sxB(txN(s.n), sxPer())}</div><div class="xs">${sxF(txN(s.n / s.len), 'в день')}${sxF(s.n ? txN(s.at / s.n / 1e3, 1) + '<small>сек</small>' : '—', 'на ответ')}${sxF(s.n ? txN(bad / s.n * 100) + '%' : '—', sxKey1('var(--bad)', 'ошибок'))}</div></div>${sxCh('answ', 'margin-top:10px')}`)}</div>`;
}
/* ---- the hard words */
function sxHard(P){
  const C = P.C, hs = P.hard, td = C.td, ht = hs.reduce((x, c) => x + c.t, 0), avg = P.cs.reduce((x, c) => x + c.d, 0) / Math.max(1, P.cs.length); SX.hs = {n: hs.length / Math.max(1, P.cs.length) * 100, t: ht / Math.max(1, P.T) * 100};
  const B = SX.fb = [['1', 'через 1 день', 0, 1], ['2–3', 'через 2–3 дня', 0, 3], ['4–7', 'через 4–7 дней', 0, 7], ['2 нед.', 'через 1–2 недели', 0, 15], ['мес.', 'через 2–4 недели', 0, 31], ['дольше', 'больше чем через месяц', 0, 1e9]], all = []; for (const c of hs) for (const e of c.lapse) if (e[3] > 0) { all.push(e[3]); B.find(b => e[3] <= b[3])[2]++; } all.sort((a, b) => a - b); const md = all[all.length >> 1];
  if (!P.tr) { const n = Math.min(26, Math.floor((C.N - 1) / 7)), o = []; for (let k = n; k >= 1; k--) { const dn = td - k * 7, t = +dayDate(dn + 1); let m = 0, h = 0; for (const c of P.cs) if (c.L[0][0] < t) { m++; if (c.lapse.length && c.lapse[0][0] < t && sxDif(c.L, t).d >= SXH) h++; } if (m) o.push([dn, h / m * 100, h]); } o.push([td, SX.hs.n, hs.length]); P.tr = o; } SX.tr = P.tr;
  const back = SX.tr[Math.max(0, SX.tr.length - 5)], dd = Math.round(SX.hs.n) - Math.round(back[1]), wks = td - back[0]; if (SX.sel) SX.sel = P.by.get(SX.sel.id) || null; SX.sel ||= P.cs[0] || null;
  return `<div class="sxb" style="grid-template-rows:minmax(0,1.24fr) minmax(0,1fr) minmax(0,1fr)">
    <section class="card ls" style="grid-area:1/1/4/12"><div class="hd"><h2>Все по порядку</h2><input id="sxsr" placeholder="найти слово" autocomplete="off" spellcheck="false" value="${esc(SX.q)}"></div><div class="hd two"><div class="seg" id="sxfl"></div><div class="pg" id="sxpg"></div></div><div class="tb"><table id="sxt"></table></div></section>
    ${sxC('1/12/2/18', '', `<div class="xp"><div><h2>Трудных слов</h2>${sxB(txN(hs.length), `${txN(SX.hs.t)}% времени`)}</div><div class="xs">${sxF(txN(avg, 1), 'средняя сложность')}</div></div>${sxCh('dens', 'margin-top:2px')}`)}
    ${sxC('2/12/3/18', 'Когда выпадают', `<div class="xl">${sxB(md ? txN(md) : '—', md ? sxD(md) : '')}<p class="s">${md ? 'и слово<br>снова забыто' : 'ещё ни разу'}</p></div>${sxCh('fall', 'margin-top:4px')}`)}
    ${sxC('3/12/4/18', 'Становится легче?', `<div class="xl">${sxB(sxSig(dd), '%')}<p class="s">${wks ? `<span class="${dd > 0 ? 'dn' : dd < 0 ? 'up' : ''}">${dd > 0 ? 'трудных больше' : dd < 0 ? 'трудных меньше' : 'без изменений'}</span><br>было ${txN(back[1])}%` : 'история только<br>начинается'}</p></div>${sxCh('trend', 'margin-top:4px')}`)}
    <section class="card sxw1" id="sxw1" style="grid-area:1/18/4/25">${SX.sel ? '' : '<p class="s" style="margin:auto;text-align:center;font-size:13px;line-height:1.6">Слова появятся здесь,<br>когда откроется Anki.</p>'}</section></div>`;
}
const SXF = {all: ['трудные', c => c.d >= SXH], very: ['очень', c => c.d >= SXV], due: ['ждут сегодня', (c, t) => c.d >= SXH && c.due <= t]};
const sxSh = (m, n) => { const t = String(m || '').trim(), a = t.split(/\s*[(（][2-9][)）]\s*/)[0].replace(/^[(（]1[)）]\s*/, ''), k = a.replace(/\s*[(（][^()（）]*[\u3040-\u30ff～〜~+][^()（）]*[)）]/g, ''), b = k.replace(/\s*[(（\[][^()（）\[\]]*[)）\]]\s*/g, ' ').replace(/\s+/g, ' ').trim(); const L = [t, a, k.trim(), b, b.split(/\s*;\s*/)[0], b.split(/\s*[;,]\s*/)[0]].filter(Boolean); return L.find(x => x.length <= n) || L.at(-1) || t; };
function sxTable(){ const P = SX.P, el = $('#sxt'), td = P?.C.td; if (!el) return; const q = SX.q.trim().toLowerCase(), val = {d: c => c.d, w: c => c.w, f: c => c.f, t: c => c.t, due: c => c.due}[SX.k], RH = 48;
  $('#sxfl').innerHTML = Object.entries(SXF).map(([k, [n, f]]) => `<button data-f="${k}" aria-pressed="${!q && SX.f === k}">${n}<span>${P.cs.filter(c => f(c, td)).length}</span></button>`).join('');
  const rows = Math.max(3, Math.floor((el.parentNode.clientHeight - 44) / RH)), L = P.cs.filter(c => q ? (c.w + ' ' + c.r + ' ' + c.m).toLowerCase().includes(q) : SXF[SX.f][1](c, td)).sort((x, y) => { const a = val(x), z = val(y); return (a < z ? -1 : a > z ? 1 : 0) * SX.dir || y.d - x.d; }), pn = Math.max(1, Math.ceil(L.length / rows)), cols = [['d', 'сложность', 'l'], ['w', 'слово', 'l'], ['f', 'забыто'], ['t', 'время'], ['due', 'снова']]; SX.pg = Math.max(0, Math.min(pn - 1, SX.pg));
  el.innerHTML = `<thead><tr>${cols.map(([k, n, c]) => `<th data-s="${k}" class="${c || ''}${SX.k === k ? ' on' : ''}">${n}${SX.k === k ? SX.dir < 0 ? ' ↓' : ' ↑' : ''}</th>`).join('')}</tr></thead><tbody>${L.slice(SX.pg * rows, (SX.pg + 1) * rows).map(c => `<tr data-w="${c.id}" class="${SX.sel === c ? 'on' : ''}"><td class="l"><div class="kf"><b>${txN(c.d, 1)}</b><u><i style="width:${c.d * 10}%;background:${sxLv(c.d)[1]}"></i></u></div></td><td class="l"><b class="w ${sxCls(c.w)}${sxCls(c.w) && c.w.length > 11 ? ' sm' : ''}">${esc(c.w.length > 28 ? c.w.split(',')[0] : c.w)}</b><span class="rr${sxSh(c.m, 28).length > 27 ? ' sm' : ''}" title="${esc(c.m)}">${esc(sxSh(c.m, 28))}</span></td><td>${c.f ? c.f + ' ' + pl(c.f, 'раз', 'раза', 'раз') : '—'}</td><td>${txN(c.t / 6e4, 1)} мин</td><td>${sxNext(c, td)}</td></tr>`).join('')}</tbody>`;
  $('#sxpg').innerHTML = pn > 1 ? `<button data-g="-1" aria-label="Назад"${SX.pg ? '' : ' disabled'}>←</button><span>${SX.pg + 1} из ${pn}</span><button data-g="1" aria-label="Дальше"${SX.pg < pn - 1 ? '' : ' disabled'}>→</button>` : ''; if (!L.length) el.innerHTML = `<tbody><tr style="pointer-events:none"><td style="width:auto;text-align:center;color:var(--mute)">${q ? 'Такого слова среди начатых нет.' : 'Здесь пусто.'}</td></tr></tbody>`; }
/* ---------- «Забываю»: WHAT exactly he forgets. The same retention, but by tone, accent, article, ending, sound, kind of word; and similar words that are forgotten together ---------- */
/* card -> [repetitions, right] inside the chosen period */
const sxQs = P => { if (P.qr === SX.r && P.qm) return P.qm; const a = sxFrom(P) - P.d0, m = new Map(); for (const [i, , ok, c] of P.R.w.ev) { if (i < a) continue; const x = m.get(c) || m.set(c, [0, 0]).get(c); x[0]++; x[1] += ok; } P.qr = SX.r; return P.qm = m; };
/* groups of words: key(w) gives one or several names; the worst words of a group go into its tip */
function sxGrp(P, L, key, min = 12){ const Q = sxQs(P), M = new Map(); for (const w of L) for (const k of [].concat(key(w) ?? [])) { const x = M.get(k) || M.set(k, {k, all: 0, on: 0, q: 0, ok: 0, w: []}).get(k), q = w.c && Q.get(w.c); x.all++; if (w.fl != null) x.on++; if (q) { x.q += q[0]; x.ok += q[1]; if (q[0] > q[1]) x.w.push([q[0] - q[1], w]); } } for (const x of M.values()) { x.p = x.q >= min ? x.ok / x.q * 100 : null; x.w = x.w.sort((a, b) => b[0] - a[0] || b[1].c.f - a[1].c.f).map(y => y[1]); } return M; }
const sxGT = x => `<b>${x.t || x.n || x.k}</b><p>удержание<b>${x.p == null ? '—' : txN(x.p) + '%'}</b></p><p>повторений<b>${txN(x.q)}</b></p><p>знаю слов<b>${txN(x.on)} из ${txN(x.all)}</b></p>${x.w?.length ? `<p style="color:var(--ink);max-width:280px;white-space:normal"${sxZ()}>${x.w.slice(0, 5).map(w => esc(w.h)).join(', ')}</p>` : ''}`;
const sxAvg = P => { let n = 0, k = 0; for (const [a, b] of sxQs(P).values()) { n += a; k += b; } return n >= 20 ? k / n * 100 : null; }, sxNo = {all: 0, on: 0, q: 0, ok: 0, w: [], p: null};
const sxPick2 = (M, K) => K.map(([k, n, t]) => ({...(M.get(k) || sxNo), k: n, t: t || n}));
/* similar words forgotten on the same day: they are easily taken one for the other */
const sxLev = (a, b, m) => { if (Math.abs(a.length - b.length) > m) return m + 1; let p = Array.from({length: b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); lo = Math.min(lo, q[j]); } if (lo > m) return m + 1; p = q; } return p[b.length]; };
function sxTwins(P, max){ const l = P.G.lang; if (P.tw) return P.tw.slice(0, max); const nk = s => s.replace(/[（(][^)）]*[)）]|[〜～~\s]/g, '').replace(/(する|な)$/, ''), flat = s => s.normalize('NFD').replace(/[\u0300-\u036f\s'’-]/g, '').toLowerCase(), pre = s => s.replace(/^sich /, '').replace(/^(ver|be|er|ent|zer|an|auf|aus|ein|ab|zu|vor|mit|nach|um|über|unter|hin|her|los|weg|bei|dar)(?=.{4})/, '');
  const L = P.G.W.filter(w => w.c && w.c.f && !(l === 'de' && / /.test(w.h.replace(/^sich /, '')))).map(w => ({w, f: w.c.f, d: new Set(w.c.L.filter(e => e[1] === 1).map(e => dayNo(e[0]))), z: l === 'de' ? [] : sxHan(nk(w.h)), r: l === 'ja' ? nk(w.r || w.h) : l === 'zh' ? flat(w.r) : w.h.toLowerCase()})), o = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.w.h === b.w.h) continue; let c = 0; for (const d of a.d) if (b.d.has(d)) c++; if (!c) continue; const n = Math.min(a.r.length, b.r.length), s = a.z.some(x => b.z.includes(x)) ? 'z' : l === 'zh' ? a.r === b.r ? 'r' : '' : l === 'ja' ? n >= 3 && sxLev(a.r, b.r, 1) <= 1 ? 'r' : '' : n >= 5 && (sxLev(a.r, b.r, n > 6 ? 2 : 1) <= (n > 6 ? 2 : 1) || pre(a.r) === pre(b.r)) ? 'r' : ''; if (s) o.push({a: a.w, b: b.w, c, v: c * 3 + Math.min(a.f, b.f)}); }
  o.sort((x, y) => y.v - x.v); const used = new Set(); P.tw = o.filter(x => !used.has(x.a) && !used.has(x.b) && used.add(x.a) && used.add(x.b)); return P.tw.slice(0, max); }
const sxTwC = (P, area, n, cols) => { const T = sxTwins(P, n); if (cols > 3 && T.length < 7) cols = 3; const z = S.lang === 'de' ? '' : ' zh', fz = Math.max(z ? 15 : 12, Math.min(z ? 23 : 17, Math.floor((z ? 106 : 210) / Math.max(1, ...T.flatMap(x => [x.a.h.length, x.b.h.length]))))), one = w => `<span title="${esc([w.r, w.m].filter(Boolean).join(', '))}"><b class="say${z}" style="font-size:${fz}px">${esc(w.h)}</b><em${sxSh(w.m, z ? 18 : 26).length > (z ? 17 : 25) ? ' class="sm"' : ''}>${esc(sxSh(w.m, z ? 18 : 26))}</em></span>`; return sxC(area, 'Похожие, забываю вместе', T.length ? `<div class="xtw" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${T.map(x => `<div>${one(x.a)}${one(x.b)}<u title="столько дней забыты оба">${x.c} ${pl(x.c, 'раз', 'раза', 'раз')}</u></div>`).join('')}</div>` : '<p class="s" style="margin:auto">Таких пар пока нет.</p>', {r: 'сколько раз в один день'}); };
const sxAvT = v => v == null ? '' : `среднее <b>${txN(v)}%</b>`;
/* the ends of nouns that give the article away */
const SXGC = {der: 'var(--k-new)', die: 'var(--k-back)', das: 'var(--k-gram)'};
const SXGO = /(帰|入|走|知|切|要|減|滑|蹴|限|散|握|参|照|焦|しゃべ|すべ)る$/, sxVb = w => { if (w.k !== 'Глаголы') return null; const h = w.h.replace(/[（(][^)）]*[)）]/g, ''), r = (w.r || w.h).replace(/[（(][^)）]*[)）]/g, ''); return /(する|くる|来る)$/.test(h) ? 's' : !/[うくぐすつぬぶむる]$/.test(r) ? null : /[いきぎしじちにひびみりえけげせぜてでねへべめれ]る$/.test(r) && !SXGO.test(h) ? 'r' : 'u'; };
const sxSnd = w => { const r = (w.r || w.h).replace(/[（(][^)）]*[)）]/g, ''), o = []; if (/[っッ]/.test(r)) o.push('q'); if (/ー|[おこそとのほもよろごぞどぼぽょゅうくすつぬふむゆるぐずぶぷ]う|[えけせてねへめれげぜでべぺ]い|[ああかさたなはまやらわ]あ/.test(r)) o.push('l'); if (/[ゃゅょャュョ]/.test(r)) o.push('y'); if (/[んン]/.test(r)) o.push('n'); if (/[がぎぐげござじずぜぞだでどばびぶべぼガギグゲゴザジズゼゾダデドバビブベボ]/.test(r)) o.push('g'); return o.length ? o : ['0']; };
const sxIni = w => { const o = new Set(); for (const y of String(w.r || '').normalize('NFD').replace(/[\u0300-\u0307\u0309-\u036f]/g, '').toLowerCase().split(/[\s'’-]+/)) { const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(y)?.[1]; if (!m && !/^[aoe]/.test(y)) continue; o.add(!m || /[yw]/.test(m) ? '0' : /^[bpmf]$/.test(m) ? 'b' : /^[dtnl]$/.test(m) ? 'd' : /^[gkh]$/.test(m) ? 'g' : /^[jqx]$/.test(m) ? 'j' : /^(zh|ch|sh|r)$/.test(m) ? 'r' : 'z'); if (/ng$/.test(y)) o.add('ng'); else if (/n$/.test(y)) o.add('n'); } return [...o]; };
const SXPF = ['ver', 'be', 'er', 'ent', 'an', 'auf', 'aus', 'ein', 'ab', 'zu', 'vor', 'mit'], sxPf = w => w.k !== 'Глаголы' ? null : SXPF.find(p => w.h.startsWith(p) && w.h.length > p.length + 3) || '0';
function sxWeak(P){
  const G = P.G, l = G.lang, avg = sxAvg(P), kn = [...sxGrp(P, G.W, w => w.k).values()].sort((a, b) => b.all - a.all).slice(0, 7); kn.sort((a, b) => (b.p ?? -1) - (a.p ?? -1)); SX.kn = {avg, L: kn}; const kinds = a => sxC(a, 'Виды слов', sxCh('kinds', 'margin-top:10px'), {r: sxAvT(avg)});
  if (!P.cs.length) return `<div class="sxb" style="grid-template-rows:1fr">${sxC('1/1/2/25', '', sxEm(P))}</div>`;
  if (l === 'zh') { const T = sxGrp(P, G.W, w => [...new Set(sxTone(w.r).filter(t => t < 5))]), M = sxGrp(P, G.W, w => { const t = sxTone(w.r); return t.length === 2 && t[0] < 5 ? t.join('') : null; }, 6); SX.tn = [1, 2, 3, 4].map(k => ({...(T.get(k) || sxNo), n: `${k}-й тон`})); SX.tp = []; for (let a = 1; a < 5; a++) for (let b = 1; b < 6; b++) SX.tp.push({...(M.get(`${a}${b}`) || sxNo), a, b, t: `${a}-й тон, потом ${b < 5 ? b + '-й' : 'лёгкий'}`});
    const I = sxGrp(P, G.W, sxIni); SX.lo = {avg, L: sxPick2(I, [['b', 'b p m f'], ['d', 'd t n l'], ['g', 'g k h'], ['j', 'j q x'], ['r', 'zh ch sh r'], ['z', 'z c s'], ['0', 'y w, гласная'], ['n', 'в конце -n'], ['ng', 'в конце -ng']])};
    const R = [...sxGrp(P, G.W.filter(w => w.c), w => [...new Set(sxHan(w.h).map(c => CH?.[c]?.rad).filter(Boolean))], 15).values()].filter(x => x.p != null && SXRU[x.k] && new Set(x.w.flatMap(w => sxHan(w.h)).filter(c => CH[c]?.rad === x.k)).size > 2).sort((a, b) => a.p - b.p).slice(0, 6);
    return `<div class="sxb" style="grid-template-rows:minmax(0,1.02fr) minmax(0,1.06fr) minmax(0,.8fr)">
    ${sxC('1/1/2/14', 'Тоны', sxCh('tones', 'margin-top:8px'), {r: 'удержание слов с этим тоном'})}
    ${sxC('1/14/3/25', 'Пары тонов', sxCh('pairs', 'margin-top:12px'), {r: 'первый тон слева, второй сверху'})}
    ${kinds('2/1/3/8')}
    ${sxC('2/8/3/14', 'Звуки', sxCh('loll', 'margin-top:8px'), {r: sxAvT(avg)})}
    ${sxTwC(P, '3/1/4/14', 6, 2)}
    ${sxC('3/14/4/25', 'Ключи, которые забываю', `<div class="xfm">${R.map(f => { const cs = [...new Set(f.w.flatMap(w => sxHan(w.h)).filter(c => CH?.[c]?.rad === f.k))].slice(0, 6); return `<div><b class="zh">${f.k}</b><p>${SXRU[f.k] || ''}<em>${txN(f.p)}%</em></p><span class="zh">${cs.join('')}</span></div>`; }).join('') || '<p class="s">Пока мало повторений.</p>'}</div>`, {r: 'удержание'})}</div>`; }
  if (l === 'ja') { const A = sxGrp(P, G.W, w => JP?.[w.h] ?? null); SX.tn = [['ровное', 'ударение ровное, без падения'], ['падает сразу', 'падает после первого слога'], ['падает внутри', 'падает в середине слова'], ['падает в конце', 'падает после последнего слога']].map(([n, t], i) => ({...(A.get(i) || sxNo), n, t}));
    const V = sxGrp(P, G.W, sxVb), N = sxGrp(P, G.W, w => { const n = (w.h.match(/[\u3400-\u9fff々]/g) || []).length; return /^[\u30a0-\u30ffー・]+$/.test(w.h) ? null : Math.min(3, n); }), Z = sxGrp(P, G.W, sxSnd); SX.gc = sxPick2(V, [['r', 'ru', 'ru-глаголы'], ['u', 'u', 'u-глаголы'], ['s', 'する くる', 'する и くる']]).map((x, i) => ({...x, s: ['食べる', '書く', '勉強する'][i]})); SX.cv = {c: 'var(--ink)', L: [0, 1, 2, 3].map(k => { const x = N.get(k) || sxNo; return {l: k === 3 ? '3 и больше' : k ? k + ' кандзи' : 'без кандзи', t: k === 3 ? 'три кандзи и больше' : k ? `${k} кандзи в слове` : 'слова без кандзи', n: x.q, p: x.p}; })};
    SX.lo = {avg, L: sxPick2(Z, [['q', 'двойная っ'], ['l', 'долгий гласный'], ['y', 'ゃ ゅ ょ'], ['n', 'звук ん'], ['g', 'звонкие が だ'], ['0', 'простые']])};
    return `<div class="sxb" style="grid-template-rows:minmax(0,1.06fr) minmax(0,1.02fr) minmax(0,.86fr)">
    ${sxC('1/1/2/14', 'Ударение', sxCh('tones', 'margin-top:8px'), {r: '<i title="Kanjium, CC BY-SA 4.0">удержание слов с такой мелодией</i>'})}
    ${kinds('1/14/2/25')}
    ${sxC('2/1/3/8', 'Глаголы', sxCh('gcol', 'margin-top:12px'), {r: 'удержание'})}
    ${sxC('2/8/3/16', 'Сколько кандзи в слове', sxCh('forget', 'margin-top:8px'), {r: 'удержание'})}
    ${sxC('2/16/3/25', 'Звуки в слове', sxCh('loll', 'margin-top:8px'), {r: sxAvT(avg)})}
    ${sxTwC(P, '3/1/4/25', 8, 4)}</div>`; }
  const N = G.W.filter(w => w.a), GG = sxGrp(P, N, w => w.a); SX.ge = ['der', 'die', 'das'].map(a => ({...(GG.get(a) || sxNo), k: a, c: SXGC[a]})); const F = sxGrp(P, G.W, sxPf); SX.lo = {avg, L: [...SXPF.map(p => ({...(F.get(p) || sxNo), k: p + '-'})).filter(x => x.p != null).sort((a, b) => b.q - a.q).slice(0, 7), {...(F.get('0') || sxNo), k: 'без приставки'}].sort((a, b) => a.p - b.p)};
  const EN = ['ung', 'heit', 'keit', 'schaft', 'ion', 'tät', 'chen', 'ment', 'um', 'ik', 'er', 'e'].map(s => { const L = N.filter(w => w.h.toLowerCase().endsWith(s) && w.h.length > s.length + 1), c = {der: 0, die: 0, das: 0}; L.forEach(w => c[w.a]++); const t = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return {s, n: L.length, c, t: t[0], p: L.length ? t[1] / L.length * 100 : 0}; }).filter(x => x.n >= 5).sort((a, b) => b.p - a.p || b.n - a.n).slice(0, 10), Q = sxQs(P), wk = N.filter(w => (w.c && Q.get(w.c)?.[0] || 0) >= 3).map(w => ({w, r: Q.get(w.c)[1] / Q.get(w.c)[0] * 100})).filter(x => x.r < 100).sort((a, b) => a.r - b.r || b.w.c.f - a.w.c.f).slice(0, 6);
  return `<div class="sxb" style="grid-template-rows:minmax(0,1.06fr) minmax(0,1fr) minmax(0,.84fr)">
    ${sxC('1/1/2/10', 'Артикли', sxCh('genus', 'margin-top:12px'), {r: 'удержание слов'})}
    ${sxC('1/10/3/17', 'Окончание подсказывает артикль', `<div class="xen">${EN.map(x => `<div><b>-${x.s}</b><u>${['der', 'die', 'das'].map(a => x.c[a] ? `<i class="xgr" style="width:${f1(x.c[a] / x.n * 100)}%;background:${SXGC[a]}"></i>` : '').join('')}</u><em>${x.t}</em><span>${txN(x.p)}%</span></div>`).join('')}</div>`)}
    ${kinds('1/17/2/25')}
    ${sxC('2/1/3/10', 'Существительные, которые забываю', `<div class="xnn">${wk.map(({w, r}) => `<p><b class="say"><i style="color:${SXGC[w.a]}">${w.a}</i> ${esc(w.h)}</b><span${sxSh(w.m, 27).length > 25 ? ' class="sm"' : ''} title="${esc(w.m)}">${esc(sxSh(w.m, 27))}</span><em>${txN(r)}%</em></p>`).join('') || '<p class="s">Пока мало повторений.</p>'}</div>`)}
    ${sxC('2/17/3/25', 'Приставки глаголов', sxCh('loll', 'margin-top:8px'), {r: sxAvT(avg)})}
    ${sxTwC(P, '3/1/4/25', 8, 4)}</div>`;
}
const sxNext = (c, t) => c.due <= t ? '<span style="color:var(--bad)">пора</span>' : c.due === t + 1 ? 'завтра' : `через ${c.due - t} дн.`;
function sxCard(){ const c = SX.sel, el = $('#sxw1'), P = SX.P; if (!el || !c) return; const [ln, lc] = sxLv(c.d), w = c.w, z = sxCls(w), sz = z ? w.length > 6 ? w.length > 10 ? 'zh md' : 'zh lg' : 'zh' : w.length > 22 ? 'sm' : w.length > 12 ? 'md' : '', med = P.md ??= (() => { const a = P.cs.filter(x => x.d < SXH).map(x => x.t).sort((x, y) => x - y); return a[a.length >> 1] || 0; })(), k = med ? c.t / med : 0;
  const part = (n, p, t) => `<div title="${t}">${n}<u><i style="width:${f1(p * 100)}%;background:${p > .66 ? 'var(--bad)' : p > .4 ? 'var(--k-back)' : 'var(--mute)'}"></i></u></div>`, fx = (v, n) => `<div><b>${v}</b>${n}</div>`;
  el.innerHTML = `<div class="wd say ${sz}" title="Послушать">${esc(w)}</div>${c.r ? `<p class="rd">${esc(c.r)}</p>` : ''}<p class="mn">${esc(c.m)}</p>
    <div class="co"><b style="color:${c.d >= SXH ? lc : 'var(--ink)'}">${txN(c.d, 1)}</b><span><em style="color:${c.d >= SXH ? lc : 'var(--ink)'}">${ln}</em><br>сложность из 10</span></div>
    <div class="sxpt">${part('часто забываю', c.p[0], 'как часто забывал в последнее время, до 3,5 балла')}${part('много раз выпадало', c.p[1], 'сколько раз забыто всего, до 3 баллов')}${part('долго учил', c.p[2], 'сколько минут забрало, до 2 баллов')}${part('держится мало', c.p[3], 'на сколько дней хватает сейчас, до 1,5 балла')}</div>
    <div class="ch" data-c="word"></div>
    <div class="fx">${fx(sxU(sxFor(c.iv)), c.iv ? 'держится' : 'ещё не выучено')}${fx(c.f ? `${c.f}<small>${pl(c.f, 'раз', 'раза', 'раз')}</small>` : '0', 'забыто')}${fx(c.rv ? sxPc(c.ok / c.rv * 100) : '—', 'вспоминаю')}${fx(txN(c.n), pl(c.n, 'показ', 'показа', 'показов'))}${fx(`${txN(c.t / 6e4, 1)}<small>мин</small>`, k >= 1.5 ? `как ${txN(k)} ${pl(Math.round(k), 'обычное', 'обычных', 'обычных')}` : 'времени')}${fx(sxNext(c, P.C.td), 'снова')}</div>`; const wd = $('.wd', el); if (!z) { wd.style.overflowWrap = 'normal'; for (let f = parseFloat(getComputedStyle(wd).fontSize); f > 15 && (wd.scrollWidth > wd.clientWidth + 1 || wd.offsetHeight > f * 2.4); f -= 1) wd.style.fontSize = f - 1 + 'px'; } sxPaint('word'); sxDot(); }
function sxPick(c){ if (!c) return; SX.sel = c; sxCard(); $$('.ls tr.on').forEach(x => x.classList.remove('on')); $(`.ls tr[data-w="${c.id}"]`)?.classList.add('on'); }

let JP = null;   // pitch pattern of every Japanese word (tools/ja_pitch_list.py)
const sxHash = () => /^#(stats|hard)$/.test(location.hash), sxKey = () => location.hash.slice(1) + '-' + S.lang, SXNUL = {};
/* the history of the answers, or (never read yet) an empty one: words, topics and hours are known without it */
const sxData = () => { const C = txCalc(S.lang); return C && Object.keys(C.D.rl).length ? C : SXNUL[S.lang] ??= {D: {rl: {}, lang: S.lang}, td: dayNo(), d0: dayNo(), N: 1, K: [[0, 0]], ev: []}; };
const sxNeed = () => Promise.all(S.lang === 'ja' ? [loadJa(), loadJg(), JP ? 0 : fetch('/l/data/ja_pitch.json').then(r => r.json()).then(x => { JP = x.a; }).catch(() => {})] : S.lang === 'de' ? [loadDe(), loadDg()] : [loadChars()]).catch(() => {});
const SXPG = {all: sxAll, w: sxWords, k: sxKan, g: sxGram, t: sxTime, z: sxWeak, h: sxHard};
/* week, month, 90 days, all the time: a line with points; SX.tp = the point he comes from */
const sxTl = L => { const i = Math.max(0, L.findIndex(o => o[0] === SX.r)), p = SX.tp ?? i; SX.tp = null; return `<div class="sxtl" role="group" aria-label="За какое время" style="--n:${L.length - 1};--i:${i};--p:${Math.min(p, L.length - 1)}"><i></i><u></u>${L.map((o, k) => `<button data-r="${o[0]}" aria-pressed="${k === i}"${k < i ? ' class="bf"' : ''}>${o[1]}</button>`).join('')}<b></b></div>`; };
/* fill the page with the newest numbers; anim = the charts grow once */
function sxFill(anim){ const el = $('.sx'), C = sxData(); if (!el || !C) return; if (location.hash === '#hard') SX.t = 'h'; else if (SX.t === 'h' || !SXP().some(x => x[0] === SX.t)) SX.t = 'all'; const P = SX.P = sxPrep(C); SX.C = C; SX.key = sxKey(); sxLang(P); sxRev(P); if (P.cs.length) sxHn(S.lang, P.hard.length); if (SX.iso && !P.days.some(d => d.c[SX.iso])) SX.iso = null; if (SX.r0 == null) { const n = k => P.days.slice(-k).reduce((a, x) => a + x.y[0] + x.m[0], 0); SX.r = [30, 90].find(k => k < P.N && n(k) >= (SX.t === 'z' ? 600 : 60)) || 0; } else if (SX.r >= P.N) SX.r = 0;
  const opt = [[7, 'неделя'], [30, 'месяц'], [90, '90 дней'], [0, 'всё время']].filter(o => !o[0] || o[0] < P.N), seg = /^(all|w|k|t|z)$/.test(SX.t) && !(SX.t === 'k' && S.lang === 'zh') && opt.length > 1 ? sxTl(opt) : '';
  clearTimeout(SX.go); el.classList.toggle('go', !!anim && !QUIET); if (anim) SX.go = setTimeout(() => el.classList.remove('go'), 1700); el.innerHTML = sxHead(seg) + SXPG[SX.t](P) + '<div class="sxq"></div>';
  if (SX.t === 'h') { sxTable(); sxCard(); const i = $('#sxsr'); i.oninput = () => { SX.q = i.value; SX.pg = 0; sxTable(); }; i.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); if (SX.q) { SX.q = i.value = ''; sxTable(); } else i.blur(); } }; } sxPaint(); if (anim) el.scrollTop = 0; }
const sxGo = k => { if (!SXP().some(x => x[0] === k) || k === SX.t) return; SX.t = k; try { sessionStorage.setItem('lcm-stt', k === 'h' ? 'all' : k); } catch (e) {} history.replaceState(history.state, '', k === 'h' ? '#hard' : '#stats'); sxFill(true); glide(); mvCome($$('.sx .card').filter(e => !e.parentElement.closest('.card')), {dy: 16, wait: 0, span: 150, dur: 520})(); $(`.sxhd [data-t="${k}"]`)?.focus({preventScroll: true}); };
document.addEventListener('click', e => { const a = e.target.closest?.('a[data-st]'); if (a) SX.t = a.dataset.st; }, true);
function stDraw(){ if (!sxHash()) return; const C = sxData(), key = sxKey();
  if ($('.sx.ok') && SX.key === key) { if (SX.C !== C && (TX.fresh || SX.C.td !== C.td || !Object.keys(SX.C.D.rl).length)) sxFill(); return; }
  if (SX.wait === key) return; SX.wait = key; if (!SX.key?.endsWith('-' + S.lang)) { SX.sel = null; SX.iso = null; } SX.q = ''; SX.pg = 0;
  show(`<div class="sx ok" data-p="${key}"></div>`, 'sxm', () => { SX.wait = null; sxBind(); sxFill(true); }); }
async function stAnki(){ const l = S.lang, had = TX.data[l]; TX.stale = false;
  if (!TX.data[l]) { const c = await txDB.get('tx:' + l).catch(() => null); if (c?.v === 1) TX.data[l] ??= c; } await sxNeed(); if (S.lang !== l || !sxHash()) return;
  stDraw(); if (!had || Date.now() - TX.live > 2e4) txLoad(); clearInterval(TX.timer);
  TX.timer = setInterval(() => { if (!sxHash()) { clearInterval(TX.timer); TX.timer = null; return; } if (document.visibilityState === 'visible' && !TX.busy) txLoad('auto'); }, 30000); }
function sxBind(){ const el = $('.sx'); if (!el) return; bindSay(el);
  keys(e => { if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input,textarea') || !/^Arrow(Left|Right)$/.test(e.key)) return; const L = SXP().map(x => x[0]), i = L.indexOf(SX.t) + (e.key === 'ArrowRight' ? 1 : -1); if (L[i]) { e.preventDefault(); sxGo(L[i]); } });
  el.addEventListener('click', e => { const q = s => e.target.closest(s), P = SX.P; let b;
    if (b = q('[data-a]')) { if (!TX.busy) txLoad('live'); return; }
    if (b = q('.sxhd [data-t]')) return sxGo(b.dataset.t);
    if (b = q('.sxhd [data-r]')) { const r = +b.dataset.r; if (r === SX.r) return; SX.tp = $$('.sxtl button', el).findIndex(x => +x.dataset.r === SX.r); SX.r = r; SX.r0 = 1; sxFill(true); return $(`.sxtl [data-r="${r}"]`, el)?.focus({preventScroll: true}); }
    if (b = q('[data-k]')) { SX.iso = SX.iso === b.dataset.k ? null : b.dataset.k; const c = $('.sxct', el); c.classList.toggle('iso', !!SX.iso); c.innerHTML = sxCats(P); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(SX.go); SX.go = setTimeout(() => el.classList.remove('go'), 1200); return sxPaint('time'); }
    if (b = q('[data-f]')) { SX.f = b.dataset.f; SX.q = ''; $('#sxsr').value = ''; SX.pg = 0; return sxTable(); }
    if (b = q('[data-g]')) { SX.pg += +b.dataset.g; return sxTable(); }
    if (b = q('[data-s]')) { const k = b.dataset.s; SX.pg = 0; if (SX.k === k) SX.dir = -SX.dir; else { SX.k = k; SX.dir = /^(w|due)$/.test(k) ? 1 : -1; } return sxTable(); }
    if (b = q('tr[data-w]')) return sxPick(P.by.get(b.dataset.w)); });
  const tip = () => $('.sxq', el), hide = () => { tip()?.classList.remove('on'); $$('.cr', el).forEach(c => c.style.display = 'none'); $$('.on[d]', el).forEach(c => c.removeAttribute('d')); };
  el.addEventListener('pointermove', e => { const h = e.target.closest?.('.ht,.hx'), ch = h && h.closest('.ch'), t = tip(); if (!ch || !t || !(ch.tip || ch.at)) return hide(); $$('.cr', el).forEach(c => { if (!ch.contains(c)) c.style.display = 'none'; }); const r = ch.getBoundingClientRect(); t.innerHTML = h.classList.contains('hx') ? ch.at(e.clientX - r.left) : ch.tip(+h.dataset.i); t.classList.add('on'); const w = t.offsetWidth, hh = t.offsetHeight; t.style.transform = `translate(${Math.max(8, e.clientX + 18 + w > innerWidth - 24 ? e.clientX - w - 16 : e.clientX + 18)}px,${e.clientY - hh - 14 < 8 ? e.clientY + 20 : e.clientY - hh - 14}px)`; });
  el.addEventListener('pointerleave', hide); el.addEventListener('scroll', hide, {passive: true});
  let t, w = 0; new ResizeObserver(() => { const n = el.clientWidth + 'x' + el.clientHeight; if (!w) return void (w = n); if (n === w) return; w = n; clearTimeout(t); t = setTimeout(() => { sxPaint(); if (SX.t === 'h') sxTable(); }, 80); }).observe(el); }
const sxEsc = () => { if (!$('.sx.ok')) return false; if (SX.t === 'h' && SX.q) { SX.q = ''; $('#sxsr').value = ''; sxTable(); return true; } if (SX.t === 't' && SX.iso) { $(`.sxct [data-k="${SX.iso}"]`)?.click(); return true; } return false; };   // Esc first clears the search or the chosen kind of study, then leaves the page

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
  S.lang = LANGS[k] ? k : 'zh'; document.documentElement.dataset.l = S.lang;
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
  window.LB?.stop?.(); clearTimeout(shotT); primeMap(k); switching = true; setLang(k); persist(); brandTo(LANGS[k], here ? 0 : dir); keys(null);
  if (push && !STANDALONE) try { history.pushState(null, '', (SITE ? LBASE + LANGS[k] + '/' : location.pathname + location.search) + (SITE ? '' : '#home')); } catch (e) {}
  else if (push && location.hash && location.hash !== '#home') try { history.replaceState(null, '', location.pathname + location.search + '#home'); } catch (e) {}
  const stay = soft && here && /^#?(home)?$/.test(location.hash), need = k === 'ja' ? Promise.all([loadJa(), loadJg()]) : k === 'de' ? Promise.all([loadDe(), loadDg()]) : Promise.resolve();
  Promise.all([need.catch(() => {}), coverFrom(k), stay ? lqLib().catch(() => {}) : 0, stay ? mapSoon(k) : 0]).then(([, cover]) => { if (me !== swN) return;
    const draw = () => { if (me !== swN) return false; switching = false; swUntil = 0; const up = stay && mapHere(k); if (up) COVER = coverJw = null; else cover(); if (stay) QUIET = true; try { route(stay); } finally { QUIET = false; } if (up && $('#wslot')) LangWorld.here($('#wslot'), wordStats(k).known, k, () => !!COVER || holdWorld); else if (stay) { const c = COVER, go = () => { if (me !== swN || COVER !== c || !holdWorld) return; if (!mapHere(k)) return setTimeout(go, 16); const s = $('#wslot'), v = s && LangWorld.here(s, wordStats(k).known, k, () => !!COVER || holdWorld); if (v) uncover(v, 1); }; go(); } first = false; swUntil = Date.now() + 1400; };   // draw first, then hold off background redraws
    if (!stay) { holdWorld = false; return draw(); }
    holdWorld = true; window.LB.turn(dir, draw, () => { if (me === swN) { holdWorld = false; world(k); } });
  });
}
$$('.lang[data-lang]').forEach(a => { const k = a.dataset.lang; a.href = SITE && !STANDALONE ? LBASE + LANGS[k] + '/' : '#home';
  a.addEventListener('pointerenter', () => primeMap(k)); a.addEventListener('focus', () => primeMap(k));
  a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); $('.bw').blur?.(); document.activeElement?.blur(); switchLang(k, true); }); });
if (SITE) addEventListener('popstate', () => { const k = LK.find(x => location.pathname.startsWith(LBASE + LANGS[x])); if (k && k !== S.lang) switchLang(k, false); });
setLang((STANDALONE ? S.lang : SITE) || S.lang || 'zh'); brandTo(LANGS[S.lang]);
if (/^#?(home)?$/.test(location.hash) && innerWidth > 860) worldJs().then(() => { const k = S.lang, c = COVER; LangWorld.prime(k); if (!c || !$('#wslot') || document.prerendering || FROM) return; const go = () => { if (COVER !== c || S.lang !== k || !$('#wslot') || window.LangWorld.view) return; if (!LangWorld.ready(k)) return setTimeout(go, 16); let n = null; try { n = localStorage.getItem(k === 'ja' ? 'lcm-world' : 'lcm-world-' + k); } catch (e) {} const v = n !== null && LangWorld.here($('#wslot'), +n || 0, k, () => !!COVER); if (v) uncover(v); }; go(); }).catch(() => {});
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


/* Word List: ↑ ↓ go from word to word (also from the search), Space and Enter play the word again */
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || busy || !location.hash.startsWith('#words') || !wlOn() || !pop.classList.contains('hide')) return; const inp = e.target.closest?.('input,textarea,select'); if (inp && inp.id !== 'fq') return;
  if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); wlStep(e.key === 'ArrowDown' ? 1 : -1); } else if ((e.key === 'Enter' || e.key === ' ' && !inp) && !e.target.closest?.('a,button')) { e.preventDefault(); wlPlay(); } });
addEventListener('keydown', e => { if (busy || location.hash === '#write' || e.target.closest?.('input,textarea,select')) return; const k = {Numpad7: 'zh', Numpad8: 'de', Numpad9: 'ja'}[e.code]; if (k) { e.preventDefault(); switchLang(k, true); } });   // numpad 7 8 9 = languages (kept on the computer: the user wants it)

/* ---------- settings ---------- */
const pop = $('#pop');
$('#gear').onclick = e => { e.stopPropagation(); if (pop.classList.contains('hide')) { const b = $('#gear').getBoundingClientRect(), n = $('#gear').closest('.hnav')?.getBoundingClientRect() || b, right = Math.max(16, innerWidth - n.right), top = n.bottom + 8; if (b.width && innerWidth > 860) { pop.style.right = right + 'px'; pop.style.top = top + 'px'; pop.style.maxHeight = innerHeight - top - 16 + 'px'; } else pop.removeAttribute('style'); } pop.classList.toggle('hide'); akUI(); };   // opens right under the panel it belongs to
$$('#th button').forEach(b => b.onclick = () => themeTo(b.dataset.v, b));
$$('#gi button').forEach(b => { b.setAttribute('aria-pressed', (b.dataset.v === '1') === (S.settings.girl !== false)); b.onclick = () => setGirl(b.dataset.v === '1'); });
document.addEventListener('click', e => { if (!pop.contains(e.target) && e.target.id !== 'gear') pop.classList.add('hide'); });
document.addEventListener('keydown', e => {
  const h = location.hash.slice(1), inp = e.target.closest?.('input,textarea,select');
  if (e.key === 'Escape') {
    const open = !pop.classList.contains('hide'); pop.classList.add('hide'); if (open || e.defaultPrevented) return;
    if (inp?.id === 'fq') { if (inp.value) { inp.value = ''; inp.oninput({target: inp}); } else inp.blur(); return; }
    if (inp) return; if (/^(stats|hard)$/.test(h) && sxEsc()) return; if (/^(words|lessons|stats|hard)/.test(h)) location.hash = 'home'; else if (/^(jsheet|jmap|pinyin)/.test(h)) location.hash = 'lessons'; return; }
  if (h.startsWith('words') && !inp && !e.ctrlKey && !e.metaKey && !e.altKey && !e.code.startsWith('Numpad') && (e.key === '/' || e.key.length === 1 && /\p{L}/u.test(e.key))) { const q = $('#fq'); if (!q) return; if (e.key === '/') e.preventDefault(); q.focus({preventScroll: true}); q.select(); }
});

/* ---------- прописи: free writing on Chinese practice paper (田字格) over the whole screen ----------
   No checking: you write anywhere, as much as you like. Every cell of the grid you write in counts once for the character
   (S.wr[char], synced). The hint (a faint character in each cell + the stroke order on the left) goes on and off with H. */
const wSK = () => S.lang === 'ja' ? 'wselJ' : 'wsel', wSel = () => S[wSK()]?.list || [], wKey = x => S.lang === 'ja' ? x.w.h : x.k;   // Chinese and Japanese are kept apart
const wCan = x => S.lang === 'zh' || S.lang === 'ja' && /[\u3400-\u9fff]/.test(jaPlain(x.w.h));
const wChars = () => { const o = []; for (const w of wSel()) for (const c of S.lang === 'ja' ? jaPlain(w) : w) if (/[\u3400-\u9fff]/.test(c) && !o.includes(c)) o.push(c); return o; };
function wPick(h, on){ const L = wSel().filter(x => x !== h); if (on) L.push(h); S[wSK()] = {list: L, at: Date.now()}; persist(); }
const writeBtn = () => { const n = wChars().length; return `<a class="hardb wrb" href="${n ? '#write' : '#words'}"><i class="off"></i>учить иероглифы${n ? `<b>${n}</b>` : ''}</a>`; };
/* the strokes of the Japanese kanji in the Japanese order (data/ja_chars.json, from the same source as the Anki cards) */
let JCH = null, jchP; const loadJch = () => jchP ??= fetch('/l/data/ja_chars.json').then(r => r.json()).then(x => JCH = x).catch(() => { jchP = null; });
/* the family of a sign: the part that tells the sound and the other signs with it, the earliest learned first */
const sndRow = c => { const p = PH[c]; if (!p) return ''; const L = Object.keys(PH).filter(x => x !== c && x !== p[0] && PH[x][0] === p[0] && CH[x]).sort((a, b) => (CH[a].d || 999) - (CH[b].d || 999)).slice(0, 3); return `<div class="wrp-f" title="Эта часть подсказывает звук. Рядом другие иероглифы с ней"><span class="on"><i class="zh">${p[0]}</i>${esc(p[1])}</span>${L.map(x => `<span><i class="zh">${x}</i>${esc(CH[x].py[0])}</span>`).join('')}</div>`; };
const WR = {c: null, ink: {}, cur: null, model: null};
let routeCur = '', routeLast = 'home';
function writePage(){
  const lang = S.lang, ja = lang === 'ja', back = () => { location.hash = routeLast && routeLast !== 'write' ? routeLast : 'home'; };
  if (lang === 'de') { location.hash = 'home'; return; }
  if (ja ? !JCH || !JA : !CH) { Promise.all(ja ? [loadJch(), loadJa()] : [loadChars()]).then(() => (ja ? JCH && JA : CH) && location.hash === '#write' && S.lang === lang && writePage()); return; }
  const chars = wChars(), D = ja ? JCH : CH, arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>';
  if (!chars.length) {
    show(`<div class="wrp"><div class="card wrp-0"><h2>Прописи пустые</h2><p>Отметь слова галочкой в Word List, и их ${ja ? 'кандзи' : 'иероглифы'} появятся здесь.</p><div><a class="btn main" href="#words">Открыть Word List</a><button class="btn" id="wke">Назад</button></div></div></div>`, '', () => { $('#wke').onclick = back; keys(e => { if (e.key === 'Escape') back(); }); });
    return;
  }
  if (!chars.includes(WR.c)) WR.c = chars[0];
  const st = S.settings, COLS = 10, hint = () => st.wrHint !== false;   // always 10 cells in a row; as many rows as the height holds
  show(`<div class="wrp">
    <aside class="card wrp-l"><header><button id="wke" title="Выйти (Esc)">${arrow}</button><h2>Прописи</h2></header>
      <div class="wrp-m" id="wpm"><svg viewBox="0 0 1024 1024">${WQL}</svg><div class="hw" id="wph"></div></div>
      <div class="wrp-i" id="wpi"></div>
      <div class="wrp-h"><span>${chars.length} ${ja ? 'кандзи' : pl(chars.length, 'иероглиф', 'иероглифа', 'иероглифов')}</span><button id="wkx" title="Снять все галочки в Word List">убрать все</button></div>
      <div class="wrp-s" id="wps"></div>
      <footer><button id="wkh" title="Бледный образец в клетках">Подсказка<kbd>H</kbd></button><button id="wku" title="Убрать последнюю черту">Отменить<kbd>Ctrl Z</kbd></button><button id="wkc" title="Стереть весь лист">Стереть<kbd>C</kbd></button></footer></aside>
    <div class="card wpz" id="wpz"><svg id="wpg"></svg><canvas id="wpc"></canvas></div></div>`, '', () => {
    const Z = $('#wpz'), cv = $('#wpc'), ctx = cv.getContext('2d'), G = $('#wpg');
    let geo = {z: 100, ox: 0, oy: 0, w: 0, h: 0}, drawing = null;
    const kc = c => (ja ? 'j' : '') + c, ink = () => WR.ink[kc(WR.c)] ??= [];   // the sheets and the counts of the two languages are kept apart
    const cellsOf = L => new Set(L.map(k => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of k.p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return Math.floor((a + b) / 2) + ',' + Math.floor((c + d) / 2); }));
    const cnt = c => (S.wr || {})[kc(c)] || 0;
    const bump = (c, d) => { if (!d) return; (S.wr ??= {})[kc(c)] = Math.max(0, cnt(c) + d); (S.wrT ??= {})[kc(c)] = Date.now(); persist(); list(); };   // wrT: when each count changed (sync keeps the newer)
    function list(){
      $('#wps').innerHTML = chars.map(c => `<button class="${c === WR.c ? 'on' : ''}" data-c="${c}" title="${cnt(c) ? `написан ${cnt(c)} ${pl(cnt(c), 'раз', 'раза', 'раз')}` : 'ещё не написан'}">${ja ? `<b class="ja">${c}</b>` : zhWz(c, 0, 1)}<em>${cnt(c) || ''}</em></button>`).join('');
      $$('#wps button').forEach(b => b.onclick = () => pick(b.dataset.c));
    }
    function info(){
      const c = WR.c, own = ja ? JA.chars.find(x => jaPlain(x.h) === c) : null, all = ja ? JA.words : WORDS, w = (ja ? wSel() : wSel().filter(x => x !== c)).map(h => all.find(x => x.h === h) || (ja ? JA.chars.find(x => x.h === h) : null)).find(x => x && x.h.includes(c) && x !== own), plain = h => ja ? jaPlain(h) : h;
      const rd = ja ? own?.r || '' : (CH[c]?.py || []).join(', '), mean = ja ? own?.e || '' : CH[c]?.def || '', pr = plain(rd);
      const sy = ja ? own || w : WORDS.find(x => x.h === c) || w || WORDS.find(x => x.h.includes(c));
      $('#wpi').innerHTML = `${pr ? `<div><b class="${ja ? 'ja' : ''}">${esc(pr)}</b>${sy ? `<button class="play" aria-label="Послушать">${I.play}</button>` : ''}</div><p>${esc(mean)}</p>${ja ? '' : sndRow(c)}` : ''}${w ? `<div class="wrp-w"><span class="${ja ? 'ja' : 'zh'}">${esc(plain(w.h))}</span><i class="${ja ? 'ja' : ''}">${esc(plain(ja ? w.r || '' : w.p))}</i>${!pr && sy ? `<button class="play" aria-label="Послушать">${I.play}</button>` : ''}</div><p>${ja ? jaE(w.e) : esc(w.e)}</p>` : ''}`;
      const pb = $('#wpi .play'); if (pb) pb.onclick = () => ja ? say(sy.h.replace(PT, '$1'), 'ja', pb) : sayW(sy.h, pb);
      try { WR.model?.pauseAnimation(); } catch (e) {} const el = $('#wph'); el.innerHTML = '';
      if (window.HanziWriter && D[c]) { const z = el.clientWidth || 244, cs = getComputedStyle(document.documentElement);
        WR.model = HanziWriter.create(el, c, {width: z, height: z, padding: z * .07, showCharacter: false, showOutline: true, outlineColor: cs.getPropertyValue('--line').trim(), strokeColor: cs.getPropertyValue('--ink').trim(),
          strokeAnimationSpeed: 1, delayBetweenStrokes: 220, delayBetweenLoops: 1600, radicalColor: cs.getPropertyValue('--snd').trim(), charDataLoader: (ch, ok) => ok({strokes: D[ch].s, medians: D[ch].m, radStrokes: !ja && PH[ch]?.[2] || []})});
        WR.model.loopCharacterAnimation(); }
      else el.innerHTML = `<i class="${ja ? 'ja' : 'zh'}">${esc(c)}</i>`;
      $('#wkh').setAttribute('aria-pressed', hint());
    }
    function grid(){
      const R = {width: Z.clientWidth, height: Z.clientHeight}, pad = 34, z = Math.floor((R.width - 2 * pad) / COLS), rws = Math.max(1, Math.floor((R.height - 2 * pad) / z));
      geo = {z, w: R.width, h: R.height, ox: Math.round((R.width - COLS * z) / 2), oy: Math.round((R.height - rws * z) / 2), rws};
      const c = WR.c, hex = (ja ? 'j' : '') + c.codePointAt(0).toString(16); if (D[c]) symbol(c, D, 'c' + hex);
      const hk = !hint() ? '' : D[c] ? `<use class="k" href="#c${hex}" x="${z * .08}" y="${z * .08}" width="${z * .84}" height="${z * .84}"/>` : `<text class="k" x="${z / 2}" y="${z * .8}" font-size="${z * .78}" text-anchor="middle"${ja ? ' style="font-family:\'Klee One\',var(--zh)"' : ''}>${esc(c)}</text>`;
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
    function pick(c){ if (!c || c === WR.c) return; mvGhost([G, cv]); WR.c = c; list(); info(); grid(); mvIn([...$('#wpi').children], {step: 40}); [G, cv].forEach(e => e.animate([{opacity: 0}, {opacity: 1}], {duration: 300})); $('#wps .on')?.scrollIntoView({block: 'nearest'}); }
    const undo = () => { const L = ink(); if (!L.length) return; const before = cellsOf(L).size; mvGhost([cv]); L.pop(); bump(WR.c, cellsOf(L).size - before); paint(); };
    const clear = () => { if (ink().length) mvGhost([cv]); WR.ink[kc(WR.c)] = []; paint(); };   // what was written stays counted
    const toggleHint = () => { mvGhost([G]); st.wrHint = !hint(); S.setAt = Date.now(); persist(); info(); grid(); };
    $('#wkh').onclick = toggleHint; $('#wkc').onclick = clear; $('#wku').onclick = undo; $('#wke').onclick = back; $('#wkx').onclick = () => { S[wSK()] = {list: [], at: Date.now()}; persist(); writePage(); };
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
  if (location.hash === '#map' && innerWidth > 860 && PLAN && !switching && !$('#wslot')) { if (!silent) mapOver(); else if (MAPO) MAPO.stale = true; return; }
  if (!silent && mapBack && routeCur === 'map' && decodeURIComponent(location.hash.slice(1)) === mapBack && app.firstElementChild) { const h = mapBack; mapBack = null; routeLast = 'map'; routeCur = h; tabs(h.startsWith('words') ? 'words' : /^(stats|hard)/.test(h) ? 'stats' : /^(lesson|t-|jmap|pinyin)/.test(h) ? 'lessons' : h); return; }   // back from the map: the page is still there
  bgStale = false;   // the new page is drawn from the current data anyway
  document.body.classList.toggle('sess', location.hash === '#s' && !(S.lang === 'ja' && DESK()) || (location.hash.startsWith('#t-') && !DESK()));   // computer: the topic page keeps the menu
  document.body.classList.toggle('wfull', location.hash === '#write');   // прописи: the whole screen
  window.LB?.ground?.(!document.body.matches('.sess,.wfull'));
  if (!PLAN || switching) return;
  if (silent && Date.now() < swUntil) return;   // the switch has just drawn this language with its data: a second redraw would only restart the animations
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  if (h !== routeCur) { routeLast = routeCur; routeCur = h; }   // Esc on the прописи goes back where you came from
  const tab = /^(lesson|pinyin|review|start|s$|t-|jsheet|jmap)/.test(h) ? 'lessons' : h.startsWith('words') ? 'words' : /^(stats|hard)/.test(h) ? 'stats' : h;
  tabs(tab); if (h === 'home' && routeLast === 'map' && !silent && $('#wslot')) return;   // the map closed: the home page is still there
  keys(null); busy = false;
  if (silent) { first = true; curSec = ''; }
  if (h.startsWith('words')) return wordlist(h.split('-')[1]);
  if (h === 'lessons') return gToday();
  if (h.startsWith('lesson-')) { location.replace('#t-' + h.slice(7)); return; }
  if (h === 'review' || h === 'start') { location.replace('#s'); return; }
  if (h.startsWith('t-')) return gTopicPage(h.slice(2));
  if (h === 's') return gSession();
  if (h === 'jsheet') return location.replace('#lessons');
  if (h === 'jmap') return jgMap();
  if (h === 'pinyin') return pinyin();
  if (h === 'stats' || h === 'hard') return stAnki();
  if (h === 'stats-anki') { location.replace('#stats'); return; }
  if (h === 'lq') return lqPage();
  if (h === 'map') return silent ? home() : mapPage();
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
    if (!FROM) { if (!COVER) { PRE = coverOf(S.lang); need.push(PRE.seen()); } if (/^#?(home)?$/.test(location.hash) && innerWidth > 860) { worldJs().catch(() => {}); lqLib().catch(() => {}); } }
    if (FROM) need.push(Promise.race([Promise.all([lqLib(), worldJs()]), new Promise(r => setTimeout(r, 1800))]));   // its pieces first, so nothing comes in later
    if (window.LB?.shown) need.push(window.LB.shown);
    const atHome = () => /^#?(home)?$/.test(location.hash), left = () => { introEnd = window.LB.end; const ms = introEnd - performance.now(); return ms > 0 && atHome() ? new Promise(r => { setTimeout(r, ms); addEventListener('hashchange', r, {once: true}); }) : 0; };
    Promise.all(need).catch(() => {}).then(() => window.LB?.stop ? window.LB.air : 0).then(left).then(() => { if ((FROM || window.LB.end) && atHome()) { QUIET = true; try { route(); } finally { QUIET = false; } first = false; if (FROM) window.LB.panel?.(); } else route(); loadChars(); loadJa(); loadDe(); if (atHome() && innerWidth > 860 && !document.prerendering) setTimeout(() => LK.filter(k => k !== S.lang).reduce((a, k) => a.then(() => window.LangWorld?.warm?.(k)), Promise.resolve()).catch(() => {}), 4000); const sync = () => { akCloudGet(); akSync(); stSync(); };
      if (document.prerendering) document.addEventListener('prerenderingchange', () => setTimeout(sync, 900), {once: true}); else if (FROM) setTimeout(sync, 700); else sync(); /* a page that was not prepared ahead is ready in the middle of the flight: it draws itself only when the cards have landed; cave prepares three pages ahead: Anki is asked only by the one that is opened, when its panel has settled */ }); })
  .catch(() => { app.innerHTML = '<p class="mute" style="text-align:center;margin-top:30vh">Не удалось загрузить данные. <a href="#" onclick="location.reload();return false" style="color:var(--ink);text-decoration:underline;text-underline-offset:3px">Обновить страницу</a></p>'; });
})();
