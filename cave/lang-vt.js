/* The way between the club (bedarev.com/cave/) and lang (bedarev.com/l/<language>/), 2026-12-09: lang lifts in.
   cave never moves (the owner: only lang moves, in 3D, not flat, and nothing black). Going in, lang's page lifts off the
   desk in front of cave: it comes up from below, leaning back in depth, and lays itself flat over cave. Going back, lang
   leans back and sinks away, and cave is there under it, just as it was left.
   A cross-document view transition: one picture of lang's page in perspective, transform and opacity only.
   Rejected (don't redo): a word flood, a stretched tile with a crossfade, the page taken apart, a plain scale and fade,
   a 3D cube, the two pages crossfading («каша»), small pieces flying to their places («мусор»), the whole page sliding as
   one sheet («паверпоинт»), cave's cards reshaping into lang's, a hairline opening the page, the sites' page turn over
   black (both pages moving).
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
  var slow = (location.hostname === '127.0.0.1' && +sessionStorage.getItem('cl-slow')) || 1;

  var D = function (x) { return (x * slow) + 's'; };
  var T = 'html:active-view-transition-type(cl)', F = 'html:active-view-transition-type(cl-fwd)', B = 'html:active-view-transition-type(cl-back)';
  var P = 'perspective(1500px) ';
  var css = '@view-transition{navigation:auto}\n' +
    // lang's light paper is cave's own: the same grid with the same white light in the middle (the owner's wish, 2026-12-08)
    (myLang ? 'html[data-theme="light"] body{background:radial-gradient(ellipse 52% 60% at 50% 48%,#fff 50%,rgba(255,255,255,0) 100%) fixed,linear-gradient(var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,var(--bg)}\n' : '') +
    '#cl-ghost{position:absolute;left:0;right:0;z-index:1;pointer-events:none}#cl-ghost,#cl-ghost *{animation:none!important;transition:none!important}\n' +
    'html.cl-ghosting #app{visibility:hidden}\n' +
    T + ' nav{view-transition-name:none!important}\n' +
    T + '::view-transition-group(root){animation:none}\n' +
    T + '::view-transition-image-pair(root){isolation:auto;perspective:none}\n' +
    T + '::view-transition-old(root),' + T + '::view-transition-new(root){mix-blend-mode:normal;animation-fill-mode:both;transform-origin:50% 0;backface-visibility:hidden}\n' +
    // cave stays as it is under lang; lang is the one sheet that moves
    F + '::view-transition-old(root){animation:none}\n' +
    F + '::view-transition-new(root){animation-name:clLift;animation-duration:' + D(.82) + ';animation-timing-function:cubic-bezier(.2,.8,.2,1)}\n' +
    B + '::view-transition-new(root){animation:none}\n' +
    B + '::view-transition-old(root){z-index:1;animation-name:clSink;animation-duration:' + D(.62) + ';animation-timing-function:cubic-bezier(.6,0,.8,.4)}\n' +
    // never see-through: lang comes from below the screen whole and opaque, and leaves the same way
    '@keyframes clLift{0%{transform:' + P + 'translateY(108vh) rotateX(38deg) scale(.9);box-shadow:0 -30px 90px -40px rgba(30,32,40,.22)}' +
      '100%{transform:' + P + 'translateY(0) rotateX(0) scale(1);box-shadow:0 -30px 90px -40px rgba(30,32,40,0)}}\n' +
    '@keyframes clSink{0%{transform:' + P + 'translateY(0) rotateX(0) scale(1);box-shadow:0 -30px 90px -40px rgba(30,32,40,0)}' +
      '100%{transform:' + P + 'translateY(108vh) rotateX(38deg) scale(.9);box-shadow:0 -30px 90px -40px rgba(30,32,40,.22)}}\n' +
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

  var ours = function (url) { return onCave ? !!langOf(url) : isCave(url); };
  var dir = onCave ? ['cl-fwd', 'cl-back'] : ['cl-back', 'cl-fwd']; // [leaving, arriving]: forward is cave → lang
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
    var drawn = onCave ? !!(home && !home.hidden) : (ghost(until) || !!document.querySelector('#app .card.top'));
    if (!drawn) { vt.skipTransition(); return; }
    // cave's own entrance (cards rising, bars growing) is not played: the page turns in finished
    if (home) home.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (err) {} });
    vt.types.add('cl'); vt.types.add(dir[1]);
  });
})();
