/* The way between the club (bedarev.com/cave/) and lang (bedarev.com/l/<language>/), 2026-12-09: the cards rebuild.
   cave and lang are drawn in one style: white cards on the same grid paper. So the page does not go anywhere: its words
   melt off the cards, the empty cards themselves move and reshape into the other page's cards (cave's lang tile becomes
   lang's top card, the other tiles flow together into its plan card; back, they part again), and the other page's words
   come up in them. Only big shapes move; the paper stays.
   How: a cross-document view transition only melts the old page away (0.18 s) over the new one; the new page draws the
   cards itself (plain boxes in an overlay, starting at the old page's card places, which the old page leaves in
   localStorage as it goes) and moves them to its own cards, then shows itself in them. The boxes are real boxes, so their
   corners and shadows stay true while they reshape.
   Rejected before (don't redo): a word flood, a stretched tile with a crossfade, the page taken apart, a plain scale and
   fade, a 3D cube, the two pages crossfading («каша»), small pieces flying to their places («мусор»), the whole page
   sliding as one sheet («паверпоинт»).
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

  var T = 'html:active-view-transition-type(cl)';
  var css = '@view-transition{navigation:auto}\n' +
    // lang's light paper is cave's own: the same grid with the same white light in the middle (the owner's wish, 2026-12-08)
    (myLang ? 'html[data-theme="light"] body{background:radial-gradient(ellipse 52% 60% at 50% 48%,#fff 50%,rgba(255,255,255,0) 100%) fixed,linear-gradient(var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/46px 46px fixed,var(--bg)}\n' : '') +
    '#cl-ghost{position:absolute;left:0;right:0;z-index:1;pointer-events:none}#cl-ghost,#cl-ghost *{animation:none!important;transition:none!important}\n' +
    'html.cl-ghosting #app{visibility:hidden}\n' +
    // while the cards rebuild, the page shows only its paper and the boxes; then its words come up
    'html.cl-morph body>*:not(#cl-morph){visibility:hidden!important}\n' +
    '#cl-morph{position:fixed;inset:0;z-index:2147483000;pointer-events:none;contain:strict}\n' +
    '#cl-morph i{position:absolute;box-sizing:border-box;will-change:left,top,width,height}\n' +
    T + ' nav{view-transition-name:none!important}\n' +
    T + '::view-transition-group(root){animation:none}\n' +
    T + '::view-transition-image-pair(root){isolation:auto}\n' +
    T + '::view-transition-old(root){z-index:1;mix-blend-mode:normal;animation:cl-melt ' + (.18 * slow) + 's cubic-bezier(.4,0,1,1) both}\n' +
    T + '::view-transition-new(root){mix-blend-mode:normal;animation:none}\n' +
    '@keyframes cl-melt{to{opacity:0}}\n' +
    '@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}';
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* lang draws its home only when its data has come (a moment after the first frame), unless cave had it loaded ahead.
     So it arrives as it was last drawn on this device (kept here, about 12 KB a language), still, over the real one;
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
        Promise.all(app.getAnimations({ subtree: true }).map(function (a) { return a.finished.catch(function () {}); }).concat([until])).then(function () { setTimeout(drop, 250); });
      }, 60);
      return true;
    };
    if (!ready()) { var mo = new MutationObserver(function () { if (ready()) mo.disconnect(); }); mo.observe(app, { childList: true }); }
    until.then(function () { setTimeout(drop, 8000); });
    return m;
  }
  if (myLang) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', keepHome); else keepHome(); }

  // this page's cards, each with its role: L = cave's lang tile and lang's top card, P = every other card
  function cards(root) {
    var list = [];
    if (onCave) {
      var home = document.getElementById('home');
      if (!home || home.hidden) return null;
      [].forEach.call(home.querySelectorAll('.board > .tile'), function (el) { list.push({ el: el, role: el.classList.contains('lang') ? 'L' : 'P' }); });
    } else {
      var r = root || document.getElementById('app');
      var top = r && r.querySelector('.card.top'), plan = r && r.querySelector('.card.plan');
      if (!top || !plan) return null;
      list.push({ el: plan, role: 'P' }, { el: top, role: 'L' });
    }
    var out = list.map(function (c) {
      var b = c.el.getBoundingClientRect(), s = getComputedStyle(c.el);
      return { role: c.role, x: b.left, y: b.top, w: b.width, h: b.height, r: s.borderTopLeftRadius, bg: s.backgroundColor, bgi: s.backgroundImage, bd: s.borderTopColor, sh: s.boxShadow };
    }).filter(function (c) { return c.w > 0 && c.h > 0; });
    return out.some(function (c) { return c.role === 'L'; }) && out.some(function (c) { return c.role === 'P'; }) ? out : null;
  }

  // the boxes: from the old page's cards to this page's, then this page's words come up in them
  function rebuild(from, to, vt) {
    var root = document.documentElement, layer = document.createElement('div');
    layer.id = 'cl-morph'; layer.setAttribute('aria-hidden', 'true');
    var by = function (list, role) { return list.filter(function (c) { return c.role === role; })[0]; };
    // the side with more cards gives one box per card; boxes meeting in one card (or leaving one) overlap there
    var pairs = from.length >= to.length
      ? from.map(function (f) { return [f, by(to, f.role)]; })
      : to.map(function (t) { return [by(from, t.role), t]; });
    var seen = {};
    pairs.sort(function (a, b) { return (a[0].role === 'L') - (b[0].role === 'L'); });
    // the boxes move once the old page has melted off them
    var D = 600 * slow, W = 170 * slow, E = 'cubic-bezier(.65,0,.25,1)', anims = [];
    pairs.forEach(function (p) {
      var a = p[0], b = p[1], i = document.createElement('i');
      var key = from.length >= to.length ? b.role : a.role, extra = seen[key]; seen[key] = 1;
      i.style.cssText = 'left:' + a.x + 'px;top:' + a.y + 'px;width:' + a.w + 'px;height:' + a.h + 'px;border-radius:' + a.r + ';background-color:' + b.bg + ';background-image:' + b.bgi + ';border:1px solid ' + b.bd + ';box-shadow:' + a.sh;
      layer.appendChild(i);
      anims.push(i.animate([
        { left: a.x + 'px', top: a.y + 'px', width: a.w + 'px', height: a.h + 'px', borderRadius: a.r, boxShadow: a.sh },
        { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', borderRadius: b.r, boxShadow: b.sh }
      ], { duration: D, delay: W, easing: E, fill: 'both' }));
      // a second box on the same card fades as they meet (merging), or comes up as they part (splitting)
      if (extra) anims.push(i.animate(from.length >= to.length ? [{ opacity: 1 }, { opacity: 1, offset: .12 }, { opacity: 0, offset: .5 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .88 }, { opacity: 1 }], { duration: D, delay: W, fill: 'both' }));
    });
    document.body.appendChild(layer);
    root.classList.add('cl-morph');
    return new Promise(function (res) {
      var done = false, end = function () {
        if (done) return; done = true;
        root.classList.remove('cl-morph');
        // the words come up in the cards (by script: a class would restart the page's own entrance when taken off)
        var R = 300 * slow;
        [].forEach.call(document.body.children, function (el) { if (el !== layer && +getComputedStyle(el).opacity > 0) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: R, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
        layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: R, easing: 'ease', fill: 'both' }).finished.catch(function () {}).then(function () { layer.remove(); res(); });
      };
      Promise.all(anims.map(function (x) { return x.finished.catch(function () {}); })).then(end);
      setTimeout(end, 3000 * slow);
    });
  }

  // leaving: the cards' places go to the next page
  var dirOk = function (url) { return onCave ? !!langOf(url) : isCave(url); };
  addEventListener('pageswap', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var url = e.activation && e.activation.entry && e.activation.entry.url, c = dirOk(url) && cards();
    if (!c) { vt.skipTransition(); return; }
    try { localStorage.setItem('cl-cards', JSON.stringify({ t: Date.now(), w: innerWidth, h: innerHeight, cards: c })); } catch (err) { vt.skipTransition(); return; }
    vt.types.add('cl');
  });
  // arriving: the page must be drawn already (cave draws its board before the first frame; lang has its copy)
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var act = window.navigation && navigation.activation, from = act && act.from && act.from.url, got = null;
    try { got = JSON.parse(localStorage.getItem('cl-cards')); localStorage.removeItem('cl-cards'); } catch (err) { got = null; }
    var ok = document.body && dirOk(from) && got && Date.now() - got.t < 8000 && got.w === innerWidth && Math.abs(got.h - innerHeight) < 40;
    if (!ok) { vt.skipTransition(); return; }
    var home = onCave && document.getElementById('home');
    // cave's own entrance (cards rising, bars growing) is already done: its words simply come up
    if (home) home.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (err) {} });
    var settled, until = new Promise(function (res) { settled = res; });
    var g = onCave ? null : ghost(until), mine = cards(g);
    if (!mine) { settled(); vt.skipTransition(); return; }
    vt.types.add('cl');
    rebuild(got.cards, mine, vt).then(settled);
  });
})();
