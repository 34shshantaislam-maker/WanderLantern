import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { SPOTS, PACKAGES, BLOG, REVIEWS, OFFERS, spotById, pkgById } from '../../shared/data.js';
import { Booking, Message } from './models.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '200kb' }));

let dbReady = false;
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => { dbReady = true; console.log('MongoDB connected'); })
    .catch((e) => console.warn('MongoDB unavailable, using seed/memory fallback:', e.message));
}
const memory = { bookings: [], messages: [] };

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'wanderlantern-api', db: dbReady ? 'mongodb' : 'seed-fallback', spots: SPOTS.length, packages: PACKAGES.length }));
app.get('/api/spots', (req, res) => res.json(SPOTS));
app.get('/api/spots/:id', (req, res) => { const s = spotById(req.params.id); return s ? res.json({ ...s, packages: PACKAGES.filter(p => p.spotId === s.id) }) : res.status(404).json({ error: 'Spot not found' }); });
app.get('/api/tours', (req, res) => {
  let list = PACKAGES.map(p => ({ ...p, spot: spotById(p.spotId) }));
  const { q, spot, type, tier, maxPrice, days, minRating, spotType } = req.query;
  if (q) list = list.filter(p => (p.name + p.spot.name).toLowerCase().includes(q.toLowerCase()));
  if (spot) list = list.filter(p => p.spotId === spot);
  if (type) list = list.filter(p => p.type === type);
  if (tier) list = list.filter(p => p.tier === tier);
  if (maxPrice) list = list.filter(p => p.price * (1 - p.discount / 100) <= +maxPrice);
  if (days) list = list.filter(p => p.days === +days);
  if (minRating) list = list.filter(p => p.rating >= +minRating);
  if (spotType) list = list.filter(p => p.spot.type === spotType);
  res.json(list);
});
app.get('/api/tours/:id', (req, res) => { const p = pkgById(req.params.id); return p ? res.json({ ...p, spot: spotById(p.spotId) }) : res.status(404).json({ error: 'Tour not found' }); });
app.get('/api/blog', (req, res) => res.json(BLOG));
app.get('/api/blog/:id', (req, res) => { const b = BLOG.find(x => x.id === req.params.id); return b ? res.json(b) : res.status(404).json({ error: 'Post not found' }); });
app.get('/api/reviews', (req, res) => res.json(REVIEWS));
app.get('/api/offers', (req, res) => res.json(OFFERS));

app.post('/api/bookings', async (req, res) => {
  const { tourId, date, people, name, phone, email } = req.body || {};
  const pkg = pkgById(tourId);
  if (!pkg || !date || !people || !name || !phone) return res.status(400).json({ error: 'tourId, date, people, name and phone are required' });
  const dep = pkg.departures.find(d => d.date === date);
  if (!dep) return res.status(400).json({ error: 'Invalid departure date' });
  if (+people > dep.seatsLeft) return res.status(409).json({ error: `Only ${dep.seatsLeft} seats left on this date` });
  const unit = pkg.price * (1 - pkg.discount / 100);
  const total = Math.round(unit * +people);
  const booking = { tourId, tourName: pkg.name, date, people: +people, name, phone, email: email || '', total, advance: Math.round(total * 0.2), cashOnDay: total - Math.round(total * 0.2), status: 'requested', createdAt: new Date().toISOString() };
  if (dbReady) await Booking.create(booking); else memory.bookings.push(booking);
  res.status(201).json({ ok: true, booking, note: 'Booking request received. Payment gateway activation pending — team confirms 20% advance by phone/email.' });
});
app.post('/api/messages', async (req, res) => {
  const { kind, name, phone, email, subject, message, meta } = req.body || {};
  if (!name || !message) return res.status(400).json({ error: 'name and message are required' });
  const doc = { kind: kind || 'contact', name, phone: phone || '', email: email || '', subject: subject || '', message, meta: meta || {}, createdAt: new Date().toISOString() };
  if (dbReady) await Message.create(doc); else memory.messages.push(doc);
  res.status(201).json({ ok: true });
});
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`WanderLantern API on http://localhost:${port}`));
