import { escapeHtml as h } from './ui.js';
import { formatPrice } from './currency.js';

export function showReceiptModal(order) {
  const modal = document.getElementById('receipt-modal');
  const lines = order.items.map(item => '<li class="summary-row"><span>'+item.quantity+' × '+h(item.name)+(item.color ? ' · '+h(item.color) : '')+'</span><b>'+formatPrice(item.quantity * item.price, 'USD')+'</b></li>').join('');
  document.getElementById('receipt-content').innerHTML =
    '<div class="receipt-brand"><img class="receipt-logo" src="/brand/gume.png" alt="" width="22" height="30"><b>GUME</b></div>'+
    '<div class="receipt-meta"><strong>'+h(order.id)+'</strong><br>'+h(new Date(order.date).toLocaleDateString('es-SV'))+'<br>'+h(order.customer.name)+'<br>'+h(order.customer.address)+'</div>'+
    '<ul class="receipt-lines">'+lines+'</ul>'+
    (order.discount ? '<div class="summary-row"><span>Descuento</span><b>−'+formatPrice(order.discount,'USD')+'</b></div>' : '')+
    '<div class="summary-row total"><span>Total</span><b>'+h(order.totalCurrency)+'</b></div>'+
    '<p class="receipt-meta">'+h(order.payment.method)+' · '+(order.savedToCloud ? 'Pedido registrado' : 'Pedido guardado en este dispositivo')+'</p>';
  if (!modal.open) modal.showModal();
}

export function initReceiptModal() {
  document.getElementById('receipt-print-btn').addEventListener('click', () => window.print());
}
