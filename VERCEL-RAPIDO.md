# RECU en Vercel

Importa el repositorio completo o ejecuta `npx vercel --prod` desde esta carpeta (la que contiene package.json y vercel.json).

Framework: Other. Root: ./ (esta carpeta). Build: npm run build. Output: public. Node: 22.x.

No se requieren claves para la demostración local del agente. En Ajustes puedes desactivar el endpoint para evitar consultas remotas. Si tienes un proveedor real, configura las variables de entorno de servidor en Vercel: OPENAI_API_KEY y OPENAI_MODEL (modelo habilitado en tu cuenta), o OPENCLAW_API_URL y OPENCLAW_API_KEY (adaptador HTTPS compatible con el contrato de RECU). OPENCLAW_LOCAL=0 en Vercel. No apuntes a localhost ni expongas claves en el navegador. El endpoint de este MVP no tiene autenticación robusta; no expongas credenciales con presupuesto ilimitado.

Verifica /, /api/health y una consulta desde Guía. Sin proveedor el endpoint devuelve 503 SERVICE_NOT_CONFIGURED y el frontend recurre al motor local. Usa datos de prueba. No se ha realizado un despliegue remoto.

Cambios: entrega de public/ directamente, endpoints separados api/agent.js y api/health.js, inclusión del prompt y soporte para cuerpo JSON de Vercel. La interfaz se conserva sin modificaciones.
