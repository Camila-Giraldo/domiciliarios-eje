# 7. Documentación técnica

Cómo está organizado el código, cómo ejecutarlo y probarlo, y cómo se publica.

## 7.1. Estructura del repositorio

```text
domiciliarios-eje/
├── CONTEXTO_PROYECTO.md        reglas, dominio y decisiones (fuente de verdad para los agentes)
├── proyecto.json, pipeline.json configuración y estado del flujo SDD
├── orquestador.py, ciclo.py    siguiente paso del flujo y puertas humanas
├── agentes-ia/                 runtime del kit, prompts, skills y salidas de los agentes (SPEC, ARQ, HU)
├── docs/                       MVP, decisiones, evidencias, historias, legal, preguntas, reuniones, entrega
├── qa/                         casos TC, trazabilidad, revisiones S1, ejecuciones y scripts del guardián
└── apps/
    ├── api/                    NestJS 11 + grammY + Prisma 6 (TypeScript)
    │   ├── prisma/schema.prisma
    │   ├── prisma/sql/         cierre de la API pública de Supabase (RLS)
    │   ├── src/modulos/<módulo>/<módulo>.contrato.ts y pruebas/
    │   ├── src/bot/            bot de Telegram: flujos por rol, plantillas, sesiones
    │   ├── src/http/           controladores REST, webhook, cron, seguridad
    │   ├── src/comunes/        inventario, estados, notificador, fechas, textos legales
    │   ├── src/vercel.ts       entrada serverless; src/local.ts: bot local por long polling
    │   └── vercel.json         función, reescritura a /api y cron diario
    └── miniapp/                React 18 + Vite + Mapbox GL (TypeScript)
        ├── src/pantallas/      PedidoCliente, GestionCatalogo, RegistrarPedido, Seguimiento, Consultas
        ├── src/api.ts          cliente tipado de la API
        ├── e2e/                pruebas Playwright con Telegram y la API simulados
        └── captura/            pantallazos para esta documentación: reales y simulación del mapa (no es parte de la suite)
```

## 7.2. Requisitos

- Node.js 22 o superior y npm (probado con Node 24).
- Docker Desktop en ejecución (las pruebas de la API levantan PostgreSQL 16 con Testcontainers).
- Para ejecutar con datos reales: un bot creado con @BotFather, un proyecto de Supabase, un token público de Mapbox.

## 7.3. Variables de entorno

API (`apps/api/.env`, plantilla en `apps/api/.env.example`; nunca se sube a git):

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Supabase, pooler de transacciones (puerto 6543), para la API |
| `DIRECT_URL` | Supabase, pooler de sesión (puerto 5432), solo para crear tablas |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USUARIO` | Bot de Telegram |
| `TELEGRAM_WEBHOOK_SECRETO` | Secreto que Telegram devuelve en cada update (se pasa en `setWebhook`) |
| `CRON_SECRETO` | Cabecera `X-Cron-Secret` del cron externo y `Authorization: Bearer` de Vercel Cron |
| `JWT_SECRETO` | Firma de los tokens de sesión de la Mini App |
| `DUENO_TELEGRAM_ID` | Cuenta del dueño de la plataforma |
| `MINIAPP_ORIGEN`, `MINIAPP_URL` | Dirección de la Mini App (botones del bot y CORS) |
| `PLATAFORMA_RAZON_SOCIAL`, `PLATAFORMA_CIUDAD`, `PLATAFORMA_CORREO_PRIVACIDAD`, `PLATAFORMA_TELEFONO` | Identificación del Responsable en los avisos de privacidad |

Mini App (`apps/miniapp/.env`): `VITE_API_URL` (dirección de la API) y `VITE_MAPBOX_TOKEN` (token público restringido
por URL).

## 7.4. Ejecutar en local

```powershell
cd apps/api
npm install
npx prisma generate
npm run bot:local
```

`bot:local` compila y arranca el bot por *long polling* (sin webhook) con las tareas del cron corriendo en el mismo
proceso; sirve para probar con un celular real sin desplegar.

```powershell
cd apps/miniapp
npm install
npm run dev
```

Crear o actualizar las tablas (usa `DIRECT_URL`) y cerrar la API pública de Supabase:

```powershell
cd apps/api
npx prisma db push
node prisma/sql/aplicar.js cerrar-api-publica.sql
```

## 7.5. Pruebas

```powershell
cd apps/api
npx jest
```

306 pruebas en 27 archivos. Cada módulo tiene `pruebas/integracion.spec.ts` contra PostgreSQL real (Testcontainers) y
archivos por incremento (concurrencia, inventario, confirmación, personal, recorridos). El bot se prueba con updates
simulados de grammY (`src/bot/pruebas/simulador.ts`).

```powershell
cd apps/miniapp
npm run build
npx playwright test
```

23 pruebas de punta a punta sobre la Mini App compilada, con Telegram (`initData`) y la API simulados.

Reglas de QA (ver [05-plan-y-evidencias-de-pruebas.md](05-plan-y-evidencias-de-pruebas.md)): las pruebas se escriben
antes que el código y fallan primero; la implementación no puede modificarlas (lo verifica `qa/scripts/guardian.py`).

## 7.6. Publicación

| Pieza | Dónde | Cómo |
|---|---|---|
| API + webhook + cron diario | Vercel, proyecto `domiciliarios-eje-api` (región `cle1`) | `npx vercel deploy --prod` desde `apps/api`; `vercel-build` compila y arma `api/index.js` |
| Mini App | Vercel, proyecto `domiciliarios-eje-miniapp` | `npx vercel deploy --prod` desde `apps/miniapp` |
| Base de datos | Supabase Free (PostgreSQL) | `prisma db push` con `DIRECT_URL` |
| Webhook del bot | Telegram | `setWebhook` a `https://<api>/api/telegram/webhook` con `secret_token` |
| Cron de cada minuto | cron-job.org | `POST /api/cron/frequent` con `X-Cron-Secret` |
| Cron diario | Vercel Cron | `GET /api/cron/daily` a las 08:00 UTC (`vercel.json`) |

Las variables de entorno se cargan en cada proyecto de Vercel; los secretos nunca están en el repositorio.

## 7.7. Seguridad

- El webhook rechaza updates sin el `secret_token` correcto; los endpoints de cron exigen su secreto.
- La Mini App no confía en el cliente: la API verifica el HMAC del `initData` con el token del bot, emite un JWT de 1 hora
  y cada servicio comprueba de nuevo rol y negocio.
- Supabase: RLS activado en todas las tablas para cerrar la API pública automática; la aplicación entra solo por Prisma.
- Los mensajes del bot salen de plantillas fijas (`bot/plantillas.ts`); los datos del cliente solo se muestran al
  domiciliario mientras el pedido está activo.
