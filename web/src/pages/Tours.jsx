import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SPOTS, PACKAGES, spotById } from '../../../shared/data.js';
import { TourCard, SpotCard, PageHero, useWishlist, useLiveCatalog } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { fmtBDT } from '../config.js';
import { useSeo, BASE } from '../seo.jsx';
import { routeMeta, breadcrumbLd } from '../../../shared/seo.js';

export function Destinations() {
  const { lang, t } = useLang();
  const m = routeMeta('/destinations');
  useSeo({ title: m.title, description: m.desc, path: '/destinations', lang, jsonLd: [breadcrumbLd(BASE, [['Home', '/'], ['Destinations', '/destinations']])] });
  const live = useLiveCatalog();
  return <main><PageHero badge="25" title={t('topDestinations')} sub={t('topDestSub')} />
    <section className="block"><div className="wrap"><div className="grid c5">
      {SPOTS.filter(s => live.spotLive(s.id)).map(s => <SpotCard key={s.id} spot={s} />)}
    </div></div></section></main>;
}

export default function Tours() {
  const { lang, t } = useLang();
  const m = routeMeta('/tours');
  useSeo({ title: m.title, description: m.desc, path: '/tours', lang, jsonLd: [breadcrumbLd(BASE, [['Home', '/'], ['Tours', '/tours']])] });
  const [params] = useSearchParams();
  const [wish, toggleWish] = useWishlist();
  const [q, setQ] = useState('');
  const [spot, setSpot] = useState(params.get('spot') || '');
  const [date, setDate] = useState(params.get('date') || '');
  const [people, setPeople] = useState(params.get('people') || 2);
  const [maxPrice, setMaxPrice] = useState(40000);
  const [days, setDays] = useState('');
  const [type, setType] = useState(params.get('type') || '');
  const [tier, setTier] = useState('');
  const [minRating, setMinRating] = useState('');
  const [spotType, setSpotType] = useState('');
  const [sort, setSort] = useState('popular');
  const [wishOnly, setWishOnly] = useState(false);
  const live = useLiveCatalog();

  const list = useMemo(() => {
    let l = PACKAGES.map(p => live.pkg(p)).filter(p => !p.inactive).filter(p => {
      const s = spotById(p.spotId);
      const price = p.price * (1 - p.discount / 100);
      if (q && !(p.name + p.nameBn + s.name + s.nameBn).toLowerCase().includes(q.toLowerCase())) return false;
      if (spot && p.spotId !== spot) return false;
      if (date && !p.departures.some(d => d.date >= date && d.seatsLeft >= +people)) return false;
      if (people && !p.departures.some(d => d.seatsLeft >= +people)) return false;
      if (price > maxPrice) return false;
      if (days && p.days !== +days) return false;
      if (type && p.type !== type) return false;
      if (tier && p.tier !== tier) return false;
      if (minRating && p.rating < +minRating) return false;
      if (spotType && s.type !== spotType) return false;
      if (wishOnly && !wish.includes(p.id)) return false;
      return true;
    });
    const price = p => p.price * (1 - p.discount / 100);
    if (sort === 'price-low') l.sort((a, b) => price(a) - price(b));
    else if (sort === 'price-high') l.sort((a, b) => price(b) - price(a));
    else if (sort === 'rating') l.sort((a, b) => b.rating - a.rating);
    else if (sort === 'duration') l.sort((a, b) => a.days - b.days);
    else l.sort((a, b) => b.reviews - a.reviews);
    return l;
  }, [q, spot, date, people, maxPrice, days, type, tier, minRating, spotType, sort, wishOnly, wish, live.loaded]);

  const clear = () => { setQ(''); setSpot(''); setDate(''); setPeople(2); setMaxPrice(40000); setDays(''); setType(''); setTier(''); setMinRating(''); setSpotType(''); setWishOnly(false); };
  const sel = (label, val, set, opts) => (
    <div className="field"><label>{label}</label><select value={val} onChange={e => set(e.target.value)}>
      <option value="">{t('any')}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
  );
  return (
    <main>
      <PageHero badge="75" title={t('tours')} sub={t('heroSub')} />
      <section className="block" style={{ paddingTop: 36 }}><div className="wrap">
        <div className="filters">
          <div className="field"><label>{t('search')}</label><input placeholder={t('searchPlaceholder')} value={q} onChange={e => setQ(e.target.value)} /></div>
          {sel(t('destination'), spot, setSpot, SPOTS.map(s => [s.id, lang === 'bn' ? s.nameBn : s.name]))}
          <div className="field"><label>{t('date')}</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
          <div className="field"><label>{t('people')}</label><input type="number" min="1" max="100" value={people} onChange={e => setPeople(e.target.value)} /></div>
          <div className="field"><label>{t('priceRange')}: {fmtBDT(maxPrice)}</label>
            <div className="range-row"><input type="range" min="3000" max="40000" step="500" value={maxPrice} onChange={e => setMaxPrice(+e.target.value)} /></div></div>
          {sel(t('duration'), days, setDays, [1,2,3,4,5,6,7].map(d => [String(d), `${d} ${d > 1 ? t('days') : t('day')}`]))}
          {sel(t('tourType'), type, setType, [['group', t('group')], ['private', t('private')], ['family', t('family')], ['honeymoon', t('honeymoon')], ['corporate', t('corporateT')]])}
          {sel(t('budgetLevel'), tier, setTier, [['budget', t('budget')], ['standard', t('standard')], ['luxury', t('luxury')]])}
          {sel(t('minRating'), minRating, setMinRating, [['4.5', '4.5+'], ['4.7', '4.7+'], ['4.9', '4.9+']])}
          {sel(t('spotType'), spotType, setSpotType, ['sea','hill','forest','haor','island','tea','river','waterfall'].map(x => [x, t(x)]))}
          <div className="field"><label>{t('sortBy')}</label><select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="popular">{lang === 'bn' ? 'জনপ্রিয়' : 'Most popular'}</option>
            <option value="price-low">{lang === 'bn' ? 'দাম: কম থেকে বেশি' : 'Price: low to high'}</option>
            <option value="price-high">{lang === 'bn' ? 'দাম: বেশি থেকে কম' : 'Price: high to low'}</option>
            <option value="rating">{lang === 'bn' ? 'রেটিং' : 'Rating'}</option>
            <option value="duration">{lang === 'bn' ? 'সময়কাল' : 'Duration'}</option>
          </select></div>
          <div className="field"><label>{t('wishlist')}</label>
            <button type="button" className={`btn small ${wishOnly ? '' : 'ghost'}`} onClick={() => setWishOnly(!wishOnly)}>{t('wishlist')} ({wish.length})</button></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <b>{list.length} {t('results')}</b>
          <button className="btn ghost small" onClick={clear}>{t('clearFilters')}</button>
        </div>
        {list.length === 0 ? <div className="notice">{t('noResults')}</div> :
          <div className="grid c3">{list.map(p => <TourCard key={p.id} pkg={p} spot={spotById(p.spotId)} wish={wish.includes(p.id)} onWish={toggleWish} />)}</div>}
      </div></section>
    </main>
  );
}
