# GUME Inventario

Las pantallas de la app de inventario (`gume-inventario.vercel.app`): la calle con la máquina, donde cada producto muestra hacia atrás las unidades que quedan.

- `public/` tiene las páginas, los estilos, los dibujos, el clima, las horas del día y el sonido. Aquí no hay datos del inventario ni contraseñas: esos viven en el almacén privado de la app.
- La app copia estos archivos al compilar con `tools/maquina.mjs`, desde un commit fijo. Cambiar esta rama no cambia la app hasta que se publica con el commit nuevo.
- Esta rama no se publica sola y no se une con `main`, que es una versión anterior de la tienda.
