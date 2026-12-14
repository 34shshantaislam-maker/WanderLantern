import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { C, fmtBDT, discounted } from '../theme';
import { t } from '../i18n';
import { api, loadWeather } from '../api';
import { Btn, Chip, Field, Notice, SpotArt, TourCard, styles } from '../components';

const TYPES = ['group', 'private', 'family', 'honeymoon', 'corporate'];
const TIERS = ['budget', 'standard', 'luxury'];
const PRICES = [0, 5000, 10000, 15000, 25000];

export function ToursScreen(ctx) {
  const { lang, tours, spots, wishlist, toggleWish, go, routeParams } = ctx;
  const [q, setQ] = useState('');
  const [spotId, setSpotId] = useState(routeParams?.spotId || '');
  const [type, setType] = useState('');
  const [tier, setTier] = useState('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [days, setDays] = useState(0);
  const [sort, setSort] = useState('rating');
  useEffect(() => { if (routeParams?.spotId) setSpotId(routeParams.spotId); }, [routeParams?.spotId]);

  const list = useMemo(() => {
    let out = tours.filter((tour) =>
      (!q || (tour.name + ' ' + (tour.spot?.name || '')).toLowerCase().includes(q.toLowerCase())) &&
      (!spotId || tour.spotId === spotId) && (!type || tour.type === type) &&
      (!tier || tour.tier === tier) && (!days || tour.days === days) &&
      (!maxPrice || discounted(tour) <= maxPrice));
    if (sort === 'priceLow') out.sort((a, b) => discounted(a) - discounted(b));
    else if (sort === 'priceHigh') out.sort((a, b) => discounted(b) - discounted(a));
    else if (sort === 'days') out.sort((a, b) => a.days - b.days);
    else out.sort((a, b) => b.rating - a.rating);
    return out;
  }, [tours, q, spotId, type, tier, days, maxPrice, sort]);

  const clear = () => { setQ(''); setSpotId(''); setType(''); setTier(''); setDays(0); setMaxPrice(0); };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.h1}>{t(lang, 'tours')} ({list.length})</Text>
      <Field label={t(lang, 'search')} value={q} onChangeText={setQ} placeholder="Sajek, Cox's Bazar…" />
      <Text style={styles.h3}>{t(lang, 'destination')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Chip title={t(lang, 'all')} active={!spotId} onPress={() => setSpotId('')} />
        {spots.map((s) => <Chip key={s.id} title={lang === 'bn' ? s.nameBn : s.name} active={spotId === s.id} onPress={() => setSpotId(s.id)} />)}
      </ScrollView>
      <Text style={styles.h3}>{t(lang, 'type')}</Text>
      <View style={styles.row}>
        <Chip title={t(lang, 'all')} active={!type} onPress={() => setType('')} />
        {TYPES.map((x) => <Chip key={x} title={x} active={type === x} onPress={() => setType(x)} />)}
      </View>
      <Text style={styles.h3}>{t(lang, 'tier')}</Text>
      <View style={styles.row}>
        <Chip title={t(lang, 'all')} active={!tier} onPress={() => setTier('')} />
        {TIERS.map((x) => <Chip key={x} title={x} active={tier === x} onPress={() => setTier(x)} />)}
      </View>
      <Text style={styles.h3}>{t(lang, 'duration')}</Text>
      <View style={styles.row}>
        <Chip title={t(lang, 'all')} active={!days} onPress={() => setDays(0)} />
        {[1, 2, 3, 4, 5, 6, 7].map((d) => <Chip key={d} title={`${d} ${t(lang, 'days')}`} active={days === d} onPress={() => setDays(d)} />)}
      </View>
      <Text style={styles.h3}>{t(lang, 'maxPrice')}</Text>
      <View style={styles.row}>
        {PRICES.map((p) => <Chip key={p} title={p ? fmtBDT(p) : t(lang, 'all')} active={maxPrice === p} onPress={() => setMaxPrice(p)} />)}
      </View>
      <View style={styles.row}>
        <Chip title={t(lang, 'sortRating')} active={sort === 'rating'} onPress={() => setSort('rating')} />
        <Chip title={t(lang, 'sortPriceLow')} active={sort === 'priceLow'} onPress={() => setSort('priceLow')} />
        <Chip title={t(lang, 'sortPriceHigh')} active={sort === 'priceHigh'} onPress={() => setSort('priceHigh')} />
        <Chip title={t(lang, 'sortDays')} active={sort === 'days'} onPress={() => setSort('days')} />
      </View>
      {list.length === 0 ? (
        <View style={styles.panel}><Text style={styles.body}>{t(lang, 'noTours')}</Text>
          <Btn title={t(lang, 'clearFilters')} onPress={clear} /></View>
      ) : list.map((tour) => (
        <TourCard key={tour.id} tour={tour} lang={lang} wished={wishlist.includes(tour.id)}
          onWish={() => toggleWish(tour.id)} onPress={() => go('tour', { tourId: tour.id })} />
      ))}
    </ScrollView>
  );
}

export function SpotScreen(ctx) {
  const { lang, spots, tours, routeParams, back, go, wishlist, toggleWish } = ctx;
  const spot = spots.find((s) => s.id === routeParams.spotId);
  const [weather, setWeather] = useState(null);
  useEffect(() => { if (spot) loadWeather(spot).then(setWeather).catch(() => setWeather(null)); }, [spot?.id]);
  if (!spot) return <Missing ctx={ctx} />;
  const pkgs = tours.filter((x) => x.spotId === spot.id);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <View style={{ borderRadius: 18, overflow: 'hidden', marginTop: 10 }}>
        <SpotArt spot={spot} height={220} label={lang === 'bn' ? spot.nameBn : spot.name} />
      </View>
      <Text style={[styles.h1, { marginTop: 14 }]}>{lang === 'bn' ? spot.nameBn : spot.name}</Text>
      <Text style={styles.muted}>{spot.region} · ★ {spot.rating}</Text>
      <Text style={[styles.body, { marginTop: 8 }]}>{lang === 'bn' ? spot.descBn : spot.desc}</Text>
      {weather ? <Notice tone="ok" text={`${t(lang, 'weather')}: ${Math.round(weather.temperature_2m)}°C · ${t(lang, 'wind')} ${Math.round(weather.wind_speed_10m)} km/h`} /> : null}
      <Text style={styles.h2}>{t(lang, 'highlights')}</Text>
      {(spot.highlights || []).map((h) => <Text key={h} style={styles.body}>• {h}</Text>)}
      <Text style={styles.h2}>{t(lang, 'tours')}</Text>
      {pkgs.map((tour) => (
        <TourCard key={tour.id} tour={tour} lang={lang} wished={wishlist.includes(tour.id)}
          onWish={() => toggleWish(tour.id)} onPress={() => go('tour', { tourId: tour.id })} />
      ))}
    </ScrollView>
  );
}

export function TourScreen(ctx) {
  const { lang, tours, spots, routeParams, back, go, wishlist, toggleWish, online } = ctx;
  const seedTour = tours.find((x) => x.id === routeParams.tourId);
  const [tour, setTour] = useState(seedTour);
  const [reviews, setReviews] = useState([]);
  const [weather, setWeather] = useState(null);
  useEffect(() => { setTour(seedTour); }, [routeParams.tourId]);
  useEffect(() => {
    let live = true;
    api(`/api/tours/${routeParams.tourId}`).then((d) => { if (live) setTour(d); }).catch(() => {});
    api(`/api/tours/${routeParams.tourId}/reviews`).then((d) => { if (live) setReviews(d.reviews || []); }).catch(() => {});
    return () => { live = false; };
  }, [routeParams.tourId]);
  const spot = tour?.spot || spots.find((s) => s.id === tour?.spotId);
  useEffect(() => { if (spot) loadWeather(spot).then(setWeather).catch(() => setWeather(null)); }, [spot?.id]);
  if (!tour) return <Missing ctx={ctx} />;
  const price = discounted(tour);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <View style={{ borderRadius: 18, overflow: 'hidden', marginTop: 10 }}>
        <SpotArt spot={spot} height={230} label={lang === 'bn' ? spot?.nameBn : spot?.name} />
      </View>
      <Text style={[styles.h1, { marginTop: 14 }]}>{lang === 'bn' ? tour.nameBn : tour.name}</Text>
      <Text style={styles.muted}>{tour.days} {t(lang, 'days')} · {tour.type} · {tour.tier} · ★ {tour.rating} ({tour.reviews}) · {t(lang, 'groupSize')} {tour.groupSize}</Text>
      {spot ? <Text style={[styles.body, { marginTop: 8 }]}>{lang === 'bn' ? spot.descBn : spot.desc}</Text> : null}
      {weather ? <Notice tone="ok" text={`${t(lang, 'weather')}: ${Math.round(weather.temperature_2m)}°C · ${t(lang, 'wind')} ${Math.round(weather.wind_speed_10m)} km/h`} /> : null}
      {!online ? <Notice text={t(lang, 'offline')} /> : null}

      <View style={styles.panel}>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'total')} / {t(lang, 'perPerson')}</Text><Text style={styles.price}>{fmtBDT(price)}</Text></View>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'advance')}</Text><Text style={styles.body}>{fmtBDT(price * 0.2)}</Text></View>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'cash')}</Text><Text style={styles.body}>{fmtBDT(price * 0.8)}</Text></View>
        <Btn title={wishlist.includes(tour.id) ? '❤️ ' + t(lang, 'saved') : '🤍 ' + t(lang, 'wishlist')}
          kind="ghost" onPress={() => toggleWish(tour.id)} />
        <Btn title={t(lang, 'bookNow')} onPress={() => go('book', { tourId: tour.id })} />
      </View>

      <Text style={styles.h2}>{t(lang, 'departures')}</Text>
      {(tour.departures || []).map((d) => (
        <Pressable key={d.date} disabled={d.seatsLeft <= 0}
          onPress={() => go('book', { tourId: tour.id, date: d.date })}
          accessibilityRole="button" accessibilityLabel={`${d.date}, ${d.seatsLeft} ${t(lang, 'seatsLeft')}`}
          style={[styles.panel, d.seatsLeft <= 0 && { opacity: 0.5 }]}>
          <View style={styles.rowBetween}>
            <Text style={styles.body}>{d.date}</Text>
            <Text style={{ fontWeight: '800', color: d.seatsLeft > 0 ? C.greenDeep : C.danger }}>
              {d.seatsLeft > 0 ? `${d.seatsLeft} ${t(lang, 'seatsLeft')}` : t(lang, 'soldOut')}
            </Text>
          </View>
        </Pressable>
      ))}

      <Text style={styles.h2}>{t(lang, 'itinerary')}</Text>
      {(tour.itinerary || []).map((day) => (
        <View key={day.day} style={styles.panel}>
          <Text style={styles.h3}>{lang === 'bn' ? `দিন ${day.day}` : `Day ${day.day}`} — {lang === 'bn' ? day.titleBn : day.title}</Text>
          <Text style={styles.body}>{day.desc}</Text>
        </View>
      ))}
      <Text style={styles.h2}>{t(lang, 'included')}</Text>
      {(tour.inclusions || []).map((x) => <Text key={x} style={styles.body}>✓ {x}</Text>)}
      <Text style={styles.h2}>{t(lang, 'excluded')}</Text>
      {(tour.exclusions || []).map((x) => <Text key={x} style={styles.body}>✕ {x}</Text>)}

      <Text style={styles.h2}>{t(lang, 'reviews')}</Text>
      {reviews.length === 0 ? <Text style={styles.muted}>{t(lang, 'verifiedOnly')}</Text> : reviews.map((r, i) => (
        <View key={r.id || i} style={styles.panel}>
          <Text style={styles.h3}>{'★'.repeat(r.rating)} {r.name}</Text>
          <Text style={styles.body}>{r.text}</Text>
        </View>
      ))}
      <Btn title={t(lang, 'review')} kind="ghost" onPress={() => go('review', { tourId: tour.id })} />
    </ScrollView>
  );
}

export function Missing({ ctx }) {
  return (
    <View style={[styles.screen, styles.content]}>
      <Text style={styles.h1}>{ctx.lang === 'bn' ? 'পাওয়া যায়নি' : 'Not found'}</Text>
      <Btn title={'← ' + t(ctx.lang, 'back')} onPress={ctx.back} />
    </View>
  );
}
