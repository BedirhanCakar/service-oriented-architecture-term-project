/**
 * Katman 6: Altyapı ve Yönetişim (Infrastructure & Governance Layer)
 * Merkezi hata yakalama (Global Error Handler) middleware'i.
 */

const logger = require('./logger');

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const correlationId = req.correlationId || 'N/A';

  logger.error(err.message || 'Unhandled Server Error', {
    correlationId,
    statusCode,
    code: err.code || 'INTERNAL_ERROR',
    details: err.details || undefined
  });

  res.status(statusCode).json({
    success: false,
    correlationId,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Sunucuda beklenmeyen bir hata oluştu.',
      details: err.details || null
    }
  });
}

module.exports = errorHandler;
