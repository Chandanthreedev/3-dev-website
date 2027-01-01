/* The owner's cartoon character: layered artwork with a waving hand and a blink, plus the places it appears. */
(function () {
  'use strict';
  var BASE = '/toon/';
  var LOOKS = [
    { key: 'traditional', label: 'Mundu', hand: true, blink: true },
    { key: 'cafe', label: 'Paisley', hand: true, blink: true },
    { key: 'casual', label: 'Casual', hand: true, blink: true },
    { key: 'evening', label: 'Black kurta', hand: true, blink: true },
    { key: 'festive', label: 'Festive', hand: true, blink: true },
    { key: 'royal', label: 'Royal blue', hand: false, blink: true },
    { key: 'smart', label: 'Check shirt', hand: true, blink: false }
  ];
  var byKey = {}; LOOKS.forEach(function (l) { byKey[l.key] = l; });

  function img(src, cls, alt) {
    var i = document.createElement('img');
    i.src = BASE + src + '.webp'; i.alt = alt || ''; i.className = cls; i.draggable = false; i.decoding = 'async';
    return i;
  }
  /* One outfit for each part of the day. */
  function auto(hour) { return hour >= 5 && hour < 12 ? 'traditional' : hour >= 12 && hour < 17 ? 'cafe' : hour >= 17 && hour < 21 ? 'casual' : 'evening'; }

  function figure(key, alt) {
    var l = byKey[key] || byKey.traditional, box = document.createElement('span');
    box.className = 'tn av-custom'; box.setAttribute('data-look', l.key);
    box.append(img(l.key + (l.hand ? '-body' : ''), 'tn-body', alt || 'Your character'));
    if (l.hand) box.append(img(l.key + '-hand', 'tn-hand'));
    if (l.blink) box.append(img(l.key + '-blink', 'tn-blink'));
    return box;
  }
  function bust(key, cls) { return img(key + '-bust', 'tn-bust ' + (cls || ''), 'Your character'); }
  window.D3Toon = { LOOKS: LOOKS, auto: auto, figure: figure, bust: bust, scene: function (k) { return BASE + k + '-scene.webp'; } };

  /* ---------- places outside Home. Banners sit beside React's tree, never inside it. ---------- */
  var tab = 'home', banner = null, sig = '', lock = null;
  var prev = window.__d3nav;
  window.__d3nav = function (t, set) { if (prev) prev(t, set); tab = t; setTimeout(tick, 0); };

  function text(tag, value) { var n = document.createElement(tag); n.textContent = value; return n; }
  function build(key, title, line) {
    var b = document.createElement('aside'), words = document.createElement('div');
    b.className = 'tn-banner'; words.append(text('strong', title), text('p', line));
    b.append(bust(key), words); return b;
  }
  function content(s) {
    var name = String((s.settings || {}).ownerName || '').trim();
    if (tab === 'settings') return ['royal', name || 'Your profile', 'Your 3 DEV, your way. Choose the character’s outfit from the ⚙ on Home.'];
    if (tab === 'goals') {
      var goals = s.goals || [], won = goals.filter(function (g) { return g.completed || g.status === 'completed' || g.progress >= 100; }).length;
      if (won) return ['festive', won + (won === 1 ? ' goal achieved' : ' goals achieved'), 'That deserves a celebration. On to the next one.'];
      return ['casual', goals.length ? 'Keep going' : 'Set your first goal', goals.length ? 'Small steps every day get you there.' : 'Pick one thing you want this year.'];
    }
    return null;
  }
  function tick() {
    var main = document.querySelector('main'), s = window.__dev3cur, open = window.__dev3locked === false;
    var c = main && s && open ? content(s) : null, next = c ? tab + c.join('|') : '';
    if (next !== sig || (banner && !banner.isConnected)) {
      if (banner) banner.remove();
      banner = null; sig = next;
      if (c) { banner = build(c[0], c[1], c[2]); main.before(banner); }
    }
    // welcome portrait on the lock screen
    var pin = !open && document.querySelector('#root .glass-elevated.max-w-sm');
    if (pin && !lock) { lock = bust('royal', 'tn-lock'); document.body.append(lock); }
    else if (!pin && lock) { lock.remove(); lock = null; }
  }
  setInterval(tick, 600);
})();
