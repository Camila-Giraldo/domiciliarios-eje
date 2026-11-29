# Casos de prueba: confirmación de recibido por el cliente (incremento 7)

Diseñados por S2 (realizado por el asistente Claude Code) el 2026-11-29; pendientes de la aprobación de Camila.
Alcance: SPEC-006/REQ-028 (AC-076 a AC-080, CL-013) y SPEC-007/REQ-029 (AC-018). Decisiones: DEC-E128 a DEC-E131. Revisión S1: qa/revision/informe-confirmacion.md (H-001 a H-004).

Datos sintéticos comunes: N1 con administrador A1, empleado E1, domiciliario D1 «Domiciliario Uno» y clientes del bot C1 y C2. Pedido P1 de C1 «en camino», total $11.000. Reloj: entrega el 2026-12-01 a las 10:00.

---

## TC-237. SPEC-006/AC-076 (aviso al cliente)

Origen: SPEC-006/AC-076
REQ del MVP: SPEC-006/REQ-028
Técnica: Tabla de decisión
Oráculo: supuesto (reemplaza el aviso de entregado)
Origen del oráculo: APROBADO (SPEC-006 RF-064) y CONFIRMADO (DEC-E128, DEC-E131); revisión S1 H-002
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Forma de pago de P1 | D1 lo marca entregado | C1 recibe |
|---|---|---|
| Efectivo (se cobra al entregar), D1 confirma que cobró | sí | «El domiciliario indicó que entregó tu pedido XXXXXX y cobró $11.000. ¿Lo recibiste?» con «Sí, lo recibí» y «No lo recibí» |
| Nequi (no se cobra al entregar) | sí | «El domiciliario indicó que entregó tu pedido XXXXXX. ¿Lo recibiste?» con los mismos botones |

- En ambos casos P1 queda «entregado» de una vez y C1 no recibe además el aviso anterior «Tu pedido fue entregado. ¡Gracias!».

---

## TC-238. SPEC-006/AC-077 y CL-013 («Sí, lo recibí»)

Origen: SPEC-006/AC-077
REQ del MVP: SPEC-006/REQ-028
Técnica: Transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-065, RF-067, CL-013) y CONFIRMADO (DEC-E128, DEC-E130)
@supuesto: no

### Pasos
1. A las 10:30, C1 toca «Sí, lo recibí».
2. Después toca «No lo recibí».

### Resultado esperado
- Paso 1: la trazabilidad de P1 registra «confirmado por el cliente» a las 10:30; P1 sigue «entregado»; C1 recibe un agradecimiento.
- Paso 2: se le informa que ya había respondido; no se registra nada más ni se avisa al negocio.

---

## TC-239. SPEC-006/AC-078 («No lo recibí»)

Origen: SPEC-006/AC-078
REQ del MVP: SPEC-006/REQ-028
Técnica: GWT
Oráculo: supuesto (contenido del aviso al negocio)
Origen del oráculo: APROBADO (SPEC-006 RF-066, BR-032) y CONFIRMADO (DEC-E129); revisión S1 H-003
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos
1. C1 toca «No lo recibí».

### Resultado esperado
- La trazabilidad registra «el cliente dice que no lo recibió» con fecha y hora.
- A1 y E1 reciben de inmediato un aviso con el número de P1, el nombre «Domiciliario Uno» y la hora de la entrega (10:00); sin teléfono ni dirección del cliente.
- P1 sigue «entregado» y sigue contando en ventas e inventario; C1 recibe que el negocio fue avisado.

---

## TC-240. SPEC-006/AC-079 (plazo de 24 horas)

Origen: SPEC-006/AC-079
REQ del MVP: SPEC-006/REQ-028
Técnica: Valores límite
Oráculo: supuesto (las 24 horas exactas valen)
Origen del oráculo: APROBADO (SPEC-006 RF-067) y CONFIRMADO (DEC-E130); revisión S1 H-001
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| C1 responde | Resultado |
|---|---|
| 2026-12-02 10:00:00 (24 horas exactas) | se registra la respuesta |
| 2026-12-02 10:00:01 | se le informa que el plazo para responder terminó; P1 queda «sin confirmar por el cliente» |

---

## TC-241. SPEC-006/AC-080 (a quién se le pide)

Origen: SPEC-006/AC-080
REQ del MVP: SPEC-006/REQ-028
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-064) y CONFIRMADO (DEC-E93, DEC-E131)
@supuesto: no

### Pasos y resultado esperado
| Pedido entregado | ¿Se pide confirmación? |
|---|---|
| Del bot, de C1 | sí, a C1 |
| Del negocio a domicilio con el teléfono de C2 | sí, a C2 |
| Del negocio a domicilio con un teléfono sin cuenta | no, a nadie |
| Del negocio en el local (lo entrega E1) | no |

---

## TC-242. SPEC-006 (solo responde el cliente del pedido)

Origen: SPEC-006/AC-077 (RNF de seguridad; BR-024)
REQ del MVP: SPEC-006/REQ-028
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 BR-024; contexto 3.2 y 3.3)
@supuesto: no

### Pasos
1. C2, D1 y E1 envían la respuesta de P1 (que es de C1).

### Resultado esperado
- Se rechaza sin registrar nada; solo C1 puede confirmar o reclamar P1.

---

## TC-243. SPEC-007/AC-018 (lo que se ve en el historial y la trazabilidad)

Origen: SPEC-007/AC-018
REQ del MVP: SPEC-007/REQ-029
Técnica: Tabla de decisión
Oráculo: supuesto (pedidos donde no aplica)
Origen del oráculo: APROBADO (SPEC-007 RF-010) y CONFIRMADO (DEC-E128 a DEC-E130); revisión S1 H-004
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Pedido entregado | El empleado ve |
|---|---|
| C1 tocó «Sí, lo recibí» a las 10:30 | «confirmado por el cliente» y 10:30 |
| C1 tocó «No lo recibí» a las 10:30 | «el cliente dice que no lo recibió» y 10:30 |
| C1 no respondió | «sin confirmar por el cliente» |
| Entregado antes de este cambio, en el local o sin cliente con Telegram | «no aplica» |

---

## TC-244. SPEC-006: el aviso del reclamo no expone datos del cliente

Origen: SPEC-006/AC-078 (RNF-010)
REQ del MVP: SPEC-006/REQ-028
Técnica: Inspección
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RNF-010; contexto 3.3)
@supuesto: no

### Pasos
1. Revisar los mensajes y registros (logs) de TC-237 a TC-239.

### Resultado esperado
- Ningún log contiene el teléfono, la dirección ni el ID de Telegram del cliente; el aviso al negocio no incluye su teléfono ni su dirección.
