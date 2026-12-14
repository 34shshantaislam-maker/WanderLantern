import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useAuth } from '../auth.jsx';
import { useLang } from '../i18n.jsx';
import { fmtBDT, SITE } from '../config.js';
import { getToken } from '../auth.jsx';

export const STAFF = ['admin', 'manager', 'guide', 'support'];
export const hasAdminToken = () => Boolean(sessionStorage.getItem('wl-admin-token'));

function useAdminData(path, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    api(path).then((d) => { if (live) { setData(d); setError(''); } })
      .catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick, ...deps]);
  return [data, error, () => setTick((x) => x + 1), setData];
}

const Stat = ({ label, value, sub }) => (
  <div className="stat-card"><span>{label}</span><b>{value}</b>{sub && <small>{sub}</small>}</div>
);
export const StatusBadge = ({ s }) => (
  <span className={`badge ${['confirmed', 'completed', 'verified', 'active', 'published', 'open'].includes(s) ? '' : ['cancelled', 'failed', 'inactive'].includes(s) ? 'red' : 'amber'}`}>{s}</span>
);

function Overview({ go }) {
  const [d, error] = useAdminData('/api/admin/overview');
  if (error) return <div className="notice">{error}</div>;
  if (!d) return <p>Loading…</p>;
  return <>
    <div className="stat-grid">
      <Stat label="Bookings" value={d.bookings} sub={Object.entries(d.bookingsByStatus).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'none yet'} />
      <Stat label="Advance verified" value={fmtBDT(d.advanceVerified)} sub={`${d.pendingPayments} pending (${fmtBDT(d.advancePending)})`} />
      <Stat label="Cash expected on tour day" value={fmtBDT(d.cashExpected)} sub="confirmed + completed bookings" />
      <Stat label="Total booked value" value={fmtBDT(d.totalBookedValue)} sub={`refunds pending ${fmtBDT(d.refundsPending)}`} />
      <Stat label="Users" value={d.users} sub={`${d.waitlistWaiting} on waitlist · ${d.corporateOpen} corporate open`} />
      <Stat label="Tours live" value={`${d.toursActive}/${d.tours}`} sub={`${d.spotsActive}/${d.spots} spots live`} />
    </div>
    <div className="panel">
      <div className="sec-head" style={{ marginBottom: 10 }}><h3>Recent bookings</h3>
        <button className="btn small ghost" onClick={() => go('bookings')}>All bookings</button></div>
      {d.recentBookings.length === 0 ? <p style={{ color: 'var(--muted)' }}>No bookings yet.</p> :
        <div className="table-wrap"><table className="tbl"><thead><tr><th>ID</th><th>Tour</th><th>Date</th><th>People</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{d.recentBookings.map((b) => <tr key={b.id}><td>{b.id}</td><td>{b.tourName}</td><td>{b.date}</td><td>{b.people}</td><td>{fmtBDT(b.total)}</td><td><StatusBadge s={b.status} /></td></tr>)}</tbody></table></div>}
    </div>
  </>;
}

function ToursManage() {
  const [tours, error, reload] = useAdminData('/api/admin/tours');
  const [guides] = useAdminData('/api/admin/guides');
  const [spots, , reloadSpots] = useAdminData('/api/admin/spots');
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState({});
  const [msg, setMsg] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!tours) return <p>Loading…</p>;
  const list = tours.filter((p) => (p.name + p.spotName).toLowerCase().includes(q.toLowerCase()));
  const save = async (p) => {
    const d = draft[p.id] || {};
    try {
      await api(`/api/admin/tours/${p.id}`, { method: 'PATCH', body: {
        price: d.price !== undefined ? +d.price : undefined,
        discount: d.discount !== undefined ? +d.discount : undefined,
        seats: d.seats !== undefined && d.seats !== '' ? +d.seats : undefined,
        guideId: d.guideId !== undefined ? d.guideId : undefined,
        active: d.active !== undefined ? d.active : undefined,
      } });
      setMsg(`Saved ${p.name} — public site updated.`); reload();
    } catch (e) { setMsg(e.message); }
  };
  const toggleSpot = async (sp) => {
    try { await api(`/api/admin/spots/${sp.id}`, { method: 'PATCH', body: { active: !sp.active } }); reloadSpots(); reload(); }
    catch (e) { setMsg(e.message); }
  };
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="field" style={{ maxWidth: 380, marginBottom: 14 }}><label>Search tours</label>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Sajek, Cox's Bazar…" /></div>
    <div className="panel"><h3>Tours ({list.length}) — price, discount, seats per departure, live switch</h3>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Tour</th><th>Price ৳</th><th>Disc %</th><th>Seats left (next dates)</th><th>Set seats</th><th>Guide</th><th>Live</th><th></th></tr></thead>
        <tbody>{list.map((p) => { const d = draft[p.id] || {}; const set = (k, v) => setDraft({ ...draft, [p.id]: { ...d, [k]: v } }); return (
          <tr key={p.id} className={p.active ? '' : 'row-off'}>
            <td><b>{p.name}</b><br /><small>{p.spotName} · {p.tier} · {p.days}d{!p.spotActive && ' · spot hidden'}</small></td>
            <td><input className="tbl-input" type="number" value={d.price ?? p.price} onChange={(e) => set('price', e.target.value)} /></td>
            <td><input className="tbl-input sm" type="number" value={d.discount ?? p.discount} onChange={(e) => set('discount', e.target.value)} /></td>
            <td>{p.departures.slice(0, 3).map((x) => `${x.date.slice(5)}: ${x.seatsLeft}`).join(' · ')}</td>
            <td><input className="tbl-input sm" type="number" placeholder="all" value={d.seats ?? ''} onChange={(e) => set('seats', e.target.value)} /></td>
            <td><select className="tbl-input" value={d.guideId ?? p.guideId ?? ''} onChange={(e) => set('guideId', e.target.value)} aria-label="Guide">
              <option value="">No guide</option>{(guides || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></td>
            <td><input type="checkbox" checked={d.active ?? p.active} onChange={(e) => set('active', e.target.checked)} aria-label="Live" /></td>
            <td><button className="btn small" onClick={() => save(p)}>Save</button></td>
          </tr>); })}</tbody></table></div></div>
    <div className="panel"><h3>Spots ({spots?.length || 0})</h3>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Spot</th><th>Region</th><th>Packages</th><th>Rating</th><th>Live</th></tr></thead>
        <tbody>{(spots || []).map((sp) => <tr key={sp.id} className={sp.active ? '' : 'row-off'}>
          <td><b>{sp.name}</b></td><td>{sp.region}</td><td>{sp.packages}</td><td>★ {sp.rating}</td>
          <td><button className="btn small ghost" onClick={() => toggleSpot(sp)}>{sp.active ? 'Hide spot' : 'Show spot'}</button></td></tr>)}</tbody></table></div></div>
  </>;
}

export function BookingsManage({ readOnly = false, guideOnly = false }) {
  const path = guideOnly ? '/api/admin/my-tours' : '/api/admin/bookings';
  const [rows, error, reload] = useAdminData(path);
  const [guides] = useAdminData(guideOnly || readOnly ? '/api/admin/me' : '/api/admin/guides');
  const [msg, setMsg] = useState('');
  const [status, setStatus] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>Loading…</p>;
  const list = Array.isArray(rows) ? rows : rows.bookings || [];
  const shown = status ? list.filter((b) => b.status === status) : list;
  const setBookingStatus = async (b, s) => {
    if (s === 'cancelled' && !window.confirm(`Cancel booking ${b.id}? Refund policy applies.`)) { reload(); return; }
    try { await api(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: { status: s } }); setMsg(`Booking ${b.id} is now ${s}.`); reload(); }
    catch (e) { setMsg(e.message); reload(); }
  };
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="field" style={{ maxWidth: 260, marginBottom: 14 }}><label>Filter by status</label>
      <select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option>{['requested', 'confirmed', 'completed', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
      </select></div>
    <div className="panel"><h3>{guideOnly ? 'My assigned bookings' : 'Bookings'} ({shown.length}){readOnly && ' — read only'}</h3>
      {shown.length === 0 ? <p style={{ color: 'var(--muted)' }}>No bookings{guideOnly ? ' assigned to you yet' : ''}.</p> :
      <div className="table-wrap"><table className="tbl"><thead><tr><th>ID</th><th>Customer</th><th>Tour / date</th><th>People</th><th>Total / advance</th><th>Payment</th><th>Guide</th><th>Status</th></tr></thead>
        <tbody>{shown.map((b) => <tr key={b.id}>
          <td>{b.id}<br /><small>{new Date(b.createdAt).toLocaleDateString()}</small></td>
          <td><b>{b.name}</b><br /><small>{b.phone}{b.email ? ` · ${b.email}` : ''}</small></td>
          <td>{b.tourName}<br /><small>{b.date}</small></td><td>{b.people}</td>
          <td>{fmtBDT(b.total)}<br /><small>adv {fmtBDT(b.advance)} · cash {fmtBDT(b.cashOnDay)}{b.couponCode ? ` · ${b.couponCode}` : ''}</small></td>
          <td><StatusBadge s={b.paymentStatus} /></td>
          <td>{readOnly || guideOnly ? (b.guideName || '—') :
            <select className="tbl-input" value={b.guideId || ''} aria-label="Assign guide"
              onChange={async (e) => { try { await api(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: { guideId: e.target.value } }); setMsg(`Guide updated for ${b.id}.`); reload(); } catch (err) { setMsg(err.message); } }}>
              <option value="">No guide</option>{(Array.isArray(guides) ? guides : []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>}</td>
          <td>{readOnly || guideOnly ? <StatusBadge s={b.status} /> :
            <select className="tbl-input" value={b.status} onChange={(e) => setBookingStatus(b, e.target.value)} aria-label="Booking status">
              {['requested', 'confirmed', 'completed', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
            </select>}</td>
        </tr>)}</tbody></table></div>}</div>
  </>;
}

function PaymentsManage() {
  const [rows, error, reload] = useAdminData('/api/admin/payments');
  const [msg, setMsg] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>Loading…</p>;
  const act = async (p, status) => {
    try { await api(`/api/admin/payments/${p.id}`, { method: 'PATCH', body: { status } });
      setMsg(status === 'verified' ? `Payment ${p.id} verified — booking confirmed.` : `Payment ${p.id} rejected.`); reload(); }
    catch (e) { setMsg(e.message); }
  };
  const sorted = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="panel"><h3>Advance payments ({sorted.length}) — manual verification</h3>
      {sorted.length === 0 ? <p style={{ color: 'var(--muted)' }}>No payments submitted yet.</p> :
      <div className="table-wrap"><table className="tbl"><thead><tr><th>ID</th><th>Booking</th><th>Method</th><th>Amount</th><th>Transaction ID</th><th>Payer</th><th>Status</th><th></th></tr></thead>
        <tbody>{sorted.map((p) => <tr key={p.id}><td>{p.id}</td><td>{p.bookingId}</td><td>{p.method}</td>
          <td>{fmtBDT(p.amount)}</td><td>{p.transactionId || '—'}</td><td>{p.payerNumber || '—'}</td>
          <td><StatusBadge s={p.status} /></td>
          <td>{p.status === 'pending_verification' && <span className="row-actions">
            <button className="btn small" onClick={() => act(p, 'verified')}>Verify</button>
            <button className="btn small ghost" onClick={() => act(p, 'failed')}>Reject</button></span>}</td></tr>)}</tbody></table></div>}</div>
  </>;
}

function UsersManage() {
  const [rows, error] = useAdminData('/api/admin/users');
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>Loading…</p>;
  return <div className="panel"><h3>Users ({rows.length})</h3>
    {rows.length === 0 ? <p style={{ color: 'var(--muted)' }}>No registered users yet.</p> :
    <div className="table-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Bookings</th><th>Joined</th></tr></thead>
      <tbody>{rows.map((u) => <tr key={u.id}><td><b>{u.name}</b></td><td>{u.email}</td><td>{u.phone || '—'}</td>
        <td><span className="badge sky">{u.role}</span></td><td>{u.bookings}</td>
        <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td></tr>)}</tbody></table></div>}</div>;
}

function StaffManage({ canAssign }) {
  const [rows, error, reload] = useAdminData('/api/admin/staff');
  const [form, setForm] = useState({ email: '', name: '', role: 'support' });
  const [msg, setMsg] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>Loading…</p>;
  const assign = async (e) => {
    e.preventDefault();
    try { const d = await api('/api/admin/staff', { method: 'POST', body: form });
      setMsg(d.note || `${d.user.email} is now ${d.user.role}.`); setForm({ email: '', name: '', role: 'support' }); reload(); }
    catch (err) { setMsg(err.message); }
  };
  const change = async (u, role) => {
    try { await api(`/api/admin/staff/${u.id}`, { method: 'PATCH', body: { role } }); setMsg(`${u.email} is now ${role}.`); reload(); }
    catch (err) { setMsg(err.message); reload(); }
  };
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="panel"><h3>Staff ({rows.length})</h3>
      <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>Admin: everything. Manager: tours, bookings, payments, offers, content, analytics. Guide: only assigned tours/bookings. Support: live chat + bookings read-only.</p>
      {rows.length === 0 ? <p style={{ color: 'var(--muted)' }}>No staff accounts yet — assign the first one below.</p> :
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Assigned bookings</th><th>Status</th></tr></thead>
        <tbody>{rows.map((u) => <tr key={u.id}><td><b>{u.name}</b></td><td>{u.email}</td>
          <td>{canAssign ? <select className="tbl-input" value={u.role} onChange={(e) => change(u, e.target.value)} aria-label="Role">
            {['admin', 'manager', 'guide', 'support', 'customer'].map((r) => <option key={r}>{r}</option>)}</select>
            : <span className="badge sky">{u.role}</span>}</td>
          <td>{u.assignedBookings}</td><td>{u.invited ? <span className="badge amber">invited — not signed up yet</span> : <span className="badge">active</span>}</td></tr>)}</tbody></table></div>}
    </div>
    {canAssign && <form className="panel" onSubmit={assign}><h3>Assign role by email</h3>
      <div className="form-grid">
        <div className="field"><label>Email</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="staff@example.com" /></div>
        <div className="field"><label>Name (for new invite)</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="field"><label>Role</label><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {['admin', 'manager', 'guide', 'support'].map((r) => <option key={r}>{r}</option>)}</select></div>
      </div>
      <button className="btn" type="submit" style={{ marginTop: 16 }}>Assign role</button>
      <p style={{ color: 'var(--muted)' }}>If they have no account yet, they get this role when they sign up with this email.</p>
    </form>}
  </>;
}

function MyTours() {
  const [data, error] = useAdminData('/api/admin/my-tours');
  if (error) return <div className="notice">{error}</div>;
  if (!data) return <p>Loading…</p>;
  return <>
    <div className="panel"><h3>My assigned tours ({data.tours.length})</h3>
      {data.tours.length === 0 ? <p style={{ color: 'var(--muted)' }}>No tours assigned to you yet. An admin or manager assigns guides from Tours &amp; spots.</p> :
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Tour</th><th>Spot</th><th>Next departures</th></tr></thead>
        <tbody>{data.tours.map((p) => <tr key={p.id}><td><b>{p.name}</b></td><td>{p.spotName}</td>
          <td>{p.departures.slice(0, 3).map((d) => `${d.date} (${d.seatsLeft} seats left)`).join(' · ')}</td></tr>)}</tbody></table></div>}
    </div>
    <BookingsManage guideOnly />
  </>;
}


const EMPTY_COUPON = { code: '', percent: 10, kind: 'coupon', label: '', active: true,
  expiresAt: '', usageLimit: 0, minPeople: 0, minDaysBefore: 0, maxDiscount: 0 };
function OffersManage() {
  const [rows, error, reload] = useAdminData('/api/admin/coupons');
  const [form, setForm] = useState(EMPTY_COUPON);
  const [editing, setEditing] = useState('');
  const [msg, setMsg] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>Loading…</p>;
  const num = (v) => (v === '' ? 0 : +v);
  const submit = async (e) => {
    e.preventDefault();
    const body = { ...form, percent: +form.percent, usageLimit: num(form.usageLimit),
      minPeople: num(form.minPeople), minDaysBefore: num(form.minDaysBefore), maxDiscount: num(form.maxDiscount) };
    try {
      if (editing) await api(`/api/admin/coupons/${editing}`, { method: 'PATCH', body });
      else await api('/api/admin/coupons', { method: 'POST', body });
      setMsg(editing ? `Offer ${body.code} updated.` : `Offer ${body.code} created — live on the offers page and booking.`);
      setForm(EMPTY_COUPON); setEditing(''); reload();
    } catch (err) { setMsg(err.message); }
  };
  const field = (label, key, type = 'text', hint = '') => (
    <div className="field"><label>{label}{hint && ` (${hint})`}</label>
      <input type={type} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></div>);
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="panel"><h3>Offers &amp; coupons ({rows.length})</h3>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Code</th><th>Type</th><th>Off</th><th>Rules</th><th>Used</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((c) => <tr key={c.id} className={c.active ? '' : 'row-off'}>
          <td><b>{c.code}</b><br /><small>{c.label}</small></td><td>{c.kind}</td><td>{c.percent}%</td>
          <td><small>{[c.minPeople ? `${c.minPeople}+ people` : '', c.minDaysBefore ? `${c.minDaysBefore}+ days ahead` : '',
            c.expiresAt ? `expires ${c.expiresAt}` : '', c.maxDiscount ? `max ৳${c.maxDiscount}` : ''].filter(Boolean).join(' · ') || 'no conditions'}</small></td>
          <td>{c.usedCount || 0}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
          <td><StatusBadge s={c.active ? 'active' : 'inactive'} /></td>
          <td><span className="row-actions">
            <button className="btn small ghost" onClick={() => { setEditing(c.id); setForm({ ...EMPTY_COUPON, ...c }); window.scrollTo(0, document.body.scrollHeight); }}>Edit</button>
            <button className="btn small ghost" onClick={async () => {
              if (!window.confirm(`Delete offer ${c.code}?`)) return;
              try { await api(`/api/admin/coupons/${c.id}`, { method: 'DELETE' }); setMsg(`Offer ${c.code} deleted.`); reload(); }
              catch (err) { setMsg(err.message); } }}>Delete</button></span></td></tr>)}</tbody></table></div></div>
    <form className="panel" onSubmit={submit}><h3>{editing ? 'Edit offer' : 'New offer'}</h3>
      <div className="form-grid">
        {field('Code', 'code')}{field('Percent off', 'percent', 'number')}
        <div className="field"><label>Type</label><select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          {['coupon', 'seasonal', 'early-bird', 'group', 'referral'].map((k) => <option key={k}>{k}</option>)}</select></div>
        {field('Label', 'label')}
        {field('Expiry date', 'expiresAt', 'date', 'blank = none')}
        {field('Usage limit', 'usageLimit', 'number', '0 = unlimited')}
        {field('Min people', 'minPeople', 'number', 'group offers')}
        {field('Min days before tour', 'minDaysBefore', 'number', 'early bird')}
        {field('Max discount ৳', 'maxDiscount', 'number', '0 = no cap')}
        <div className="field"><label>Active</label>
          <select value={form.active ? 'yes' : 'no'} onChange={(e) => setForm({ ...form, active: e.target.value === 'yes' })}>
            <option value="yes">Active</option><option value="no">Inactive</option></select></div>
      </div>
      <div className="row-actions" style={{ marginTop: 16 }}>
        <button className="btn" type="submit">{editing ? 'Save offer' : 'Create offer'}</button>
        {editing && <button className="btn ghost" type="button" onClick={() => { setEditing(''); setForm(EMPTY_COUPON); }}>Cancel edit</button>}
      </div></form>
  </>;
}


function ChatInbox() {
  const [data, error, reload] = useAdminData('/api/admin/chat/threads');
  const [selected, setSelected] = useState('');
  const [conv, setConv] = useState(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const loadConv = async (id) => {
    try { const d = await api(`/api/admin/chat/threads/${id}/messages`); setConv(d); } catch (e) { setMsg(e.message); }
  };
  useEffect(() => {
    const iv = setInterval(() => { reload(); if (selected) loadConv(selected); }, 4000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);
  if (error) return <div className="notice">{error}</div>;
  if (!data) return <p>Loading…</p>;
  const threads = data.threads || [];
  const openThread = (id) => { setSelected(id); loadConv(id); setTimeout(reload, 300); };
  const reply = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    try { await api(`/api/admin/chat/threads/${selected}/messages`, { method: 'POST', body: { text: text.trim() } });
      setText(''); loadConv(selected); reload(); } catch (err) { setMsg(err.message); }
  };
  const setStatus = async (status) => {
    try { await api(`/api/admin/chat/threads/${selected}`, { method: 'PATCH', body: { status } });
      loadConv(selected); reload(); } catch (err) { setMsg(err.message); }
  };
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="inbox">
      <div className="panel" style={{ marginBottom: 0 }}><h3>Support inbox ({threads.length}){data.unread > 0 && ` · ${data.unread} unread`}</h3>
        {threads.length === 0 ? <p style={{ color: 'var(--muted)' }}>No chat threads yet. Customer messages from the live chat widget appear here.</p> :
        <div className="thread-list">{threads.map((t) => (
          <button key={t.id} className={`thread-item ${selected === t.id ? 'on' : ''}`} onClick={() => openThread(t.id)}>
            <b><span>{t.name}</span>{t.unreadForSupport > 0 && <span className="chat-dot">{t.unreadForSupport}</span>}</b>
            <small>{t.email || t.phone || t.id} · {t.status}</small>
            <small>{t.lastMessage}</small>
          </button>))}</div>}
      </div>
      <div className="panel" style={{ marginBottom: 0 }}>
        {!conv ? <p style={{ color: 'var(--muted)' }}>Select a conversation to read and reply.</p> : <>
          <div className="sec-head" style={{ marginBottom: 8 }}>
            <div><h3 style={{ margin: 0 }}>{conv.thread.name}</h3>
              <small style={{ color: 'var(--muted)' }}>{conv.thread.email}{conv.thread.phone ? ` · ${conv.thread.phone}` : ''} · {conv.thread.id}</small></div>
            <span className="row-actions"><StatusBadge s={conv.thread.status} />
              <button className="btn small ghost" onClick={() => setStatus(conv.thread.status === 'open' ? 'closed' : 'open')}>
                {conv.thread.status === 'open' ? 'Close thread' : 'Reopen'}</button></span>
          </div>
          <div className="chat-msgs" style={{ borderRadius: 14, maxHeight: 380 }}>
            {conv.messages.map((m) => (
              <div key={m.id} className={`chat-msg ${m.sender === 'support' ? 'customer' : 'support'}`}>
                <p>{m.text}</p><small>{m.senderName} · {new Date(m.createdAt).toLocaleString()}</small>
              </div>))}
          </div>
          <form className="chat-send" style={{ borderTop: 0, padding: '12px 0 0' }} onSubmit={reply}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply to customer…" aria-label="Reply" />
            <button className="btn small" type="submit" disabled={!text.trim()}>Send reply</button>
          </form>
        </>}
      </div>
    </div>
  </>;
}


const EMPTY_POST = { title: '', titleBn: '', kind: 'blog', cat: 'Guide', mins: 5, excerpt: '', body: '', published: true };
function ContentManage() {
  const [rows, error, reload] = useAdminData('/api/admin/blog');
  const [form, setForm] = useState(EMPTY_POST);
  const [editing, setEditing] = useState('');
  const [msg, setMsg] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>Loading…</p>;
  const submit = async (e) => {
    e.preventDefault();
    const body = { ...form, mins: +form.mins };
    try {
      if (editing) await api(`/api/admin/blog/${editing}`, { method: 'PATCH', body });
      else await api('/api/admin/blog', { method: 'POST', body });
      setMsg(editing ? 'Post updated — public page refreshed.' : 'Post published.');
      setForm(EMPTY_POST); setEditing(''); reload();
    } catch (err) { setMsg(err.message); }
  };
  const field = (label, key, type = 'text') => (
    <div className="field"><label>{label}</label>
      <input type={type} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></div>);
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="panel"><h3>Blog, tips &amp; packing lists ({rows.length})</h3>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Title</th><th>Type</th><th>Category</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((b) => <tr key={b.id} className={b.published ? '' : 'row-off'}>
          <td><b>{b.title}</b><br /><small>/blog/{b.id}</small></td><td>{b.kind}</td><td>{b.cat}</td>
          <td><StatusBadge s={b.published ? 'published' : 'inactive'} /></td>
          <td><span className="row-actions">
            <button className="btn small ghost" onClick={() => { setEditing(b.id);
              setForm({ ...EMPTY_POST, ...b, body: (b.body || []).join('\n\n') });
              window.scrollTo(0, document.body.scrollHeight); }}>Edit</button>
            <button className="btn small ghost" onClick={async () => {
              if (!window.confirm(`Delete "${b.title}"?`)) return;
              try { await api(`/api/admin/blog/${b.id}`, { method: 'DELETE' }); setMsg('Post deleted.'); reload(); }
              catch (err) { setMsg(err.message); } }}>Delete</button></span></td></tr>)}</tbody></table></div></div>
    <form className="panel" onSubmit={submit}><h3>{editing ? 'Edit post' : 'New post'}</h3>
      <div className="form-grid">
        {field('Title (English)', 'title')}{field('Title (Bangla)', 'titleBn')}
        <div className="field"><label>Type</label><select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          <option value="blog">Blog post</option><option value="tip">Travel tip</option><option value="packing">Packing list</option></select></div>
        {field('Category', 'cat')}{field('Read minutes', 'mins', 'number')}
        <div className="field"><label>Published</label>
          <select value={form.published ? 'yes' : 'no'} onChange={(e) => setForm({ ...form, published: e.target.value === 'yes' })}>
            <option value="yes">Published</option><option value="no">Draft (hidden)</option></select></div>
        <div className="field full"><label>Excerpt</label>
          <input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} /></div>
        <div className="field full"><label>Body (blank line = new paragraph)</label>
          <textarea rows={8} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
      </div>
      <div className="row-actions" style={{ marginTop: 16 }}>
        <button className="btn" type="submit">{editing ? 'Save post' : 'Publish post'}</button>
        {editing && <button className="btn ghost" type="button" onClick={() => { setEditing(''); setForm(EMPTY_POST); }}>Cancel edit</button>}
      </div></form>
  </>;
}


function Bars({ rows, value, label, format = (v) => v }) {
  const max = Math.max(1, ...rows.map((r) => r[value]));
  return <div className="bars">{rows.map((r) => (
    <div className="bar-row" key={r[label]}>
      <span className="bar-label">{r[label]}</span>
      <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(2, (r[value] / max) * 100)}%` }} /></span>
      <b>{format(r[value])}</b>
    </div>))}</div>;
}
async function downloadCsv(path, filename) {
  const headers = {};
  if (getToken()) headers.authorization = `Bearer ${getToken()}`;
  const at = sessionStorage.getItem('wl-admin-token');
  if (at) headers['x-admin-token'] = at;
  const r = await fetch(`${SITE.apiUrl}${path}`, { headers });
  if (!r.ok) throw new Error(`Export failed (${r.status})`);
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function Analytics() {
  const [d, error] = useAdminData('/api/admin/analytics');
  const [msg, setMsg] = useState('');
  if (error) return <div className="notice">{error}</div>;
  if (!d) return <p>Loading…</p>;
  const monthLabel = (m) => new Date(`${m}-02T00:00:00`).toLocaleDateString([], { month: 'short', year: '2-digit' });
  const exportBtn = (label, path, file) => (
    <button className="btn small ghost" onClick={async () => {
      try { await downloadCsv(path, file); setMsg(`${file} downloaded.`); }
      catch (e) { setMsg(e.message); } }}>{label}</button>);
  return <>
    {msg && <div className="success" style={{ marginBottom: 14 }}>{msg}</div>}
    <div className="stat-grid">
      <Stat label="Bookings (active)" value={d.totals.bookings} sub={`${d.totals.people} travellers`} />
      <Stat label="Booked revenue" value={fmtBDT(d.totals.revenue)} sub="total package value" />
      <Stat label="Advance verified" value={fmtBDT(d.totals.advanceVerified)} sub={`${d.totals.users} registered users`} />
    </div>
    <div className="panel"><div className="sec-head" style={{ marginBottom: 12 }}>
      <h3 style={{ margin: 0 }}>Export reports (CSV)</h3>
      <span className="row-actions">
        {exportBtn('Bookings CSV', '/api/admin/export/bookings.csv', 'wanderlantern-bookings.csv')}
        {exportBtn('Users CSV', '/api/admin/export/users.csv', 'wanderlantern-users.csv')}
        {exportBtn('Revenue CSV', '/api/admin/export/revenue.csv', 'wanderlantern-revenue.csv')}
      </span></div>
      <p style={{ color: 'var(--muted)', margin: 0 }}>Google Analytics: {SITE.gaId
        ? `active (${SITE.gaId})`
        : 'not configured — set VITE_GA_ID in web/.env to enable tracking. No tracking script loads until then.'}</p>
    </div>
    <div className="grid c2">
      <div className="panel"><h3>Revenue by month</h3>
        <Bars rows={d.byMonth.map((m) => ({ ...m, label: monthLabel(m.month) }))} value="revenue" label="label" format={fmtBDT} /></div>
      <div className="panel"><h3>Bookings by month</h3>
        <Bars rows={d.byMonth.map((m) => ({ ...m, label: monthLabel(m.month) }))} value="bookings" label="label" /></div>
    </div>
    <div className="grid c2">
      <div className="panel"><h3>Revenue by spot</h3>
        {d.bySpot.length === 0 ? <p style={{ color: 'var(--muted)' }}>No bookings yet.</p> :
          <Bars rows={d.bySpot.slice(0, 10).map((x) => ({ ...x, label: x.spotName }))} value="revenue" label="label" format={fmtBDT} />}</div>
      <div className="panel"><h3>Top tours</h3>
        {d.topTours.length === 0 ? <p style={{ color: 'var(--muted)' }}>No bookings yet.</p> :
        <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}><thead><tr><th>Tour</th><th>Bookings</th><th>Revenue</th></tr></thead>
          <tbody>{d.topTours.map((x) => <tr key={x.tourId}><td>{x.tourName}</td><td>{x.bookings}</td><td>{fmtBDT(x.revenue)}</td></tr>)}</tbody></table></div>}</div>
    </div>
  </>;
}

function ActivityLog({ canBackup }) {
  const [rows, error, reload] = useAdminData('/api/admin/activity?limit=200');
  const [msg, setMsg] = useState('');
  const downloadBackup = async () => {
    setMsg('');
    try {
      const headers = {};
      const adminToken = sessionStorage.getItem('wl-admin-token');
      if (adminToken) headers['x-admin-token'] = adminToken;
      else if (getToken()) headers.authorization = `Bearer ${getToken()}`;
      const r = await fetch(`${SITE.apiUrl}/api/admin/backup`, { headers });
      if (!r.ok) throw new Error(`Backup failed (${r.status}) — admin role required.`);
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `wanderlantern-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(a.href);
      setMsg('Backup downloaded. Keep it somewhere safe — it contains customer data.');
      reload();
    } catch (e) { setMsg(e.message); }
  };
  if (error) return <div className="notice">{error}</div>;
  if (!rows) return <p>…</p>;
  return <div className="panel">
    <div className="row-actions" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
      <h3 style={{ margin: 0 }}>Activity log</h3>
      <span className="row-actions">
        <button className="btn small ghost" onClick={reload}>Refresh</button>
        {canBackup && <button className="btn small" onClick={downloadBackup}>Download JSON backup</button>}
      </span>
    </div>
    <p className="meta" style={{ marginBottom: 14 }}>Signups, logins, payment verification, cancellations and admin changes. Backup excludes password hashes.</p>
    {msg && <div className="notice" style={{ marginBottom: 14 }}>{msg}</div>}
    {rows.length === 0 ? <p className="meta">No activity recorded yet.</p> :
    <div className="table-wrap"><table className="tbl"><thead><tr><th>When</th><th>Action</th><th>Actor</th><th>Detail</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td>{new Date(r.createdAt).toLocaleString()}</td><td><span className="badge sky">{r.action}</span></td>
        <td>{r.actor}{r.role ? ` (${r.role})` : ''}</td><td>{r.detail || '—'}</td></tr>)}</tbody></table></div>}
  </div>;
}

export const TABS_BY_ROLE = {
  admin: ['overview', 'tours', 'bookings', 'payments', 'users', 'offers', 'chat', 'content', 'analytics', 'staff', 'activity'],
  manager: ['overview', 'tours', 'bookings', 'payments', 'users', 'offers', 'chat', 'content', 'analytics', 'staff', 'activity'],
  guide: ['my-tours'],
  support: ['chat', 'bookings'],
};
export const TAB_LABELS = {
  overview: 'Overview', tours: 'Tours & spots', bookings: 'Bookings', payments: 'Payments',
  users: 'Users', offers: 'Offers', chat: 'Live chat', content: 'Content', analytics: 'Analytics', staff: 'Staff', activity: 'Activity & backup', 'my-tours': 'My tours',
};

export default function Admin() {
  const { user, ready } = useAuth();
  const { t, lang } = useLang();
  const [tokenMode, setTokenMode] = useState(hasAdminToken());
  const [tokenInput, setTokenInput] = useState('');
  const [tab, setTab] = useState('');
  const [chatUnread, setChatUnread] = useState(0);
  const role = tokenMode ? 'admin' : (user && STAFF.includes(user.role) ? user.role : null);
  useEffect(() => {
    if (!role || role === 'guide') return undefined;
    const load = () => api('/api/admin/chat/threads').then((d) => setChatUnread(d.unread || 0)).catch(() => {});
    load();
    const iv = setInterval(load, 5000);
    return () => clearInterval(iv);
  }, [role, tab]);
  const tabs = role ? TABS_BY_ROLE[role] : [];
  const active = tabs.includes(tab) ? tab : tabs[0];

  if (!ready) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}>…</main>;
  if (!role) return <main className="wrap" style={{ padding: '70px 0', maxWidth: 560 }}>
    <div className="panel"><h2>{t('adminPanel')}</h2>
      <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>
        {lang === 'bn' ? 'স্টাফ অ্যাকাউন্ট দিয়ে লগ ইন করুন, অথবা সার্ভারের ADMIN_TOKEN দিন।'
          : 'Log in with a staff account (admin, manager, guide or support), or enter the server ADMIN_TOKEN.'}</p>
      {user && <div className="notice" style={{ marginBottom: 14 }}>You are logged in as {user.email} ({user.role}) — this account has no staff role. An admin can assign one from Staff.</div>}
      <div className="field"><label>ADMIN_TOKEN</label>
        <input type="password" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="••••••••" /></div>
      <div className="row-actions" style={{ marginTop: 16 }}>
        <button className="btn" disabled={!tokenInput.trim()} onClick={async () => {
          sessionStorage.setItem('wl-admin-token', tokenInput.trim());
          try { await api('/api/admin/me'); setTokenMode(true); }
          catch { sessionStorage.removeItem('wl-admin-token'); window.alert('That token was not accepted by the server.'); }
        }}>Open admin panel</button>
        <Link className="btn ghost" to="/login">{t('login')}</Link>
      </div></div></main>;

  return <main className="admin-wrap"><div className="wrap">
    <div className="admin-head">
      <div><span className="badge">{role}{tokenMode ? ' · token' : ''}</span>
        <h1>{t('adminPanel')}</h1>
        <p>{user && !tokenMode ? `${user.name} · ${user.email}` : 'Signed in with ADMIN_TOKEN'}</p></div>
      {tokenMode && <button className="btn small ghost" onClick={() => { sessionStorage.removeItem('wl-admin-token'); setTokenMode(false); }}>Exit token mode</button>}
    </div>
    <div className="admin-tabs" role="tablist">
      {tabs.map((x, i) => <button key={x} role="tab" aria-selected={active === x}
        className={active === x ? 'on' : ''} onClick={() => setTab(x)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          e.preventDefault();
          const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          setTab(next);
          e.currentTarget.parentElement?.querySelectorAll('[role="tab"]')[tabs.indexOf(next)]?.focus();
        }}>{TAB_LABELS[x]}{x === 'chat' && chatUnread > 0 && <span className="dot">{chatUnread}</span>}</button>)}
    </div>
    {active === 'overview' && <Overview go={setTab} />}
    {active === 'tours' && <ToursManage />}
    {active === 'bookings' && <BookingsManage readOnly={role === 'support'} />}
    {active === 'my-tours' && <MyTours />}
    {active === 'offers' && <OffersManage />}
    {active === 'chat' && <ChatInbox />}
    {active === 'content' && <ContentManage />}
    {active === 'analytics' && <Analytics />}
    {active === 'staff' && <StaffManage canAssign={role === 'admin'} />}
    {active === 'payments' && <PaymentsManage />}
    {active === 'users' && <UsersManage />}
    {active === 'activity' && <ActivityLog canBackup={role === 'admin'} />}
  </div></main>;
}
