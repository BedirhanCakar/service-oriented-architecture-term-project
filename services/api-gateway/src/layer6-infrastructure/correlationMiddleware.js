/**
 * Katman 6: Altyapı ve Yönetişim (Infrastructure & Governance Layer)
 * Her gelen isteğe X-Correlation-Id atar ve istek süresini loglar.
 */

const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

function correlationMiddleware(req, res, next) {
  const correlationId = req.headers['x-correlation-id'] || `SOA-${uuidv4().slice(0, 8).toUpperCase()}`;
  req.correlationId = correlationId;
  res.setHeader('X-Correlation-Id', correlationId);

  const startedAt = Date.now();
  res.on('finish', () => {
    logger.info('HTTP Request Completed', {
      correlationId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt
    });
  });

  next();
}

module.exports = correlationMiddleware;
