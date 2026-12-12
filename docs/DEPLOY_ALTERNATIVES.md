# Alternativas de despliegue sin Docker

## Google App Engine

App Engine ejecuta Node.js directamente sin construir una imagen Docker.

Requisitos:

- Proyecto Google Cloud creado.
- App Engine inicializado.
- Facturación habilitada si el servicio lo requiere.

Comando:

```bash
gcloud app create --region=us-central

gcloud app deploy app.yaml
```

Configura secretos con Secret Manager o variables protegidas del entorno antes de abrir el servicio.

Ventajas:

- Sin Dockerfile.
- Menos capas y archivos de imagen.
- Node.js 22 declarado directamente.
- HTTPS administrado por Google.

Limitaciones:

- Ajustar conexiones, escalado y facturación revisando el proyecto.
- El almacenamiento financiero local sigue dependiendo del navegador.

## Google Cloud Run desde código fuente

También puede omitirse el Dockerfile y ejecutar Cloud Run con buildpacks:

```bash
gcloud run deploy recu --source . --region us-central1 --allow-unauthenticated --port 8080
```

Para este método conviene mover temporalmente o eliminar `Dockerfile` si se desea que Cloud Run use buildpacks. Mantener el Dockerfile fuerza una construcción por contenedor.

## Ruta recomendada

1. Primero probar App Engine o Cloud Run con buildpacks.
2. Usar el contenedor Docker solo después de que el despliegue sin imagen esté confirmado.
3. Configurar OpenClaw o OpenAI mediante secretos del servicio.
4. Ejecutar una prueba real desde una URL HTTPS pública.

No exponer `OPENAI_API_KEY`, `OPENCLAW_API_KEY`, tokens de Gateway ni datos personales en `app.yaml`, GitHub o el navegador.
