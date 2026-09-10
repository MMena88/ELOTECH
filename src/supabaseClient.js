// Cliente y Gestor de Supabase para ELOTECH
// Permite conexión directa o modo Demo Resiliente

import { createClient } from '@supabase/supabase-js';
import { INITIAL_PRODUCTS } from './productsData.js';

let supabase = null;

// Obtener credenciales desde .env o desde localStorage
export function getSupabaseCredentials() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const localUrl = localStorage.getItem('elotech_supabase_url');
  const localKey = localStorage.getItem('elotech_supabase_key');

  const url = (localUrl && localUrl.trim() !== '') ? localUrl : envUrl;
  const key = (localKey && localKey.trim() !== '') ? localKey : envKey;

  return { url: url || '', key: key || '' };
}

export function initSupabase() {
  const { url, key } = getSupabaseCredentials();
  if (url && key && url.startsWith('http')) {
    try {
      supabase = createClient(url, key);
      console.log('[ELOTECH Supabase] Cliente inicializado correctamente.');
      return true;
    } catch (e) {
      console.error('[ELOTECH Supabase] Error al inicializar:', e);
      supabase = null;
      return false;
    }
  }
  supabase = null;
  return false;
}

// Inicializar al cargar
initSupabase();

export function isSupabaseConfigured() {
  return supabase !== null;
}

export function saveSupabaseCredentials(url, key) {
  if (url) localStorage.setItem('elotech_supabase_url', url.trim());
  if (key) localStorage.setItem('elotech_supabase_key', key.trim());
  return initSupabase();
}

export function clearSupabaseCredentials() {
  localStorage.removeItem('elotech_supabase_url');
  localStorage.removeItem('elotech_supabase_key');
  supabase = null;
}

export async function testConnection(url, key) {
  try {
    const testClient = createClient(url, key);
    const { error } = await testClient.from('products').select('count', { count: 'exact', head: true });
    if (error && error.code !== 'PGRST116') {
      return { success: false, message: error.message };
    }
    return { success: true, message: '¡Conexión exitosa a Supabase!' };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

// Obtener productos (Supabase o Fallback Local)
export async function getProducts() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('price', { ascending: true });

      if (!error && data && data.length > 0) {
        // Mapear campos de supabase a nuestro formato si fuese necesario
        return data.map(item => ({
          ...item,
          specs: typeof item.specs === 'string' ? JSON.parse(item.specs) : item.specs
        }));
      }
    } catch (err) {
      console.warn('[ELOTECH Supabase] Usando catálogo local por error:', err.message);
    }
  }
  return INITIAL_PRODUCTS;
}

// Guardar orden de compra (Supabase o LocalStorage)
export async function saveOrder(order) {
  const localOrders = JSON.parse(localStorage.getItem('elotech_orders') || '[]');
  localOrders.unshift(order);
  localStorage.setItem('elotech_orders', JSON.stringify(localOrders));

  if (supabase) {
    try {
      // 1. Insertar orden principal
      const { data: orderResult, error: orderError } = await supabase
        .from('orders')
        .insert([
          {
            order_id: order.id,
            customer_name: order.customer.name,
            customer_address: order.customer.address,
            payment_method: order.payment.method,
            currency: order.payment.currency,
            total_usd: order.totalUSD,
            total_currency: order.totalCurrency,
            status: 'COMPLETADO',
            notes: order.customer.notes || ''
          }
        ])
        .select();

      if (orderError) {
        console.error('[ELOTECH Supabase] Error guardando pedido:', orderError);
        return { success: true, savedToCloud: false, localOnly: true, orderId: order.id };
      }

      // 2. Insertar ítems
      if (order.items && order.items.length > 0) {
        const itemsToInsert = order.items.map(item => ({
          order_id: order.id,
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          price_usd: item.price
        }));

        await supabase.from('order_items').insert(itemsToInsert);
      }

      return { success: true, savedToCloud: true, orderId: order.id };
    } catch (e) {
      console.error('[ELOTECH Supabase] Error durante guardado en la nube:', e);
      return { success: true, savedToCloud: false, localOnly: true, orderId: order.id };
    }
  }

  return { success: true, savedToCloud: false, localOnly: true, orderId: order.id };
}

export function getLocalOrders() {
  return JSON.parse(localStorage.getItem('elotech_orders') || '[]');
}
