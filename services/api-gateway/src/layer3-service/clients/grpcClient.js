/**
 * Katman 3: Servis İstemcisi — gRPC Fiyatlandırma İstemcisi
 * Protobuf sözleşmesini yükler ve Promise tabanlı gRPC çağrıları yapar.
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

const pricingProto = grpc.loadPackageDefinition(packageDefinition).logisoa.pricing;

const client = new pricingProto.PricingService(
  config.grpcAddress,
  grpc.credentials.createInsecure()
);

function calculateShippingPrice(payload) {
  const startedAt = Date.now();
  const grpcPayload = {
    origin_city: payload.originCity,
    destination_country: payload.destinationCountry,
    destination_city: payload.destinationCity,
    weight_kg: Number(payload.weightKg),
    length_cm: Number(payload.lengthCm),
    width_cm: Number(payload.widthCm),
    height_cm: Number(payload.heightCm),
    shipping_type: payload.shippingType
  };

  return new Promise((resolve, reject) => {
    const deadline = new Date(Date.now() + 4000);
    client.CalculateShippingPrice(grpcPayload, { deadline }, (err, response) => {
      if (err) {
        const wrapped = new Error(`gRPC Pricing Servisi hatası: ${err.details || err.message}`);
        wrapped.statusCode = 502;
        wrapped.code = 'GRPC_SERVICE_ERROR';
        return reject(wrapped);
      }

      resolve({
        data: {
          volumetricWeightDesi: Number(response.volumetric_weight_desi),
          chargeableWeightKg: Number(response.chargeable_weight_kg),
          distanceKm: Number(response.distance_km),
          basePriceUsd: Number(response.base_price_usd),
          fuelSurchargeUsd: Number(response.fuel_surcharge_usd),
          totalShippingUsd: Number(response.total_shipping_usd),
          estimatedDays: Number(response.estimated_days),
          rateTier: response.rate_tier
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
  calculateShippingPrice,
  healthCheck
};
