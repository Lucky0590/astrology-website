// F01 Programme landing and registration (AUTH-06).
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicShell } from '../Layout.jsx';
import { affApi, getToken, setToken } from '../api.js';
import { Icon, Logo, Field } from '../ui.jsx';
import { inr } from '../format.js';

const FALLBACK = { rechargePct: 10, orderPct: 5, firstRechargeBonus: 50, firstRechargeMin: 100, windowMonths: 12, cookieDays: 30, holdDays: 7, minWithdrawal: 500, tiers: [{ name: 'Bronze', minConversions: 0, bonusPct: 0 }, { name: 'Silver', minConversions: 10, bonusPct: 2 }, { name: 'Gold', minConversions: 30, bonusPct: 5 }], autoApprove: true };
const TYPES = [['influencer', 'Creator or influencer'], ['astrologer', 'Astrologer on the platform'], ['user', 'User who refers friends'], ['business', 'Business or community'], ['other', 'Other']];
const AUD = ['Under 10k', '10k to 50k', '50k to 2 lakh', 'Over 2 lakh'];

export function PublicHeader({ right }) {
  return (
    <header className="aff-pub-head">
      <div className="in">
        <Link to="/affiliate" className="aff-brand" style={{ padding: 0 }}><Logo /><span><b>[Brand name]</b><small>Affiliate programme</small></span></Link>
        <span className="spacer" />
        {right}
      </div>
    </header>
  );
}

function Mandala({ size = 520, style }) {
  const rings = [0.98, 0.78, 0.58, 0.38];
  return (
    <svg className="mandala" width={size} height={size} viewBox="-100 -100 200 200" style={style} aria-hidden="true">
      {rings.map((r) => <circle key={r} r={r * 100} fill="none" stroke="var(--art)" strokeWidth="0.5" opacity="0.6" />)}
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <line key={i} x1={Math.cos(a) * 38} y1={Math.sin(a) * 38} x2={Math.cos(a) * 98} y2={Math.sin(a) * 98} stroke="var(--art)" strokeWidth="0.4" opacity="0.5" />; })}
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <circle key={'p' + i} cx={Math.cos(a) * 68} cy={Math.sin(a) * 68} r="9" fill="none" stroke="var(--art)" strokeWidth="0.5" opacity="0.7" />; })}
    </svg>
  );
}

export default function Landing() {
  const nav = useNavigate();
  const [p, setP] = useState(FALLBACK);
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', type: 'influencer', channel: '', audience: '10k to 50k', agree: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [showPw, setShowPw] = useState(false);
  const signedIn = !!getToken();

  useEffect(() => { affApi('/programme').then(setP, () => {}); }, []);
  const set = (k) => (e) => { const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; setF((x) => ({ ...x, [k]: k === 'phone' ? v.replace(/\D/g, '').slice(0, 10) : v })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    setFormErr('');
    const errs = {};
    if (f.name.trim().length < 2) errs.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) errs.email = 'Enter a valid email address';
    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) errs.phone = 'Enter a 10-digit Indian mobile number';
    if (f.password.length < 8 || !/\d/.test(f.password) || !/[A-Za-z]/.test(f.password)) errs.password = 'Use at least 8 characters with a letter and a number';
    if (!f.agree) errs.agree = 'Accept the affiliate terms to continue';
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById('reg-' + Object.keys(errs)[0])?.focus(); return; }
    setBusy(true);
    try {
      const r = await affApi('/auth/register', { method: 'POST', body: { ...f, origin: window.location.origin } });
      setToken(r.token);
      nav('/affiliate/dashboard?welcome=1');
    } catch (err) {
      setErrors(err.fields || {}); setFormErr(err.message);
    } finally { setBusy(false); }
  };

  const example = 1000;
  return (
    <PublicShell>
      <PublicHeader right={<>
        <Link to="/" className="btn btn-ghost btn-sm">Back to website</Link>
        {signedIn ? <Link to="/affiliate/dashboard" className="btn btn-gold btn-sm">Open dashboard</Link> : <>
          <Link to="/affiliate/sign-in" className="btn btn-sm">Sign in</Link>
          <a href="#join" className="btn btn-gold btn-sm">Join free</a>
        </>}
      </>} />

      <section style={{ position: 'relative', overflow: 'hidden' }}>
        <Mandala style={{ right: -160, top: -120 }} />
        <div className="wrap hero">
          <div className="stack" style={{ gap: 20 }}>
            <span className="eyebrow"><Icon name="star" size={14} />For creators, astrologers and loyal users</span>
            <h1>Share the stars.<br /><em>Earn on every recharge.</em></h1>
            <p className="muted" style={{ fontSize: 18, maxWidth: 560 }}>
              Get your own link and code. When someone signs up through you, you earn {p.rechargePct}% of every wallet recharge and {p.orderPct}% of shop orders for {p.windowMonths} months, plus {inr(p.firstRechargeBonus)} when they make their first recharge.
            </p>
            <div className="row">
              <a href="#join" className="btn btn-gold">Become an affiliate <Icon name="arrow" size={16} /></a>
              <a href="#how" className="btn">How it works</a>
            </div>
            <div className="row" style={{ gap: 28, marginTop: 8 }}>
              {[[p.rechargePct + '%', 'on recharges'], [inr(p.firstRechargeBonus), 'first recharge bonus'], [p.windowMonths + ' months', 'earning window'], [inr(p.minWithdrawal), 'minimum payout']].map(([v, l]) => (
                <div key={l}><div style={{ fontFamily: 'var(--serif)', fontSize: 26, fontWeight: 700 }}>{v}</div><div className="faint">{l}</div></div>
              ))}
            </div>
          </div>
          <div className="card" style={{ boxShadow: '0 30px 60px var(--shadow)', position: 'relative' }}>
            <div className="row" style={{ marginBottom: 12 }}><span className="avatar">AR</span><div><b>Ananya's link this month</b><div className="faint">Example dashboard</div></div></div>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[['Clicks', '880'], ['Sign-ups', '17'], ['Converted', '11'], ['Earned', '₹1,785']].map(([l, v]) => <div key={l} className="stat" style={{ padding: 14 }}><span className="label">{l}</span><span className="value" style={{ fontSize: 22 }}>{v}</span></div>)}
            </div>
            <div className="copybox" style={{ marginTop: 14 }}><code>{window.location.host}/r/ANANYA</code><span className="btn btn-gold btn-sm" aria-hidden="true">Copy</span></div>
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <h2>How it works</h2>
          <p className="muted" style={{ marginBottom: 32 }}>Four steps from sign-up to money in your bank.</p>
          <div className="grid g4" style={{ gap: 24 }}>
            {[
              ['Join in two minutes', `Sign up with your email. ${p.autoApprove ? 'Your link works straight away.' : 'We review new partners within 2 working days.'}`],
              ['Share your link or code', 'Make a link for each channel, a QR code for posters, and see which one works best.'],
              ['Your referrals pay', `A person counts as yours when they sign up within ${p.cookieDays} days of tapping your link. You earn on what they pay for ${p.windowMonths} months.`],
              ['Withdraw to your bank', `Commission becomes available after a ${p.holdDays}-day refund window. Withdraw from ${inr(p.minWithdrawal)} once your PAN and bank are verified.`],
            ].map(([t, d], i) => <div key={t} className="card stepcard"><span className="n">{i + 1}</span><h3 style={{ marginBottom: 6 }}>{t}</h3><p className="muted">{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 style={{ marginBottom: 4 }}>What you earn</h2>
            <p className="muted" style={{ marginBottom: 16 }}>Rates are set by the platform and shown in your dashboard. Higher tiers add a bonus on recharges and orders.</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th>When your referral…</th><th className="r">You earn</th><th className="r">On {inr(example)}</th></tr></thead>
                <tbody>
                  <tr><td>Makes a first recharge of {inr(p.firstRechargeMin)} or more</td><td className="r">{inr(p.firstRechargeBonus)} bonus</td><td className="r num">{inr(p.firstRechargeBonus)}</td></tr>
                  <tr><td>Recharges their wallet (for chats, calls, video, puja)</td><td className="r">{p.rechargePct}%</td><td className="r num">{inr((example * p.rechargePct) / 100)}</td></tr>
                  <tr><td>Buys from the shop (excluding shipping)</td><td className="r">{p.orderPct}%</td><td className="r num">{inr((example * p.orderPct) / 100)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <h2 style={{ marginBottom: 4 }}>Tiers</h2>
            <p className="muted" style={{ marginBottom: 16 }}>Based on converted referrals in the last 30 days.</p>
            <div className="stack" style={{ gap: 10 }}>
              {p.tiers.map((t, i) => (
                <div key={t.name} className="row" style={{ padding: '12px 14px', borderRadius: 14, background: i === p.tiers.length - 1 ? 'var(--gold-tint)' : 'var(--surface2)', border: '1px solid var(--line2)' }}>
                  <Icon name="star" stroke="var(--icon)" />
                  <b style={{ flex: 1 }}>{t.name}</b>
                  <span className="faint">{t.minConversions ? t.minConversions + '+ conversions' : 'Start here'}</span>
                  <b className="num" style={{ minWidth: 48, textAlign: 'right' }}>+{t.bonusPct}%</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Who can join</h2>
          <div className="grid g3" style={{ marginTop: 20 }}>
            {[['mic', 'Creators and influencers', 'YouTube, Instagram, podcasts, blogs and WhatsApp communities about astrology, spirituality and wellness.'], ['star', 'Astrologers', 'Already consulting here? Bring your own followers and earn on their recharges as well as your session earnings.'], ['gift', 'Users', 'Love the app? Go beyond Give ₹100, Get ₹100 and earn a share of everything your friends spend.']].map(([i, t, d]) => (
              <div className="card" key={t}><span className="ring" style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--gold-tint)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}><Icon name={i} stroke="var(--icon)" size={22} /></span><h3 style={{ marginBottom: 6 }}>{t}</h3><p className="muted">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="join">
        <div className="wrap split" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2>Create your affiliate account</h2>
            <p className="muted" style={{ margin: '4px 0 18px' }}>Already have one? <Link to="/affiliate/sign-in">Sign in</Link></p>
            {formErr ? <div className="banner err" role="alert" style={{ marginBottom: 14 }}><Icon name="alert" />{formErr}</div> : null}
            <form className="stack" onSubmit={submit} noValidate>
              <div className="grid g2" style={{ gap: 14 }}>
                <Field id="reg-name" label="Full name" error={errors.name}><input className="input" value={f.name} onChange={set('name')} autoComplete="name" /></Field>
                <Field id="reg-email" label="Email" error={errors.email}><input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
                <Field id="reg-phone" label="Mobile (optional)" error={errors.phone} hint="For payout alerts"><input className="input" inputMode="numeric" value={f.phone} onChange={set('phone')} autoComplete="tel-national" placeholder="98765 43210" /></Field>
                <Field id="reg-password" label="Password" error={errors.password} hint="8+ characters with a letter and a number">
                  <input className="input" type={showPw ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete="new-password" />
                </Field>
              </div>
              <label className="check" style={{ marginTop: -6 }}><input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} />Show password</label>
              <div className="field">
                <span className="lbl" id="type-l">I am a</span>
                <div className="chips" role="group" aria-labelledby="type-l">{TYPES.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={f.type === k} onClick={() => setF((x) => ({ ...x, type: k }))}>{l}</button>)}</div>
              </div>
              <div className="grid g2" style={{ gap: 14 }}>
                <Field id="reg-channel" label="Main channel or website (optional)"><input className="input" value={f.channel} onChange={set('channel')} placeholder="youtube.com/@yourchannel" /></Field>
                <Field id="reg-aud" label="Audience size"><select className="input" value={f.audience} onChange={set('audience')}>{AUD.map((a) => <option key={a}>{a}</option>)}</select></Field>
              </div>
              <label className="check"><input id="reg-agree" type="checkbox" checked={f.agree} onChange={set('agree')} aria-invalid={errors.agree ? 'true' : 'false'} /><span>I agree to the <Link to="/legal">affiliate terms</Link>, including no paid ads on the brand name, no spam, and no self-referrals.</span></label>
              {errors.agree ? <span className="err">{errors.agree}</span> : null}
              <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Creating your account…' : 'Create account and get my link'}</button>
            </form>
          </div>
          <div className="card">
            <h2 style={{ marginBottom: 8 }}>Questions</h2>
            {[
              ['When does a referral count?', `When a person taps your link and creates an account within ${p.cookieDays} days. The first affiliate link they used is the one that counts. You cannot refer yourself.`],
              ['How long do I earn?', `For ${p.windowMonths} months from the day your referral signs up.`],
              ['When can I withdraw?', `Commission is pending for ${p.holdDays} days in case of a refund, then it becomes available. Withdraw from ${inr(p.minWithdrawal)} to a verified bank account. TDS is deducted as per Indian tax law.`],
              ['Do I need approval?', p.autoApprove ? 'No. Your link works as soon as you sign up. We verify your PAN and bank account before your first payout.' : 'Yes. We review new partners within 2 working days, and verify PAN and bank before your first payout.'],
              ['I already refer friends with Give ₹100, Get ₹100.', 'That stays as it is and pays into your wallet. The affiliate programme is separate, pays cash to your bank, and suits people who share with a bigger audience.'],
            ].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </div>
      </section>
      <footer style={{ borderTop: '1px solid var(--line)', background: '#FFF0CC', padding: '24px 0' }}>
        <div className="wrap row"><span className="faint">© 2026 [Brand name] affiliate programme. Rates shown are working assumptions until the client confirms them.</span><span className="spacer" /><Link to="/legal">Terms</Link><Link to="/help">Help</Link></div>
      </footer>
    </PublicShell>
  );
}
