# Informe de revisión — SPEC-009

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Sin hallazgos mecánicos. Falta la revisión de juicio de S1.
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-009_v1.1.md
MVP: fuera del Debe (incremento 4)
Hallazgos por severidad: menor 5

## Resumen (3 líneas)
El registro de pedidos por el negocio, la autorización del cliente y el cierre de los pedidos en el local están especificados.
No define qué pasa con un negocio vencido, los límites de la fecha del pedido ni cómo un cliente sin Telegram ejerce sus derechos.
Fuera del Debe: severidad máxima «menor».

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | menor | completitud | «seleccionar y registrar un pedido recibido por un canal externo» | No dice si un negocio con la suscripción vencida puede registrar pedidos. | PREG-010 | no |
| H-002 | menor | completitud | «ingresar la fecha del pedido» | Sin límites para la fecha. | PREG-011 | no |
| H-003 | menor | completitud | «el establecimiento es el Responsable del tratamiento de los datos personales de sus clientes» | Un cliente sin Telegram no tiene canal para sus derechos (SPEC-008 usa el bot). | PREG-012 | no |
| H-004 | menor | límite | «valor libre en COP con texto descriptivo» | Sin mínimo ni máximo para el valor libre. | — | no |
| H-005 | menor | ambigüedad | «validar el teléfono de contacto del cliente del pedido externo contra los clientes registrados» | No dice cómo se comparan los números (con o sin indicativo +57, espacios). | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| valor libre | falta | falta | falta | no cumple |

## Preguntas creadas
- `docs/preguntas/PREG-010.md` — ¿Un negocio con la suscripción vencida puede registrar pedidos? — bloquea: no
- `docs/preguntas/PREG-011.md` — ¿La fecha del pedido registrado por el negocio puede ser pasada o futura? — bloquea: no
- `docs/preguntas/PREG-012.md` — ¿Cómo ejerce sus derechos un cliente sin Telegram cuyos datos registró el negocio? — bloquea: no

## Criterios
- Verificabilidad: cumple.
- No ambigüedad: cumple con reservas.
- Completitud: cumple con reservas.
- Consistencia: cumple.
- Trazabilidad: cumple.
