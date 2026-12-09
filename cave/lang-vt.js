/* The way between the club (bedarev.com/cave/) and lang (bedarev.com/l/<language>/), 2026-12-08.
   cave and lang are drawn in one style, so nothing is laid over them: the grid paper stays where it is and the language
   you open becomes its page. Its row in cave's lang tile turns into the lang page: the row's ring into the words ring, its
   hours into TOTAL, its name into the title above, the tile's month of bars into lang's year of days. One after the
   other, never both pages at once: the page you leave melts into the bare paper where it stands (0.2 s), the pieces cross
   it (0.62 s), the other page's cards rise onto it. Back is the same way reversed. A cross-document view transition,
   transform and opacity only. Rejected before (don't redo): a word flood, a stretched tile with a crossfade, the page
   taken apart, a plain scale and fade, a 3D cube; the two pages crossfading over each other («каша»).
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
    '.cl-n{display:inline-block}\n' +
    // lang's light paper is cave's own: the same grid with the same white light in the middle (the owner's wish, 2026-12-08)
    (myLang ? 'html[data-theme="light"] body{background:radial-gradient(ellipse 52% 60% at 50% 48%,#fff 50%,rgba(255,255,255,0) 100%) fixed,linear-gradient(var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,var(--bg)}\n' : '') +
    '#cl-ghost{position:absolute;left:0;right:0;z-index:1;pointer-events:none}#cl-ghost,#cl-ghost *{animation:none!important;transition:none!important}\n' +
    'html.cl-ghosting #app{visibility:hidden}\n' +
    T + ' nav{view-transition-name:none!important}\n' +
    // one after the other, never both at once: the page left melts into the bare grid paper (the same on both pages, laid
    // under the transition), the pieces cross it, then the other page settles on it
    T + '::view-transition{background:var(--cl-paper,transparent)}\n' +
    T + '::view-transition-group(root){animation:none}\n' +
    T + '::view-transition-image-pair(root){isolation:auto}\n' +
    T + '::view-transition-old(root){animation:cl-hide .2s cubic-bezier(.4,0,1,1) both;mix-blend-mode:normal}\n' +
    T + '::view-transition-new(root){animation:cl-show .34s cubic-bezier(.2,.8,.2,1) .17s both;mix-blend-mode:normal}\n' +
    // the pieces that become each other
    T + '::view-transition-group(*.cl-fly){z-index:3;animation-duration:.62s;animation-timing-function:cubic-bezier(.32,.72,0,1)}\n' +
    T + '::view-transition-old(*.cl-fly){animation:cl-fo .62s linear both}\n' +
    T + '::view-transition-new(*.cl-fly){animation:cl-fi .62s linear both}\n' +
    // the other page's cards
    T + '::view-transition-group(*.cl-rise){z-index:1}\n' +
    T + '::view-transition-new(*.cl-rise){animation:cl-up .55s cubic-bezier(.2,.8,.2,1) both}\n' +
    [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return T + '::view-transition-new(cl-r' + i + '){animation-delay:' + (130 + i * 40) + 'ms}'; }).join('\n') + '\n' +
    '@keyframes cl-hide{to{opacity:0}}' + '@keyframes cl-show{from{opacity:0}}\n' +
    '@keyframes cl-fo{0%{opacity:1}28%,100%{opacity:0}}\n' +
    '@keyframes cl-fi{0%{opacity:0}30%,100%{opacity:1}}\n' +
    '@keyframes cl-up{from{opacity:0;transform:translateY(14px)}}\n' +
    '@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}';
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  // the pieces of each page: fly = the same thing on both pages, rise = this page's other cards (only when arriving)
  var vis = function (el) { return !!el && el.getClientRects().length > 0; };
  function caveParts(lang) {
    var home = document.getElementById('home');
    var tile = home && !home.hidden && home.querySelector('.site.lang');
    if (!tile) return null;
    var row = [].filter.call(tile.querySelectorAll('a.r[href]'), function (a) { return langOf(a.href) === lang; })[0];
    if (!row) return null;
    var sm = row.querySelector('.v small');
    if (sm && !sm.querySelector('.cl-n')) sm.innerHTML = sm.innerHTML.replace(/^\s*([\d.,]+)/, '<span class="cl-n">$1</span>');
    return {
      fly: { ring: row.querySelector('.mr'), name: row.querySelector('.n'), total: sm && sm.querySelector('.cl-n'), act: tile.querySelector('.bars') },
      rise: [].slice.call(home.querySelectorAll('.hello, .board > .tile, .foot'))
    };
  }
  function langParts(root) {
    var top = (root || document.getElementById('app') || document).querySelector('.card.top');
    if (!top) return null;
    var ring = top.querySelector('.ring svg'), fr = top.querySelectorAll('.frac'), total = fr[1] && fr[1].querySelector('.num');
    if (!ring || !total) return null;
    return {
      fly: { ring: ring, name: document.querySelector('nav .brand'), total: total, act: top.querySelector('.cal2') },
      rise: [].slice.call((root || document.getElementById('app') || document).querySelectorAll('.card.top, .card.plan'))
    };
  }

  /* lang draws its home only when its data has come (a moment after the first frame), unless cave had it loaded ahead.
     For that moment it shows its home as it was last drawn on this device (kept here, about 11 KB a language), still,
     over the real one; when the real one has come and settled, the copy is taken away. */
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
  function ghost(vt) {
    var g = null, app = document.getElementById('app');
    try { g = JSON.parse(localStorage.getItem(GK)); } catch (e) { g = null; }
    if (!app || !g || !g.html || g.w !== innerWidth || Math.abs(g.h - innerHeight) > 40 || g.theme !== (document.documentElement.dataset.theme || '')) return null;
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
    return m;
  }
  if (myLang) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', keepHome); else keepHome(); }

  var named = [];
  function name(p, arriving) {
    Object.keys(p.fly).forEach(function (k) {
      var el = p.fly[k]; if (!vis(el)) return;
      el.style.viewTransitionName = 'cl-' + k; el.style.viewTransitionClass = 'cl-fly'; named.push(el);
    });
    if (arriving) p.rise.filter(vis).slice(0, 8).forEach(function (el, i) {
      el.style.viewTransitionName = 'cl-r' + (i + 1); el.style.viewTransitionClass = 'cl-rise'; named.push(el);
    });
  }
  function unname() {
    named.forEach(function (el) { el.style.viewTransitionName = ''; el.style.viewTransitionClass = ''; });
    named = []; document.documentElement.classList.remove('cl-on'); document.documentElement.style.removeProperty('--cl-paper');
  }

  // leaving
  addEventListener('pageswap', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var to = e.activation && e.activation.entry && e.activation.entry.url;
    var lang = onCave ? langOf(to) : (isCave(to) ? myLang : null);
    var p = lang && (onCave ? caveParts(lang) : langParts());
    if (!p) { vt.skipTransition(); return; }
    name(p, false); vt.types.add('cl');
    vt.finished.finally(unname);
  });
  // arriving (the page must be drawn already: cave draws its board before the first frame, lang is prerendered from cave)
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var act = window.navigation && navigation.activation, from = act && act.from && act.from.url;
    var lang = onCave ? langOf(from) : (isCave(from) ? myLang : null);
    var p = lang && (onCave ? caveParts(lang) : langParts(ghost(vt)));
    if (!p) { vt.skipTransition(); return; }
    document.documentElement.classList.add('cl-on');
    // cave's own entrance (cards rising, bars growing) is already done: the transition brings its cards in
    var home = onCave && document.getElementById('home');
    if (home) home.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (err) {} });
    // the bare paper under the transition: this page's own ground, without anything on it
    try { document.documentElement.style.setProperty('--cl-paper', getComputedStyle(document.body).background); } catch (err) {}
    name(p, true); vt.types.add('cl');
    vt.finished.finally(unname);
    // test only (127.0.0.1): sessionStorage cl-slow = how many times slower, to look at it frame by frame
    var slow = location.hostname === '127.0.0.1' && +sessionStorage.getItem('cl-slow');
    if (slow) vt.ready.then(function () { document.getAnimations().forEach(function (a) { a.playbackRate = 1 / slow; }); });
  });
})();
