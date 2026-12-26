<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Sol Panel: Gönderi Formu -->
    <section class="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div class="flex items-center justify-between mb-5">
        <div>
          <h2 class="text-lg font-semibold text-white">Gönderi Bilgileri</h2>
          <p class="text-xs text-slate-400 mt-0.5">Katman 1 (Sunum) → Katman 2 (Orkestratör) akışını başlatın</p>
        </div>
        <span class="px-2.5 py-1 text-[11px] font-medium rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          POST /api/shipments/quote
        </span>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Çıkış Şehri</label>
            <input
              v-model="form.originCity"
              type="text"
              required
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Varış Ülkesi / Şehri</label>
            <select
              v-model="form.destinationCountry"
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="DE">Almanya — Berlin (DE)</option>
              <option value="US">ABD — New York (US)</option>
              <option value="GB">İngiltere — Londra (GB)</option>
              <option value="JP">Japonya — Tokyo (JP)</option>
              <option value="NL">Hollanda — Amsterdam (NL)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Ürün Kategorisi</label>
            <select
              v-model="form.category"
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="elektronik">Elektronik</option>
              <option value="tekstil">Tekstil</option>
              <option value="kitap">Kitap</option>
              <option value="kozmetik">Kozmetik</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Beyan Değeri (USD)</label>
            <input
              v-model.number="form.declaredValueUsd"
              type="number"
              min="1"
              step="0.01"
              required
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Ağırlık (kg)</label>
            <input
              v-model.number="form.weightKg"
              type="number"
              min="0.1"
              step="0.1"
              required
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">En (cm)</label>
            <input
              v-model.number="form.lengthCm"
              type="number"
              min="1"
              required
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Boy (cm)</label>
            <input
              v-model.number="form.widthCm"
              type="number"
              min="1"
              required
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Yükseklik (cm)</label>
            <input
              v-model.number="form.heightCm"
              type="number"
              min="1"
              required
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-300 mb-1.5">Gönderi Tipi</label>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              @click="form.shippingType = 'standard'"
              :class="[
                'py-2.5 px-3 rounded-lg border text-sm font-medium transition',
                form.shippingType === 'standard'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
              ]"
            >
              Standart Hava Kargo
            </button>
            <button
              type="button"
              @click="form.shippingType = 'express'"
              :class="[
                'py-2.5 px-3 rounded-lg border text-sm font-medium transition',
                form.shippingType === 'express'
                  ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                  : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
              ]"
            >
              Ekspres Öncelikli
            </button>
          </div>
        </div>

        <div v-if="errorMsg" class="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
          {{ errorMsg }}
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20 transition disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
          <span>{{ loading ? 'SOA Servisleri Orkestre Ediliyor...' : 'Orkestrasyonu Başlat ve Hesapla' }}</span>
        </button>
      </form>
    </section>

    <!-- Sağ Panel: Orkestrasyon Sonuç Kartları -->
    <section class="lg:col-span-7 space-y-5">
      <div
        v-if="!quote"
        class="h-full min-h-[380px] bg-slate-900/50 border border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center text-center p-8"
      >
        <div class="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-2xl mb-4">
          📦
        </div>
        <h3 class="text-base font-semibold text-slate-200">SOA Orkestrasyon Sonucu Bekleniyor</h3>
        <p class="text-sm text-slate-400 max-w-md mt-2">
          Soldaki formu doldurup <strong>Orkestrasyonu Başlat ve Hesapla</strong> butonuna bastığınızda
          gRPC, SOAP, Frankfurter, Open-Meteo ve SQLite katmanları uçtan uca çalışacaktır.
        </p>
      </div>

      <template v-else>
        <!-- Genel Toplam Banner -->
        <div class="bg-gradient-to-r from-slate-900 via-cyan-950/50 to-indigo-950/50 border border-cyan-500/30 rounded-2xl p-6 shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div class="flex items-center gap-2 text-xs text-cyan-300 font-mono">
                <span>ID: {{ quote.id }}</span>
                <span>•</span>
                <span>{{ quote.correlationId }}</span>
              </div>
              <h3 class="text-sm text-slate-300 mt-1">
                {{ quote.input.originCity }} → {{ quote.input.destinationName }} ({{ quote.input.destinationCity }})
              </h3>
              <div class="flex items-baseline gap-4 mt-2">
                <span class="text-3xl font-bold text-white">${{ quote.totals.grandTotalUsd.toFixed(2) }}</span>
                <span class="text-xl font-semibold text-cyan-300">₺{{ quote.totals.grandTotalTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) }}</span>
                <span class="text-sm text-slate-400">(€{{ quote.totals.grandTotalEur.toFixed(2) }})</span>
              </div>
            </div>

            <div class="text-right space-y-2">
              <div class="text-xs text-slate-400">Toplam Tahmini Teslimat</div>
              <div class="text-xl font-bold text-emerald-300">{{ quote.totals.estimatedDays }} İş Günü</div>
              <button
                @click="$emit('open-inspector')"
                class="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition"
              >
                Protokol İzleyicide İncele →
              </button>
            </div>
          </div>
        </div>

        <!-- 3 Servis Kartı -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- gRPC Fiyat Motoru -->
          <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div class="flex items-center justify-between mb-3">
              <h4 class="text-sm font-semibold text-white">gRPC Fiyat Motoru</h4>
              <span class="px-2 py-0.5 text-[10px] font-mono rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                gRPC :50051
              </span>
            </div>
            <dl class="space-y-2 text-xs">
              <div class="flex justify-between">
                <dt class="text-slate-400">Hacimsel Ağırlık (Desi)</dt>
                <dd class="font-mono text-slate-100">{{ quote.pricing.volumetricWeightDesi }} desi</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-400">Ücretlendirilen Ağırlık</dt>
                <dd class="font-mono text-slate-100">{{ quote.pricing.chargeableWeightKg }} kg</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-400">Rota Mesafesi</dt>
                <dd class="font-mono text-slate-100">{{ quote.pricing.distanceKm }} km</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-400">Baz Kargo + Yakıt Ek Ücreti</dt>
                <dd class="font-mono text-slate-100">${{ quote.pricing.basePriceUsd }} + ${{ quote.pricing.fuelSurchargeUsd }}</dd>
              </div>
              <div class="flex justify-between pt-2 border-t border-slate-800 text-sm font-semibold">
                <dt class="text-cyan-300">Toplam Kargo Ücreti</dt>
                <dd class="font-mono text-white">${{ quote.pricing.totalShippingUsd.toFixed(2) }}</dd>
              </div>
            </dl>
          </div>

          <!-- SOAP Gümrük Servisi -->
          <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div class="flex items-center justify-between mb-3">
              <h4 class="text-sm font-semibold text-white">SOAP Gümrük & Vergi</h4>
              <span class="px-2 py-0.5 text-[10px] font-mono rounded bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30">
                SOAP/WSDL :4001
              </span>
            </div>
            <dl class="space-y-2 text-xs">
              <div class="flex justify-between">
                <dt class="text-slate-400">Gümrük Vergisi (%{{ quote.customs.dutyRatePercent }})</dt>
                <dd class="font-mono text-slate-100">${{ quote.customs.dutyAmountUsd.toFixed(2) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-400">KDV (%{{ quote.customs.vatRatePercent }})</dt>
                <dd class="font-mono text-slate-100">${{ quote.customs.vatAmountUsd.toFixed(2) }}</dd>
              </div>
              <div class="flex justify-between items-center">
                <dt class="text-slate-400">Onay Durumu</dt>
                <dd>
                  <span
                    :class="[
                      'px-2 py-0.5 rounded text-[11px] font-semibold',
                      quote.customs.clearanceStatus === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : quote.customs.clearanceStatus === 'MANUAL_REVIEW'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                    ]"
                  >
                    {{ quote.customs.clearanceStatus }}
                  </span>
                </dd>
              </div>
              <div class="flex justify-between pt-2 border-t border-slate-800 text-sm font-semibold">
                <dt class="text-fuchsia-300">Toplam Gümrük Vergisi</dt>
                <dd class="font-mono text-white">${{ quote.customs.totalTaxUsd.toFixed(2) }}</dd>
              </div>
            </dl>
            <p class="text-[11px] text-slate-400 mt-2.5 leading-snug">{{ quote.customs.notes }}</p>
          </div>
        </div>

        <!-- Harici API'ler Kartı -->
        <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div class="flex items-center justify-between mb-3">
            <h4 class="text-sm font-semibold text-white">Harici Public API Sonuçları (Frankfurter & Open-Meteo)</h4>
            <span class="text-[11px] text-slate-400">4sn Timeout + Fallback Korumalı</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
              <div class="flex items-center justify-between mb-2">
                <span class="font-medium text-slate-200">💱 Döviz Kurları (Frankfurter)</span>
                <span
                  :class="[
                    'px-2 py-0.5 rounded text-[10px] font-mono uppercase',
                    quote.exchange.source === 'live'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  ]"
                >
                  {{ quote.exchange.source }}
                </span>
              </div>
              <div class="flex justify-between text-slate-300">
                <span>1 USD / TRY:</span>
                <strong class="font-mono text-white">{{ quote.exchange.rates.TRY }} ₺</strong>
              </div>
              <div class="flex justify-between text-slate-300 mt-1">
                <span>1 USD / EUR:</span>
                <strong class="font-mono text-white">{{ quote.exchange.rates.EUR }} €</strong>
              </div>
              <div class="text-[10px] text-slate-500 mt-1.5">Tarih: {{ quote.exchange.date }}</div>
            </div>

            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
              <div class="flex items-center justify-between mb-2">
                <span class="font-medium text-slate-200">🌤️ {{ quote.weather.city }} Hava Durumu</span>
                <span
                  :class="[
                    'px-2 py-0.5 rounded text-[10px] font-mono uppercase',
                    quote.weather.source === 'live'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  ]"
                >
                  {{ quote.weather.source }}
                </span>
              </div>
              <div class="flex justify-between text-slate-300">
                <span>Sıcaklık / Rüzgar:</span>
                <strong class="font-mono text-white">{{ quote.weather.temperatureC }}°C · {{ quote.weather.windSpeedKmh }} km/s</strong>
              </div>
              <div class="flex justify-between items-center text-slate-300 mt-1">
                <span>Gecikme Riski:</span>
                <span
                  :class="[
                    'px-2 py-0.5 rounded text-[10px] font-semibold',
                    quote.weather.delayRisk.riskLevel === 'DÜŞÜK'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : quote.weather.delayRisk.riskLevel === 'ORTA'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                  ]"
                >
                  {{ quote.weather.delayRisk.riskLevel }} ({{ quote.weather.delayRisk.riskScore }}/100)
                </span>
              </div>
              <div class="text-[10px] text-slate-400 mt-1.5">{{ quote.weather.condition }} — {{ quote.weather.delayRisk.reason }}</div>
            </div>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { createQuote } from '../api/client';

const props = defineProps({
  quote: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['quote-created', 'open-inspector']);

const form = reactive({
  originCity: 'İstanbul',
  destinationCountry: 'DE',
  category: 'elektronik',
  declaredValueUsd: 450,
  weightKg: 3.5,
  lengthCm: 40,
  widthCm: 30,
  heightCm: 25,
  shippingType: 'express'
});

const loading = ref(false);
const errorMsg = ref('');

async function handleSubmit() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const response = await createQuote({ ...form });
    emit('quote-created', response.data);
  } catch (err) {
    const apiErr = err.response?.data?.error;
    errorMsg.value = apiErr
      ? `${apiErr.message}${apiErr.details ? ' — ' + apiErr.details.join(' ') : ''}`
      : 'API Gateway bağlantısı kurulamadı. Tüm servislerin çalıştığından emin olun.';
  } finally {
    loading.value = false;
  }
}
</script>
