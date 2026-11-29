/** Entrada de la Mini App: inicia sesión con initData y muestra la pantalla según el papel en el negocio. */
import { useEffect, useRef, useState } from 'react';
import { ErrorApi, Perfil, Sesion, iniciarSesion } from './api';
import { initData, modoInicial, negocioInicial, parametro } from './telegram';
import { Monitoreo, RutaDomiciliario, SeguimientoCliente } from './pantallas/Seguimiento';
import { PedidoCliente } from './pantallas/PedidoCliente';
import { GestionCatalogo } from './pantallas/GestionCatalogo';
import { RegistrarPedido } from './pantallas/RegistrarPedido';
import { Consultas } from './pantallas/Consultas';
import { Aviso, Cargando } from './componentes';

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'listo'; sesion: Sesion; perfil: Perfil };

export function App() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });

  async function entrar(negocioId?: string) {
    setEstado({ tipo: 'cargando' });
    const datos = initData();
    if (!datos) {
      setEstado({ tipo: 'error', mensaje: 'Abre esta pantalla desde el bot de Domiciliarios Eje en Telegram.' });
      return;
    }
    try {
      const modo = modoInicial();
      // Quien tiene varios papeles en el negocio entra con el del botón que tocó (cliente, domiciliario o personal).
      const { sesion, perfil } = await iniciarSesion(datos, negocioId, modo === 'cliente' ? 'CLIENTE' : modo === 'domiciliario' ? 'DOMICILIARIO' : undefined);
      setEstado({ tipo: 'listo', sesion, perfil });
    } catch (e) {
      setEstado({ tipo: 'error', mensaje: e instanceof ErrorApi ? e.message : 'No se pudo conectar. Revisa tu conexión e intenta de nuevo.' });
    }
  }

  // Un solo inicio de sesión al abrir (React en modo estricto ejecuta los efectos dos veces en desarrollo).
  const iniciado = useRef(false);
  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    void entrar(negocioInicial());
  }, []);

  if (estado.tipo === 'cargando') return <Cargando />;
  if (estado.tipo === 'error') return <Aviso texto={estado.mensaje} />;

  const { sesion, perfil } = estado;
  if (!sesion.negocio_id) {
    const opciones = [
      ...perfil.vinculos.map((v) => ({ negocioId: v.negocioId, nombre: v.nombreComercial })),
      ...perfil.clienteDe.map((c) => ({ negocioId: c.negocioId, nombre: c.nombreComercial })),
    ].filter((o, i, todas) => todas.findIndex((x) => x.negocioId === o.negocioId) === i);
    if (!opciones.length) return <Aviso texto="Para pedir, entra primero con el enlace o el código que te dio el negocio en el chat del bot." />;
    return (
      <main className="pantalla">
        <h1>¿Con qué negocio quieres seguir?</h1>
        {opciones.map((o) => (
          <button key={o.negocioId} className="boton bloque" onClick={() => void entrar(o.negocioId)}>{o.nombre}</button>
        ))}
      </main>
    );
  }
  // Incremento 3: pantallas de mapa según el enlace del bot (pedido, vista de monitoreo o ruta).
  const pedido = parametro('pedido');
  if (sesion.rol === 'CLIENTE') return pedido ? <SeguimientoCliente pedidoId={pedido} /> : <PedidoCliente negocioId={sesion.negocio_id} />;
  if (sesion.rol === 'ADMIN' || sesion.rol === 'EMPLEADO') {
    if (parametro('vista') === 'monitoreo') return <Monitoreo negocioId={sesion.negocio_id} />;
    if (parametro('vista') === 'registrar') return <RegistrarPedido negocioId={sesion.negocio_id} />;
    const vista = parametro('vista');
    if (vista === 'historial' || vista === 'reportes') {
      return <Consultas negocioId={sesion.negocio_id} esAdmin={sesion.rol === 'ADMIN'} inicial={vista} />;
    }
    if (pedido) return <SeguimientoCliente pedidoId={pedido} />;
    return <GestionCatalogo negocioId={sesion.negocio_id} />;
  }
  if (pedido) return <RutaDomiciliario pedidoId={pedido} />;
  return <Aviso texto="Tus servicios de domiciliario se manejan en el chat del bot con /servicios." />;
}
