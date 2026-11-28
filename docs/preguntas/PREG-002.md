# PREG-002. ¿Se puede eliminar una categoría que tiene productos?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: SPEC-003
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
BR-004 menciona «eliminación/modificación crítica de una categoría», pero ningún RF permite eliminar categorías ni dice qué pasa con sus productos.

## Por qué importa
Define si existe la acción y su caso de error.

## Opciones (si existen)
1. No se eliminan; se renombran o se dejan vacías.
2. Se eliminan solo si están vacías.
3. Se eliminan y sus productos pasan a otra categoría elegida.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 2.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E99): Una categoría del catálogo solo se puede eliminar si no tiene productos; si tiene, el sistema avisa que primero hay que moverlos.
