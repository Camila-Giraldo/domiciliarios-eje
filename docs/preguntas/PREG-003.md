# PREG-003. ¿Qué responde «ver estado» si el cliente tiene más de un pedido activo en el negocio?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-004
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-019: «con el estado actual y resumen de su pedido activo».

## Por qué importa
AC-022 supone un solo pedido; con dos activos el resultado no está definido.

## Opciones (si existen)
1. Lista todos los pedidos activos.
2. Muestra el más reciente y ofrece ver los demás.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E100): Si el cliente tiene varios pedidos activos en el negocio, «ver estado» los lista todos con su estado.
