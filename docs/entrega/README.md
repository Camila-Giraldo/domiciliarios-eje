# Entrega final — Domiciliarios Eje

Ingeniería de Software III, Universidad de Caldas. Aplicativo 1, proyecto individual guiado por especificaciones (SDD).
Fecha de corte: 2026-12-03.

Domiciliarios Eje es una herramienta para que cada negocio administre sus propios pedidos a domicilio desde Telegram:
el cliente pide por el bot o por una Mini App, el negocio confirma y despacha, el domiciliario sale con su ubicación en
tiempo real y el cliente sigue la entrega en un mapa y confirma que la recibió.

## Dónde está cada entregable

| Entregable pedido en el enunciado | Documento | Fuente completa en el repositorio |
|---|---|---|
| Especificación funcional y criterios de aceptación | [01-especificacion-funcional.md](01-especificacion-funcional.md) | `agentes-ia/salidas/specification-agent/aprobadas/` (9 SPEC), `docs/mvp.md`, `docs/historias/` |
| Especificación técnica y arquitectura | [02-arquitectura.md](02-arquitectura.md) | `agentes-ia/salidas/architecture-agent/aprobadas/ARQ-001_v2.1.md`, `docs/arquitectura/propuesta-tecnologica.md` |
| Modelo de datos y componentes | [03-modelo-de-datos-y-componentes.md](03-modelo-de-datos-y-componentes.md) | `apps/api/prisma/schema.prisma`, `apps/api/src/`, `apps/miniapp/src/` |
| Evidencias de uso de los agentes | [04-evidencias-agentes.md](04-evidencias-agentes.md) | `docs/evidencias-ia.md` (130 filas), `agentes-ia/` |
| Código fuente organizado y ejecutable | [07-documentacion-tecnica.md](07-documentacion-tecnica.md) | `apps/api` (NestJS + grammY + Prisma), `apps/miniapp` (React + Vite) |
| Plan y evidencias de pruebas funcionales | [05-plan-y-evidencias-de-pruebas.md](05-plan-y-evidencias-de-pruebas.md) | `qa/casos/`, `qa/trazabilidad.md`, `qa/ejecuciones/`, `qa/revision/` |
| Manual breve de uso | [06-manual-de-uso.md](06-manual-de-uso.md) | `docs/entrega/img/` (pantallazos reales) |
| Documentación técnica | [07-documentacion-tecnica.md](07-documentacion-tecnica.md) | `apps/api/.env.example`, `apps/api/vercel.json` |
| Demostración de los flujos principales | [08-guion-demostracion.md](08-guion-demostracion.md) | Presentación `Domiciliarios-Eje-sustentacion.pptx` |

Cada documento tiene su versión en PDF en `docs/entrega/pdf/`.

## Sistema publicado

- Bot de Telegram: [@domi_eje_bot](https://t.me/domi_eje_bot).
- Mini App: <https://domiciliarios-eje-miniapp.vercel.app> (se abre desde el bot; fuera de Telegram no tiene sesión).
- API y webhook: proyecto `domiciliarios-eje-api` en Vercel (plan Hobby gratuito).
- Base de datos: PostgreSQL en Supabase Free.

## Cifras de la entrega

| Elemento | Cantidad |
|---|---|
| Historias de usuario (6 épicas) | 50 |
| SPEC aprobadas | 9 (165 RF, 107 reglas de negocio, 209 criterios de aceptación) |
| Decisiones de la estudiante registradas | 131 (DEC-E01 a DEC-E131) |
| Requisitos del MVP | 29 (REQ-001 a REQ-029) en 7 incrementos |
| Casos de prueba diseñados | 244 (TC-001 a TC-244), todos en verde |
| Pruebas automatizadas | 306 de API (Jest + Testcontainers) y 23 de la Mini App (Playwright) |
| Filas de evidencia de uso de agentes | 130 |
