/**
 * Katman 4: İş Mantığı (Business Logic Layer)
 * Vektor Freight Gümrük, GTİP (HS Code), Incoterm (DDP/DAP/CIF),
 * Müşavirlik Harcı ve Zorunlu Evrak Hesaplama Motoru.
 */

const HS_CATALOG = {
  '8471.30': {
    description: 'Elektronik / Taşınabilir Bilgisayar ve Bilişim Donanımı',
    baseDuty: 3.5,
    euAtrExempt: true,
    docs: ['Ticari Fatura', 'Çeki Listesi', 'CE Uygunluk Beyanı', 'Menşe Şahadetnamesi']
  },
  '6109.10': {
    description: 'Tekstil / Pamuklu Örme Hazır Giyim',
    baseDuty: 12.0,
    euAtrExempt: true,
    docs: ['Ticari Fatura', 'Çeki Listesi', 'EUR.1 / Menşe Şahadetnamesi']
  },
  '8708.99': {
    description: 'Otomotiv Yedek Parça ve Aksamları',
    baseDuty: 4.5,
    euAtrExempt: true,
    docs: ['Ticari Fatura', 'Çeki Listesi', 'Menşe Şahadetnamesi', 'ISO/TS Uygunluk Belgesi']
  },
  '3304.99': {
    description: 'Kozmetik ve Kişisel Bakım Ürünleri',
    baseDuty: 6.5,
    euAtrExempt: false,
    docs: ['Ticari Fatura', 'MSDS Güvenlik Bilgi Formu', 'Sağlık ve Analiz Sertifikası']
  },
  '9018.90': {
    description: 'Medikal Cihaz ve Tıbbi Ekipmanlar',
    baseDuty: 2.0,
    euAtrExempt: true,
    docs: ['Ticari Fatura', 'CE Medikal Direktif Belgesi', 'Serbest Satış Sertifikası']
  },
  '1509.10': {
    description: 'Gıda / Natürel Sızma Zeytinyağı',
    baseDuty: 8.5,
    euAtrExempt: false,
    docs: ['Ticari Fatura', 'Bitki Sağlık Sertifikası', 'Laboratuvar Analiz Raporu', 'Menşe Şahadetnamesi']
  }
};

const COUNTRY_PROFILES = {
  DE: { name: 'Almanya', isEu: true, vatRate: 19.0, brokerageUsd: 55.0, dutyMultiplier: 1.0 },
  NL: { name: 'Hollanda', isEu: true, vatRate: 21.0, brokerageUsd: 52.0, dutyMultiplier: 1.0 },
  GB: { name: 'İngiltere', isEu: false, vatRate: 20.0, brokerageUsd: 65.0, dutyMultiplier: 1.05 },
  US: { name: 'ABD', isEu: false, vatRate: 8.5, brokerageUsd: 78.0, dutyMultiplier: 1.15 },
  JP: { name: 'Japonya', isEu: false, vatRate: 10.0, brokerageUsd: 72.0, dutyMultiplier: 0.95 }
};

const INCOTERM_RULES = {
  DDP: {
    taxPayer: 'Gönderici (DDP — Gümrük Vergileri Dahil Teslim)',
    brokerageMultiplier: 1.0,
    note: 'Tüm gümrük vergileri, KDV ve müşavirlik masrafları ihracatçı tarafından karşılanır.'
  },
  DAP: {
    taxPayer: 'Alıcı (DAP — Belirlenen Yerde Teslim)',
    brokerageMultiplier: 0.85,
    note: 'İthalat vergileri varış ülkesinde alıcı tarafından ödenir; tahmini tutar bilgilendirme amaçlıdır.'
  },
  CIF: {
    taxPayer: 'Alıcı (CIF — Mal Bedeli, Sigorta ve Navlun)',
    brokerageMultiplier: 0.9,
    note: 'Varış liman/havalimanı gümrükleme ve ithalat vergileri alıcı sorumluluğundadır.'
  }
};

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateCustoms({ countryCode, hsCode, incoterm, declaredValueUsd, weightKg }) {
  const code = String(countryCode || 'DE').trim().toUpperCase();
  const normalizedHs = String(hsCode || '8471.30').trim();
  const normalizedIncoterm = String(incoterm || 'DDP').trim().toUpperCase();
  const declaredValue = Math.max(0, Number(declaredValueUsd) || 0);
  const weight = Math.max(0, Number(weightKg) || 0);

  const profile = COUNTRY_PROFILES[code] || {
    name: `Ülke (${code})`,
    isEu: false,
    vatRate: 18.0,
    brokerageUsd: 60.0,
    dutyMultiplier: 1.0
  };

  const hsEntry = HS_CATALOG[normalizedHs] || {
    description: `Genel Ticari Eşya (GTİP ${normalizedHs})`,
    baseDuty: 6.0,
    euAtrExempt: false,
    docs: ['Ticari Fatura', 'Çeki Listesi', 'Menşe Şahadetnamesi']
  };

  const incotermRule = INCOTERM_RULES[normalizedIncoterm] || INCOTERM_RULES.DDP;

  // AB Gümrük Birliği (A.TR) avantajı: Türkiye -> AB (DE, NL) sanayi ürünlerinde %0 gümrük vergisi
  const docs = [...hsEntry.docs];
  let dutyRatePercent = round2(hsEntry.baseDuty * profile.dutyMultiplier);
  let notes = `${profile.name} ithalat tarifesi (${normalizedIncoterm}) uygulandı. ${incotermRule.note}`;

  if (profile.isEu && hsEntry.euAtrExempt) {
    dutyRatePercent = 0.0;
    if (!docs.includes('A.TR Dolaşım Belgesi')) {
      docs.unshift('A.TR Dolaşım Belgesi');
    }
    notes = `Türkiye–AB Gümrük Birliği (A.TR) kapsamında ${normalizedHs} GTİP için %0 gümrük vergisi uygulandı; yalnızca ithalat KDV ve müşavirlik hesaplandı.`;
  } else if (code === 'GB' && hsEntry.euAtrExempt) {
    dutyRatePercent = round2(dutyRatePercent * 0.5);
    docs.unshift('TR–UK Menşe Beyanı');
    notes = `Türkiye–Birleşik Krallık STA kapsamında indirimli gümrük vergisi (%${dutyRatePercent}) uygulandı.`;
  }

  const vatRatePercent = normalizedHs === '1509.10' ? Math.min(profile.vatRate, 9.0) : profile.vatRate;
  const dutyAmountUsd = round2(declaredValue * (dutyRatePercent / 100));
  const vatAmountUsd = round2((declaredValue + dutyAmountUsd) * (vatRatePercent / 100));
  const brokerageFeeUsd = round2(profile.brokerageUsd * incotermRule.brokerageMultiplier);
  const totalTaxUsd = round2(dutyAmountUsd + vatAmountUsd + brokerageFeeUsd);

  let clearanceStatus = 'APPROVED';
  if (normalizedHs === '3304.99' && (weight > 25 || declaredValue > 5000)) {
    clearanceStatus = 'MANUAL_REVIEW';
    notes = 'Kozmetik sevkiyatlarda yüksek ağırlık/değer nedeniyle MSDS ve sağlık sertifikası ön incelemesi gerekir.';
  } else if (normalizedHs === '9018.90' && declaredValue > 10000) {
    clearanceStatus = 'MANUAL_REVIEW';
    notes = 'Medikal cihaz sevkiyatında varış ülkesi sağlık otoritesi (CE/FDA) ön onayı gerekir.';
  } else if (declaredValue > 25000) {
    clearanceStatus = 'MANUAL_REVIEW';
    notes = 'Yüksek fatura tutarı ($25,000+) nedeniyle tam ticari beyanname gümrük müşaviri onayına yönlendirildi.';
  }

  return {
    countryCode: code,
    countryName: profile.name,
    hsCode: normalizedHs,
    hsDescription: hsEntry.description,
    incoterm: normalizedIncoterm,
    dutyRatePercent,
    vatRatePercent,
    dutyAmountUsd,
    vatAmountUsd,
    brokerageFeeUsd,
    totalTaxUsd,
    taxPayer: incotermRule.taxPayer,
    requiredDocumentsCsv: docs.join(' | '),
    clearanceStatus,
    isProhibited: false,
    notes
  };
}

module.exports = {
  calculateCustoms,
  HS_CATALOG
};
