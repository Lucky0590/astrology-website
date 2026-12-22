// F08 Withdrawals: request and history (AFF-06, journey J6).
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../Layout.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Field, Icon, Modal, PageSkeleton, Stat, useLoad, useToast } from '../ui.jsx';
import { date, inr } from '../format.js';

function Body() {
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => affApi('/withdrawals'));
  const [amount, setAmount] = useState('');
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <PageSkeleton tiles={3} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const b = data.balances, r = data.rules;
  const open = data.rows.find((w) => w.status === 'requested' || w.status === 'approved');
  const amt = Number(amount) || 0, tds = Math.round(amt * r.tdsPct) / 100;
  const canWithdraw = data.payoutReady && !open && b.available >= r.minWithdrawal;

  const review = (e) => {
    e.preventDefault();
    if (!amt || amt < r.minWithdrawal) return setErr(`Enter at least ${inr(r.minWithdrawal)}`);
    if (amt > b.available) return setErr('You can withdraw up to ' + inr(b.available));
    setErr(''); setConfirm(true);
  };
  const submit = async () => {
    setBusy(true);
    try { await affApi('/withdrawals', { method: 'POST', body: { amount: amt } }); setConfirm(false); setAmount(''); toast('Withdrawal requested. We will email you when it is paid.'); reload(); }
    catch (e) { setConfirm(false); setErr(e.fields?.amount || e.message); }
    finally { setBusy(false); }
  };

  return <>
    <div className="page-h"><div><h1>Withdrawals</h1><p>Move your available commission to your bank account.</p></div></div>
    <div className="grid g3">
      <Stat hero icon="wallet" label="Available to withdraw" value={inr(b.available)} />
      <Stat icon="clock" label="Pending (refund hold)" value={inr(b.pending)} hint={`Becomes available after ${r.holdDays} days`} />
      <Stat icon="bank" label="Paid out so far" value={inr(b.paid)} hint={b.inProcess ? inr(b.inProcess) + ' in process' : null} />
    </div>
    <div className="split">
      <div className="card">
        <h2 style={{ marginBottom: 12 }}>Request a withdrawal</h2>
        {!data.payoutReady ? (
          <div className="banner warn"><Icon name="shield" /><div style={{ flex: 1 }}><b>{data.kycStatus === 'submitted' ? 'Your payout details are being verified.' : 'Add your PAN and bank account first.'}</b><div>{data.kycStatus === 'submitted' ? 'This usually takes 1 to 2 working days. You can withdraw once they are verified.' : 'We need them to pay you and to deduct TDS correctly.'}</div></div>{data.kycStatus !== 'submitted' ? <Link to="/affiliate/profile" className="btn btn-gold btn-sm">Add details</Link> : null}</div>
        ) : open ? (
          <div className="banner"><Icon name="clock" /><div><b>{inr(open.amount)} is {open.status === 'approved' ? 'approved and being paid' : 'waiting for approval'}.</b> You can request another withdrawal once it is paid.</div></div>
        ) : (
          <form className="stack" onSubmit={review} noValidate>
            <Field id="wd-amt" label="Amount" error={err} hint={`Minimum ${inr(r.minWithdrawal)}. Available ${inr(b.available)}.`}>
              <input className="input" inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value.replace(/[^\d.]/g, '')); setErr(''); }} placeholder={String(Math.floor(b.available))} />
            </Field>
            <div className="chips">{[r.minWithdrawal, 1000, 2000].filter((v) => v <= b.available).map((v) => <button type="button" key={v} className="chip" aria-pressed={amt === v} onClick={() => { setAmount(String(v)); setErr(''); }}>{inr(v)}</button>)}<button type="button" className="chip" aria-pressed={amt === b.available} onClick={() => { setAmount(String(b.available)); setErr(''); }}>All · {inr(b.available)}</button></div>
            <div className="row"><span className="muted">To</span><b>{data.account}</b><Badge status="verified" /></div>
            <button className="btn btn-gold" disabled={!canWithdraw}>Review withdrawal</button>
            {b.available < r.minWithdrawal ? <p className="faint">You need at least {inr(r.minWithdrawal)} available to withdraw.</p> : null}
          </form>
        )}
      </div>
      <div className="card">
        <h3 style={{ marginBottom: 8 }}>How payouts work</h3>
        <ol className="muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
          <li>You request an amount from your available balance.</li>
          <li>Our finance team approves it, usually within 2 working days.</li>
          <li>We pay it to your verified bank account and share the UTR number.</li>
          <li>TDS of {r.tdsPct}% is deducted and shows in your Form 26AS.</li>
        </ol>
      </div>
    </div>
    <div className="card">
      <h2 style={{ marginBottom: 14 }}>History</h2>
      {data.rows.length ? <div className="table-wrap"><table>
        <thead><tr><th>Requested</th><th className="r">Amount</th><th className="r">TDS</th><th className="r">You get</th><th>To</th><th>Status</th><th>Reference or reason</th></tr></thead>
        <tbody>{data.rows.map((w) => <tr key={w._id}>
          <td>{date(w.requestedAt)}</td><td className="r num">{inr(w.amount)}</td><td className="r num">−{inr(w.tds)}</td><td className="r num"><b>{inr(w.net)}</b></td><td>{w.account}</td><td><Badge status={w.status} /></td>
          <td className="faint">{w.status === 'paid' ? (String(w.reference).startsWith('DEMO') ? 'Demo transfer · ' + w.reference : 'UTR ' + (w.reference || '').replace(/^UTR/, '')) : w.status === 'rejected' ? w.reason : w.status === 'approved' ? 'Payment in progress' : 'Waiting for approval'}</td>
        </tr>)}</tbody>
      </table></div> : <Empty icon="bank" title="No withdrawals yet">Your payouts will be listed here.</Empty>}
    </div>
    {confirm ? <Modal title="Confirm withdrawal" onClose={() => setConfirm(false)} actions={<><button className="btn" onClick={() => setConfirm(false)}>Back</button><button className="btn btn-gold" onClick={submit} disabled={busy}>{busy ? 'Requesting…' : 'Confirm and request'}</button></>}>
      <div className="table-wrap"><table><tbody>
        <tr><td>Amount</td><td className="r num">{inr(amt)}</td></tr>
        <tr><td>TDS ({r.tdsPct}%)</td><td className="r num">−{inr(tds)}</td></tr>
        <tr><td><b>You will receive</b></td><td className="r num"><b>{inr(Math.round((amt - tds) * 100) / 100)}</b></td></tr>
        <tr><td>To</td><td className="r">{data.account}</td></tr>
      </tbody></table></div>
    </Modal> : null}
  </>;
}
export default function Withdrawals() { return <Layout><Body /></Layout>; }
