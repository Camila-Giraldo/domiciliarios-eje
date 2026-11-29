# Casos de prueba: historial, trazabilidad, reportes y recorridos (incremento 5)

Diseñados por S2 (realizado por el asistente Claude Code) el 2026-11-28; pendientes de la aprobación de Camila.
Alcance: SPEC-007/REQ-018 (AC-001 a AC-006, AC-014, AC-016, AC-017; CL-001, CL-003, CL-005, CL-006), SPEC-007/REQ-019 (AC-007 a AC-013, AC-015; CL-002, CL-004), SPEC-006/REQ-020 (AC-064, AC-065; CL-011) y la parte de 30 días de SPEC-009 AC-007 (DEC-E121). Decisiones: DEC-E15, DEC-E18, DEC-E28, DEC-E33, DEC-E34, DEC-E59, DEC-E66, DEC-E69, DEC-E87, DEC-E103.
Canal: el historial, la trazabilidad, los reportes y el mapa del recorrido se ven en la Mini App (abiertos con /historial y /reportes del bot), porque los filtros y las tablas no caben bien en el chat.

Datos sintéticos comunes:
- N1 «Arepas de Prueba» con administrador A1, empleado E1, domiciliario D1 «Domiciliario Uno» y cliente del bot C1 «Cliente Uno» (teléfono +573000000031). N2 «Negocio B» con administrador A2. Dueño de la plataforma P.
- Zonas de N1: «Centro» tarifa $5.000 y «Norte» tarifa $7.000. Productos: «Arepa» $6.000, «Jugo» $4.000, «Pan» $2.000 (desactivado después de venderse).
- Hoy: 2026-12-05 (hora de Colombia).

---

## TC-196. SPEC-007/AC-001 y CL-005 (trazabilidad completa)

Origen: SPEC-007/AC-001
REQ del MVP: SPEC-007/REQ-018
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-001, BR-001, CL-005) y CONFIRMADO (DEC-E69)
@supuesto: no

### Precondiciones
- Pedido P1 de C1 por el bot que pasó por «recibido» 10:00, «en preparación» 10:02 (E1), «listo para recoger» 10:15 (E1), «recogido» 10:20 (D1), «en camino» 10:22 (D1) y «entregado» 10:40 (D1).

### Pasos
1. E1 pide la trazabilidad de P1.

### Resultado esperado
- Seis eventos en orden cronológico, cada uno con fecha, hora, estado alcanzado y el nombre del responsable («Cliente Uno», «Empleado Prueba», «Domiciliario Uno»); «recogido» aparece entre «listo para recoger» y «en camino».

---

## TC-197. SPEC-007/AC-002 (novedad y entrega sin datos sensibles)

Origen: SPEC-007/AC-002
REQ del MVP: SPEC-007/REQ-018
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-002, RNF-002)
@supuesto: no

### Pasos
1. E1 ve la trazabilidad de P2 (terminó «con novedad»: «Cliente no estaba») y de P1 (entregado con cobro confirmado).

### Resultado esperado
- P2 muestra la novedad «Cliente no estaba»; P1 muestra la entrega y si el cobro se confirmó.
- Ninguna respuesta contiene el teléfono, la dirección, las coordenadas ni el ID de Telegram del cliente.

---

## TC-198. SPEC-007/AC-003 (pedido de otro negocio)

Origen: SPEC-007/AC-003
REQ del MVP: SPEC-007/REQ-018
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-009, BR-006, E2)
@supuesto: no

### Pasos
1. A1 pide la trazabilidad de un pedido de N2 y lo busca en su historial.

### Resultado esperado
- Responde «pedido no encontrado», sin datos del pedido; el pedido de N2 no aparece en el historial de N1.

---

## TC-199. SPEC-007/AC-004 (dueño de la plataforma)

Origen: SPEC-007/AC-004
REQ del MVP: SPEC-007/REQ-018
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 BR-006, E4)
@supuesto: no

### Pasos
1. P intenta ver la trazabilidad de P1, el historial de N1 y cada reporte de N1.

### Resultado esperado
- Todo se rechaza sin entregar información.

---

## TC-200. SPEC-007/AC-005 y CL-001 (filtros del historial)

Origen: SPEC-007/AC-005
REQ del MVP: SPEC-007/REQ-018
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-003, BR-007, A1, CL-001) y CONFIRMADO (DEC-E59, DEC-E66)
@supuesto: no

### Precondiciones
- Hoy: P1 (bot, Centro, D1, entregado), P3 (negocio a domicilio, Norte, D1, cancelado), P4 (negocio en el local, entregado). Ayer: P5 (bot, Centro, en preparación).

### Pasos y resultado esperado
| Filtro | Resultado |
|---|---|
| Ninguno | P1, P3, P4 (solo hoy) |
| Desde ayer hasta hoy | P1, P3, P4, P5 |
| Estado «entregado» | P1, P4 |
| Domiciliario D1 | P1, P3 |
| Zona «Centro», desde ayer | P1, P5 |
| Origen «cliente por el bot» | P1 |
| Origen «negocio, a domicilio» | P3 |
| Origen «negocio, en el local» | P4 |
| Estado «entregado» y origen «negocio, en el local» | P4 |
| Un día sin pedidos (2026-11-01) | lista vacía, sin error |

---

## TC-201. SPEC-007/AC-006 (sin vinculación activa)

Origen: SPEC-007/AC-006
REQ del MVP: SPEC-007/REQ-018
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RNF-001, E1)
@supuesto: no

### Pasos
1. Intentan ver el historial o la trazabilidad de N1: una cuenta sin papel, C1, D1 y un empleado suspendido de N1.

### Resultado esperado
- Todos se rechazan: se requiere ser administrador o empleado activo de N1.

---

## TC-202. SPEC-007/AC-014 (nombre del cliente y zona)

Origen: SPEC-007/AC-014
REQ del MVP: SPEC-007/REQ-018
Técnica: GWT
Oráculo: supuesto (cliente sin cuenta)
Origen del oráculo: APROBADO (SPEC-007 RF-002) y CONFIRMADO (DEC-E103)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos
1. E1 ve en el historial y en la trazabilidad P1 (de C1, zona Centro) y P3 (registrado por el negocio para un teléfono sin cuenta).

### Resultado esperado
- P1 muestra «Cliente Uno» y «Centro»; P3 muestra «Cliente sin cuenta» y «Norte».
- Ninguno muestra teléfono ni dirección.

---

## TC-203. SPEC-007/AC-016 (pedido anonimizado)

Origen: SPEC-007/AC-016
REQ del MVP: SPEC-007/REQ-018
Técnica: GWT
Oráculo: supuesto (texto que se muestra en lugar del cliente, el mismo de TC-202)
Origen del oráculo: APROBADO (SPEC-007 BR-010) y CONFIRMADO (DEC-E87)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos
1. P6 entregado de $11.000 quedó anonimizado (sin cliente, dirección ni teléfono). A1 consulta el historial y el reporte por estado de su fecha.

### Resultado esperado
- P6 aparece como «Cliente anonimizado», sin datos del cliente, y cuenta como entregado; su tarifa y sus productos siguen sumando en los reportes.

---

## TC-204. SPEC-007/AC-017 y CL-006 (rango de fechas)

Origen: SPEC-007/AC-017
REQ del MVP: SPEC-007/REQ-018
Técnica: Valores límite
Oráculo: supuesto (rango máximo)
Origen del oráculo: APROBADO (SPEC-007 CL-006)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Desde | Hasta | Resultado |
|---|---|---|
| 2026-12-10 | 2026-12-01 | rechazado: el rango no es válido |
| 2026-12-05 | 2026-12-05 | aceptado (un día) |
| 2025-12-05 | 2026-12-05 | aceptado (366 días) |
| 2025-12-04 | 2026-12-05 | rechazado: máximo 366 días |
| fecha mal escrita («2026-13-01») | | rechazado: fecha no válida |

- Se aplica igual al historial y a los reportes.

---

## TC-205. SPEC-007/CL-003 (cancelado por suscripción vencida)

Origen: SPEC-007/AC-001 (CL-003)
REQ del MVP: SPEC-007/REQ-018
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 CL-003) y CONFIRMADO (DEC-E26)
@supuesto: no

### Pasos
1. P7 se canceló cuando el dueño de la plataforma marcó vencida la suscripción de N1. A1 ve su trazabilidad.

### Resultado esperado
- El último evento es «cancelado» con responsable «Dueño de la plataforma» y motivo «suscripción vencida».

---

## TC-206. SPEC-007/AC-007 (reporte por estado)

Origen: SPEC-007/AC-007
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT
Oráculo: supuesto (qué fecha ubica al pedido)
Origen del oráculo: APROBADO (SPEC-007 RF-004, BR-007) y CONFIRMADO (DEC-E59, DEC-E66)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- 2026-12-03: 1 entregado. 2026-12-04: 1 cancelado y 1 rechazado. 2026-12-05: 2 entregados (uno del bot y uno en el local), 1 con novedad y 1 en preparación (registrado por el negocio a domicilio).

### Pasos
1. A1 genera el reporte sin rango (hoy).
2. A1 lo genera del 2026-12-03 al 2026-12-05.

### Resultado esperado
- Paso 1: total 4 — entregado 2, con novedad 1, en preparación 1; sin desglose diario.
- Paso 2: total 7 — entregado 3, cancelado 1, rechazado 1, con novedad 1, en preparación 1; desglose: 12-03 (entregado 1), 12-04 (cancelado 1, rechazado 1), 12-05 (entregado 2, con novedad 1, en preparación 1).
- El pedido se ubica en el día en que se creó (hora de Colombia).

---

## TC-207. SPEC-007/AC-008 (reporte por zona)

Origen: SPEC-007/AC-008
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-005, BR-003, BR-008) y CONFIRMADO (DEC-E34, DEC-E66)
@supuesto: no

### Precondiciones
- Hoy: Centro: 2 entregados (uno del bot y uno del negocio a domicilio) y 1 cancelado; Norte: 1 entregado; además 1 pedido en el local entregado.

### Pasos
1. A1 genera el reporte por zona de hoy.

### Resultado esperado
- Centro: 2 entregados, $10.000 en tarifas; otros estados: cancelado 1.
- Norte: 1 entregado, $7.000 en tarifas.
- El pedido en el local no aparece.

---

## TC-208. SPEC-007/AC-009 (no entregados aparte)

Origen: SPEC-007/AC-009
REQ del MVP: SPEC-007/REQ-019
Técnica: Tabla de decisión
Oráculo: supuesto (cómo se muestran aparte en ventas)
Origen del oráculo: APROBADO (SPEC-007 BR-003, BR-004) y CONFIRMADO (DEC-E34)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Pedido de hoy con 1 «Arepa» en Centro | Tarifa en zonas | Arepa en ventas | Conteo aparte |
|---|---|---|---|
| entregado | suma $5.000 | 1 unidad, $6.000 | — |
| cancelado | no suma | no suma | zonas y ventas: cancelado 1 |
| rechazado | no suma | no suma | zonas y ventas: rechazado 1 |
| con novedad | no suma | no suma | zonas y ventas: con novedad 1 |

- En ventas, los pedidos no entregados se muestran como cantidad de pedidos por estado, no por producto.

---

## TC-209. SPEC-007/AC-010 y AC-013 (quién ve los reportes)

Origen: SPEC-007/AC-010, AC-013
REQ del MVP: SPEC-007/REQ-019
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-008, BR-002) y CONFIRMADO (DEC-E33)
@supuesto: no

### Pasos
1. E1, D1, C1, P y A2 piden cada reporte de N1; A1 también.

### Resultado esperado
- E1, D1, C1 y P: rechazado por falta de permisos; A2: rechazado (no es su negocio). A1: permitido.

---

## TC-210. SPEC-007/AC-011 (ventas del catálogo)

Origen: SPEC-007/AC-011
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT
Oráculo: supuesto (pedido con productos y valor libre)
Origen del oráculo: APROBADO (SPEC-007 RF-006, BR-009) y CONFIRMADO (DEC-E66)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- Hoy, entregados: bot con 3 «Arepa»; negocio en el local con 2 «Jugo»; negocio a domicilio con 1 «Arepa» y un valor libre «Empaque especial» $3.000; negocio en el local solo con valor libre $10.000.

### Pasos
1. A1 genera el reporte de ventas de hoy.

### Resultado esperado
- «Arepa» 4 unidades, $24.000; «Jugo» 2 unidades, $8.000 (en ese orden).
- Los valores libres no aparecen ni suman; las líneas del catálogo de un pedido mixto sí cuentan.

---

## TC-211. SPEC-007/AC-015 y CL-002 (desempate)

Origen: SPEC-007/AC-015
REQ del MVP: SPEC-007/REQ-019
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 CL-002, BR-007) y CONFIRMADO (DEC-E59)
@supuesto: no

### Pasos y resultado esperado
| Productos con 10 unidades entregadas cada uno | Orden |
|---|---|
| «Arepa» $60.000 y «Jugo» $40.000 | Arepa, Jugo |
| «Bandeja» $50.000 y «Almuerzo» $50.000 | Almuerzo, Bandeja |
| «Té» 12 unidades $12.000, «Arepa» 10 unidades $60.000 | Té, Arepa (manda la cantidad) |

---

## TC-212. SPEC-007/AC-012 (producto desactivado)

Origen: SPEC-007/AC-012
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-007, BR-005) y CONFIRMADO (DEC-E28)
@supuesto: no

### Pasos
1. Hoy se entregaron 2 «Pan»; después se desactivó «Pan». A1 genera el reporte de ventas de hoy.

### Resultado esperado
- «Pan» aparece con 2 unidades y $4.000, marcado como desactivado.

---

## TC-213. SPEC-007/CL-004 (solo valores libres)

Origen: SPEC-007/AC-011 (CL-004)
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 CL-004)
@supuesto: no

### Pasos
1. Hoy solo hubo un pedido del negocio entregado con valor libre. A1 genera el reporte de ventas.

### Resultado esperado
- Lista vacía, total de unidades 0, y el aviso de que no hubo ventas de productos del catálogo en el período.

---

## TC-214. SPEC-007/CL-001 (reportes sin pedidos)

Origen: SPEC-007/AC-007 (CL-001)
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 CL-001)
@supuesto: no

### Pasos
1. A1 genera los tres reportes de un día sin pedidos.

### Resultado esperado
- Respuesta correcta con totales en 0 y listas vacías, sin error.

---

## TC-215. SPEC-006/AC-064 (recorrido de un pedido finalizado)

Origen: SPEC-006/AC-064
REQ del MVP: SPEC-006/REQ-020
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-059, BR-024, BR-025) y CONFIRMADO (DEC-E15, DEC-E33)
@supuesto: no

### Precondiciones
- P1 entregado hace 10 días con 3 puntos de recorrido guardados.

### Pasos
1. A1 abre el recorrido de P1.
2. E1 y A2 intentan abrirlo.
3. A1 intenta abrir el recorrido de un pedido que sigue «en camino».

### Resultado esperado
- Paso 1: los 3 puntos en orden, con su hora, y el punto de entrega.
- Paso 2: rechazado (el empleado no ve recorridos; A2 no es del negocio).
- Paso 3: rechazado: el recorrido se consulta cuando el pedido terminó (mientras va en camino se usa el mapa en vivo).

---

## TC-216. SPEC-006/AC-065 y CL-011 (borrado a los 30 días)

Origen: SPEC-006/AC-065
REQ del MVP: SPEC-006/REQ-020
Técnica: Valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-060, BR-025, CL-011) y CONFIRMADO (DEC-E15)
@supuesto: no

### Precondiciones
- P1 entregado el 2026-11-05 a las 10:40 con puntos de recorrido.

### Pasos
1. A1 abre el recorrido el 2026-12-05 a las 10:40:00 (720 horas exactas).
2. A1 lo abre a las 10:40:01.
3. Corre la revisión de cada minuto.

### Resultado esperado
- Paso 1: se ve el recorrido.
- Paso 2: se informa que el recorrido se eliminó por la política de privacidad; se siguen viendo el estado final, su fecha, hora y responsable.
- Paso 3: los puntos de P1 ya no están en la base; su trazabilidad sigue completa.

---

## TC-217. SPEC-009/AC-007 (borrado del recorrido de un pedido del negocio)

Origen: SPEC-009/AC-007 (parte de 30 días, DEC-E121)
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-009, BR-004) y CONFIRMADO (DEC-E87, DEC-E121)
@supuesto: no

### Pasos
1. Un pedido a domicilio registrado por el negocio se entregó hace 31 días; corre la revisión de cada minuto.

### Resultado esperado
- Se borran sus puntos de recorrido; la dirección y el teléfono del pedido se conservan (se borran al año, TC-174).

---

## TC-218. SPEC-007/AC-005 y AC-001 en la Mini App (historial y trazabilidad)

Origen: SPEC-007/AC-005, AC-001
REQ del MVP: SPEC-007/REQ-018
Técnica: GWT (E2E)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-001, RF-003)
@supuesto: no

### Pasos
1. E1 abre «Historial» desde el bot: ve los pedidos de hoy.
2. Filtra por estado «entregado» y toca un pedido.

### Resultado esperado
- Paso 1: la lista de hoy con número, estado, origen, zona y total.
- Paso 2: la lista se actualiza con el filtro; al tocar el pedido se ve su trazabilidad en orden. El empleado no ve la pestaña «Reportes».

---

## TC-219. SPEC-007/AC-007, AC-008 y AC-011 en la Mini App (reportes)

Origen: SPEC-007/AC-007, AC-008, AC-011
REQ del MVP: SPEC-007/REQ-019
Técnica: GWT (E2E)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-007 RF-004 a RF-006)
@supuesto: no

### Pasos
1. A1 abre «Reportes», elige un rango de 3 días y revisa los tres reportes.

### Resultado esperado
- Por estado: totales y el desglose por día; por zona: entregados y valor de tarifas por zona; ventas: productos en orden con unidades y valor, y los desactivados marcados.
