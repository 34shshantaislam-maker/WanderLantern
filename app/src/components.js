
import React, { useEffect, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, TextInput, ActivityIndicator } from 'react-native';
import { C, fmtBDT, discounted } from './theme';
import { heroImageUrl, spotImageUrl } from './api';
import { LOCAL_HERO, localSpotImage } from './images';
import { t } from './i18n';

const TYPE_COLORS = {
  sea: ['#0b7a8c', '#38b6d3'], island: ['#0e9f6e', '#38b6d3'], hill: ['#064e3b', '#0e9f6e'],
  river: ['#0b7a8c', '#0e9f6e'], forest: ['#043c2e', '#0e9f6e'], tea: ['#2e7d32', '#7cb342'],
  haor: ['#1565c0', '#38b6d3'], waterfall: ['#00695c', '#38b6d3'],
};

// Remote photo first (GitHub / deployed website); if it cannot load,
// the embedded local photo; gradient only if both fail.
function RemoteFirstImage({ uri, local, style, accessibilityLabel }) {
  const [stage, setStage] = useState(0); // 0 remote, 1 local, 2 none
  useEffect(() => { setStage(0); }, [uri]);
  if (stage === 0 && uri) {
    return <Image source={{ uri }} style={style} resizeMode="cover" onError={() => setStage(1)} accessibilityLabel={accessibilityLabel} />;
  }
  if (stage <= 1 && local) {
    return <Image source={local} style={style} resizeMode="cover" onError={() => setStage(2)} accessibilityLabel={accessibilityLabel} />;
  }
  return null;
}

export function HeroArt({ style }) {
  return <RemoteFirstImage uri={heroImageUrl()} local={LOCAL_HERO} style={style} accessibilityLabel="Bangladesh hills, tea gardens and coast" />;
}

export function SpotArt({ spot, height = 150, label }) {
  const uri = spot ? spotImageUrl(spot.id) : null;
  const local = spot ? localSpotImage(spot.id) : null;
  const [a, b] = TYPE_COLORS[spot?.type] || TYPE_COLORS.hill;
  return (
    <View style={[styles.art, { height, backgroundColor: a }]}>
      <View style={[styles.artBand, { backgroundColor: b }]} />
      <RemoteFirstImage uri={uri} local={local} style={StyleSheet.absoluteFill} accessibilityLabel={label || spot?.name} />
      {label ? <Text style={styles.artLabel}>{label}</Text> : null}
    </View>
  );
}

export function Btn({ title, onPress, kind = 'primary', disabled, small }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }}
      style={[styles.btn, kind === 'ghost' && styles.btnGhost, kind === 'danger' && styles.btnDanger,
        small && styles.btnSmall, disabled && styles.btnDisabled]}>
      <Text style={[styles.btnText, kind === 'ghost' && styles.btnGhostText, small && styles.btnSmallText]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ title, active, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...props} placeholderTextColor="#8aa79b" style={styles.input} accessibilityLabel={label} />
    </View>
  );
}

export function Notice({ text, tone = 'warn' }) {
  if (!text) return null;
  return <View style={[styles.notice, tone === 'error' && styles.noticeError, tone === 'ok' && styles.noticeOk]}>
    <Text style={[styles.noticeText, tone === 'error' && { color: C.danger }]}>{text}</Text>
  </View>;
}

export function Loading({ lang }) {
  return <View style={styles.center}><ActivityIndicator color={C.green} size="large" /><Text style={styles.muted}>{t(lang, 'loading')}</Text></View>;
}

export function TourCard({ tour, lang, onPress, wished, onWish }) {
  const spot = tour.spot || {};
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tour.name} style={styles.card}>
      <SpotArt spot={spot} height={140} />
      <Pressable onPress={onWish} accessibilityRole="button" accessibilityLabel={wished ? 'Remove from wishlist' : 'Save to wishlist'} style={styles.heart}>
        <Text style={{ fontSize: 20 }}>{wished ? '❤️' : '🤍'}</Text>
      </Pressable>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>{lang === 'bn' ? tour.nameBn : tour.name}</Text>
        <Text style={styles.muted}>{lang === 'bn' ? spot.nameBn : spot.name} · {tour.days} {t(lang, 'days')} · ★ {tour.rating} ({tour.reviews})</Text>
        <View style={styles.rowBetween}>
          <Text style={styles.price}>{fmtBDT(discounted(tour))} <Text style={styles.muted}>/ {t(lang, 'perPerson')}</Text></Text>
          {tour.discount ? <Text style={styles.off}>-{tour.discount}%</Text> : null}
        </View>
        <Text style={styles.muted}>{t(lang, 'advance')}: {fmtBDT(discounted(tour) * 0.2)}</Text>
      </View>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 32 },
  h1: { fontSize: 26, fontWeight: '800', color: C.ink, marginBottom: 6 },
  h2: { fontSize: 20, fontWeight: '800', color: C.ink, marginTop: 20, marginBottom: 10 },
  h3: { fontSize: 16, fontWeight: '700', color: C.ink, marginTop: 14, marginBottom: 6 },
  body: { fontSize: 15, color: C.ink, lineHeight: 22 },
  muted: { fontSize: 13, color: C.muted, lineHeight: 19 },
  card: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', marginBottom: 14, borderWidth: 1, borderColor: C.line },
  cardBody: { padding: 14 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: C.ink, marginBottom: 4 },
  price: { fontSize: 18, fontWeight: '800', color: C.greenDeep },
  off: { backgroundColor: C.amber, color: '#4a2f00', fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  art: { width: '100%', justifyContent: 'flex-end', overflow: 'hidden' },
  artBand: { position: 'absolute', left: -40, right: -40, bottom: -70, height: 140, borderRadius: 90, opacity: 0.55 },
  artLantern: { position: 'absolute', right: 14, top: 10, fontSize: 30 },
  artLabel: { color: '#fff', fontWeight: '800', fontSize: 18, padding: 12, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6 },
  heart: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  btn: { backgroundColor: C.green, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', marginTop: 10 },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.green },
  btnDanger: { backgroundColor: C.danger },
  btnDisabled: { opacity: 0.45 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  btnGhostText: { color: C.greenDeep },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 12, marginTop: 6 },
  btnSmallText: { fontSize: 13 },
  chip: { borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7, marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: C.green, borderColor: C.green },
  chipText: { color: C.ink, fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  fieldWrap: { marginTop: 12 },
  label: { fontWeight: '700', color: C.ink, marginBottom: 6, fontSize: 14 },
  input: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.ink },
  notice: { backgroundColor: C.warnBg, borderRadius: 12, padding: 12, marginTop: 12 },
  noticeError: { backgroundColor: '#fdecea' },
  noticeOk: { backgroundColor: '#e6f6ee' },
  noticeText: { color: C.warnInk, fontSize: 14, lineHeight: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  panel: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 12 },
});
