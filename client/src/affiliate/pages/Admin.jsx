// Super admin affiliate screens (AFF-07, ADM-09): D40 affiliates list, D41 detail actions,
// D42 commission rules, D19/D20 withdrawal and payout queue for affiliates.
// Lives in the website for now because the admin panel is not built yet.
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicShell } from '../Layout.jsx';
import { PublicHeader } from './Landing.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Field, Icon, Modal, PageSkeleton, Stat, useToast } from '../ui.jsx';
import { count, date, inr } from '../format.js';

const KEY = 'aff-admin-key';

function Rules({ rules, onSave }) {
  const [r, setR] = useState(rules);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const num = (k, label, hint, suffix) => (
    <Field id={'ru-' + k} label={label} hint={hint}><div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><input className="input" inputMode="decimal" value={r[k]} onChange={(e) => setR({ ...r, [k]: e.target.value })} />{suffix ? <span className="faint">{suffix}</span> : null}</div></Field>
  );
  const save = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await onSave(r); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return (
    <form className="card stack" onSubmit={save}>
      <div className="card-h" style={{ marginBottom: 0 }}><h2>Commission rules</h2><span className="faint">Applies to new payments only</span></div>
      {err ? <div className="banner err" role="alert">{err}</div> : null}
      <div className="grid g3" style={{ gap: 14 }}>
        {num('rechargePct', 'Wallet recharge', 'Share of each recharge', '%')}
        {num('orderPct', 'Shop order', 'Excluding shipping', '%')}
        {num('firstRechargeBonus', 'First recharge bonus', 'Flat amount', '₹')}
        {num('firstRechargeMin', 'Qualifying first recharge', 'Minimum amount', '₹')}
        {num('windowMonths', 'Earning window', 'From the referral\'s sign-up', 'months')}
        {num('cookieDays', 'Link remembered for', 'Click to sign-up', 'days')}
        {num('holdDays', 'Refund hold', 'Pending before available', 'days')}
        {num('minWithdrawal', 'Minimum withdrawal', '', '₹')}
        {num('tdsPct', 'TDS', 'Section 194H, confirm rate', '%')}
      </div>
      <label className="check"><input type="checkbox" checked={!!r.autoApprove} onChange={(e) => setR({ ...r, autoApprove: e.target.checked })} />Approve new affiliates automatically (payouts still need verified PAN and bank)</label>
      <div>
        <span className="lbl">Tiers (by conversions in the last 30 days)</span>
        <div className="table-wrap" style={{ marginTop: 8 }}><table>
          <thead><tr><th>Name</th><th>From conversions</th><th>Bonus %</th></tr></thead>
          <tbody>{r.tiers.map((t, i) => <tr key={i}>
            {['name', 'minConversions', 'bonusPct'].map((k) => <td key={k}><input aria-label={'Tier ' + (i + 1) + ' ' + k} className="input" value={t[k]} onChange={(e) => setR({ ...r, tiers: r.tiers.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) })} /></td>)}
          </tr>)}</tbody>
        </table></div>
      </div>
      <div className="row"><button className="btn btn-gold" disabled={busy}>{busy ? 'Saving…' : 'Save rules'}</button></div>
    </form>
  );
}

export default function Admin() {
  const toast = useToast();
  const [key, setKey] = useState(() => { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } });
  const [input, setInput] = useState('');
  const [tab, setTab] = useState('affiliates');
  const [state, setState] = useState({ loading: false, error: null, data: null });
  const [reject, setReject] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    if (!key) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try { setState({ loading: false, error: null, data: await affApi('/admin/overview', { admin: key }) }); }
    catch (e) { setState({ loading: false, error: e, data: null }); if (e.status === 401) { setKey(''); try { sessionStorage.removeItem(KEY); } catch (x) { /* ignore */ } } }
  }, [key]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn, msg) => { try { await fn(); toast(msg); load(); } catch (e) { toast(e.message); } };
  const setAff = (a, body, msg) => act(() => affApi('/admin/affiliates/' + a._id, { method: 'PATCH', body, admin: key }), msg);
  const decide = (w, action, extra = {}) => act(() => affApi('/admin/withdrawals/' + w._id, { method: 'POST', body: { action, ...extra }, admin: key }), { approve: 'Approved', reject: 'Rejected', pay: 'Marked as paid' }[action]);

  const d = state.data;
  const queue = d ? d.withdrawals.filter((w) => w.status === 'requested' || w.status === 'approved') : [];
  const kycQueue = d ? d.affiliates.filter((a) => a.kycStatus === 'submitted' || a.status === 'pending') : [];

  return (
    <PublicShell>
      <PublicHeader right={<><span className="badge b-info">Super admin</span><Link to="/affiliate" className="btn btn-ghost btn-sm">Programme page</Link>{key ? <button className="btn btn-sm" onClick={() => { setKey(''); try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } }}>Lock</button> : null}</>} />
      <div className="wrap stack" style={{ padding: '28px 24px 64px', gap: 20 }}>
        {!key ? (
          <form className="card auth-card stack" onSubmit={(e) => { e.preventDefault(); try { sessionStorage.setItem(KEY, input); } catch (x) { /* ignore */ } setKey(input); }}>
            <h1 style={{ fontSize: 26 }}>Affiliate admin</h1>
            <p className="muted">Enter the admin key set in the server's ADMIN_KEY setting. On the demo without a database the key is <b>demo-admin</b>.</p>
            {state.error ? <div className="banner err" role="alert">{state.error.message}</div> : null}
            <Field id="ad-key" label="Admin key"><input className="input" type="password" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" /></Field>
            <button className="btn btn-gold">Open admin</button>
          </form>
        ) : state.error ? <ErrorState error={state.error} onRetry={load} /> : !d ? <PageSkeleton /> : <>
          <div className="page-h"><div><h1>Affiliates</h1><p>Approve partners, verify payout details, pay withdrawals and set commission rules.</p></div>
            <div className="seg" role="group" aria-label="Section">{[['affiliates', 'Affiliates'], ['payouts', `Payouts · ${queue.length}`], ['rules', 'Commission rules']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
          </div>
          <div className="grid g4">
            <Stat icon="users" label="Affiliates" value={count(d.affiliates.length)} hint={`${d.affiliates.filter((a) => a.status === 'active').length} active`} />
            <Stat icon="shield" label="Waiting for review" value={count(kycQueue.length)} hint="Applications and payout details" />
            <Stat icon="bank" label="Payout queue" value={inr(queue.reduce((s, w) => s + w.amount, 0))} hint={`${queue.length} ${queue.length === 1 ? "request" : "requests"}`} />
            <Stat icon="coins" label="Owed to affiliates" value={inr(d.affiliates.reduce((s, a) => s + Math.max(0, a.balances.available) + a.balances.pending, 0))} hint="Available plus pending" />
          </div>
          {tab === 'affiliates' ? (
            <div className="card">
              <div className="table-wrap"><table>
                <thead><tr><th>Affiliate</th><th>Type</th><th>Joined</th><th className="r">Referrals</th><th className="r">Converted</th><th className="r">Available</th><th>Account</th><th>Payout details</th><th className="r">Actions</th></tr></thead>
                <tbody>{d.affiliates.map((a) => <tr key={a._id}>
                  <td><b>{a.name}</b><div className="faint">{a.email} · {a.code}</div>{a.channel ? <div className="faint">{a.channel}</div> : null}</td>
                  <td style={{ textTransform: 'capitalize' }}>{a.type}</td><td>{date(a.joinedAt)}</td>
                  <td className="r num">{count(a.referrals)}</td><td className="r num">{count(a.conversions)}</td><td className="r num">{inr(a.balances.available)}</td>
                  <td><Badge status={a.status} /></td>
                  <td><Badge status={a.kycStatus} />{a.pan ? <div className="faint">PAN {a.pan.slice(0, 2)}•••{a.pan.slice(-3)} · {a.bank?.bankName} {a.bank?.account}</div> : null}</td>
                  <td className="r"><div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                    {a.status === 'pending' ? <button className="btn btn-gold btn-sm" onClick={() => setAff(a, { status: 'active' }, 'Affiliate approved')}>Approve</button> : null}
                    {a.kycStatus === 'submitted' ? <><button className="btn btn-gold btn-sm" onClick={() => setAff(a, { kycStatus: 'verified' }, 'Payout details verified')}>Verify</button><button className="btn btn-sm btn-danger" onClick={() => setAff(a, { kycStatus: 'rejected', note: 'Name on bank account does not match PAN.' }, 'Payout details rejected')}>Reject</button></> : null}
                    {a.status === 'active' ? <button className="btn btn-sm btn-danger" onClick={() => setAff(a, { status: 'suspended' }, 'Affiliate suspended')}>Suspend</button> : a.status === 'suspended' ? <button className="btn btn-sm" onClick={() => setAff(a, { status: 'active' }, 'Affiliate reactivated')}>Reactivate</button> : null}
                  </div></td>
                </tr>)}</tbody>
              </table></div>
            </div>
          ) : tab === 'payouts' ? (
            <div className="card">
              {d.withdrawals.length ? <div className="table-wrap"><table>
                <thead><tr><th>Requested</th><th>Affiliate</th><th className="r">Amount</th><th className="r">TDS</th><th className="r">Net</th><th>To</th><th>Status</th><th className="r">Actions</th></tr></thead>
                <tbody>{d.withdrawals.map((w) => <tr key={w._id}>
                  <td>{date(w.requestedAt)}</td><td><b>{w.affiliate}</b></td><td className="r num">{inr(w.amount)}</td><td className="r num">{inr(w.tds)}</td><td className="r num"><b>{inr(w.net)}</b></td><td>{w.account}</td>
                  <td><Badge status={w.status} />{w.reference ? <div className="faint">{w.reference}</div> : w.reason ? <div className="faint">{w.reason}</div> : null}</td>
                  <td className="r"><div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                    {w.status === 'requested' ? <><button className="btn btn-gold btn-sm" onClick={() => decide(w, 'approve')}>Approve</button><button className="btn btn-sm btn-danger" onClick={() => { setReject(w); setReason(''); }}>Reject</button></> : null}
                    {w.status === 'approved' ? <button className="btn btn-gold btn-sm" onClick={() => decide(w, 'pay')}>Mark paid</button> : null}
                  </div></td>
                </tr>)}</tbody>
              </table></div> : <Empty icon="bank" title="No withdrawal requests" />}
            </div>
          ) : <Rules rules={d.rules} onSave={async (r) => { await affApi('/admin/rules', { method: 'PUT', body: r, admin: key }); toast('Rules saved'); load(); }} />}
        </>}
      </div>
      {reject ? <Modal title="Reject withdrawal" onClose={() => setReject(null)} actions={<><button className="btn" onClick={() => setReject(null)}>Cancel</button><button className="btn btn-danger" disabled={!reason.trim()} onClick={() => { decide(reject, 'reject', { reason }); setReject(null); }}>Reject</button></>}>
        <p className="muted">{reject.affiliate} asked for {inr(reject.amount)}. The amount goes back to their available balance. Tell them why.</p>
        <Field id="rj-reason" label="Reason shown to the affiliate"><textarea className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </Modal> : null}
    </PublicShell>
  );
}
