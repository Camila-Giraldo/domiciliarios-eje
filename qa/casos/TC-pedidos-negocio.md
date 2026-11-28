# Casos de prueba: pedidos registrados por el negocio (SPEC-009/REQ-015)

Diseñados por S2 (realizado por el asistente Claude Code) el 2026-11-28; pendientes de la aprobación de Camila.
Alcance: SPEC-009/REQ-015 (AC-001 a AC-012; CL-001, CL-003; RF-010; RNF-002). Decisiones: DEC-E66, DEC-E67, DEC-E82, DEC-E87, DEC-E90 a DEC-E94, DEC-E107, DEC-E108, DEC-E118 a DEC-E121.

Datos sintéticos comunes (N1 «Arepas de Prueba»):
- Administrador A1 y empleado E1 de N1; domiciliario D1 de N1 disponible con tope 3; cliente del bot C1 de N1 con teléfono verificado +573000000031.
- Catálogo de N1: «Arepa» $6.000 activa; «Empanada» $2.500 agotada.
- Zona «Barrio Prueba» activa con tarifa $5.000; formas de pago activas «Efectivo» (se cobra al entregar) y «Nequi».
- Horario de N1: 08:00 a 20:00 todos los días; valor mínimo de compra $20.000.
- Punto de entrega sintético: 5.0700, -75.5100. Dirección «Calle 1 # 2-3». Teléfono externo +573000000099 (no es de ningún cliente).
- Reloj fijo: 2026-12-05 18:40 (hora de Colombia), salvo que el caso diga otra.

---

## TC-167. SPEC-009/AC-001 (pedido a domicilio completo)

Origen: SPEC-009/AC-001
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-001 a RF-004, BR-002, BR-005) y CONFIRMADO (DEC-E90, DEC-E91, DEC-E119)
@supuesto: no

### Precondiciones
- E1 es empleado activo de N1; suscripción de N1 vigente.

### Pasos
1. E1 registra un pedido «a domicilio»: 2 «Arepa» del catálogo y un ítem libre «Jugo de mora» por $4.000; forma de pago «Nequi»; zona «Barrio Prueba»; dirección «Calle 1 # 2-3»; teléfono +573000000099; punto 5.0700, -75.5100; casilla de autorización marcada.
2. Confirma el guardado.

### Resultado esperado
- El pedido queda en «en preparación» (no pasa por «recibido»), con tipo «a domicilio», origen «negocio» y E1 como responsable en la trazabilidad.
- Subtotal $16.000, tarifa $5.000, total $21.000.
- Queda guardada la autorización con fecha y hora 2026-12-05 18:40 y la versión vigente del aviso, puestas por el sistema.
- El punto 5.0700, -75.5100 es el destino de la ruta del pedido.

---

## TC-168. SPEC-009/CL-001 (sin punto en el mapa)

Origen: SPEC-009/AC-001 (CL-001)
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-003, CL-001) y CONFIRMADO (DEC-E82)
@supuesto: no

### Pasos
1. E1 registra el pedido de TC-167 sin marcar el punto de entrega y confirma.
2. Repite sin dirección, y luego sin teléfono.

### Resultado esperado
- En los tres intentos el sistema rechaza el guardado e informa el dato que falta (punto en el mapa, dirección o teléfono); no se crea ningún pedido.

---

## TC-169. SPEC-009/AC-002 (casilla de autorización sin marcar)

Origen: SPEC-009/AC-002
REQ del MVP: SPEC-009/REQ-015
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-004, RF-005, RF-007, BR-001)
@supuesto: no

### Pasos y resultado esperado
| Tipo | Datos de contacto | Casilla | Resultado |
|---|---|---|---|
| A domicilio | dirección y teléfono | sin marcar | rechazado: se debe certificar la autorización del titular |
| En el local | teléfono | sin marcar | rechazado: se debe certificar la autorización del titular |
| En el local | ninguno | sin marcar | guardado (no se exige la casilla) |
| En el local | teléfono | marcada | guardado con la autorización registrada |

- En los rechazos no se crea ningún pedido.

---

## TC-170. SPEC-009/AC-003 (teléfono sin cliente del bot)

Origen: SPEC-009/AC-003
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-006, BR-003) y CONFIRMADO (DEC-E93)
@supuesto: no

### Precondiciones
- Pedido de TC-167 (teléfono +573000000099, que no es de ningún cliente de N1).

### Pasos
1. El pedido pasa a «listo para recoger», se asigna a D1, D1 lo marca «recogido» y sale «en camino».

### Resultado esperado
- Cada cambio queda en la trazabilidad del pedido.
- Ninguna persona distinta del personal de N1 y de D1 recibe mensajes del bot por este pedido; no se envía pin de ubicación en vivo a ningún cliente.
- C1 (cliente de N1 con otro teléfono) no puede abrir el seguimiento del pedido en la Mini App (sin permiso).

---

## TC-171. SPEC-009/AC-004 (pedido en el local sin datos de contacto)

Origen: SPEC-009/AC-004
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-001, RF-002, RF-007, BR-005, BR-006)
@supuesto: no

### Pasos
1. E1 registra un pedido «en el local» con 1 «Arepa» y forma de pago «Efectivo», sin teléfono ni dirección, y confirma.

### Resultado esperado
- Queda en «en preparación», tipo «en el local», con E1 como responsable.
- No se pidió zona, punto en el mapa ni casilla; tarifa $0 y total $6.000; no hay autorización registrada.

---

## TC-172. SPEC-009/AC-005 (personas sin permiso)

Origen: SPEC-009/AC-005
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-011, RNF-001)
@supuesto: no

### Pasos
1. D1 (domiciliario de N1) intenta registrar el pedido de TC-171 en N1.
2. C1 (cliente de N1) intenta lo mismo.
3. Una cuenta sin papel en N1 intenta lo mismo.
4. A1 (administrador de N1) lo registra.

### Resultado esperado
- Pasos 1 a 3: rechazado por falta de permisos; no se crea pedido.
- Paso 4: guardado (el administrador también puede).

---

## TC-173. SPEC-009/AC-006 (mismo ciclo de despacho que los pedidos del bot)

Origen: SPEC-009/AC-006
REQ del MVP: SPEC-009/REQ-015
Técnica: Transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-008, BR-005; SPEC-005)
@supuesto: no

### Pasos
1. Con el pedido de TC-167, E1 lo marca «listo para recoger» y se lo asigna a D1.
2. D1 acepta, lo marca «recogido», comparte su ubicación en vivo, sale «en camino» y lo entrega (confirma que cobró si la forma de pago lo exige).
3. Con D1 en su tope (3 pedidos activos), E1 intenta asignarle un pedido del negocio más.

### Resultado esperado
- Pasos 1 y 2: el pedido recorre «listo para recoger» → «recogido» → «en camino» → «entregado» con las mismas reglas que un pedido del bot.
- Paso 3: rechazado por el tope del domiciliario, igual que con los pedidos del bot.

---

## TC-174. SPEC-009/AC-007 (conservación de 1 año del cliente sin cuenta)

Origen: SPEC-009/AC-007
REQ del MVP: SPEC-009/REQ-015
Técnica: Valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-009, BR-004) y CONFIRMADO (DEC-E87, DEC-E118, DEC-E121)
@supuesto: no

### Precondiciones
- Pedido P1 del negocio entregado el 2026-12-05 con teléfono +573000000099 y dirección «Calle 1 # 2-3». La parte del borrado del recorrido a 30 días se prueba en el incremento 5 (DEC-E121).

### Pasos
1. Corre la tarea diaria el 2027-12-04.
2. Corre la tarea diaria el 2027-12-05.
3. Variante: el mismo teléfono tiene otro pedido P2 del negocio el 2027-06-01; corre la tarea el 2027-12-05.

### Resultado esperado
- Paso 1: P1 conserva dirección y teléfono.
- Paso 2: la dirección, las referencias, el teléfono y el punto de entrega de P1 quedan vacíos y el pedido anonimizado; el total y los productos se conservan para reportes.
- Paso 3: P1 y P2 conservan sus datos (el plazo cuenta desde el último pedido de ese teléfono, P2).

---

## TC-175. SPEC-009/AC-008 (fuera de horario y por debajo del mínimo)

Origen: SPEC-009/AC-008
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-003, BR-007) y CONFIRMADO (DEC-E92)
@supuesto: no

### Pasos
1. Con el reloj a las 22:00 (N1 cerrado), E1 registra un pedido a domicilio de 1 «Arepa» ($6.000, por debajo del mínimo de $20.000) con todos sus datos y lo confirma.

### Resultado esperado
- Se guarda en «en preparación» con total $11.000; no se rechaza por horario ni por valor mínimo.

---

## TC-176. SPEC-009/AC-009 (teléfono de un cliente del bot)

Origen: SPEC-009/AC-009
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: supuesto (aviso al registrar)
Origen del oráculo: APROBADO (SPEC-009 RF-006, BR-003, flujo A3) y CONFIRMADO (DEC-E93, DEC-E120)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- E1 registra un pedido a domicilio con el teléfono +573000000031 (el de C1).

### Pasos
1. El pedido se guarda; luego pasa a «listo para recoger», «recogido» y «en camino».
2. C1 abre el enlace del mapa; luego pide «ver estado» y trata de cancelar el pedido.

### Resultado esperado
- C1 recibe un aviso al registrarse el pedido y uno en cada cambio de estado; el de «en camino» trae el botón al mapa y C1 ve la posición del domiciliario en la Mini App.
- C1 no ve el pedido en «ver estado» ni en «mis pedidos» y no puede cancelarlo (DEC-E120).

---

## TC-177. SPEC-009/AC-010 (cierre de un pedido en el local)

Origen: SPEC-009/AC-010
REQ del MVP: SPEC-009/REQ-015
Técnica: Transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-012, BR-008) y CONFIRMADO (DEC-E94)
@supuesto: no

### Pasos
1. Con el pedido de TC-171 «en preparación», E1 lo marca «entregado» sin confirmar; luego confirma.
2. Otro pedido «en el local»: D1 y C1 intentan marcarlo «entregado».
3. Ese mismo pedido: E1 intenta marcarlo «listo para recoger» o asignarlo.
4. E1 lo cancela con motivo y confirmación.

### Resultado esperado
- Paso 1: primero pide confirmación sin cambiar nada; al confirmar queda «entregado» con fecha, hora y E1 como responsable, y cuenta como venta.
- Paso 2: rechazado por falta de permisos.
- Paso 3: rechazado: un pedido en el local no pasa por «listo para recoger», «recogido» ni «en camino».
- Paso 4: queda «cancelado» con el motivo y el responsable.

---

## TC-178. SPEC-009/AC-011 (suscripción vencida)

Origen: SPEC-009/AC-011
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-013) y CONFIRMADO (DEC-E107)
@supuesto: no

### Pasos
1. Con la suscripción de N1 vencida, E1 intenta registrar un pedido a domicilio y uno en el local.

### Resultado esperado
- Ambos se rechazan informando que el negocio tiene la suscripción vencida; no se crea pedido.

---

## TC-179. SPEC-009/AC-012 (fecha automática)

Origen: SPEC-009/AC-012
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-002) y CONFIRMADO (DEC-E108)
@supuesto: no

### Pasos
1. Con el reloj en 2026-12-05 18:40, E1 registra un pedido enviando además una fecha distinta (2026-12-01 09:00).

### Resultado esperado
- El pedido queda con fecha 2026-12-05 18:40; la fecha enviada se ignora y no hay forma de cambiarla después.

---

## TC-180. SPEC-009/CL-003 (negocio sin zonas activas)

Origen: SPEC-009/AC-001 (CL-003)
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 CL-003, BR-007) y CONFIRMADO (DEC-E82, DEC-E92)
@supuesto: no

### Pasos
1. N1 sin zonas activas: E1 intenta registrar un pedido a domicilio.
2. En el mismo N1 registra uno en el local.

### Resultado esperado
- Paso 1: rechazado; informa que el negocio debe configurar al menos una zona de cobertura activa.
- Paso 2: guardado.

---

## TC-181. SPEC-009/AC-001 (validación de los datos del consumo)

Origen: SPEC-009/AC-001 (RF-002, BR-006, BR-007)
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia y valores límite
Oráculo: supuesto (límites del ítem libre)
Origen del oráculo: APROBADO (SPEC-009 RF-002, BR-006, BR-007)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Dato enviado | Resultado |
|---|---|
| Sin forma de pago | rechazado: forma de pago obligatoria |
| Forma de pago inactiva o de otro negocio | rechazado |
| Zona inactiva o de otro negocio (a domicilio) | rechazado |
| «Empanada» agotada o un producto de otro negocio | rechazado: producto no disponible |
| Sin productos ni ítems libres | rechazado |
| Ítem libre de $0 o sin descripción | rechazado |
| Ítem libre de $1 con descripción de 1 carácter | guardado |
| Ítem libre con descripción de 81 caracteres | rechazado (máximo 80) |
| Cantidad 0 de un producto | rechazado |

---

## TC-182. SPEC-009/RF-010 (confirmación previa)

Origen: SPEC-009/AC-001 (RF-010)
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-010)
@supuesto: no

### Pasos
1. E1 envía el pedido de TC-171 sin confirmar.

### Resultado esperado
- El sistema muestra el resumen con el total y pide confirmación; no se crea ningún pedido hasta que confirme.

---

## TC-183. SPEC-009/RNF-002 (aislamiento entre negocios)

Origen: SPEC-009/AC-005 (RNF-002)
REQ del MVP: SPEC-009/REQ-015
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RNF-001, RNF-002)
@supuesto: no

### Pasos
1. E2, empleado de N2, intenta registrar un pedido en N1, marcar «entregado» un pedido en el local de N1 y ver el seguimiento de un pedido del negocio de N1.

### Resultado esperado
- Las tres acciones se rechazan sin revelar datos del pedido ni del cliente de N1.

---

## TC-184. SPEC-009: mensajes y registros sin datos sensibles

Origen: SPEC-009/AC-001 (BR-001; regla crítica de datos personales)
REQ del MVP: SPEC-009/REQ-015
Técnica: Inspección
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 BR-001; contexto 3.3)
@supuesto: no

### Pasos
1. Revisar los mensajes del bot y los registros (logs) producidos en TC-167, TC-173 y TC-176.

### Resultado esperado
- Ningún log contiene el teléfono, la dirección, las coordenadas ni el ID de Telegram del cliente; los mensajes al personal y al domiciliario solo muestran la dirección y el teléfono donde el flujo de despacho ya los muestra («Ver datos» del domiciliario).

---

## TC-185. SPEC-009/AC-001 en la Mini App (formulario y mapa)

Origen: SPEC-009/AC-001 (flujo principal pasos 1 a 10; CL-001)
REQ del MVP: SPEC-009/REQ-015
Técnica: GWT (E2E)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-009 RF-003, RF-010, CL-001)
@supuesto: no

### Pasos
1. E1 abre «Registrar pedido» desde el bot; elige «a domicilio», agrega 2 «Arepa», forma de pago, zona, dirección y teléfono, sin tocar el mapa.
2. Toca el mapa para marcar el punto; marca la casilla de autorización.
3. Toca «Guardar» y confirma.

### Resultado esperado
- Paso 1: «Guardar» no se habilita y se indica que falta marcar el punto de entrega.
- Paso 2: se ve el pin y el total $17.000 (subtotal $12.000 + tarifa $5.000).
- Paso 3: aparece el diálogo de confirmación con el resumen; al confirmar se informa el número del pedido creado «en preparación».
