/**
 * Katman 3: Servis Katmanı (Service Layer)
 * Vektor Freight gRPC Çoklu Tarife Fiyatlandırma Sunucusu (Port 50051)
 */

const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { calculateShippingQuotes } = require('./logic/pricingEngine');

const PORT = Number(process.env.GRPC_PORT || 50051);
const PROTO_PATH = path.resolve(__dirname, '../../contracts/pricing.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const pricingProto = grpc.loadPackageDefinition(packageDefinition).vektor.pricing;

function handleCalculateShippingQuotes(call, callback) {
  const startedAt = Date.now();
  try {
    const result = calculateShippingQuotes(call.request);
    const elapsedMs = Date.now() - startedAt;
    console.log(
      `[gRPC Pricing] CalculateShippingQuotes ${result.origin_hub}->${result.destination_hub} ` +
      `chargeable=${result.chargeable_weight_kg}kg options=${result.options.length} [${elapsedMs}ms]`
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
    service: 'vektor-grpc-pricing-service',
    timestamp: new Date().toISOString()
  });
}

function startServer() {
  const server = new grpc.Server();
  server.addService(pricingProto.PricingService.service, {
    CalculateShippingQuotes: handleCalculateShippingQuotes,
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
