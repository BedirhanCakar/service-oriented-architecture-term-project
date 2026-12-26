/**
 * Vektor Freight API Gateway — Express Giriş Noktası (Port 3000)
 * 6 Katmanlı Servis Odaklı Mimari (SOA) Orkestratör & REST Katmanı.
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
    service: 'Vektor Freight API Gateway',
    architecture: '6-Layer Service-Oriented Architecture (SOA)',
    endpoints: {
      dashboard: 'GET /api/dashboard/summary',
      quote: 'POST /api/quotes/calculate',
      shipments: 'GET/POST /api/shipments',
      shipmentDetail: 'GET/DELETE /api/shipments/:id',
      shipmentStatus: 'PATCH /api/shipments/:id/status',
      customsLookup: 'POST /api/customs/lookup',
      liveRates: 'GET /api/rates/live',
      health: 'GET /api/health',
      traces: 'GET /api/telemetry/traces',
      contracts: 'GET /api/contracts'
    }
  });
});

app.use('/api', shipmentRoutes);
app.use(errorHandler);

async function bootstrap() {
  await initDatabase();
  app.listen(config.port, () => {
    logger.info(`Vektor Freight API Gateway listening on http://localhost:${config.port}`, {
      soapWsdlUrl: config.soapWsdlUrl,
      grpcAddress: config.grpcAddress
    });
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start API Gateway', { error: err.message });
  process.exit(1);
});
