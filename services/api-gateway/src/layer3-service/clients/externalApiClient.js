/**
 * Katman 3: Harici Servis Adaptörü (External API Client)
 * 1) Frankfurter API — Canlı USD -> TRY, EUR döviz kurları (4sn timeout + fallback)
 * 2) Open-Meteo API — Varış şehri anlık hava durumu (4sn timeout + fallback)
 */

const axios = require('axios');
const config = require('../../layer6-infrastructure/config');
const logger = require('../../layer6-infrastructure/logger');

const WMO_WEATHER_DESCRIPTIONS = {
  0: 'Açık Gökyüzü',
  1: 'Çoğunlukla Açık',
  2: 'Parçalı Bulutlu',
  3: 'Kapalı / Bulutlu',
  45: 'Sisli',
  48: 'Kırağılı Sis',
  51: 'Hafif Çiseleme',
  53: 'Orta Çiseleme',
  55: 'Yoğun Çiseleme',
  61: 'Hafif Yağmur',
  63: 'Orta Şiddette Yağmur',
  65: 'Şiddetli Yağmur',
  71: 'Hafif Kar Yağışı',
  73: 'Orta Kar Yağışı',
  75: 'Yoğun Kar Yağışı',
  80: 'Sağanak Yağmur',
  95: 'Gök Gürültülü Fırtına'
};

function describeWeatherCode(code) {
  return WMO_WEATHER_DESCRIPTIONS[code] || `Hava Kodu (${code})`;
}

async function getExchangeRates() {
  const startedAt = Date.now();
  try {
    const response = await axios.get(config.frankfurterUrl, {
      timeout: config.externalApiTimeoutMs
    });

    const data = response.data;
    const tryRate = Number(data?.rates?.TRY);
    const eurRate = Number(data?.rates?.EUR);

    if (!Number.isFinite(tryRate) || !Number.isFinite(eurRate)) {
      throw new Error('Frankfurter API yanıtında geçerli kur bilgisi bulunamadı.');
    }

    return {
      source: 'live',
      base: data.base || 'USD',
      date: data.date || new Date().toISOString().slice(0, 10),
      rates: {
        TRY: tryRate,
        EUR: eurRate
      },
      latencyMs: Date.now() - startedAt,
      raw: data
    };
  } catch (err) {
    logger.warn('Frankfurter API unavailable, using fallback exchange rates', {
      reason: err.message
    });

    const fallbackRaw = {
      amount: 1,
      base: 'USD',
      date: new Date().toISOString().slice(0, 10),
      rates: {
        TRY: 35.4,
        EUR: 0.92
      },
      fallbackReason: err.message
    };

    return {
      source: 'fallback',
      base: 'USD',
      date: fallbackRaw.date,
      rates: fallbackRaw.rates,
      latencyMs: Date.now() - startedAt,
      raw: fallbackRaw
    };
  }
}

async function getDestinationWeather(destination) {
  const startedAt = Date.now();
  const url = `${config.openMeteoBaseUrl}?latitude=${destination.lat}&longitude=${destination.lon}&current=temperature_2m,wind_speed_10m,weather_code`;

  try {
    const response = await axios.get(url, {
      timeout: config.externalApiTimeoutMs
    });

    const current = response.data?.current;
    if (!current || current.temperature_2m === undefined) {
      throw new Error('Open-Meteo API yanıtında anlık hava durumu bulunamadı.');
    }

    const weatherCode = Number(current.weather_code ?? 0);

    return {
      source: 'live',
      city: destination.city,
      country: destination.country,
      temperatureC: Number(current.temperature_2m),
      windSpeedKmh: Number(current.wind_speed_10m ?? 0),
      weatherCode,
      condition: describeWeatherCode(weatherCode),
      observedAt: current.time || new Date().toISOString(),
      latencyMs: Date.now() - startedAt,
      raw: response.data
    };
  } catch (err) {
    logger.warn('Open-Meteo API unavailable, using fallback weather data', {
      city: destination.city,
      reason: err.message
    });

    const fallbackRaw = {
      latitude: destination.lat,
      longitude: destination.lon,
      current: {
        time: new Date().toISOString(),
        temperature_2m: 14.5,
        wind_speed_10m: 12.0,
        weather_code: 2
      },
      fallbackReason: err.message
    };

    return {
      source: 'fallback',
      city: destination.city,
      country: destination.country,
      temperatureC: fallbackRaw.current.temperature_2m,
      windSpeedKmh: fallbackRaw.current.wind_speed_10m,
      weatherCode: fallbackRaw.current.weather_code,
      condition: describeWeatherCode(fallbackRaw.current.weather_code),
      observedAt: fallbackRaw.current.time,
      latencyMs: Date.now() - startedAt,
      raw: fallbackRaw
    };
  }
}

module.exports = {
  getExchangeRates,
  getDestinationWeather
};
