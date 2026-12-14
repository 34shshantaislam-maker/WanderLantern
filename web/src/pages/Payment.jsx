import React, { useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { api } from '../auth.jsx';
import { SITE, fmtBDT } from '../config.js';

// Manual-verification payment panel. Honest sandbox state: the customer sends
// the 20% advance (bKash/Nagad/Rocket/bank) or waits for a card link, submits
// the transaction ID, and the booking confirms only after team verification.
export function PaymentPanel({ booking, onUpdate }) {
  const { t, lang } = useLang();
  const [methods, setMethods] = useState(null);
  const [method, setMethod] = useState('bkash');
  const [txn, setTxn] = useState(''); const [payer, setPayer] = useState(booking.phone || '');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState(booking);
  useEffect(() => { setLocal(booking); }, [booking.id, booking.paymentStatus]);
  useEffect(() => { api('/api/payments/methods', { auth: false }).then(setMethods).catch(() => setMethods(null)); }, []);
  const selected = methods?.methods.find((m) => m.id === method);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const d = await api(`/api/bookings/${booking.id}/payments`, {
        method: 'POST', body: { method, transactionId: txn, payerNumber: payer, phone: booking.phone },
      });
      setLocal(d.booking); onUpdate?.(d.booking);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  if (local.paymentStatus === 'verified') {
    return <div className="success" style={{ marginTop: 16 }}><b>{t('paymentVerified')}</b>
      <div className="kv"><span>{t('advance')}</span><b>{fmtBDT(local.advance)}</b></div>
      <div className="kv"><span>{t('cashOnDay')}</span><b>{fmtBDT(local.cashOnDay)}</b></div></div>;
  }
  return <form className="panel" onSubmit={submit} style={{ marginTop: 20, textAlign: 'left' }}>
    <h3>{t('payAdvance')} — {fmtBDT(local.advance)}</h3>
    <span className="badge amber">{t('manualMode')}</span>
    <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{t('manualModeSub')}</p>
    {local.paymentStatus === 'pending_verification' && <div className="notice" style={{ marginBottom: 16 }}>{t('paymentPendingVerify')}</div>}
    {local.paymentStatus === 'failed' && <div className="notice" style={{ marginBottom: 16 }}>{t('paymentFailed')}</div>}
    <div className="field"><label>{t('paymentMethod')}</label>
      <div className="method-row">
        {(methods?.methods || [{ id: 'bkash', label: 'bKash' }, { id: 'nagad', label: 'Nagad' }, { id: 'rocket', label: 'Rocket' }, { id: 'card', label: 'Card' }, { id: 'bank', label: 'Bank' }]).map((m) => (
          <button type="button" key={m.id} className={`method-btn ${method === m.id ? 'on' : ''}`} onClick={() => setMethod(m.id)}>{m.label}</button>
        ))}
      </div>
    </div>
    <div className="kv"><span>{t('amountToPay')}</span><b>{fmtBDT(local.advance)}</b></div>
    {selected?.sendTo
      ? <div className="kv"><span>{t('sendTo')} ({selected.label})</span><b>{selected.sendTo}</b></div>
      : method === 'card'
        ? <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{t('cardNote')}</p>
        : method === 'bank'
          ? <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{t('bankNote')} {SITE.phone}</p>
          : <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>
              {lang === 'bn' ? 'পেমেন্ট নম্বর পেতে কল করুন' : 'Call us for the payment number'}: <a href={SITE.phoneHref} style={{ color: 'var(--green)', fontWeight: 700 }}>{SITE.phone}</a></p>}
    <div className="form-grid" style={{ marginTop: 14 }}>
      <div className="field"><label>{t('txnId')}{method === 'card' ? ` (${t('optional')})` : ''}</label>
        <input value={txn} onChange={(e) => setTxn(e.target.value)} required={method !== 'card'} minLength={method === 'card' ? 0 : 6} placeholder="e.g. 9HX7K2LMNP" /></div>
      <div className="field"><label>{t('payerNumber')}</label>
        <input value={payer} onChange={(e) => setPayer(e.target.value)} placeholder="01XXXXXXXXX" /></div>
    </div>
    {error && <div className="notice" style={{ marginTop: 14 }}>{error}</div>}
    <button className="btn" type="submit" disabled={busy} style={{ marginTop: 18, width: '100%', justifyContent: 'center' }}>
      {busy ? '…' : t('submitPayment')}</button>
  </form>;
}
