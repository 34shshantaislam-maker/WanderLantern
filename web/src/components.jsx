import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { SITE, fmtBDT } from './config.js';
import { useLang } from './i18n.jsx';
import { useAuth, api } from './auth.jsx';
import { useEmbeddedImage } from './images.js';

const paths = {
  pin:'M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  users:'M16 19c0-2.2-1.8-4-4-4s-4 1.8-4 4 M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M19 19c0-1.8-1-3.2-2.5-3.8 M17.5 4.6a3.5 3.5 0 0 1 0 6.3',
  heart:'M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z',
  check:'M4 12.5l5 5L20 6.5', x:'M6 6l12 12M18 6L6 18',
  phone:'M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail:'M3 6h18v12H3z M3 7l9 6 9-6',
  shield:'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z M9 12l2 2 4-4',
  tag:'M3 12V4h8l9 9-8 8z M7.5 7.5h.01',
  compass:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z',
  sun:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2',
  menu:'M4 7h16M4 12h16M4 17h16', arrow:'M5 12h14M13 6l6 6-6 6',
  calendar:'M4 6h16v14H4z M4 10h16M8 3v4M16 3v4',
  spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
};
export const Icon = ({ n, s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[n] || paths.spark} /></svg>
);

export function Logo({ size = 42 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="WanderLantern logo">
      <defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#12a15f"/><stop offset="1" stopColor="#0ea5e9"/></linearGradient>
      <radialGradient id="lg2"><stop offset="0" stopColor="#fff3c4"/><stop offset="1" stopColor="#ffb703"/></radialGradient></defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#lg1)"/>
      <path d="M6 48 L22 30 L32 40 L42 27 L58 48 Z" fill="#073b2a" opacity=".55"/>
      <path d="M32 8 v5" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
      <rect x="24" y="13" width="16" height="5" rx="2.5" fill="#073b2a"/>
      <path d="M25 18 h14 l2.5 18 a3 3 0 0 1 -3 3.4 h-13 a3 3 0 0 1 -3 -3.4 Z" fill="url(#lg2)"/>
      <path d="M28 21 v15 M36 21 v15" stroke="#b97b00" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="32" cy="29" r="3.4" fill="#fff8dd"/>
      <rect x="26" y="41" width="12" height="4" rx="2" fill="#073b2a"/>
    </svg>
  );
}

export function Header() {
  const { lang, setLang, t } = useLang();
  const { user } = useAuth();
  const [wish] = useWishlist();
  const [open, setOpen] = useState(false);
  const links = [['/', t('home')], ['/tours', t('tours')], ['/destinations', t('destinations')], ['/offers', t('offers')], ['/blog', t('blog')], ['/corporate', t('corporate')], ['/about', t('about')], ['/contact', t('contact')]];
  return (
    <header className="site"><div className="wrap nav">
      <Link to="/" className="logo" aria-label="WanderLantern — home"><Logo />Wander<em>Lantern</em></Link>
      <button className="burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-nav"
        onClick={() => setOpen(!open)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}><Icon n="menu" /></button>
      <nav id="site-nav" aria-label="Main navigation" className={open ? 'open' : ''}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
        {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>{label}</NavLink>)}
        <NavLink to="/wishlist" onClick={() => setOpen(false)} className="mobile-only">{t('wishlist')}</NavLink>
        {user
          ? <><NavLink to="/my-bookings" onClick={() => setOpen(false)} className="mobile-only">{t('myBookings')}</NavLink>
              <NavLink to="/profile" onClick={() => setOpen(false)} className="mobile-only">{t('profile')}</NavLink></>
          : <NavLink to="/login" onClick={() => setOpen(false)} className="mobile-only">{t('login')}</NavLink>}
      </nav>
      <div className="langtoggle" role="group" aria-label="Language">
        <button className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} aria-label="English" onClick={() => setLang('en')}>EN</button>
        <button className={lang === 'bn' ? 'on' : ''} aria-pressed={lang === 'bn'} aria-label="বাংলা (Bangla)" onClick={() => setLang('bn')}>বাংলা</button>
      </div>
      <Link to="/wishlist" className="acct-link wish-link" aria-label={t('wishlist')}><Icon n="heart" s={17} />{wish.length > 0 ? ` ${wish.length}` : ''}</Link>
      {user && ['admin','manager','guide','support'].includes(user.role) &&
        <Link to="/admin" className="acct-link user-link">{t('adminPanel')}</Link>}
      {user
        ? <Link to="/profile" className="acct-link user-link">{user.name.split(' ')[0]}</Link>
        : <Link to="/login" className="acct-link user-link">{t('login')}</Link>}
      <Link to="/tours" className="btn small">{t('bookNow')}</Link>
    </div></header>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="site"><div className="wrap">
      <div className="foot">
        <div>
          <Link to="/" className="logo" style={{ color: '#fff' }}><Logo />Wander<em>Lantern</em></Link>
          <p>{t('heroSub')}</p>
          <p><a href={SITE.facebook} target="_blank" rel="noreferrer">Facebook</a> · <a href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a></p>
        </div>
        <div><h4>{t('quickLinks')}</h4>
          <Link to="/tours">{t('tours')}</Link><Link to="/destinations">{t('destinations')}</Link>
          <Link to="/offers">{t('offers')}</Link><Link to="/blog">{t('blog')}</Link><Link to="/tips">{t('travelTips')}</Link><Link to="/corporate">{t('corporate')}</Link><Link to="/login">{t('login')}</Link><Link to="/my-bookings">{t('myBookings')}</Link><Link to="/booking-lookup">{t('guestLookup')}</Link>
        </div>
        <div><h4>{t('policies')}</h4>
          <Link to="/terms">{t('terms')}</Link><Link to="/privacy">{t('privacy')}</Link>
          <Link to="/refund">{t('refund')}</Link><Link to="/faq">{t('faq')}</Link><Link to="/about">{t('about')}</Link>
        </div>
        <div><h4>{t('contact')}</h4>
          <p><Icon n="pin" s={16} /> {SITE.address}<br /><Icon n="phone" s={16} /> <a href={SITE.phoneHref}>{SITE.phone}</a><br /><Icon n="mail" s={16} /> <a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
        </div>
      </div>
      <div className="foot-bottom"><span>© {new Date().getFullYear()} WanderLantern. {t('rights')}</span><span>20% advance · 80% cash on tour day</span></div>
    </div></footer>
  );
}

/* Polished scenic SVG art per spot type, hue varies by seed. No emoji, no plain boxes. */
export function ScenicArt({ type = 'hill', seed = 1, title = '' }) {
  const hues = { sea: ['#7dd3fc', '#0284c7', '#0e7a4f'], island: ['#a5f3fc', '#0891b2', '#0e7a4f'], hill: ['#bae6fd', '#38bdf8', '#0e7a4f'], forest: ['#bbf7d0', '#34d399', '#065f46'], haor: ['#fde68a', '#38bdf8', '#0e7a4f'], tea: ['#d9f99d', '#4ade80', '#166534'], river: ['#bae6fd', '#60a5fa', '#0e7a4f'], waterfall: ['#cffafe', '#22d3ee', '#065f46'] };
  const [c1, c2, c3] = hues[type] || hues.hill;
  const id = `${type}-${seed}`;
  const sunX = 18 + (seed * 13) % 60;
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label={title}>
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor="#fef9c3" /></linearGradient>
        <linearGradient id={`w${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c2} /><stop offset="1" stopColor="#075985" /></linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#sky${id})`} />
      <circle cx={sunX * 4} cy="52" r="26" fill="#fff7cc" opacity=".95" />
      <circle cx={sunX * 4} cy="52" r="40" fill="#fff7cc" opacity=".3" />
      <g fill="#ffffff" opacity=".85" className="cloud">
        <ellipse cx="90" cy="48" rx="42" ry="14" /><ellipse cx="300" cy="36" rx="52" ry="15" /><ellipse cx="210" cy="66" rx="34" ry="11" />
      </g>
      {(type === 'hill' || type === 'waterfall' || type === 'tea') && (<>
        <path d="M0 190 L90 96 L160 160 L240 78 L330 158 L400 104 L400 260 L0 260Z" fill={c3} opacity=".55" />
        <path d="M0 226 L110 140 L200 206 L290 128 L400 208 L400 260 L0 260Z" fill={c3} />
        {type === 'tea' && <g stroke="#bbf7d0" strokeWidth="3" opacity=".6" fill="none"><path d="M0 238 Q200 208 400 238" /><path d="M0 252 Q200 224 400 252" /></g>}
        {type === 'waterfall' && <g><rect x="188" y="120" width="24" height="104" rx="10" fill="#e0f2fe" opacity=".9" /><ellipse cx="200" cy="232" rx="52" ry="12" fill="#bae6fd" /></g>}
      </>)}
      {(type === 'sea' || type === 'island') && (<>
        <path d="M0 150 Q200 132 400 150 L400 260 L0 260Z" fill={`url(#w${id})`} />
        <g stroke="#e0f2fe" strokeWidth="3" fill="none" opacity=".75" strokeLinecap="round"><path d="M30 182 q22 -10 44 0 t44 0" /><path d="M220 206 q22 -10 44 0 t44 0" /><path d="M90 232 q22 -10 44 0 t44 0" /></g>
        <path d="M0 150 Q140 138 400 150 L400 166 Q200 152 0 166Z" fill="#fde68a" />
        {type === 'island' && <g><path d="M286 150 q6 -44 -14 -66" stroke="#92400e" strokeWidth="7" fill="none" strokeLinecap="round" /><g stroke={c3} strokeWidth="6" fill="none" strokeLinecap="round"><path d="M272 84 q-34 -18 -54 -4" /><path d="M272 84 q-6 -34 14 -48" /><path d="M272 84 q30 -22 52 -10" /><path d="M272 84 q36 2 48 22" /></g></g>}
      </>)}
      {(type === 'forest' || type === 'haor' || type === 'river') && (<>
        <path d="M0 176 Q200 156 400 176 L400 260 L0 260Z" fill={type === 'forest' ? c3 : `url(#w${id})`} />
        {type !== 'forest' && <g stroke="#e0f2fe" strokeWidth="3" fill="none" opacity=".7" strokeLinecap="round"><path d="M40 208 q22 -10 44 0 t44 0" /><path d="M240 234 q22 -10 44 0 t44 0" /></g>}
        <g fill={c3}>{[36, 86, 322, 362].map((x, i) => (<g key={x}><rect x={x} y={128 - i * 6} width="7" height="52" fill="#7c4a21" /><circle cx={x + 3} cy={112 - i * 6} r={26 - i * 2} /></g>))}</g>
        {type === 'haor' && <g><path d="M168 214 l64 0 l-12 16 l-40 0Z" fill="#92400e" /><rect x="196" y="188" width="5" height="28" fill="#7c4a21" /><path d="M201 188 l26 22 l-26 0Z" fill="#fff7e8" /></g>}
      </>)}
    </svg>
  );
}

/* Embedded photo (base64, lazy chunk) over SVG scenic placeholder/fallback. */
export function SpotImage({ spot, title = '', variant = 0, eager = false }) {
  const [err, setErr] = useState(false);
  const src = useEmbeddedImage(spot.id);
  const views = [{}, { transform: 'scale(1.7)', objectPosition: '18% 60%' }, { transform: 'scale(1.7)', objectPosition: '82% 40%' }, { transform: 'scale(1.9)', objectPosition: '50% 85%' }];
  return (<>
    <ScenicArt type={spot.type} seed={spot.seed} title={title || spot.name} />
    {src && !err && <img className="spot-img" style={views[variant] || {}} src={src} alt={`${title || spot.name} — ${spot.region}, Bangladesh`} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" width="800" height="520" onError={() => setErr(true)} />}
  </>);
}

export const Stars = ({ r }) => <span className="stars" role="img" aria-label={`Rated ${r} out of 5 stars`}>{'★'.repeat(Math.round(r))}<span style={{ color: '#d7e5dd' }}>{'★'.repeat(5 - Math.round(r))}</span></span>;

let wishSyncedFor = '';
export function useWishlist() {
  const { user } = useAuth();
  const [wish, setWish] = useState(() => JSON.parse(localStorage.getItem('wl-wish') || '[]'));
  useEffect(() => {
    const sync = () => setWish(JSON.parse(localStorage.getItem('wl-wish') || '[]'));
    window.addEventListener('wl-wish-change', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('wl-wish-change', sync); window.removeEventListener('storage', sync); };
  }, []);
  // Logged in: merge guest saves with the account wishlist and keep them synced.
  useEffect(() => {
    if (!user || wishSyncedFor === user.id) return;
    wishSyncedFor = user.id;
    api('/api/wishlist').then((d) => {
      const local = JSON.parse(localStorage.getItem('wl-wish') || '[]');
      const merged = [...new Set([...local, ...(d.tourIds || [])])];
      localStorage.setItem('wl-wish', JSON.stringify(merged));
      window.dispatchEvent(new Event('wl-wish-change'));
      if (merged.length !== (d.tourIds || []).length) api('/api/wishlist', { method: 'PUT', body: { tourIds: merged } }).catch(() => {});
    }).catch(() => { wishSyncedFor = ''; });
  }, [user]);
  const toggle = (id) => {
    const cur = JSON.parse(localStorage.getItem('wl-wish') || '[]');
    const adding = !cur.includes(id);
    const n = adding ? [...cur, id] : cur.filter((x) => x !== id);
    localStorage.setItem('wl-wish', JSON.stringify(n));
    setWish(n);
    window.dispatchEvent(new Event('wl-wish-change'));
    if (user) {
      (adding ? api('/api/wishlist', { method: 'POST', body: { tourId: id } })
              : api(`/api/wishlist/${id}`, { method: 'DELETE' })).catch(() => {});
    }
  };
  return [wish, toggle];
}

export function TourCard({ pkg, spot, wish, onWish }) {
  const { lang, t } = useLang();
  const name = lang === 'bn' ? pkg.nameBn : pkg.name;
  return (
    <article className="card">
      <div className="art"><SpotImage spot={spot} title={name} />
        <button className={`wish-btn ${wish ? 'on' : ''}`} aria-pressed={Boolean(wish)} aria-label={`${wish ? t('saved') : t('save')}: ${name}`} onClick={() => onWish(pkg.id)}><Icon n="heart" /></button>
      </div>
      <div className="body">
        <span className={`badge ${pkg.tier === 'luxury' ? 'amber' : pkg.tier === 'standard' ? 'sky' : ''}`}>{t(pkg.tier)}</span>{' '}
        <span className="badge sky">{t(pkg.type === 'corporate' ? 'corporateT' : pkg.type)}</span>
        <h3><Link to={`/tour/${pkg.id}`}>{name}</Link></h3>
        <div className="meta">
          <span><Icon n="pin" s={15} />{lang === 'bn' ? spot.nameBn : spot.name}</span>
          <span><Icon n="clock" s={15} />{pkg.days} {pkg.days > 1 ? t('days') : t('day')}</span>
          <span><Stars r={pkg.rating} /> {pkg.rating}</span>
        </div>
        <div className="price-row">
          <div className="price">{pkg.discount > 0 && <span className="oldprice">{fmtBDT(pkg.price)}</span>}{fmtBDT(pkg.price * (1 - pkg.discount / 100))}<small>{t('perPerson')} · {t('advance')} {fmtBDT(pkg.price * (1 - pkg.discount / 100) * 0.2)}</small></div>
          <Link className="btn small" to={`/tour/${pkg.id}`}>{t('bookNow')}</Link>
        </div>
      </div>
    </article>
  );
}

export function SpotCard({ spot }) {
  const { lang, t } = useLang();
  return (
    <Link to={`/spot/${spot.id}`} className="spot-card">
      <SpotImage spot={spot} />
      <div className="cap"><h3>{lang === 'bn' ? spot.nameBn : spot.name}</h3>
        <p>{spot.region} · {t(spot.type)} · ★ {spot.rating}</p></div>
    </Link>
  );
}

/* Live catalog overlay: admin price/discount/active edits from the API,
   merged over seed data. Falls back to seed when the API is unreachable. */
let liveCache = null;
export function useLiveCatalog() {
  const [live, setLive] = useState(liveCache);
  useEffect(() => {
    if (liveCache) return;
    Promise.all([
      fetch(`${SITE.apiUrl}/api/tours`).then((r) => r.json()),
      fetch(`${SITE.apiUrl}/api/spots`).then((r) => r.json()),
    ]).then(([tours, spots]) => {
      liveCache = { tours: Object.fromEntries(tours.map((p) => [p.id, p])),
        spots: Object.fromEntries(spots.map((s) => [s.id, s])), loaded: true };
      setLive(liveCache);
    }).catch(() => {});
  }, []);
  const pkg = (p) => {
    if (!live?.loaded) return p;
    const l = live.tours[p.id];
    return l ? { ...p, price: l.price, discount: l.discount } : { ...p, inactive: true };
  };
  const spotLive = (id) => !live?.loaded || Boolean(live.spots[id]);
  return { pkg, spotLive, loaded: Boolean(live?.loaded) };
}

export const PageHero = ({ title, sub, badge }) => (
  <div className="page-hero"><div className="wrap reveal">{badge && <span className="badge">{badge}</span>}<h1>{title}</h1>{sub && <p>{sub}</p>}</div></div>
);

/* Spam honeypot: invisible to humans, bots fill it and the API rejects.
   Spread the returned props into the form payload as website_url. */
export function Honeypot({ value, onChange }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>Website<input tabIndex={-1} autoComplete="off" value={value} onChange={onChange} /></label>
    </div>
  );
}

/* Captcha widget (Turnstile or hCaptcha), config-ready: renders only when a
   site key is configured; otherwise the API relies on honeypot + rate limits
   and no captcha is claimed. onToken receives the verification token. */
export function CaptchaField({ onToken }) {
  const siteKey = SITE.turnstileSiteKey || SITE.hcaptchaSiteKey;
  const provider = SITE.turnstileSiteKey ? 'turnstile' : 'hcaptcha';
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!siteKey || !ref.current) return undefined;
    let widgetId;
    const render = () => {
      const apiObj = provider === 'turnstile' ? window.turnstile : window.hcaptcha;
      if (!apiObj || !ref.current) return;
      widgetId = apiObj.render(ref.current, { sitekey: siteKey, callback: onToken,
        'expired-callback': () => onToken(''), 'error-callback': () => onToken('') });
    };
    const src = provider === 'turnstile'
      ? 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      : 'https://js.hcaptcha.com/1/api.js?render=explicit';
    if (document.querySelector(`script[src="${src}"]`)) render();
    else { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = render; document.head.appendChild(s); }
    return () => { const apiObj = provider === 'turnstile' ? window.turnstile : window.hcaptcha; if (apiObj && widgetId !== undefined) apiObj.remove?.(widgetId); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteKey]);
  if (!siteKey) return null;
  return <div ref={ref} style={{ marginTop: 16 }} />;
}
