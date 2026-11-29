/** Los servicios de los módulos que usan el bot y la API, armados con los mismos puertos. */
import { PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj } from '../comunes/contrato';
import { asegurarDueno, perfilDe, suspendidosDe } from '../comunes/perfil';
import { esClienteDe, esPersonal } from '../comunes/acceso';
import { IdentidadServicio } from '../modulos/identidad/identidad.contrato';
import { ConfiguracionServicio } from '../modulos/configuracion/configuracion.contrato';
import { CatalogoServicio } from '../modulos/catalogo/catalogo.contrato';
import { PedidosServicio } from '../modulos/pedidos/pedidos.contrato';
import { DespachoServicio } from '../modulos/despacho/despacho.contrato';
import { SIN_UBICACIONES_CHAT, SeguimientoServicio, UbicacionesChat } from '../modulos/seguimiento/seguimiento.contrato';
import { PrivacidadServicio } from '../modulos/privacidad/privacidad.contrato';
import { PedidosNegocioServicio } from '../modulos/pedidos-negocio/pedidos-negocio.contrato';
import { ReportesServicio } from '../modulos/reportes/reportes.contrato';
import { SesionesBot } from './sesiones';

export interface Servicios {
  identidad: IdentidadServicio;
  configuracion: ConfiguracionServicio;
  catalogo: CatalogoServicio;
  pedidos: PedidosServicio;
  despacho: DespachoServicio;
  seguimiento: SeguimientoServicio;
  privacidad: PrivacidadServicio;
  pedidosNegocio: PedidosNegocioServicio;
  reportes: ReportesServicio;
  sesiones: SesionesBot;
  perfil: (telegramId: string) => ReturnType<typeof perfilDe>;
  suspendidos: (telegramId: string) => ReturnType<typeof suspendidosDe>;
  asegurarDueno: (telegramId: string, nombreCuenta: string) => Promise<void>;
  /** Huella del menú de Telegram ya enviado a la persona (bot/comandos.ts). */
  menuHuella: { leer: (telegramId: string) => Promise<string | null>; guardar: (telegramId: string, huella: string) => Promise<void> };
  /** Cliente o personal del negocio (para datos de consulta como barrios y formas de pago). */
  esDelNegocio: (telegramId: string, negocioId: string) => Promise<boolean>;
  reloj: Reloj;
  registro: Registro;
}

export function armarServicios(
  prisma: PrismaClient, notificador: Notificador, reloj: Reloj, registro: Registro, ubicaciones: UbicacionesChat = SIN_UBICACIONES_CHAT,
): Servicios {
  return {
    identidad: new IdentidadServicio(prisma, notificador, reloj, registro),
    configuracion: new ConfiguracionServicio(prisma, notificador, reloj, registro),
    catalogo: new CatalogoServicio(prisma, notificador, registro),
    pedidos: new PedidosServicio(prisma, notificador, reloj, registro),
    despacho: new DespachoServicio(prisma, notificador, reloj, registro),
    seguimiento: new SeguimientoServicio(prisma, notificador, reloj, registro, ubicaciones),
    privacidad: new PrivacidadServicio(prisma, notificador, reloj, registro),
    pedidosNegocio: new PedidosNegocioServicio(prisma, notificador, reloj, registro),
    reportes: new ReportesServicio(prisma, reloj, registro),
    sesiones: new SesionesBot(prisma, reloj),
    perfil: (telegramId) => perfilDe(prisma, telegramId),
    suspendidos: (telegramId) => suspendidosDe(prisma, telegramId),
    asegurarDueno: (telegramId, nombreCuenta) => asegurarDueno(prisma, telegramId, nombreCuenta),
    menuHuella: {
      leer: async (telegramId) => (await prisma.usuario.findUnique({ where: { telegramId }, select: { menuHuella: true } }))?.menuHuella ?? null,
      guardar: async (telegramId, huella) => {
        await prisma.usuario.updateMany({ where: { telegramId }, data: { menuHuella: huella } });
      },
    },
    esDelNegocio: async (telegramId, negocioId) => (await esClienteDe(prisma, telegramId, negocioId)) || (await esPersonal(prisma, telegramId, negocioId)),
    reloj,
    registro,
  };
}
