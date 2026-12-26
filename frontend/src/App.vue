<template>
  <div class="min-h-screen flex flex-col">
    <!-- Üst Başlık -->
    <header class="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur sticky top-0 z-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-cyan-500/20">
            LS
          </div>
          <div>
            <h1 class="text-lg font-bold tracking-tight text-white">LogiSOA</h1>
            <p class="text-xs text-slate-400">6 Katmanlı Servis Odaklı Mimari (SOA) · Kargo, Gümrük & Kur Orkestrasyonu</p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <span
            v-if="health"
            :class="[
              'px-3 py-1 rounded-full text-xs font-mono font-semibold border flex items-center gap-2',
              health.status === 'UP'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            ]"
          >
            <span class="w-2 h-2 rounded-full" :class="health.status === 'UP' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'"></span>
            Sistem: {{ health.status }}
          </span>
        </div>
      </div>

      <!-- 3 Ana Sekme -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex gap-2 overflow-x-auto pb-3">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition flex items-center gap-2',
            activeTab === tab.id
              ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
              : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200'
          ]"
        >
          <span>{{ tab.icon }}</span>
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.id === 'inspector' && lastQuote"
            class="w-2 h-2 rounded-full bg-cyan-400"
          ></span>
          <span
            v-if="tab.id === 'history'"
            class="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300"
          >
            {{ shipments.length }}
          </span>
        </button>
      </div>
    </header>

    <!-- Ana İçerik -->
    <main class="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
      <QuoteCalculator
        v-show="activeTab === 'calculator'"
        :quote="lastQuote"
        @quote-created="handleQuoteCreated"
        @open-inspector="activeTab = 'inspector'"
      />

      <LiveInspector
        v-show="activeTab === 'inspector'"
        :inspector="lastQuote?.inspector || null"
      />

      <HistoryAndHealth
        v-show="activeTab === 'history'"
        :health="health"
        :shipments="shipments"
        @refresh-all="loadInitialData"
        @delete-shipment="handleDeleteShipment"
      />
    </main>

    <footer class="border-t border-slate-800/70 py-4 text-center text-xs text-slate-500">
      LogiSOA — Servis Odaklı Mimari (SOA) Dönem Projesi · REST (:3000) · SOAP/WSDL (:4001) · gRPC/Protobuf (:50051) · Vue 3 (:5173)
    </footer>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import QuoteCalculator from './components/QuoteCalculator.vue';
import LiveInspector from './components/LiveInspector.vue';
import HistoryAndHealth from './components/HistoryAndHealth.vue';
import { deleteShipment, fetchHealth, fetchShipments } from './api/client';

const activeTab = ref('calculator');
const lastQuote = ref(null);
const health = ref(null);
const shipments = ref([]);

const tabs = [
  { id: 'calculator', icon: '🧮', label: 'Kargo & Gümrük Hesaplama' },
  { id: 'inspector', icon: '📡', label: 'Canlı SOA Protokol İzleyici' },
  { id: 'history', icon: '🗄️', label: 'Geçmiş Gönderiler & Sistem Sağlığı' }
];

async function loadInitialData() {
  try {
    const [healthRes, shipmentsRes] = await Promise.all([fetchHealth(), fetchShipments()]);
    health.value = healthRes;
    shipments.value = shipmentsRes.data || [];
  } catch (err) {
    console.error('Başlangıç verileri yüklenemedi:', err);
  }
}

function handleQuoteCreated(quoteData) {
  lastQuote.value = quoteData;
  loadInitialData();
}

async function handleDeleteShipment(id) {
  try {
    await deleteShipment(id);
    shipments.value = shipments.value.filter((item) => item.id !== id);
  } catch (err) {
    console.error('Gönderi silinemedi:', err);
  }
}

onMounted(() => {
  loadInitialData();
});
</script>
