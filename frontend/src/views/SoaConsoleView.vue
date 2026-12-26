<template>
  <div class="space-y-6">
    <!-- 1. Servis Sağlık & Port Durumları -->
    <section class="vf-card p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 class="text-sm font-semibold text-[#0F172A]">Servis Sağlık &amp; Port Durumları (Katman 6 — Governance)</h2>
          <p class="text-xs text-[#64748B] mt-0.5">
            Tüm iç servislerin (REST, SOAP, gRPC, SQLite) ve harici API'lerin canlı yanıt süreleri
          </p>
        </div>
        <button
          @click="loadAll"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155]"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" :stroke-width="1.75" />
          <span>Yenile</span>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div
          v-for="svc in serviceCards"
          :key="svc.key"
          class="p-4 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
        >
          <div class="min-w-0">
            <div class="text-xs font-semibold text-[#0F172A] truncate">{{ svc.label }}</div>
            <div class="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">{{ svc.info?.protocol || '—' }}</div>
            <div class="text-[11px] font-mono text-[#475569] mt-1 tabular-nums">
              {{ svc.info?.latencyMs ?? 0 }} ms
              <span v-if="svc.info?.source" class="ml-1 uppercase text-[#0F3D6E]">({{ svc.info.source }})</span>
            </div>
          </div>
          <span
            :class="[
              'px-2.5 py-0.5 rounded border font-mono text-[11px] font-semibold shrink-0',
              svc.info?.status === 'UP'
                ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
            ]"
          >
            {{ svc.info?.status || 'OFFLINE' }}
          </span>
        </div>
      </div>
    </section>

    <!-- 2. 6 Katmanlı SOA Mimari Diyagramı -->
    <section class="vf-card p-6">
      <div class="mb-4">
        <h2 class="text-sm font-semibold text-[#0F172A]">6 Katmanlı Servis Odaklı Mimari (SOA) Referans Haritası</h2>
        <p class="text-xs text-[#64748B] mt-0.5">
          Vektor Freight kod tabanındaki katman ayrımı, protokoller ve gerçek dosya sorumlulukları
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div
          v-for="layer in architectureLayers"
          :key="layer.num"
          class="p-4 rounded-md bg-white border border-[#E2E8F0]"
        >
          <div class="flex items-center justify-between mb-2">
            <span class="px-2 py-0.5 rounded bg-[#0F3D6E] text-white font-mono text-[10px] font-semibold">
              KATMAN {{ layer.num }}
            </span>
            <span class="text-[11px] font-mono text-[#64748B]">{{ layer.protocol }}</span>
          </div>
          <h3 class="text-xs font-semibold text-[#0F172A]">{{ layer.title }}</h3>
          <p class="text-[11px] text-[#475569] mt-1 leading-relaxed">{{ layer.desc }}</p>
          <div class="mt-2.5 pt-2 border-t border-[#F1F5F9] font-mono text-[10px] text-[#64748B] truncate">
            {{ layer.path }}
          </div>
        </div>
      </div>
    </section>

    <!-- 3. Canlı Protokol İzleyici (Trace Inspector) -->
    <section class="vf-card overflow-hidden">
      <div class="px-6 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-sm font-semibold text-[#0F172A]">Canlı Protokol İzleyici (Son 15 SOA İşlemi)</h2>
          <p class="text-xs text-[#64748B] mt-0.5">
            Correlation ID, katman bazlı waterfall süre grafiği, ham SOAP XML zarfları ve gRPC Protobuf yanıtları
          </p>
        </div>
        <a
          href="http://localhost:4001/wsdl?wsdl"
          target="_blank"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-mono text-[#0F3D6E]"
        >
          <span>http://localhost:4001/wsdl?wsdl</span>
          <ExternalLink class="w-3.5 h-3.5" :stroke-width="1.75" />
        </a>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
        <!-- Sol Liste: Son İstekler -->
        <div class="lg:col-span-4 border-r border-[#E2E8F0] bg-[#F8FAFC] divide-y divide-[#E2E8F0] max-h-[560px] overflow-y-auto">
          <div v-if="traces.length === 0" class="p-6 text-xs text-[#64748B]">
            Henüz kayıtlı telemetri izi yok. Teklif hesapladığınızda veya Gümrük tarife sorguladığınızda işlemler burada anlık listelenir.
          </div>

          <button
            v-for="tr in traces"
            :key="tr.correlationId + tr.recordedAt"
            @click="selectedTrace = tr"
            :class="[
              'w-full text-left px-4 py-3.5 transition-colors',
              selectedTrace === tr ? 'bg-white border-l-2 border-l-[#0F3D6E]' : 'hover:bg-white/60'
            ]"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-xs font-semibold text-[#0F3D6E]">{{ tr.correlationId }}</span>
              <span class="font-mono tabular-nums text-[11px] font-semibold text-[#0F172A]">{{ tr.totalDurationMs }} ms</span>
            </div>
            <div class="text-xs font-medium text-[#0F172A] mt-1">{{ tr.operation }} · {{ tr.route }}</div>
            <div class="text-[11px] text-[#64748B] mt-0.5 truncate">{{ tr.summary }}</div>
          </button>
        </div>

        <!-- Sağ Detay: Waterfall + SOAP / gRPC / Harici API Sekmeleri -->
        <div class="lg:col-span-8 p-6 space-y-5">
          <div v-if="!selectedTrace" class="text-xs text-[#64748B]">
            İncelemek için soldaki listeden bir işlem seçin.
          </div>

          <template v-else>
            <!-- Waterfall Süre Grafiği -->
            <div>
              <div class="flex items-center justify-between mb-3">
                <span class="text-xs font-semibold text-[#0F172A]">
                  Katman Bazlı Waterfall Süre Grafiği ({{ selectedTrace.correlationId }})
                </span>
                <span class="font-mono text-xs font-semibold text-[#0F3D6E]">
                  Toplam: {{ selectedTrace.totalDurationMs }} ms
                </span>
              </div>

              <div class="space-y-2">
                <div
                  v-for="st in selectedTrace.steps"
                  :key="st.step"
                  class="text-xs"
                >
                  <div class="flex items-center justify-between mb-1">
                    <span class="font-medium text-[#334155]">
                      {{ st.step }}. {{ st.layer }}
                      <span class="text-[11px] font-mono text-[#64748B]">({{ st.protocol }})</span>
                    </span>
                    <span class="font-mono tabular-nums font-semibold text-[#0F172A]">{{ st.durationMs }} ms</span>
                  </div>
                  <div class="w-full h-2 rounded bg-[#F1F5F9] overflow-hidden">
                    <div
                      class="h-full rounded bg-[#0F3D6E]"
                      :style="{ width: barWidth(st.durationMs, selectedTrace.totalDurationMs) }"
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Protokol Alt Sekmeleri -->
            <div class="pt-4 border-t border-[#E2E8F0]">
              <div class="flex flex-wrap gap-2 mb-4">
                <button
                  @click="protoTab = 'soap'"
                  :class="tabBtnClass(protoTab === 'soap')"
                >
                  SOAP XML Zarfları &amp; WSDL
                </button>
                <button
                  @click="protoTab = 'grpc'"
                  :class="tabBtnClass(protoTab === 'grpc')"
                >
                  gRPC Protobuf &amp; pricing.proto
                </button>
                <button
                  @click="protoTab = 'external'"
                  :class="tabBtnClass(protoTab === 'external')"
                >
                  Harici API'ler (Frankfurter &amp; Open-Meteo)
                </button>
              </div>

              <!-- SOAP Sekmesi -->
              <div v-if="protoTab === 'soap'" class="space-y-4">
                <div v-if="selectedTrace.soap" class="space-y-4">
                  <div>
                    <div class="text-xs font-semibold text-[#0F172A] mb-1.5">
                      Giden SOAP Request XML Zarfı (lastRequest)
                    </div>
                    <pre class="vf-code">{{ formatXml(selectedTrace.soap.rawRequestXml) }}</pre>
                  </div>
                  <div>
                    <div class="text-xs font-semibold text-[#0F172A] mb-1.5">
                      Gelen SOAP Response XML Zarfı (lastResponse · {{ selectedTrace.soap.latencyMs }} ms)
                    </div>
                    <pre class="vf-code">{{ formatXml(selectedTrace.soap.rawResponseXml) }}</pre>
                  </div>
                </div>
                <div v-else class="text-xs text-[#64748B]">Bu işlemde SOAP çağrısı bulunmuyor.</div>
              </div>

              <!-- gRPC Sekmesi -->
              <div v-if="protoTab === 'grpc'" class="space-y-4">
                <div v-if="selectedTrace.grpc" class="space-y-4">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <div class="text-xs font-semibold text-[#0F172A] mb-1.5">gRPC Request Payload</div>
                      <pre class="vf-code">{{ JSON.stringify(selectedTrace.grpc.requestPayload, null, 2) }}</pre>
                    </div>
                    <div>
                      <div class="text-xs font-semibold text-[#0F172A] mb-1.5">
                        gRPC Protobuf Response ({{ selectedTrace.grpc.latencyMs }} ms)
                      </div>
                      <pre class="vf-code">{{ JSON.stringify(selectedTrace.grpc.rawResponse, null, 2) }}</pre>
                    </div>
                  </div>
                  <div>
                    <div class="text-xs font-semibold text-[#0F172A] mb-1.5">contracts/pricing.proto Sözleşmesi</div>
                    <pre class="vf-code">{{ selectedTrace.grpc.protoContract }}</pre>
                  </div>
                </div>
                <div v-else class="text-xs text-[#64748B]">
                  Bu işlem doğrudan SOAP tarife sorgusu olduğu için gRPC çağrısı içermez. Teklif hesaplama işlemi seçerek gRPC verilerini görebilirsiniz.
                </div>
              </div>

              <!-- Harici API Sekmesi -->
              <div v-if="protoTab === 'external'" class="space-y-4">
                <div v-if="selectedTrace.externalApis" class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <div class="flex items-center justify-between mb-1.5">
                      <span class="text-xs font-semibold text-[#0F172A]">Frankfurter API Ham JSON</span>
                      <span class="font-mono text-[11px] uppercase px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#047857]">
                        {{ selectedTrace.externalApis.frankfurter.source }} · {{ selectedTrace.externalApis.frankfurter.latencyMs }}ms
                      </span>
                    </div>
                    <pre class="vf-code">{{ JSON.stringify(selectedTrace.externalApis.frankfurter.raw, null, 2) }}</pre>
                  </div>
                  <div>
                    <div class="flex items-center justify-between mb-1.5">
                      <span class="text-xs font-semibold text-[#0F172A]">Open-Meteo API Ham JSON</span>
                      <span class="font-mono text-[11px] uppercase px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#047857]">
                        {{ selectedTrace.externalApis.openMeteo.source }} · {{ selectedTrace.externalApis.openMeteo.latencyMs }}ms
                      </span>
                    </div>
                    <pre class="vf-code">{{ JSON.stringify(selectedTrace.externalApis.openMeteo.raw, null, 2) }}</pre>
                  </div>
                </div>
                <div v-else class="text-xs text-[#64748B]">Bu işlemde harici API çağrısı bulunmuyor.</div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { RefreshCw, ExternalLink } from 'lucide-vue-next';
import { fetchHealth, fetchTelemetryTraces } from '../api/client';
import { formatXml } from '../utils/formatters';

const loading = ref(false);
const health = ref(null);
const traces = ref([]);
const selectedTrace = ref(null);
const protoTab = ref('soap');

const serviceCards = computed(() => {
  const s = health.value?.services || {};
  return [
    { key: 'rest', label: 'REST API Gateway (:3000)', info: s.restGateway },
    { key: 'soap', label: 'SOAP Gümrük Servisi (:4001)', info: s.soapCustoms },
    { key: 'grpc', label: 'gRPC Fiyat Motoru (:50051)', info: s.grpcPricing },
    { key: 'db', label: 'SQLite Veritabanı (sql.js)', info: s.sqliteDb },
    { key: 'fx', label: 'Frankfurter Döviz API', info: s.frankfurterApi },
    { key: 'weather', label: 'Open-Meteo Hava API', info: s.openMeteoApi }
  ];
});

const architectureLayers = [
  {
    num: 1,
    title: 'Sunum / Tüketici Katmanı',
    protocol: 'Vue 3 SPA :5173',
    desc: 'Kurumsal lojistik operasyon paneli, Leaflet harita, tarife kıyaslama ve konşimento çıktısı.',
    path: 'frontend/src/views/*.vue'
  },
  {
    num: 2,
    title: 'İş Süreci Orkestrasyonu',
    protocol: 'Orchestrator',
    desc: 'gRPC → SOAP → Harici API → SQLite akışını yönetir, adım bazlı ms ölçer ve telemetri üretir.',
    path: 'services/api-gateway/src/layer2-orchestration/shipmentOrchestrator.js'
  },
  {
    num: 3,
    title: 'Servis & Sözleşme Katmanı',
    protocol: 'REST · SOAP · gRPC',
    desc: 'WSDL tabanlı SOAP sunucusu, Protobuf gRPC sunucusu, REST API uçları ve harici API istemcileri.',
    path: 'contracts/{customs.wsdl,pricing.proto} + layer3-service/'
  },
  {
    num: 4,
    title: 'İş Mantığı (Business Logic)',
    protocol: 'Domain Rules',
    desc: '3 kademeli navlun/desi motoru, GTİP + A.TR + Incoterm vergi kuralları ve hava gecikme riski.',
    path: 'services/*/logic/ + layer4-business-logic/'
  },
  {
    num: 5,
    title: 'Veri Erişim Katmanı',
    protocol: 'SQLite (sql.js)',
    desc: 'Kalıcı kurumsal gönderi deposu, 8 adet başlangıç seed verisi ve CRUD/durum sorguları.',
    path: 'services/api-gateway/src/layer5-data-access/'
  },
  {
    num: 6,
    title: 'Altyapı & Yönetişim',
    protocol: 'Governance',
    desc: 'X-Correlation-Id izleme, yapılandırılmış JSON loglama, telemetri deposu ve canlı sağlık kontrolü.',
    path: 'services/api-gateway/src/layer6-infrastructure/'
  }
];

function barWidth(stepMs, totalMs) {
  const denom = Math.max(1, Number(totalMs) || 1);
  const pct = Math.min(100, Math.max(4, Math.round((Number(stepMs || 0) / denom) * 100)));
  return `${pct}%`;
}

function tabBtnClass(active) {
  return [
    'px-3 py-1.5 rounded-md text-xs font-medium border transition',
    active
      ? 'bg-[#0F3D6E] text-white border-[#0F3D6E]'
      : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
  ];
}

async function loadAll() {
  loading.value = true;
  try {
    const [hRes, tRes] = await Promise.all([fetchHealth(), fetchTelemetryTraces()]);
    health.value = hRes;
    traces.value = tRes.data || [];
    if (traces.value.length > 0 && !selectedTrace.value) {
      selectedTrace.value = traces.value[0];
    }
  } catch (err) {
    console.error('Konsol verileri yüklenemedi:', err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>
