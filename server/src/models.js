import mongoose from 'mongoose';
// MongoDB models — used when MONGODB_URI is set; otherwise the API serves seed
// data + memory. Every document carries our own string `id` used for upserts.
const schema = (fields) => new mongoose.Schema({ id: { type: String, unique: true, index: true }, ...fields }, { timestamps: true });
export const Spot = mongoose.models.Spot || mongoose.model('Spot', schema({
  name: String, nameBn: String, region: String, type: String,
  lat: Number, lon: Number, basePrice: Number, baseDays: Number, rating: Number,
  desc: String, descBn: String, highlights: [String], seed: Number,
}));
export const Package = mongoose.models.Package || mongoose.model('Package', schema({
  spotId: String, tier: String, name: String, nameBn: String,
  type: String, days: Number, price: Number, discount: Number, rating: Number, reviews: Number,
  inclusions: [String], exclusions: [String], itinerary: [Object], departures: [Object], groupSize: String,
}));
export const User = mongoose.models.User || mongoose.model('User', schema({
  name: String, email: { type: String, unique: true, lowercase: true }, phone: String,
  passwordHash: String, provider: { type: String, default: 'email' }, providerId: String,
  role: { type: String, default: 'customer' }, wishlist: [String],
}));
export const Booking = mongoose.models.Booking || mongoose.model('Booking', schema({
  userId: String, tourId: String, tourName: String, date: String, people: Number,
  name: String, phone: String, email: String,
  unitPrice: Number, subtotal: Number, couponCode: String, couponDiscount: Number,
  total: Number, advance: Number, cashOnDay: Number,
  status: { type: String, default: 'requested' }, // requested -> confirmed -> completed / cancelled
  paymentStatus: { type: String, default: 'unpaid' }, // unpaid -> pending_verification -> verified / failed
  refundAmount: Number, refundStatus: String, cancelledAt: String, remindedAt: String, lang: String,
  guideId: String, guideName: String,
}));
export const Message = mongoose.models.Message || mongoose.model('Message', schema({
  kind: String, name: String, phone: String, email: String, subject: String, message: String, meta: Object,
}));
export const Payment = mongoose.models.Payment || mongoose.model('Payment', schema({
  bookingId: String, userId: String, method: String, amount: Number,
  transactionId: String, payerNumber: String,
  status: { type: String, default: 'pending_verification' }, // pending_verification -> verified / failed
  mode: { type: String, default: 'manual-verification' }, verifiedBy: String, verifiedAt: String, note: String,
}));
export const Waitlist = mongoose.models.Waitlist || mongoose.model('Waitlist', schema({
  userId: String, tourId: String, tourName: String, date: String, people: Number,
  name: String, phone: String, email: String,
  status: { type: String, default: 'waiting' }, // waiting -> seat_available / cancelled
  notifiedAt: String, note: String,
}));
export const Review = mongoose.models.Review || mongoose.model('Review', schema({
  userId: String, tourId: String, bookingId: String, name: String,
  rating: Number, text: String, verified: { type: Boolean, default: true },
}));
export const Email = mongoose.models.Email || mongoose.model('Email', schema({
  to: String, lang: String, template: String, bookingId: String,
  subject: String, body: String, status: { type: String, default: 'queued' },
  reason: String, sentAt: String,
}));
export const TourEdit = mongoose.models.TourEdit || mongoose.model('TourEdit', schema({
  price: Number, discount: Number, active: { type: Boolean, default: true }, guideId: String, guideName: String,
}));
export const SpotEdit = mongoose.models.SpotEdit || mongoose.model('SpotEdit', schema({
  active: { type: Boolean, default: true }, rating: Number,
}));
export const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', schema({
  code: { type: String, unique: true, uppercase: true }, percent: Number, label: String, labelBn: String,
  kind: String, active: { type: Boolean, default: true }, expiresAt: String, usageLimit: Number,
  usedCount: { type: Number, default: 0 }, minPeople: Number, minDaysBefore: Number, maxDiscount: Number,
}));
export const ChatThread = mongoose.models.ChatThread || mongoose.model('ChatThread', schema({
  userId: String, guestKey: String, name: String, email: String, phone: String,
  status: { type: String, default: 'open' }, lastMessageAt: String, lastMessage: String,
  unreadForSupport: { type: Number, default: 0 }, unreadForCustomer: { type: Number, default: 0 },
}));
export const ChatMessage = mongoose.models.ChatMessage || mongoose.model('ChatMessage', schema({
  threadId: String, sender: String, senderName: String, text: String,
}));
export const BlogPost = mongoose.models.BlogPost || mongoose.model('BlogPost', schema({
  kind: { type: String, default: 'blog' }, title: String, titleBn: String, cat: String, mins: Number,
  excerpt: String, excerptBn: String, body: [String], published: { type: Boolean, default: true },
}));
export const CorporateRequest = mongoose.models.CorporateRequest || mongoose.model('CorporateRequest', schema({
  userId: String, company: String, name: String, phone: String, email: String,
  people: Number, destination: String, date: String, days: Number, budget: String,
  message: String, status: { type: String, default: 'received' }, lang: String,
}));
export const ActivityLog = mongoose.models.ActivityLog || mongoose.model('ActivityLog', schema({
  action: String, actor: String, role: String, detail: String, ip: String,
}));
export const PushToken = mongoose.models.PushToken || mongoose.model('PushToken', schema({
  userId: String, token: { type: String, unique: true }, platform: String,
}));
