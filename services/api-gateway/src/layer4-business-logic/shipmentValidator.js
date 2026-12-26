/**
 * Katman 4: İş Mantığı Katmanı (Business Logic Layer)
 * Vektor Freight teklif/gönderi doğrulama, gümrük tarife doğrulama ve hava risk skoru.
 */

const config = require('../layer6-infrastructure/config');

function createValidationError(message, details) {
  const err = new Error(message);
  err.statusCode = 400;
  err.code = 'VALIDATION_ERROR';
  err.details = details;
  return err;
}

function validateQuoteInput(body = {}) {
  const errors = [];

  const shipperName = String(body.shipperName || 'Ege Export A.Ş.').trim();
  const consigneeName = String(body.consigneeName || 'Global Trade Partner GmbH').trim();
  const originHub = String(body.originHub || 'IST').trim().toUpperCase();
  const destinationHub = String(body.destinationHub || '').trim().toUpperCase();
  const hsCode = String(body.hsCode || '8471.30').trim();
  const incoterm = String(body.incoterm || 'DDP').trim().toUpperCase();

  const pieceCount = parseInt(body.pieceCount ?? 1, 10);
  const declaredValueUsd = Number(body.declaredValueUsd);
  const weightKg = Number(body.weightKg);
  const lengthCm = Number(body.lengthCm);
  const widthCm = Number(body.widthCm);
  const heightCm = Number(body.heightCm);

  if (!config.originHubs[originHub]) {
    errors.push(`Geçersiz çıkış hub'ı. Desteklenenler: ${Object.keys(config.originHubs).join(', ')}`);
  }
  if (!config.destinationHubs[destinationHub]) {
    errors.push(`Geçersiz varış hub'ı. Desteklenenler: ${Object.keys(config.destinationHubs).join(', ')}`);
  }
  if (!config.incoterms.includes(incoterm)) {
    errors.push(`Geçersiz Incoterm. Desteklenenler: ${config.incoterms.join(', ')}`);
  }
  if (!Number.isInteger(pieceCount) || pieceCount < 1 || pieceCount > 500) {
    errors.push('Koli adedi 1 ile 500 arasında tam sayı olmalıdır.');
  }
  if (!Number.isFinite(declaredValueUsd) || declaredValueUsd <= 0 || declaredValueUsd > 500000) {
    errors.push('Beyan değeri 1 ile 500.000 USD arasında olmalıdır.');
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 10000) {
    errors.push('Toplam ağırlık 0.5 ile 10.000 kg arasında olmalıdır.');
  }
  if (!Number.isFinite(lengthCm) || lengthCm <= 0 || lengthCm > 400) {
    errors.push('En 1 ile 400 cm arasında olmalıdır.');
  }
  if (!Number.isFinite(widthCm) || widthCm <= 0 || widthCm > 400) {
    errors.push('Boy 1 ile 400 cm arasında olmalıdır.');
  }
  if (!Number.isFinite(heightCm) || heightCm <= 0 || heightCm > 400) {
    errors.push('Yükseklik 1 ile 400 cm arasında olmalıdır.');
  }

  if (errors.length > 0) {
    throw createValidationError('Teklif bilgileri doğrulamadan geçemedi.', errors);
  }

  const origin = config.originHubs[originHub];
  const destination = config.destinationHubs[destinationHub];

  return {
    shipperName,
    consigneeName,
    originHub: origin.code,
    originCity: origin.city,
    destinationHub: destination.code,
    destinationCity: destination.city,
    destinationCountry: destination.country,
    destinationCountryCode: destination.countryCode,
    destinationCoords: { lat: destination.lat, lon: destination.lon },
    hsCode,
    incoterm,
    pieceCount,
    declaredValueUsd,
    weightKg,
    lengthCm,
    widthCm,
    heightCm
  };
}

function validateCustomsLookupInput(body = {}) {
  const errors = [];
  const countryCode = String(body.countryCode || 'DE').trim().toUpperCase();
  const hsCode = String(body.hsCode || '8471.30').trim();
  const incoterm = String(body.incoterm || 'DDP').trim().toUpperCase();
  const declaredValueUsd = Number(body.declaredValueUsd);
  const weightKg = Number(body.weightKg || 10);

  if (!['DE', 'NL', 'GB', 'US', 'JP'].includes(countryCode)) {
    errors.push('Desteklenen ülkeler: DE, NL, GB, US, JP');
  }
  if (!config.incoterms.includes(incoterm)) {
    errors.push(`Desteklenen Incoterms: ${config.incoterms.join(', ')}`);
  }
  if (!Number.isFinite(declaredValueUsd) || declaredValueUsd <= 0) {
    errors.push('Fatura tutarı (USD) 0 dan büyük olmalıdır.');
  }

  if (errors.length > 0) {
    throw createValidationError('Gümrük sorgu parametreleri geçersiz.', errors);
  }

  return { countryCode, hsCode, incoterm, declaredValueUsd, weightKg };
}

function evaluateWeatherDelayRisk(weather) {
  const temp = Number(weather.temperatureC ?? 14);
  const wind = Number(weather.windSpeedKmh ?? 12);
  const code = Number(weather.weatherCode ?? 0);

  let riskScore = 10;
  const reasons = [];

  if (code >= 95) {
    riskScore += 55;
    reasons.push('Şiddetli fırtına / yıldırım riski');
  } else if (code >= 71 && code <= 86) {
    riskScore += 45;
    reasons.push('Kar yağışı ve pist buzlanma riski');
  } else if (code >= 51 && code <= 67) {
    riskScore += 25;
    reasons.push('Yağışlı hava koşulları');
  } else if (code >= 45 && code <= 48) {
    riskScore += 30;
    reasons.push('Düşük görüş mesafesi / yoğun sis');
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
    reason: reasons.length > 0 ? reasons.join(', ') : 'Hava ve pist koşulları normal operasyon için elverişli.'
  };
}

module.exports = {
  validateQuoteInput,
  validateCustomsLookupInput,
  evaluateWeatherDelayRisk
};
