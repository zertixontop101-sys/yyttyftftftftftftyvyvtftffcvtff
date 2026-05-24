/**
 * shared.js — Fleet Command shared utilities
 * Loaded on every portal page after auth.js
 */

// ── Client Scoring ────────────────────────────────────────────────────────────
window.FC_SCORE = {
  compute: function(client, history) {
    var trips = (history || []).filter(function(h) {
      return String(h.clientId) === String(client.id) || h.clientName === client.name;
    });
    var score = 100;
    var onTime = 0, late = 0, damage = 0, payIssues = 0;

    trips.forEach(function(t) {
      if (t.lateReturn)   { late++;    score -= 10; }
      else if (t.status === 'returned') onTime++;
      if (t.damageFlagged) { damage++;  score -= 15; }
      if (t.paymentIssue)  { payIssues++; score -= 20; }
    });

    // Flag penalties
    if (client.flag === 'police_inquiry') score -= 30;
    if (client.flag === 'do_not_rent')    score  = Math.min(score, 10);
    if (client.flag === 'suspicious')     score -= 15;

    // Loyalty bonus
    if (trips.length >= 5)  score += 5;
    if (trips.length >= 10) score += 5;
    if (late === 0 && trips.length >= 3)    score += 5;
    if (damage === 0 && trips.length >= 3)  score += 5;

    score = Math.max(0, Math.min(100, score));

    var tier;
    if (score >= 90)      tier = { label: 'Platinum', color: '#a78bfa', emoji: '\u2B50' };
    else if (score >= 75) tier = { label: 'Gold',     color: '#f5a623', emoji: '\uD83E\uDD47' };
    else if (score >= 60) tier = { label: 'Silver',   color: '#94a3b8', emoji: '\uD83E\uDD48' };
    else if (score >= 40) tier = { label: 'Bronze',   color: '#cd7f32', emoji: '\uD83E\uDD49' };
    else                  tier = { label: 'Red Flag',  color: '#e05c5c', emoji: '\uD83D\uDEA9' };

    return {
      score: score,
      tier: tier,
      trips: trips.length,
      onTime: onTime,
      late: late,
      damage: damage,
      payIssues: payIssues,
      totalSpent: trips.reduce(function(a,t){ return a + (t.amount||t.total||0); }, 0)
    };
  }
};

// ── Avatar Menu Component ─────────────────────────────────────────────────────
window.FC_AvatarMenu = function() {
  var user   = window.FC_USER || {};
  var initials = (user.name||'U').split(' ').map(function(w){ return w[0]; }).join('').slice(0,2).toUpperCase();
  var _open  = React.useState(false);
  var open   = _open[0], setOpen = _open[1];
  var _prof  = React.useState(false);
  var profOpen = _prof[0], setProfOpen = _prof[1];
  var _form  = React.useState({ name: user.name||'', phone: user.phone||'', address: user.address||'' });
  var form   = _form[0], setForm = _form[1];
  var _msg   = React.useState('');
  var msg    = _msg[0], setMsg = _msg[1];

  function saveProfile() {
    var token = localStorage.getItem('fc_auth_token');
    fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
      body: JSON.stringify(form)
    }).then(function(r){ return r.json(); })
      .then(function(d) {
        if (d.id) {
          window.FC_USER = Object.assign({}, user, d);
          localStorage.setItem('fc_auth_user', JSON.stringify(window.FC_USER));
          setMsg('Saved!'); setTimeout(function(){ setMsg(''); setProfOpen(false); }, 1500);
        } else { setMsg(d.error || 'Error'); }
      }).catch(function(){ setMsg('Error saving'); });
  }

  var roleColor = { admin:'#a78bfa', broker:'#f5a623', porter:'#60a5fa', customer:'#22c55e' }[user.role] || '#888';
  var isDark = user.role !== 'customer';

  var MENU_STYLE = {
    position: 'absolute', top: 46, right: 0, zIndex: 999,
    background: isDark ? '#0f1117' : '#fff',
    border: '1px solid ' + (isDark ? '#1e1e2e' : '#e8e8e8'),
    borderRadius: 14, padding: '6px 0', minWidth: 200,
    boxShadow: '0 12px 40px rgba(0,0,0,.25)'
  };

  var menuItem = function(icon, label, onClick, danger) {
    return React.createElement('button', {
      onClick: onClick,
      style: { display: 'flex', alignItems: 'center', gap: 10, width: '100%', background: 'none',
               border: 'none', padding: '10px 16px', color: danger ? '#e05c5c' : (isDark ? '#ccc' : '#333'),
               fontSize: 13, cursor: 'pointer', textAlign: 'left' }
    }, React.createElement('span', { style: { fontSize: 16 } }, icon), label);
  };

  var profileModal = profOpen && React.createElement('div', {
    onClick: function(e){ if(e.target===e.currentTarget) setProfOpen(false); },
    style: { position:'fixed',inset:0,background:'rgba(0,0,0,.6)',display:'flex',alignItems:'center',
             justifyContent:'center',zIndex:9000,backdropFilter:'blur(6px)',padding:16 }
  }, React.createElement('div', {
    style: { background: isDark?'#0f1117':'#fff', border:'1px solid '+(isDark?'#1e1e2e':'#e8e8e8'),
             borderRadius:18,padding:'24px 22px',width:380,maxWidth:'95vw' }
  },
    React.createElement('div',{style:{fontWeight:700,fontSize:16,marginBottom:16,color:isDark?'#fff':'#111'}},'Edit Profile'),
    [['Full Name','name','text'],['Phone','phone','tel'],['Address','address','text']].map(function(arr) {
      var l=arr[0],k=arr[1],t=arr[2];
      return React.createElement('div',{key:k,style:{marginBottom:12}},
        React.createElement('div',{style:{fontSize:10,textTransform:'uppercase',letterSpacing:.8,color:'#888',marginBottom:4}},l),
        React.createElement('input',{type:t,value:form[k],onChange:function(e){var v=e.target.value;setForm(function(p){var n=Object.assign({},p);n[k]=v;return n;});},
          style:{width:'100%',background:isDark?'rgba(255,255,255,.06)':'#f9f9f9',border:'1px solid '+(isDark?'rgba(255,255,255,.1)':'#e0e0e0'),
                 borderRadius:9,color:isDark?'#fff':'#111',padding:'10px 13px',fontSize:13,outline:'none',boxSizing:'border-box'}}));
    }),
    msg && React.createElement('div',{style:{color:msg==='Saved!'?'#22c55e':'#e05c5c',fontSize:12,marginBottom:8}},msg),
    React.createElement('div',{style:{display:'flex',gap:9,marginTop:4}},
      React.createElement('button',{onClick:saveProfile,style:{flex:2,background:isDark?'#fff':'#111',border:'none',borderRadius:10,
        color:isDark?'#000':'#fff',fontSize:14,fontWeight:700,padding:'12px',cursor:'pointer'}},'Save Changes'),
      React.createElement('button',{onClick:function(){setProfOpen(false);},style:{flex:1,background:'none',
        border:'1px solid '+(isDark?'#2a2a3a':'#e0e0e0'),borderRadius:10,color:'#888',fontSize:13,padding:'12px',cursor:'pointer'}},'Cancel'))));

  return React.createElement('div', { style: { position: 'relative' } },
    profileModal,
    React.createElement('button', {
      onClick: function(){ setOpen(function(v){ return !v; }); },
      style: { width:34, height:34, borderRadius:'50%', background:'linear-gradient(135deg,'+roleColor+'44,'+roleColor+'22)',
               border:'2px solid '+roleColor+'66', display:'flex', alignItems:'center', justifyContent:'center',
               cursor:'pointer', fontSize:12, fontWeight:800, color:roleColor, outline:'none' }
    }, initials),
    open && React.createElement('div', { style: MENU_STYLE },
      React.createElement('div', { style: { padding:'10px 16px 8px', borderBottom:'1px solid '+(isDark?'#1e1e2e':'#f0f0f0'), marginBottom:4 } },
        React.createElement('div',{style:{fontWeight:700,fontSize:13,color:isDark?'#fff':'#111'}},(user.name||'User')),
        user.username && React.createElement('div',{style:{color:'#888',fontSize:11}},'@'+user.username),
        React.createElement('span',{style:{background:roleColor+'22',color:roleColor,borderRadius:20,padding:'2px 8px',fontSize:9,fontWeight:700}},
          (user.role||'user').toUpperCase())),
      menuItem('\u270F\uFE0F','Edit Profile',function(){ setOpen(false); setProfOpen(true); }),
      menuItem('\uD83D\uDD12','Sign Out',function(){ if(window.FC_LOGOUT) window.FC_LOGOUT(); },true)));
};
