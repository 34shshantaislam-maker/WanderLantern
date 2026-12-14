import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { C, fmtBDT, discounted } from '../theme';
import { t } from '../i18n';
import { api } from '../api';
import { cache } from '../storage';
import { Btn, Chip, Field, Notice, styles } from '../components';
import { Missing } from './Browse';
import { scheduleBookingReminder } from '../notifications';

const METHODS = [
  { id: 'bkash', label: 'bKash' }, { id: 'nagad', label: 'Nagad' }, { id: 'rocket', label: 'Rocket' },
  { id: 'card', label: 'Card' }, { id: 'bank', label: 'Bank transfer' },
];

export function BookScreen(ctx) {
  const { lang, tours, routeParams, back, go, user } = ctx;
  const tour = tours.find((x) => x.id === routeParams.tourId);
  const [date, setDate] = useState(routeParams.date || tour?.departures?.[0]?.date || '');
  const [people, setPeople] = useState('2');
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '', coupon: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [couponInfo, setCouponInfo] = useState(null);
  if (!tour) return <Missing ctx={ctx} />;
  const n = Math.max(1, Math.min(40, parseInt(people, 10) || 1));
  const unit = discounted(tour);
  const subtotal = unit * n;
  const discountAmt = couponInfo?.discountAmount ?? couponInfo?.couponDiscount ?? 0;
  const total = couponInfo?.total ?? Math.max(0, subtotal - discountAmt);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const applyCoupon = async () => {
    setError('');
    try {
      const data = await api('/api/coupons/validate', { method: 'POST',
        body: { code: form.coupon.trim(), tourId: tour.id, date, people: n } });
      setCouponInfo(data);
    } catch (e) { setCouponInfo(null); setError(e.message); }
  };

  const submit = async (waitlist = false) => {
    setError(''); setBusy(true);
    const body = { tourId: tour.id, date, people: n, name: form.name.trim(), phone: form.phone.trim(),
      email: form.email.trim(), couponCode: form.coupon.trim(), lang };
    try {
      if (waitlist) {
        const data = await api('/api/waitlist', { method: 'POST', body });
        await cache.set('waitlist', [...(await cache.get('waitlist', [])), data.waitlist]);
        go('bookingsTab', { message: `${t(lang, 'waitlist')}: ${data.waitlist.id}` });
        return;
      }
      const data = await api('/api/bookings', { method: 'POST', body });
      const saved = await cache.get('bookings', []);
      await cache.set('bookings', [data.booking, ...saved.filter((b) => b.id !== data.booking.id)]);
      scheduleBookingReminder(data.booking, lang);
      go('pay', { booking: data.booking });
    } catch (e) {
      setError(e.message + (e.data?.waitlistAvailable ? `\n${t(lang, 'joinWaitlist')} ↓` : ''));
      if (e.data?.waitlistAvailable) setBusy(false), setError((prev) => prev);
      ctx._waitlistAvailable = !!e.data?.waitlistAvailable;
    } finally { setBusy(false); }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>{lang === 'bn' ? tour.nameBn : tour.name}</Text>
      <Text style={styles.muted}>{tour.days} {t(lang, 'days')} · {fmtBDT(unit)} / {t(lang, 'perPerson')}</Text>
      <Text style={styles.h3}>{t(lang, 'date')}</Text>
      <View style={styles.row}>
        {(tour.departures || []).map((d) => (
          <Chip key={d.date} active={date === d.date} onPress={() => setDate(d.date)}
            title={`${d.date} · ${d.seatsLeft > 0 ? d.seatsLeft + ' ' + t(lang, 'seatsLeft') : t(lang, 'soldOut')}`} />
        ))}
      </View>
      <Field label={t(lang, 'people')} value={people} onChangeText={setPeople} keyboardType="number-pad" />
      <Field label={t(lang, 'name')} value={form.name} onChangeText={set('name')} autoComplete="name" />
      <Field label={t(lang, 'phone')} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" />
      <Field label={t(lang, 'email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <Field label={t(lang, 'coupon')} value={form.coupon} onChangeText={set('coupon')} autoCapitalize="characters" />
      {form.coupon.trim() ? <Btn title={couponInfo ? '✓ ' + t(lang, 'applied') : t(lang, 'apply')} kind="ghost" small onPress={applyCoupon} /> : null}
      <View style={styles.panel}>
        <View style={styles.rowBetween}><Text style={styles.body}>{fmtBDT(unit)} × {n}</Text><Text style={styles.body}>{fmtBDT(subtotal)}</Text></View>
        {discountAmt ? <View style={styles.rowBetween}><Text style={styles.body}>Coupon</Text><Text style={styles.body}>-{fmtBDT(discountAmt)}</Text></View> : null}
        <View style={styles.rowBetween}><Text style={[styles.body, { fontWeight: '800' }]}>{t(lang, 'total')}</Text><Text style={styles.price}>{fmtBDT(total)}</Text></View>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'advance')}</Text><Text style={styles.body}>{fmtBDT(total * 0.2)}</Text></View>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'cash')}</Text><Text style={styles.body}>{fmtBDT(total * 0.8)}</Text></View>
      </View>
      <Notice tone="error" text={error} />
      <Btn title={busy ? t(lang, 'loading') : t(lang, 'bookNow')} disabled={busy || !date} onPress={() => submit(false)} />
      <Btn title={t(lang, 'joinWaitlist')} kind="ghost" disabled={busy || !date} onPress={() => submit(true)} />
      <Notice text={t(lang, 'cancelPolicy')} />
    </ScrollView>
  );
}

export function PayScreen(ctx) {
  const { lang, routeParams, back, go, setTab } = ctx;
  const booking = routeParams.booking;
  const [methods, setMethods] = useState(METHODS);
  const [method, setMethod] = useState('bkash');
  const [txn, setTxn] = useState('');
  const [payer, setPayer] = useState(booking?.phone || '');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/api/payments/methods').then((d) => { if (d.methods?.length) setMethods(d.methods); }).catch(() => {});
  }, []);
  if (!booking) return <Missing ctx={ctx} />;
  const selected = methods.find((m) => m.id === method);
  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const data = await api(`/api/bookings/${booking.id}/payments`, { method: 'POST',
        body: { method, transactionId: txn.trim(), payerNumber: payer.trim(), phone: booking.phone } });
      const saved = await cache.get('bookings', []);
      await cache.set('bookings', saved.map((b) => (b.id === booking.id ? data.booking : b)));
      setDone(data.note || 'Payment submitted for manual verification.');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>{t(lang, 'payAdvance')}</Text>
      <View style={styles.panel}>
        <Text style={styles.h3}>{booking.tourName}</Text>
        <Text style={styles.muted}>{booking.id} · {booking.date} · {booking.people} {t(lang, 'people')}</Text>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'total')}</Text><Text style={styles.body}>{fmtBDT(booking.total)}</Text></View>
        <View style={styles.rowBetween}><Text style={[styles.body, { fontWeight: '800' }]}>{t(lang, 'advance')}</Text><Text style={styles.price}>{fmtBDT(booking.advance)}</Text></View>
        <View style={styles.rowBetween}><Text style={styles.body}>{t(lang, 'cash')}</Text><Text style={styles.body}>{fmtBDT(booking.cashOnDay ?? booking.total - booking.advance)}</Text></View>
      </View>
      <Notice text={t(lang, 'paymentNote')} />
      <Text style={styles.h3}>{t(lang, 'method')}</Text>
      <View style={styles.row}>
        {methods.map((m) => <Chip key={m.id} title={m.label} active={method === m.id} onPress={() => setMethod(m.id)} />)}
      </View>
      {selected?.sendTo ? <Notice tone="ok" text={`${t(lang, 'sendTo')}: ${selected.sendTo}`} /> : null}
      {selected?.note ? <Notice text={selected.note} /> : null}
      {method !== 'card' ? <Field label={t(lang, 'txnId')} value={txn} onChangeText={setTxn} autoCapitalize="characters" /> : null}
      <Field label={t(lang, 'payerNumber')} value={payer} onChangeText={setPayer} keyboardType="phone-pad" />
      <Notice tone="error" text={error} />
      <Notice tone="ok" text={done} />
      {!done ? <Btn title={busy ? t(lang, 'loading') : t(lang, 'submitPayment')} disabled={busy} onPress={submit} /> : null}
      <Btn title={t(lang, 'myBookings')} kind="ghost" onPress={() => { back(); setTab('bookings'); }} />
    </ScrollView>
  );
}

export function BookingsScreen(ctx) {
  const { lang, user, go, routeParams } = ctx;
  const [bookings, setBookings] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [lookup, setLookup] = useState({ id: '', phone: '' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState(routeParams?.message || '');
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    const cachedBookings = await cache.get('bookings', []);
    const cachedWait = await cache.get('waitlist', []);
    setBookings(cachedBookings); setWaitlist(cachedWait);
    if (!user) { setOffline(cachedBookings.length > 0); return; }
    try {
      const [mine, waits] = await Promise.all([api('/api/my/bookings'), api('/api/my/waitlist')]);
      setBookings(mine); setWaitlist(waits); setOffline(false);
      cache.set('bookings', mine); cache.set('waitlist', waits);
    } catch { setOffline(true); }
  }, [user?.id]);
  useEffect(() => { load(); }, [load]);

  const cancel = (booking) => {
    const doCancel = async () => {
      setError(''); setMsg('');
      try {
        const data = await api(`/api/bookings/${booking.id}/cancel`, { method: 'POST', body: { phone: booking.phone } });
        setMsg(data.note || '');
        const next = bookings.map((b) => (b.id === booking.id ? data.booking : b));
        setBookings(next); cache.set('bookings', next);
      } catch (e) { setError(e.message); }
    };
    Alert.alert(t(lang, 'confirmCancel'), `${booking.tourName}\n${t(lang, 'cancelPolicy')}`, [
      { text: t(lang, 'keep'), style: 'cancel' },
      { text: t(lang, 'yesCancel'), style: 'destructive', onPress: doCancel },
    ]);
  };

  const findBooking = async () => {
    setError('');
    try {
      const data = await api('/api/bookings/lookup', { method: 'POST',
        body: { id: lookup.id.trim().toUpperCase(), phone: lookup.phone.trim() } });
      const next = [data.booking, ...bookings.filter((b) => b.id !== data.booking.id)];
      setBookings(next); cache.set('bookings', next);
    } catch (e) { setError(e.message); }
  };

  const leaveWaitlist = async (entry) => {
    try {
      await api(`/api/waitlist/${entry.id}?phone=${encodeURIComponent(entry.phone || '')}`, { method: 'DELETE' });
      const next = waitlist.filter((w) => w.id !== entry.id);
      setWaitlist(next); cache.set('waitlist', next);
    } catch (e) { setError(e.message); }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.h1}>{t(lang, 'myBookings')}</Text>
      {offline ? <Notice text={`${t(lang, 'offline')} · ${t(lang, 'savedOffline')}`} /> : null}
      {!user ? <Notice text={t(lang, 'guestNote')} /> : null}
      <Notice tone="error" text={error} />
      <Notice tone="ok" text={msg} />
      {bookings.length === 0 ? <Text style={styles.muted}>{t(lang, 'bookingsEmpty')}</Text> : bookings.map((b) => (
        <View key={b.id} style={styles.panel}>
          <Text style={styles.h3}>{b.tourName}</Text>
          <Text style={styles.muted}>{b.id} · {b.date} · {b.people} {t(lang, 'people')}</Text>
          <Text style={styles.body}>{t(lang, 'total')} {fmtBDT(b.total)} · {t(lang, 'advance')} {fmtBDT(b.advance)}</Text>
          <Text style={styles.body}>{t(lang, 'status')}: {b.status} · {t(lang, 'payment')}: {b.paymentStatus}</Text>
          {b.refundAmount ? <Text style={styles.body}>{t(lang, 'refund')}: {fmtBDT(b.refundAmount)} ({b.refundStatus})</Text> : null}
          {b.status !== 'cancelled' && b.paymentStatus !== 'verified' ? (
            <Btn title={t(lang, 'payAdvance')} small onPress={() => go('pay', { booking: b })} />
          ) : null}
          {b.status !== 'cancelled' && b.status !== 'completed' ? (
            <Btn title={t(lang, 'cancelBooking')} kind="danger" small onPress={() => cancel(b)} />
          ) : null}
          <Btn title={t(lang, 'review')} kind="ghost" small onPress={() => go('review', { tourId: b.tourId })} />
        </View>
      ))}
      {waitlist.length ? <Text style={styles.h2}>{t(lang, 'waitlist')}</Text> : null}
      {waitlist.map((w) => (
        <View key={w.id} style={styles.panel}>
          <Text style={styles.h3}>{w.tourName}</Text>
          <Text style={styles.muted}>{w.id} · {w.date} · {w.people} {t(lang, 'people')} · {w.status}</Text>
          {w.note ? <Text style={styles.body}>{w.note}</Text> : null}
          <Btn title={t(lang, 'leaveWaitlist')} kind="ghost" small onPress={() => leaveWaitlist(w)} />
        </View>
      ))}
      <Text style={styles.h2}>{t(lang, 'lookup')}</Text>
      <Field label={t(lang, 'bookingId')} value={lookup.id} onChangeText={(v) => setLookup((x) => ({ ...x, id: v }))} autoCapitalize="characters" />
      <Field label={t(lang, 'phone')} value={lookup.phone} onChangeText={(v) => setLookup((x) => ({ ...x, phone: v }))} keyboardType="phone-pad" />
      <Btn title={t(lang, 'lookup')} kind="ghost" onPress={findBooking} />
      <Btn title={t(lang, 'retry')} kind="ghost" onPress={load} />
    </ScrollView>
  );
}

export function ReviewScreen(ctx) {
  const { lang, tours, routeParams, back, user, go } = ctx;
  const tour = tours.find((x) => x.id === routeParams.tourId);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const submit = async () => {
    setError('');
    try {
      await api(`/api/tours/${routeParams.tourId}/reviews`, { method: 'POST', body: { rating, text: text.trim() } });
      setDone(lang === 'bn' ? 'ধন্যবাদ! রিভিউ প্রকাশিত হয়েছে।' : 'Thanks! Your review is published.');
    } catch (e) { setError(e.message); }
  };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>{t(lang, 'review')}</Text>
      <Text style={styles.muted}>{tour ? (lang === 'bn' ? tour.nameBn : tour.name) : routeParams.tourId}</Text>
      <Notice text={t(lang, 'verifiedOnly')} />
      {!user ? <Btn title={t(lang, 'login')} onPress={() => go('auth')} /> : (
        <View>
          <Text style={styles.h3}>{t(lang, 'rating')}</Text>
          <View style={styles.row}>
            {[1, 2, 3, 4, 5].map((r) => <Chip key={r} title={'★'.repeat(r)} active={rating === r} onPress={() => setRating(r)} />)}
          </View>
          <Field label={t(lang, 'review')} value={text} onChangeText={setText} multiline numberOfLines={4}
            placeholder={lang === 'bn' ? 'আপনার অভিজ্ঞতা লিখুন…' : 'How was the trip?'} />
          <Notice tone="error" text={error} />
          <Notice tone="ok" text={done} />
          {!done ? <Btn title={t(lang, 'submitReview')} onPress={submit} /> : null}
        </View>
      )}
    </ScrollView>
  );
}
