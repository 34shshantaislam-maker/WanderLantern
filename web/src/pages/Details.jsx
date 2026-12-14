import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { PACKAGES, spotById, pkgById } from '../../../shared/data.js';
import { Icon, ScenicArt, TourCard, PageHero, Stars, useWishlist } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { SITE, fmtBDT } from '../config.js';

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
  if (!spot) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>404</h1><Link className="btn" to="/destinations">{t('destinations')}</Link></main>;
  const pkgs = PACKAGES.filter(p => p.spotId === spot.id);
  return <main>
    <PageHero badge={`${spot.region} · ★ ${spot.rating}`} title={lang === 'bn' ? spot.nameBn : spot.name} sub={lang === 'bn' ? spot.descBn : spot.desc} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      <div className="gallery"><ScenicArt type={spot.type} seed={spot.seed} title={spot.name} /></div>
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
  const pkg = pkgById(id);
  if (!pkg) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>404</h1><Link className="btn" to="/tours">{t('tours')}</Link></main>;
  const spot = spotById(pkg.spotId);
  const unit = pkg.price * (1 - pkg.discount / 100);
  const related = PACKAGES.filter(p => p.spotId !== spot.id && (p.type === pkg.type || p.tier === pkg.tier)).slice(0, 3);
  const artTypes = [spot.type, 'hill', 'sea', 'forest'];
  return <main>
    <PageHero badge={`${t(pkg.tier)} · ${t(pkg.type === 'corporate' ? 'corporateT' : pkg.type)}`}
      title={lang === 'bn' ? pkg.nameBn : pkg.name} sub={lang === 'bn' ? spot.descBn : spot.desc} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      <div className="detail-grid">
        <div>
          <div className="gallery"><ScenicArt type={artTypes[thumb]} seed={spot.seed + thumb * 7} title={pkg.name} /></div>
          <div className="thumbs">{artTypes.map((ty, i) =>
            <button key={i} className={thumb === i ? 'on' : ''} onClick={() => setThumb(i)} aria-label={`View ${i + 1}`}><ScenicArt type={ty} seed={spot.seed + i * 7} /></button>)}</div>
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
          <Weather spot={spot} /><MapPanel spot={spot} /><Policy />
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
  const { id } = useParams(); const { lang, t } = useLang();
  const pkg = pkgById(id);
  const [date, setDate] = useState(pkg?.departures[0]?.date || '');
  const [people, setPeople] = useState(2);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [done, setDone] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (!pkg) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>404</h1><Link className="btn" to="/tours">{t('tours')}</Link></main>;
  const spot = spotById(pkg.spotId);
  const dep = pkg.departures.find(d => d.date === date);
  const unit = pkg.price * (1 - pkg.discount / 100);
  const total = Math.round(unit * people), advance = Math.round(total * 0.2);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    const payload = { tourId: pkg.id, date, people: +people, ...form };
    try {
      const r = await fetch(`${SITE.apiUrl}/api/bookings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Booking failed');
      setDone(data.booking);
    } catch (err) {
      if (String(err.message).includes('seats') || String(err.message).includes('Invalid')) setError(err.message);
      else { // API offline: save locally so the request is never lost
        const local = { ...payload, tourName: pkg.name, total, advance, cashOnDay: total - advance, status: 'requested-local', createdAt: new Date().toISOString() };
        const all = JSON.parse(localStorage.getItem('wl-bookings') || '[]'); all.push(local);
        localStorage.setItem('wl-bookings', JSON.stringify(all)); setDone(local);
      }
    } finally { setBusy(false); }
  };
  return <main>
    <PageHero badge={t('bookNow')} title={lang === 'bn' ? pkg.nameBn : pkg.name} sub={`${lang === 'bn' ? spot.nameBn : spot.name} · ${pkg.days} ${t('days')} · ${fmtBDT(unit)} ${t('perPerson')}`} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
      {done ? <div className="success reveal" style={{ maxWidth: 760, margin: '0 auto' }}>
          <h2 style={{ marginTop: 0 }}>{t('bookingSuccess')}</h2><p>{t('bookingSuccessSub')}</p>
          <div className="kv"><span>{t('tours')}</span><b>{done.tourName}</b></div>
          <div className="kv"><span>{t('date')}</span><b>{done.date}</b></div>
          <div className="kv"><span>{t('people')}</span><b>{done.people}</b></div>
          <div className="kv"><span>{t('total')}</span><b>{fmtBDT(done.total)}</b></div>
          <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(done.advance)}</b></div>
          <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(done.cashOnDay)}</b></div>
          <p style={{ marginTop: 16 }}><Link className="btn" to="/tours">{t('viewAll')} {t('tours')}</Link></p>
        </div>
      : <div className="detail-grid">
          <form className="panel" onSubmit={submit}>
            <h2>{t('bookThisTour')}</h2>
            <div className="form-grid">
              <div className="field"><label>{t('date')}</label>
                <select value={date} onChange={e => setDate(e.target.value)} required>
                  {pkg.departures.map(d => <option key={d.date} value={d.date}>{d.date} — {d.seatsLeft} {t('seatsLeft')}</option>)}
                </select></div>
              <div className="field"><label>{t('people')}</label>
                <input type="number" min="1" max={dep?.seatsLeft || 40} value={people} onChange={e => setPeople(Math.max(1, +e.target.value))} required /></div>
              <div className="field"><label>{t('name')}</label><input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your full name" /></div>
              <div className="field"><label>{t('phone')}</label><input required pattern="[0-9+ -]{10,15}" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" /></div>
              <div className="field full"><label>{t('email')}</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" /></div>
            </div>
            {error && <div className="notice" style={{ marginTop: 16 }}>{error}</div>}
            <div className="notice" style={{ marginTop: 16 }}>{t('paymentPending')}</div>
            <button className="btn" type="submit" disabled={busy} style={{ marginTop: 20, width: '100%', justifyContent: 'center' }}>
              {busy ? '…' : t('submitBooking')}</button>
          </form>
          <aside className="sticky"><div className="panel">
            <div className="gallery" style={{ height: 200 }}><ScenicArt type={spot.type} seed={spot.seed} title={pkg.name} /></div>
            <h3 style={{ marginTop: 18 }}>{lang === 'bn' ? pkg.nameBn : pkg.name}</h3>
            <div className="kv"><span>{fmtBDT(unit)} × {people} {t('people')}</span><b>{fmtBDT(total)}</b></div>
            <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(advance)}</b></div>
            <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(total - advance)}</b></div>
            <div className="kv"><span>{t('total')}</span><b>{fmtBDT(total)}</b></div>
            <p className="meta" style={{ marginTop: 12 }}>bKash · Nagad · Rocket · Card · Bank</p>
          </div><Policy /></aside>
        </div>}
    </div></section>
  </main>;
}
