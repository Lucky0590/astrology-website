// "Affiliate earnings" inside the user's account area (profile section): a website user
// can join as an affiliate / influencer in one step and follow their earnings here.
// The full affiliate dashboard opens with the same account, no second sign-in.
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './affiliate.css';
import { setToken } from './api.js';
import { Badge, ErrorState, Field, Icon, PageSkeleton, Stat, ToastProvider, useToast } from './ui.jsx';
import { count, inr } from './format.js';

async function call(path, body) {
  const r = await fetch('/api' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { fields: d.fields || {} });
  return d;
}

const TYPES = [['influencer', 'Creator or influencer', 'I share with followers on YouTube, Instagram, WhatsApp or a blog'], ['user', 'Refer as a user', 'I recommend the app to friends, family and groups']];

function Join({ data, onJoined }) {
  const p = data.programme;
  const [f, setF] = useState({ type: 'influencer', email: data.user.email, channel: '', audience: '', agree: false });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({});
    try { onJoined(await call('/me/affiliate/join', { ...f, origin: window.location.origin })); }
    catch (x) { setErrs({ ...x.fields, form: Object.keys(x.fields).length ? '' : x.message }); }
    finally { setBusy(false); }
  };
  return <>
    <div>
      <h1 style={{ fontSize: 34 }}>Earn as an affiliate</h1>
      <p className="muted" style={{ marginTop: 6 }}>Share your own link with your followers or friends and earn on what they spend, paid to your bank. Your Give ₹100, Get ₹100 referrals carry on as they are.</p>
    </div>
    <div className="grid g4">
      <Stat icon="coins" label="On every recharge" value={p.rechargePct + '%'} hint={`for ${p.windowMonths} months`} />
      <Stat icon="gift" label="First recharge bonus" value={inr(p.firstRechargeBonus)} />
      <Stat icon="wallet" label="On shop orders" value={p.orderPct + '%'} />
      <Stat icon="bank" label="Withdraw from" value={inr(p.minWithdrawal)} hint="to your bank" />
    </div>
    <form className="card stack" onSubmit={submit} noValidate>
      <h2>Join with your account</h2>
      {errs.form ? <div className="banner err" role="alert"><Icon name="alert" />{errs.form}</div> : null}
      <div className="field">
        <span className="lbl" id="hub-type">How will you share?</span>
        <div className="grid g2" role="radiogroup" aria-labelledby="hub-type" style={{ gap: 10 }}>
          {TYPES.map(([k, l, d]) => (
            <button type="button" role="radio" aria-checked={f.type === k} key={k} onClick={() => setF({ ...f, type: k })} className="card" style={{ textAlign: 'left', cursor: 'pointer', padding: 16, borderColor: f.type === k ? 'var(--gold-line)' : 'var(--line)', background: f.type === k ? 'var(--gold-tint)' : 'var(--surface)' }}>
              <b style={{ display: 'block' }}>{l}</b><span className="faint">{d}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid g2" style={{ gap: 14 }}>
        <Field id="hub-email" label="Email for payouts and updates" error={errs.email}><input className="input" type="email" value={f.email} onChange={(e) => { setF({ ...f, email: e.target.value }); setErrs({}); }} autoComplete="email" /></Field>
        {f.type === 'influencer' ? <Field id="hub-ch" label="Main channel (optional)"><input className="input" value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })} placeholder="instagram.com/yourpage" /></Field> : <div />}
      </div>
      {f.type === 'influencer' ? <Field id="hub-aud" label="Audience size"><select className="input" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>{['', 'Under 10k', '10k to 50k', '50k to 2 lakh', 'Over 2 lakh'].map((a) => <option key={a} value={a}>{a || 'Choose'}</option>)}</select></Field> : null}
      <label className="check"><input type="checkbox" checked={f.agree} onChange={(e) => { setF({ ...f, agree: e.target.checked }); setErrs({}); }} aria-invalid={errs.agree ? 'true' : 'false'} /><span>I agree to the <Link to="/legal">affiliate terms</Link>: no paid ads on the brand name, no spam, no self-referrals.</span></label>
      {errs.agree ? <span className="err">{errs.agree}</span> : null}
      <div className="row"><button className="btn btn-gold" disabled={busy}>{busy ? 'Setting up…' : 'Join and get my link'}</button><span className="faint">{p.autoApprove ? 'Your link works straight away.' : 'We review new partners within 2 working days.'}</span></div>
    </form>
  </>;
}

function Joined({ data }) {
  const toast = useToast();
  const nav = useNavigate();
  const a = data.affiliate, b = data.balances, l = data.last30;
  const url = window.location.origin + '/r/' + a.code;
  const open = (path) => { setToken(data.token); nav('/affiliate/' + path); };
  const copy = () => navigator.clipboard?.writeText(url).then(() => toast('Link copied'), () => toast('Copy failed'));
  const next = data.checklist.find((c) => !c.done);
  return <>
    <div className="page-h">
      <div><h1 style={{ fontSize: 34 }}>Affiliate earnings</h1><p>You are an affiliate {a.type === 'influencer' ? 'and influencer' : ''} · code <b>{a.code}</b> {a.status !== 'active' ? <Badge status={a.status} /> : null}</p></div>
      <button className="btn btn-gold" onClick={() => open('dashboard')}>Open full dashboard <Icon name="arrow" size={16} /></button>
    </div>
    <div className="card">
      <span className="lbl">Your link</span>
      <div className="copybox" style={{ marginTop: 8 }}><code>{url}</code><button className="btn btn-gold btn-sm" onClick={copy}><Icon name="copy" size={16} />Copy</button></div>
      <div className="row" style={{ marginTop: 10 }}>
        <a className="btn btn-sm" href={'https://wa.me/?text=' + encodeURIComponent('Talk to verified astrologers by chat, call or video. Sign up with my link: ' + url)} target="_blank" rel="noopener noreferrer"><Icon name="share" size={16} />Share on WhatsApp</a>
        <button className="btn btn-sm" onClick={() => open('links')}><Icon name="qr" size={16} />More links and QR codes</button>
      </div>
    </div>
    <div className="grid g4">
      <Stat hero icon="wallet" label="Available" value={inr(b.available)} hint={inr(b.pending) + ' pending'} />
      <Stat icon="eye" label="Link visits, 30 days" value={count(l.clicks)} />
      <Stat icon="users" label="Sign-ups, 30 days" value={count(l.signups)} />
      <Stat icon="coins" label="Earned, 30 days" value={inr(l.earnings, 0)} />
    </div>
    {next ? <div className="banner warn"><Icon name="info" /><div style={{ flex: 1 }}><b>Next step:</b> {next.label}.</div><button className="btn btn-sm" onClick={() => open(next.href.replace('/affiliate/', ''))}>Do it now</button></div> : null}
    <div className="grid g3">
      {[['referrals', 'users', 'Referrals', 'Who joined through you'], ['earnings', 'coins', 'Earnings', 'Every commission and its status'], ['withdrawals', 'bank', 'Withdraw', 'Move money to your bank'], ['reports', 'chart', 'Reports', 'Which link works best'], ['profile', 'user', 'PAN and bank', 'Needed before your first payout'], ['support', 'help', 'Affiliate support', 'Questions about payouts or tracking']].map(([p, i, t, d]) => (
        <button key={p} className="card" onClick={() => open(p)} style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'center' }}>
          <span className="avatar" style={{ fontFamily: 'inherit' }}><Icon name={i} size={18} /></span><span style={{ flex: 1 }}><b style={{ display: 'block' }}>{t}</b><span className="faint">{d}</span></span><Icon name="arrow" size={16} stroke="var(--icon)" />
        </button>
      ))}
    </div>
  </>;
}

function Hub() {
  const [state, setState] = useState({ loading: true });
  const load = () => call('/me/affiliate').then((data) => setState({ data }), (error) => setState({ error }));
  useEffect(() => { load(); }, []);
  if (state.loading) return <PageSkeleton />;
  if (state.error) return <ErrorState error={state.error} onRetry={() => { setState({ loading: true }); load(); }} />;
  const d = state.data;
  if (d.blocked) return <div className="banner err"><Icon name="alert" />Your affiliate account is {d.status}. Contact <Link to="/affiliate/support">affiliate support</Link>.</div>;
  return d.joined ? <Joined data={d} /> : <Join data={d} onJoined={(x) => setState({ data: x })} />;
}

export default function AffiliateHub() {
  return <ToastProvider><div className="aff" style={{ background: 'transparent', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 20 }}><Hub /></div></ToastProvider>;
}
