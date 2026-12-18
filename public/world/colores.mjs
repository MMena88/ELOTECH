// Los colores que la persona elige en la máquina. La bolsa cuenta unidades por producto; aquí se anota de qué color va cada una
// para mostrarlo en la bolsa y escribirlo en el mensaje de WhatsApp, donde se coordina la entrega.
const BOLSA='gume_land_colores_v1',PEDIDOS='gume_land_pedidos_v1';
const leer=k=>{try{return JSON.parse(localStorage.getItem(k))||{};}catch{return {};}};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
let anotados=leer(BOLSA);
export function anotar(id,color){if(!color)return;(anotados[id]??=[]).push(color);guardar(BOLSA,anotados);}
// Una unidad más repite el último color; una menos quita el último.
export function ajustar(id,cambio,quedan){
  const c=anotados[id];if(!c)return;
  if(cambio>0&&c.length)c.push(c.at(-1));
  if(cambio<0)c.length=Math.min(c.length,quedan);
  if(!c.length)delete anotados[id];
  guardar(BOLSA,anotados);
}
export function vaciar(){anotados={};guardar(BOLSA,anotados);}
// «Negro» o «Negro ×2, Blanco»; si alguna unidad no lleva color anotado, lo dice.
export function colores(id,cantidad){
  const c=(Array.isArray(anotados[id])?anotados[id]:[]).slice(0,cantidad);if(!c.length)return '';
  const n={};for(const x of c)n[x]=(n[x]||0)+1;
  const faltan=cantidad-c.length;
  return Object.entries(n).map(([x,q])=>x+(q>1?' ×'+q:'')).join(', ')+(faltan?`, ${faltan} por elegir`:'');
}
export const resumen=items=>items.map(({p,qty})=>{const c=colores(p.id,qty);return c&&p.name+': '+c;}).filter(Boolean).join('; ');
// El pedido guarda sus colores en este teléfono para el botón «Pagar por WhatsApp» de Mis pedidos.
export function recordar(folio,texto){if(!texto)return;const p=leer(PEDIDOS);guardar(PEDIDOS,Object.fromEntries([...Object.entries(p),[folio,texto]].slice(-30)));}
export const delPedido=folio=>{const t=leer(PEDIDOS)[folio];return typeof t==='string'?t:'';};
