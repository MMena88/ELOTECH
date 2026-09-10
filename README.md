# 🌽 ELOTECH - Quantum Agro-Tech E-Commerce

Tienda en línea interactiva inspirada en la convergencia de la agricultura del maíz y la biocibernética 5G.

Desarrollada con **Vite + Vanilla JS + Vanilla CSS**, integración con **Supabase (PostgreSQL)**, optimizada para despliegue en **Vercel**, con soporte multimoneda en tiempo real (**USD, BTC, ETH, BNB, SOL**) y un **Chatbot conversacional de checkout ("EloteroBot 3000")**.

---

## 🚀 Características Principales

1. **Catálogo Biotecnológico 5G**:
   - Mazorcas cuánticas, esquites ionizados, salsas con encriptación SHA-256 y drones polinizadores Corn-X.
   - Filtros instantáneos por categoría y búsqueda en tiempo real.
   - Vista rápida modal con especificaciones de laboratorio y selección de cantidades.

2. **Multimoneda y Cripto en Tiempo Real**:
   - Selector en la barra de navegación para alternar entre **USD ($)**, **Bitcoin (BTC ₿)**, **Ethereum (ETH Ξ)**, **Binance Coin (BNB)** y **Solana (SOL ◎)**.
   - Conversión automática en tiempo real de precios de productos, carrito de compras y cotización final del chatbot.
   - Ticker de cotizaciones en vivo en la barra superior.

3. **Carrito de Compras Reactivo (Slide-Over Drawer)**:
   - Panel lateral fluido con control de cantidades (+ / - / eliminar).
   - Cupones de descuento interactivos (`ELOTECH10` para 10% OFF, `MAZORCA5G` para 15% OFF, `CYBERELOTE` para 20% OFF).
   - Persistencia automática en el navegador (`localStorage`).

4. **Checkout Conversacional con IA ("EloteroBot 3000")**:
   - Guía al cliente paso a paso: confirmación de ítems, recolección de nombre/alias, dirección o coordenadas de entrega, upgrades culinarios (queso ionizado, mantequilla cuántica), y selección de método de pago.
   - En pagos con criptomonedas, genera la dirección receptora simulada y código QR de transferencia.
   - Animación de terminal sincronizándose con la base de datos Supabase y celebración con confeti.

5. **Ticket / Recibo Digital Holográfico**:
   - Generación de comprobante cuántico con número de orden, desglose de ítems, código QR de rastreo de dron y botón para compartir por WhatsApp o imprimir en PDF.

6. **Efectos de Audio Futuristas**:
   - Sintetizador con la API nativa de **Web Audio** (sonidos al agregar al carrito, clics y fanfarria de compra exitosa, con botón para silenciar en la barra superior).

---

## 🛠️ Instalación y Ejecución Local

1. Clona o navega a la carpeta del proyecto:
   ```bash
   cd elotech-store
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   Abre tu navegador en `http://localhost:5173`.

4. Para compilar la versión de producción:
   ```bash
   npm run build
   ```

---

## ⚡ Conexión con Supabase

La tienda cuenta con un **Modo Híbrido Resiliente**: si aún no has conectado Supabase, funciona al 100% en Modo Demo Local guardando pedidos en tu navegador.

Para conectar tu base de datos de Supabase en producción:

1. Ve a [supabase.com](https://supabase.com) y crea un nuevo proyecto.
2. En el menú lateral izquierdo, abre el **SQL Editor**.
3. Abre el archivo `supabase-schema.sql` que viene en la raíz de este proyecto, copia todo su contenido y ejecútalo ("Run") en Supabase. Esto creará automáticamente las tablas:
   - `products` (con todos los 8 productos y especificaciones)
   - `orders` (para registrar los pedidos del chatbot)
   - `order_items` (para el desglose de productos por orden)
   - Políticas de seguridad Row Level Security (RLS).
4. Copia tu **Project URL** y tu **anon public key** de Supabase (las encuentras en *Project Settings > API*).
5. Puedes conectarlas de dos formas:
   - **Forma 1 (Interfaz)**: En la tienda, pulsa el botón **"⚡ Supabase"** en la barra superior y pega tus credenciales.
   - **Forma 2 (.env)**: Crea un archivo `.env` en la raíz del proyecto:
     ```env
     VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
     VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
     ```

---

## ☁️ Despliegue en Vercel

El proyecto incluye el archivo `vercel.json` preconfigurado.

### Pasos para desplegar:
1. Sube tu código a un repositorio en **GitHub** o **GitLab**.
2. Entra a [vercel.com](https://vercel.com) e inicia sesión.
3. Haz clic en **"Add New Project"** e importa tu repositorio `elotech-store`.
4. En **Environment Variables**, añade:
   - `VITE_SUPABASE_URL`: tu URL de Supabase.
   - `VITE_SUPABASE_ANON_KEY`: tu Anon Key de Supabase.
5. Haz clic en **Deploy**. ¡Tu tienda estará en vivo a nivel mundial en menos de 1 minuto!
