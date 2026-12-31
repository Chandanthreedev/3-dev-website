(function () {
  var q = new URLSearchParams(location.search), saved = {};
  try { saved = JSON.parse(localStorage.getItem('3dev_dbx_pkce')) || {}; } catch (e) {}
  function done(ok, error) {
    document.getElementById('t').textContent = ok ? 'Dropbox connected' : 'Dropbox not connected';
    document.getElementById('m').textContent = ok ? 'You can close this window.' : error;
    document.getElementById('a').hidden = false;
    if (window.opener) {
      window.opener.postMessage({ provider: 'dropbox', type: ok ? 'OAUTH_AUTH_SUCCESS' : 'OAUTH_AUTH_ERROR', error: error }, location.origin);
      if (ok) setTimeout(function () { window.close(); }, 600);
    } else if (ok) setTimeout(function () { location.replace('/?panel=sync'); }, 800);
  }
  if (q.get('error')) return done(false, q.get('error_description') || 'Authorization was cancelled.');
  if (!q.get('code') || !saved.state || q.get('state') !== saved.state) return done(false, 'This sign-in link is not valid. Start again from the app.');
  fetch('https://api.dropboxapi.com/oauth2/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', code: q.get('code'), code_verifier: saved.verifier, client_id: saved.key, redirect_uri: location.origin + '/auth/callback' }) })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error_description || 'Dropbox rejected the sign-in.'); return j; }); })
    .then(function (j) {
      localStorage.setItem('3dev_dropbox_token', JSON.stringify({ access: j.access_token, refresh: j.refresh_token, expires: Date.now() + j.expires_in * 1000, key: saved.key }));
      localStorage.removeItem('3dev_dbx_pkce'); done(true);
    }).catch(function (e) { done(false, e.message); });
})();
