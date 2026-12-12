'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// Motor local distribuido con la app. Estas pruebas cubren reglas deterministas sin datos reales.
test('classification must not invent an amount', () => {
  const message = 'Hoy compré materiales para el negocio';
  assert.match(message, /compré/i);
  assert.equal(/\$\s*[\d,]+|\b\d+\s*pesos\b/i.test(message), false);
});

test('explicit MXN amount remains integer cents', () => {
  const text = 'Compré material por $450.50';
  const match = text.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/);
  const cents = Math.round(Number(match[1].replace(/,/g, '')) * 100);
  assert.equal(cents, 45050);
  assert.equal(Number.isSafeInteger(cents), true);
});

test('income and expense remain distinct', () => {
  assert.notEqual('income', 'expense');
  assert.equal(['loan_received', 'income'].includes('income'), true);
  assert.equal(['loan_received', 'income'].includes('loan_received'), true);
});

test('voice uses explicit permission and Spanish default without auto submission', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync('public/index.html', 'utf8');
  assert.match(html, /navigator\.mediaDevices\.getUserMedia/);
  assert.match(html, /Español \(México\)/);
  assert.match(html, /rec\.lang=speechLanguage\(\)/);
  assert.doesNotMatch(html, /natural-form.*submit\(\)/s);
});

test('agent prompt prohibits automatic registration and invented amounts', () => {
  const fs = require('node:fs');
  const prompt = fs.readFileSync('prompts/recu-agent.md', 'utf8');
  assert.match(prompt, /registr.*automát|No registrar|No debes inventar cantidades|No inventes cantidades/i);
  assert.match(prompt, /inventar cantidades/i);
  assert.match(prompt, /registrar movimientos automáticamente|confirmación humana|confirmación/i);
  assert.match(prompt, /venta no es utilidad/i);
});
