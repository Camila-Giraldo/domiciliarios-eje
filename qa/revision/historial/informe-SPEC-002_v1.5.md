# Informe de revisión — SPEC-002

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Hallazgos mecánicos: 1
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-002_v1.5.md
MVP: dentro del Debe (REQ-003, REQ-004) y parcial (REQ-014 en incremento 3)
Hallazgos por severidad: mayor 4, menor 2

## Resumen (3 líneas)
Configuración, zonas, topes, formas de pago y suscripción están cubiertos.
Falta el requisito del dueño para mantener la lista de festivos y el horario propio por festivo de DEC-E41; RF-017 no se actualizó con «recogido».
No hay hallazgos bloqueantes, pero dos son mayores.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | mayor | consistencia | «RF-017. El sistema debe permitir que los pedidos que ya se encuentren en estado «en camino» continúen» | BR-005 (v1.5) dice «recogido» o «en camino», pero RF-017, AC-014 y CL-002 siguen solo con «en camino». | — | no |
| H-002 | mayor | completitud | «Dueño de la plataforma: administra el estado de suscripción de los negocios registrados y mantiene la lista de festivos.» | Ningún RF ni AC especifica cómo el dueño crea, edita o borra festivos (DEC-E41). | — | no |
| H-003 | mayor | completitud | «definir si el establecimiento atiende o cierra en los días festivos» | DEC-E41 dice que cada negocio decide por festivo si cierra o atiende «con un horario propio»; RF-002 solo permite atender o cerrar. | — | no |
| H-004 | mayor | límite | «valor de tarifa de entrega entre $0 y $50.000 COP» | AC-007 prueba un valor válido; no hay AC que rechace $50.001 ni valores negativos. | — | no |
| H-005 | menor | ambigüedad | «AC-003 ... permisos suficientes» | Término vago «suficiente» (lint). | — | no |
| H-006 | menor | límite | «valor entero entre 1 y 7» | AC-005/006 no nombran los bordes 0, 1, 7 y 8. | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| tope 1-7 | AC-006 | AC-005 (sin bordes explícitos) | AC-006 | cumple con reservas |
| tarifa $0-$50.000 | falta | CL-005 ($0) | falta | incompleto |
| valor mínimo ≥ $0 | AC-021 | CL-007 | AC-020 | cumple |

## Preguntas creadas
- Ninguna.

## Criterios
- Verificabilidad: cumple.
- No ambigüedad: cumple con reservas.
- Completitud: no cumple: falta gestión de festivos y horario por festivo.
- Consistencia: no cumple: RF-017 frente a BR-005.
- Trazabilidad: cumple.
