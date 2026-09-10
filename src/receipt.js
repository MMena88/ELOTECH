// Generador de Recibo / Ticket Digital Holográfico para ELOTECH

import { sounds } from './sound.js';

export function showReceiptModal(order) {
  const modal = document.getElementById('receipt-modal');
  const container = document.getElementById('receipt-content');
  if (!modal || !container) return;

  const dateStr = new Date(order.date || Date.now()).toLocaleString();
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://elotech.shop/orders/${order.id}`;

  let itemsRows = '';
  order.items.forEach(item => {
    itemsRows += `
      <div class="receipt-item-row">
        <span><strong>${item.quantity}x</strong> ${item.name}</span>
        <span>$${(item.price * item.quantity).toFixed(2)}</span>
      </div>
    `;
  });

  let extrasRows = '';
  if (order.extras && order.extras.length > 0) {
    order.extras.forEach(extra => {
      extrasRows += `
        <div class="receipt-item-row extra-row">
          <span>✨ ${extra.name}</span>
          <span>+$${extra.priceUSD.toFixed(2)}</span>
        </div>
      `;
    });
  }

  container.innerHTML = `
    <div class="cyber-ticket">
      <div class="ticket-watermark">ELOTECH</div>
      
      <div class="ticket-header">
        <div class="ticket-logo">
          <img src="/logo.png" alt="ELOTECH Logo" />
          <div>
            <h3>ELOTECH INC.</h3>
            <span class="ticket-subtitle">SISTEMA DE COSECHA CUÁNTICA v2.4</span>
          </div>
        </div>
        <div class="ticket-badge">CONFIRMADO</div>
      </div>

      <div class="ticket-divider"></div>

      <div class="ticket-meta">
        <div><span class="lbl">ORDEN ID:</span> <strong>#${order.id}</strong></div>
        <div><span class="lbl">FECHA:</span> ${dateStr}</div>
        <div><span class="lbl">CLIENTE:</span> ${order.customer.name}</div>
        <div><span class="lbl">DESTINO:</span> ${order.customer.address}</div>
        <div><span class="lbl">PAGO:</span> ${order.payment.method} (${order.payment.currency})</div>
      </div>

      <div class="ticket-divider dashed"></div>

      <div class="ticket-items">
        ${itemsRows}
        ${extrasRows}
      </div>

      <div class="ticket-divider dashed"></div>

      <div class="ticket-totals">
        <div class="total-row">
          <span>Subtotal Base (USD):</span>
          <span>$${order.totalUSD.toFixed(2)}</span>
        </div>
        <div class="total-row grand-total">
          <span>TOTAL LIQUIDADO:</span>
          <span class="highlight-total">${order.totalCurrency}</span>
        </div>
      </div>

      <div class="ticket-qr-section">
        <div class="qr-box">
          <img src="${qrUrl}" alt="QR Ticket" loading="lazy" />
        </div>
        <div class="qr-info">
          <div class="crypto-hash">HASH: SHA256-${order.id.replace('-', '')}9A8F</div>
          <p>Escanea este código cuántico para rastrear el dron de entrega en tiempo real.</p>
        </div>
      </div>

      <div class="ticket-footer">
        <p>🌽 ¡Gracias por apoyar la agricultura del futuro! 🌽</p>
        <div class="ticket-barcode">||| | |||| || ||||| ||| |||| | |||| |||</div>
      </div>
    </div>
  `;

  modal.classList.add('active');
  sounds.playClick();
}

export function initReceiptModal() {
  const modal = document.getElementById('receipt-modal');
  const closeBtn = document.getElementById('receipt-close-btn');
  const printBtn = document.getElementById('receipt-print-btn');

  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      sounds.playClick();
      modal.classList.remove('active');
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }
}
