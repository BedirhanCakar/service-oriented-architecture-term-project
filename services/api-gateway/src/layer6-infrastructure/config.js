/**
 * Katman 6: Altyapı ve Yönetişim (Infrastructure & Governance Layer)
 * Vektor Freight merkezi yapılandırma, çıkış/varış hub koordinatları ve GTİP kataloğu.
 */

const path = require('path');

const ORIGIN_HUBS = {
  IST: { code: 'IST', city: 'İstanbul', country: 'Türkiye', countryCode: 'TR', name: 'İstanbul Havalimanı Kargo Hub', lat: 41.2753, lon: 28.7519 },
  ADB: { code: 'ADB', city: 'İzmir', country: 'Türkiye', countryCode: 'TR', name: 'İzmir Adnan Menderes Lojistik Hub', lat: 38.2924, lon: 27.157 },
  MER: { code: 'MER', city: 'Mersin', country: 'Türkiye', countryCode: 'TR', name: 'Mersin Uluslararası Liman & Hub', lat: 36.8, lon: 34.6333 }
};

const DESTINATION_HUBS = {
  BER: { code: 'BER', city: 'Berlin', country: 'Almanya', countryCode: 'DE', name: 'Berlin Brandenburg Cargo', lat: 52.3667, lon: 13.5033 },
  RTM: { code: 'RTM', city: 'Rotterdam', country: 'Hollanda', countryCode: 'NL', name: 'Port of Rotterdam Gateway', lat: 51.9244, lon: 4.4777 },
  LHR: { code: 'LHR', city: 'Londra', country: 'İngiltere', countryCode: 'GB', name: 'London Heathrow Cargo', lat: 51.47, lon: -0.4543 },
  JFK: { code: 'JFK', city: 'New York', country: 'ABD', countryCode: 'US', name: 'New York JFK International Cargo', lat: 40.6413, lon: -73.7781 },
  NRT: { code: 'NRT', city: 'Tokyo', country: 'Japonya', countryCode: 'JP', name: 'Tokyo Narita Cargo Terminal', lat: 35.772, lon: 140.3929 },
  AMS: { code: 'AMS', city: 'Amsterdam', country: 'Hollanda', countryCode: 'NL', name: 'Amsterdam Schiphol Cargo', lat: 52.3105, lon: 4.7683 }
};

const HS_CODES = [
  { code: '8471.30', label: '8471.30 — Elektronik / Bilgisayar & Bilişim', category: 'Elektronik' },
  { code: '6109.10', label: '6109.10 — Tekstil / Hazır Giyim', category: 'Tekstil' },
  { code: '8708.99', label: '8708.99 — Otomotiv Yedek Parça', category: 'Otomotiv' },
  { code: '3304.99', label: '3304.99 — Kozmetik & Kişisel Bakım', category: 'Kozmetik' },
  { code: '9018.90', label: '9018.90 — Medikal Cihaz & Ekipman', category: 'Medikal' },
  { code: '1509.10', label: '1509.10 — Gıda / Zeytinyağı', category: 'Gıda' }
];

const INCOTERMS = ['DDP', 'DAP', 'CIF'];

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
  frankfurterBaseUrl: 'https://api.frankfurter.app/latest',
  openMeteoBaseUrl: 'https://api.open-meteo.com/v1/forecast',
  originHubs: ORIGIN_HUBS,
  destinationHubs: DESTINATION_HUBS,
  hsCodes: HS_CODES,
  incoterms: INCOTERMS
};
