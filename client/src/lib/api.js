// Small fetch helper. Returns null when the API is unreachable so pages keep their built-in sample data.
export async function api(path, { method = 'GET', body } = {}) {
  try {
    const r = await fetch('/api' + path, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDate = (d) => { const x = new Date(d); return isNaN(x) ? String(d) : x.getDate() + ' ' + MON[x.getMonth()]; };
