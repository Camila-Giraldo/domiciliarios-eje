# Informe de revisión — SPEC-003

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Hallazgos mecánicos: 1
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-003_v1.1.md
MVP: dentro del Debe (REQ-005)
Hallazgos por severidad: mayor 2, menor 4

## Resumen (3 líneas)
Estados de producto, unicidad de nombre y aislamiento por negocio están bien cubiertos.
Falta editar nombre, descripción e imagen de un producto, y no se define la eliminación de categorías.
No hay hallazgos bloqueantes.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | mayor | completitud | «RF-002. El sistema debe solicitar confirmación previa ... antes de guardar la modificación del precio» | Solo se especifica modificar el precio; DEC-E27 dice que el personal crea y modifica productos, pero no hay RF/AC para cambiar nombre, descripción, imagen o categoría. | — | no |
| H-002 | mayor | completitud | «eliminación/modificación crítica de una categoría» | Se menciona eliminar categorías sin RF ni AC. | PREG-002 | no |
| H-003 | menor | ambigüedad | «cambia su estado a activo o agotado según corresponda» | AC-010 no dice quién decide el estado al reactivar. | — | no |
| H-004 | menor | completitud | «descripción corta e imagen opcionales» | Sin límite de tamaño ni formato de imagen ni longitud de descripción. | — | no |
| H-005 | menor | límite | «un número mayor o igual a cero» | No hay AC para precio $0 ni para el valor por encima de un máximo. | — | no |
| H-006 | menor | verificabilidad | «puede acceder a las mismas funciones de gestión o consulta» | AC-011 es amplio; conviene un AC por función y canal. | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| precio ≥ 0 | CL-001 | falta | no aplica | incompleto |

## Preguntas creadas
- `docs/preguntas/PREG-002.md` — ¿Se puede eliminar una categoría que tiene productos? — bloquea: no

## Criterios
- Verificabilidad: cumple con reservas (AC-011).
- No ambigüedad: cumple con reservas.
- Completitud: no cumple: edición de producto y eliminación de categorías.
- Consistencia: cumple.
- Trazabilidad: cumple.
