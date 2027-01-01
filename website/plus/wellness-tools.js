/* 3 DEV local wellness companions. These tools are self-contained and do not alter app records. */
(function () {
  'use strict';
  var previous = window.__d3nav;
  var activeTab = 'home';
  var timerId = null;
  var overlay = null;
  var returnFocus = null;
  function countdown(seconds, paint, done) {
    var end = Date.now() + seconds * 1000;
    function tick() { var n = Math.max(0, Math.ceil((end - Date.now()) / 1000)); paint(n); if (!n) { stopTimer(); done(); } }
    timerId = setInterval(tick, 250); tick();
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }
  function closeOverlay() {
    stopTimer();
    if (overlay) overlay.remove();
    overlay = null;
    if (returnFocus && returnFocus.isConnected) returnFocus.focus();
    returnFocus = null;
  }
  function showTool(title, body, actionLabel, run) {
    closeOverlay();
    returnFocus = document.activeElement;
    overlay = el('div', 'd3-wellness-backdrop');
    overlay.setAttribute('role', 'presentation');
    var dialog = el('section', 'd3-wellness-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'd3-wellness-title');
    var head = el('div', 'd3-wellness-head');
    var h = el('h3', '', title); h.id = 'd3-wellness-title';
    var x = el('button', 'd3-wellness-close', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closeOverlay);
    head.append(h, x);
    var content = el('div', 'd3-wellness-content');
    if (typeof body === 'string') content.textContent = body; else content.append(body);
    var actions = el('div', 'd3-wellness-actions');
    if (actionLabel) {
      var start = el('button', 'd3-wellness-primary', actionLabel); start.type = 'button';
      start.addEventListener('click', function () { run(content, start); }); actions.append(start);
    }
    var done = el('button', 'd3-wellness-secondary', 'Close'); done.type = 'button'; done.addEventListener('click', closeOverlay); actions.append(done);
    dialog.append(head, content, actions); overlay.append(dialog);
    overlay.addEventListener('pointerdown', function (e) { if (e.target === overlay) closeOverlay(); });
    document.body.append(overlay); x.focus();
  }
  function breathing() {
    var wrap = el('div', 'd3-breath-wrap');
    var orb = el('div', 'd3-breath-orb'); orb.textContent = 'Breathe';
    var phase = el('p', 'd3-wellness-phase', 'A gentle 60-second reset');
    var remaining = el('p', 'd3-wellness-count', '60');
    wrap.append(orb, phase, remaining);
    showTool('One-minute breathing', wrap, 'Begin', function (content, button) {
      var n = 60; button.disabled = true; button.textContent = 'In progress';
      var phases = [{name:'Breathe in',duration:4},{name:'Hold gently',duration:4},{name:'Breathe out',duration:6}];
      var elapsed = 0;
      function paint() {
        var cycle = elapsed % 14, p = phases[cycle < 4 ? 0 : cycle < 8 ? 1 : 2];
        phase.textContent = p.name; remaining.textContent = n + ' seconds remaining';
        orb.className = 'd3-breath-orb ' + (cycle < 4 ? 'inhale' : cycle < 8 ? 'hold' : 'exhale');
      }
      paint(); countdown(60, function(left) { n = left; elapsed = 60-left; paint(); }, function(){ phase.textContent = 'Lovely work. Take one last natural breath.'; remaining.textContent = 'Complete'; orb.className = 'd3-breath-orb complete'; button.textContent = 'Completed'; });
    });
  }
  function focusSprint() {
    var wrap = el('div', 'd3-breath-wrap');
    var count = el('div', 'd3-focus-count', '25:00');
    var phase = el('p', 'd3-wellness-phase', 'Choose one meaningful task and give it your attention.');
    wrap.append(count, phase);
    showTool('25-minute focus sprint', wrap, 'Start sprint', function (content, button) {
      var n = 25 * 60; button.disabled = true; button.textContent = 'Sprint running';
      countdown(n, function(left){ count.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); }, function(){ phase.textContent = 'Sprint complete. Take a short break and celebrate your progress.'; button.textContent = 'Completed'; });
    });
  }
  function gratitude() {
    var prompts = ['What is one small thing that went well today?', 'Who made your day a little better, and how?', 'What is something your body helped you do today?', 'What progress can you appreciate, even if it was small?', 'What simple comfort are you grateful for right now?'];
    var p = el('p', 'd3-wellness-prompt', prompts[Math.floor(Math.random() * prompts.length)]);
    showTool('Gratitude pause', p, 'Show another prompt', function (content) { content.querySelector('p').textContent = prompts[Math.floor(Math.random() * prompts.length)]; });
  }
  function hydration() {
    var p = el('p', 'd3-wellness-prompt', 'Pause for a moment, have a glass of water if you need one, and gently stretch your shoulders.');
    showTool('Hydration & stretch break', p, 'Start 30-second pause', function (content, button) {
      var n = 30; button.disabled = true; button.textContent = 'Pause started';
      var count = el('p', 'd3-wellness-count', '30 seconds'); content.append(count);
      countdown(n, function(left){ count.textContent = left + ' seconds'; }, function(){ count.textContent = 'Pause complete'; button.textContent = 'Done'; });
    });
  }
  function reset() {
    var list = el('div', 'd3-reset-list');
    ['Relax your shoulders and unclench your jaw','Clear one small distraction','Choose the next most important action'].forEach(function (label) {
      var row = el('label', 'd3-reset-row'); var input = document.createElement('input'); input.type = 'checkbox';
      var span = el('span', '', label); row.append(input, span); list.append(row);
    });
    showTool('Two-minute daily reset', list, null, null);
  }
  function inject() {
    if (activeTab !== 'lifestyle') return;
    var main = document.querySelector('main');
    if (!main || main.querySelector('.d3-wellness-tools')) return;
    var panel = el('section', 'd3-wellness-tools');
    panel.setAttribute('aria-label', 'Local wellness tools');
    var heading = el('div', 'd3-wellness-title-row');
    heading.append(el('div', 'd3-wellness-eyebrow', 'SMALL MOMENTS, BETTER DAYS'), el('h2', '', 'Your daily wellbeing toolkit'), el('p', '', 'Simple tools that work on this device. No account or external service required.'));
    var grid = el('div', 'd3-wellness-grid');
    var tools = [
      ['◌','Breathing','A calm one-minute reset',breathing],
      ['◷','Focus sprint','A simple 25-minute timer',focusSprint],
      ['✧','Gratitude','A gentle reflection prompt',gratitude],
      ['滴','Hydration break','Water and a stretch reminder',hydration],
      ['✓','Daily reset','Three small steps to refocus',reset]
    ];
    tools.forEach(function (item) {
      var b = el('button', 'd3-wellness-card'); b.type = 'button';
      b.append(el('span', 'd3-wellness-icon', item[0]), el('strong', '', item[1]), el('small', '', item[2]));
      b.addEventListener('click', item[3]); grid.append(b);
    });
    panel.append(heading, grid); main.append(panel);
  }
  window.__d3nav = function (tab, setTab) {
    if (previous) previous(tab, setTab);
    activeTab = tab;
    if (tab === 'lifestyle') requestAnimationFrame(inject);
    else { var old = document.querySelector('.d3-wellness-tools'); if (old) old.remove(); closeOverlay(); }
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay) closeOverlay(); });
  document.addEventListener('keydown', function(e) { if (!overlay || e.key !== 'Tab') return; var items = Array.from(overlay.querySelectorAll('button:not(:disabled),input:not(:disabled)')); if (!items.length) return; var first=items[0], last=items[items.length-1]; if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();} else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();} });
})();
