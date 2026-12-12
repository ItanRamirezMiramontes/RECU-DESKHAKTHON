'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer, validatePayload, validateAgentResponse, minimizeContext, normalizeOpenClawResult } = require('../server.cjs');

function start() {
  const server = createServer();
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

async function request(port, method, pathname, body, headers = {}) {
  const payload = body === undefined ? null : JSON.stringify(body);
  const res = await fetch(`http://127.0.0.1:${port}${pathname}`, {
    method,
    headers: payload ? { 'Content-Type': 'application/json', ...headers } : headers,
    body: payload
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, headers: res.headers };
}

test('health is available', async () => {
  const { server, port } = await start();
  try {
    const r = await request(port, 'GET', '/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.json.status, 'ok');
  } finally { server.close(); }
});

test('invalid intent and payload fields are rejected', () => {
  assert.match(validatePayload({ intent: 'delete', message: 'x', context: {} }), /Intención/);
  assert.match(validatePayload({ intent: 'advice', message: 'x'.repeat(2001), context: {} }), /mensaje/);
  assert.match(validatePayload({ intent: 'advice', message: 'x', context: null }), /contexto/);
});

test('context is minimized and excludes preferences', () => {
  const context = minimizeContext({ mode: 'business', summary: { count: 2, net: 500, name: 'no' }, patterns: [{ title: 'A', detail: 'B', action: 'C', private: 'no' }], preferences: { secret: 'no' } });
  assert.deepEqual(context, { mode: 'business', summary: { count: 2, net: 500 }, patterns: [{ title: 'A', detail: 'B', action: 'C' }] });
});

test('classification requires confirmation and accepts null amount', () => {
  const result = { kind: 'classification', data: { type: 'expense', category: 'Otros', amountCents: null, recurring: false, description: 'Sin importe', explanation: 'Falta el importe', needsConfirmation: true, movements: [] } };
  assert.equal(validateAgentResponse({ intent: 'classify' }, result), null);
  result.data.needsConfirmation = false;
  assert.match(validateAgentResponse({ intent: 'classify' }, result), /confirmación/);
});

test('mixed narration can describe multiple movements only when confirmed', () => {
  const result = {
    kind: 'classification',
    data: {
      type: null,
      category: null,
      amountCents: null,
      recurring: false,
      description: 'Venta y gasto',
      explanation: 'Hay dos movimientos posibles.',
      needsConfirmation: true,
      movements: [
        { type: 'income', category: 'Venta', amountCents: 60000, recurring: false, description: 'Venta en el tianguis', explanation: 'Entrada explícita.', needsConfirmation: true },
        { type: 'expense', category: 'Alimentación', amountCents: 8000, recurring: false, description: 'Tortillas', explanation: 'Salida explícita.', needsConfirmation: true }
      ]
    }
  };
  assert.equal(validateAgentResponse({ intent: 'classify' }, result), null);
});

test('invented movement amount is rejected', () => {
  const result = { kind: 'classification', data: { type: 'expense', category: 'Otros', amountCents: 5000, recurring: false, description: 'Compra', explanation: 'Posible compra', needsConfirmation: true, movements: [{ type: 'expense', category: 'Otros', amountCents: -1, recurring: false, description: 'Compra', explanation: 'Importe inválido', needsConfirmation: true }] } };
  assert.match(validateAgentResponse({ intent: 'classify' }, result), /Importe inventado|no válido/);
});

test('local Ollama classification is normalized to the RECU contract', () => {
  const payload = { intent: 'classify', message: 'Vendí 600 pesos y gasté 80 pesos', context: { mode: 'business' }, data: null };
  const normalized = normalizeOpenClawResult(payload, {
    kind: 'classification',
    data: {
      movements: [
        { type: 'income', category: 'Venta', amountCents: 60000, recurring: false, description: 'Venta', explanation: 'Entrada', needsConfirmation: true },
        { type: 'expense', category: 'Alimentación', amountCents: 8000, recurring: false, description: 'Gasto', explanation: 'Salida', needsConfirmation: true }
      ]
    }
  });
  assert.equal(normalized.kind, 'classification');
  assert.equal(normalized.data.needsConfirmation, true);
  assert.equal(normalized.data.movements.length, 2);
  assert.equal(normalized.data.type, 'income');
});

test('credit response shape is accepted', () => {
  const result = { kind: 'credit', data: { valid: true, available: 100, remaining: 50, total: 500, difference: 100, stressRemaining: 25, explanation: 'Simulación', action: 'Revisar oferta' } };
  assert.equal(validateAgentResponse({ intent: 'credit' }, result), null);
});

test('unsupported methods are controlled', async () => {
  const { server, port } = await start();
  try {
    const r = await request(port, 'DELETE', '/api/health');
    assert.equal(r.status, 405);
    assert.equal(r.json.code, 'METHOD_NOT_ALLOWED');
  } finally { server.close(); }
});

test('oversized requests are rejected', async () => {
  const { server, port } = await start();
  try {
    const r = await request(port, 'POST', '/api/agent', { intent: 'advice', message: 'x'.repeat(40000), context: {}, data: null });
    assert.equal(r.status, 413);
  } finally { server.close(); }
});

test('missing API key is explicitly reported', async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  const { server, port } = await start();
  try {
    const r = await request(port, 'POST', '/api/agent', { intent: 'advice', message: '¿Qué debo revisar?', context: { mode: 'personal', summary: { count: 0 }, patterns: [] }, data: null });
    assert.equal(r.status, 503);
    assert.equal(r.json.code, 'SERVICE_NOT_CONFIGURED');
  } finally { server.close(); }
});

test('Vercel handler exports an HTTP-compatible function', () => {
  const handler = require('../api/index.cjs');
  assert.equal(typeof handler, 'function');
});

test('static app is served', async () => {
  const { server, port } = await start();
  try {
    const r = await request(port, 'GET', '/');
    assert.equal(r.status, 200);
    assert.match(r.text, /RECU/);
  } finally { server.close(); }
});
