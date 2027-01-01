/* 3 DEV Home: a calm daily view drawn over the built-in Home tab. Reads and writes the app's own state. */
(function () {
  'use strict';
  var KEY = '3dev_home';
  var cfg = { side: 'right', size: 'medium', show: true, motion: true, look: null };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

  var tab = 'home', classic = false, setTab = null, root = null, bar = null, drawn = null, custom = null, greeted = false, lastDone = null, sheet = null;
  var prevNav = window.__d3nav;
  window.__d3nav = function (t, set) {
    if (prevNav) prevNav(t, set);
    if (t !== tab) classic = false;
    tab = t; setTab = set; tick();
  };

  function $(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'click') n.addEventListener('click', attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    });
    [].concat(kids == null ? [] : kids).forEach(function (c) { if (c != null && c !== false) n.append(c); });
    return n;
  }
  var btn = function (cls, label, fn) { return $('button', { type: 'button', class: cls, click: fn }, label); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var money = function (n) { return '₹' + Math.round(n || 0).toLocaleString('en-IN'); };
  var S = function () { return window.__dev3cur; };
  var update = function (fn) { if (window.__dev3set) { window.__dev3set(fn); setTimeout(tick, 60); } };
  var go = function (t) { if (setTab) { setTab(t); window.scrollTo(0, 0); } };
  var part = function (h) { return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night'; };
  var GREET = { morning: 'Good Morning', afternoon: 'Good Afternoon', evening: 'Good Evening', night: 'Good Night' };

  /* ---------- custom artwork, kept on this device ---------- */
  function store(mode, fn) {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('3dev_avatar', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('a'); };
      r.onerror = function () { rej(r.error); };
      r.onsuccess = function () {
        var d = r.result, t = d.transaction('a', mode), q = fn(t.objectStore('a'));
        t.oncomplete = function () { d.close(); res(q && q.result); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error); };
      };
    });
  }
  store('readonly', function (s) { return s.get('art'); }).then(function (v) { custom = v || null; if (custom && !cfg.look) cfg.look = 'mine'; drawn = null; tick(); }).catch(function () {});
  function upload(file) {
    if (!/^image\/(png|webp|jpe?g)$/.test(file.type) || file.size > 12e6) return note('Choose a PNG, WebP or JPG under 12 MB.');
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var k = Math.min(1, 900 / img.height, 900 / img.width), c = $('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var data = c.toDataURL('image/webp', 0.9);
      store('readwrite', function (s) { s.put(data, 'art'); }).then(function () { custom = data; cfg.show = true; cfg.look = 'mine'; save(); redraw(); settings(); note('Your artwork is now the avatar.'); })
        .catch(function () { note('Could not save the image on this device.'); });
    };
    img.onerror = function () { URL.revokeObjectURL(url); note('That file is not a readable image.'); };
    img.src = url;
  }

  function note(text) {
    var n = $('div', { class: 'dh-note', role: 'status' }, text);
    document.body.append(n); setTimeout(function () { n.remove(); }, 3200);
  }

  /* ---------- avatar behaviour ---------- */
  var moodTimer = null;
  function act(mood, ms, say) {
    var a = root && root.querySelector('.dh-avatar'); if (!a) return;
    clearTimeout(moodTimer);
    a.className = 'dh-avatar'; void a.offsetWidth; a.classList.add('is-' + mood);
    var b = root.querySelector('.dh-bubble'); if (b && say) { b.textContent = say; b.classList.add('on'); }
    moodTimer = setTimeout(function () { a.className = 'dh-avatar is-idle'; if (b) b.classList.remove('on'); }, ms || 2600);
  }
  function hello() {
    var h = new Date().getHours();
    act('walk', 2400);
    setTimeout(function () { act('wave', 2600, GREET[part(h)] + '!'); }, 2450);
  }

  /* ---------- data ---------- */
  function pushWidgetSummary() {
    try {
      if (!window.D3Native || !window.D3Native.summary) return;
      var s = S(), today = iso(new Date()), log = (s.dailyLogs || {})[today] || {};
      var tx = s.transactions || [];
      var sum = function (type, pre) { return tx.filter(function (x) { return x.type === type && String(x.date).indexOf(pre) === 0; }).reduce(function (a, x) { return a + (+x.amount || 0); }, 0); };
      var tasks = (s.tasks || []).filter(function (t) { return t.date === today; });
      var habits = s.habits || [];
      var kept = habits.filter(function (h) { return h.doneByDate && h.doneByDate[today]; }).length;
      var noteList = (s.notes || []).slice(0, 3).map(function (n) { return String(n.title || n.body || '').replace(/\s+/g, ' ').trim(); });
      var noteText = noteList.length ? noteList[0] : '';
      window.D3Native.summary(JSON.stringify({
        date: today,
        income: sum('income', today),
        expense: sum('expense', today),
        tasks: tasks.length,
        done: tasks.filter(function (t) { return t.done; }).length,
        taskList: tasks.map(function (t) { return (t.done ? '✓ ' : '○ ') + t.title; }).join('\n'),
        habits: habits.length,
        habitsKept: kept,
        mood: log.mood || 4,
        waterMl: log.waterMl || 0,
        waterGoal: (log.waterGoalGlasses || 16) * 250,
        notes: noteText,
        events: (s.reminders || []).filter(function (r) { return !r.done; }).slice(0, 3).map(function (r) { return r.title; }).join('\n')
      }));
    } catch (e) {}
  }
  function facts() {
    var s = S(), today = iso(new Date()), log = (s.dailyLogs || {})[today] || {};
    var tx = s.transactions || [], month = today.slice(0, 7);
    var sum = function (type, pre) { return tx.filter(function (x) { return x.type === type && String(x.date).indexOf(pre) === 0; }).reduce(function (a, x) { return a + (+x.amount || 0); }, 0); };
    var tasks = (s.tasks || []).filter(function (t) { return t.date === today; });
    var overdue = (s.tasks || []).filter(function (t) { return !t.done && t.date && t.date < today; });
    var habits = s.habits || [];
    return {
      today: today, log: log, name: String(s.settings.ownerName || '').trim(),
      tasks: tasks, done: tasks.filter(function (t) { return t.done; }).length,
      open: tasks.filter(function (t) { return !t.done; }).concat(overdue),
      habits: habits.length, kept: habits.filter(function (h) { return h.doneByDate && h.doneByDate[today]; }).length,
      income: sum('income', today), spent: sum('expense', today), monthSpent: sum('expense', month), monthIncome: sum('income', month),
      reminders: (s.reminders || []).filter(function (r) { return !r.done; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); }).slice(0, 3)
    };
  }

  /* ---------- which character ---------- */
  function outfit() {
    var l = cfg.look || 'auto';
    if (l === 'drawn' || (l === 'mine' && custom)) return l;
    var known = window.D3Toon.LOOKS.some(function (x) { return x.key === l; });
    return known ? l : window.D3Toon.auto(new Date().getHours());
  }

  /* ---------- drawing ---------- */
  var card = function (cls, title, action, kids) {
    return $('section', { class: 'dh-card ' + cls }, [$('header', {}, [$('h3', {}, title), action])].concat(kids));
  };
  var link = function (label, t) { return btn('dh-link', label, function () { go(t); }); };
  var bar_ = function (label, value, goal, text) {
    var pct = goal ? Math.min(100, Math.round(value / goal * 100)) : 0;
    return $('div', { class: 'dh-meter' }, [$('span', {}, label), $('b', {}, text), $('i', {}, $('u', { style: 'width:' + pct + '%' }))]);
  };

  function stage(f) {
    var p = part(new Date().getHours());
    var sky = $('div', { class: 'dh-sky', 'aria-hidden': 'true' }, [$('span', { class: 'dh-orb' }), $('span', { class: 'dh-c c1' }), $('span', { class: 'dh-c c2' })]);
    var line = f.open.length ? f.open.length + (f.open.length === 1 ? ' thing' : ' things') + ' waiting for you' : f.tasks.length ? 'Everything for today is done' : 'A clear day. Add what matters';
    var look = outfit(), toon = cfg.show && look !== 'drawn' && look !== 'mine';
    if (toon) sky = $('div', { class: 'dh-sky', 'aria-hidden': 'true' }, [$('div', { class: 'dh-scene', style: 'background-image:url(' + window.D3Toon.scene(look) + ')' }), $('div', { class: 'dh-veil-scene' })]);
    var kids = [sky, $('div', { class: 'dh-welcome' }, [
      $('p', { class: 'dh-greet' }, GREET[p] + (f.name ? ',' : '')), f.name ? $('h1', {}, f.name) : null,
      $('div', { class: 'dh-clock', 'aria-live': 'off' }), $('p', { class: 'dh-date' }), $('p', { class: 'dh-line' }, line)])];
    if (cfg.show) {
      var figure = $('button', { type: 'button', class: 'dh-figure', 'aria-label': 'Wave to your avatar', click: function () { act('wave', 2200, 'Hello' + (f.name ? ', ' + f.name : '') + '!'); } });
      if (look === 'mine') figure.append($('img', { src: custom, alt: 'Your avatar', class: 'av-custom' }));
      else if (look === 'drawn') figure.innerHTML = window.D3AvatarSVG(); // static drawing only
      else {
        figure.classList.add('has-toon'); figure.append(window.D3Toon.figure(look));
        figure.addEventListener('pointermove', function (e) { if (!cfg.motion || e.pointerType !== 'mouse') return; var r = figure.getBoundingClientRect(); figure.style.setProperty('--tilt', ((e.clientX - r.left) / r.width - 0.5) * 16 + 'deg'); });
        figure.addEventListener('pointerleave', function () { figure.style.removeProperty('--tilt'); });
      }
      kids.push($('div', { class: 'dh-avatar is-idle' }, [$('div', { class: 'dh-bubble', role: 'status' }), figure]));
    }
    kids.push(btn('dh-gear', '⚙', settings)); kids[kids.length - 1].setAttribute('aria-label', 'Avatar and home settings');
    return $('div', { class: 'dh-stage is-' + p + (toon ? ' has-scene' : '') + ' side-' + cfg.side + ' size-' + cfg.size + (cfg.show ? '' : ' no-avatar') }, kids);
  }

  function render() {
    var f = facts(), s = S();
    var total = f.tasks.length + f.habits, done = f.done + f.kept, pct = total ? Math.round(done / total * 100) : 0;

    var prios = [0, 1, 2].map(function (i) {
      var input = $('input', { class: 'dh-input', maxlength: '80', placeholder: 'Priority ' + (i + 1), 'aria-label': 'Priority ' + (i + 1) });
      input.value = (f.log.priorities || [])[i] || '';
      input.addEventListener('change', function () { setPriority(f.today, i, input.value.trim()); });
      return $('div', { class: 'dh-prio' }, [$('em', {}, String(i + 1)), input]);
    });
    var tasks = f.open.slice(0, 4).map(function (t) {
      return $('div', { class: 'dh-row' }, [btn('dh-tick', '', function () { finish(t.id); }), $('span', {}, t.title), t.date < f.today ? $('small', {}, 'overdue') : null]);
    });
    [].forEach.call(tasks, function (r) { r.firstChild.setAttribute('aria-label', 'Mark done'); });

    var cheer = null;
    if (!f.open.length) {
      var won = f.tasks.length > 0;
      cheer = $('div', { class: 'dh-cheer' }, [window.D3Toon.bust(won ? 'festive' : 'casual'), $('p', {}, won ? 'All of today’s tasks are done. Well played!' : 'No tasks yet. Add one and I’ll keep you company.')]);
    }

    var quick = $('div', { class: 'dh-quick' }, [
      ['+', 'Task', function () { add('task'); }], ['₹', 'Expense', function () { add('expense'); }], ['✎', 'Note', function () { add('note'); }],
      ['✦', 'Assistant', function () { var b = document.querySelector('[aria-label="Open Assistant"]'); if (b) b.click(); else note('Use the ⌘ button at the top.'); }]
    ].map(function (q) { return btn('dh-q', [$('i', {}, q[0]), $('span', {}, q[1])], q[2]); }));


    var steps = +f.log.steps || 0, water = +f.log.waterMl || 0, sleep = +f.log.sleepHours || 0;

    return [
      stage(f), quick,
      card('dh-priorities', 'Today’s priorities', link('Tasks', 'tasks'), prios.concat(tasks, cheer)),
      card('dh-summary', 'Personal focus', link('Notes', 'notes'), [
        $('div', { class: 'dh-focus' }, [
          $('b', {}, (f.name ? f.name + '’s ' : '') + 'today'),
          $('p', {}, 'A clearer day starts with one honest next step.'),
          $('div', { class: 'dh-ticks' }, [1, 2, 3, 4, 5].map(function (i) {
            return btn('dh-tick ' + (i <= (f.done + f.kept) ? 'done' : ''), '', function () { add(); });
          }))
        ])
      ]),
      $('div', { class: 'dh-pair' }, [
        card('dh-money', 'Finance', link('Open', 'finance'), [$('strong', {}, money(f.spent)), $('p', {}, 'spent today'), $('p', {}, money(f.income) + ' in today'), $('p', {}, money(f.monthSpent) + ' spent this month')]),
        card('dh-fit', 'Activity', link('Open', 'lifestyle'), [
          bar_('Steps', steps, f.log.stepsGoal || 8000, steps.toLocaleString('en-IN')),
          bar_('Water', water, (f.log.waterGoalGlasses || 16) * 250, water + ' ml'),
          bar_('Sleep', sleep, 8, sleep ? sleep + ' h' : 'Not logged')])
      ]),
      card('dh-life', 'Lifestyle', link('Lifestyle', 'lifestyle'), [
        $('div', { class: 'dh-life-grid' }, [
          $('div', { class: 'dh-life-item' }, [bar_('Water', water, (f.log.waterGoalGlasses || 16) * 250, water + ' ml'), btn('dh-life-btn', '+ glass', function () { addWater(); })]),
          $('div', { class: 'dh-life-item' }, [bar_('Mood', f.log.mood || 4, 5, (f.log.mood || 4) + '/5'), btn('dh-life-btn', 'Set', function () { setMood(); })]),
          $('div', { class: 'dh-life-item' }, [$('p', {}, f.kept + ' of ' + f.habits + ' habits'), btn('dh-life-btn', 'Habits', function () { go('lifestyle'); })]),
          $('div', { class: 'dh-life-item' }, [$('p', {}, f.log.reflection ? f.log.reflection.slice(0,60) : 'Journal a thought'), btn('dh-life-btn', 'Journal', function () { go('notes'); })])
        ])
      ]),
      card('dh-reminders', 'Reminders', link('Calendar', 'calendar'), f.reminders.length ? f.reminders.map(function (r) {
        var d = new Date(r.date + 'T00:00');
        return $('div', { class: 'dh-row' }, [$('span', {}, r.title), $('small', {}, (r.date === f.today ? 'Today' : isNaN(d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })) + ' ' + (r.time || ''))]);
      }) : [$('div', { class: 'dh-cheer' }, [window.D3Toon.bust('cafe'), $('p', { class: 'dh-empty' }, 'Nothing coming up. Enjoy the calm.')])]),
      btn('dh-classic', 'Open the full dashboard', function () { classic = true; tick(); window.scrollTo(0, 0); })
    ];
  }


  function addWater() {
    update(function (s) {
      var today = iso(new Date()), logs = Object.assign({}, s.dailyLogs), log = Object.assign(blankLog(today), logs[today]);
      log.waterGlasses = (log.waterGlasses || 0) + 1; log.waterMl = (log.waterMl || 0) + 250;
      logs[today] = log; return Object.assign({}, s, { dailyLogs: logs });
    });
    setTimeout(function () { tick(); act('happy', 1800, 'Hydrated!'); }, 120);
  }
  function setMood() {
    open('Mood', [ $('div', { class: 'dh-mood-row' }, [1,2,3,4,5].map(function (m) {
      return btn('dh-mood', String(m), function () {
        update(function (s) { var today=iso(new Date()), logs=Object.assign({},s.dailyLogs), log=Object.assign(blankLog(today),logs[today]); log.mood=m; logs[today]=log; return Object.assign({},s,{dailyLogs:logs}); });
        close(); setTimeout(function(){tick();},120);
      });
    })) ]);
  }
  /* ---------- changes ---------- */
  var blankLog = function (date) { return { date: date, priorities: ['', '', ''], mood: 4, energy: 4, waterGlasses: 0, waterGoalGlasses: 16, waterMl: 0, steps: 0, stepsGoal: 8000, calories: 0, caloriesGoal: 400, caloriesBurned: 0, sleepHours: 0, focusMinutes: 0, proteinGrams: 0, fibreGrams: 0, studyHours: 0, gratitude: '', reflection: '', tomorrowNote: '' }; };
  function setPriority(date, i, value) {
    update(function (s) {
      var logs = Object.assign({}, s.dailyLogs), log = Object.assign(blankLog(date), logs[date]);
      log.priorities = [0, 1, 2].map(function (k) { return (log.priorities || [])[k] || ''; });
      log.priorities[i] = value; logs[date] = log;
      return Object.assign({}, s, { dailyLogs: logs });
    });
  }
  function finish(id) {
    update(function (s) { return Object.assign({}, s, { tasks: s.tasks.map(function (t) { return t.id === id ? Object.assign({}, t, { done: true }) : t; }) }); });
    setTimeout(function () { act('cheer', 2400, 'One down!'); }, 150);
  }
  function close() { if (sheet) { sheet.remove(); sheet = null; } }
  function open(title, kids) {
    close();
    var x = btn('dh-x', '✕', close); x.setAttribute('aria-label', 'Close');
    sheet = $('div', { class: 'dh-veil' }, $('div', { class: 'dh-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [$('header', {}, [$('h3', {}, title), x])].concat(kids)));
    sheet.addEventListener('pointerdown', function (e) { if (e.target === sheet) close(); });
    document.body.append(sheet);
  }
  function add(kind) {
    var text = $('input', { class: 'dh-input', maxlength: '200', placeholder: kind === 'expense' ? 'What was it for?' : kind === 'note' ? 'Write your note' : 'What needs doing?' });
    var amount = kind === 'expense' ? $('input', { class: 'dh-input', type: 'number', min: '0.01', step: '0.01', inputmode: 'decimal', placeholder: 'Amount ₹' }) : null;
    var ok = btn('dh-primary', 'Save', function () {
      var v = text.value.trim(), now = new Date().toISOString(), id = function (p) { return p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
      if (kind === 'expense') {
        var n = Number(amount.value);
        if (!(n > 0)) return note('Enter an amount above zero.');
        var engine = window.__d3engine, r = engine && engine('expense ' + n + ' ' + (v || 'Expense'), S(), {});
        if (!r || !r.mutatedState) return note((r && r.reply) || 'Could not save. Add it from Finance.');
        window.__dev3set(r.mutatedState);
      } else {
        if (!v) return note('Type something first.');
        update(function (s) {
          var item = kind === 'task' ? { id: id('tk'), title: v, date: iso(new Date()), priority: 'medium', area: 'personal', done: false, tags: [], createdAt: now }
            : { id: id('nt'), title: v.slice(0, 48), body: v, folder: 'Daily Notes', date: iso(new Date()), tags: [], color: 'none', pinned: false, archived: false, locked: false, createdAt: now, updatedAt: now };
          var key = kind === 'task' ? 'tasks' : 'notes', out = Object.assign({}, s); out[key] = [item].concat(s[key] || []); return out;
        });
      }
      close(); setTimeout(function () { tick(); act('happy', 2200, 'Saved.'); }, 120);
    });
    open(kind === 'task' ? 'Add task' : kind === 'note' ? 'Add note' : 'Add expense', [amount, text, ok]);
    (amount || text).focus();
  }
  function choice(label, key, options) {
    return $('div', { class: 'dh-opt' }, [$('span', {}, label), $('div', {}, options.map(function (o) {
      return btn(cfg[key] === o[0] ? 'on' : '', o[1], function () { cfg[key] = o[0]; save(); redraw(); settings(); });
    }))]);
  }
  function settings() {
    var file = $('input', { type: 'file', accept: 'image/png,image/webp,image/jpeg', hidden: 'hidden' });
    file.addEventListener('change', function () { if (file.files[0]) upload(file.files[0]); });
    var prompt = 'Using my photo, draw me as a full-body, front-facing, premium 3D animated-film character, adult proportions, same face, hair, beard and clothes, relaxed standing pose, transparent background, PNG.';
    var pick = function (key, label, picture) {
      var b = btn((cfg.look || 'auto') === key ? 'on' : '', [picture, $('span', {}, label)], function () { cfg.look = key; cfg.show = true; save(); redraw(); settings(); });
      b.setAttribute('aria-pressed', String((cfg.look || 'auto') === key)); return b;
    };
    var looks = $('div', { class: 'dh-looks' }, [pick('auto', 'By time', window.D3Toon.bust(window.D3Toon.auto(new Date().getHours())))]
      .concat(window.D3Toon.LOOKS.map(function (l) { return pick(l.key, l.label, window.D3Toon.bust(l.key)); }))
      .concat(pick('drawn', 'Drawing', $('i', {}, '✎')), custom ? pick('mine', 'Mine', $('img', { src: custom, alt: '', class: 'tn-bust' })) : []));
    open('My digital avatar', [
      looks,
      choice('Avatar', 'show', [[true, 'Show'], [false, 'Hide']]), choice('Position', 'side', [['left', 'Left'], ['right', 'Right']]),
      choice('Size', 'size', [['small', 'Small'], ['medium', 'Medium']]), choice('Motion', 'motion', [[true, 'On'], [false, 'Off']]),
      $('p', {}, 'Use your own artwork: make a character from your photo in an AI image tool, then upload the result here. It stays on this device. Uploaded art moves as one piece; your outfits also wave and blink.'),
      $('div', { class: 'dh-btns' }, [
        btn('dh-primary', 'Upload artwork', function () { file.click(); }),
        btn('', 'Copy prompt', function () { navigator.clipboard.writeText(prompt).then(function () { note('Prompt copied.'); }, function () { note(prompt); }); }),
        custom ? btn('', 'Remove my upload', function () { store('readwrite', function (s) { s.delete('art'); }).then(function () { custom = null; if (cfg.look === 'mine') cfg.look = 'auto'; save(); redraw(); settings(); }); }) : null]), file]);
  }

  /* ---------- mounting ---------- */
  function redraw() { drawn = null; tick(); }
  function tick() {
    var main = document.querySelector('main');
    var active = !!(main && S() && window.__dev3locked === false && tab === 'home');
    var on = active && !classic;
    document.documentElement.classList.toggle('dh-on', on);
    document.documentElement.classList.toggle('dh-still', !cfg.motion || document.hidden);
    if (!on) { if (root) { root.remove(); root = null; drawn = null; } if (window.__dev3locked !== false) close(); }
    if (active && classic) { if (!bar) { bar = btn('dh-classic dh-back', '← Back to new Home', function () { classic = false; tick(); }); main.before(bar); } }
    else if (bar) { bar.remove(); bar = null; }
    if (!on) return;
    var now = new Date(), stamp = iso(now) + part(now.getHours());
    if (!root || !root.isConnected) { root = $('div', { class: 'dh' }); main.before(root); drawn = null; }
    var typing = root.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';
    if (!typing && (!drawn || drawn.state !== S() || drawn.stamp !== stamp)) {
      // keep the avatar element so a running animation is not restarted by every data change
      var keep = drawn && drawn.stamp === stamp && drawn.look === outfit() && root.querySelector('.dh-avatar');
      drawn = { state: S(), stamp: stamp, look: outfit() };
      var nodes = render();
      if (keep && nodes[0].querySelector('.dh-avatar')) nodes[0].querySelector('.dh-avatar').replaceWith(keep);
      root.replaceChildren.apply(root, nodes);
      var f = facts();
      pushWidgetSummary();
      if (!greeted) { greeted = true; setTimeout(hello, 200); }
      else if (lastDone != null && f.done > lastDone) {
        if (f.tasks.length && f.done === f.tasks.length) act('cheer', 3600, 'All done for today. Brilliant!'); else act('cheer', 2400, 'One down!');
      }
      lastDone = f.done;
      if ((+f.log.steps || 0) >= (f.log.stepsGoal || 8000) && cfg.goalDay !== f.today) { cfg.goalDay = f.today; save(); setTimeout(function () { act('happy', 3200, 'Step goal reached!'); }, 5200); }
    }
    var c = root.querySelector('.dh-clock'), d = root.querySelector('.dh-date');
    if (c) {
      var t = pad(now.getHours() % 12 || 12) + ':' + pad(now.getMinutes());
      if (c.getAttribute('data-t') !== t) {
        c.setAttribute('data-t', t);
        c.replaceChildren.apply(c, t.split('').map(function (ch) { return $('span', {}, ch); }).concat($('small', {}, now.getHours() < 12 ? 'AM' : 'PM')));
      }
      d.textContent = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', tick);
  addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
