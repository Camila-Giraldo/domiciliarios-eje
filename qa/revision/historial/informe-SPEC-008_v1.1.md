# Informe de revisión — SPEC-008

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Sin hallazgos mecánicos. Falta la revisión de juicio de S1.
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-008_v1.1.md
MVP: fuera del Debe (incremento 2, DEC-E97)
Hallazgos por severidad: menor 6

## Resumen (3 líneas)
Los derechos del titular, los plazos legales y la separación de Responsables están especificados con AC.
No define cómo se cuentan los días hábiles ni cuándo termina la relación; falta el flujo de reclamo negado, y AC-009 contradice el «dentro de» de RF-011.
Fuera del Debe: severidad máxima «menor»; se recomienda corregir antes del incremento 2.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | menor | consistencia | «cuando transcurren 2 días hábiles desde su recepción, entonces el sistema incluye automáticamente la leyenda» | RF-011 y la Ley 1581 art. 15 dicen «dentro de» los 2 días; AC-009 la pone al cumplirse el plazo. | — | no |
| H-002 | menor | ambigüedad | «dentro de los 2 días hábiles siguientes» | Días hábiles sin calendario definido. | PREG-007 | no |
| H-003 | menor | ambigüedad | «por un período de 1 año tras su finalización» | No define la finalización de la relación. | PREG-008 | no |
| H-004 | menor | completitud | «al ser aprobada, aplicar inmediatamente la corrección, supresión o revocación» | Falta el flujo de reclamo negado. | PREG-009 | no |
| H-005 | menor | completitud | «aplicar inmediatamente la corrección, supresión o revocación solicitada» | No dice qué puede hacer después un cliente que revocó su autorización (¿puede volver a pedir aceptando de nuevo?). | — | no |
| H-006 | menor | límite | «10 días hábiles ... 15 días hábiles ... 2 meses ... 1 año» | Los AC prueban cada plazo en un solo punto; faltan los lados por debajo y por encima. | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| 2 días (marca) | falta | AC-009 (contradice RF-011) | falta | incompleto |
| 10 + 5 días (consulta) | falta | AC-006 | falta | incompleto |
| 15 + 8 días (reclamo) | falta | AC-007 | falta | incompleto |
| 1 año | falta | AC-014 | falta | incompleto |

## Preguntas creadas
- `docs/preguntas/PREG-007.md` — ¿Cómo se cuentan los días hábiles de los plazos legales? — bloquea: no
- `docs/preguntas/PREG-008.md` — ¿Cuándo termina la relación con un cliente o con el personal para contar el año de conservación? — bloquea: no
- `docs/preguntas/PREG-009.md` — ¿Qué pasa cuando el Responsable niega un reclamo? — bloquea: no

## Criterios
- Verificabilidad: cumple con reservas (días hábiles).
- No ambigüedad: cumple con reservas.
- Completitud: cumple con reservas (reclamo negado).
- Consistencia: cumple con reservas (AC-009).
- Trazabilidad: cumple.
