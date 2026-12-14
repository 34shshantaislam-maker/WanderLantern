import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BLOG, OFFERS, REVIEWS } from '../../../shared/data.js';
import { Icon, PageHero, Stars, Honeypot, CaptchaField } from '../components.jsx';
import { useLang } from '../i18n.jsx';
import { SITE } from '../config.js';
import { api, useAuth } from '../auth.jsx';
import { useSeo, BASE } from '../seo.jsx';
import { routeMeta, faqLd, blogLd, blogTitle, breadcrumbLd, FAQS } from '../../../shared/seo.js';
const pageSeo = (path, lang, extra = {}) => { const m = routeMeta(path); return { title: m.title, description: m.desc, path, lang, ...extra }; };

async function sendMessage(payload) {
  try {
    const r = await fetch(`${SITE.apiUrl}/api/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) throw new Error('api');
  } catch {
    const all = JSON.parse(localStorage.getItem('wl-messages') || '[]'); all.push({ ...payload, at: new Date().toISOString() });
    localStorage.setItem('wl-messages', JSON.stringify(all));
  }
}
function ContactForm({ kind = 'contact', corporate = false }) {
  const { lang, t } = useLang();
  const [f, setF] = useState({ name: '', phone: '', email: '', subject: '', message: '', people: '', date: '', destination: '' });
  const [hp, setHp] = useState(''); const [captchaToken, setCaptchaToken] = useState('');
  const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  if (done) return <div className="success"><h3 style={{ marginTop: 0 }}>{lang === 'bn' ? 'ধন্যবাদ! বার্তা পেয়েছি।' : 'Thank you! Message received.'}</h3>
    <p>{lang === 'bn' ? 'আমাদের টিম শীঘ্রই ফোন/ইমেইলে যোগাযোগ করবে।' : 'Our team will contact you shortly by phone/email.'}</p></div>;
  return <form className="panel" onSubmit={async e => { e.preventDefault(); setBusy(true);
      await sendMessage({ kind, name: f.name, phone: f.phone, email: f.email, subject: f.subject || kind,
        message: f.message, website_url: hp, captchaToken, meta: corporate ? { people: f.people, date: f.date, destination: f.destination } : {} });
      setBusy(false); setDone(true); }}>
    <div className="form-grid">
      <div className="field"><label>{t('name')}</label><input required value={f.name} onChange={set('name')} /></div>
      <div className="field"><label>{t('phone')}</label><input required value={f.phone} onChange={set('phone')} placeholder="01XXXXXXXXX" /></div>
      <div className="field"><label>{t('email')}</label><input type="email" value={f.email} onChange={set('email')} /></div>
      {corporate ? <>
        <div className="field"><label>{lang === 'bn' ? 'কোম্পানি / গ্রুপের আকার' : 'Company / group size'}</label><input required value={f.people} onChange={set('people')} placeholder="e.g. 40 people" /></div>
        <div className="field"><label>{t('destination')}</label><input value={f.destination} onChange={set('destination')} placeholder="Cox's Bazar / Sajek / any" /></div>
        <div className="field"><label>{t('date')}</label><input type="date" value={f.date} onChange={set('date')} /></div>
      </> : <div className="field"><label>{t('subject')}</label><input value={f.subject} onChange={set('subject')} /></div>}
      <div className="field full"><label>{t('message')}</label><textarea required rows="5" value={f.message} onChange={set('message')}
        placeholder={corporate ? (lang === 'bn' ? 'কর্পোরেট ট্যুরের বিস্তারিত লিখুন…' : 'Tell us about your corporate tour…') : ''} /></div>
    </div>
    <Honeypot value={hp} onChange={e => setHp(e.target.value)} />
    <CaptchaField onToken={setCaptchaToken} />
    <button className="btn" disabled={busy} style={{ marginTop: 18 }}>{busy ? '…' : t('send')}</button>
  </form>;
}
const ContactCards = () => {
  const { t } = useLang();
  return <div className="grid c3" style={{ marginBottom: 26 }}>
    {[['phone', t('callUs'), SITE.phone, SITE.phoneHref], ['mail', t('email'), SITE.email, `mailto:${SITE.email}`], ['pin', t('contact'), SITE.address, null]].map(([icon, h, v, href]) => (
      <div key={h} className="type-tile"><div className="ic"><Icon n={icon} s={26} /></div><h3>{h}</h3>
        <p>{href ? <a href={href} style={{ fontWeight: 700, color: 'var(--green)' }}>{v}</a> : v}</p></div>
    ))}</div>;
};

export function About() {
  const { lang, t } = useLang();
  useSeo(pageSeo('/about', lang));
  return <main><PageHero badge="WanderLantern" title={t('about')} sub={t('heroSub')} />
    <section className="block"><div className="wrap">
      <div className="prose">
        {lang === 'bn' ? <>
          <p>WanderLantern বাংলাদেশের ভ্রমণকারীদের জন্য তৈরি — ২৫টি বিখ্যাত স্পটে ৭৫টি প্যাকেজ, বাজেট থেকে লাক্সারি। আমাদের প্রতিশ্রুতি একটাই: <b>সেরা দামে সহজে ট্যুর বুক করুন।</b></p>
          <h2>আমরা কীভাবে কাজ করি</h2>
          <p>প্রতিটি প্যাকেজে নির্দিষ্ট তারিখ, আসন সংখ্যা, ভ্রমণসূচি আর পরিষ্কার দাম দেওয়া থাকে। বুকিংয়ে মাত্র ২০% অগ্রিম, বাকি ৮০% ট্যুরের দিনে নগদ — কোনো লুকানো চার্জ নেই।</p>
          <h2>আমাদের ট্যুর</h2>
          <p>গ্রুপ, প্রাইভেট, ফ্যামিলি, হানিমুন ও কর্পোরেট — সব ধরনের ট্যুর। কর্পোরেট কাস্টম ট্যুরের জন্য আলাদা অনুরোধ ফর্ম আছে।</p>
        </> : <>
          <p>WanderLantern is built for Bangladesh travellers — 75 packages across 25 famous spots, from budget to luxury. Our promise is simple: <b>book tours easily at best price.</b></p>
          <h2>How we work</h2>
          <p>Every package shows fixed departure dates, live seat counts, a day-by-day itinerary and a clear price. You pay only 20% advance to book; the remaining 80% is cash on tour day. No hidden charges.</p>
          <h2>Our tours</h2>
          <p>Group, private, family, honeymoon and corporate tours for every plan and budget. Corporate teams can request a fully custom tour.</p>
        </>}
      </div>
      <div className="grid c3" style={{ marginTop: 36 }}>{REVIEWS.slice(3).map(r => (
        <article key={r.name} className="review"><Stars r={r.rating} /><p>“{r.text}”</p>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><div className="avatar">{r.name[0]}</div>
            <div><b>{r.name}</b><div className="meta">{r.place} · {r.tour}</div></div></div></article>))}
      </div>
    </div></section></main>;
}
export function Contact() {
  const { lang, t } = useLang();
  useSeo(pageSeo('/contact', lang));
  return <main><PageHero title={t('contact')} sub={`${SITE.phone} · ${SITE.email} · ${SITE.address}`} />
    <section className="block"><div className="wrap"><ContactCards /><ContactForm /></div></section></main>;
}
export function Corporate() {
  const { lang, t } = useLang(); const { user } = useAuth();
  useSeo(pageSeo('/corporate', lang));
  const [f, setF] = useState({ company: '', name: user?.name || '', phone: user?.phone || '', email: user?.email || '', people: 20, destination: '', date: '', days: 2, budget: '', message: '' });
  const [done, setDone] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [hp, setHp] = useState(''); const [captchaToken, setCaptchaToken] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const d = await api('/api/corporate-requests', { method: 'POST', body: { ...f, people: +f.people, days: +f.days, lang, website_url: hp, captchaToken } });
      setDone(d);
    } catch (err) {
      setError(err.message === 'Failed to fetch'
        ? (lang === 'bn' ? 'সার্ভারে সংযোগ হচ্ছে না — অনুরোধ জমা হয়নি।' : 'Could not reach the server — request was NOT submitted.')
        : err.message);
    } finally { setBusy(false); }
  };
  return <main><PageHero badge={t('corporateT')} title={lang === 'bn' ? 'কর্পোরেট কাস্টম ট্যুর' : 'Corporate Custom Tours'}
    sub={lang === 'bn' ? 'অফিস ট্যুর, টিম আউটিং ও রিট্রিট — আপনার টিমের জন্য কাস্টম প্ল্যান ও কোটেশন।' : 'Office tours, team outings and retreats — custom plan and quotation for your team.'} />
    <section className="block"><div className="wrap"><ContactCards />
      {done
        ? <div className="success reveal" style={{ maxWidth: 760, margin: '0 auto' }}>
            <h2 style={{ marginTop: 0 }}>{t('corporateSuccess')}</h2><p>{t('corporateSuccessSub')}</p>
            <div className="kv"><span>{t('requestId')}</span><b>{done.request.id}</b></div>
            <div className="kv"><span>{t('company')}</span><b>{done.request.company}</b></div>
            <div className="kv"><span>{t('people')}</span><b>{done.request.people}</b></div>
            {done.email && <div className="kv"><span>{t('emailStatus')}</span><b>{done.email.status}</b></div>}
          </div>
        : <form className="panel" onSubmit={submit}>
            <div className="form-grid">
              <div className="field"><label>{t('company')}</label><input required value={f.company} onChange={set('company')} /></div>
              <div className="field"><label>{t('name')}</label><input required value={f.name} onChange={set('name')} /></div>
              <div className="field"><label>{t('phone')}</label><input required pattern="[0-9+ -]{10,15}" value={f.phone} onChange={set('phone')} placeholder="01XXXXXXXXX" /></div>
              <div className="field"><label>{t('email')}</label><input required type="email" value={f.email} onChange={set('email')} placeholder="you@company.com" /></div>
              <div className="field"><label>{t('groupSize')}</label><input required type="number" min="2" max="1000" value={f.people} onChange={set('people')} /></div>
              <div className="field"><label>{t('destination')}</label><input value={f.destination} onChange={set('destination')} placeholder={t('destinationHint')} /></div>
              <div className="field"><label>{t('preferredDate')}</label><input type="date" value={f.date} onChange={set('date')} /></div>
              <div className="field"><label>{t('tripDays')}</label><input type="number" min="1" max="7" value={f.days} onChange={set('days')} /></div>
              <div className="field full"><label>{t('budgetPerPerson')}</label><input value={f.budget} onChange={set('budget')} placeholder="e.g. ৳8,000" /></div>
              <div className="field full"><label>{t('message')}</label>
                <textarea required rows="5" minLength="10" value={f.message} onChange={set('message')}
                  placeholder={lang === 'bn' ? 'কর্পোরেট ট্যুরের বিস্তারিত লিখুন…' : 'Tell us about your corporate tour…'} /></div>
            </div>
            <Honeypot value={hp} onChange={e => setHp(e.target.value)} />
            <CaptchaField onToken={setCaptchaToken} />
            {error && <div className="notice" style={{ marginTop: 16 }}>{error}</div>}
            <button className="btn" type="submit" disabled={busy} style={{ marginTop: 18 }}>{busy ? '…' : t('send')}</button>
          </form>}
    </div></section></main>;
}
export function Offers() {
  const { lang, t } = useLang();
  useSeo(pageSeo('/offers', lang));
  const [copied, setCopied] = useState('');
  const [offers, setOffers] = useState(OFFERS);
  useEffect(() => {
    fetch(`${SITE.apiUrl}/api/offers`).then((r) => r.json())
      .then((d) => { if (Array.isArray(d) && d.length) setOffers(d); }).catch(() => {});
  }, []);
  return <main><PageHero badge={t('offers')} title={t('deals')} sub={t('dealsSub')} />
    <section className="block"><div className="wrap">
      <div className="grid c3">{offers.map(o => (
        <article key={o.id} className="card"><div className="body">
          <span className="badge amber"><Icon n="tag" s={14} /> {o.code}</span>
          <h3>{lang === 'bn' ? o.titleBn : o.title}</h3>
          <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{o.desc}</p>
          <button className="btn small ghost" onClick={() => { navigator.clipboard?.writeText(o.code); setCopied(o.code); }}>
            {copied === o.code ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : (lang === 'bn' ? 'কোড কপি করুন' : 'Copy code')}</button>{' '}
          <Link className="btn small" to="/tours">{t('bookNow')}</Link>
        </div></article>))}
      </div>
      <div className="notice" style={{ marginTop: 26 }}>{lang === 'bn'
        ? 'অফার কোড বুকিং পেজে প্রয়োগ করুন — ছাড় সাথে সাথে মোট দামে দেখা যাবে। শর্ত: GROUP6-এ কমপক্ষে ৬ জন, EARLYBIRD-এ ৩০+ দিন আগে বুকিং।'
        : 'Apply offer codes on the booking page — the discount shows instantly in your total. Conditions: GROUP6 needs 6+ people, EARLYBIRD needs booking 30+ days ahead.'}</div>
    </div></section></main>;
}
export function Faq() {
  const { lang, t } = useLang(); const [open, setOpen] = useState(0);
  useSeo(pageSeo('/faq', lang, { jsonLd: [faqLd()] }));
  return <main><PageHero title={t('faq')} />
    <section className="block"><div className="wrap" style={{ maxWidth: 860 }}>
      {FAQS.map(([q, a], i) => <div key={q} className="faq-item">
        <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<span aria-hidden="true">{open === i ? '−' : '+'}</span></button>
        {open === i && <div className="ans">{a}</div>}</div>)}
      <p style={{ marginTop: 24 }}><Link className="btn" to="/contact">{t('contact')}</Link></p>
    </div></section></main>;
}
function Legal({ title, sections, path }) {
  const { lang } = useLang();
  useSeo(pageSeo(path, lang));
  return <main><PageHero title={title} sub="WanderLantern · Dhaka, Bangladesh" />
    <section className="block"><div className="wrap"><div className="prose">
      {sections.map(([h, p]) => <React.Fragment key={h}><h2>{h}</h2><p>{p}</p></React.Fragment>)}
      <p>Questions: <a href={SITE.phoneHref} style={{ color: 'var(--green)', fontWeight: 700 }}>{SITE.phone}</a> · <a href={`mailto:${SITE.email}`} style={{ color: 'var(--green)', fontWeight: 700 }}>{SITE.email}</a></p>
    </div></div></section></main>;
}
export const Terms = () => { const { t } = useLang(); return <Legal path="/terms" title={t('terms')} sections={[
  ['Booking', 'A booking is confirmed only after the 20% advance is received and our team confirms by phone/email. Seat availability is shown live but is not guaranteed until confirmation.'],
  ['Payment', '20% advance online (bKash, Nagad, Rocket, card, bank); remaining 80% in cash on tour day before departure. Prices are per person in BDT unless stated otherwise.'],
  ['Cancellation', 'Cancel before 5 days of the tour: 50% of advance refunded. Cancel inside 5 days: no refund and no date change.'],
  ['Tour changes', 'Weather, river conditions or safety issues may change itinerary order or timing. Equivalent alternatives will be offered where possible.'],
  ['Traveller responsibility', 'Carry valid ID, arrive at the meeting point on time, and follow guide instructions for safety, especially on boats and hill roads.'],
]} />; };
export const Privacy = () => { const { t } = useLang(); return <Legal path="/privacy" title={t('privacy')} sections={[
  ['What we collect', 'Name, phone, email and booking details you submit through booking, contact and corporate forms. Language and wishlist preferences are stored on your device.'],
  ['How we use it', 'To confirm bookings, contact you about your tour, send email confirmations/reminders and improve our service. We do not sell your data.'],
  ['Sharing', 'Only with hotels, transport and guides needed to run your tour, and payment providers when you pay.'],
  ['Your rights', 'You may request correction or deletion of your data anytime by emailing us.'],
]} />; };
export const Refund = () => { const { t } = useLang(); return <Legal path="/refund" title={t('refund')} sections={[
  ['Advance refund', 'Cancel before 5 days of the tour date: 50% of the 20% advance is refunded to the original payment method within 7 working days.'],
  ['Inside 5 days', 'Cancellations inside 5 days of the tour receive no refund and no date change, as hotels, transport and guides are already paid.'],
  ['Tour cancelled by us', 'If WanderLantern cancels a tour, you may choose a full advance refund or a free transfer to another date/package of equal value.'],
]} />; };

const FALLBACK_CONTENT = [
  { id: 'tip-best-time', kind: 'tip', title: 'Best Time to Visit Each Spot', titleBn: 'কোন স্পটে কখন যাবেন', cat: 'Tips', mins: 3, excerpt: 'Sea in winter, haor in monsoon, hills almost all year.', body: ['Sea beaches and islands are best November to February. Haor trips peak in monsoon, July to October. Hills work most of the year; October to February gives sea-of-clouds mornings.'] },
  { id: 'packing-beach', kind: 'packing', title: 'Beach Trip Packing List', titleBn: 'সৈকত ভ্রমণের প্যাকিং লিস্ট', cat: 'Packing', mins: 2, excerpt: 'Sunscreen, sandals, dry bag and the rest.', body: ['Light clothes, swimwear, hat, strong sunscreen, sandals, a dry bag, regular medicine, NID copy and small cash.'] },
];
export function useContent(path, fallback) {
  const [items, setItems] = useState(fallback);
  useEffect(() => {
    fetch(`${SITE.apiUrl}${path}`).then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setItems(d); }).catch(() => {});
  }, [path]);
  return items;
}
const ContentCard = ({ b, lang, t }) => (
  <article className="card"><div className="body">
    <span className="badge sky">{b.cat}</span> <span className="meta">{b.mins} min</span>
    <h3><Link to={`/blog/${b.id}`}>{lang === 'bn' ? b.titleBn : b.title}</Link></h3>
    <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{b.excerpt}</p>
    <Link to={`/blog/${b.id}`} style={{ color: 'var(--green)', fontWeight: 700 }}>{t('readMore')} →</Link>
  </div></article>
);

export function BlogIndex() {
  const { lang, t } = useLang();
  useSeo(pageSeo('/blog', lang));
  const posts = useContent('/api/blog', BLOG);
  return <main><PageHero badge={t('blog')} title={t('fromBlog')} sub={lang === 'bn' ? 'গাইড, টিপস আর প্যাকিং লিস্ট — সব এক জায়গায়।' : 'Guides, travel tips and packing lists — all in one place.'} />
    <section className="block"><div className="wrap">
      <div className="row-actions" style={{ marginBottom: 24 }}>
        <Link className="btn small" to="/blog">{t('blog')}</Link>
        <Link className="btn small ghost" to="/tips">{t('travelTips')} &amp; {t('packingList')}</Link>
      </div>
      <div className="grid c3">
      {posts.map(b => <article key={b.id} className="card"><div className="body">
        <span className="badge sky">{b.cat}</span> <span className="meta">{b.mins} min</span>
        <h3><Link to={`/blog/${b.id}`}>{lang === 'bn' ? b.titleBn : b.title}</Link></h3>
        <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{b.excerpt}</p>
        <Link to={`/blog/${b.id}`} style={{ color: 'var(--green)', fontWeight: 700 }}>{t('readMore')} →</Link>
      </div></article>)}
    </div></div></section></main>;
}
export function Tips() {
  const { lang, t } = useLang();
  useSeo(pageSeo('/tips', lang));
  const items = useContent('/api/content', FALLBACK_CONTENT);
  const tips = items.filter((x) => x.kind === 'tip');
  const packing = items.filter((x) => x.kind === 'packing');
  return <main><PageHero badge={t('travelTips')} title={`${t('travelTips')} & ${t('packingList')}`} />
    <section className="block"><div className="wrap">
      <div className="sec-head"><div><h2>{t('travelTips')}</h2></div><Link className="btn ghost" to="/blog">{t('blog')}</Link></div>
      <div className="grid c3">{tips.map((b) => <ContentCard key={b.id} b={b} lang={lang} t={t} />)}</div>
      <div className="sec-head" style={{ marginTop: 56 }}><div><h2>{t('packingList')}</h2></div></div>
      <div className="grid c3">{packing.map((b) => <ContentCard key={b.id} b={b} lang={lang} t={t} />)}</div>
    </div></section></main>;
}

export function BlogPost() {
  const { id } = useParams(); const { lang, t } = useLang();
  const [post, setPost] = useState(() => BLOG.find(b => b.id === id) || FALLBACK_CONTENT.find(b => b.id === id) || null);
  const [missing, setMissing] = useState(false);
  const all = useContent('/api/blog?kind=all', BLOG);
  useEffect(() => {
    fetch(`${SITE.apiUrl}/api/blog/${id}`).then(async (r) => {
      if (!r.ok) { setMissing(true); return; }
      setPost(await r.json());
    }).catch(() => {});
  }, [id]);
  useSeo(post ? { title: blogTitle(post), description: post.excerpt, path: `/blog/${post.id}`, type: 'article', lang,
    jsonLd: [blogLd(BASE, post), breadcrumbLd(BASE, [['Home', '/'], ['Blog', '/blog'], [post.title, `/blog/${post.id}`]])] }
    : { title: 'Blog | WanderLantern', description: routeMeta('/blog').desc, path: '/blog', lang, noindex: missing });
  if (!post) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}><h1>{missing ? '404' : '…'}</h1><Link className="btn" to="/blog">{t('blog')}</Link></main>;
  const others = all.filter(b => b.id !== id && b.kind === post.kind).slice(0, 3);
  return <main><PageHero badge={`${post.cat} · ${post.mins} min`} title={lang === 'bn' ? post.titleBn : post.title} sub={post.excerpt} />
    <section className="block"><div className="wrap">
      <div className="prose">{post.body.map((p, i) => <p key={i}>{p}</p>)}
        <p style={{ marginTop: 30 }}><Link className="btn" to="/tours">{t('bookNow')}</Link></p></div>
      <div className="sec-head" style={{ marginTop: 56 }}><div><h2>{t('fromBlog')}</h2></div></div>
      <div className="grid c3">{others.map(b => <article key={b.id} className="card"><div className="body">
        <span className="badge sky">{b.cat}</span><h3><Link to={`/blog/${b.id}`}>{lang === 'bn' ? b.titleBn : b.title}</Link></h3>
        <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{b.excerpt}</p></div></article>)}</div>
    </div></section></main>;
}
