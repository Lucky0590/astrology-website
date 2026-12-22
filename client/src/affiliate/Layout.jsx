// Signed-in shell for the affiliate dashboard: collapsible left sidebar (drawer on
// phones), top bar with account, and a guard that sends signed-out visitors to sign in.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import './affiliate.css';
import { affApi, getToken, setToken } from './api.js';
import { Icon, Logo, ToastProvider, PageSkeleton, ErrorState, Badge } from './ui.jsx';
import { initials } from './format.js';

const MeCtx = createContext(null);
export const useMe = () => useContext(MeCtx);

export const NAV = [
  ['/affiliate/dashboard', 'Dashboard', 'home'],
  ['/affiliate/links', 'Links and codes', 'link'],
  ['/affiliate/referrals', 'Referrals', 'users'],
  ['/affiliate/earnings', 'Earnings and commission', 'coins'],
  ['/affiliate/reports', 'Reports', 'chart'],
  ['/affiliate/withdrawals', 'Withdrawals', 'bank'],
  ['/affiliate/profile', 'Profile and bank', 'user'],
  ['/affiliate/support', 'Support', 'help'],
];

export function PublicShell({ children }) {
  return <ToastProvider><div className="aff">{children}</div></ToastProvider>;
}

export default function AffiliateLayout({ children }) {
  const loc = useLocation();
  const nav = useNavigate();
  const [me, setMe] = useState(null);
  const [error, setError] = useState(null);
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('aff-side') === 'collapsed'; } catch (e) { return false; } });
  const [open, setOpen] = useState(false);
  const token = getToken();

  const load = () => affApi('/me').then(setMe, (e) => (e.status === 401 ? nav('/affiliate/sign-in?expired=1&next=' + encodeURIComponent(loc.pathname), { replace: true }) : setError(e)));
  useEffect(() => { if (token) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [token]);
  useEffect(() => setOpen(false), [loc.pathname]);

  if (!token) return <Navigate to={'/affiliate/sign-in?next=' + encodeURIComponent(loc.pathname)} replace />;
  const toggle = () => { const c = !collapsed; setCollapsed(c); try { localStorage.setItem('aff-side', c ? 'collapsed' : 'open'); } catch (e) { /* ignore */ } };
  const signOut = () => { setToken(null); nav('/affiliate/sign-in', { replace: true }); };

  return (
    <ToastProvider>
      <div className="aff">
        <div className={'aff-shell' + (collapsed ? ' collapsed' : '') + (open ? ' open' : '')}>
          <div className="aff-scrim" onClick={() => setOpen(false)} />
          <aside className="aff-side" aria-label="Affiliate menu">
            <Link to="/affiliate/dashboard" className="aff-brand"><Logo /><span><b>[Brand name]</b><small>Affiliate partner</small></span></Link>
            <nav className="aff-nav" aria-label="Affiliate sections" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {NAV.map(([to, label, icon]) => (
                <NavLink key={to} to={to} title={collapsed ? label : undefined} aria-current={loc.pathname === to ? 'page' : undefined}>
                  <Icon name={icon} size={19} /><span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="side-foot aff-nav">
              <Link to={me?.userId ? "/account/affiliate" : "/"}><Icon name="back" size={19} /><span>{me?.userId ? "Back to my account" : "Back to website"}</span></Link>
              <a href="#signout" onClick={(e) => { e.preventDefault(); signOut(); }}><Icon name="logout" size={19} /><span>Sign out</span></a>
            </div>
          </aside>
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <header className="aff-top">
              <button className="icon-btn burger" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
              <button className="icon-btn collapse-btn" onClick={toggle} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} aria-pressed={collapsed}><Icon name="panel" /></button>
              <span className="spacer" />
              {me ? <>
                <Link to="/affiliate/links" className="btn btn-sm" style={{ display: 'inline-flex' }}><Icon name="share" size={16} />Code <b style={{ fontFamily: 'ui-monospace,monospace' }}>{me.code}</b></Link>
                {me.status !== 'active' ? <Badge status={me.status} /> : null}
                <Link to="/affiliate/profile" aria-label={'Profile, ' + me.name} className="row" style={{ gap: 10, color: 'var(--ink)', textDecoration: 'none' }}>
                  <span className="avatar">{initials(me.name)}</span>
                  <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }} className="hide-sm"><b style={{ fontSize: 14 }}>{me.name}</b><span className="faint" style={{ textTransform: 'capitalize' }}>{me.type}</span></span>
                </Link>
              </> : null}
            </header>
            <main className="aff-main" id="main">
              {error ? <ErrorState error={error} onRetry={() => { setError(null); load(); }} /> : !me ? <PageSkeleton /> : (
                <MeCtx.Provider value={{ me, setMe, refresh: load }}>
                  {me.status === 'pending' ? <div className="banner warn"><Icon name="clock" /><div><b>Your application is being reviewed.</b> You can explore the dashboard; links start tracking once an admin approves your account, usually within 2 working days.</div></div> : null}
                  {children}
                </MeCtx.Provider>
              )}
            </main>
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}
