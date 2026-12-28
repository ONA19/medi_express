const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; };
const fmt = v => Math.round(v).toLocaleString('fr-FR') + ' FCFA';

async function api(path, { method = 'GET', body, apiKey } = {}) {
  if (!CONFIG.site && !isLocal) {
    throw new Error("Dashboard Pharmacy Shop non connecté : saisis l'URL du dashboard ci-dessous.");
  }
  const form = body instanceof FormData;
  const headers = { Accept: 'application/json', 'ngrok-skip-browser-warning': 'true' };
  if (body && !form) headers['Content-Type'] = 'application/json';
  if (apiKey) headers['X-API-Key'] = apiKey;

  let r;
  try {
    r = await fetch(CONFIG.api + path, {
      method,
      headers,
      body: form ? body : body && JSON.stringify(body)
    });
  } catch {
    throw new Error("L'API Pharmacy Shop ne répond pas. Vérifie que le dashboard est démarré et l'URL configurée.");
  }

  if (r.status === 204) return null;
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    throw new Error(
      data?.errors
        ? Object.values(data.errors).flat().join(' ')
        : data?.message || (r.status === 404 ? 'Élément introuvable.' : r.status === 401 || r.status === 403 ? 'Accès refusé par l\'API.' : `Erreur ${r.status} de l'API.`)
    );
  }
  return data;
}

async function apiAll(path) {
  const out = [];
  let page = 1, last = 1;
  do {
    const r = await api(path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + page);
    out.push(...r.data);
    last = r.meta.last_page;
  } while (page++ < last);
  return out;
}
