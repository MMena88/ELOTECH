import { sounds } from './sound.js';

const cartKey = 'gume_cart_v1';
const couponKey = 'gume_coupon_v1';
const discounts = new Map([['GUME10', .10], ['ELOTECH10', .10], ['MAZORCA5G', .15], ['CYBERELOTE', .20]]);

export class CartManager {
  constructor() {
    this.items = [];
    try {
      const stored = JSON.parse(localStorage.getItem(cartKey) || '[]');
      if (Array.isArray(stored)) this.items = stored.filter(item => typeof item?.id === 'string' && item.id.startsWith('gume-') && Number.isInteger(item.quantity) && item.quantity > 0);
    } catch { /* A new bag can also be opened with empty storage. */ }
    this.couponCode = localStorage.getItem(couponKey) || '';
    this.listeners = [];
  }

  syncCatalog(products) {
    const valid = [];
    for (const item of this.items) {
      const product = products.find(p => p.id === item.productId);
      if (!product || (product.colors && !product.colors.some(([name]) => name === item.color))) continue;
      valid.push({...item, name: product.name, price: product.price, image: product.image});
    }
    this.items = valid;
    this.save();
  }

  save() {
    localStorage.setItem(cartKey, JSON.stringify(this.items));
    localStorage.setItem(couponKey, this.couponCode);
    this.listeners.forEach(callback => callback(this));
  }

  getCart() { return this.items.map(item => ({...item})); }
  getItemCount() { return this.items.reduce((total, item) => total + item.quantity, 0); }

  addItem(product, quantity = 1, color = '') {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    if (product.colors && !product.colors.some(([name]) => name === color)) return;
    const id = product.id + (color ? '|' + color : '');
    const stored = this.items.find(item => item.id === id);
    if (stored) stored.quantity += quantity;
    else this.items.push({id, productId: product.id, name: product.name, price: product.price, image: product.image, color, quantity});
    sounds.playAddToCart();
    this.save();
  }

  updateQuantity(id, quantity) {
    if (!Number.isInteger(quantity)) return;
    const item = this.items.find(row => row.id === id);
    if (!item) return;
    if (quantity <= 0) this.items = this.items.filter(row => row.id !== id);
    else item.quantity = quantity;
    this.save();
  }

  clearCart() { this.items = []; this.couponCode = ''; this.save(); }
  applyCoupon(input) {
    const code = input.trim().toUpperCase();
    if (!discounts.has(code)) return {success: false, message: 'Ese cupón no está disponible.'};
    this.couponCode = code;
    this.save();
    return {success: true, message: 'Descuento aplicado.'};
  }
  getRawSubtotal() { return this.items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100; }
  getDiscountAmount() { return Math.round(this.getRawSubtotal() * (discounts.get(this.couponCode) || 0) * 100) / 100; }
  getSubtotal() { return Math.round((this.getRawSubtotal() - this.getDiscountAmount()) * 100) / 100; }
  onCartChange(callback) { this.listeners.push(callback); }
}
