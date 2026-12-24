let ac, sound = false;
function beep(f, len = .15) { if (!sound) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(); o.stop(t + len) }
function setSound(v) { sound = v; if (v) { ac ??= new AudioContext(); ac.resume(); beep(660, .3) } $('#sound').textContent = 'Son : ' + (v ? 'oui' : 'non'); $('#sound').setAttribute('aria-pressed', v) }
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
  const sync = () => { out.textContent = cart[m.id] || 0; minus.disabled = !cart[m.id]; plus.disabled = (cart[m.id] || 0) >= Math.min(m.stock, 100) };
  const move = d => { cart[m.id] = (cart[m.id] || 0) + d; beep(d > 0 ? 620 : 380); sync(); refresh(); $('#say').textContent = !picked().length ? 'Ton colis est vide.' : m.name + (d > 0 ? ' ajouté.' : ' retiré.') }; minus.onclick = () => move(-1); plus.onclick = () => move(1); sync();
  const text = el('div', {}, el('h3', { textContent: m.name }), el('p', { textContent: [m.info, fmt(m.price)].filter(Boolean).join(' · ') })); if (m.rx) text.append(el('span', { className: 'rx', textContent: 'Sur ordonnance' }));
  const row = el('div', { className: 'med' }, text, el('div', { className: 'qty' }, minus, out, plus)); $('#meds').append(row); return [m, row] };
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
function refresh() { const p = picked(), sub = p.reduce((s, m) => s + m.price * cart[m.id], 0); $$('.lines').forEach(u => u.replaceChildren(...p.map(m => el('li', {}, el('span', { textContent: cart[m.id] + ' × ' + m.name }), el('span', { textContent: fmt(m.price * cart[m.id]) }))))); $$('.fee').forEach(f => f.textContent = fmt(FEE)); $$('.total').forEach(t => t.textContent = fmt(p.length ? sub + FEE : 0)); $$('.rxnote').forEach(n => n.hidden = !p.some(m => m.rx)); $('#toSeal').disabled = $('#send').disabled = !p.length;
  $('#items').replaceChildren(...p.flatMap((m, i) => [['medication_id', m.id], ['quantity', cart[m.id]]].map(([k, v]) => el('input', { type: 'hidden', name: `items[${i}][${k}]`, value: v })))) }
let amount = 0, holding = false, prev = 0;
function go(i) { $$('.step').forEach(s => s.hidden = +s.dataset.step !== i); $$('.steps li').forEach((l, k) => l.classList.toggle('on', k === i)); amount = 0; $('#seal').style.width = 0; G.gap = i === 1 ? 1 : 0; G.place() }
$('#toSeal').onclick = () => { go(1); $('#colis').scrollIntoView() }; $$('.back').forEach(b => b.onclick = () => { holding = false; go(0) });
const show = v => { G.gap = 1 - v; $('#seal').style.width = v * 100 + '%' }, sealed = () => { holding = false; beep(880, .5); go(2); $('#customer_name').focus() };
const tick = t => { if (!holding) return; amount = Math.min(1, amount + Math.max(0, Math.min(t - prev, 60)) / 1500); prev = t; show(amount); amount >= 1 ? sealed() : requestAnimationFrame(tick) };
const press = () => { if (!holding) { holding = true; prev = performance.now(); requestAnimationFrame(tick) } }, release = () => { if (holding) { holding = false; amount = 0; show(0) } };
const hold = $('#hold'); hold.onpointerdown = e => { hold.setPointerCapture(e.pointerId); press() }; hold.onpointerup = hold.onpointercancel = hold.onblur = hold.onkeyup = release; hold.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press() } }; hold.oncontextmenu = e => e.preventDefault(); $('#skip').onclick = sealed;
const nameField = $('#customer_name'), tag = () => $('#label').textContent = nameField.value.trim().split(/\s+/)[0] || 'Toi'; nameField.oninput = tag; tag();
const deliver = () => { if (nameField.reportValidity()) go(3) }; $('#toDeliver').onclick = deliver; nameField.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); deliver() } };
$('#order').onsubmit = async e => {
  e.preventDefault(); const send = $('#send'), err = $('#orderError'); send.disabled = true; err.hidden = true;
  const f = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v.trim()));
  try {
    const { data: o } = await api('/orders', { method: 'POST', body: { ...f, items: picked().map(m => ({ medication_id: m.id, quantity: cart[m.id] })) } });
    beep(880, .5); $('#order').hidden = true; $('#done').hidden = false; $('#doneNumber').textContent = o.order_number;
    $('#doneText').textContent = 'Total : ' + fmt(o.amounts.total_amount) + '. ' + (o.requires_prescription_verification ? "Un pharmacien doit vérifier ton ordonnance avant la livraison." : 'Garde ce numéro pour suivre ta livraison.');
    $('#doneTrack').href = CONFIG.site + '/suivi?code=' + encodeURIComponent(o.order_number); $('#done').focus();
  } catch (x) { err.textContent = x.message; err.hidden = false; send.disabled = false }
};
$$('.site').forEach(a => a.href = CONFIG.site + a.dataset.path);
$('#again').onclick = () => location.reload();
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
    result.textContent = 'Commande ' + order.order_number + ' — statut : ' + (order.status_label || order.status || 'inconnu') + '.';
  } catch (error) {
    result.textContent = error.message;
  }
};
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
      stock: m.stock_quantity,
      rx: m.requires_prescription
    }));
    $('#meds').replaceChildren();
    rows = MEDS.map(card);
    if (!MEDS.some(m => m.category === activeCategory) && activeCategory !== 'Tous') activeCategory = 'Tous';
    renderMenu();
    filter();
  }
  catch (x) { $('#loadText').textContent = x.message; $('#loadError').hidden = false }
}
$('#retry').onclick = load;
refresh(); go(0); load();
