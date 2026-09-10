// Controlador de Modal de Detalle de Producto / Vista Rápida para ELOTECH

import { getProductIllustration } from './productsData.js';
import { getActiveCurrency, formatPrice } from './currency.js';
import { sounds } from './sound.js';

export class ProductModal {
  constructor(cartManager) {
    this.cartManager = cartManager;
    this.modal = document.getElementById('product-modal');
    this.content = document.getElementById('product-modal-content');
    this.closeBtn = document.getElementById('product-modal-close');
    this.activeProduct = null;
    this.quantity = 1;

    if (this.closeBtn && this.modal) {
      this.closeBtn.addEventListener('click', () => this.close());
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) this.close();
      });
    }
  }

  open(product) {
    this.activeProduct = product;
    this.quantity = 1;
    this.render();
    if (this.modal) this.modal.classList.add('active');
    sounds.playClick();
  }

  close() {
    if (this.modal) this.modal.classList.remove('active');
    this.activeProduct = null;
  }

  updatePriceDisplay() {
    if (!this.activeProduct || !this.modal.classList.contains('active')) return;
    const priceEl = this.modal.querySelector('.modal-product-price');
    if (priceEl) {
      priceEl.textContent = formatPrice(this.activeProduct.price, getActiveCurrency());
    }
  }

  render() {
    if (!this.activeProduct || !this.content) return;
    const p = this.activeProduct;
    const activeCurr = getActiveCurrency();
    const formattedPrice = formatPrice(p.price, activeCurr);

    let specsHtml = '';
    if (p.specs && p.specs.length > 0) {
      specsHtml = `
        <div class="modal-specs-grid">
          ${p.specs.map(s => `
            <div class="spec-card">
              <span class="spec-label">${s.label}</span>
              <span class="spec-value">${s.value}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    this.content.innerHTML = `
      <div class="modal-product-layout">
        <div class="modal-product-visual">
          <div class="modal-badge-pill">${p.badge || 'BIO-TECH'}</div>
          <div class="modal-illustration-container">
            ${getProductIllustration(p.svgType)}
          </div>
          <div class="modal-rating-row">
            <span class="stars">★★★★★</span>
            <span class="rating-score">${p.rating || 5.0}</span>
            <span class="reviews">(${p.reviewsCount || 0} reviews verificadas)</span>
          </div>
        </div>

        <div class="modal-product-info">
          <div class="modal-category">${p.category}</div>
          <h2 class="modal-title">${p.name}</h2>
          <div class="modal-price-stock-row">
            <div class="modal-product-price">${formattedPrice}</div>
            <div class="stock-tag ${p.stock > 0 ? 'in-stock' : 'out-stock'}">
              <span class="stock-pulse"></span> ${p.stock > 0 ? `Stock Disponible (${p.stock} uds)` : 'Agotado'}
            </div>
          </div>

          <p class="modal-description">${p.description}</p>

          <h4 class="specs-title">⚡ Especificaciones Bio-Tecnológicas:</h4>
          ${specsHtml}

          <div class="modal-actions-row">
            <div class="qty-selector">
              <button type="button" class="qty-btn" id="modal-qty-minus">-</button>
              <span class="qty-val" id="modal-qty-val">${this.quantity}</span>
              <button type="button" class="qty-btn" id="modal-qty-plus">+</button>
            </div>

            <button type="button" class="btn btn-primary add-to-cart-action-btn" id="modal-add-btn">
              <span>🛒 Añadir al Carrito</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // Event listeners inside modal
    const minusBtn = this.content.querySelector('#modal-qty-minus');
    const plusBtn = this.content.querySelector('#modal-qty-plus');
    const qtyVal = this.content.querySelector('#modal-qty-val');
    const addBtn = this.content.querySelector('#modal-add-btn');

    if (minusBtn) {
      minusBtn.addEventListener('click', () => {
        if (this.quantity > 1) {
          this.quantity--;
          qtyVal.textContent = this.quantity;
          sounds.playClick();
        }
      });
    }

    if (plusBtn) {
      plusBtn.addEventListener('click', () => {
        this.quantity++;
        qtyVal.textContent = this.quantity;
        sounds.playClick();
      });
    }

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.cartManager.addItem(p, this.quantity);
        addBtn.innerHTML = '<span>✅ ¡Añadido!</span>';
        setTimeout(() => {
          this.close();
        }, 600);
      });
    }
  }
}
