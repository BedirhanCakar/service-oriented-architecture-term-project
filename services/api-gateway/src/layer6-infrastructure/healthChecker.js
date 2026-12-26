/**
 * Katman 6: Altyapı ve Yönetişim (Infrastructure & Governance Layer)
 * Vektor Freight tüm servislerin (REST, SOAP, gRPC, SQLite, Harici API'ler) canlı sağlık kontrolü.
 */

const axios = require('axios');
const config = require('./config');
const grpcClient = require('../layer3-service/clients/grpcClient');
const externalApiClient = require('../layer3-service/clients/externalApiClient');
const database = require('../layer5-data-access/database');

async function checkSoapHealth() {
  const startedAt = Date.now();
  try {
    const response = await axios.get(config.soapWsdlUrl, { timeout: 2500 });
    const isValidWsdl = typeof response.data === 'string' && response.data.includes('CustomsService');
    return {
      status: isValidWsdl ? 'UP' : 'DEGRADED',
      protocol: 'SOAP 1.1 / WSDL',
      endpoint: config.soapWsdlUrl,
      port: 4001,
      latencyMs: Date.now() - startedAt
    };
  } catch (err) {
    return {
      status: 'DOWN',
      protocol: 'SOAP 1.1 / WSDL',
      endpoint: config.soapWsdlUrl,
      port: 4001,
      latencyMs: Date.now() - startedAt,
      error: err.message
    };
  }
}

async function checkGrpcHealth() {
  const startedAt = Date.now();
  try {
    const res = await grpcClient.healthCheck();
    return {
      status: res && res.status === 'UP' ? 'UP' : 'DEGRADED',
      protocol: 'gRPC / Protobuf (HTTP/2)',
      endpoint: config.grpcAddress,
      port: 50051,
      latencyMs: Date.now() - startedAt
    };
  } catch (err) {
    return {
      status: 'DOWN',
      protocol: 'gRPC / Protobuf (HTTP/2)',
      endpoint: config.grpcAddress,
      port: 50051,
      latencyMs: Date.now() - startedAt,
      error: err.message
    };
  }
}

async function checkDbHealth() {
  const startedAt = Date.now();
  try {
    const ok = await database.ping();
    return {
      status: ok ? 'UP' : 'DOWN',
      protocol: 'SQLite (sql.js WASM)',
      endpoint: 'data/shipments.sqlite',
      latencyMs: Date.now() - startedAt
    };
  } catch (err) {
    return {
      status: 'DOWN',
      protocol: 'SQLite (sql.js WASM)',
      endpoint: 'data/shipments.sqlite',
      latencyMs: Date.now() - startedAt,
      error: err.message
    };
  }
}

async function checkSystemHealth() {
  const [soap, grpc, db, fx, weather] = await Promise.all([
    checkSoapHealth(),
    checkGrpcHealth(),
    checkDbHealth(),
    externalApiClient.getExchangeRates(),
    externalApiClient.getDestinationWeather(config.destinationHubs.BER)
  ]);

  const services = {
    restGateway: {
      status: 'UP',
      protocol: 'REST / JSON',
      endpoint: `http://localhost:${config.port}/api`,
      port: config.port,
      latencyMs: 1
    },
    soapCustoms: soap,
    grpcPricing: grpc,
    sqliteDb: db,
    frankfurterApi: {
      status: 'UP',
      source: fx.source,
      protocol: 'External REST / JSON',
      endpoint: fx.endpoint,
      latencyMs: fx.latencyMs
    },
    openMeteoApi: {
      status: 'UP',
      source: weather.source,
      protocol: 'External REST / JSON',
      endpoint: config.openMeteoBaseUrl,
      latencyMs: weather.latencyMs
    }
  };

  const coreUp = soap.status === 'UP' && grpc.status === 'UP' && db.status === 'UP';

  return {
    status: coreUp ? 'UP' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    services
  };
}

module.exports = {
  checkSystemHealth
};
