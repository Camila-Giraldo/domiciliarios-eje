# PREG-005. ¿Un domiciliario puede marcar «recogido» un pedido cuya asignación aún no aceptó?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-005
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-012: «permitir al domiciliario asignado cambiar el estado de un pedido de «listo para recoger» a «recogido»». No dice si la asignación debe estar aceptada.

## Por qué importa
Define el estado previo exigido en AC-013 y un caso de error.

## Opciones (si existen)
1. Solo con la asignación aceptada.
2. Marcar «recogido» acepta la asignación pendiente.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E102): El domiciliario solo puede marcar «recogido» si ya aceptó la asignación; si no, se le avisa.
