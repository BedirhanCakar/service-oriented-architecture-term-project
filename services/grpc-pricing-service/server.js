/**
 * Katman 3: Servis Katmanı (Service Layer)
 * Protobuf kontratına dayalı gRPC Desi & Rota Fiyatlandırma Sunucusu (Port 50051)
 */

const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { calculateShippingPrice } = require('./logic/pricingEngine');

const PORT = Number(process.env.GRPC_PORT || 50051);
const PROTO_PATH = path.resolve(__dirname, '../../contracts/pricing.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const pricingProto = grpc.loadPackageDefinition(packageDefinition).logisoa.pricing;

function handleCalculateShippingPrice(call, callback) {
  const startedAt = Date.now();
  try {
    const result = calculateShippingPrice(call.request);
    const elapsedMs = Date.now() - startedAt;
    console.log(
      `[gRPC Pricing] CalculateShippingPrice ${call.request.origin_city} -> ${call.request.destination_country} ` +
      `desi=${result.volumetric_weight_desi} chargeable=${result.chargeable_weight_kg}kg -> $${result.total_shipping_usd} [${elapsedMs}ms]`
    );
    callback(null, result);
  } catch (err) {
    console.error('[gRPC Pricing] Hesaplama hatası:', err);
    callback({
      code: grpc.status.INTERNAL,
      message: err.message || 'Fiyat hesaplama sırasında iç hata oluştu.'
    });
  }
}

function handleHealthCheck(_call, callback) {
  callback(null, {
    status: 'UP',
    service: 'grpc-pricing-service',
    timestamp: new Date().toISOString()
  });
}

function startServer() {
  const server = new grpc.Server();
  server.addService(pricingProto.PricingService.service, {
    CalculateShippingPrice: handleCalculateShippingPrice,
    HealthCheck: handleHealthCheck
  });

  server.bindAsync(
    `0.0.0.0:${PORT}`,
    grpc.ServerCredentials.createInsecure(),
    (err, boundPort) => {
      if (err) {
        console.error('[gRPC Pricing] Sunucu başlatılamadı:', err);
        process.exit(1);
      }
      console.log(`[gRPC Pricing Service] 0.0.0.0:${boundPort} üzerinde çalışıyor.`);
      console.log(`[gRPC Pricing Service] Proto sözleşmesi: ${PROTO_PATH}`);
    }
  );
}

startServer();
