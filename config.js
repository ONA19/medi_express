// URL du dashboard admin Pharmacy Shop (Vercel, serveur en ligne ou tunnel ngrok/Cloudflare depuis le bureau).
// Exemple : 'https://pharmacie-shop.vercel.app' ou 'https://mon-tunnel.trycloudflare.com'
const PRODUCTION_API_URL = '';

(() => {
  const params = new URLSearchParams(location.search);
  const apiParam = params.get('api');
  if (apiParam === 'reset') {
    localStorage.removeItem('medi_api_url');
  } else if (apiParam && /^https?:\/\//i.test(apiParam)) {
    localStorage.setItem('medi_api_url', apiParam.replace(/\/+$/, ''));
  }
})();

const isLocal = location.protocol === 'file:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
const savedApiUrl = localStorage.getItem('medi_api_url') || '';
const apiBase = (window.MEDI_EXPRESS_API_URL || savedApiUrl || (isLocal ? 'http://127.0.0.1:8137' : PRODUCTION_API_URL)).replace(/\/+$/, '');

const CONFIG = {
  api: `${apiBase}/api/v1`,
  site: apiBase,
  fraisLivraison: 1500
};
