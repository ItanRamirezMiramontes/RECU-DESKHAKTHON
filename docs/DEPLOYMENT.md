# Despliegue de RECU en Google Cloud Run

Esta ruta permite subir el repositorio a GitHub y desplegar automáticamente desde `main`.

## Antes de desplegar

1. Crea un proyecto en Google Cloud.
2. Habilita Cloud Run, Artifact Registry, Secret Manager y Cloud Build.
3. Crea un secreto `OPENAI_API_KEY` con la clave real en Secret Manager.
4. Configura Workload Identity Federation entre GitHub y Google Cloud.
5. No subas `.env`, claves ni certificados al repositorio.

## Secrets y variables de GitHub

En `Settings > Secrets and variables > Actions`:

**Secrets**

Los tres son obligatorios para el workflow actual:

- `GCP_PROJECT_ID`: ID textual del proyecto, por ejemplo `mi-proyecto-123456`.
- `GCP_WORKLOAD_IDENTITY_PROVIDER`: URL de Workload Identity Federation, con formato `projects/NUMERO_PROYECTO/locations/global/workloadIdentityPools/POOL/providers/PROVIDER`.
- `GCP_SERVICE_ACCOUNT`: correo de la cuenta de servicio, por ejemplo `recu-deploy@mi-proyecto-123456.iam.gserviceaccount.com`.

Debes agregarlos en GitHub desde:

`Settings > Secrets and variables > Actions > New repository secret`

El workflow debe recibir exactamente esos tres valores. No uses el campo "Variables" para esta autenticación. Si faltan, GitHub debe detenerse con una lista clara de los secrets ausentes.

**Variables**

- `GCP_REGION` = `us-central1`
- `CLOUD_RUN_SERVICE` = `recu`
- `OPENAI_MODEL` = identificador disponible para tu cuenta
- `OPENAI_API_KEY_SECRET` = nombre del secreto, por ejemplo `OPENAI_API_KEY`

Cloud Run recibirá `OPENAI_API_KEY` como secreto montado por variable de entorno. No aparece en el código ni en las imágenes públicas.

## Despliegue manual

```bash
npm run build
npm test
gcloud run deploy recu --source . --region us-central1 --allow-unauthenticated --port 8080
```

Antes del despliegue:

```bash
gcloud secrets create OPENAI_API_KEY --data-file=-
# pega la clave y presiona Control+D

printf 'gpt-4o-mini' | gcloud secrets create OPENAI_MODEL --data-file=-
```

Configura el secreto en el servicio:

```bash
gcloud run services update recu --region us-central1 --update-secrets OPENAI_API_KEY=OPENAI_API_KEY:latest --set-env-vars OPENAI_MODEL=gpt-4o-mini
```

## GitHub Actions

El workflow `.github/workflows/deploy-cloud-run.yml` prueba y construye cada cambio de `main`. El despliegue requiere una cuenta de servicio con permisos mínimos para Cloud Run, Artifact Registry y acceso al secreto.

## Dominio personalizado y HTTPS

Después del primer despliegue:

```bash
gcloud run services describe recu --region us-central1 --format='value(status.url)'
```

Para un dominio propio, usa `Cloud Run > Integrar dominio personalizado`. Google administra HTTPS y certificados.

## Ruta recomendada

- Hosting estático + Cloud Run API.
- Cloud Run sirve tanto la app como `/api/agent` para evitar CORS.
- El navegador usa `callAgent()` y nunca recibe la clave.
- LocalStorage permanece como almacenamiento MVP, no como almacenamiento seguro de producción.
- Firebase puede usarse después si se requieren autenticación, Firestore o facturación/identity más integrados.

## Antes de abrir públicamente

- Sustituye cualquier dato de ejemplo por datos locales vacíos.
- Agrega autenticación real antes de registrar datos personales.
- Revisa cuotas y facturación de OpenAI y Google Cloud.
- Valida con hablantes y personas con discapacidad en cada lenguaje que se anuncie.
