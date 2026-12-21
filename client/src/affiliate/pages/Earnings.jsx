// F06 Earnings and commission history (AFF-04).
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../Layout.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Icon, KIND, PageSkeleton, Stat, useLoad } from '../ui.jsx';
import { date, download, inr, toCsv } from '../format.js';

function Body() {
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const qs = new URLSearchParams(Object.entries({ status, kind }).filter(([, v]) => v)).toString();
  const { loading, error, data, reload } = useLoad(() => affApi('/commissions' + (qs ? '?' + qs : '')), [qs]);
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const b = data.balances, rows = data.rows;
  const exportCsv = () => download('commission.csv', toCsv(rows, [[(c) => date(c.at), 'Date'], ['referral', 'Referral'], [(c) => KIND[c.kind], 'Type'], ['base', 'Paid by referral (INR)'], [(c) => (c.rate ? c.rate + '%' : 'Flat'), 'Rate'], ['amount', 'Commission (INR)'], ['status', 'Status'], [(c) => date(c.availableAt), 'Available from']]));

  return <>
    <div className="page-h">
      <div><h1>Earnings and commission</h1><p>Every payment your referrals made, and what you earned on it.</p></div>
      <div className="row"><button className="btn btn-sm" onClick={exportCsv} disabled={!rows.length}><Icon name="download" size={16} />Export CSV</button><Link to="/affiliate/withdrawals" className="btn btn-gold btn-sm">Withdraw</Link></div>
    </div>
    <div className="grid g4">
      <Stat hero icon="wallet" label="Available" value={inr(b.available)} hint="Ready to withdraw" />
      <Stat icon="clock" label="Pending" value={inr(b.pending)} hint="In the refund hold" />
      <Stat icon="bank" label="Paid out" value={inr(b.paid)} hint={b.inProcess ? inr(b.inProcess) + ' in process' : 'All time'} />
      <Stat icon="coins" label="Lifetime earned" value={inr(b.lifetime)} hint={b.reversed ? inr(b.reversed) + ' reversed after refunds' : 'Before TDS'} />
    </div>
    <div className="card">
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="seg" role="group" aria-label="Filter by status">{[['', 'All'], ['pending', 'Pending'], ['available', 'Available'], ['reversed', 'Reversed']].map(([k, l]) => <button key={k} aria-pressed={status === k} onClick={() => setStatus(k)}>{l}</button>)}</div>
        <span className="spacer" />
        <label className="sr" htmlFor="kind">Type</label>
        <select id="kind" className="input" style={{ width: 220 }} value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All types</option>{Object.entries(KIND).filter(([k]) => k !== 'adjustment').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      {rows.length ? <div className="table-wrap"><table>
        <thead><tr><th>Date</th><th>Referral</th><th>Type</th><th className="r">They paid</th><th className="r">Rate</th><th className="r">You earn</th><th>Status</th><th>Available from</th></tr></thead>
        <tbody>{rows.map((c) => <tr key={c._id}>
          <td>{date(c.at)}</td><td><b>{c.referral}</b></td><td>{KIND[c.kind]}{c.note && c.status === 'reversed' ? <div className="faint">{c.note}</div> : null}</td>
          <td className="r num">{inr(c.base, 0)}</td><td className="r num">{c.rate ? c.rate + '%' : 'Flat'}</td>
          <td className="r num"><b style={{ textDecoration: c.status === 'reversed' ? 'line-through' : 'none' }}>{inr(c.amount)}</b></td>
          <td><Badge status={c.status} /></td><td>{c.status === 'pending' ? date(c.availableAt) : '—'}</td>
        </tr>)}</tbody>
      </table></div> : <Empty icon="coins" title="Nothing here yet">When your referrals recharge or buy, your commission shows here.</Empty>}
    </div>
    <div className="banner"><Icon name="info" /><div>Commission is <b>pending</b> during the refund window, then <b>available</b>. If a payment is refunded, its commission is <b>reversed</b>. Rates include your tier bonus at the time of the payment.</div></div>
  </>;
}
export default function Earnings() { return <Layout><Body /></Layout>; }
