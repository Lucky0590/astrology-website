// F05 Referrals list (AFF-03): who signed up through which link, and whether they converted.
import React, { useState } from 'react';
import Layout from '../Layout.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Icon, PageSkeleton, useLoad } from '../ui.jsx';
import { count, date, download, inr, toCsv } from '../format.js';

const FILTERS = [['', 'All'], ['registered', 'Signed up'], ['converted', 'Converted'], ['expired', 'Window ended']];

function Body() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const { loading, error, data, reload } = useLoad(() => affApi('/referrals' + (status ? '?status=' + status : '')), [status]);
  const rows = (data || []).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()));
  const conv = rows.filter((r) => r.status === 'converted').length;
  const exportCsv = () => download('referrals.csv', toCsv(rows, [['name', 'Person'], [(r) => date(r.joinedAt), 'Joined'], ['link', 'Link'], ['status', 'Status'], [(r) => (r.firstPaidAt ? date(r.firstPaidAt) : ''), 'First paid'], ['spend', 'Spent (INR)'], ['earned', 'Your commission (INR)'], [(r) => date(r.expiresAt), 'Earning window ends']]));

  return <>
    <div className="page-h">
      <div><h1>Referrals</h1><p>People who signed up through your links. Names are shortened to protect their privacy.</p></div>
      <button className="btn btn-sm" onClick={exportCsv} disabled={!rows.length}><Icon name="download" size={16} />Export CSV</button>
    </div>
    <div className="card">
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="seg" role="group" aria-label="Filter by status">{FILTERS.map(([k, l]) => <button key={k} aria-pressed={status === k} onClick={() => setStatus(k)}>{l}</button>)}</div>
        <span className="spacer" />
        <label className="sr" htmlFor="ref-q">Search referrals</label>
        <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 12, top: 14, color: 'var(--icon)' }}><Icon name="search" size={16} /></span><input id="ref-q" className="input" style={{ paddingLeft: 36, width: 240 }} placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {loading && !data ? <PageSkeleton tiles={0} /> : error ? <ErrorState error={error} onRetry={reload} /> : rows.length ? <>
        <p className="faint" style={{ marginBottom: 10 }}>{count(rows.length)} people · {count(conv)} converted · they spent {inr(rows.reduce((s, r) => s + r.spend, 0), 0)}</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Person</th><th>Joined</th><th>Via link</th><th>Status</th><th>First paid</th><th className="r">They spent</th><th className="r">You earned</th><th>Earning until</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r._id}>
            <td><b>{r.name}</b></td><td>{date(r.joinedAt)}</td><td>{r.link}</td>
            <td>{r.expired ? <Badge status="expired" /> : <Badge status={r.status} />}</td>
            <td>{r.firstPaidAt ? date(r.firstPaidAt) : <span className="faint">Not yet</span>}</td>
            <td className="r num">{inr(r.spend, 0)}</td><td className="r num"><b>{inr(r.earned)}</b></td><td>{date(r.expiresAt)}</td>
          </tr>)}</tbody>
        </table></div>
      </> : <Empty icon="users" title={status || q ? 'No referrals match' : 'No referrals yet'}>{status || q ? 'Try another filter.' : 'Share your link from Links and codes. People who sign up through it appear here.'}</Empty>}
    </div>
    <div className="banner"><Icon name="info" /><div><b>When does someone count as converted?</b> When they make their first wallet recharge of the qualifying amount or their first shop order. Until then they show as Signed up.</div></div>
  </>;
}
export default function Referrals() { return <Layout><Body /></Layout>; }
