export const inr = (n, dp) => {
  const v = Number(n) || 0;
  const d = dp ?? (Math.round(v) === v ? 0 : 2);
  return (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
};
export const count = (n) => (Number(n) || 0).toLocaleString('en-IN');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const date = (d) => { const x = new Date(d); return isNaN(x) ? '—' : x.getDate() + ' ' + MON[x.getMonth()] + ' ' + x.getFullYear(); };
export const shortDate = (d) => { const x = new Date(d); return isNaN(x) ? '—' : x.getDate() + ' ' + MON[x.getMonth()]; };
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
export const delta = (cur, prev) => (prev ? Math.round(((cur - prev) / prev) * 100) : cur ? 100 : 0);
export const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
export function toCsv(rows, cols) {
  const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.map((c) => esc(c[1])).join(','), ...rows.map((r) => cols.map((c) => esc(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(','))].join('\n');
}
export function download(name, text, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
