import React from 'react';
import { View, Text, ScrollView, Pressable, Image } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { SpotArt, TourCard, styles } from '../components';
import { heroImageUrl } from '../api';

export default function Home({ lang, spots, tours, go, wishlist, toggleWish, online }) {
  const deals = [...tours].filter((x) => x.discount > 0).sort((a, b) => b.discount - a.discount).slice(0, 6);
  const hero = heroImageUrl();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={{ backgroundColor: C.greenDark, borderRadius: 20, overflow: 'hidden', padding: 20 }}>
        {hero ? <Image source={{ uri: hero }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.55 }} resizeMode="cover" /> : null}
        <Text style={{ color: '#bff0d8', fontWeight: '800' }}>🏮 WanderLantern · Bangladesh</Text>
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '900', marginVertical: 10 }}>{t(lang, 'tagline')}</Text>
        <Text style={{ color: '#e6f6ee', fontSize: 15, lineHeight: 22 }}>{t(lang, 'sub')}</Text>
        <Text style={{ color: online ? '#8ff0bd' : C.amber, marginTop: 12, fontWeight: '700' }}>
          {online ? '● ' + t(lang, 'online') : '● ' + t(lang, 'offline')}
        </Text>
      </View>

      <Text style={styles.h2}>{t(lang, 'destinations')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {spots.map((s) => (
          <Pressable key={s.id} onPress={() => go('spot', { spotId: s.id })} accessibilityRole="button"
            accessibilityLabel={s.name} style={{ width: 210, marginRight: 12, borderRadius: 16, overflow: 'hidden' }}>
            <SpotArt spot={s} height={130} label={`${lang === 'bn' ? s.nameBn : s.name}  ★ ${s.rating}`} />
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.h2}>{t(lang, 'deals')}</Text>
      {deals.map((tour) => (
        <TourCard key={tour.id} tour={tour} lang={lang}
          wished={wishlist.includes(tour.id)} onWish={() => toggleWish(tour.id)}
          onPress={() => go('tour', { tourId: tour.id })} />
      ))}
    </ScrollView>
  );
}
