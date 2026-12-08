/* The way between the club (bedarev.com/cave/) and lang, 2026-12-08: a cube. cave and this page are two faces of one cube
   that turns (a cross-document view transition, transform and opacity only); the same rules live in cave/index.html and
   math/assets/siteswitch.js. Only the way to and from cave is animated: the other ways out of lang stay as they were.
   Kept apart from app.js / app.css on purpose (lang's own code is not touched). */
(function () {
  var css = "@view-transition{navigation:auto}\nhtml.cube-vt nav{view-transition-name:none!important}\n" + "html:active-view-transition-type(cube-fwd)::view-transition,html:active-view-transition-type(cube-back)::view-transition{background:#040506}\nhtml:active-view-transition-type(cube-fwd)::view-transition-group(root),html:active-view-transition-type(cube-back)::view-transition-group(root){animation:none}\nhtml:active-view-transition-type(cube-fwd)::view-transition-image-pair(root),html:active-view-transition-type(cube-back)::view-transition-image-pair(root){isolation:auto}\nhtml:active-view-transition-type(cube-fwd)::view-transition-old(root),html:active-view-transition-type(cube-fwd)::view-transition-new(root),html:active-view-transition-type(cube-back)::view-transition-old(root),html:active-view-transition-type(cube-back)::view-transition-new(root){mix-blend-mode:normal;backface-visibility:hidden;will-change:transform,opacity;animation-duration:.78s;animation-timing-function:cubic-bezier(.66,0,.3,1);animation-fill-mode:both}\nhtml:active-view-transition-type(cube-fwd)::view-transition-old(root){animation-name:cubeOutL}\nhtml:active-view-transition-type(cube-fwd)::view-transition-new(root){animation-name:cubeInR}\nhtml:active-view-transition-type(cube-back)::view-transition-old(root){animation-name:cubeOutR}\nhtml:active-view-transition-type(cube-back)::view-transition-new(root){animation-name:cubeInL}\n@keyframes cubeOutL{0%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(0) translateZ(50vw);opacity:1}50%{transform:perspective(1500px) translateZ(-9vw) translateZ(-50vw) rotateY(-45deg) translateZ(50vw);opacity:.72}100%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(-90deg) translateZ(50vw);opacity:.2}}\n@keyframes cubeInR{0%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(90deg) translateZ(50vw);opacity:.2}50%{transform:perspective(1500px) translateZ(-9vw) translateZ(-50vw) rotateY(45deg) translateZ(50vw);opacity:.72}100%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(0) translateZ(50vw);opacity:1}}\n@keyframes cubeOutR{0%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(0) translateZ(50vw);opacity:1}50%{transform:perspective(1500px) translateZ(-9vw) translateZ(-50vw) rotateY(45deg) translateZ(50vw);opacity:.72}100%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(90deg) translateZ(50vw);opacity:.2}}\n@keyframes cubeInL{0%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(-90deg) translateZ(50vw);opacity:.2}50%{transform:perspective(1500px) translateZ(-9vw) translateZ(-50vw) rotateY(-45deg) translateZ(50vw);opacity:.72}100%{transform:perspective(1500px) translateZ(0) translateZ(-50vw) rotateY(0) translateZ(50vw);opacity:1}}";
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var reduced = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var isCave = function (u) { try { return /\/cave\/$/.test(new URL(u, location.href).pathname); } catch (e) { return false; } };
  var root = document.documentElement;
  addEventListener('pageswap', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var to = e.activation && e.activation.entry && e.activation.entry.url;
    if (to && isCave(to) && !reduced()) root.classList.add('cube-vt'); else vt.skipTransition();
  });
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition; if (!vt) return;
    var a = window.navigation && navigation.activation, from = (a && a.from && a.from.url) || document.referrer;
    if (!from || !isCave(from) || reduced()) { vt.skipTransition(); return; }
    root.classList.add('cube-vt'); vt.types.add('cube-fwd');
    vt.finished.finally(function () { root.classList.remove('cube-vt'); });
  });
  addEventListener('pageshow', function (e) { if (e.persisted) root.classList.remove('cube-vt'); });
})();
