(() => {
  const PHONE = '919498070073';
  const STORE = 'bunfit-order';
  const BUNS_PER_PICTURE = 10;
  const PICTURES = ['butter', 'choco', 'jam', 'oreo'];

  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const chat = lines => `https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;

  /* Site navigation on small screens */
  const toggle = $('.nav-toggle');
  const setNav = open => {
    root.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open);
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => setNav(!root.classList.contains('nav-open')));
  document.addEventListener('click', e => { if (e.target.closest('.nav a') || !e.target.closest('.top')) setNav(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !root.classList.contains('nav-open')) return;
    setNav(false);
    toggle.focus();
  });

  /* Order: the plain WhatsApp links become add buttons that fill one shared order */
  const load = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch { return {}; } };
  const save = order => { try { sessionStorage.setItem(STORE, JSON.stringify(order)); } catch { /* private browsing: the order just isn't remembered */ } };

  const links = $$('.item-buy');
  const names = links.map(link => link.dataset.item);
  const saved = load();
  const order = Object.fromEntries(names.map(name => [name, Math.max(0, Math.min(99, parseInt(saved[name], 10) || 0))]));
  const drawItem = {};

  const drawBar = () => {
    const picked = names.filter(name => order[name]);
    const total = picked.reduce((sum, name) => sum + order[name], 0);
    $('#bar').hidden = !total;
    root.classList.toggle('has-order', total > 0);
    $('#bar-count').textContent = `${total} ${total === 1 ? 'item' : 'items'}`;
    $('#bar-list').textContent = picked.map(name => `${order[name]} ${name}`).join(', ');
    const href = total
      ? chat(["Hi Bun Fit! I'd like to order:", ...picked.map(name => `${order[name]} x ${name}`), '', "Is everything in stock today, and what's the total?"])
      : `https://wa.me/${PHONE}`;
    $$('[data-order]').forEach(link => { link.href = href; });
  };

  const change = (name, by) => {
    order[name] = Math.max(0, Math.min(99, order[name] + by));
    save(order);
    drawItem[name]();
    drawBar();
  };

  const button = (className, text, label, onClick) => {
    const el = Object.assign(document.createElement('button'), { type: 'button', className, textContent: text });
    el.setAttribute('aria-label', label);
    el.addEventListener('click', onClick);
    return el;
  };

  links.forEach(link => {
    const name = link.dataset.item;
    const several = link.parentElement.children.length > 1;
    const short = name.replace(/ Bun$/, '');
    const add = button('btn btn-line item-buy', several ? `Add ${short}` : 'Add to order', `Add ${name} to your order`, () => { change(name, 1); more.focus(); });
    const less = button('', '\u2212', `One less ${name}`, () => { change(name, -1); if (!order[name]) add.focus(); });
    const more = button('', '+', `One more ${name}`, () => change(name, 1));
    const count = document.createElement('span');
    const step = document.createElement('div');
    step.className = 'step';
    step.append(less, count, more);
    link.replaceWith(add, step);
    drawItem[name] = () => {
      add.hidden = order[name] > 0;
      step.hidden = !order[name];
      count.textContent = several ? `${order[name]} ${short}` : order[name];
    };
    drawItem[name]();
  });
  drawBar();

  /* Bulk enquiry: the pile grows with the number, then the answers become one message */
  const form = $('#ask');
  const pile = $('.pile');
  const amount = () => (form.count.value === form.count.max ? `${form.count.max} or more` : `About ${form.count.value}`);

  const spotsFor = n => {
    let base = 1;
    while (base * (base + 1) / 2 < n) base++;
    // Percentages of the pile's box (1.62 wide to 1 tall); each bun is 1.3 wide to 1 tall and overlaps its neighbours.
    const width = Math.min(30, 96 / (1 + (base - 1) * .85));
    const rise = width / 1.3 * 1.62 * .68;
    const spots = [];
    for (let row = 0; spots.length < n; row++) {
      const inRow = Math.min(base - row, n - spots.length);
      for (let i = 0; i < inRow; i++) spots.push({ width, left: 50 - width / 2 + (i - (inRow - 1) / 2) * width * .85, bottom: row * rise });
    }
    return spots;
  };

  const drawPile = () => {
    const spots = spotsFor(form.count.value / BUNS_PER_PICTURE);
    while (pile.children.length > spots.length) pile.lastChild.remove();
    spots.forEach((spot, i) => {
      const img = pile.children[i] || pile.appendChild(Object.assign(new Image(), { src: `images/buns/${PICTURES[i % PICTURES.length]}.webp`, alt: '' }));
      Object.assign(img.style, { width: `${spot.width}%`, left: `${spot.left}%`, bottom: `${spot.bottom}%` });
    });
    $('#count-out').textContent = amount();
  };
  form.count.addEventListener('input', drawPile);
  drawPile();

  const now = new Date();
  form.date.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const date = form.date.value && new Date(`${form.date.value}T00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
    const name = form.elements.name.value.trim();
    window.open(chat([
      "Hi Bun Fit! I'd like to ask about a bulk order.",
      `For: ${form.what.value}`,
      `Buns: ${amount()}`,
      ...(date ? [`Date: ${date}`] : []),
      ...(name ? [`Name: ${name}`] : [])
    ]), '_blank', 'noopener');
  });
})();
