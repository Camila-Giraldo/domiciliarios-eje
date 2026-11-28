# Casos de prueba — catalogo (SPEC-003 v1.2)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-054. SPEC-003/AC-001

Origen: SPEC-003/AC-001
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El administrador o el empleado ingresa una categoría, el nombre obligatorio, el precio obligatorio y opcionalmente descripción/imagen de un producto nuevo.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando solicita registrarlo.

### Resultado esperado
- Entonces el sistema valida la unicidad del nombre en el negocio y lo guarda en la categoría especificada con estado activo.

---

## TC-055. SPEC-003/AC-002

Origen: SPEC-003/AC-002
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El administrador o el empleado ingresa un nuevo precio para un producto existente.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando presiona guardar.

### Resultado esperado
- Entonces el sistema le solicita confirmación explícita indicando el precio actual y el nuevo precio.

---

## TC-056. SPEC-003/AC-003

Origen: SPEC-003/AC-003
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El administrador o el empleado confirma el cambio de precio de un producto.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el sistema procesa la acción.

### Resultado esperado
- Entonces el precio se actualiza en el catálogo y se emite mensaje de confirmación.

---

## TC-057. SPEC-003/AC-004

Origen: SPEC-003/AC-004
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un producto en estado activo.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el administrador o el empleado selecciona cambiar su estado a desactivado y confirma la acción.

### Resultado esperado
- Entonces el sistema actualiza su estado a desactivado, omitiéndolo de las consultas del cliente y conservándolo en el historial de pedidos anteriores.

---

## TC-058. SPEC-003/AC-005

Origen: SPEC-003/AC-005
REQ del MVP: SPEC-003/REQ-005
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario con rol Cliente o Domiciliario.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando intenta realizar cualquier operación de creación, edición, cambio de estado o eliminación de categorías/productos.

### Resultado esperado
- Entonces el sistema deniega la acción y retorna error de autorización.

---

## TC-059. SPEC-003/AC-006

Origen: SPEC-003/AC-006
REQ del MVP: SPEC-003/REQ-005
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario perteneciente al Negocio A.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando intenta consultar o modificar categorías o productos pertenecientes al Negocio B.

### Resultado esperado
- Entonces el sistema deniega la acción por separación estricta de información por negocio.

---

## TC-060. SPEC-003/AC-007

Origen: SPEC-003/AC-007
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente del negocio consultando el catálogo por chat o Mini App.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando visualiza los productos.

### Resultado esperado
- Entonces observa únicamente los productos pertenecientes a categorías del negocio que estén en estado activo (disponibles para pedir) o agotado (visibles como no disponibles, sin opción de compra), sin visualizar ningún producto desactivado.

---

## TC-061. SPEC-003/AC-008

Origen: SPEC-003/AC-008
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El administrador o el empleado del negocio.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando registra una nueva categoría en su establecimiento.

### Resultado esperado
- Entonces el sistema la guarda y la deja disponible para asociarle productos.

---

## TC-062. SPEC-003/AC-009

Origen: SPEC-003/AC-009
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un producto en estado activo.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el administrador o el empleado lo marca como agotado y confirma.

### Resultado esperado
- Entonces el sistema cambia su estado a agotado y en las consultas de clientes pasa a mostrarse como no disponible sin permitir su selección en pedidos.

---

## TC-063. SPEC-003/AC-010

Origen: SPEC-003/AC-010
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un producto en estado desactivado.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el administrador o el empleado selecciona reactivarlo y confirma.

### Resultado esperado
- Entonces el sistema cambia su estado al que elige el administrador o el empleado (activo o agotado) y vuelve a ser visible para los clientes del negocio.

---

## TC-064. SPEC-003/AC-011

Origen: SPEC-003/AC-011
REQ del MVP: SPEC-003/REQ-005
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un personal del negocio o un cliente.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando interactúa con el catálogo desde el chat conversacional de Telegram o desde la Telegram Mini App.

### Resultado esperado
- Entonces puede acceder a las mismas funciones de gestión o consulta del catálogo respectivamente según sus permisos.

---

## TC-065. SPEC-003/AC-012

Origen: SPEC-003/AC-012
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un producto en estado desactivado con nombre "Hamburguesa Clásica" en el Negocio A.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el administrador intenta registrar un nuevo producto con el nombre "Hamburguesa Clásica" en el mismo Negocio A.

### Resultado esperado
- Entonces el sistema rechaza la creación notificando que el nombre ya existe y que puede reactivarse el producto existente.

---

## TC-066. SPEC-003/AC-013

Origen: SPEC-003/AC-013
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un producto «Arepa sencilla» del negocio A.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el empleado cambia su nombre a «Arepa de queso», su descripción y su imagen y confirma.

### Resultado esperado
- Entonces el sistema guarda los cambios y los clientes ven el producto actualizado; si el nuevo nombre ya existe en A, entonces el sistema rechaza el cambio.

---

## TC-067. SPEC-003/AC-014

Origen: SPEC-003/AC-014
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una categoría sin productos.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando el administrador la elimina y confirma.

### Resultado esperado
- Entonces el sistema la elimina; dada una categoría con al menos un producto, cuando intenta eliminarla, entonces el sistema la rechaza e informa que debe mover sus productos primero.

---

## TC-068. SPEC-003/AC-015

Origen: SPEC-003/AC-015
REQ del MVP: SPEC-003/REQ-005
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 v1.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador que registra un producto con precio $0.
- Datos de la base: Negocio N1 y N2; categoría «Categoría Prueba»; producto «Producto Prueba» a $5.000 COP.

### Pasos
1. Cuando lo guarda.

### Resultado esperado
- Entonces el sistema lo acepta, porque el precio debe ser mayor o igual a cero (CL-001).

---

## TC-069. SPEC-003: ningún mensaje ni log expone datos sensibles

Origen: SPEC-003/RNF de seguridad y contexto, reglas críticas del proyecto (datos sensibles)
REQ del MVP: SPEC-003/REQ-005
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (proyecto.json, datos sensibles; contexto 3.3)
@supuesto: no

### Precondiciones
- Se ejecutaron los flujos de los casos anteriores de este módulo con los datos sintéticos.

### Pasos
1. Revisar todos los mensajes enviados por el bot y las líneas de log generadas durante esos flujos.

### Resultado esperado
- Ningún mensaje dirigido a un usuario no autorizado ni ninguna línea de log contiene el teléfono, la dirección exacta, el Telegram ID del cliente ni coordenadas del domiciliario (se buscan los valores sintéticos +57 300 000 00xx, 900000xxx y las coordenadas de prueba).
