# PREG-010. ¿Un negocio con la suscripción vencida puede registrar pedidos?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-009
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
SPEC-002 BR-003: «no puede recibir pedidos nuevos de clientes». SPEC-009 no dice nada de los pedidos que registra el propio negocio.

## Por qué importa
Falta el caso de error o la excepción.

## Opciones (si existen)
1. No: el vencimiento bloquea también los pedidos del negocio.
2. Sí: el vencimiento solo bloquea el bot del cliente.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E107): Un negocio con la suscripción vencida no puede registrar pedidos de otros canales; el vencimiento los bloquea igual que los del bot.
