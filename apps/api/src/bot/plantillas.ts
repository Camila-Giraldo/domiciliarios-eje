/**
 * Plantillas fijas del bot (B2). Todos los textos que el bot envía están aquí.
 * Los avisos solo interpolan los datos que el servicio entrega; los servicios ya filtran lo que cada rol puede ver
 * (SPEC-004 AC-024, SPEC-005 TC-110, SPEC-006 TC-120). Sin parse_mode: el texto se envía plano.
 */

export interface Boton {
  texto: string;
  accion: string;
  /** Si se indica, el botón abre la Mini App en esta dirección (HTTPS) en vez de enviar «accion». */
  miniApp?: string;
}

export interface MensajeBot {
  texto: string;
  /** Filas de botones en línea (callback_data = accion). */
  botones?: Boton[][];
}

type Datos = Record<string, string>;

const d = (datos: Datos, clave: string) => datos[clave] ?? '';

/** Avisos que envían los servicios por el puerto Notificador. */
const AVISOS: Record<string, (datos: Datos) => MensajeBot> = {
  solicitud_negocio_recibida: (x) => ({ texto: `Recibimos la solicitud de registro de ${d(x, 'nombreComercial')}. Te avisaremos cuando la plataforma la revise.` }),
  bienvenida_negocio: (x) => ({
    texto:
      `¡Tu negocio ${d(x, 'nombreComercial')} fue aprobado! Ya eres su administrador.\n\n` +
      `Acceso para tu personal (empleados y domiciliarios): ${d(x, 'enlacePersonal')}\nCódigo: ${d(x, 'codigoPersonal')}\n\n` +
      `Acceso para tus clientes: ${d(x, 'enlaceClientes')}\nCódigo: ${d(x, 'codigoClientes')}\n\n` +
      'Usa /menu para configurar horarios, barrios, formas de pago y el catálogo.',
  }),
  solicitud_negocio_rechazada: (x) => ({ texto: `Tu solicitud de registro de negocio fue rechazada. Motivo: ${d(x, 'motivo')}` }),
  solicitud_vinculacion_recibida: (x) => ({ texto: `Recibimos tu solicitud para unirte a ${d(x, 'negocio')}. El administrador la revisará.` }),
  nueva_solicitud_vinculacion: (x) => ({
    texto: `${d(x, 'nombreCuenta')} pidió unirse a tu negocio como ${d(x, 'rol')}.`,
    botones: [[{ texto: 'Aprobar', accion: `vA:${d(x, 'solicitudId')}` }, { texto: 'Rechazar', accion: `vR:${d(x, 'solicitudId')}` }]],
  }),
  vinculacion_aprobada: (x) => ({ texto: `Tu solicitud fue aprobada: ya eres ${d(x, 'rol')} del negocio. Usa /menu para ver tus opciones.` }),
  vinculacion_rechazada: (x) => ({ texto: `Tu solicitud para unirte al negocio fue rechazada. Motivo: ${d(x, 'motivo')}` }),
  solicitud_expirada: (x) => ({
    texto: x.tipo === 'negocio'
      ? 'Tu solicitud de registro de negocio venció: pasaron 7 días sin respuesta. Puedes enviarla de nuevo.'
      : 'Tu solicitud para unirte al negocio venció: pasaron 7 días sin respuesta. Puedes enviarla de nuevo.',
  }),
  precio_actualizado: (x) => ({ texto: `Listo: ${d(x, 'producto')} ahora cuesta ${d(x, 'precio')}.` }),
  suscripcion_vencida: (x) => ({
    texto: `La suscripción de tu negocio quedó vencida: no recibirá pedidos nuevos. Se cancelaron ${d(x, 'cancelados')} pedidos que aún no habían salido.`,
  }),
  pedido_cancelado: (x) => ({ texto: `El pedido ${d(x, 'pedido')} fue cancelado (${d(x, 'motivo')}).` }),
  servicio_cancelado: (x) => ({ texto: `El servicio ${d(x, 'pedido')} fue cancelado (${d(x, 'motivo')}); ya no está a tu cargo.` }),
  pedido_listo: (x) => ({ texto: `El pedido ${d(x, 'pedido')} está listo para recoger.` }),
  pedido_listo_cliente: (x) => ({ texto: `Tu pedido ${d(x, 'pedido')} está listo y espera al domiciliario.` }),
  asignacion_nueva: (x) => ({
    texto: `Te asignaron el pedido ${d(x, 'pedido')}. Tienes ${d(x, 'minutos')} minutos para aceptar o rechazar.`,
    botones: [[{ texto: 'Aceptar', accion: `aA:${d(x, 'asignacionId')}` }, { texto: 'Rechazar', accion: `aR:${d(x, 'asignacionId')}` }]],
  }),
  asignacion_aceptada: (x) => ({ texto: `Aceptaste el pedido ${d(x, 'pedido')}. Míralo en /servicios.` }),
  asignacion_aceptada_personal: (x) => ({ texto: `El domiciliario aceptó el pedido ${d(x, 'pedido')}.` }),
  asignacion_rechazada: (x) => ({ texto: `El domiciliario rechazó el pedido ${d(x, 'pedido')}; volvió a la consola de despacho (/despacho).` }),
  asignacion_expirada: (x) => ({ texto: `El domiciliario no respondió en 3 minutos el pedido ${d(x, 'pedido')}; volvió a la consola de despacho (/despacho).` }),
  asignacion_expirada_domiciliario: (x) => ({ texto: `Pasaron los 3 minutos para responder el pedido ${d(x, 'pedido')}; se asignará a otra persona.` }),
  pedido_recogido: (x) => ({ texto: `El domiciliario recogió el pedido ${d(x, 'pedido')}.` }),
  pedido_nuevo: (x) => ({
    texto: `Pedido nuevo ${d(x, 'pedido')} por ${d(x, 'total')}.`,
    botones: [[{ texto: 'Confirmar', accion: `pC:${d(x, 'pedidoId')}` }, { texto: 'Rechazar', accion: `pR:${d(x, 'pedidoId')}` }]],
  }),
  pedido_recibido: (x) => ({ texto: `Recibimos tu pedido ${d(x, 'pedido')} por ${d(x, 'total')}. Te avisaremos cuando el negocio lo confirme.` }),
  pedido_confirmado: (x) => ({ texto: `El negocio confirmó tu pedido ${d(x, 'pedido')} y lo está preparando. Total a pagar: ${d(x, 'total')}.` }),
  pedido_rechazado: (x) => ({ texto: `El negocio no pudo aceptar tu pedido ${d(x, 'pedido')}.` }),
  pedido_en_camino: (x) => {
    const url = urlMiniApp({ negocio: d(x, 'negocioId'), modo: 'cliente', pedido: d(x, 'pedidoId') });
    return {
      texto: `Tu pedido ${d(x, 'pedido')} va en camino.${url ? ' Míralo en el mapa:' : ''}`,
      botones: url && x.pedidoId ? [[{ texto: 'Ver en el mapa', accion: 'miniapp', miniApp: url }]] : undefined,
    };
  },
  pedido_en_camino_personal: (x) => ({ texto: `El pedido ${d(x, 'pedido')} salió en camino.` }),
  pedido_entregado: (x) => ({ texto: `Tu pedido ${d(x, 'pedido')} fue entregado. ¡Gracias!` }),
  pedido_entregado_personal: (x) => ({ texto: `El pedido ${d(x, 'pedido')} fue entregado. Cobro confirmado: ${d(x, 'cobrado')}.` }),
  pedido_con_novedad: (x) => ({ texto: `Novedad en el pedido ${d(x, 'pedido')}: ${d(x, 'novedad')}.` }),
  pedido_con_novedad_cliente: (x) => ({ texto: `Hubo una novedad con la entrega de tu pedido ${d(x, 'pedido')}; el negocio se comunicará contigo.` }),
  senal_perdida: (x) => {
    const url = urlMiniApp({ negocio: d(x, 'negocioId'), modo: 'personal', vista: 'monitoreo' });
    return {
      texto: `El domiciliario del pedido ${d(x, 'pedido')} dejó de enviar su ubicación (última a las ${d(x, 'hora')}). El pedido sigue en camino.`,
      botones: url && x.negocioId ? [[{ texto: 'Ver mapa de domiciliarios', accion: 'miniapp', miniApp: url }]] : undefined,
    };
  },
  senal_recuperada: (x) => ({ texto: `Volvió la ubicación del domiciliario del pedido ${d(x, 'pedido')}.` }),
  reactivar_ubicacion: (x) => ({
    texto: `Tu ubicación en tiempo real del pedido ${d(x, 'pedido')} se detuvo o no llega hace 2 minutos. Vuelve a compartirla: clip (Adjuntar) → Ubicación → «Compartir mi ubicación en tiempo real».`,
  }),
  domiciliario_disponible: () => ({ texto: 'Un domiciliario de tu negocio quedó disponible.' }),
  domiciliario_no_disponible: (x) => ({
    texto: x.liberados && x.liberados !== '0'
      ? `Un domiciliario quedó no disponible; volvieron a la consola los pedidos ${d(x, 'pedidos')} (/despacho).`
      : 'Un domiciliario de tu negocio quedó no disponible.',
  }),
  // ---- Privacidad (SPEC-008) ----
  tramite_recibido: (x) => ({
    texto:
      `Recibimos tu ${d(x, 'tipo')}. Código de trámite: ${d(x, 'codigo')}.\n` +
      `Te responderemos a más tardar el ${d(x, 'fechaLimite')} (${d(x, 'dias')} días hábiles, prorrogables por ${d(x, 'prorroga')}).` +
      (x.diferida === 'sí' ? '\nComo tienes un pedido o servicio en curso, la supresión o revocación se aplicará cuando termine.' : ''),
  }),
  tramite_nuevo: (x) => ({
    texto: `Nuevo trámite de datos personales ${d(x, 'codigo')}: ${d(x, 'tipo')}.\n«${d(x, 'descripcion')}»\nFecha límite de respuesta: ${d(x, 'fechaLimite')}.`,
    botones: x.tramiteId ? [[{ texto: 'Ver trámite', accion: `yV:${d(x, 'tramiteId')}` }]] : undefined,
  }),
  tramite_subsanacion: (x) => ({
    texto:
      `Tu reclamo ${d(x, 'codigo')} está incompleto: ${d(x, 'motivo')}.\n` +
      `Complétalo con /privacidad → Mis trámites. Si no lo completas antes del ${d(x, 'desistimiento')} (2 meses), se entenderá que desististe.`,
  }),
  tramite_subsanado: (x) => ({ texto: `El titular completó el reclamo ${d(x, 'codigo')}; sigue en trámite.` }),
  tramite_prorroga: (x) => ({ texto: `Tu trámite ${d(x, 'codigo')} se prorrogó: ${d(x, 'motivo')}. Nueva fecha límite de respuesta: ${d(x, 'fechaLimite')}.` }),
  tramite_respondido: (x) => ({ texto: `Respuesta a tu consulta ${d(x, 'codigo')}:\n${d(x, 'respuesta')}` }),
  tramite_resuelto: (x) => ({ texto: `Tu reclamo ${d(x, 'codigo')} fue aprobado y ya se aplicó la ${d(x, 'objeto')}.` }),
  tramite_aprobado_diferido: (x) => ({
    texto: `Tu reclamo ${d(x, 'codigo')} fue aprobado. Como tienes un pedido o servicio en curso, la ${d(x, 'objeto')} se aplicará cuando termine.`,
  }),
  tramite_negado: (x) => ({ texto: `Tu reclamo ${d(x, 'codigo')} fue negado. Motivo: ${d(x, 'motivo')}.\n${d(x, 'sic')}` }),
  tramite_desistido: (x) => ({ texto: `Tu reclamo ${d(x, 'codigo')} se cerró por desistimiento: pasaron 2 meses sin que lo completaras.` }),
  // Incremento 4: gestión de personal (SPEC-001 REQ-016) y pedidos del negocio (SPEC-009 REQ-015).
  personal_suspendido: (x) => ({
    texto: `Tu acceso en ${d(x, 'negocio')} fue suspendido. Motivo: ${d(x, 'motivo')}\nPuedes seguir usando /privacidad para tus datos.`,
  }),
  personal_eliminado: (x) => ({
    texto: `Ya no haces parte del personal de ${d(x, 'negocio')}. Motivo: ${d(x, 'motivo')}\nPuedes seguir usando /privacidad para tus datos.`,
  }),
  personal_reactivado: (x) => ({ texto: `Tu acceso en ${d(x, 'negocio')} fue reactivado. Usa /menu para ver tus opciones.` }),
  pedido_liberado: (x) => ({
    texto: `El pedido ${d(x, 'pedido')} quedó sin domiciliario porque el que tenía asignado fue desvinculado. Asígnalo de nuevo en /despacho.`,
  }),
  confirmar_recibido: (x) => ({
    texto: `El domiciliario indicó que entregó tu pedido ${d(x, 'pedido')}${d(x, 'cobrado') ? ` y cobró ${d(x, 'cobrado')}` : ''}. ¿Lo recibiste?`,
    botones: x.pedidoId ? [[{ texto: 'Sí, lo recibí', accion: `qR:${x.pedidoId}` }, { texto: 'No lo recibí', accion: `qN:${x.pedidoId}` }]] : undefined,
  }),
  reclamo_no_recibido: (x) => ({
    texto: `El cliente del pedido ${d(x, 'pedido')} dice que no recibió el pedido. Lo marcó entregado ${d(x, 'domiciliario')} a las ${d(x, 'hora')}. Resuélvelo con el cliente y el domiciliario.`,
  }),
  pedido_registrado_negocio: (x) => ({
    texto: `El negocio registró tu pedido ${d(x, 'pedido')} por ${d(x, 'total')} y lo está preparando. Te avisaremos de cada cambio.`,
  }),
};

/**
 * Dirección HTTPS de la Mini App con sus parámetros (MINIAPP_URL). Sin la variable, o con algún parámetro vacío, no hay
 * botón: el bot sigue funcionando solo por chat.
 */
export function urlMiniApp(parametros: Record<string, string>): string | null {
  const base = process.env.MINIAPP_URL?.trim();
  if (!base || !base.startsWith('https://') || Object.values(parametros).some((v) => !v)) return null;
  const url = new URL(base);
  for (const [k, v] of Object.entries(parametros)) url.searchParams.set(k, v);
  return url.toString();
}

export function aviso(plantilla: string, datos: Datos = {}): MensajeBot | null {
  const f = AVISOS[plantilla];
  return f ? f(datos) : null;
}

export function plantillasDeAviso(): string[] {
  return Object.keys(AVISOS);
}

/** Textos de la conversación. */
export const T = {
  generico: 'No entendí ese mensaje. Usa /menu para ver tus opciones.',
  error: 'Algo salió mal. Intenta de nuevo en un momento o usa /menu.',
  cancelado: 'Listo, cancelé lo que estabas haciendo. Usa /menu para empezar de nuevo.',
  sinMenu:
    'Hola. Para pedir a un negocio entra con el enlace o el código que te dio. ' +
    'Si quieres registrar tu negocio en la plataforma, usa /registrar_negocio.',
  codigoInvalido: 'Ese enlace o código no corresponde a ningún negocio.',
  aceptar: 'Declaro que soy mayor de 18 años y acepto',
  noAcepto: 'No acepto',
  noAceptado: 'Sin tu aceptación no podemos continuar. Puedes volver a empezar cuando quieras con /menu.',
  pedirContacto: 'Por último, comparte tu número con el botón «Compartir mi teléfono». No escribas el número a mano.',
  botonContacto: 'Compartir mi teléfono',
  botonUbicacion: 'Enviar punto de entrega',
  si: 'Sí, confirmo',
  no: 'No',
  hecho: 'Listo.',
  sinCambios: 'Listo, no hice ningún cambio.',
  // Registro del negocio (SPEC-001 REQ-001)
  pedirNombreNegocio: 'Escribe el nombre comercial de tu negocio.',
  pedirCiudad: 'Escribe la ciudad del negocio.',
  pedirDireccionNegocio: 'Escribe la dirección física del negocio.',
  pedirTelefonoNegocio: 'Escribe el teléfono de contacto del negocio (el que verán tus clientes en los avisos de privacidad).',
  pedirCorreo: 'Escribe el correo donde tus clientes pueden ejercer sus derechos sobre sus datos.',
  // Vinculación (SPEC-001 REQ-002)
  elegirRol: 'Vas a unirte al negocio. ¿Cuál será tu papel?',
  rolEmpleado: 'Empleado',
  rolDomiciliario: 'Domiciliario',
  pedirMotivo: 'Escribe el motivo del rechazo (lo verá la persona).',
  pedirCantidad: '¿Cuántas unidades hay disponibles para vender? Escribe un número entero (por ejemplo 12).',
  pedirMotivoPersonal: 'Escribe el motivo (lo verá la persona; hasta 300 caracteres).',
  accesoSuspendido: 'Tu acceso como personal del negocio está suspendido; no puedes usar esta opción. Puedes seguir usando /privacidad para tus datos.',
  // Pedido del cliente (SPEC-004)
  catalogoVacio: 'El negocio aún no tiene productos disponibles.',
  carritoVacio: 'Tu carrito está vacío. Toca un producto para agregarlo.',
  elegirZona: '¿A qué barrio llevamos el pedido?',
  pedirDireccion: 'Escribe la dirección de entrega.',
  pedirReferencias: 'Escribe referencias para encontrar el lugar (por ejemplo, «casa azul»), o toca Omitir.',
  omitir: 'Omitir',
  pedirPin: 'Toca «Enviar punto de entrega» para compartir la ubicación exacta con Telegram.',
  pedirPinMiniApp: 'Tu pedido está casi listo. Toca «Enviar punto de entrega» para compartir la ubicación exacta; después verás el resumen para confirmar.',
  abrirMiniApp: 'Abrir catálogo',
  fotoGuardadaMiniApp: 'Foto de producto guardada desde la Mini App.',
  elegirPago: '¿Cómo vas a pagar?',
  enviarPedido: 'Enviar pedido',
  posibleDuplicado: 'Hace menos de 5 minutos enviaste un pedido igual. ¿Quieres enviar este también?',
  siEnviarOtro: 'Sí, enviar otro',
  noDescartar: 'No, descartar',
  descartado: 'Descartamos este pedido; el anterior sigue en curso.',
  sinPedidos: 'No tienes pedidos en curso.',
  // Domiciliario (SPEC-005, SPEC-006)
  sinServicios: 'No tienes servicios a cargo.',
  elegirNovedad: '¿Qué pasó con la entrega?',
  pedirTextoNovedad: 'Escribe brevemente qué pasó.',
  cobradoPregunta: 'Este pedido se cobra al entregar. ¿Ya cobraste?',
  siCobre: 'Sí, cobré',
  ubicacionRecibida: 'Recibí tu ubicación en tiempo real.',
  ubicacionNoEnVivo: 'Recibí una ubicación fija, no en tiempo real. Para salir con un pedido, desde el celular toca el clip (Adjuntar) → Ubicación → «Compartir mi ubicación en tiempo real» y elige el tiempo (por ejemplo 1 hora).',
  // DEC-E116: aviso obligatorio de Mapbox al usar su API de rutas.
  avisoRutas: 'Las indicaciones de ruta no reemplazan la información de la vía: respeta siempre las señales y las normas de tránsito.',
};

export const NOVEDADES: { tipo: 'CLIENTE_AUSENTE' | 'DIRECCION_NO_ENCONTRADA' | 'CLIENTE_RECHAZA' | 'OTRO'; texto: string }[] = [
  { tipo: 'CLIENTE_AUSENTE', texto: 'Cliente ausente' },
  { tipo: 'DIRECCION_NO_ENCONTRADA', texto: 'Dirección no encontrada' },
  { tipo: 'CLIENTE_RECHAZA', texto: 'Cliente rechaza el pedido' },
  { tipo: 'OTRO', texto: 'Otro motivo' },
];

export const AYUDA_ADMIN =
  'Opciones del administrador:\n' +
  '/pedidos — pedidos en curso\n/despacho — pedidos sin domiciliario y carga de cada uno\n' +
  '/solicitudes — solicitudes de personal\n/personal — suspender, eliminar o reactivar personal\n/accesos — enlaces y códigos del negocio\n' +
  '/registrar_pedido — registrar un pedido que llegó por otro canal\n/historial — historial y trazabilidad\n/reportes — reportes por estado, zona y ventas\n' +
  '/catalogo — productos · /categoria_nueva Nombre · /producto_nuevo\n' +
  '/tope 3 — pedidos simultáneos por domiciliario (1 a 7)\n' +
  '/zona_nueva Barrio, 5000 · /zonas\n' +
  '/horario lun a vie 08:00-20:00 (o «cerrado»; también «todos») · /festivos · /horario_festivo 2026-12-08 10:00-14:00\n' +
  '/pago efectivo Efectivo (efectivo, transferencia o datafono) · /minimo 10000\n' +
  '/datos — dirección, teléfono y nombre del negocio\n' +
  '/consulta_estado activar o desactivar — «ver estado» para tus clientes\n' +
  '/privacidad — tus datos y los trámites de datos de tus clientes';

export const AYUDA_EMPLEADO =
  'Opciones del empleado:\n/pedidos — pedidos en curso\n/despacho — pedidos sin domiciliario\n/registrar_pedido — registrar un pedido que llegó por otro canal\n/historial — historial y trazabilidad\n/catalogo — productos · /categoria_nueva Nombre · /producto_nuevo\n' +
  '/privacidad — tus datos, consultas y reclamos';

export const AYUDA_DOMICILIARIO =
  'Opciones del domiciliario:\n/servicios — tus pedidos a cargo\n/disponible · /no_disponible\n' +
  'Para salir con un pedido comparte tu ubicación en tiempo real con el bot.\n/privacidad — tus datos, consultas y reclamos';

export const AYUDA_DUENO =
  'Opciones del dueño de la plataforma:\n/negocios_pendientes — solicitudes de negocio\n/suscripciones — estado de cada negocio\n/festivo 2026-12-08 Inmaculada Concepción\n' +
  '/privacidad — trámites de datos del personal';

export const AYUDA_CLIENTE =
  'Opciones del cliente:\n/pedir — hacer un pedido\n/mis_pedidos — pedidos en curso\n/ver_estado — estado de tus pedidos\n/privacidad — tus datos, consultas y reclamos';
