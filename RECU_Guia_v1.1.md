# Actualización 1.1 — Experiencia móvil

La aplicación usa una sola columna de ancho móvil (máximo 480 px) incluso en pantallas de escritorio; no tiene navegación lateral. El jardín aparece primero en Inicio, seguido del cambio de espacio y los registros rápidos. La ilustración vectorial evoluciona según los días revisados; el bienestar económico conserva su cálculo separado. El modo sencillo conserva el jardín con una presentación compacta.

Guía incluye preguntas desplegables independientes: abrir otra no cierra la anterior, y volver a pulsar una la cierra. Las respuestas se conservan en la sesión por espacio financiero y no se duplican en el chat. Para consultar datos recientes, se puede escribir una nueva pregunta en el chat.

El dictado está disponible tanto en Guía como en el registro natural. El indicador muestra activación, escucha (evento de audio del navegador), procesamiento, micrófono apagado o error. El usuario puede detenerlo; navegar o cerrar el diálogo cancela la sesión. La transcripción es editable y no se envía automáticamente al agente. La disponibilidad depende del navegador, permisos, conectividad y contexto seguro (HTTPS o localhost). Se recomienda probar desde Firebase Hosting HTTPS; abrir el HTML local puede no permitir el micrófono. Se probaron los eventos simulados de voz, no la captura de audio físico.

Los datos locales existentes conservan las mismas claves de almacenamiento. La versión de caché de la PWA se actualizó a v2.

---

# RECU · MVP web

**Cuida lo que trabajas, día a día.**

Entrega funcional de demostración basada en el diseño de RECU y los requerimientos acordados en la conversación. La aplicación usa HTML, CSS y JavaScript nativos, es mobile-first y no requiere frameworks ni dependencias para ejecutarse localmente. Los importes se procesan en centavos enteros de MXN. No se realizan operaciones bancarias reales.

## 1. Iniciar en menos de un minuto

### Opción A: archivo autónomo

Abre `public/index.html` en un navegador moderno. El HTML incluye todos los estilos, el motor de agente simulado y el código de la aplicación. No requiere Internet. El almacenamiento en URLs `file:` varía según navegador; para una prueba confiable utiliza la opción B. Abre `public/insights.html` para la maqueta institucional. Conserva ambos en la misma carpeta. No se necesita una API key para la demostración.

### Opción B: servidor local (recomendado)

Instala Node.js 22 o superior. Desde la carpeta raíz:

```bash
npm start
```

Visita **http://127.0.0.1:8080**. Si el puerto está ocupado:

```bash
PORT=8090 npm start
```

En PowerShell: `$env:PORT=8090; npm start`.

El servidor local usa módulos nativos de Node; no requiere `npm install`. También ofrece el endpoint simulado `POST /api/agent`. No lo expongas directamente a Internet: es un servidor de desarrollo.

En Inicio selecciona **Probar con datos de ejemplo** para explorar un escenario ficticio separado de tus datos personales. Selecciona **Salir** para volver a tus registros. Los datos de ejemplo se distinguen con un aviso visible y nunca representan estudios nacionales ni tracción real de RECU.

## 2. Estructura final

```text
recu-mvp/
├── public/
│   ├── index.html               # App completa, CSS y JS incluidos
│   ├── insights.html            # Portal institucional conceptual separado
│   ├── icon.svg
│   ├── manifest.webmanifest
│   └── sw.js                    # Caché offline del shell web
├── functions/
│   ├── index.js                 # Cloud Functions: agent y agentLive
│   ├── agent-core.js            # Motor común de reglas y cálculos
│   ├── package.json
│   └── .env.example             # Configuración opcional, sin secretos
├── tools/
│   ├── app-shell.html           # Plantilla HTML/CSS
│   ├── app.js                   # Fuente de la app
│   ├── build.cjs                # Genera el HTML autónomo
│   └── local-server.cjs         # HTTP local + endpoint simulado
├── tests/
│   ├── agent.test.cjs
│   └── browser_test.py
├── firebase.json
├── firestore.rules
├── .firebaserc.example
├── .gitignore
├── package.json
└── README.md
```

Para modificar el frontend, edita `tools/app-shell.html` y `tools/app.js`, o el motor `functions/agent-core.js`, y ejecuta `npm run build`. El resultado es `public/index.html`. El HTML generado se incluye listo para usar; no requiere compilación al desplegar. Si cambias el shell, incrementa la versión de caché en `public/sw.js` para facilitar la renovación del offline.

## 3. Qué está implementado

- Personal y negocio en una sola aplicación, con espacios separados y traspasos vinculados entre ambos.
- Registro de ingresos, gastos, préstamos recibidos, pagos de deuda, cobros, aportaciones y retiros. Se puede editar y eliminar movimientos, con advertencia de posibles duplicados. Las transferencias vinculadas se eliminan juntas; para corregirlas, elimina y registra de nuevo.
- Saldo inicial con fecha, cálculo de dinero disponible, entradas y salidas. No se confunde flujo de caja con utilidad ni dinero prestado con ingreso económico.
- Bitácora por día, búsqueda y filtros, descanso y revisión sin movimientos. Los estados se distinguen con texto/iconos, no solo color.
- Jardín que crece con días revisados y una racha flexible que no penaliza descansos explícitos. Bienestar económico independiente, con información insuficiente indicada cuando corresponde.
- Compromisos de pago, deudas y cobros; presupuesto mensual, metas declaradas y revisiones diaria, semanal, mensual, trimestral, semestral y anual. Los compromisos no modifican caja por sí mismos. Se registra el vencimiento de cada pago, no un calendario de amortización automático.
- Agente de reglas para interpretar texto cotidiano, solicitar importes faltantes, proponer etiquetas, explicar conceptos y detectar patrones simples (gasto dominante, recurrencia, comparación de gastos registrados y compromisos vencidos). No es aprendizaje automático entrenado ni diagnóstico de pérdida.
- Simulador de crédito por captura manual: costo total, diferencia frente a contado, margen mensual y escenario ilustrativo de reducción del 20% de ingresos. El 20% es un supuesto de simulación, no una estadística ni regla de elegibilidad. CAT publicado opcional, sin cálculo de CAT. El motor numérico permanece determinista.
- Accesibilidad: modo sencillo, tamaño de texto, contraste, tema oscuro, movimiento reducido, teclado, etiquetas y síntesis de voz del navegador. Dictado opcional cuando el navegador lo admite; puede usar el proveedor del navegador y se advierte antes. No certifica WCAG ni se ha validado con tecnologías asistivas reales.
- Preferencia lingüística, perfil económico voluntario y categorías personalizadas. La interfaz disponible está en español; no se afirma soporte de variantes indígenas sin validación.
- Exportación JSON y CSV, eliminación local, preferencia separada para estudios futuros, opción independiente para usar el endpoint. No se recopilan estadísticas institucionales ni se transmite información por defecto.
- RECU Insights: interfaz independiente, filtros ilustrativos, enlaces oficiales, estados sin datos, públicos institucionales y seis iniciativas propuestas. No es una plataforma institucional operativa ni permite acceso a registros de RECU App.

### Alcance frente al proyecto original

Se mantiene el ERS RF-001 a RF-007 como base, incluyendo perfil, captura guiada, planta, bitácora, racha, estadísticas y consejos. La separación del crecimiento y bienestar se incorpora conforme a la decisión posterior del equipo. Se conservan colores, lenguaje cotidiano, identidad del jardín, navegación directa y pedagogía contextual. El requisito de tres clics se trata como profundidad de navegación: la captura y confirmación de importes pueden requerir más interacciones. El código es una implementación web nueva, no una modificación del MVP React Native previo, cuyo repositorio no fue entregado. Firebase Hosting se usa como destino web coherente con el stack Firebase previsto; la conversación no fijó de forma explícita un servicio de hosting web distinto. Para esta demo no se usa Firebase Auth ni Firestore para almacenar finanzas de usuarios. El servidor de agente real incluye la puerta de autenticación y limitación de consultas; la persistencia financiera local es una decisión técnica de demostración y no reemplaza el backend de producción acordado.

### Funciones que requieren una fase posterior

OCR de fotos/tickets, conexión bancaria, entrenamiento supervisado y no supervisado, pronósticos, RAG con fuentes vigentes, traducciones comunitarias validadas, contabilidad completa, inventarios/costos por producto, cálculo fiscal, autenticación y sincronización financiera en Firestore, portal institucional con agregación segura. No se representan como funciones terminadas. La aplicación no es un sustituto de contador, asesor financiero o prestamista.

## 4. Deployment en Firebase Hosting + Cloud Functions

Requisitos: una cuenta de Google, un proyecto Firebase propio, Node.js 22, Firebase CLI y permisos de despliegue. Para Cloud Functions se requiere normalmente el plan Blaze (facturación); configura alertas y cuotas antes del despliegue. El demo local no necesita plan de pago. Referencias oficiales:

- https://firebase.google.com/docs/hosting/quickstart
- https://firebase.google.com/docs/hosting/functions
- https://firebase.google.com/docs/functions/get-started
- https://firebase.google.com/docs/functions/config-env

Desde la raíz del ZIP extraído:

```bash
npm install -g firebase-tools
firebase login
firebase projects:list
firebase use --add
npm --prefix functions install
npm run build
npm test
firebase deploy --only functions:agent,hosting
```

Selecciona el ID real de tu proyecto al ejecutar `firebase use --add`. Ese comando configura `.firebaserc`; no reutilices literalmente `.firebaserc.example`. Alternativamente crea `.firebaserc` a partir del ejemplo reemplazando el identificador. No ejecutes `firebase init` sobre estos archivos sin respaldarlos: podría sobrescribir la configuración incluida.

Firebase mostrará la URL de Hosting al finalizar. La regla en `firebase.json` dirige `/api/agent` a la función `agent` en `us-central1`. El servicio predeterminado es simulado y no tiene claves ni llama a un proveedor externo. En Ajustes habilita «Permitir consultas al endpoint» para probar la ruta remota; el resto del tiempo el agente local funciona sin conexión.

Prueba opcional de emuladores (después de instalar dependencias de functions):

```bash
firebase emulators:start --only hosting,functions
```

Abre la dirección de Hosting indicada por el emulador (configurada en el puerto 5000). El emulador puede requerir Java u otros componentes según las herramientas instaladas. No se han ejecutado emuladores Firebase ni un despliegue real en esta entrega: faltan cuenta, ID del proyecto y permisos.

**No ejecutes `firebase deploy` sin selector** si no quieres desplegar `agentLive`, que exige secreto y configuración adicionales. No despliegues las reglas de Firestore en un proyecto existente con datos sin revisar el impacto: estas reglas deniegan todos los accesos de clientes, deliberadamente.

## 5. Integración del agente

La interfaz de integración es una sola función, `callAgent(intent, message, data)`, en `tools/app.js` y en el HTML generado. El objeto de contexto contiene el espacio actual, totales del mes, observaciones derivadas y preferencias de clasificación locales. Al enviar a un endpoint se excluyen las preferencias de texto históricas. No se envían nombre, región o giro del perfil. La consulta puede contener información personal que el usuario decida escribir; debe evitar enviar datos sensibles innecesarios. En el modo local no hay transmisión.

Contrato del endpoint (`POST /api/agent`, `Content-Type: application/json`):

```json
{
  "intent": "classify",
  "message": "Compré gas por $250 cada dos semanas",
  "context": {
    "mode": "business",
    "summary": {"count": 0},
    "patterns": [],
    "preferences": {}
  },
  "data": null
}
```

Respuesta del agente simulado (ejemplo explícito):

```json
{
  "kind": "classification",
  "simulated": true,
  "data": {
    "type": "expense",
    "category": "Gas y energía",
    "amountCents": 25000,
    "recurring": true,
    "description": "Compré gas por $250 cada dos semanas",
    "explanation": "Puede ser gasto de operación o costo de producción. Que se repita no significa que sea fijo.",
    "needsConfirmation": true
  }
}
```

Intenciones: `classify`, `advice`, `review`, `credit`. Para `credit`, `data` contiene `income`, `essential`, `other`, `debts`, `reserve`, `cashPrice`, `deposit`, `payment`, `charges` (todos en centavos) y `months` (entero). La respuesta de crédito contiene `valid`, `available`, `remaining`, `total`, `difference`, `stressRemaining`, `explanation`, `action`. El frontend siempre calcula de nuevo el resultado con el motor determinista; no confía en números producidos por un modelo generativo.

Para `advice` o `review`, el proveedor debe devolver `{ "kind": "advice", "simulated": false, "data": { "observation": "texto", "explanation": "texto", "action": "texto", "source": "referencia verificable cuando proceda", "route": "review" } }`. `route` solo admite `credit`, `review`, `capture`. La respuesta nunca ejecuta pagos ni registra movimientos sin confirmación. `functions/index.js` limita tamaño y valida el esquema; la UI escapa contenido antes de renderizar. No hay garantía de veracidad semántica por validar un JSON, por eso el proveedor requiere evaluación y fuentes verificadas antes de producción.

### Conectar un proveedor de IA real (fase posterior)

No se seleccionó un proveedor de IA ni un modelo concreto en la conversación. Por eso se incluye un adaptador genérico de servidor, `agentLive`, que recibe el mismo contrato RECU y lo reenvía a un endpoint HTTPS propio, con credencial almacenada en Secret Manager. No es una integración directa a un modelo de terceros todavía. Para activarlo:

1. Implementa un endpoint HTTPS propio que adapte el contrato RECU al proveedor de IA elegido. Incluye las reglas pedagógicas y de seguridad acordadas: no inventar montos/obligaciones, distinguir caja/ventas/utilidad, pedir confirmación, no inferir condiciones sensibles, fundamentar consejos y derivar a profesionales cuando corresponda. No debe entrenar modelos con datos privados sin consentimiento diferenciado.
2. Configura Firebase Authentication en el proyecto e integra en el frontend un flujo de autenticación real. Expón `window.recuGetIdToken = async () => usuarioAutenticado.getIdToken()` usando el objeto de usuario de tu integración de Auth; la función de servidor verifica el token de Firebase. La función `callAgent()` ya sabe leer ese hook. No se incluye un usuario/contraseña ficticio ni una integración de autenticación que pueda aparentar seguridad inexistente.
3. Crea Firestore en el proyecto de prueba, comprueba sus reglas y despliega `firestore.rules` solo si no afecta una base existente. La función `agentLive` usa una colección interna `_agentLimits` para limitar consultas a 10 por minuto y usuario. Los clientes no acceden a esa colección. Revisa cuotas globales, App Check, políticas de registro, borrado y límites de presupuesto antes de habilitarlo a público.
4. Copia `functions/.env.example` como `functions/.env.<ID_REAL_DEL_PROYECTO>` y configura `AGENT_UPSTREAM_URL` con tu URL HTTPS real. No uses el dominio de ejemplo.
5. Establece la credencial solo en el servidor:

```bash
firebase functions:secrets:set AGENT_UPSTREAM_KEY
firebase deploy --only functions:agentLive
```

6. Cambia `functionId` a `agentLive` en la regla de `/api/agent` de `firebase.json`, manteniendo `region: us-central1`. Despliega `firebase deploy --only hosting`. Si integras Firebase Auth web, revisa también los orígenes permitidos de `connect-src` y `script-src` de la CSP, sin introducir claves privadas en el frontend.
7. Habilita el endpoint únicamente tras una prueba autenticada, revisión de tratamiento de datos y validación de respuestas. Si hay error o falta de red, `callAgent()` devuelve el resultado simulado y lo marca como fallback.

La credencial `AGENT_UPSTREAM_KEY` nunca aparece en `public/`, el ZIP no contiene secretos y la ruta por defecto no consume una API externa. La configuración real no se ha probado por falta de proyecto y proveedor.

## 6. Privacidad, seguridad y límites de esta demo

Los datos personales se guardan con `localStorage` en el navegador, no con cifrado propio. Esto permite utilizar el MVP sin registrarse y trabajar offline, pero no protege frente a usuarios con acceso al dispositivo, scripts del mismo origen ni eliminación de datos del navegador. No utilices información financiera sensible en el demo público; usa datos ficticios o de prueba. El modo demo está separado por clave de almacenamiento y sesión. Los exportados contienen información privada: guárdalos de forma segura. La opción de ocultar importes destacados es visual, no una protección criptográfica y los consejos pueden incluir montos.

Los datos no se envían al endpoint salvo que se active la opción explícita y se realice una consulta. El dictado es una excepción voluntaria, gestionada por el navegador. Los enlaces a organismos externos salen del sitio. La preferencia de participación en estudios se guarda localmente y no equivale a consentimiento legal para recolección, uso de datos o entrenamiento. No existe acceso institucional a transacciones, ubicación exacta, conversaciones o perfiles individuales.

El service worker almacena archivos de la interfaz, no peticiones POST ni respuestas de agente. La funcionalidad offline requiere una primera carga exitosa en Hosting/localhost; el archivo autónomo no requiere el service worker. Para producción se necesitan autenticación y autorización, evaluación de privacidad, pruebas de accesibilidad, seguridad, sincronización, control de incidentes, revisión fiscal y validación comunitaria. No se afirma cumplimiento legal, certificación de accesibilidad ni seguridad de producción.

## 7. Pruebas y guía de demostración

```bash
npm test
npm run check
```

Pruebas de navegador opcionales (Python y Playwright, con Chromium instalado):

```bash
python -m pip install playwright
python tests/browser_test.py
```

Usa `CHROMIUM_PATH` para indicar la ubicación de Chromium si difiere de `/usr/bin/chromium`. El test inicia un servidor local en 18765 y prueba la app. Si el entorno restringe navegación, utiliza un documento aislado con almacenamiento de prueba y verifica el endpoint HTTP por separado. Esto no sustituye una prueba de despliegue real ni valida el service worker en ese modo.

**Resultados en esta entrega:** 10 pruebas unitarias del motor superadas y comprobación de sintaxis correcta. Los flujos de navegador pasaron en Chromium con HTML incrustado y almacenamiento de prueba (navegación directa bloqueada por el entorno); el endpoint HTTP local se verificó por separado. No se comprobó el deploy remoto, almacenamiento persistente real tras recargar, accesibilidad con participantes, integración con IA real ni cache offline en producción.

### Guion sugerido de presentación

1. Abre la aplicación y pulsa Probar con datos de ejemplo; explica que las cifras son ficticias.
2. Registra un gasto con lenguaje cotidiano: «Compré gas por $250 cada dos semanas». Confirma o corrige la clasificación. Explica que gasto recurrente no equivale a fijo.
3. Consulta Bitácora y Cuentas; cambia de Mi dinero a Mi negocio para mostrar separación de registros.
4. Abre el evaluador de crédito y captura condiciones de una oferta de prueba; muestra costo total y efecto sobre margen mensual.
5. Muestra el jardín, el indicador independiente de bienestar y el modo sencillo.
6. Desde Ajustes, abre RECU Insights. Explica que es un prototipo institucional sin datos individuales ni resultados inventados; presenta las iniciativas como posibilidades de colaboración, no convenios ya existentes.

Fin de la documentación.
