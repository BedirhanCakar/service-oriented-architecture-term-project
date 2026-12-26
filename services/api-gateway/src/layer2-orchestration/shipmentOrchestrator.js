/**
 * Katman 2: İş Süreci Orkestrasyon Katmanı (Business Process Orchestration Layer)
 * Vektor Freight teklif hesaplama, gönderi onaylama, bağımsız gümrük tarife sorgusu
 * ve dashboard özet orkestrasyonu.
 */

const fs = require('fs');
const config = require('../layer6-infrastructure/config');
const logger = require('../layer6-infrastructure/logger');
const telemetryStore = require('../layer6-infrastructure/telemetryStore');
const {
  validateQuoteInput,
  validateCustomsLookupInput,
  evaluateWeatherDelayRisk
} = require('../layer4-business-logic/shipmentValidator');
const grpcClient = require('../layer3-service/clients/grpcClient');
const soapClient = require('../layer3-service/clients/soapClient');
const externalApiClient = require('../layer3-service/clients/externalApiClient');
const shipmentRepository = require('../layer5-data-access/shipmentRepository');

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function generateTrackingCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `VK-2026-${num}`;
}

function readProtoSafe() {
  try {
    return fs.readFileSync(config.protoPath, 'utf8');
  } catch {
    return '// pricing.proto okunamadı';
  }
}

/**
 * POST /api/quotes/calculate
 * Kaydetmeden 3 gRPC tarifesi + SOAP gümrük + Frankfurter kur + Open-Meteo hava durumu döner.
 */
async function calculateQuote(rawBody, correlationId) {
  const pipelineStart = Date.now();
  const steps = [];

  steps.push({
    step: 1,
    layer: 'Katman 6 — Altyapı & Yönetişim',
    component: 'correlationMiddleware',
    protocol: 'HTTP Header',
    status: 'OK',
    durationMs: 1,
    summary: `X-Correlation-Id atandı (${correlationId})`
  });

  const valStart = Date.now();
  const input = validateQuoteInput(rawBody);
  steps.push({
    step: 2,
    layer: 'Katman 4 — İş Mantığı',
    component: 'shipmentValidator.validateQuoteInput',
    protocol: 'Internal',
    status: 'OK',
    durationMs: Math.max(1, Date.now() - valStart),
    summary: `${input.originHub} -> ${input.destinationHub} | GTİP ${input.hsCode} | ${input.incoterm} | $${input.declaredValueUsd}`
  });

  // gRPC 3 tarife + SOAP Gümrük + Harici API'ler
  const grpcResult = await grpcClient.calculateShippingQuotes(input);
  steps.push({
    step: 3,
    layer: 'Katman 3 — gRPC Fiyatlandırma Motoru',
    component: 'PricingService.CalculateShippingQuotes',
    protocol: 'gRPC / Protobuf',
    status: 'OK',
    durationMs: grpcResult.latencyMs,
    summary: `3 tarife üretildi (VK-ECO, VK-AIR, VK-EXP) | Ücretlendirilebilir: ${grpcResult.data.chargeableWeightKg} kg`
  });

  const soapResult = await soapClient.calculateCustoms({
    countryCode: input.destinationCountryCode,
    hsCode: input.hsCode,
    incoterm: input.incoterm,
    declaredValueUsd: input.declaredValueUsd,
    weightKg: input.weightKg
  });
  steps.push({
    step: 4,
    layer: 'Katman 3 — SOAP Gümrük & Tarife Servisi',
    component: 'CustomsService.CalculateCustoms',
    protocol: 'SOAP 1.1 / WSDL XML',
    status: 'OK',
    durationMs: soapResult.latencyMs,
    summary: `Vergi: %${soapResult.data.dutyRatePercent} | KDV: %${soapResult.data.vatRatePercent} | Toplam: $${soapResult.data.totalTaxUsd} (${soapResult.data.clearanceStatus})`
  });

  const destHub = config.destinationHubs[input.destinationHub];
  const [exchangeResult, weatherResult] = await Promise.all([
    externalApiClient.getExchangeRates(),
    externalApiClient.getDestinationWeather(destHub)
  ]);

  steps.push({
    step: 5,
    layer: 'Katman 3 — Harici API (Frankfurter)',
    component: 'Frankfurter Exchange API',
    protocol: `REST / JSON (${exchangeResult.source})`,
    status: exchangeResult.source === 'live' ? 'OK' : 'FALLBACK',
    durationMs: exchangeResult.latencyMs,
    summary: `USD/TRY: ${exchangeResult.rates.USD_TRY} | EUR/TRY: ${exchangeResult.rates.EUR_TRY}`
  });

  steps.push({
    step: 6,
    layer: 'Katman 3 — Harici API (Open-Meteo)',
    component: 'Open-Meteo Weather API',
    protocol: `REST / JSON (${weatherResult.source})`,
    status: weatherResult.source === 'live' ? 'OK' : 'FALLBACK',
    durationMs: weatherResult.latencyMs,
    summary: `${weatherResult.city} (${weatherResult.hubCode}): ${weatherResult.temperatureC}°C, ${weatherResult.condition}`
  });

  const riskStart = Date.now();
  const delayRisk = evaluateWeatherDelayRisk(weatherResult);

  // Her bir tarife seçeneği için toplam maliyet (Navlun + Gümrük Vergileri) USD ve TRY
  const tiers = grpcResult.data.options.map((opt) => {
    const customsIncluded = input.incoterm === 'DDP';
    const grandTotalUsd = round2(opt.totalFreightUsd + soapResult.data.totalTaxUsd);
    const grandTotalTry = round2(grandTotalUsd * exchangeResult.rates.USD_TRY);
    return {
      ...opt,
      customsTaxUsd: soapResult.data.totalTaxUsd,
      customsIncludedInInvoice: customsIncluded,
      grandTotalUsd,
      grandTotalTry
    };
  });

  steps.push({
    step: 7,
    layer: 'Katman 4 — İş Mantığı',
    component: 'delayRisk & tierConsolidator',
    protocol: 'Internal',
    status: 'OK',
    durationMs: Math.max(1, Date.now() - riskStart),
    summary: `Hava Riski: ${delayRisk.riskLevel} (${delayRisk.riskScore}/100) | 3 tarife USD/TRY konsolide edildi`
  });

  const totalDurationMs = Date.now() - pipelineStart;

  const trace = {
    correlationId,
    operation: 'QUOTE_CALCULATE',
    route: `${input.originHub} -> ${input.destinationHub}`,
    summary: `${input.shipperName} · GTİP ${input.hsCode} · ${input.incoterm}`,
    totalDurationMs,
    steps,
    soap: {
      wsdlUrl: soapResult.wsdlUrl,
      requestPayload: soapResult.requestPayload,
      rawRequestXml: soapResult.lastRequest,
      rawResponseXml: soapResult.lastResponse,
      latencyMs: soapResult.latencyMs
    },
    grpc: {
      endpoint: grpcResult.endpoint,
      protoContract: readProtoSafe(),
      requestPayload: grpcResult.requestPayload,
      rawResponse: grpcResult.rawResponse,
      latencyMs: grpcResult.latencyMs
    },
    externalApis: {
      frankfurter: {
        source: exchangeResult.source,
        endpoint: exchangeResult.endpoint,
        latencyMs: exchangeResult.latencyMs,
        raw: exchangeResult.raw
      },
      openMeteo: {
        source: weatherResult.source,
        endpoint: weatherResult.endpoint,
        latencyMs: weatherResult.latencyMs,
        raw: weatherResult.raw
      }
    }
  };

  telemetryStore.recordTrace(trace);

  logger.info('Quote orchestration completed', {
    correlationId,
    route: trace.route,
    totalDurationMs
  });

  return {
    correlationId,
    calculatedAt: new Date().toISOString(),
    input,
    pricingSummary: {
      distanceKm: grpcResult.data.distanceKm,
      actualWeightKg: grpcResult.data.actualWeightKg,
      volumetricWeightDesi: grpcResult.data.volumetricWeightDesi,
      chargeableWeightKg: grpcResult.data.chargeableWeightKg
    },
    tiers,
    customs: soapResult.data,
    exchange: {
      source: exchangeResult.source,
      date: exchangeResult.date,
      rates: exchangeResult.rates
    },
    weather: {
      source: weatherResult.source,
      hubCode: weatherResult.hubCode,
      city: weatherResult.city,
      country: weatherResult.country,
      temperatureC: weatherResult.temperatureC,
      windSpeedKmh: weatherResult.windSpeedKmh,
      weatherCode: weatherResult.weatherCode,
      condition: weatherResult.condition,
      delayRisk
    },
    trace
  };
}

/**
 * POST /api/shipments
 * Seçilen tarifeyi resmi takip kodu (VK-2026-XXXX) ile SQLite veritabanına kaydeder.
 */
async function confirmShipment(body, correlationId) {
  const quote = body.quote;
  const selectedTierCode = body.selectedTierCode || 'standard_air';

  if (!quote || !quote.input || !Array.isArray(quote.tiers)) {
    const err = new Error('Geçerli bir teklif verisi (quote) gönderilmelidir.');
    err.statusCode = 400;
    err.code = 'INVALID_SHIPMENT_PAYLOAD';
    throw err;
  }

  const selectedTier =
    quote.tiers.find((t) => t.tierCode === selectedTierCode) || quote.tiers[1] || quote.tiers[0];

  const trackingCode = generateTrackingCode();
  const createdAt = new Date().toISOString();

  const timeline = [
    { step: 'Konşimento Oluşturuldu', time: createdAt, completed: true },
    { step: 'Çıkış Hub Kabulü', time: null, completed: false },
    { step: 'İhracat Gümrükleme', time: null, completed: false },
    { step: 'Uluslararası Taşıma', time: null, completed: false },
    { step: 'Varış Teslimatı', time: null, completed: false }
  ];

  const saved = await shipmentRepository.createShipment({
    trackingCode,
    correlationId: quote.correlationId || correlationId,
    shipperName: quote.input.shipperName,
    consigneeName: quote.input.consigneeName,
    originHub: quote.input.originHub,
    destinationHub: quote.input.destinationHub,
    hsCode: quote.input.hsCode,
    incoterm: quote.input.incoterm,
    serviceTier: selectedTier.tierCode,
    serviceName: selectedTier.serviceName,
    carrierCode: selectedTier.carrierCode,
    pieceCount: quote.input.pieceCount,
    weightKg: quote.input.weightKg,
    chargeableWeightKg: quote.pricingSummary.chargeableWeightKg,
    declaredValueUsd: quote.input.declaredValueUsd,
    freightCostUsd: selectedTier.baseFreightUsd,
    fuelSurchargeUsd: selectedTier.fuelSurchargeUsd,
    insuranceUsd: selectedTier.insuranceUsd,
    customsTaxUsd: quote.customs.totalTaxUsd,
    totalUsd: selectedTier.grandTotalUsd,
    totalTry: selectedTier.grandTotalTry,
    usdTryRate: quote.exchange.rates.USD_TRY,
    transitWindow: selectedTier.transitWindow,
    status: 'Hazırlanıyor',
    clearanceStatus: quote.customs.clearanceStatus,
    delayRiskLevel: quote.weather.delayRisk.riskLevel,
    createdAt,
    details: {
      customs: quote.customs,
      weather: quote.weather,
      exchange: quote.exchange,
      pricingSummary: quote.pricingSummary,
      selectedTier,
      timeline
    }
  });

  logger.info('Shipment confirmed and persisted to SQLite', {
    correlationId,
    trackingCode: saved.trackingCode
  });

  return saved;
}

/**
 * POST /api/customs/lookup
 * Doğrudan SOAP Gümrük servisini sorgular ve telemetriye kaydeder.
 */
async function lookupCustomsDirect(rawBody, correlationId) {
  const startedAt = Date.now();
  const input = validateCustomsLookupInput(rawBody);
  const soapResult = await soapClient.calculateCustoms(input);
  const totalDurationMs = Date.now() - startedAt;

  const trace = {
    correlationId,
    operation: 'CUSTOMS_LOOKUP',
    route: `TR -> ${input.countryCode}`,
    summary: `Doğrudan SOAP Tarife Sorgusu · GTİP ${input.hsCode} · ${input.incoterm}`,
    totalDurationMs,
    steps: [
      {
        step: 1,
        layer: 'Katman 6 — Altyapı & Yönetişim',
        component: 'correlationMiddleware',
        protocol: 'HTTP Header',
        status: 'OK',
        durationMs: 1,
        summary: `X-Correlation-Id: ${correlationId}`
      },
      {
        step: 2,
        layer: 'Katman 3 — SOAP Gümrük & Tarife Servisi',
        component: 'CustomsService.CalculateCustoms',
        protocol: 'SOAP 1.1 / WSDL XML',
        status: 'OK',
        durationMs: soapResult.latencyMs,
        summary: `GTİP ${input.hsCode} (${input.countryCode}) -> Toplam Vergi $${soapResult.data.totalTaxUsd}`
      }
    ],
    soap: {
      wsdlUrl: soapResult.wsdlUrl,
      requestPayload: soapResult.requestPayload,
      rawRequestXml: soapResult.lastRequest,
      rawResponseXml: soapResult.lastResponse,
      latencyMs: soapResult.latencyMs
    },
    grpc: null,
    externalApis: null
  };

  telemetryStore.recordTrace(trace);

  return {
    correlationId,
    customs: soapResult.data,
    wsdlUrl: soapResult.wsdlUrl,
    latencyMs: soapResult.latencyMs,
    trace
  };
}

/**
 * GET /api/dashboard/summary
 * KPI istatistikleri, hub canlı hava durumları, aktif koridorlar ve son 5 gönderi.
 */
async function getDashboardSummary() {
  const hubsList = Object.values(config.destinationHubs);
  const [shipments, exchange, ...hubWeathers] = await Promise.all([
    shipmentRepository.findAll(),
    externalApiClient.getExchangeRates(),
    ...hubsList.map((hub) => externalApiClient.getDestinationWeather(hub))
  ]);

  const hubWeatherMap = {};
  const hubWeatherFeed = hubWeathers.map((w) => {
    const risk = evaluateWeatherDelayRisk(w);
    const enriched = { ...w, delayRisk: risk };
    hubWeatherMap[w.hubCode] = enriched;
    return enriched;
  });

  const activeShipments = shipments.filter((s) => s.status !== 'Teslim Edildi');
  const totalFreightUsd = round2(shipments.reduce((acc, s) => acc + Number(s.totalUsd || 0), 0));
  const totalFreightTry = round2(totalFreightUsd * exchange.rates.USD_TRY);
  const avgCustomsTaxUsd =
    shipments.length > 0
      ? round2(shipments.reduce((acc, s) => acc + Number(s.customsTaxUsd || 0), 0) / shipments.length)
      : 0;

  const riskHubs = hubWeatherFeed.filter((h) => h.delayRisk.riskLevel !== 'DÜŞÜK');
  const riskRoutesCount = activeShipments.filter((s) => {
    const hw = hubWeatherMap[s.destinationHub];
    return s.delayRiskLevel !== 'DÜŞÜK' || (hw && hw.delayRisk.riskLevel !== 'DÜŞÜK');
  }).length;

  const mapCorridors = shipments.map((s) => ({
    trackingCode: s.trackingCode,
    shipperName: s.shipperName,
    consigneeName: s.consigneeName,
    originHub: s.originHub,
    originCity: s.originCity,
    originCoords: s.originCoords,
    destinationHub: s.destinationHub,
    destinationCity: s.destinationCity,
    destinationCountry: s.destinationCountry,
    destinationCoords: s.destinationCoords,
    status: s.status,
    totalUsd: s.totalUsd,
    carrierCode: s.carrierCode,
    weather: hubWeatherMap[s.destinationHub] || null
  }));

  return {
    kpis: {
      activeShipmentsCount: activeShipments.length,
      totalShipmentsCount: shipments.length,
      totalFreightUsd,
      totalFreightTry,
      avgCustomsTaxUsd,
      weatherRiskRoutesCount: Math.max(riskRoutesCount, riskHubs.length)
    },
    exchange: {
      source: exchange.source,
      date: exchange.date,
      rates: exchange.rates
    },
    hubWeatherFeed,
    mapCorridors,
    recentShipments: shipments.slice(0, 5)
  };
}

module.exports = {
  calculateQuote,
  confirmShipment,
  lookupCustomsDirect,
  getDashboardSummary
};
