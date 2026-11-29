import { formatPrice, getActiveCurrency } from './currency.js';
import { findProducts, normalize, CATEGORIES } from './productsData.js';
import { saveOrder } from './supabaseClient.js';
import { showReceiptModal } from './receipt.js';
import { sounds } from './sound.js';

export class ChatbotCheckout {
  constructor(cart, getProducts, browse, showProduct) {
    this.cart = cart;
    this.products = getProducts;
    this.browse = browse;
    this.showProduct = showProduct;
    this.modal = document.getElementById('chatbot-modal');
    this.log = document.getElementById('chat-messages');
    this.actions = document.getElementById('chat-quick-replies');
    this.input = document.getElementById('chat-input');
    this.voice = localStorage.getItem('elotech_bot_voice') === 'true';
    this.voiceButton = document.getElementById('chat-voice-toggle');
    this.updateVoice();
    this.voiceButton.addEventListener('click', () => {
      this.voice = !this.voice;
      localStorage.setItem('elotech_bot_voice', String(this.voice));
      this.updateVoice();
      if (!this.voice) window.speechSynthesis?.cancel();
    });
    this.modal.addEventListener('close', () => window.speechSynthesis?.cancel());
    document.getElementById('chat-form').addEventListener('submit', event => {
      event.preventDefault();
      const answer = this.input.value.trim();
      if (!answer || this.step === 'saving') return;
      this.input.value = '';
      this.message(answer, true);
      this.accept(answer);
    });
    this.step = 'help';
  }

  updateVoice() {
    this.voiceButton.setAttribute('aria-pressed', String(this.voice));
    this.voiceButton.setAttribute('aria-label', this.voice ? 'Silenciar voz' : 'Activar voz');
  }

  message(text, user = false) {
    const div = document.createElement('div');
    div.className = user ? 'bubble user' : 'bubble';
    div.textContent = text;
    this.log.append(div);
    this.log.scrollTop = this.log.scrollHeight;
    if (!user && this.voice && this.modal.open && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-SV';
      window.speechSynthesis.speak(utterance);
    }
  }

  options(choices) {
    this.actions.replaceChildren();
    for (const [label, callback] of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        this.message(label, true);
        callback();
      });
      this.actions.append(button);
    }
  }

  open(checkout = false) {
    if (!this.modal.open) this.modal.showModal();
    if (this.step === 'saving') return;
    if (checkout) this.start();
    else if (!this.log.childElementCount) {
      this.message('¡Hola! Soy el asistente de GUME. Podés preguntarme por un modelo, sus colores o su precio.');
      this.helpOptions();
    }
  }

  helpOptions() {
    this.step = 'help';
    this.options([['Explorar categorías', () => this.categories()], ['Ver mi pedido', () => this.start()]]);
  }

  categories() {
    this.step = 'help';
    this.message('¿Qué categoría querés explorar?');
    this.options(CATEGORIES.map(category => [category, () => this.showMatches(this.products().filter(p => p.category === category))]));
  }

  showMatches(products) {
    this.message(products.map(p => p.name+' · '+formatPrice(p.price)+(products.length === 1 ? '\n'+p.description+(p.colors ? '\nColores: '+p.colors.map(([name]) => name).join(', ')+'.' : '') : '')).join('\n'));
    this.options(products.slice(0,5).map(p => ['Ver '+p.name, () => { this.modal.close(); this.showProduct(p); }]));
  }

  help(text) {
    const query = normalize(text);
    if (/bolsa|carrito|pedido|comprar/.test(query)) return this.start();
    if (/categor[ií]a|catalogo|marcas/.test(query)) return this.categories();
    const ignored = new Set(['a','al','como','cual','cuanto','cuesta','cuestan','de','del','el','en','es','estan','la','las','los','me','precio','precios','producto','productos','que','quiero','sale','son','su','tienen','tiene','un','una','unos','ver','hay','colores','color','tenes','por','favor']);
    const keywords = query.replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(word => word && !ignored.has(word));
    const matches = keywords.length ? findProducts(this.products(), keywords.join(' ')) : [];
    if (matches.length) return this.showMatches(matches);
    if (/envio|entrega|pago/.test(query)) this.message('Al armar el pedido podés indicar tu dirección y cómo preferís pagar. La disponibilidad y la entrega se coordinan con la tienda.');
    else this.message('¿Qué modelo buscás? Probá con “AirPods”, “Fire TV”, “Owala” o el nombre de una categoría.');
    this.helpOptions();
  }

  start() {
    if (this.step === 'saving') return;
    this.log.replaceChildren();
    if (!this.cart.getItemCount()) {
      this.message('Tu bolsa está vacía. Elegí un producto del catálogo para armar tu pedido.');
      this.step = 'help';
      this.options([['Ir al catálogo', () => { this.modal.close(); this.browse(); }], ['Ver categorías', () => this.categories()]]);
      return;
    }
    this.draft = {};
    this.step = 'name';
    this.message('Tenés '+this.cart.getItemCount()+' en tu bolsa por '+formatPrice(this.cart.getSubtotal())+'. ¿A nombre de quién preparamos el pedido?');
    this.options([['Seguir explorando', () => { this.modal.close(); this.browse(); }]]);
  }

  paymentOptions() {
    this.step = 'payment';
    this.message('¿Cómo preferís pagar? Anoto tu preferencia para coordinar el pedido con la tienda.');
    this.options(['Efectivo contra entrega','Transferencia','Tarjeta','Criptomoneda'].map(method => [method, () => this.review(method)]));
  }

  review(method) {
    this.step = 'confirm';
    if (method) this.draft.payment = method;
    this.snapshot = {items: this.cart.getCart(), discount: this.cart.getDiscountAmount(), totalUSD: this.cart.getSubtotal(), currency: getActiveCurrency()};
    this.snapshot.totalCurrency = formatPrice(this.snapshot.totalUSD, this.snapshot.currency);
    if (!this.snapshot.items.length) return this.start();
    this.message(this.snapshot.items.map(i => i.quantity+' × '+i.name+(i.color ? ' · '+i.color : '')).join('\n')+
      '\n\n'+this.draft.name+' · '+this.draft.address+'\n'+this.draft.payment+'\nTotal de productos: '+this.snapshot.totalCurrency+'\n¿Confirmás los datos de tu pedido?');
    this.options([['Confirmar pedido', () => this.finish()], ['Editar datos', () => this.start()], ['Volver a la tienda', () => this.modal.close()]]);
  }

  accept(answer) {
    if (this.step === 'name') {
      this.draft.name = answer;
      this.step = 'address';
      this.message('¿A qué dirección te gustaría recibirlo? Incluí tu municipio para coordinar la entrega.');
      this.options([]);
    } else if (this.step === 'address') {
      this.draft.address = answer;
      this.paymentOptions();
    } else if (this.step === 'payment') {
      this.review(answer);
    } else if (this.step === 'confirm') {
      if (/^(si|confirmar|confirmo|confirmar pedido)$/.test(normalize(answer))) this.finish();
      else this.message('Usá “Confirmar pedido” para guardarlo o “Editar datos” para hacer cambios.');
    } else this.help(answer);
  }

  async finish() {
    if (this.step !== 'confirm') return;
    if (JSON.stringify(this.snapshot.items) !== JSON.stringify(this.cart.getCart()) ||
        this.snapshot.totalUSD !== this.cart.getSubtotal() || this.snapshot.currency !== getActiveCurrency()) {
      this.message('Tu bolsa cambió. Revisá los datos actualizados.');
      return this.review();
    }
    this.step = 'saving';
    this.options([]);
    const s = this.snapshot;
    const order = {
      id: 'GUME-'+crypto.randomUUID().slice(0,12).toUpperCase(), date: new Date().toISOString(),
      customer: {name: this.draft.name, address: this.draft.address, notes: ''}, items: s.items,
      payment: {method: this.draft.payment, currency: s.currency}, totalUSD: s.totalUSD, totalCurrency: s.totalCurrency, discount: s.discount
    };
    try {
      const result = await saveOrder(order);
      order.savedToCloud = result.savedToCloud;
    } catch {
      this.message('No pudimos guardar el pedido. Tu bolsa sigue disponible.');
      this.review();
      return;
    }
    this.cart.clearCart();
    sounds.playOrderSuccess();
    this.step = 'help';
    this.message((order.savedToCloud ? 'Pedido registrado en la tienda.' : 'Guardé el pedido en este dispositivo. Podés compartirlo con la tienda por WhatsApp para coordinarlo.')+'\n'+order.id+' · '+order.totalCurrency);
    const share = 'Mi pedido GUME '+order.id+'\n'+order.items.map(i => i.quantity+' × '+i.name+(i.color ? ' · '+i.color : '')).join('\n')+'\nTotal: '+order.totalCurrency;
    this.options([['Ver comprobante', () => showReceiptModal(order)], ['Compartir por WhatsApp', () => window.open('https://wa.me/?text='+encodeURIComponent(share),'_blank','noopener,noreferrer')], ['Volver al catálogo', () => { this.modal.close(); this.browse(); }]]);
  }
}
