import { categories } from './catalogue.js';

const byId = id => document.getElementById(id);
const sidebar = byId('sidebar');
const overlay = byId('overlay');
const menu = byId('menuButton');
const search = byId('searchInput');
const headerSearch = byId('headerSearch');
const searchToggle = headerSearch.querySelector('summary');
headerSearch.addEventListener('toggle', () => {
  if (headerSearch.open) search.focus({preventScroll:true});
});
document.addEventListener('pointerdown', event => {
  if (headerSearch.open && !headerSearch.contains(event.target)) headerSearch.open = false;
});
headerSearch.addEventListener('keydown', event => {
  if (event.key === 'Escape' && headerSearch.open) {
    event.preventDefault();
    headerSearch.open = false;
    searchToggle.focus();
  }
});
const cards = [...document.querySelectorAll('[data-group]')];
const filterButtons = [...document.querySelectorAll('button[data-filter]')];
const intakeStatus = byId('intakeStatus');
const form = byId('orderForm');
const category = byId('customerCategory');
const product = byId('customerProduct');
const formStatus = byId('formStatus');
const submit = form.querySelector('button[type="submit"]');
const trackButton = byId('trackButton');
const trackingStatus = byId('trackingStatus');
const statuses = {
  received: 'Received',
  reviewing: 'Under review',
  offer_sent: 'Offer sent',
  processing: 'Processing',
  delivered: 'Delivered',
  closed: 'Closed',
};
let filter = '';
let pending;

function createRequestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
byId('year').textContent = new Date().getFullYear();
for (const [id, name] of Object.entries(categories)) category.add(new Option(name, id));

function setMenu(open) {
  sidebar.classList.toggle('open', open);
  overlay.classList.toggle('show', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'false';
  setMenu(open);
  if (open) sidebar.querySelector('a').focus();
});
overlay.addEventListener('click', () => {
  setMenu(false);
  menu.focus();
});
sidebar.addEventListener('click', event => {
  if (event.target.closest('a') && sidebar.classList.contains('open')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && sidebar.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

function showResults() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let visible = 0;
  for (const card of cards) {
    const haystack = (card.dataset.search + ' ' + categories[card.dataset.group]).toLowerCase();
    card.hidden = Boolean(filter && card.dataset.group !== filter) ||
      !terms.every(term => haystack.includes(term));
    if (!card.hidden) visible++;
  }
  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
  byId('catalogueStatus').textContent = visible
    ? `${visible} ${visible === 1 ? 'result' : 'results'}`
    : 'No matches. Try a different search or category.';
}

const views = [...document.querySelectorAll('[data-view]')];
function route() {
  const hash = location.hash.slice(1);
  const page = hash.startsWith('track=') ? 'track' : hash === 'categories' ? 'home' : ['featured','order','track','privacy','faq','how-it-works'].includes(hash) ? hash : 'home';
  for (const view of views) {
    const key = view.dataset.view;
    view.hidden = key === 'catalogue' ? !['home','featured'].includes(page) : key !== page;
  }
  byId('shopTitle').textContent = page === 'home' ? 'Explore products' : 'Shop products';
  byId('viewAll').hidden = page !== 'home';
  document.querySelector('.filters').hidden = page === 'home';
  byId('catalogueStatus').hidden = page === 'home';
  for (const link of document.querySelectorAll('.nav a,.bottom-nav a')) {
    const active = link.hash === '#' + page && !link.hasAttribute('data-filter');
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  }
  if (page === 'home') { filter = ''; search.value = ''; showResults(); }
  setMenu(false);
  window.scrollTo(0,0);
}
for (const control of document.querySelectorAll('[data-filter]')) {
  control.addEventListener('click', event => {
    filter = control.dataset.filter;
    if (control.matches('a')) {
      event.preventDefault(); search.value = '';
      if (location.hash !== '#featured') location.hash = 'featured'; else route();
    }
    showResults();
  });
}
for (const link of document.querySelectorAll('a[href="#featured"]:not([data-filter])')) {
  link.addEventListener('click', () => { filter = ''; search.value = ''; showResults(); });
}
search.addEventListener('input', () => {
  filter = ''; showResults();
  if (search.value.trim() && location.hash !== '#featured') location.hash = 'featured';
});
search.addEventListener('keydown', event => {
  if (event.key === 'Enter') { location.hash = 'featured'; route(); headerSearch.open = false; byId('featured').focus({preventScroll:true}); }
});
window.addEventListener('hashchange', route);
showResults();
route();

const categoryDescriptions = Object.freeze({
  'gaming-topup': 'In-game currency and credit top-ups. Game titles, servers and package options will be confirmed before listings are published.',
  'gaming-subscription': 'Game passes and membership plans. Supported platforms, regions and durations will be confirmed before listings are published.',
  streaming: 'Streaming subscription options. Plan details, supported regions, validity and delivery terms will be confirmed before listings are published.',
  'software-ai': 'AI tools and software subscriptions. Plan details, account eligibility and license terms will be checked before listings are published.',
  'other-digital': 'Additional eligible digital products. Exact product details and delivery terms will be published only after verification.'
});
const categoryDialog = byId('categoryDialog');
const categoryDialogTitle = byId('categoryDialogTitle');
const categoryDialogDescription = byId('categoryDialogDescription');

for (const card of cards) {
  const trigger = card.querySelector('[data-category-details]');
  if (!trigger) continue;
  trigger.addEventListener('click', () => {
    const group = card.dataset.group;
    categoryDialogTitle.textContent = categories[group] || 'Product category';
    categoryDialogDescription.textContent = categoryDescriptions[group] || 'Details will be published after verification.';
    categoryDialog.showModal();
  });
}
function closeCategoryDialog() {
  if (categoryDialog.open) categoryDialog.close();
}
byId('closeCategoryDialog').addEventListener('click', closeCategoryDialog);
byId('dialogCloseSecondary').addEventListener('click', closeCategoryDialog);
categoryDialog.addEventListener('click', event => {
  if (event.target === categoryDialog) closeCategoryDialog();
});

function createTimeout(ms) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return { signal: AbortSignal.timeout(ms), cleanup: () => {} };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cleanup: () => clearTimeout(timer) };
}
async function api(path, payload) {
  const timeout = createTimeout(payload ? 12000 : 8000);
  let response;
  try {
    response = await fetch(path, payload ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: timeout.signal,
    } : { signal: timeout.signal });
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error('The request timed out. Please try again.');
      timeoutError.name = 'TimeoutError';
      throw timeoutError;
    }
    throw error;
  } finally {
    timeout.cleanup();
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('The request service is temporarily unavailable.');
  }
  if (!response.ok) throw new Error(data.error || 'The request service is temporarily unavailable.');
  return data;
}

async function loadIntake() {
  try {
    const { open, contact } = await api('/api/intake');
    form.hidden = !open;
    intakeStatus.textContent = open
      ? 'Share the exact product and a reply email. You will receive a tracking link after your request is saved.'
      : 'Order requests are currently closed. You can still browse the catalogue.';
    if (contact) {
      const link = byId('privacyContact');
      link.href = 'mailto:' + contact;
      link.textContent = contact;
      link.hidden = false;
    }
  } catch {
    intakeStatus.textContent = 'Order requests are currently unavailable. You can still browse the catalogue.';
  }
}
loadIntake();

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (form.hidden || submit.disabled) return;
  const fields = Object.fromEntries(new FormData(form));
  const signature = JSON.stringify(fields);
  if (!pending || pending.signature !== signature) {
    pending = {
      signature,
      id: createRequestId(),
      key: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte =>
        byte.toString(16).padStart(2, '0')).join(''),
    };
  }
  submit.disabled = true;
  byId('receipt').hidden = true;
  formStatus.textContent = 'Sending request…';
  try {
    const { id } = await api('/api/requests', { ...fields, id: pending.id, key: pending.key });
    if (id !== pending.id) throw new Error('The request could not be verified. Try again.');
    const url = new URL(location.href);
    url.hash = 'track=' + id + '.' + pending.key;
    byId('receiptLink').href = url.hash;
    byId('receiptURL').value = url.href;
    byId('receiptId').textContent = 'Reference ' + id;
    byId('receipt').hidden = false;
    formStatus.textContent = 'Request saved. Keep your private link to check for updates.';
    byId('receiptLink').focus();
    form.reset();
    pending = null;
  } catch (error) {
    formStatus.textContent = error.name === 'TimeoutError' || error.name === 'AbortError' || error instanceof TypeError
      ? 'No confirmation received. Try again with the same details.'
      : error.message;
  } finally {
    submit.disabled = false;
  }
});
byId('receiptURL').addEventListener('focus', event => event.target.select());

async function track() {
  const match = location.hash.match(/^#track=([a-f\d-]{36})\.([a-f\d]{64})$/);
  trackButton.hidden = !match;
  if (!match) {
    trackingStatus.textContent = '';
    return;
  }
  byId('track').scrollIntoView({ block: 'start' });
  trackingStatus.textContent = 'Checking status…';
  try {
    const data = await api('/api/requests/status', { id: match[1], key: match[2] });
    if (location.hash !== match[0]) return;
    const time = new Date(data.updated_at.replace(' ', 'T') + 'Z');
    trackingStatus.textContent = `${statuses[data.status]} · Updated ${time.toLocaleString()}`;
  } catch (error) {
    if (location.hash === match[0]) trackingStatus.textContent = error.message;
  }
}
window.addEventListener('hashchange', track);
trackButton.addEventListener('click', track);
track();
