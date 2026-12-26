const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n };
const fmt = v => Math.round(v).toLocaleString('fr-FR') + ' FCFA';
async function api(path, { method = 'GET', body } = {}) {
  const form = body instanceof FormData, headers = { Accept: 'application/json' };
  if (body && !form) headers['Content-Type'] = 'application/json';
  let r;
  try { r = await fetch(CONFIG.api + path, { method, headers, body: form ? body : body && JSON.stringify(body) }) }
  catch { throw new Error("L'API ne répond pas. Vérifie que Laravel est démarré et l'adresse dans config.js.") }
  if (r.status === 204) return null;
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.errors ? Object.values(data.errors).flat().join(' ') : r.status === 404 ? 'Élément introuvable.' : r.status === 401 || r.status === 403 ? 'Accès refusé par l\'API.' : `Erreur ${r.status} de l'API.`);
  return data;
}
async function apiAll(path) { const out = []; let page = 1, last = 1; do { const r = await api(path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + page); out.push(...r.data); last = r.meta.last_page } while (page++ < last); return out }
