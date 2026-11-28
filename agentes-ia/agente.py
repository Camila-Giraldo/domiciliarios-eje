#!/usr/bin/env python3
import argparse
import importlib.util
import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path

RAIZ_AGENTES = Path(__file__).resolve().parent
CARPETA_AGENTES = RAIZ_AGENTES / "agentes"


def _cargar_proyecto_py():
    """Carga agentes-ia/proyecto.py: todo lo que cambia entre proyectos sale de proyecto.json."""
    spec = importlib.util.spec_from_file_location("proyecto", RAIZ_AGENTES / "proyecto.py")
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


PROYECTO_PY = _cargar_proyecto_py()
RAIZ_PROYECTO = PROYECTO_PY.RAIZ_PROYECTO
PROYECTO = PROYECTO_PY.cargar()
CARPETA_SALIDAS = RAIZ_PROYECTO / PROYECTO["rutas"]["salidas"]

# Proveedores compatibles con la API de OpenAI. La llave de cada uno va en agentes-ia/.env.
PROVEEDORES = {
    "mistral": {"base_url": "https://api.mistral.ai/v1", "variable": "MISTRAL_API_KEY"},
    "gemini": {
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai/",
        "variable": "GEMINI_API_KEY",
    },
    "groq": {"base_url": "https://api.groq.com/openai/v1", "variable": "GROQ_API_KEY"},
    "openrouter": {"base_url": "https://openrouter.ai/api/v1", "variable": "OPENROUTER_API_KEY"},
}
PROVEEDOR_POR_DEFECTO = "gemini"
# Errores ante los que se prueba el siguiente modelo de "modelos_respaldo":
# 429 = cupo agotado; 500, 502, 503 y 504 = modelo saturado o caído.
ESTADOS_CON_RESPALDO = {429, 500, 502, 503, 504}


def cargar_variables_entorno():
    """Carga las llaves de API desde agentes-ia/.env si python-dotenv está instalado."""
    try:
        from dotenv import load_dotenv
    except ImportError:
        return
    load_dotenv(RAIZ_AGENTES / ".env")


def listar_agentes():
    return sorted(
        carpeta.name
        for carpeta in CARPETA_AGENTES.iterdir()
        if carpeta.is_dir() and not carpeta.name.startswith("_")
    )


def cargar_agente(nombre):
    carpeta = CARPETA_AGENTES / nombre
    if not carpeta.is_dir():
        sys.exit(
            f"No existe el agente '{nombre}'. Agentes disponibles: {', '.join(listar_agentes())}"
        )

    config = json.loads((carpeta / "config.json").read_text(encoding="utf-8"))
    config.setdefault("carpeta_salida", f"{PROYECTO['rutas']['salidas']}/{nombre}")
    prompt = (carpeta / "prompt.md").read_text(encoding="utf-8")

    # Los marcadores ({{CONTEXTO_PROYECTO}}, {{STACK}}, {{SKILLS}}...) se reemplazan en cada
    # ejecución con proyecto.json y el archivo de contexto, así que siempre están al día.
    prompt = PROYECTO_PY.reemplazar(prompt, PROYECTO, config.get("skills", []))
    return config, prompt


def construir_mensaje_usuario(peticion, adjuntos):
    partes = [peticion]
    for ruta in adjuntos:
        archivo = Path(ruta)
        if not archivo.is_file():
            sys.exit(f"No se encontró el archivo adjunto: {ruta}")
        partes.append(
            f"---\nArchivo adjunto: {archivo.name}\n\n{archivo.read_text(encoding='utf-8')}"
        )
    return "\n\n".join(partes)


CODIGOS_AGENTE = {
    "qa-s1-revisor-spec": "S1",
    "qa-s2-disenador-casos": "S2",
    "qa-s3-generador-pruebas": "S3",
    "backend-servicios-api": "B1",
    "backend-bot-telegram": "B2",
    "frontend-interfaz-web": "B3",
    "ejecutor-corrector": "B4",
    "qa-r1-humo": "R1",
    "qa-r2-triage": "R2",
    "architecture-agent": "ARQ",
    "specification-agent": "SPEC",
    "generador-hu-invest": "HU",
}


def guardar_resultado(config, nombre_agente, peticion, respuesta):
    carpeta = RAIZ_PROYECTO / config["carpeta_salida"]
    carpeta.mkdir(parents=True, exist_ok=True)

    fecha = datetime.now()
    # Nombre en inglés y en ASCII: etiqueta fija del agente + identificadores de la petición.
    resumen = PROYECTO_PY.nombre_salida(config.get("archivo_salida") or nombre_agente, peticion)
    codigo = config.get("codigo_salida") or CODIGOS_AGENTE.get(nombre_agente, nombre_agente.upper()[:3])
    existentes = [a for a in carpeta.glob(f"{codigo}-*.md")]
    contador = len(existentes) + 1
    archivo = carpeta / f"{codigo}-{contador:03d}_{fecha:%Y%m%d-%H%M}_{resumen}.md"

    encabezado = (
        f"<!--\n"
        f"Agente: {config.get('nombre', nombre_agente)}\n"
        f"Proveedor: {config.get('proveedor_usado') or config.get('proveedor', PROVEEDOR_POR_DEFECTO)}\n"
        f"Modelo: {config['modelo']}\n"
        f"Fecha: {fecha:%Y-%m-%d %H:%M}\n"
        f"Petición: {peticion}\n"
        f"-->\n\n"
    )
    archivo.write_text(encabezado + respuesta + "\n", encoding="utf-8")
    return archivo


# ---------------------------------------------------------------------------
# Organización de salidas por documento (agentes con "organizacion_salida": "spec")
#
# salidas/<agente>/
#   aprobadas/                  solo versiones aprobadas y congeladas
#   borradores/SPEC-001/        borradores y candidatas de cada documento
#   analisis/SPEC-001/          documentos en estado de análisis
#   sin-clasificar/             respuestas sin encabezado de documento
#   registro.md                 una línea por ejecución
# ---------------------------------------------------------------------------
# El prefijo del encabezado lo fija el agente con "prefijo_documento" en config.json
# (SPEC para el Specification Agent, ARQ para el Architecture Agent).
PATRON_ESTADO = re.compile(r"^Estado:\s*(.+?)\s*$", re.M)
PATRON_EPICA = re.compile(r"^Épica:\s*(.+?)\s*$", re.M)
MARCA_INCOMPLETA = "_INCOMPLETA"
# «El equipo aprueba la SPEC-003» o «El equipo aprueba la ARQ-005»: se resuelve sin modelo.
PATRON_APROBACION = re.compile(r"^\s*el\s+equipo\s+aprueba\s+(?:la|el)\s+([A-Z]+-\d{3})\b", re.I)
MODELO_APROBACION = "ninguno (aprobación sin modelo)"
# «El equipo acepta las propuestas de la SPEC-008»: aplica las propuestas del agente sin modelo.
PATRON_ACEPTACION = re.compile(
    r"^\s*el\s+equipo\s+acepta\s+(?:todas\s+)?las\s+propuestas\s+de\s+(?:la|el)\s+([A-Z]+-\d{3})\b", re.I
)
MODELO_ACEPTACION = "ninguno (aceptación de propuestas sin modelo)"
MARCA_PROPUESTA = "[propuesta {id}, pendiente de aceptación]"
MARCA_ACEPTADA = "[propuesta {id}, aceptada por el equipo]"


def leer_encabezado_spec(texto, prefijo="SPEC"):
    """Devuelve (id, nombre, version, estado) o None si la respuesta no tiene encabezado."""
    patron = re.compile(
        rf"^#\s*({re.escape(prefijo)}-\d{{3}})\.\s*(.+?)\s*-\s*Versi[oó]n\s*(\d+\.\d+)\s*$", re.M
    )
    encabezado = patron.search(texto)
    if not encabezado:
        return None
    estado = PATRON_ESTADO.search(texto)
    return (
        encabezado.group(1),
        encabezado.group(2),
        encabezado.group(3),
        estado.group(1) if estado else "Desconocido",
    )


def relativa(ruta):
    """Ruta relativa a la raíz del proyecto; se queda absoluta si está fuera."""
    try:
        return Path(ruta).relative_to(RAIZ_PROYECTO)
    except ValueError:
        return Path(ruta)


def clave_version(ruta):
    """Ordena archivos SPEC-001_v1.10.md por versión numérica, no alfabética."""
    coincidencia = re.search(r"_v(\d+)\.(\d+)", ruta.name)
    return (int(coincidencia.group(1)), int(coincidencia.group(2))) if coincidencia else (-1, -1)


def ruta_libre(ruta):
    """Si el archivo ya existe, agrega _2, _3... para no sobrescribir."""
    if not ruta.exists():
        return ruta
    contador = 2
    while True:
        candidata = ruta.with_name(f"{ruta.stem}_{contador}{ruta.suffix}")
        if not candidata.exists():
            return candidata
        contador += 1


def ultima_version_spec(config, id_spec):
    """Busca la última versión completa de un documento: aprobada, en análisis o en borrador."""
    base = RAIZ_PROYECTO / config["carpeta_salida"]
    archivos = list((base / "borradores" / id_spec).glob(f"{id_spec}_v*.md"))
    archivos += list((base / "aprobadas").glob(f"{id_spec}_v*.md"))
    archivos += list((base / "analisis" / id_spec).glob(f"{id_spec}_v*.md"))
    completos = [a for a in archivos if MARCA_INCOMPLETA not in a.name]
    if not completos:
        sys.exit(f"No hay versiones guardadas de {id_spec} en {relativa(base)}.")
    # A igual versión, prefiere la aprobada sobre la candidata.
    return max(completos, key=lambda a: (clave_version(a), "aprobadas" in a.parts))


def guardar_spec(config, nombre_agente, peticion, respuesta, modelo, cortada):
    base = RAIZ_PROYECTO / config["carpeta_salida"]
    prefijo = config.get("prefijo_documento", "SPEC")
    fecha = datetime.now()
    datos = leer_encabezado_spec(respuesta, prefijo)

    if datos is None:
        # Respuesta sin encabezado (por ejemplo, una propuesta de división).
        carpeta = base / "sin-clasificar"
        nombre = f"{fecha:%Y%m%d-%H%M}_sin-clasificar.md"
        id_spec, version, estado = "-", "-", "Sin encabezado de SPEC"
        destino = carpeta / nombre
    else:
        id_spec, _, version, estado = datos
        nombre = f"{id_spec}_v{version}{MARCA_INCOMPLETA if cortada else ''}.md"
        aprobada = "aprobada" in estado.lower() and not cortada
        analisis = "análisis" in estado.lower() or "analisis" in estado.lower()

        if analisis:
            carpeta = base / "analisis" / id_spec
            destino = carpeta / nombre
        elif aprobada:
            # Anti-duplicidad FROZEN: una versión aprobada y congelada se guarda una sola vez.
            carpeta = base / "aprobadas"
            destino = carpeta / nombre
            if destino.exists():
                sys.exit(
                    f"{relativa(destino)} ya existe y está congelada: no se crea un duplicado. "
                    f"Para cambiarla, pide la siguiente versión con --continuar {id_spec}."
                )
        else:
            carpeta = base / f"borradores/{id_spec}"
            destino = carpeta / nombre
            congelada = base / "aprobadas" / nombre
            if congelada.exists():
                sys.exit(
                    f"{relativa(congelada)} ya existe y está congelada: no se guarda {id_spec} "
                    f"v{version} otra vez con la misma versión. Pide la siguiente versión "
                    f"con --continuar {id_spec}."
                )

    carpeta.mkdir(parents=True, exist_ok=True)
    archivo = ruta_libre(destino)
    encabezado = (
        f"<!--\n"
        f"Agente: {config.get('nombre', nombre_agente)}\n"
        f"Proveedor: {config.get('proveedor_usado') or config.get('proveedor', PROVEEDOR_POR_DEFECTO)}\n"
        f"Modelo: {modelo}\n"
        f"Fecha: {fecha:%Y-%m-%d %H:%M}\n"
        f"Petición: {peticion}\n"
        f"-->\n\n"
    )
    # LF siempre: el pipeline valida las versiones aprobadas por hash de bytes.
    archivo.write_text(encabezado + respuesta + "\n", encoding="utf-8", newline="\n")

    registro = base / "registro.md"
    if not registro.exists():
        registro.write_text(
            f"# Registro de ejecuciones de {config.get('nombre', nombre_agente)}\n\n",
            encoding="utf-8",
        )
    resumen = " ".join(peticion.split())[:120]
    with registro.open("a", encoding="utf-8") as r:
        r.write(
            f"- {fecha:%Y-%m-%d %H:%M} | {id_spec} | versión {version} | {estado}"
            f"{' | INCOMPLETA' if cortada else ''} | {modelo} | "
            f"{archivo.relative_to(base)} | {resumen}\n"
        )
    return archivo


def cargar_herramientas():
    """Carga herramientas.py (bucle de herramientas de los agentes de QA y construcción)."""
    spec = importlib.util.spec_from_file_location("herramientas", RAIZ_AGENTES / "herramientas.py")
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def preparar_aprobacion(config, prefijo, id_doc):
    """Congela la última Candidata sin pasar por el modelo.

    Solo cambia el estado, el modo, una línea de historial y el «Siguiente paso»: el
    contenido aprobado es exactamente el que se revisó. La decisión de aprobar la toma
    la persona que ejecuta el comando.
    """
    anterior = ultima_version_spec(config, id_doc)
    if "aprobadas" in anterior.parts:
        sys.exit(f"{relativa(anterior)} ya está aprobada y congelada: no hay una Candidata nueva que aprobar.")
    texto = anterior.read_text(encoding="utf-8").replace("\r\n", "\n")
    if texto.startswith("<!--") and "-->" in texto:
        texto = texto[texto.index("-->") + 3:].lstrip("\n")
    datos = leer_encabezado_spec(texto, prefijo)
    if datos is None:
        sys.exit(f"{relativa(anterior)} no tiene encabezado de {prefijo}: no se puede aprobar.")
    _, _, version, estado = datos
    if "candidata" not in estado.lower():
        sys.exit(f"{relativa(anterior)} está en estado «{estado}»: solo se aprueba una Candidata.")
    pendientes = contar_pendientes(texto)
    if pendientes:
        sys.exit(f"{relativa(anterior)} tiene {pendientes} preguntas pendientes: respóndelas antes de aprobar.")

    texto = PATRON_ESTADO.sub("Estado: Aprobada y congelada", texto, count=1)
    texto = re.sub(r"^Modo:\s*.*$", "Modo: Aprobación", texto, count=1, flags=re.M)

    lineas = texto.split("\n")
    entradas = [i for i, linea in enumerate(lineas) if linea.startswith(f"- Versión {version}")]
    if not entradas:
        sys.exit(f"{relativa(anterior)} no tiene entrada de la versión {version} en el historial.")
    nota = f"- Versión {version} (aprobación): aprobada y congelada por el equipo, sin cambios de contenido."
    lineas.insert(entradas[-1] + 1, nota)
    texto = "\n".join(lineas)

    siguiente = re.search(r"^## Siguiente paso\s*$", texto, re.M)
    if siguiente:
        fin = re.search(r"^## ", texto[siguiente.end():], re.M)
        cola = texto[siguiente.end() + fin.start():] if fin else ""
        texto = (
            texto[:siguiente.end()]
            + f"\nLa {id_doc} versión {version} quedó aprobada y congelada.\n"
            + (f"\n{cola}" if cola else "")
        )
    return anterior, texto.rstrip("\n")


def preparar_aceptacion(config, prefijo, id_doc):
    """Acepta todas las propuestas del agente de la última versión sin pasar por el modelo.

    El agente ya redactó el texto con cada propuesta aplicada y marcada
    «[propuesta OPEN-Q-00x, pendiente de aceptación]». Aquí solo se cambian las marcas,
    el estado de cada pregunta, la versión, el historial y el «Siguiente paso». Si una
    pregunta pendiente no trae propuesta o su propuesta no está aplicada en el texto,
    no se hace nada: esa pregunta necesita una respuesta del equipo y una llamada normal.
    """
    anterior = ultima_version_spec(config, id_doc)
    if "aprobadas" in anterior.parts:
        sys.exit(f"{relativa(anterior)} está aprobada y congelada: no tiene propuestas pendientes.")
    texto = anterior.read_text(encoding="utf-8").replace("\r\n", "\n")
    if texto.startswith("<!--") and "-->" in texto:
        texto = texto[texto.index("-->") + 3:].lstrip("\n")
    datos = leer_encabezado_spec(texto, prefijo)
    if datos is None:
        sys.exit(f"{relativa(anterior)} no tiene encabezado de {prefijo}.")
    _, nombre, version, estado = datos

    bloque = re.search(r"^## Preguntas de aclaración[^\n]*\n(.*?)(?=^## |\Z)", texto, re.M | re.S)
    if not bloque:
        sys.exit(f"{relativa(anterior)} no tiene bloque «## Preguntas de aclaración».")
    pendientes = [
        p for p in parsear_preguntas(texto) if p["estado"].lower().startswith("pendiente")
    ]
    if not pendientes:
        sys.exit(f"{relativa(anterior)} no tiene preguntas pendientes que aceptar.")

    # Cada pregunta pendiente debe traer propuesta y tenerla aplicada en el texto.
    problemas = []
    for p in pendientes:
        inicio = bloque.group(1).find(f"- {p['id']}.")
        siguiente = re.search(r"^- (?:OPEN|ARCH)-Q-\d{3}\.", bloque.group(1)[inicio + 1:], re.M)
        fin = inicio + 1 + siguiente.start() if siguiente else len(bloque.group(1))
        p["bloque"] = bloque.group(1)[inicio:fin]
        if "Propuesta del agente:" not in p["bloque"]:
            problemas.append(f"{p['id']}: no tiene propuesta del agente")
        elif MARCA_PROPUESTA.format(id=p["id"]) not in texto:
            problemas.append(f"{p['id']}: la propuesta no está aplicada en el texto")
    if problemas:
        sys.exit(
            "No se aceptó nada. Estas preguntas necesitan respuesta del equipo y una llamada "
            "normal con --continuar:\n  - " + "\n  - ".join(problemas)
        )

    ids = [p["id"] for p in pendientes]
    nuevo_bloque = bloque.group(1)
    for p in pendientes:
        respondida = re.sub(
            r"Estado:\s*Pendiente",
            "Estado: Respondida (propuesta del agente aceptada por el equipo, sin modelo)",
            p["bloque"], count=1,
        )
        nuevo_bloque = nuevo_bloque.replace(p["bloque"], respondida, 1)
    texto = texto[:bloque.start(1)] + nuevo_bloque + texto[bloque.end(1):]
    for id_q in ids:
        texto = texto.replace(MARCA_PROPUESTA.format(id=id_q), MARCA_ACEPTADA.format(id=id_q))
        dec = re.search(rf"^- (DEC-\d{{3}})\..*{re.escape(MARCA_ACEPTADA.format(id=id_q))}", texto, re.M)
        texto = re.sub(
            rf"^- {id_q}: Pendiente\.?.*$",
            f"- {id_q}: Respondida ({dec.group(1) if dec else 'propuesta aceptada'}).",
            texto, count=1, flags=re.M,
        )

    # Versión: queda Candidata si no hay nada pendiente ni inferido; si no, sigue en Borrador.
    mayor, menor = (int(x) for x in version.split("."))
    queda_algo = contar_pendientes(texto) or "Origen: inferido" in texto or "Pendiente de OPEN-Q" in texto
    if queda_algo:
        nuevo_estado, nueva = "Borrador", f"{mayor}.{menor + 1}"
    elif "borrador" in estado.lower():
        nuevo_estado, nueva = "Candidata", f"{max(mayor, 1)}.0" if mayor == 0 else f"{mayor}.{menor + 1}"
    else:
        nuevo_estado, nueva = "Candidata", f"{mayor}.{menor + 1}"
    texto = re.sub(
        rf"^#\s*{re.escape(id_doc)}\.\s*(.+?)\s*-\s*Versi[oó]n\s*\d+\.\d+\s*$",
        f"# {id_doc}. {nombre} - Versión {nueva}", texto, count=1, flags=re.M,
    )
    texto = PATRON_ESTADO.sub(f"Estado: {nuevo_estado}", texto, count=1)
    texto = re.sub(r"^Modo:\s*.*$", "Modo: Iteración (aceptación de propuestas sin modelo)", texto, count=1, flags=re.M)

    nota = (
        f"- Versión {nueva}: el equipo aceptó las propuestas del agente en {', '.join(ids)}; "
        f"se aplicaron sin modelo y sin cambios de redacción."
    )
    lineas = texto.split("\n")
    entradas = [i for i, linea in enumerate(lineas) if re.match(r"^- Versión \d+\.\d+", linea)]
    if entradas:
        lineas.insert(entradas[-1] + 1, nota)
    else:
        lineas.append(nota)
    texto = "\n".join(lineas)

    siguiente = re.search(r"^## Siguiente paso\s*$", texto, re.M)
    if siguiente:
        fin = re.search(r"^## ", texto[siguiente.end():], re.M)
        cola = texto[siguiente.end() + fin.start():] if fin else ""
        paso = (
            f"Revisen la Candidata y apruébenla con «El equipo aprueba la {id_doc}»."
            if nuevo_estado == "Candidata"
            else f"Queda contenido pendiente o inferido: respondan y ejecuten con --continuar {id_doc}."
        )
        texto = texto[:siguiente.end()] + f"\n{paso}\n" + (f"\n{cola}" if cola else "")
    return anterior, texto.rstrip("\n"), ids


def organizar_existentes(nombre_agente):
    """Mueve una sola vez los archivos sueltos del formato anterior a la estructura por SPEC."""
    config, _ = cargar_agente(nombre_agente)
    if config.get("organizacion_salida") != "spec":
        sys.exit(f"El agente '{nombre_agente}' no usa \"organizacion_salida\": \"spec\".")
    base = RAIZ_PROYECTO / config["carpeta_salida"]
    sueltos = [a for a in sorted(base.glob("*.md")) if a.name != "registro.md"]
    if not sueltos:
        print("No hay archivos sueltos para organizar.")
        return
    for archivo in sueltos:
        texto = archivo.read_text(encoding="utf-8")
        datos = leer_encabezado_spec(texto, config.get("prefijo_documento", "SPEC"))
        if datos is None:
            destino = base / "sin-clasificar" / archivo.name
        else:
            id_spec, _, version, estado = datos
            # Una SPEC completa termina con "## Siguiente paso"; si falta, se cortó.
            cortada = "## Siguiente paso" not in texto
            aprobada = "aprobada" in estado.lower() and not cortada
            carpeta = base / ("aprobadas" if aprobada else f"borradores/{id_spec}")
            destino = carpeta / f"{id_spec}_v{version}{MARCA_INCOMPLETA if cortada else ''}.md"
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino = ruta_libre(destino)
        archivo.rename(destino)
        print(f"  {archivo.name}  ->  {destino.relative_to(base)}")


def crear_cliente(nombre_proveedor):
    """Crea un cliente de la API de OpenAI apuntando al proveedor indicado."""
    if nombre_proveedor not in PROVEEDORES:
        sys.exit(
            f"Proveedor desconocido: '{nombre_proveedor}'. "
            f"Opciones: {', '.join(PROVEEDORES)}"
        )
    datos = PROVEEDORES[nombre_proveedor]
    llave = os.environ.get(datos["variable"])
    if not llave:
        sys.exit(f"Falta {datos['variable']}. Agrégala en agentes-ia/.env (mira .env.example).")
    try:
        from openai import OpenAI
    except ImportError:
        sys.exit("Falta la librería openai. Ejecuta: pip install -r requirements.txt")
    return OpenAI(api_key=llave, base_url=datos["base_url"])


def listar_modelos(nombre_proveedor):
    cliente = crear_cliente(nombre_proveedor)
    print(f"Modelos disponibles en {nombre_proveedor}:")
    for modelo in sorted(m.id for m in cliente.models.list()):
        print(f"  - {modelo}")


# ---------------------------------------------------------------------------
# Flujo en terminal: preguntas de aclaración, resumen y aprobación [S/n]
# ---------------------------------------------------------------------------


def respaldo_entre_proveedores_activo():
    """Interruptor del proyecto (proyecto.json → ia.respaldo_entre_proveedores). Apagado por defecto."""
    return bool(PROYECTO.get("ia", {}).get("respaldo_entre_proveedores"))


def cadena_de_respaldo(config, nombre_proveedor, entre_proveedores=None):
    """Orden de intentos: [(proveedor, modelo), ...].

    Primero el modelo principal y los «modelos_respaldo» del mismo proveedor. Si el proyecto
    activa el respaldo entre proveedores, siguen los «proveedores_respaldo» del config.json del
    agente, en orden: [{"proveedor": "openrouter", "modelos": ["openrouter/free"]}].
    """
    if entre_proveedores is None:
        entre_proveedores = respaldo_entre_proveedores_activo()
    cadena = [(nombre_proveedor, m) for m in [config["modelo"]] + list(config.get("modelos_respaldo", []))]
    if entre_proveedores:
        for respaldo in config.get("proveedores_respaldo", []):
            proveedor = respaldo.get("proveedor")
            if proveedor and proveedor != nombre_proveedor and proveedor in PROVEEDORES:
                cadena += [(proveedor, m) for m in respaldo.get("modelos", [])]
    return list(dict.fromkeys(cadena))


def llamar(cliente, config, mensajes, nombre_proveedor):
    """Una llamada al modelo. Si está saturado o sin cupo, prueba los de respaldo.

    Deja en config el modelo y el proveedor que respondieron («modelo» y «proveedor_usado»),
    para que el archivo guardado y la evidencia registren lo que de verdad se usó.
    """
    from openai import APIError

    cadena = cadena_de_respaldo(config, nombre_proveedor)
    clientes = {nombre_proveedor: cliente}
    ultimo_error = None
    for posicion, (proveedor, modelo) in enumerate(cadena):
        siguiente = cadena[posicion + 1] if posicion < len(cadena) - 1 else None
        if proveedor not in clientes:
            try:
                clientes[proveedor] = crear_cliente(proveedor)
            except SystemExit as error:  # falta la llave o la librería de ese proveedor
                print(f"Aviso: no se puede usar {proveedor} ({error}). Se omite.\n")
                clientes[proveedor] = None
        if clientes[proveedor] is None:
            continue
        try:
            completado = clientes[proveedor].chat.completions.create(
                model=modelo, messages=mensajes, **config.get("parametros", {})
            )
            config["modelo"] = modelo
            config["proveedor_usado"] = proveedor
            if proveedor != nombre_proveedor:
                print(f"Aviso: respondió el proveedor de respaldo {proveedor} ({modelo}).\n")
            return completado
        except APIError as error:
            ultimo_error = error
            estado = getattr(error, "status_code", None)
            if estado in ESTADOS_CON_RESPALDO and siguiente:
                print(
                    f"Aviso: {modelo} ({proveedor}) no está disponible (error {estado}). "
                    f"Probando con {siguiente[1]} ({siguiente[0]})...\n"
                )
                continue
            # Muestra el error en una sola línea en lugar de la traza completa de Python.
            sys.exit(f"Error de la API ({proveedor}): {error}")
    sys.exit(f"Error de la API: ningún modelo de respaldo respondió ({ultimo_error}).")


def modelo_registrado(config, nombre_proveedor):
    """Texto del modelo para encabezados y evidencias; agrega el proveedor si fue uno de respaldo."""
    usado = config.get("proveedor_usado") or nombre_proveedor
    return config["modelo"] if usado == nombre_proveedor else f"{config['modelo']} ({usado})"


def avisar(completado, fase=None):
    """Avisa si la respuesta se cortó y muestra el consumo de tokens."""
    if completado.choices[0].finish_reason == "length":
        print(
            "\nAviso: la respuesta se cortó porque alcanzó el límite de tokens de salida. "
            "Sube max_tokens en config.json y vuelve a ejecutar."
        )
    if completado.usage:
        etiqueta = f" ({fase})" if fase else ""
        print(
            f"\nTokens{etiqueta} -> entrada: {completado.usage.prompt_tokens}, "
            f"salida: {completado.usage.completion_tokens}"
        )


def parsear_preguntas(texto):
    """Extrae las preguntas del bloque '## Preguntas de aclaración' (OPEN-Q o ARCH-Q)."""
    bloque = re.search(
        r"^## Preguntas de aclaración[^\n]*\n(.*?)(?=^## |\Z)", texto, re.M | re.S
    )
    contenido = bloque.group(1) if bloque else texto

    preguntas = []
    actual = None
    for linea in contenido.splitlines():
        nueva = re.match(r"^- ((?:OPEN|ARCH)-Q-\d{3})\.\s*(.+)$", linea)
        if nueva:
            if actual:
                preguntas.append(actual)
            actual = {
                "id": nueva.group(1),
                "pregunta": nueva.group(2).strip(),
                "importa": "",
                "critica": False,
                "estado": "",
            }
        elif actual:
            dato = linea.strip()
            if dato.startswith("Por qué importa:"):
                actual["importa"] = dato.split(":", 1)[1].strip()
            elif dato.startswith("Crítica:"):
                actual["critica"] = dato.split(":", 1)[1].strip().lower().startswith("sí")
            elif dato.startswith("Estado:"):
                actual["estado"] = dato.split(":", 1)[1].strip()
    if actual:
        preguntas.append(actual)
    return preguntas


def contar_pendientes(texto):
    """Cuenta las preguntas abiertas que siguen marcadas como Pendiente en la SPEC."""
    pendientes = set(re.findall(r"^- ((?:OPEN|ARCH)-Q-\d{3}): Pendiente", texto, re.M))
    pendientes.update(
        p["id"] for p in parsear_preguntas(texto) if p["estado"].lower().startswith("pendiente")
    )
    return len(pendientes)


def interactuar(preguntas):
    """Hace las preguntas una a una con '>' y devuelve {id: respuesta}; vacío = pendiente."""
    if preguntas:
        print(
            f"{len(preguntas)} preguntas de aclaración. Responde una a una y pulsa Enter; "
            "en blanco = pendiente; salir = terminar.\n"
        )
    respuestas = {}
    for posicion, pregunta in enumerate(preguntas, 1):
        if posicion > 1:
            print()
        marca = "CRÍTICA · " if pregunta["critica"] else ""
        print(f"{posicion}. {marca}{pregunta['id']}: {pregunta['pregunta']}")
        if pregunta["importa"]:
            print(f"   Por qué importa: {pregunta['importa']}")
        try:
            linea = input("> ").strip()
        except (KeyboardInterrupt, EOFError):
            print("\n(interrumpido; lo que falte queda pendiente)")
            return respuestas
        if linea.lower() in ("salir", "exit", "q"):
            print("\n(detenido; lo que falte queda pendiente)")
            return respuestas
        respuestas[pregunta["id"]] = linea or None
    return respuestas


def mensaje_respuestas(preguntas, respuestas):
    """Arma el mensaje de la segunda fase con la respuesta del equipo a cada pregunta."""
    lineas = ["FASE=RESPUESTAS", ""]
    if not preguntas:
        lineas.append("No hubo preguntas de aclaración. Genera el documento con la petición original.")
        return "\n".join(lineas)
    for pregunta in preguntas:
        respuesta = respuestas.get(pregunta["id"])
        lineas.append(f"- {pregunta['id']}. {pregunta['pregunta']}")
        lineas.append(f"  Respuesta: {respuesta if respuesta else '(pendiente)'}")
    return "\n".join(lineas)


def flujo_interactivo(cliente, config, prompt_sistema, peticion, adjuntos, nombre_proveedor, prefijo):
    """Primera llamada solo con las preguntas; con las respuestas, la SPEC completa."""
    mensajes = [
        {"role": "system", "content": prompt_sistema},
        {"role": "user", "content": construir_mensaje_usuario(f"FASE=PREGUNTAS\n\n{peticion}", adjuntos)},
    ]
    completado = llamar(cliente, config, mensajes, nombre_proveedor)
    texto = completado.choices[0].message.content or ""
    avisar(completado, "fase 1")

    # Si la primera entrega ya vino como documento o como propuesta de división, no hay fase 2.
    if leer_encabezado_spec(texto, prefijo) or texto.lstrip().startswith("# Propuesta de división"):
        return texto, completado.choices[0].finish_reason == "length", [], {}, False

    preguntas = parsear_preguntas(texto)
    respuestas = interactuar(preguntas)
    mensajes.append({"role": "assistant", "content": texto})
    mensajes.append({"role": "user", "content": mensaje_respuestas(preguntas, respuestas)})
    print("\nGenerando el documento con tus respuestas...\n")
    completado2 = llamar(cliente, config, mensajes, nombre_proveedor)
    respuesta = completado2.choices[0].message.content or ""
    avisar(completado2, "fase 2")
    return (
        respuesta,
        completado2.choices[0].finish_reason == "length",
        preguntas,
        respuestas,
        True,
    )


def imprimir_resumen(respuesta, prefijo):
    """Resumen corto en terminal; si no tiene encabezado de documento, imprime la respuesta completa."""
    datos = leer_encabezado_spec(respuesta, prefijo)
    if datos is None:
        print(respuesta.rstrip())
        return None

    id_doc, nombre, version, estado = datos
    epica = PATRON_EPICA.search(respuesta)
    conteos = []
    for tipo in ("HU", "RF", "RNF", "BR", "AC", "CL"):
        total = len(re.findall(rf"^- {tipo}-\d+\.", respuesta, re.M))
        if total:
            conteos.append(f"{total} {tipo}")
    pendientes = contar_pendientes(respuesta)

    print(f"{id_doc} · {nombre}")
    linea = f"Versión {version} · {estado}"
    if epica:
        linea += f" · Épica: {epica.group(1)}"
    print(linea)
    if conteos:
        print("Contenido: " + " · ".join(conteos))
    if pendientes:
        print(f"Preguntas abiertas: {pendientes} pendientes")
    else:
        print("Preguntas abiertas: ninguna")
    return datos


def sugerencia_siguiente(estado, id_doc, nombre_agente):
    """Qué hacer después, según el estado en que quedó el documento."""
    texto = estado.lower()
    if "aprobada" in texto:
        siguiente = (
            "Planning Agent"
            if nombre_agente == "architecture-agent"
            else "Architecture Agent"
            if nombre_agente == "specification-agent"
            else "el siguiente agente del flujo"
        )
        return f"{id_doc} quedó aprobada y congelada; lista para el {siguiente}."
    if "candidata" in texto:
        return (
            f'Para congelarla: python agente.py {nombre_agente} '
            f'"El equipo aprueba la {id_doc}" --continuar {id_doc}'
        )
    if "análisis" in texto or "analisis" in texto:
        return f"Responde las preguntas de análisis y ejecuta de nuevo con --continuar {id_doc}."
    return (
        f"Responde las preguntas abiertas y ejecuta de nuevo con --continuar {id_doc}. "
        f'Si aceptas todas las propuestas del agente, sin gastar modelo: python agente.py {nombre_agente} '
        f'"El equipo acepta las propuestas de la {id_doc}"'
    )


# ---------------------------------------------------------------------------
# Adjuntos por identificador: --aprobada y --epica
# ---------------------------------------------------------------------------


def normalizar_id(valor, patron, ejemplo, origen):
    valor = valor.upper()
    if not re.fullmatch(patron, valor):
        sys.exit(f"{origen}: espera un identificador como {ejemplo} (llegó: '{valor}').")
    return valor


def buscar_aprobada(id_doc):
    """Última versión aprobada y completa de un ID en cualquier carpeta aprobadas/."""
    candidatos = [
        ruta
        for ruta in CARPETA_SALIDAS.rglob(f"{id_doc}_v*.md")
        if "aprobadas" in ruta.parts
        and "historial" not in ruta.parts
        and MARCA_INCOMPLETA not in ruta.name
    ]
    if not candidatos:
        sys.exit(f"No hay ninguna versión aprobada de {id_doc} en {relativa(CARPETA_SALIDAS)}/*/aprobadas/.")
    return max(candidatos, key=clave_version)


def buscar_por_epica(epicas):
    """Última versión aprobada de cada documento de las épicas indicadas."""
    ultimas = {}
    vistas = set()
    for ruta in CARPETA_SALIDAS.rglob("*.md"):
        if "aprobadas" not in ruta.parts or "historial" in ruta.parts or MARCA_INCOMPLETA in ruta.name:
            continue
        epica = PATRON_EPICA.search(ruta.read_text(encoding="utf-8"))
        if not epica:
            continue
        epica = epica.group(1).strip()
        if epica not in epicas:
            continue
        vistas.add(epica)
        id_doc = ruta.name.split("_v")[0]
        if id_doc not in ultimas or clave_version(ruta) > clave_version(ultimas[id_doc]):
            ultimas[id_doc] = ruta

    faltan = [e for e in epicas if e not in vistas]
    if faltan:
        sys.exit(f"No hay versiones aprobadas con la épica: {', '.join(faltan)}.")
    return [ultimas[id_doc] for id_doc in sorted(ultimas)]


def numeracion_inicial(config, nombre_agente, prefijo):
    """Línea "SPEC-002, empieza en RF-013, BR-009..." con los números que siguen.

    La calcula el script porque en la primera versión el modelo no ve las salidas
    anteriores y no puede adivinar en qué documento se va ni por dónde sigue la
    numeración. Un documento incompleto no consume su número de SPEC (puede
    reintentarse), pero sí consume los números de sus elementos.
    """
    base = RAIZ_PROYECTO / config["carpeta_salida"]
    documentos = sorted(
        ruta for ruta in base.rglob("*.md")
        if re.match(rf"{re.escape(prefijo)}-\d{{3}}_v", ruta.name)
    )
    if not documentos:
        return ""

    completos = [d for d in documentos if MARCA_INCOMPLETA not in d.name]
    ids = [
        int(re.match(rf"{re.escape(prefijo)}-(\d{{3}})", d.name).group(1)) for d in completos
    ]
    linea = f"{prefijo}-{(max(ids) if ids else 0) + 1:03d}"

    elementos = []
    # Para documentos como ARQ (que citan elementos calificados SPEC-001/RF-005 pero
    # no los numeran como propios), "empieza en ..." sería engañoso: va solo el ID.
    if not config.get("numeracion_solo_documento"):
        for tipo in ("HU", "RF", "RNF", "BR", "CL", "AC"):
            encontrados = [
                int(n)
                for documento in documentos
                for n in re.findall(rf"\b{tipo}-(\d+)\b", documento.read_text(encoding="utf-8"))
            ]
            if encontrados:
                elementos.append(f"{tipo}-{max(encontrados) + 1:03d}")
    if elementos:
        linea += ", empieza en " + ", ".join(elementos)
    return linea + "."


def main():
    parser = argparse.ArgumentParser(description=f"Ejecuta un agente del kit SDD en {PROYECTO['nombre']}.")
    parser.add_argument("agente", nargs="?", help="Nombre de la carpeta del agente en agentes/")
    parser.add_argument("peticion", nargs="?", help="Qué le pides al agente (si se omite, se pregunta)")
    parser.add_argument("--adjuntar", nargs="*", default=[], help="Archivos de texto para dar contexto")
    parser.add_argument("--no-guardar", action="store_true", help="Solo muestra el resultado en pantalla")
    parser.add_argument(
        "--imprimir", action="store_true",
        help="Muestra el markdown completo además del resumen",
    )
    parser.add_argument("--listar", action="store_true", help="Lista los agentes disponibles")
    parser.add_argument("--modelos", metavar="PROVEEDOR", help="Lista los modelos de un proveedor")
    parser.add_argument(
        "--organizar", metavar="AGENTE",
        help="Reorganiza una sola vez los archivos sueltos del formato anterior",
    )
    parser.add_argument(
        "--continuar", metavar="SPEC-00X",
        help="Adjunta automáticamente la última versión completa de ese documento",
    )
    parser.add_argument(
        "--aprobada", nargs="+", metavar="SPEC-00X",
        help="Adjunta la última versión aprobada y congelada de cada documento indicado",
    )
    parser.add_argument(
        "--epica", nargs="+", metavar="EPIC-00X",
        help="Adjunta la última versión aprobada de cada documento de esa épica",
    )
    parser.add_argument(
        "--modulo", default="general",
        help="Módulo sobre el que trabaja un agente de QA o construcción (nombre del registro de ejecución)",
    )
    args = parser.parse_args()

    cargar_variables_entorno()

    if args.organizar:
        organizar_existentes(args.organizar)
        return

    if args.modelos:
        listar_modelos(args.modelos)
        return

    if args.listar or not args.agente:
        print("Agentes disponibles:")
        for nombre in listar_agentes():
            print(f"  - {nombre}")
        return

    config, prompt_sistema = cargar_agente(args.agente)
    nombre_proveedor = config.get("proveedor", PROVEEDOR_POR_DEFECTO)
    prefijo = config.get("prefijo_documento", "SPEC")
    por_spec = config.get("organizacion_salida") == "spec"

    peticion = args.peticion or input("¿Qué le pides al agente?\n> ").strip()
    if not peticion:
        sys.exit("La petición está vacía.")

    # Los agentes de QA y construcción trabajan con herramientas (leer, escribir código, ejecutar
    # pruebas) en vez de una sola llamada: así su resultado es código en disco y no un Markdown.
    herramientas = cargar_herramientas()
    if args.agente in herramientas.AGENTE_A_PASO:
        paso = herramientas.AGENTE_A_PASO[args.agente]
        if args.adjuntar:
            peticion += "\n\nArchivos de referencia (léelos con leer_archivo): " + ", ".join(args.adjuntar)
        sys.exit(herramientas.ejecutar_paso(paso, args.modulo, peticion))

    # Aceptar todas las propuestas del agente tampoco pasa por el modelo: ya están redactadas.
    aceptacion = PATRON_ACEPTACION.match(peticion) if por_spec else None
    if aceptacion:
        id_doc = normalizar_id(
            aceptacion.group(1), rf"{re.escape(prefijo)}-\d{{3}}", f"{prefijo}-001", "la petición"
        )
        if args.continuar and args.continuar.upper() != id_doc:
            sys.exit(f"--continuar {args.continuar} no coincide con {id_doc} de la petición.")
        anterior, respuesta, ids = preparar_aceptacion(config, prefijo, id_doc)
        print(f"Aceptando sin modelo las propuestas de {', '.join(ids)}, a partir de: {relativa(anterior)}")
        datos = imprimir_resumen(respuesta, prefijo)
        if args.no_guardar:
            print("\n--no-guardar: no se guardó nada.")
            return
        archivo = guardar_spec(config, args.agente, peticion, respuesta, MODELO_ACEPTACION, False)
        print(f"Guardada: {relativa(archivo)}")
        PROYECTO_PY.registrar_evidencia(
            PROYECTO, args.agente, MODELO_ACEPTACION, peticion, f"{relativa(anterior)}",
            f"{relativa(archivo)} (propuestas {', '.join(ids)} aceptadas por una persona)",
        )
        if datos:
            print(f"Siguiente: {sugerencia_siguiente(datos[3], datos[0], args.agente)}")
        return

    # Aprobar no pasa por el modelo: un modelo puede reescribir el texto revisado o fallar.
    aprobacion = PATRON_APROBACION.match(peticion) if por_spec else None
    if aprobacion:
        id_doc = normalizar_id(
            aprobacion.group(1), rf"{re.escape(prefijo)}-\d{{3}}", f"{prefijo}-001", "la petición"
        )
        if args.continuar and args.continuar.upper() != id_doc:
            sys.exit(f"--continuar {args.continuar} no coincide con {id_doc} de la petición.")
        anterior, respuesta = preparar_aprobacion(config, prefijo, id_doc)
        print(f"Aprobando sin modelo, a partir de: {relativa(anterior)}")
        datos = imprimir_resumen(respuesta, prefijo)
        if args.no_guardar:
            print("\n--no-guardar: no se guardó nada.")
            return
        archivo = guardar_spec(config, args.agente, peticion, respuesta, MODELO_APROBACION, False)
        print(f"Guardada: {relativa(archivo)}")
        PROYECTO_PY.registrar_evidencia(
            PROYECTO, args.agente, MODELO_APROBACION, peticion, f"{relativa(anterior)}",
            f"{relativa(archivo)} (aprobada y congelada por una persona)",
        )
        if datos:
            print(f"Siguiente: {sugerencia_siguiente(datos[3], datos[0], args.agente)}")
        return

    cliente = crear_cliente(nombre_proveedor)

    # Adjuntos, en este orden: --continuar, versiones aprobadas, épicas, --adjuntar.
    adjuntos = []
    if args.continuar:
        if not por_spec:
            sys.exit("--continuar solo funciona con agentes que usan \"organizacion_salida\": \"spec\".")
        id_doc = normalizar_id(
            args.continuar, rf"{re.escape(prefijo)}-\d{{3}}", f"{prefijo}-001", "--continuar"
        )
        anterior = ultima_version_spec(config, id_doc)
        print(f"Adjuntando la última versión: {relativa(anterior)}")
        adjuntos.append(str(anterior))
    for id_doc in (args.aprobada or []):
        id_doc = normalizar_id(id_doc, r"[A-Z]+-\d{3}", "SPEC-001", "--aprobada")
        ruta = buscar_aprobada(id_doc)
        print(f"Adjuntando versión aprobada: {relativa(ruta)}")
        adjuntos.append(str(ruta))
    if args.epica:
        epicas = [
            normalizar_id(epica, r"EPIC-\d{3}", "EPIC-001", "--epica") for epica in args.epica
        ]
        for ruta in buscar_por_epica(epicas):
            print(f"Adjuntando versión aprobada de {', '.join(epicas)}: {relativa(ruta)}")
            adjuntos.append(str(ruta))
    adjuntos += list(args.adjuntar)
    adjuntos = list(dict.fromkeys(adjuntos))  # sin duplicados, conservando el orden
    if adjuntos:
        print()

    # En la primera versión, el script le pasa la numeración al agente: el modelo no
    # ve las salidas anteriores y no puede saber en qué documento se va ni por dónde
    # sigue. Se omite si el usuario ya indicó el número, si se usa --continuar o si
    # se adjunta un documento del propio tipo (ARQ-00x): eso ya trae su numeración.
    numeracion = ""
    hay_documento_propio = any(
        re.search(rf"{re.escape(prefijo)}-\d{{3}}_v", Path(ruta).name) for ruta in adjuntos
    )
    if (
        por_spec
        and not args.continuar
        and not hay_documento_propio
        and not re.search(rf"{re.escape(prefijo)}-\d{{3}}", peticion)
    ):
        numeracion = numeracion_inicial(config, args.agente, prefijo)
    mensaje = f"{numeracion} {peticion}" if numeracion else peticion
    if numeracion:
        print(f"Numeración: {numeracion}\n")

    print(
        f"Ejecutando '{config.get('nombre', args.agente)}' con "
        f"{config['modelo']} ({nombre_proveedor})...\n"
    )

    # Flujo interactivo en dos llamadas: preguntas en la terminal y luego la SPEC.
    # --continuar se queda como flujo por mensajes, y sin terminal (pipe o script)
    # también se hace una sola llamada con las preguntas dentro de la respuesta.
    interactivo = bool(config.get("interactivo")) and por_spec and not args.continuar and sys.stdin.isatty()

    preguntas, respuestas, llego_a_fase2 = [], {}, False
    if interactivo:
        respuesta, cortada, preguntas, respuestas, llego_a_fase2 = flujo_interactivo(
            cliente, config, prompt_sistema, mensaje, adjuntos, nombre_proveedor, prefijo
        )
    else:
        mensajes = [
            {"role": "system", "content": prompt_sistema},
            {"role": "user", "content": construir_mensaje_usuario(mensaje, adjuntos)},
        ]
        completado = llamar(cliente, config, mensajes, nombre_proveedor)
        respuesta = completado.choices[0].message.content or ""
        cortada = completado.choices[0].finish_reason == "length"
        avisar(completado)

    # Resumen en lugar de volcar el markdown; --imprimir lo muestra completo.
    datos = None
    if por_spec:
        datos = imprimir_resumen(respuesta, prefijo)
        if args.imprimir and datos is not None:
            print("\n" + respuesta.rstrip() + "\n")
    else:
        print(respuesta.rstrip())

    # Aprobación en terminal: una sola tecla, sin llamadas extra a la API.
    respondido_todo = all(respuestas.get(p["id"]) for p in preguntas) if preguntas else True
    if (
        interactivo
        and llego_a_fase2
        and respondido_todo
        and not cortada
        and not args.no_guardar
        and datos
        and "candidata" in datos[3].lower()
        and contar_pendientes(respuesta) == 0
    ):
        try:
            opcion = input(
                f"\n¿Apruebas y congelas la {datos[0]} versión {datos[2]}? [S/n] "
            ).strip().lower()
        except (KeyboardInterrupt, EOFError):
            print()
            opcion = "n"
        if opcion in ("", "s", "si", "sí"):
            respuesta = re.sub(
                r"^Estado:\s*.*$", "Estado: Aprobada y congelada", respuesta, count=1, flags=re.M
            )
            datos = leer_encabezado_spec(respuesta, prefijo)

    if not args.no_guardar:
        if por_spec:
            archivo = guardar_spec(config, args.agente, peticion, respuesta, modelo_registrado(config, nombre_proveedor), cortada)
            if cortada:
                print("Se guardó marcada como INCOMPLETA: --continuar no la usará como adjunto.")
            print(f"Guardada: {relativa(archivo)}")
            if datos:
                print(f"Siguiente: {sugerencia_siguiente(datos[3], datos[0], args.agente)}")
        else:
            archivo = guardar_resultado(config, args.agente, peticion, respuesta)
            print(f"Resultado guardado en: {relativa(archivo)}")
        estado = f" ({datos[0]} v{datos[2]}, {datos[3]})" if datos else ""
        contexto = ", ".join(str(relativa(a)) for a in adjuntos) or "solo el contexto del proyecto"
        evidencias = PROYECTO_PY.registrar_evidencia(
            PROYECTO, args.agente, modelo_registrado(config, nombre_proveedor), peticion,
            f"{PROYECTO['archivo_contexto']}; adjuntos: {contexto}",
            f"{relativa(archivo)}{estado}{' INCOMPLETA' if cortada else ''}",
        )
        print(f"Evidencia registrada en {relativa(evidencias)}: completa la columna «Validación».")


if __name__ == "__main__":
    main()