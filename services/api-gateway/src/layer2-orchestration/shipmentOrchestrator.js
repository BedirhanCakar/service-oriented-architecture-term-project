/**
 * Katman 2: İş Süreci Orkestrasyon Katmanı (Business Process Orchestration Layer)
 * Akış: Doğrulama (L4) -> gRPC Fiyatlandırma (L3) -> SOAP Gümrük (L3) ->
 *       Harici API'ler Frankfurter & Open-Meteo (L3) -> Risk & Toplam (L4) -> SQLite Kayıt (L5)
 * Her adımın çalışma süresini ms cinsinden ölçer ve Live Inspector için protokol izini üretir.
 */

const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const config = require('../layer6-infrastructure/config');
const logger = require('../layer6-infrastructure/logger');
const {
  validateAndNormalizeQuoteRequest,
  evaluateWeatherDelayRisk
} = require('../layer4-business-logic/shipmentValidator');
const grpcClient = require('../layer3-service/clients/grpcClient');
const soapClient = require('../layer3-service/clients/soapClient');
const externalApiClient = require('../layer3-service/clients/externalApiClient');
const shipmentRepository = require('../layer5-data-access/shipmentRepository');

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

async function orchestrateShipmentQuote(rawBody, correlationId) {
  const pipelineStart = Date.now();
  const trace = [];

  trace.push({
    step: 1,
    layer: 'Katman 6 — Altyapı & Yönetişim',
    component: 'correlationMiddleware',
    protocol: 'HTTP/Header',
    status: 'OK',
    durationMs: 1,
    summary: `X-Correlation-Id atandı (${correlationId})`
  });

  // Adım 2: Katman 4 — Girdi doğrulama
  const valStart = Date.now();
  const input = validateAndNormalizeQuoteRequest(rawBody);
  trace.push({
    step: 2,
    layer: 'Katman 4 — İş Mantığı',
    component: 'shipmentValidator',
    protocol: 'Internal',
    status: 'OK',
    durationMs: Math.max(1, Date.now() - valStart),
    summary: `${input.originCity} -> ${input.destinationName} (${input.destinationCity}), ${input.category}, $${input.declaredValueUsd}`
  });

  // Adım 3: Katman 3 — gRPC Fiyatlandırma Motoru
  const grpcResult = await grpcClient.calculateShippingPrice(input);
  trace.push({
    step: 3,
    layer: 'Katman 3 — Servis Katmanı (gRPC)',
    component: 'PricingService.CalculateShippingPrice',
    protocol: 'gRPC / Protobuf',
    status: 'OK',
    durationMs: grpcResult.latencyMs,
    summary: `Desi: ${grpcResult.data.volumetricWeightDesi}, Kargo: $${grpcResult.data.totalShippingUsd}, Süre: ${grpcResult.data.estimatedDays} gün`
  });

  // Adım 4: Katman 3 — SOAP Gümrük & Vergi Servisi
  const soapResult = await soapClient.calculateCustoms({
    countryCode: input.destinationCountry,
    category: input.category,
    declaredValueUsd: input.declaredValueUsd,
    weightKg: input.weightKg
  });
  trace.push({
    step: 4,
    layer: 'Katman 3 — Servis Katmanı (SOAP)',
    component: 'CustomsService.CalculateCustoms',
    protocol: 'SOAP / WSDL XML',
    status: 'OK',
    durationMs: soapResult.latencyMs,
    summary: `Vergi Oranı: %${soapResult.data.dutyRatePercent}, Toplam Vergi: $${soapResult.data.totalTaxUsd} (${soapResult.data.clearanceStatus})`
  });

  // Adım 5 & 6: Katman 3 — Harici API'ler (Frankfurter + Open-Meteo paralel)
  const destinationObj = config.destinations[input.destinationCountry];
  const [exchangeResult, weatherResult] = await Promise.all([
    externalApiClient.getExchangeRates(),
    externalApiClient.getDestinationWeather(destinationObj)
  ]);

  trace.push({
    step: 5,
    layer: 'Katman 3 — Harici API (Frankfurter)',
    component: 'Frankfurter Exchange API',
    protocol: `REST / JSON (${exchangeResult.source})`,
    status: exchangeResult.source === 'live' ? 'OK' : 'FALLBACK',
    durationMs: exchangeResult.latencyMs,
    summary: `1 USD = ${exchangeResult.rates.TRY} TRY | ${exchangeResult.rates.EUR} EUR [${exchangeResult.source}]`
  });

  trace.push({
    step: 6,
    layer: 'Katman 3 — Harici API (Open-Meteo)',
    component: 'Open-Meteo Weather API',
    protocol: `REST / JSON (${weatherResult.source})`,
    status: weatherResult.source === 'live' ? 'OK' : 'FALLBACK',
    durationMs: weatherResult.latencyMs,
    summary: `${weatherResult.city}: ${weatherResult.temperatureC}°C, ${weatherResult.condition} [${weatherResult.source}]`
  });

  // Adım 7: Katman 4 — Gecikme riski ve genel toplam hesaplaması
  const riskStart = Date.now();
  const delayRisk = evaluateWeatherDelayRisk(weatherResult);
  const totalEstimatedDays = grpcResult.data.estimatedDays + delayRisk.extraDays;

  const grandTotalUsd = round2(grpcResult.data.totalShippingUsd + soapResult.data.totalTaxUsd);
  const grandTotalTry = round2(grandTotalUsd * exchangeResult.rates.TRY);
  const grandTotalEur = round2(grandTotalUsd * exchangeResult.rates.EUR);

  trace.push({
    step: 7,
    layer: 'Katman 4 — İş Mantığı',
    component: 'delayRisk & totalAggregator',
    protocol: 'Internal',
    status: 'OK',
    durationMs: Math.max(1, Date.now() - riskStart),
    summary: `Gecikme Riski: ${delayRisk.riskLevel} (${delayRisk.riskScore}/100) | Genel Toplam: $${grandTotalUsd} (${grandTotalTry} ₺)`
  });

  // Adım 8: Katman 5 — SQLite Veritabanına Kayıt
  const dbStart = Date.now();
  const shipmentId = `LOGI-${uuidv4().slice(0, 8).toUpperCase()}`;
  const createdAt = new Date().toISOString();

  let protoContent = '';
  try {
    protoContent = fs.readFileSync(config.protoPath, 'utf8');
  } catch {
    protoContent = '// pricing.proto okunamadı';
  }

  const inspector = {
    correlationId,
    totalOrchestrationMs: 0, // kayıt sonrası güncellenecek
    trace,
    soap: {
      wsdlUrl: soapResult.wsdlUrl,
      requestPayload: soapResult.requestPayload,
      rawRequestXml: soapResult.lastRequest,
      rawResponseXml: soapResult.lastResponse
    },
    grpc: {
      endpoint: grpcResult.endpoint,
      protoContract: protoContent,
      requestPayload: grpcResult.requestPayload,
      rawResponse: grpcResult.rawResponse
    },
    externalApis: {
      frankfurter: {
        source: exchangeResult.source,
        endpoint: config.frankfurterUrl,
        latencyMs: exchangeResult.latencyMs,
        raw: exchangeResult.raw
      },
      openMeteo: {
        source: weatherResult.source,
        endpoint: config.openMeteoBaseUrl,
        latencyMs: weatherResult.latencyMs,
        raw: weatherResult.raw
      }
    }
  };

  const summaryPayload = {
    pricing: grpcResult.data,
    customs: soapResult.data,
    exchange: {
      source: exchangeResult.source,
      base: exchangeResult.base,
      date: exchangeResult.date,
      rates: exchangeResult.rates
    },
    weather: {
      source: weatherResult.source,
      city: weatherResult.city,
      country: weatherResult.country,
      temperatureC: weatherResult.temperatureC,
      windSpeedKmh: weatherResult.windSpeedKmh,
      weatherCode: weatherResult.weatherCode,
      condition: weatherResult.condition,
      observedAt: weatherResult.observedAt,
      delayRisk
    },
    totals: {
      shippingUsd: grpcResult.data.totalShippingUsd,
      customsTaxUsd: soapResult.data.totalTaxUsd,
      grandTotalUsd,
      grandTotalTry,
      grandTotalEur,
      estimatedDays: totalEstimatedDays,
      baseEstimatedDays: grpcResult.data.estimatedDays,
      weatherExtraDays: delayRisk.extraDays
    }
  };

  const dbLatencyStart = Date.now();
  await shipmentRepository.createShipment({
    id: shipmentId,
    correlationId,
    originCity: input.originCity,
    destinationCountry: input.destinationCountry,
    destinationCity: input.destinationCity,
    category: input.category,
    declaredValueUsd: input.declaredValueUsd,
    weightKg: input.weightKg,
    lengthCm: input.lengthCm,
    widthCm: input.widthCm,
    heightCm: input.heightCm,
    shippingType: input.shippingType,
    volumetricWeightDesi: grpcResult.data.volumetricWeightDesi,
    shippingCostUsd: grpcResult.data.totalShippingUsd,
    customsTaxUsd: soapResult.data.totalTaxUsd,
    totalUsd: grandTotalUsd,
    totalTry: grandTotalTry,
    usdTryRate: exchangeResult.rates.TRY,
    clearanceStatus: soapResult.data.clearanceStatus,
    delayRiskLevel: delayRisk.riskLevel,
    estimatedDays: totalEstimatedDays,
    details: summaryPayload,
    createdAt
  });

  const dbDuration = Math.max(1, Date.now() - dbLatencyStart);
  trace.push({
    step: 8,
    layer: 'Katman 5 — Veri Erişimi (SQLite)',
    component: 'shipmentRepository.createShipment',
    protocol: 'SQLite (sql.js)',
    status: 'OK',
    durationMs: dbDuration,
    summary: `Kayıt ID: ${shipmentId} kalıcı olarak data/shipments.sqlite dosyasına yazıldı`
  });

  inspector.totalOrchestrationMs = Date.now() - pipelineStart;

  logger.info('Shipment orchestration completed', {
    correlationId,
    shipmentId,
    totalOrchestrationMs: inspector.totalOrchestrationMs,
    dbDurationMs: Date.now() - dbStart
  });

  return {
    id: shipmentId,
    correlationId,
    createdAt,
    input,
    ...summaryPayload,
    inspector
  };
}

module.exports = {
  orchestrateShipmentQuote
};
