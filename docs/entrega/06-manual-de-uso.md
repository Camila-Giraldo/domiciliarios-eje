# 6. Manual breve de uso

Todo se usa desde Telegram, en el chat con el bot **@domi_eje_bot**. Las pantallas más visuales (catálogo con fotos,
mapa, historial y reportes) abren la **Mini App** dentro del mismo Telegram, con un botón del chat. Los pantallazos son
del sistema publicado, con datos de prueba del negocio «Tienda Tres Esquinas». Los mapas con un pedido en camino por
Manizales (Caldas) están marcados como **simulación**: son la Mini App real con el mapa real de Mapbox, pero con datos
de ejemplo en lugar de un domiciliario en la calle (`apps/miniapp/captura/simulacion.spec.ts`).

En cualquier momento:

- `/menu` muestra las opciones de tu papel en el negocio.
- `/cancelar` deja lo que estabas haciendo.
- `/privacidad` muestra tus datos, tus autorizaciones y permite hacer consultas y reclamos.

![Menú del administrador](img/bot-01-menu.jpg)

## 6.1. Primer ingreso (todos)

1. Abre el **enlace o el QR** que te dio el negocio. Hay dos: uno para clientes y otro para personal.
2. El bot muestra la autorización de datos. Puedes leer el texto completo. Acepta y confirma que eres mayor de 18 años.
3. Toca **Compartir mi teléfono**: Telegram envía tu número verificado. El bot no acepta un número escrito a mano.

## 6.2. Cliente

**Hacer un pedido**

1. Escribe `/pedir` o toca **Hacer un pedido**.
2. Toca **Ver catálogo con fotos**. Elige productos con **+** y **−** y toca **Continuar**.
3. Elige el barrio (de él sale la tarifa), escribe la dirección y las referencias y elige la forma de pago.
4. Vuelve al chat y envía el **pin de ubicación** del punto de entrega. El bot muestra el total y pide confirmar.
5. Recibirás un aviso cuando el negocio confirme o rechace el pedido, y en cada cambio de estado.

| Catálogo del cliente | Carrito | Datos de entrega |
|---|---|---|
| ![Catálogo](img/miniapp-01-catalogo-cliente.png) | ![Carrito](img/miniapp-02-carrito-cliente.png) | ![Entrega](img/miniapp-03-entrega-cliente.png) |

Fuera del horario el negocio no recibe pedidos; el bot y la Mini App lo avisan con el horario del día:

![Negocio cerrado](img/bot-06-pedir-cerrado.jpg)

**Seguir la entrega.** Cuando el pedido sale, el aviso «en camino» trae **Ver en el mapa**: el mapa muestra al
domiciliario y tu punto de entrega, con la hora de la última posición. Puedes mover el mapa y hacer zoom; **Centrar**
vuelve a encuadrarlo. En el chat también ves la ubicación en vivo del domiciliario.

![Pedido en camino (simulación en Manizales)](img/miniapp-12-en-camino-cliente.png)

**Consultar el estado.** `/ver_estado` (si el negocio lo activó) o `/mis_pedidos`.

![Ver estado](img/bot-07-ver-estado.jpg)

**Confirmar que lo recibiste.** Al entregar, el bot pregunta «¿Lo recibiste?» con lo que se cobró. Toca **Sí, lo
recibí** o **No lo recibí**; si no lo recibiste, el negocio recibe el aviso para resolverlo contigo. Tienes 24 horas.
El pantallazo es un pedido real de prueba: recogido, en camino con la ubicación en vivo, entregado y confirmado.

![En camino y confirmación de recibido](img/bot-09-en-camino-y-recibido.jpg)

**Cancelar.** Desde el pedido, **Cancelar pedido**, mientras no lo haya recogido el domiciliario.

## 6.3. Administrador del negocio

**Registrar el negocio.** `/registrar_negocio`: nombre, ciudad, dirección, teléfono y correo de atención de datos. El
dueño de la plataforma lo aprueba y el bot te avisa con los accesos.

**Configurar** (comandos del menú):

| Qué | Comando de ejemplo |
|---|---|
| Horario | `/horario lun a vie 08:00-20:00`, `/horario sab cerrado`, `/festivos`, `/horario_festivo 2026-12-08 10:00-14:00` |
| Barrios y tarifas | `/zona_nueva Centro, 5000` y `/zonas` para cambiar tarifa o desactivar |
| Formas de pago | `/pago efectivo Efectivo`, `/pago transferencia Nequi` |
| Valor mínimo y tope | `/minimo 10000`, `/tope 3` (1 a 7 pedidos simultáneos por domiciliario) |
| Datos y accesos | `/datos`, `/accesos` (enlaces, QR y códigos para clientes y personal) |
| Consulta de estado | `/consulta_estado activar` o `desactivar` |

**Catálogo e inventario.** `/catalogo` en el chat o la Mini App para crear categorías y productos, cambiar precio,
foto, cantidad, marcar agotado o desactivar. Cada producto muestra unidades disponibles y apartadas: se apartan cuando
el cliente envía el pedido y se descuentan al entregar.

| Catálogo en el chat | Gestión en la Mini App | Producto |
|---|---|---|
| ![Catálogo en el chat](img/bot-02-catalogo.jpg) | ![Gestión](img/miniapp-04-gestion-catalogo.png) | ![Producto](img/miniapp-05-gestion-producto.png) |

**Pedidos y despacho.**

1. Llega el aviso de pedido nuevo: **Confirmar** (pasa a «en preparación») o **Rechazar** con motivo.
2. Cuando esté listo, **Listo** (listo para recoger).
3. `/despacho` muestra los pedidos sin domiciliario y la carga de cada uno: **Asignar** y elige el domiciliario. Él
   tiene 3 minutos para aceptar; si no, el pedido vuelve y te avisamos.

| `/pedidos` | `/despacho` |
|---|---|
| ![Pedidos](img/bot-03-pedidos.jpg) | ![Despacho](img/bot-04-despacho.jpg) |

**Personal.** `/solicitudes` para aprobar o rechazar a quien pidió unirse. `/personal` para **Suspender**, **Eliminar**
o **Reactivar** con motivo; sus pedidos que aún no van en camino se liberan.

![Personal](img/bot-05-personal.jpg)

**Registrar un pedido que llegó por otro canal.** `/registrar_pedido` abre la Mini App: en el local o a domicilio,
productos o valor libre, forma de pago, barrio, dirección, teléfono, punto en el mapa y la casilla de autorización del
cliente. Entra directo «en preparación».

| Historial, reportes y registrar en el chat | Registrar pedido en la Mini App |
|---|---|
| ![Comandos](img/bot-08-historial-reportes-registrar.jpg) | ![Registrar pedido](img/miniapp-06-registrar-pedido.png) |

**Historial, trazabilidad y reportes.** `/historial`: filtra por fecha, estado, origen, zona y domiciliario; toca un
pedido para ver cada cambio con hora y responsable, la confirmación del cliente y el **recorrido** en el mapa (se
guarda 30 días). `/reportes` (solo administrador): pedidos por estado, domicilios por zona y ventas del catálogo.

| Historial | Trazabilidad | Recorrido | Reportes |
|---|---|---|---|
| ![Historial](img/miniapp-07-historial.png) | ![Trazabilidad](img/miniapp-08-trazabilidad.png) | ![Recorrido](img/miniapp-09-recorrido.png) | ![Reportes](img/miniapp-10-reportes.png) |

**Domiciliarios en ruta.** En `/despacho`, **Mapa de domiciliarios** muestra a todos los que van en camino.

| Sin domiciliarios en ruta (sistema publicado) | Dos en ruta (simulación en Manizales) |
|---|---|
| ![Monitoreo](img/miniapp-11-monitoreo.png) | ![Monitoreo simulado](img/miniapp-14-monitoreo-simulado.png) |

## 6.4. Empleado o vendedor

Igual que el administrador en pedidos, despacho, registro de pedidos, catálogo e historial. No ve reportes ni cambia la
configuración ni el personal.

## 6.5. Domiciliario

1. Pide unirte con el enlace de personal; acepta además la autorización de tu ubicación.
2. `/disponible` o `/no_disponible`. Solo los disponibles reciben asignaciones.
3. Al llegar una asignación: **Aceptar** o **Rechazar** (3 minutos).
4. Al recoger el pedido: **Recogido**.
5. Para salir: en el chat del bot, clip (Adjuntar) → **Ubicación** → **Compartir mi ubicación en tiempo real**. El pedido pasa a «en
   camino» y recibes la dirección, referencias y teléfono del cliente. Solo puedes llevar un pedido en camino a la vez.
6. Al entregar: **Entregado** y confirma el cobro; o **Novedad** (cliente ausente, dirección no encontrada, cliente
   rechaza el pedido u otro motivo).
7. `/servicios` muestra tus pedidos a cargo.

Al salir «en camino», el bot te da el botón **Ver ruta en el mapa**: abre la Mini App con la ruta trazada hasta el punto de entrega, la distancia y el
tiempo aproximado, y el aviso de respetar las normas de tránsito.

![Ruta del domiciliario (simulación en Manizales)](img/miniapp-13-ruta-domiciliario.png)

Si dejas de compartir la ubicación más de 2 minutos, el negocio recibe un aviso y el bot te pide reactivarla.

## 6.6. Dueño de la plataforma

- `/negocios_pendientes`: aprobar o rechazar (con motivo) los negocios que se registran.
- `/suscripciones`: marcar cada negocio al día o vencido. Antes de marcarlo vencido, el bot dice cuántos pedidos se
  cancelarán y pide confirmar.
- `/festivo 2026-12-08 Inmaculada Concepción`: agrega un festivo a la lista de Colombia.
