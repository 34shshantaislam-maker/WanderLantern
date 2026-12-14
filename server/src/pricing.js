// Pricing + coupon/offer rules. Advance is always 20% online, 80% cash on tour day.
// Coupons live in the store (admin-editable); COUPONS below are the seed set.
export const COUPONS = {
  WANDER10: { percent: 10, label: '10% off', kind: 'coupon' },
  SEASON15: { percent: 15, label: '15% seasonal off', kind: 'seasonal' },
  EARLYBIRD: { percent: 5, label: '5% early bird off', kind: 'early-bird', minDaysBefore: 30 },
  GROUP6: { percent: 8, label: '8% group off', kind: 'group', minPeople: 6 },
  REFER: { percent: 5, label: '5% referral off', kind: 'referral' },
};
export const OFFER_KINDS = ['coupon', 'seasonal', 'early-bird', 'group', 'referral'];
export const daysUntil = (dateStr, from = new Date()) => {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target - start) / 86400000);
};
// list: array of coupon records from the store. Without it, seed coupons apply.
export function couponCheck(code, { date, people }, list = null) {
  if (!code) return { ok: true, percent: 0 };
  const clean = String(code).trim().toUpperCase();
  const coupon = list
    ? list.find((c) => c.code === clean)
    : (COUPONS[clean] ? { code: clean, active: true, ...COUPONS[clean] } : null);
  if (!coupon) return { ok: false, error: 'Invalid coupon code' };
  if (coupon.active === false) return { ok: false, error: `${clean} is no longer active` };
  if (coupon.expiresAt && daysUntil(coupon.expiresAt) < 0) {
    return { ok: false, error: `${clean} expired on ${coupon.expiresAt}` };
  }
  if (coupon.usageLimit && (coupon.usedCount || 0) >= coupon.usageLimit) {
    return { ok: false, error: `${clean} has reached its usage limit` };
  }
  if (coupon.minPeople && people < coupon.minPeople) {
    return { ok: false, error: `${clean} needs at least ${coupon.minPeople} people` };
  }
  if (coupon.minDaysBefore && daysUntil(date) < coupon.minDaysBefore) {
    return { ok: false, error: `${clean} needs booking ${coupon.minDaysBefore}+ days before departure` };
  }
  return { ok: true, percent: coupon.percent, label: coupon.label, code: clean,
    kind: coupon.kind || 'coupon', maxDiscount: coupon.maxDiscount || 0, coupon };
}
export function priceBooking(pkg, people, couponPercent = 0, maxDiscount = 0) {
  const unitPrice = Math.round(pkg.price * (1 - pkg.discount / 100));
  const subtotal = unitPrice * people;
  let couponDiscount = Math.round(subtotal * couponPercent / 100);
  if (maxDiscount > 0) couponDiscount = Math.min(couponDiscount, maxDiscount);
  const total = subtotal - couponDiscount;
  const advance = Math.round(total * 0.2);
  return { unitPrice, subtotal, couponDiscount, total, advance, cashOnDay: total - advance };
}
// Cancellation policy: >=5 days before tour = 50% of advance refunded;
// inside 5 days = no refund, no date change.
export function refundFor(booking, from = new Date()) {
  const days = daysUntil(booking.date, from);
  const eligible = days >= 5;
  return { daysUntilTour: days, eligible, refundAmount: eligible ? Math.round(booking.advance * 0.5) : 0 };
}
