'use strict';
/* Math ⇄ Applied ⇄ Biology: the logo switches between the sites (each in the accent colour set in its own settings).
   Hover the logo: the wordmark rolls to the next site. The wheel over it rolls on to the others (down = next, up = back);
   moving the cursor away rolls it back to this site. A click floods the screen with the shown site's colour from the
   logo, that site opens on the same page (home, path, stats…), and there the flood drains back into its logo.
   Each site keeps its own progress. Only transform and opacity animate; reduced motion just navigates. */
(function () {
  // the folder the three sites sit in: '' on the local server, '/math' on bedarev.com
  const BASE = location.pathname.replace(/\/(app|applied|biology)\/[^/]*$/, '');
  const SITES = {
    math: { path: BASE + '/app/index.html', state: 'lcm_state_v1', accent: 'blue', wm: 'math' },
    applied: { path: BASE + '/applied/index.html', state: 'lam_state_v1', accent: 'green', wm: 'applied' },
    biology: { path: BASE + '/biology/index.html', state: 'lbi_state_v1', accent: 'red', wm: 'biology' },
  };
  const ORDER = Object.keys(SITES);
  // the same values as [data-accent] in the sites' CSS: hue, saturation, lightness (only mono changes on dark)
  // blue, green and red are one family: the same OKLCH lightness 0.58 and chroma 0.155, hues 262 / 150 / 25
  const ACCENTS = { blue: [219, 63, 55, 55], indigo: [248, 80, 60, 74], violet: [268, 78, 58, 74], pink: [330, 82, 54, 70], red: [2, 52, 53, 53], orange: [22, 92, 50, 60], amber: [40, 96, 43, 56], lime: [84, 70, 38, 56], green: [144, 80, 32, 32], teal: [172, 74, 34, 50], cyan: [192, 84, 40, 58], mono: [0, 0, 11, 93] };
  // one colour per site, wherever it is asked from: the accent that site really shows, in its own theme
  const looks = {};
  const look = site => {
    if (looks[site]) return looks[site];
    let st = {};
    try { st = (JSON.parse(localStorage.getItem(SITES[site].state)) || {}).settings || {}; } catch (err) { st = {}; }
    const a = ACCENTS[st.accent] || ACCENTS[SITES[site].accent];
    const dk = st.theme && st.theme !== 'auto' ? st.theme === 'dark' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    return (looks[site] = { c: `hsl(${a[0]} ${a[1]}% ${dk && a === ACCENTS.mono ? a[3] : a[2]}%)`, on: dk && a === ACCENTS.mono ? '#07070a' : '#fff' });
  };
  const tone = site => look(site).c;
  const path = location.pathname;
  const here = /\/applied\//.test(path) ? 'applied' : /\/biology\//.test(path) ? 'biology' : 'math';
  // the wordmark's drum: this site first, then the others in the fixed order (Math, Applied, Biology): Biology always last
  const DRUM = [here].concat(ORDER.filter(s => s !== here));
  let pos = 0; // which drum slot shows: 0 = this site
  const shown = () => DRUM[pos];
  const VIEW = /^#(home|book|bank|stats|history|doom|settings)(\/(over|topics|chapters|map|papers|activity|ranks|ach|sessions|log))?$/; // the pages every site has (Statistics with its tab)
  const reduced = () => document.documentElement.dataset.motion === 'reduced' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const st = document.createElement('style');
  st.textContent = `
.sw-flood{position:fixed;z-index:9999;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%) scale(0);will-change:transform}
.sw-flood.go{transition:transform .34s cubic-bezier(.7,0,.3,1)}
.sw-word{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;pointer-events:none;font-family:var(--fd,Unbounded),sans-serif;font-weight:300;font-size:clamp(2rem,7vw,4.2rem);letter-spacing:-.04em;opacity:0;transform:translateY(10px) scale(.96)}
.sw-word b{font-weight:800}
.sw-word.go{transition:opacity .22s ease .08s,transform .32s cubic-bezier(.2,.8,.2,1) .06s;opacity:1;transform:none}
.sw-word.out{transition:opacity .16s ease;opacity:0}
.brand[data-site]{position:relative}
.brand[data-site] .wm2{display:inline-block;height:1.25em;line-height:1.25em;overflow:hidden;vertical-align:bottom}
.brand[data-site] .sw-drum{display:flex;flex-direction:column;transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.brand[data-site] .sw-drum>span{display:block;height:1.25em;white-space:nowrap}
.brand[data-site] .spark{transition:background-color .25s ease}
.brand[data-site].sw-on .spark{background:var(--sw-to)}
@media (prefers-reduced-motion:reduce){.brand[data-site] .sw-drum{transition:none}}
:root[data-motion="reduced"] .brand[data-site] .sw-drum{transition:none}`;
  document.head.appendChild(st);

  function flood(x, y, color) {
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4;
    const el = document.createElement('div');
    el.className = 'sw-flood';
    el.style.cssText = `left:${x}px;top:${y}px;width:${2 * r}px;height:${2 * r}px;background:${color}`;
    document.body.appendChild(el);
    return el;
  }
  function word(site, cls) {
    const el = document.createElement('div');
    el.className = 'sw-word ' + (cls || '');
    el.style.color = look(site).on;
    el.innerHTML = `<span>bedarev <b>${SITES[site].wm}</b></span>`;
    document.body.appendChild(el);
    return el;
  }
  const logoPoint = () => { const l = document.querySelector('.brand .logo') || document.querySelector('.brand'); const r = l ? l.getBoundingClientRect() : { left: 20, top: 20, width: 40, height: 20 }; return [r.left + r.width / 2, r.top + r.height / 2]; };

  // roll the drum to a slot: the wordmark, the link, the title and the spark follow the site shown
  function roll(a, i) {
    pos = Math.max(0, Math.min(DRUM.length - 1, i));
    const drum = a.querySelector('.sw-drum');
    if (drum) drum.style.transform = `translateY(${-pos * 1.25}em)`;
    a.classList.toggle('sw-on', pos > 0);
    a.style.setProperty('--sw-to', tone(shown()));
    a.href = SITES[pos ? shown() : DRUM[1]].path;
    a.title = pos ? `Перейти в bedarev ${SITES[shown()].wm}` : 'bedarev';
  }
  function wire() {
    const a = document.querySelector('.brand');
    if (!a || a.dataset.site) return;
    a.dataset.site = here;
    a.removeAttribute('data-a'); // the app's own click actions leave the logo alone
    const wm = a.querySelector('.wm2');
    if (wm) wm.innerHTML = `<span class="sw-drum">${DRUM.map((s, i) => `<span${i ? ` style="color:${tone(s)}"` : ''}>${SITES[s].wm}</span>`).join('')}</span>`;
    roll(a, 0);
    a.addEventListener('mouseenter', () => roll(a, 1));
    a.addEventListener('mouseleave', () => roll(a, 0));
    // the wheel over the logo turns the drum, not the page
    a.addEventListener('wheel', e => {
      e.preventDefault();
      if (Math.abs(e.deltaY) < 1) return;
      const now = Date.now();
      if (now - (a._wt || 0) < 180) return; // one notch, one site
      a._wt = now;
      roll(a, pos + (e.deltaY > 0 ? 1 : -1) || 1);
    }, { passive: false });
    // touch and keyboard: the first tap or focus shows the next site, as hovering does
    a.addEventListener('focus', () => { if (!pos) roll(a, 1); });
    a.addEventListener('blur', () => roll(a, 0));
  }
  wire();
  document.addEventListener('DOMContentLoaded', wire);

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('.brand[data-site]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    const to = pos ? shown() : DRUM[1];
    const url = SITES[to].path + (VIEW.test(location.hash) ? location.hash : '');
    try { sessionStorage.setItem('bm_switch', JSON.stringify({ from: here, to, t: Date.now() })); } catch (err) { /* storage blocked: no arrival animation */ }
    if (reduced()) { location.href = url; return; }
    const [x, y] = logoPoint(), f = flood(x, y, tone(to)), w = word(to);
    void f.offsetWidth; f.classList.add('go'); f.style.transform = 'translate(-50%,-50%) scale(1)'; w.classList.add('go');
    setTimeout(() => { location.href = url; }, 360);
  }, true);

  // arriving from another site: the flood (now this site's colour) drains back into the logo (cave comes by the view transition below).
  const arrive = () => {
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem('bm_switch')); sessionStorage.removeItem('bm_switch'); } catch (err) { s = null; }
  if (s && SITES[s.from] && s.from !== here && (!s.to || s.to === here) && Date.now() - s.t < 5000 && !reduced()) {
    // until the page is built, show only the colour (this file loads in <head>)
    const hold = document.createElement('style');
    hold.textContent = `html{background:${tone(here)}!important}body{visibility:hidden}`;
    document.head.appendChild(hold);
    const start = () => {
      const [x, y] = logoPoint(), f = flood(x, y, tone(here)), w = word(here, 'go');
      f.style.transform = 'translate(-50%,-50%) scale(1)';
      hold.remove();
      // a forced layout, not animation frames: a page opened in a hidden tab gets no frames and kept the colour over it
      void f.offsetWidth;
      f.classList.add('go'); f.style.transform = 'translate(-50%,-50%) scale(0)'; w.classList.add('out');
      setTimeout(() => { f.remove(); w.remove(); }, 400);
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }
  };
  if (document.prerendering) document.addEventListener('prerenderingchange', arrive, { once: true }); else arrive();
  /* Keys 7 / 8 / 9 (engine 2.0, 2026-11-17): Math / Applied / Biology as pages of one book, turned sideways. The old page
     swings out, the new one swings in from the other side; Math ⇄ Biology goes straight there (the turn past Applied was dropped). It is a
     cross-document view transition: the browser slides two pictures of the pages (only transform and opacity move), so
     the machine does no work; any other navigation between the sites skips it. The engine calls window.BMSwitch(site). */
  const FLIP_CSS = `
@view-transition{navigation:auto}
html.flipping #main{view-transition-name:none!important}
html:active-view-transition-type(flip)::view-transition{background:#040406}
html:active-view-transition-type(flip)::view-transition-group(root){animation:none}
html:active-view-transition-type(flip)::view-transition-image-pair(root){isolation:auto}
html:active-view-transition-type(flip)::view-transition-old(root),html:active-view-transition-type(flip)::view-transition-new(root){mix-blend-mode:normal;animation-timing-function:cubic-bezier(.65,0,.3,1);animation-fill-mode:both;box-shadow:0 0 60px rgba(0,0,0,.6)}
html:active-view-transition-type(fl-fwd)::view-transition-old(root){animation-name:flOutL;animation-duration:.52s;transform-origin:0 50%}
html:active-view-transition-type(fl-fwd)::view-transition-new(root){animation-name:flInR;animation-duration:.52s;animation-delay:.1s;transform-origin:100% 50%}
html:active-view-transition-type(fl-back)::view-transition-old(root){animation-name:flOutR;animation-duration:.52s;transform-origin:100% 50%}
html:active-view-transition-type(fl-back)::view-transition-new(root){animation-name:flInL;animation-duration:.52s;animation-delay:.1s;transform-origin:0 50%}
html:active-view-transition-type(fl-pass)::view-transition-new(root){animation-delay:.42s}
html:active-view-transition-type(fl-pass)::view-transition-group(flippass){animation:none}
html:active-view-transition-type(fl-fwd)::view-transition-new(flippass){animation:flPassF .78s cubic-bezier(.45,0,.35,1) .08s both}
html:active-view-transition-type(fl-back)::view-transition-new(flippass){animation:flPassB .78s cubic-bezier(.45,0,.35,1) .08s both}
@keyframes flOutL{to{transform:perspective(1800px) translateX(-62%) rotateY(28deg) scale(.9);opacity:.15}}
@keyframes flOutR{to{transform:perspective(1800px) translateX(62%) rotateY(-28deg) scale(.9);opacity:.15}}
@keyframes flInR{from{transform:perspective(1800px) translateX(62%) rotateY(-28deg) scale(.9);opacity:.15}}
@keyframes flInL{from{transform:perspective(1800px) translateX(-62%) rotateY(28deg) scale(.9);opacity:.15}}
@keyframes flPassF{0%{transform:perspective(1800px) translateX(230%) rotateY(-28deg) scale(.86);opacity:.2}50%{transform:perspective(1800px) translateX(110%) rotateY(0) scale(.86);opacity:1}100%{transform:perspective(1800px) translateX(-10%) rotateY(28deg) scale(.86);opacity:.2}}
@keyframes flPassB{0%{transform:perspective(1800px) translateX(-10%) rotateY(28deg) scale(.86);opacity:.2}50%{transform:perspective(1800px) translateX(110%) rotateY(0) scale(.86);opacity:1}100%{transform:perspective(1800px) translateX(230%) rotateY(-28deg) scale(.86);opacity:.2}}
.flip-pass{position:fixed;left:0;top:0;width:100vw;height:100vh;transform:translateX(-110%);z-index:99999;pointer-events:none;view-transition-name:flippass;overflow:hidden;
  background:radial-gradient(70% 60% at 50% 40%,color-mix(in oklch,oklch(.58 .155 150) 30%,#08090a),#08090a 70%);color:#eafff1;font-family:var(--fd,Unbounded),sans-serif}
.flip-pass::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:44px 44px}
.flip-pass .fp-top{position:absolute;left:0;right:0;top:0;height:54px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:18px;padding:0 24px;font-size:15px;font-weight:300}
.flip-pass .fp-top b{font-weight:800}.flip-pass .fp-top i{width:60px;height:8px;border-radius:9px;background:rgba(255,255,255,.1)}
.flip-pass .fp-w{position:absolute;inset:0;display:grid;place-items:center;font-weight:300;font-size:clamp(2rem,7vw,4.6rem);letter-spacing:-.04em}
.flip-pass .fp-w b{font-weight:800;color:oklch(.74 .155 150)}
.flip-pass .fp-cards{position:absolute;left:6%;right:6%;bottom:9%;display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
.flip-pass .fp-cards i{height:110px;border-radius:16px;border:1px solid rgba(255,255,255,.08);background:linear-gradient(120deg,oklch(.4 .1 150 / .35),transparent)}
/* the club (bedarev.com/cave/) and a site, «пересборка»: cave is taken apart and put together as this page (its tile → the
   first card, its name → the logo, its ring → the dial, topics → the topics pill, rank → the rank chip, day stats → the
   book stats, its bars → the topics bar), its other tiles pushed out, this page opening from the tile in a circle. Back, the
   same pieces fly home and this page closes into the tile (cave styles that way: the new page draws a transition). */
html.cave-vt #main{view-transition-name:none!important}
html.cave-vt .brand{view-transition-name:bm-name;view-transition-class:piece}
html.cave-vt #topDoom{view-transition-name:bm-dial;view-transition-class:piece}
html.cave-vt #topTopics{view-transition-name:bm-topics;view-transition-class:piece}
html.cave-vt #topRank{view-transition-name:bm-rank;view-transition-class:piece}
html.cave-vt #main .card.hero{view-transition-name:bm-card;view-transition-class:card}
html.cave-vt #main .hero-books{view-transition-name:bm-stats;view-transition-class:piece}
html.cave-vt #main .hero-l>.tbar{view-transition-name:bm-bars;view-transition-class:piece}
html:active-view-transition-type(cave)::view-transition-group(*){animation-duration:.72s;animation-timing-function:cubic-bezier(.65,0,.25,1)}
html:active-view-transition-type(cave)::view-transition-group(root){z-index:0}
html:active-view-transition-type(cave)::view-transition-group(*.away),html:active-view-transition-type(cave)::view-transition-group(*.card){z-index:1}
html:active-view-transition-type(cave)::view-transition-group(*.piece){z-index:2}
html:active-view-transition-type(cave)::view-transition-image-pair(bm-card){overflow:hidden;border-radius:22px}
html:active-view-transition-type(cave)::view-transition-old(bm-card),html:active-view-transition-type(cave)::view-transition-new(bm-card){width:100%;height:100%;object-fit:cover;object-position:0 0}
html:active-view-transition-type(cave)::view-transition-group(bm-dial){animation-delay:.03s}
html:active-view-transition-type(cave)::view-transition-group(bm-stats){animation-delay:.05s}
html:active-view-transition-type(cave)::view-transition-group(bm-topics){animation-delay:.06s}
html:active-view-transition-type(cave)::view-transition-group(bm-bars){animation-delay:.08s}
html:active-view-transition-type(cave)::view-transition-group(bm-rank){animation-delay:.09s}
html:active-view-transition-type(cave)::view-transition-old(root){animation:none;mix-blend-mode:normal}
html:active-view-transition-type(cave)::view-transition-new(root){animation:cvOpen .64s cubic-bezier(.65,0,.25,1) both;mix-blend-mode:normal}
html:active-view-transition-type(cave)::view-transition-old(*.l){animation:cvOutL .5s cubic-bezier(.55,0,.75,.2) both}
html:active-view-transition-type(cave)::view-transition-old(*.r){animation:cvOutR .5s cubic-bezier(.55,0,.75,.2) both}
html:active-view-transition-type(cave)::view-transition-old(*.u){animation:cvOutU .5s cubic-bezier(.55,0,.75,.2) both}
html:active-view-transition-type(cave)::view-transition-old(*.d){animation:cvOutD .5s cubic-bezier(.55,0,.75,.2) both}
@keyframes cvOpen{from{clip-path:circle(0 at var(--vx,50%) var(--vy,50%))}to{clip-path:circle(var(--vr,150vmax) at var(--vx,50%) var(--vy,50%))}}
@keyframes cvOutL{to{transform:translateX(-46vw) rotate(-4deg) scale(.9);opacity:0}}
@keyframes cvOutR{to{transform:translateX(46vw) rotate(4deg) scale(.9);opacity:0}}
@keyframes cvOutU{to{transform:translateY(-46vh) scale(.9);opacity:0}}
@keyframes cvOutD{to{transform:translateY(46vh) scale(.9);opacity:0}}`;
  const fst = document.createElement('style');
  fst.textContent = FLIP_CSS;
  document.head.appendChild(fst);
  const canFlip = () => 'onpagereveal' in window && !reduced();
  let flipOut = null; // set on this page just before a turn leaves it
  window.BMSwitch = (to, hash) => {
    if (!SITES[to]) return;
    const h = hash != null ? hash : (VIEW.test(location.hash) ? location.hash : '');
    if (to === here) { document.documentElement.animate && document.documentElement.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 260 }); return; }
    const d = ORDER.indexOf(to) - ORDER.indexOf(here);
    flipOut = { from: here, to, dir: d > 0 ? 1 : -1, pass: false, t: Date.now() }; // straight to the page asked for (the owner, 2026-11-17)
    try { sessionStorage.setItem('bm_flip', JSON.stringify(flipOut)); } catch (err) { /* no storage: the new page simply appears */ }
    location.href = SITES[to].path + h;
  };
  const flipTypes = f => ['flip', f.dir > 0 ? 'fl-fwd' : 'fl-back'].concat(f.pass ? ['fl-pass'] : []);
  // leaving: only a turn is animated, every other way out between the sites stays as it was
  const isCave = u => { try { return /\/cave\/$/.test(new URL(u, location.href).pathname); } catch (err) { return false; } };
  window.addEventListener('pageswap', e => {
    const vt = e.viewTransition; if (!vt) return;
    const to = e.activation && e.activation.entry && e.activation.entry.url;
    if (to && isCave(to) && canFlip()) { document.documentElement.classList.add('cave-vt'); return; } // this page goes back into its tile
    if (!flipOut || !canFlip()) { vt.skipTransition(); return; }
    flipTypes(flipOut).forEach(t => vt.types.add(t));
    document.documentElement.classList.add('flipping');
  });
  // arriving: the turn that brought us here (and the page it turns past)
  window.addEventListener('pagereveal', e => {
    const vt = e.viewTransition; let f = null;
    try { f = JSON.parse(sessionStorage.getItem('bm_flip')); sessionStorage.removeItem('bm_flip'); } catch (err) { f = null; }
    if (!vt) return;
    // from the club: cave is put together as this page (the pieces are named by the CSS above, the circle's centre comes from cave)
    const act = window.navigation && navigation.activation, from = (act && act.from && act.from.url) || document.referrer;
    if (from && isCave(from) && canFlip()) {
      const root = document.documentElement; root.classList.add('cave-vt'); vt.types.add('cave');
      let c = null; try { c = JSON.parse(sessionStorage.getItem('bm_vt')); sessionStorage.removeItem('bm_vt'); } catch (err) { c = null; }
      if (c && Date.now() - c.t < 8000) { root.style.setProperty('--vx', c.x + 'px'); root.style.setProperty('--vy', c.y + 'px'); root.style.setProperty('--vr', c.r + 'px'); }
      vt.finished.finally(() => { root.classList.remove('cave-vt'); ['--vx', '--vy', '--vr'].forEach(k => root.style.removeProperty(k)); });
      return;
    }
    if (!f || f.to !== here || Date.now() - f.t > 6000 || !canFlip()) { vt.skipTransition(); return; }
    flipTypes(f).forEach(t => vt.types.add(t));
    const root = document.documentElement; root.classList.add('flipping');
    let pass = null;
    if (f.pass) {
      pass = document.createElement('div'); pass.className = 'flip-pass'; pass.setAttribute('aria-hidden', 'true');
      pass.innerHTML = `<div class="fp-top"><span>bedarev <b>applied</b></span><i></i><i></i><i></i></div><div class="fp-w"><span>bedarev <b>applied</b></span></div><div class="fp-cards"><i></i><i></i><i></i><i></i></div>`;
      (document.body || root).appendChild(pass);
    }
    vt.finished.finally(() => { root.classList.remove('flipping'); if (pass) pass.remove(); });
  });
  window.addEventListener('pageshow', e => { if (e.persisted) { flipOut = null; document.documentElement.classList.remove('flipping', 'cave-vt'); } });
  // Back from another site restores this page from the cache with the flood still on it: clear it
  window.addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.sw-flood,.sw-word').forEach(el => el.remove()); });
})();
