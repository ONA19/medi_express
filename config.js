const isLocal = location.protocol === 'file:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
const CONFIG = {
  api: isLocal ? "http://127.0.0.1:8137/api/v1" : "/api/v1",
  site: isLocal ? "http://127.0.0.1:8137" : "",
  fraisLivraison: 4.9
};
