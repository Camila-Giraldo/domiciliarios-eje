# PREG-001. ¿Qué retraso se acepta en la expiración de solicitudes a los 7 días?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-001
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-018: «marcar automáticamente como expiradas las solicitudes ... tras cumplirse 7 días (168 horas)». DEC-E79 asigna las revisiones de 7 días al cron diario de Vercel, que corre una vez al día con precisión de ±59 min.

## Por qué importa
Sin un retraso máximo, AC-017 no se puede verificar: una solicitud puede expirar hasta un día después de las 168 horas.

## Opciones (si existen)
1. Aceptar hasta 24 h de retraso y escribirlo en la SPEC.
2. Mover la expiración al cron externo de cada minuto (retraso ≤ 1 min).

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 2: el cron de cada minuto ya existe y hace el AC verificable.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E98): La expiración de solicitudes a los 7 días la revisa el cron externo de cada minuto (retraso de 1 minuto como máximo), no el cron diario (modifica DEC-E79).
