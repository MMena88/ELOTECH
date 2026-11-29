import { INITIAL_PRODUCTS, CATEGORIES, findProducts, productImage } from './productsData.js';
import { CartManager } from './cart.js';
import { ProductModal } from './productModal.js';
import { ChatbotCheckout } from './chatbot.js';
import { initReceiptModal } from './receipt.js';
import { getProducts, isSupabaseConfigured } from './supabaseClient.js';
import { initSupabaseModal } from './supabaseModal.js';
import { getActiveCurrency, formatPrice, setActiveCurrency, onCurrencyChange, fetchLiveRates } from './currency.js';
import { sounds } from './sound.js';
import { escapeHtml as h, bindDialog, icon } from './ui.js';

const byId = id => document.getElementById(id);
const cart = new CartManager();
const bag = byId('cart-drawer');
const search = byId('global-search-input');
const grid = byId('products-grid');
const filters = byId('category-filters');
const catalog = byId('catalog-section');
const all = 'Todos';
const categoryIcons = ['grid', 'audio', 'home', 'watch', 'bottle'];
let products = INITIAL_PRODUCTS;
let category = all;
let toastTimer;
const added = () => {
  const toast = byId('toast');
  toast.textContent = 'Producto añadido a tu bolsa';
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'),1900);
};
const details = new ProductModal(cart, added);
const browse = () => catalog.scrollIntoView({block: 'start'});
const chat = new ChatbotCheckout(cart, () => products, browse, product => details.open(product));

function tone(product) {
  if (product.brand === 'Divoom' || product.category === 'Wearables') return 'violet';
  if (product.image === 'fire-tv' || product.category === 'Lifestyle') return 'orange';
  return 'cyan';
}

const slides = [
  {id: 'gume-airpods-pro-3', title: 'AirPods', accent: 'Pro 3.', image: '/products/airpods-campaign.webp', tone: 'cyan', description: 'Cancelación activa de ruido y audio espacial para escuchar cada detalle.'},
  {id: 'gume-timebox-evo', title: 'TimeBox', accent: 'Evo.', image: '/products/timebox-evo.webp', tone: 'violet', description: 'Tu música, tus animaciones y 256 píxeles para darle vida a tu escritorio.'},
  {id: 'gume-fire-tv-4k', title: 'Fire TV', accent: 'Stick 4K.', image: '/products/fire-tv.webp', tone: 'orange', description: 'Películas, series y control por voz con Alexa en tu pantalla 4K.'}
];
let slideIndex = 0;
function currentProduct() { return products.find(p => p.id === slides[slideIndex].id); }

function renderHero() {
  const slide = slides[slideIndex];
  const product = currentProduct();
  if (!product) return;
  byId('hero-panel').dataset.tone = slide.tone;
  byId('hero-kicker').innerHTML = h(product.brand)+' <i></i> '+h(product.category);
  byId('hero-title').innerHTML = h(slide.title)+' <em>'+h(slide.accent)+'</em>';
  byId('hero-desc').textContent = slide.description;
  byId('hero-price').textContent = formatPrice(product.price);
  byId('hero-photo').setAttribute('src',slide.image);
  byId('hero-pages').innerHTML = slides.map((s,i) => '<button type="button" data-slide="'+i+'" aria-label="Destacar '+h(s.title+' '+s.accent.replace(/\.$/,''))+'" aria-current="'+(i === slideIndex)+'"></button>').join('');
}

function changeSlide(index) {
  slideIndex = (index + slides.length) % slides.length;
  renderHero();
}
byId('slide-prev').addEventListener('click', () => changeSlide(slideIndex-1));
byId('slide-next').addEventListener('click', () => changeSlide(slideIndex+1));
byId('hero-pages').addEventListener('click', e => { const b=e.target.closest('[data-slide]'); if (b) changeSlide(Number(b.dataset.slide)); });
byId('hero-detail').addEventListener('click', () => details.open(currentProduct()));

function renderCatalog() {
  const matches = findProducts(products,search.value).filter(p => category === all || p.category === category);
  grid.innerHTML = matches.map(p => {
    const label = h(p.name);
    return '<article class="product-card" data-id="'+h(p.id)+'" data-tone="'+tone(p)+'" data-wide="'+(p.brand === 'Owala' || p.image === 'fire-tv-hd')+'">'+
      '<button type="button" class="product-art" data-action="view" aria-label="Ver '+label+'"><img src="'+productImage(p)+'" alt="" loading="lazy" decoding="async"></button>'+
      '<div class="card-info"><span class="card-brand">'+h(p.brand)+'</span><h3 class="card-title"><button type="button" data-action="view">'+label+'</button></h3>'+
      '<div class="card-bottom"><span class="card-price">'+h(formatPrice(p.price))+'</span><button class="add-icon" data-action="add" type="button" aria-label="'+(p.colors ? 'Elegir color de ' : 'Añadir ')+label+'">'+icon('plus')+'</button></div></div></article>';
  }).join('');
  byId('result-count').textContent = matches.length+(matches.length === 1 ? ' producto' : ' productos');
  byId('empty-products-state').hidden = Boolean(matches.length);
  filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.category === category)));
}

filters.innerHTML = [all, ...CATEGORIES].map((c,i) => '<button type="button" class="filter-btn" data-category="'+h(c)+'">'+icon(categoryIcons[i])+h(c)+'</button>').join('');
filters.addEventListener('click', e => {
  const button = e.target.closest('[data-category]');
  if (button) { category = button.dataset.category; renderCatalog(); }
});
search.addEventListener('input', renderCatalog);
byId('reset-filters-btn').addEventListener('click', () => { category = all; search.value = ''; renderCatalog(); });
document.querySelector('.search-trigger').addEventListener('click', () => { browse(); search.focus({preventScroll:true}); });
grid.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const p = products.find(item => item.id === button.closest('article').dataset.id);
  if (button.dataset.action === 'view' || p.colors) details.open(p);
  else { cart.addItem(p); added(); }
});

function renderBag() {
  const rows = cart.getCart();
  byId('cart-badge-count').textContent = cart.getItemCount();
  byId('cart-drawer-toggle').setAttribute('aria-label','Abrir bolsa, '+cart.getItemCount()+' productos');
  byId('cart-bottom').hidden = !rows.length;
  byId('cart-items-container').innerHTML = rows.length ? rows.map(item =>
    '<div class="cart-row" data-row="'+h(item.id)+'"><img src="'+productImage(item)+'" alt=""><div><h3>'+h(item.name)+'</h3>'+
    (item.color ? '<small>'+h(item.color)+'</small><br>' : '')+
    '<div class="quantity"><button data-delta="-1" aria-label="Quitar una unidad de '+h(item.name)+'">'+icon('minus')+'</button><output>'+item.quantity+'</output><button data-delta="1" aria-label="Agregar una unidad de '+h(item.name)+'">'+icon('plus')+'</button></div></div><strong>'+h(formatPrice(item.price*item.quantity))+'</strong></div>'
  ).join('') : '<div class="empty-state"><h3>Tu bolsa está vacía</h3><p>Explorá los modelos y elegí tus favoritos.</p><button class="button secondary" data-browse>Ir al catálogo</button></div>';
  byId('cart-summary').innerHTML = (cart.getDiscountAmount() ? '<div class="summary-row"><span>Subtotal</span><b>'+h(formatPrice(cart.getRawSubtotal()))+'</b></div><div class="summary-row"><span>Descuento</span><b>−'+h(formatPrice(cart.getDiscountAmount()))+'</b></div>' : '')+
    '<div class="summary-row total"><span>Total</span><b>'+h(formatPrice(cart.getSubtotal()))+'</b></div>';
}
byId('cart-items-container').addEventListener('click', e => {
  const button=e.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-browse')) { bag.close(); browse(); return; }
  const item = cart.getCart().find(row => row.id === button.closest('[data-row]').dataset.row);
  if (item) cart.updateQuantity(item.id, item.quantity + Number(button.dataset.delta));
});
byId('coupon-form').addEventListener('submit', e => {
  e.preventDefault(); byId('coupon-message').textContent = cart.applyCoupon(byId('coupon-input').value).message;
});
byId('cart-drawer-toggle').addEventListener('click', () => { renderBag(); bag.showModal(); });
byId('clear-cart-btn').addEventListener('click', () => { cart.clearCart(); byId('coupon-message').textContent = ''; byId('coupon-input').value = ''; });
byId('start-checkout-bot-btn').addEventListener('click', () => { bag.close(); chat.open(true); });

const menu = byId('mobile-nav');
const toggle = document.querySelector('.mobile-toggle');
function closeMenu() { menu.hidden = true; toggle.setAttribute('aria-expanded','false'); }
toggle.addEventListener('click', () => { menu.hidden = !menu.hidden; toggle.setAttribute('aria-expanded',String(!menu.hidden)); });
menu.addEventListener('click', closeMenu);
document.querySelectorAll('[data-chat]').forEach(b => b.addEventListener('click', () => { closeMenu(); chat.open(); }));
document.querySelectorAll('dialog').forEach(bindDialog);
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
const currency = byId('currency-select');
currency.value = getActiveCurrency();
currency.addEventListener('change', () => { setActiveCurrency(currency.value); if (currency.value !== 'USD') fetchLiveRates(); });
onCurrencyChange(() => { renderHero(); renderCatalog(); renderBag(); details.updatePriceDisplay(); });
const sound = byId('sound-toggle-btn');
function soundState() { sound.setAttribute('aria-pressed',String(sounds.enabled)); sound.setAttribute('title',sounds.enabled ? 'Silenciar efectos' : 'Activar efectos'); }
sound.addEventListener('click', () => { sounds.toggleSound(); soundState(); });
soundState();
cart.onCartChange(renderBag);
async function loadCatalog() {
  products = await getProducts();
  cart.syncCatalog(products);
  renderHero();
  renderCatalog();
}
initReceiptModal();
initSupabaseModal(loadCatalog);
renderHero(); renderCatalog(); renderBag();
if (isSupabaseConfigured()) loadCatalog();
else cart.syncCatalog(products);
if (getActiveCurrency() !== 'USD') fetchLiveRates();
