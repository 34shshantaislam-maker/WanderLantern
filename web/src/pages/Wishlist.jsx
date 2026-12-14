import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PACKAGES, spotById } from '../../../shared/data.js';
import { PageHero, TourCard, Stars, useWishlist } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { api, useAuth } from '../auth.jsx';

export function Wishlist() {
  const { t } = useLang();
  const [wish, toggleWish] = useWishlist();
  const saved = PACKAGES.filter((p) => wish.includes(p.id));
  return <main>
    <PageHero badge={t('wishlist')} title={t('wishlist')} sub={t('wishlistSub')} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      {saved.length === 0
        ? <div className="panel" style={{ textAlign: 'center', maxWidth: 560, margin: '0 auto' }}>
            <p>{t('noWishlist')}</p><Link className="btn" to="/tours">{t('bookNow')}</Link></div>
        : <div className="grid c3">{saved.map((p) => (
            <TourCard key={p.id} pkg={p} spot={spotById(p.spotId)} wish onWish={toggleWish} />))}</div>}
    </div></section>
  </main>;
}

// Verified reviews for a tour: seed reviews + real reviews from travellers
// whose advance payment was verified (or tour completed). Server enforces it.
export function ReviewsSection({ pkg }) {
  const { t, lang } = useLang(); const { user } = useAuth();
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(5); const [text, setText] = useState('');
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api(`/api/tours/${pkg.id}/reviews`, { auth: false }).then(setData).catch(() => setData({ reviews: [], count: 0 }));
  useEffect(() => { load(); }, [pkg.id]);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setMsg(''); setBusy(true);
    try {
      await api(`/api/tours/${pkg.id}/reviews`, { method: 'POST', body: { rating, text } });
      setMsg(t('reviewThanks')); setText(''); load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <div className="panel">
    <h3>{t('reviews')}{data?.average ? <> — <Stars r={data.average} /> {data.average} ({data.count})</> : ''}</h3>
    {data === null && <p className="meta">…</p>}
    {data?.reviews.map((r, i) => (
      <article key={r.id || i} style={{ padding: '14px 0', borderBottom: '1px dashed var(--line)' }}>
        <Stars r={r.rating} /> <b>{r.name}</b>{r.place ? <span className="meta"> · {r.place}</span> : ''}
        {' '}<span className="badge">{t('verifiedBooking')}</span>
        <p style={{ margin: '8px 0 0', lineHeight: 1.65, color: '#33473e' }}>{r.text}</p>
      </article>))}
    <h4 style={{ marginTop: 24 }}>{t('writeReview')}</h4>
    <p className="meta">{t('reviewEligibleNote')}</p>
    {!user
      ? <p><Link className="btn small" to="/login">{t('login')}</Link> <span className="meta">{t('loginToReview')}</span></p>
      : <form onSubmit={submit}>
          <div className="field"><label>{t('yourRating')}</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setRating(n)}
                  style={{ border: 0, background: 'none', cursor: 'pointer', fontSize: '1.7rem', lineHeight: 1, color: n <= rating ? '#f5a623' : '#d7e5dd' }}>★</button>
              ))}
            </div></div>
          <div className="field" style={{ marginTop: 12 }}><label>{t('reviewText')}</label>
            <textarea required rows="3" maxLength="1000" value={text} onChange={(e) => setText(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার অভিজ্ঞতা লিখুন…' : 'How was your trip?'} /></div>
          {msg && <div className="success" style={{ marginTop: 14 }}>{msg}</div>}
          {error && <div className="notice" style={{ marginTop: 14 }}>{error}</div>}
          <button className="btn small" type="submit" disabled={busy} style={{ marginTop: 16 }}>{busy ? '…' : t('submitReview')}</button>
        </form>}
  </div>;
}
