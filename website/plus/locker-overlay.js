/* 3 DEV Locker overlay: injects a Privacy & Security section into Settings */
(function () {
  'use strict';
  var tab = 'home', setTab = null, injected = false;
  var prev = window.__d3nav;
  window.__d3nav = function (t, set) { if (prev) prev(t, set); tab = t; setTab = set; setTimeout(tick, 0); };

  function tick() {
    if (tab !== 'settings' || window.__dev3locked !== false) { injected = false; var stale = document.querySelector('.d3-privacy-section'); if (stale) stale.remove(); return; }
    var main = document.querySelector('main');
    if (!main || !main.isConnected) return;
    if (injected && document.querySelector('.d3-privacy-section')) return;
    var host = main.querySelector('[class*="max-w"]') || main;
    if (!host) return;
    var old = document.querySelector('.d3-privacy-section');
    if (old) old.remove();
    var section = document.createElement('div');
    section.className = 'd3-privacy-section';
    section.style.cssText = 'margin:16px 0;padding:16px;border-radius:16px;background:rgba(255,253,248,0.05);border:1px solid rgba(184,145,84,0.22);';
    var h = document.createElement('h3');
    h.textContent = 'Privacy & Security';
    h.style.cssText = 'color:#d4af63;font-weight:700;font-size:16px;margin:0 0 12px;';
    section.append(h);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '🔒 Open Personal Locker';
    btn.style.cssText = 'width:100%;padding:12px 16px;border-radius:12px;border:1px solid rgba(184,145,84,0.35);background:linear-gradient(135deg,rgba(218,184,112,0.15),rgba(218,184,112,0.05));color:#f5eee2;font-size:14px;font-weight:600;cursor:pointer;text-align:left;';
    btn.addEventListener('click', function () {
      if (setTab) { setTab('locker'); window.scrollTo(0, 0); }
    });
    section.append(btn);
    var desc = document.createElement('p');
    desc.textContent = 'Your private vault for sensitive records, documents and personal data.';
    desc.style.cssText = 'font-size:12px;color:#b6a895;margin:8px 0 0;';
    section.append(desc);
    if (window.D3Native && typeof window.D3Native.connected === 'function') {
      var integrations = document.createElement('button');
      integrations.type = 'button'; integrations.className = 'd3-settings-action';
      integrations.textContent = 'Connected Apps & Backup';
      integrations.addEventListener('click', function () { window.D3Native.connected(); });
      section.append(integrations);
    }
    host.append(section);
    injected = true;
  }
  setInterval(tick, 500);
  document.addEventListener('visibilitychange', tick);
})();
