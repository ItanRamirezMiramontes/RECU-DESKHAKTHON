'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'RECU_Movil_v1.1.html');
const publicDir = path.join(root, 'public');
const target = path.join(publicDir, 'index.html');

if (!fs.existsSync(source)) throw new Error('No existe RECU_Movil_v1.1.html');
fs.mkdirSync(publicDir, { recursive: true });
fs.copyFileSync(source, target);
console.log('public/index.html sincronizado desde RECU_Movil_v1.1.html');
