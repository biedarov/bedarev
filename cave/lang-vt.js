/* The way between the club (bedarev.com/cave/) and its sites, lang (bedarev.com/l/<language>/) and the subject sites
   (bedarev.com/math/app|applied|biology/), one way for all (the owner), 2026-12-09: a card that lands.
   The owner's brief (2026-12-09): no fading at all; lang grows out of the middle of the screen as a card in a fine frame
   (an ink line, a white mat, a second line, a soft shadow), a touch too far, then settles back and its corners and frame
   go as it becomes the page; a glint of light runs over it in flight. cave under it leans a little toward its lower left
   corner and steps back, covered, never faded. Back: lang shrinks into its framed card and goes into the middle while
   cave straightens up under it. The club's paper lies under it all.
   A cross-document view transition: two pictures of the pages and one glint, transform, opacity, corners and shadow only.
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
  if (!onCave && !myLang && !mySubj) return;
  var slow = (location.hostname === '127.0.0.1' && +sessionStorage.getItem('cl-slow')) || 1;

  var D = function (x) { return (x * slow) + 's'; };
  var T = 'html:active-view-transition-type(cl)', F = 'html:active-view-transition-type(cl-fwd)', B = 'html:active-view-transition-type(cl-back)';
  var P = 'perspective(1600px) ';
  /* The card's frame: a fine ink line, a white mat, a second fine line, and its shadow; every width is set before the
     card's scale, so it is drawn wider while the card is small and reads the same as it grows. */
  var FR = function (k, sh) {
    return '0 0 0 ' + k + 'px rgba(11,12,14,.55),0 0 0 ' + (k * 7) + 'px rgba(255,255,255,.96),0 0 0 ' + (k * 8) + 'px rgba(11,12,14,.14),0 ' + (k * 30) + 'px ' + (k * 80) + 'px -' + (k * 20) + 'px rgba(20,22,30,' + sh + ')';
  };
  var FR0 = '0 0 0 0 rgba(11,12,14,0),0 0 0 0 rgba(255,255,255,0),0 0 0 0 rgba(11,12,14,0),0 0 0 0 rgba(20,22,30,0)';
  // lang grows out of the middle as a framed card, a touch too far, then settles back and becomes the page (no fading)
  var CARD = '0%{transform:' + P + 'rotateX(6deg) scale(.16);border-radius:150px;box-shadow:' + FR(6, .35) + '}' +
    '62%{transform:' + P + 'rotateX(0) scale(1.03);border-radius:26px;box-shadow:' + FR(1, .3) + '}' +
    '100%{transform:' + P + 'rotateX(0) scale(1);border-radius:0;box-shadow:' + FR0 + '}';
  // cave under it leans a little toward its lower left corner and steps back (it is covered, never faded)
  var AWAY = '0%{transform:' + P + 'translate(0,0) rotateX(0) rotateY(0) scale(1)}' +
    '100%{transform:' + P + 'translate(-2%,3%) rotateX(-6deg) rotateY(-8deg) scale(.92)}';
  var css = '@view-transition{navigation:auto}\n' +
    // lang's light paper is cave's own: the same grid with the same white light in the middle (the owner's wish, 2026-12-08)
    (myLang ? 'html[data-theme="light"] body{background:radial-gradient(ellipse 52% 60% at 50% 48%,#fff 50%,rgba(255,255,255,0) 100%) fixed,linear-gradient(var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,var(--bg)}\n' : '') +
    '#cl-ghost{position:absolute;left:0;right:0;z-index:1;pointer-events:none}#cl-ghost,#cl-ghost *{animation:none!important;transition:none!important}\n' +
    'html.cl-ghosting #app{visibility:hidden}\n' +
    // the glint: a band of light over the card, an element of the arriving page moving with it
    '#cl-shine{position:fixed;left:0;top:0;width:100vw;height:100vh;overflow:hidden;pointer-events:none;z-index:2147483000;view-transition-name:cl-shine;contain:strict}\n' +
    '#cl-shine i{position:absolute;top:-20%;bottom:-20%;left:0;width:34%;background:linear-gradient(100deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.55) 46%,rgba(255,255,255,.9) 50%,rgba(255,255,255,.55) 54%,rgba(255,255,255,0) 100%);transform:translateX(-120%) skewX(-14deg);animation:cl-glint ' + D(.6) + ' cubic-bezier(.45,0,.25,1) ' + D(.16) + ' both}\n' +
    '@keyframes cl-glint{to{transform:translateX(330%) skewX(-14deg)}}\n' +
    T + ' *{view-transition-name:none!important}\n' + T + ' #cl-shine{view-transition-name:cl-shine!important}\n' +
    'html.cl-filling #main *{animation:none!important;transition:none!important}\n' +
    T + '::view-transition{background:var(--cl-paper,transparent)}\n' +
    T + '::view-transition-group(root){animation:none}\n' +
    T + '::view-transition-image-pair(root){isolation:auto}\n' +
    T + '::view-transition-old(root),' + T + '::view-transition-new(root){mix-blend-mode:normal;animation-fill-mode:both;transform-origin:50% 50%;backface-visibility:hidden}\n' +
    T + '::view-transition-group(cl-shine){animation:none;z-index:4}\n' +
    // forward: cave leans away under lang, lang grows out of the middle; the glint rides on the card
    F + '::view-transition-old(root){animation-name:clAway;animation-duration:' + D(.9) + ';animation-timing-function:cubic-bezier(.3,0,.2,1)}\n' +
    F + '::view-transition-new(root),' + F + '::view-transition-new(cl-shine){animation-name:clCard;animation-duration:' + D(.9) + ';animation-timing-function:cubic-bezier(.2,.85,.25,1)}\n' +
    F + '::view-transition-new(cl-shine){box-shadow:none!important}\n' +
    // back: lang shrinks into its framed card and goes into the middle; cave straightens up under it
    B + '::view-transition-old(root){z-index:1;animation-name:clShrink;animation-duration:' + D(.7) + ';animation-timing-function:cubic-bezier(.55,0,.75,.2)}\n' +
    B + '::view-transition-new(root){animation-name:clBack;animation-duration:' + D(.75) + ';animation-timing-function:cubic-bezier(.3,0,.2,1)}\n' +
    '@keyframes clAway{' + AWAY + '}\n' +
    '@keyframes clCard{' + CARD + '}\n' +
    '@keyframes clShrink{0%{transform:' + P + 'scale(1);border-radius:0;box-shadow:' + FR0 + '}' +
      '30%{transform:' + P + 'scale(.97);border-radius:26px;box-shadow:' + FR(1, .3) + '}' +
      '100%{transform:' + P + 'rotateX(6deg) scale(.04);border-radius:150px;box-shadow:' + FR(6, .35) + '}}\n' +
    '@keyframes clBack{from{transform:' + P + 'translate(-2%,3%) rotateX(-6deg) rotateY(-8deg) scale(.92)}}\n' +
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
    if (!app || !g || !g.html || g.w !== innerWidth || Math.abs(g.h - innerHeight) > 40 || g.theme !== (document.documentElement.dataset.theme || '')) return false;
    var m = document.createElement('main');
    m.id = 'cl-ghost'; m.className = 'home'; m.setAttribute('aria-hidden', 'true'); m.style.top = g.top + 'px';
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
    new MutationObserver(function () {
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
    }).observe(main, { childList: true });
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
  });
  // arriving: the page must be drawn already (cave draws its board before the first frame; lang has its copy)
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var act = window.navigation && navigation.activation;
    if (!document.body || !ours(act && act.from && act.from.url)) { vt.skipTransition(); return; }
    var home = onCave && document.getElementById('home');
    var until = vt.finished.catch(function () {});
    var drawn = onCave ? !!(home && !home.hidden) : mySubj ? fillSubj() : (ghost(until) || !!document.querySelector('#app .card.top'));
    if (mySubj) note('reveal main=' + !!(document.getElementById('main') || {}).firstElementChild + ' drawn=' + drawn);
    if (!drawn) { vt.skipTransition(); return; }
    // cave's own entrance (cards rising, bars growing) is not played: the page turns in finished
    if (home) home.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (err) {} });
    vt.types.add('cl'); vt.types.add(dir[1]);
    var root = document.documentElement, shine = null;
    try { root.style.setProperty('--cl-paper', getComputedStyle(document.body).background); } catch (err) {}
    if (dir[1] === 'cl-fwd') {
      shine = document.createElement('div'); shine.id = 'cl-shine'; shine.setAttribute('aria-hidden', 'true');
      shine.appendChild(document.createElement('i')); document.body.appendChild(shine);
    }
    until.then(function () { if (shine) shine.remove(); root.style.removeProperty('--cl-paper'); });
  });
})();
