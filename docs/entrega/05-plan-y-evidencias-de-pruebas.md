# 5. Plan y evidencias de pruebas funcionales

## 5.1. Estrategia

Las pruebas se diseñan desde los criterios de aceptación, **antes** de escribir el código (QA *shift-left*), y se
revisan en el sistema publicado (QA *shift-right*):

| Paso | Qué produce | Dónde |
|---|---|---|
| S1. Revisión estática de cada SPEC | Hallazgos (ambigüedades, AC no verificables) y veredicto APTA / APTA_CON_RESERVAS / NO_APTA | `qa/revision/informe-*.md` |
| S2. Diseño de casos | Un caso TC por condición de cada AC, con técnica y oráculo | `qa/casos/TC-*.md` |
| Puerta humana | La estudiante aprueba casos y oráculos (los «supuestos» se deciden uno a uno) | `qa/oraculos-pendientes.md` |
| S3. Pruebas rojas | Pruebas automatizadas que fallan primero por «No implementado» | `apps/api/src/modulos/*/pruebas/`, `apps/miniapp/e2e/` |
| B1–B4. Construcción | Código hasta verde **sin tocar las pruebas** (lo verifica el guardián) | `qa/ejecuciones/guardian-*.md` |
| Trazabilidad | REQ → AC → TC → prueba → estado | `qa/trazabilidad.md` |
| Pruebas en producción | La estudiante usa el sistema publicado con celulares reales; cada hallazgo vuelve como corrección o cambio de SPEC | `docs/evidencias-ia.md` (filas «Corrección» y «Mejoras pedidas tras las pruebas») |

## 5.2. Niveles y herramientas

| Nivel | Herramienta | Alcance |
|---|---|---|
| Integración de servicios | Jest + Testcontainers (PostgreSQL 16 real) | Reglas de negocio, estados, permisos, concurrencia, plazos con reloj simulado |
| Bot | Updates simulados de grammY | Comandos, botones y conversaciones por pasos |
| API HTTP | Supertest sobre la aplicación NestJS | Webhook, cron, sesión de la Mini App, aislamiento por negocio |
| Mini App de punta a punta | Playwright sobre la compilación de producción | Catálogo, carrito, gestión, registro de pedidos, mapa, historial y reportes |
| Aceptación en producción | Celulares reales con Telegram | Ubicación en vivo, mapa, avisos, flujo completo |

## 5.3. Técnicas de diseño y oráculos

| Técnica | Casos |
|---|---|
| Dado / Cuando / Entonces | 114 |
| Partición de equivalencia y valores límite | 59 |
| Tabla de decisión (incluye 3 de concurrencia) | 35 |
| Transición de estados | 31 |
| Concurrencia | 3 |
| Inspección | 2 |
| **Total** | **244** |

Oráculos: 230 salen de una SPEC aprobada y 12 del contexto confirmado; ninguno se calcula con el código bajo prueba
(skill `politica-de-oraculos`). Los que dependían de una interpretación se marcaron `@supuesto` y la estudiante los
decidió antes de escribir la prueba.

Ejemplo (TC-155, valores límite): con la última ubicación a las 10:00:00, la revisión de las 10:01:59 no alerta; la de
las 10:02:00 registra la interrupción y avisa una sola vez; el pedido se puede entregar después.

## 5.4. Casos por módulo

| Archivo | Módulo | SPEC | Casos |
|---|---|---|---|
| `TC-identidad.md` | Registro, vinculación y personal | SPEC-001 | 30 |
| `TC-configuracion.md` | Configuración y suscripción | SPEC-002 | 28 |
| `TC-catalogo.md` | Catálogo | SPEC-003 | 16 |
| `TC-pedidos.md` | Pedido del cliente | SPEC-004 | 31 |
| `TC-despacho.md` | Asignación y despacho | SPEC-005 | 20 |
| `TC-seguimiento.md` | Seguimiento, mapa y entrega | SPEC-006 | 24 |
| `TC-privacidad.md` | Privacidad y derechos del titular | SPEC-008 | 27 |
| `TC-pedidos-negocio.md` | Pedidos del negocio | SPEC-009 | 19 |
| `TC-reportes.md` | Historial, trazabilidad, reportes y recorridos | SPEC-007, SPEC-006 | 24 |
| `TC-inventario.md` | Inventario por producto (incremento 6) | SPEC-003, 004, 006, 009 | 17 |
| `TC-confirmacion.md` | Confirmación de recibido (incremento 7) | SPEC-006, SPEC-007 | 8 |
| **Total** | | | **244** |

## 5.5. Criterios de entrada y salida

- **Entrada a S2:** SPEC aprobada y requisito en `docs/mvp.md` aprobado.
- **Entrada a S3:** casos y oráculos aprobados por la estudiante.
- **Entrada a construcción:** `guardian.py rojas` confirma que todas las pruebas nuevas fallan por «No implementado».
- **Salida de un módulo:** todas sus pruebas en verde, `guardian.py verificar` sin cambios en pruebas protegidas, matriz
  actualizada y publicación en Vercel.

## 5.6. Evidencias

### Pruebas rojas antes del código

`qa/ejecuciones/rojas-<módulo>-<fecha>.txt` guarda la salida de cada módulo antes de implementarlo. Ejemplo del
incremento 1: 120 de 120 pruebas fallaban por «No implementado» en los 6 módulos (23 + 28 + 16 + 26 + 17 + 10).

### Ejecución final (2026-12-03)

| Suite | Resultado | Archivo |
|---|---|---|
| API (Jest + Testcontainers) | 27 archivos, **306 de 306 en verde** (238 s) | `qa/ejecuciones/entrega-api-20261203.txt` |
| Mini App (Playwright) | 5 archivos, **23 de 23 en verde** (22,6 s) | `qa/ejecuciones/entrega-miniapp-20261203.txt` |

### Matriz de trazabilidad

`qa/trazabilidad.md`: 244 filas (una por caso), **244 en verde**. Cada uno de los 209 AC de las 9 SPEC tiene al menos un
caso. Por SPEC: SPEC-001 30, SPEC-002 30, SPEC-003 25, SPEC-004 33, SPEC-005 20, SPEC-006 35, SPEC-007 22,
SPEC-008 27, SPEC-009 22 filas.

### Hallazgos de las pruebas en producción

Las pruebas de la estudiante con celulares reales encontraron problemas que las pruebas automatizadas no podían ver;
cada uno se corrigió y quedó registrado:

| Hallazgo | Corrección |
|---|---|
| Con el celular quieto, Telegram no envía actualizaciones de ubicación y el pedido no pasaba a «en camino» | Se acepta la ubicación en vivo vigente según el tiempo que eligió el domiciliario |
| Quien era a la vez personal y cliente entraba a la gestión del catálogo al pedir | `/pedir` abre la Mini App en modo cliente |
| El mapa se reencuadraba solo y no dejaba desplazarse ni hacer zoom | Solo encuadra al abrir o al aparecer un punto nuevo; botón «Centrar» y controles de zoom |
| No se sabía a qué negocio se unía la persona; el domiciliario no veía los datos del cliente al salir | Se agregaron al mensaje correspondiente |
| Faltaban inventario y la confirmación del cliente | Nuevos incrementos 6 y 7 con cambio de SPEC aprobado |

## 5.7. Limitaciones

- La ubicación en vivo de Telegram y el mapa real de Mapbox solo se prueban de punta a punta con celulares reales; las
  pruebas automatizadas simulan Telegram y, en la Mini App, la API.
- El cron externo y el webhook se prueban llamando a sus endpoints; su programación real se revisó en producción.
