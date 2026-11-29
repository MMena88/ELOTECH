import { createClient } from '@supabase/supabase-js';
import { INITIAL_PRODUCTS } from './productsData.js';

let supabase;

export function getSupabaseCredentials() {
  return {
    url: localStorage.getItem('elotech_supabase_url')?.trim() || import.meta.env.VITE_SUPABASE_URL || '',
    key: localStorage.getItem('elotech_supabase_key')?.trim() || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
  };
}

export function initSupabase() {
  const {url, key} = getSupabaseCredentials();
  supabase = null;
  if (url && key) {
    try { supabase = createClient(url, key); }
    catch { /* Use the local catalog if the browser configuration is incomplete. */ }
  }
  return Boolean(supabase);
}
initSupabase();

export function isSupabaseConfigured() { return Boolean(supabase); }
export function saveSupabaseCredentials(url, key) {
  localStorage.setItem('elotech_supabase_url',url.trim());
  localStorage.setItem('elotech_supabase_key',key.trim());
  return initSupabase();
}
export function clearSupabaseCredentials() {
  localStorage.removeItem('elotech_supabase_url');
  localStorage.removeItem('elotech_supabase_key');
  initSupabase();
}
export async function testConnection(url, key) {
  try {
    const client = createClient(url,key);
    const {error} = await client.from('products').select('id',{head:true,count:'exact'});
    return {success: !error, message: error?.message || ''};
  } catch (err) { return {success: false,message: err.message}; }
}

export async function getProducts() {
  if (!supabase) return INITIAL_PRODUCTS;
  try {
    const {data,error} = await supabase.from('products').select('id,name,price,description').in('id',INITIAL_PRODUCTS.map(p => p.id));
    if (!error && data) {
      const prices = new Map(data.map(item => [item.id,item]));
      return INITIAL_PRODUCTS.map(p => {
        const row = prices.get(p.id);
        if (!row || row.price === null || !Number.isFinite(Number(row.price)) || Number(row.price) < 0) return p;
        return {...p, name: row.name || p.name, description: row.description || p.description, price: Number(row.price)};
      });
    }
  } catch { /* The published collection remains available offline. */ }
  return INITIAL_PRODUCTS;
}

export function getLocalOrders() {
  return JSON.parse(localStorage.getItem('gume_orders_v1') || '[]');
}

export async function saveOrder(order) {
  const local = getLocalOrders();
  const remember = savedToCloud => {
    const stored = {...order, savedToCloud};
    localStorage.setItem('gume_orders_v1', JSON.stringify([stored,...local.filter(item => item.id !== order.id)]));
    return {success: true,savedToCloud};
  };
  remember(false);
  if (!supabase) return {success: true,savedToCloud: false};
  try {
    const {error} = await supabase.from('orders').insert({
      order_id: order.id, customer_name: order.customer.name, customer_address: order.customer.address,
      payment_method: order.payment.method, currency: order.payment.currency, total_usd: order.totalUSD,
      total_currency: order.totalCurrency, status: 'PENDIENTE',
      notes: order.items.map(i => i.quantity+' × '+i.name+(i.color ? ' · '+i.color : '')).join('\n')
    });
    if (error) return {success: true,savedToCloud:false};
    const {error: rowError} = await supabase.from('order_items').insert(order.items.map(item => ({
      order_id: order.id, product_id: item.productId, product_name: item.name+(item.color ? ' · '+item.color : ''),
      price_usd: item.price, quantity: item.quantity
    })));
    return remember(!rowError);
  } catch { return {success: true,savedToCloud:false}; }
}
