/**
 * Katman 4: İş Mantığı (Business Logic Layer)
 * Ülke ve ürün kategorisine göre gümrük vergisi oranı, KDV, yasaklı/kısıtlı ürün kontrolü.
 */

const COUNTRY_PROFILES = {
  DE: {
    name: 'Almanya',
    vatRate: 19.0,
    deMinimisUsd: 160,
    dutyRates: {
      elektronik: 4.5,
      tekstil: 12.0,
      kitap: 0.0,
      kozmetik: 6.5
    }
  },
  US: {
    name: 'ABD',
    vatRate: 8.5,
    deMinimisUsd: 800,
    dutyRates: {
      elektronik: 3.0,
      tekstil: 14.5,
      kitap: 0.0,
      kozmetik: 5.0
    }
  },
  GB: {
    name: 'İngiltere',
    vatRate: 20.0,
    deMinimisUsd: 170,
    dutyRates: {
      elektronik: 4.0,
      tekstil: 12.0,
      kitap: 0.0,
      kozmetik: 6.0
    }
  },
  JP: {
    name: 'Japonya',
    vatRate: 10.0,
    deMinimisUsd: 100,
    dutyRates: {
      elektronik: 2.5,
      tekstil: 10.5,
      kitap: 0.0,
      kozmetik: 5.8
    }
  },
  NL: {
    name: 'Hollanda',
    vatRate: 21.0,
    deMinimisUsd: 160,
    dutyRates: {
      elektronik: 4.5,
      tekstil: 12.0,
      kitap: 0.0,
      kozmetik: 6.5
    }
  }
};

const PROHIBITED_CATEGORIES = ['yasakli', 'yanici', 'silah', 'kimyasal'];

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateCustoms({ countryCode, category, declaredValueUsd, weightKg }) {
  const code = String(countryCode || 'DE').trim().toUpperCase();
  const normalizedCategory = String(category || 'elektronik').trim().toLowerCase();
  const declaredValue = Math.max(0, Number(declaredValueUsd) || 0);
  const weight = Math.max(0, Number(weightKg) || 0);

  const profile = COUNTRY_PROFILES[code] || {
    name: `Ülke (${code})`,
    vatRate: 18.0,
    deMinimisUsd: 150,
    dutyRates: {
      elektronik: 5.0,
      tekstil: 12.0,
      kitap: 0.0,
      kozmetik: 7.0
    }
  };

  if (PROHIBITED_CATEGORIES.includes(normalizedCategory)) {
    return {
      countryCode: code,
      countryName: profile.name,
      category: normalizedCategory,
      dutyRatePercent: 0,
      vatRatePercent: 0,
      dutyAmountUsd: 0,
      vatAmountUsd: 0,
      totalTaxUsd: 0,
      clearanceStatus: 'RESTRICTED',
      isProhibited: true,
      notes: 'Bu ürün kategorisi uluslararası hava kargo gümrük mevzuatı gereği yasaklıdır.'
    };
  }

  let dutyRatePercent =
    profile.dutyRates[normalizedCategory] !== undefined
      ? profile.dutyRates[normalizedCategory]
      : 8.0;

  // De minimis muafiyeti: Beyan değeri ülke muafiyet sınırının altındaysa gümrük vergisi 0%
  let notes = `${profile.name} standart gümrük tarifesi uygulandı.`;
  if (declaredValue > 0 && declaredValue <= profile.deMinimisUsd && normalizedCategory !== 'kozmetik') {
    dutyRatePercent = 0;
    notes = `${profile.name} muafiyet eşiği ($${profile.deMinimisUsd}) altında olduğu için gümrük vergisi muafiyeti uygulandı; yalnızca KDV hesaplandı.`;
  }

  const vatRatePercent = normalizedCategory === 'kitap' ? Math.min(profile.vatRate, 7.0) : profile.vatRate;

  const dutyAmountUsd = round2(declaredValue * (dutyRatePercent / 100));
  const vatAmountUsd = round2((declaredValue + dutyAmountUsd) * (vatRatePercent / 100));
  const totalTaxUsd = round2(dutyAmountUsd + vatAmountUsd);

  let clearanceStatus = 'APPROVED';
  if (normalizedCategory === 'kozmetik' && (weight > 10 || declaredValue > 1500)) {
    clearanceStatus = 'MANUAL_REVIEW';
    notes = 'Kozmetik ürünlerde yüksek ağırlık/değer nedeniyle MSDS ve sağlık sertifikası incelemesi gerekir.';
  } else if (declaredValue > 5000) {
    clearanceStatus = 'MANUAL_REVIEW';
    notes = 'Yüksek beyan değeri ($5000+) nedeniyle ticari gümrük beyannamesi manuel onaya yönlendirildi.';
  } else if (normalizedCategory === 'kitap') {
    notes = 'Kitap/basılı yayın kategorisinde gümrük vergisi muafiyeti ve indirimli KDV uygulandı.';
  }

  return {
    countryCode: code,
    countryName: profile.name,
    category: normalizedCategory,
    dutyRatePercent,
    vatRatePercent,
    dutyAmountUsd,
    vatAmountUsd,
    totalTaxUsd,
    clearanceStatus,
    isProhibited: false,
    notes
  };
}

module.exports = {
  calculateCustoms
};
