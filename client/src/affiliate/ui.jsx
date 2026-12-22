// Shared building blocks for the affiliate screens: icons, states, form fields, charts.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { inr, shortDate } from './format.js';

// ---------- Icons (1.8px line icons, same family as the website) ----------
const P = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  coins: 'M8 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM18.1 10.4A6 6 0 1 1 10.4 18M7 6h1v4M16.7 13.9l.7.7-2.8 2.8',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  bank: 'M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3',
  user: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  copy: 'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2ZM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4',
  plus: 'M12 5v14M5 12h14',
  check: 'M20 6 9 17l-5-5',
  x: 'M18 6 6 18M6 6l12 12',
  menu: 'M4 6h16M4 12h16M4 18h16',
  panel: 'M3 3h18v18H3zM9 3v18',
  moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
  arrow: 'M5 12h14M12 5l7 7-7 7',
  back: 'M19 12H5M12 19l-7-7 7-7',
  star: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-3.5-3.5',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01',
  alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01',
  wallet: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3',
  gift: 'M3 8h18v4H3zM12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
};
export function Icon({ name, size = 18, stroke = 'currentColor', ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {P[name].split(/(?=M)/).map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
export const Logo = () => <span className="logo"><Icon name="moon" size={20} stroke="var(--art)" /></span>;

// ---------- Toasts ----------
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const t = useRef();
  const show = useCallback((m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(''), 3000); }, []);
  useEffect(() => () => clearTimeout(t.current), []);
  return <ToastCtx.Provider value={show}>{children}{msg ? <div className="toast" role="status">{msg}</div> : null}</ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

// ---------- Data loading ----------
export function useLoad(fn, deps = []) {
  const [state, set] = useState({ loading: true, error: null, data: null });
  const [n, reload] = useState(0);
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => live && set({ loading: false, error: null, data }), (error) => live && set({ loading: false, error, data: null }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: () => reload((x) => x + 1) };
}

export const Skeleton = ({ h = 18, w = '100%', style }) => <div className="skel" style={{ height: h, width: w, ...style }} />;
export function PageSkeleton({ tiles = 4 }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      <Skeleton h={36} w="40%" />
      <div className="grid g4">{Array.from({ length: tiles }, (_, i) => <Skeleton key={i} h={104} style={{ borderRadius: 20 }} />)}</div>
      <Skeleton h={280} style={{ borderRadius: 20 }} />
    </div>
  );
}
export function ErrorState({ error, onRetry }) {
  return (
    <div className="banner err" role="alert">
      <Icon name="alert" />
      <div style={{ flex: 1 }}><b>We could not load this page.</b><div>{error?.message || 'Please try again.'}</div></div>
      {onRetry ? <button className="btn btn-sm" onClick={onRetry}>Try again</button> : null}
    </div>
  );
}
export function Empty({ icon = 'info', title, children, action }) {
  return (
    <div className="empty">
      <span className="ring"><Icon name={icon} size={26} /></span>
      <b style={{ color: 'var(--ink)', fontSize: 16 }}>{title}</b>
      {children ? <div style={{ maxWidth: 420 }}>{children}</div> : null}
      {action}
    </div>
  );
}

// ---------- Modal ----------
export function Modal({ title, children, onClose, actions, labelledBy = 'modal-title' }) {
  const ref = useRef();
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current?.querySelector('input,select,textarea,button');
    el?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <div className="row"><h2 id={labelledBy} style={{ flex: 1 }}>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        {children}
        {actions ? <div className="row" style={{ justifyContent: 'flex-end' }}>{actions}</div> : null}
      </div>
    </div>
  );
}

// ---------- Form field ----------
export function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children, { id, 'aria-invalid': error ? 'true' : 'false', 'aria-describedby': error ? id + '-err' : hint ? id + '-hint' : undefined })}
      {error ? <span className="err" id={id + '-err'}>{error}</span> : hint ? <span className="hint" id={id + '-hint'}>{hint}</span> : null}
    </div>
  );
}

// ---------- Status badges (always text + colour, never colour alone) ----------
const STATUS = {
  pending: ['Pending', 'b-warn'], available: ['Available', 'b-ok'], reversed: ['Reversed', 'b-err'],
  requested: ['Requested', 'b-warn'], approved: ['Approved', 'b-info'], paid: ['Paid', 'b-ok'], rejected: ['Rejected', 'b-err'],
  registered: ['Signed up', 'b-info'], converted: ['Converted', 'b-ok'], expired: ['Window ended', 'b-mute'],
  active: ['Active', 'b-ok'], suspended: ['Suspended', 'b-err'],
  not_submitted: ['Not added', 'b-mute'], submitted: ['In review', 'b-warn'], verified: ['Verified', 'b-ok'],
  open: ['Open', 'b-warn'], answered: ['Answered', 'b-info'], closed: ['Closed', 'b-mute'],
};
export const Badge = ({ status, label }) => { const [l, c] = STATUS[status] || [status, 'b-mute']; return <span className={'badge ' + c}>{label || l}</span>; };
export const KIND = { first_recharge: 'First recharge bonus', recharge: 'Wallet recharge', order: 'Shop order', adjustment: 'Adjustment' };

export function Stat({ label, value, delta, hint, hero, icon }) {
  return (
    <div className={'stat' + (hero ? ' feature' : '')}>
      <span className="label">{icon ? <Icon name={icon} size={16} stroke="var(--icon)" /> : null}{label}</span>
      <span className="value">{value}</span>
      {delta != null ? <span className={'delta ' + (delta >= 0 ? 'up' : 'down')}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}% <span className="faint" style={{ fontWeight: 500 }}>vs previous 30 days</span></span> : null}
      {hint ? <span className="faint">{hint}</span> : null}
    </div>
  );
}

// ---------- Charts: one series, one axis, hover tooltip, table view ----------
function niceMax(v) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

export function TimeChart({ data, kind = 'bar', format = (v) => v, label, height = 220 }) {
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const W = 720, H = height, L = 44, R = 8, T = 10, B = 26;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const iw = W - L - R, ih = H - T - B, step = iw / Math.max(data.length, 1);
  const x = (i) => L + step * i + step / 2, y = (v) => T + ih - (v / max) * ih;
  const ticks = [0, max / 2, max];
  const every = Math.ceil(data.length / 8);
  const pts = data.map((d, i) => [x(i), y(d.value)]);
  const area = pts.length ? `M${pts[0][0]},${T + ih} ` + pts.map((p) => `L${p[0]},${p[1]}`).join(' ') + ` L${pts[pts.length - 1][0]},${T + ih} Z` : '';
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(data.length - 1, Math.floor((px - L) / step)));
    setHover(i);
  };
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="chart">
      <div className="row" style={{ marginBottom: 8 }}>
        <span className="faint">{label} · total <b className="num" style={{ color: 'var(--ink)' }}>{format(total)}</b></span>
        <span className="spacer" />
        <button className="btn btn-ghost btn-sm no-print" onClick={() => setTable((t) => !t)} aria-pressed={table}>{table ? 'Show chart' : 'Show table'}</button>
      </div>
      {table ? (
        <div className="table-wrap" style={{ maxHeight: H + 40, overflowY: 'auto' }}>
          <table><thead><tr><th>Date</th><th className="r">{label}</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.date}><td>{shortDate(d.date)}</td><td className="r num">{format(d.value)}</td></tr>)}</tbody></table>
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} by day, ${data.length} days, total ${format(total)}`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} style={{ cursor: 'crosshair' }}>
            {ticks.map((t) => <g key={t}><line className="grid-l" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="axis-t" x={L - 8} y={y(t) + 4} textAnchor="end">{format(t)}</text></g>)}
            {data.map((d, i) => (i % every === 0 ? <text key={d.date} className="axis-t" x={x(i)} y={H - 6} textAnchor="middle">{shortDate(d.date)}</text> : null))}
            {kind === 'bar'
              ? data.map((d, i) => {
                  const bw = Math.max(2, step - 2), h = Math.max(d.value > 0 ? 2 : 0, T + ih - y(d.value));
                  return <path key={d.date} d={roundTop(x(i) - bw / 2, T + ih - h, bw, h, Math.min(4, bw / 2))} fill="var(--mark)" opacity={hover == null || hover === i ? 1 : 0.45} />;
                })
              : <>
                  <path d={area} fill="rgba(201,150,46,0.14)" />
                  <path d={pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ')} fill="none" stroke="var(--mark)" strokeWidth="2" strokeLinejoin="round" />
                </>}
            {hover != null ? <>
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={T + ih} stroke="var(--faint)" strokeDasharray="3 3" />
              {kind === 'line' ? <circle cx={x(hover)} cy={y(data[hover].value)} r="5" fill="var(--mark)" stroke="#fff" strokeWidth="2" /> : null}
            </> : null}
          </svg>
          {hover != null ? <div className="tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(data[hover].value) / H) * 100}%` }}><b className="num">{format(data[hover].value)}</b>{shortDate(data[hover].date)}</div> : null}
        </div>
      )}
    </div>
  );
}
function roundTop(x, y, w, h, r) {
  if (h <= 0) return '';
  r = Math.min(r, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

export function Funnel({ steps }) {
  const max = Math.max(...steps.map((s) => s.value), 1);
  return (
    <div className="funnel" role="list">
      {steps.map((s) => (
        <div className="f-row" role="listitem" key={s.label}>
          <span style={{ fontWeight: 600 }}>{s.label}</span>
          <span className="f-bar" aria-hidden="true"><i style={{ width: `${(s.value / max) * 100}%` }} /></span>
          <span className="num" style={{ textAlign: 'right' }}><b>{s.display ?? s.value.toLocaleString('en-IN')}</b>{s.rate != null ? <span className="faint"> · {s.rate}%</span> : null}</span>
        </div>
      ))}
    </div>
  );
}

export const money = (v) => inr(v, 0);
