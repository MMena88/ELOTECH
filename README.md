# GUME

Tienda de tecnología y lifestyle para El Salvador, construida con Vite. El catálogo reúne audio, smart home, wearables y termos. Los modelos, imágenes, precios en USD y variantes de color están en `src/productsData.js` y `public/products/`.

## Desarrollo

Usá `npm ci` para instalar las dependencias, `npm run dev` para iniciar Vite y `npm run build` para generar `dist/`. El proyecto de Vercel publica la rama `main`.

## Catálogo y pedidos

La tienda permite buscar y filtrar productos, seleccionar colores, armar una bolsa y preparar un pedido con el asistente. El recibo incluye el detalle de cada variante y se puede imprimir o compartir. Los pedidos locales quedan en el navegador. El selector de divisa muestra precios de referencia y la elección del método de pago expresa una preferencia para coordinar con la tienda.

La conexión opcional a Supabase usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` o los datos ingresados en la configuración del pie de página. `supabase-schema.sql` contiene la estructura y los productos de GUME. La tienda conserva los modelos publicados localmente y utiliza los precios y descripciones de los IDs coincidentes cuando la base de datos está disponible.
