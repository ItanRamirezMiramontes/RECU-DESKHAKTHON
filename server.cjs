'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      let value = match[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      process.env[match[1]] = value;
    }
  }
}
loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '127.0.0.1';
const OPENAI_MODEL = process.env.OPENAI_MODEL || '';
const OPENCLAW_API_URL = process.env.OPENCLAW_API_URL || '';
const OPENCLAW_API_KEY = process.env.OPENCLAW_API_KEY || '';
const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const OPENCLAW_LOCAL = !IS_VERCEL && process.env.OPENCLAW_LOCAL === '1';
const OPENCLAW_AGENT_ID = process.env.OPENCLAW_AGENT_ID || 'recu';
const OPENCLAW_CLI_PATH = process.env.OPENCLAW_CLI_PATH || 'openclaw';
const OPENCLAW_TIMEOUT_MS = Math.max(1000, Math.min(60000, Number(process.env.OPENCLAW_TIMEOUT_MS || 25000)));
const PUBLIC_DIR = path.join(__dirname, 'public');
const INTENTS = new Set(['classify', 'advice', 'review', 'credit']);
const REQUEST_LIMIT = 30 * 1024;
const LIMIT_WINDOW_MS = 60 * 1000;
const LIMIT_MAX = 10;
const buckets = new Map();

function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function applyHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
}

function setAllowedMethods(req, res) {
  res.setHeader('Allow', req.url === '/api/agent' ? 'POST' : 'GET, HEAD');
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function safeInt(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 100000000000;
}

function validatePayload(payload) {
  if (!isPlainObject(payload)) return 'La petición debe ser un objeto JSON.';
  if (!INTENTS.has(payload.intent)) return 'Intención no compatible.';
  if (typeof payload.message !== 'string' || payload.message.length > 2000) return 'El mensaje debe tener como máximo 2000 caracteres.';
  if (payload.context !== undefined && !isPlainObject(payload.context)) return 'El contexto no tiene un formato válido.';
  if (payload.context) {
    if (payload.context.mode !== undefined && !['personal', 'business'].includes(payload.context.mode)) return 'Espacio financiero no válido.';
    if (payload.context.summary !== undefined && !isPlainObject(payload.context.summary)) return 'El resumen no tiene un formato válido.';
    if (payload.context.patterns !== undefined && (!Array.isArray(payload.context.patterns) || payload.context.patterns.length > 5)) return 'Los patrones no tienen un formato válido.';
  }
  if (payload.data !== undefined && payload.data !== null && !isPlainObject(payload.data)) return 'Los datos no tienen un formato válido.';
  if (payload.intent === 'credit') {
    const keys = ['income', 'essential', 'other', 'debts', 'reserve', 'cashPrice', 'deposit', 'payment', 'charges'];
    if (!isPlainObject(payload.data) || keys.some(k => !safeInt(payload.data[k])) || !Number.isInteger(payload.data.months) || payload.data.months < 1 || payload.data.months > 600) return 'Datos de crédito incompletos o no válidos.';
  }
  return null;
}

function minimizeContext(context) {
  if (!isPlainObject(context)) return {};
  const summary = isPlainObject(context.summary) ? Object.fromEntries(Object.entries(context.summary).filter(([k, v]) => ['count', 'in', 'out', 'net', 'sales', 'expenses', 'loan', 'loanPayments'].includes(k) && Number.isSafeInteger(v)).slice(0, 8)) : {};
  const patterns = Array.isArray(context.patterns) ? context.patterns.slice(0, 5).map(p => ({ title: String(p?.title || '').slice(0, 180), detail: String(p?.detail || '').slice(0, 300), action: String(p?.action || '').slice(0, 180) })) : [];
  return { mode: context.mode === 'business' ? 'business' : 'personal', summary, patterns };
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: ['classification', 'advice', 'credit'] },
    data: {
      type: 'object',
      properties: {
        type: { type: ['string', 'null'], enum: ['income', 'expense', 'loan_received', 'loan_payment', 'transfer_in', 'transfer_out', 'contribution', 'withdrawal', 'collection', null] },
        category: { type: ['string', 'null'] },
        amountCents: { type: ['integer', 'null'], minimum: 0, maximum: 100000000000 },
        recurring: { type: 'boolean' },
        description: { type: 'string', maxLength: 120 },
        explanation: { type: 'string', maxLength: 800 },
        needsConfirmation: { type: 'boolean' },
        observation: { type: 'string', maxLength: 300 },
        action: { type: 'string', maxLength: 300 },
        source: { type: 'string', maxLength: 300 },
        route: { type: 'string', enum: ['credit', 'review', 'capture'] },
        valid: { type: 'boolean' },
        available: { type: 'integer' },
        remaining: { type: 'integer' },
        total: { type: 'integer' },
        difference: { type: 'integer' },
        stressRemaining: { type: 'integer' },
        clarification: { type: 'string', maxLength: 300 },
        movements: {
          type: 'array',
          maxItems: 10,
          items: {
            type: 'object',
            properties: {
              type: { type: ['string', 'null'], enum: ['income', 'expense', 'loan_received', 'loan_payment', 'transfer_in', 'transfer_out', 'contribution', 'withdrawal', 'collection', null] },
              category: { type: ['string', 'null'] },
              amountCents: { type: ['integer', 'null'], minimum: 0, maximum: 100000000000 },
              recurring: { type: 'boolean' },
              description: { type: 'string', maxLength: 120 },
              explanation: { type: 'string', maxLength: 800 },
              needsConfirmation: { type: 'boolean' }
            },
            required: ['type', 'category', 'amountCents', 'recurring', 'description', 'explanation', 'needsConfirmation'],
            additionalProperties: false
          }
        }
      },
      required: ['type', 'category', 'amountCents', 'recurring', 'description', 'explanation', 'needsConfirmation', 'observation', 'action', 'source', 'route', 'valid', 'available', 'remaining', 'total', 'difference', 'stressRemaining', 'clarification', 'movements'],
      additionalProperties: false
    }
  },
  required: ['kind', 'data'],
  additionalProperties: false
};

const promptFile = path.join(__dirname, 'prompts', 'recu-agent.md');
const EXTERNAL_INSTRUCTIONS = fs.existsSync(promptFile) ? fs.readFileSync(promptFile, 'utf8').slice(0, 16000) : '';
const INSTRUCTIONS = `${EXTERNAL_INSTRUCTIONS || 'Eres el agente financiero RECU. Responde en español y nunca inventes datos.'}

Confirma siempre: toda clasificación necesita revisión humana antes de guardarse.
Nunca uses datos del espacio contrario ni presentes hipótesis como hechos registrados.
Devuelve solamente un objeto JSON válido. No uses bloques Markdown, texto explicativo ni código alrededor del JSON.`;

function normalizeOpenClawResult(payload, result) {
  if (!isPlainObject(result) || !isPlainObject(result.data)) return result;
  if (payload.intent !== 'classify') return result;
  const data = result.data;
  const movements = Array.isArray(data.movements) ? data.movements.filter(isPlainObject).map(movement => ({
    type: movement.type && ['income', 'expense', 'loan_received', 'loan_payment', 'transfer_in', 'transfer_out', 'contribution', 'withdrawal', 'collection'].includes(movement.type) ? movement.type : null,
    category: typeof movement.category === 'string' ? movement.category.slice(0, 80) : null,
    amountCents: Number.isSafeInteger(movement.amountCents) && movement.amountCents > 0 ? movement.amountCents : null,
    recurring: movement.recurring === true,
    description: typeof movement.description === 'string' ? movement.description.slice(0, 120) : '',
    explanation: typeof movement.explanation === 'string' ? movement.explanation.slice(0, 800) : 'Confirma los datos antes de guardar.',
    needsConfirmation: true
  })) : [];
  const first = movements[0] || {};
  return {
    kind: 'classification',
    data: {
      type: data.type ?? first.type ?? null,
      category: data.category ?? first.category ?? null,
      amountCents: data.amountCents ?? first.amountCents ?? null,
      recurring: data.recurring === true || first.recurring === true,
      description: typeof data.description === 'string' ? data.description.slice(0, 120) : (first.description || String(payload.message || '').slice(0, 120)),
      explanation: typeof data.explanation === 'string' ? data.explanation.slice(0, 800) : (first.explanation || 'Confirma los datos antes de guardar.'),
      needsConfirmation: true,
      observation: typeof data.observation === 'string' ? data.observation.slice(0, 300) : '',
      action: typeof data.action === 'string' ? data.action.slice(0, 300) : 'Revisa y confirma cada movimiento antes de guardarlo.',
      source: typeof data.source === 'string' ? data.source.slice(0, 300) : '',
      route: ['credit', 'review', 'capture'].includes(data.route) ? data.route : 'capture',
      valid: data.valid === true,
      available: Number.isSafeInteger(data.available) ? data.available : 0,
      remaining: Number.isSafeInteger(data.remaining) ? data.remaining : 0,
      total: Number.isSafeInteger(data.total) ? data.total : 0,
      difference: Number.isSafeInteger(data.difference) ? data.difference : 0,
      stressRemaining: Number.isSafeInteger(data.stressRemaining) ? data.stressRemaining : 0,
      clarification: typeof data.clarification === 'string' ? data.clarification.slice(0, 300) : 'Revisa los importes y conceptos antes de guardar.',
      movements
    }
  };
}

async function callOpenClaw(payload) {
  const context = minimizeContext(payload.context);
  if (OPENCLAW_API_URL && OPENCLAW_API_KEY) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), OPENCLAW_TIMEOUT_MS);
    try {
      const upstream = await fetch(OPENCLAW_API_URL, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${OPENCLAW_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: payload.intent, message: payload.message, context, data: payload.data || null, instructions: INSTRUCTIONS }),
        signal: controller.signal
      });
      const result = await upstream.json().catch(() => null);
      if (!upstream.ok) {
        if (upstream.status === 401) throw Object.assign(new Error('OpenClaw rechazó la autenticación'), { code: 'OPENCLAW_AUTH' });
        throw Object.assign(new Error('OpenClaw no respondió'), { code: 'OPENCLAW_HTTP' });
      }
      if (!isPlainObject(result) || !isPlainObject(result.data)) throw Object.assign(new Error('Respuesta inválida'), { code: 'INVALID_RESPONSE' });
      return { ...normalizeOpenClawResult(payload, result), simulated: false, source: 'openclaw' };
    } catch (error) {
      if (error.name === 'AbortError') throw Object.assign(new Error('Tiempo de espera'), { code: 'OPENCLAW_TIMEOUT' });
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  if (!OPENCLAW_LOCAL) return null;
  const sessionKey = `agent:${OPENCLAW_AGENT_ID}:recu:${crypto.randomUUID()}`;
  const request = JSON.stringify({ intent: payload.intent, message: payload.message, context, data: payload.data || null, instructions: INSTRUCTIONS });
  const args = ['agent', '--agent', OPENCLAW_AGENT_ID, '--session-key', sessionKey, '--message-file', '-', '--json', '--timeout', String(Math.ceil(OPENCLAW_TIMEOUT_MS / 1000)), '--thinking', 'off'];
  return new Promise((resolve, reject) => {
    const child = execFile(OPENCLAW_CLI_PATH, args, { timeout: OPENCLAW_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024, env: process.env }, (error, stdout, stderr) => {
      if (error) {
        if (error.killed || error.code === 'ETIMEDOUT') return reject(Object.assign(new Error('Tiempo de espera'), { code: 'OPENCLAW_TIMEOUT' }));
        if (error.code === 'ENOENT') return reject(Object.assign(new Error('OpenClaw no está instalado o no está en PATH'), { code: 'OPENCLAW_HTTP' }));
        return reject(Object.assign(new Error('OpenClaw no respondió'), { code: 'OPENCLAW_HTTP' }));
      }
      let response;
      try { response = JSON.parse(String(stdout).trim()); } catch (parseError) { return reject(Object.assign(new Error('OpenClaw devolvió una respuesta inválida'), { code: 'INVALID_RESPONSE' })); }
      if (response.status !== 'ok' || !isPlainObject(response.result)) return reject(Object.assign(new Error('OpenClaw no completó la respuesta'), { code: 'INVALID_RESPONSE' }));
      const text = Array.isArray(response.result.payloads) ? response.result.payloads.map(payload => payload?.text).filter(Boolean).join('\n').trim() : '';
      if (!text) return reject(Object.assign(new Error('OpenClaw devolvió una respuesta vacía'), { code: 'INVALID_RESPONSE' }));
      const cleanText = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
      const firstBrace = cleanText.indexOf('{');
      const lastBrace = cleanText.lastIndexOf('}');
      const jsonText = firstBrace >= 0 && lastBrace > firstBrace ? cleanText.slice(firstBrace, lastBrace + 1) : cleanText;
      let result;
      try { result = JSON.parse(jsonText); } catch (parseError) { return reject(Object.assign(new Error('OpenClaw devolvió texto no estructurado'), { code: 'INVALID_RESPONSE' })); }
      if (!isPlainObject(result) || !isPlainObject(result.data)) return reject(Object.assign(new Error('OpenClaw devolvió una respuesta inválida'), { code: 'INVALID_RESPONSE' }));
      resolve({ ...normalizeOpenClawResult(payload, result), simulated: false, source: 'openclaw' });
    });
    child.stdin?.end(request);
  });
}

async function callOpenAI(payload) {
  if (!process.env.OPENAI_API_KEY) throw Object.assign(new Error('Servicio no configurado'), { code: 'SERVICE_NOT_CONFIGURED' });
  if (!OPENAI_MODEL) throw Object.assign(new Error('Modelo no configurado'), { code: 'MODEL_NOT_CONFIGURED' });
  const context = minimizeContext(payload.context);
  const body = {
    model: OPENAI_MODEL,
    instructions: INSTRUCTIONS,
    input: [{ role: 'user', content: JSON.stringify({ intent: payload.intent, message: payload.message, context, data: payload.data || null }) }],
    store: false,
    max_output_tokens: 900,
    text: { format: { type: 'json_schema', name: 'recu_agent_response', strict: true, schema: RESPONSE_SCHEMA } }
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const result = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      if (upstream.status === 401) throw Object.assign(new Error('Autenticación rechazada'), { code: 'OPENAI_AUTH' });
      if (upstream.status === 408 || upstream.status === 504) throw Object.assign(new Error('Tiempo de espera'), { code: 'OPENAI_TIMEOUT' });
      throw Object.assign(new Error('OpenAI no respondió'), { code: 'OPENAI_HTTP' });
    }
    if (!result || result.status !== 'completed') throw Object.assign(new Error('Respuesta incompleta'), { code: 'INVALID_RESPONSE' });
    const text = typeof result.output_text === 'string' ? result.output_text : result.output?.find(item => item.type === 'message')?.content?.find(item => item.type === 'output_text')?.text;
    if (!text) throw Object.assign(new Error('Respuesta vacía'), { code: 'INVALID_RESPONSE' });
    return JSON.parse(text);
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('Tiempo de espera'), { code: 'OPENAI_TIMEOUT' });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function validateAgentResponse(payload, result) {
  if (!isPlainObject(result) || !isPlainObject(result.data)) return 'Respuesta del modelo inválida.';
  if (payload.intent === 'classify') {
    if (result.kind !== 'classification') return 'Tipo de respuesta incompatible.';
    const d = result.data;
    if (d.type !== null && !['income', 'expense', 'loan_received', 'loan_payment', 'transfer_in', 'transfer_out', 'contribution', 'withdrawal', 'collection'].includes(d.type)) return 'Clasificación no válida.';
    if (d.amountCents !== null && (!safeInt(d.amountCents) || d.amountCents <= 0)) return 'Importe inventado o no válido.';
    if (d.needsConfirmation !== true) return 'La clasificación no solicitó confirmación.';
    if (d.movements !== undefined && !Array.isArray(d.movements)) return 'La lista de movimientos no es válida.';
    if (Array.isArray(d.movements)) {
      if (d.movements.length > 10) return 'Se excedió el límite de movimientos posibles.';
      for (const movement of d.movements) {
        if (!isPlainObject(movement)) return 'Un movimiento interpretado no es válido.';
        if (movement.type !== null && !['income', 'expense', 'loan_received', 'loan_payment', 'transfer_in', 'transfer_out', 'contribution', 'withdrawal', 'collection'].includes(movement.type)) return 'Tipo de movimiento no válido.';
        if (movement.amountCents !== null && (!safeInt(movement.amountCents) || movement.amountCents <= 0)) return 'Importe inventado o no válido.';
        if (movement.needsConfirmation !== true) return 'Un movimiento interpretado no solicitó confirmación.';
      }
    }
  } else if (payload.intent === 'credit') {
    if (result.kind !== 'credit') return 'Respuesta de crédito incompatible.';
  } else if (payload.intent === 'advice' || payload.intent === 'review') {
    if (result.kind !== 'advice') return 'Respuesta de orientación incompatible.';
  }
  return null;
}

function rateLimited(ip) {
  const now = Date.now();
  let bucket = buckets.get(ip);
  if (!bucket || now - bucket.start >= LIMIT_WINDOW_MS) bucket = { start: now, count: 0 };
  bucket.count++;
  buckets.set(ip, bucket);
  if (buckets.size > 1000) for (const [key, value] of buckets) if (now - value.start >= LIMIT_WINDOW_MS) buckets.delete(key);
  return bucket.count > LIMIT_MAX;
}

function serveStatic(req, res) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return sendJson(res, 400, { code: 'BAD_REQUEST', message: 'Ruta no válida.' }); }
  if (pathname === '/') pathname = '/index.html';
  if (pathname.includes('\0') || pathname.includes('..')) return sendJson(res, 400, { code: 'BAD_REQUEST', message: 'Ruta no válida.' });
  const file = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return sendJson(res, 403, { code: 'FORBIDDEN', message: 'Acceso denegado.' });
  fs.readFile(file, (error, data) => {
    if (error) return sendJson(res, 404, { code: 'NOT_FOUND', message: 'Recurso no encontrado.' });
    const ext = path.extname(file);
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json; charset=utf-8' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Length': data.length });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

function createServer() {
  return http.createServer((req, res) => {
    applyHeaders(res);
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'POST') {
      setAllowedMethods(req, res);
      return sendJson(res, 405, { code: 'METHOD_NOT_ALLOWED', message: 'Método HTTP no permitido.' });
    }
    if (req.url === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) {
      return sendJson(res, 200, { status: 'ok', runtime: IS_VERCEL ? 'vercel' : process.env.K_SERVICE ? 'cloud-run' : 'local', openclawConfigured: Boolean((OPENCLAW_API_URL && OPENCLAW_API_KEY) || OPENCLAW_LOCAL), openaiConfigured: Boolean(process.env.OPENAI_API_KEY && OPENAI_MODEL), modelConfigured: Boolean(OPENAI_MODEL) });
    }
    if (req.url === '/api/agent') {
      if (req.method !== 'POST') { setAllowedMethods(req, res); return sendJson(res, 405, { code: 'METHOD_NOT_ALLOWED', message: 'Usa POST para consultar al agente.' }); }
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return sendJson(res, 415, { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type debe ser application/json.' });
      if (rateLimited(req.socket?.remoteAddress || 'local')) return sendJson(res, 429, { code: 'RATE_LIMITED', message: 'Demasiadas solicitudes. Espera un momento antes de reintentar.' });
      let size = 0;
      let tooLarge = false;
      const chunks = [];
      const handleBody = async () => {
        if (tooLarge || size > REQUEST_LIMIT) return sendJson(res, 413, { code: 'PAYLOAD_TOO_LARGE', message: 'La petición excede el tamaño permitido.' });
        let payload;
        try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return sendJson(res, 400, { code: 'INVALID_JSON', message: 'El cuerpo contiene JSON inválido.' }); }
        const validationError = validatePayload(payload);
        if (validationError) return sendJson(res, 400, { code: 'INVALID_REQUEST', message: validationError });
        try {
          let result = null;
          try {
            result = await callOpenClaw(payload);
          } catch (openclawError) {
            if (OPENCLAW_LOCAL) throw openclawError;
            if (!process.env.OPENAI_API_KEY || !OPENAI_MODEL) throw openclawError;
          }
          if (!result) result = await callOpenAI(payload);
          const responseError = validateAgentResponse(payload, result);
          if (responseError) return sendJson(res, 502, { code: 'INVALID_RESPONSE', message: 'El agente devolvió una respuesta no válida.' });
          return sendJson(res, 200, { ...result, simulated: false, source: result.source || 'openai' });
        } catch (error) {
          if (error.code === 'SERVICE_NOT_CONFIGURED' || error.code === 'MODEL_NOT_CONFIGURED') return sendJson(res, 503, { code: 'SERVICE_NOT_CONFIGURED', message: 'El servicio de IA no está configurado en el servidor.' });
          if (error.code === 'OPENCLAW_AUTH') return sendJson(res, 502, { code: 'OPENCLAW_AUTH', message: 'La autenticación con OpenClaw fue rechazada.' });
          if (error.code === 'OPENCLAW_TIMEOUT') return sendJson(res, 504, { code: 'OPENCLAW_TIMEOUT', message: 'OpenClaw tardó demasiado en responder.' });
          if (error.code === 'OPENAI_AUTH') return sendJson(res, 502, { code: 'OPENAI_AUTH', message: 'La autenticación con el servicio de IA fue rechazada.' });
          if (error.code === 'OPENAI_TIMEOUT') return sendJson(res, 504, { code: 'OPENAI_TIMEOUT', message: 'El servicio de IA tardó demasiado en responder.' });
          return sendJson(res, 502, { code: 'AGENT_UNAVAILABLE', message: 'El servicio de IA no está disponible en este momento.' });
        }
      };
      if (IS_VERCEL) {
        try {
          const body = req.body;
          if (body !== undefined) {
            const buffer = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
            size = buffer.length;
            tooLarge = size > REQUEST_LIMIT;
            if (!tooLarge) chunks.push(buffer);
            void handleBody();
            return;
          }
        } catch { return sendJson(res, 400, { code: 'INVALID_JSON', message: 'El cuerpo contiene JSON inválido.' }); }
      }
      req.on('data', chunk => { const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); size += b.length; if (size > REQUEST_LIMIT) tooLarge = true; else chunks.push(b); });
      req.on('aborted', () => {});
      req.on('end', handleBody);
      return;
    }
    if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res);
    sendJson(res, 404, { code: 'NOT_FOUND', message: 'Ruta no encontrada.' });
  });
}

if (require.main === module) {
  const server = createServer();
  server.on('error', error => {
    if (error.code === 'EADDRINUSE') {
      console.error(`El puerto ${PORT} ya está en uso. RECU puede estar iniciándose en otra terminal o puedes ejecutar: PORT=8090 npm start`);
      process.exitCode = 1;
      return;
    }
    console.error('No fue posible iniciar el servidor RECU.', error.message);
    process.exitCode = 1;
  });
  server.listen(PORT, HOST, () => console.log(`RECU disponible en http://${HOST}:${PORT}`));
}

module.exports = { createServer, validatePayload, validateAgentResponse, minimizeContext, normalizeOpenClawResult, callOpenClaw, callOpenAI };