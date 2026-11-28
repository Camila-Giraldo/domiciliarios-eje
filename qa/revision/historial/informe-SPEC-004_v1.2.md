# Informe de revisión — SPEC-004

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: NO_APTA
Lint previo: Hallazgos mecánicos: 2
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-004_v1.2.md
MVP: dentro del Debe (REQ-006, REQ-007) y parcial (REQ-013 en incremento 3)
Hallazgos por severidad: bloqueante 1, mayor 2, menor 4

## Resumen (3 líneas)
El flujo del pedido del cliente está completo y casi todo es verificable.
BR-006 (protección de los datos de contacto en notificaciones) no tiene ningún AC y es una regla crítica de un requisito «Debe».
Vuelve a Especificaciones para agregar ese AC; el resto son reservas.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | bloqueante | trazabilidad | «BR-006. Protección de datos de contacto. Ningún mensaje de notificación pública o grupal expone el número de teléfono, dirección exacta o nombre del cliente» | Regla crítica (regla 7 del proyecto) sin AC; no se puede probar. | Agregar un AC que verifique el contenido de cada notificación. | sí |
| H-002 | mayor | consistencia | «RF-010 ... asociar las coordenadas del pin de ubicación de Telegram como punto de entrega» | El pin obligatorio (RF-018) quedó en el incremento 3 del MVP, pero RF-010 del incremento 1 ya lo usa. | PREG-004 | no |
| H-003 | mayor | ambigüedad | «con el estado actual y resumen de su pedido activo» | No define el caso con varios pedidos activos. | PREG-003 | no |
| H-004 | menor | consistencia | «mismos productos, cantidades y dirección de entrega» | RF-009 no incluye el barrio; BR-004 sí («productos, cantidades, barrio y dirección»). | — | no |
| H-005 | menor | límite | «dentro de los 5 minutos posteriores» | Hay casos en 4:59 (CL-005) y ≤ 5 min (AC-012), pero ninguno en 5:01 (no es duplicado). | — | no |
| H-006 | menor | límite | «valor mínimo de compra de $10.000 COP» | AC-020 prueba $9.999; falta $10.000 exactos (se permite). | — | no |
| H-007 | menor | límite | «en el exacto minuto de cierre del negocio» | Hay caso al cierre (CL-001); falta el minuto de apertura. | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| duplicado 5 min | CL-005 (4:59) | AC-012 (≤ 5) | falta | incompleto |
| valor mínimo | AC-020 | falta | AC-011 | incompleto |
| horario | falta (apertura) | CL-001 | AC-007 | incompleto |

## Preguntas creadas
- `docs/preguntas/PREG-003.md` — ¿Qué responde «ver estado» si el cliente tiene más de un pedido activo en el negocio? — bloquea: no
- `docs/preguntas/PREG-004.md` — ¿El pin de entrega y el enlace al mapa van en el incremento 1 o en el 3? — bloquea: no

## Criterios
- Verificabilidad: cumple.
- No ambigüedad: cumple con reservas («ver estado»).
- Completitud: cumple con reservas.
- Consistencia: cumple con reservas (RF-009 frente a BR-004; pin frente al MVP).
- Trazabilidad: no cumple: BR-006 sin AC.
