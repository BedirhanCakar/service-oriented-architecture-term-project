<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <!-- Sol Panel: Bağımsız SOAP Gümrük Tarife Formu -->
    <section class="lg:col-span-5 vf-card p-6">
      <div class="pb-4 mb-5 border-b border-[#E2E8F0]">
        <h2 class="text-sm font-semibold text-[#0F172A]">Gümrük Tarife &amp; GTİP Simülatörü</h2>
        <p class="text-xs text-[#64748B] mt-0.5">
          Doğrudan SOAP Gümrük Servisi üzerinden vergi oranı, KDV ve zorunlu belge sorgulayın
        </p>
      </div>

      <form @submit.prevent="handleLookup" class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Varış Ülkesi</label>
          <select v-model="form.countryCode" class="vf-input">
            <option value="DE">Almanya (DE — AB Gümrük Birliği)</option>
            <option value="NL">Hollanda (NL — AB Gümrük Birliği)</option>
            <option value="GB">İngiltere (GB — TR-UK STA)</option>
            <option value="US">ABD (US — Standart İthalat Tarifesi)</option>
            <option value="JP">Japonya (JP — Standart İthalat Tarifesi)</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">GTİP (HS Code)</label>
          <select v-model="form.hsCode" class="vf-input">
            <option value="8471.30">8471.30 — Elektronik / Bilgisayar &amp; Bilişim</option>
            <option value="6109.10">6109.10 — Tekstil / Hazır Giyim</option>
            <option value="8708.99">8708.99 — Otomotiv Yedek Parça</option>
            <option value="3304.99">3304.99 — Kozmetik &amp; Kişisel Bakım</option>
            <option value="9018.90">9018.90 — Medikal Cihaz &amp; Ekipman</option>
            <option value="1509.10">1509.10 — Gıda / Zeytinyağı</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Incoterm</label>
            <select v-model="form.incoterm" class="vf-input font-mono">
              <option value="DDP">DDP</option>
              <option value="DAP">DAP</option>
              <option value="CIF">CIF</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Fatura Tutarı (USD)</label>
            <input v-model.number="form.declaredValueUsd" type="number" min="1" required class="vf-input font-mono tabular-nums" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Brüt Ağırlık (kg)</label>
          <input v-model.number="form.weightKg" type="number" min="0.5" step="0.5" required class="vf-input font-mono tabular-nums" />
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 px-4 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-medium transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Loader2 v-if="loading" class="w-4 h-4 animate-spin" :stroke-width="1.75" />
          <Scale v-else class="w-4 h-4" :stroke-width="1.75" />
          <span>{{ loading ? 'SOAP Servisi Sorgulanıyor...' : 'Tarife & Vergi Hesapla' }}</span>
        </button>
      </form>
    </section>

    <!-- Sağ Panel: Tarife Sonucu + WSDL Kontrat Bilgisi -->
    <section class="lg:col-span-7 space-y-5">
      <div v-if="result" class="vf-card p-6 space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div class="font-mono text-xs text-[#64748B]">
              GTİP {{ result.customs.hsCode }} · {{ result.customs.countryName }} ({{ result.customs.incoterm }})
            </div>
            <h3 class="text-base font-semibold text-[#0F172A] mt-0.5">{{ result.customs.hsDescription }}</h3>
          </div>
          <span
            :class="[
              'px-2.5 py-1 rounded border text-xs font-semibold',
              clearanceBadgeClass(result.customs.clearanceStatus)
            ]"
          >
            {{ result.customs.clearanceStatus }}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div class="p-4 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
            <div class="text-[11px] text-[#64748B]">Gümrük Vergisi (%{{ result.customs.dutyRatePercent }})</div>
            <div class="text-lg font-bold font-mono tabular-nums text-[#0F172A] mt-1">
              {{ formatUsd(result.customs.dutyAmountUsd) }}
            </div>
          </div>
          <div class="p-4 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
            <div class="text-[11px] text-[#64748B]">İthalat KDV (%{{ result.customs.vatRatePercent }})</div>
            <div class="text-lg font-bold font-mono tabular-nums text-[#0F172A] mt-1">
              {{ formatUsd(result.customs.vatAmountUsd) }}
            </div>
          </div>
          <div class="p-4 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
            <div class="text-[11px] text-[#64748B]">Müşavirlik Harcı</div>
            <div class="text-lg font-bold font-mono tabular-nums text-[#0F172A] mt-1">
              {{ formatUsd(result.customs.brokerageFeeUsd) }}
            </div>
          </div>
        </div>

        <div class="p-4 rounded-md bg-[#0F3D6E]/5 border border-[#0F3D6E]/20 flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-[#0F172A]">Toplam Gümrük &amp; Vergi Yükü</div>
            <div class="text-[11px] text-[#475569] mt-0.5">{{ result.customs.taxPayer }}</div>
          </div>
          <div class="text-2xl font-bold font-mono tabular-nums text-[#0F3D6E]">
            {{ formatUsd(result.customs.totalTaxUsd) }}
          </div>
        </div>

        <div>
          <div class="text-xs font-semibold text-[#0F172A] mb-2">Zorunlu Gümrük Evrakları</div>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="doc in result.customs.requiredDocuments"
              :key="doc"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155]"
            >
              <FileText class="w-3.5 h-3.5 text-[#0F3D6E]" :stroke-width="1.75" />
              <span>{{ doc }}</span>
            </span>
          </div>
          <p class="text-xs text-[#475569] mt-3 leading-relaxed">{{ result.customs.notes }}</p>
        </div>

        <div class="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-2 text-[#64748B]">
            <span>WSDL Sözleşmesi:</span>
            <a
              :href="result.wsdlUrl"
              target="_blank"
              class="font-mono text-[#0F3D6E] hover:underline inline-flex items-center gap-1"
            >
              <span>{{ result.wsdlUrl }}</span>
              <ExternalLink class="w-3 h-3" :stroke-width="1.75" />
            </a>
          </div>
          <span class="font-mono text-[11px] text-[#64748B]">
            SOAP Yanıt Süresi: {{ result.latencyMs }} ms
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Scale, Loader2, FileText, ExternalLink } from 'lucide-vue-next';
import { lookupCustoms } from '../api/client';
import { formatUsd, clearanceBadgeClass } from '../utils/formatters';

defineEmits(['open-console']);

const form = reactive({
  countryCode: 'DE',
  hsCode: '8471.30',
  incoterm: 'DDP',
  declaredValueUsd: 10000,
  weightKg: 20
});

const loading = ref(false);
const result = ref(null);

async function handleLookup() {
  loading.value = true;
  try {
    const res = await lookupCustoms({ ...form });
    result.value = res.data;
  } catch (err) {
    console.error('Gümrük sorgusu başarısız:', err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  handleLookup();
});
</script>
