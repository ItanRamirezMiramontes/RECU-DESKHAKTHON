'use strict';
const { createServer } = require('../server.cjs');
const server = createServer();
module.exports = (req, res) => {
  req.url = '/api/health';
  server.emit('request', req, res);
};
