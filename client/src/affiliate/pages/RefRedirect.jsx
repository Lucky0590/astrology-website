// /r/:code — affiliate link landing. Records the click, remembers the code for the
// cookie window, then sends the visitor to the page the link points at (J7).
import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { rememberRef } from '../api.js';

export default function RefRedirect() {
  const { code } = useParams();
  const nav = useNavigate();
  useEffect(() => {
    let done = false;
    const go = (to) => { if (!done) { done = true; nav(to, { replace: true }); } };
    fetch('/api/affiliate/track/click', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) })
      .then((r) => r.json())
      .then((d) => { if (d.ok) rememberRef(d.code, d.cookieDays); go(d.target || '/'); })
      .catch(() => go('/'));
    const t = setTimeout(() => go('/'), 4000);
    return () => clearTimeout(t);
  }, [code, nav]);
  return <div style={{ minHeight: '100vh', background: '#FFF8EA', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,system-ui,sans-serif', color: '#5E5873' }}>Opening…</div>;
}
