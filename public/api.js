/**
 * api.js — Fleet Command Backend Sync Layer
 *
 * - Intercepts localStorage writes for fc_ keys → sends to Express backend
 * - Polls server every 4 s for changes from other portals/devices
 * - Shows a small sync indicator (green dot = connected, red = offline)
 * - window.FC_RESET() wipes all data on server + localStorage and reloads
 */
(function () {
  'use strict';

  var API = '/api/data';
  var _origSet = Storage.prototype.setItem;

  // ── Intercept localStorage.setItem ────────────────────────────────────────
  // Transparently pushes every fc_ write to the server.
  Storage.prototype.setItem = function (key, value) {
    _origSet.call(this, key, value);
    if (this === localStorage && key.startsWith('fc_')) {
      try {
        var v = JSON.parse(value);
        fetch(API + '/' + encodeURIComponent(key), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: v })
        }).then(function (r) {
          setStatus(r.ok ? 'ok' : 'err');
        }).catch(function () { setStatus('err'); });
      } catch (e) {}
    }
  };

  // ── Sync indicator ─────────────────────────────────────────────────────────
  var dot;
  function initDot() {
    if (dot) return;
    dot = document.createElement('div');
    dot.title = 'Backend sync status';
    dot.style.cssText = [
      'position:fixed', 'bottom:12px', 'right:12px', 'z-index:99999',
      'width:10px', 'height:10px', 'border-radius:50%',
      'background:#888', 'transition:background .4s',
      'box-shadow:0 0 0 2px rgba(0,0,0,.3)'
    ].join(';');
    document.body.appendChild(dot);
  }
  function setStatus(s) {
    if (!dot) return;
    dot.style.background = s === 'ok' ? '#22c55e' : s === 'err' ? '#ef4444' : '#888';
  }

  // ── Poll for remote changes ────────────────────────────────────────────────
  function poll() {
    fetch(API)
      .then(function (r) { setStatus('ok'); return r.json(); })
      .then(function (data) {
        Object.keys(data).forEach(function (key) {
          var newStr = JSON.stringify(data[key]);
          var cur    = localStorage.getItem(key);
          if (cur !== newStr) {
            _origSet.call(localStorage, key, newStr);
            try {
              var bc = new BroadcastChannel('fc_sync');
              bc.postMessage({ key: key, next: data[key] });
              bc.close();
            } catch (e) {}
          }
        });
      })
      .catch(function () { setStatus('err'); });
  }

  // ── Reset all data ─────────────────────────────────────────────────────────
  window.FC_RESET = function () {
    if (!confirm('Reset ALL Fleet Command data to defaults? This cannot be undone.')) return;
    fetch(API, { method: 'DELETE' })
      .then(function () {
        Object.keys(localStorage)
          .filter(function (k) { return k.startsWith('fc_'); })
          .forEach(function (k) { localStorage.removeItem(k); });
        window.location.reload();
      })
      .catch(function () {
        // Server unavailable — clear local only
        Object.keys(localStorage)
          .filter(function (k) { return k.startsWith('fc_'); })
          .forEach(function (k) { localStorage.removeItem(k); });
        window.location.reload();
      });
  };

  // ── Init ───────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    initDot();
    setStatus('ok');
    setInterval(poll, 4000);
    poll(); // immediate first poll
  });

})();
