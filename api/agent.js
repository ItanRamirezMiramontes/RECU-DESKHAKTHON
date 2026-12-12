'use strict';
const { createServer } = require('../server.cjs');
const server = createServer();
module.exports = (req, res) => {
  req.url = '/api/agent';
  server.emit('request', req, res);
};
