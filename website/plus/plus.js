/* 3 DEV Plus: confirmations, Dropbox (no server needed), Sync & Backup center, safety snapshots */
(function () {
  'use strict';
  var KEY = '3dev_dropbox_app_key', TOK = '3dev_dropbox_token', AUTO = '3dev_auto_backup', LAST = '3dev_last_backup', DIR = '/3DEV-Backups';
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var $ = function (tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'on') for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else if (k === 'html') n.innerHTML = attrs.html; // static markup only
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    [].concat(kids || []).forEach(function (c) { if (c != null && c !== false) n.append(c); });
    return n;
  };
  var today = function () { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  var stamp = function () { return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'); };
  var mb = function (n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB'; };

  /* ---------- cartoon buddy (original art) ---------- */
  function buddy(mood) {
    var mouth = mood === 'worry' ? 'M52 66q8-7 16 0' : 'M50 62q10 10 20 0';
    return $('div', { class: 'd3-buddy', 'aria-hidden': 'true', html:
      '<svg viewBox="0 0 120 100" width="86" height="72"><path d="M30 84C13 84 8 62 24 55C20 34 46 24 57 37C68 17 101 26 97 52C116 55 112 84 93 84Z" fill="#fff6e4" stroke="#b89154" stroke-width="3"/>' +
      '<circle class="d3-eye" cx="47" cy="54" r="4.5" fill="#3a2d22"/><circle class="d3-eye" cx="75" cy="54" r="4.5" fill="#3a2d22"/>' +
      '<circle cx="38" cy="64" r="5" fill="#eda9a0" opacity=".7"/><circle cx="84" cy="64" r="5" fill="#eda9a0" opacity=".7"/>' +
      '<path d="' + mouth + '" fill="none" stroke="#3a2d22" stroke-width="3" stroke-linecap="round"/></svg>' });
  }

  function toast(msg, bad) {
    var t = $('div', { class: 'd3-toast' + (bad ? ' d3-bad' : ''), role: 'status' }, msg);
    document.body.append(t);
    setTimeout(function () { t.remove(); }, bad ? 7000 : 3500);
  }

  /* ---------- confirmation dialog ---------- */
  window.__ask = function (message, word) {
    return new Promise(function (resolve) {
      var back = document.activeElement;
      var ok = $('button', { type: 'button', class: 'd3-btn d3-danger' }, 'Confirm');
      var no = $('button', { type: 'button', class: 'd3-btn' }, 'Cancel');
      var input = word ? $('input', { class: 'd3-input', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Type ' + word + ' to confirm', placeholder: 'Type ' + word + ' to confirm' }) : null;
      var box = $('div', { class: 'd3-dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': message }, [
        buddy('worry'), $('h3', {}, 'Are you sure?'), $('p', {}, message), input, $('div', { class: 'd3-row d3-end' }, [no, ok])]);
      var wrap = $('div', { class: 'd3-overlay d3-top' }, box);
      if (input) { ok.disabled = true; input.addEventListener('input', function () { ok.disabled = input.value.trim().toUpperCase() !== word; }); }
      function done(v) { wrap.remove(); document.removeEventListener('keydown', key, true); if (back && back.focus) back.focus(); resolve(v); }
      function key(e) {
        if (e.key === 'Escape') { e.stopPropagation(); done(false); }
        if (e.key === 'Tab') {
          var f = [].filter.call(box.querySelectorAll('input,button'), function (x) { return !x.disabled; });
          var i = f.indexOf(document.activeElement); e.preventDefault();
          f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        }
      }
      ok.addEventListener('click', function () { done(true); });
      no.addEventListener('click', function () { done(false); });
      wrap.addEventListener('pointerdown', function (e) { if (e.target === wrap) done(false); });
      document.addEventListener('keydown', key, true);
      document.body.append(wrap);
      (input || no).focus();
    });
  };
  // Used inside click handlers: first click asks, confirming re-clicks the same button with fresh app state.
  var approved = new WeakSet(), asking = false;
  window.__ok = function (ev, message, word) {
    var el = ev && ev.currentTarget;
    if (!el || !el.click) return window.confirm(message);
    if (approved.has(el)) { approved.delete(el); return true; }
    if (asking) return false;
    asking = true;
    window.__ask(message, word).then(function (yes) {
      asking = false;
      if (!yes) return;
      if (!el.isConnected) return toast('That item changed. Please try again.', true);
      approved.add(el); el.click();
    });
    return false;
  };

  /* ---------- safety snapshots (separate database, never touched by resets) ---------- */
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('3dev_plus', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('snaps', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('snaps', mode), out = fn(t.objectStore('snaps'));
        t.oncomplete = function () { d.close(); res(out && out.result); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error); };
      });
    });
  }
  var snaps = function () { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.id - x.id; }); }); };
  window.__dev3snap = function (reason) {
    if (!window.__dev3) return Promise.resolve();
    // backup() reads the current state immediately, before the caller changes it
    return window.__dev3.backup().then(function (json) {
      return tx('readwrite', function (s) { s.put({ id: Date.now(), reason: reason, size: json.length, json: json }); })
        .then(snaps).then(function (all) {
          // keep 5 daily, 3 notes-import and 10 other snapshots, so routine ones never push out pre-reset copies
          var daily = 0, imports = 0, other = 0, drop = all.filter(function (x) { return x.reason === 'Daily' ? ++daily > 5 : x.reason === 'Before notes import' ? ++imports > 3 : ++other > 10; });
          if (drop.length) return tx('readwrite', function (s) { drop.forEach(function (x) { s.delete(x.id); }); });
        });
    }).then(function () { return true; }).catch(function (e) { toast('Safety snapshot failed: ' + e.message, true); return false; });
  };

  /* ---------- Dropbox: OAuth 2 + PKCE entirely in the browser ---------- */
  var realFetch = window.fetch.bind(window);
  var redirectUri = location.origin + '/auth/callback';
  var tokens = function () { try { return JSON.parse(ls.get(TOK)); } catch (e) { return null; } };
  var b64url = function (buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  function authUrl() {
    if (!navigator.onLine) return Promise.reject(needNet('Dropbox'));
    var key = ls.get(KEY);
    if (!key) return Promise.reject(new Error('Add your Dropbox App key first (Sync & Backup → Cloud).'));
    var verifier = b64url(crypto.getRandomValues(new Uint8Array(48))), state = b64url(crypto.getRandomValues(new Uint8Array(16)));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (h) {
      ls.set('3dev_dbx_pkce', JSON.stringify({ verifier: verifier, state: state, key: key }));
      return 'https://www.dropbox.com/oauth2/authorize?' + new URLSearchParams({ client_id: key, response_type: 'code', code_challenge: b64url(h), code_challenge_method: 'S256', token_access_type: 'offline', redirect_uri: redirectUri, state: state });
    });
  }
  var needNet = function (what) { return new Error(what + ' needs an internet connection. The rest of 3 DEV keeps working offline.'); };
  function access() {
    if (!navigator.onLine) return Promise.reject(needNet('Dropbox'));
    var t = tokens();
    if (!t) return Promise.reject(new Error('Dropbox is not connected.'));
    if (t.expires > Date.now() + 6e4) return Promise.resolve(t.access);
    return realFetch('https://api.dropboxapi.com/oauth2/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: t.key }) }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) { if (r.status === 400 || r.status === 401) ls.del(TOK); throw new Error('Dropbox session expired. Please connect again.'); }
        t.access = j.access_token; t.expires = Date.now() + j.expires_in * 1000; ls.set(TOK, JSON.stringify(t)); return t.access;
      });
    });
  }
  var asciiJson = function (o) { return JSON.stringify(o).replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); }); };
  function dbx(url, opts) {
    return access().then(function (a) {
      opts.method = 'POST'; opts.headers = Object.assign({ Authorization: 'Bearer ' + a }, opts.headers);
      return realFetch(url, opts).then(function (r) {
        if (r.ok) return r;
        return r.text().then(function (t) { var m; try { m = JSON.parse(t).error_summary; } catch (e) { m = t; } throw new Error('Dropbox: ' + (m || r.status)); });
      });
    });
  }
  var rpc = function (path, body) { return dbx('https://api.dropboxapi.com/2/' + path, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }); };
  function dbxList(path, recursive) {
    var all = [];
    function next(j) { all = all.concat(j.entries); return j.has_more ? rpc('files/list_folder/continue', { cursor: j.cursor }).then(next) : all; }
    return rpc('files/list_folder', { path: path === '/' ? '' : path, recursive: !!recursive }).then(next);
  }
  var dbxDownload = function (path) { return dbx('https://content.dropboxapi.com/2/files/download', { headers: { 'Dropbox-API-Arg': asciiJson({ path: path }) } }).then(function (r) { return r.blob(); }); };
  function dbxUpload(path, blob, overwrite) {
    var commit = { path: path, mode: overwrite ? 'overwrite' : 'add', autorename: !overwrite };
    var send = function (u, arg, body) { return dbx('https://content.dropboxapi.com/2/files/' + u, { headers: { 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': asciiJson(arg) }, body: body }); };
    var CH = 8 * 1048576;
    if (blob.size <= 140 * 1048576) return send('upload', commit, blob).then(function (r) { return r.json(); });
    return send('upload_session/start', {}, blob.slice(0, CH)).then(function (r) { return r.json(); }).then(function (s) {
      var off = CH;
      function step() {
        var cur = { session_id: s.session_id, offset: off };
        if (off + CH >= blob.size) return send('upload_session/finish', { cursor: cur, commit: commit }, blob.slice(off)).then(function (r) { return r.json(); });
        return send('upload_session/append_v2', { cursor: cur }, blob.slice(off, off + CH)).then(function () { off += CH; return step(); });
      }
      return step();
    });
  }
  var reply = function (body, status) { return new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json' } }); };
  // The app's Dropbox screens call /api/dropbox/*; a static host has no such server, so answer them here.
  window.fetch = function (input, init) {
    var u = typeof input === 'string' ? input : (input && input.url) || String(input);
    var at = u.indexOf('/api/dropbox/');
    if (at !== 0 && u.indexOf(location.origin + '/api/dropbox/') !== 0) return realFetch(input, init);
    var route = u.slice(u.indexOf('/api/dropbox/') + 13), body = {};
    try { body = JSON.parse((init && init.body) || '{}'); } catch (e) {}
    var p;
    if (route === 'status') p = Promise.resolve(reply({ connected: !!tokens(), configured: true }));
    else if (route === 'config') p = Promise.resolve(reply({ configured: true, redirectUri: redirectUri }));
    else if (route === 'auth/url') p = authUrl().then(function (url) { return reply({ url: url }); }, function (e) { window.__dev3panel('cloud'); throw e; });
    else if (route === 'logout') { ls.del(TOK); p = Promise.resolve(reply({ ok: true })); }
    else if (route === 'list') p = dbxList(body.path || '', body.recursive).then(function (e) { return reply({ entries: e }); });
    else if (route === 'download') p = dbxDownload(body.path).then(function (b) { return new Response(b, { headers: { 'X-Dropbox-Meta': asciiJson({ name: body.path.split('/').pop() }) } }); });
    else if (route === 'upload') {
      var bin = atob(body.base64Content || ''), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      p = dbxUpload(body.path, new Blob([arr]), body.overwrite).then(reply);
    } else p = Promise.resolve(reply({ error: 'Unknown Dropbox action' }, 404));
    return p.catch(function (e) { return reply({ error: e.message }, 400); });
  };

  /* ---------- Google Drive backup folder ---------- */
  function gfetch(url, opts) {
    if (!navigator.onLine) return Promise.reject(needNet('Google Drive'));
    var t = window.__dev3 && window.__dev3.token();
    if (!t) return Promise.reject(new Error('Connect Google Drive first.'));
    opts = opts || {}; opts.headers = Object.assign({ Authorization: 'Bearer ' + t }, opts.headers);
    return realFetch(url, opts).then(function (r) {
      if (r.status === 401) { try { sessionStorage.removeItem('3dev_gtok'); } catch (e) {} throw new Error('Google session expired. Connect again.'); }
      if (!r.ok) throw new Error('Google Drive request failed (' + r.status + ')');
      return r;
    });
  }
  var cloud = {
    drive: {
      name: 'Google Drive',
      ready: function () { return !!(window.__dev3 && window.__dev3.token()); },
      upload: function (name, blob) {
        var f = new FormData();
        f.append('metadata', new Blob([JSON.stringify({ name: name })], { type: 'application/json' })); f.append('file', blob);
        return gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', body: f });
      },
      list: function () {
        var q = new URLSearchParams({ q: "trashed = false and name contains '3dev' and mimeType = 'application/json'", orderBy: 'modifiedTime desc', pageSize: '30', fields: 'files(id,name,size,modifiedTime)' });
        return gfetch('https://www.googleapis.com/drive/v3/files?' + q).then(function (r) { return r.json(); }).then(function (j) {
          return j.files.filter(function (x) { return /^3dev-(full-)?(sync-)?backup-/.test(x.name); }).map(function (x) { return { id: x.id, name: x.name, size: +x.size, time: x.modifiedTime }; });
        });
      },
      download: function (id) { return gfetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media').then(function (r) { return r.text(); }); }
    },
    dropbox: {
      name: 'Dropbox',
      ready: function () { return !!tokens(); },
      upload: function (name, blob) { return dbxUpload(DIR + '/' + name, blob, false); },
      list: function () {
        return dbxList(DIR, false).catch(function (e) { if (/not_found/.test(e.message)) return []; throw e; }).then(function (a) {
          return a.filter(function (x) { return x['.tag'] === 'file' && /^3dev-.*backup-.*\.json$/.test(x.name); })
            .map(function (x) { return { id: x.path_lower, name: x.name, size: x.size, time: x.server_modified }; })
            .sort(function (x, y) { return y.time.localeCompare(x.time); });
        });
      },
      download: function (id) { return dbxDownload(id).then(function (b) { return b.text(); }); }
    }
  };
  var backupBlob = function () { return window.__dev3.backup().then(function (j) { return new Blob([j], { type: 'application/json' }); }); };
  function cloudBackup(c) {
    return backupBlob().then(function (b) { return c.upload('3dev-sync-backup-' + stamp() + '.json', b); }).then(function () { ls.set(LAST, new Date().toISOString()); toast('Backed up to ' + c.name + '.'); });
  }
  function restore(json, label) {
    return window.__ask('Restore "' + label + '"? It replaces the data on this device. A safety snapshot is saved first.').then(function (y) {
      if (!y) return;
      window.__dev3dirty = false;
      return window.__dev3.restore(json).then(function () { window.__dev3saved(); location.reload(); });
    });
  }
  function download(blob, name) {
    var a = $('a', { href: URL.createObjectURL(blob), download: name }); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------- multi-window sync ---------- */
  var chan = 'BroadcastChannel' in window ? new BroadcastChannel('3dev_sync') : null;
  window.__dev3saved = function () { if (chan) chan.postMessage('saved'); };
  if (chan) chan.onmessage = function () {
    if (window.__dev3dirty || !window.__dev3apply) return;
    window.__dev3.load().then(window.__dev3apply);
  };
  function flush() {
    if (window.__dev3dirty && window.__dev3cur) { window.__dev3dirty = false; ls.set('3dev_ecosystem_state_v1', JSON.stringify(Object.assign({}, window.__dev3cur, { updatedAt: new Date().toISOString() }))); window.__dev3.save(window.__dev3cur).then(window.__dev3saved); }
  }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });

  /* ---------- install ---------- */
  var installEvent = null;
  addEventListener('beforeinstallprompt', function (e) { installEvent = e; });

  /* ---------- Sync & Backup panel ---------- */
  var overlay = null;
  function close() { if (overlay) { overlay.remove(); overlay = null; } }
  function busy(btn, fn) {
    return function () {
      btn.disabled = true; btn.classList.add('d3-busy');
      Promise.resolve().then(fn).catch(function (e) { if (e && e.name !== 'AbortError') toast(e.message || String(e), true); })
        .then(function () { btn.disabled = false; btn.classList.remove('d3-busy'); });
    };
  }
  function button(label, fn, cls) {
    var b = $('button', { type: 'button', class: 'd3-btn ' + (cls || '') }, label);
    b.addEventListener('click', busy(b, fn)); return b;
  }
  var card = function (title, note, kids) { return $('section', { class: 'd3-card' }, [$('h4', {}, title), note ? $('p', {}, note) : null].concat(kids || [])); };

  var TABS = { backup: 'Backup', cloud: 'Cloud', phone: 'Phone', sync: 'Backup', safety: 'Safety', offline: 'Offline' };
  var views = {
    Offline: function (body) {
      var ul = function (items) { return $('ul', {}, items.map(function (t) { return $('li', {}, t); })); };
      body.append(
        card('Works offline, no login or keys', navigator.onLine ? 'You are online now.' : 'You are offline now.', [ul(['Home, daily quote, 2027 Planner, tasks, habits and goals', 'Notes, including import and export', 'Finance, Locker, Documents, Workspace, Calendar, Lifestyle and Insights', 'Smart Assistant, wallpapers, themes and PIN lock', 'Backup files, restore and safety snapshots', 'Importing files from this device'])]),
        card('Needs internet (optional)', 'These talk to another company’s servers, so they cannot work offline. They are only used if you connect them.', [ul(['Google Drive: browse, import, back up, restore (Google sign-in)', 'Gmail and delivery alerts (Google sign-in)', 'Dropbox: browse, import, back up, restore (your Dropbox App key)', 'Links that open Gmail, Outlook, Yahoo or iCloud Mail'])]),
        card('Limits on any connection', null, [ul(['The first visit needs internet once, so the app can be saved on the device', 'Reminders appear only while the app is open', 'Android Health Connect needs a native Android app, not a web app', 'Phone and PC do not sync by themselves: move data with a backup'])]));
    },
    Backup: function (body) {
      var file = $('input', { type: 'file', accept: '.json,application/json', hidden: 'hidden' });
      file.addEventListener('change', function () {
        var f = file.files[0]; file.value = '';
        if (f) f.text().then(function (t) { return restore(t, f.name); }).catch(function (e) { toast(e.message, true); });
      });
      var info = $('p', { class: 'd3-muted' }, 'Checking storage…');
      var last = ls.get(LAST);
      body.append(
        card('Full backup', 'One file with everything, including Locker files. ' + (last ? 'Last backup: ' + new Date(last).toLocaleString('en-IN') : 'No backup made yet on this device.'), [
          $('div', { class: 'd3-row' }, [
            button('Download', function () { return backupBlob().then(function (b) { download(b, '3dev-backup-' + today() + '.json'); ls.set(LAST, new Date().toISOString()); }); }, 'd3-primary'),
            button('Share to phone / PC', function () {
              return backupBlob().then(function (b) {
                var f = new File([b], '3dev-backup-' + today() + '.json.txt', { type: 'text/plain' });
                if (!navigator.canShare || !navigator.canShare({ files: [f] })) { download(b, '3dev-backup-' + today() + '.json'); toast('Sharing is not supported here, so the file was downloaded.'); return; }
                return navigator.share({ files: [f], title: '3 DEV backup' });
              });
            }),
            button('Restore from file', function () { file.accept = '.json,.txt'; file.click(); }), file])]),
        card('Storage', null, [info, button('Protect my data from auto-cleanup', function () {
          if (!navigator.storage || !navigator.storage.persist) return toast('This browser does not offer storage protection.', true);
          return navigator.storage.persist().then(function (ok) { toast(ok ? 'Storage is now protected.' : 'The browser declined. Installing the app usually allows it.', !ok); });
        })]));
      if (navigator.storage && navigator.storage.estimate) Promise.all([navigator.storage.estimate(), navigator.storage.persisted ? navigator.storage.persisted() : false]).then(function (r) {
        info.textContent = mb(r[0].usage || 0) + ' used · ' + (r[1] ? 'protected' : 'not yet protected');
      }); else info.textContent = 'Storage details are not available here.';
    },
    Cloud: function (body) {
      var auto = $('input', { type: 'checkbox' }); auto.checked = ls.get(AUTO) === '1';
      auto.addEventListener('change', function () { ls.set(AUTO, auto.checked ? '1' : '0'); });
      body.append(card('Automatic backup', 'When you open the app, back up to a connected cloud if the last backup is over a day old. Google sign-in lasts about an hour, so Dropbox is the reliable choice for this.', [
        $('label', { class: 'd3-check' }, [auto, ' Back up automatically'])]));
      ['drive', 'dropbox'].forEach(function (id) {
        var c = cloud[id], list = $('div', { class: 'd3-list' }), kids = [];
        if (c.ready()) {
          kids.push($('div', { class: 'd3-row' }, [
            button('Back up now', function () { return cloudBackup(c); }, 'd3-primary'),
            button('Restore from cloud', function () {
              return c.list().then(function (files) {
                list.replaceChildren.apply(list, files.length ? files.map(function (f) {
                  return $('div', { class: 'd3-item' }, [$('span', {}, new Date(f.time).toLocaleString('en-IN') + ' · ' + mb(f.size)), button('Restore', function () { return c.download(f.id).then(function (t) { return restore(t, f.name); }); })]);
                }) : [$('p', { class: 'd3-muted' }, 'No 3 DEV backups found yet.')]);
              });
            }),
            id === 'dropbox' ? button('Disconnect', function () { return window.__ask('Disconnect Dropbox on this device?').then(function (y) { if (y) { ls.del(TOK); show('cloud'); } }); }) : null]), list);
        } else if (id === 'drive') {
          kids.push(button('Sign in with Google', function () { return window.__dev3.signIn().then(function () { toast('Google Drive connected.'); show('cloud'); }); }, 'd3-primary'),
            $('p', { class: 'd3-muted' }, 'If sign-in is blocked, add ' + location.hostname + ' in Firebase console → Authentication → Settings → Authorized domains.'));
        } else {
          var key = $('input', { class: 'd3-input', placeholder: 'Dropbox App key', autocomplete: 'off', 'aria-label': 'Dropbox App key' }); key.value = ls.get(KEY) || '';
          kids.push($('ol', {}, [
            $('li', {}, ['Create an app at ', $('a', { href: 'https://www.dropbox.com/developers/apps', target: '_blank', rel: 'noopener' }, 'dropbox.com/developers/apps'), ' (scoped access).']),
            $('li', {}, 'Permissions: files.metadata.read, files.content.read, files.content.write.'),
            $('li', {}, ['Redirect URI: ', $('code', {}, redirectUri)]),
            $('li', {}, 'Paste the App key below. No app secret is needed.')]), key,
            button('Connect Dropbox', function () {
              ls.set(KEY, key.value.trim());
              var win = window.open('', 'oauth_popup', 'width=620,height=720'); // open inside the tap so it is not blocked
              return authUrl().then(function (url) { if (win) win.location = url; else location.href = url; }, function (e) { if (win) win.close(); throw e; });
            }, 'd3-primary'));
        }
        body.append(card(c.name + (c.ready() ? ' · connected' : ''), null, kids));
      });
    },
    Phone: function (body) {
      var local = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
      var qr = $('div', { class: 'd3-qr' });
      if (window.qrcode && !local) { var q = window.qrcode(0, 'M'); q.addData(location.origin); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 5, margin: 3, scalable: true }); }
      body.append(
        card('Open on your Pixel', local ? 'This copy runs on this computer only. Deploy it to Netlify, then open the site here to get a QR code.' : 'Scan with the Pixel camera. Each device keeps its own data, so move it with a cloud backup or Share.', [qr,
          local ? null : $('div', { class: 'd3-row' }, [button('Copy link', function () { return navigator.clipboard.writeText(location.origin).then(function () { toast('Link copied.'); }); })])]),
        card('Install as an app', 'In Chrome on Android: menu ⋮ → Add to Home screen → Install.', [
          button('Install now', function () {
            if (!installEvent) return toast('Chrome is not offering install right now. It may already be installed; otherwise use the browser menu.', true);
            installEvent.prompt(); installEvent = null;
          }, 'd3-primary')]),
        card('Move data between phone and PC', '1. On the first device: Cloud → Back up now.  2. On the other: connect the same account → Restore from cloud. This replaces that device’s data (it does not merge).'));
    },
    Safety: function (body) {
      var list = $('div', { class: 'd3-list' });
      var render = function () {
        return snaps().then(function (all) {
          list.replaceChildren.apply(list, all.length ? all.map(function (s) {
            return $('div', { class: 'd3-item' }, [$('span', {}, s.reason + ' · ' + new Date(s.id).toLocaleString('en-IN') + ' · ' + mb(s.size)),
              $('div', { class: 'd3-row' }, [button('Restore', function () { return restore(s.json, s.reason); }), button('Save file', function () { download(new Blob([s.json], { type: 'application/json' }), '3dev-backup-snapshot-' + s.id + '.json'); })])]);
          }) : [$('p', { class: 'd3-muted' }, 'No snapshots yet.')]);
        });
      };
      body.append(card('Safety snapshots', 'Saved automatically once a day and before any reset or restore.', [button('Take snapshot now', function () { return window.__dev3snap('Manual').then(render); }, 'd3-primary'), list]));
      render();
    }
  };
  function show(tab) {
    if (window.__dev3locked !== false) return;
    close();
    var name = TABS[tab] || 'Backup', body = $('div', { class: 'd3-body' });
    var nav = $('nav', { class: 'd3-tabs' }, ['Backup', 'Cloud', 'Phone', 'Safety', 'Offline'].map(function (n) {
      return $('button', { type: 'button', class: n === name ? 'on' : '', on: { click: function () { show(n.toLowerCase()); } } }, n);
    }));
    var x = $('button', { type: 'button', class: 'd3-x', 'aria-label': 'Close', on: { click: close } }, '✕');
    overlay = $('div', { class: 'd3-overlay' }, $('div', { class: 'd3-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sync and Backup' }, [
      $('header', {}, [buddy(), $('h3', {}, 'Sync & Backup'), x]), nav, body]));
    overlay.addEventListener('pointerdown', function (e) { if (e.target === overlay) close(); });
    views[name](body);
    document.body.append(overlay);
    x.focus();
  }
  window.__dev3panel = show;
  window.__d3 = { $: $, toast: toast, buddy: buddy, card: card, button: button, download: download, snaps: snaps };
  addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  addEventListener('message', function (e) {
    if (e.origin === location.origin && e.data && e.data.provider === 'dropbox') {
      if (e.data.type === 'OAUTH_AUTH_SUCCESS') { toast('Dropbox connected.'); if (overlay) show('cloud'); }
      else toast(e.data.error || 'Dropbox connection failed.', true);
    }
  });

  addEventListener('DOMContentLoaded', function () {
    var fab = $('button', { type: 'button', class: 'd3-fab', 'aria-label': 'Sync and Backup', title: 'Sync & Backup', hidden: 'hidden', html:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 0 1-.7-7.9A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9"/><path d="M9.5 15l2.5-3 2.5 3M12 12v8"/></svg>' });
    fab.addEventListener('click', function () { show('backup'); });
    document.body.append($('div', { class: 'd3-orbs', 'aria-hidden': 'true' }, [$('i'), $('i'), $('i')]), fab);
    if (location.hash === '' && /[?&]panel=sync/.test(location.search)) var wantPanel = true;
    var started = false;
    setInterval(function () {
      var locked = window.__dev3locked !== false;
      fab.hidden = locked;
      if (locked) { close(); return; }
      if (started) return; started = true;
      setTimeout(function () {
        if (wantPanel) show('backup');
        snaps().then(function (all) {
          if (!all.some(function (s) { return s.reason === 'Daily' && Date.now() - s.id < 864e5; })) window.__dev3snap('Daily');
        }).catch(function () {});
        if (ls.get(AUTO) === '1' && navigator.onLine && Date.now() - new Date(ls.get(LAST) || 0) > 864e5) {
          var c = cloud.dropbox.ready() ? cloud.dropbox : cloud.drive.ready() ? cloud.drive : null;
          if (c) cloudBackup(c).catch(function (e) { toast('Automatic backup failed: ' + e.message, true); });
        }
      }, 1500);
    }, 400);
  });
})();
