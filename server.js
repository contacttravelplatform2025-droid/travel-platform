// server.js - all-in-one backend + static frontend
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import fs from 'fs';
import path from 'path';
import Stripe from 'stripe';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const stripeKey = process.env.STRIPE_SECRET_KEY || null;
const stripe = stripeKey ? new Stripe(stripeKey) : null;
const STRIPE_APPLICATION_FEE_PERCENT = Number(process.env.STRIPE_APPLICATION_FEE_PERCENT || 10);

// ---------- security & parsers ----------
app.use(helmet());
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({ windowMs: 60 * 1000, limit: 120 });
app.use(limiter);

// ---------- poor-man DB (JSON file) ----------
const DB_PATH = path.join(__dirname, 'db.json');
function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}
function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ---------- auth helpers ----------
function sign(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}
function auth(required = true) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return required ? res.status(401).json({ error: 'unauthorized' }) : next();
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      return res.status(401).json({ error: 'invalid_token' });
    }
  };
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'unauthorized' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'forbidden' });
    next();
  };
}

// ---------- auth routes ----------
app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'missing_fields' });
  const db = readDb();
  if (db.users.find(u => u.email.toLowerCase() === String(email).toLowerCase())) {
    return res.status(409).json({ error: 'email_exists' });
  }
  const user = {
    id: nanoid(),
    email, password, name,
    role: ['traveler','host','provider'].includes(role) ? role : 'traveler',
    stripeAccountId: null, blocked: false, language: 'fr'
  };
  db.users.push(user);
  writeDb(db);
  res.json({ token: sign(user), user: { id: user.id, email, name, role: user.role } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = readDb();
  const user = db.users.find(u => u.email.toLowerCase() === String(email).toLowerCase() && u.password === password);
  if (!user) return res.status(401).json({ error: 'invalid_credentials' });
  if (user.blocked) return res.status(403).json({ error: 'blocked' });
  res.json({ token: sign(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

app.get('/api/auth/me', auth(), (req, res) => {
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'not_found' });
  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role, language: user.language } });
});

// ---------- activities (host creates) ----------
app.get('/api/activities', (req,res)=>{
  const db = readDb();
  res.json(db.activities);
});

app.post('/api/activities', auth(), requireRole('host'), (req,res)=>{
  const { title_fr, title_en, price, location, description_fr, description_en } = req.body;
  if (!title_fr || !title_en || !price) return res.status(400).json({ error: 'missing_fields' });
  const db = readDb();
  const activity = {
    id: nanoid(), hostId: req.user.id, title_fr, title_en,
    price: Number(price), location: location || '', category: 'activities',
    images: [], rating: 0, ratingsCount: 0, description_fr: description_fr||'', description_en: description_en||''
  };
  db.activities.push(activity);
  writeDb(db);
  res.json(activity);
});

// ---------- bookings & payments ----------
app.post('/api/bookings', auth(), requireRole('traveler'), async (req,res)=>{
  const { activityId } = req.body;
  const db = readDb();
  const act = db.activities.find(a=>a.id===activityId);
  if (!act) return res.status(404).json({ error: 'activity_not_found' });

  // In a real app: create Stripe PaymentIntent and confirm in frontend.
  const booking = {
    id: nanoid(),
    travelerId: req.user.id,
    hostId: act.hostId,
    activityId: act.id,
    status: stripe ? 'pending_payment' : 'paid_demo',
    price: act.price,
    createdAt: Date.now()
  };
  db.bookings.push(booking);
  writeDb(db);
  res.json(booking);
});

// Create a PaymentIntent for a booking (Stripe)
app.post('/api/pay/create-intent', auth(), requireRole('traveler'), async (req,res)=>{
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  const { bookingId } = req.body;
  const db = readDb();
  const booking = db.bookings.find(b=>b.id===bookingId);
  if (!booking) return res.status(404).json({ error: 'booking_not_found' });
  const activity = db.activities.find(a=>a.id===booking.activityId);
  const host = db.users.find(u=>u.id===booking.hostId);

  if (!host || !host.stripeAccountId) {
    return res.status(400).json({ error: 'host_not_onboarded' });
  }

  const fee = Math.round((Number(booking.price) * (STRIPE_APPLICATION_FEE_PERCENT/100)) * 100);
  const amount = Math.round(Number(booking.price) * 100);

  try {
    const pi = await stripe.paymentIntents.create({
      amount,
      currency: 'eur',
      automatic_payment_methods: { enabled: true },
      application_fee_amount: fee,
      transfer_data: { destination: host.stripeAccountId },
      metadata: { bookingId: booking.id, activityId: activity.id, hostId: host.id }
    });
    res.json({ clientSecret: pi.client_secret });
  } catch (e) {
    res.status(500).json({ error: 'stripe_error', message: e.message });
  }
});

// ---------- Stripe Connect onboarding for hosts ----------
app.post('/api/stripe/create-account', auth(), requireRole('host'), async (req,res)=>{
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  const db = readDb();
  const me = db.users.find(u=>u.id===req.user.id);
  try {
    const account = await stripe.accounts.create({ type: 'express', email: me.email });
    me.stripeAccountId = account.id;
    writeDb(db);
    res.json({ accountId: account.id });
  } catch (e) {
    res.status(500).json({ error: 'stripe_error', message: e.message });
  }
});

app.post('/api/stripe/create-onboarding-link', auth(), requireRole('host'), async (req,res)=>{
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  const db = readDb();
  const me = db.users.find(u=>u.id===req.user.id);
  if (!me.stripeAccountId) return res.status(400).json({ error: 'no_account' });
  try {
    const link = await stripe.accountLinks.create({
      account: me.stripeAccountId,
      refresh_url: BASE_URL + '/',
      return_url: BASE_URL + '/',
      type: 'account_onboarding'
    });
    res.json({ url: link.url });
  } catch (e) {
    res.status(500).json({ error: 'stripe_error', message: e.message });
  }
});

// ---------- messaging (traveler <-> host; provider only after booking paid) ----------
app.get('/api/messages', auth(), (req,res)=>{
  const db = readDb();
  const myId = req.user.id;
  res.json(db.messages.filter(m => m.fromId===myId || m.toId===myId));
});

app.post('/api/messages', auth(), (req,res)=>{
  const { toId, text } = req.body;
  if (!toId || !text) return res.status(400).json({ error: 'missing_fields' });
  const db = readDb();
  const from = db.users.find(u=>u.id===req.user.id);
  const to = db.users.find(u=>u.id===toId);
  if (!to) return res.status(404).json({ error: 'user_not_found' });

  // rule: traveler cannot message provider unless a PAID booking exists between them
  if (from.role==='traveler' && to.role==='provider') {
    const hasPaid = db.bookings.some(
      b => b.travelerId === from.id && b.hostId === to.id && b.status === 'paid'
    );
    if (!hasPaid) return res.status(403).json({ error: 'forbidden_until_payment' });
  }

  const msg = { id: nanoid(), fromId: from.id, toId: to.id, text, at: Date.now() };
  db.messages.push(msg);
  writeDb(db);
  res.json(msg);
});

// ---------- admin: ban/unban & simple stats ----------
app.post('/api/admin/block/:id', auth(), requireRole('admin'), (req,res)=>{
  const db = readDb();
  const u = db.users.find(x=>x.id===req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  u.blocked = true; writeDb(db);
  res.json({ ok: true });
});
app.post('/api/admin/unblock/:id', auth(), requireRole('admin'), (req,res)=>{
  const db = readDb();
  const u = db.users.find(x=>x.id===req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  u.blocked = false; writeDb(db);
  res.json({ ok: true });
});
app.get('/api/admin/stats', auth(), requireRole('admin'), (req,res)=>{
  const db = readDb();
  const totalRevenue = db.bookings.filter(b=>b.status==='paid').reduce((s,b)=>s+Number(b.price||0),0);
  res.json({
    users: db.users.length,
    activities: db.activities.length,
    bookings: db.bookings.length,
    revenue: totalRevenue
  });
});

// ---------- static frontend ----------
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req,res)=> res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, ()=> console.log(`✅ Server running: ${BASE_URL}`));

