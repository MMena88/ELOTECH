# GUME Land

La página `gume-sv.vercel.app/land` (también en `/world`): la calle con la máquina de GUME y las secciones Granja, Bóveda, Mercado y Explorar.

- `public/world/` tiene todo: las páginas, los estilos y, en `land/`, los dibujos, el clima, las horas del día y el sonido.
- La tienda copia estos archivos al compilar con `tools/gume-land.mjs`, desde un commit fijo. Cambiar esta rama no cambia la tienda hasta que se publica con el commit nuevo.
- Esta rama no se publica sola y no se une con `main`, que es una versión anterior de la tienda.
