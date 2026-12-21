// F10 Support (SUP-01): FAQs, raise a ticket, ticket history.
import React, { useState } from 'react';
import Layout from '../Layout.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Field, Icon, PageSkeleton, useLoad, useToast } from '../ui.jsx';
import { date } from '../format.js';

const TOPICS = ['Payouts', 'Commission', 'Links and tracking', 'Account', 'Other'];
const FAQ = [
  ['A follower signed up but is not in my referrals.', 'The link is remembered in the browser where it was tapped. If they tapped it inside Instagram or YouTube and later signed up in another browser or the app, it may not count. Ask them to open the link in their phone browser. Raise a ticket with the date and we will check.'],
  ['Why is my commission pending?', 'Every commission waits for the refund window to close. After that it becomes available automatically.'],
  ['Why was my withdrawal rejected?', 'Usually the bank account name does not match the PAN. The reason is shown in Withdrawals. Fix the details in Profile and bank and request again.'],
  ['Can I run ads?', 'You can promote your link on your own channels. Paid search ads on the brand name and spam messages are not allowed and lead to suspension.'],
];

function Body() {
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => affApi('/tickets'));
  const [f, setF] = useState({ topic: 'Payouts', subject: '', message: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({});
    try { const t = await affApi('/tickets', { method: 'POST', body: f }); toast(`Ticket ${t.number} raised. We reply within 1 working day.`); setF({ topic: 'Payouts', subject: '', message: '' }); reload(); }
    catch (err) { setErrs(err.fields || { form: err.message }); }
    finally { setBusy(false); }
  };
  return <>
    <div className="page-h"><div><h1>Support</h1><p>Answers to common questions, or write to the affiliate team.</p></div></div>
    <div className="split" style={{ alignItems: 'start' }}>
      <div className="stack">
        <div className="card">
          <h2 style={{ marginBottom: 6 }}>Common questions</h2>
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
        <div className="card">
          <h2 style={{ marginBottom: 14 }}>Your tickets</h2>
          {loading && !data ? <PageSkeleton tiles={0} /> : error ? <ErrorState error={error} onRetry={reload} /> : data.length ? (
            <div className="stack" style={{ gap: 10 }}>{data.map((t) => (
              <div key={t._id} style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: 14 }}>
                <button className="row" style={{ width: '100%', background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setOpenId(openId === t._id ? null : t._id)} aria-expanded={openId === t._id}>
                  <div style={{ flex: 1 }}><b>{t.subject}</b><div className="faint">{t.number} · {t.topic} · {date(t.at)}</div></div><Badge status={t.status} />
                </button>
                {openId === t._id ? <div className="stack" style={{ gap: 8, marginTop: 12 }}>
                  <div style={{ background: 'var(--surface2)', borderRadius: 12, padding: 12 }}><span className="faint">You wrote</span><p>{t.message}</p></div>
                  {(t.replies || []).map((r, i) => <div key={i} style={{ background: 'var(--gold-tint)', borderRadius: 12, padding: 12 }}><span className="faint">{r.from} · {date(r.at)}</span><p>{r.text}</p></div>)}
                  {!t.replies?.length ? <p className="faint">No reply yet. We usually answer within 1 working day.</p> : null}
                </div> : null}
              </div>
            ))}</div>
          ) : <Empty icon="help" title="No tickets yet">If something is not right, write to us and it will appear here.</Empty>}
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: 14 }}>Write to us</h2>
        {errs.form ? <div className="banner err" role="alert" style={{ marginBottom: 12 }}>{errs.form}</div> : null}
        <form className="stack" onSubmit={submit} noValidate>
          <Field id="tk-topic" label="Topic"><select className="input" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field id="tk-sub" label="Subject" error={errs.subject}><input className="input" value={f.subject} onChange={(e) => { setF({ ...f, subject: e.target.value }); setErrs({}); }} /></Field>
          <Field id="tk-msg" label="Message" error={errs.message} hint="Add dates, amounts or link codes if it is about a payment"><textarea className="input" value={f.message} onChange={(e) => { setF({ ...f, message: e.target.value }); setErrs({}); }} /></Field>
          <button className="btn btn-gold" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
        </form>
        <div className="banner" style={{ marginTop: 16 }}><Icon name="info" /><div>Urgent payout issue? Email the affiliate team. Address to be confirmed by the client.</div></div>
      </div>
    </div>
  </>;
}
export default function Support() { return <Layout><Body /></Layout>; }
