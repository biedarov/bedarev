/* The way between the club (bedarev.com/cave/) and its sites, lang (bedarev.com/l/<language>/) and the subject sites
   (bedarev.com/math/app|applied|biology/), one way for all (the owner), 2026-12-09: a card that lands.
   The owner's brief (2026-12-09…13): no fading of the pages; lang grows out of the middle of the screen as a card, rising
   a little as cave's own cards do, straight to its size (no going past it and back), with the edge of cave's cards (a fine
   line, a thin white mat, a second line, cave's soft shadow, corners of 24px); a quiet glint crosses the card; when it
   lands its edge goes and its corners square. cave under it leans a little toward its lower left corner and steps back,
   covered, never faded. Back: lang takes its edge and corners, shrinks into the middle; cave straightens up under it.
   Everything moves as the site moves (its ease, its .5-.6 s, its small 3D); cave's paper lies under it all.
   A cross-document view transition: two pictures of the pages, the edge and the glint, moved and faded only.
   Rejected (don't redo): a word flood, a stretched tile with a crossfade, the page taken apart, a plain scale and fade,
   a 3D cube, the two pages crossfading («каша»), small pieces flying to their places («мусор»), the whole page sliding as
   one sheet («паверпоинт»), cave's cards reshaping into lang's, a hairline opening the page, the sites' page turn over
   black, lang simply rising from below over a still cave.
   One file for all the pages (cave loads it, each lang page after its app.css, the subject sites from the hosted
   build's gate in tools/build_site.py; assets/siteswitch.js leaves the ways to and from cave to it): lang's own code is not touched,
   and every other way out of either page stays as it was. It also gives lang's light theme cave's paper (the owner's
   wish). Test only, on 127.0.0.1: sessionStorage cl-slow = how many times slower. */
(function () {
  var LANGS = { mandarin: 1, german: 1, japanese: 1 };
  var path = function (u) { try { return new URL(u, location.href).pathname; } catch (e) { return ''; } };
  var langOf = function (u) { var m = path(u).match(/^\/l\/([a-z]+)\//); return m && LANGS[m[1]] ? m[1] : null; };
  var isCave = function (u) { return /^\/cave\//.test(path(u)); };
  // the three subject sites of the club (bedarev.com/math/app|applied|biology/) take the same way (the owner: one way for all)
  var SUBJ = { app: 1, applied: 1, biology: 1 };
  var subjOf = function (u) { var m = path(u).match(/^\/math\/([a-z]+)\//); return m && SUBJ[m[1]] ? m[1] : null; };
  var onCave = isCave(location.href), myLang = langOf(location.href), mySubj = subjOf(location.href);
  // lang is the club's too, and closed unless the Patriarch opened it to this member: cave writes whom and what (cave-sites)
  if (myLang) {
    var ok = false;
    try {
      var tok = JSON.parse(localStorage.getItem('sb-esaapwjyheyfmxcsndjf-auth-token') || 'null'), cs = JSON.parse(localStorage.getItem('cave-sites') || 'null');
      ok = !!(tok && tok.user && cs && cs.uid === tok.user.id && cs.sites && cs.sites.indexOf('lang') >= 0);
    } catch (e) { /* no */ }
    if (!ok) { document.documentElement.style.visibility = 'hidden'; location.replace('/cave/'); return; }
  }
  if (!onCave && !myLang && !mySubj) return;
  /* A subject site coming from cave shows its first frame only when all its scripts have run and it has drawn itself
     (the owner saw the way into math lag: its 2.5 MB of scripts and its first drawing ran while the card was flying, and
     the moving picture of the page was redrawn every frame). Render waits for an element that never comes, so until the
     page is parsed: the card then flies over a page that is finished and still. */
  var fromCave = false;
  try { var ac = window.navigation && navigation.activation; fromCave = !!(ac && ac.from && isCave(ac.from.url) && ac.navigationType !== 'reload'); } catch (e) { /* no */ }
  if (mySubj && fromCave && document.head && !document.body) {
    var ex = document.createElement('link'); ex.rel = 'expect'; ex.href = '#cl-parsed'; ex.setAttribute('blocking', 'render'); document.head.appendChild(ex);
    // and the site waits with its own work (the cloud's progress, its redrawing) until the card has landed: window.CL_CALM
    window.CL_CALM = new Promise(function (res) { window.__clCalm = res; setTimeout(res, 3000); });
  }
  var slow = (location.hostname === '127.0.0.1' && +sessionStorage.getItem('cl-slow')) || 1;

  var D = function (x) { return (x * slow) + 's'; };
  var T = 'html:active-view-transition-type(cl)', F = 'html:active-view-transition-type(cl-fwd)', B = 'html:active-view-transition-type(cl-back)';
  var P = 'perspective(1600px) ';
  /* Light by design (the owner saw it lag when corners and shadows were animated over the whole screen): every moving
     thing is a picture taken once and then only moved and faded by the graphics card. The card's round corners are a
     clip of its picture (they change only while it stands still: squared as it lands, rounded before it leaves); its edge
     is a picture of its own moved with it; the glint is a picture of a band of light slid inside a window that moves with
     the card. Nothing big is repainted while it moves. */
  // lang grows out of the middle straight to its size (the owner: no going past it and back)
  var CARD = '0%{transform:' + P + 'translateY(14px) rotateX(4deg) scale(.3)}100%{transform:' + P + 'translateY(0) rotateX(0) scale(1)}';
  // back: it shrinks into the middle
  var SHRINK = '0%{transform:' + P + 'translateY(0) rotateX(0) scale(1)}100%{transform:' + P + 'translateY(14px) rotateX(4deg) scale(.05)}';
  // cave under it leans a little toward its lower left corner and steps back (it is covered, never faded)
  var AWAY = '0%{transform:' + P + 'translate(0,0) rotateX(0) rotateY(0) scale(1)}' +
    '100%{transform:' + P + 'translate(-1%,1.5%) rotateX(-3deg) rotateY(-4deg) scale(.96)}';
  var css = '@view-transition{navigation:auto}\n' +
    // lang's light paper is cave's own: the same grid with the same white light in the middle (the owner's wish, 2026-12-08)
    (myLang ? 'html[data-theme="light"] body{background:radial-gradient(ellipse 52% 60% at 50% 48%,#fff 50%,rgba(255,255,255,0) 100%) fixed,linear-gradient(var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,var(--bg)}\n' : '') +
    // while the card flies over a subject site nothing on that page moves (its endless motions wait, its entrances are done)
    '#cl-ghost{position:absolute;left:0;right:0;z-index:1;pointer-events:none}#cl-ghost,#cl-ghost *{animation:none!important;transition:none!important}\n' +
    'html.cl-ghosting #app{visibility:hidden}\n' +
    // the frame and the glint: elements of the page drawn once, as pictures for the transition
    '.cl-frame{position:fixed;left:0;top:0;width:100vw;height:100vh;border-radius:24px;pointer-events:none;z-index:2147483000;' +
      'box-shadow:0 0 0 1px rgba(11,12,14,.13),0 0 0 6px rgba(255,255,255,.9),0 0 0 7px rgba(11,12,14,.07),0 30px 60px -34px rgba(0,0,0,.35)}\n' +
    '#cl-frame{view-transition-name:cl-frame}\n' +
    '#cl-shine{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483001;view-transition-name:cl-shine;' +
      'background:linear-gradient(100deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.3) 47%,rgba(255,255,255,.58) 50%,rgba(255,255,255,.3) 53%,rgba(255,255,255,0) 62%)}\n' +
    // on a dark page the same light reads as a white stripe: there it is a third as bright
    '#cl-shine.dk{background:linear-gradient(100deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.08) 47%,rgba(255,255,255,.16) 50%,rgba(255,255,255,.08) 53%,rgba(255,255,255,0) 62%)}\n' +
    T + (mySubj ? ' #main' : ' *') + '{view-transition-name:none!important}\n' + T + ' #cl-shine{view-transition-name:cl-shine!important}' + T + ' #cl-frame{view-transition-name:cl-frame!important}\n' +
    'html.cl-filling #main *{animation:none!important;transition:none!important}\n' +
    T + '::view-transition-group(root){animation:none}\n' +
    T + '::view-transition-image-pair(root){isolation:auto}\n' +
    T + '::view-transition-old(root),' + T + '::view-transition-new(root){mix-blend-mode:normal;animation-fill-mode:both;transform-origin:50% 50%;backface-visibility:hidden}\n' +
    T + '::view-transition-group(cl-shine),' + T + '::view-transition-group(cl-frame){animation:none;transform-origin:50% 50%}\n' +
    T + '::view-transition-group(cl-frame){z-index:3}' + T + '::view-transition-group(cl-shine){z-index:4}\n' +
    T + '::view-transition-image-pair(cl-frame),' + T + '::view-transition-image-pair(cl-shine){isolation:auto}\n' +
    // forward: cave leans away under lang; lang (round cornered) and its frame grow out of the middle; the glint crosses it
    F + '::view-transition-old(root){animation-name:clAway;animation-duration:' + D(.6) + ';animation-timing-function:cubic-bezier(.2,.8,.2,1)}\n' +
    F + '::view-transition-new(root){animation:clCard ' + D(.6) + ' cubic-bezier(.2,.8,.2,1) both,clSquare ' + D(.6) + ' linear both}\n' +
    F + '::view-transition-new(cl-frame){animation:clCard ' + D(.6) + ' cubic-bezier(.2,.8,.2,1) both,clFrameOut ' + D(.6) + ' linear both}\n' +
    F + '::view-transition-group(cl-shine){overflow:hidden;border-radius:24px;animation:clCard ' + D(.6) + ' cubic-bezier(.2,.8,.2,1) both}\n' +
    F + '::view-transition-new(cl-shine){animation:clGlint ' + D(.42) + ' cubic-bezier(.45,0,.3,1) ' + D(.08) + ' both}\n' +
    // back: lang (round cornered) shrinks into the middle in its frame; cave straightens up under it
    B + '::view-transition-old(root){z-index:1;animation:clShrink ' + D(.5) + ' cubic-bezier(.4,0,.6,1) both,clRound ' + D(.5) + ' linear both}\n' +
    B + '::view-transition-old(cl-frame){animation:clShrink ' + D(.5) + ' cubic-bezier(.4,0,.6,1) both,clFrameIn ' + D(.5) + ' linear both}\n' +
    B + '::view-transition-new(root){animation-name:clBack;animation-duration:' + D(.55) + ';animation-timing-function:cubic-bezier(.2,.8,.2,1)}\n' +
    '@keyframes clAway{' + AWAY + '}\n' +
    '@keyframes clCard{' + CARD + '}\n' +
    '@keyframes clShrink{' + SHRINK + '}\n' +
    '@keyframes clFrameOut{0%,55%{opacity:1}80%,100%{opacity:0}}@keyframes clFrameIn{0%,8%{opacity:0}30%,100%{opacity:1}}\n' +
    '@keyframes clSquare{0%,80%{border-radius:24px}100%{border-radius:0}}@keyframes clRound{0%{border-radius:0}10%,100%{border-radius:24px}}\n' +
    '@keyframes clGlint{0%{transform:translateX(-64vw)}100%{transform:translateX(64vw)}}\n' +
    '@keyframes clBack{from{transform:' + P + 'translate(-1%,1.5%) rotateX(-3deg) rotateY(-4deg) scale(.96)}}\n' +
    '@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}';
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* lang draws its home only when its data has come (a moment after the first frame), unless cave had it loaded ahead.
     So it opens as it was last drawn on this device (kept here, about 12 KB a language), still, over the real one;
     when the real one has come and settled, the copy is taken away. */
  var GK = 'cl-home-' + myLang;
  function keepHome() {
    var app = document.getElementById('app'), t = 0;
    if (!app || !window.MutationObserver) return;
    new MutationObserver(function () {
      clearTimeout(t);
      // kept only once the home has settled: no animation left in it and nothing changed for a while (its numbers count up)
      var tries = 0, look = function () {
        var h = location.hash.replace('#', '');
        if ((h && h !== 'home') || !app.querySelector('.card.top') || document.getElementById('cl-ghost')) return;
        var html = app.innerHTML;
        t = setTimeout(function () {
          if (app.innerHTML !== html || app.getAnimations({ subtree: true }).some(function (a) { return a.playState === 'running'; })) { if (++tries < 10) t = setTimeout(look, 900); return; }
          var v = JSON.stringify({ html: html, top: app.getBoundingClientRect().top + scrollY, w: innerWidth, h: innerHeight, theme: document.documentElement.dataset.theme || '' });
          try { if (localStorage.getItem(GK) !== v) localStorage.setItem(GK, v); } catch (e) { /* no room: no copy, the way in simply isn't animated */ }
        }, 900);
      };
      t = setTimeout(look, 1500);
    }).observe(app, { childList: true });
  }
  function ghost(until) {
    var g = null, app = document.getElementById('app');
    try { g = JSON.parse(localStorage.getItem(GK)); } catch (e) { g = null; }
    if (!app || !g || !g.html || g.theme !== (document.documentElement.dataset.theme || '')) return false;
    var m = document.createElement('main');
    m.id = 'cl-ghost'; m.className = 'home'; m.setAttribute('aria-hidden', 'true'); m.style.top = (app.getBoundingClientRect().top + scrollY) + 'px';
    m.innerHTML = g.html;
    app.parentNode.insertBefore(m, app.nextSibling);
    document.documentElement.classList.add('cl-ghosting');
    var gone = false, drop = function () {
      if (gone) return; gone = true;
      var a = m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease' });
      document.documentElement.classList.remove('cl-ghosting');
      a.finished.then(function () { m.remove(); }, function () { m.remove(); });
    };
    // the real home: once drawn, its own entrance plays unseen under the copy; then the copy goes
    var ready = function () {
      if (!app.querySelector('.card.top')) return false;
      setTimeout(function () {
        Promise.all(app.getAnimations({ subtree: true }).map(function (a) { return a.finished.catch(function () {}); }).concat([until])).then(function () { setTimeout(drop, 250); });
      }, 60);
      return true;
    };
    if (!ready()) { var mo = new MutationObserver(function () { if (ready()) mo.disconnect(); }); mo.observe(app, { childList: true }); }
    until.then(function () { setTimeout(drop, 8000); });
    return true;
  }
  if (myLang) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', keepHome); else keepHome(); }

  /* A subject site draws its page from its script; Applied and Biology load theirs only after the club's storage has
     answered. Until then the page shows its last drawn home (kept here on the home view) in the page's own #main: the
     site's own drawing replaces it, as it always replaces #main. */
  var SK = 'cl-home-' + mySubj;
  // settled = no entrance still playing (the sites' endless motions, a shimmer or a slow turn, don't count)
  var busy = function (a) { var t = a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming(); return a.playState === 'running' && !(t && t.iterations === Infinity); };
  var note = function (m) { if (location.hostname === '127.0.0.1') try { sessionStorage.setItem('cl-log', (sessionStorage.getItem('cl-log') || '') + m + '; '); } catch (e) {} };
  function keepSubj() {
    var main = document.getElementById('main'), t = 0;
    if (!main || !window.MutationObserver) return;
    var watch = function () {
      clearTimeout(t);
      var tries = 0, look = function () {
        var h = location.hash.replace('#', '');
        if ((h && h !== 'home') || !main.firstElementChild || document.documentElement.classList.contains('cl-filling')) return;
        var html = main.innerHTML;
        t = setTimeout(function () {
          if (main.innerHTML !== html || main.getAnimations({ subtree: true }).some(busy)) { if (++tries < 10) t = setTimeout(look, 900); return; }
          if (html.length > 400000) return;
          var v = JSON.stringify({ html: html, w: innerWidth, h: innerHeight });
          try { if (localStorage.getItem(SK) !== v) localStorage.setItem(SK, v); } catch (e) { /* no room: no copy */ }
        }, 900);
      };
      t = setTimeout(look, 1500);
    };
    // drawn before this ran (the site draws at once) or redrawn later: either way the settled home is kept
    new MutationObserver(watch).observe(main, { childList: true });
    if (main.firstElementChild) watch();
  }
  function fillSubj() {
    var main = document.getElementById('main'), g = null, root = document.documentElement;
    if (!main) return false;
    if (main.firstElementChild) return true; // drawn already (it came ready, or it draws at once)
    var h = location.hash.replace('#', '');
    if (h && h !== 'home') return false;
    try { g = JSON.parse(localStorage.getItem(SK)); } catch (e) { g = null; }
    if (!g || !g.html || g.w !== innerWidth || Math.abs(g.h - innerHeight) > 40) return false;
    main.innerHTML = g.html; root.classList.add('cl-filling');
    var mo = new MutationObserver(function () { root.classList.remove('cl-filling'); mo.disconnect(); });
    mo.observe(main, { childList: true });
    return true;
  }
  if (mySubj) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', keepSubj); else keepSubj(); }

  var ours = function (url) { return onCave ? !!(langOf(url) || subjOf(url)) : isCave(url); };
  var dir = onCave ? ['cl-fwd', 'cl-back'] : ['cl-back', 'cl-fwd']; // [leaving, arriving]: forward is cave → a site
  // leaving
  addEventListener('pageswap', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    if (!ours(e.activation && e.activation.entry && e.activation.entry.url)) { vt.skipTransition(); return; }
    vt.types.add('cl'); vt.types.add(dir[0]);
    if (onCave) try { sessionStorage.setItem('cl-paper', getComputedStyle(document.body).background); } catch (err) {}
    if (dir[0] === 'cl-back' && document.body) { var f = document.createElement('i'); f.id = 'cl-frame'; f.className = 'cl-frame'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); vt.finished.finally(function () { f.remove(); }); }
  });
  // arriving: the page must be drawn already (cave draws its board before the first frame; lang has its copy)
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition; if (!vt) { if (window.__clCalm) window.__clCalm(); return; }
    var act = window.navigation && navigation.activation;
    if (!document.body || !ours(act && act.from && act.from.url)) { vt.skipTransition(); return; }
    var home = onCave && document.getElementById('home'), root = document.documentElement;
    var until = vt.finished.catch(function () {});
    var drawn = onCave ? !!(home && !home.hidden) : mySubj ? fillSubj() : (ghost(until) || !!document.querySelector('#app .card.top'));
    if (mySubj) note('reveal main=' + !!(document.getElementById('main') || {}).firstElementChild + ' drawn=' + drawn);
    var calm = function () { if (window.__clCalm) setTimeout(window.__clCalm, 30); };
    until.then(calm);
    if (!drawn) { vt.skipTransition(); return; }
    // cave's own entrance (cards rising, bars growing) is not played: the page turns in finished
    if (home) home.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (err) {} });
    // a subject site: its entrances are done at once, its endless motions wait, and whatever it draws while the card
    // flies (its cloud progress coming in) comes finished too, so the flying picture of it is never redrawn
    if (mySubj && document.getAnimations) {
      // only the page's own animations: the transition's own (on its ::view-transition pictures) must run (finishing them
      // too ended the card's flight at once, 2026-12-15)
      var pend = false, done = function () { pend = false; document.body.getAnimations({ subtree: true }).forEach(function (a) { var e = a.effect, t = e && e.getComputedTiming && e.getComputedTiming(); if (!t || t.iterations === Infinity || (e.pseudoElement && /view-transition/.test(e.pseudoElement))) return; try { a.finish(); } catch (err) {} }); };
      done();
      // looked at once a frame at most (getAnimations is not free)
      var mm = new MutationObserver(function () { if (!pend) { pend = true; requestAnimationFrame(done); } }); mm.observe(document.body, { childList: true, subtree: true });
      until.then(function () { mm.disconnect(); });
    }
    vt.types.add('cl'); vt.types.add(dir[1]);
    var shine = null;
    var paper = document.createElement('style');
    try { paper.textContent = T + '::view-transition{background:' + ((!onCave && sessionStorage.getItem('cl-paper')) || getComputedStyle(document.body).background) + '}'; document.head.appendChild(paper); } catch (err) {}
    var frame = null;
    if (dir[1] === 'cl-fwd') {
      shine = document.createElement('i'); shine.id = 'cl-shine'; if (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) shine.className = 'dk'; shine.setAttribute('aria-hidden', 'true'); document.body.appendChild(shine);
      frame = document.createElement('i'); frame.id = 'cl-frame'; frame.className = 'cl-frame'; frame.setAttribute('aria-hidden', 'true'); document.body.appendChild(frame);
    }
    until.then(function () { if (shine) shine.remove(); if (frame) frame.remove(); paper.remove(); });
  });
})();
