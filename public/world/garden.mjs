export const FRUIT = {
  fresa: { name: 'Fresa común', rarity: 'Común', days: 3, art: 0, color: '#f68d8a' },
  cereza: { name: 'Cereza escarlata', rarity: 'Poco común', days: 4, art: 1, color: '#fb8783' },
  uvas: { name: 'Uvas místicas', rarity: 'Especial', days: 5, art: 2, color: '#cc9ffa' },
  mango: { name: 'Mango solar', rarity: 'Raro', days: 7, art: 3, color: '#ffbe5a' },
  manzana: { name: 'Manzana de oro', rarity: 'Épica', days: 8, art: 4, color: '#f8d36f' },
  pina: { name: 'Piña dorada', rarity: 'Legendaria', days: 10, art: 5, color: '#ffda75' },
  pitahaya: { name: 'Pitahaya cósmica', rarity: 'Mítica', days: 12, art: 6, color: '#f7a2dc' }
};

// Only products currently listed in the GUME storefront. Amounts are USD cents.
const rows = [
  ['airpods','AirPods Pro 3','Apple','Audio',24000,'pitahaya',1200],
  ['watch','Apple Watch SE 3','Apple','Wearables',25000,'pina',1000],
  ['dji','DJI Mic Mini','DJI','Audio',12500,'mango',500],
  ['timebox','TimeBox Evo','Divoom','Audio',7000,'uvas',300],
  ['spot','Echo Spot','Amazon','Smart Home',8500,'uvas',400],
  ['echotime','Echo Time','Amazon','Smart Home',17500,'manzana',700],
  ['fire4k','Fire TV Stick 4K','Amazon','Smart Home',4000,'cereza',150],
  ['firehd','Fire TV Stick HD','Amazon','Smart Home',3500,'fresa',100],
  ['sway','FreeSip Sway 30 oz','Owala','Lifestyle',4000,'fresa',100],
  ['slider12','SmoothSip Slider 12 oz','Owala','Lifestyle',3500,'fresa',100],
  ['slider20','SmoothSip Slider 20 oz','Owala','Lifestyle',4000,'cereza',200],
  ['lentes','Oho Smart Glasses','Oho','Wearables',2500,'fresa',100],
  ['magsafe','Anker MagSafe','Anker','Accesorios',3500,'fresa',100],
  ['yeti','Logitech G Yeti GX','Logitech','Audio',12500,'uvas',400],
];
export const PRODUCTS = rows.map(([id,name,brand,category,price,fruit,cash]) => ({id,name,brand,category,price,fruit,cash,cap:Math.min(Math.floor(price/10),cash)}));
export const SKU = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
// La semilla que a veces cae al darle el golpe del día a la máquina. No se vende: no está en el catálogo.
SKU.golpe = {id:'golpe',name:'Golpe a la máquina',brand:'GUME',category:'',price:0,fruit:'fresa',cash:10,cap:0};
export const BUNDLES = [
  { id: 'viaje', name: 'Combo de viaje', items: ['slider20','firehd'] },
  { id: 'estudio', name: 'Estudio de bolsillo', items: ['dji','timebox'] },
  { id: 'apple', name: 'Dúo Apple', items: ['airpods','watch'] }
];
export const MISSIONS = [
  { id:'primera', name:'La primera cosecha', text:'Cosechá tu primera fruta.', key:'harvest', goal:1, xp:60 },
  { id:'riego', name:'Gota a gota', text:'Regá tus parcelas tres veces.', key:'water', goal:3, xp:40 },
  { id:'siembra', name:'Raíces nuevas', text:'Sembrá dos semillas.', key:'plant', goal:2, xp:50 }
];
export const money = cents => '$' + (cents / 100).toFixed(2);
const DAY = 86400000;
export function localDay(time=Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'America/El_Salvador',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(time));
  const n = Object.fromEntries(parts.map(x=>[x.type,x.value]));
  return Math.floor(Date.UTC(+n.year,+n.month-1,+n.day) / DAY);
}
export function initialState(base=localDay()) {
  return {v:1, base, offset:0, xp:0, plots:[
    {id:'dji',growth:7,last:-1}, {id:'watch',growth:4,last:-1}, {id:'airpods',growth:2,last:-1},
    null,null,null
  ], seeds:{sway:1}, cart:{}, lots:[], history:[], stats:{plant:0,water:0,harvest:0}, collection:{}, claimed:[], decor:false};
}
export function dayOf(s,real=localDay()) { return Math.max(0,real-s.base)+s.offset; }
export function available(s,day) { return s.lots.reduce((sum,l)=>sum+(l.expires>day?l.left:0),0); }
export function growing(s) { return s.plots.reduce((v,p)=>v+(p?SKU[p.id].cash:0),0); }
export function seedCount(s) { return Object.values(s.seeds).reduce((a,b)=>a+b,0); }
export function cartItems(s) { return PRODUCTS.filter(p=>s.cart[p.id]>0).map(p=>({p,qty:s.cart[p.id]})); }
export function quote(s,day,useCash=true) {
  const items=cartItems(s);
  const subtotal=items.reduce((a,{p,qty})=>a+p.price*qty,0);
  const reward=items.reduce((a,{p,qty})=>a+p.cash*qty,0);
  // Every SKU in this catalog participates. Other products do not enter the threshold or the cap.
  const ceiling=items.reduce((a,{p,qty})=>a+(subtotal>=7500||p.price>=5000?p.cap*qty:0),0);
  const discount=useCash?Math.min(available(s,day),ceiling):0;
  return {items,subtotal,reward,ceiling,discount,total:subtotal-discount};
}
const nextExpiry = 180;
export function record(s,day,type,title,value=0) { s.history.unshift({day,type,title,value}); }
export function changeCart(s,id,delta) {
  if(!SKU[id]||!Number.isInteger(delta))return false;
  const next=Math.max(0,Math.min(99,(s.cart[id]||0)+delta));
  if(next===(s.cart[id]||0))return false;
  if(next)s.cart[id]=next;else delete s.cart[id];
  return true;
}
export function checkout(s,day,useCash) {
  const q=quote(s,day,useCash);
  if(!q.items.length)return null;
  let remaining=q.discount;
  for(const lot of s.lots.filter(l=>l.left>0&&l.expires>day).sort((a,b)=>a.expires-b.expires)){
    const take=Math.min(lot.left,remaining); lot.left-=take;remaining-=take;
    if(!remaining)break;
  }
  let count=0;
  for(const {p,qty} of q.items){s.seeds[p.id]=(s.seeds[p.id]||0)+qty;count+=qty;}
  if(q.discount)record(s,day,'redeem','Canje en compra de prueba',-q.discount);
  record(s,day,'buy',count===1?'Compra de prueba · '+q.items[0].p.name:'Compra de prueba · '+count+' semillas');
  s.cart={};s.xp+=10*count;
  return {...q,count};
}
export function plant(s,index,id,day) {
  if(!Number.isInteger(index)||index<0||index>=s.plots.length||s.plots[index]||!SKU[id]||!(s.seeds[id]>0))return false;
  s.seeds[id]--;if(!s.seeds[id])delete s.seeds[id];
  s.plots[index]={id,growth:0,last:-1}; s.xp+=10;s.stats.plant++;
  record(s,day,'plant','Siembra · '+FRUIT[SKU[id].fruit].name);
  return true;
}
export function water(s,index,day) {
  const plot=s.plots[index];if(!plot)return false;
  const f=FRUIT[SKU[plot.id].fruit];
  if(plot.last>=day||plot.growth>=f.days)return false;
  plot.growth++;plot.last=day;s.xp+=5;s.stats.water++;return true;
}
export function harvest(s,index,day) {
  const plot=s.plots[index];if(!plot)return null;
  const p=SKU[plot.id],f=FRUIT[p.fruit];if(plot.growth<f.days)return null;
  s.lots.push({fruit:p.fruit,left:p.cash,issued:p.cash,expires:day+nextExpiry});
  record(s,day,'harvest',f.name,p.cash);
  s.collection[p.fruit]=(s.collection[p.fruit]||0)+1;
  s.stats.harvest++;s.xp+=25;s.plots[index]=null;return p;
}
export function claim(s,id,day) {
  const m=MISSIONS.find(x=>x.id===id);
  if(!m||s.claimed.includes(id)||s.stats[m.key]<m.goal)return false;
  s.claimed.push(id);s.xp+=m.xp;record(s,day,'xp',m.name+' · +'+m.xp+' XP');return true;
}
