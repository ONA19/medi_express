const isLocal = location.protocol === 'file:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
const apiBase = (window.MEDI_EXPRESS_API_URL || (isLocal ? 'http://127.0.0.1:8137' : '')).replace(/\/+$/, '');
const CONFIG = {
  api: `${apiBase}/api/v1`,
  site: apiBase,
  fraisLivraison: 1500
};
