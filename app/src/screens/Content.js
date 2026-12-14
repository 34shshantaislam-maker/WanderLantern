import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { api, seedContent } from '../api';
import { cache } from '../storage';
import { Btn, Field, Notice, styles } from '../components';

export function ChatScreen(ctx) {
  const { lang, back, user } = ctx;
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const guestKeyRef = useRef(null);

  useEffect(() => {
    (async () => {
      const saved = await cache.get('chat', null);
      if (saved?.threadId) {
        guestKeyRef.current = saved.guestKey || null;
        try {
          const data = await api(`/api/chat/threads/${saved.threadId}/messages?guestKey=${encodeURIComponent(saved.guestKey || '')}`);
          setThread(data.thread); setMessages(data.messages || []);
        } catch {}
      }
    })();
  }, []);

  useEffect(() => {
    if (!thread?.id) return undefined;
    const timer = setInterval(async () => {
      try {
        const data = await api(`/api/chat/threads/${thread.id}/messages?guestKey=${encodeURIComponent(guestKeyRef.current || '')}`);
        setMessages(data.messages || []); setThread(data.thread);
      } catch {}
    }, 4000);
    return () => clearInterval(timer);
  }, [thread?.id]);

  const send = async () => {
    if (!text.trim()) return;
    setError(''); setBusy(true);
    try {
      if (!thread) {
        const data = await api('/api/chat/threads', { method: 'POST',
          body: { name: name.trim() || user?.name, phone: phone.trim() || user?.phone, email: user?.email, message: text.trim() } });
        guestKeyRef.current = data.guestKey;
        setThread(data.thread); setMessages(data.messages || []);
        cache.set('chat', { threadId: data.thread.id, guestKey: data.guestKey });
      } else {
        const data = await api(`/api/chat/threads/${thread.id}/messages`, { method: 'POST',
          body: { text: text.trim(), guestKey: guestKeyRef.current } });
        setMessages((prev) => [...prev, data.message]);
      }
      setText('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>💬 {t(lang, 'chat')}</Text>
      <Text style={styles.muted}>{lang === 'bn' ? 'সাধারণত কিছুক্ষণের মধ্যে উত্তর দিই। জরুরি হলে কল করুন 01617105850।' : 'We usually reply shortly. For urgent help call 01617105850.'}</Text>
      {!thread && !user ? (
        <View>
          <Field label={t(lang, 'name')} value={name} onChangeText={setName} />
          <Field label={t(lang, 'phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </View>
      ) : null}
      {messages.map((m) => (
        <View key={m.id} style={[styles.panel, m.sender === 'customer'
          ? { backgroundColor: '#e6f6ee', marginLeft: 36 } : { marginRight: 36 }]}>
          <Text style={[styles.muted, { fontWeight: '800' }]}>{m.senderName || m.sender}</Text>
          <Text style={styles.body}>{m.text}</Text>
        </View>
      ))}
      <Field label={t(lang, 'chat')} value={text} onChangeText={setText} multiline
        placeholder={t(lang, 'chatPlaceholder')} />
      <Notice tone="error" text={error} />
      <Btn title={busy ? t(lang, 'loading') : t(lang, 'send')} disabled={busy || !text.trim()} onPress={send} />
    </ScrollView>
  );
}

function useContent(kind) {
  const [items, setItems] = useState([]);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        if (kind === 'offers') setItems(await api('/api/offers'));
        else if (kind === 'blog') setItems(await api('/api/blog'));
        else setItems(await api('/api/content'));
        setOnline(true);
      } catch {
        const seed = seedContent();
        setItems(kind === 'offers' ? seed.offers : kind === 'blog' ? seed.blog : []);
        setOnline(false);
      }
    })();
  }, [kind]);
  return { items, online };
}

export function OffersScreen(ctx) {
  const { lang, back, go } = ctx;
  const { items, online } = useContent('offers');
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>🎁 {t(lang, 'offers')}</Text>
      {!online ? <Notice text={t(lang, 'offline')} /> : null}
      {items.map((o) => (
        <View key={o.id || o.code} style={styles.panel}>
          <Text style={styles.h3}>{lang === 'bn' ? (o.titleBn || o.title) : o.title}</Text>
          <Text style={styles.body}>{o.desc}</Text>
          {o.code ? <Text style={[styles.price, { marginTop: 8 }]}>{o.code}{o.percent ? ` · -${o.percent}%` : ''}</Text> : null}
        </View>
      ))}
      <Btn title={t(lang, 'tours')} onPress={() => { back(); ctx.setTab('tours'); }} />
    </ScrollView>
  );
}

export function BlogScreen(ctx) {
  const { lang, back, go } = ctx;
  const { items, online } = useContent('blog');
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>📰 {t(lang, 'blog')}</Text>
      {!online ? <Notice text={t(lang, 'offline')} /> : null}
      {items.map((b) => (
        <View key={b.id} style={styles.panel}>
          <Text style={styles.muted}>{b.cat} · {b.mins} min</Text>
          <Text style={styles.h3}>{lang === 'bn' ? (b.titleBn || b.title) : b.title}</Text>
          <Text style={styles.body}>{b.excerpt}</Text>
          <Btn title={t(lang, 'readMore')} kind="ghost" small onPress={() => go('article', { article: b })} />
        </View>
      ))}
    </ScrollView>
  );
}

export function TipsScreen(ctx) {
  const { lang, back, go } = ctx;
  const { items } = useContent('tips');
  const tips = items.filter((x) => x.kind === 'tip');
  const packing = items.filter((x) => x.kind === 'packing');
  const section = (title, list) => (
    <View>
      <Text style={styles.h2}>{title}</Text>
      {list.length === 0 ? <Text style={styles.muted}>{t(lang, 'offline')}</Text> : list.map((b) => (
        <View key={b.id} style={styles.panel}>
          <Text style={styles.h3}>{lang === 'bn' ? (b.titleBn || b.title) : b.title}</Text>
          <Text style={styles.body}>{b.excerpt}</Text>
          <Btn title={t(lang, 'readMore')} kind="ghost" small onPress={() => go('article', { article: b })} />
        </View>
      ))}
    </View>
  );
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={[styles.h1, { marginTop: 12 }]}>🎒 {t(lang, 'tips')}</Text>
      {section(lang === 'bn' ? 'ভ্রমণ টিপস' : 'Travel tips', tips)}
      {section(lang === 'bn' ? 'প্যাকিং লিস্ট' : 'Packing lists', packing)}
    </ScrollView>
  );
}

export function ArticleScreen(ctx) {
  const { lang, back, routeParams } = ctx;
  const article = routeParams.article;
  if (!article) return null;
  const body = Array.isArray(article.body) ? article.body : [article.body || article.excerpt || ''];
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Btn title={'← ' + t(lang, 'back')} kind="ghost" small onPress={back} />
      <Text style={styles.muted}>{article.cat} · {article.mins} min</Text>
      <Text style={styles.h1}>{lang === 'bn' ? (article.titleBn || article.title) : article.title}</Text>
      {body.map((para, i) => <Text key={i} style={[styles.body, { marginTop: 12 }]}>{para}</Text>)}
    </ScrollView>
  );
}
