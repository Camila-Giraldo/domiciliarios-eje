<!--
Agente: Specification Agent
Proveedor: gemini
Modelo: gemini-3.7-flash
Fecha: 2026-11-27 20:56
Petición: priorizar MVP. Arma la sección Requisitos de docs/mvp.md a partir de las 9 SPEC aprobadas adjuntas. Regla del proyecto (DEC-E96, DEC-E80): nada queda fuera; todo se construye. El MVP es el incremento 1, y la columna Prioridad indica el incremento: «Debe (incremento 1)» para lo que entra en el primer corte de punta a punta, y «Incremento 2», «Incremento 3»... para lo demás, en el orden en que conviene construirlo. No uses «No» ni dejes requisitos en «Fuera del MVP»: esa lista debe quedar vacía o decir «Ninguno (DEC-E80)». Incremento 1 (DEC-E96): registro del negocio y del personal con sus autorizaciones básicas, configuración del negocio y catálogo, pedido del cliente por el bot, confirmación, asignación, «recogido», «en camino» con ubicación en tiempo real y entrega. Incrementos siguientes: mapa y ruta en la Mini App, seguimiento por el chat de Telegram, reportes e historial, privacidad completa (SPEC-008) y pedidos registrados por el negocio (SPEC-009); propón tú el orden y justifícalo por dependencias. Agrupa los requisitos por funcionalidad (un REQ puede cubrir varios RF de la misma SPEC) para que la tabla sea manejable, citando los RF y AC exactos.
-->

## Requisitos            (dueño: Especificaciones)

| REQ | SPEC | Prioridad | Canal(es) | AC verificables | Depende de | Origen |
|-----|------|-----------|-----------|-----------------|------------|--------|
| SPEC-001/REQ-001 | SPEC-001 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-016, AC-017, AC-018, AC-019, AC-020, AC-025 (cubre RF-001 a RF-008, RF-017 a RF-020, RF-025) | Ninguno | CONFIRMADO (DEC-E96, DEC-E01, DEC-E36, DEC-E77, DEC-E81) |
| SPEC-001/REQ-002 | SPEC-001 | Debe (incremento 1) | telegram | AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015, AC-025 (cubre RF-009 a RF-016, RF-025) | SPEC-001/REQ-001 | CONFIRMADO (DEC-E96, DEC-E02, DEC-E03, DEC-E38, DEC-E42) |
| SPEC-002/REQ-003 | SPEC-002 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-017, AC-018, AC-019, AC-020, AC-021, AC-022 (cubre RF-001 a RF-013, RF-020, RF-021) | SPEC-001/REQ-001 | CONFIRMADO (DEC-E96, DEC-E40, DEC-E41, DEC-E43, DEC-E51, DEC-E53, DEC-E57) |
| SPEC-002/REQ-004 | SPEC-002 | Debe (incremento 1) | telegram | AC-011, AC-012, AC-013, AC-014, AC-015, AC-016 (cubre RF-014 a RF-019) | SPEC-001/REQ-001 | CONFIRMADO (DEC-E96, DEC-E26) |
| SPEC-003/REQ-005 | SPEC-003 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012 (cubre RF-001 a RF-010) | SPEC-001/REQ-001, SPEC-002/REQ-003 | CONFIRMADO (DEC-E96, DEC-E06, DEC-E27, DEC-E28, DEC-E45, DEC-E46, DEC-E48, DEC-E49) |
| SPEC-004/REQ-006 | SPEC-004 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-019, AC-020 (cubre RF-001 a RF-010, RF-016, RF-017) | SPEC-002/REQ-003, SPEC-003/REQ-005 | CONFIRMADO (DEC-E96, DEC-E04, DEC-E07, DEC-E08, DEC-E10, DEC-E20, DEC-E29, DEC-E50, DEC-E52) |
| SPEC-004/REQ-007 | SPEC-004 | Debe (incremento 1) | telegram | AC-014, AC-015, AC-016, AC-017, AC-018 (cubre RF-011 a RF-015) | SPEC-004/REQ-006 | CONFIRMADO (DEC-E96, DEC-E13, DEC-E21, DEC-E22, DEC-E69) |
| SPEC-005/REQ-008 | SPEC-005 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009 (cubre RF-001 a RF-006) | SPEC-001/REQ-002, SPEC-004/REQ-007 | CONFIRMADO (DEC-E96, DEC-E11, DEC-E12, DEC-E23, DEC-E30, DEC-E54, DEC-E79) |
| SPEC-005/REQ-009 | SPEC-005 | Debe (incremento 1) | telegram | AC-010, AC-011, AC-012, AC-013, AC-014 (cubre RF-007 a RF-012) | SPEC-005/REQ-008 | CONFIRMADO (DEC-E96, DEC-E31, DEC-E32, DEC-E69) |
| SPEC-006/REQ-010 | SPEC-006 | Debe (incremento 1) | telegram | AC-050, AC-051, AC-052, AC-053, AC-054, AC-055, AC-056, AC-066, AC-067 (cubre RF-050 a RF-055) | SPEC-005/REQ-009 | CONFIRMADO (DEC-E96, DEC-E14, DEC-E21, DEC-E22, DEC-E38, DEC-E55, DEC-E56, DEC-E57, DEC-E75) |
| SPEC-006/REQ-011 | SPEC-006 | Incremento 2 | telegram | AC-059, AC-060, AC-061, AC-062, AC-063, AC-068 (cubre RF-057, RF-058, RF-061) | SPEC-006/REQ-010 | CONFIRMADO (DEC-E16, DEC-E73, DEC-E74) |
| SPEC-006/REQ-012 | SPEC-006 | Incremento 2 | telegram | AC-057, AC-058, AC-069, AC-070, AC-071, AC-072 (cubre RF-056, RF-062) | SPEC-006/REQ-010 | CONFIRMADO (DEC-E24, DEC-E67, DEC-E73, DEC-E79, DEC-E93) |
| SPEC-004/REQ-013 | SPEC-004 | Incremento 2 | telegram | AC-021, AC-022, AC-023 (cubre RF-018, RF-019) | SPEC-004/REQ-006 | CONFIRMADO (DEC-E68, DEC-E74) |
| SPEC-002/REQ-014 | SPEC-002 | Incremento 2 | telegram | AC-023, AC-024 (cubre RF-022, RF-023) | SPEC-002/REQ-003 | CONFIRMADO (DEC-E68) |
| SPEC-009/REQ-015 | SPEC-009 | Incremento 3 | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010 (cubre RF-001 a RF-012) | SPEC-002/REQ-003, SPEC-003/REQ-005, SPEC-005/REQ-009, SPEC-006/REQ-011 | CONFIRMADO (DEC-E66, DEC-E67, DEC-E82, DEC-E86, DEC-E90, DEC-E91, DEC-E92, DEC-E93, DEC-E94) |
| SPEC-001/REQ-016 | SPEC-001 | Incremento 3 | telegram | AC-021, AC-022, AC-023, AC-024 (cubre RF-021 a RF-024) | SPEC-001/REQ-002, SPEC-005/REQ-009 | CONFIRMADO (DEC-E70, DEC-E83) |
| SPEC-005/REQ-017 | SPEC-005 | Incremento 3 | telegram | AC-015, AC-016 (cubre RF-013) | SPEC-001/REQ-016 | CONFIRMADO (DEC-E70, DEC-E83) |
| SPEC-007/REQ-018 | SPEC-007 | Incremento 4 | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006 (cubre RF-001 a RF-003, RF-009) | SPEC-005/REQ-009, SPEC-006/REQ-010, SPEC-009/REQ-015 | CONFIRMADO (DEC-E33, DEC-E59, DEC-E66, DEC-E69) |
| SPEC-007/REQ-019 | SPEC-007 | Incremento 4 | telegram | AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013 (cubre RF-004 a RF-008) | SPEC-007/REQ-018 | CONFIRMADO (DEC-E18, DEC-E28, DEC-E34, DEC-E59) |
| SPEC-006/REQ-020 | SPEC-006 | Incremento 4 | telegram | AC-064, AC-065 (cubre RF-059, RF-060) | SPEC-006/REQ-010, SPEC-007/REQ-018 | CONFIRMADO (DEC-E15, DEC-E33) |
| SPEC-008/REQ-021 | SPEC-008 | Incremento 5 | telegram | AC-001, AC-002, AC-003, AC-004, AC-005 (cubre RF-001 a RF-006) | SPEC-001/REQ-001, SPEC-004/REQ-006 | CONFIRMADO (DEC-E36, DEC-E77, DEC-E81, Ley 1581 art. 8 y 12) |
| SPEC-008/REQ-022 | SPEC-008 | Incremento 5 | telegram | AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-015 (cubre RF-007 a RF-014, RF-016 a RF-018) | SPEC-008/REQ-021, SPEC-005/REQ-009 | CONFIRMADO (DEC-E37, DEC-E84, DEC-E85, DEC-E88, DEC-E89, Ley 1581 art. 14 y 15) |
| SPEC-008/REQ-023 | SPEC-008 | Incremento 5 | telegram | AC-014 (cubre RF-015) | SPEC-008/REQ-022, SPEC-009/REQ-015 | CONFIRMADO (DEC-E87, Decreto 1377 art. 11) |

### Bloqueados
- Ninguno. Todos los requisitos disponen de criterios de aceptación verificables en formato Dado/Cuando/Entonces y especificaciones aprobadas.

### Fuera del MVP
- Ninguno (DEC-E80). Todo lo especificado se construye; el orden de entrega se distribuye en 5 incrementos sucesivos sin exclusiones.

### Justificación de orden e incrementos por dependencias
- Incremento 1: Flujo básico de punta a punta (MVP). Permite registrar negocio y personal con autorizaciones básicas, parametrizar la operación y el catálogo, tomar el pedido del cliente por el bot, confirmarlo, despacharlo, marcarlo como recogido, llevarlo en camino con ubicación GPS en tiempo real y culminar la entrega con cobro o novedad. Cumple estrictamente con DEC-E96.
- Incremento 2: Seguimiento visual y geográfico en tiempo real. Incorpora el mapa interactivo y trazado de ruta en la Mini App (DEC-E73, DEC-E74), la emisión de mensajes de ubicación en vivo en el chat de Telegram (DEC-E67), la detección de señal interrumpida (DEC-E79) y el comando opcional de consulta manual de estado (DEC-E68). Depende de que el ciclo básico de transporte y geolocalización del Incremento 1 esté operando.
- Incremento 3: Pedidos registrados por el negocio y administración avanzada de personal. Añade la toma de pedidos a domicilio y presenciales ingresados directamente por el establecimiento (SPEC-009 / DEC-E66), aprovechando el punto de destino fijado en el mapa del Incremento 2, así como la suspensión y eliminación de empleados y domiciliarios con motivo y protección de pedidos en curso (DEC-E70, DEC-E83).
- Incremento 4: Historial y reportes del negocio. Integra la consulta de trazabilidad histórica, filtros avanzados de pedidos del bot y del negocio, consolidado por estado, recaudo de domicilios por zona y ventas del catálogo (SPEC-007), además de la consulta y depuración de recorridos históricos a los 30 días (SPEC-006). Depende de contar con pedidos y estados generados tanto por clientes como por el personal en los incrementos 1 y 3.
- Incremento 5: Privacidad integral y derechos del titular. Habilita el módulo formal de habeas data (SPEC-008), incluyendo la consulta de datos propios, copia de autorizaciones, radicación y resolución de consultas y reclamos con plazos legales y marcas de trámite (DEC-E84, DEC-E88, DEC-E89), y la anonimización de pedidos tras 1 año de terminada la relación (DEC-E87). Se ubica al final para aplicar la gobernanza sobre todos los tipos de datos generados en los incrementos anteriores.
