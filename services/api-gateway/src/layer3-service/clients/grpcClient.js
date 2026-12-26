/**
 * Katman 3: Servis İstemcisi — gRPC Çoklu Tarife Fiyatlandırma İstemcisi
 */

const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const config = require('../../layer6-infrastructure/config');

const packageDefinition = protoLoader.loadSync(config.protoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const pricingProto = grpc.loadPackageDefinition(packageDefinition).vektor.pricing;

const client = new pricingProto.PricingService(
  config.grpcAddress,
  grpc.credentials.createInsecure()
);

function calculateShippingQuotes(payload) {
  const startedAt = Date.now();
  const grpcPayload = {
    origin_hub: payload.originHub,
    destination_hub: payload.destinationHub,
    destination_country: payload.destinationCountryCode,
    piece_count: Number(payload.pieceCount || 1),
    weight_kg: Number(payload.weightKg),
    length_cm: Number(payload.lengthCm),
    width_cm: Number(payload.widthCm),
    height_cm: Number(payload.heightCm),
    declared_value_usd: Number(payload.declaredValueUsd)
  };

  return new Promise((resolve, reject) => {
    const deadline = new Date(Date.now() + 4000);
    client.CalculateShippingQuotes(grpcPayload, { deadline }, (err, response) => {
      if (err) {
        const wrapped = new Error(`gRPC Pricing Servisi hatası: ${err.details || err.message}`);
        wrapped.statusCode = 502;
        wrapped.code = 'GRPC_SERVICE_ERROR';
        return reject(wrapped);
      }

      const options = (response.options || []).map((opt) => ({
        tierCode: opt.tier_code,
        serviceName: opt.service_name,
        carrierCode: opt.carrier_code,
        baseFreightUsd: Number(opt.base_freight_usd),
        fuelSurchargeUsd: Number(opt.fuel_surcharge_usd),
        insuranceUsd: Number(opt.insurance_usd),
        totalFreightUsd: Number(opt.total_freight_usd),
        transitWindow: opt.transit_window,
        minDays: Number(opt.min_days),
        maxDays: Number(opt.max_days),
        recommended: Boolean(opt.recommended)
      }));

      resolve({
        data: {
          originHub: response.origin_hub,
          destinationHub: response.destination_hub,
          distanceKm: Number(response.distance_km),
          actualWeightKg: Number(response.actual_weight_kg),
          volumetricWeightDesi: Number(response.volumetric_weight_desi),
          chargeableWeightKg: Number(response.chargeable_weight_kg),
          options
        },
        rawResponse: response,
        requestPayload: grpcPayload,
        latencyMs: Date.now() - startedAt,
        endpoint: config.grpcAddress
      });
    });
  });
}

function healthCheck() {
  return new Promise((resolve, reject) => {
    const deadline = new Date(Date.now() + 2500);
    client.HealthCheck({}, { deadline }, (err, response) => {
      if (err) return reject(err);
      resolve(response);
    });
  });
}

module.exports = {
  calculateShippingQuotes,
  healthCheck
};
