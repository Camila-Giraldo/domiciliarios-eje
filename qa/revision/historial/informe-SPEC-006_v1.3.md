# Informe de revisión — SPEC-006

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Hallazgos mecánicos: 2
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-006_v1.3.md
MVP: dentro del Debe (REQ-010) y parcial (REQ-011, REQ-012 en incremento 3; REQ-020 en incremento 5)
Hallazgos por severidad: mayor 3, menor 3

## Resumen (3 líneas)
Estados de la entrega, un solo pedido «en camino», ruta y seguimiento por chat están especificados.
La SPEC no tiene el umbral de señal perdida (DEC-E95, 2 minutos, decidido después de aprobarla) y su «un minuto aproximadamente» no es verificable.
No hay hallazgos bloqueantes, pero la próxima versión debe incorporar DEC-E95.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | mayor | verificabilidad | «si la ubicación es interrumpida sin reactivación» | No dice tras cuánto tiempo sin ubicación se considera interrumpida; DEC-E95 fija 2 minutos pero no está en la SPEC. | Incorporar DEC-E95 en RF-056 y AC-057. | no |
| H-002 | mayor | verificabilidad | «con un retraso máximo de un minuto aproximadamente» | «Aproximadamente» no da un criterio de pasa/no pasa (RF-056, RNF-012, AC-057). | ¿Retraso máximo exacto (p. ej. 60 s)? | no |
| H-003 | mayor | consistencia | «incluyendo en la notificación de «en camino» el enlace seguro de acceso al mapa en la Mini App» | RF-053 está en el incremento 1, pero el mapa es del incremento 3. | PREG-004 | no |
| H-004 | menor | verificabilidad | «actualiza de manera continua el mensaje de ubicación» | AC-069 no fija frecuencia ni cuánto puede atrasarse el mensaje. | — | no |
| H-005 | menor | consistencia | «ya se encuentra en estado final («entregado», «con novedad» o «cancelado»)» | AC-056 omite «rechazado», que BR-022 incluye. | — | no |
| H-006 | menor | trazabilidad | «AC-072. Dado un pedido registrado por el negocio cuyo teléfono coincide» | AC-072 (agregado en el cruce) no está en la sección 16 (lint). | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| 30 días de recorrido | AC-064 | CL-011 | AC-065 | cumple |
| umbral de señal perdida | falta | falta | falta | no cumple (DEC-E95 no está) |
| 1 pedido «en camino» | AC-050 | AC-067 | no aplica | cumple |

## Preguntas creadas
- `docs/preguntas/PREG-004.md` — ¿El pin de entrega y el enlace al mapa van en el incremento 1 o en el 3? — bloquea: no

## Criterios
- Verificabilidad: no cumple: señal perdida sin umbral ni retraso exacto.
- No ambigüedad: cumple con reservas.
- Completitud: cumple.
- Consistencia: cumple con reservas (enlace al mapa frente al MVP; AC-056).
- Trazabilidad: cumple salvo AC-072.
