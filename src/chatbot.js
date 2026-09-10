// ====================================================================
// CHATBOT "ELOTEROBOT 3000" ULTRA-CHIVO (AGRO-AI 5G)
// Con síntesis de voz, stepper de progreso, widgets interactivos y personalidad salvadoreña-cyberpunk
// ====================================================================

import confetti from 'canvas-confetti';
import { getActiveCurrency, formatPrice, convertFromUSD, CURRENCIES } from './currency.js';
import { sounds } from './sound.js';
import { saveOrder } from './supabaseClient.js';

export class ChatbotCheckout {
  constructor(cartManager, onOrderCompleted) {
    this.cartManager = cartManager;
    this.onOrderCompleted = onOrderCompleted;
    this.isOpen = false;
    this.voiceEnabled = localStorage.getItem('elotech_bot_voice') === 'true';
    this.currentStep = 'idle'; // idle, greeting, ask_name, ask_address, ask_extras, ask_payment, confirm, processing, finished
    this.selectedExtras = new Set();
    
    this.orderDraft = {
      customerName: '',
      customerAddress: '',
      extras: [],
      paymentMethod: '',
      currency: 'USD',
      totalUSD: 0,
      totalCurrency: ''
    };

    this.initDOM();
  }

  initDOM() {
    this.modal = document.getElementById('chatbot-modal');
    this.messagesContainer = document.getElementById('chat-messages');
    this.inputField = document.getElementById('chat-input');
    this.sendBtn = document.getElementById('chat-send-btn');
    this.quickRepliesContainer = document.getElementById('chat-quick-replies');
    this.closeBtn = document.getElementById('chat-close-btn');
    this.resetBtn = document.getElementById('chat-reset-btn');
    this.floatingBadge = document.getElementById('chat-floating-badge');
    this.voiceToggleBtn = document.getElementById('chat-voice-toggle');
    this.voiceIcon = document.getElementById('voice-icon');
    this.stepperContainer = document.getElementById('chat-progress-bar');
    this.statusSub = document.getElementById('bot-status-sub');

    this.updateVoiceIcon();

    // Event listeners
    if (this.sendBtn) {
      this.sendBtn.addEventListener('click', () => this.handleUserInput());
    }
    if (this.inputField) {
      this.inputField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleUserInput();
        }
      });
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }
    if (this.resetBtn) {
      this.resetBtn.addEventListener('click', () => {
        sounds.playClick();
        this.startCheckoutFlow();
      });
    }
    if (this.floatingBadge) {
      this.floatingBadge.addEventListener('click', () => {
        sounds.playClick();
        this.open();
      });
    }
    if (this.voiceToggleBtn) {
      this.voiceToggleBtn.addEventListener('click', () => {
        this.toggleVoice();
      });
    }
  }

  toggleVoice() {
    this.voiceEnabled = !this.voiceEnabled;
    localStorage.setItem('elotech_bot_voice', this.voiceEnabled);
    this.updateVoiceIcon();
    sounds.playClick();
    if (this.voiceEnabled) {
      this.speak('¡Voz activada! Ahora te hablaré en cada paso, terrícola.');
    }
  }

  updateVoiceIcon() {
    if (this.voiceIcon && this.voiceToggleBtn) {
      this.voiceIcon.textContent = this.voiceEnabled ? '🔊' : '🔇';
      this.voiceToggleBtn.classList.toggle('muted', !this.voiceEnabled);
      this.voiceToggleBtn.title = this.voiceEnabled 
        ? 'Voz de EloteroBot: ACTIVADA (clic para silenciar)' 
        : 'Voz de EloteroBot: SILENCIADA (clic para activar)';
    }
  }

  speak(text) {
    if (!this.voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Cancelar locuciones previas

    const cleanText = text
      .replace(/<[^>]*>?/gm, '')
      .replace(/[🌽🚀🧀🧈🔥📍💳✅⚡🤖💎]/g, '')
      .replace(/SHA-256|5G|WiFi 6/g, 'cinco ge');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'es-ES';
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    // Intentar buscar voz en español agradable
    const voices = window.speechSynthesis.getVoices();
    const spanishVoice = voices.find(v => v.lang.startsWith('es'));
    if (spanishVoice) utterance.voice = spanishVoice;

    window.speechSynthesis.speak(utterance);
  }

  updateStepper(stepNumber) {
    if (!this.stepperContainer) return;
    const items = this.stepperContainer.querySelectorAll('.step-item');
    items.forEach((item, index) => {
      const stepIdx = index + 1;
      if (stepIdx < stepNumber) {
        item.className = 'step-item completed';
      } else if (stepIdx === stepNumber) {
        item.className = 'step-item active';
      } else {
        item.className = 'step-item';
      }
    });
  }

  open(startCheckout = false) {
    this.isOpen = true;
    if (this.modal) {
      this.modal.classList.add('active');
    }
    if (startCheckout || this.currentStep === 'idle') {
      this.startCheckoutFlow();
    }
    setTimeout(() => {
      if (this.inputField) this.inputField.focus();
    }, 200);
  }

  close() {
    this.isOpen = false;
    if (this.modal) {
      this.modal.classList.remove('active');
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  clearChat() {
    if (this.messagesContainer) {
      this.messagesContainer.innerHTML = '';
    }
  }

  showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator-bubble';
    indicator.id = 'bot-typing-indicator';
    indicator.innerHTML = `
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    `;
    this.messagesContainer.appendChild(indicator);
    this.scrollToBottom();
  }

  hideTypingIndicator() {
    const indicator = document.getElementById('bot-typing-indicator');
    if (indicator) indicator.remove();
  }

  async addBotMessageWithTyping(htmlText, voiceText = null) {
    if (this.statusSub) this.statusSub.textContent = 'EloteroBot está pensando...';
    this.showTypingIndicator();
    sounds.playChatBeep();

    await this.sleep(450);

    this.hideTypingIndicator();
    if (this.statusSub) this.statusSub.textContent = 'En línea // Listo para despachar';

    this.addMessage('bot', htmlText, true);
    this.speak(voiceText || htmlText);
  }

  addMessage(sender, text, isHtml = false, customClass = '') {
    if (!this.messagesContainer) return;

    sounds.playChatBeep();

    const msgEl = document.createElement('div');
    msgEl.className = `chat-bubble ${sender} ${customClass}`;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (sender === 'bot') {
      msgEl.innerHTML = `
        <div class="bot-avatar-mini">
          <img src="/logo.png" alt="EloteroBot" />
        </div>
        <div class="bubble-content">
          <div class="bubble-header">
            <span class="bot-title">EloteroBot 3000 <span class="ai-pill">CHIVO-AI</span></span>
            <span class="bubble-time">${timeStr}</span>
          </div>
          <div class="bubble-body">${isHtml ? text : this.escapeHtml(text)}</div>
        </div>
      `;
    } else {
      msgEl.innerHTML = `
        <div class="bubble-content user-content">
          <div class="bubble-header user-header">
            <span class="bubble-time">${timeStr}</span>
            <span class="user-title">Tú</span>
          </div>
          <div class="bubble-body">${this.escapeHtml(text)}</div>
        </div>
      `;
    }

    this.messagesContainer.appendChild(msgEl);
    this.scrollToBottom();
  }

  setQuickReplies(replies = []) {
    if (!this.quickRepliesContainer) return;
    this.quickRepliesContainer.innerHTML = '';

    replies.forEach(reply => {
      const btn = document.createElement('button');
      btn.className = 'quick-reply-btn';
      btn.innerHTML = reply.label;
      btn.addEventListener('click', () => {
        sounds.playClick();
        this.addMessage('user', reply.label.replace(/<[^>]*>?/gm, ''));
        this.quickRepliesContainer.innerHTML = '';
        if (reply.action) reply.action();
      });
      this.quickRepliesContainer.appendChild(btn);
    });

    this.scrollToBottom();
  }

  scrollToBottom() {
    if (this.messagesContainer) {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
  }

  escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ================================================================
  // FLUJO DE CHECKOUT PASO A PASO
  // ================================================================

  async startCheckoutFlow() {
    this.clearChat();
    this.selectedExtras.clear();
    const cart = this.cartManager.getCart();

    if (cart.length === 0) {
      this.updateStepper(1);
      this.currentStep = 'idle';
      await this.addBotMessageWithTyping(`
        ¡Qué onda terrícola! 🌽 Te saluda <strong>EloteroBot 3000</strong>, el mero mero de la cosecha cuántica 5G.<br><br>
        Fíjate que tu carrito todavía está vacío. Date una vuelta por el catálogo, añadí tus mazorcas o esquites bien chivos y aquí te espero para sincronizar tu pedido.
      `, '¡Qué onda terrícola! Te saluda EloteroBot 3000. Tu carrito está vacío. Agrega tus elotes favoritos y aquí te espero.');

      this.setQuickReplies([
        {
          label: '🛒 Explorar Catálogo Tech',
          action: () => {
            this.close();
            const section = document.getElementById('catalog-section');
            if (section) section.scrollIntoView({ behavior: 'smooth' });
          }
        },
        {
          label: '💡 ¿De qué están hechos los elotes?',
          action: () => this.handleGeneralQuestion('¿De qué están hechos?')
        }
      ]);
      return;
    }

    // Carrito con productos
    this.updateStepper(1);
    const activeCurr = getActiveCurrency();
    const subtotalUSD = this.cartManager.getSubtotal();
    const formattedTotal = formatPrice(subtotalUSD, activeCurr);

    this.orderDraft = {
      customerName: '',
      customerAddress: '',
      extras: [],
      paymentMethod: '',
      currency: activeCurr,
      totalUSD: subtotalUSD,
      totalCurrency: formattedTotal
    };

    let itemsHtml = '<ul class="chat-items-list">';
    cart.forEach(item => {
      const itemPrice = formatPrice(item.price * item.quantity, activeCurr);
      itemsHtml += `<li><strong>${item.quantity}x</strong> ${item.name} <span>${itemPrice}</span></li>`;
    });
    itemsHtml += '</ul>';

    await this.addBotMessageWithTyping(`
      ¡Transmisión en vivo iniciada! 🚀 Mirá qué chivo lo que llevas en tu cesta cuántica:
      ${itemsHtml}
      Subtotal de tu cosecha: <strong>${formattedTotal}</strong> en red <em>${activeCurr}</em>.<br><br>
      Para rotular tu paquete intergaláctico, <strong>¿cuál es tu nombre o alias cyberpunk?</strong>
    `, `¡Transmisión iniciada! Tienes una excelente cosecha con total de ${formattedTotal}. ¿A qué nombre o alias preparamos tu pedido?`);

    this.updateStepper(2);
    this.currentStep = 'ask_name';

    this.setQuickReplies([
      { label: '🧑‍🚀 Comandante Guillermo', action: () => this.processName('Comandante Guillermo') },
      { label: '🤖 Cyber-Gourmet', action: () => this.processName('Cyber-Gourmet') },
      { label: '👑 Elotero Master', action: () => this.processName('Elotero Master') }
    ]);
  }

  handleUserInput() {
    if (!this.inputField) return;
    const text = this.inputField.value.trim();
    if (!text) return;

    this.inputField.value = '';
    this.addMessage('user', text);
    this.quickRepliesContainer.innerHTML = '';

    switch (this.currentStep) {
      case 'ask_name':
        this.processName(text);
        break;
      case 'ask_address':
        this.processAddress(text);
        break;
      case 'confirm':
        if (text.toLowerCase().includes('si') || text.toLowerCase().includes('dale') || text.toLowerCase().includes('confirm') || text.toLowerCase().includes('va')) {
          this.executeOrder();
        } else {
          this.askConfirmation();
        }
        break;
      default:
        this.handleGeneralQuestion(text);
        break;
    }
  }

  async processName(name) {
    this.orderDraft.customerName = name;
    this.updateStepper(3);
    this.currentStep = 'ask_address';

    await this.addBotMessageWithTyping(`
      ¡Anotadísimo, <strong>${this.escapeHtml(name)}</strong>! 🛰️<br><br>
      Ahora decime: <strong>¿dónde te entregamos los elotes?</strong> Ingresa tu dirección, coordenadas o cantón espacial para enviar nuestros drones Corn-X con contenedor CryoCore.
    `, `¡Anotadísimo, ${name}! Ahora ingresa tus coordenadas o dirección para despachar los drones.`);

    this.setQuickReplies([
      { label: '📍 San Salvador Centro // Torre Futura', action: () => this.processAddress('Distrito San Salvador - Torre Futura Nivel 14') },
      { label: '🏠 Santa Tecla // Colonia CyberElote', action: () => this.processAddress('Santa Tecla - Residencial CyberElote Polígono 5') },
      { label: '🌐 Coordenadas GPS (13.6929, -89.2182)', action: () => this.processAddress('Coordenadas GPS: 13.6929, -89.2182') }
    ]);
  }

  async processAddress(address) {
    this.orderDraft.customerAddress = address;
    this.updateStepper(4);
    this.currentStep = 'ask_extras';

    const activeCurr = getActiveCurrency();

    await this.addBotMessageWithTyping(`
      ¡Ubicación triangulada al 100%! 📍<br><br>
      Mirá, para que te quede todavía más chivo y delicioso, ¿le agregamos algún <strong>upgrade cuántico</strong> a tus mazorcas?
    `, 'Ubicación fijada. ¿Deseas agregar algún upgrade gastronómico a tus elotes?');

    this.renderInteractiveExtrasWidget();
  }

  renderInteractiveExtrasWidget() {
    const activeCurr = getActiveCurrency();
    const extrasList = [
      { id: 'ext-1', name: 'Mantequilla Cuántica 5G', priceUSD: 1.00, icon: '🧈' },
      { id: 'ext-2', name: 'Queso Cotija Ionizado', priceUSD: 1.50, icon: '🧀' },
      { id: 'ext-3', name: 'Tajín Algorítmico SHA-256', priceUSD: 0.80, icon: '🔥' },
      { id: 'ext-4', name: 'Salsa Chip-tle Nuclear', priceUSD: 1.20, icon: '🌶️' }
    ];

    const container = document.createElement('div');
    container.className = 'chat-extras-selector';

    extrasList.forEach(ext => {
      const isAdded = this.selectedExtras.has(ext.id);
      const row = document.createElement('div');
      row.className = 'chat-extra-item';
      row.innerHTML = `
        <div class="chat-extra-info">
          <span style="font-size: 1.2rem;">${ext.icon}</span>
          <div>
            <div class="chat-extra-name">${ext.name}</div>
            <div class="chat-extra-price">+${formatPrice(ext.priceUSD, activeCurr)}</div>
          </div>
        </div>
        <button type="button" class="chat-extra-toggle-btn ${isAdded ? 'added' : ''}" data-id="${ext.id}">
          ${isAdded ? '✓ Agregado' : '+ Agregar'}
        </button>
      `;

      const btn = row.querySelector('.chat-extra-toggle-btn');
      btn.addEventListener('click', () => {
        sounds.playClick();
        if (this.selectedExtras.has(ext.id)) {
          this.selectedExtras.delete(ext.id);
          btn.className = 'chat-extra-toggle-btn';
          btn.textContent = '+ Agregar';
        } else {
          this.selectedExtras.add(ext.id);
          btn.className = 'chat-extra-toggle-btn added';
          btn.textContent = '✓ Agregado';
        }
      });

      container.appendChild(row);
    });

    const finishBtn = document.createElement('button');
    finishBtn.className = 'btn btn-primary btn-block';
    finishBtn.style.marginTop = '10px';
    finishBtn.innerHTML = '<span>🚀 Continuar al Pago con estos Toppings</span>';
    finishBtn.addEventListener('click', () => {
      sounds.playClick();
      // Compilar extras seleccionados
      this.orderDraft.extras = [];
      extrasList.forEach(ext => {
        if (this.selectedExtras.has(ext.id)) {
          this.orderDraft.extras.push({ name: ext.name, priceUSD: ext.priceUSD });
        }
      });
      container.remove();
      this.finalizeExtrasAndPromptPayment();
    });

    container.appendChild(finishBtn);
    this.messagesContainer.appendChild(container);
    this.scrollToBottom();
  }

  async finalizeExtrasAndPromptPayment() {
    this.updateStepper(5);
    this.currentStep = 'ask_payment';

    // Recalcular total con extras
    let extrasTotal = this.orderDraft.extras.reduce((acc, e) => acc + e.priceUSD, 0);
    this.orderDraft.totalUSD = this.cartManager.getSubtotal() + extrasTotal;
    const activeCurr = getActiveCurrency();
    this.orderDraft.totalCurrency = formatPrice(this.orderDraft.totalUSD, activeCurr);

    const extrasText = this.orderDraft.extras.length > 0 
      ? `Upgrades agregados: <strong>${this.orderDraft.extras.map(e => e.name).join(', ')}</strong>.` 
      : 'Sin upgrades adicionales, sabor clásico.';

    await this.addBotMessageWithTyping(`
      ${extrasText}<br>
      Total final liquidable: <strong>${this.orderDraft.totalCurrency}</strong>.<br><br>
      💳 <strong>¿Cómo deseas pagar?</strong> Aceptamos Criptomonedas directas (BTC, ETH, SOL, BNB), Tarjeta CyberPay o Pago contra entrega.
    `, `Perfecto. Total final: ${this.orderDraft.totalCurrency}. ¿Qué método de pago prefieres?`);

    this.renderCryptoInteractiveCard();
  }

  renderCryptoInteractiveCard() {
    const activeCurr = getActiveCurrency();

    this.setQuickReplies([
      {
        label: `💎 Pagar en Cripto (${activeCurr})`,
        action: () => this.processPayment(`Cripto (${activeCurr})`)
      },
      {
        label: '💳 Tarjeta CyberPay / Visa / MC',
        action: () => this.processPayment('Tarjeta de Crédito')
      },
      {
        label: '💵 Pago Contra Entrega en Efectivo',
        action: () => this.processPayment('Pago Contra Entrega')
      },
      {
        label: '🏦 Transferencia Bancaria',
        action: () => this.processPayment('Transferencia Directa')
      }
    ]);
  }

  async processPayment(method) {
    this.orderDraft.paymentMethod = method;
    this.currentStep = 'confirm';
    const activeCurr = getActiveCurrency();

    let cryptoBox = '';
    if (method.includes('Cripto')) {
      const simulatedWallet = '0xCorn7b4A89C3eF2D80B99F2A109E38F14';
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${simulatedWallet}`;

      cryptoBox = `
        <div class="crypto-interactive-card">
          <div style="font-weight: 700; color: var(--neon-cyan); margin-bottom: 6px;">⚡ Billetera Smart-Contract Receptora:</div>
          <div class="crypto-qr-container">
            <img src="${qrUrl}" alt="QR Wallet" />
            <div class="crypto-details">
              <span style="font-size: 0.72rem; color: var(--text-muted);">Red Activa: <strong>${activeCurr}</strong></span>
              <div style="font-size: 0.85rem; font-family: monospace; color: var(--neon-yellow); margin: 3px 0;">${this.orderDraft.totalCurrency}</div>
              <code style="font-size: 0.65rem; word-break: break-all; color: #fff;">${simulatedWallet}</code>
              <button type="button" class="copy-wallet-btn" onclick="navigator.clipboard.writeText('${simulatedWallet}'); this.innerText='¡Copiada!';">
                📋 Copiar Wallet
              </button>
            </div>
          </div>
        </div>
      `;
    }

    await this.addBotMessageWithTyping(`
      🎯 <strong>Resumen del Pedido Listo:</strong><br>
      👤 <strong>Cliente:</strong> ${this.escapeHtml(this.orderDraft.customerName)}<br>
      📍 <strong>Destino:</strong> ${this.escapeHtml(this.orderDraft.customerAddress)}<br>
      💳 <strong>Método de Pago:</strong> ${method}<br>
      💰 <strong>Total a Liquidar:</strong> <span style="font-size: 1.1rem; color: var(--neon-yellow); font-family: var(--font-heading);">${this.orderDraft.totalCurrency}</span>
      ${cryptoBox}
      <br>¿Le damos viaje y confirmamos la orden en Supabase?
    `, `Todo listo, ${this.orderDraft.customerName}. ¿Confirmamos la orden para guardarla en Supabase?`);

    this.askConfirmation();
  }

  askConfirmation() {
    this.setQuickReplies([
      {
        label: '✅ ¡Démosle viaje! (Confirmar)',
        action: () => this.executeOrder()
      },
      {
        label: '🔄 Modificar Algo',
        action: () => this.startCheckoutFlow()
      },
      {
        label: '❌ Pausar Pedido',
        action: () => {
          this.addMessage('bot', 'Sin problemas. Tu orden queda guardada en el carrito para cuando estés listo.');
          this.currentStep = 'idle';
        }
      }
    ]);
  }

  async executeOrder() {
    this.currentStep = 'processing';
    this.quickRepliesContainer.innerHTML = '';

    const terminalMsg = document.createElement('div');
    terminalMsg.className = 'chat-bubble bot terminal-loading';
    terminalMsg.innerHTML = `
      <div class="terminal-header">💻 PROTOCOLO ELOTECH DE SINCRONIZACIÓN CUÁNTICA</div>
      <div class="terminal-body" id="sync-terminal-body">
        > Conectando con Supabase y servidor Vercel...<br>
      </div>
    `;
    this.messagesContainer.appendChild(terminalMsg);
    this.scrollToBottom();

    const terminalBody = terminalMsg.querySelector('#sync-terminal-body');

    await this.sleep(600);
    terminalBody.innerHTML += '> Encriptando bloque de transacción SHA-256...<br>';
    this.scrollToBottom();

    await this.sleep(600);
    terminalBody.innerHTML += '> Registrando orden en tabla "orders" de Supabase...<br>';
    this.scrollToBottom();

    const orderNum = Math.floor(1000 + Math.random() * 9000);
    const orderId = `ELOTE-${orderNum}`;

    const orderPayload = {
      id: orderId,
      customer: {
        name: this.orderDraft.customerName,
        address: this.orderDraft.customerAddress,
        notes: this.orderDraft.extras.map(e => e.name).join(', ')
      },
      items: this.cartManager.getCart(),
      extras: this.orderDraft.extras,
      payment: {
        method: this.orderDraft.paymentMethod,
        currency: this.orderDraft.currency
      },
      totalUSD: this.orderDraft.totalUSD,
      totalCurrency: this.orderDraft.totalCurrency,
      date: new Date().toISOString()
    };

    const saveResult = await saveOrder(orderPayload);

    await this.sleep(500);
    terminalBody.innerHTML += `> ¡ÉXITO! Orden confirmada en el libro mayor. ID: #${orderId}<br>`;
    this.scrollToBottom();

    // Efectos de celebración
    sounds.playOrderSuccess();
    confetti({
      particleCount: 130,
      spread: 80,
      origin: { y: 0.6 }
    });

    this.currentStep = 'finished';

    await this.addBotMessageWithTyping(`
      🎉 <strong>¡ORDEN CONFIRMADA Y LISTA, TERRÍCOLA!</strong><br><br>
      Código de Pedido: <span class="order-badge">#${orderId}</span><br>
      Tus mazorcas ya están siendo doradas en los biorreactores y cargadas en los drones de reparto.<br><br>
      ${saveResult.savedToCloud ? '☁️ <em>Guardado en tiempo real en la nube Supabase.</em>' : '💾 <em>Guardado localmente en tu dispositivo (Modo Demo Activo).</em>'}
    `, `¡Orden confirmada con éxito, ${this.orderDraft.customerName}! Tu número de pedido es ${orderId}. ¡Disfruta tus elotes cuánticos!`);

    this.cartManager.clearCart();

    if (this.onOrderCompleted) {
      this.onOrderCompleted(orderPayload);
    }

    const shareText = encodeURIComponent(`¡Qué onda Elotech! Acabo de hacer el pedido ${orderId} a nombre de ${this.orderDraft.customerName} por un total de ${this.orderDraft.totalCurrency}. ¿Cuánto falta para que llegue mi dron? 🌽🚀`);
    const whatsappUrl = `https://wa.me/?text=${shareText}`;

    this.setQuickReplies([
      {
        label: '🧾 Ver Recibo Cuántico Oficial',
        action: () => {
          if (window.showReceiptModal) {
            window.showReceiptModal(orderPayload);
          }
        }
      },
      {
        label: '💬 Mandar Pedido por WhatsApp',
        action: () => {
          window.open(whatsappUrl, '_blank');
        }
      },
      {
        label: '🌽 Hacer Otro Pedido',
        action: () => {
          this.close();
        }
      }
    ]);
  }

  async handleGeneralQuestion(question) {
    const q = question.toLowerCase();
    let reply = '';

    if (q.includes('de que estan hechos') || q.includes('ingredientes') || q.includes('maiz')) {
      reply = '🌽 Nuestros elotes están cultivados con <strong>maíz criollo seleccionado de primera</strong> y potenciados con bio-tecnología comestible: chips de mantequilla molecular, queso cotija ionizado y especias puras. ¡Cero químicos nocivos, 100% sabor garantizado!';
    } else if (q.includes('envio') || q.includes('delivery') || q.includes('tiempo')) {
      reply = '🚀 Entregamos en <strong>20 a 40 minutos</strong> volando en drones Corn-X con cápsula térmica CryoCore para que te lleguen calientitos.';
    } else if (q.includes('chivo') || q.includes('salvadoreño') || q.includes('el salvador')) {
      reply = '🇸🇻 ¡Claro que sí! Esta tecnología fue concebida con orgullo y amor al elote loco, los esquites y las pupusas cuánticas. ¡Elotes más chivos que estos no vas a hallar en todo el multiverso!';
    } else if (q.includes('cripto') || q.includes('bitcoin') || q.includes('btc') || q.includes('sol')) {
      reply = '💎 Aceptamos <strong>Bitcoin (BTC), Ethereum (ETH), Solana (SOL), Binance Coin (BNB) y USD</strong>. Podes cambiar la moneda arriba en la barra para ver la conversión en vivo.';
    } else {
      reply = '🤖 ¡Te copio fuerte y claro! ¿Querés que armemos tu pedido de elotes o necesitas ayuda eligiendo entre una mazorca 5G y un esquite turbo?';
    }

    await this.addBotMessageWithTyping(reply);
    this.setQuickReplies([
      { label: '💳 Proceder al Pago', action: () => this.startCheckoutFlow() },
      { label: '🌽 Ver Productos', action: () => this.close() }
    ]);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
