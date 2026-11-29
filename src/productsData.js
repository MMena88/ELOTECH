export const CATEGORIES = ['Audio', 'Smart Home', 'Wearables', 'Lifestyle'];

export const INITIAL_PRODUCTS = [
  {
    id: 'gume-airpods-pro-3', name: 'AirPods Pro 3', brand: 'Apple', category: 'Audio', price: 240,
    image: 'airpods-pro-3', description: 'Escuchá tu música con cancelación activa de ruido o activá el modo Transparencia para oír lo que te rodea.',
    specs: ['Cancelación activa de ruido', 'Modo Transparencia', 'Audio espacial', 'Resistencia al sudor']
  },
  {
    id: 'gume-watch-se-3', name: 'Apple Watch SE 3', brand: 'Apple', category: 'Wearables', price: 250,
    image: 'watch-se-3', description: 'Consultá tus notificaciones desde la muñeca y seguí tus entrenamientos en la pantalla Retina.',
    specs: ['Pantalla Retina', 'Monitoreo de actividad', 'Notificaciones', 'Resistencia al agua']
  },
  {
    id: 'gume-timebox-evo', name: 'TimeBox Evo', brand: 'Divoom', category: 'Audio', price: 70,
    image: 'timebox-evo', description: 'Un parlante Bluetooth con una pantalla de píxeles para dibujar, reproducir animaciones y personalizar tu escritorio.',
    specs: ['Pantalla LED de 16 × 16', 'Bluetooth', 'Animaciones y juegos', 'Reloj y alarmas']
  },
  {
    id: 'gume-dji-mic-mini', name: 'DJI Mic Mini', brand: 'DJI', category: 'Audio', price: 125,
    image: 'dji-mic-mini', description: 'Un micrófono inalámbrico compacto para grabar voz con cámaras y celulares compatibles.',
    specs: ['Micrófono inalámbrico', 'Diseño ultraligero', 'Estuche de carga']
  },
  {
    id: 'gume-echo-spot', name: 'Echo Spot', brand: 'Amazon', category: 'Smart Home', price: 85,
    image: 'echo-spot', description: 'Tené la hora, la música y los dispositivos de tu hogar a mano con Alexa.',
    specs: ['Asistente Alexa', 'Música', 'Alarmas y recordatorios', 'Control del hogar'],
    colors: [['Negro','#282a33'],['Azul océano','#3e95bc'],['Blanco','#e7e7e3']]
  },
  {
    id: 'gume-fire-tv-hd', name: 'Fire TV Stick HD', brand: 'Amazon', category: 'Smart Home', price: 35,
    image: 'fire-tv-hd', description: 'Convertí tu televisor con HDMI en un Smart TV con aplicaciones de streaming y control de voz.',
    specs: ['Resolución HD', 'Control por voz con Alexa', 'Conexión Wi-Fi']
  },
  {
    id: 'gume-fire-tv-4k', name: 'Fire TV Stick 4K', brand: 'Amazon', category: 'Smart Home', price: 40,
    image: 'fire-tv', description: 'Disfrutá tus servicios de streaming en un televisor 4K compatible y encontrá qué ver con Alexa.',
    specs: ['Resolución 4K Ultra HD', 'Control por voz con Alexa', 'Conexión Wi-Fi']
  },
  {
    id: 'gume-echo-time', name: 'Echo Time', brand: 'Amazon', category: 'Smart Home', price: 175,
    image: 'echo-time', description: 'Consultá la hora, personalizá la carátula y controlá los dispositivos compatibles con Alexa.',
    specs: ['Alexa integrada', 'Alarmas', 'Carátulas personalizables', 'Sonido ambiental']
  },
  {
    id: 'gume-owala-freesip', name: 'FreeSip 30 oz', brand: 'Owala', category: 'Lifestyle', price: 40,
    image: 'owala-freesip', description: 'Botella reutilizable de 887 ml con una boquilla dos en uno para tomar con pajilla o directamente del pico.',
    specs: ['30 oz · 887 ml', 'Boquilla dos en uno', 'Tapa a prueba de fugas', 'Libre de BPA'],
    colors: [['Denim','#207585'],['Angel Foam','#f8decc'],['Beach House','#b4bdd1'],['White','#f2f1e9'],['Dreamy Field','#d9a3c7']]
  },
  {
    id: 'gume-owala-slider-12', name: 'SmoothSip Slider 12 oz', brand: 'Owala', category: 'Lifestyle', price: 35,
    image: 'owala-slider-12', description: 'Vaso térmico de 355 ml con tapa deslizante y aislamiento de doble pared para bebidas frías o calientes.',
    specs: ['12 oz · 355 ml', 'Acero inoxidable', 'Doble pared', 'Tapa deslizante'],
    colors: [['Denim','#176276'],['Pink','#e8a3b8'],['Magenta','#d40976'],['Grey/Brown','#935a3e'],['Peach','#ffba85']]
  },
  {
    id: 'gume-owala-slider-20', name: 'SmoothSip Slider 20 oz', brand: 'Owala', category: 'Lifestyle', price: 40,
    image: 'owala-slider-20', description: 'La versión de 591 ml combina una tapa deslizante con acero inoxidable de doble pared.',
    specs: ['20 oz · 591 ml', 'Acero inoxidable', 'Doble pared', 'Tapa deslizante'],
    colors: [['Rosado','#dc899e'],['Verde','#6e8b7f'],['Blanco','#eeebe7'],['Negro','#282831']]
  }
];

export const productImage = product => '/products/' + product.image + '.webp';

export function normalize(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function findProducts(products, query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return products.filter(product => {
    const searchable = normalize([product.name, product.brand, product.category, ...product.specs, ...(product.colors || []).map(([name]) => name)].join(' '));
    return words.every(word => searchable.includes(word));
  });
}
