'use strict';
const { useState, useEffect } = React;

const ROLE_PORTALS = {
  admin:    '/admin.html',
  broker:   '/broker.html',
  porter:   '/porter.html',
  customer: '/customer.html',
};
function redirect(role) { window.location.href = ROLE_PORTALS[role] || '/customer.html'; }

async function fetchJSON(url, opts) {
  const delays = [0, 2000, 4000, 6000];
  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) await new Promise(r => setTimeout(r, delays[i]));
    try {
      const r = await fetch(url, opts);
      const ct = r.headers.get('content-type') || '';
      if (!ct.includes('json')) {
        if (i < delays.length - 1) continue;
        throw new Error('Server is starting up — please wait a moment and try again.');
      }
      return r;
    } catch(e) {
      if (i === delays.length - 1) throw e;
    }
  }
}

function LoginApp() {
  const [mode,     setMode]     = useState('login');
  const [name,     setName]     = useState('');
  const [username, setUsername] = useState('');
  const [email,    setEmail]    = useState('');
  const [pwd,      setPwd]      = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fc_auth_token');
    if (!token) { setChecking(false); return; }
    fetch('/api/auth/me', { headers: { 'x-auth-token': token } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(user => redirect(user.role))
      .catch(() => {
        localStorage.removeItem('fc_auth_token');
        localStorage.removeItem('fc_auth_user');
        setChecking(false);
      });
  }, []);

  // Auto-generate username from name (user can edit it)
  useEffect(() => {
    if (mode === 'signup' && name && !username) {
      const generated = name.trim().toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 20);
      if (generated) setUsername(generated);
    }
  }, [name]);

  async function submit() {
    setError('');
    if (!email.trim() || !pwd) { setError('Please fill in all fields.'); return; }
    if (mode === 'signup') {
      if (!name.trim()) { setError('Please enter your full name.'); return; }
      if (!username.trim()) { setError('Please choose a username.'); return; }
      if (pwd.length < 6) { setError('Password must be at least 6 characters.'); return; }
      if (!/^[a-zA-Z0-9_]{3,20}$/.test(username.trim()))
        { setError('Username must be 3–20 characters: letters, numbers, underscore only.'); return; }
    }
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const r = await fetchJSON(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), username: username.trim(), email: email.trim(), password: pwd })
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Something went wrong.');
      localStorage.setItem('fc_auth_token', data.token);
      localStorage.setItem('fc_auth_user', JSON.stringify(data.user));
      redirect(data.user.role);
    } catch(e) {
      setError(e.message || 'Could not connect. Please try again.');
      setLoading(false);
    }
  }

  if (checking) return React.createElement('div', {
    style: { minHeight: '100vh', background: '#06070d', display: 'flex', alignItems: 'center', justifyContent: 'center' }
  }, React.createElement('div', { style: { textAlign: 'center' } },
    React.createElement('div', { style: { fontSize: 40, marginBottom: 12 } }, '🚗'),
    React.createElement('div', { style: { color: '#555', fontSize: 12, letterSpacing: 3 } }, 'LOADING…')
  ));

  const INP = {
    width: '100%', background: 'rgba(255,255,255,.06)',
    border: '1px solid rgba(255,255,255,.1)', borderRadius: 10,
    color: '#fff', padding: '13px 16px', fontSize: 14, outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit', marginBottom: 12, transition: 'border .2s'
  };

  return React.createElement('div', {
    style: { minHeight: '100vh', background: '#06070d', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif' }
  },
    React.createElement('div', {
      style: { width: '100%', maxWidth: 420, background: '#0a0b11', border: '1px solid rgba(255,255,255,.08)', borderRadius: 20, padding: '36px 32px', boxShadow: '0 24px 80px rgba(0,0,0,.6)' }
    },

      // Logo
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 28 } },
        React.createElement('img', { src: '/logo.png', alt: 'TMT', style: { height: 38, width: 'auto', objectFit: 'contain' } }),
        React.createElement('div', { style: { display:'flex', flexDirection:'column', alignItems:'flex-start' } },
          React.createElement('span', { style: { fontFamily:'Georgia,serif', fontSize: 15, fontWeight: 800, color:'#fff', lineHeight:1 } }, 'Fleet Command'),
          React.createElement('span', { style: { fontSize: 8, letterSpacing: 3, color: 'rgba(255,255,255,.3)', textTransform:'uppercase', marginTop:2 } }, 'By TMT'))
      ),

      // Heading
      React.createElement('h2', { style: { color: '#fff', fontSize: 22, fontWeight: 700, fontFamily: 'Georgia,serif', marginBottom: 6, textAlign: 'center' } },
        mode === 'login' ? 'Welcome back' : 'Create account'
      ),
      React.createElement('p', { style: { color: 'rgba(255,255,255,.3)', fontSize: 13, lineHeight: 1.6, textAlign: 'center', marginBottom: 24 } },
        mode === 'login' ? 'Sign in to your Fleet Command portal.' : 'New accounts are Customer by default.'
      ),

      // Mode toggle
      React.createElement('div', { style: { display: 'flex', background: 'rgba(255,255,255,.05)', borderRadius: 10, padding: 3, marginBottom: 20 } },
        ...['login','signup'].map(m =>
          React.createElement('button', {
            key: m, onClick: () => { setMode(m); setError(''); setUsername(''); },
            style: { flex: 1, padding: '9px', borderRadius: 8, border: 'none', background: mode === m ? 'rgba(255,255,255,.12)' : 'transparent', color: mode === m ? '#fff' : 'rgba(255,255,255,.3)', fontSize: 13, fontWeight: mode === m ? 700 : 400, cursor: 'pointer', fontFamily: 'inherit' }
          }, m === 'login' ? 'Sign In' : 'Sign Up')
        )
      ),

      // ── SIGNUP FIELDS ──────────────────────────────────────────────────────
      mode === 'signup' && React.createElement(React.Fragment, null,
        // Full name
        React.createElement('div', { style: { marginBottom: 0 } },
          React.createElement('div', { style: { color: 'rgba(255,255,255,.3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 } }, 'Full Name'),
          React.createElement('input', { type: 'text', placeholder: 'Your full name', value: name, onChange: e => setName(e.target.value), style: INP, autoComplete: 'name' })
        ),
        // Username
        React.createElement('div', { style: { marginBottom: 0 } },
          React.createElement('div', { style: { color: 'rgba(255,255,255,.3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 } }, 'Username'),
          React.createElement('div', { style: { position: 'relative' } },
            React.createElement('span', { style: { position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,.25)', fontSize: 14, pointerEvents: 'none', marginBottom: 12 } }, '@'),
            React.createElement('input', {
              type: 'text', placeholder: 'choose_a_username', value: username,
              onChange: e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')),
              style: { ...INP, paddingLeft: 32 }, autoComplete: 'username', maxLength: 20
            })
          ),
          username.length > 0 && React.createElement('div', {
            style: { fontSize: 10, marginTop: -8, marginBottom: 8, color: /^[a-zA-Z0-9_]{3,20}$/.test(username) ? '#22c55e' : 'rgba(255,255,255,.25)' }
          }, /^[a-zA-Z0-9_]{3,20}$/.test(username) ? '✓ @' + username + ' is available' : '3–20 characters, letters/numbers/_ only')
        )
      ),

      // ── SHARED FIELDS ──────────────────────────────────────────────────────
      // Email
      React.createElement('div', { style: { marginBottom: 0 } },
        mode === 'signup' && React.createElement('div', { style: { color: 'rgba(255,255,255,.3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 } }, 'Email Address'),
        React.createElement('input', { type: 'email', placeholder: 'Email address', value: email, onChange: e => setEmail(e.target.value), style: INP, autoComplete: 'email' })
      ),

      // Password
      React.createElement('div', { style: { position: 'relative', marginBottom: error ? 4 : 0 } },
        mode === 'signup' && React.createElement('div', { style: { color: 'rgba(255,255,255,.3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 } }, 'Password'),
        React.createElement('input', {
          type: showPwd ? 'text' : 'password',
          placeholder: mode === 'signup' ? 'Min 6 characters' : 'Password',
          value: pwd, onChange: e => setPwd(e.target.value),
          onKeyDown: e => e.key === 'Enter' && submit(),
          style: { ...INP, paddingRight: 48, marginBottom: 0 },
          autoComplete: mode === 'login' ? 'current-password' : 'new-password'
        }),
        React.createElement('button', {
          onClick: () => setShowPwd(v => !v),
          style: { position: 'absolute', right: 14, top: mode === 'signup' ? 'calc(50% + 10px)' : '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,.3)', fontSize: 14, cursor: 'pointer', padding: 0 }
        }, showPwd ? '🙈' : '👁')
      ),

      // Error message
      error && React.createElement('div', {
        style: { background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)', borderRadius: 8, padding: '10px 14px', color: '#f87171', fontSize: 12, marginBottom: 14, marginTop: 12, lineHeight: 1.5 }
      }, '⚠ ' + error),

      // Submit button
      React.createElement('button', {
        onClick: submit, disabled: loading,
        style: { width: '100%', background: loading ? 'rgba(255,255,255,.08)' : 'linear-gradient(135deg,#c8a84b,#9a6f28)', border: 'none', borderRadius: 10, color: loading ? 'rgba(255,255,255,.3)' : '#000', fontSize: 15, fontWeight: 800, padding: '14px', cursor: loading ? 'default' : 'pointer', fontFamily: 'inherit', marginTop: 16 }
      }, loading ? '⏳ Connecting…' : mode === 'login' ? 'Sign In →' : 'Create Account →'),

      // Info box
      React.createElement('div', {
        style: { marginTop: 18, padding: '12px 14px', background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.06)', borderRadius: 10, color: 'rgba(255,255,255,.2)', fontSize: 11, lineHeight: 1.8 }
      },
        mode === 'signup'
          ? React.createElement(React.Fragment, null,
              React.createElement('div', null, '✓ New accounts start as Customer'),
              React.createElement('div', null, '✓ Admin can upgrade your role'),
              React.createElement('div', { style: { color: 'rgba(255,255,255,.15)', fontSize: 10, marginTop: 4 } }, '⏱ First sign-in may take ~15s on free hosting')
            )
          : React.createElement(React.Fragment, null,
              React.createElement('div', null, '🚗 Customer — browse & book'),
              React.createElement('div', null, '🤝 Broker — manage bookings'),
              React.createElement('div', null, '🔑 Porter — delivery jobs'),
              React.createElement('div', null, '👑 Admin — full fleet control'),
              React.createElement('div', { style: { color: 'rgba(255,255,255,.15)', fontSize: 10, marginTop: 4 } }, '⏱ First sign-in may take ~15s on free hosting')
            )
      )
    )
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(LoginApp));
