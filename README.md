# RECU

**Cuida lo que trabajas, día a día.**

RECU es una aplicación financiera móvil creada con HTML5, CSS3 y JavaScript nativo. El servidor usa Node.js con módulos estándar. No utiliza React, Angular, TypeScript ni dependencias externas para ejecutarse.

## Estructura importante

- `RECU_Movil_v1.1.html`: fuente principal editada por desarrolladores.
- `public/index.html`: copia desplegable generada por `npm run build`.
- `public/manifest.webmanifest`, `public/icon.svg`, `public/sw.js`: recursos web/PWA.
- `server.cjs`: servidor local y API REST.
- `tests/`: pruebas nativas de Node.js.
- `Dockerfile`: imagen para Google Cloud Run.
- `.github/workflows/deploy-cloud-run.yml`: despliegue automático desde GitHub.
- `docs/DEPLOYMENT.md`: pasos completos de Google Cloud y GitHub.

## Ejecutar localmente

Requisitos:

- Node.js 22 o superior
- Navegador moderno

```bash
npm run build
npm start
```

Abre `http://127.0.0.1:8080`.

Para usar otro puerto:

```bash
PORT=8090 npm start
```

## Configurar OpenAI

Copia la plantilla:

```bash
cp .env.example .env
```

Configura:

```env
OPENAI_API_KEY=tu_clave_real
OPENAI_MODEL=gpt-4o-mini
PORT=8080
HOST=127.0.0.1
```

Nunca publiques `.env`, la clave o capturas que la muestren. La clave existe únicamente en el servidor. `OPENAI_MODEL` debe corresponder a un modelo disponible para tu cuenta.

El backend usa `POST /api/agent` y la Responses API de OpenAI con `store:false`. Esto solicita no almacenar la respuesta desde este parámetro, pero no garantiza eliminación absoluta ni privacidad ante todos los sistemas intermedios.

## Endpoints

- `GET /api/health`: estado del servicio sin secretos.
- `POST /api/agent`: clasificación, orientación, revisión y explicación de crédito.

Ejemplo sin clave:

```bash
curl http://127.0.0.1:8080/api/health
curl -X POST http://127.0.0.1:8080/api/agent \
  -H 'Content-Type: application/json' \
  -d '{"intent":"advice","message":"¿Cómo reviso mis gastos?","context":{"mode":"personal","summary":{"count":0},"patterns":[]},"data":null}'
```

## Datos y privacidad

Los datos financieros del usuario se conservan en `localStorage` del navegador:

- `recu-mvp-v1`: datos reales locales.
- `recu-mvp-demo-v1`: datos ficticios separados.

LocalStorage no cifra datos ni reemplaza autenticación. Las consultas remotas deben activarse explícitamente desde Ajustes y reciben únicamente resúmenes minimizados. No se envían nombres ni preferencias lingüísticas al agente.

## Accesibilidad e idiomas

RECU conserva modo sencillo, texto grande, contraste, movimiento reducido, tema oscuro, navegación por teclado, texto a voz, dictado opcional y mensajes visibles de estado.

Estas funciones no sustituyen una validación formal con tecnologías asistivas ni usuarios reales. El idioma indígena no puede anunciarse como soportado hasta contar con traducción validada por hablantes de la comunidad correspondiente. No se usa el texto original del usuario para inferir una lengua automáticamente.

## Pruebas

```bash
npm test
npm run check
```

## Subir a GitHub

```bash
git init
git add .
git commit -m "RECU MVP"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

Antes del primer push verifica:

```bash
git status
git check-ignore .env
```

`.env` debe aparecer ignorado y no debe existir en el historial.

## Desplegar a Google Cloud

La ruta preparada es Google Cloud Run + GitHub Actions.

1. Crea el proyecto y habilita Cloud Run, Secret Manager y Artifact Registry.
2. Configura Workload Identity Federation.
3. Agrega a GitHub los secrets y variables de la sección siguiente.
4. Sube `main` o ejecuta el workflow manualmente.

Los detalles exactos están en [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Secrets de GitHub

**Secrets**

- `GCP_PROJECT_ID`
- `GCP_WORKLOAD_IDENTITY_PROVIDER`
- `GCP_SERVICE_ACCOUNT`

**Variables**

- `GCP_REGION`
- `CLOUD_RUN_SERVICE`
- `OPENAI_MODEL`
- `OPENAI_API_KEY_SECRET`

La API key se lee desde Secret Manager, no desde variables públicas de GitHub.

## Estado externo

La integración real con OpenAI solo queda verificada después de una consulta exitosa con clave y modelo disponibles. Sin configuración, el backend responde `SERVICE_NOT_CONFIGURED` y el frontend puede usar claramente el motor local como fallback. El despliegue cloud requiere cuenta, facturación si aplica, permisos y configuración de secretos externos.
# RECU-DESKHAKTHON
