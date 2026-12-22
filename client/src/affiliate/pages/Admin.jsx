// Super admin affiliate screens (AFF-07, ADM-09): D40 affiliates list, D41 detail actions,
// D42 commission rules, D19/D20 withdrawal and payout queue for affiliates.
// Lives in the website for now because the admin panel is not built yet.
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicShell } from '../Layout.jsx';
import { PublicHeader } from './Landing.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Field, Icon, KIND, Modal, PageSkeleton, Stat, useLoad, useToast } from '../ui.jsx';
import { count, date, download, inr, toCsv } from '../format.js';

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

function AdminLinks({ adminKey }) {
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => affApi('/admin/links', { admin: adminKey }), [adminKey]);
  const [q, setQ] = useState('');
  if (loading && !data) return <PageSkeleton tiles={0} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const rows = data.filter((l) => !q || (l.slug + ' ' + l.affiliate + ' ' + l.name).toLowerCase().includes(q.toLowerCase()));
  const toggle = async (l) => { try { await affApi('/admin/links/' + l._id, { method: 'PATCH', body: { archived: !l.archived }, admin: adminKey }); toast(l.archived ? 'Link restored' : 'Link disabled. It no longer tracks.'); reload(); } catch (e) { toast(e.message); } };
  return (
    <div className="card">
      <div className="card-h"><h2>Referral links and codes</h2><input className="input" aria-label="Search links" placeholder="Search code or affiliate" style={{ width: 260 }} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Code</th><th>Affiliate</th><th>Name</th><th>Opens</th><th className="r">Clicks</th><th className="r">Sign-ups</th><th className="r">Converted</th><th>Status</th><th className="r">Action</th></tr></thead>
        <tbody>{rows.map((l) => <tr key={l._id}>
          <td style={{ fontFamily: 'ui-monospace,monospace' }}>{l.slug}{l.main ? <> <span className="badge b-warn">Main</span></> : null}</td><td><b>{l.affiliate}</b></td><td>{l.name}</td><td>{l.target}</td>
          <td className="r num">{count(l.clicks)}</td><td className="r num">{count(l.signups)}</td><td className="r num">{count(l.conversions)}</td>
          <td>{l.archived ? <Badge status="closed" label="Disabled" /> : <Badge status="active" />}</td>
          <td className="r"><button className={'btn btn-sm' + (l.archived ? '' : ' btn-danger')} onClick={() => toggle(l)}>{l.archived ? 'Restore' : 'Disable'}</button></td>
        </tr>)}</tbody>
      </table></div>
    </div>
  );
}

function AdminCommissions({ adminKey }) {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const { loading, error, data, reload } = useLoad(() => affApi('/admin/commissions' + (status ? '?status=' + status : ''), { admin: adminKey }), [adminKey, status]);
  const [rev, setRev] = useState(null);
  const [note, setNote] = useState('');
  const reverse = async () => { try { await affApi('/admin/commissions/' + rev._id + '/reverse', { method: 'POST', body: { note }, admin: adminKey }); toast('Commission reversed'); setRev(null); reload(); } catch (e) { toast(e.message); } };
  return (
    <div className="card">
      <div className="card-h"><h2>Commissions and deductions</h2>
        <div className="seg" role="group" aria-label="Filter commissions">{[['', 'All'], ['pending', 'Pending'], ['available', 'Available'], ['reversed', 'Reversed']].map(([k, l]) => <button key={k} aria-pressed={status === k} onClick={() => setStatus(k)}>{l}</button>)}</div>
      </div>
      {loading && !data ? <PageSkeleton tiles={0} /> : error ? <ErrorState error={error} onRetry={reload} /> : data.length ? <div className="table-wrap"><table>
        <thead><tr><th>Date</th><th>Affiliate</th><th>Referral</th><th>Type</th><th>Payment ref</th><th className="r">Base</th><th className="r">Rate</th><th className="r">Commission</th><th>Status</th><th className="r">Action</th></tr></thead>
        <tbody>{data.map((c) => <tr key={c._id}>
          <td>{date(c.at)}</td><td><b>{c.affiliate}</b></td><td>{c.referral}</td><td>{KIND[c.kind]}</td><td className="faint">{c.sourceRef}</td>
          <td className="r num">{inr(c.base, 0)}</td><td className="r num">{c.rate ? c.rate + '%' : 'Flat'}</td><td className="r num"><b>{inr(c.amount)}</b></td>
          <td><Badge status={c.status} />{c.status === 'reversed' && c.note ? <div className="faint">{c.note}</div> : null}</td>
          <td className="r">{c.status !== 'reversed' ? <button className="btn btn-sm btn-danger" onClick={() => { setRev(c); setNote(''); }}>Reverse</button> : null}</td>
        </tr>)}</tbody>
      </table></div> : <Empty icon="coins" title="No commissions" />}
      {rev ? <Modal title="Reverse commission" onClose={() => setRev(null)} actions={<><button className="btn" onClick={() => setRev(null)}>Cancel</button><button className="btn btn-danger" disabled={!note.trim()} onClick={reverse}>Reverse {inr(rev.amount)}</button></>}>
        <p className="muted">Use this for a refund, a cancelled order or a fraudulent referral. {rev.affiliate} loses {inr(rev.amount)}. If it was already withdrawn, it is taken from their future commission.</p>
        <Field id="rv-note" label="Reason shown to the affiliate"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Refunded to the customer" /></Field>
      </Modal> : null}
    </div>
  );
}

function AdminOutbox({ adminKey }) {
  const { loading, error, data, reload } = useLoad(() => affApi('/admin/outbox', { admin: adminKey }), [adminKey]);
  const [open, setOpen] = useState(null);
  if (loading && !data) return <PageSkeleton tiles={0} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <div className="card">
      <div className="card-h"><h2>Emails sent</h2><span className="faint">Demo outbox: no email service is connected yet, so emails are kept here</span></div>
      {data.length ? <div className="stack" style={{ gap: 8 }}>{data.map((m) => (
        <div key={m._id} style={{ border: '1px solid var(--line2)', borderRadius: 12, padding: '10px 14px' }}>
          <button className="row" style={{ width: '100%', background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setOpen(open === m._id ? null : m._id)} aria-expanded={open === m._id}>
            <span style={{ flex: 1 }}><b>{m.subject}</b><span className="faint" style={{ display: 'block' }}>To {m.to} · {date(m.at)}</span></span><span className="badge b-mute">{m.template.replace(/_/g, ' ')}</span>
          </button>
          {open === m._id ? <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: '10px 0 0', color: 'var(--muted2)' }}>{m.body}</pre> : null}
        </div>
      ))}</div> : <Empty icon="info" title="No emails yet">Welcome, reset and payout emails appear here.</Empty>}
    </div>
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
            <p className="muted">Enter the admin key set in the server's ADMIN_KEY setting. Until a real key is set, the demo key is <b>demo-admin</b> (PAN and bank numbers stay hidden with it).</p>
            {state.error ? <div className="banner err" role="alert">{state.error.message}</div> : null}
            <Field id="ad-key" label="Admin key"><input className="input" type="password" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" /></Field>
            <button className="btn btn-gold">Open admin</button>
          </form>
        ) : state.error ? <ErrorState error={state.error} onRetry={load} /> : !d ? <PageSkeleton /> : <>
          <div className="page-h"><div><h1>Affiliates</h1><p>Approve partners, verify payout details, pay withdrawals and set commission rules.</p></div>
            <div className="seg" role="group" aria-label="Section">{[['affiliates', 'Affiliates'], ['links', 'Links and codes'], ['commissions', 'Commissions'], ['payouts', `Payouts · ${queue.length}`], ['rules', 'Rules'], ['outbox', 'Emails']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
          </div>
          {d.modes && (d.modes.adminKey === 'demo' || d.modes.email === 'demo' || d.modes.payout === 'demo') ? <div className="banner warn"><Icon name="info" /><div><b>Demo setup.</b> {[d.modes.adminKey === 'demo' ? 'You are using the demo admin key: you can manage sample accounts only, and the contact details, PAN, bank details and emails of real affiliates are hidden' : null, d.modes.email === 'demo' ? 'emails go to the Emails tab instead of inboxes' : null, d.modes.payout === 'demo' ? 'payouts create a dummy UTR, no money moves' : null].filter(Boolean).join('; ')}. Add the real ADMIN_KEY, email and payout details in Vercel when you have them.</div></div> : null}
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
                  <td className="r">{d.modes?.adminKey === 'demo' && !a.sample ? <span className="faint">Needs the real admin key</span> : <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                    {a.status === 'pending' ? <button className="btn btn-gold btn-sm" onClick={() => setAff(a, { status: 'active' }, 'Affiliate approved')}>Approve</button> : null}
                    {a.kycStatus === 'submitted' ? <><button className="btn btn-gold btn-sm" onClick={() => setAff(a, { kycStatus: 'verified' }, 'Payout details verified')}>Verify</button><button className="btn btn-sm btn-danger" onClick={() => setAff(a, { kycStatus: 'rejected', note: 'Name on bank account does not match PAN.' }, 'Payout details rejected')}>Reject</button></> : null}
                    {a.status === 'active' ? <button className="btn btn-sm btn-danger" onClick={() => setAff(a, { status: 'suspended' }, 'Affiliate suspended')}>Suspend</button> : a.status === 'suspended' ? <button className="btn btn-sm" onClick={() => setAff(a, { status: 'active' }, 'Affiliate reactivated')}>Reactivate</button> : null}
                  </div>}</td>
                </tr>)}</tbody>
              </table></div>
            </div>
          ) : tab === 'outbox' ? <AdminOutbox adminKey={key} /> : tab === 'links' ? <AdminLinks adminKey={key} /> : tab === 'commissions' ? <AdminCommissions adminKey={key} /> : tab === 'payouts' ? (
            <div className="card">
              <div className="card-h"><h2>Withdrawals and payouts</h2><button className="btn btn-sm" onClick={async () => { try { const rows = await affApi('/admin/payouts', { admin: key }); download('affiliate-payouts-tds.csv', toCsv(rows, [[(w) => date(w.requestedAt), 'Requested'], ['affiliate', 'Affiliate'], ['email', 'Email'], ['pan', 'PAN'], ['amount', 'Gross (INR)'], ['tds', 'TDS (INR)'], ['net', 'Net paid (INR)'], ['status', 'Status'], ['reference', 'UTR'], [(w) => (w.decidedAt ? date(w.decidedAt) : ''), 'Decided'], ['reason', 'Reason']])); } catch (e) { toast(e.message); } }}><Icon name="download" size={16} />Export with TDS (CSV)</button></div>
              {d.withdrawals.length ? <div className="table-wrap"><table>
                <thead><tr><th>Requested</th><th>Affiliate</th><th className="r">Amount</th><th className="r">TDS</th><th className="r">Net</th><th>To</th><th>Status</th><th className="r">Actions</th></tr></thead>
                <tbody>{d.withdrawals.map((w) => <tr key={w._id}>
                  <td>{date(w.requestedAt)}</td><td><b>{w.affiliate}</b></td><td className="r num">{inr(w.amount)}</td><td className="r num">{inr(w.tds)}</td><td className="r num"><b>{inr(w.net)}</b></td><td>{w.account}</td>
                  <td><Badge status={w.status} />{w.reference ? <div className="faint">{w.reference}{w.provider === 'demo' ? ' · demo' : ''}</div> : w.reason ? <div className="faint">{w.reason}</div> : null}</td>
                  <td className="r">{d.modes?.adminKey === 'demo' && !w.sample && (w.status === 'requested' || w.status === 'approved') ? <span className="faint">Needs the real admin key</span> : <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                    {w.status === 'requested' ? <><button className="btn btn-gold btn-sm" onClick={() => decide(w, 'approve')}>Approve</button><button className="btn btn-sm btn-danger" onClick={() => { setReject(w); setReason(''); }}>Reject</button></> : null}
                    {w.status === 'approved' ? <button className="btn btn-gold btn-sm" onClick={() => decide(w, 'pay')}>{d.modes?.payout === 'demo' ? 'Pay (demo transfer)' : 'Pay now'}</button> : null}
                  </div>}</td>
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
