/**
 * Apoyo de pruebas del módulo identidad: PostgreSQL real en Testcontainers, espías de los puertos
 * y datos sintéticos. Ningún dato personal real.
 */
import { execSync } from 'child_process';
import * as path from 'path';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj } from '../../../comunes/contrato';
import { IdentidadServicio, SolicitudRegistroNegocioCmd, SolicitudVinculacionCmd } from '../identidad.contrato';

export interface Mensaje {
  telegramId: string;
  plantilla: string;
  datos?: Record<string, string>;
}

export class NotificadorEspia implements Notificador {
  mensajes: Mensaje[] = [];
  async enviar(telegramId: string, plantilla: string, datos?: Record<string, string>): Promise<void> {
    this.mensajes.push({ telegramId, plantilla, datos });
  }
  para(telegramId: string): Mensaje[] {
    return this.mensajes.filter((m) => m.telegramId === telegramId);
  }
}

export class RegistroEspia implements Registro {
  lineas: string[] = [];
  info(mensaje: string, contexto?: Record<string, unknown>): void {
    this.lineas.push(mensaje + ' ' + JSON.stringify(contexto ?? {}));
  }
  error(mensaje: string, contexto?: Record<string, unknown>): void {
    this.lineas.push(mensaje + ' ' + JSON.stringify(contexto ?? {}));
  }
}

export class RelojFijo implements Reloj {
  constructor(public momento: Date) {}
  ahora(): Date {
    return this.momento;
  }
  avanzarHoras(h: number): void {
    this.momento = new Date(this.momento.getTime() + h * 3600_000);
  }
  avanzarMinutos(m: number): void {
    this.momento = new Date(this.momento.getTime() + m * 60_000);
  }
}

/** Valores sintéticos que nunca deben aparecer en mensajes a terceros ni en logs. */
export const SENSIBLES = {
  telefonos: ['+573000000001', '+573000000011', '+573000000021'],
  telegramIds: ['900000001', '900000011', '900000021'],
};

export const DUENO = { telegramId: '900000099', nombreCuenta: 'Dueño Prueba' };

export interface Entorno {
  contenedor: StartedPostgreSqlContainer;
  prisma: PrismaClient;
}

export async function levantarBase(): Promise<Entorno> {
  const contenedor = await new PostgreSqlContainer('postgres:16-alpine').start();
  const url = contenedor.getConnectionUri();
  const raiz = path.resolve(__dirname, '../../../..');
  execSync('npx prisma db push --skip-generate --accept-data-loss', {
    cwd: raiz,
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  return { contenedor, prisma };
}

export async function limpiar(prisma: PrismaClient): Promise<void> {
  const tablas: { tablename: string }[] = await prisma.$queryRawUnsafe(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
  );
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(',')} CASCADE`);
  await prisma.usuario.create({ data: { ...DUENO, esDuenoPlataforma: true } });
}

export function crearServicio(prisma: PrismaClient, reloj = new RelojFijo(new Date('2026-12-01T10:00:00-05:00'))) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const servicio = new IdentidadServicio(prisma, notificador, reloj, registro);
  return { servicio, notificador, registro, reloj };
}

export function aceptacion(over: Partial<SolicitudRegistroNegocioCmd['autorizacion']> = {}) {
  return { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1', ...over };
}

export function cmdRegistroNegocio(over: Partial<SolicitudRegistroNegocioCmd> = {}): SolicitudRegistroNegocioCmd {
  return {
    telegramId: '900000001',
    nombreCuenta: 'Solicitante Prueba',
    contacto: { viaBotonNativo: true, telegramIdDelContacto: '900000001', telefono: '+573000000001' },
    autorizacion: aceptacion(),
    aceptaTerminosYTransmision: true,
    negocio: {
      nombreComercial: 'Arepas de Prueba',
      ciudad: 'Manizales',
      direccionFisica: 'Calle Falsa 1-23',
      telefonoContacto: '+576000000001',
      correoHabeasData: 'datos@negocio.prueba',
    },
    ...over,
  };
}

export function cmdVinculacion(codigoAcceso: string, over: Partial<SolicitudVinculacionCmd> = {}): SolicitudVinculacionCmd {
  return {
    telegramId: '900000011',
    nombreCuenta: 'Domiciliario Prueba',
    contacto: { viaBotonNativo: true, telegramIdDelContacto: '900000011', telefono: '+573000000011' },
    codigoAcceso,
    rol: 'DOMICILIARIO',
    autorizacion: aceptacion(),
    consentimientoUbicacion: { acepta: true, versionTexto: 'v1' },
    ...over,
  };
}

/** Crea por la base un negocio activo con su administrador y sus dos accesos (precondición de varios casos). */
export async function negocioActivo(prisma: PrismaClient, nombre = 'Arepas de Prueba', ciudad = 'Manizales', admin = '900000002') {
  const negocio = await prisma.negocio.create({
    data: {
      nombreComercial: nombre,
      nombreNormalizado: nombre.toLowerCase(),
      ciudad,
      direccionFisica: 'Calle Falsa 1-23',
      telefonoContacto: '+576000000001',
      correoHabeasData: 'datos@negocio.prueba',
      accesos: {
        create: [
          { tipo: 'PERSONAL', codigo: `PER-${nombre.length}-${admin}`, enlace: `https://t.me/bot?start=PER-${admin}` },
          { tipo: 'CLIENTE', codigo: `CLI-${nombre.length}-${admin}`, enlace: `https://t.me/bot?start=CLI-${admin}` },
        ],
      },
    },
    include: { accesos: true },
  });
  const usuario = await prisma.usuario.create({ data: { telegramId: admin, nombreCuenta: 'Admin Prueba' } });
  await prisma.vinculacionPersonal.create({ data: { negocioId: negocio.id, usuarioId: usuario.id, rol: 'ADMIN' } });
  const personal = negocio.accesos.find((a) => a.tipo === 'PERSONAL')!;
  const clientes = negocio.accesos.find((a) => a.tipo === 'CLIENTE')!;
  return { negocio, admin, codigoPersonal: personal.codigo, codigoClientes: clientes.codigo };
}
