// Motor Multimoneda & Cripto en Tiempo Real para GUME
// Soporta USD ($), BTC (₿), ETH (Ξ), BNB (BNB), SOL (◎)

export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', icon: '💵', decimals: 2, isCrypto: false },
  BTC: { code: 'BTC', symbol: '₿', name: 'Bitcoin', icon: '₿', decimals: 6, isCrypto: true },
  ETH: { code: 'ETH', symbol: 'Ξ', name: 'Ethereum', icon: 'Ξ', decimals: 5, isCrypto: true },
  BNB: { code: 'BNB', symbol: 'BNB', name: 'Binance Coin', icon: '🔶', decimals: 4, isCrypto: true },
  SOL: { code: 'SOL', symbol: '◎', name: 'Solana', icon: '◎', decimals: 4, isCrypto: true },
};

// Tasas de cambio de respaldo (USD por 1 Crypto)
const FALLBACK_RATES = {
  USD: 1,
  BTC: 64250.00,
  ETH: 3450.00,
  BNB: 575.00,
  SOL: 148.50,
};

let currentCurrency = localStorage.getItem('elotech_currency') || 'USD';
let exchangeRates = { ...FALLBACK_RATES };
let listeners = [];

export function getActiveCurrency() {
  return currentCurrency;
}

export function getCurrencyMeta(currencyCode = currentCurrency) {
  return CURRENCIES[currencyCode] || CURRENCIES.USD;
}

export function getExchangeRates() {
  return exchangeRates;
}

// Intentar actualizar tasas de cambio en vivo desde CoinGecko
export async function fetchLiveRates() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,binancecoin,solana&vs_currencies=usd',
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error('Network response was not ok');
    const data = await res.json();

    if (data.bitcoin?.usd) exchangeRates.BTC = data.bitcoin.usd;
    if (data.ethereum?.usd) exchangeRates.ETH = data.ethereum.usd;
    if (data.binancecoin?.usd) exchangeRates.BNB = data.binancecoin.usd;
    if (data.solana?.usd) exchangeRates.SOL = data.solana.usd;
    
    notifyCurrencyChange();
    console.log('[GUME Currency] Live crypto rates synchronized:', exchangeRates);
  } catch (err) {
    console.warn('[GUME Currency] Using fallback crypto rates:', err.message);
  }
}

export function setActiveCurrency(currencyCode) {
  if (!CURRENCIES[currencyCode]) return;
  currentCurrency = currencyCode;
  localStorage.setItem('elotech_currency', currencyCode);
  notifyCurrencyChange();
}

export function onCurrencyChange(callback) {
  listeners.push(callback);
  return () => {
    listeners = listeners.filter(cb => cb !== callback);
  };
}

function notifyCurrencyChange() {
  listeners.forEach(cb => {
    try {
      cb(currentCurrency, getCurrencyMeta(currentCurrency), exchangeRates);
    } catch (e) {
      console.error(e);
    }
  });
}

// Conversión de USD a la moneda activa
export function convertFromUSD(amountInUSD, targetCurrency = currentCurrency) {
  const rate = exchangeRates[targetCurrency] || 1;
  if (targetCurrency === 'USD') return amountInUSD;
  return amountInUSD / rate;
}

// Formateo visual estético del precio
export function formatPrice(amountInUSD, targetCurrency = currentCurrency) {
  const meta = getCurrencyMeta(targetCurrency);
  const converted = convertFromUSD(amountInUSD, targetCurrency);

  if (targetCurrency === 'USD') {
    return `${meta.symbol}${converted.toFixed(Number.isInteger(converted) ? 0 : 2)}`;
  }

  // Para cripto: mostrar número adecuado de decimales sin ceros al final innecesarios
  const formattedNum = converted < 0.001 
    ? converted.toFixed(6) 
    : converted < 1 
      ? converted.toFixed(meta.decimals) 
      : converted.toFixed(meta.decimals);

  return `${formattedNum} ${meta.symbol}`;
}
