# PREG-006. ¿Qué datos del cliente ven el administrador y el empleado en el historial y la trazabilidad?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-007
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-002: «sin exponer datos personales del cliente que no estén autorizados para el rol del usuario solicitante». Ninguna decisión lista esos datos por rol.

## Por qué importa
Sin la lista, AC-002 no es verificable.

## Opciones (si existen)
1. Ninguno (solo código del pedido, zona y estado).
2. Nombre y zona, sin teléfono ni dirección.
3. Todos mientras el pedido esté activo; ninguno después.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 2.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E103): En el historial y la trazabilidad, el administrador y el empleado ven el nombre del cliente y la zona, sin teléfono ni dirección.
