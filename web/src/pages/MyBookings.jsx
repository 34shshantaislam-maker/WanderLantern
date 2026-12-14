import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHero, Icon } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { api, useAuth } from '../auth.jsx';
import { fmtBDT } from '../config.js';
import { PaymentPanel } from './Payment.jsx';

export function WaitlistForm({ tourId, date, people, onJoined }) {
  const { t } = useLang(); const { user } = useAuth();
  const [f, setF] = useState({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '' });
  const [done, setDone] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (done) return <div className="success" style={{ marginTop: 16 }}><b>{t('waitlistJoined')}</b>
    <div className="kv"><span>{t('bookingId')}</span><b>{done.id}</b></div>
    <div className="kv"><span>{t('tourDate')}</span><b>{done.date} · {done.people} {t('people')}</b></div></div>;
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const d = await api('/api/waitlist', { method: 'POST', body: { tourId, date, people, lang: document.documentElement.lang, ...f } });
      setDone(d.waitlist); onJoined?.(d.waitlist);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <form onSubmit={submit} style={{ marginTop: 16 }}>
    <h3>{t('joinWaitlist')} — {date}</h3>
    <div className="form-grid">
      <div className="field"><label>{t('name')}</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div className="field"><label>{t('phone')}</label><input required pattern="[0-9+ -]{10,15}" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="01XXXXXXXXX" /></div>
      <div className="field full"><label>{t('email')}</label><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
    </div>
    {error && <div className="notice" style={{ marginTop: 14 }}>{error}</div>}
    <button className="btn" type="submit" disabled={busy} style={{ marginTop: 16 }}>{busy ? '…' : t('joinWaitlist')}</button>
  </form>;
}

function BookingCard({ booking, onChange }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!window.confirm(`${t('confirmCancel')}\n${t('refundPolicyNote')}`)) return;
    setBusy(true); setError('');
    try {
      const d = await api(`/api/bookings/${booking.id}/cancel`, { method: 'POST', body: { phone: booking.phone } });
      onChange(d.booking);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const rp = booking.refundPreview;
  return <article className="panel">
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
      <div>
        <h3 style={{ marginBottom: 4 }}><Link to={`/tour/${booking.tourId}`}>{booking.tourName}</Link></h3>
        <p className="meta"><span><Icon n="calendar" s={15} />{booking.date}</span>
          <span><Icon n="users" s={15} />{booking.people} {t('people')}</span>
          <span>{t('bookingId')}: <b>{booking.id}</b></span></p>
      </div>
      <div style={{ textAlign: 'right' }}>
        <span className={`badge ${booking.status === 'cancelled' ? 'amber' : booking.status === 'confirmed' || booking.status === 'completed' ? '' : 'sky'}`}>{booking.status}</span>{' '}
        <span className={`badge ${booking.paymentStatus === 'verified' ? '' : 'amber'}`}>{booking.paymentStatus}</span>
        <div className="price" style={{ marginTop: 8 }}>{fmtBDT(booking.total)}</div>
      </div>
    </div>
    <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(booking.advance)}</b></div>
    <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(booking.cashOnDay)}</b></div>
    {booking.status === 'cancelled' && <div className="kv"><span>{t('refund')}</span>
      <b>{fmtBDT(booking.refundAmount || 0)} ({booking.refundStatus})</b></div>}
    {rp && booking.status !== 'cancelled' && <p className="meta" style={{ marginTop: 10 }}>
      {rp.daysUntilTour} {t('daysToTour')} · {rp.eligible
        ? `${t('refund')}: ${fmtBDT(rp.refundAmount)} (50% ${t('advance')})`
        : t('refundPolicyNote')}</p>}
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
      <button className="btn small ghost" onClick={() => setOpen(!open)}>{open ? t('hide') : t('details')}</button>
      {booking.status !== 'cancelled' && booking.status !== 'completed' &&
        <button className="btn small ghost" disabled={busy} onClick={cancel}>{busy ? '…' : t('cancelBooking')}</button>}
    </div>
    {error && <div className="notice" style={{ marginTop: 14 }}>{error}</div>}
    {open && <div style={{ marginTop: 16 }}>
      <div className="kv"><span>{t('name')}</span><b>{booking.name}</b></div>
      <div className="kv"><span>{t('phone')}</span><b>{booking.phone}</b></div>
      {booking.email && <div className="kv"><span>{t('email')}</span><b>{booking.email}</b></div>}
      {booking.couponDiscount > 0 && <div className="kv"><span>{t('discount')} ({booking.couponCode})</span><b>-{fmtBDT(booking.couponDiscount)}</b></div>}
      <div className="kv"><span>{t('subtotal')}</span><b>{fmtBDT(booking.subtotal || booking.total)}</b></div>
      {(booking.emails || []).map((e) => <div className="kv" key={e.id}>
        <span>{t('emailStatus')}: {e.template}</span><b>{e.status}</b></div>)}
      {(booking.payments || []).map((p) => <div className="kv" key={p.id}>
        <span>{t('paymentStatus')}: {p.method} {p.transactionId}</span><b>{p.status} · {fmtBDT(p.amount)}</b></div>)}
      {booking.status !== 'cancelled' && booking.paymentStatus !== 'verified' &&
        <PaymentPanel booking={booking} onUpdate={onChange} />}
      <p className="meta" style={{ marginTop: 12 }}>{lang === 'bn'
        ? 'বাতিল নীতি: ৫+ দিন আগে ৫০% অগ্রিম রিফান্ড, ৫ দিনের মধ্যে রিফান্ড/তারিখ বদল নেই।'
        : 'Policy: cancel 5+ days before for 50% advance refund; inside 5 days no refund, no date change.'}</p>
    </div>}
  </article>;
}

export function MyBookings() {
  const { t } = useLang();
  const [bookings, setBookings] = useState(null); const [waitlist, setWaitlist] = useState([]);
  const [error, setError] = useState('');
  const load = () => {
    api('/api/my/bookings').then(setBookings).catch((e) => setError(e.message));
    api('/api/my/waitlist').then(setWaitlist).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const replace = (b) => setBookings((list) => list.map((x) => x.id === b.id ? b : x));
  return <main>
    <PageHero badge={t('account')} title={t('myBookings')} sub={t('refundPolicyNote')} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap" style={{ maxWidth: 860 }}>
      {error && <div className="notice">{error}</div>}
      {bookings === null && !error && <p>…</p>}
      {bookings?.length === 0 && <div className="panel" style={{ textAlign: 'center' }}>
        <p>{t('noBookings')}</p><Link className="btn" to="/tours">{t('bookNow')}</Link></div>}
      {bookings?.map((b) => <BookingCard key={b.id} booking={b} onChange={replace} />)}
      <h2 style={{ marginTop: 40 }}>{t('waitlist')}</h2>
      {waitlist.filter((w) => w.status !== 'cancelled').length === 0 && <p className="meta">{t('noWaitlist')}</p>}
      {waitlist.filter((w) => w.status !== 'cancelled').map((w) => (
        <div className="panel" key={w.id}>
          <h3 style={{ marginBottom: 4 }}>{w.tourName}</h3>
          <p className="meta">{w.date} · {w.people} {t('people')} · {w.id}</p>
          <span className={`badge ${w.status === 'seat_available' ? '' : 'sky'}`}>
            {w.status === 'seat_available' ? t('seatAvailable') : t('waitlistWaiting')}</span>
          <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
            {w.status === 'seat_available' && <Link className="btn small" to={`/book/${w.tourId}`}>{t('bookNow')}</Link>}
            <button className="btn small ghost" onClick={async () => {
              await api(`/api/waitlist/${w.id}`, { method: 'DELETE' }); load();
            }}>{t('remove')}</button>
          </div>
        </div>))}
    </div></section>
  </main>;
}

export function GuestLookup() {
  const { t } = useLang();
  const [f, setF] = useState({ id: '', phone: '' });
  const [booking, setBooking] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { const d = await api('/api/bookings/lookup', { method: 'POST', auth: false, body: f }); setBooking(d.booking); }
    catch (err) { setError(err.message); setBooking(null); } finally { setBusy(false); }
  };
  return <main>
    <PageHero badge={t('bookNow')} title={t('guestLookup')} sub={t('refundPolicyNote')} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap" style={{ maxWidth: 860 }}>
      <form className="panel" onSubmit={submit}>
        <div className="form-grid">
          <div className="field"><label>{t('bookingId')}</label>
            <input required value={f.id} onChange={(e) => setF({ ...f, id: e.target.value.toUpperCase() })} placeholder="WL-XXXXXXXX" /></div>
          <div className="field"><label>{t('phone')}</label>
            <input required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="01XXXXXXXXX" /></div>
        </div>
        {error && <div className="notice" style={{ marginTop: 14 }}>{error}</div>}
        <button className="btn" type="submit" disabled={busy} style={{ marginTop: 18 }}>{busy ? '…' : t('findBooking')}</button>
      </form>
      {booking && <BookingCard booking={booking} onChange={setBooking} />}
    </div></section>
  </main>;
}
