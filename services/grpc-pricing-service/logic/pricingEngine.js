/**
 * Katman 4: İş Mantığı (Business Logic Layer)
 * En * Boy * Yükseklik / 5000 desi hesabı, ağırlık kıyası, mesafe ve gönderi hızına göre
 * USD baz kargo fiyatı, yakıt ek ücreti ve tahmini teslimat süresi hesaplar.
 */

const ROUTE_DISTANCES_KM = {
  DE: { city: 'Berlin', distanceKm: 1737, zone: 'EUROPE_CENTRAL', perKgUsd: 6.2, baseFeeUsd: 18, stdDays: 5, expDays: 2 },
  NL: { city: 'Amsterdam', distanceKm: 2210, zone: 'EUROPE_WEST', perKgUsd: 6.8, baseFeeUsd: 20, stdDays: 5, expDays: 2 },
  GB: { city: 'Londra', distanceKm: 2500, zone: 'EUROPE_UK', perKgUsd: 7.4, baseFeeUsd: 22, stdDays: 6, expDays: 2 },
  US: { city: 'New York', distanceKm: 8070, zone: 'NORTH_AMERICA', perKgUsd: 11.5, baseFeeUsd: 35, stdDays: 9, expDays: 3 },
  JP: { city: 'Tokyo', distanceKm: 8960, zone: 'ASIA_PACIFIC', perKgUsd: 12.8, baseFeeUsd: 38, stdDays: 10, expDays: 4 }
};

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateShippingPrice(request) {
  const countryCode = String(request.destination_country || 'DE').trim().toUpperCase();
  const weightKg = Math.max(0.1, Number(request.weight_kg) || 0.1);
  const lengthCm = Math.max(1, Number(request.length_cm) || 1);
  const widthCm = Math.max(1, Number(request.width_cm) || 1);
  const heightCm = Math.max(1, Number(request.height_cm) || 1);
  const shippingType = String(request.shipping_type || 'standard').trim().toLowerCase();

  const route = ROUTE_DISTANCES_KM[countryCode] || {
    city: request.destination_city || 'Uluslararası',
    distanceKm: 4500,
    zone: 'GLOBAL_STANDARD',
    perKgUsd: 9.5,
    baseFeeUsd: 28,
    stdDays: 8,
    expDays: 3
  };

  // Uluslararası hava kargo desi (hacimsel ağırlık) formülü: (En * Boy * Yükseklik) / 5000
  const volumetricWeightDesi = round2((lengthCm * widthCm * heightCm) / 5000);
  const chargeableWeightKg = round2(Math.max(weightKg, volumetricWeightDesi));

  const isExpress = shippingType === 'express';
  const speedMultiplier = isExpress ? 1.55 : 1.0;

  const basePriceUsd = round2((route.baseFeeUsd + chargeableWeightKg * route.perKgUsd) * speedMultiplier);
  const fuelSurchargeUsd = round2(basePriceUsd * 0.14);
  const totalShippingUsd = round2(basePriceUsd + fuelSurchargeUsd);
  const estimatedDays = isExpress ? route.expDays : route.stdDays;
  const rateTier = `${route.zone}_${isExpress ? 'EXPRESS' : 'STANDARD'}`;

  return {
    volumetric_weight_desi: volumetricWeightDesi,
    chargeable_weight_kg: chargeableWeightKg,
    distance_km: route.distanceKm,
    base_price_usd: basePriceUsd,
    fuel_surcharge_usd: fuelSurchargeUsd,
    total_shipping_usd: totalShippingUsd,
    estimated_days: estimatedDays,
    rate_tier: rateTier
  };
}

module.exports = {
  calculateShippingPrice
};
