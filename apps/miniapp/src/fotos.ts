/**
 * Reduce la foto en el celular antes de subirla (DEC-E111): lado mayor de 1280 px, JPEG al 85 %.
 * Así pesa unos cientos de KB y cabe en el límite de la API; la foto original no sale del celular.
 */
const LADO_MAXIMO = 1280;
const CALIDAD = 0.85;

export interface FotoReducida {
  /** JPEG en base64, sin el prefijo «data:». */
  base64: string;
  /** Dirección para mostrar la vista previa antes de confirmar. */
  vistaPrevia: string;
}

function cargar(archivo: File): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolver(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error('No se pudo leer la foto. Elige una imagen JPG o PNG.'));
    };
    img.src = url;
  });
}

export async function reducirFoto(archivo: File): Promise<FotoReducida> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige una foto (imagen JPG o PNG).');
  const img = await cargar(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight));
  const ancho = Math.max(1, Math.round(img.naturalWidth * escala));
  const alto = Math.max(1, Math.round(img.naturalHeight * escala));
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('Tu celular no permitió procesar la foto.');
  ctx.fillStyle = '#ffffff'; // fondo blanco para fotos PNG con transparencia
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(img, 0, 0, ancho, alto);
  const vistaPrevia = lienzo.toDataURL('image/jpeg', CALIDAD);
  return { base64: vistaPrevia.slice(vistaPrevia.indexOf(',') + 1), vistaPrevia };
}
