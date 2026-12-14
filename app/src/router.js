import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { t } from './i18n';
import { Btn, TourCard, styles } from './components';

// Tab + detail routing. Each feature adds its screens here.
export function renderRoute(ctx, tab, route, Home) {
  const { lang, tours, wishlist, toggleWish, go, setTab } = ctx;
  if (route) return <SimpleList ctx={ctx} title={route.name} />;
  if (tab === 'home') return <Home {...ctx} />;
  if (tab === 'tours') {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.h1}>{t(lang, 'tours')}</Text>
        {tours.map((tour) => (
          <TourCard key={tour.id} tour={tour} lang={lang} wished={wishlist.includes(tour.id)}
            onWish={() => toggleWish(tour.id)} onPress={() => go('tour', { tourId: tour.id })} />
        ))}
      </ScrollView>
    );
  }
  if (tab === 'wishlist') {
    const saved = tours.filter((x) => wishlist.includes(x.id));
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.h1}>{t(lang, 'wishlist')}</Text>
        {saved.length === 0 ? <Empty ctx={ctx} text={t(lang, 'wishlistEmpty')} /> : saved.map((tour) => (
          <TourCard key={tour.id} tour={tour} lang={lang} wished onWish={() => toggleWish(tour.id)}
            onPress={() => go('tour', { tourId: tour.id })} />
        ))}
      </ScrollView>
    );
  }
  return (
    <View style={[styles.screen, styles.content]}>
      <Text style={styles.h1}>{t(lang, tab)}</Text>
      <Empty ctx={ctx} text={t(lang, 'loginToSee')} />
    </View>
  );
}

function Empty({ ctx, text }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.body}>{text}</Text>
      <Btn title={ctx.lang === 'bn' ? 'ট্যুর দেখুন' : 'Browse tours'} onPress={() => ctx.setTab('tours')} />
    </View>
  );
}
function SimpleList({ ctx }) {
  return (
    <View style={[styles.screen, styles.content]}>
      <Btn title={'← ' + t(ctx.lang, 'back')} kind="ghost" onPress={ctx.back} />
    </View>
  );
}
