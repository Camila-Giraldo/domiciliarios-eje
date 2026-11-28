/**
 * Textos de las autorizaciones (borrador docs/legal/avisos-de-privacidad.md v0.1, DEC-E36 a DEC-E39, DEC-E77, DEC-E81).
 * Los datos de la plataforma como Responsable vienen de las variables PLATAFORMA_* (ver .env.example).
 */

export const VERSION_TEXTOS = 'v1';

const DERECHOS =
  'Tus derechos: conocer, actualizar y rectificar tus datos; pedir prueba de esta autorización; saber cómo se usan; ' +
  'revocar la autorización o pedir su supresión cuando no exista un deber legal o contractual de conservarlos; y presentar ' +
  'quejas ante la Superintendencia de Industria y Comercio (Ley 1581 de 2012, art. 8). Puedes ejercerlos con /privacidad.';

const EDAD = 'Al aceptar declaras que eres mayor de 18 años; el servicio es solo para mayores de edad.';

/**
 * Identificación de la plataforma como Responsable (Decreto 1377 art. 12). Se lee del entorno (.env local y Vercel)
 * para no dejar datos de contacto personales en el repositorio; sin configurar, el texto muestra el campo pendiente.
 */
const PLATAFORMA = {
  razonSocial: process.env.PLATAFORMA_RAZON_SOCIAL?.trim() || '[Razón social de la plataforma]',
  ciudad: process.env.PLATAFORMA_CIUDAD?.trim() || '[ciudad]',
  correo: process.env.PLATAFORMA_CORREO_PRIVACIDAD?.trim() || '[correo de privacidad]',
  telefono: process.env.PLATAFORMA_TELEFONO?.trim() || '[teléfono]',
};

export const TEXTO_GENERAL_PLATAFORMA =
  `Tratamiento de tus datos personales. ${PLATAFORMA.razonSocial}, con domicilio en ${PLATAFORMA.ciudad}, correo ${PLATAFORMA.correo} ` +
  `y teléfono ${PLATAFORMA.telefono}, es responsable de tus datos. Qué datos: identificador y nombre de tu cuenta de Telegram, el teléfono que ` +
  'compartas con el botón de Telegram y los datos que registres en la plataforma. Para qué: crear y administrar tu cuenta, verificar ' +
  'tu identidad, gestionar tu vinculación y enviarte avisos del servicio. No los usamos para publicidad ni los vendemos. ' +
  `${DERECHOS} Cuánto tiempo: mientras dure tu relación con la plataforma y 1 año después (DEC-E87). ${EDAD}`;

export const TEXTO_TERMINOS_Y_TRANSMISION =
  'Términos del servicio y acuerdo de transmisión de datos. Al registrar tu negocio aceptas los términos del servicio. Tu negocio será ' +
  'responsable de los datos personales de sus clientes y Domiciliarios Eje los tratará por cuenta de tu negocio, solo para gestionar ' +
  'sus pedidos, con medidas de seguridad y confidencialidad, conforme a los artículos 24 y 25 del Decreto 1377 de 2013. Debes indicar ' +
  `un correo de atención para que tus clientes ejerzan sus derechos. ${EDAD}`;

export const TEXTO_UBICACION_DOMICILIARIO =
  'Uso de tu ubicación. Para pasar un pedido a «en camino» debes compartir tu ubicación en tiempo real de Telegram. Cuándo: solo desde ' +
  'que pasas un pedido a «en camino» hasta que lo entregas o registras una novedad. Quién la ve: el administrador y los empleados de tu ' +
  'negocio y el cliente de ese pedido, en la Mini App y en sus chats de Telegram; el servicio de mapas recibe tu posición y el punto de ' +
  'entrega para dibujar la ruta. Qué guardamos: el recorrido de cada pedido durante 30 días; luego se borra. Puedes revocar este permiso ' +
  `con /privacidad; sin él no podrás llevar pedidos. ${EDAD}`;

export function textoClienteNegocio(nombreComercial: string, correo: string): string {
  return (
    `Tratamiento de tus datos personales. ${nombreComercial} es responsable de tus datos; Domiciliarios Eje los trata por su cuenta ` +
    'para gestionar tus pedidos. Qué datos: identificador y nombre de tu cuenta de Telegram, tu teléfono, tus direcciones de entrega ' +
    'con su barrio, referencias y punto de ubicación, y tus pedidos. Para qué: recibir, preparar y entregar tus pedidos, avisarte su ' +
    'estado y atender reclamos. El domiciliario que lleve tu pedido verá tu nombre, dirección y teléfono solo mientras el pedido esté ' +
    `activo. ${DERECHOS} También puedes escribir a ${correo}. Cuánto tiempo: mientras seas cliente y 1 año después de tu último pedido. ${EDAD}`
  );
}
