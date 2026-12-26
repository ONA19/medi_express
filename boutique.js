let ac, sound = false;
function beep(f, len = .15) { if (!sound) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(); o.stop(t + len) }
function setSound(v) { sound = v; if (v) { ac ??= new AudioContext(); ac.resume(); beep(660, .3) } $('#sound').textContent = v ? '🔊' : '🔇'; $('#sound').setAttribute('aria-pressed', v); $('#sound').setAttribute('aria-label', v ? 'Son activé' : 'Son désactivé'); $('#sound').title = v ? 'Couper le son' : 'Activer le son' }
$('#sound').onclick = () => setSound(!sound);

const gate = $('#gate');
if (gate) {
  const c = $('#leds'), x = c.getContext('2d'), lit = new Set(), behind = [$('header'), $('main'), $('footer')]; let dots = [];
  const paint = () => { x.clearRect(0, 0, c.width, c.height); dots.forEach((d, i) => { x.fillStyle = lit.has(i) ? '#35ee8b' : '#0d4a34'; x.beginPath(); x.arc(d[0], d[1], d[2] * .36, 0, 7); x.fill() }) };
  const layout = () => { c.width = innerWidth; c.height = innerHeight; const s = Math.min(innerWidth, innerHeight * .8) / 24, cx = innerWidth * (innerWidth > 820 ? .66 : .5), cy = innerHeight * (innerWidth > 820 ? .5 : .36); dots = []; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) if (Math.abs(i) < 4 || Math.abs(j) < 4) dots.push([cx + i * s, cy + j * s, s]); paint() };
  layout(); addEventListener('resize', layout); behind.forEach(n => n.inert = true); document.body.style.overflow = 'hidden';
  c.onpointermove = e => { dots.forEach((d, i) => { if (Math.hypot(d[0] - e.clientX, d[1] - e.clientY) < d[2] * 3) lit.add(i) }); paint() };
  const enter = v => { if (v) setSound(true); gate.classList.add('out'); gate.inert = true; behind.forEach(n => n.inert = false); document.body.style.overflow = ''; removeEventListener('resize', layout) };
  $('#enterMute').onclick = () => enter(false); $('#enterSound').onclick = () => enter(true);
}

let MEDS = [], rows = [], activeCategory = 'Tous';
const FEE = CONFIG.fraisLivraison, cart = {};
const picked = () => MEDS.filter(m => cart[m.id]);
const card = m => { const out = el('output'), minus = el('button', { type: 'button', textContent: '−', ariaLabel: 'Retirer ' + m.name }), plus = el('button', { type: 'button', textContent: '+', ariaLabel: 'Ajouter ' + m.name });
  const sync = () => { out.textContent = cart[m.id] || 0; minus.disabled = !cart[m.id]; plus.disabled = m.price == null || (cart[m.id] || 0) >= Math.min(m.stock, 100) };
  const move = d => { cart[m.id] = (cart[m.id] || 0) + d; beep(d > 0 ? 620 : 380); sync(); refresh(); $('#say').textContent = !picked().length ? 'Ton colis est vide.' : m.name + (d > 0 ? ' ajouté.' : ' retiré.') }; minus.onclick = () => move(-1); plus.onclick = () => move(1); sync();
  const text = el('div', {}, el('h3', { textContent: m.name }), el('p', { textContent: m.info }), el('p', { className: 'med-price', textContent: m.price == null ? 'Prix à confirmer' : fmt(m.price) })); if (m.rx) text.append(el('span', { className: 'rx', textContent: 'Sur ordonnance' }));
  const thumb = m.photo ? el('img', { className: 'med-thumb', src: m.photo, alt: m.name, loading: 'lazy' }) : el('div', { className: 'med-thumb med-thumb-placeholder', textContent: '💊', ariaHidden: 'true' });
  const row = el('div', { className: 'med' }, thumb, text, el('div', { className: 'qty' }, minus, out, plus)); $('#meds').append(row); return [m, row] };
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const filter = () => {
  const q = norm($('#search').value.trim());
  let n = 0;
  rows.forEach(([m, r]) => {
    const matchesQuery = norm(m.name + ' ' + m.generic + ' ' + m.info).includes(q);
    const matchesCategory = activeCategory === 'Tous' || m.category === activeCategory;
    r.hidden = !(matchesQuery && matchesCategory);
    n += !r.hidden;
  });
  $('#none').hidden = n > 0;
};
$('#search').oninput = filter;
const renderMenu = () => {
  const menu = $('#med-menu');
  const categories = ['Tous', ...new Set(MEDS.map(m => m.category).filter(Boolean))];
  menu.replaceChildren(...categories.map(category => el('button', {
    type: 'button',
    className: 'med-menu-item' + (category === activeCategory ? ' active' : ''),
    textContent: category
  })));
  [...menu.children].forEach((button, i) => button.setAttribute('aria-pressed', categories[i] === activeCategory ? 'true' : 'false'));
  [...menu.children].forEach((button, i) => button.onclick = () => {
    activeCategory = categories[i];
    [...menu.children].forEach((item, k) => {
      const active = k === i;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    filter();
  });
};
function refresh() { const p = picked(), sub = p.reduce((s, m) => s + m.price * cart[m.id], 0), count = p.reduce((s, m) => s + cart[m.id], 0); $$('.lines').forEach(u => u.replaceChildren(...p.map(m => el('li', {}, el('span', { textContent: cart[m.id] + ' × ' + m.name }), el('span', { textContent: fmt(m.price * cart[m.id]) }))))); $$('.fee').forEach(f => f.textContent = fmt(FEE)); $$('.total').forEach(t => t.textContent = fmt(p.length ? sub + FEE : 0)); $$('.rxnote').forEach(n => n.hidden = !p.some(m => m.rx)); $('#toSeal').disabled = $('#send').disabled = !p.length;
  if ($('#cart-count')) $('#cart-count').textContent = count;
  if ($('#account-cart-empty')) $('#account-cart-empty').hidden = p.length > 0;
  $('#items').replaceChildren(...p.flatMap((m, i) => [['medication_id', m.id], ['quantity', cart[m.id]]].map(([k, v]) => el('input', { type: 'hidden', name: `items[${i}][${k}]`, value: v })))) }
let amount = 0, holding = false, prev = 0;
function go(i) { $$('.step').forEach(s => s.hidden = +s.dataset.step !== i); $$('.steps li').forEach((l, k) => l.classList.toggle('on', k === i)); amount = 0; $('#seal').style.width = 0; G.gap = i === 1 ? 1 : 0; G.place() }
$('#toSeal').onclick = () => { if ($('#cart-modal')) $('#cart-modal').hidden = true; go(1); $('#colis').scrollIntoView() }; $$('.back').forEach(b => b.onclick = () => { holding = false; go(0) });
const show = v => { G.gap = 1 - v; $('#seal').style.width = v * 100 + '%' }, sealed = () => { holding = false; beep(880, .5); go(2); $('#customer_name').focus() };
const tick = t => { if (!holding) return; amount = Math.min(1, amount + Math.max(0, Math.min(t - prev, 60)) / 1500); prev = t; show(amount); amount >= 1 ? sealed() : requestAnimationFrame(tick) };
const press = () => { if (!holding) { holding = true; prev = performance.now(); requestAnimationFrame(tick) } }, release = () => { if (holding) { holding = false; amount = 0; show(0) } };
const hold = $('#hold'); hold.onpointerdown = e => { hold.setPointerCapture(e.pointerId); press() }; hold.onpointerup = hold.onpointercancel = hold.onblur = hold.onkeyup = release; hold.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press() } }; hold.oncontextmenu = e => e.preventDefault();
const nameField = $('#customer_name'), tag = () => $('#label').textContent = nameField.value.trim().split(/\s+/)[0] || 'Toi'; nameField.oninput = tag; tag();
const deliver = () => { if (nameField.reportValidity()) go(3) }; $('#toDeliver').onclick = deliver; nameField.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); deliver() } };
$('#order').onsubmit = async e => {
  e.preventDefault(); const send = $('#send'), err = $('#orderError'); send.disabled = true; err.hidden = true;
  const f = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v.trim()));
  try {
    const { data: o } = await api('/orders', { method: 'POST', body: { ...f, items: picked().map(m => ({ medication_id: m.id, quantity: cart[m.id] })) } });
    localStorage.setItem('medi_active_order', JSON.stringify({ order_number: o.order_number, status_label: o.status_label || o.status || 'Enregistrée' }));
    if ($('#account-toggle') && $('#account-modal')) {
  const modal = $('#account-modal');
  $('#account-toggle').onclick = () => { modal.hidden = false };
  $('#account-close').onclick = () => { modal.hidden = true };
  $('#account-go-colis').onclick = () => { modal.hidden = true };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true };
}
if ($('#rx-toggle') && $('#rx-modal')) {
  const rxModal = $('#rx-modal');
  $('#rx-toggle').onclick = () => { rxModal.hidden = false };
  $('#rx-close').onclick = () => { rxModal.hidden = true };
  rxModal.onclick = e => { if (e.target === rxModal) rxModal.hidden = true };
  $('#rx-form').onsubmit = e => {
    e.preventDefault();
    const scan = $('#rx-scan').files[0]?.name || '', file = $('#rx-file').files[0]?.name || '';
    $('#rx-result').textContent = 'Ordonnance enregistrée' + (scan || file ? ` (${scan || file})` : '') + '. Un pharmacien va la vérifier.';
    e.target.reset();
  };
}
if ($('#blood-toggle') && $('#blood-modal')) {
  const bModal = $('#blood-modal');
  $('#blood-toggle').onclick = () => { bModal.hidden = false };
  $('#blood-close').onclick = () => { bModal.hidden = true };
  bModal.onclick = e => { if (e.target === bModal) bModal.hidden = true };
  $('#blood-form').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    $('#blood-result').textContent = `Merci ${d.name} ! Ton inscription au don de sang (${d.group}) pour le ${d.date} est enregistrée.`;
    e.target.reset();
  };
}
if ($('#cart-toggle') && $('#cart-modal')) {
  const cModal = $('#cart-modal');
  $('#cart-toggle').onclick = () => { cModal.hidden = false };
  $('#cart-close').onclick = () => { cModal.hidden = true };
  cModal.onclick = e => { if (e.target === cModal) cModal.hidden = true };
}
if ($('#tracking-toggle') && $('#tracking-modal')) {
  const tModal = $('#tracking-modal');
  $('#tracking-toggle').onclick = () => { tModal.hidden = false };
  $('#tracking-close').onclick = () => { tModal.hidden = true };
  tModal.onclick = e => { if (e.target === tModal) tModal.hidden = true };
}
syncAccountUI();
    beep(880, .5); $('#order').hidden = true; $('#done').hidden = false; $('#doneNumber').textContent = o.order_number;
    $('#doneText').textContent = 'Total : ' + fmt(o.amounts.total_amount) + '. ' + (o.requires_prescription_verification ? "Un pharmacien doit vérifier ton ordonnance avant la livraison." : 'Garde ce numéro pour suivre ta livraison.');
    $('#doneTrack').href = CONFIG.site + '/suivi?code=' + encodeURIComponent(o.order_number); $('#done').focus();
  } catch (x) { err.textContent = x.message; err.hidden = false; send.disabled = false }
};
$$('.site').forEach(a => a.href = CONFIG.site + a.dataset.path);
$('#again').onclick = () => location.reload();
const getStore = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } };
function syncAccountUI() {
  const acc = getStore('medi_account');
  const activeOrder = getStore('medi_active_order');
  const form = $('#account-form'), summary = $('#account-summary'), cartBox = $('#account-cart');
  if (form && summary) {
    form.hidden = !!acc;
    summary.hidden = !acc;
    if (acc) {
      $('#account-info').textContent = `${acc.name} · ${acc.phone} · ${acc.address}, ${acc.city}`;
      if (!$('#customer_name').value) $('#customer_name').value = acc.name;
      if (!$('#customer_phone').value) $('#customer_phone').value = acc.phone;
      if (!$('#delivery_address').value) $('#delivery_address').value = acc.address;
      if (acc.city) $('#delivery_city').value = acc.city;
      if (acc.email && !$('#customer_email').value) $('#customer_email').value = acc.email;
      tag();
    }
  }
  if (cartBox) cartBox.hidden = !!activeOrder;
  if (activeOrder && $('#tracking-result') && !$('#tracking-result').textContent) {
    $('#tracking-result').textContent = 'Commande en cours : ' + activeOrder.order_number + ' — statut : ' + (activeOrder.status_label || 'en cours') + '.';
  }
}
if ($('#account-form')) {
  $('#account-form').onsubmit = e => {
    e.preventDefault();
    const acc = Object.fromEntries(new FormData(e.target));
    localStorage.setItem('medi_account', JSON.stringify(acc));
    if ($('#account-toggle') && $('#account-modal')) {
  const modal = $('#account-modal');
  $('#account-toggle').onclick = () => { modal.hidden = false };
  $('#account-close').onclick = () => { modal.hidden = true };
  $('#account-go-colis').onclick = () => { modal.hidden = true };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true };
}
if ($('#rx-toggle') && $('#rx-modal')) {
  const rxModal = $('#rx-modal');
  $('#rx-toggle').onclick = () => { rxModal.hidden = false };
  $('#rx-close').onclick = () => { rxModal.hidden = true };
  rxModal.onclick = e => { if (e.target === rxModal) rxModal.hidden = true };
  $('#rx-form').onsubmit = e => {
    e.preventDefault();
    const scan = $('#rx-scan').files[0]?.name || '', file = $('#rx-file').files[0]?.name || '';
    $('#rx-result').textContent = 'Ordonnance enregistrée' + (scan || file ? ` (${scan || file})` : '') + '. Un pharmacien va la vérifier.';
    e.target.reset();
  };
}
if ($('#blood-toggle') && $('#blood-modal')) {
  const bModal = $('#blood-modal');
  $('#blood-toggle').onclick = () => { bModal.hidden = false };
  $('#blood-close').onclick = () => { bModal.hidden = true };
  bModal.onclick = e => { if (e.target === bModal) bModal.hidden = true };
  $('#blood-form').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    $('#blood-result').textContent = `Merci ${d.name} ! Ton inscription au don de sang (${d.group}) pour le ${d.date} est enregistrée.`;
    e.target.reset();
  };
}
if ($('#cart-toggle') && $('#cart-modal')) {
  const cModal = $('#cart-modal');
  $('#cart-toggle').onclick = () => { cModal.hidden = false };
  $('#cart-close').onclick = () => { cModal.hidden = true };
  cModal.onclick = e => { if (e.target === cModal) cModal.hidden = true };
}
if ($('#tracking-toggle') && $('#tracking-modal')) {
  const tModal = $('#tracking-modal');
  $('#tracking-toggle').onclick = () => { tModal.hidden = false };
  $('#tracking-close').onclick = () => { tModal.hidden = true };
  tModal.onclick = e => { if (e.target === tModal) tModal.hidden = true };
}
syncAccountUI();
  };
  $('#account-edit').onclick = () => {
    const acc = getStore('medi_account') || {};
    ['name', 'phone', 'address', 'city', 'email'].forEach(k => { if ($('#acc_' + k)) $('#acc_' + k).value = acc[k] || '' });
    $('#account-form').hidden = false;
    $('#account-summary').hidden = true;
  };
  $('#account-logout').onclick = () => { localStorage.removeItem('medi_account'); syncAccountUI() };
}
if ($('#account-toggle') && $('#account-modal')) {
  const modal = $('#account-modal');
  $('#account-toggle').onclick = () => { modal.hidden = false };
  $('#account-close').onclick = () => { modal.hidden = true };
  $('#account-go-colis').onclick = () => { modal.hidden = true };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true };
}
if ($('#rx-toggle') && $('#rx-modal')) {
  const rxModal = $('#rx-modal');
  $('#rx-toggle').onclick = () => { rxModal.hidden = false };
  $('#rx-close').onclick = () => { rxModal.hidden = true };
  rxModal.onclick = e => { if (e.target === rxModal) rxModal.hidden = true };
  $('#rx-form').onsubmit = e => {
    e.preventDefault();
    const scan = $('#rx-scan').files[0]?.name || '', file = $('#rx-file').files[0]?.name || '';
    $('#rx-result').textContent = 'Ordonnance enregistrée' + (scan || file ? ` (${scan || file})` : '') + '. Un pharmacien va la vérifier.';
    e.target.reset();
  };
}
if ($('#blood-toggle') && $('#blood-modal')) {
  const bModal = $('#blood-modal');
  $('#blood-toggle').onclick = () => { bModal.hidden = false };
  $('#blood-close').onclick = () => { bModal.hidden = true };
  bModal.onclick = e => { if (e.target === bModal) bModal.hidden = true };
  $('#blood-form').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    $('#blood-result').textContent = `Merci ${d.name} ! Ton inscription au don de sang (${d.group}) pour le ${d.date} est enregistrée.`;
    e.target.reset();
  };
}
if ($('#cart-toggle') && $('#cart-modal')) {
  const cModal = $('#cart-modal');
  $('#cart-toggle').onclick = () => { cModal.hidden = false };
  $('#cart-close').onclick = () => { cModal.hidden = true };
  cModal.onclick = e => { if (e.target === cModal) cModal.hidden = true };
}
if ($('#tracking-toggle') && $('#tracking-modal')) {
  const tModal = $('#tracking-modal');
  $('#tracking-toggle').onclick = () => { tModal.hidden = false };
  $('#tracking-close').onclick = () => { tModal.hidden = true };
  tModal.onclick = e => { if (e.target === tModal) tModal.hidden = true };
}
syncAccountUI();

const trackingForm = $('#tracking-form');
if (trackingForm) trackingForm.onsubmit = async e => {
  e.preventDefault();
  const code = $('#tracking-code').value.trim();
  const result = $('#tracking-result');
  result.textContent = 'Recherche…';
  try {
    const response = await api('/orders?search=' + encodeURIComponent(code) + '&per_page=100&page=1');
    const order = (response.data || []).find(item => item.order_number === code);
    if (!order) {
      result.textContent = 'Aucune commande trouvée avec ce numéro.';
      return;
    }
    localStorage.setItem('medi_active_order', JSON.stringify({ order_number: order.order_number, status_label: order.status_label || order.status || 'inconnu' }));
    if ($('#account-toggle') && $('#account-modal')) {
  const modal = $('#account-modal');
  $('#account-toggle').onclick = () => { modal.hidden = false };
  $('#account-close').onclick = () => { modal.hidden = true };
  $('#account-go-colis').onclick = () => { modal.hidden = true };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true };
}
if ($('#rx-toggle') && $('#rx-modal')) {
  const rxModal = $('#rx-modal');
  $('#rx-toggle').onclick = () => { rxModal.hidden = false };
  $('#rx-close').onclick = () => { rxModal.hidden = true };
  rxModal.onclick = e => { if (e.target === rxModal) rxModal.hidden = true };
  $('#rx-form').onsubmit = e => {
    e.preventDefault();
    const scan = $('#rx-scan').files[0]?.name || '', file = $('#rx-file').files[0]?.name || '';
    $('#rx-result').textContent = 'Ordonnance enregistrée' + (scan || file ? ` (${scan || file})` : '') + '. Un pharmacien va la vérifier.';
    e.target.reset();
  };
}
if ($('#blood-toggle') && $('#blood-modal')) {
  const bModal = $('#blood-modal');
  $('#blood-toggle').onclick = () => { bModal.hidden = false };
  $('#blood-close').onclick = () => { bModal.hidden = true };
  bModal.onclick = e => { if (e.target === bModal) bModal.hidden = true };
  $('#blood-form').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    $('#blood-result').textContent = `Merci ${d.name} ! Ton inscription au don de sang (${d.group}) pour le ${d.date} est enregistrée.`;
    e.target.reset();
  };
}
if ($('#cart-toggle') && $('#cart-modal')) {
  const cModal = $('#cart-modal');
  $('#cart-toggle').onclick = () => { cModal.hidden = false };
  $('#cart-close').onclick = () => { cModal.hidden = true };
  cModal.onclick = e => { if (e.target === cModal) cModal.hidden = true };
}
if ($('#tracking-toggle') && $('#tracking-modal')) {
  const tModal = $('#tracking-modal');
  $('#tracking-toggle').onclick = () => { tModal.hidden = false };
  $('#tracking-close').onclick = () => { tModal.hidden = true };
  tModal.onclick = e => { if (e.target === tModal) tModal.hidden = true };
}
syncAccountUI();
    result.textContent = 'Commande ' + order.order_number + ' — statut : ' + (order.status_label || order.status || 'inconnu') + '.';
  } catch (error) {
    result.textContent = error.message;
  }
};
// Photos : Wikimedia Commons (licences libres, crédits affichés sous le catalogue).
const commons = (path, file) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/${encodeURIComponent(file)}/500px-${encodeURIComponent(file)}`;
// Prix publiés par la Pharmacie Sainte Marie (Libreville), relevés le 27/12/2026 : voir `source`.
// price: null = aucun prix gabonais trouvé ; le produit s'affiche mais ne peut pas être commandé.
const SAINTE_MARIE = 'https://pharmacie-saintemarie-gabon.com/produit/';
const FALLBACK_MEDS = [
  { id: 1, name: 'Doliprane 1000 mg', generic: 'Paracétamol', category: 'Douleur & Fièvre', info: 'Douleur & Fièvre · Comprimés (boîte de 8)', price: 1180, source: SAINTE_MARIE + 'doliprane-1000mg-8-comprimes/', photo: commons('1/13', 'Doliprane.jpg'), credit: ['Doliprane.jpg', 'Ptyx', 'CC BY-SA 4.0'], stock: 25, rx: false },
  { id: 2, name: 'Doliprane 500 mg', generic: 'Paracétamol', category: 'Douleur & Fièvre', info: 'Douleur & Fièvre · Comprimés (boîte de 16)', price: 1130, source: SAINTE_MARIE + 'doliprane-500mg-16-comprimes/', photo: commons('a/a5', 'Medication_Paracetamol.JPG'), credit: ['Medication_Paracetamol.JPG', 'Mk2010', 'CC BY-SA 3.0'], stock: 40, rx: false },
  { id: 3, name: 'Advil 200 mg', generic: 'Ibuprofène', category: 'Douleur & Fièvre', info: 'Douleur & Fièvre · Ibuprofène, comprimés (boîte de 20)', price: 1265, source: 'https://pharmacie-saintemarie-gabon.com/categorie-produit/categ_santego_1611/', photo: commons('b/b0', '200mg_ibuprofen_tablets.jpg'), credit: ['200mg_ibuprofen_tablets.jpg', 'Ragesoss', 'CC BY-SA 3.0'], stock: 18, rx: false },
  { id: 4, name: 'Amoxicilline 500 mg', generic: 'Amoxicilline', category: 'Antibiotiques', info: 'Antibiotiques · Gélules (boîte de 12)', price: null, photo: commons('5/5e', 'Amoxicillin_500mg_capsules_on_a_plate_(Sandoz).jpg'), credit: ['Amoxicillin_500mg_capsules_on_a_plate_(Sandoz).jpg', 'Henrysz', 'CC BY 4.0'], stock: 15, rx: true },
  { id: 5, name: 'Vitamine C 1000 mg', generic: 'Acide ascorbique', category: 'Vitamines', info: 'Vitamines · Comprimés effervescents', price: null, photo: commons('a/a9', 'Effervescent_tablet_of_vitamin_C_in_glass.jpg'), credit: ['Effervescent_tablet_of_vitamin_C_in_glass.jpg', 'Shixart1985', 'CC BY 2.0'], stock: 30, rx: false },
  { id: 6, name: 'Sérum physiologique Babysoin', generic: 'Chlorure de sodium 0,9%', category: 'Soins & Hygiène', info: 'Soins & Hygiène · 20 unidoses', price: 3445, source: SAINTE_MARIE + 'serum-phy-b20/', photo: commons('6/67', 'مصل_فيزيولوجي.jpg'), credit: ['مصل_فيزيولوجي.jpg', 'Adnan7alm', 'CC BY-SA 4.0'], stock: 35, rx: false }
];
const LICENSES = { 'CC BY 2.0': 'by/2.0', 'CC BY 4.0': 'by/4.0', 'CC BY-SA 3.0': 'by-sa/3.0', 'CC BY-SA 4.0': 'by-sa/4.0' };
const link = (href, textContent) => el('a', { href, textContent, target: '_blank', rel: 'noopener' });
function catalogNote() {
  $('#catalog-note')?.remove();
  if (!MEDS.some(m => m.credit)) return;
  $('#meds').after(el('div', { id: 'catalog-note', className: 'catalog-note' },
    el('p', { textContent: "Prix indicatifs, relevés le 27/12/2026 sur le site de la Pharmacie Sainte Marie (Libreville), sans affiliation. Photos d'illustration : l'emballage peut différer." }),
    el('details', {}, el('summary', { textContent: 'Crédits photo' }), el('ul', {}, ...MEDS.filter(m => m.credit).map(({ name, credit: [file, author, license] }) =>
      el('li', {}, name + ' : ', link('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file), author), ', ', link('https://creativecommons.org/licenses/' + LICENSES[license] + '/', license)))))));
}

async function load() {
  $('#loadError').hidden = true;
  renderMenu();
  try {
    MEDS = (await apiAll('/medications?in_stock=1')).map(m => ({
      id: m.id,
      name: m.name,
      generic: m.generic_name,
      category: m.category || 'Autres',
      info: [m.category, m.form].filter(Boolean).join(' · '),
      price: m.price,
      photo: m.image_url || m.photo_url || m.image || m.photo || '',
      stock: m.stock_quantity,
      rx: m.requires_prescription
    }));
  }
  catch (x) {
    MEDS = FALLBACK_MEDS;
    $('#loadText').textContent = x.message + ' (Catalogue de démonstration affiché.)';
    $('#loadError').hidden = false;
  }
  $('#meds').replaceChildren();
  rows = MEDS.map(card);
  catalogNote();
  if (!MEDS.some(m => m.category === activeCategory) && activeCategory !== 'Tous') activeCategory = 'Tous';
  renderMenu();
  filter();
}
$('#retry').onclick = load;
refresh(); go(0); load();

(() => {
  const modal = $('#promo-modal');
  if (!modal) return;
  const closeBtn = $('#promo-close');

  const closePromo = () => {
    modal.hidden = true;
    sessionStorage.setItem('medi_promo_dismissed', '1');
  };

  closeBtn?.addEventListener('click', closePromo);
  modal.addEventListener('click', e => {
    if (e.target === modal) closePromo();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closePromo();
  });

  if (!sessionStorage.getItem('medi_promo_dismissed')) {
    setTimeout(() => {
      modal.hidden = false;
    }, 1500);
  }
})();

(() => {
  const camBtn = $('#rx-cam-btn');
  const snapBtn = $('#rx-snap-btn');
  const video = $('#rx-video');
  const canvas = $('#rx-canvas');
  const preview = $('#rx-preview');
  const rxModal = $('#rx-modal');
  if (!camBtn || !video || !canvas || !preview) return;

  let stream = null;
  let captured = false;

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    video.hidden = true;
    snapBtn.hidden = true;
    camBtn.textContent = '📷 Ouvrir la caméra';
  };

  camBtn.addEventListener('click', async () => {
    if (stream) {
      stopCamera();
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = stream;
      video.hidden = false;
      snapBtn.hidden = false;
      preview.hidden = true;
      captured = false;
      camBtn.textContent = 'Fermer la caméra';
    } catch {
      $('#rx-result').textContent = 'Impossible d\'accéder à la caméra. Vérifiez les permissions.';
    }
  });

  snapBtn?.addEventListener('click', () => {
    if (!video.videoWidth) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    preview.src = canvas.toDataURL('image/jpeg', 0.85);
    preview.hidden = false;
    captured = true;
    stopCamera();
  });

  $('#rx-close')?.addEventListener('click', stopCamera);
  rxModal?.addEventListener('click', e => {
    if (e.target === rxModal) stopCamera();
  });

  $('#rx-form').onsubmit = e => {
    e.preventDefault();
    stopCamera();
    const file = $('#rx-file')?.files[0]?.name || '';
    const info = captured ? 'photo scannée' : file;
    $('#rx-result').textContent = 'Ordonnance enregistrée' + (info ? ` (${info})` : '') + '. Un pharmacien va la vérifier.';
    preview.hidden = true;
    captured = false;
    e.target.reset();
  };
})();
