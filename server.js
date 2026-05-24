'use strict';
const express = require('express');
const fs      = require('fs');
const path    = require('path');
const crypto  = require('crypto');

const app        = express();
const PORT       = process.env.PORT || 3000;
const DATA_DIR   = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const UPLOADS_DIR= path.join(DATA_DIR, 'uploads');
const PUBLIC     = path.join(__dirname, 'public');
const OWNER_EMAIL = 'privateuseonly1011@gmail.com';

app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Data helpers ───────────────────────────────────────────────────────────────
function ensureDir(d) { fs.mkdirSync(d||DATA_DIR, { recursive: true }); }
function loadJSON(file, def) {
  try { if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file,'utf8')); } catch(e) {}
  return def;
}
function saveJSON(file, data) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

let DB    = loadJSON(STORE_FILE, {});
let users = loadJSON(USERS_FILE, []);

// ── Token helpers (signed, no server-side session storage needed) ─────────────
const SECRET = process.env.AUTH_SALT || 'fleet_command_2026_secret';
function hashPwd(pwd) { return crypto.createHmac('sha256',SECRET).update(pwd).digest('hex'); }
function signToken(uid) {
  const payload = uid + ':' + Date.now();
  const sig = crypto.createHmac('sha256',SECRET).update(payload).digest('hex').slice(0,24);
  return Buffer.from(payload).toString('base64url') + '.' + sig;
}
function verifyToken(tok) {
  try {
    const [enc,sig] = (tok||'').split('.');
    const payload = Buffer.from(enc,'base64url').toString();
    const expected = crypto.createHmac('sha256',SECRET).update(payload).digest('hex').slice(0,24);
    if (sig !== expected) return null;
    return payload.split(':')[0]; // userId
  } catch(e) { return null; }
}
function saveUsers() { saveJSON(USERS_FILE, users); }

// ── Auth middleware ────────────────────────────────────────────────────────────
function authMW(req, res, next) {
  const tok = req.headers['x-auth-token'];
  const uid = verifyToken(tok);
  if (!uid) return res.status(401).json({ error: 'Not authenticated' });
  const user = users.find(u => u.id === uid);
  if (!user) return res.status(401).json({ error: 'User not found' });
  req.user = user;
  next();
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}

// ── Seed owner admin ───────────────────────────────────────────────────────────
if (!users.find(u => u.email === OWNER_EMAIL.toLowerCase())) {
  users.push({
    id: 'admin_1', name: 'Admin', username: 'admin',
    email: OWNER_EMAIL.toLowerCase(), password: hashPwd('admin123'),
    role: 'admin', createdAt: new Date().toISOString(),
    phone: '', address: '', dob: '', license: '', profileComplete: true, approved: true
  });
  saveUsers();
  console.log('✓ Owner admin seeded:', OWNER_EMAIL);
}

// ── SSE ────────────────────────────────────────────────────────────────────────
const sseClients = new Set();
function broadcast(key, value) {
  const msg = `data: ${JSON.stringify({key,value})}\n\n`;
  for (const r of sseClients) { try { r.write(msg); } catch(e) { sseClients.delete(r); } }
}

// ── Health ─────────────────────────────────────────────────────────────────────
app.get('/api/health', (req,res) => res.json({ ok:true, ts:Date.now(), users:users.length }));

// ── SSE endpoint ───────────────────────────────────────────────────────────────
app.get('/api/events', (req,res) => {
  res.set({ 'Content-Type':'text/event-stream','Cache-Control':'no-cache',
            'Connection':'keep-alive','X-Accel-Buffering':'no' });
  res.flushHeaders(); res.write(': connected\n\n');
  const hb = setInterval(()=>{ try{res.write(': ping\n\n');}catch(e){} }, 25000);
  sseClients.add(res);
  req.on('close', ()=>{ clearInterval(hb); sseClients.delete(res); });
});

// ── Auth ───────────────────────────────────────────────────────────────────────
app.post('/api/auth/signup', (req,res) => {
  try {
    const { name, username, email, password } = req.body || {};
    if (!name||!email||!password) return res.status(400).json({ error:'Name, email and password required' });
    if (password.length < 6) return res.status(400).json({ error:'Password must be 6+ characters' });
    const norm = email.toLowerCase().trim();
    if (users.find(u=>u.email===norm)) return res.status(409).json({ error:'Email already registered' });
    const trimUser = (username||'').trim().toLowerCase();
    if (trimUser) {
      if (!/^[a-z0-9_]{3,20}$/.test(trimUser)) return res.status(400).json({ error:'Username: 3-20 chars, letters/numbers/underscore' });
      if (users.find(u=>u.username===trimUser)) return res.status(409).json({ error:'Username already taken' });
    }
    const finalUser = trimUser || name.trim().toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,20) || 'user'+Date.now();
    const role = norm === OWNER_EMAIL.toLowerCase() ? 'admin' : 'customer';
    const user = {
      id: 'u_'+Date.now(), name:name.trim(), username:finalUser, email:norm,
      password:hashPwd(password), role, createdAt:new Date().toISOString(),
      phone:'', address:'', dob:'', license:'', profileComplete:false, approved:true
    };
    users.push(user); saveUsers();
    const { password:_, ...safe } = user;
    res.json({ token:signToken(user.id), user:safe });
  } catch(e) { res.status(500).json({ error:'Server error: '+e.message }); }
});

app.post('/api/auth/login', (req,res) => {
  try {
    const { email, password } = req.body||{};
    if (!email||!password) return res.status(400).json({ error:'Email and password required' });
    const user = users.find(u=>u.email===email.toLowerCase().trim());
    if (!user||user.password!==hashPwd(password)) return res.status(401).json({ error:'Invalid email or password' });
    const { password:_, ...safe } = user;
    res.json({ token:signToken(user.id), user:safe });
  } catch(e) { res.status(500).json({ error:'Server error: '+e.message }); }
});

app.get('/api/auth/me', authMW, (req,res) => {
  const { password:_, ...safe } = req.user; res.json(safe);
});

app.post('/api/auth/logout', (req,res) => res.json({ ok:true })); // stateless now

// ── Profile update ─────────────────────────────────────────────────────────────
app.put('/api/auth/profile', authMW, (req,res) => {
  const idx = users.findIndex(u=>u.id===req.user.id);
  if (idx<0) return res.status(404).json({ error:'User not found' });
  const allowed = ['name','phone','address','dob','license','avatar','profileComplete','username'];
  allowed.forEach(k=>{ if (req.body[k]!==undefined) users[idx][k]=req.body[k]; });
  // Validate username uniqueness if changed
  if (req.body.username) {
    const u = req.body.username.trim().toLowerCase();
    if (users.find(x=>x.username===u && x.id!==req.user.id))
      return res.status(409).json({ error:'Username taken' });
    users[idx].username = u;
  }
  saveUsers();
  const { password:_, ...safe } = users[idx];
  broadcast('fc_user_updated', safe);
  res.json(safe);
});

// ── User management (admin) ────────────────────────────────────────────────────
app.get('/api/users', authMW, adminOnly, (req,res) => {
  res.json(users.map(({ password:_, ...u }) => u));
});

app.put('/api/users/:id', authMW, adminOnly, (req,res) => {
  const idx = users.findIndex(u=>u.id===req.params.id);
  if (idx<0) return res.status(404).json({ error:'User not found' });
  const allowed = ['role','name','phone','address','dob','license','approved','username'];
  allowed.forEach(k=>{ if (req.body[k]!==undefined) users[idx][k]=req.body[k]; });
  saveUsers();
  const { password:_, ...safe } = users[idx];
  broadcast('fc_users_updated', safe);
  res.json(safe);
});

app.delete('/api/users/:id', authMW, adminOnly, (req,res) => {
  if (req.params.id===req.user.id) return res.status(400).json({ error:"Can't delete yourself" });
  users = users.filter(u=>u.id!==req.params.id); saveUsers();
  res.json({ ok:true });
});

// Admin: create account for someone
app.post('/api/users/create', authMW, adminOnly, (req,res) => {
  try {
    const { name, email, role, phone, address, dob, license } = req.body||{};
    if (!name||!email) return res.status(400).json({ error:'Name and email required' });
    const norm = email.toLowerCase().trim();
    if (users.find(u=>u.email===norm)) return res.status(409).json({ error:'Email already registered' });
    // Generate a temp password
    const tempPwd = Math.random().toString(36).slice(2,10);
    const username = name.trim().toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,20)||'user'+Date.now();
    const user = {
      id:'u_'+Date.now(), name:name.trim(), username,
      email:norm, password:hashPwd(tempPwd),
      role:role||'customer', createdAt:new Date().toISOString(),
      phone:phone||'', address:address||'', dob:dob||'', license:license||'',
      profileComplete:!!(phone&&address), approved:true, tempPassword:tempPwd, mustChangePassword:true
    };
    users.push(user); saveUsers();
    const { password:_, ...safe } = user;
    res.json({ ...safe, tempPassword:tempPwd });
  } catch(e) { res.status(500).json({ error:e.message }); }
});

// ── Portal data ────────────────────────────────────────────────────────────────
app.get('/api/data', (req,res) => res.json(DB));
app.get('/api/data/:key', (req,res) => {
  const v=DB[req.params.key];
  v!==undefined ? res.json({key:req.params.key,value:v}) : res.status(404).json({error:'Not found'});
});
app.put('/api/data/:key', (req,res) => {
  if (req.body.value===undefined) return res.status(400).json({error:'Missing value'});
  DB[req.params.key]=req.body.value; saveJSON(STORE_FILE,DB);
  broadcast(req.params.key,req.body.value);
  res.json({ok:true});
});
app.delete('/api/data/:key', (req,res) => {
  delete DB[req.params.key]; saveJSON(STORE_FILE,DB); res.json({ok:true});
});
app.delete('/api/data', (req,res) => {
  DB={}; saveJSON(STORE_FILE,DB); broadcast('fc_reset',null); res.json({ok:true});
});

// ── Photo upload ───────────────────────────────────────────────────────────────
app.post('/api/upload', (req,res) => {
  try {
    const { data } = req.body||{};
    if (!data||!data.startsWith('data:')) return res.status(400).json({error:'Invalid image data'});
    const match = data.match(/^data:([a-zA-Z0-9+/]+\/[a-zA-Z0-9+/]+);base64,(.+)$/);
    if (!match) return res.status(400).json({error:'Invalid base64'});
    const ext = match[1].includes('png')?'png':match[1].includes('gif')?'gif':match[1].includes('webp')?'webp':'jpg';
    ensureDir(UPLOADS_DIR);
    const filename = 'photo_'+Date.now()+'_'+Math.random().toString(36).slice(2)+'.'+ext;
    fs.writeFileSync(path.join(UPLOADS_DIR,filename), Buffer.from(match[2],'base64'));
    res.json({ url:'/uploads/'+filename });
  } catch(e) { res.status(500).json({error:'Upload failed: '+e.message}); }
});
app.use('/uploads', express.static(UPLOADS_DIR));

// ── Unknown API ────────────────────────────────────────────────────────────────
app.all('/api/*', (req,res) => res.status(404).json({error:'Not found: '+req.method+' '+req.path}));

// ── Static + fallback ──────────────────────────────────────────────────────────
app.use(express.static(PUBLIC));
app.get('*', (req,res) => res.sendFile(path.join(PUBLIC,'login.html')));

app.listen(PORT, ()=>{
  console.log('\n🚗  Fleet Command  →  http://localhost:'+PORT);
  console.log('    Owner: '+OWNER_EMAIL+' / admin123\n');
});

// ── Incidents ──────────────────────────────────────────────────────────────────
app.post('/api/incidents', (req,res) => {
  try {
    const { rentalId, carId, clientId, clientName, type, note, photos, reportedAt } = req.body||{};
    if (!rentalId || !type) return res.status(400).json({ error:'rentalId and type required' });
    const incidents = loadJSON(path.join(DATA_DIR,'incidents.json'), []);
    const incident = { id:'inc_'+Date.now(), rentalId, carId, clientId, clientName, type, note:note||'', photos:photos||[], reportedAt:reportedAt||new Date().toISOString() };
    incidents.push(incident);
    saveJSON(path.join(DATA_DIR,'incidents.json'), incidents);
    broadcast('fc_incidents_updated', incident);
    res.json(incident);
  } catch(e) { res.status(500).json({ error:e.message }); }
});

app.get('/api/incidents', (req,res) => {
  const incidents = loadJSON(path.join(DATA_DIR,'incidents.json'), []);
  const { rentalId, clientId, carId } = req.query;
  let result = incidents;
  if (rentalId) result = result.filter(i=>i.rentalId===rentalId);
  if (clientId) result = result.filter(i=>String(i.clientId)===String(clientId));
  if (carId)    result = result.filter(i=>String(i.carId)===String(carId));
  res.json(result);
});

// ── Payment confirmation ───────────────────────────────────────────────────────
app.post('/api/payments/confirm', (req,res) => {
  try {
    const { rentalId, depositAmount, rentalAmount, method, confirmedBy, note } = req.body||{};
    if (!rentalId) return res.status(400).json({ error:'rentalId required' });
    const payments = loadJSON(path.join(DATA_DIR,'payments.json'), []);
    const pay = { id:'pay_'+Date.now(), rentalId, depositAmount:depositAmount||0, rentalAmount:rentalAmount||0, totalReceived:(depositAmount||0)+(rentalAmount||0), method:method||'cash', confirmedBy:confirmedBy||'porter', note:note||'', confirmedAt:new Date().toISOString() };
    payments.push(pay);
    saveJSON(path.join(DATA_DIR,'payments.json'), pay);
    // Also update history entry
    const h = DB['fc_history']||[];
    const nh = h.map(r=>r.id===rentalId||String(r.id)===String(rentalId)?{...r,paymentConfirmed:true,depositPaid:true,depositAmount:depositAmount,paymentMethod:method}:r);
    DB['fc_history'] = nh; saveJSON(STORE_FILE,DB);
    broadcast('fc_history', nh);
    res.json(pay);
  } catch(e) { res.status(500).json({ error:e.message }); }
});

// ── Post-rental client review ──────────────────────────────────────────────────
app.post('/api/reviews', (req,res) => {
  try {
    const { rentalId, clientId, rating, lateReturn, damageFlagged, paymentIssue, note } = req.body||{};
    if (!rentalId) return res.status(400).json({ error:'rentalId required' });
    const reviews = loadJSON(path.join(DATA_DIR,'reviews.json'), []);
    const review = { id:'rev_'+Date.now(), rentalId, clientId, rating:rating||'good', lateReturn:!!lateReturn, damageFlagged:!!damageFlagged, paymentIssue:!!paymentIssue, note:note||'', reviewedAt:new Date().toISOString() };
    reviews.push(review);
    saveJSON(path.join(DATA_DIR,'reviews.json'), reviews);
    // Patch history so scoring picks it up
    const h = DB['fc_history']||[];
    const nh = h.map(r=>r.id===rentalId||String(r.id)===String(rentalId)?{...r,lateReturn:!!lateReturn,damageFlagged:!!damageFlagged,paymentIssue:!!paymentIssue,reviewed:true}:r);
    DB['fc_history'] = nh; saveJSON(STORE_FILE,DB);
    broadcast('fc_history', nh);
    broadcast('fc_reviews_updated', review);
    res.json(review);
  } catch(e) { res.status(500).json({ error:e.message }); }
});

// ── Set password (temp password accounts) ────────────────────────────────────
app.post('/api/auth/set-password', authMW, (req,res) => {
  try {
    const { password } = req.body||{};
    if (!password||password.length<6) return res.status(400).json({ error:'Password must be 6+ characters' });
    const idx = users.findIndex(u=>u.id===req.user.id);
    if (idx<0) return res.status(404).json({ error:'User not found' });
    users[idx].password = hashPwd(password);
    users[idx].mustChangePassword = false;
    delete users[idx].tempPassword;
    saveUsers();
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});
