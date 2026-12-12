# RECU Agent Skill para OpenClaw

Este documento describe cómo conectar OpenClaw a RECU sin permitir que registre movimientos ni ejecuta operaciones financieras.

## Estado actual

La integración real no puede afirmarse hasta disponer de:

- URL compatible del agente OpenClaw.
- Credencial de servidor.
- Modelo disponible.
- Prueba real en HTTPS.

El backend conserva un motor local como fallback solamente; no debe presentarse como respuesta real de OpenClaw.

## Punto de entrada

OpenClaw debe recibir peticiones del backend de RECU mediante un adaptador HTTP. El navegador nunca llama directamente a OpenClaw ni conoce credenciales.

`Frontend -> callAgent(intent, message, data) -> Backend -> OpenClaw/OpenAI -> Validación -> Frontend`

## Contrato de entrada

```json
{
  "intent": "classify",
  "message": "Hoy vendí 300 pesos en el tianguis y gasté 50 pesos en tortillas",
  "context": {
    "mode": "business",
    "summary": {
      "count": 2,
      "net": 250
    },
    "patterns": []
  },
  "data": null
}
```

Intenciones permitidas:

- `classify`: interpretar uno o varios movimientos.
- `advice`: responder una duda financiera.
- `review`: interpretar datos disponibles.
- `credit`: explicar el resultado de un motor determinista.

## Contexto permitido

Enviar solo:

- `mode`
- resumen mensual mínimo
- patrones derivados
- datos estrictamente necesarios para crédito

No enviar:

- nombre
- ubicación
- sector si no es necesario
- preferencias personales completas
- historial completo
- datos del otro espacio financiero
- secretos

## Contrato de salida

Para clasificación:

```json
{
  "kind": "classification",
  "simulated": false,
  "source": "openclaw",
  "data": {
    "type": null,
    "category": null,
    "amountCents": null,
    "recurring": false,
    "description": "",
    "explanation": "",
    "needsConfirmation": true,
    "clarification": "Indica cuáles fueron los importes explícitos y confirma el espacio.",
    "movements": [
      {
        "type": "income",
        "category": "Venta",
        "amountCents": 30000,
        "recurring": false,
        "description": "Venta en el tianguis",
        "explanation": "Es una entrada explícita por una venta.",
        "needsConfirmation": true
      },
      {
        "type": "expense",
        "category": "Alimentación",
        "amountCents": 5000,
        "recurring": false,
        "description": "Tortillas",
        "explanation": "Es una salida explícita para compra personal o insumo según confirmación.",
        "needsConfirmation": true
      }
    ]
  }
}
```

Para orientación:

```json
{
  "kind": "advice",
  "simulated": false,
  "source": "openclaw",
  "data": {
    "observation": "Texto observado",
    "explanation": "Diferencia entre hecho e hipótesis",
    "action": "Siguiente acción",
    "source": "Referencia verificable opcional",
    "route": "review"
  }
}
```

## Funciones permitidas

OpenClaw puede:

- identificar candidatos a movimientos
- separar ventas, gastos y cobros
- pedir importes faltantes
- distinguir recurrencia probable de dato fijo
- explicar escenarios de crédito
- sugerir una ruta dentro de RECU
- recomendar consultar a un profesional cuando corresponda

OpenClaw no puede:

- escribir en LocalStorage
- presionar botones
- crear, editar o eliminar movimientos
- registrar compromisos
- ejecutar transferencias
- realizar pagos
- aprobar o rechazar créditos
- modificar el motor determinista
- inventar tasas, CAT o cuotas
- mezclar los espacios personal y negocio
- presentar datos hipotéticos como movimientos reales

## Confirmación humana

Toda respuesta de clasificación debe llegar al formulario de revisión. El usuario debe corregir y pulsar guardar.

Si falta un importe, OpenClaw debe solicitarlo en `clarification` y dejar `amountCents: null`.

No hay excepción por confianza alta.

## Créditos

OpenClaw recibe datos en centavos y explica únicamente resultados calculados por RECU:

- disponibilidad mensual
- restante mensual
- costo total informado
- diferencia frente a contado
- escenario hipotético de ingresos menores

No debe decidir elegibilidad ni usar reglas inventadas.

## Seguridad

- La credencial vive solo en variables de entorno del servidor.
- Los mensajes financieros no se imprimen en logs.
- Las respuestas se validan por esquema y por reglas de negocio.
- `additionalProperties: false` es obligatorio.
- Peticiones con campos no permitidos se rechazan.
- Las respuestas con importes inventados se rechazan.
- El frontend escapa todo texto antes de mostrarlo.

## Variables futuras

Ejemplos de configuración de servidor:

- `OPENCLAW_API_URL`
- `OPENCLAW_API_KEY`
- `OPENCLAW_TIMEOUT_MS`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`

No agregar una clave a HTML, JavaScript público, LocalStorage o Git.
