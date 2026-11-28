/** Arranque local: `npm run start` con las variables de entorno de .env.example. */
import 'reflect-metadata';
import { crearAplicacion } from './http/aplicacion';

async function arrancar() {
  const app = await crearAplicacion();
  const puerto = Number(process.env.PORT ?? 3000);
  await app.listen(puerto);
  console.log(JSON.stringify({ nivel: 'info', mensaje: 'API escuchando', puerto }));
}

void arrancar();
