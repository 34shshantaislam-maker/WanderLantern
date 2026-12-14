import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { PACKAGES, spotById, pkgById } from '../../../shared/data.js';
import { Icon, ScenicArt, SpotImage, TourCard, PageHero, Stars, useWishlist, useLiveCatalog, Honeypot, CaptchaField } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { SITE, fmtBDT } from '../config.js';
import { api, useAuth } from '../auth.jsx';
import { PaymentPanel } from './Payment.jsx';
import { WaitlistForm } from './MyBookings.jsx';
import { ReviewsSection } from './Wishlist.jsx';
import { useSeo, BASE } from '../seo.jsx';
import { spotTitle, spotDesc, tourTitle, tourDesc, spotLd, tourLd, productLd, breadcrumbLd } from '../../../shared/seo.js';

function Weather({ spot }) {
  const { t, lang } = useLang();
  const [w, setW] = useState(null); const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${spot.lat}&longitude=${spot.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia%2FDhaka`)
      .then(r => r.json()).then(d => { if (live) setW(d.current); }).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [spot.id]);
  return (
    <div className="panel"><h3><Icon n="sun" /> {t('weather')} — {lang === 'bn' ? spot.nameBn : spot.name}</h3>
      {w ? <div>
        <div className="kv"><span>{lang === 'bn' ? 'তাপমাত্রা' : 'Temperature'}</span><b>{Math.round(w.temperature_2m)}°C</b></div>
        <div className="kv"><span>{lang === 'bn' ? 'আর্দ্রতা' : 'Humidity'}</span><b>{w.relative_humidity_2m}%</b></div>
        <div className="kv"><span>{lang === 'bn' ? 'বাতাস' : 'Wind'}</span><b>{Math.round(w.wind_speed_10m)} km/h</b></div>
        <p className="meta" style={{ marginTop: 10 }}>Open-Meteo · {w.time?.replace('T', ' ')}</p>
      </div> : <p style={{ color: 'var(--muted)' }}>{err
        ? (lang === 'bn' ? 'আবহাওয়া এখন লোড হচ্ছে না — ট্যুরের আগে আমরা আপডেট জানাব।' : 'Weather could not load right now — we will share updates before your tour.')
        : (lang === 'bn' ? 'আবহাওয়া লোড হচ্ছে…' : 'Loading weather…')}</p>}
    </div>
  );
}
const MapPanel = ({ spot }) => {
  const { t, lang } = useLang();
  const d = 0.18;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${spot.lon - d}%2C${spot.lat - d}%2C${spot.lon + d}%2C${spot.lat + d}&layer=mapnik&marker=${spot.lat}%2C${spot.lon}`;
  return <div className="panel"><h3><Icon n="pin" /> {t('map')} — {lang === 'bn' ? spot.nameBn : spot.name}</h3>
    <iframe className="map-frame" title={`${spot.name} map`} src={src} loading="lazy" />
    <p className="meta" style={{ marginTop: 10 }}>{spot.lat.toFixed(4)}, {spot.lon.toFixed(4)} · <a style={{ color: 'var(--green)', fontWeight: 700 }} target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${spot.lat}&mlon=${spot.lon}#map=11/${spot.lat}/${spot.lon}`}>OpenStreetMap</a></p></div>;
};
const Policy = () => {
  const { t, lang } = useLang();
  return <div className="panel"><h3><Icon n="shield" /> {t('cancellation')}</h3>
    <ul className="checklist">
      <li><Icon n="check" />{lang === 'bn' ? 'ট্যুরের ৫ দিন আগে বাতিল: অগ্রিমের ৫০% রিফান্ড।' : 'Cancel before 5 days of tour: 50% of advance refunded.'}</li>
      <li><Icon n="x" />{lang === 'bn' ? '৫ দিনের মধ্যে বাতিল: কোনো রিফান্ড নেই, তারিখ বদল নেই।' : 'Cancel inside 5 days: no refund, no date change.'}</li>
      <li><Icon n="check" />{lang === 'bn' ? '২০% অগ্রিম অনলাইনে, ৮০% ট্যুরের দিনে নগদ।' : '20% advance online, 80% cash on tour day.'}</li>
    </ul></div>;
};

export function SpotPage() {
  const { id } = useParams(); const { lang, t } = useLang();
  const [wish, toggleWish] = useWishlist();
  const spot = spotById(id);
  const live = useLiveCatalog();
  useSeo(spot ? { title: spotTitle(spot), description: spotDesc(spot), path: `/spot/${spot.id}`, image: `/images/spots/${spot.id}.webp`, lang,
    jsonLd: [spotLd(BASE, spot), breadcrumbLd(BASE, [['Home', '/'], ['Destinations', '/destinations'], [spot.name, `/spot/${spot.id}`]])] }
    : { title: '404 | WanderLantern', description: 'Page not found.', path: '/destinations', lang, noindex: true });
  if (!spot || !live.spotLive(spot.id)) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>404</h1><Link className="btn" to="/destinations">{t('destinations')}</Link></main>;
  const pkgs = PACKAGES.filter(p => p.spotId === spot.id).map(p => live.pkg(p)).filter(p => !p.inactive);
  return <main>
    <PageHero badge={`${spot.region} · ★ ${spot.rating}`} title={lang === 'bn' ? spot.nameBn : spot.name} sub={lang === 'bn' ? spot.descBn : spot.desc} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      <div className="gallery"><SpotImage spot={spot} eager /></div>
      <div className="grid c2" style={{ marginTop: 26 }}>
        <div className="panel"><h3>{lang === 'bn' ? 'আকর্ষণ' : 'Highlights'}</h3>
          <ul className="checklist">{spot.highlights.map(h => <li key={h}><Icon n="spark" />{h}</li>)}</ul></div>
        <Weather spot={spot} />
      </div>
      <MapPanel spot={spot} />
      <div className="sec-head"><div><h2>{lang === 'bn' ? spot.nameBn : spot.name} — {t('tours')}</h2><p>Budget · Standard · Luxury</p></div></div>
      <div className="grid c3">{pkgs.map(p => <TourCard key={p.id} pkg={p} spot={spot} wish={wish.includes(p.id)} onWish={toggleWish} />)}</div>
    </div></section>
  </main>;
}

export function TourPage() {
  const { id } = useParams(); const { lang, t } = useLang();
  const [wish, toggleWish] = useWishlist();
  const [thumb, setThumb] = useState(0);
  const live = useLiveCatalog();
  const basePkg = pkgById(id);
  const pkg = basePkg ? live.pkg(basePkg) : null;
  const seoSpot = basePkg ? spotById(basePkg.spotId) : null;
  useSeo(basePkg && seoSpot ? { title: tourTitle(pkg, seoSpot), description: tourDesc(pkg, seoSpot), path: `/tour/${pkg.id}`, image: `/images/spots/${seoSpot.id}.webp`, lang,
    jsonLd: [tourLd(BASE, pkg, seoSpot), productLd(BASE, pkg, seoSpot), breadcrumbLd(BASE, [['Home', '/'], ['Tours', '/tours'], [seoSpot.name, `/spot/${seoSpot.id}`], [pkg.name, `/tour/${pkg.id}`]])] }
    : { title: '404 | WanderLantern', description: 'Page not found.', path: '/tours', lang, noindex: true });
  if (!pkg || pkg.inactive) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>404</h1><Link className="btn" to="/tours">{t('tours')}</Link></main>;
  const spot = spotById(pkg.spotId);
  const unit = pkg.price * (1 - pkg.discount / 100);
  const related = PACKAGES.filter(p => p.spotId !== spot.id && (p.type === pkg.type || p.tier === pkg.tier)).map(p => live.pkg(p)).filter(p => !p.inactive).slice(0, 3);
  const artTypes = [spot.type, 'hill', 'sea', 'forest'];
  return <main>
    <PageHero badge={`${t(pkg.tier)} · ${t(pkg.type === 'corporate' ? 'corporateT' : pkg.type)}`}
      title={lang === 'bn' ? pkg.nameBn : pkg.name} sub={lang === 'bn' ? spot.descBn : spot.desc} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      <div className="detail-grid">
        <div>
          <div className="gallery"><SpotImage spot={spot} title={pkg.name} variant={thumb} eager /></div>
          <div className="thumbs">{artTypes.map((ty, i) =>
            <button key={i} className={thumb === i ? 'on' : ''} aria-pressed={thumb === i} onClick={() => setThumb(i)} aria-label={`${pkg.name} photo view ${i + 1} of ${artTypes.length}`}><SpotImage spot={spot} variant={i} /></button>)}</div>
          <div className="panel" style={{ marginTop: 24 }}>
            <div className="meta" style={{ fontSize: '1rem' }}>
              <span><Icon n="pin" />{lang === 'bn' ? spot.nameBn : spot.name}, {spot.region}</span>
              <span><Icon n="clock" />{pkg.days} {pkg.days > 1 ? t('days') : t('day')}</span>
              <span><Icon n="users" />{pkg.groupSize} {t('people')}</span>
              <span><Stars r={pkg.rating} /> {pkg.rating} ({pkg.reviews})</span>
            </div>
            <h2 style={{ marginTop: 22 }}>{t('itinerary')}</h2>
            {pkg.itinerary.map(d => <div className="day" key={d.day}>
              <div className="daynum">{t('day')}<br />{d.day}</div>
              <div><h4>{lang === 'bn' ? d.titleBn : d.title}</h4><p>{d.desc}</p></div></div>)}
          </div>
          <div className="grid c2">
            <div className="panel"><h3>{t('included')}</h3><ul className="checklist">{pkg.inclusions.map(x => <li key={x}><Icon n="check" />{x}</li>)}</ul></div>
            <div className="panel"><h3>{t('excluded')}</h3><ul className="checklist">{pkg.exclusions.map(x => <li key={x}><Icon n="x" />{x}</li>)}</ul></div>
          </div>
          <Weather spot={spot} /><MapPanel spot={spot} /><Policy /><ReviewsSection pkg={pkg} />
        </div>
        <aside className="sticky">
          <div className="panel">
            <div className="price" style={{ fontSize: '2rem' }}>{pkg.discount > 0 && <span className="oldprice">{fmtBDT(pkg.price)}</span>}{fmtBDT(unit)}<small>{t('perPerson')}</small></div>
            <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(unit * 0.2)}</b></div>
            <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(unit * 0.8)}</b></div>
            <h3 style={{ marginTop: 22 }}>{t('departureDates')}</h3>
            {pkg.departures.map(d => <div className="kv" key={d.date}><span><Icon n="calendar" s={15} /> {d.date}</span>
              <b style={{ color: d.seatsLeft <= 5 ? '#c2410c' : 'var(--green)' }}>{d.seatsLeft} {t('seatsLeft')}</b></div>)}
            <Link className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 20 }} to={`/book/${pkg.id}`}>{t('bookThisTour')}</Link>
            <button className="btn ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }} onClick={() => toggleWish(pkg.id)}>
              <Icon n="heart" />{wish.includes(pkg.id) ? t('saved') : t('save')}</button>
            <p className="meta" style={{ marginTop: 14 }}><Icon n="phone" s={15} /><a href={SITE.phoneHref}>{SITE.phone}</a></p>
          </div>
        </aside>
      </div>
      <div className="sec-head" style={{ marginTop: 50 }}><div><h2>{t('related')}</h2></div></div>
      <div className="grid c3">{related.map(p => <TourCard key={p.id} pkg={p} spot={spotById(p.spotId)} wish={wish.includes(p.id)} onWish={toggleWish} />)}</div>
    </div></section>
  </main>;
}

export function BookingPage() {
  const { id } = useParams(); const { lang, t } = useLang(); const { user } = useAuth();
  const catalog = useLiveCatalog();
  const basePkg = pkgById(id);
  const pkg = basePkg ? catalog.pkg(basePkg) : null;
  const [date, setDate] = useState(pkg?.departures[0]?.date || '');
  const [people, setPeople] = useState(2);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [departures, setDepartures] = useState(pkg?.departures || []);
  const [live, setLive] = useState(false);
  const [coupon, setCoupon] = useState(''); const [applied, setApplied] = useState(null);
  const [done, setDone] = useState(null); const [emailStatus, setEmailStatus] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [hp, setHp] = useState(''); const [captchaToken, setCaptchaToken] = useState('');
  useEffect(() => { if (user) setForm((f) => ({ name: f.name || user.name, phone: f.phone || user.phone || '', email: f.email || user.email })); }, [user]);
  useEffect(() => {
    if (!pkg) return;
    api(`/api/tours/${pkg.id}/availability`, { auth: false })
      .then((d) => { setDepartures(d.departures); setLive(true); })
      .catch(() => setLive(false));
  }, [pkg?.id]);
  if (!pkg || pkg.inactive) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>404</h1><Link className="btn" to="/tours">{t('tours')}</Link></main>;
  const spot = spotById(pkg.spotId);
  const dep = departures.find(d => d.date === date);
  const unit = Math.round(pkg.price * (1 - pkg.discount / 100));
  const subtotal = unit * people;
  const couponDiscount = applied ? Math.min(applied.couponDiscount ?? Math.round(subtotal * applied.percent / 100), subtotal) : 0;
  const total = subtotal - couponDiscount, advance = Math.round(total * 0.2);
  const notEnough = dep && people > dep.seatsLeft;
  const applyCoupon = async () => {
    setError('');
    try {
      const d = await api('/api/coupons/validate', { method: 'POST', auth: false, body: { code: coupon, tourId: pkg.id, date, people } });
      setApplied(d);
    } catch (e) { setApplied(null); setError(e.message); }
  };
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const d = await api('/api/bookings', { method: 'POST', body: { tourId: pkg.id, date, people, couponCode: applied?.code || '', lang, website_url: hp, captchaToken, ...form } });
      setEmailStatus(d.email);
      setDone(d.booking);
      setDepartures((ds) => ds.map((x) => x.date === date ? { ...x, seatsLeft: d.seatsLeft } : x));
    } catch (err) {
      setError(err.message === 'Failed to fetch'
        ? (lang === 'bn' ? 'সার্ভারে সংযোগ হচ্ছে না — বুকিং হয়নি। API চালু করে আবার চেষ্টা করুন।' : 'Could not reach the server — booking was NOT created. Please try again when the API is running.')
        : err.message);
    } finally { setBusy(false); }
  };
  return <main>
    <PageHero badge={t('bookNow')} title={lang === 'bn' ? pkg.nameBn : pkg.name} sub={`${lang === 'bn' ? spot.nameBn : spot.name} · ${pkg.days} ${t('days')} · ${fmtBDT(unit)} ${t('perPerson')}`} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      {done ? <div className="success reveal" style={{ maxWidth: 760, margin: '0 auto' }}>
          <h2 style={{ marginTop: 0 }}>{t('bookingSuccess')}</h2><p>{t('bookingSuccessSub')}</p>
          <div className="kv"><span>{t('bookingId')}</span><b>{done.id}</b></div>
          <div className="kv"><span>{t('tours')}</span><b>{done.tourName}</b></div>
          <div className="kv"><span>{t('date')}</span><b>{done.date}</b></div>
          <div className="kv"><span>{t('people')}</span><b>{done.people}</b></div>
          {done.couponDiscount > 0 && <div className="kv"><span>{t('discount')} ({done.couponCode})</span><b>-{fmtBDT(done.couponDiscount)}</b></div>}
          <div className="kv"><span>{t('total')}</span><b>{fmtBDT(done.total)}</b></div>
          <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(done.advance)}</b></div>
          <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(done.cashOnDay)}</b></div>
          {emailStatus && <div className="kv"><span>{t('emailStatus')}</span><b>{emailStatus.status === 'sent' ? `${t('emailSent')} ${emailStatus.to}` : t('emailQueued')}</b></div>}
          <PaymentPanel booking={done} onUpdate={setDone} />
          <p style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link className="btn" to="/tours">{t('viewAll')} {t('tours')}</Link>
            {user
              ? <Link className="btn ghost" to="/my-bookings">{t('viewMyBookings')}</Link>
              : <Link className="btn ghost" to="/booking-lookup">{t('guestLookup')}</Link>}
          </p>
        </div>
      : <div className="detail-grid">
          <form className="panel" onSubmit={submit}>
            <h2>{t('bookThisTour')}</h2>
            <p className="meta">{user ? `${t('loggedInAs')} ${user.name} (${user.email})` : t('guestNote')} {!user && <Link to="/login" style={{ color: 'var(--green)', fontWeight: 700 }}>{t('login')}</Link>}</p>
            <div className="form-grid">
              <div className="field"><label>{t('date')} {live ? `· ${t('liveSeats')}` : ''}</label>
                <select value={date} onChange={e => { setDate(e.target.value); setApplied(null); }} required>
                  {departures.map(d => <option key={d.date} value={d.date}>{d.date} — {d.seatsLeft} {t('seatsLeft')}</option>)}
                </select></div>
              <div className="field"><label>{t('people')}</label>
                <input type="number" min="1" max="40" value={people} onChange={e => { setPeople(Math.max(1, Math.min(40, +e.target.value || 1))); setApplied(null); }} required /></div>
              <div className="field"><label>{t('name')}</label><input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your full name" /></div>
              <div className="field"><label>{t('phone')}</label><input required pattern="[0-9+ -]{10,15}" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" /></div>
              <div className="field"><label>{t('email')}</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" /></div>
              <div className="field"><label>{t('coupon')}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} placeholder="WANDER10" style={{ flex: 1 }} />
                  <button type="button" className="btn small ghost" onClick={applyCoupon} disabled={!coupon}>{t('apply')}</button>
                </div>
                {applied && <p className="meta" style={{ color: 'var(--green)', fontWeight: 700, marginTop: 6 }}>{t('couponApplied')}: {applied.code} (-{applied.percent}%)</p>}
              </div>
            </div>
            {notEnough && <><div className="notice" style={{ marginTop: 16 }}>{t('notEnoughSeats')} {dep.seatsLeft} {t('seatsLeft')}.</div>
              <WaitlistForm tourId={pkg.id} date={date} people={people} /></>}
            {error && <div className="notice" style={{ marginTop: 16 }}>{error}</div>}
            <Honeypot value={hp} onChange={e => setHp(e.target.value)} />
            <CaptchaField onToken={setCaptchaToken} />
            <div className="notice" style={{ marginTop: 16 }}>{t('paymentPending')}</div>
            <button className="btn" type="submit" disabled={busy || notEnough} style={{ marginTop: 20, width: '100%', justifyContent: 'center' }}>
              {busy ? '…' : t('submitBooking')}</button>
          </form>
          <aside className="sticky"><div className="panel">
            <div className="gallery" style={{ height: 200 }}><SpotImage spot={spot} title={pkg.name} /></div>
            <h3 style={{ marginTop: 18 }}>{lang === 'bn' ? pkg.nameBn : pkg.name}</h3>
            <div className="kv"><span>{fmtBDT(unit)} × {people} {t('people')}</span><b>{fmtBDT(subtotal)}</b></div>
            {couponDiscount > 0 && <div className="kv"><span>{t('discount')} ({applied.code})</span><b>-{fmtBDT(couponDiscount)}</b></div>}
            <div className="kv"><span>{t('total')}</span><b>{fmtBDT(total)}</b></div>
            <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(advance)}</b></div>
            <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(total - advance)}</b></div>
            <p className="meta" style={{ marginTop: 12 }}>bKash · Nagad · Rocket · Card · Bank</p>
          </div><Policy /></aside>
        </div>}
    </div></section>
  </main>;
}
