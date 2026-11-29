import { productImage } from './productsData.js';
import { formatPrice } from './currency.js';
import { escapeHtml as h, icon } from './ui.js';

export class ProductModal {
  constructor(cart, onAdded) {
    this.cart = cart;
    this.onAdded = onAdded;
    this.modal = document.getElementById('product-modal');
    this.content = document.getElementById('product-modal-content');
    this.modal.addEventListener('close', () => { this.product = null; });
    this.content.addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button || !this.product) return;
      if (button.dataset.action === 'add') {
        const color = this.content.querySelector('input[name="variant"]:checked')?.value || '';
        this.cart.addItem(this.product, this.quantity, color);
        this.modal.close();
        this.onAdded();
        return;
      }
      this.quantity = Math.max(1, this.quantity + (button.dataset.action === 'more' ? 1 : -1));
      this.content.querySelector('output').value = this.quantity;
      this.content.querySelector('[data-action="less"]').disabled = this.quantity === 1;
      this.updatePriceDisplay();
    });
  }

  open(product) {
    this.product = product;
    this.quantity = 1;
    const colors = product.colors?.map(([name, color], index) => '<label><input type="radio" name="variant" value="'+h(name)+'" '+(index === 0 ? 'checked' : '')+'><i class="swatch" style="--swatch:'+color+'"></i>'+h(name)+'</label>').join('') || '';
    this.content.innerHTML =
      '<div class="detail-layout"><div class="detail-img"><img alt="'+h(product.name)+'" src="'+productImage(product)+'"></div><div class="detail-info">'+
      '<div class="detail-brand">'+h(product.brand)+' · '+h(product.category)+'</div><h2 id="product-title">'+h(product.name)+'</h2><p class="detail-description">'+h(product.description)+'</p>'+
      '<ul class="detail-specs">'+product.specs.map(spec => '<li>'+h(spec)+'</li>').join('')+'</ul>'+
      (colors ? '<fieldset class="swatches"><legend>Elegí tu color</legend>'+colors+'</fieldset>' : '')+
      '<div class="detail-tools"><b class="detail-price"></b><div class="quantity"><button type="button" data-action="less" aria-label="Reducir cantidad" disabled>'+icon('minus')+'</button><output>1</output><button type="button" data-action="more" aria-label="Aumentar cantidad">'+icon('plus')+'</button></div></div>'+
      '<button type="button" class="button primary full" data-action="add">'+icon('bag')+' Añadir a mi bolsa</button></div></div>';
    this.updatePriceDisplay();
    if (!this.modal.open) this.modal.showModal();
  }

  updatePriceDisplay() {
    if (this.product) this.content.querySelector('.detail-price').textContent = formatPrice(this.product.price * this.quantity);
  }
}
