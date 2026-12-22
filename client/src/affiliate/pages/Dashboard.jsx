// F03 Dashboard (AFF-05): balances, last 30 days, earnings trend, tier, next steps.
import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout, { useMe } from '../Layout.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Icon, PageSkeleton, Stat, TimeChart, useLoad, useToast } from '../ui.jsx';
import { count, delta, inr, shortDate } from '../format.js';

function Body() {
  const { me } = useMe();
  const toast = useToast();
  const [q] = useSearchParams();
  const { loading, error, data: d, reload } = useLoad(() => affApi('/dashboard'));
  if (loading && !d) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const url = window.location.origin + '/r/' + me.code;
  const copy = () => navigator.clipboard?.writeText(url).then(() => toast('Link copied'), () => toast('Copy failed. Select the link and copy it.'));
  const b = d.balances, l = d.last30, p = d.prev30, tier = d.tier;
  const done = d.checklist.filter((c) => c.done).length;
  const progress = tier.next ? Math.min(100, Math.round((tier.conversions30d / tier.next.minConversions) * 100)) : 100;

  return <>
    <div className="page-h">
      <div><h1>{q.get('welcome') ? `Welcome, ${me.name.split(' ')[0]}` : `Namaste, ${me.name.split(' ')[0]}`}</h1><p>Here is how your links did in the last 30 days.</p></div>
      <div className="row"><Link to="/affiliate/reports" className="btn btn-sm"><Icon name="chart" size={16} />Full reports</Link><Link to="/affiliate/withdrawals" className="btn btn-gold btn-sm"><Icon name="bank" size={16} />Withdraw</Link></div>
    </div>

    <div className="card" style={{ background: 'linear-gradient(120deg,#FFFFFF 0%,#FFF4DC 100%)' }}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <span className="lbl">Your main link</span>
          <div className="copybox" style={{ marginTop: 8 }}><code>{url}</code><button className="btn btn-gold btn-sm" onClick={copy}><Icon name="copy" size={16} />Copy</button></div>
          <p className="faint" style={{ marginTop: 8 }}>Or share your code <b style={{ color: 'var(--ink)' }}>{me.code}</b>. Make one link per channel in <Link to="/affiliate/links">Links and codes</Link> to see which works best.</p>
        </div>
        <div style={{ flex: '0 1 260px' }}>
          <span className="lbl">Tier · {tier.name}</span>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 700, margin: '4px 0 8px' }}>+{tier.bonusPct}% bonus rate</div>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Progress to next tier"><i style={{ width: progress + '%' }} /></div>
          <p className="faint" style={{ marginTop: 6 }}>{tier.next ? `${tier.next.needed} more conversions in 30 days to reach ${tier.next.name} (+${tier.next.bonusPct}%)` : 'You are on the top tier.'}</p>
        </div>
      </div>
    </div>

    <div className="grid g4">
      <Stat hero icon="wallet" label="Available to withdraw" value={inr(b.available)} hint={`${inr(b.pending)} pending · ${inr(b.inProcess)} in process`} />
      <Stat icon="eye" label="Link clicks" value={count(l.clicks)} delta={delta(l.clicks, p.clicks)} />
      <Stat icon="users" label="Sign-ups" value={count(l.signups)} delta={delta(l.signups, p.signups)} />
      <Stat icon="coins" label="Earned in 30 days" value={inr(l.earnings, 0)} delta={delta(l.earnings, p.earnings)} />
    </div>

    <div className="card" style={{ padding: '16px 22px' }}>
      <div className="row" style={{ gap: 0, justifyContent: 'space-between' }}>
        <span className="lbl" style={{ marginRight: 16 }}>All time</span>
        {[['Total referrals (link visits)', count(d.totals.referrals)], ['Successful registrations', count(d.totals.registrations)], ['Conversions', count(d.totals.conversions) + ' · ' + d.totals.conversionRate + '% of sign-ups'], ['Referral earnings', inr(d.totals.earnings, 0)]].map(([l, v]) => (
          <div key={l} style={{ padding: '6px 16px', borderLeft: '1px solid var(--line2)', flex: '1 1 150px' }}><div className="faint">{l}</div><div className="num" style={{ fontWeight: 700, fontSize: 18 }}>{v}</div></div>
        ))}
      </div>
    </div>

    <div className="split">
      <div className="card">
        <div className="card-h"><h2>Earnings, last 30 days</h2><Link to="/affiliate/earnings" className="btn btn-ghost btn-sm">All commission <Icon name="arrow" size={14} /></Link></div>
        <TimeChart data={d.earningsSeries} kind="bar" label="Commission" format={(v) => inr(v, 0)} />
      </div>
      <div className="stack">
        <div className="card">
          <div className="card-h"><h2>Get set up</h2><span className="faint">{done} of {d.checklist.length}</span></div>
          <ul className="steps">
            {d.checklist.map((c) => <li key={c.id}><Link to={c.href}><span className={'tick' + (c.done ? ' on' : '')}>{c.done ? <Icon name="check" size={14} /> : null}</span><span style={{ flex: 1, textDecoration: c.done ? 'line-through' : 'none', color: c.done ? 'var(--faint)' : 'var(--ink)' }}>{c.label}</span>{!c.done ? <Icon name="arrow" size={14} /> : null}</Link></li>)}
          </ul>
        </div>
        <div className="card">
          <div className="card-h" style={{ marginBottom: 10 }}><h2>Recent activity</h2></div>
          {d.activity.length ? <ul className="steps" aria-label="Recent referral activity">
            {d.activity.map((x, i) => <li key={i}><div style={{ alignItems: 'flex-start' }}>
              <span className="tick" style={{ borderColor: 'var(--gold-line)', color: 'var(--icon)', marginTop: 2 }}><Icon name={x.type === 'clicks' ? 'eye' : x.type === 'signup' ? 'users' : 'coins'} size={12} /></span>
              <span style={{ flex: 1 }}>{x.text}{x.amount ? <b className="num" style={{ color: 'var(--ok)' }}> +{inr(x.amount)}</b> : null}{x.type === 'reversed' ? <span className="faint"> · reversed</span> : null}<span className="faint" style={{ display: 'block' }}>{shortDate(x.at)}{x.link ? ' · ' + x.link : ''}</span></span>
            </div></li>)}
          </ul> : <p className="faint">Clicks, sign-ups and payments from your links will show here.</p>}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>Your rates</h3>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>
            <li>{d.rules.rechargePct + tier.bonusPct}% of wallet recharges</li>
            <li>{d.rules.orderPct + tier.bonusPct}% of shop orders</li>
            <li>{inr(d.rules.firstRechargeBonus)} on a referral's first recharge</li>
            <li>For {d.rules.windowMonths} months per referral · {d.rules.holdDays}-day hold</li>
          </ul>
        </div>
      </div>
    </div>

    <div className="card">
      <div className="card-h"><h2>Latest referrals</h2><Link to="/affiliate/referrals" className="btn btn-ghost btn-sm">See all <Icon name="arrow" size={14} /></Link></div>
      {d.recentReferrals.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Person</th><th>Joined</th><th>Via link</th><th>Status</th><th className="r">They spent</th></tr></thead>
          <tbody>{d.recentReferrals.map((r) => <tr key={r._id}><td><b>{r.name}</b></td><td>{shortDate(r.joinedAt)}</td><td>{r.link || '—'}</td><td><Badge status={r.status} /></td><td className="r num">{inr(r.spend, 0)}</td></tr>)}</tbody>
        </table></div>
      ) : <Empty icon="users" title="No referrals yet" action={<button className="btn btn-gold btn-sm" onClick={copy}>Copy my link</button>}>Share your link. People who sign up through it will show here.</Empty>}
    </div>
  </>;
}

export default function Dashboard() { return <Layout><Body /></Layout>; }
