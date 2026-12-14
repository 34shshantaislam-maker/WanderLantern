import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { t } from '../i18n';
import { cache } from '../storage';
import { Btn, Notice, styles } from '../components';
import { enableNotifications, disableNotifications, notificationStatus } from '../notifications';

export default function NotificationsScreen(ctx) {
  const { lang, back } = ctx;
  const [status, setStatus] = useState('…');
  const [enabled, setEnabled] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    notificationStatus().then(setStatus);
    cache.get('notificationsEnabled', false).then(setEnabled);
  }, []);
  const enable = async () => {
    const result = await enableNotifications();
    setStatus(result.status);
    setEnabled(result.status === 'granted');
    setMsg(result.remote
      ? (lang === 'bn' ? 'রিমোট পুশ চালু হয়েছে।' : 'Remote push registered.')
      : `${lang === 'bn' ? 'লোকাল রিমাইন্ডার চালু।' : 'Local reminders on.'} (${result.reason || result.status})`);
  };
  const disable = async () => {
    await disableNotifications();
    setEnabled(false);
    setMsg(lang === 'bn' ? 'নোটিফিকেশন বন্ধ করা হয়েছে।' : 'Notifications turned off.');
  };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>🔔 {t(lang, 'notifications')}</Text>
      <View style={styles.panel}>
        <Text style={styles.body}>{t(lang, 'status')}: {status}{enabled ? ' · on' : ''}</Text>
        <Notice text={t(lang, 'notifNote')} />
        <Notice tone="ok" text={msg} />
        {!enabled
          ? <Btn title={t(lang, 'enableNotifications')} onPress={enable} />
          : <Btn title={lang === 'bn' ? 'বন্ধ করুন' : 'Turn off'} kind="danger" onPress={disable} />}
      </View>
      <View style={styles.panel}>
        <Text style={styles.h3}>{lang === 'bn' ? 'অফলাইন তথ্য' : 'Offline info'}</Text>
        <Text style={styles.body}>
          {lang === 'bn'
            ? 'ট্যুর তালিকা, পছন্দের ট্যুর ও আপনার বুকিং ফোনে সংরক্ষিত থাকে। ইন্টারনেট ছাড়াই দেখতে পারবেন; নতুন বুকিং/পেমেন্টের জন্য সংযোগ লাগবে।'
            : 'Tour catalog, wishlist and your bookings are saved on the phone and viewable without internet. New bookings/payments need a connection.'}
        </Text>
      </View>
    </ScrollView>
  );
}
