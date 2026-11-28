# PREG-004. ¿El pin de entrega y el enlace al mapa van en el incremento 1 o en el 3?

Origen: S1 (realizada por el asistente Claude Code)
SPEC: docs/mvp.md
Estado: respondida
Bloquea: no
Fecha: 2026-11-27

## Contexto
SPEC-004 RF-010 (incremento 1) asocia «las coordenadas del pin de ubicación de Telegram como punto de entrega», pero el corte técnico deja RF-018 (pin obligatorio) en el incremento 3; SPEC-006 RF-053 (incremento 1) incluye «el enlace seguro de acceso al mapa en la Mini App», y el mapa es del incremento 3.

## Por qué importa
S2 y S3 diseñan los casos del incremento 1 con estos requisitos.

## Opciones (si existen)
1. Mover el pin (RF-018) al incremento 1 y dejar el enlace al mapa para el 3.
2. Incremento 1 sin pin ni enlace; RF-010 y RF-053 se prueban completos en el 3.

## Propuesta del agente (marcada como PROPUESTA)
PROPUESTA: Opción 1: el pin es barato y el destino queda guardado desde el principio.

## Respuesta del equipo
Respondida por Camila el 2026-11-27 (DEC-E101): El pin de entrega obligatorio (SPEC-004 RF-018) pasa al incremento 1 del MVP; el enlace al mapa de la notificación «en camino» (SPEC-006 RF-053) se agrega en el incremento 3.
