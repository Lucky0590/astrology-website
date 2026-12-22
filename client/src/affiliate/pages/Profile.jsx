// F09 Profile, bank and payout details (AFF-01).
import React, { useState } from 'react';
import Layout, { useMe } from '../Layout.jsx';
import { affApi, setToken } from '../api.js';
import { Badge, Field, Icon, useToast } from '../ui.jsx';
import { date } from '../format.js';

const TYPES = { influencer: 'Creator or influencer', astrologer: 'Astrologer on the platform', user: 'User who refers friends', business: 'Business or community', other: 'Other' };

function PasswordCard({ hasPassword = true, onSet }) {
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (f.next !== f.confirm) { setErrs({ confirm: 'Passwords do not match' }); return; }
    setBusy(true); setErrs({});
    try { const r = await affApi('/auth/password', { method: 'PUT', body: { current: f.current, next: f.next } }); setToken(r.token); setF({ current: '', next: '', confirm: '' }); toast(hasPassword ? 'Password changed. Other devices are signed out.' : 'Password set. You can now also sign in on the affiliate page.'); onSet?.(); }
    catch (x) { setErrs(x.fields || { form: x.message }); }
    finally { setBusy(false); }
  };
  const on = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs({}); };
  return (
    <form className="card stack" onSubmit={submit} noValidate style={{ gap: 12 }}>
      <h3>{hasPassword ? 'Change password' : 'Set a password'}</h3>
      {!hasPassword ? <p className="faint" style={{ margin: 0 }}>You joined from your website account, so you open this dashboard from there. Set a password if you also want to sign in here directly.</p> : null}
      {errs.form ? <div className="banner err" role="alert">{errs.form}</div> : null}
      {hasPassword ? <Field id="pw-cur" label="Current password" error={errs.current}><input className="input" type="password" autoComplete="current-password" value={f.current} onChange={on('current')} /></Field> : null}
      <Field id="pw-new" label="New password" error={errs.next} hint="8+ characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" value={f.next} onChange={on('next')} /></Field>
      <Field id="pw-conf" label="Confirm new password" error={errs.confirm}><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={on('confirm')} /></Field>
      <button className="btn" disabled={busy || (hasPassword && !f.current) || !f.next}>{busy ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}</button>
    </form>
  );
}

function Body() {
  const { me, setMe } = useMe();
  const toast = useToast();
  const [p, setP] = useState({ name: me.name, phone: me.phone || '', channel: me.channel || '', audience: me.audience || '' });
  const [k, setK] = useState({ pan: me.pan || '', holder: me.bank?.holder || '', account: '', ifsc: me.bank?.ifsc || '', bankName: me.bank?.bankName || '' });
  const [errs, setErrs] = useState({});
  const [editBank, setEditBank] = useState(!me.bank?.account);
  const [busy, setBusy] = useState('');

  const save = async (which, body) => {
    setBusy(which); setErrs({});
    try { const a = await affApi('/profile', { method: 'PUT', body }); setMe(a); toast(which === 'bank' ? 'Payout details sent for verification' : 'Profile saved'); if (which === 'bank') { setEditBank(false); setK((x) => ({ ...x, account: '' })); } }
    catch (e) { setErrs(e.fields || { form: e.message }); }
    finally { setBusy(''); }
  };
  const onP = (key) => (e) => { setP({ ...p, [key]: key === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value }); setErrs({}); };
  const onK = (key) => (e) => { let v = e.target.value; if (key === 'pan' || key === 'ifsc') v = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, key === 'pan' ? 10 : 11); if (key === 'account') v = v.replace(/\D/g, '').slice(0, 18); setK({ ...k, [key]: v }); setErrs({}); };

  return <>
    <div className="page-h"><div><h1>Profile and bank</h1><p>Your details, and where we send your money.</p></div></div>
    {errs.form ? <div className="banner err" role="alert"><Icon name="alert" />{errs.form}</div> : null}
    <div className="split" style={{ alignItems: 'start' }}>
      <div className="stack">
        <div className="card">
          <h2 style={{ marginBottom: 16 }}>Profile</h2>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); save('profile', p); }} noValidate>
            <div className="grid g2" style={{ gap: 14 }}>
              <Field id="pf-name" label="Full name" error={errs.name}><input className="input" value={p.name} onChange={onP('name')} autoComplete="name" /></Field>
              <Field id="pf-email" label="Email" hint="Contact support to change your email"><input className="input" value={me.email} readOnly style={{ background: 'var(--surface2)' }} /></Field>
              <Field id="pf-phone" label="Mobile" error={errs.phone}><input className="input" inputMode="numeric" value={p.phone} onChange={onP('phone')} autoComplete="tel-national" /></Field>
              <Field id="pf-aud" label="Audience size"><select className="input" value={p.audience} onChange={onP('audience')}>{['', 'Under 10k', '10k to 50k', '50k to 2 lakh', 'Over 2 lakh'].map((a) => <option key={a} value={a}>{a || 'Choose'}</option>)}</select></Field>
            </div>
            <Field id="pf-ch" label="Main channel or website"><input className="input" value={p.channel} onChange={onP('channel')} placeholder="youtube.com/@yourchannel" /></Field>
            <div className="row"><button className="btn btn-gold" disabled={busy === 'profile'}>{busy === 'profile' ? 'Saving…' : 'Save profile'}</button></div>
          </form>
        </div>
        <div className="card">
          <div className="card-h"><h2>PAN and bank account</h2><Badge status={me.kycStatus} /></div>
          {me.kycStatus === 'rejected' ? <div className="banner err" style={{ marginBottom: 14 }}><Icon name="alert" /><div><b>We could not verify these details.</b> {me.note || 'Check that the account holder name matches your PAN and send them again.'}</div></div> : null}
          {!editBank ? (
            <div className="stack">
              <div className="table-wrap"><table><tbody>
                <tr><td className="muted">PAN</td><td><b>{me.pan ? me.pan.slice(0, 2) + '•••••' + me.pan.slice(-3) : '—'}</b></td></tr>
                <tr><td className="muted">Account holder</td><td><b>{me.bank?.holder}</b></td></tr>
                <tr><td className="muted">Bank</td><td><b>{me.bank?.bankName} {me.bank?.account}</b></td></tr>
                <tr><td className="muted">IFSC</td><td><b>{me.bank?.ifsc}</b></td></tr>
              </tbody></table></div>
              <div className="row"><button className="btn" onClick={() => setEditBank(true)}>Change payout details</button><span className="faint">Changing them sends them for verification again.</span></div>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); save('bank', { pan: k.pan, bank: { holder: k.holder, account: k.account, ifsc: k.ifsc, bankName: k.bankName } }); }} noValidate>
              <div className="grid g2" style={{ gap: 14 }}>
                <Field id="bk-pan" label="PAN" error={errs.pan} hint="Needed for TDS"><input className="input" value={k.pan} onChange={onK('pan')} placeholder="ABCDE1234F" autoComplete="off" /></Field>
                <Field id="bk-holder" label="Account holder name" error={errs.holder} hint="As printed on your PAN"><input className="input" value={k.holder} onChange={onK('holder')} autoComplete="name" /></Field>
                <Field id="bk-acct" label="Account number" error={errs.account}><input className="input" inputMode="numeric" value={k.account} onChange={onK('account')} autoComplete="off" /></Field>
                <Field id="bk-ifsc" label="IFSC" error={errs.ifsc}><input className="input" value={k.ifsc} onChange={onK('ifsc')} placeholder="HDFC0001234" autoComplete="off" /></Field>
                <Field id="bk-name" label="Bank name (optional)"><input className="input" value={k.bankName} onChange={onK('bankName')} placeholder="HDFC Bank" /></Field>
              </div>
              <div className="row">
                <button className="btn btn-gold" disabled={busy === 'bank'}>{busy === 'bank' ? 'Sending…' : 'Send for verification'}</button>
                {me.bank?.account ? <button type="button" className="btn" onClick={() => setEditBank(false)}>Cancel</button> : null}
              </div>
            </form>
          )}
        </div>
      </div>
      <div className="stack">
        <div className="card">
          <div className="row" style={{ marginBottom: 12 }}><span className="avatar" style={{ width: 52, height: 52, fontSize: 20 }}>{me.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><div><b>{me.name}</b><div className="faint">{TYPES[me.type]}</div></div></div>
          <div className="table-wrap"><table><tbody>
            <tr><td className="muted">Affiliate code</td><td><b>{me.code}</b></td></tr>
            <tr><td className="muted">Account</td><td><Badge status={me.status} /></td></tr>
            <tr><td className="muted">Partner since</td><td>{date(me.joinedAt)}</td></tr>
          </tbody></table></div>
        </div>
        <PasswordCard hasPassword={me.hasPassword !== false} onSet={() => setMe({ ...me, hasPassword: true })} />
        <div className="banner"><Icon name="shield" /><div>We use your PAN and bank details only to pay you and file TDS. Account numbers are never shown in full.</div></div>
      </div>
    </div>
  </>;
}
export default function Profile() { return <Layout><Body /></Layout>; }
