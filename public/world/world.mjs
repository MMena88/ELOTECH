import {FRUIT,PRODUCTS,SKU,BUNDLES,MISSIONS,money,initialState,dayOf,localDay,available,seedCount,cartItems,quote,changeCart,checkout,plant,water,harvest,claim} from './garden.mjs';
import {paintMap,beds,MAP_W,MAP_H} from './map.mjs';
import {icon} from './icons.mjs';
import {cuentas,vieneDeCorreo} from './cuenta.mjs';
import {esc,fecha,formulario,misDatos,misPedidos,pedirPorWhatsapp,porWhatsapp,vistaPanel,segundoToque,prepararAcceso} from './acceso.mjs';
import {ajustar,anotar,colores,recordar,resumen,vaciar} from './colores.mjs';
import {codigo,cuanto,masVendido,quitar,rebaja,revisar} from './codigo.mjs';
import {Tienda,miniatura} from './land/tienda.mjs';
import {Teclado} from './land/teclado.mjs';
import {Asistente} from './land/asistente.mjs';
import {ico} from './land/iconos.mjs';

const $=id=>document.getElementById(id);
const KEY='gume_world_demo_v1',CART='gume_world_bolsa_v1',MAX_ORDER=12;
const tabs=[['granja','Granja','farm'],['tienda','Tienda','shop'],['boveda','Bóveda','vault'],['mercado','Mercado','market'],['explorar','Explorar','explore']];
let memory=initialState(),selected=0,dialogName='',dialogArg='',redeem=true,noticeTimer;
// account: la granja real que manda el servidor. Sin cuenta es null y la página funciona como demo.
let account=null,loading=cuentas.recordada()||vieneDeCorreo,failed='',busy=false,price=null,orderKey='',skipHash=vieneDeCorreo;
function readState(){if(account)return s;try{const data=JSON.parse(localStorage.getItem(KEY));if(data?.v===1&&Array.isArray(data.plots)&&data.plots.length===6)return data;}catch{}return memory;}
let s=readState();
function persist(){if(account){try{localStorage.setItem(CART,JSON.stringify(s.cart));}catch{}return;}memory=s;try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}
function savedCart(){try{const c=JSON.parse(localStorage.getItem(CART))||{};return Object.fromEntries(Object.entries(c).filter(([id,n])=>SKU[id]&&n>0&&n<=MAX_ORDER));}catch{return {};}}
// El servidor manda la granja completa después de cada acción; aquí solo se pinta.
function adopt(data){
  const saved=savedCart(),entra=!account,cart=account?s.cart:saved;
  // Si armó su bolsa antes de entrar, la bolsa entra con la persona y la de la demo queda vacía.
  if(!account&&!Object.keys(saved).length){let room=MAX_ORDER;for(const {p,qty} of cartItems(s)){const n=Math.min(qty,room);if(n)cart[p.id]=n;room-=n;}s.cart={};persist();}
  for(const p of [...data.plots,...data.mochila])if(p)SKU[p.id]??={...p,cap:0};
  account=data;loading=false;failed='';s={...data,cart};
  // Que la bolsa siga ahí si recarga la página sin haberla tocado.
  if(entra)persist();
}
const today=()=>account?s.hoy:dayOf(s);
const bag=()=>account?s.mochila:Object.entries(s.seeds).filter(([,n])=>n>0).map(([id,n])=>({id,n,cash:SKU[id].cash}));
const seedTotal=()=>account?s.mochila.reduce((a,x)=>a+x.n,0):seedCount(s);
const growingCash=()=>s.plots.reduce((v,p)=>v+(p?p.cash??SKU[p.id].cash:0),0);
const pending=()=>account?s.pedidos.filter(p=>p.estado==='pendiente').length:0;
const units=()=>cartItems(s).flatMap(({p,qty})=>Array.from({length:qty},()=>({p:p.id})));
const when=day=>account?fecha(day):'Día '+(day+1);
function section(){const route=location.hash.slice(1);return tabs.some(t=>t[0]===route)?route:'tienda';}
function go(view){if(section()!==view)location.hash=view;else{render();window.scrollTo(0,0);}}
function btn(label,act,value='',cls='primary',disabled=false){return `<button type="button" class="btn ${cls}" data-act="${act}" data-value="${value}" ${disabled?'disabled':''}>${label}</button>`;}
function fruitArt(id,size='',alt=''){return `<img class="fruit-art ${size}" src="/world/art/fruit-${FRUIT[id].art}.webp" alt="${alt}" loading="lazy" width="140" height="140">`;}
const amount=n=>Number.isInteger(n/100)?'$'+(n/100):money(n);
const plnum=i=>String(i+1).padStart(2,'0');
const plural=(n,singular,pluralForm)=>n+' '+(n===1?singular:pluralForm);
function alertUser(message){const el=$('notice');($('dialog').open?$('dialog'):document.body).append(el);el.textContent=message;el.classList.add('on');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('on'),3800);}
function panelTitle(title,sub,action=''){return `<div class="section-head"><div><h2>${title}</h2>${sub?'<p>'+sub+'</p>':''}</div>${action}</div>`;}
function pageTitle(kicker,title,copy,action=''){return `<div class="pagehead"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${copy}</p></div>${action}</div>`;}
function stat(ic,label,value,sub='',cls=''){return `<div class="stat ${cls}"><i>${icon(ic)}</i><div><span>${label}</span><strong>${value}</strong>${sub?'<small>'+sub+'</small>':''}</div></div>`;}
function level(){return 1+Math.floor(s.xp/150);}
function summary(day){return `<div class="hud">${stat('coin','GUME Cash',money(available(s,day)),'Disponible','gold')}${stat('sprout','En cultivo',money(growingCash()),'En tus parcelas','mint')}${stat('star','Nivel '+level(),s.xp+' XP','Experiencia','lilac')}</div>`;}
function control(){return `<div class="hud control">${stat('bag','Has gastado',money(s.gastado_c),plural(s.compras,'compra','compras'),'gold')}${stat('crate','Cashback ganado',money(s.generado_c),'Ya cosechado','mint')}${stat('check','Cashback usado',money(s.usado_c),'En tus compras','lilac')}</div>`;}
function rarity(f){return `<span class="rarity" style="--r:${f.color}">✦ ${f.rarity}</span>`;}
function greeting(day){
  if(!account)return 'Comprá en GUME, cultivá tus frutas y cosechá crédito para tu próxima compra.';
  const hi=`Hola, ${esc(s.perfil.nombre.split(' ')[0])}. `,ready=s.plots.filter(p=>p&&p.growth>=FRUIT[SKU[p.id].fruit].days).length,dry=s.plots.filter(p=>p&&p.growth<FRUIT[SKU[p.id].fruit].days&&p.last<day).length;
  if(ready)return hi+`Tenés ${plural(ready,'fruta lista','frutas listas')} para cosechar.`;
  if(dry)return hi+`Hoy te ${dry===1?'falta':'faltan'} regar ${plural(dry,'parcela','parcelas')}.`;
  if(seedTotal())return hi+`Tenés ${plural(seedTotal(),'semilla','semillas')} en tu mochila.`;
  if(s.plots.some(Boolean))return hi+'Ya regaste todo por hoy. Volvé mañana.';
  return hi+'Tu granja se llena con tus compras: cada producto te da una semilla.';
}
function hero(day){const actions=account?btn(icon('sprout')+' Ver mis parcelas','plots')+btn(icon('book')+' Cómo jugar','guide','','glass'):btn('Crear mi cuenta','account','crear')+btn(icon('sprout')+' Probar la demo','plots','','glass');return `<section class="hero"><img class="hero-img" src="/world/art/valle-ambar.webp" alt="La tienda GUME frente a un lago al atardecer, rodeada de árboles de otoño y parcelas" width="1280" height="853" fetchpriority="high"><div class="hero-shade"></div><div class="hero-copy"><div class="season">${icon('leaf')} Temporada de otoño</div><h1>Tu granjita<span>.</span></h1><p>${greeting(day)}</p><div class="actions">${actions}</div></div><div class="map-loc">${icon('pin')} Valle Ámbar</div></section>`;}
function demoNote(){return account?'':`<div class="demo-note"><p><b>Esta granja es una demo.</b> Sus compras y su saldo son de prueba. Con tu cuenta, tus compras en GUME dan cashback de verdad.</p>${btn('Ya tengo cuenta','account','entrar','quiet')}</div>`;}
function plotMap(){return `<div class="map-card"><div class="map-top"><span class="place">${icon('pin')} Valle Ámbar</span><span>${s.plots.filter(Boolean).length} / 6 sembradas</span></div><div class="field"><canvas id="map" width="${MAP_W}" height="${MAP_H}" aria-hidden="true"></canvas>${beds.map(([x,y],i)=>{const p=s.plots[i],f=p?FRUIT[SKU[p.id].fruit]:null;return `<button class="hot ${i===selected?'chosen':''}" style="left:${100*x/MAP_W}%;top:${100*y/MAP_H}%" data-act="select" data-value="${i}" aria-pressed="${selected===i}" aria-label="Parcela ${i+1}, ${p?f.name+', '+p.growth+' de '+f.days+' riegos':'vacía'}"><span>${plnum(i)}</span></button>`;}).join('')}</div><div class="map-key"><span><i class="dot ready"></i>Lista</span><span><i class="dot grow"></i>En cultivo</span><span><i class="dot empty"></i>Libre</span></div></div>`;}
function inspector(day){
  const plot=s.plots[selected];
  if(!plot)return `<aside class="detail emptyplot" id="detail"><div class="detail-top"><span class="eyebrow">Parcela ${plnum(selected)}</span><span class="tag">Libre</span></div><span class="plant-icon">${icon('sprout')}</span><h3>Tierra lista</h3><p>${seedTotal()||!account?'Elegí una semilla de tu mochila para empezar un cultivo.':pending()?'Tus semillas llegan a tu mochila cuando GUME confirma tu pago.':'Cada producto que comprás en GUME te da una semilla para sembrar aquí.'}</p>${seedTotal()?btn(icon('seed')+' Elegir semilla','seeds'):pending()?btn('Ver mis pedidos','navigate','boveda'):btn(icon('shop')+' Buscar semillas','navigate','tienda')}</aside>`;
  const p=SKU[plot.id],f=FRUIT[p.fruit],ready=plot.growth>=f.days,wet=plot.last===day,cash=plot.cash??p.cash;
  return `<aside class="detail" id="detail" style="--fruit-color:${f.color}"><div class="detail-top"><span class="eyebrow">Parcela ${plnum(selected)}</span>${rarity(f)}</div><div class="detail-fruit">${fruitArt(p.fruit,'spot-fruit')}<div><h3>${f.name}</h3><p>${plot.name||p.name}${plot.price??p.price?' · '+amount(plot.price??p.price):''}</p></div></div><div class="growth-info"><span>${ready?'Lista para cosechar':wet?'Regada hoy':'Lista para regar'}</span><strong>${plot.growth}/${f.days} riegos</strong></div><div class="meter" role="progressbar" aria-label="Riegos" aria-valuenow="${plot.growth}" aria-valuemin="0" aria-valuemax="${f.days}"><i style="width:${100*plot.growth/f.days}%"></i></div><div class="reward-line"><span>Recompensa</span><b>${money(cash)} <small>GUME Cash</small></b></div>${ready?btn(icon('crate')+' Cosechar '+money(cash),'harvest',selected):wet?(account?btn('Volvé mañana para regarla','','','quiet',true):btn(icon('next')+' Avanzar un día de demo','nextday')):btn(icon('water')+' Regar parcela','water',selected,'aqua')}</aside>`;
}
function fruitShelves(){return `<div class="collection">${Object.entries(FRUIT).map(([id,f])=>`<button class="fruit-card" data-act="fruit" data-value="${id}" style="--r:${f.color}">${fruitArt(id)}<b>${f.name}</b><small>${f.days} días</small></button>`).join('')}</div>`;}
function farm(day){
  const controls=`<div class="day-controls"><span>${icon('sun')} ${when(day)}</span>${account?'':btn(icon('next')+' Avanzar día','nextday','','quiet')}</div>`;
  return `<div class="wrap farm">${hero(day)}${demoNote()}${summary(day)}<section id="plots" tabindex="-1">${panelTitle('Mis parcelas','Elegí un cultivo para regarlo o cosecharlo.',controls)}<div class="plot-layout">${plotMap()}${inspector(day)}</div><div class="backpack"><div>${icon('seed')} <strong>Mis semillas</strong><span>${plural(seedTotal(),'disponible','disponibles')}</span></div>${btn('Abrir mochila','seeds','','quiet')}</div></section><section class="almanac">${panelTitle('Almanaque de frutas','De la primera fresa a la Pitahaya cósmica.') }${fruitShelves()}</section></div>`;
}
function cartButton(){const n=cartItems(s).reduce((a,{qty})=>a+qty,0);return btn(icon('bag')+' Mi bolsa · '+n,'cart','','quiet');}
// La tienda es la máquina: se queda armada y aquí solo se muestra o se esconde. Lo que cae va a la bolsa con su color.
const GOLPE='gume_land_golpe_v1';
// Si el servidor de cuentas todavía no sabe de golpes ni de códigos: el golpe no da semilla y el código se arregla al pagar por WhatsApp.
const alDia=()=>'golpe_hoy' in s;
const maquina=new Tienda({caja:$('maquina'),boton:$('clima'),parlante:$('sonido'),panel:$('panel-cielo'),
  // Un golpe por día. Con cuenta lo decide el servidor y la semilla es de verdad; sin cuenta, cae en la granja de prueba.
  golpe:{
    hay(){if(account&&alDia())return !s.golpe_hoy;try{return +localStorage.getItem(GOLPE)!==localDay();}catch{return true;}},
    async dar(){
      if(loading)throw Error('cargando');
      if(account&&alDia()){try{const d=await cuentas.golpear();adopt(d);header();return d.golpe;}catch(e){if(e.codigo==='GW401')leave(e.message);throw e;}}
      try{localStorage.setItem(GOLPE,localDay());}catch{}
      if(account||Math.random()>=1/3)return {cayo:false};
      s=readState();s.seeds.golpe=(s.seeds.golpe||0)+1;persist();return {cayo:true,fruta:SKU.golpe.fruit,valor_c:SKU.golpe.cash};
    }
  },
  alCaer(r){
    const f=FRUIT[r.fruta];
    msgDialog('¡Cayó una semilla!',account?`Es una ${f.name.toLowerCase()} de ${money(r.valor_c)}. Sembrala, dale agua ${f.days} días y cosechá tu GUME Cash.`:`Es una ${f.name.toLowerCase()} para tu granja de prueba. El cashback de verdad se gana con tu cuenta.`,btn(icon('sprout')+' Sembrarla','seeds')+(account?'':btn('Crear mi cuenta','account','crear','quiet'))+btn('Seguir en la tienda','close','','text-btn'));
  },
  teclado(){teclado.abrir();},
  asistente(){asistente.abrir();},
  agregar(id,color){
  if(account&&units().length>=MAX_ORDER){alertUser('Cada pedido lleva hasta '+MAX_ORDER+' productos.');return false;}
  s=readState();if(!changeCart(s,id,1)){alertUser('Alcanzaste el máximo por producto.');return false;}
  anotar(id,color);persist();header();return true;
}});
const teclado=new Teclado({ruido:(que,dato)=>maquina.ambiente.sonido.ruido(que,dato),alCambiar(c){price=null;if(c)maquina.celebrar('−'+cuanto(c));},alCerrar(){maquina.cerrarTeclado();},verBolsa(){dispatch('cart','');}});
// El robot que explica cómo se compra. Sabe qué hay en la bolsa y si la persona tiene cuenta, para contestar mejor.
const asistente=new Asistente({tienda:maquina,ruido:(que,dato)=>maquina.ambiente.sonido.ruido(que,dato),conCuenta:()=>!!account,cuenta(){dispatch('account','crear');},irATienda(){if(section()!=='tienda')go('tienda');},
  bolsa:()=>cartItems(s).map(({p,qty})=>{const c=colores(p.id,qty);return qty+' '+p.name+(c?' ('+c+')':'');}).join(', ')});
masVendido(id=>maquina.calentar(id));
// El código puesto, dentro de la bolsa: cuánto baja o por qué todavía no.
function lineaCodigo(items,monto,motivo,dice='No aplica'){const c=codigo();return c?`<div class="con-codigo"><span>Código ${c.codigo} <button type="button" class="enlace" data-act="sin-codigo">Quitar</button>${motivo?`<small>${motivo}</small>`:''}</span><b>${monto?'−'+money(monto):dice}</b></div>`:'';}
function vault(day){
  const lots=s.lots.filter(l=>l.left&&l.expires>day);
  return `<div class="wrap subpage">${pageTitle('GUME Vault','Mi bóveda.',account?'Lo que has gastado, el cashback que llevás y tus pedidos.':'Tu saldo disponible, los cultivos pendientes y el historial de tu granjita.',btn(account?'Usar mi GUME Cash':'Probar un canje','navigate','tienda'))}${demoNote()}${summary(day)}${account?control()+`<section class="box orders" id="orders"><div class="eyebrow">Compras</div><h2>Mis pedidos</h2>${misPedidos(s)}</section>`:''}<div class="two-cols"><section class="box"><div class="eyebrow">GUME Cash</div><h2>Mis cosechas</h2>${lots.length?lots.map(l=>`<div class="ledger">${l.fruit?fruitArt(l.fruit,'thumb'):`<i>${icon('coin')}</i>`}<div><b>${l.fruit?FRUIT[l.fruit].name:'Saldo devuelto'}</b><small>Vence en ${plural(l.expires-day,'día','días')}</small></div><strong>${money(l.left)}</strong></div>`).join(''):'<p>Todavía no tenés saldo disponible. Cosechá una fruta madura para guardarlo aquí.</p>'}<div class="note">El crédito cosechado dura 180 días. El canje usa primero el saldo más próximo a vencer.</div></section><section class="box"><div class="eyebrow">Actividad</div><h2>Historial</h2>${s.history.length?s.history.slice(0,30).map(e=>`<div class="ledger"><i>${icon(e.type==='harvest'?'crate':e.type==='redeem'?'coin':e.type==='xp'?'star':e.type==='buy'?'bag':'sprout')}</i><div><b>${esc(e.title)}</b><small>${when(e.day)}</small></div>${e.value?'<strong>'+ (e.value>0?'+':'−')+money(Math.abs(e.value))+'</strong>':''}</div>`).join(''):'<p>Tu primera siembra, compra o cosecha aparecerá aquí.</p>'}</section></div></div>`;
}
function market(){return `<div class="wrap subpage">${pageTitle('GUME Market','El mercado.',account?'Combos de GUME. Cada producto conserva su propia semilla y recompensa.':'Probá estos combos. Cada producto conserva su propia semilla y recompensa.',cartButton())}${demoNote()}<div class="bundles">${BUNDLES.map(b=>{const list=b.items.map(id=>SKU[id]);return `<article class="box bundle"><div class="bundle-art">${list.map(p=>fruitArt(p.fruit)).join('')}</div><h2>${b.name}</h2><p>${list.map(p=>p.name).join(' + ')}</p><div class="product-reward">${icon('coin')} ${money(list.reduce((a,p)=>a+p.cash,0))} al cosechar ambas</div><div class="product-foot"><strong>${amount(list.reduce((a,p)=>a+p.price,0))}</strong>${btn('Agregar combo','bundle',b.id,'quiet')}</div></article>`;}).join('')}</div><section class="box market-rules"><h2>Cómo se aplica el crédito</h2><p>${account?'Podés usarlo en un producto desde $50 o en una bolsa desde $75. Cubre hasta el 10% de la compra, en dólares cerrados, y el tope exacto depende de los productos: la bolsa te lo muestra antes de confirmar. La parte que pagás con crédito no da semilla. El saldo sobrante sigue en tu bóveda.':'Podés usarlo en un producto desde $50 o en una bolsa elegible desde $75. En esta demo, el canje por unidad llega hasta la recompensa indicada y hasta el 10% del precio. La bolsa te muestra el descuento antes de confirmar. El saldo sobrante sigue en tu bóveda.'}</p></section></div>`;}
function explore(){
  const kinds=Object.keys(s.collection).length;
  const ranked=Object.entries(s.collection).sort((a,b)=>b[1]-a[1]);
  return `<div class="wrap subpage">${pageTitle('GUME Explore','Explorar.','Completá misiones, coleccioná frutas y decorá el Valle Ámbar.')}${demoNote()}<div class="explore-top"><div><div class="season">${icon('leaf')} Temporada de otoño</div><h2>La Gran Cosecha</h2><p>Cosechá tres frutas distintas y desbloqueá los faroles turquesa para tu granja.</p><strong>${Math.min(kinds,3)} / 3 variedades</strong></div>${btn(icon('lamp')+(s.decor?' Guardar faroles':' Colocar faroles'),'decor','','glass',kinds<3)}</div>${panelTitle('Misiones','Cada misión entrega experiencia una sola vez.')}<div class="bundles">${MISSIONS.map(m=>{const done=s.claimed.includes(m.id),n=Math.min(s.stats[m.key],m.goal);return `<article class="box mission"><span class="eyebrow">${icon('star')} ${m.xp} XP</span><h3>${m.name}</h3><p>${m.text}</p><div class="mission-foot"><strong>${n}/${m.goal}</strong>${btn(done?'Reclamada':'Reclamar XP','claim',m.id,'quiet',done||n<m.goal)}</div></article>`;}).join('')}</div><section class="box rank"><h2>Mi ranking de frutas</h2>${ranked.length?ranked.map(([id,n],i)=>`<div class="ledger"><span>#${i+1}</span>${fruitArt(id,'thumb')}<b>${FRUIT[id].name}</b><strong>${plural(n,'cosecha','cosechas')}</strong></div>`).join(''):'<p>Tu primera cosecha abre el ranking de esta granjita.</p>'}</section></div>`;
}
function waiting(){return failed?`<div class="wrap loading"><p>${esc(failed)}</p>${btn('Intentar de nuevo','retry')}${btn('Ver la demo','demo','','text-btn')}</div>`:'<div class="wrap loading">Cargando tu granjita…</div>';}
const FORMS=['entrar','crear','olvide','nueva','datos'];
// Encabezado: secciones, bolsa y cuenta. En la tienda además va el sonido y, solo para la cuenta de admin, la hora y el clima.
function header(){
  const route=section(),day=today(),out=!account,shop=route==='tienda',n=cartItems(s).reduce((a,{qty})=>a+qty,0);
  maquina.ambiente.permitir(!!account?.admin);
  $('nav').innerHTML=tabs.map(([key,name,ic])=>`<a class="nav-item ${route===key?'current':''}" href="#${key}" ${route===key?'aria-current="page"':''}>${icon(ic)}<span>${name}</span></a>`).join('');
  $('bolsa').innerHTML=ico('bag',17)+'<span class="largo">Mi bolsa</span><b>'+n+'</b>';
  $('bolsa').setAttribute('aria-label','Mi bolsa, '+plural(n,'producto','productos'));
  $('mode').hidden=$('account').hidden=$('wallet').hidden=loading;
  if(!loading){
    $('mode').hidden=!out||shop;$('wallet').hidden=out||shop;
    $('account').classList.toggle('letra',!out);
    $('account').innerHTML=out?ico('persona',20):esc(s.perfil.nombre[0].toUpperCase());
    $('account').setAttribute('aria-label',out?'Entrar o crear mi cuenta':'Mi cuenta, '+s.perfil.nombre);
    $('wallet').innerHTML=icon('coin')+'<strong>'+money(available(s,day))+'</strong>';
    $('wallet').setAttribute('aria-label','Ver mi saldo de '+money(available(s,day))+' GUME Cash');
  }
  document.title='GUME Land | '+tabs.find(t=>t[0]===route)[1];
}
function render(){
  const route=section(),day=today(),shop=route==='tienda';
  header();
  document.body.classList.toggle('en-maquina',shop);
  maquina.mostrar(shop);
  $('view').innerHTML=shop?'':loading?waiting():route==='granja'?farm(day):route==='mercado'?market():route==='boveda'?vault(day):explore();
  const map=$('map');if(map){paintMap(map,s,selected);map.addEventListener('artready',()=>paintMap(map,s,selected));}
  if(dialogName&&!FORMS.includes(dialogName))drawDialog();
}
function guide(){
  const steps=account?`<li><b>Comprá en GUME.</b> Tocá un producto de la máquina, armá tu bolsa, confirmá el pedido y pagalo por WhatsApp. Al confirmar tu pago, las semillas llegan a tu mochila.</li><li><b>Sembrá en una parcela libre.</b> Elegí la semilla en tu mochila.</li><li><b>Regá una vez al día.</b> Si pasás un día sin regar, el cultivo conserva su avance.</li><li><b>Cosechá y usá tu saldo.</b> La fruta madura te da un importe fijo de GUME Cash para tu próxima compra. Los XP sirven para progresar dentro del juego.</li>`:`<li><b>Comprá y recibí tu semilla.</b> Tocá un producto de la máquina, armá tu bolsa y elegí «Hacer una compra de prueba».</li><li><b>Sembrá en una parcela libre.</b> Elegí la semilla en tu mochila.</li><li><b>Regá una vez al día.</b> Si pasás un día sin regar, el cultivo conserva su avance. «Avanzar día» te deja probar varios días en minutos.</li><li><b>Cosechá y canjeá.</b> La fruta madura libera un importe fijo de GUME Cash. Los XP sirven para progresar dentro del juego.</li>`;
  return `<div class="eyebrow">Guía de GUME Land</div><h2 id="dialog-title">Cómo jugar</h2>${account?'':'<p>Esta demo vive en este navegador. Las compras, el crédito y los canjes son de prueba.</p>'}<ol class="steps">${steps}</ol><p class="note">${account?'El crédito es interno en dólares, dura 180 días desde la cosecha y sirve solo para comprar en GUME: no se retira ni se transfiere.':'Empezás con tres parcelas sembradas, un Mango solar listo y una semilla de fresa. La demo no pasa a tu cuenta: tu granja real se llena con tus compras.'}</p>${account?btn('Entendido','close'):btn('Crear mi cuenta','account','crear')+btn('Seguir en la demo','close','','text-btn')}`;
}
function seedDialog(){
  const entries=bag(),empty=s.plots.indexOf(null),target=s.plots[selected]===null?selected:empty;
  return `<div class="eyebrow">Mi mochila</div><h2 id="dialog-title">Mis semillas</h2><p>${target<0?'Tus seis parcelas están ocupadas. Tu mochila guarda las semillas hasta que cosechés.':entries.length?'Elegí qué sembrar en la parcela '+plnum(target)+'.':''}</p>${entries.map(x=>{const p=SKU[x.id];return `<div class="seed-row">${fruitArt(p.fruit,'thumb')}<div><b>${FRUIT[p.fruit].name} ×${x.n}</b><small>${x.name||p.name} · ${money(x.cash)}</small></div>${btn('Sembrar','plant',x.semilla||x.id,'quiet',target<0)}</div>`;}).join('')}${entries.length?'':`<p>${!account?'Tu mochila está vacía. Las compras de prueba te entregan semillas.':pending()?'Tu mochila está vacía. Tus semillas llegan cuando GUME confirma tu pago.':'Tu mochila está vacía. Cada producto que comprás te da una semilla.'}</p>`}${btn('Ver tienda','navigate','tienda','text-btn')}`;
}
function bagDialog(day){
  const items=cartItems(s),practice=!account&&dialogArg==='prueba',kicker=practice?'Compra de prueba':'Tu compra';
  if(!items.length)return `<div class="eyebrow">${kicker}</div><h2 id="dialog-title">Mi bolsa</h2><p>Tu bolsa está vacía. Tocá un producto de la máquina para ver su ficha y la semilla que te da.</p>${btn('Ver productos','navigate','tienda')}`;
  const rows=items.map(({p,qty})=>`<div class="bag-row">${miniatura(p.id,colores(p.id,1))}<div><b>${p.name}</b><small>${amount(p.price)} · ${esc(colores(p.id,qty))||FRUIT[p.fruit].name}</small></div><div class="stepper"><button data-act="minus" data-value="${p.id}" aria-label="Quitar una unidad de ${p.name}">−</button><span>${qty}</span><button data-act="plus" data-value="${p.id}" aria-label="Añadir una unidad de ${p.name}" ${qty>=99?'disabled':''}>+</button></div></div>`).join('');
  if(account)return `<div class="eyebrow">${kicker}</div><h2 id="dialog-title">Mi bolsa</h2>${rows}${realQuote()}`;
  if(!practice){
    const subtotal=items.reduce((a,{p,qty})=>a+p.price*qty,0),reward=items.reduce((a,{p,qty})=>a+p.cash*qty,0),c=rebaja(items),menos=c?c.monto:0,total=subtotal-menos;
    return `<div class="eyebrow">${kicker}</div><h2 id="dialog-title">Mi bolsa</h2>${rows}<div class="quote solo">${c?`<div><span>Subtotal</span><b>${money(subtotal)}</b></div>`+lineaCodigo(items,menos,c.motivo):''}<div class="total"><span>Total</span><b>${money(total)}</b></div></div><a class="btn primary" href="${esc(pedirPorWhatsapp(items,total,resumen(items),codigo()?.codigo,menos))}" target="_blank" rel="noopener">Pedir por WhatsApp</a><p class="note">Con tu cuenta de GUME, esta compra te da ${money(reward)} de cashback al cosechar sus semillas.</p><div class="enlaces"><button type="button" class="enlace" data-act="account" data-value="entrar">Entrar o crear mi cuenta</button><button type="button" class="enlace" data-act="cart" data-value="prueba">Hacer una compra de prueba</button></div>`;
  }
  const q=quote(s,day,redeem);
  return `<div class="eyebrow">${kicker}</div><h2 id="dialog-title">Mi bolsa</h2>${rows}<div class="quote"><div><span>Subtotal</span><b>${money(q.subtotal)}</b></div><label><span><input type="checkbox" id="cash-check" ${redeem?'checked':''} ${!q.ceiling||!available(s,day)?'disabled':''}> Usar GUME Cash</span><b>−${money(q.discount)}</b></label><small>${q.ceiling?'Tope en esta bolsa: '+money(q.ceiling)+'. Disponible: '+money(available(s,day))+'.':'El canje se habilita con un producto desde $50 o una bolsa elegible desde $75.'}</small><div class="total"><span>Total de prueba</span><b>${money(q.total)}</b></div><div><span>Al cosechar tus semillas</span><b>${money(q.reward)}</b></div></div>${btn(icon('seed')+' Confirmar compra de prueba','checkout')}<p class="fine">La simulación agrega semillas a tu mochila sin hacer un pedido ni un cobro.</p>`;
}
// En la cuenta real, los totales salen siempre del servidor.
function realQuote(){
  const q=price?.data,wait=!q||!!price.loading,show=n=>wait?'…':money(n),can=q?.puede_c>=100;
  if(price?.error)return `<p class="mal" role="alert">${esc(price.error)}</p>${btn('Intentar de nuevo','requote','','quiet')}`;
  const reward=q?q.items.reduce((a,x)=>a+x.semilla_c,0):0,c=rebaja(cartItems(s));
  return `<div class="quote" aria-busy="${wait}"><div><span>Subtotal</span><b>${show(q?.subtotal_c)}</b></div>${c?alDia()?lineaCodigo(null,wait?c.monto:q.descuento_c,c.motivo):lineaCodigo(null,0,c.motivo||'Te bajamos '+money(c.monto)+' cuando pagués por WhatsApp.','Al pagar'):''}<label><span><input type="checkbox" id="cash-check" ${redeem&&can?'checked':''} ${can?'':'disabled'}> Usar GUME Cash</span><b>${wait?'…':(q.canje_c?'−':'')+money(q.canje_c)}</b></label><small>${wait?'Calculando tu descuento…':can?'Podés usar hasta '+money(q.puede_c)+' en esta bolsa. Disponible: '+money(s.saldo_c)+'.':!q.alcanza?'El canje se habilita con un producto desde $50 o una bolsa desde $75.':s.saldo_c<100?'Todavía no tenés saldo suficiente. Se puede usar desde $1.':'Estos productos no aceptan canje.'}</small><div class="total"><span>Total</span><b>${show(q?.total_c)}</b></div><div><span>Al cosechar tus semillas</span><b>${show(reward)}</b></div></div>${btn('Confirmar pedido','checkout','','primary',wait)}<p class="fine">Apartamos tu pedido y lo pagás por WhatsApp, donde también coordinamos color y entrega. Tus semillas llegan al confirmar el pago.</p>`;
}
let quoteTurn=0;
async function requote(){
  if(!account)return;
  const items=units(),turn=++quoteTurn;orderKey=cuentas.nuevaLlave();
  if(!items.length){price=null;return;}
  price={...price,loading:true,error:''};
  const c=alDia()?codigo()?.codigo:undefined;
  try{const data=await cuentas.cotizar(items,redeem,c);if(turn===quoteTurn)price={data};}
  catch(e){if(turn!==quoteTurn)return;if(c&&e.codigo==='GW404'){quitar();alertUser(e.message);return requote();}price={error:e.message};if(e.codigo==='GW401')return leave(e.message);}
  if(turn===quoteTurn&&dialogName==='cart')drawDialog();
}
function fruitDialog(id){
  const f=FRUIT[id],products=PRODUCTS.filter(p=>p.fruit===id);
  return `<div class="eyebrow">Almanaque de frutas</div><div class="fruit-modal-art" style="--r:${f.color}">${fruitArt(id)}</div>${rarity(f)}<h2 id="dialog-title">${f.name}</h2><p>Madura con ${f.days} riegos en días distintos. La recompensa depende del producto que originó la semilla.</p>${products.map(p=>`<div class="ledger"><div><b>${p.name}</b><small>${amount(p.price)}</small></div><strong>${money(p.cash)}</strong></div>`).join('')}${btn('Ver en tienda','navigate','tienda','quiet')}`;
}
function drawDialog(){const day=today(),top=$('dialog').scrollTop;$('dialog').classList.toggle('wide',dialogName==='panel');$('dialog-content').innerHTML=dialogName==='guide'?guide():dialogName==='seeds'?seedDialog():dialogName==='cart'?bagDialog(day):dialogName==='fruit'?fruitDialog(dialogArg):dialogName==='datos'?misDatos(s):dialogName==='panel'?vistaPanel():FORMS.includes(dialogName)?formulario(dialogName,dialogArg):dialogArg;$('dialog').scrollTop=top;}
function openDialog(name,arg=''){dialogName=name;dialogArg=arg;drawDialog();if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;if(name==='cart'&&codigo())revisar().then(sirve=>{if(sirve)return;alertUser('Ese código ya no está activo.');if(dialogName==='cart'){if(account)requote();drawDialog();}});if(name==='cart'&&account){price=null;requote().catch(()=>{});drawDialog();}}
function closeDialog(){dialogName='';dialogArg='';if($('dialog').open)$('dialog').close();}
function msgDialog(title,description,action){openDialog('mensaje',`<div class="eyebrow">GUME Land${account?'':' · demo'}</div><h2 id="dialog-title">${title}</h2><p>${description}</p>${action}`);}
function focusPlots(){requestAnimationFrame(()=>{const el=$('plots');el?.focus({preventScroll:true});el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});});}

// ---------- Cuenta real ----------
function enter(data,isNew=false){adopt(data);selected=Math.max(0,s.plots.findIndex(Boolean));closeDialog();render();const name=s.perfil.nombre.split(' ')[0];alertUser(isNew?`Tu cuenta está lista, ${name}.`:`Hola, ${name}.`);syncCatalog();}
function leave(message=''){account=null;loading=false;failed='';price=null;acceso.olvidar();s=readState();selected=0;closeDialog();render();if(message)openDialog('entrar',message);}
async function run(task){
  if(busy)return;busy=true;document.body.classList.add('busy');
  try{await task();}catch(e){if(e.codigo==='GW401')leave(e.message);else{alertUser(e.message);if(e.codigo==='GW409'){await refresh();if(dialogName==='cart')await requote();}}}
  finally{busy=false;document.body.classList.remove('busy');}
}
async function refresh(){if(!account)return;try{const data=await cuentas.estado();if(account){adopt(data);render();}}catch(e){if(e.codigo==='GW401')leave(e.message);}}
// Los precios y recompensas de la cuenta son los del servidor.
async function syncCatalog(){
  try{const list=await cuentas.catalogo();if(!list.length)return;let changed=false;
    for(const x of list){const p=PRODUCTS.find(y=>y.id===x.id);if(p&&(p.price!==x.precio_c||p.cash!==x.semilla_c||p.fruit!==x.fruta)){Object.assign(p,{price:x.precio_c,cash:x.semilla_c,fruit:x.fruta});changed=true;}}
    if(changed){maquina.pintarTodo();render();}}catch{}
}
const acceso=prepararAcceso({entrar:enter,poner:adopt,abrir:openDialog,pintar(){render();if(dialogName==='datos')drawDialog();},avisar:alertUser,fuera:()=>leave('Tu sesión terminó. Entrá otra vez.'),refrescar:refresh});
const LIVE={
  async water(value){const i=+value;adopt(await cuentas.regar(i));render();const p=s.plots[i],f=FRUIT[SKU[p.id].fruit];alertUser(p.growth>=f.days?f.name+' ya está lista para cosechar.':'Riego guardado. +5 XP.');},
  async harvest(value){const i=+value,p=s.plots[i],f=FRUIT[SKU[p.id].fruit];adopt(await cuentas.cosechar(i));render();msgDialog('¡Cosecha lista!',`Cosechaste ${f.name}. Sumaste ${money(p.cash)} de GUME Cash a tu bóveda y ganaste 25 XP.`,btn(icon('vault')+' Ver mi bóveda','navigate','boveda')+btn('Seguir en la granja','close','','text-btn'));},
  async plant(value){const ix=s.plots[selected]===null?selected:s.plots.indexOf(null),x=s.mochila.find(y=>y.semilla===value);if(ix<0||!x)return;adopt(await cuentas.sembrar(value,ix));selected=ix;closeDialog();go('granja');render();focusPlots();alertUser(`Sembraste ${FRUIT[SKU[x.id].fruit].name} en la parcela ${plnum(ix)}.`);},
  async claim(value){adopt(await cuentas.reclamar(value));render();alertUser('Misión completada. Los XP ya están en tu granjita.');},
  async decor(){adopt(await cuentas.decorar());render();alertUser(s.decor?'Faroles colocados en tu granja.':'Faroles guardados.');},
  async checkout(){
    if(!price?.data||price.loading)return;
    const menos=rebaja(cartItems(s)),aparte=!alDia()&&menos?.monto?{codigo:codigo().codigo,monto:menos.monto}:null;
    const data=await cuentas.pedir(units(),redeem,orderKey,price.data.total_c,alDia()?codigo()?.codigo:undefined),p=data.pedido,reward=p.items.reduce((a,x)=>a+x.semilla_c,0);
    const tones=resumen(cartItems(s));recordar(p.folio,tones);vaciar();if(p.codigo||aparte)quitar();
    s.cart={};price=null;adopt(data);persist();render();
    msgDialog(`Pedido ${p.folio} apartado`,`Total: <b>${money(p.total_c)}</b>.${p.canje_c?` Usaste ${money(p.canje_c)} de GUME Cash.`:''} Pagalo por WhatsApp y, al confirmarlo, tus semillas llegan a tu mochila${reward?` con ${money(reward)} por cosechar`:''}.`,`<a class="btn primary" href="${esc(porWhatsapp(p,s.perfil.nombre,tones,aparte))}" target="_blank" rel="noopener">Pagar por WhatsApp</a>`+btn('Ver mis pedidos','navigate','boveda','text-btn'));
  },
  async 'cancel-order'(value){adopt(await cuentas.cancelar(value));render();alertUser('Pedido cancelado.');},
  async resolve(value,b){await acceso.resolver(value,b.dataset.accion);},
  async panel(){await acceso.abrirPanel();},
  async logout(){await cuentas.salir();leave();window.scrollTo(0,0);alertUser('Cerraste tu sesión.');}
};
async function start(){
  try{
    const r=await cuentas.iniciar();
    if(r?.datos){enter(r.datos,r.recien);return;}
    loading=false;render();
    if(r?.nuevaClave)openDialog('nueva');else if(r?.aviso)openDialog('entrar',r.aviso);
  }catch(e){if(e.codigo==='GW401')leave(e.message);else{failed=e.message;render();}}
}
function dispatch(action,value,trigger) {
  if(action==='close'){closeDialog();return;}
  if(action==='account'){cuentas.preparar();openDialog(value||(account?'datos':'entrar'));$('dialog').querySelector('input:not([hidden]):not([disabled])')?.focus({preventScroll:true});if(account)document.activeElement?.blur();return;}
  if(action==='retry'){failed='';render();start();return;}
  if(action==='demo'){loading=false;failed='';render();return;}
  if(action==='panel-tab'){acceso.verPestana(value);return;}
  if(action==='sale-line'){acceso.otraLinea();return;}
  if(action==='requote'){requote();drawDialog();return;}
  if(action==='sin-codigo'){quitar();if(account)requote();drawDialog();return;}
  if(action==='asistente'){asistente.abrir();return;}
  if(action==='guide'||action==='seeds'||action==='cart'||action==='fruit'){openDialog(action,value);return;}
  if(action==='navigate'){closeDialog();go(value);return;}
  if(action==='plots'){closeDialog();if(section()!=='granja')go('granja');focusPlots();return;}
  if(action==='select'){selected=+value;render();document.querySelector('.hot.chosen')?.focus({preventScroll:true});return;}
  if(account&&LIVE[action]){if(trigger?.dataset.seguro&&!segundoToque(trigger))return;run(()=>LIVE[action](value,trigger));return;}
  if(account&&(action==='nextday'||busy))return;
  const full=n=>account&&units().length+n>MAX_ORDER;
  const mutate=()=>{
    s=readState();const day=today();let note='',after=null;
    switch(action){
      case 'nextday':s.offset++;note='Día '+(day+2)+'. Podés volver a regar tus cultivos.';break;
      case 'water':if(water(s,+value,day)){const p=s.plots[+value],f=FRUIT[SKU[p.id].fruit];note=p.growth===f.days?f.name+' ya está lista para cosechar.':'Riego guardado. +5 XP.';}break;
      case 'harvest':{const p=harvest(s,+value,day);if(p)after=()=>msgDialog('¡Cosecha lista!','Cosechaste '+FRUIT[p.fruit].name+'. Sumaste '+money(p.cash)+' de GUME Cash de prueba a tu bóveda y ganaste 25 XP.',btn(icon('vault')+' Ver mi bóveda','navigate','boveda')+btn('Seguir en la granja','close','','text-btn'));break;}
      case 'plant':{const ix=s.plots[selected]===null?selected:s.plots.indexOf(null);if(plant(s,ix,value,day)){selected=ix;after=()=>{closeDialog();go('granja');focusPlots();};note='Sembraste '+FRUIT[SKU[value].fruit].name+' en la parcela '+plnum(ix)+'.';}break;}
      case 'add':case 'plus':case 'minus':{if(action!=='minus'&&full(1)){note='Cada pedido lleva hasta '+MAX_ORDER+' productos.';break;}const ok=changeCart(s,value,action==='minus'?-1:1);if(ok)ajustar(value,action==='minus'?-1:1,s.cart[value]||0);if(action==='add')note=ok?SKU[value].name+' se agregó a tu bolsa.':'Alcanzaste el máximo por producto.';if(account&&dialogName==='cart'){requote();}break;}
      case 'bundle':{const b=BUNDLES.find(x=>x.id===value);if(b&&full(b.items.length)){note='Cada pedido lleva hasta '+MAX_ORDER+' productos.';break;}if(b&&b.items.every(id=>(s.cart[id]||0)<99)){b.items.forEach(id=>changeCart(s,id,1));note=b.name+' se agregó a tu bolsa.';}else note='Alcanzaste el máximo por producto.';break;}
      case 'checkout':{const receipt=checkout(s,day,redeem);if(receipt)vaciar();if(receipt)after=()=>msgDialog('Semillas en tu mochila','Recibiste '+plural(receipt.count,'semilla','semillas')+'. Al completar los cultivos podrás cosechar '+money(receipt.reward)+'. Total simulado: '+money(receipt.total)+'.',btn(icon('sprout')+' Sembrar ahora','seeds')+btn('Seguir explorando','close','','text-btn'));break;}
      case 'claim':if(claim(s,value,day))note='Misión completada. Los XP ya están en tu granjita.';break;
      case 'decor':if(Object.keys(s.collection).length>=3){s.decor=!s.decor;note=s.decor?'Faroles colocados en tu granja.':'Faroles guardados.';}break;
      default:return;
    }
    persist();render();if(after)after();else if(trigger&&!dialogName){[...document.querySelectorAll('[data-act]')].find(el=>el.dataset.act===action&&el.dataset.value===String(value)&&!el.disabled)?.focus({preventScroll:true});}
    if(note)alertUser(note);
  };
  if(!account&&navigator.locks?.request)navigator.locks.request(KEY,mutate).catch(()=>alertUser('Volvé a intentar la acción.'));else mutate();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(b&&!b.disabled){e.preventDefault();dispatch(b.dataset.act,b.dataset.value||'',b);}
  if(e.target===$('dialog')){const r=$('dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}
});
document.addEventListener('change',e=>{if(e.target.id==='cash-check'){redeem=e.target.checked;requote();drawDialog();$('cash-check')?.focus();}});
$('dialog').addEventListener('close',()=>{if(!$('dialog').open){dialogName='';dialogArg='';document.body.append($('notice'));}});
window.addEventListener('hashchange',()=>{if(skipHash&&!location.hash){skipHash=false;return;}closeDialog();s=readState();render();$('main').focus({preventScroll:true});window.scrollTo(0,0);});
window.addEventListener('storage',e=>{if(e.key===KEY&&!account){s=readState();render();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(account){if(!busy)refresh();}else if(!loading){s=readState();render();}});
cuentas.alSalir(()=>{if(account&&!busy)leave('Tu sesión terminó. Entrá otra vez.');});
if(!localStorageAvailable())alertUser('La demo funciona en esta pestaña. El navegador no permite guardar el progreso.');
function localStorageAvailable(){try{if(!localStorage.getItem(KEY))persist();return !!localStorage.getItem(KEY);}catch{return false;}}
render();
if(loading)start();
