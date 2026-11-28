# PREG-008. ¿Cuándo termina la relación con un cliente o con el personal para contar el año de conservación?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-008
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-015: «por un período de 1 año tras su finalización». La SPEC no define la finalización.

## Por qué importa
Sin la fecha de inicio del conteo, AC-014 no es verificable; la ARQ supuso la última actividad del cliente y la fecha de desvinculación del personal.

## Opciones (si existen)
1. Cliente: fecha de su último pedido; personal: fecha de eliminación o de la desvinculación.
2. Solo cuando el titular revoca o pide supresión.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1 (es lo que supuso la ARQ-001 v2.1).

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E105): La relación termina, para el cliente, en la fecha de su último pedido en el negocio y, para el personal, en la fecha de eliminación o desvinculación; desde ahí se cuenta el año de conservación (DEC-E87).
