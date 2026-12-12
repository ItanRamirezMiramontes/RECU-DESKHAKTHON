# Lista de revisión para publicación

## Verificado localmente

- [x] Aplicación renderiza desde el servidor Node.
- [x] Servidor escucha en una dirección configurable.
- [x] Contenedor Docker construido y probado por HTTP.
- [x] `/api/health` y `/` responden HTTP 200.
- [x] Pruebas nativas aprobadas.
- [x] El HTML fuente sincroniza a `public/index.html`.
- [x] El archivo `.env` está excluido de Git.
- [x] Las claves no aparecen en archivos públicos.
- [x] Datos reales y datos de ejemplo usan claves locales separadas.
- [x] El dictado solicita permiso al navegador.
- [x] Español mexicano es el idioma predeterminado.
- [x] El texto dictado permanece editable y no se envía automáticamente.
- [x] El navegador muestra errores controlados por permisos, red y audio.

## Pendiente de prueba física

- [ ] Captura real de voz en Chromium, Safari o móvil.
- [ ] Permiso desde HTTPS público.
- [ ] Selección de entrada de audio con auriculares o altavoz.
- [ ] Validación con hablantes reales.
- [ ] Validación formal con tecnologías asistivas.
- [ ] Traducción validada para lenguas indígenas antes de anunciar soporte.

## Pendiente externo

- [ ] API key de OpenAI válida.
- [ ] Modelo confirmado disponible para la cuenta.
- [ ] Proyecto y facturación de Google Cloud.
- [ ] Workload Identity Federation.
- [ ] Secrets de GitHub.
- [ ] Despliegue real a Cloud Run.
- [ ] Dominio propio y HTTPS público.

## Riesgos conocidos

- LocalStorage no está cifrado.
- No existe autenticación ni autorización real.
- El dictado depende del proveedor de voz del navegador y de conectividad.
- Los proveedores de voz pueden procesar audio fuera del control de RECU.
- El motor local es un fallback y no representa OpenAI.
- La opción `store:false` no equivale a garantía absoluta de privacidad.
