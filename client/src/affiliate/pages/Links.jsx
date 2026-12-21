// F04 Links and codes: generate, copy, share, QR (AFF-02).
import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Layout from '../Layout.jsx';
import { affApi } from '../api.js';
import { Badge, Empty, ErrorState, Field, Icon, Modal, PageSkeleton, useLoad, useToast } from '../ui.jsx';
import { count, date, inr, pct } from '../format.js';

const linkUrl = (slug) => window.location.origin + '/r/' + slug;

function QrModal({ link, onClose }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(linkUrl(link.slug), { type: 'svg', margin: 1, color: { dark: '#1E1A3A', light: '#FFFFFF' }, errorCorrectionLevel: 'M' }).then(setSvg); }, [link.slug]);
  const download = async () => {
    const url = await QRCode.toDataURL(linkUrl(link.slug), { width: 1024, margin: 2, color: { dark: '#1E1A3A', light: '#FFFFFF' } });
    const a = document.createElement('a'); a.href = url; a.download = `qr-${link.slug.toLowerCase()}.png`; a.click();
  };
  return (
    <Modal title={'QR code · ' + link.name} onClose={onClose} actions={<><button className="btn" onClick={onClose}>Close</button><button className="btn btn-gold" onClick={download}><Icon name="download" size={16} />Download PNG</button></>}>
      <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 16, width: 260, margin: '0 auto' }} aria-label={'QR code for ' + linkUrl(link.slug)} role="img" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="faint" style={{ textAlign: 'center' }}>{linkUrl(link.slug)}<br />Print it on posters, visiting cards or your stream overlay.</p>
    </Modal>
  );
}

function NewLink({ targets, onClose, onCreated }) {
  const [f, setF] = useState({ name: '', target: '/', slug: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) { setErrors({ name: 'Give the link a name, for example "YouTube description"' }); return; }
    setBusy(true);
    try { onCreated(await affApi('/links', { method: 'POST', body: f })); }
    catch (err) { setErrors({ ...(err.fields || {}), form: err.fields ? '' : err.message }); }
    finally { setBusy(false); }
  };
  return (
    <Modal title="New link" onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
        {errors.form ? <div className="banner err" role="alert">{errors.form}</div> : null}
        <Field id="nl-name" label="Name it after where you will share it" error={errors.name}><input className="input" value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setErrors({}); }} placeholder="Instagram story, 21 Dec" /></Field>
        <Field id="nl-target" label="Opens this page"><select className="input" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })}>{targets.map(([p, l]) => <option key={p} value={p}>{l}</option>)}</select></Field>
        <Field id="nl-slug" label="Custom code (optional)" error={errors.slug} hint="Leave empty for an automatic code. 4 to 24 letters, numbers or dashes."><input className="input" value={f.slug} onChange={(e) => { setF({ ...f, slug: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') }); setErrors({}); }} placeholder="ANANYA-DIWALI" /></Field>
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn btn-gold" disabled={busy}>{busy ? 'Creating…' : 'Create link'}</button></div>
      </form>
    </Modal>
  );
}

function Body() {
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => affApi('/links'));
  const [qr, setQr] = useState(null);
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  if (loading && !data) return <PageSkeleton tiles={0} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const copy = (t, what = 'Link') => navigator.clipboard?.writeText(t).then(() => toast(what + ' copied'), () => toast('Copy failed'));
  const share = (l) => {
    const text = `Talk to verified astrologers by chat, call or video. Sign up with my link: ${linkUrl(l.slug)}`;
    if (navigator.share) navigator.share({ title: '[Brand name]', text, url: linkUrl(l.slug) }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  };
  const archive = async (l, archived) => {
    try { await affApi('/links/' + l._id, { method: 'PATCH', body: { archived } }); toast(archived ? 'Link archived. It no longer tracks clicks.' : 'Link restored'); reload(); }
    catch (e) { toast(e.message); }
    setConfirm(null);
  };
  const rows = data.links.filter((l) => showArchived || !l.archived);
  const targetName = Object.fromEntries(data.targets);

  return <>
    <div className="page-h">
      <div><h1>Links and codes</h1><p>Make a link for each place you share, so you can see which one brings people in.</p></div>
      <button className="btn btn-gold" onClick={() => setAdding(true)}><Icon name="plus" size={16} />New link</button>
    </div>

    <div className="grid g3">
      <div className="card">
        <span className="lbl">Your referral code</span>
        <div className="row" style={{ marginTop: 8 }}><span style={{ fontFamily: 'var(--serif)', fontSize: 30, fontWeight: 700, letterSpacing: '.04em' }}>{data.code}</span><span className="spacer" /><button className="btn btn-sm" onClick={() => copy(data.code, 'Code')}><Icon name="copy" size={16} />Copy</button></div>
        <p className="faint" style={{ marginTop: 6 }}>Say it on videos and live streams. It works as {window.location.host}/r/{data.code}</p>
      </div>
      <div className="card" style={{ gridColumn: 'span 2' }}>
        <span className="lbl">Ready-made message</span>
        <p style={{ margin: '8px 0 12px', padding: 12, borderRadius: 12, background: 'var(--surface2)', border: '1px solid var(--line2)' }}>Talk to verified astrologers by chat, call or video. Sign up with my link: {linkUrl(data.code)}</p>
        <div className="row"><button className="btn btn-sm" onClick={() => copy(`Talk to verified astrologers by chat, call or video. Sign up with my link: ${linkUrl(data.code)}`, 'Message')}><Icon name="copy" size={16} />Copy message</button><a className="btn btn-sm" href={'https://wa.me/?text=' + encodeURIComponent('Talk to verified astrologers by chat, call or video. Sign up with my link: ' + linkUrl(data.code))} target="_blank" rel="noopener noreferrer"><Icon name="share" size={16} />Share on WhatsApp</a></div>
      </div>
    </div>

    <div className="card">
      <div className="card-h"><h2>Your links</h2><label className="check"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />Show archived</label></div>
      {rows.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Link</th><th>Opens</th><th className="r">Clicks</th><th className="r">Sign-ups</th><th className="r">Converted</th><th className="r">Conv. rate</th><th className="r">Earned</th><th className="r">Actions</th></tr></thead>
          <tbody>{rows.map((l) => (
            <tr key={l._id} style={{ opacity: l.archived ? 0.6 : 1 }}>
              <td><b>{l.name}</b> {l.main ? <span className="badge b-warn">Main</span> : null}{l.archived ? <> <Badge status="closed" label="Archived" /></> : null}<div className="faint" style={{ fontFamily: 'ui-monospace,monospace' }}>/r/{l.slug} · since {date(l.createdAt)}</div></td>
              <td>{targetName[l.target] || l.target}</td>
              <td className="r num">{count(l.clicks)}</td><td className="r num">{count(l.signups)}</td><td className="r num">{count(l.conversions)}</td>
              <td className="r num">{pct(l.conversions, l.clicks)}%</td><td className="r num"><b>{inr(l.earnings, 0)}</b></td>
              <td className="r"><div className="row" style={{ justifyContent: 'flex-end', gap: 4, flexWrap: 'nowrap' }}>
                <button className="icon-btn" onClick={() => copy(linkUrl(l.slug))} aria-label={'Copy ' + l.name} title="Copy link"><Icon name="copy" size={16} /></button>
                <button className="icon-btn" onClick={() => setQr(l)} aria-label={'QR code for ' + l.name} title="QR code"><Icon name="qr" size={16} /></button>
                <button className="icon-btn" onClick={() => share(l)} aria-label={'Share ' + l.name} title="Share"><Icon name="share" size={16} /></button>
                {!l.main ? (l.archived
                  ? <button className="btn btn-ghost btn-sm" onClick={() => archive(l, false)}>Restore</button>
                  : <button className="icon-btn" onClick={() => setConfirm(l)} aria-label={'Archive ' + l.name} title="Archive"><Icon name="x" size={16} /></button>) : null}
              </div></td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty icon="link" title="No links yet" action={<button className="btn btn-gold btn-sm" onClick={() => setAdding(true)}>New link</button>}>Create a link for each place you share.</Empty>}
    </div>

    {qr ? <QrModal link={qr} onClose={() => setQr(null)} /> : null}
    {adding ? <NewLink targets={data.targets} onClose={() => setAdding(false)} onCreated={(l) => { setAdding(false); reload(); copy(linkUrl(l.slug), 'New link created and'); }} /> : null}
    {confirm ? <Modal title="Archive this link?" onClose={() => setConfirm(null)} actions={<><button className="btn" onClick={() => setConfirm(null)}>Keep it</button><button className="btn btn-danger" onClick={() => archive(confirm, true)}>Archive link</button></>}>
      <p className="muted">People who tap <b>/r/{confirm.slug}</b> will land on the home page without being tracked to you. Referrals you already have keep earning. You can restore it later.</p>
    </Modal> : null}
  </>;
}

export default function Links() { return <Layout><Body /></Layout>; }
