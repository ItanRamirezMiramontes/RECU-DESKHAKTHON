'use strict';

const { createServer } = require('../server.cjs');

const server = createServer();

module.exports = (req, res) => {
  server.emit('request', req, res);
};
