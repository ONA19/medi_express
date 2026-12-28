let ac, sound = false;
function beep(f, len = .15) {
  if (!sound) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = f;
  g.gain.setValueAtTime(.09, t);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(t + len);
}
function setSound(v) {
  sound = v;
  if (v) { ac ??= new AudioContext(); ac.resume(); beep(660, .3); }
  $('#sound').textContent = v ? '🔊' : '🔇';
  $('#sound').setAttribute('aria-pressed', v);
  $('#sound').setAttribute('aria-label', v ? 'Son activé' : 'Son désactivé');
  $('#sound').title = v ? 'Couper le son' : 'Activer le son';
  if ($('#drawer-sound')) {
    $('#drawer-sound').setAttribute('aria-pressed', v);
    $('#drawer-sound').setAttribute('aria-label', v ? 'Couper le son' : 'Activer le son');
    if ($('#drawer-sound-ico')) $('#drawer-sound-ico').textContent = v ? '🔊' : '🔇';
    if ($('#drawer-sound-lbl')) $('#drawer-sound-lbl').textContent = v ? 'Son activé' : 'Son désactivé';
  }
}
$('#sound').onclick = () => setSound(!sound);
if ($('#drawer-sound')) $('#drawer-sound').onclick = () => setSound(!sound);

const gate = $('#gate');
if (gate) {
  const c = $('#leds'), x = c.getContext('2d'), lit = new Set(), behind = [$('header'), $('main'), $('footer')];
  let dots = [];
  const paint = () => {
    x.clearRect(0, 0, c.width, c.height);
    dots.forEach((d, i) => {
      x.fillStyle = lit.has(i) ? '#35ee8b' : '#0d4a34';
      x.beginPath();
      x.arc(d[0], d[1], d[2] * .36, 0, 7);
      x.fill();
    });
  };
  const layout = () => {
    c.width = innerWidth;
    c.height = innerHeight;
    const s = Math.min(innerWidth, innerHeight * .8) / 24;
    const cx = innerWidth * (innerWidth > 820 ? .66 : .5);
    const cy = innerHeight * (innerWidth > 820 ? .5 : .36);
    dots = [];
    for (let i = -10; i <= 10; i++) {
      for (let j = -10; j <= 10; j++) {
        if (Math.abs(i) < 4 || Math.abs(j) < 4) dots.push([cx + i * s, cy + j * s, s]);
      }
    }
    paint();
  };
  layout();
  addEventListener('resize', layout);
  behind.forEach(n => { if (n) n.inert = true; });
  document.body.style.overflow = 'hidden';
  c.onpointermove = e => {
    dots.forEach((d, i) => { if (Math.hypot(d[0] - e.clientX, d[1] - e.clientY) < d[2] * 3) lit.add(i); });
    paint();
  };
  const enter = v => {
    if (v) setSound(true);
    gate.classList.add('out');
    gate.inert = true;
    behind.forEach(n => { if (n) n.inert = false; });
    document.body.style.overflow = '';
    removeEventListener('resize', layout);
  };
  $('#enterMute').onclick = () => enter(false);
}

let MEDS = [], rows = [], activeCategory = 'Tous';
const FEE = CONFIG.fraisLivraison, cart = {};
const picked = () => MEDS.filter(m => cart[m.id]);

const card = m => {
  const out = el('output');
  const minus = el('button', { type: 'button', textContent: '−', ariaLabel: 'Retirer ' + m.name });
  const plus = el('button', { type: 'button', textContent: '+', ariaLabel: 'Ajouter ' + m.name });
  const addBtn = el('button', { type: 'button', className: 'btn btn-sm med-add', textContent: '🛒 Ajouter au panier' });
  const sync = () => {
    const qty = cart[m.id] || 0;
    const maxed = m.price == null || qty >= Math.min(m.stock, 100);
    out.textContent = qty;
    minus.disabled = !qty;
    plus.disabled = maxed;
    addBtn.disabled = maxed;
  };
  const move = d => {
    cart[m.id] = (cart[m.id] || 0) + d;
    beep(d > 0 ? 620 : 380);
    sync();
    refresh();
    $('#say').textContent = !picked().length ? 'Ton colis est vide.' : m.name + (d > 0 ? ' ajouté.' : ' retiré.');
  };
  minus.onclick = () => move(-1);
  plus.onclick = () => move(1);
  addBtn.onclick = () => move(1);
  sync();
  const text = el('div', {},
    el('h3', { textContent: m.name }),
    el('p', { textContent: m.info }),
    el('p', { className: 'med-price', textContent: m.price == null ? 'Prix à confirmer' : fmt(m.price) })
  );
  if (m.rx) text.append(el('span', { className: 'rx', textContent: 'Sur ordonnance' }));
  const thumb = m.photo
    ? el('img', { className: 'med-thumb', src: m.photo, alt: m.name, loading: 'lazy' })
    : el('div', { className: 'med-thumb med-thumb-placeholder', textContent: '💊', ariaHidden: 'true' });
  const row = el('div', { className: 'med' }, thumb, text, el('div', { className: 'qty' }, minus, out, plus), addBtn);
  $('#meds').append(row);
  return [m, row];
};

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
$('#catalog-search-form')?.addEventListener('submit', e => {
  e.preventDefault();
  filter();
});
$('#search').oninput = () => {
  if ($('#header-search')) $('#header-search').value = $('#search').value;
  filter();
};
if ($('#header-search')) {
  $('#header-search').oninput = () => {
    $('#search').value = $('#header-search').value;
    filter();
  };
  $('#header-search-form')?.addEventListener('submit', e => {
    e.preventDefault();
    $('#search').value = $('#header-search').value;
    filter();
    go(0);
    $('#colis').scrollIntoView();
  });
}

const renderMenu = () => {
  const menu = $('#med-menu');
  const categories = ['Tous', ...new Set(MEDS.map(m => m.category).filter(Boolean))];
  menu.replaceChildren(...categories.map(category => el('button', {
    type: 'button',
    className: 'med-menu-item' + (category === activeCategory ? ' active' : ''),
    textContent: category
  })));
  [...menu.children].forEach((button, i) => {
    button.setAttribute('aria-pressed', categories[i] === activeCategory ? 'true' : 'false');
    button.onclick = () => {
      activeCategory = categories[i];
      [...menu.children].forEach((item, k) => {
        const active = k === i;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      filter();
    };
  });
};

let promoApplied = false;
const currentFee = () => (promoApplied ? 0 : FEE);

function refresh() {
  const p = picked();
  const sub = p.reduce((s, m) => s + m.price * cart[m.id], 0);
  const count = p.reduce((s, m) => s + cart[m.id], 0);
  const fee = p.length ? currentFee() : 0;
  $$('.lines').forEach(u => u.replaceChildren(...p.map(m => el('li', {}, el('span', { textContent: cart[m.id] + ' × ' + m.name }), el('span', { textContent: fmt(m.price * cart[m.id]) })))));
  $$('.fee').forEach(f => f.textContent = promoApplied && p.length ? 'Gratuite (BIENVENUE)' : fmt(FEE));
  $$('.total').forEach(t => t.textContent = fmt(p.length ? sub + fee : 0));
  $$('.rxnote').forEach(n => n.hidden = !p.some(m => m.rx));
  $('#toSeal').disabled = $('#send').disabled = !p.length;
  if ($('#cart-count')) $('#cart-count').textContent = count;
  if ($('#drawer-cart-count')) $('#drawer-cart-count').textContent = count;
  if ($('#account-cart-empty')) $('#account-cart-empty').hidden = p.length > 0;
  $('#items').replaceChildren(...p.flatMap((m, i) => [['medication_id', m.id], ['quantity', cart[m.id]]].map(([k, v]) => el('input', { type: 'hidden', name: `items[${i}][${k}]`, value: v }))));
}

$('#promo-apply')?.addEventListener('click', () => {
  const code = ($('#promo-input')?.value || '').trim().toUpperCase();
  const fb = $('#promo-feedback');
  if (code === 'BIENVENUE') {
    promoApplied = true;
    if (fb) fb.textContent = 'Code BIENVENUE appliqué : livraison gratuite !';
  } else {
    promoApplied = false;
    if (fb) fb.textContent = code ? 'Code promo invalide.' : '';
  }
  refresh();
});

let amount = 0, holding = false, prev = 0;
function go(i) {
  $$('.step').forEach(s => s.hidden = +s.dataset.step !== i);
  $$('.steps li').forEach((l, k) => l.classList.toggle('on', k === i));
  amount = 0;
  $('#seal').style.width = 0;
  G.gap = i === 1 ? 1 : 0;
  G.place();
}
$('#toSeal').onclick = () => { if ($('#cart-modal')) $('#cart-modal').hidden = true; go(1); $('#colis').scrollIntoView(); };
$$('.back').forEach(b => b.onclick = () => { holding = false; go(0); });
const show = v => { G.gap = 1 - v; $('#seal').style.width = v * 100 + '%'; };
const sealed = () => { holding = false; beep(880, .5); go(2); $('#customer_name').focus(); };
const tick = t => {
  if (!holding) return;
  amount = Math.min(1, amount + Math.max(0, Math.min(t - prev, 60)) / 1500);
  prev = t;
  show(amount);
  amount >= 1 ? sealed() : requestAnimationFrame(tick);
};
const press = () => { if (!holding) { holding = true; prev = performance.now(); requestAnimationFrame(tick); } };
const release = () => { if (holding) { holding = false; amount = 0; show(0); } };
const hold = $('#hold');
hold.onpointerdown = e => { hold.setPointerCapture(e.pointerId); press(); };
hold.onpointerup = hold.onpointercancel = hold.onblur = hold.onkeyup = release;
hold.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } };
hold.oncontextmenu = e => e.preventDefault();

const nameField = $('#customer_name');
const tag = () => $('#label').textContent = nameField.value.trim().split(/\s+/)[0] || 'Toi';
nameField.oninput = tag;
tag();
const deliver = () => { go(3); };
$('#toDeliver').onclick = deliver;
nameField.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); deliver(); } };

const getStore = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
function syncAccountUI() {
  const acc = getStore('medi_account');
  const activeOrder = getStore('medi_active_order');
  const form = $('#account-form'), summary = $('#account-summary'), cartBox = $('#account-cart');
  if (form && summary) {
    form.hidden = !!acc;
    summary.hidden = !acc;
    if (acc) {
      $('#account-info').textContent = `${acc.name} · ${acc.phone} · ${acc.address}, ${acc.city}`;
      if ($('#account-avatar')) {
        $('#account-avatar').src = acc.photo || '';
        $('#account-avatar').hidden = !acc.photo;
      }
      if ($('#account-toggle')) $('#account-toggle').title = `Compte connecté : ${acc.name}`;
      if ($('#drawer-account')) {
        const lbl = $('#drawer-account .drawer-lbl');
        if (lbl) lbl.textContent = `Compte (${acc.name.split(' ')[0]})`;
      }
      if (!$('#customer_name').value) $('#customer_name').value = acc.name;
      if (!$('#customer_phone').value) $('#customer_phone').value = acc.phone;
      if (!$('#delivery_address').value) $('#delivery_address').value = acc.address;
      if (acc.city) $('#delivery_city').value = acc.city;
      if (acc.email && !$('#customer_email').value) $('#customer_email').value = acc.email;
      tag();
    } else {
      if ($('#account-toggle')) $('#account-toggle').title = 'Compte';
      if ($('#drawer-account')) {
        const lbl = $('#drawer-account .drawer-lbl');
        if (lbl) lbl.textContent = 'Compte';
      }
    }
  }
  if (cartBox) cartBox.hidden = !!activeOrder;
  if (activeOrder && $('#tracking-result') && !$('#tracking-result').textContent) {
    $('#tracking-result').textContent = 'Commande en cours : ' + activeOrder.order_number + ' — statut : ' + (activeOrder.status_label || 'en cours') + '.';
  }
  const notifs = getStore('medi_notifications') || [];
  const orders = getStore('medi_orders') || [];
  const notifList = $('#account-notif-list');
  const emptyOrders = $('#account-orders-empty');
  const dot = $('#account-notif-dot');
  if (dot) dot.hidden = !notifs.some(n => !n.read);
  if (notifList) {
    const items = notifs.length
      ? notifs
      : orders.map(o => ({ title: `Commande ${o.order_number}`, text: `${o.status_label} · ${fmt(o.total_amount)}` }));
    notifList.replaceChildren(...items.slice(0, 8).map(n =>
      el('li', { className: 'account-notif-item' },
        el('strong', { textContent: n.title }),
        el('span', { textContent: n.text })
      )
    ));
    if (emptyOrders) emptyOrders.hidden = items.length > 0;
  }
}

let toastTimer = null;
function showToast(msg) {
  const t = $('#site-toast');
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
}

function addNotification(title, text) {
  const list = getStore('medi_notifications') || [];
  list.unshift({ id: Date.now(), title, text, read: false });
  localStorage.setItem('medi_notifications', JSON.stringify(list.slice(0, 15)));
  syncAccountUI();
  showToast(`${title} — ${text}`);
}

function markNotificationsRead() {
  const list = getStore('medi_notifications') || [];
  if (!list.some(n => !n.read)) return;
  localStorage.setItem('medi_notifications', JSON.stringify(list.map(n => ({ ...n, read: true }))));
  if ($('#account-notif-dot')) $('#account-notif-dot').hidden = true;
}

let lastCreatedOrderNumber = '';
$('#order').onsubmit = async e => {
  e.preventDefault();
  const send = $('#send'), err = $('#orderError');
  send.disabled = true;
  err.hidden = true;
  const f = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v.trim()));
  const payload = {
    customer_name: f.customer_name || 'Client Medi-Express',
    customer_phone: f.customer_phone || '077000000',
    delivery_address: f.delivery_address || 'Libreville',
    delivery_city: f.delivery_city || 'Libreville',
    customer_email: f.customer_email || undefined,
    delivery_notes: f.delivery_notes || undefined,
    payment_method: f.payment_method || 'cash_on_delivery',
    delivery_fee: currentFee(),
    items: picked().map(m => ({ medication_id: m.id, quantity: cart[m.id] }))
  };

  if (!getStore('medi_account') && (f.customer_name || f.customer_phone)) {
    localStorage.setItem('medi_account', JSON.stringify({
      name: payload.customer_name,
      phone: payload.customer_phone,
      address: payload.delivery_address,
      city: payload.delivery_city,
      email: payload.customer_email || '',
      photo: ''
    }));
  }

  const finishOrder = o => {
    lastCreatedOrderNumber = o.order_number;
    const statusLabel = o.status_label || o.status || 'En attente de validation par Pharmacy Shop';
    const totalAmount = o.amounts?.total_amount ?? 0;
    localStorage.setItem('medi_active_order', JSON.stringify({ order_number: o.order_number, status_label: statusLabel }));
    const orders = getStore('medi_orders') || [];
    orders.unshift({
      order_number: o.order_number,
      status: o.status || 'pending',
      status_label: statusLabel,
      total_amount: totalAmount,
      ordered_at: new Date().toISOString()
    });
    localStorage.setItem('medi_orders', JSON.stringify(orders.slice(0, 20)));
    addNotification(`Commande ${o.order_number} confirmée`, `Statut : ${statusLabel}. Total : ${fmt(totalAmount)}.`);
    Object.keys(cart).forEach(k => delete cart[k]);
    promoApplied = false;
    renderCatalog();
    syncAccountUI();
    beep(880, .5);
    $('#order').hidden = true;
    $('#done').hidden = false;
    $('#doneNumber').textContent = o.order_number;
    $('#doneText').textContent = 'Total : ' + fmt(totalAmount) + '. ' + (o.requires_prescription_verification ? "Un pharmacien doit vérifier ton ordonnance avant la livraison." : 'Garde ce numéro pour suivre ta livraison.');
    $('#done').focus();
  };

  try {
    const { data: o } = await api('/orders', { method: 'POST', body: payload });
    finishOrder(o);
  } catch (x) {
    console.warn('Commande en mode local/démo :', x.message);
    const sub = picked().reduce((s, m) => s + m.price * cart[m.id], 0);
    finishOrder({
      order_number: 'ME-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      status: 'pending',
      status_label: 'En attente de validation par Pharmacy Shop',
      amounts: { total_amount: sub + currentFee() },
      requires_prescription_verification: picked().some(m => m.rx)
    });
  }
};

$('#doneTrack')?.addEventListener('click', () => {
  const tModal = $('#tracking-modal');
  if (!tModal) return;
  tModal.hidden = false;
  if (lastCreatedOrderNumber && $('#tracking-code')) {
    $('#tracking-code').value = lastCreatedOrderNumber;
    $('#tracking-form')?.requestSubmit();
  }
});

$('#again').onclick = () => location.reload();

function bindModal(toggleSel, modalSel, closeSel, onClose) {
  const modal = $(modalSel);
  if (!modal) return;
  const close = () => { modal.hidden = true; onClose?.(); };
  if (toggleSel) $(toggleSel)?.addEventListener('click', () => { modal.hidden = false; });
  if (closeSel) $(closeSel)?.addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  return close;
}

bindModal('#account-toggle', '#account-modal', '#account-close', () => stopAccCamera?.());
$('#account-go-colis')?.addEventListener('click', () => { if ($('#account-modal')) $('#account-modal').hidden = true; });
bindModal('#cart-toggle', '#cart-modal', '#cart-close');
bindModal('#tracking-toggle', '#tracking-modal', '#tracking-close');
bindModal('#blood-toggle', '#blood-modal', '#blood-close');

$('#nav-meds')?.addEventListener('click', () => { go(0); });
$('#footer-track')?.addEventListener('click', e => {
  e.preventDefault();
  if ($('#tracking-modal')) $('#tracking-modal').hidden = false;
});
$('#cart-open-rx')?.addEventListener('click', () => {
  if ($('#cart-modal')) $('#cart-modal').hidden = true;
  if ($('#rx-modal')) $('#rx-modal').hidden = false;
});

let pendingAccountPhoto = '', accStream = null;
function stopAccCamera() {
  if (accStream) {
    accStream.getTracks().forEach(t => t.stop());
    accStream = null;
  }
  if ($('#acc-video')) $('#acc-video').hidden = true;
  if ($('#acc-snap-btn')) $('#acc-snap-btn').hidden = true;
  if ($('#acc-cam-btn')) $('#acc-cam-btn').textContent = '📷 Prendre une photo';
}

if ($('#acc-cam-btn') && $('#acc-video') && $('#acc-canvas')) {
  $('#acc-cam-btn').addEventListener('click', async () => {
    if (accStream) { stopAccCamera(); return; }
    try {
      accStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      $('#acc-video').srcObject = accStream;
      $('#acc-video').hidden = false;
      $('#acc-snap-btn').hidden = false;
      $('#acc-cam-btn').textContent = 'Fermer la caméra';
    } catch {
      alert("Impossible d'accéder à la caméra. Vérifie les permissions.");
    }
  });
  $('#acc-snap-btn')?.addEventListener('click', () => {
    const v = $('#acc-video'), cv = $('#acc-canvas');
    if (!v.videoWidth) return;
    const max = 240, scale = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
    cv.width = Math.max(1, Math.round(v.videoWidth * scale));
    cv.height = Math.max(1, Math.round(v.videoHeight * scale));
    cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
    pendingAccountPhoto = cv.toDataURL('image/jpeg', 0.82);
    if ($('#acc_photo_preview')) {
      $('#acc_photo_preview').src = pendingAccountPhoto;
      $('#acc_photo_preview').hidden = false;
    }
    stopAccCamera();
  });
}

if ($('#acc_photo')) {
  $('#acc_photo').addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 240;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * scale));
        cv.height = Math.max(1, Math.round(img.height * scale));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        pendingAccountPhoto = cv.toDataURL('image/jpeg', 0.82);
        if ($('#acc_photo_preview')) {
          $('#acc_photo_preview').src = pendingAccountPhoto;
          $('#acc_photo_preview').hidden = false;
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

if ($('#account-form')) {
  $('#account-form').onsubmit = e => {
    e.preventDefault();
    stopAccCamera();
    const existing = getStore('medi_account') || {};
    const acc = Object.fromEntries(new FormData(e.target));
    acc.photo = pendingAccountPhoto || existing.photo || '';
    localStorage.setItem('medi_account', JSON.stringify(acc));
    syncAccountUI();
  };
  $('#account-edit').onclick = () => {
    const acc = getStore('medi_account') || {};
    ['name', 'phone', 'address', 'city', 'email'].forEach(k => { if ($('#acc_' + k)) $('#acc_' + k).value = acc[k] || ''; });
    pendingAccountPhoto = acc.photo || '';
    if ($('#acc_photo_preview')) {
      $('#acc_photo_preview').src = pendingAccountPhoto;
      $('#acc_photo_preview').hidden = !pendingAccountPhoto;
    }
    $('#account-form').hidden = false;
    $('#account-summary').hidden = true;
  };
  $('#account-logout').onclick = () => {
    pendingAccountPhoto = '';
    if ($('#acc_photo_preview')) $('#acc_photo_preview').hidden = true;
    if ($('#account-avatar')) $('#account-avatar').hidden = true;
    localStorage.removeItem('medi_account');
    syncAccountUI();
  };
}

syncAccountUI();

$('#account-toggle')?.addEventListener('click', markNotificationsRead);

const trackingForm = $('#tracking-form');
if (trackingForm) trackingForm.onsubmit = async e => {
  e.preventDefault();
  const code = $('#tracking-code').value.trim();
  const result = $('#tracking-result');
  result.textContent = 'Recherche…';
  try {
    const response = await api('/orders/track?code=' + encodeURIComponent(code));
    const order = response.data;
    const statusText = order.delivery?.status_label
      ? `${order.status_label} (livraison : ${order.delivery.status_label})`
      : (order.status_label || order.status || 'inconnu');
    localStorage.setItem('medi_active_order', JSON.stringify({ order_number: order.order_number, status_label: statusText }));
    const orders = getStore('medi_orders') || [];
    const idx = orders.findIndex(o => o.order_number === order.order_number);
    if (idx >= 0) {
      orders[idx].status = order.status;
      orders[idx].status_label = statusText;
      localStorage.setItem('medi_orders', JSON.stringify(orders));
    }
    syncAccountUI();
    result.textContent = 'Commande ' + order.order_number + ' — statut : ' + statusText + '.';
  } catch {
    const orders = getStore('medi_orders') || [];
    const localOrder = orders.find(o => o.order_number.toLowerCase() === code.toLowerCase());
    if (localOrder) {
      result.textContent = 'Commande ' + localOrder.order_number + ' — statut : ' + (localOrder.status_label || 'En attente de validation par Pharmacy Shop') + ' · Total : ' + fmt(localOrder.total_amount) + '.';
    } else {
      result.textContent = 'Aucune commande trouvée avec ce numéro.';
    }
  }
};

async function syncOrderStatuses() {
  if (!CONFIG.site && !isLocal) return;
  const orders = getStore('medi_orders') || [];
  let changed = false;
  for (const item of orders.slice(0, 5)) {
    try {
      const res = await api('/orders/track?code=' + encodeURIComponent(item.order_number));
      const live = res.data;
      const newLabel = live.delivery?.status_label
        ? `${live.status_label} (livraison : ${live.delivery.status_label})`
        : (live.status_label || live.status);
      if (live.status && live.status !== item.status) {
        item.status = live.status;
        item.status_label = newLabel;
        changed = true;
        addNotification(`Mise à jour ${item.order_number}`, `Pharmacy Shop : ${newLabel}`);
      }
    } catch { /* ignore offline orders */ }
  }
  if (changed) {
    localStorage.setItem('medi_orders', JSON.stringify(orders));
    syncAccountUI();
  }
}
setInterval(() => { if (!document.hidden) syncOrderStatuses(); }, 15000);

if ($('#blood-form')) {
  $('#blood-form').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const res = $('#blood-result');
    const d = Object.fromEntries(new FormData(e.target));
    if (btn) btn.disabled = true;
    res.textContent = 'Enregistrement en cours…';
    try {
      await api('/blood-donors', {
        method: 'POST',
        body: {
          name: d.name,
          phone: d.phone,
          blood_type: d.group === 'Inconnu' ? 'N/A' : d.group,
          zone: d.city,
          availability: d.date
        }
      });
      res.textContent = `Merci ${d.name} ! Ton inscription au don de sang (${d.group}) pour le ${d.date} a été transmise à la pharmacie.`;
      e.target.reset();
    } catch (error) {
      res.textContent = error.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  };
}

// Photos : Wikimedia Commons (licences libres, crédits affichés sous le catalogue).
const commons = (path, file) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/${encodeURIComponent(file)}/500px-${encodeURIComponent(file)}`;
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

function resolvePhoto(url) {
  if (!url) return '';
  if (!CONFIG.site) return url;
  if (url.startsWith('/')) return CONFIG.site + url;
  return url.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i, CONFIG.site);
}

const formatCategory = c => c ? c.charAt(0).toUpperCase() + c.slice(1) : 'Autres';

const mapApiMed = m => ({
  id: m.id,
  name: m.name,
  generic: m.generic_name,
  category: formatCategory(m.category),
  info: [m.category, m.form].filter(Boolean).join(' · '),
  price: m.price,
  photo: resolvePhoto(m.image_url || m.photo_url || m.image || m.photo || ''),
  stock: m.stock_quantity,
  rx: m.requires_prescription
});

const medsSignature = list => list.map(m => [m.id, m.name, m.price, m.stock, m.rx, m.category, m.photo].join('|')).join(';;');

function renderCatalog() {
  $('#meds').replaceChildren();
  rows = MEDS.map(card);
  if (!MEDS.some(m => m.category === activeCategory) && activeCategory !== 'Tous') activeCategory = 'Tous';
  renderMenu();
  filter();
  refresh();
}

async function load(silent = false) {
  if (!silent) renderMenu();
  const loadLocalCatalog = async () => {
    try {
      const res = await fetch('data/medications.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const items = (json.data || []).filter(m => m.is_active !== false && Number(m.stock_quantity || 0) > 0);
      if (!items.length) throw new Error('Catalogue vide');
      return items.map(mapApiMed);
    } catch {
      return FALLBACK_MEDS;
    }
  };
  if (!CONFIG.site && !isLocal) {
    if (!silent) {
      MEDS = await loadLocalCatalog();
      renderCatalog();
    }
    return;
  }
  try {
    const fresh = (await apiAll('/medications?in_stock=1')).map(mapApiMed);
    if (!silent || medsSignature(fresh) !== medsSignature(MEDS)) {
      MEDS = fresh;
      Object.keys(cart).forEach(id => {
        const found = MEDS.find(m => String(m.id) === String(id));
        if (!found) delete cart[id];
        else if (cart[id] > Math.min(found.stock, 100)) cart[id] = Math.min(found.stock, 100);
      });
      renderCatalog();
    }
  } catch (x) {
    console.warn('API Pharmacy Shop indisponible :', x.message);
    if (!silent) {
      MEDS = await loadLocalCatalog();
      renderCatalog();
    }
  }
}

refresh();
go(0);
load(false);
setInterval(() => { if (!document.hidden) load(true); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(true); });

(() => {
  const modal = $('#promo-modal');
  if (!modal) return;
  const closePromo = () => {
    modal.hidden = true;
    sessionStorage.setItem('medi_promo_dismissed', '1');
  };
  $('#promo-close')?.addEventListener('click', closePromo);
  modal.addEventListener('click', e => { if (e.target === modal) closePromo(); });
  if (!sessionStorage.getItem('medi_promo_dismissed')) {
    setTimeout(() => { modal.hidden = false; }, 1500);
  }
})();

(() => {
  const camBtn = $('#rx-cam-btn');
  const snapBtn = $('#rx-snap-btn');
  const video = $('#rx-video');
  const canvas = $('#rx-canvas');
  const preview = $('#rx-preview');
  const rxForm = $('#rx-form');
  if (!rxForm) return;

  let stream = null;
  let capturedBlob = null;

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    if (video) video.hidden = true;
    if (snapBtn) snapBtn.hidden = true;
    if (camBtn) camBtn.textContent = '📷 Ouvrir la caméra';
  };

  bindModal('#rx-toggle', '#rx-modal', '#rx-close', stopCamera);

  camBtn?.addEventListener('click', async () => {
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
      capturedBlob = null;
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
    canvas.toBlob(blob => { capturedBlob = blob; }, 'image/jpeg', 0.85);
    stopCamera();
  });

  rxForm.onsubmit = async e => {
    e.preventDefault();
    stopCamera();
    const btn = rxForm.querySelector('button[type="submit"]');
    const res = $('#rx-result');
    const fd = new FormData();
    fd.append('patient_name', $('#rx-patient').value.trim());
    fd.append('patient_phone', $('#rx-phone').value.trim());
    const doctor = $('#rx-doctor')?.value.trim();
    if (doctor) fd.append('doctor_name', doctor);
    const notes = $('#rx-notes')?.value.trim();
    if (notes) fd.append('medications_text', notes);

    const file = $('#rx-file')?.files[0];
    if (file) {
      fd.append('file', file);
    } else if (capturedBlob) {
      fd.append('file', capturedBlob, 'ordonnance-scan.jpg');
    }

    if (btn) btn.disabled = true;
    res.textContent = 'Envoi de l\'ordonnance…';
    try {
      await api('/prescriptions', { method: 'POST', body: fd });
      res.textContent = 'Ordonnance transmise à la pharmacie ! Un pharmacien va la vérifier.';
      if (preview) preview.hidden = true;
      capturedBlob = null;
      rxForm.reset();
    } catch (error) {
      res.textContent = error.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeDrawer?.();
    stopCamera();
    stopAccCamera?.();
    $$('.account-modal').forEach(m => {
      if (!m.hidden) {
        m.hidden = true;
        if (m.id === 'promo-modal') sessionStorage.setItem('medi_promo_dismissed', '1');
      }
    });
  });
})();

let closeDrawer;
(() => {
  const drawer = $('#mobile-drawer');
  const backdrop = $('#drawer-backdrop');
  const toggle = $('#menu-toggle');
  if (!drawer || !backdrop || !toggle) return;

  const open = () => {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    $('#drawer-close')?.focus();
  };

  closeDrawer = () => {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');
    toggle.focus();
  };

  toggle.addEventListener('click', () => (drawer.classList.contains('open') ? closeDrawer() : open()));
  $('#drawer-close')?.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  $('#drawer-meds')?.addEventListener('click', () => { go(0); closeDrawer(); });
  $('#drawer-rx')?.addEventListener('click', () => { closeDrawer(); if ($('#rx-modal')) $('#rx-modal').hidden = false; });
  $('#drawer-blood')?.addEventListener('click', () => { closeDrawer(); if ($('#blood-modal')) $('#blood-modal').hidden = false; });
  $('#drawer-tracking')?.addEventListener('click', () => { closeDrawer(); if ($('#tracking-modal')) $('#tracking-modal').hidden = false; });
  $('#drawer-cart')?.addEventListener('click', () => { closeDrawer(); if ($('#cart-modal')) $('#cart-modal').hidden = false; });
  $('#drawer-account')?.addEventListener('click', () => { closeDrawer(); if ($('#account-modal')) $('#account-modal').hidden = false; });
})();

(() => {
  const moonSvg = '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const sunSvg = '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('medi_theme', theme);
    const isLight = theme === 'light';
    if ($('#theme-toggle')) {
      $('#theme-toggle').innerHTML = isLight ? moonSvg : sunSvg;
      $('#theme-toggle').setAttribute('aria-label', isLight ? 'Activer le mode sombre' : 'Activer le mode clair');
      $('#theme-toggle').title = isLight ? 'Mode sombre' : 'Mode clair';
    }
    if ($('#drawer-theme-label')) {
      $('#drawer-theme-label').textContent = isLight ? 'Thème : Clair' : 'Thème : Sombre';
    }
  };
  const saved = localStorage.getItem('medi_theme') || 'dark';
  applyTheme(saved);
  const toggleTheme = () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  $('#theme-toggle')?.addEventListener('click', toggleTheme);
  $('#drawer-theme')?.addEventListener('click', toggleTheme);
})();
