import {PRODUCTS,money} from './garden.mjs';
import {cuentas} from './cuenta.mjs';
import {delPedido} from './colores.mjs';

export const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fecha=d=>new Intl.DateTimeFormat('es-SV',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(typeof d==='number'?d*86400000:new Date(d+'T00:00:00Z'));
const ESTADO={pendiente:'Por pagar',pagado:'Pagado',cancelado:'Cancelado',devuelto:'Devuelto'};
const veces=(n,uno,varios)=>n+' '+(n===1?uno:varios);
const correoOk=c=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);
const soloTel=t=>t.replace(/[^\d+]/g,'');
const telOk=t=>/^\+?\d{8,15}$/.test(soloTel(t));

// ---------- Formularios ----------
let escrito={};
const campo=(n,etiqueta,tipo,ac,extra='')=>`<label class="campo"><span>${etiqueta}</span><input name="${n}" type="${tipo}" autocomplete="${ac}" value="${esc(escrito[n])}" ${extra} required></label>`;
const clave=(etiqueta,ac)=>`<label class="campo"><span>${etiqueta}</span><span class="con-ver"><input name="clave" type="password" autocomplete="${ac}" minlength="8" maxlength="72" required><button type="button" data-ver aria-label="Mostrar la contraseña">Ver</button></span></label>`;
const enlace=(vista,texto)=>`<button type="button" class="enlace" data-act="account" data-value="${vista}">${texto}</button>`;
const LARGO='Contraseña (mínimo 8 letras o números)';
const VISTAS={
  entrar:()=>['Entrá a tu granja','Tu cuenta de GUME','',campo('correo','Correo','email','email','inputmode="email"')+clave('Contraseña','current-password'),'Entrar',enlace('crear','Crear una cuenta')+enlace('olvide','Olvidé mi contraseña')],
  crear:()=>['Creá tu cuenta','Tu cuenta de GUME','Mirá cuánto has gastado en GUME y cuánto cashback llevás.',campo('nombre','Nombre','text','name','maxlength="60"')+campo('telefono','WhatsApp','tel','tel','inputmode="tel" placeholder="7000 0000"')+campo('correo','Correo','email','email','inputmode="email"')+clave(LARGO,'new-password'),'Crear mi cuenta',enlace('entrar','Ya tengo cuenta'),'Tus datos se usan solo para tu cuenta y tus pedidos. GUME Cash es crédito para comprar en GUME: no se retira ni se transfiere.'],
  olvide:()=>['Recuperá tu acceso','Tu cuenta de GUME','Te mandamos un enlace para poner una contraseña nueva.',campo('correo','Correo','email','email','inputmode="email"'),'Mandarme el enlace',enlace('entrar','Volver')],
  nueva:()=>['Contraseña nueva','Tu cuenta de GUME','',clave(LARGO,'new-password'),'Guardar y entrar','']
};
export function formulario(vista,aviso=''){
  const [titulo,arriba,texto,campos,boton,links,pie]=VISTAS[vista]();
  return `<div class="eyebrow">${arriba}</div><h2 id="dialog-title">${titulo}</h2>${texto?`<p>${texto}</p>`:''}<form class="forma" data-forma="${vista}" novalidate>${campos}<p class="mal" role="alert" ${aviso?'':'hidden'}>${esc(aviso)}</p><button type="submit" class="btn primary">${boton}</button></form>${links?`<div class="enlaces">${links}</div>`:''}${pie?`<p class="fine">${pie}</p>`:''}`;
}
const revisaCorreo=(titulo,texto)=>`<div class="eyebrow">Tu cuenta de GUME</div><h2 id="dialog-title">${titulo}</h2><p>${texto}</p><button type="button" class="btn primary" data-act="account" data-value="entrar">Ir a entrar</button>`;

export function misDatos(c){
  return `<div class="eyebrow">Mi cuenta</div><h2 id="dialog-title">${esc(c.perfil.nombre)}</h2><p>Has gastado <b>${money(c.gastado_c)}</b> en ${veces(c.compras,'compra','compras')} y tu cashback ganado es de <b>${money(c.generado_c)}</b>.</p><div class="fila-botones"><button type="button" class="btn primary" data-act="navigate" data-value="boveda">Ver mi bóveda</button>${c.admin?'<button type="button" class="btn quiet" data-act="panel">Panel de GUME</button>':''}</div><h3>Mis datos</h3><form class="forma" data-forma="perfil" novalidate><label class="campo"><span>Nombre</span><input name="nombre" autocomplete="name" maxlength="60" value="${esc(c.perfil.nombre)}" required></label><label class="campo"><span>WhatsApp</span><input name="telefono" type="tel" inputmode="tel" autocomplete="tel" value="${esc(c.perfil.telefono)}" required></label><label class="campo"><span>Correo</span><input value="${esc(c.perfil.correo)}" disabled></label><p class="mal" role="alert" hidden></p><button type="submit" class="btn quiet">Guardar mis datos</button></form><h3>Cambiar contraseña</h3><form class="forma" data-forma="clave" novalidate><input type="email" autocomplete="username" value="${esc(c.perfil.correo)}" hidden>${clave(LARGO,'new-password')}<p class="mal" role="alert" hidden></p><button type="submit" class="btn quiet">Cambiar contraseña</button></form><div class="salida"><button type="button" class="btn quiet" data-act="logout">Cerrar sesión</button></div>`;
}

// ---------- Pedidos ----------
const WHATSAPP='50379224623';
const lista=p=>Object.entries(p.items.reduce((a,i)=>(a[i.nombre]=(a[i.nombre]||0)+1,a),{})).map(([n,q])=>(q>1?q+' × ':'')+n).join(' + ');
export const wa=texto=>`https://wa.me/${WHATSAPP}?text=`+encodeURIComponent(texto);
const conColores=t=>t?` Colores: ${t}.`:'';
const conCodigo=(codigo,monto)=>codigo&&monto?` Código ${codigo}: −${money(monto)}.`:'';
export const porWhatsapp=(p,nombre,colores=delPedido(p.folio),aparte)=>wa(`Hola GUME, soy ${nombre}. Quiero pagar mi pedido ${p.folio}: ${lista(p)}.${conCodigo(p.codigo,p.descuento_c)} Total ${money(p.total_c)}.${aparte?` Falta bajar mi código ${aparte.codigo}: −${money(aparte.monto)}.`:''}${conColores(colores)}`);
// Pedido de alguien que todavía no tiene cuenta: sale directo de su bolsa.
export const pedirPorWhatsapp=(items,total_c,colores,codigo,menos)=>wa(`Hola GUME, quiero pedir: ${items.map(({p,qty})=>(qty>1?qty+' × ':'')+p.name).join(' + ')}.${conCodigo(codigo,menos)} Total ${money(total_c)}.${conColores(colores)}`);
const semillas=p=>p.items.reduce((a,i)=>a+i.semilla_c,0);
const pedido=(p,acciones='')=>`<article class="pedido"><div class="pedido-top"><b>${p.folio}</b><span class="estado ${p.estado}">${ESTADO[p.estado]}</span><strong>${money(p.total_c)}</strong></div><p>${esc(lista(p))}</p><small>${fecha(p.fecha)}${p.descuento_c?` · −${money(p.descuento_c)} con ${esc(p.codigo)}`:''}${p.canje_c?` · ${money(p.canje_c)} con GUME Cash`:''}${semillas(p)&&(p.estado==='pendiente'||p.estado==='pagado')?` · ${money(semillas(p))} en semillas`:''}</small>${acciones}</article>`;
export function misPedidos(c){
  if(!c.pedidos.length)return '<p>Todavía no tenés pedidos. Tu primera compra aparece aquí.</p>';
  return c.pedidos.map(p=>pedido(p,p.estado==='pendiente'?`<div class="fila-botones"><a class="btn primary" href="${esc(porWhatsapp(p,c.perfil.nombre))}" target="_blank" rel="noopener">Pagar por WhatsApp</a><button type="button" class="btn quiet" data-act="cancel-order" data-value="${p.id}" data-seguro="¿Seguro? Cancelar">Cancelar</button></div>`:'')).join('');
}

// ---------- Panel de GUME: solo administración. La base rechaza a cualquier otra cuenta ----------
const panel={datos:null,vista:'pedidos',buscar:'',lineas:['']};
const opciones=id=>'<option value="">Elegí un producto</option>'+PRODUCTS.map(p=>`<option value="${p.id}" ${p.id===id?'selected':''}>${p.name} · ${money(p.price)}</option>`).join('');
function filasClientes(){
  const q=panel.buscar.toLowerCase(),c=panel.datos.clientes.filter(x=>!q||(x.nombre+' '+x.correo+' '+x.telefono).toLowerCase().includes(q));
  return c.length?c.map(x=>`<tr><td><b>${esc(x.nombre)}</b><small>${esc(x.correo)}<br>${esc(x.telefono)}</small></td><td>${money(x.gastado_c)}<small>${veces(x.compras,'compra','compras')}</small></td><td>${money(x.generado_c)}</td><td>${money(x.saldo_c)}</td><td>${money(x.cultivo_c)}</td><td>${money(x.usado_c)}</td></tr>`).join(''):'<tr><td colspan="6">Nadie coincide con esa búsqueda.</td></tr>';
}
export function vistaPanel(){
  const d=panel.datos,r=d.resumen,porPagar=d.pedidos.filter(p=>p.estado==='pendiente').length;
  const resolver=(p,accion,texto,seguro,cls)=>`<button type="button" class="${cls}" data-act="resolve" data-value="${p.id}" data-accion="${accion}" data-seguro="${seguro}">${texto}</button>`;
  const cifra=(t,v)=>`<div><span>${t}</span><strong>${v}</strong></div>`;
  const V={
    pedidos:()=>d.pedidos.length?d.pedidos.map(p=>pedido(p,`<small>${esc(p.cliente)} · ${esc(p.telefono)} · ${esc(p.correo)}</small>`+(p.estado==='pendiente'?`<div class="fila-botones">${resolver(p,'pagado','Confirmar pago',`¿Ya recibiste ${money(p.total_c)}?`,'btn primary')}${resolver(p,'cancelado','Cancelar','¿Seguro? Cancelar','btn quiet')}</div>`:p.estado==='pagado'?resolver(p,'devuelto','Marcar como devuelto','Tocá otra vez para marcar la devolución','enlace'):''))).join(''):'<p>Todavía no hay pedidos.</p>',
    clientes:()=>`<label class="campo"><span>Buscar por nombre, correo o WhatsApp</span><input id="buscar-cliente" type="search" value="${esc(panel.buscar)}"></label><div class="tabla"><table><thead><tr><th>Cliente</th><th>Ha gastado</th><th>Cashback ganado</th><th>Disponible</th><th>En cultivo</th><th>Usado</th></tr></thead><tbody id="clientes">${filasClientes()}</tbody></table></div>`,
    venta:()=>`<p>Para ventas hechas en la tienda, por WhatsApp o en persona. El cliente se busca por el correo de su cuenta.</p><form class="forma" data-forma="venta" novalidate><label class="campo"><span>Correo del cliente</span><input name="correo" type="email" inputmode="email" list="correos" required><datalist id="correos">${d.clientes.map(c=>`<option value="${esc(c.correo)}">${esc(c.nombre)}</option>`).join('')}</datalist></label>${panel.lineas.map((id,i)=>`<div class="dos"><label class="campo"><span>Producto</span><select name="p${i}" data-linea="${i}" required>${opciones(id)}</select></label><label class="campo"><span>Precio cobrado</span><input name="c${i}" type="number" inputmode="decimal" min="1" step="0.01" required></label></div>`).join('')}<button type="button" class="enlace" data-act="sale-line">Agregar otro producto</button><label class="marca"><input type="checkbox" name="usar"> Usar su GUME Cash en esta venta</label><p class="mal" role="alert" hidden></p><button type="submit" class="btn primary" data-seguro="venta">Registrar venta pagada</button></form>`,
    numeros:()=>`<div class="cifras">${cifra('Ventas',money(r.ventas_c))}${cifra('Clientes con cuenta',r.clientes)}${cifra('Cashback en cultivo',money(r.cultivo_c))}${cifra('Cashback disponible',money(r.disponible_c))}${cifra('Cashback ya usado',money(r.canjeado_c))}${cifra('Cashback vencido',money(r.vencido_c))}</div><h3>Límite de semillas</h3><p>Llevás ${money(r.emitido_c)} de ${money(r.presupuesto_c)}. Al llegar al límite, las compras nuevas ya no dan semilla.</p><form class="forma" data-forma="ajustes" novalidate><label class="campo"><span>Límite en dólares</span><input name="presupuesto" type="number" inputmode="decimal" min="0" step="1" value="${r.presupuesto_c/100}" required></label><label class="marca"><input type="checkbox" name="emision" ${r.emision?'checked':''}> Las compras dan semilla</label><p class="mal" role="alert" hidden></p><button type="submit" class="btn primary">Guardar límite</button></form>`
  };
  return `<div class="eyebrow">Solo administración</div><h2 id="dialog-title">Panel de GUME</h2><div class="pestanas" role="group" aria-label="Secciones del panel">${[['pedidos','Pedidos'+(porPagar?` (${porPagar})`:'')],['clientes','Clientes'],['venta','Registrar venta'],['numeros','Números']].map(([k,t])=>`<button type="button" class="chip ${panel.vista===k?'active':''}" aria-pressed="${panel.vista===k}" data-act="panel-tab" data-value="${k}">${t}</button>`).join('')}</div>${V[panel.vista]()}`;
}

// Los botones que mueven dinero piden un segundo toque.
let seguroTimer;
export function segundoToque(b,texto=b.dataset.seguro){
  if(b.dataset.listo){delete b.dataset.listo;return true;}
  const antes=b.textContent;clearTimeout(seguroTimer);b.dataset.listo='1';b.textContent=texto;
  seguroTimer=setTimeout(()=>{if(b.isConnected&&b.dataset.listo){delete b.dataset.listo;b.textContent=antes;}},4500);
  return false;
}

// m: lo que el juego presta (hacer, poner, abrir, pintar, avisar, cerrar)
export function prepararAcceso(m){
  const mal=(f,texto,nombre)=>{const e=f.querySelector('.mal');e.textContent=texto;e.hidden=!texto;if(texto&&nombre)f.elements[nombre]?.focus();return !!texto;};
  const revisar=d=>{
    if('nombre' in d&&d.nombre.length<2)return ['Escribí tu nombre.','nombre'];
    if('telefono' in d&&!telOk(d.telefono))return ['Revisá tu WhatsApp: son 8 números.','telefono'];
    if('correo' in d&&!correoOk(d.correo))return ['Revisá el correo, parece incompleto.','correo'];
    if('clave' in d&&!d.clave)return ['Escribí tu contraseña.','clave'];
  };
  const corta=d=>d.clave.length<8?['La contraseña necesita 8 letras o números como mínimo.','clave']:null;
  const ACCION={
    async entrar(d){m.entrar(await cuentas.entrar(d));},
    async crear(d){const datos=await cuentas.crear(d);if(datos)m.entrar(datos,true);else m.abrir('mensaje',revisaCorreo('Revisá tu correo',`Te mandamos un enlace a <b>${esc(d.correo)}</b>. Abrilo para confirmar tu cuenta.`));},
    async olvide(d){await cuentas.recuperar(d.correo);m.abrir('mensaje',revisaCorreo('Revisá tu correo',`Si <b>${esc(d.correo)}</b> tiene cuenta, en unos minutos te llega el enlace.`));},
    async nueva(d){m.entrar(await cuentas.nuevaClave(d.clave));},
    async perfil(d){m.poner(await cuentas.guardarPerfil(d.nombre,soloTel(d.telefono)));m.pintar();m.avisar('Datos guardados.');},
    async clave(d,f){await cuentas.nuevaClave(d.clave);f.reset();m.avisar('Contraseña cambiada.');},
    async venta(d,f){
      const items=panel.lineas.map((_,i)=>({p:d['p'+i],precio_c:Math.round(+d['c'+i]*100)}));
      if(!items.every(x=>x.p&&x.precio_c>0))throw Error('Elegí el producto y escribí el precio.');
      if(!segundoToque(f.querySelector('[type=submit]'),`¿Registrar ${money(items.reduce((a,x)=>a+x.precio_c,0))} ya pagados?`))return false;
      f.llave??=cuentas.nuevaLlave();
      const r=await cuentas.venta(d.correo,items,!!d.usar,f.llave);
      Object.assign(panel,{datos:r,vista:'pedidos',lineas:['']});m.pintar();m.avisar(`Venta ${r.pedido.folio} registrada por ${money(r.pedido.total_c)}.`);m.refrescar();
    },
    async ajustes(d){const c=Math.round(+d.presupuesto*100);if(!(c>=0))throw Error('Revisá el límite.');panel.datos=await cuentas.ajustes(c,!!d.emision);m.pintar();m.avisar('Límite guardado.');}
  };
  document.addEventListener('submit',async e=>{
    const f=e.target.closest('[data-forma]');if(!f)return;e.preventDefault();
    const tipo=f.dataset.forma,d=Object.fromEntries(new FormData(f));
    for(const k in d)if(k!=='clave')d[k]=d[k].trim();
    if(tipo in VISTAS)escrito={...escrito,...d,clave:''};
    const error=revisar(d)||('clave' in d&&tipo!=='entrar'?corta(d):null);
    if(mal(f,...(error||[''])))return;
    if(tipo==='crear')d.telefono=soloTel(d.telefono);
    const b=f.querySelector('[type=submit]'),texto=b.textContent;
    let espera=setTimeout(()=>{if(tipo!=='venta')b.textContent='Un momento…';},250);b.disabled=true;
    try{await ACCION[tipo](d,f);}catch(x){if(f.isConnected)mal(f,x.message,tipo==='entrar'?'clave':'');else m.avisar(x.message);if(x.codigo==='GW401')m.fuera();}
    clearTimeout(espera);if(b.isConnected){b.disabled=false;if(!b.dataset.listo)b.textContent=texto;}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-ver]');if(!b)return;
    const i=b.previousElementSibling,ver=i.type==='password';i.type=ver?'text':'password';
    b.textContent=ver?'Ocultar':'Ver';b.setAttribute('aria-label',ver?'Ocultar la contraseña':'Mostrar la contraseña');i.focus();
  });
  document.addEventListener('input',e=>{if(e.target.id==='buscar-cliente'){panel.buscar=e.target.value.trim();document.getElementById('clientes').innerHTML=filasClientes();}});
  document.addEventListener('change',e=>{
    const i=e.target.dataset?.linea;if(i===undefined)return;
    panel.lineas[i]=e.target.value;const p=PRODUCTS.find(x=>x.id===e.target.value);
    if(p)e.target.form.elements['c'+i].value=(p.price/100).toFixed(2);
  });
  return {
    async abrirPanel(){panel.datos=await cuentas.panel();panel.vista='pedidos';m.abrir('panel');},
    verPestana(v){panel.vista=v;m.pintar();},
    otraLinea(){
      const antes=Object.fromEntries(new FormData(document.querySelector('[data-forma=venta]')));panel.lineas.push('');m.pintar();
      const f=document.querySelector('[data-forma=venta]');for(const k in antes)if(k==='usar')f.elements.usar.checked=true;else if(f.elements[k])f.elements[k].value=antes[k];
    },
    async resolver(id,accion){
      panel.datos=await cuentas.resolver(id,accion);m.pintar();const falta=panel.datos.hecho?.sin_recuperar_c;
      m.avisar(accion==='pagado'?'Pago confirmado. Sus semillas ya están en su mochila.':accion==='cancelado'?'Pedido cancelado.':falta?`Devolución hecha. ${money(falta)} de cashback ya se habían gastado.`:'Devolución hecha y cashback retirado.');m.refrescar();
    },
    olvidar(){Object.assign(panel,{datos:null,vista:'pedidos',buscar:'',lineas:['']});escrito={};}
  };
}
