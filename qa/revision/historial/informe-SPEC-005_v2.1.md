# Informe de revisión — SPEC-005

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Hallazgos mecánicos: 19
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-005_v2.1.md
MVP: dentro del Debe (REQ-008, REQ-009) y parcial (REQ-017 en incremento 4)
Hallazgos por severidad: mayor 1, menor 4

## Resumen (3 líneas)
Asignación atómica, tope, expiración a los 3 minutos y «recogido» están especificados con AC verificables.
Los 16 avisos de formato del lint son un falso positivo: cada AC trae el título en una línea y el Dado/Cuando/Entonces en la siguiente.
No hay hallazgos bloqueantes.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | mayor | ambigüedad | «permitir al domiciliario asignado cambiar el estado de un pedido de «listo para recoger» a «recogido»» | No exige que la asignación esté aceptada. | PREG-005 | no |
| H-002 | menor | límite | «dentro del tiempo límite de 3 minutos» | Hay casos antes (AC-007) y después (AC-009) de los 3 minutos; falta el instante exacto de los 3:00. | — | no |
| H-003 | menor | delimitación | «garantizar aislamiento mediante bloqueos transaccionales en el sistema» | RNF-003 y AC-006 describen el mecanismo («bloqueo»); la SPEC debe decir qué se observa, no cómo se logra (DEC-E64 lo decide la ARQ). | — | no |
| H-004 | menor | consistencia | «RF-013. El sistema debe evaluar el estado de los pedidos de un domiciliario al procesar una solicitud de suspensión» | Duplica SPEC-001 RF-023 y RF-024. | ¿Cuál SPEC es dueña? | no |
| H-005 | menor | formato | «AC-008. Rechazo de asignación por el domiciliario.» | Título y Dado/Cuando/Entonces en líneas separadas; el lint del kit no lo reconoce. Conviene un solo formato en todas las SPEC. | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| 3 min de respuesta | AC-007 | falta | AC-009 | incompleto |
| retraso ≤ 1 min | falta | AC-009 («a más tardar») | falta | incompleto |
| tope (SPEC-002) | AC-004 | AC-004 | AC-004 | cumple |

## Preguntas creadas
- `docs/preguntas/PREG-005.md` — ¿Un domiciliario puede marcar «recogido» un pedido cuya asignación aún no aceptó? — bloquea: no

## Criterios
- Verificabilidad: cumple.
- No ambigüedad: cumple con reservas («recogido»).
- Completitud: cumple.
- Consistencia: cumple con reservas (regla duplicada con SPEC-001).
- Trazabilidad: cumple.
