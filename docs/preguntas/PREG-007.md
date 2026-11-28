# PREG-007. ¿Cómo se cuentan los días hábiles de los plazos legales?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-008
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
RF-011 y BR-007 usan «días hábiles» (2, 5, 10 y 15); ninguna regla dice qué días se excluyen.

## Por qué importa
Los AC de plazos no se pueden verificar sin el calendario.

## Opciones (si existen)
1. Lunes a viernes, excluyendo los festivos de la lista de la plataforma (DEC-E41).
2. Lunes a viernes, sin festivos.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1, que es la forma legal en Colombia.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E104): Los días hábiles de los plazos legales son de lunes a viernes, sin los festivos de la lista de la plataforma (DEC-E41).
