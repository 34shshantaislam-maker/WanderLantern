import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { PageHero, Icon, Honeypot, CaptchaField } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { useAuth, api } from '../auth.jsx';
import { SITE } from '../config.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
  });
}
// Social buttons are config-ready. Without app IDs they clearly say setup is
// pending (never a dead/fake login); with IDs they run the real provider flow
// and the server verifies the provider token before creating a session.
function SocialButtons({ onError }) {
  const { t } = useLang(); const { oauth } = useAuth(); const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const google = async () => {
    if (!SITE.googleClientId) return setNotice(t('oauthPending'));
    try {
      await loadScript('https://accounts.google.com/gsi/client');
      window.google.accounts.id.initialize({
        client_id: SITE.googleClientId,
        callback: async (resp) => {
          try { await oauth('google', { credential: resp.credential }); navigate('/profile'); }
          catch (e) { onError(e.message); }
        },
      });
      window.google.accounts.id.prompt();
    } catch { onError('Google sign-in could not load. Please use email login.'); }
  };
  const facebook = async () => {
    if (!SITE.facebookAppId) return setNotice(t('oauthPending'));
    try {
      await loadScript('https://connect.facebook.net/en_US/sdk.js');
      window.FB.init({ appId: SITE.facebookAppId, version: 'v19.0' });
      window.FB.login(async (resp) => {
        if (!resp.authResponse) return;
        try { await oauth('facebook', { accessToken: resp.authResponse.accessToken }); navigate('/profile'); }
        catch (e) { onError(e.message); }
      }, { scope: 'public_profile,email' });
    } catch { onError('Facebook sign-in could not load. Please use email login.'); }
  };
  return <div>
    <div className="social-row">
      <button type="button" className="btn ghost" onClick={google}>{t('googleLogin')}</button>
      <button type="button" className="btn ghost" onClick={facebook}>{t('facebookLogin')}</button>
    </div>
    {notice && <div className="notice" style={{ marginTop: 14 }}>{notice}</div>}
    <div className="or-line"><span>{t('emailLogin')}</span></div>
  </div>;
}

function AuthForm({ mode }) {
  const { t, lang } = useLang(); const { login, signup } = useAuth();
  const navigate = useNavigate(); const location = useLocation();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [hp, setHp] = useState(''); const [captchaToken, setCaptchaToken] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      if (mode === 'signup') await signup({ name: f.name, email: f.email, phone: f.phone, password: f.password, website_url: hp, captchaToken });
      else await login(f.email, f.password);
      navigate(location.state?.from || '/profile');
    } catch (err) {
      setError(err.message === 'Failed to fetch'
        ? (lang === 'bn' ? 'সার্ভারে সংযোগ হচ্ছে না। API চালু আছে কিনা দেখুন।' : 'Could not reach the server. Please check the API is running.')
        : err.message);
    } finally { setBusy(false); }
  };
  return <main>
    <PageHero badge={t('account')} title={mode === 'signup' ? t('joinUs') : t('welcomeBack')} sub={t('heroSub')} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap" style={{ maxWidth: 560 }}>
      <form className="panel" onSubmit={submit}>
        <SocialButtons onError={setError} />
        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          {mode === 'signup' && <div className="field"><label>{t('fullName')}</label>
            <input required value={f.name} onChange={set('name')} autoComplete="name" /></div>}
          <div className="field"><label>{t('email')}</label>
            <input required type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="you@email.com" /></div>
          {mode === 'signup' && <div className="field"><label>{t('phone')} ({t('optional')})</label>
            <input value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="01XXXXXXXXX" /></div>}
          <div className="field"><label>{t('password')}</label>
            <input required type="password" minLength={8} value={f.password} onChange={set('password')}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={t('passwordHint')} /></div>
        </div>
        <Honeypot value={hp} onChange={e => setHp(e.target.value)} />
        {mode === 'signup' && <CaptchaField onToken={setCaptchaToken} />}
        {error && <div className="notice" style={{ marginTop: 16 }}>{error}</div>}
        <button className="btn" type="submit" disabled={busy} style={{ marginTop: 20, width: '100%', justifyContent: 'center' }}>
          {busy ? '…' : mode === 'signup' ? t('createAccount') : t('login')}</button>
        <p style={{ textAlign: 'center', marginTop: 18, color: 'var(--muted)' }}>
          {mode === 'signup'
            ? <>{t('haveAccount')} <Link to="/login" style={{ color: 'var(--green)', fontWeight: 700 }}>{t('login')}</Link></>
            : <>{t('noAccount')} <Link to="/signup" style={{ color: 'var(--green)', fontWeight: 700 }}>{t('signup')}</Link></>}
        </p>
      </form>
    </div></section>
  </main>;
}
export const Login = () => <AuthForm mode="login" />;
export const Signup = () => <AuthForm mode="signup" />;

export function Profile() {
  const { t, lang } = useLang(); const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (!user) return null;
  const save = async (e) => {
    e.preventDefault(); setError(''); setMsg(''); setBusy(true);
    try { const d = await api('/api/auth/me', { method: 'PATCH', body: f }); updateUser(d.user); setMsg(t('profileSaved')); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <main>
    <PageHero badge={t('account')} title={t('profile')} sub={`${user.name} · ${user.email}`} />
    <section className="block" style={{ paddingTop: 36 }}><div className="wrap" style={{ maxWidth: 720 }}>
      <div className="panel">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
          <div className="avatar" style={{ width: 64, height: 64, fontSize: '1.5rem' }}>{user.name?.[0] || 'W'}</div>
          <div><h2 style={{ margin: 0 }}>{user.name}</h2><p className="meta">{user.email}</p></div>
        </div>
        <div className="kv"><span>{t('role')}</span><b>{user.role}</b></div>
        <div className="kv"><span>{t('memberSince')}</span><b>{user.createdAt ? user.createdAt.slice(0, 10) : '—'}</b></div>
        <div className="kv"><span>{t('login')}</span><b>{user.provider}</b></div>
      </div>
      <form className="panel" onSubmit={save}>
        <h3>{t('profile')}</h3>
        <div className="form-grid">
          <div className="field"><label>{t('fullName')}</label>
            <input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="field"><label>{t('phone')}</label>
            <input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="01XXXXXXXXX" /></div>
          <div className="field full"><label>{t('email')}</label><input value={user.email} disabled /></div>
        </div>
        {msg && <div className="success" style={{ marginTop: 16 }}>{msg}</div>}
        {error && <div className="notice" style={{ marginTop: 16 }}>{error}</div>}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 20 }}>
          <button className="btn" type="submit" disabled={busy}>{busy ? '…' : t('saveProfile')}</button>
          <Link className="btn ghost" to="/my-bookings">{t('myBookings')}</Link>
          <Link className="btn ghost" to="/wishlist">{t('wishlist')}</Link>
          <Link className="btn ghost" to="/tours"><Icon n="compass" s={16} />{t('tours')}</Link>
          <button className="btn ghost" type="button" onClick={async () => { await logout(); navigate('/'); }}>{t('logout')}</button>
        </div>
        <p className="meta" style={{ marginTop: 14 }}>{lang === 'bn'
          ? 'বুকিং, পেমেন্ট ও উইশলিস্ট আপনার অ্যাকাউন্টের সাথে যুক্ত থাকবে।'
          : 'Your bookings, payments and wishlist stay linked to this account.'}</p>
      </form>
    </div></section>
  </main>;
}
