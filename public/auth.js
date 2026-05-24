/**
 * auth.js — Fleet Command Auth Guard + Sync
 * Loaded AFTER React CDN, BEFORE portal JS on every protected page.
 */
(function () {
  'use strict';

  var LOGIN_PAGE = '/login.html';
  var API_DATA   = '/api/data';
  var _origSet   = Storage.prototype.setItem;

  // ── Logout helper (defined FIRST so nothing calls it before it exists) ────
  function doLogout(silent) {
    var t = localStorage.getItem('fc_auth_token');
    if (!silent && t) {
      try {
        fetch('/api/auth/logout', {
          method: 'POST', headers: { 'x-auth-token': t }
        }).catch(function () {});
      } catch(e) {}
    }
    localStorage.removeItem('fc_auth_token');
    localStorage.removeItem('fc_auth_user');
    window.location.replace(LOGIN_PAGE);
  }
  window.FC_LOGOUT = function () { doLogout(false); };

  // ── Check token synchronously (instant, no network) ──────────────────────
  var token = localStorage.getItem('fc_auth_token');
  var user  = null;
  try { user = JSON.parse(localStorage.getItem('fc_auth_user') || 'null'); } catch(e) {}

  if (!token || !user) {
    window.location.replace(LOGIN_PAGE);
    // Stop this script — but don't throw (throwing can sometimes be swallowed
    // and let the next <script> tag still run in some browsers)
    document.currentScript && document.currentScript.remove();
    return;
  }

  window.FC_USER  = user;
  window.FC_TOKEN = token;

  // Force password change for temp-password accounts
  if (user.mustChangePassword && window.location.pathname !== "/set-password.html") {
    window.location.replace("/set-password.html");
    return;
  }

  // ── Async token revalidation (safe — won't interrupt React render) ────────
  // We fire this AFTER DOMContentLoaded so React is already mounted.
  // If the session expired, we show a gentle banner instead of hard-redirecting.
  function scheduleRevalidate() {
    fetch('/api/auth/me', { headers: { 'x-auth-token': token } })
      .then(function (r) {
        if (!r.ok) {
          // Session gone (server restart) — show a soft notice, don't hard-redirect
          showSessionBanner();
          return null;
        }
        return r.json();
      })
      .then(function (u) {
        if (!u) return;
        window.FC_USER = u;
        _origSet.call(localStorage, 'fc_auth_user', JSON.stringify(u));
      })
      .catch(function () { /* network error — stay on page */ });
  }

  function showSessionBanner() {
    if (document.getElementById('fc-session-banner')) return;
    var b = document.createElement('div');
    b.id = 'fc-session-banner';
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#c8a84b;color:#000;padding:10px 20px;font-size:13px;font-weight:700;text-align:center;font-family:sans-serif';
    b.innerHTML = '⚠ Session expired — <a href="/login.html" style="color:#000;text-decoration:underline">click here to sign back in</a>';
    document.body && document.body.prepend(b);
  }

  // ── Pre-load server data ASYNCHRONOUSLY before React needs it ────────────
  // We load data async and notify React via BroadcastChannel when ready.
  // This avoids blocking the main thread with a sync XHR.
  function preloadData() {
    fetch(API_DATA, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        Object.keys(data).forEach(function (k) {
          try {
            var newStr = JSON.stringify(data[k]);
            if (localStorage.getItem(k) !== newStr) {
              _origSet.call(localStorage, k, newStr);
              try {
                var bc = new BroadcastChannel('fc_sync');
                bc.postMessage({ key: k, next: data[k] });
                bc.close();
              } catch(ex) {}
            }
          } catch(e) {}
        });
      })
      .catch(function () {});
  }

  // ── localStorage interceptor → push fc_ writes to backend ────────────────
  Storage.prototype.setItem = function (key, value) {
    _origSet.call(this, key, value);
    if (this === localStorage && key.startsWith('fc_')) {
      try {
        fetch(API_DATA + '/' + encodeURIComponent(key), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: JSON.parse(value) })
        }).then(function (r) { setDot(r.ok ? 'ok' : 'err'); })
          .catch(function () { setDot('err'); });
      } catch(e) {}
    }
  };

  // ── Sync dot ──────────────────────────────────────────────────────────────
  var dot = null;
  function initDot() {
    if (dot || !document.body) return;
    dot = document.createElement('div');
    dot.title = 'Server sync · click to sign out';
    dot.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:99999;width:10px;height:10px;border-radius:50%;background:#22c55e;cursor:pointer;box-shadow:0 0 0 2px rgba(0,0,0,.4);transition:background .4s';
    dot.onclick = function () { if (confirm('Sign out of Fleet Command?')) doLogout(false); };
    document.body.appendChild(dot);
  }
  function setDot(s) {
    if (!dot) return;
    dot.style.background = s === 'ok' ? '#22c55e' : s === 'err' ? '#ef4444' : '#f59e0b';
  }

  // ── SSE real-time sync ────────────────────────────────────────────────────
  function connectSSE() {
    try {
      var es = new EventSource('/api/events');
      es.onopen = function () { setDot('ok'); };
      es.onmessage = function (e) {
        try {
          var msg = JSON.parse(e.data);
          if (!msg || !msg.key) return;
          if (msg.key === 'fc_reset') { window.location.reload(); return; }
          var newStr = JSON.stringify(msg.value);
          if (localStorage.getItem(msg.key) !== newStr) {
            _origSet.call(localStorage, msg.key, newStr);
            try {
              var bc = new BroadcastChannel('fc_sync');
              bc.postMessage({ key: msg.key, next: msg.value });
              bc.close();
            } catch(ex) {}
          }
        } catch(err) {}
      };
      es.onerror = function () {
        setDot('err');
        es.close();
        setTimeout(connectSSE, 6000);
      };
    } catch(e) {}
  }

  // ── Reset ─────────────────────────────────────────────────────────────────
  window.FC_RESET = function () {
    if (!confirm('Reset ALL Fleet Command data to defaults? Cannot be undone.')) return;
    fetch(API_DATA, { method: 'DELETE' })
      .finally(function () {
        Object.keys(localStorage)
          .filter(function (k) { return k.startsWith('fc_'); })
          .forEach(function (k) { localStorage.removeItem(k); });
        window.location.reload();
      })
      .catch(function () { window.location.reload(); });
  };

  // ── Init ──────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    initDot();
    preloadData();       // async — won't block React
    connectSSE();
    setTimeout(scheduleRevalidate, 2000);  // validate token after React is up
  });

})();
