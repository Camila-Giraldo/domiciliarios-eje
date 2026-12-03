# 8. Guion de la demostración

Demostración en vivo de los flujos principales sobre el sistema publicado. Duración prevista: 6 a 7 minutos dentro de
la sustentación de 15 minutos.

## 8.1. Preparación (antes de la sustentación)

- Tres cuentas de Telegram en dos celulares y un computador:
  1. **Administrador** del negocio de prueba (también puede ser el dueño de la plataforma).
  2. **Cliente** registrado en el negocio.
  3. **Domiciliario** vinculado y marcado `/disponible`, con la ubicación del celular activada.
- Pantalla del computador con Telegram Desktop o Telegram Web y la Mini App.
- Negocio abierto en el horario de la demostración (`/horario todos 07:00-22:00` si hace falta) y productos con
  unidades disponibles.
- Plan B si falla la red: los pantallazos de `docs/entrega/img/` (incluye la simulación del pedido en camino por
  Manizales) y las pruebas automatizadas (`npx jest`).

## 8.2. Recorrido

| # | Quién | Acción | Qué mostrar | Requisito |
|---|---|---|---|---|
| 1 | Cliente | Abre el enlace del negocio y escribe `/pedir` → **Ver catálogo con fotos** | Catálogo por categorías con precio; carrito | SPEC-003, SPEC-004 |
| 2 | Cliente | Elige barrio, dirección, forma de pago y envía el pin | Tarifa por zona y total; validación de horario y mínimo | SPEC-004 RF-018 |
| 3 | Administrador | Recibe el aviso y toca **Confirmar** | El cliente recibe «en preparación»; las unidades quedan apartadas en `/catalogo` | SPEC-004, SPEC-003 inventario |
| 4 | Administrador | **Listo** y luego `/despacho` → **Asignar** | Carga de cada domiciliario contra el tope | SPEC-005 |
| 5 | Domiciliario | **Aceptar** y **Recogido** | El cliente ve cada cambio de estado | SPEC-005 |
| 6 | Domiciliario | Comparte su ubicación en tiempo real | Pasa a «en camino»; llegan los datos del cliente; pin en vivo en los chats | SPEC-006 |
| 7 | Cliente | **Ver en el mapa** | Mapa con domiciliario, punto de entrega y ruta; zoom y **Centrar** | SPEC-006 RF-057, RF-061 |
| 8 | Administrador | **Mapa de domiciliarios** | Monitoreo de todos los que van en ruta | SPEC-006 |
| 9 | Domiciliario | **Entregado** y confirma el cobro | Se descuentan las unidades | SPEC-006 |
| 10 | Cliente | **Sí, lo recibí** | Confirmación con fecha y hora | SPEC-006 RF-064 a RF-067 |
| 11 | Administrador | `/historial` → pedido → **Ver recorrido** | Trazabilidad con responsables, confirmación del cliente y recorrido | SPEC-007 |
| 12 | Administrador | `/reportes` | Pedidos por estado, domicilios por zona y ventas del catálogo | SPEC-007 |

## 8.3. Flujos alternos para mostrar si hay tiempo

- **Fuera de horario:** `/pedir` responde que el negocio está cerrado con el horario del día.
- **Barrio sin cobertura** o **pedido duplicado** en menos de 5 minutos: el bot rechaza o pide confirmar.
- **Pedido del negocio:** `/registrar_pedido` en la Mini App, con punto en el mapa y autorización del cliente.
- **Personal:** `/personal` → **Suspender** con motivo; sus pedidos no despachados se liberan.
- **Privacidad:** `/privacidad` → **Ver mis datos** y copia exacta de la autorización aceptada.

## 8.4. Qué decir en cada bloque

1. **Problema y producto** (1 min): pedidos dispersos; cada negocio administra los suyos desde Telegram.
2. **Método SDD y agentes** (3 min): de HU a SPEC, ARQ, MVP, QA y construcción, con puertas humanas y evidencias.
3. **Arquitectura** (2 min): monolito modular NestJS en Vercel, Mini App React, Supabase, Mapbox; concurrencia con
   UPDATE condicional.
4. **Demostración** (6 a 7 min): recorrido de 8.2.
5. **Pruebas y trazabilidad** (1 min): 244 casos, 306 + 23 pruebas automatizadas, todas en verde.
6. **Cierre** (1 min): lecciones y trabajo futuro.
