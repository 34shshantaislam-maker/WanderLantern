import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { t } from './i18n';
import { Btn, TourCard, styles } from './components';
import { ToursScreen, SpotScreen, TourScreen } from './screens/Browse';
import { AuthScreen, AccountScreen } from './screens/Auth';
import { BookScreen, PayScreen, BookingsScreen, ReviewScreen } from './screens/Booking';
import NotificationsScreen from './screens/Notifications';
import { ChatScreen, OffersScreen, BlogScreen, TipsScreen, ArticleScreen } from './screens/Content';

// Tab + detail routing. Each feature adds its screens here.
export function renderRoute(ctx, tab, route, Home) {
  const { lang, tours, wishlist, toggleWish, go, setTab } = ctx;
  if (route?.name === 'chat') return <ChatScreen {...ctx} />;
  if (route?.name === 'offers') return <OffersScreen {...ctx} />;
  if (route?.name === 'blog') return <BlogScreen {...ctx} />;
  if (route?.name === 'tips') return <TipsScreen {...ctx} />;
  if (route?.name === 'article') return <ArticleScreen {...ctx} routeParams={route.params} />;
  if (route?.name === 'notifications') return <NotificationsScreen {...ctx} />;
  if (route?.name === 'book') return <BookScreen {...ctx} routeParams={route.params} />;
  if (route?.name === 'pay') return <PayScreen {...ctx} routeParams={route.params} />;
  if (route?.name === 'review') return <ReviewScreen {...ctx} routeParams={route.params} />;
  if (route?.name === 'bookingsTab') return <BookingsScreen {...ctx} routeParams={route.params} />;
  if (route?.name === 'auth') return <AuthScreen {...ctx} />;
  if (route?.name === 'spot') return <SpotScreen {...ctx} routeParams={route.params} />;
  if (route?.name === 'tour') return <TourScreen {...ctx} routeParams={route.params} />;
  if (route) return <SimpleList ctx={ctx} title={route.name} />;
  if (tab === 'home') return <Home {...ctx} />;
  if (tab === 'tours') return <ToursScreen {...ctx} routeParams={ctx.toursParams} />;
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
  if (tab === 'bookings') return <BookingsScreen {...ctx} routeParams={{}} />;
  if (tab === 'account') return <AccountScreen {...ctx} />;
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
