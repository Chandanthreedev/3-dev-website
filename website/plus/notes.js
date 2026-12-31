/* Notes import / export. Imports only ever add, unless the person explicitly chooses to overwrite a changed note. */
(function () {
  'use strict';
  var END = '=== END NOTE ===', HEAD = '3 DEV NOTES EXPORT';
  var d3 = function () { return window.__d3; };
  var now = function () { return new Date().toISOString(); };
  var newId = function () { return 'nt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); };
  var lf = function (s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n'); };
  var oneLine = function (s) { return lf(s).replace(/\n/g, ' ').trim(); };

  function clean(n) {
    if (!n || typeof n !== 'object' || (typeof n.title !== 'string' && typeof n.body !== 'string')) return null;
    var out = Object.assign({}, n, {
      id: typeof n.id === 'string' && n.id ? n.id : newId(), title: oneLine(n.title) || 'Untitled Note', body: lf(n.body),
      folder: oneLine(n.folder) || 'General', tags: Array.isArray(n.tags) ? n.tags.map(String) : [], color: typeof n.color === 'string' ? n.color : 'none',
      pinned: !!n.pinned, archived: !!n.archived, locked: !!n.locked, createdAt: n.createdAt || now(), updatedAt: n.updatedAt || now()
    });
    if (typeof out.date !== 'string' || !out.date) delete out.date;
    return out;
  }

  function toText(notes) {
    var yn = function (b) { return b ? 'yes' : 'no'; };
    return HEAD + '\nExported: ' + new Date().toLocaleString('en-IN') + '\nNotes: ' + notes.length + '\n\n' + notes.map(function (n) {
      var body = lf(n.body).split('\n').map(function (l) { return /^\\*=== END NOTE ===$/.test(l) ? '\\' + l : l; }).join('\n');
      return ['=== NOTE ===', 'Title: ' + oneLine(n.title), 'Folder: ' + oneLine(n.folder), 'Tags: ' + (n.tags || []).map(oneLine).join(', '), 'Date: ' + (n.date || ''),
        'Pinned: ' + yn(n.pinned), 'Archived: ' + yn(n.archived), 'Locked: ' + yn(n.locked), 'Color: ' + (n.color || 'none'), 'ID: ' + n.id,
        'Created: ' + n.createdAt, 'Updated: ' + n.updatedAt, '--- BODY ---', body, END].join('\n');
    }).join('\n\n') + '\n';
  }

  function fromText(text) {
    var lines = text.split('\n'), notes = [], i = 0;
    while (i < lines.length) {
      if (lines[i] !== '=== NOTE ===') { i++; continue; }
      var meta = {}, body = [], m;
      for (i++; i < lines.length && lines[i] !== '--- BODY ---'; i++) if ((m = /^(\w+): ?(.*)$/.exec(lines[i]))) meta[m[1].toLowerCase()] = m[2];
      for (i++; i < lines.length && lines[i] !== END; i++) body.push(/^\\+=== END NOTE ===$/.test(lines[i]) ? lines[i].slice(1) : lines[i]);
      if (i >= lines.length) throw new Error('This TXT file is cut off or was edited: a note has no end marker.');
      i++;
      notes.push({ id: meta.id, title: meta.title, folder: meta.folder, tags: (meta.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean), date: meta.date,
        pinned: meta.pinned === 'yes', archived: meta.archived === 'yes', locked: meta.locked === 'yes', color: meta.color, createdAt: meta.created, updatedAt: meta.updated, body: body.join('\n') });
    }
    return notes;
  }

  function parse(raw) {
    var text = lf(raw.replace(/^\uFEFF/, '')), list;
    if (text.indexOf(HEAD) === 0) list = fromText(text);
    else {
      var j;
      try { j = JSON.parse(text); } catch (e) { throw new Error('This is not a 3 DEV notes file (JSON or TXT export).'); }
      list = j && j.type === 'notes' ? j.notes : j && j.state ? j.state.notes : null; // also accepts a full app backup
      if (!Array.isArray(list)) throw new Error('No notes found in this file.');
    }
    var notes = list.map(clean).filter(Boolean);
    if (!notes.length) throw new Error('No notes found in this file.');
    return notes;
  }

  var baseTitle = function (t) { return oneLine(t).replace(/( \(imported( \d+)?\))+$/, ''); };
  var sig = function (n) { return JSON.stringify([baseTitle(n.title), lf(n.body), oneLine(n.folder) || 'General']); };
  var meta = function (n) { return JSON.stringify([n.tags || [], !!n.pinned, !!n.archived, !!n.locked, n.color || 'none', n.date || '']); };

  // mode: what to do with a note whose ID exists but whose content differs: 'copy' | 'overwrite' | 'skip'
  function merge(existing, incoming, mode, pinSet) {
    var result = existing.slice(), added = [], c = { added: 0, duplicate: 0, changed: 0, overwritten: 0, copied: 0, skipped: 0 };
    var sigs = new Set(existing.map(sig));
    incoming.forEach(function (n) {
      var at = result.findIndex(function (x) { return x.id === n.id; }), old = result[at];
      if (old && sig(old) === sig(n) && meta(old) === meta(n)) { c.duplicate++; return; }
      if (!old && sigs.has(sig(n))) { c.duplicate++; return; }
      if (old) {
        // a copy made by an earlier import already holds this content
        if (sig(old) !== sig(n) && sigs.has(sig(n))) { c.duplicate++; return; }
        c.changed++;
        if (mode === 'skip') { c.skipped++; return; }
        if (mode === 'overwrite' && !(old.locked && pinSet)) { result[at] = n; c.overwritten++; sigs.add(sig(n)); return; }
        n = Object.assign({}, n, { id: newId(), title: baseTitle(n.title) + ' (imported)' }); c.copied++;
      } else c.added++;
      result.push(n); added.push(n); sigs.add(sig(n));
    });
    var replaced = result.slice(0, existing.length);
    return { notes: added.concat(replaced), counts: c };
  }

  function dialog(title, fill) {
    var $ = d3().$, back = document.activeElement;
    var body = $('div', { class: 'd3-body' });
    function close() { wrap.remove(); document.removeEventListener('keydown', key); if (back && back.focus) back.focus(); }
    function key(e) { if (e.key === 'Escape' && !document.querySelector('.d3-top')) close(); }
    var x = $('button', { type: 'button', class: 'd3-x', 'aria-label': 'Close', on: { click: close } }, '✕');
    var wrap = $('div', { class: 'd3-overlay' }, $('div', { class: 'd3-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [$('header', {}, [d3().buddy(), $('h3', {}, title), x]), body]));
    wrap.addEventListener('pointerdown', function (e) { if (e.target === wrap) close(); });
    document.addEventListener('keydown', key);
    fill(body, close);
    document.body.append(wrap);
    x.focus();
  }
  var state = function () { return window.__dev3cur; };
  var pinSet = function () { return !!(state().settings.security || {}).lockerPin; };
  var day = function () { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

  function exportDialog() {
    dialog('Export Notes', function (body, close) {
      var $ = d3().$, all = state().notes || [], locked = all.filter(function (n) { return n.locked; }).length;
      var inc = $('input', { type: 'checkbox' });
      var pick = function () { return all.filter(function (n) { return !n.locked || (inc.checked && !pinSet()); }); };
      var save = function (ext, type, make) {
        var list = pick();
        if (!list.length) return d3().toast('There are no notes to export yet.', true);
        d3().download(new Blob([make(list)], { type: type }), '3dev-notes-' + day() + '.' + ext);
        d3().toast(list.length + ' note' + (list.length === 1 ? '' : 's') + ' exported.');
        close();
      };
      body.append(d3().card('Choose a format', 'JSON keeps every detail and is best for backup. TXT is easy to read and can also be imported. Archived notes are included.', [
        locked ? (pinSet() ? $('p', {}, locked + ' locked note(s) are protected by your Locker PIN and are not included. A full app backup does include them.')
          : $('label', { class: 'd3-check' }, [inc, ' Include ' + locked + ' locked note(s) as readable text'])) : null,
        $('div', { class: 'd3-row' }, [
          d3().button('Export JSON', function () { save('json', 'application/json', function (l) { return JSON.stringify({ app: '3 DEV', type: 'notes', version: 1, exportedAt: now(), notes: l }, null, 2); }); }, 'd3-primary'),
          d3().button('Export TXT', function () { save('txt', 'text/plain;charset=utf-8', toText); })])]));
    });
  }

  function preview(incoming, source) {
    dialog('Review import', function (body, close) {
      var $ = d3().$, look = merge(state().notes || [], incoming, 'copy', pinSet()).counts;
      var mode = $('select', { class: 'd3-input', 'aria-label': 'Changed notes' }, [
        $('option', { value: 'copy' }, 'Keep both (safest)'), $('option', { value: 'skip' }, 'Keep my current version'), $('option', { value: 'overwrite' }, 'Overwrite with the file version')]);
      var go = d3().button('Import', function () {
        var choice = mode.value;
        var ask = choice === 'overwrite' && look.changed ? window.__ask('Overwrite ' + look.changed + ' note(s) with the version from the file? A safety snapshot is saved first.') : Promise.resolve(true);
        return ask.then(function (yes) {
          if (!yes) return;
          var plan = merge(state().notes || [], incoming, choice, pinSet()).counts;
          if (!(plan.added + plan.copied + plan.overwritten)) { d3().toast('Nothing new to import. Your notes are unchanged.'); close(); return; }
          return window.__dev3snap('Before notes import').then(function (saved) {
            if (saved === false) throw new Error('Import stopped because the safety snapshot could not be saved. Nothing was changed.');
            var r = merge(state().notes || [], incoming, choice, pinSet()), c = r.counts;
            if (c.added + c.copied + c.overwritten) window.__dev3set(Object.assign({}, state(), { notes: r.notes }));
            d3().toast('Imported: ' + c.added + ' new, ' + c.copied + ' kept as copies, ' + c.overwritten + ' overwritten, ' + (c.duplicate + c.skipped) + ' skipped.');
            close();
          });
        });
      }, 'd3-primary');
      body.append(d3().card(source, look.added + ' new · ' + look.duplicate + ' already here (skipped) · ' + look.changed + ' changed since export. No note is ever deleted.', [
        look.changed ? $('label', {}, 'For changed notes:') : null, look.changed ? mode : null,
        $('div', { class: 'd3-row' }, [go, d3().button('Cancel', close)])]));
    });
  }

  function importDialog() {
    dialog('Import Notes', function (body, close) {
      var $ = d3().$, file = $('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: 'hidden' });
      file.addEventListener('change', function () {
        var f = file.files[0]; file.value = '';
        if (f) f.text().then(function (t) { var n = parse(t); close(); preview(n, f.name); }).catch(function (e) { d3().toast(e.message, true); });
      });
      var list = $('div', { class: 'd3-list' });
      body.append(d3().card('From a file', 'A JSON or TXT notes export. You will see what changes before anything is saved.', [d3().button('Choose file', function () { file.click(); }, 'd3-primary'), file]),
        d3().card('Restore from a safety snapshot', 'Brings back notes from an earlier automatic copy, without removing newer ones.', [d3().button('Show snapshots', function () {
          return d3().snaps().then(function (all) {
            list.replaceChildren.apply(list, all.length ? all.map(function (s) {
              return $('div', { class: 'd3-item' }, [$('span', {}, s.reason + ' · ' + new Date(s.id).toLocaleString('en-IN')),
                d3().button('Restore notes', function () { var n = parse(s.json); close(); preview(n, s.reason); })]);
            }) : [$('p', {}, 'No snapshots yet.')]);
          });
        }), list]));
    });
  }

  window.__dev3notes = function (what) {
    if (!state() || !d3()) return;
    (what === 'import' ? importDialog : exportDialog)();
  };
  window.__dev3notesCore = { parse: parse, toText: toText, merge: merge };
})();
