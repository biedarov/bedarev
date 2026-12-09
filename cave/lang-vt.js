/* The way between the club (bedarev.com/cave/) and lang (bedarev.com/l/<language>/), 2026-12-09: one sheet.
   cave and lang are drawn on the same grid paper, so they are two parts of one long sheet, lang below cave. Going to lang
   the whole of cave rides up off the screen and lang comes up from below with it, in one piece, as if the page were
   scrolled; the paper itself stays (it is fixed on both pages, as when you scroll cave). Back, the sheet rides down.
   A cross-document view transition: two whole-page layers moving, nothing else (transform only).
   Rejected before (don't redo): a word flood, a stretched tile with a crossfade, the page taken apart, a plain scale and
   fade, a 3D cube, the two pages crossfading («каша»), small pieces flying to their places («мусор»).
   One file for both pages (cave loads it, and each lang page loads it after its app.css): lang's own code is not touched,
   and every other way out of either page stays as it was. It also gives lang's light theme cave's paper (the owner's
   wish). Test only, on 127.0.0.1: sessionStorage cl-slow = how many times slower. */
(function () {
  var LANGS = { mandarin: 1, german: 1, japanese: 1 };
  var path = function (u) { try { return new URL(u, location.href).pathname; } catch (e) { return ''; } };
  var langOf = function (u) { var m = path(u).match(/^\/l\/([a-z]+)\//); return m && LANGS[m[1]] ? m[1] : null; };
  var isCave = function (u) { return /^\/cave\//.test(path(u)); };
  var onCave = isCave(location.href), myLang = langOf(location.href);
  if (!onCave && !myLang) return;

  var T = 'html:active-view-transition-type(cl)';
  var css = '@view-transition{navigation:auto}\n' +
    // lang's light paper is cave's own: the same grid with the same white light in the middle (the owner's wish, 2026-12-08)
    (myLang ? 'html[data-theme="light"] body{background:radial-gradient(ellipse 52% 60% at 50% 48%,#fff 50%,rgba(255,255,255,0) 100%) fixed,linear-gradient(var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,var(--bg)}\n' : '') +
    '#cl-ghost{position:absolute;left:0;right:0;z-index:1;pointer-events:none}#cl-ghost,#cl-ghost *{animation:none!important;transition:none!important}\n' +
    'html.cl-ghosting #app{visibility:hidden}\n' +
    // the pages are taken without their paper; the paper lies under the transition and does not move
    'html.cl-sheet,html.cl-sheet body{background:transparent!important}\n' +
    T + ' nav{view-transition-name:none!important}\n' +
    T + '::view-transition{background:var(--cl-paper,transparent)}\n' +
    T + '::view-transition-group(root){animation:none}\n' +
    T + '::view-transition-image-pair(root){isolation:auto}\n' +
    T + '::view-transition-old(root),' + T + '::view-transition-new(root){mix-blend-mode:normal;animation-duration:.74s;animation-timing-function:cubic-bezier(.7,0,.22,1);animation-fill-mode:both;will-change:transform}\n' +
    'html:active-view-transition-type(cl-down)::view-transition-old(root){animation-name:cl-off-up}\n' +
    'html:active-view-transition-type(cl-down)::view-transition-new(root){animation-name:cl-on-up}\n' +
    'html:active-view-transition-type(cl-up)::view-transition-old(root){animation-name:cl-off-down}\n' +
    'html:active-view-transition-type(cl-up)::view-transition-new(root){animation-name:cl-on-down}\n' +
    '@keyframes cl-off-up{to{transform:translateY(-100vh)}}@keyframes cl-on-up{from{transform:translateY(100vh)}}\n' +
    '@keyframes cl-off-down{to{transform:translateY(100vh)}}@keyframes cl-on-down{from{transform:translateY(-100vh)}}\n' +
    '@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}';
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* lang draws its home only when its data has come (a moment after the first frame), unless cave had it loaded ahead.
     So that it does not ride in empty, it rides in as it was last drawn on this device (kept here, about 12 KB a
     language), still, over the real one; when the real one has come and settled, the copy is taken away. */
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
          try { if (localStorage.getItem(GK) !== v) localStorage.setItem(GK, v); } catch (e) { /* no room: no copy, lang just rides in as it is */ }
        }, 900);
      };
      t = setTimeout(look, 1500);
    }).observe(app, { childList: true });
  }
  function ghost(vt) {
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
        Promise.all(app.getAnimations({ subtree: true }).map(function (a) { return a.finished.catch(function () {}); }).concat([vt.finished.catch(function () {})])).then(function () { setTimeout(drop, 250); });
      }, 60);
      return true;
    };
    if (!ready()) { var mo = new MutationObserver(function () { if (ready()) mo.disconnect(); }); mo.observe(app, { childList: true }); }
    vt.finished.catch(function () {}).then(function () { setTimeout(drop, 8000); });
    return true;
  }
  if (myLang) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', keepHome); else keepHome(); }

  // the way this navigation goes: down the sheet to lang, up it to cave (null: not ours)
  var dirTo = function (url) { return onCave ? (langOf(url) ? 'cl-down' : null) : (isCave(url) ? 'cl-up' : null); };
  var dirFrom = function (url) { return onCave ? (langOf(url) ? 'cl-up' : null) : (isCave(url) ? 'cl-down' : null); };
  var bare = function () {
    var r = document.documentElement;
    try { r.style.setProperty('--cl-paper', getComputedStyle(document.body).background); } catch (err) {}
    r.classList.add('cl-sheet');
    return function () { r.classList.remove('cl-sheet'); r.style.removeProperty('--cl-paper'); };
  };

  // leaving
  addEventListener('pageswap', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var d = dirTo(e.activation && e.activation.entry && e.activation.entry.url);
    if (!d) { vt.skipTransition(); return; }
    vt.types.add('cl'); vt.types.add(d);
    vt.finished.finally(bare());
  });
  // arriving: the page must be drawn already (cave draws its board before the first frame; lang has its copy)
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var act = window.navigation && navigation.activation;
    var d = dirFrom(act && act.from && act.from.url);
    var home = onCave && document.getElementById('home');
    var drawn = onCave ? !!(home && !home.hidden) : (ghost(vt) || !!document.querySelector('#app .card.top'));
    if (!d || !drawn) { vt.skipTransition(); return; }
    // cave's own entrance (cards rising, bars growing) is already done: the page rides in finished
    if (home) home.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (err) {} });
    vt.types.add('cl'); vt.types.add(d);
    vt.finished.finally(bare());
    var slow = location.hostname === '127.0.0.1' && +sessionStorage.getItem('cl-slow');
    if (slow) vt.ready.then(function () { document.getAnimations().forEach(function (a) { a.playbackRate = 1 / slow; }); });
  });
})();
