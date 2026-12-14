import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { C } from './src/theme';
import { t } from './src/i18n';
import { loadCatalog } from './src/api';
import { cache } from './src/storage';
import { Btn, Loading, styles } from './src/components';
import Home from './src/screens/Home';
import { restoreSession } from './src/screens/Auth';
import { api } from './src/api';

const TABS = [
  { id: 'home', icon: '🏠' }, { id: 'tours', icon: '🧭' }, { id: 'wishlist', icon: '❤️' },
  { id: 'bookings', icon: '🎫' }, { id: 'account', icon: '👤' },
];

export default function App() {
  const [lang, setLang] = useState('en');
  const [tab, setTab] = useState('home');
  const [route, setRoute] = useState(null); // {name, params} detail screen above tabs
  const [catalog, setCatalog] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState('');

  const go = useCallback((name, params = {}) => setRoute({ name, params }), []);
  const back = useCallback(() => setRoute(null), []);

  useEffect(() => {
    (async () => {
      setLang(await cache.get('lang', 'en'));
      setWishlist(await cache.get('wishlist', []));
      const saved = await cache.get('catalog', null);
      if (saved) setCatalog({ ...saved, online: false });
      restoreSession(setUser, setWishlist);
      const fresh = await loadCatalog();
      setCatalog(fresh);
      if (fresh.online) cache.set('catalog', { spots: fresh.spots, tours: fresh.tours });
    })();
  }, []);

  const changeLang = (next) => { setLang(next); cache.set('lang', next); };
  const toggleWish = useCallback((tourId) => {
    setWishlist((prev) => {
      const next = prev.includes(tourId) ? prev.filter((x) => x !== tourId) : [...prev, tourId];
      cache.set('wishlist', next);
      api('/api/wishlist', { method: 'PUT', body: { tourIds: next } }).catch(() => {});
      return next;
    });
  }, []);

  const ctx = { lang, go, back, wishlist, toggleWish, user, setUser, notice, setNotice,
    spots: catalog?.spots || [], tours: catalog?.tours || [], online: !!catalog?.online, setTab, setWishlist };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.greenDark }}>
      <StatusBar style="light" />
      <View style={{ backgroundColor: C.greenDark, paddingHorizontal: 16, paddingVertical: 12,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => { setRoute(null); setTab('home'); }} accessibilityRole="button" accessibilityLabel="WanderLantern home">
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '900' }}>🏮 Wander<Text style={{ color: C.sky }}>Lantern</Text></Text>
        </Pressable>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 999, padding: 3 }}>
          {['en', 'bn'].map((l) => (
            <Pressable key={l} onPress={() => changeLang(l)} accessibilityRole="button"
              accessibilityLabel={l === 'en' ? 'English' : 'বাংলা'} accessibilityState={{ selected: lang === l }}
              style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: lang === l ? C.green : 'transparent' }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>{l === 'en' ? 'EN' : 'বাংলা'}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {catalog && !catalog.online ? (
        <View style={{ backgroundColor: C.amber, paddingHorizontal: 16, paddingVertical: 7 }}>
          <Text style={{ color: '#4a2f00', fontWeight: '800', fontSize: 13 }}>● {t(lang, 'offline')}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {!catalog ? <Loading lang={lang} /> : renderScreen(ctx, tab, route)}
      </View>

      <View style={{ flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 6 }}>
        {TABS.map((item) => {
          const active = !route && tab === item.id;
          return (
            <Pressable key={item.id} onPress={() => { setRoute(null); setTab(item.id); }}
              accessibilityRole="tab" accessibilityLabel={t(lang, item.id)} accessibilityState={{ selected: active }}
              style={{ flex: 1, alignItems: 'center', paddingTop: 8 }}>
              <Text style={{ fontSize: 20 }}>{item.icon}</Text>
              <Text style={{ fontSize: 11, fontWeight: active ? '900' : '600', color: active ? C.greenDeep : C.muted }}>{t(lang, item.id)}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

function renderScreen(ctx, tab, route) {
  // Detail routes and tab screens are wired in src/router.js as features land.
  const { renderRoute } = require('./src/router');
  return renderRoute(ctx, tab, route, Home);
}
