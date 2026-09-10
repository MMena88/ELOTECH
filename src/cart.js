// Gestor del Carrito de Compras para ELOTECH
// Persistencia en LocalStorage, cupones de descuento y cálculos dinámicos

import { sounds } from './sound.js';
import { getActiveCurrency, formatPrice, convertFromUSD } from './currency.js';

export class CartManager {
  constructor() {
    this.items = JSON.parse(localStorage.getItem('elotech_cart') || '[]');
    this.couponCode = localStorage.getItem('elotech_coupon') || '';
    this.discountPercent = this.getDiscountByCode(this.couponCode);
    this.listeners = [];
  }

  save() {
    localStorage.setItem('elotech_cart', JSON.stringify(this.items));
    localStorage.setItem('elotech_coupon', this.couponCode);
    this.notify();
  }

  getCart() {
    return [...this.items];
  }

  getItemCount() {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  addItem(product, quantity = 1) {
    const existingIndex = this.items.findIndex(item => item.id === product.id);
    if (existingIndex > -1) {
      this.items[existingIndex].quantity += quantity;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        category: product.category,
        svgType: product.svgType,
        quantity: quantity
      });
    }
    sounds.playAddToCart();
    this.save();
  }

  updateQuantity(productId, quantity) {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    const item = this.items.find(i => i.id === productId);
    if (item) {
      item.quantity = quantity;
      sounds.playClick();
      this.save();
    }
  }

  removeItem(productId) {
    this.items = this.items.filter(i => i.id !== productId);
    sounds.playClick();
    this.save();
  }

  clearCart() {
    this.items = [];
    this.save();
  }

  applyCoupon(code) {
    const cleaned = code.trim().toUpperCase();
    const discount = this.getDiscountByCode(cleaned);
    if (discount > 0) {
      this.couponCode = cleaned;
      this.discountPercent = discount;
      this.save();
      return { success: true, discount: discount, message: `¡Cupón ${cleaned} aplicado! (${discount * 100}% de descuento)` };
    }
    return { success: false, message: 'Cupón no válido. Prueba con ELOTECH10 o MAZORCA5G' };
  }

  removeCoupon() {
    this.couponCode = '';
    this.discountPercent = 0;
    this.save();
  }

  getDiscountByCode(code) {
    if (code === 'ELOTECH10') return 0.10;
    if (code === 'MAZORCA5G') return 0.15;
    if (code === 'CYBERELOTE') return 0.20;
    return 0;
  }

  getSubtotal() {
    const rawSubtotal = this.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const discountAmount = rawSubtotal * this.discountPercent;
    return Math.max(0, rawSubtotal - discountAmount);
  }

  getRawSubtotal() {
    return this.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  }

  getDiscountAmount() {
    return this.getRawSubtotal() * this.discountPercent;
  }

  onCartChange(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  notify() {
    this.listeners.forEach(cb => {
      try {
        cb(this);
      } catch (e) {
        console.error(e);
      }
    });
  }
}
