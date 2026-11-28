# PREG-011. ¿La fecha del pedido registrado por el negocio puede ser pasada o futura?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-009
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-002: «ingresar la fecha del pedido». No hay límites.

## Por qué importa
Afecta los reportes por fecha y los casos límite.

## Opciones (si existen)
1. Solo la fecha de hoy (automática).
2. Hoy o días anteriores, hasta un máximo.
3. Libre.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E108): La fecha de un pedido registrado por el negocio es la del momento del registro, automática y no editable.
