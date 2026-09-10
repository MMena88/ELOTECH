// ====================================================================
// ELOTECH - CONTROLADOR PRINCIPAL DE LA APLICACIÓN
// ====================================================================

import { CartManager } from './cart.js';
import { ProductModal } from './productModal.js';
import { ChatbotCheckout } from './chatbot.js';
import { showReceiptModal, initReceiptModal } from './receipt.js';
import { initSupabaseModal } from './supabaseModal.js';
import { getProducts } from './supabaseClient.js';
import { getProductIllustration } from './productsData.js';
import { 
  getActiveCurrency, 
  setActiveCurrency, 
  formatPrice, 
  onCurrencyChange, 
  fetchLiveRates,
  getExchangeRates 
} from './currency.js';
import { sounds } from './sound.js';

// Estado global de productos
let allProducts = [];
let currentCategory = 'ALL';
let searchQuery = '';

// Instancias de gestión
const cartManager = new CartManager();
const productModal = new ProductModal(cartManager);

// Exponer modal de recibos globalmente para el Chatbot
window.showReceiptModal = showReceiptModal;

// Instanciar Chatbot de Checkout
const chatbot = new ChatbotCheckout(cartManager, (completedOrder) => {
  console.log('[ELOTECH] Orden completada exitosamente:', completedOrder);
  updateCartDrawerUI();
});

// ====================================================================
// INICIALIZACIÓN
// ====================================================================
document.addEventListener('DOMContentLoaded', async () => {
  initDOMListeners();
  initReceiptModal();
  initSupabaseModal(() => {
    // Al cambiar config de Supabase, recargar productos
    loadProducts();
  });

  // Cargar productos
  await loadProducts();

  // Actualizar UI inicial del carrito
  updateCartDrawerUI();

  // Sincronizar tasas de cambio cripto en vivo
  fetchLiveRates().then(() => {
    updateTickerRates();
  });

  // Re-escuchar cambios de divisa global
  onCurrencyChange((currency, meta) => {
    console.log(`[ELOTECH] Moneda cambiada a: ${currency}`);
    renderProducts();
    updateCartDrawerUI();
    productModal.updatePriceDisplay();
    updateCurrencySelectUI();
  });
});

// ====================================================================
// CARGA Y RENDERIZADO DE PRODUCTOS
// ====================================================================
async function loadProducts() {
  const grid = document.getElementById('products-grid');
  if (grid) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--neon-green);">
        <div class="stat-value" style="font-size: 2rem;">🌽</div>
        <p>Sincronizando inventario con la red biocibernética...</p>
      </div>
    `;
  }

  allProducts = await getProducts();
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById('products-grid');
  const emptyState = document.getElementById('empty-products-state');
  if (!grid) return;

  const activeCurr = getActiveCurrency();

  // Filtrado por categoría y búsqueda
  const filtered = allProducts.filter(product => {
    const matchesCat = (currentCategory === 'ALL' || product.category === currentCategory);
    const matchesSearch = searchQuery === '' || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.style.display = 'none';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  grid.style.display = 'grid';
  if (emptyState) emptyState.style.display = 'none';

  grid.innerHTML = filtered.map(product => {
    const formattedPrice = formatPrice(product.price, activeCurr);

    const specsPreview = (product.specs || []).slice(0, 2).map(s => 
      `<span class="mini-spec">${s.label}: ${s.value}</span>`
    ).join('');

    return `
      <article class="product-card" data-id="${product.id}">
        <div class="card-top" data-action="quickview">
          <span class="card-badge">${product.badge || 'BIO-TECH'}</span>
          ${getProductIllustration(product.svgType)}
          <button type="button" class="quick-view-overlay-btn" data-action="quickview">
            👁️ Vista Rápida
          </button>
        </div>

        <div class="card-body">
          <div class="card-category">${product.category}</div>
          <h3 class="card-title" data-action="quickview">${product.name}</h3>
          <p class="card-description">${product.description}</p>
          
          <div class="card-specs-mini">
            ${specsPreview}
          </div>

          <div class="card-footer">
            <div class="card-price-block">
              <span class="price-value">${formattedPrice}</span>
              <span class="price-sub">${activeCurr === 'USD' ? 'Precio regular' : 'Equivalente en vivo'}</span>
            </div>

            <button type="button" class="add-btn" data-action="add-to-cart" title="Añadir a la cesta">
              <span>+ Añadir</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Vincular eventos a las tarjetas recién creadas
  grid.querySelectorAll('.product-card').forEach(card => {
    const productId = card.getAttribute('data-id');
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    // Quickview en imagen o título
    card.querySelectorAll('[data-action="quickview"]').forEach(el => {
      el.addEventListener('click', () => {
        productModal.open(product);
      });
    });

    // Añadir directo al carrito
    const addBtn = card.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        cartManager.addItem(product, 1);
        
        // Animación visual de botón
        const originalText = addBtn.innerHTML;
        addBtn.innerHTML = '<span>✅ ¡Listo!</span>';
        setTimeout(() => {
          addBtn.innerHTML = originalText;
        }, 800);
      });
    }
  });
}

// ====================================================================
// GESTIÓN Y UI DEL CARRITO DE COMPRAS
// ====================================================================
function updateCartDrawerUI() {
  const badgeCount = document.getElementById('cart-badge-count');
  const countTitle = document.getElementById('cart-count-title');
  const container = document.getElementById('cart-items-container');
  const subtotalUsdEl = document.getElementById('cart-subtotal-usd');
  const totalActiveEl = document.getElementById('cart-total-active');
  const activeCurrLabel = document.getElementById('cart-active-currency-label');
  const discountRow = document.getElementById('cart-discount-row');
  const discountVal = document.getElementById('cart-discount-val');

  const count = cartManager.getItemCount();
  const cart = cartManager.getCart();
  const activeCurr = getActiveCurrency();
  const subtotalUSD = cartManager.getSubtotal();
  const rawSubtotalUSD = cartManager.getRawSubtotal();
  const discountAmount = cartManager.getDiscountAmount();

  if (badgeCount) badgeCount.textContent = count;
  if (countTitle) countTitle.textContent = count;
  if (activeCurrLabel) activeCurrLabel.textContent = activeCurr;

  if (subtotalUsdEl) subtotalUsdEl.textContent = `$${rawSubtotalUSD.toFixed(2)}`;
  if (totalActiveEl) totalActiveEl.textContent = formatPrice(subtotalUSD, activeCurr);

  if (discountRow && discountVal) {
    if (discountAmount > 0) {
      discountRow.style.display = 'flex';
      discountVal.textContent = `-$${discountAmount.toFixed(2)} (${cartManager.discountPercent * 100}%)`;
    } else {
      discountRow.style.display = 'none';
    }
  }

  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty-message">
        <div class="cart-empty-icon">🌽📦</div>
        <h4>Tu cesta de cosecha está vacía</h4>
        <p>Añade mazorcas o esquites para comenzar tu pedido.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = cart.map(item => {
    const itemPriceFormatted = formatPrice(item.price * item.quantity, activeCurr);

    return `
      <div class="cart-item-row" data-id="${item.id}">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${itemPriceFormatted}</div>
        </div>

        <div class="cart-qty-controls">
          <button type="button" class="qty-btn-sm" data-action="decrease">-</button>
          <span class="qty-val-sm">${item.quantity}</span>
          <button type="button" class="qty-btn-sm" data-action="increase">+</button>
        </div>

        <button type="button" class="cart-item-delete-btn" data-action="delete" title="Eliminar">🗑️</button>
      </div>
    `;
  }).join('');

  // Eventos de controles de cantidad y eliminación en el carrito
  container.querySelectorAll('.cart-item-row').forEach(row => {
    const productId = row.getAttribute('data-id');

    row.querySelector('[data-action="decrease"]')?.addEventListener('click', () => {
      const item = cart.find(i => i.id === productId);
      if (item) cartManager.updateQuantity(productId, item.quantity - 1);
    });

    row.querySelector('[data-action="increase"]')?.addEventListener('click', () => {
      const item = cart.find(i => i.id === productId);
      if (item) cartManager.updateQuantity(productId, item.quantity + 1);
    });

    row.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      cartManager.removeItem(productId);
    });
  });
}

// Suscribirse a cambios en el carrito
cartManager.onCartChange(() => {
  updateCartDrawerUI();
});

// ====================================================================
// EVENT LISTENERS DEL DOM
// ====================================================================
function initDOMListeners() {
  // Drawer del Carrito
  const cartToggle = document.getElementById('cart-drawer-toggle');
  const cartClose = document.getElementById('cart-drawer-close');
  const cartOverlay = document.getElementById('cart-drawer-overlay');
  const clearCartBtn = document.getElementById('clear-cart-btn');
  const startCheckoutBotBtn = document.getElementById('start-checkout-bot-btn');

  if (cartToggle && cartOverlay) {
    cartToggle.addEventListener('click', () => {
      sounds.playClick();
      cartOverlay.classList.add('active');
    });
  }

  if (cartClose && cartOverlay) {
    cartClose.addEventListener('click', () => {
      sounds.playClick();
      cartOverlay.classList.remove('active');
    });
  }

  if (cartOverlay) {
    cartOverlay.addEventListener('click', (e) => {
      if (e.target === cartOverlay) {
        cartOverlay.classList.remove('active');
      }
    });
  }

  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      if (confirm('¿Vaciar toda la cesta de compras?')) {
        cartManager.clearCart();
      }
    });
  }

  // Iniciar Checkout con Chatbot desde el Carrito
  if (startCheckoutBotBtn) {
    startCheckoutBotBtn.addEventListener('click', () => {
      sounds.playClick();
      if (cartOverlay) cartOverlay.classList.remove('active');
      chatbot.open(true);
    });
  }

  // Hero CTAs
  const heroExploreBtn = document.getElementById('hero-explore-btn');
  const heroBotBtn = document.getElementById('hero-bot-btn');
  const openChatCtaBtn = document.getElementById('open-chat-cta-btn');

  if (heroExploreBtn) {
    heroExploreBtn.addEventListener('click', () => sounds.playClick());
  }
  if (heroBotBtn) {
    heroBotBtn.addEventListener('click', () => {
      sounds.playClick();
      chatbot.open(false);
    });
  }
  if (openChatCtaBtn) {
    openChatCtaBtn.addEventListener('click', () => {
      sounds.playClick();
      chatbot.open(false);
    });
  }

  // Filtros de Categoría
  const categoryFilters = document.querySelectorAll('.category-filters .filter-btn');
  categoryFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      sounds.playClick();
      categoryFilters.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-category');
      renderProducts();
    });
  });

  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      sounds.playClick();
      currentCategory = 'ALL';
      searchQuery = '';
      const searchInput = document.getElementById('global-search-input');
      if (searchInput) searchInput.value = '';
      categoryFilters.forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-category') === 'ALL');
      });
      renderProducts();
    });
  }

  // Buscador Global
  const searchInput = document.getElementById('global-search-input');
  const clearSearchBtn = document.getElementById('clear-search-btn');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      if (clearSearchBtn) {
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
      }
      renderProducts();
    });
  }

  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      sounds.playClick();
      searchInput.value = '';
      searchQuery = '';
      clearSearchBtn.style.display = 'none';
      renderProducts();
    });
  }

  // Selector de Divisa Cripto / USD
  const currencySelect = document.getElementById('currency-select');
  if (currencySelect) {
    currencySelect.value = getActiveCurrency();
    currencySelect.addEventListener('change', (e) => {
      sounds.playClick();
      setActiveCurrency(e.target.value);
    });
  }

  // Toggle de Sonido
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const soundIcon = document.getElementById('sound-icon');
  if (soundToggleBtn && soundIcon) {
    soundIcon.textContent = sounds.enabled ? '🔊' : '🔇';
    soundToggleBtn.addEventListener('click', () => {
      const isEnabled = sounds.toggleSound();
      soundIcon.textContent = isEnabled ? '🔊' : '🔇';
    });
  }

  // Cupón de descuento
  const couponInput = document.getElementById('coupon-input');
  const applyCouponBtn = document.getElementById('apply-coupon-btn');
  const couponMsg = document.getElementById('coupon-message');

  if (applyCouponBtn && couponInput) {
    applyCouponBtn.addEventListener('click', () => {
      sounds.playClick();
      const code = couponInput.value;
      const res = cartManager.applyCoupon(code);
      if (couponMsg) {
        couponMsg.textContent = res.message;
        couponMsg.className = `coupon-message ${res.success ? 'success' : 'error'}`;
      }
    });
  }
}

function updateCurrencySelectUI() {
  const currencySelect = document.getElementById('currency-select');
  if (currencySelect) {
    currencySelect.value = getActiveCurrency();
  }
}

function updateTickerRates() {
  const rates = getExchangeRates();
  const btcEl = document.getElementById('ticker-btc');
  const ethEl = document.getElementById('ticker-eth');
  const bnbEl = document.getElementById('ticker-bnb');
  const solEl = document.getElementById('ticker-sol');

  if (btcEl && rates.BTC) btcEl.textContent = `$${Math.round(rates.BTC).toLocaleString()}`;
  if (ethEl && rates.ETH) ethEl.textContent = `$${Math.round(rates.ETH).toLocaleString()}`;
  if (bnbEl && rates.BNB) bnbEl.textContent = `$${Math.round(rates.BNB).toLocaleString()}`;
  if (solEl && rates.SOL) solEl.textContent = `$${Math.round(rates.SOL).toLocaleString()}`;
}
