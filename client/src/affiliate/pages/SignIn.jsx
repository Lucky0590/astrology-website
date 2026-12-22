// F02 Sign in and forgot password (AUTH-06).
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicShell } from '../Layout.jsx';
import { PublicHeader } from './Landing.jsx';
import { affApi, setToken } from '../api.js';
import { Field, Icon } from '../ui.jsx';

const DEMO = { email: 'demo.affiliate@example.com', password: 'Affiliate@2026' };

export default function SignIn() {
  const [q] = useSearchParams();
  const nav = useNavigate();
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(q.get('expired') ? { t: 'warn', m: 'Your session has expired. Please sign in again.' } : null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const next = q.get('next') && q.get('next').startsWith('/affiliate/') ? q.get('next') : '/affiliate/dashboard';

  const signIn = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.email.trim()) errs.email = 'Enter your email';
    if (!f.password) errs.password = 'Enter your password';
    setErrors(errs); setMsg(null);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { const r = await affApi('/auth/login', { method: 'POST', body: f }); setToken(r.token); nav(next, { replace: true }); }
    catch (err) { setMsg({ t: 'err', m: err.message }); }
    finally { setBusy(false); }
  };
  const forgot = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) { setErrors({ email: 'Enter the email you signed up with' }); return; }
    setBusy(true);
    try { const r = await affApi('/auth/forgot', { method: 'POST', body: { email: f.email, origin: window.location.origin } }); setMsg({ t: 'ok', m: r.message, demoLink: r.demoLink, demo: r.emailMode === 'demo' }); }
    catch (err) { setMsg({ t: 'err', m: err.message }); }
    finally { setBusy(false); }
  };
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  return (
    <PublicShell>
      <PublicHeader right={<><Link to="/affiliate" className="btn btn-ghost btn-sm">About the programme</Link><Link to="/affiliate#join" className="btn btn-gold btn-sm">Join free</Link></>} />
      <div className="wrap" style={{ padding: '56px 24px' }}>
        <div className="card auth-card">
          <h1 style={{ fontSize: 28 }}>{mode === 'in' ? 'Affiliate sign in' : 'Reset your password'}</h1>
          <p className="muted" style={{ margin: '6px 0 18px' }}>{mode === 'in' ? 'Track your links, referrals and payouts.' : 'We will email you a link to set a new password.'}</p>
          {msg ? <div className={'banner ' + msg.t} role={msg.t === 'err' ? 'alert' : 'status'} style={{ marginBottom: 14 }}><Icon name={msg.t === 'ok' ? 'check' : 'alert'} /><div>{msg.m}
            {msg.demoLink ? <div style={{ marginTop: 6 }}><b>Demo:</b> no email service is connected yet, so here is the link the email would contain. <a href={msg.demoLink.replace(window.location.origin, '')}>Open reset link</a></div>
              : msg.demo ? <div className="faint" style={{ marginTop: 6 }}>Demo: no email service is connected yet. For sample accounts the link shows here; real accounts get it by email once the service is set up.</div> : null}</div></div> : null}
          <form className="stack" onSubmit={mode === 'in' ? signIn : forgot} noValidate>
            <Field id="si-email" label="Email" error={errors.email}><input className="input" type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
            {mode === 'in' ? <>
              <Field id="si-pw" label="Password" error={errors.password}><input className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={f.password} onChange={set('password')} /></Field>
              <div className="row"><label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label><span className="spacer" /><button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('forgot'); setMsg(null); }}>Forgot password?</button></div>
              <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            </> : <>
              <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setMode('in'); setMsg(null); }}><Icon name="back" size={16} />Back to sign in</button>
            </>}
          </form>
          <div className="banner" style={{ marginTop: 18 }}>
            <Icon name="info" />
            <div style={{ flex: 1 }}><b>Demo account</b><div className="faint">{DEMO.email} · {DEMO.password}</div></div>
            <button type="button" className="btn btn-sm" onClick={() => { setMode('in'); setF(DEMO); setErrors({}); }}>Fill in</button>
          </div>
          <p className="faint" style={{ marginTop: 16, textAlign: 'center' }}>New here? <Link to="/affiliate#join">Create an affiliate account</Link></p>
        </div>
      </div>
    </PublicShell>
  );
}
