import React, { useEffect, useRef, useState } from 'react';
import { api, useAuth } from '../auth.jsx';
import { useLang } from '../i18n.jsx';
import { Icon } from '../components.jsx';

const loadSaved = () => { try { return JSON.parse(localStorage.getItem('wl-chat') || 'null'); } catch { return null; } };

export function ChatWidget() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(loadSaved);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phone || '' }));
  }, [user]);

  const poll = async () => {
    if (!saved?.id) return;
    try {
      const d = await api(`/api/chat/threads/${saved.id}/messages?guestKey=${encodeURIComponent(saved.guestKey || '')}${open ? '' : '&peek=1'}`);
      setMessages(d.messages);
      if (!open) setUnread(d.thread.unreadForCustomer || 0);
    } catch { /* keep last state; next poll retries */ }
  };
  useEffect(() => {
    if (!saved?.id) return undefined;
    poll();
    const iv = setInterval(poll, open ? 4000 : 15000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved?.id, open]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, open]);

  const start = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const d = await api('/api/chat/threads', { method: 'POST', body: form });
      const s = { id: d.thread.id, guestKey: d.guestKey };
      localStorage.setItem('wl-chat', JSON.stringify(s));
      setSaved(s); setMessages(d.messages);
    } catch (err) { setError(err.message === 'Failed to fetch' ? (lang === 'bn' ? 'সার্ভারে সংযোগ হচ্ছে না — ফোনে কল করুন।' : 'Cannot reach the server right now — please call us instead.') : err.message); }
    setBusy(false);
  };
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !saved) return;
    setBusy(true); setError('');
    try {
      await api(`/api/chat/threads/${saved.id}/messages`, { method: 'POST', body: { text: text.trim(), guestKey: saved.guestKey } });
      setText(''); await poll();
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return <>
    <button className="chat-fab" aria-label={t('liveChat')} aria-expanded={open} onClick={() => { setOpen(!open); setUnread(0); }}>
      <Icon n="mail" s={20} />{t('liveChat')}
      {unread > 0 && <span className="chat-dot">{unread}</span>}
    </button>
    {open && <div className="chat-panel" role="dialog" aria-label={t('liveChat')} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <div className="chat-head">
        <div><b>{t('chatWithUs')}</b><small>{t('supportOnline')}</small></div>
        <button aria-label="Close" onClick={() => setOpen(false)}><Icon n="x" s={18} /></button>
      </div>
      {!saved ? (
        <form className="chat-start" onSubmit={start}>
          <div className="field"><label>{t('yourName')}</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label>{t('email')} ({t('optional')})</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="field"><label>{t('phone')} ({t('optional')})</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="field"><label>{t('message')}</label>
            <textarea required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder={lang === 'bn' ? 'সাজেক ট্যুর সম্পর্কে জানতে চাই…' : 'I want to know about the Sajek tour…'} /></div>
          {error && <div className="notice">{error}</div>}
          <button className="btn" type="submit" disabled={busy} style={{ justifyContent: 'center' }}>{busy ? '…' : t('startChat')}</button>
        </form>
      ) : <>
        <div className="chat-msgs" aria-live="polite" aria-label={t('liveChat')}>
          {messages.map((m) => (
            <div key={m.id} className={`chat-msg ${m.sender}`}>
              <p>{m.text}</p>
              <small>{m.sender === 'support' ? m.senderName : t('yourName')} · {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
            </div>))}
          <div ref={bottomRef} />
        </div>
        {error && <div className="notice" style={{ margin: '0 14px 10px' }}>{error}</div>}
        <form className="chat-send" onSubmit={send}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('typeMessage')} aria-label={t('message')} />
          <button className="btn small" type="submit" disabled={busy || !text.trim()}>{t('sendMessage')}</button>
        </form>
      </>}
    </div>}
  </>;
}
