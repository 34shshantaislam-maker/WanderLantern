import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Linking } from 'react-native';
import { t } from '../i18n';
import { api, setAuthToken } from '../api';
import { tokenStore, cache } from '../storage';
import { Btn, Field, Notice, styles } from '../components';

export async function restoreSession(setUser, setWishlist) {
  const token = await tokenStore.get();
  if (!token) return null;
  setAuthToken(token);
  try {
    const { user } = await api('/api/auth/me');
    setUser(user);
    try {
      const { tourIds } = await api('/api/wishlist');
      if (Array.isArray(tourIds)) { setWishlist(tourIds); cache.set('wishlist', tourIds); }
    } catch {}
    return user;
  } catch {
    setAuthToken(null); await tokenStore.clear(); return null;
  }
}

export function AuthScreen(ctx) {
  const { lang, back, setUser, setTab, setWishlist } = ctx;
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState(null);
  useEffect(() => { api('/api/auth/providers').then(setProviders).catch(() => setProviders({ google: false, facebook: false })); }, []);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const body = mode === 'login'
        ? { email: form.email.trim(), password: form.password }
        : { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password };
      const data = await api(path, { method: 'POST', body });
      await tokenStore.set(data.token); setAuthToken(data.token); setUser(data.user);
      // Merge guest wishlist into account, then adopt server list.
      try {
        const local = await cache.get('wishlist', []);
        const { tourIds } = await api('/api/wishlist');
        const merged = [...new Set([...(tourIds || []), ...local])];
        const saved = await api('/api/wishlist', { method: 'PUT', body: { tourIds: merged } });
        setWishlist(saved.tourIds); cache.set('wishlist', saved.tourIds);
      } catch {}
      back(); setTab('account');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const social = (provider) => {
    const ready = providers && providers[provider];
    setError(ready
      ? `${provider === 'google' ? 'Google' : 'Facebook'} sign-in opens in the production build with the app ID configured. Email login works now.`
      : t(lang, 'socialPending'));
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>{mode === 'login' ? t(lang, 'login') : t(lang, 'signup')}</Text>
      <Text style={styles.muted}>{t(lang, 'guestNote')}</Text>
      <Btn title="Google" kind="ghost" onPress={() => social('google')} />
      <Btn title="Facebook" kind="ghost" onPress={() => social('facebook')} />
      <Text style={[styles.muted, { textAlign: 'center', marginTop: 14 }]}>{t(lang, 'orEmail')}</Text>
      {mode === 'signup' ? <Field label={t(lang, 'name')} value={form.name} onChangeText={set('name')} autoComplete="name" /> : null}
      <Field label={t(lang, 'email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      {mode === 'signup' ? <Field label={t(lang, 'phone')} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" /> : null}
      <Field label={t(lang, 'password')} value={form.password} onChangeText={set('password')} secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
      <Notice tone="error" text={error} />
      <Btn title={busy ? t(lang, 'loading') : (mode === 'login' ? t(lang, 'login') : t(lang, 'signup'))} disabled={busy} onPress={submit} />
      <Btn title={mode === 'login' ? t(lang, 'noAccount') : t(lang, 'haveAccount')} kind="ghost"
        onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }} />
    </ScrollView>
  );
}

export function AccountScreen(ctx) {
  const { lang, user, setUser, go, setTab, wishlist } = ctx;
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [msg, setMsg] = useState('');
  useEffect(() => { setForm({ name: user?.name || '', phone: user?.phone || '' }); }, [user?.id]);
  if (!user) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.h1}>{t(lang, 'account')}</Text>
        <View style={styles.panel}>
          <Text style={styles.body}>{t(lang, 'loginToSee')}</Text>
          <Btn title={t(lang, 'login')} onPress={() => go('auth')} />
          <Btn title={t(lang, 'callUs')} kind="ghost" onPress={() => Linking.openURL('tel:+8801568244774')} />
        </View>
        <MoreLinks ctx={ctx} />
      </ScrollView>
    );
  }
  const save = async () => {
    setMsg('');
    try {
      const data = await api('/api/auth/me', { method: 'PATCH', body: { name: form.name.trim(), phone: form.phone.trim() } });
      setUser(data.user); setMsg(t(lang, 'saved'));
    } catch (e) { setMsg(e.message); }
  };
  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch {}
    setAuthToken(null); await tokenStore.clear(); setUser(null); setTab('home');
  };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.h1}>{t(lang, 'profile')}</Text>
      <View style={styles.panel}>
        <Text style={styles.h3}>{user.name}</Text>
        <Text style={styles.muted}>{user.email}{user.role && user.role !== 'customer' ? ` · ${user.role}` : ''}</Text>
        <Text style={styles.muted}>{t(lang, 'wishlist')}: {wishlist.length}</Text>
        <Field label={t(lang, 'name')} value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} />
        <Field label={t(lang, 'phone')} value={form.phone} onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))} keyboardType="phone-pad" />
        <Notice tone="ok" text={msg} />
        <Btn title={t(lang, 'save')} onPress={save} />
        <Btn title={t(lang, 'myBookings')} kind="ghost" onPress={() => setTab('bookings')} />
        <Btn title={t(lang, 'logout')} kind="danger" onPress={logout} />
      </View>
      <MoreLinks ctx={ctx} />
    </ScrollView>
  );
}

export function MoreLinks({ ctx }) {
  const { lang, go } = ctx;
  return (
    <View style={styles.panel}>
      <Btn title={'💬 ' + t(lang, 'chat')} kind="ghost" onPress={() => go('chat')} />
      <Btn title={'🎁 ' + t(lang, 'offers')} kind="ghost" onPress={() => go('offers')} />
      <Btn title={'📰 ' + t(lang, 'blog')} kind="ghost" onPress={() => go('blog')} />
      <Btn title={'🎒 ' + t(lang, 'tips')} kind="ghost" onPress={() => go('tips')} />
      <Btn title={'🔔 ' + t(lang, 'notifications')} kind="ghost" onPress={() => go('notifications')} />
    </View>
  );
}
