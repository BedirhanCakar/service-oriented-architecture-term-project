<template>
  <div class="space-y-6">
    <!-- Sistem Sağlığı (Katman 6 Governance) -->
    <section class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 class="text-base font-semibold text-white">Canlı SOA Servis Sağlığı (Katman 6 — Yönetişim)</h2>
          <p class="text-xs text-slate-400 mt-0.5">Tüm iç servislerin (REST, SOAP, gRPC, SQLite) ve harici API'lerin anlık durumu</p>
        </div>
        <button
          @click="$emit('refresh-all')"
          class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
        >
          ↻ Durumu Yenile
        </button>
      </div>

      <div v-if="health && health.services" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div
          v-for="(svc, key) in serviceCards"
          :key="key"
          class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex items-center justify-between"
        >
          <div>
            <div class="text-xs font-semibold text-white">{{ svc.label }}</div>
            <div class="text-[11px] font-mono text-slate-400 mt-0.5">{{ svc.info?.protocol || svc.info?.engine }}</div>
            <div class="text-[10px] text-slate-500 mt-1">
              {{ svc.info?.latencyMs ?? 0 }} ms
              <span v-if="svc.info?.source"> · {{ svc.info.source }}</span>
            </div>
          </div>
          <span
            :class="[
              'px-2.5 py-1 rounded-full text-[11px] font-mono font-bold',
              svc.info?.status === 'UP'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            ]"
          >
            {{ svc.info?.status || 'UNKNOWN' }}
          </span>
        </div>
      </div>
    </section>

    <!-- 6 Katmanlı SOA Mimari Diyagramı -->
    <section class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
      <h2 class="text-base font-semibold text-white mb-4">LogiSOA — 6 Katmanlı Servis Odaklı Mimari (SOA) Haritası</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="layer in soaLayers"
          :key="layer.num"
          class="bg-slate-950/70 border border-slate-800 rounded-xl p-4"
        >
          <div class="flex items-center gap-2 mb-1.5">
            <span :class="['px-2 py-0.5 rounded text-[10px] font-mono font-bold', layer.badge]">
              KATMAN {{ layer.num }}
            </span>
            <h3 class="text-xs font-semibold text-white">{{ layer.title }}</h3>
          </div>
          <p class="text-[11px] text-slate-400 leading-relaxed">{{ layer.desc }}</p>
          <div class="mt-2 text-[10px] font-mono text-slate-500">{{ layer.tech }}</div>
        </div>
      </div>
    </section>

    <!-- Geçmiş Gönderiler Tablosu (SQLite CRUD) -->
    <section class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-base font-semibold text-white">Kayıtlı Gönderi Teklifleri (SQLite — Katman 5)</h2>
          <p class="text-xs text-slate-400 mt-0.5">Toplam {{ shipments.length }} kalıcı kayıt (data/shipments.sqlite)</p>
        </div>
      </div>

      <div v-if="shipments.length === 0" class="text-center py-8 text-sm text-slate-400">
        Henüz kayıtlı gönderi teklifi bulunmuyor. İlk teklifinizi Hesaplama sekmesinden oluşturabilirsiniz.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-slate-400">
              <th class="py-2.5 px-3">ID / Korelasyon</th>
              <th class="py-2.5 px-3">Rota</th>
              <th class="py-2.5 px-3">Kategori / Tip</th>
              <th class="py-2.5 px-3">Kargo (gRPC)</th>
              <th class="py-2.5 px-3">Vergi (SOAP)</th>
              <th class="py-2.5 px-3">Genel Toplam</th>
              <th class="py-2.5 px-3">Gümrük / Risk</th>
              <th class="py-2.5 px-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/70">
            <tr v-for="item in shipments" :key="item.id" class="hover:bg-slate-800/30">
              <td class="py-3 px-3 font-mono">
                <div class="text-cyan-300 font-semibold">{{ item.id }}</div>
                <div class="text-[10px] text-slate-500">{{ item.correlationId }}</div>
              </td>
              <td class="py-3 px-3">
                <div class="text-slate-100">{{ item.originCity }} → {{ item.destinationCity }}</div>
                <div class="text-[10px] text-slate-500">{{ item.destinationCountry }} · {{ item.estimatedDays }} gün</div>
              </td>
              <td class="py-3 px-3 capitalize">
                <div class="text-slate-200">{{ item.category }}</div>
                <div class="text-[10px] text-slate-500">{{ item.shippingType }} · {{ item.volumetricWeightDesi }} desi</div>
              </td>
              <td class="py-3 px-3 font-mono text-slate-200">${{ Number(item.shippingCostUsd).toFixed(2) }}</td>
              <td class="py-3 px-3 font-mono text-slate-200">${{ Number(item.customsTaxUsd).toFixed(2) }}</td>
              <td class="py-3 px-3 font-mono">
                <div class="text-white font-semibold">${{ Number(item.totalUsd).toFixed(2) }}</div>
                <div class="text-[10px] text-cyan-300">₺{{ Number(item.totalTry).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) }}</div>
              </td>
              <td class="py-3 px-3">
                <div class="text-[11px] font-semibold text-emerald-300">{{ item.clearanceStatus }}</div>
                <div class="text-[10px] text-slate-400">Risk: {{ item.delayRiskLevel }}</div>
              </td>
              <td class="py-3 px-3 text-right">
                <button
                  @click="$emit('delete-shipment', item.id)"
                  class="px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition"
                >
                  Sil
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  health: { type: Object, default: null },
  shipments: { type: Array, default: () => [] }
});

defineEmits(['refresh-all', 'delete-shipment']);

const serviceCards = computed(() => {
  const s = props.health?.services || {};
  return {
    rest: { label: 'REST API Gateway (:3000)', info: s.restGateway },
    soap: { label: 'SOAP Gümrük Servisi (:4001)', info: s.soapCustoms },
    grpc: { label: 'gRPC Fiyat Motoru (:50051)', info: s.grpcPricing },
    db: { label: 'SQLite Veritabanı', info: s.sqliteDb },
    fx: { label: 'Frankfurter Döviz API', info: s.frankfurterApi },
    weather: { label: 'Open-Meteo Hava API', info: s.openMeteoApi }
  };
});

const soaLayers = [
  {
    num: 1,
    title: 'Sunum / Tüketici Katmanı',
    desc: 'Kullanıcı formu, canlı SOA protokol izleyici ve yönetim paneli.',
    tech: 'Vue 3 + Vite + Tailwind CSS (:5173)',
    badge: 'bg-sky-500/20 text-sky-300'
  },
  {
    num: 2,
    title: 'İş Süreci Orkestrasyonu',
    desc: 'gRPC → SOAP → Harici API → SQLite iş akışını sırayla yönetir ve ms ölçer.',
    tech: 'shipmentOrchestrator.js',
    badge: 'bg-indigo-500/20 text-indigo-300'
  },
  {
    num: 3,
    title: 'Servis & Sözleşme Katmanı',
    desc: 'REST endpointleri, WSDL tabanlı SOAP sunucusu, Protobuf gRPC sunucusu ve harici API istemcileri.',
    tech: 'Express REST · SOAP :4001 · gRPC :50051',
    badge: 'bg-cyan-500/20 text-cyan-300'
  },
  {
    num: 4,
    title: 'İş Mantığı (Business Logic)',
    desc: 'Desi/rota fiyatlandırma motoru, gümrük vergisi/KDV kuralları, girdi doğrulama ve hava risk skoru.',
    tech: 'pricingEngine · customsCalculator · validator',
    badge: 'bg-fuchsia-500/20 text-fuchsia-300'
  },
  {
    num: 5,
    title: 'Veri Erişim Katmanı',
    desc: 'Saf JS/WASM tabanlı sql.js ile kalıcı SQLite veritabanı ve CRUD deposu.',
    tech: 'sql.js → data/shipments.sqlite',
    badge: 'bg-emerald-500/20 text-emerald-300'
  },
  {
    num: 6,
    title: 'Altyapı & Yönetişim',
    desc: 'X-Correlation-Id izleme, yapılandırılmış JSON loglama, merkezi hata yakalama ve sağlık kontrolleri.',
    tech: 'correlationMiddleware · logger · healthChecker',
    badge: 'bg-amber-500/20 text-amber-300'
  }
];
</script>
