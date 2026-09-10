// Catálogo de Productos ELOTECH (CyberCorn)
// Datos precargados con estética de alta tecnología y agricultura futurista

export const INITIAL_PRODUCTS = [
  {
    id: 'prod-01',
    name: 'Elote Cuántico 5G',
    category: 'Mazorcas Tech',
    price: 4.50, // USD
    description: 'Mazorca genéticamente optimizada con granos de silicio orgánico, mantequilla molecular y sincronización inalámbrica de sabor.',
    badge: 'MÁS VENDIDO',
    stock: 45,
    rating: 4.9,
    reviewsCount: 184,
    specs: [
      { label: 'Frecuencia', value: '5.8 GHz' },
      { label: 'Sabor Latencia', value: '0.2 ms' },
      { label: 'Mantequilla', value: 'Nanotecnológica' },
      { label: 'Sincronización', value: 'WiFi 6' }
    ],
    svgType: 'corn-quantum',
    glowColor: 'var(--neon-yellow)'
  },
  {
    id: 'prod-02',
    name: 'CyberEsquite Turbo 3.0',
    category: 'Esquites & Vasos',
    price: 5.99,
    description: 'Vaso de esquite desgranado con epazote bio-sintético, queso cotija ionizado y emulsión de mayonesa con microprocesadores.',
    badge: 'HOT DEAL',
    stock: 32,
    rating: 4.8,
    reviewsCount: 142,
    specs: [
      { label: 'Porción', value: '350 ml' },
      { label: 'Queso', value: 'Ionizado +3' },
      { label: 'Chile', value: 'Tajín Cuántico' },
      { label: 'Temperatura', value: 'Auto-regulable' }
    ],
    svgType: 'cup-esquite',
    glowColor: 'var(--neon-green)'
  },
  {
    id: 'prod-03',
    name: 'Mazorca Neural Matrix Pro',
    category: 'Mazorcas Tech',
    price: 8.50,
    description: 'Mazorca con núcleos multi-core programables. Adapta el nivel de picante y cremosidad según tu pulso detectado en el palillo.',
    badge: '5G READY',
    stock: 18,
    rating: 5.0,
    reviewsCount: 96,
    specs: [
      { label: 'Procesador', value: '12-Core CornChip' },
      { label: 'Sensores', value: 'Biomédicos' },
      { label: 'Iluminación', value: 'LED comestible' },
      { label: 'Autonomía', value: '36 horas' }
    ],
    svgType: 'corn-neural',
    glowColor: 'var(--neon-cyan)'
  },
  {
    id: 'prod-04',
    name: 'Salsa Chip-tle 4.0 Algorítmica',
    category: 'Salsas & Algoritmos',
    price: 3.25,
    description: 'Salsa picante desarrollada con IA de ardor progresivo SHA-256. Calibra la intensidad para una euforia de sabor sin saturar tu sistema.',
    badge: 'BIO-AI',
    stock: 60,
    rating: 4.7,
    reviewsCount: 88,
    specs: [
      { label: 'Nivel Scoville', value: '65,000 Flops' },
      { label: 'Encriptación', value: 'SHA-256' },
      { label: 'Base', value: 'Chipotle Ahumado' },
      { label: 'Botella', value: 'Fibra de Basalto' }
    ],
    svgType: 'bottle-sauce',
    glowColor: 'var(--neon-orange)'
  },
  {
    id: 'prod-05',
    name: 'Elote Loco Cyberpunk 2077',
    category: 'Mazorcas Tech',
    price: 6.20,
    description: 'El clásico elote latino elevado a la estratosfera: mostaza bio-fluorescente, salsa negra cuántica, mayonesa neón y lluvia de queso espacial.',
    badge: 'EDICIÓN ESPECIAL',
    stock: 25,
    rating: 4.9,
    reviewsCount: 230,
    specs: [
      { label: 'Salsas', value: '4 Holográficas' },
      { label: 'Palillo', value: 'Titanio Grado Aero' },
      { label: 'Queso', value: 'Cotija Espacial' },
      { label: 'Estilo', value: 'Street Tech' }
    ],
    svgType: 'corn-loco',
    glowColor: 'var(--neon-yellow)'
  },
  {
    id: 'prod-06',
    name: 'Dron Polinizador Corn-X',
    category: 'Drones & AgroTech',
    price: 49.99,
    description: 'Mini dron agrícola con forma de avispa biónica para cuidar tus plantas de maíz urbanas. Sensores LiDAR y visión nocturna antiplagas.',
    badge: 'HARDWARE TECH',
    stock: 12,
    rating: 4.9,
    reviewsCount: 54,
    specs: [
      { label: 'Vuelo', value: 'Autónomo LiDAR' },
      { label: 'Batería', value: '45 min con solar' },
      { label: 'Cámara', value: '4K AgroScan' },
      { label: 'Control', value: 'App / Bluetooth 5.4' }
    ],
    svgType: 'drone-bee',
    glowColor: 'var(--neon-cyan)'
  },
  {
    id: 'prod-07',
    name: 'Harina Nixtamalizada Pro Quantum',
    category: 'Salsas & Algoritmos',
    price: 3.80,
    description: 'Harina de maíz nixtamalizada con molienda criogénica para pupusas y tortillas holográficas ultra elásticas de textura perfecta.',
    badge: 'BIO-TECH',
    stock: 75,
    rating: 4.8,
    reviewsCount: 110,
    specs: [
      { label: 'Granulometría', value: '15 micras' },
      { label: 'Rendimiento', value: '+45% masa' },
      { label: 'Origen', value: 'Maíz Criollo Gen-2' },
      { label: 'Conservación', value: 'Atmósfera Nitrógeno' }
    ],
    svgType: 'flour-pack',
    glowColor: 'var(--neon-green)'
  },
  {
    id: 'prod-08',
    name: 'Vaso Térmico Elotech CryoCore',
    category: 'Drones & AgroTech',
    price: 18.00,
    description: 'Vaso térmico con display OLED de grafeno que muestra la temperatura exacta de tu esquite en tiempo real y porcentaje de batería.',
    badge: 'GADGET PREMIUM',
    stock: 20,
    rating: 5.0,
    reviewsCount: 77,
    specs: [
      { label: 'Display', value: 'OLED Curvo 1.4"' },
      { label: 'Aislamiento', value: 'Vacío Doble Pared' },
      { label: 'Batería', value: 'USB-C 72 Horas' },
      { label: 'Material', value: 'Acero Inox 316L' }
    ],
    svgType: 'thermo-cup',
    glowColor: 'var(--neon-yellow)'
  }
];

// Generador de ilustraciones vectoriales temáticas CyberCorn
export function getProductIllustration(svgType) {
  switch (svgType) {
    case 'corn-quantum':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad-yellow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFF066" />
              <stop offset="100%" stop-color="#FFB300" />
            </linearGradient>
            <linearGradient id="grad-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#00FF88" />
              <stop offset="100%" stop-color="#00A844" />
            </linearGradient>
            <filter id="glow-y" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          <!-- Circuit board traces background -->
          <path d="M20,100 H60 L80,130" stroke="#00FF88" stroke-width="2" fill="none" opacity="0.4" />
          <path d="M180,100 H140 L120,130" stroke="#00FF88" stroke-width="2" fill="none" opacity="0.4" />
          <circle cx="20" cy="100" r="3" fill="#00FF88" />
          <circle cx="180" cy="100" r="3" fill="#00FF88" />
          <!-- Leaves -->
          <path d="M55,160 C40,110 50,60 95,120 C75,150 65,160 55,160 Z" fill="url(#grad-leaf)" />
          <path d="M145,160 C160,110 150,60 105,120 C125,150 135,160 145,160 Z" fill="url(#grad-leaf)" />
          <path d="M58,110 L75,130" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
          <path d="M142,110 L125,130" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
          <!-- Mazorca Kernels (Chips) -->
          <g filter="url(#glow-y)">
            <rect x="92" y="25" width="16" height="16" rx="4" fill="url(#grad-yellow)" />
            <rect x="80" y="45" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="102" y="45" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="70" y="67" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="91" y="67" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="112" y="67" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="70" y="89" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="91" y="89" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="112" y="89" width="18" height="18" rx="4" fill="url(#grad-yellow)" />
            <rect x="75" y="111" width="16" height="16" rx="4" fill="url(#grad-yellow)" />
            <rect x="93" y="111" width="16" height="16" rx="4" fill="url(#grad-yellow)" />
            <rect x="111" y="111" width="16" height="16" rx="4" fill="url(#grad-yellow)" />
            <rect x="85" y="131" width="14" height="14" rx="4" fill="url(#grad-yellow)" />
            <rect x="101" y="131" width="14" height="14" rx="4" fill="url(#grad-yellow)" />
          </g>
          <!-- Center Pulse Dot -->
          <circle cx="100" cy="76" r="4" fill="#FFFFFF" />
        </svg>
      `;
    case 'cup-esquite':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="cup-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#1E2923" />
              <stop offset="100%" stop-color="#0A110D" />
            </linearGradient>
            <linearGradient id="grad-cheese" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFFFFF" />
              <stop offset="100%" stop-color="#E0FFE8" />
            </linearGradient>
          </defs>
          <!-- Hologram rings -->
          <ellipse cx="100" cy="170" rx="45" ry="12" fill="none" stroke="#00FF88" stroke-width="2" opacity="0.4" />
          <ellipse cx="100" cy="170" rx="55" ry="15" fill="none" stroke="#00FF88" stroke-width="1" stroke-dasharray="4 4" opacity="0.3" />
          <!-- Cup -->
          <path d="M60,70 L72,160 Q100,168 128,160 L140,70 Z" fill="url(#cup-body)" stroke="#00FF88" stroke-width="2"/>
          <!-- Neon Cup Line -->
          <path d="M67,110 Q100,118 133,110" stroke="#00F0FF" stroke-width="2" fill="none" opacity="0.8"/>
          <!-- Grains topping -->
          <ellipse cx="100" cy="70" rx="40" ry="16" fill="#FFB300" />
          <ellipse cx="100" cy="65" rx="35" ry="12" fill="url(#grad-cheese)" />
          <!-- Chilean cyber specks -->
          <circle cx="85" cy="63" r="2.5" fill="#FF3366" />
          <circle cx="98" cy="60" r="2.5" fill="#FF3366" />
          <circle cx="112" cy="64" r="2" fill="#FF3366" />
          <circle cx="104" cy="68" r="2" fill="#FF3366" />
          <!-- Cyber spoon -->
          <path d="M125,35 L118,75" stroke="#00F0FF" stroke-width="4" stroke-linecap="round"/>
          <circle cx="126" cy="34" r="6" fill="#00F0FF" />
        </svg>
      `;
    case 'corn-neural':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="neural-glow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#00F0FF" />
              <stop offset="100%" stop-color="#0077FF" />
            </linearGradient>
          </defs>
          <!-- Neural nodes -->
          <line x1="50" y1="40" x2="100" y2="70" stroke="#00F0FF" stroke-width="1.5" opacity="0.6"/>
          <line x1="150" y1="40" x2="100" y2="70" stroke="#00F0FF" stroke-width="1.5" opacity="0.6"/>
          <line x1="50" y1="120" x2="100" y2="100" stroke="#00FF88" stroke-width="1.5" opacity="0.6"/>
          <line x1="150" y1="120" x2="100" y2="100" stroke="#00FF88" stroke-width="1.5" opacity="0.6"/>
          <circle cx="50" cy="40" r="4" fill="#00F0FF" />
          <circle cx="150" cy="40" r="4" fill="#00F0FF" />
          <circle cx="50" cy="120" r="4" fill="#00FF88" />
          <circle cx="150" cy="120" r="4" fill="#00FF88" />
          <!-- Central Corn Matrix -->
          <path d="M85,30 Q100,20 115,30 L125,120 Q100,140 75,120 Z" fill="#0E1E28" stroke="#00F0FF" stroke-width="2"/>
          <!-- Grid of matrix chips -->
          <rect x="88" y="45" width="10" height="10" rx="2" fill="#00F0FF"/>
          <rect x="102" y="45" width="10" height="10" rx="2" fill="#FFC800"/>
          <rect x="88" y="65" width="10" height="10" rx="2" fill="#FFC800"/>
          <rect x="102" y="65" width="10" height="10" rx="2" fill="#00FF88"/>
          <rect x="88" y="85" width="10" height="10" rx="2" fill="#00FF88"/>
          <rect x="102" y="85" width="10" height="10" rx="2" fill="#00F0FF"/>
          <rect x="95" y="105" width="10" height="10" rx="2" fill="#FFC800"/>
          <!-- Stick -->
          <path d="M100,135 L100,175" stroke="#778899" stroke-width="6" stroke-linecap="round"/>
        </svg>
      `;
    case 'bottle-sauce':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sauce-fire" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FF3344" />
              <stop offset="100%" stop-color="#CC1100" />
            </linearGradient>
          </defs>
          <!-- Bottle Body -->
          <path d="M80,85 Q100,75 120,85 L125,160 Q100,170 75,160 Z" fill="url(#sauce-fire)" stroke="#FFB300" stroke-width="2"/>
          <!-- Neck & Cap -->
          <rect x="92" y="45" width="16" height="40" fill="#222" stroke="#00FF88" stroke-width="1.5"/>
          <rect x="90" y="35" width="20" height="12" rx="2" fill="#00FF88"/>
          <!-- Chip label -->
          <rect x="84" y="100" width="32" height="36" rx="4" fill="#0A0E0D" stroke="#00F0FF" stroke-width="1.5"/>
          <text x="100" y="116" fill="#00F0FF" font-size="8" font-family="monospace" text-anchor="middle">SHA-256</text>
          <text x="100" y="128" fill="#FFB300" font-size="9" font-weight="bold" font-family="sans-serif" text-anchor="middle">CHIP-TLE</text>
        </svg>
      `;
    case 'corn-loco':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="neon-sauces" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFD700" />
              <stop offset="100%" stop-color="#FF9100" />
            </linearGradient>
          </defs>
          <!-- Base Cob -->
          <ellipse cx="100" cy="95" rx="32" ry="55" fill="url(#neon-sauces)" />
          <!-- Neon squiggly sauces (Classic Elote Loco) -->
          <path d="M75,65 Q100,75 125,65" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.9"/>
          <path d="M72,85 Q100,100 128,85" stroke="#220033" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.95"/>
          <path d="M70,105 Q100,120 130,105" stroke="#FF0055" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.9"/>
          <path d="M76,125 Q100,135 124,125" stroke="#FFEA00" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.9"/>
          <!-- Cyber Cheese Flakes -->
          <circle cx="85" cy="75" r="3" fill="#FFFFFF" />
          <circle cx="115" cy="95" r="3" fill="#FFFFFF" />
          <circle cx="95" cy="115" r="3" fill="#FFFFFF" />
          <!-- Stick -->
          <rect x="96" y="145" width="8" height="40" rx="3" fill="#8899A6" stroke="#00FF88" stroke-width="1"/>
        </svg>
      `;
    case 'drone-bee':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <!-- Drone Rotors -->
          <ellipse cx="55" cy="70" rx="28" ry="8" fill="none" stroke="#00F0FF" stroke-width="2" stroke-dasharray="3 3"/>
          <ellipse cx="145" cy="70" rx="28" ry="8" fill="none" stroke="#00F0FF" stroke-width="2" stroke-dasharray="3 3"/>
          <ellipse cx="70" cy="135" rx="24" ry="7" fill="none" stroke="#00F0FF" stroke-width="2" stroke-dasharray="3 3"/>
          <ellipse cx="130" cy="135" rx="24" ry="7" fill="none" stroke="#00F0FF" stroke-width="2" stroke-dasharray="3 3"/>
          <!-- Chassis body -->
          <path d="M85,80 L115,80 L125,120 L75,120 Z" fill="#1A2A22" stroke="#00FF88" stroke-width="2"/>
          <circle cx="100" cy="100" r="12" fill="#00FF88" opacity="0.8"/>
          <circle cx="100" cy="100" r="6" fill="#FFFFFF" />
          <!-- Antennas -->
          <line x1="90" y1="80" x2="80" y2="60" stroke="#FFC800" stroke-width="2"/>
          <line x1="110" y1="80" x2="120" y2="60" stroke="#FFC800" stroke-width="2"/>
          <circle cx="80" cy="60" r="3" fill="#FFC800"/>
          <circle cx="120" cy="60" r="3" fill="#FFC800"/>
        </svg>
      `;
    case 'flour-pack':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <path d="M70,60 L130,60 L140,160 L60,160 Z" fill="#15221B" stroke="#00FF88" stroke-width="2"/>
          <path d="M60,60 L100,45 L140,60 Z" fill="#203328" stroke="#00FF88" stroke-width="1.5"/>
          <rect x="75" y="85" width="50" height="55" rx="4" fill="#0A0E0D" stroke="#FFC800" stroke-width="1.5"/>
          <circle cx="100" cy="105" r="10" fill="#FFC800" />
          <text x="100" y="130" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">QUANTUM MASA</text>
        </svg>
      `;
    case 'thermo-cup':
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <path d="M72,50 L128,50 L122,165 L78,165 Z" fill="#1C2420" stroke="#00F0FF" stroke-width="2"/>
          <!-- Lid -->
          <rect x="68" y="42" width="64" height="10" rx="3" fill="#0A0E0D" stroke="#00FF88" stroke-width="2"/>
          <!-- OLED screen -->
          <rect x="82" y="85" width="36" height="24" rx="3" fill="#000" stroke="#00FF88" stroke-width="1.5"/>
          <text x="100" y="98" fill="#00FF88" font-size="9" font-family="monospace" font-weight="bold" text-anchor="middle">68°C</text>
          <text x="100" y="106" fill="#00F0FF" font-size="6" font-family="monospace" text-anchor="middle">OPT-TEMP</text>
        </svg>
      `;
    default:
      return `
        <svg viewBox="0 0 200 200" class="prod-svg" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="100" r="50" fill="#FFC800"/>
        </svg>
      `;
  }
}
