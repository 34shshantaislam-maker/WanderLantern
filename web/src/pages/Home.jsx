import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SPOTS, PACKAGES, REVIEWS, BLOG, spotById } from '../../../shared/data.js';
import { Icon, TourCard, SpotCard, Stars, useWishlist, useLiveCatalog } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { SITE } from '../config.js';
import { useSeo, BASE } from '../seo.jsx';
import { routeMeta, organizationLd, websiteLd } from '../../../shared/seo.js';
import { useEmbeddedImage } from '../images.js';

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#062e3f"/><stop offset=".55" stopColor="#075e63"/><stop offset="1" stopColor="#0e7a4f"/></linearGradient>
        <radialGradient id="hsun"><stop offset="0" stopColor="#fff3c4"/><stop offset="1" stopColor="#ffb703" stopOpacity="0"/></radialGradient>
      </defs>
      <rect width="1440" height="640" fill="url(#hsky)"/>
      <circle cx="1150" cy="150" r="190" fill="url(#hsun)"/>
      <circle cx="1150" cy="150" r="58" fill="#ffdf8e"/>
      <g fill="#fff" opacity=".16" className="cloud"><ellipse cx="300" cy="120" rx="180" ry="34"/><ellipse cx="820" cy="84" rx="220" ry="38"/><ellipse cx="1240" cy="250" rx="160" ry="28"/></g>
      <path d="M0 470 L240 300 L430 430 L640 260 L860 440 L1080 300 L1280 420 L1440 330 L1440 640 L0 640Z" fill="#073b2a" opacity=".5"/>
      <path d="M0 560 L200 420 L420 540 L660 400 L900 550 L1140 430 L1440 540 L1440 640 L0 640Z" fill="#052e20" opacity=".85"/>
      <g fill="#fff" opacity=".8">{[[180,90],[420,60],[640,130],[960,70],[1330,110],[760,180]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i%2?2:3}/>)}</g>
      <g className="glow">
        <path d="M1242 392 v26" stroke="#ffdf8e" strokeWidth="4" strokeLinecap="round"/>
        <rect x="1218" y="418" width="48" height="12" rx="6" fill="#073b2a"/>
        <path d="M1224 430 h36 l6 62 a8 8 0 0 1 -8 9 h-32 a8 8 0 0 1 -8 -9Z" fill="#ffb703"/>
        <circle cx="1242" cy="466" r="13" fill="#fff3c4"/>
        <rect x="1228" y="503" width="28" height="9" rx="4" fill="#073b2a"/>
      </g>
    </svg>
  );
}

function HeroImage() {
  const [err, setErr] = useState(false);
  const src = useEmbeddedImage('hero');
  if (err || !src) return null;
  return <><img className="hero-img" src={src} alt="Bangladesh travel — hills, sea beach and tea gardens" width="1600" height="900" loading="eager" fetchPriority="high" decoding="async" onError={() => setErr(true)} /><div className="hero-shade" aria-hidden="true" /></>;
}

export default function Home() {
  const { lang, t } = useLang();
  const m = routeMeta('/');
  useSeo({ title: lang === 'bn' ? 'WanderLantern — সেরা দামে সহজে ট্যুর বুক করুন' : m.title, description: m.desc, path: '/', lang, jsonLd: [organizationLd(BASE), websiteLd(BASE)] });
  const nav = useNavigate();
  const [wish, toggleWish] = useWishlist();
  const [dest, setDest] = useState(''); const [date, setDate] = useState(''); const [people, setPeople] = useState(2);
  const [email, setEmail] = useState(''); const [subscribed, setSubscribed] = useState(false);
  const live = useLiveCatalog();
  const [blogPosts, setBlogPosts] = useState(BLOG);
  useEffect(() => {
    fetch(`${SITE.apiUrl}/api/blog`).then((r) => r.json())
      .then((d) => { if (Array.isArray(d) && d.length) setBlogPosts(d); }).catch(() => {});
  }, []);
  const deals = [...PACKAGES].map(p => live.pkg(p)).filter(p => !p.inactive && p.discount > 0).sort((a, b) => b.discount - a.discount || b.rating - a.rating).slice(0, 6);
  const types = [
    ['group', 'users', lang === 'bn' ? 'বন্ধু ও নতুন মানুষের সাথে সাশ্রয়ী গ্রুপ ট্যুর' : 'Affordable fixed-date tours with fellow travellers'],
    ['private', 'compass', lang === 'bn' ? 'নিজের মতো করে প্রাইভেট ভ্রমণ' : 'Your pace, your plan, private guide and car'],
    ['family', 'heart', lang === 'bn' ? 'পরিবারের সবার জন্য নিরাপদ ও আরামদায়ক' : 'Safe, comfortable trips for the whole family'],
    ['honeymoon', 'spark', lang === 'bn' ? 'দম্পতিদের জন্য রোমান্টিক প্যাকেজ' : 'Romantic escapes with special touches'],
    ['corporateT', 'shield', lang === 'bn' ? 'অফিস ট্যুর ও টিম আউটিং' : 'Office tours, retreats and team outings'],
  ];
  const search = (e) => { e.preventDefault(); const q = new URLSearchParams(); if (dest) q.set('spot', dest); if (date) q.set('date', date); if (people) q.set('people', people); nav(`/tours?${q}`); };
  return (
    <main>
      <section className="hero"><HeroArt /><HeroImage />
        <div className="wrap hero-inner reveal">
          <span className="badge">WanderLantern · Bangladesh</span>
          <h1>{t('heroTitle')}</h1><p>{t('heroSub')}</p>
          <form className="searchbar" onSubmit={search}>
            <div className="field"><label>{t('destination')}</label>
              <select value={dest} onChange={e => setDest(e.target.value)}>
                <option value="">{t('allDestinations')}</option>
                {SPOTS.map(s => <option key={s.id} value={s.id}>{lang === 'bn' ? s.nameBn : s.name}</option>)}
              </select></div>
            <div className="field"><label>{t('date')}</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
            <div className="field"><label>{t('people')}</label><input type="number" min="1" max="100" value={people} onChange={e => setPeople(e.target.value)} /></div>
            <button className="btn" type="submit" style={{ alignSelf: 'end' }}><Icon n="compass" />{t('search')}</button>
          </form>
          <div className="hero-stats">
            <div><b>25</b><span>{t('destinations')}</span></div>
            <div><b>75</b><span>{t('tours')}</span></div>
            <div><b>20%</b><span>{t('advance')}</span></div>
            <div><b>4.8★</b><span>{t('reviews')}</span></div>
          </div>
        </div>
      </section>

      <section className="block"><div className="wrap">
        <div className="sec-head"><div><span className="badge amber"><Icon n="tag" s={14} /> {t('offers')}</span><h2>{t('deals')}</h2><p>{t('dealsSub')}</p></div>
          <Link className="btn ghost" to="/offers">{t('viewAll')} <Icon n="arrow" s={16} /></Link></div>
        <div className="grid c3">{deals.map(p => <TourCard key={p.id} pkg={p} spot={spotById(p.spotId)} wish={wish.includes(p.id)} onWish={toggleWish} />)}</div>
      </div></section>

      <section className="block alt"><div className="wrap">
        <div className="sec-head"><div><span className="badge"><Icon n="pin" s={14} /> Bangladesh</span><h2>{t('topDestinations')}</h2><p>{t('topDestSub')}</p></div>
          <Link className="btn ghost" to="/destinations">{t('viewAll')} <Icon n="arrow" s={16} /></Link></div>
        <div className="grid c5">{SPOTS.filter(s => live.spotLive(s.id)).slice(0, 10).map(s => <SpotCard key={s.id} spot={s} />)}</div>
      </div></section>

      <section className="block"><div className="wrap">
        <div className="sec-head"><div><h2>{t('tourTypes')}</h2></div></div>
        <div className="grid c5">{types.map(([key, icon, desc]) => (
          <Link key={key} to={`/tours?type=${key === 'corporateT' ? 'corporate' : key}`} className="type-tile">
            <div className="ic"><Icon n={icon} s={28} /></div><h3>{t(key)}</h3><p>{desc}</p></Link>
        ))}</div>
        <div className="sec-head" style={{ marginTop: 64 }}><div><h2>{t('whyUs')}</h2></div></div>
        <div className="why">
          {[['tag', t('bestPrice'), t('bestPriceSub')], ['calendar', t('easyBooking'), t('easyBookingSub')], ['shield', t('trusted'), t('trustedSub')], ['compass', t('safeTrip'), t('safeTripSub')]].map(([icon, h, p]) => (
            <div key={h} className="type-tile" style={{ textAlign: 'left' }}><div className="ic" style={{ margin: '0 0 12px' }}><Icon n={icon} s={26} /></div><h3>{h}</h3><p>{p}</p></div>
          ))}
        </div>
      </div></section>

      <section className="block alt"><div className="wrap">
        <div className="sec-head"><div><h2>{t('reviews')}</h2></div></div>
        <div className="grid c3">{REVIEWS.slice(0, 3).map(r => (
          <article key={r.name} className="review"><Stars r={r.rating} /><p>“{r.text}”</p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><div className="avatar">{r.name[0]}</div>
              <div><b>{r.name}</b><div className="meta">{r.place} · {r.tour}</div></div></div></article>
        ))}</div>
        <div className="sec-head" style={{ marginTop: 64 }}><div><h2>{t('fromBlog')}</h2></div>
          <Link className="btn ghost" to="/blog">{t('viewAll')} <Icon n="arrow" s={16} /></Link></div>
        <div className="grid c3">{blogPosts.slice(0, 3).map(b => (
          <article key={b.id} className="card"><div className="body">
            <span className="badge sky">{b.cat}</span> <span className="meta">{b.mins} min</span>
            <h3><Link to={`/blog/${b.id}`}>{lang === 'bn' ? b.titleBn : b.title}</Link></h3>
            <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>{b.excerpt}</p>
            <Link to={`/blog/${b.id}`} style={{ color: 'var(--green)', fontWeight: 700 }}>{t('readMore')} →</Link>
          </div></article>
        ))}</div>
      </div></section>

      <section className="block"><div className="wrap">
        <div className="cta">
          <div><h2>{t('newsletter')}</h2><p>{SITE.phone} · {SITE.email} · {SITE.address}</p></div>
          {subscribed ? <div className="success">{t('subscribed')}</div> : (
            <form className="newsletter" onSubmit={e => { e.preventDefault(); if (email.includes('@')) { localStorage.setItem('wl-newsletter', email); setSubscribed(true); } }}>
              <input type="email" required aria-label={t('email')} autoComplete="email" placeholder="you@email.com" value={email} onChange={e => setEmail(e.target.value)} />
              <button className="btn" type="submit">{t('subscribe')}</button>
            </form>)}
        </div>
      </div></section>
    </main>
  );
}
