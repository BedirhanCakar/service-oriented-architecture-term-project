/**
 * Katman 3: Harici Servis Adaptörü (External API Client)
 * 1) Frankfurter API — Canlı USD/TRY, EUR/TRY, GBP/TRY döviz kurları (4sn timeout + fallback)
 * 2) Open-Meteo API — Varış havalimanı/liman anlık hava durumu (4sn timeout + fallback)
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
  return WMO_WEATHER_DESCRIPTIONS[code] || `Meteorolojik Kod (${code})`;
}

function round4(n) {
  return Math.round((Number(n) + Number.EPSILON) * 10000) / 10000;
}

async function getExchangeRates() {
  const startedAt = Date.now();
  const url = `${config.frankfurterBaseUrl}?from=USD&to=TRY,EUR,GBP`;
  try {
    const response = await axios.get(url, {
      timeout: config.externalApiTimeoutMs
    });

    const data = response.data;
    const usdTry = Number(data?.rates?.TRY);
    const usdEur = Number(data?.rates?.EUR);
    const usdGbp = Number(data?.rates?.GBP);

    if (!Number.isFinite(usdTry) || !Number.isFinite(usdEur) || !Number.isFinite(usdGbp)) {
      throw new Error('Frankfurter API yanıtında geçerli kur bilgisi bulunamadı.');
    }

    return {
      source: 'live',
      base: 'USD',
      date: data.date || new Date().toISOString().slice(0, 10),
      rates: {
        USD_TRY: round4(usdTry),
        EUR_TRY: round4(usdTry / usdEur),
        GBP_TRY: round4(usdTry / usdGbp),
        USD_EUR: round4(usdEur),
        USD_GBP: round4(usdGbp)
      },
      endpoint: url,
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
      rates: { TRY: 35.4, EUR: 0.92, GBP: 0.79 },
      fallbackReason: err.message
    };

    return {
      source: 'fallback',
      base: 'USD',
      date: fallbackRaw.date,
      rates: {
        USD_TRY: 35.4,
        EUR_TRY: 38.4783,
        GBP_TRY: 44.8101,
        USD_EUR: 0.92,
        USD_GBP: 0.79
      },
      endpoint: url,
      latencyMs: Date.now() - startedAt,
      raw: fallbackRaw
    };
  }
}

async function getDestinationWeather(hub) {
  const startedAt = Date.now();
  const url = `${config.openMeteoBaseUrl}?latitude=${hub.lat}&longitude=${hub.lon}&current=temperature_2m,wind_speed_10m,weather_code`;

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
      hubCode: hub.code,
      city: hub.city,
      country: hub.country,
      temperatureC: Number(current.temperature_2m),
      windSpeedKmh: Number(current.wind_speed_10m ?? 0),
      weatherCode,
      condition: describeWeatherCode(weatherCode),
      observedAt: current.time || new Date().toISOString(),
      endpoint: url,
      latencyMs: Date.now() - startedAt,
      raw: response.data
    };
  } catch (err) {
    logger.warn('Open-Meteo API unavailable, using fallback weather data', {
      hub: hub.code,
      reason: err.message
    });

    const fallbackRaw = {
      latitude: hub.lat,
      longitude: hub.lon,
      current: {
        time: new Date().toISOString(),
        temperature_2m: 12.5,
        wind_speed_10m: 14.0,
        weather_code: 2
      },
      fallbackReason: err.message
    };

    return {
      source: 'fallback',
      hubCode: hub.code,
      city: hub.city,
      country: hub.country,
      temperatureC: fallbackRaw.current.temperature_2m,
      windSpeedKmh: fallbackRaw.current.wind_speed_10m,
      weatherCode: fallbackRaw.current.weather_code,
      condition: describeWeatherCode(fallbackRaw.current.weather_code),
      observedAt: fallbackRaw.current.time,
      endpoint: url,
      latencyMs: Date.now() - startedAt,
      raw: fallbackRaw
    };
  }
}

module.exports = {
  getExchangeRates,
  getDestinationWeather
};
