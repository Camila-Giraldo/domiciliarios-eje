# Informe de revisión — SPEC-007

Fecha: 2026-11-27
Revisor: S1 (prueba estática), realizada por el asistente Claude Code siguiendo el prompt y los skills del agente S1, porque la cuota de Gemini se agotó; pendiente de la validación de Camila
Veredicto: APTA_CON_RESERVAS
Lint previo: Sin hallazgos mecánicos. Falta la revisión de juicio de S1.
SPEC revisada: agentes-ia/salidas/specification-agent/aprobadas/SPEC-007_v1.2.md
MVP: fuera del Debe (incremento 5)
Hallazgos por severidad: menor 4

## Resumen (3 líneas)
Historial, trazabilidad y reportes están bien acotados por rol y negocio, con casos límite claros.
No define qué datos del cliente ve cada rol ni cómo se muestran los pedidos anonimizados tras 1 año.
Fuera del Debe: severidad máxima «menor» según la regla 5 de S1.

## Hallazgos

| id | Severidad | Tipo | Cita literal | Problema | Pregunta sugerida | Bloquea |
|----|-----------|------|--------------|----------|-------------------|---------|
| H-001 | menor | ambigüedad | «sin exponer datos personales del cliente que no estén autorizados para el rol del usuario solicitante» | No lista los datos autorizados por rol. | PREG-006 | no |
| H-002 | menor | completitud | «convierte sus pedidos en registros anónimos para historial y reportes» | SPEC-008 anonimiza pedidos a 1 año (DEC-E87); SPEC-007 no dice cómo aparecen en historial y reportes. | — | no |
| H-003 | menor | trazabilidad | «CL-002. Reporte de ventas del catálogo cuando dos o más productos registran la misma cantidad» | El desempate no tiene AC propio. | — | no |
| H-004 | menor | completitud | «aplicando filtros individuales o combinados por rango de fechas» | No hay caso para un rango inválido (inicio posterior al fin) ni un rango máximo. | — | no |

## Valores límite revisados
| Valor | Debajo | En el límite | Por encima | Estado |
|---|---|---|---|---|
| día actual por defecto | no aplica | AC-005 | no aplica | cumple |

## Preguntas creadas
- `docs/preguntas/PREG-006.md` — ¿Qué datos del cliente ven el administrador y el empleado en el historial y la trazabilidad? — bloquea: no

## Criterios
- Verificabilidad: cumple con reservas (RF-002).
- No ambigüedad: cumple con reservas.
- Completitud: cumple con reservas.
- Consistencia: cumple.
- Trazabilidad: cumple salvo CL-002.
