# 3. Modelo de datos y componentes

Fuente: `apps/api/prisma/schema.prisma` (26 modelos y 16 enumeraciones) y el código de `apps/api/src` y
`apps/miniapp/src`.

## 3.1. Modelo de datos (entidad-relación)

Todas las tablas que pertenecen a un negocio llevan `negocioId` (ADR-002). Las personas se identifican por su cuenta de
Telegram (`telegramId`); el teléfono lo verifica Telegram con el botón nativo de contacto (DEC-E20).

```mermaid
erDiagram
  direction LR
  Usuario ||--o{ AutorizacionDatos : acepta
  Usuario ||--o{ SolicitudRegistroNegocio : solicita
  Usuario ||--o{ VinculacionPersonal : "trabaja en"
  Usuario ||--o{ SolicitudVinculacion : pide
  Usuario ||--o{ ClienteNegocio : "es cliente de"
  Negocio ||--o{ AccesoNegocio : "tiene (cliente y personal)"
  Negocio ||--|| ConfiguracionNegocio : configura
  Negocio ||--o{ HorarioAtencion : abre
  Negocio ||--o{ HorarioFestivoNegocio : "atiende en festivo"
  Negocio ||--o{ ZonaCobertura : cubre
  Negocio ||--o{ FormaPagoNegocio : acepta
  Negocio ||--o{ CategoriaProducto : organiza
  CategoriaProducto ||--o{ Producto : agrupa
  Negocio ||--o{ VinculacionPersonal : emplea
  Negocio ||--o{ ClienteNegocio : atiende
  Negocio ||--o{ Pedido : recibe
  Pedido ||--o{ DetallePedido : contiene
  Producto ||--o{ DetallePedido : "se vende en"
  Pedido ||--o{ TrazabilidadEstadoPedido : registra
  Pedido ||--o{ Asignacion : "se asigna"
  Pedido ||--o{ RecorridoUbicacion : "guarda (30 días)"
  Pedido ||--o{ MensajeUbicacionChat : "muestra en chats"
  ZonaCobertura ||--o{ Pedido : tarifa
  Negocio ||--o{ TramitePrivacidad : "atiende como Responsable"
```

Tablas sin relación directa: `Festivo` (lista única de la plataforma), `UbicacionDomiciliario` (última posición de cada
domiciliario), `SesionBot` (paso de cada conversación del bot) y `EventoAuditoria` (aprobaciones, rechazos,
suspensiones y cambios con su responsable y motivo).

### Entidades principales

| Entidad | Campos clave | Regla que soporta |
|---|---|---|
| `Pedido` | `estado`, `tipo` (domicilio o local), `zonaId`, `tarifaDomicilio`, subtotal y total, dirección, pin, forma de pago, `clienteTelegramId`, `domiciliarioTelegramId`, `registradoPorTelegramId`, campos de confirmación de recibido | Ciclo de vida (SPEC-004, 005, 006, 009) |
| `DetallePedido` | `nombreSnapshot`, `precioSnapshot`, `cantidad` | El pedido conserva nombre y precio aunque el producto cambie (DEC-E28) |
| `Producto` | `precio`, `estado` (activo, agotado, desactivado), `cantidadDisponible`, `cantidadApartada`, `imagenFileId` | Inventario: apartar al enviar, devolver al cancelar, descontar al entregar |
| `Asignacion` | `estado` (pendiente, aceptada, rechazada, expirada, liberada), `expiraEn` | Respuesta en 3 minutos y tope de carga (SPEC-005) |
| `TrazabilidadEstadoPedido` | estado anterior y nuevo, `actorTelegramId`, `motivo`, `fechaHora` | Historial y trazabilidad con responsables (SPEC-007) |
| `RecorridoUbicacion` | `lat`, `lng`, `fechaHora` | Recorrido del pedido; se borra a los 30 días (DEC-E15) |
| `AutorizacionDatos` | `tipo`, `version`, `textoAceptado`, `lecturaPreviaConfirmada`, `mayorEdadConfirmada`, `revocadaEn` | Prueba de la autorización (Ley 1581 art. 9, Decreto 1377 art. 8) |
| `TramitePrivacidad` | `tipo`, `objeto`, `responsable`, `estado`, `fechaLimite`, `marcaActiva`, `prorrogado` | Consultas y reclamos con plazos legales (SPEC-008) |
| `ConfiguracionNegocio` | `topePedidosDomiciliario` (1 a 7), `valorMinimoCompra`, `consultaEstadoActiva` | Parámetros del negocio (SPEC-002) |

### Estados (enumeraciones)

- `EstadoPedido`: RECIBIDO, EN_PREPARACION, LISTO_PARA_RECOGER, RECOGIDO, EN_CAMINO, ENTREGADO, CON_NOVEDAD, CANCELADO, RECHAZADO.
- `Rol`: ADMIN, EMPLEADO, DOMICILIARIO (el cliente y el dueño de la plataforma no son vínculos de personal).
- `EstadoVinculacion`: ACTIVA, SUSPENDIDA, ELIMINADA.
- `TipoFormaPago`: EFECTIVO, TRANSFERENCIA, DATAFONO.
- `EstadoTramite`: REGISTRADO, EN_TRAMITE, REQUIERE_SUBSANACION, APROBADO_DIFERIDO, RESUELTO, RESPONDIDO, NEGADO, DESISTIDO.

## 3.2. Componentes

```mermaid
flowchart LR
  subgraph miniapp[apps/miniapp]
    APP[App y telegram.ts] --> PA[pantallas:<br/>PedidoCliente, GestionCatalogo,<br/>RegistrarPedido, Seguimiento, Consultas]
    PA --> MA[mapa.tsx: Mapbox GL]
    PA --> AP[api.ts: cliente tipado]
  end
  subgraph api[apps/api]
    H[http: controladores,<br/>seguridad, cron]
    B[bot: grammY, flujos por rol,<br/>plantillas, sesiones]
    M[modulos: identidad, configuracion,<br/>catalogo, pedidos, despacho,<br/>seguimiento, reportes, privacidad,<br/>pedidos-negocio]
    CO[comunes: inventario, estado del pedido,<br/>notificador, fechas, textos legales]
    H --> M
    B --> M
    M --> CO
  end
  TG[Telegram] --> B
  AP --> H
  M --> DB[(PostgreSQL)]
```

### Backend (`apps/api/src`)

| Carpeta | Responsabilidad | SPEC |
|---|---|---|
| `modulos/identidad` | Registro y aprobación de negocios, vinculación, suspensión, eliminación y reactivación de personal, autorizaciones | SPEC-001 |
| `modulos/configuracion` | Horarios, festivos, zonas, tarifas, formas de pago, tope, mínimo, accesos, suscripción | SPEC-002 |
| `modulos/catalogo` | Categorías, productos, estados, cantidades e imágenes | SPEC-003 |
| `modulos/pedidos` | Registro del cliente, carrito, validaciones, duplicados, reserva, confirmación, rechazo, cancelación, «ver estado» | SPEC-004 |
| `modulos/despacho` | Asignación atómica, respuesta en 3 minutos, recogido, disponibilidad, liberación | SPEC-005 |
| `modulos/seguimiento` | En camino, ubicación en vivo, señal, entrega, novedad, mapa, ruta, recorrido, confirmación de recibido | SPEC-006 |
| `modulos/reportes` | Historial, trazabilidad, reportes por estado, zona y ventas | SPEC-007 |
| `modulos/privacidad` | Consulta de datos, trámites, plazos, supresión diferida, anonimización | SPEC-008 |
| `modulos/pedidos-negocio` | Pedidos registrados por el negocio | SPEC-009 |
| `bot/` | Webhook grammY: comandos, botones, conversaciones por pasos (`SesionBot`), plantillas fijas de mensajes | Todas |
| `http/` | REST de la Mini App, webhook, cron, validación de `initData` y JWT | ADR-003, ADR-008 |
| `comunes/` | Inventario, transiciones de estado con candado, notificador y ubicaciones de Telegram, reloj, textos legales | Transversal |

Cada módulo expone un **contrato** (`*.contrato.ts`) con sus operaciones; el bot y la API HTTP solo llaman a esos
contratos. Las pruebas de cada módulo viven en `modulos/<módulo>/pruebas/`.

### Mini App (`apps/miniapp/src`)

| Pantalla | Quién la usa | Qué hace |
|---|---|---|
| `PedidoCliente.tsx` | Cliente | Catálogo con fotos por categoría, carrito, zona, dirección y forma de pago; continúa en el chat para el pin |
| `GestionCatalogo.tsx` | Administrador y empleado | Crear y editar productos, precio, estado, cantidad y foto |
| `RegistrarPedido.tsx` | Administrador y empleado | Pedido que llegó por otro canal, con punto de entrega en el mapa |
| `Seguimiento.tsx` | Cliente y personal | Mapa del pedido en camino con ruta; monitoreo de domiciliarios en ruta |
| `Consultas.tsx` | Administrador (reportes) y empleado (historial) | Historial filtrable, trazabilidad, recorrido y reportes |

## 3.3. Interfaz HTTP

| Grupo | Rutas |
|---|---|
| Telegram | `POST /api/telegram/webhook` |
| Tareas programadas | `POST /api/cron/frequent`, `GET /api/cron/daily` |
| Sesión | `POST /api/auth/telegram-miniapp` |
| Catálogo | `GET /api/miniapp/negocios/:id/catalogo`, categorías, productos (crear, precio, estado, cantidad, imagen) |
| Pedido del cliente | zonas, formas de pago, `pedidos/inicio`, `cotizacion`, `pedidos/continuar-en-chat`, `mis-pedidos` |
| Seguimiento | `pedidos/:id/seguimiento`, `pedidos/:id/ruta`, `negocios/:id/monitoreo`, `pedidos/:id/recorrido` |
| Pedidos del negocio | `registro-pedido`, `pedidos-negocio/cotizacion`, `pedidos-negocio` |
| Consultas | `historial/opciones`, `historial`, `pedidos/:id/trazabilidad`, `reportes/estados`, `reportes/zonas`, `reportes/ventas` |
