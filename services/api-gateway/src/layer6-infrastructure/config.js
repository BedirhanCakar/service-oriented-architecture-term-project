/**
 * Katman 6: Altyapı ve Yönetişim (Infrastructure & Governance Layer)
 * Merkezi yapılandırma ve desteklenen destinasyon koordinatları.
 */

const path = require('path');

const DESTINATIONS = {
  DE: { code: 'DE', country: 'Almanya', city: 'Berlin', lat: 52.52, lon: 13.405 },
  US: { code: 'US', country: 'ABD', city: 'New York', lat: 40.7128, lon: -74.006 },
  GB: { code: 'GB', country: 'İngiltere', city: 'Londra', lat: 51.5072, lon: -0.1276 },
  JP: { code: 'JP', country: 'Japonya', city: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  NL: { code: 'NL', country: 'Hollanda', city: 'Amsterdam', lat: 52.3676, lon: 4.9041 }
};

module.exports = {
  port: Number(process.env.PORT || 3000),
  soapWsdlUrl: process.env.SOAP_WSDL_URL || 'http://localhost:4001/wsdl?wsdl',
  soapHealthUrl: process.env.SOAP_HEALTH_URL || 'http://localhost:4001/health',
  grpcAddress: process.env.GRPC_ADDRESS || 'localhost:50051',
  contractsDir: path.resolve(__dirname, '../../../../contracts'),
  protoPath: path.resolve(__dirname, '../../../../contracts/pricing.proto'),
  wsdlPath: path.resolve(__dirname, '../../../../contracts/customs.wsdl'),
  dbPath: path.resolve(__dirname, '../../data/shipments.sqlite'),
  externalApiTimeoutMs: Number(process.env.EXTERNAL_API_TIMEOUT_MS || 4000),
  frankfurterUrl: 'https://api.frankfurter.app/latest?from=USD&to=TRY,EUR',
  openMeteoBaseUrl: 'https://api.open-meteo.com/v1/forecast',
  destinations: DESTINATIONS
};
