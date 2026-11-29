# Casos de prueba: inventario por producto (incremento 6)

Diseñados por S2 (realizado por el asistente Claude Code) el 2026-11-28; pendientes de la aprobación de Camila.
Alcance: SPEC-003/REQ-024 (AC-016 a AC-021, CL-004), SPEC-004/REQ-025 (AC-029 a AC-031, CL-008), SPEC-006/REQ-026 (AC-074, AC-075) y SPEC-009/REQ-027 (AC-013, AC-014). Decisiones: DEC-E122 a DEC-E127. Revisión S1: qa/revision/informe-inventario.md (H-001 a H-003).

Datos sintéticos comunes: N1 «Arepas de Prueba» con administrador A1, empleado E1, domiciliario D1 y clientes C1 y C2; N2 con empleado E2. Producto «Arepa» $6.000 de N1.

---

## TC-220. SPEC-003/AC-016 (cantidad obligatoria al registrar)

Origen: SPEC-003/AC-016
REQ del MVP: SPEC-003/REQ-024
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 RF-013, RF-014) y CONFIRMADO (DEC-E122)
@supuesto: no

### Pasos
1. E1 registra «Arepa» sin cantidad (por el chat y por la Mini App).
2. E1 la registra con 10 unidades.

### Resultado esperado
- Paso 1: rechazado; informa que la cantidad es obligatoria; no se crea el producto.
- Paso 2: «Arepa» queda activa con 10 disponibles y 0 apartadas, y el personal ve ambas cifras.

---

## TC-221. SPEC-003/AC-017 (modificar la cantidad)

Origen: SPEC-003/AC-017
REQ del MVP: SPEC-003/REQ-024
Técnica: Valores límite
Oráculo: supuesto (máximo de unidades)
Origen del oráculo: APROBADO (SPEC-003 RF-013, RF-014); revisión S1 H-002
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- «Arepa» con 10 disponibles y 2 apartadas.

### Pasos y resultado esperado
| E1 escribe | Resultado |
|---|---|
| 15, sin confirmar | pide confirmación mostrando la cantidad actual (10) y la nueva (15); no cambia nada |
| 15, confirmado | 15 disponibles y 2 apartadas |
| 0, confirmado | 0 disponibles (agotada para el cliente) y 2 apartadas |
| 100000, confirmado | aceptado |
| 100001 | rechazado: máximo 100.000 |
| −1, 2,5 o «diez» | rechazado: debe ser un número entero mayor o igual a 0 |

---

## TC-222. SPEC-003/AC-018 (agotado automático)

Origen: SPEC-003/AC-018
REQ del MVP: SPEC-003/REQ-024
Técnica: Transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 RF-015, BR-012) y CONFIRMADO (DEC-E125)
@supuesto: no

### Pasos
1. «Arepa» activa con 1 disponible; C1 envía un pedido con 1 «Arepa».
2. C2 consulta el catálogo.
3. E1 registra 5 unidades; C2 vuelve a consultar.

### Resultado esperado
- Paso 1: «Arepa» queda con 0 disponibles y 1 apartada; su estado sigue «activo».
- Paso 2: C2 la ve agotada y no la puede agregar.
- Paso 3: C2 la ve disponible otra vez.

---

## TC-223. SPEC-003/AC-019 (agotado manual prevalece)

Origen: SPEC-003/AC-019
REQ del MVP: SPEC-003/REQ-024
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 BR-012, BR-002) y CONFIRMADO (DEC-E46, DEC-E125)
@supuesto: no

### Pasos y resultado esperado
| Estado | Disponibles | El cliente ve |
|---|---|---|
| activo | 5 | disponible |
| activo | 0 | agotado |
| agotado (a mano) | 5 | agotado |
| desactivado | 5 | no lo ve |

---

## TC-224. SPEC-003/AC-020 (no se piden más unidades de las que hay)

Origen: SPEC-003/AC-020
REQ del MVP: SPEC-003/REQ-024
Técnica: Valores límite
Oráculo: supuesto (el carrito no aparta)
Origen del oráculo: APROBADO (SPEC-003 RF-016) y CONFIRMADO (DEC-E123); revisión S1 H-003
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- «Arepa» con 3 disponibles.

### Pasos
1. C1 agrega 3 «Arepa» en el chat e intenta una cuarta.
2. En la Mini App, C1 intenta pasar de 3.
3. Mientras C1 tiene 3 en su carrito sin enviar, C2 agrega 3 y envía su pedido.
4. C1 envía su pedido.

### Resultado esperado
- Pasos 1 y 2: no se permite la cuarta y se informa «solo quedan 3».
- Paso 3: el pedido de C2 se crea (el carrito de C1 no apartaba unidades).
- Paso 4: el pedido de C1 no se crea e informa que quedan 0.

---

## TC-225. SPEC-003/AC-021 (productos que ya existían)

Origen: SPEC-003/AC-021
REQ del MVP: SPEC-003/REQ-024
Técnica: GWT
Oráculo: supuesto (cómo se recuerda)
Origen del oráculo: APROBADO (SPEC-003 RF-017) y CONFIRMADO (DEC-E127)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- «Arepa» y «Jugo» registrados antes del inventario, activos.

### Pasos
1. Se activa el inventario.
2. C1 consulta el catálogo; E1 abre /catalogo y la gestión de la Mini App.
3. E1 registra 0 unidades de «Jugo».

### Resultado esperado
- Paso 1: ambos quedan con 0 disponibles.
- Paso 2: C1 los ve agotados; E1 ve el aviso «Productos sin cantidad registrada: Arepa, Jugo» y cada uno marcado «sin cantidad».
- Paso 3: «Jugo» ya no aparece en el aviso (su cantidad quedó registrada, aunque sea 0).

---

## TC-226. SPEC-003 (quién cambia y ve la cantidad)

Origen: SPEC-003/AC-017 (RF-005, RF-006, BR-001)
REQ del MVP: SPEC-003/REQ-024
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 RF-005, RF-006, BR-001, BR-003)
@supuesto: no

### Pasos
1. C1, D1 y E2 (de N2) intentan cambiar la cantidad de «Arepa» de N1.
2. A1 la cambia.

### Resultado esperado
- Paso 1: rechazado por falta de permisos; la cantidad no cambia; el cliente no ve las cifras de disponibles ni apartadas en el catálogo (solo «disponible», «agotado» o «quedan N» al llegar al límite).
- Paso 2: permitido.

---

## TC-227. SPEC-004/AC-029 (se aparta al enviar)

Origen: SPEC-004/AC-029
REQ del MVP: SPEC-004/REQ-025
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 RF-020, BR-011) y CONFIRMADO (DEC-E123)
@supuesto: no

### Pasos
1. «Arepa» con 3 disponibles; C1 arma un pedido de 2 (sin enviar).
2. C1 lo envía y confirma.

### Resultado esperado
- Paso 1: siguen 3 disponibles y 0 apartadas.
- Paso 2: el pedido se crea; quedan 1 disponible y 2 apartadas. Si el envío termina en el aviso de posible duplicado y C1 lo descarta, no se aparta nada.

---

## TC-228. SPEC-004/AC-030 (no alcanzan las unidades)

Origen: SPEC-004/AC-030
REQ del MVP: SPEC-004/REQ-025
Técnica: Valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 RF-020) y CONFIRMADO (DEC-E123)
@supuesto: no

### Pasos y resultado esperado
| Disponibles de «Arepa» | C1 envía | Resultado |
|---|---|---|
| 2 | 2 | pedido creado; 0 disponibles, 2 apartadas |
| 1 | 2 | no se crea; informa «solo queda 1 de Arepa»; nada se aparta |
| 3 «Arepa» y 0 «Jugo» | 1 Arepa y 1 Jugo | no se crea; no se aparta ninguna «Arepa» (todo o nada) |

---

## TC-229. SPEC-004/AC-031 (rechazo y cancelación devuelven)

Origen: SPEC-004/AC-031
REQ del MVP: SPEC-004/REQ-025
Técnica: Tabla de decisión
Oráculo: supuesto (cancelación automática por suscripción)
Origen del oráculo: APROBADO (SPEC-004 RF-021) y CONFIRMADO (DEC-E124); revisión S1 H-001
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Pedido con 2 «Arepa» apartadas (10 disponibles) | Resultado |
|---|---|
| el negocio lo rechaza | 12 disponibles, 0 apartadas |
| C1 lo cancela | 12 disponibles, 0 apartadas |
| E1 lo cancela | 12 disponibles, 0 apartadas |
| se cancela solo por suscripción vencida | 12 disponibles, 0 apartadas |
| se intenta cancelar después de «recogido» | rechazado; siguen 10 disponibles y 2 apartadas |

---

## TC-230. SPEC-004/CL-008 y SPEC-003/CL-004 (la última unidad)

Origen: SPEC-004/AC-029 (CL-008); SPEC-003 CL-004
REQ del MVP: SPEC-004/REQ-025
Técnica: Concurrencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 CL-008, SPEC-003 CL-004) y CONFIRMADO (DEC-E123)
@supuesto: no

### Pasos
1. «Arepa» con 1 disponible; C1 y C2 envían al mismo tiempo un pedido de 1 (se repite 20 veces).

### Resultado esperado
- En cada repetición se crea exactamente un pedido; el otro recibe el aviso de que no hay unidades suficientes. Nunca queda «Arepa» con disponibles negativas ni con 2 apartadas.

---

## TC-231. SPEC-006/AC-074 (entregado descuenta)

Origen: SPEC-006/AC-074
REQ del MVP: SPEC-006/REQ-026
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-063, BR-031) y CONFIRMADO (DEC-E124)
@supuesto: no

### Pasos
1. Pedido «en camino» con 2 «Arepa» apartadas («Arepa»: 5 disponibles, 2 apartadas). D1 lo marca entregado.

### Resultado esperado
- «Arepa» queda con 5 disponibles y 0 apartadas.

---

## TC-232. SPEC-006/AC-075 (con novedad también descuenta)

Origen: SPEC-006/AC-075
REQ del MVP: SPEC-006/REQ-026
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-063) y CONFIRMADO (DEC-E124)
@supuesto: no

### Pasos
1. Mismo pedido; D1 registra la novedad «Cliente no estaba».

### Resultado esperado
- «Arepa» queda con 5 disponibles y 0 apartadas (las 2 no vuelven); el negocio puede subir la cantidad a mano si el producto regresó.

---

## TC-233. SPEC-009/AC-013 (pedidos del negocio apartan)

Origen: SPEC-009/AC-013
REQ del MVP: SPEC-009/REQ-027
Técnica: Valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-014, BR-010) y CONFIRMADO (DEC-E126)
@supuesto: no

### Pasos
1. «Arepa» con 2 disponibles; E1 registra un pedido en el local con 2 «Arepa» y un valor libre «Bolsa» $500.
2. E1 intenta registrar otro con 1 «Arepa».

### Resultado esperado
- Paso 1: se registra; quedan 0 disponibles y 2 apartadas; el valor libre no toca el inventario.
- Paso 2: rechazado; informa que quedan 0 de «Arepa».

---

## TC-234. SPEC-009/AC-014 (entregar o cancelar un pedido del negocio)

Origen: SPEC-009/AC-014
REQ del MVP: SPEC-009/REQ-027
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-015) y CONFIRMADO (DEC-E124, DEC-E126)
@supuesto: no

### Pasos y resultado esperado
| Pedido del negocio con 2 «Arepa» apartadas (3 disponibles) | Resultado |
|---|---|
| en el local, E1 lo marca entregado | 3 disponibles, 0 apartadas |
| en el local, E1 lo cancela | 5 disponibles, 0 apartadas |
| a domicilio, D1 lo entrega | 3 disponibles, 0 apartadas |

---

## TC-235. SPEC-003/AC-016 y AC-017 en la Mini App (gestión)

Origen: SPEC-003/AC-016, AC-017
REQ del MVP: SPEC-003/REQ-024
Técnica: GWT (E2E)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 RF-013, RF-014)
@supuesto: no

### Pasos
1. E1 crea «Arepa» en la Mini App sin cantidad y luego con 10.
2. Ve «Arepa» con «10 disponibles · 2 apartadas», cambia la cantidad a 15 y confirma.

### Resultado esperado
- Paso 1: sin cantidad el formulario no deja guardar; con 10 se crea.
- Paso 2: la confirmación muestra 10 → 15; al confirmar se ve «15 disponibles · 2 apartadas».

---

## TC-236. SPEC-003/AC-020 en la Mini App (cliente)

Origen: SPEC-003/AC-020
REQ del MVP: SPEC-003/REQ-024
Técnica: GWT (E2E)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-003 RF-016)
@supuesto: no

### Pasos
1. «Arepa» con 3 disponibles; C1 toca «+» tres veces y una cuarta.

### Resultado esperado
- Al llegar a 3 el botón «+» se deshabilita y se ve «Quedan 3».
