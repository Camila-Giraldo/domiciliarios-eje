# 4. Evidencias de uso de los agentes de IA

Registro completo: `docs/evidencias-ia.md` (130 filas, del 2026-11-19 al 2026-12-03). Cada fila dice **agente, modelo,
tarea, contexto suministrado, resultado y validación de la estudiante**, como pide el enunciado. Las salidas de cada
agente se guardan por estado y versión en `agentes-ia/salidas/`.

## 4.1. Agentes reutilizados del primer proyecto

El kit SDD (`agentes-ia/`) trae un runtime propio: cada agente es un `prompt.md` más un `config.json`, con skills de
procedimiento en `agentes-ia/skills/`. Los agentes de una llamada los ejecuta `agente.py`; los que leen y escriben
archivos, `herramientas.py`, con una política fija de rutas y comandos.

| Agente | Paso del flujo | Uso en este proyecto |
|---|---|---|
| `generador-hu-invest` | Historias de usuario | 6 ejecuciones: 50 HU en 6 épicas |
| `user-story-reviewer` | Revisión de HU contra INVEST | 6 ejecuciones |
| `specification-agent` | SPEC de 17 secciones con preguntas abiertas | 55 filas (borradores, respuestas, cambios y aprobaciones sin modelo) |
| `architecture-agent` | ARQ con drivers, alternativas y ADR; corte técnico del MVP | 5 ejecuciones: ARQ-001 v1 a v2.1 y corte del MVP |
| `qa-s1-revisor-spec` | Revisión estática de cada SPEC | 4 intentos con el kit (ver 4.3) |
| `backend-servicios-api` | Implementación hasta verde | 2 intentos con el kit (ver 4.3) |
| Asistente Claude Code | Ejecutar los agentes, revisar sus salidas, aplicar correcciones elegidas, y hacer S1–S3 y B1–B4 con los prompts y skills de esos agentes | 52 filas, todas con la decisión de la estudiante |

Modelos usados: Gemini 3.5 y 3.7 Flash para HU, SPEC y ARQ; modelos gratuitos de Groq y OpenRouter en los intentos de
S1 y B1; Claude Code como asistente. 25 filas son aprobaciones de la estudiante sin modelo (la versión se congela tal
cual la revisó).

## 4.2. Cómo se validó cada resultado

La regla del proyecto es «la IA propone, la estudiante decide y valida» (contexto §1). En la práctica:

1. **Revisión contra las decisiones.** Cada salida se cruzó con las decisiones DEC-E y el enunciado. Ejemplo: en EPIC-001
   el revisor de HU no corrigió el rol de HU-01 e introdujo la palabra «backend» en 33 criterios; se corrigió a mano
   con las opciones que eligió la estudiante.
2. **Preguntas en vez de suposiciones.** Las SPEC llegan con preguntas abiertas (`OPEN-Q`); la estudiante las respondió
   y cada respuesta quedó como decisión (131 en total, `docs/decisiones.md`).
3. **Resultados descartados.** Se dejan en el registro con el motivo. Ejemplo: la primera SPEC-004 proponía separar el
   catálogo, que ya estaba en SPEC-003; se descartó y se relanzó.
4. **Puertas humanas.** Nada pasa a la siguiente etapa sin aprobación: SPEC y ARQ, MVP (`aprobado_por` en `docs/mvp.md`),
   oráculos de prueba (`qa/oraculos-pendientes.md`) y cada subida a producción.
5. **Reunión con el profesor (2026-11-24).** Las preguntas que la IA no podía resolver se llevaron al profesor; sus
   respuestas cambiaron decisiones (DEC-E66 a DEC-E81) y se reflejaron en nuevas versiones de las SPEC.

## 4.3. Limitaciones encontradas y cómo se resolvieron

| Fecha | Agente | Qué pasó | Decisión |
|---|---|---|---|
| 2026-11-27 | qa-s1-revisor-spec | Un modelo gratis de OpenRouter terminó sin informe; Gemini dio error 400 por un detalle del kit y luego agotó su cuota diaria | El asistente corrigió el kit y, por decisión de la estudiante, hizo S1 siguiendo el prompt y los skills del agente |
| 2026-11-27 | backend-servicios-api | Groq rechazó el primer mensaje por tamaño (13.990 tokens, límite 8.000 por minuto); OpenRouter se detuvo por límite diario y había creado un servicio paralelo en vez de implementar el contrato | La estudiante pidió que el asistente hiciera el desarrollo, sin tocar las pruebas |
| 2026-11-28 | Guardián de QA | `guardian.py verificar` detectó que se modificó un archivo de prueba protegido (`inventario.spec.ts`) durante la implementación | Se escaló, se revisó el diff y se registró la corrección y su causa (dato de prueba mal armado) |

## 4.4. Controles automáticos sobre el trabajo de la IA

- `qa/scripts/guardian.py` (sin modelo): guarda el hash de las pruebas, `qa/` y las SPEC aprobadas antes de
  implementar y falla si alguno cambió o si el código contiene trampas (valores copiados de las pruebas); en modo
  `rojas` comprueba que toda prueba nueva falle primero por «No implementado».
- `qa/scripts/lint_spec.py` (sin modelo): detecta RF o reglas sin AC, AC que no siguen Dado / Cuando / Entonces,
  palabras vagas, límites numéricos sin AC y AC huérfanos.
- `qa/scripts/marcar.py`: avanza el estado del flujo en `pipeline.json` solo con las aprobaciones registradas.

## 4.5. Ejemplo completo de una fila

| Campo | Valor |
|---|---|
| Fecha | 2026-11-19 11:00 |
| Agente y modelo | specification-agent, gemini-3.7-flash |
| Tarea | Respuestas y correcciones del equipo para la SPEC-001 (plazo de 7 días para solicitudes, consentimientos) |
| Contexto | `CONTEXTO_PROYECTO.md`, `SPEC-001_v0.2.md`, `docs/legal/avisos-de-privacidad.md` |
| Resultado | `SPEC-001_v1.0.md` (Candidata) |
| Validación | Se revisó el plazo de 7 días, los consentimientos DEC-E36 a E39, la ubicación del domiciliario (AC-009) y el correo de atención, y que no quedara «backend» en los requisitos. La estudiante aprobó la Candidata. |
