/**
 * Katman 4: İş Mantığı (Business Logic Layer)
 * Vektor Freight Çoklu Tarife Fiyatlandırma Motoru:
 * Desi (En*Boy*Yükseklik/5000 * koli adedi), ağırlık kıyası, hub mesafesi ve
 * 3 ayrı servis seçeneği (Economy, Standard Air, Express Priority) hesaplar.
 */

const HUB_COORDS = {
  IST: { lat: 41.2753, lon: 28.7519 }, // İstanbul Havalimanı
  ADB: { lat: 38.2924, lon: 27.157 },  // İzmir Adnan Menderes
  MER: { lat: 36.8, lon: 34.6333 },    // Mersin Liman / Hub
  BER: { lat: 52.3667, lon: 13.5033 }, // Berlin Brandenburg
  RTM: { lat: 51.9244, lon: 4.4777 },  // Rotterdam Liman / Hub
  LHR: { lat: 51.47, lon: -0.4543 },   // Londra Heathrow
  JFK: { lat: 40.6413, lon: -73.7781 },// New York JFK
  NRT: { lat: 35.772, lon: 140.3929 }, // Tokyo Narita
  AMS: { lat: 52.3105, lon: 4.7683 }   // Amsterdam Schiphol
};

const DESTINATION_PROFILES = {
  BER: { baseFee: 42, perKg: 5.8, ecoDays: [6, 8], stdDays: [3, 5], expDays: [1, 2] },
  RTM: { baseFee: 45, perKg: 6.1, ecoDays: [7, 9], stdDays: [4, 5], expDays: [2, 3] },
  AMS: { baseFee: 45, perKg: 6.2, ecoDays: [6, 8], stdDays: [3, 5], expDays: [1, 2] },
  LHR: { baseFee: 48, perKg: 6.7, ecoDays: [7, 9], stdDays: [4, 6], expDays: [2, 3] },
  JFK: { baseFee: 78, perKg: 10.4, ecoDays: [10, 14], stdDays: [5, 7], expDays: [2, 3] },
  NRT: { baseFee: 84, perKg: 11.2, ecoDays: [11, 15], stdDays: [6, 8], expDays: [3, 4] }
};

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

function calculateShippingQuotes(request) {
  const originHub = String(request.origin_hub || 'IST').trim().toUpperCase();
  const destHub = String(request.destination_hub || 'BER').trim().toUpperCase();
  const pieceCount = Math.max(1, parseInt(request.piece_count, 10) || 1);
  const weightKg = Math.max(0.5, Number(request.weight_kg) || 1);
  const lengthCm = Math.max(1, Number(request.length_cm) || 10);
  const widthCm = Math.max(1, Number(request.width_cm) || 10);
  const heightCm = Math.max(1, Number(request.height_cm) || 10);
  const declaredValueUsd = Math.max(0, Number(request.declared_value_usd) || 0);

  const originCoord = HUB_COORDS[originHub] || HUB_COORDS.IST;
  const destCoord = HUB_COORDS[destHub] || HUB_COORDS.BER;
  const distanceKm = haversineKm(originCoord, destCoord);

  const profile = DESTINATION_PROFILES[destHub] || {
    baseFee: 60,
    perKg: 8.5,
    ecoDays: [8, 12],
    stdDays: [4, 6],
    expDays: [2, 3]
  };

  // Koli başına hacimsel ağırlık (En*Boy*Yükseklik / 5000) * koli adedi
  const volumetricWeightDesi = round2(((lengthCm * widthCm * heightCm) / 5000) * pieceCount);
  const actualWeightKg = round2(weightKg);
  const chargeableWeightKg = round2(Math.max(actualWeightKg, volumetricWeightDesi));

  // Sigorta: beyan değerinin %0.65'i (minimum $12)
  const baseInsurance = round2(Math.max(12, declaredValueUsd * 0.0065));

  const tiers = [
    {
      tier_code: 'economy',
      service_name: 'Economy',
      carrier_code: 'VK-ECO',
      multiplier: 0.78,
      fuelRate: 0.11,
      insuranceMultiplier: 0.9,
      days: profile.ecoDays,
      recommended: false
    },
    {
      tier_code: 'standard_air',
      service_name: 'Standard Air',
      carrier_code: 'VK-AIR',
      multiplier: 1.0,
      fuelRate: 0.14,
      insuranceMultiplier: 1.0,
      days: profile.stdDays,
      recommended: true
    },
    {
      tier_code: 'express_priority',
      service_name: 'Express Priority',
      carrier_code: 'VK-EXP',
      multiplier: 1.48,
      fuelRate: 0.16,
      insuranceMultiplier: 1.15,
      days: profile.expDays,
      recommended: false
    }
  ];

  const options = tiers.map((tier) => {
    const baseFreight = round2((profile.baseFee + chargeableWeightKg * profile.perKg) * tier.multiplier);
    const fuelSurcharge = round2(baseFreight * tier.fuelRate);
    const insurance = round2(baseInsurance * tier.insuranceMultiplier);
    const totalFreight = round2(baseFreight + fuelSurcharge + insurance);

    return {
      tier_code: tier.tier_code,
      service_name: tier.service_name,
      carrier_code: tier.carrier_code,
      base_freight_usd: baseFreight,
      fuel_surcharge_usd: fuelSurcharge,
      insurance_usd: insurance,
      total_freight_usd: totalFreight,
      transit_window: `${tier.days[0]}-${tier.days[1]} iş günü`,
      min_days: tier.days[0],
      max_days: tier.days[1],
      recommended: tier.recommended
    };
  });

  return {
    origin_hub: originHub,
    destination_hub: destHub,
    distance_km: distanceKm,
    actual_weight_kg: actualWeightKg,
    volumetric_weight_desi: volumetricWeightDesi,
    chargeable_weight_kg: chargeableWeightKg,
    options
  };
}

module.exports = {
  calculateShippingQuotes
};
