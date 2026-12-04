/* Oceanic Vu: shopping bag, catalog, and affiliate links.
   Everything you normally edit is in the CONFIG section at the top. */
(function () {
  'use strict';

  /* ================= CONFIG ================= */

  // Keep this false while you build. The bag works, but checkout stays closed
  // so nobody can place an order for sample items. Set to true when you're ready.
  var SHOP_LIVE = false;

  var CHECKOUT = {
    email: 'oceanicvu@gmail.com',  // where "Email my order" is sent
    paypalMe: '',                  // your PayPal.Me name, e.g. 'OceanicVu'. Leave '' to hide the PayPal button.
    currency: 'USD'
  };

  // Affiliate IDs. Leave a field '' and that link stays a plain link.
  var AFFILIATE = {
    amazonTag: '',        // Amazon Associates tracking ID, e.g. 'oceanicvu-20'
    awinMerchantId: '',   // Etsy's merchant ID, shown in your Awin account
    awinPublisherId: ''   // your own Awin publisher ID
  };

  // What you sell. SAMPLE ITEMS: replace names, descriptions, and prices.
  // type is 'service' or 'good'. id must be unique and never change once you sell it.
  var CATALOG = [
    { id: 'solar-consult', type: 'service', name: 'Home solar savings consultation',
      desc: 'A one-on-one walkthrough of your bill, roof, and realistic payback.', price: 49 },
    { id: 'ev-charger-consult', type: 'service', name: 'Home EV charging setup consultation',
      desc: 'Charger options, electrical needs, and what charging at home will cost.', price: 49 },
    { id: 'rain-barrel-kit', type: 'good', name: 'Rain barrel starter kit',
      desc: 'Barrel, diverter, and spigot for a simple rainwater setup.', price: 89 },
    { id: 'tree-sponsor', type: 'good', name: 'Sponsor a tree',
      desc: 'We plant and tag a tree on your behalf.', price: 25 }
  ];

  /* ================= END CONFIG ================= */

  var KEY = 'ov_bag_v1';
  var fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: CHECKOUT.currency });
  function money(n) { return fmt.format(n); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function find(id) {
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i];
    return null;
  }

  /* ---------- bag state ---------- */
  var bag = load();
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return a.filter(function (l) { return l && find(l.id) && l.qty > 0; })
        .map(function (l) { return { id: l.id, qty: Math.min(99, Math.floor(l.qty)) }; });
    } catch (e) { return []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) { } }
  function count() { return bag.reduce(function (n, l) { return n + l.qty; }, 0); }
  function total() { return bag.reduce(function (n, l) { return n + find(l.id).price * l.qty; }, 0); }
  function line(id) { for (var i = 0; i < bag.length; i++) if (bag[i].id === id) return bag[i]; return null; }
  function add(id) {
    if (!find(id)) return;
    var l = line(id);
    if (l) l.qty = Math.min(99, l.qty + 1); else bag.push({ id: id, qty: 1 });
    changed();
  }
  function setQty(id, q) {
    var l = line(id); if (!l) return;
    if (q <= 0) bag = bag.filter(function (x) { return x.id !== id; }); else l.qty = Math.min(99, q);
    changed();
  }
  function changed() { save(); render(); }

  /* ---------- drawer ---------- */
  var overlay, panel, lastFocus = null;

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'bag-overlay';
    panel = document.createElement('aside');
    panel.className = 'bag-drawer';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Shopping bag');
    panel.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
    document.body.appendChild(panel);

    overlay.addEventListener('click', close);
    panel.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]');
      if (t) {
        var id = t.getAttribute('data-id'), l = line(id), act = t.getAttribute('data-act');
        if (act === 'inc') setQty(id, (l ? l.qty : 0) + 1);
        if (act === 'dec') setQty(id, (l ? l.qty : 0) - 1);
        if (act === 'rm') setQty(id, 0);
        return;
      }
      if (e.target.closest('[data-close]') || e.target.closest('a[href^="#"], a[href^="index.html#"]')) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(); });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { bag = load(); render(); } });
  }

  function isOpen() { return panel.classList.contains('open'); }
  function open() {
    lastFocus = document.activeElement;
    var mp = document.getElementById('mobilePanel'); if (mp) mp.classList.remove('open');
    overlay.classList.add('open');
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('bag-lock');
    var c = panel.querySelector('.bag-close'); if (c) c.focus();
  }
  function close() {
    overlay.classList.remove('open');
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('bag-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function orderEmailHref() {
    var lines = bag.map(function (l) {
      var p = find(l.id);
      return '- ' + l.qty + ' x ' + p.name + ' (' + money(p.price * l.qty) + ')';
    });
    var body = 'Hi Oceanic Vu,\n\nI\'d like to order:\n' + lines.join('\n') +
      '\n\nTotal: ' + money(total()) + '\n\nName:\nShipping address (for goods):\n';
    return 'mailto:' + CHECKOUT.email + '?subject=' + encodeURIComponent('Oceanic Vu order') +
      '&body=' + encodeURIComponent(body);
  }
  function paypalHref() {
    return 'https://www.paypal.com/paypalme/' + encodeURIComponent(CHECKOUT.paypalMe) + '/' +
      total().toFixed(2) + CHECKOUT.currency;
  }

  function render() {
    // badges
    var n = count();
    document.querySelectorAll('.cart-count').forEach(function (b) {
      b.textContent = n; b.classList.toggle('zero', n === 0);
    });
    document.querySelectorAll('#cartBtn').forEach(function (b) {
      b.setAttribute('aria-label', n ? 'Open bag, ' + n + (n === 1 ? ' item' : ' items') : 'Open bag, empty');
    });
    if (!panel) return;

    var shopHref = document.getElementById('shopGrid') ? '#shop' : 'index.html#shop';
    var html = '<div class="bag-head"><h2>Bag</h2>' +
      '<button type="button" class="bag-close" data-close aria-label="Close bag">\u2715</button></div>';

    if (!bag.length) {
      html += '<div class="bag-empty"><p>Your bag is empty.</p>' +
        '<a href="' + shopHref + '" class="btn btn-ghost">Browse the shop</a></div>';
    } else {
      html += '<div class="bag-items">' + bag.map(function (l) {
        var p = find(l.id);
        return '<div class="bag-item"><div class="bag-item-main">' +
          '<span class="bag-type ' + p.type + '">' + (p.type === 'service' ? 'Service' : 'Good') + '</span>' +
          '<div class="bag-item-name">' + esc(p.name) + '</div>' +
          '<div class="bag-item-price">' + money(p.price) + ' each</div></div>' +
          '<div class="bag-item-side"><div class="bag-qty">' +
          '<button type="button" data-act="dec" data-id="' + esc(p.id) + '" aria-label="Remove one ' + esc(p.name) + '">\u2212</button>' +
          '<span aria-live="polite">' + l.qty + '</span>' +
          '<button type="button" data-act="inc" data-id="' + esc(p.id) + '" aria-label="Add one ' + esc(p.name) + '">+</button></div>' +
          '<div class="bag-line-total">' + money(p.price * l.qty) + '</div>' +
          '<button type="button" class="bag-remove" data-act="rm" data-id="' + esc(p.id) + '">Remove</button></div></div>';
      }).join('') + '</div>';

      html += '<div class="bag-foot"><div class="bag-total"><span>Subtotal</span><strong>' + money(total()) + '</strong></div>';
      if (!SHOP_LIVE) {
        html += '<p class="bag-note">Checkout isn\'t open yet. Your bag is saved on this device.</p>';
      } else {
        html += '<a class="btn btn-primary" href="' + orderEmailHref() + '">1. Email my order</a>';
        if (CHECKOUT.paypalMe) html += '<a class="btn btn-donate" href="' + paypalHref() + '" target="_blank" rel="noopener">2. Pay with PayPal</a>';
        html += '<p class="bag-note">Email your order so we know what you picked' +
          (CHECKOUT.paypalMe ? ', then pay with PayPal' : '') +
          '. Taxes and shipping, if any, are confirmed by email.</p>';
      }
      html += '</div>';
    }
    panel.innerHTML = html;
  }

  /* ---------- shop grid ---------- */
  function renderShop() {
    var grid = document.getElementById('shopGrid');
    if (!grid) return;
    grid.innerHTML = CATALOG.map(function (p) {
      return '<article class="shop-card"><span class="bag-type ' + p.type + '">' +
        (p.type === 'service' ? 'Service' : 'Good') + '</span>' +
        '<h3>' + esc(p.name) + '</h3><p>' + esc(p.desc) + '</p>' +
        '<div class="shop-foot"><span class="shop-price">' + money(p.price) + '</span>' +
        '<button type="button" class="btn btn-primary" data-add="' + esc(p.id) + '">Add to bag</button></div></article>';
    }).join('');
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]'); if (!b) return;
      add(b.getAttribute('data-add'));
      open();
    });
  }

  /* ---------- affiliate links (used by the tree picker) ---------- */
  function affiliateOn() {
    return !!(AFFILIATE.amazonTag || (AFFILIATE.awinMerchantId && AFFILIATE.awinPublisherId));
  }
  function treeLinks(name) {
    var q = encodeURIComponent(name + ' tree seeds');
    var out = [{ label: 'Arbor Day Foundation', href: 'https://www.arborday.org/trees/', sponsored: false }];

    var amazon = 'https://www.amazon.com/s?k=' + q;
    if (AFFILIATE.amazonTag) amazon += '&tag=' + encodeURIComponent(AFFILIATE.amazonTag);
    out.push({ label: 'Search on Amazon', href: amazon, sponsored: !!AFFILIATE.amazonTag });

    var etsy = 'https://www.etsy.com/search?q=' + q;
    var wrapped = !!(AFFILIATE.awinMerchantId && AFFILIATE.awinPublisherId);
    if (wrapped) {
      etsy = 'https://www.awin1.com/cread.php?awinmid=' + encodeURIComponent(AFFILIATE.awinMerchantId) +
        '&awinaffid=' + encodeURIComponent(AFFILIATE.awinPublisherId) + '&ued=' + encodeURIComponent(etsy);
    }
    out.push({ label: 'Search on Etsy', href: etsy, sponsored: wrapped });
    return out;
  }
  function disclosure() {
    if (!affiliateOn()) return '';
    var t = 'Some of these are affiliate links: if you buy through them, Oceanic Vu may earn a small commission at no extra cost to you.';
    if (AFFILIATE.amazonTag) t += ' As an Amazon Associate I earn from qualifying purchases.';
    return t;
  }

  window.OV = { treeLinks: treeLinks, disclosure: disclosure, openBag: open, add: add };

  /* ---------- start ---------- */
  function init() {
    build();
    renderShop();
    render();
    document.addEventListener('click', function (e) {
      if (e.target.closest('#cartBtn') || e.target.closest('[data-open-cart]')) { e.preventDefault(); open(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
