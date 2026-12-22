// F07 Performance reports (AFF-05): funnel, trends and per-link performance over a chosen range.
import React, { useState } from 'react';
import Layout from '../Layout.jsx';
import { affApi } from '../api.js';
import { ErrorState, Funnel, Icon, KIND, PageSkeleton, Stat, TimeChart, useLoad } from '../ui.jsx';
import { count, download, inr, pct, toCsv } from '../format.js';

const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '12 months']];

function Body() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState('earnings');
  const { loading, error, data: d, reload } = useLoad(() => affApi('/reports?days=' + days), [days]);
  const t = d?.totals;
  const exportCsv = () => download(`links-${days}d.csv`, toCsv(d.byLink, [['name', 'Link'], ['slug', 'Code'], ['clicks', 'Clicks'], ['signups', 'Sign-ups'], ['conversions', 'Converted'], ['conversionRate', 'Conversion rate %'], ['earnings', 'Earned (INR)']]));
  const series = { earnings: ['earningsSeries', 'Commission', (v) => inr(v, 0), 'bar'], clicks: ['clicksSeries', 'Clicks', (v) => count(Math.round(v)), 'line'], signups: ['signupSeries', 'Sign-ups', (v) => count(Math.round(v)), 'bar'] }[metric];

  return <>
    <div className="page-h">
      <div><h1>Reports</h1><p>See what is working, by day and by link.</p></div>
      <div className="row no-print">
        <div className="seg" role="group" aria-label="Date range">{RANGES.map(([v, l]) => <button key={v} aria-pressed={days === v} onClick={() => setDays(v)}>{l}</button>)}</div>
        <button className="btn btn-sm" onClick={() => window.print()}><Icon name="download" size={16} />Print or PDF</button>
      </div>
    </div>
    {loading && !d ? <PageSkeleton /> : error ? <ErrorState error={error} onRetry={reload} /> : <>
      <div className="grid g4">
        <Stat icon="eye" label="Clicks" value={count(t.clicks)} />
        <Stat icon="users" label="Sign-ups" value={count(t.signups)} hint={pct(t.signups, t.clicks) + '% of clicks'} />
        <Stat icon="check" label="Converted" value={count(t.conversions)} hint={pct(t.conversions, t.signups) + '% of sign-ups'} />
        <Stat hero icon="coins" label="Earned" value={inr(t.earnings, 0)} hint={'Referrals spent ' + inr(t.spend, 0)} />
      </div>
      <div className="split">
        <div className="card">
          <div className="card-h"><h2>Trend{days > 90 ? ', last 90 days' : ''}</h2>
            <div className="seg" role="group" aria-label="Metric">{[['earnings', 'Earnings'], ['clicks', 'Clicks'], ['signups', 'Sign-ups']].map(([k, l]) => <button key={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>{l}</button>)}</div>
          </div>
          <TimeChart key={metric + days} data={d[series[0]]} label={series[1]} format={series[2]} kind={series[3]} />
        </div>
        <div className="stack">
          <div className="card">
            <h2 style={{ marginBottom: 14 }}>Funnel</h2>
            <Funnel steps={[{ label: 'Clicks', value: t.clicks }, { label: 'Sign-ups', value: t.signups, rate: pct(t.signups, t.clicks) }, { label: 'Converted', value: t.conversions, rate: pct(t.conversions, t.signups) }]} />
          </div>
          <div className="card">
            <h2 style={{ marginBottom: 14 }}>Earnings by type</h2>
            <Funnel steps={d.byKind.map((k) => ({ label: KIND[k.kind].replace(' bonus', ''), value: k.amount, display: inr(k.amount, 0) }))} />
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-h"><h2>By link</h2><button className="btn btn-sm no-print" onClick={exportCsv}><Icon name="download" size={16} />Export CSV</button></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Link</th><th className="r">Clicks</th><th className="r">Sign-ups</th><th className="r">Converted</th><th className="r">Conv. rate</th><th className="r">Earned</th><th style={{ width: '22%' }}>Share of earnings</th></tr></thead>
          <tbody>{d.byLink.map((l) => <tr key={l.id}>
            <td><b>{l.name}</b><div className="faint" style={{ fontFamily: 'ui-monospace,monospace' }}>/r/{l.slug}</div></td>
            <td className="r num">{count(l.clicks)}</td><td className="r num">{count(l.signups)}</td><td className="r num">{count(l.conversions)}</td><td className="r num">{l.conversionRate}%</td><td className="r num"><b>{inr(l.earnings, 0)}</b></td>
            <td><div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><div className="progress" style={{ flex: 1 }}><i style={{ width: pct(l.earnings, t.earnings) + '%', background: 'var(--mark)' }} /></div><span className="faint num" style={{ minWidth: 40, textAlign: 'right' }}>{Math.round(pct(l.earnings, t.earnings))}%</span></div></td>
          </tr>)}</tbody>
        </table></div>
      </div>
    </>}
  </>;
}
export default function Reports() { return <Layout><Body /></Layout>; }
