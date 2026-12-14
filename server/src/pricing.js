// Pricing + coupon rules. Advance is always 20% online, 80% cash on tour day.
export const COUPONS = {
  WANDER10: { percent: 10, label: '10% off' },
  SEASON15: { percent: 15, label: '15% seasonal off' },
  EARLYBIRD: { percent: 5, label: '5% early bird off', minDaysBefore: 30 },
  GROUP6: { percent: 8, label: '8% group off', minPeople: 6 },
  REFER: { percent: 5, label: '5% referral off' },
};
export const daysUntil = (dateStr, from = new Date()) => {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target - start) / 86400000);
};
export function couponCheck(code, { date, people }) {
  if (!code) return { ok: true, percent: 0 };
  const coupon = COUPONS[String(code).trim().toUpperCase()];
  if (!coupon) return { ok: false, error: 'Invalid coupon code' };
  if (coupon.minPeople && people < coupon.minPeople) {
    return { ok: false, error: `${code.toUpperCase()} needs at least ${coupon.minPeople} people` };
  }
  if (coupon.minDaysBefore && daysUntil(date) < coupon.minDaysBefore) {
    return { ok: false, error: `${code.toUpperCase()} needs booking ${coupon.minDaysBefore}+ days before departure` };
  }
  return { ok: true, percent: coupon.percent, label: coupon.label, code: String(code).trim().toUpperCase() };
}
export function priceBooking(pkg, people, couponPercent = 0) {
  const unitPrice = Math.round(pkg.price * (1 - pkg.discount / 100));
  const subtotal = unitPrice * people;
  const couponDiscount = Math.round(subtotal * couponPercent / 100);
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
