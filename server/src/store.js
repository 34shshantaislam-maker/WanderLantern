import crypto from 'node:crypto';
import { PACKAGES } from '../../shared/data.js';

// Runtime store. Memory is the working set; when MONGODB_URI is set, documents
// are mirrored to MongoDB and loaded back on startup, so data survives restarts.
// Without MongoDB the API runs on seed + memory.
export const state = {
  users: [], bookings: [], payments: [], waitlist: [], reviews: [],
  corporateRequests: [], emails: [], messages: [],
  tourEdits: [], spotEdits: [], coupons: [], chatThreads: [], chatMessages: [], blogPosts: [], activityLog: [], pushTokens: [],
};
const models = {}; let dbReady = false;
export function setDbReady(map) { Object.assign(models, map); dbReady = true; }
export const isDbReady = () => dbReady;

export async function loadFromMongo() {
  for (const [name, Model] of Object.entries(models)) {
    try {
      const docs = await Model.find({}).lean();
      state[name] = docs.map(({ _id, __v, createdAt, updatedAt, ...rest }) => ({
        ...rest, createdAt: rest.createdAt || (createdAt ? new Date(createdAt).toISOString() : undefined),
      }));
    } catch (e) { console.warn(`Mongo load ${name} failed:`, e.message); }
  }
  rebuildInventory();
}
export function mirror(collection, doc) {
  if (!dbReady || !models[collection]) return;
  const { ...clean } = doc;
  models[collection].updateOne({ id: doc.id }, { $set: clean }, { upsert: true })
    .catch((e) => console.warn(`Mongo mirror ${collection} failed:`, e.message));
}
export function insert(collection, doc) { state[collection].push(doc); mirror(collection, doc); return doc; }
export function update(collection, doc) { mirror(collection, doc); return doc; }
export const find = (collection, pred) => state[collection].find(pred);
export const filter = (collection, pred) => state[collection].filter(pred);

export const genId = (prefix) => `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
export const nowIso = () => new Date().toISOString();

// Seat inventory per tour + departure date, seeded from shared departures and
// adjusted by bookings/cancellations. Rebuilt from active bookings on load.
const inventory = new Map();
const key = (tourId, date) => `${tourId}|${date}`;
export function rebuildInventory() {
  inventory.clear();
  for (const p of PACKAGES) for (const d of p.departures) inventory.set(key(p.id, d.date), d.seatsLeft);
  for (const b of state.bookings) {
    if (b.status === 'cancelled') continue;
    const k = key(b.tourId, b.date);
    if (inventory.has(k)) inventory.set(k, Math.max(0, inventory.get(k) - b.people));
  }
}
rebuildInventory();
export const seatsLeft = (tourId, date) => inventory.get(key(tourId, date));
export function adjustSeats(tourId, date, delta) {
  const k = key(tourId, date);
  if (!inventory.has(k)) return undefined;
  const next = Math.max(0, inventory.get(k) + delta);
  inventory.set(k, next);
  return next;
}
export const availability = (pkg) => pkg.departures.map((d) => ({ ...d, seatsLeft: seatsLeft(pkg.id, d.date) ?? d.seatsLeft }));
export function setSeats(tourId, date, value) {
  const k = key(tourId, date);
  if (!inventory.has(k)) return undefined;
  inventory.set(k, Math.max(0, Math.floor(value)));
  return inventory.get(k);
}
export function remove(collection, id) {
  const i = state[collection].findIndex((x) => x.id === id);
  if (i >= 0) state[collection].splice(i, 1);
  if (dbReady && models[collection]) models[collection].deleteOne({ id }).catch(() => {});
  return i >= 0;
}
