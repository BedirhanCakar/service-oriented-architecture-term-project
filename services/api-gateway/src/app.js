/**
 * LogiSOA API Gateway — Express Giriş Noktası (Port 3000)
 * Katman 2 (Orkestrasyon), Katman 3 (REST & İstemciler), Katman 4 (İş Mantığı),
 * Katman 5 (SQLite Veri Erişimi), Katman 6 (Altyapı & Yönetişim) bileşenlerini birleştirir.
 */

const express = require('express');
const cors = require('cors');
const config = require('./layer6-infrastructure/config');
const logger = require('./layer6-infrastructure/logger');
const correlationMiddleware = require('./layer6-infrastructure/correlationMiddleware');
const errorHandler = require('./layer6-infrastructure/errorHandler');
const { initDatabase } = require('./layer5-data-access/database');
const shipmentRoutes = require('./layer3-service/routes/shipmentRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(correlationMiddleware);

app.get('/', (_req, res) => {
  res.json({
    service: 'LogiSOA API Gateway',
    architecture: '6-Layer Service-Oriented Architecture (SOA)',
    endpoints: {
      quote: 'POST /api/shipments/quote',
      list: 'GET /api/shipments',
      detail: 'GET /api/shipments/:id',
      delete: 'DELETE /api/shipments/:id',
      health: 'GET /api/health',
      contracts: 'GET /api/contracts'
    }
  });
});

app.use('/api', shipmentRoutes);
app.use(errorHandler);

async function bootstrap() {
  await initDatabase();
  app.listen(config.port, () => {
    logger.info(`LogiSOA API Gateway listening on http://localhost:${config.port}`, {
      soapWsdlUrl: config.soapWsdlUrl,
      grpcAddress: config.grpcAddress
    });
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start API Gateway', { error: err.message });
  process.exit(1);
});
