# Uso agéntico de RECU

## Propósito

RECU puede conversar con el usuario para interpretar movimientos financieros y explicar decisiones, pero conserva un flujo humano explícito para cualquier modificación de datos.

## Cómo entiende una conversación

Un texto como:

> Hoy gasté 80 pesos en tortillas, vendí artesanías por 600 pesos en el tianguis y quiero ver cuánto cuesta financiar una camisa que vale 1200 pesos.

Debe separarse internamente en:

- `expense`: tortillas, 8000 centavos.
- `income`: venta de artesanías, 60000 centavos.
- `credit`: consulta sobre financiamiento de una compra de 120000 centavos.
- La compra todavía no es un movimiento hasta que exista una salida real o se confirme el financiamiento.
- La venta no se presenta como utilidad.
- Si faltan precio financiero, enganche, mensualidad o plazo, el agente pregunta sin inventarlos.

## Conceptos internos

### Hechos

Datos confirmados por el usuario o registrados en la aplicación.

Ejemplos:

- Hoy vendí 600 pesos.
- Compré tortillas por 80 pesos.
- Tengo una deuda de 500 pesos.

### Hipótesis

Escenarios que todavía no ocurrieron.

Ejemplos:

- Si tus ingresos bajan 20 por ciento.
- Si pagas en 12 meses.
- Si cada venta genera el mismo margen.

El agente debe etiquetar estos escenarios como hipótesis.

### Recomendaciones

Acciones sugeridas dentro de RECU.

Ejemplos:

- Registrar el gasto.
- Revisar compromisos.
- Completar el simulador de crédito.
- Consultar a un contador o institución financiera.

## Tipos de movimiento

- `income`: entrada económica general.
- `expense`: salida económica.
- `loan_received`: préstamo recibido.
- `loan_payment`: pago de deuda.
- `transfer_in`: entrada vinculada desde otro espacio.
- `transfer_out`: salida vinculada hacia otro espacio.
- `contribution`: aporte de capital.
- `withdrawal`: retiro del propietario.
- `collection`: cobro pendiente realizado.

## Delimitaciones

El agente no puede:

- registrar movimientos sin confirmación.
- ocultar o modificar datos existentes.
- mezclar personal y negocio.
- realizar pagos.
- aprobar créditos.
- inventar cantidades, fechas o tasas.
- asumir recurrencia sin evidencia.
- calcular CAT o elegibilidad.
- presentar compromisos como pagados.
- afirmar utilidad sin conocer costos y ajustes.
- sustituir asesoría profesional.

## Clasificación ambigua

Si la frase contiene ambigüedad, el agente debe mantener el monto en null o pedir confirmación.

Ejemplos:

- "Gasté algo" no permite cantidad.
- "Me dieron dinero" no identifica si fue venta o préstamo.
- "Pagué una deuda" puede distinguirse de un gasto normal.
- "Aporté al negocio" no debe convertirse en venta.
- "Retiré efectivo" no significa automáticamente gasto.

## Cálculo de crédito

RECU conserva el cálculo determinista en JavaScript. OpenClaw solo puede explicar los resultados.

El usuario debe confirmar:

- ingresos mensuales usados
- gastos esenciales
- otros gastos
- pagos actuales
- reserva
- precio de contado
- enganche
- mensualidad declarada
- plazo
- cargos adicionales

La respuesta debe señalar que es una simulación y no una oferta ni autorización.

## Resultado esperado

Cada clasificación llega a una pantalla de revisión con campos editables.

El usuario debe poder:

- corregir el tipo
- corregir el importe
- corregir la categoría
- corregir la descripción
- corregir la fecha
- marcar recurrencia
- guardar o cancelar

No existe una ruta que permita al agente guardar automáticamente.

## Seguridad del contexto

OpenClaw recibe solamente el contexto necesario para responder. No recibe nombres completos ni datos personales no necesarios.

Las respuestas se validan antes de mostrarse y el texto se representa de forma segura para evitar inyección visual.
