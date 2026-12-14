import { insert, update, genId, nowIso, state, filter } from './store.js';
import { daysUntil } from './pricing.js';

// Email notifications (email only, per locked rules). Honest delivery states:
// - No SMTP configured  -> status "queued" (never claimed as sent)
// - SMTP configured + nodemailer installed -> real send, status "sent"/"failed"
// Install nodemailer and set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM
// to enable real sending. Templates exist in English and Bangla.
const T = {
  booking_confirmation: {
    en: (d) => [`WanderLantern booking ${d.id} — ${d.tourName}`,
      `Hello ${d.name},\n\nYour booking is received.\nTour: ${d.tourName}\nDate: ${d.date}\nPeople: ${d.people}\nTotal: BDT ${d.total}\n20% advance to pay now: BDT ${d.advance}\n80% cash on tour day: BDT ${d.cashOnDay}\n\nPay the advance (bKash/Nagad/Rocket/card/bank) and submit the transaction ID to confirm your seats.\nCancellation: 5+ days before = 50% advance refund; inside 5 days no refund, no date change.\n\nWanderLantern · 01617105850 · Dhaka, Bangladesh`],
    bn: (d) => [`WanderLantern বুকিং ${d.id} — ${d.tourName}`,
      `হ্যালো ${d.name},\n\nআপনার বুকিং পেয়েছি।\nট্যুর: ${d.tourName}\nতারিখ: ${d.date}\nজন: ${d.people}\nমোট: ${d.total} টাকা\nএখন ২০% অগ্রিম: ${d.advance} টাকা\nট্যুরের দিনে ৮০% নগদ: ${d.cashOnDay} টাকা\n\nআসন নিশ্চিত করতে অগ্রিম (বিকাশ/নগদ/রকেট/কার্ড/ব্যাংক) দিয়ে ট্রানজ্যাকশন আইডি জমা দিন।\nবাতিল: ৫+ দিন আগে অগ্রিমের ৫০% রিফান্ড; ৫ দিনের মধ্যে রিফান্ড/তারিখ বদল নেই।\n\nWanderLantern · 01617105850 · ঢাকা, বাংলাদেশ`],
  },
  payment_verified: {
    en: (d) => [`Advance verified — booking ${d.id} confirmed`,
      `Hello ${d.name},\n\nYour 20% advance (BDT ${d.advance}) is verified. Booking ${d.id} for ${d.tourName} on ${d.date} is confirmed.\nRemaining 80% cash on tour day: BDT ${d.cashOnDay}. See you soon!\n\nWanderLantern · 01617105850`],
    bn: (d) => [`অগ্রিম যাচাই হয়েছে — বুকিং ${d.id} নিশ্চিত`,
      `হ্যালো ${d.name},\n\nআপনার ২০% অগ্রিম (${d.advance} টাকা) যাচাই হয়েছে। ${d.date} তারিখে ${d.tourName} বুকিং ${d.id} নিশ্চিত।\nট্যুরের দিনে বাকি ৮০% নগদ: ${d.cashOnDay} টাকা। শীঘ্রই দেখা হবে!\n\nWanderLantern · 01617105850`],
  },
  booking_cancelled: {
    en: (d) => [`Booking ${d.id} cancelled`,
      `Hello ${d.name},\n\nBooking ${d.id} (${d.tourName}, ${d.date}) is cancelled.\nRefund: BDT ${d.refundAmount} (${d.refundStatus}).\nPolicy: 5+ days before = 50% advance refund; inside 5 days no refund.\n\nWanderLantern · 01617105850`],
    bn: (d) => [`বুকিং ${d.id} বাতিল হয়েছে`,
      `হ্যালো ${d.name},\n\nবুকিং ${d.id} (${d.tourName}, ${d.date}) বাতিল হয়েছে।\nরিফান্ড: ${d.refundAmount} টাকা (${d.refundStatus})।\nনীতি: ৫+ দিন আগে অগ্রিমের ৫০% রিফান্ড; ৫ দিনের মধ্যে রিফান্ড নেই।\n\nWanderLantern · 01617105850`],
  },
  tour_reminder: {
    en: (d) => [`Reminder: ${d.tourName} on ${d.date}`,
      `Hello ${d.name},\n\nYour tour ${d.tourName} is on ${d.date} (${d.people} people, booking ${d.id}).\nPlease carry BDT ${d.cashOnDay} cash (80%) and a valid ID. Arrive at the meeting point on time.\n\nWanderLantern · 01617105850`],
    bn: (d) => [`রিমাইন্ডার: ${d.date} তারিখে ${d.tourName}`,
      `হ্যালো ${d.name},\n\nআপনার ট্যুর ${d.tourName} ${d.date} তারিখে (${d.people} জন, বুকিং ${d.id})।\n৮০% নগদ ${d.cashOnDay} টাকা ও বৈধ আইডি সঙ্গে রাখুন। সময়মতো মিটিং পয়েন্টে আসুন।\n\nWanderLantern · 01617105850`],
  },
  waitlist_joined: {
    en: (d) => [`Waitlist joined — ${d.tourName} ${d.date}`,
      `Hello ${d.name},\n\nYou are on the waitlist for ${d.tourName} on ${d.date} (${d.people} people). We will email you if a seat opens.\n\nWanderLantern · 01617105850`],
    bn: (d) => [`ওয়েটলিস্টে যোগ দিয়েছেন — ${d.tourName} ${d.date}`,
      `হ্যালো ${d.name},\n\nআপনি ${d.date} তারিখে ${d.tourName} ট্যুরের ওয়েটলিস্টে আছেন (${d.people} জন)। আসন খালি হলে ইমেইল করব।\n\nWanderLantern · 01617105850`],
  },
  waitlist_seat_available: {
    en: (d) => [`Seat available — ${d.tourName} ${d.date}, book now`,
      `Hello ${d.name},\n\nA seat opened for ${d.tourName} on ${d.date}. Please book now to confirm — the seat is not held.\n\nWanderLantern · 01617105850`],
    bn: (d) => [`আসন খালি — ${d.tourName} ${d.date}, এখনই বুক করুন`,
      `হ্যালো ${d.name},\n\n${d.date} তারিখে ${d.tourName} ট্যুরে আসন খালি হয়েছে। নিশ্চিত করতে এখনই বুক করুন — আসন ধরে রাখা হয়নি।\n\nWanderLantern · 01617105850`],
  },
  corporate_received: {
    en: (d) => [`Corporate tour request ${d.id} received`,
      `Hello ${d.name},\n\nWe received your corporate custom tour request ${d.id} (${d.company}, ${d.people} people${d.destination ? `, ${d.destination}` : ''}). Our team will reply with a custom plan and quotation.\n\nWanderLantern · 01617105850`],
    bn: (d) => [`কর্পোরেট ট্যুর অনুরোধ ${d.id} পেয়েছি`,
      `হ্যালো ${d.name},\n\nআপনার কর্পোরেট কাস্টম ট্যুর অনুরোধ ${d.id} পেয়েছি (${d.company}, ${d.people} জন${d.destination ? `, ${d.destination}` : ''})। আমাদের টিম কাস্টম প্ল্যান ও কোটেশন জানাবে।\n\nWanderLantern · 01617105850`],
  },
};
export const smtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

async function trySend(record) {
  if (!smtpConfigured()) { record.reason = 'SMTP not configured — email queued, not sent'; return record; }
  try {
    const nodemailer = (await import('nodemailer')).default;
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: record.to, subject: record.subject, text: record.body,
    });
    record.status = 'sent'; record.sentAt = nowIso(); record.reason = '';
  } catch (e) {
    record.status = e.code === 'ERR_MODULE_NOT_FOUND' ? 'queued' : 'failed';
    record.reason = e.code === 'ERR_MODULE_NOT_FOUND'
      ? 'SMTP configured but nodemailer not installed — email queued, not sent'
      : `SMTP send failed: ${e.message}`;
  }
  return record;
}

export async function queueEmail({ to, lang = 'en', template, data = {}, bookingId = '' }) {
  if (!to) return null;
  const make = (T[template] && (T[template][lang] || T[template].en)) || T.booking_confirmation.en;
  const [subject, body] = make(data);
  const record = insert('emails', {
    id: genId('MAIL'), to, lang, template, bookingId, subject, body,
    status: 'queued', reason: '', createdAt: nowIso(),
  });
  await trySend(record);
  update('emails', record);
  return { id: record.id, to: record.to, template, status: record.status, reason: record.reason };
}
export const emailsForBooking = (bookingId) =>
  filter('emails', (e) => e.bookingId === bookingId)
    .map(({ id, to, template, status, reason, createdAt }) => ({ id, to, template, status, reason, createdAt }));

// Reminder job: queue reminders for active bookings departing within N days
// that have an email and were not reminded yet. Testable via admin endpoint.
export async function queueReminders(daysAhead = 3) {
  const due = state.bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'completed'
    && b.email && !b.remindedAt && daysUntil(b.date) >= 0 && daysUntil(b.date) <= daysAhead);
  const results = [];
  for (const b of due) {
    const r = await queueEmail({ to: b.email, lang: b.lang || 'en', template: 'tour_reminder', data: b, bookingId: b.id });
    b.remindedAt = nowIso(); update('bookings', b);
    results.push({ bookingId: b.id, email: r });
  }
  return { checked: state.bookings.length, due: due.length, queued: results };
}
