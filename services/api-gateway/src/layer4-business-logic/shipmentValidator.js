/**
 * Katman 4: İş Mantığı Katmanı (Business Logic Layer)
 * Gönderi girdi doğrulaması, destinasyon çözümleme ve hava durumuna göre gecikme riski skorlama.
 */

const config = require('../layer6-infrastructure/config');

const ALLOWED_CATEGORIES = ['elektronik', 'tekstil', 'kitap', 'kozmetik'];
const ALLOWED_SHIPPING_TYPES = ['standard', 'express'];

function createValidationError(message, details) {
  const err = new Error(message);
  err.statusCode = 400;
  err.code = 'VALIDATION_ERROR';
  err.details = details;
  return err;
}

function validateAndNormalizeQuoteRequest(body = {}) {
  const errors = [];

  const originCity = String(body.originCity || 'İstanbul').trim();
  const destinationCountry = String(body.destinationCountry || '').trim().toUpperCase();
  const category = String(body.category || '').trim().toLowerCase();
  const shippingType = String(body.shippingType || 'standard').trim().toLowerCase();

  const declaredValueUsd = Number(body.declaredValueUsd);
  const weightKg = Number(body.weightKg);
  const lengthCm = Number(body.lengthCm);
  const widthCm = Number(body.widthCm);
  const heightCm = Number(body.heightCm);

  if (!originCity) errors.push('Çıkış şehri (originCity) boş olamaz.');
  if (!config.destinations[destinationCountry]) {
    errors.push(`Geçersiz varış ülkesi. Desteklenenler: ${Object.keys(config.destinations).join(', ')}`);
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    errors.push(`Geçersiz ürün kategorisi. Desteklenenler: ${ALLOWED_CATEGORIES.join(', ')}`);
  }
  if (!ALLOWED_SHIPPING_TYPES.includes(shippingType)) {
    errors.push(`Geçersiz gönderi tipi. Desteklenenler: ${ALLOWED_SHIPPING_TYPES.join(', ')}`);
  }
  if (!Number.isFinite(declaredValueUsd) || declaredValueUsd <= 0 || declaredValueUsd > 100000) {
    errors.push('Beyan değeri (declaredValueUsd) 0 ile 100.000 USD arasında olmalıdır.');
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 1000) {
    errors.push('Ağırlık (weightKg) 0 ile 1.000 kg arasında olmalıdır.');
  }
  if (!Number.isFinite(lengthCm) || lengthCm <= 0 || lengthCm > 300) {
    errors.push('En (lengthCm) 1 ile 300 cm arasında olmalıdır.');
  }
  if (!Number.isFinite(widthCm) || widthCm <= 0 || widthCm > 300) {
    errors.push('Boy (widthCm) 1 ile 300 cm arasında olmalıdır.');
  }
  if (!Number.isFinite(heightCm) || heightCm <= 0 || heightCm > 300) {
    errors.push('Yükseklik (heightCm) 1 ile 300 cm arasında olmalıdır.');
  }

  if (errors.length > 0) {
    throw createValidationError('Gönderi bilgileri doğrulamadan geçemedi.', errors);
  }

  const destination = config.destinations[destinationCountry];

  return {
    originCity,
    destinationCountry: destination.code,
    destinationCity: destination.city,
    destinationName: destination.country,
    destinationCoords: { lat: destination.lat, lon: destination.lon },
    category,
    declaredValueUsd,
    weightKg,
    lengthCm,
    widthCm,
    heightCm,
    shippingType
  };
}

/**
 * Open-Meteo hava durumu verilerine göre kargo operasyon gecikme risk skoru üretir.
 */
function evaluateWeatherDelayRisk(weather) {
  const temp = Number(weather.temperatureC ?? 15);
  const wind = Number(weather.windSpeedKmh ?? 10);
  const code = Number(weather.weatherCode ?? 0);

  let riskScore = 10;
  const reasons = [];

  // WMO Weather Code analizi
  if (code >= 95) {
    riskScore += 55;
    reasons.push('Şiddetli fırtına / gök gürültülü sağanak');
  } else if (code >= 71 && code <= 86) {
    riskScore += 45;
    reasons.push('Kar yağışı / buzlanma riski');
  } else if (code >= 51 && code <= 67) {
    riskScore += 25;
    reasons.push('Yağışlı hava koşulları');
  } else if (code >= 45 && code <= 48) {
    riskScore += 30;
    reasons.push('Yoğun sis nedeniyle havaalanı görüş kısıtı');
  }

  if (wind >= 45) {
    riskScore += 30;
    reasons.push(`Yüksek rüzgar hızı (${wind} km/s)`);
  } else if (wind >= 25) {
    riskScore += 15;
    reasons.push(`Orta şiddette rüzgar (${wind} km/s)`);
  }

  if (temp <= -5 || temp >= 40) {
    riskScore += 20;
    reasons.push(`Ekstrem sıcaklık (${temp}°C)`);
  }

  riskScore = Math.min(100, riskScore);

  let riskLevel = 'DÜŞÜK';
  let extraDays = 0;
  if (riskScore >= 65) {
    riskLevel = 'YÜKSEK';
    extraDays = 2;
  } else if (riskScore >= 35) {
    riskLevel = 'ORTA';
    extraDays = 1;
  }

  return {
    riskLevel,
    riskScore,
    extraDays,
    reason: reasons.length > 0 ? reasons.join(', ') : 'Hava koşulları uçuş ve dağıtım için elverişli.'
  };
}

module.exports = {
  validateAndNormalizeQuoteRequest,
  evaluateWeatherDelayRisk
};
