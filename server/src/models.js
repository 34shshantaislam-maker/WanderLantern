import mongoose from 'mongoose';
// MongoDB models — used when MONGODB_URI is set; otherwise the API serves seed data.
export const Spot = mongoose.models.Spot || mongoose.model('Spot', new mongoose.Schema({
  id: { type: String, unique: true }, name: String, nameBn: String, region: String, type: String,
  lat: Number, lon: Number, basePrice: Number, baseDays: Number, rating: Number,
  desc: String, descBn: String, highlights: [String], seed: Number,
}, { timestamps: true }));
export const Package = mongoose.models.Package || mongoose.model('Package', new mongoose.Schema({
  id: { type: String, unique: true }, spotId: String, tier: String, name: String, nameBn: String,
  type: String, days: Number, price: Number, discount: Number, rating: Number, reviews: Number,
  inclusions: [String], exclusions: [String], itinerary: [Object], departures: [Object], groupSize: String,
}, { timestamps: true }));
export const Booking = mongoose.models.Booking || mongoose.model('Booking', new mongoose.Schema({
  tourId: String, tourName: String, date: String, people: Number, name: String, phone: String, email: String,
  total: Number, advance: Number, cashOnDay: Number,
  status: { type: String, default: 'requested' }, // requested -> confirmed -> paid-advance -> completed / cancelled
}, { timestamps: true }));
export const Message = mongoose.models.Message || mongoose.model('Message', new mongoose.Schema({
  kind: String, name: String, phone: String, email: String, subject: String, message: String, meta: Object,
}, { timestamps: true }));
