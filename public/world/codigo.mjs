// El código promocional que la persona marcó en el teclado escondido de la máquina. La lista de códigos vive en la app privada
// de GUME: aquí solo se pregunta por el que se marcó, y los pedidos con cuenta los vuelve a revisar el servidor.
import {SKU,money} from './garden.mjs';
const CAJA='gume_land_codigo_v1',PUERTA='/api/maquina';
const leer=()=>{try{const c=JSON.parse(localStorage.getItem(CAJA));return c&&c.codigo&&(c.valor>0)?c:null;}catch{return null;}};
const guardar=()=>{try{puesto?localStorage.setItem(CAJA,JSON.stringify(puesto)):localStorage.removeItem(CAJA);}catch{}};
let puesto=leer(),visto=0;
export const limpio=t=>String(t||'').toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g,'').slice(0,12);
export const codigo=()=>puesto;
export function quitar(){puesto=null;guardar();}
async function preguntar(texto){
  let r;try{r=await fetch(PUERTA+'?codigo='+encodeURIComponent(texto),{cache:'no-store'});}catch{throw Error('No hay conexión. Intentá de nuevo.');}
  if(r.status===404)return null;
  if(r.status===429)throw Error('Muchos intentos seguidos. Esperá un minuto.');
  const d=r.ok&&(r.headers.get('content-type')||'').includes('json')?await r.json():null;
  if(!d?.ok)throw Error('No se pudo revisar el código. Intentá en un momento.');
  return {codigo:d.codigo,tipo:d.tipo,valor:d.valor,producto:SKU[d.producto]?d.producto:null,minimo_c:d.minimo_c||0,hasta:d.hasta||null};
}
export async function probar(texto){
  const t=limpio(texto);if(t.length<3)throw Error('Ese código está incompleto.');
  const d=await preguntar(t);if(!d)throw Error('Ese código no existe o ya venció.');
  puesto=d;visto=Date.now();guardar();return d;
}
// Antes de usarlo en la bolsa se vuelve a preguntar: pudo vencer. Devuelve false si ya no sirve.
export async function revisar(){
  if(!puesto||Date.now()-visto<300000)return true;
  try{const d=await preguntar(puesto.codigo);visto=Date.now();puesto=d;guardar();return !!d;}catch{return true;}
}
const redondo=c=>c%100?money(c):'$'+c/100;
export const cuanto=c=>c.tipo==='dolares'?redondo(c.valor):c.valor+'%';
export const condiciones=c=>[c.producto&&'Solo para '+SKU[c.producto].name+'.',c.minimo_c&&'En compras desde '+redondo(c.minimo_c)+'.',c.hasta&&'Vence el '+new Intl.DateTimeFormat('es-SV',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(c.hasta+'T00:00:00Z'))+'.'].filter(Boolean).join(' ');
// Cuánto baja esta bolsa con el código puesto, en centavos; si no aplica, por qué.
export function rebaja(items){
  if(!puesto)return null;
  const c=puesto,todo=items.reduce((a,{p,qty})=>a+p.price*qty,0),base=items.reduce((a,{p,qty})=>a+(!c.producto||c.producto===p.id?p.price*qty:0),0);
  if(!base)return {monto:0,motivo:'Este código es solo para '+SKU[c.producto].name+'.'};
  if(todo<c.minimo_c)return {monto:0,motivo:'Te faltan '+money(c.minimo_c-todo)+' para usarlo.'};
  return {monto:Math.min(todo-100,c.tipo==='dolares'?Math.min(c.valor,base):Math.floor(base*c.valor/100)),motivo:''};
}
// Qué producto se está vendiendo más, según las ventas de GUME. Mientras llega la respuesta, el último que se supo.
const FUEGO='gume_land_fuego_v1';
export function masVendido(avisar){
  let antes='dji';try{antes=localStorage.getItem(FUEGO)||antes;}catch{}
  avisar(SKU[antes]?antes:null);
  fetch(PUERTA).then(r=>r.ok&&(r.headers.get('content-type')||'').includes('json')?r.json():null).then(d=>{if(d&&'fuego' in d&&(d.fuego===null||SKU[d.fuego])&&d.fuego!==antes){avisar(d.fuego);try{d.fuego?localStorage.setItem(FUEGO,d.fuego):localStorage.removeItem(FUEGO);}catch{}}}).catch(()=>{});
}
