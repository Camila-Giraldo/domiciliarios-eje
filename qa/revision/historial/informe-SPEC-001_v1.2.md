# Informe de revisión — SPEC-001

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Hallazgos mecánicos: 1
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-001_v1.2.md
MVP: dentro del Debe (REQ-001, REQ-002) y parcial (REQ-016 en incremento 4)
Hallazgos por severidad: mayor 2, menor 4

## Resumen (3 líneas)
Registro, vinculación y suspensión de personal están especificados y casi todo tiene AC verificable.
Faltan la tolerancia de la expiración a 7 días y un AC que verifique la reactivación de un suspendido.
No hay hallazgos bloqueantes.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | mayor | verificabilidad | «tras cumplirse 7 días (168 horas)» | No fija el retraso máximo; con el cron diario (DEC-E79) la expiración puede llegar casi un día tarde y AC-017 no es verificable. | PREG-001 | no |
| H-002 | mayor | completitud | «permitiendo al administrador revertir la suspensión posteriormente» | La reactivación tiene flujo alternativo pero ningún AC verifica su resultado (acceso recuperado, aviso al afectado, registro de auditoría). | ¿Qué recupera un usuario reactivado y a quién se avisa? | no |
| H-003 | menor | ambigüedad | «inhabilitando su acceso operativo» | No lista qué funciones se bloquean ni si un domiciliario suspendido deja de ofrecerse para asignar. | ¿Un suspendido conserva acceso a /privacidad y deja de aparecer como disponible? | no |
| H-004 | menor | límite | «cumple 7 días (168 horas) en estado pendiente» | AC-017 solo prueba el límite exacto; faltan 167 h (no expira) y más de 168 h. | — | no |
| H-005 | menor | trazabilidad | «AC-016. Dado que el sistema almacena información de usuarios y solicitudes» | AC-016 no está referenciado por ningún RF, BR ni CL en la sección 16 (lint). | — | no |
| H-006 | menor | consistencia | «RF-023. Al suspender o eliminar a un domiciliario» | La misma regla está en SPEC-005 RF-013 y BR-010; dos dueños para una regla pueden divergir. | ¿Cuál SPEC es dueña de la regla? | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| 7 días (168 h) | falta | AC-017 | falta | incompleto |
| 18 años (declaración) | AC-002 | AC-001 | no aplica | cumple |

## Preguntas creadas
- `docs/preguntas/PREG-001.md` — ¿Qué retraso se acepta en la expiración de solicitudes a los 7 días? — bloquea: no

## Criterios
- Verificabilidad: cumple con reservas (expiración sin tolerancia).
- No ambigüedad: cumple con reservas («acceso operativo»).
- Completitud: cumple con reservas (reactivación sin AC).
- Consistencia: cumple; regla de suspensión duplicada con SPEC-005.
- Trazabilidad: cumple salvo AC-016.
