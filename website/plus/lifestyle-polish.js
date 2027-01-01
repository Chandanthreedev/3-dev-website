/* 3 DEV Lifestyle visual polish: scopes masonry-style card presentation to the Lifestyle tab. */
(function () {
  'use strict';
  var previous = window.__d3nav;
  function apply(tab) {
    document.documentElement.classList.toggle('d3-lifestyle-active', tab === 'lifestyle');
  }
  window.__d3nav = function (tab, setTab) {
    if (previous) previous(tab, setTab);
    apply(tab);
    if (tab === 'lifestyle') {
      requestAnimationFrame(function () { apply(tab); });
    }
  };
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      document.documentElement.classList.toggle('d3-lifestyle-active', document.documentElement.classList.contains('d3-lifestyle-active'));
    }
  });
})();
