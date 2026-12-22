// F02 continued: set a new password from the emailed reset link.
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicShell } from '../Layout.jsx';
import { PublicHeader } from './Landing.jsx';
import { affApi, setToken } from '../api.js';
import { Field, Icon } from '../ui.jsx';

export default function Reset() {
  const [q] = useSearchParams();
  const nav = useNavigate();
  const [f, setF] = useState({ password: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const token = q.get('token');
  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) { setErrs({ confirm: 'Passwords do not match' }); return; }
    setBusy(true); setErrs({});
    try { const r = await affApi('/auth/reset', { method: 'POST', body: { token, password: f.password } }); setToken(r.token); nav('/affiliate/dashboard', { replace: true }); }
    catch (x) { setErrs(x.fields || { form: x.message }); }
    finally { setBusy(false); }
  };
  const on = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs({}); };
  return (
    <PublicShell>
      <PublicHeader right={<Link to="/affiliate/sign-in" className="btn btn-sm">Sign in</Link>} />
      <div className="wrap" style={{ padding: '56px 24px' }}>
        <div className="card auth-card">
          <h1 style={{ fontSize: 28 }}>Set a new password</h1>
          <p className="muted" style={{ margin: '6px 0 18px' }}>Choose a password you have not used here before. Other devices will be signed out.</p>
          {!token ? <div className="banner err" role="alert"><Icon name="alert" />This link is incomplete. Ask for a new one from the sign-in page.</div> : (
            <form className="stack" onSubmit={submit} noValidate>
              {errs.form ? <div className="banner err" role="alert"><Icon name="alert" /><div>{errs.form} <Link to="/affiliate/sign-in">Back to sign in</Link></div></div> : null}
              <Field id="rs-pw" label="New password" error={errs.password} hint="8+ characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" value={f.password} onChange={on('password')} /></Field>
              <Field id="rs-conf" label="Confirm new password" error={errs.confirm}><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={on('confirm')} /></Field>
              <button className="btn btn-gold btn-block" disabled={busy || !f.password}>{busy ? 'Saving…' : 'Save and sign in'}</button>
            </form>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
