<template>
  <div class="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
    <!-- Sol Dikey Menü (248px, sabit) -->
    <aside class="no-print w-[248px] shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col fixed inset-y-0 left-0 z-30">
      <!-- Geometrik SVG Logo -->
      <div class="h-[60px] px-5 border-b border-[#E2E8F0] flex items-center gap-3">
        <svg class="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="32" height="32" rx="7" fill="#0F3D6E" />
          <path d="M8 10L16 23L24 10" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M12.5 10L16 15.8L19.5 10" stroke="#93C5FD" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div class="leading-tight">
          <div class="text-[15px] font-bold tracking-tight text-[#0F172A]">Vektor Freight</div>
          <div class="text-[11px] font-medium text-[#64748B]">Enterprise Logistics</div>
        </div>
      </div>

      <!-- Navigasyon Grupları -->
      <nav class="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
        <div>
          <div class="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Operasyon
          </div>
          <div class="space-y-1">
            <button
              v-for="item in operationNav"
              :key="item.id"
              @click="activePage = item.id"
              :class="[
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors',
                activePage === item.id
                  ? 'bg-[#0F3D6E] text-white'
                  : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
              ]"
            >
              <component :is="item.icon" class="w-4 h-4 shrink-0" :stroke-width="1.75" />
              <span>{{ item.label }}</span>
            </button>
          </div>
        </div>

        <div>
          <div class="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Mimari &amp; Sistem
          </div>
          <div class="space-y-1">
            <button
              @click="activePage = 'soa-console'"
              :class="[
                'w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-medium transition-colors',
                activePage === 'soa-console'
                  ? 'bg-[#0F3D6E] text-white'
                  : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
              ]"
            >
              <span class="flex items-center gap-2.5">
                <Network class="w-4 h-4 shrink-0" :stroke-width="1.75" />
                <span>SOA &amp; Entegrasyon Konsolu</span>
              </span>
            </button>
          </div>
        </div>
      </nav>

      <!-- Alt Sistem Özeti -->
      <div class="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC]/70">
        <div class="flex items-center justify-between text-xs">
          <span class="text-[#64748B] font-medium">Sistem Durumu</span>
          <span
            :class="[
              'inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold',
              systemStatus === 'UP' ? 'text-[#047857]' : 'text-[#B45309]'
            ]"
          >
            <span
              class="w-1.5 h-1.5 rounded-full"
              :class="systemStatus === 'UP' ? 'bg-[#047857]' : 'bg-[#B45309]'"
            ></span>
            {{ systemStatus }}
          </span>
        </div>
        <div class="mt-1 text-[11px] text-[#64748B] font-mono">
          REST · SOAP · gRPC · SQLite
        </div>
      </div>
    </aside>

    <!-- Ana Sağ Alan -->
    <div class="flex-1 pl-[248px] flex flex-col min-w-0">
      <!-- Üst Bar (60px, beyaz, alt çizgili) -->
      <header class="no-print h-[60px] bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div class="flex items-center gap-3 min-w-0">
          <h1 class="text-[16px] font-semibold text-[#0F172A] truncate">{{ currentPageTitle }}</h1>
        </div>

        <div class="flex items-center gap-4">
          <!-- Canlı Döviz Bandı (Frankfurter API) -->
          <div
            v-if="liveRates"
            class="hidden xl:flex items-center gap-3 px-3 py-1.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
          >
            <span class="flex items-center gap-1 text-[#64748B]">
              <DollarSign class="w-3.5 h-3.5" :stroke-width="1.75" />
              <span>USD/TRY</span>
              <strong class="font-mono tabular-nums text-[#0F172A]">{{ liveRates.rates.USD_TRY.toFixed(2) }}</strong>
            </span>
            <span class="w-px h-3.5 bg-[#E2E8F0]"></span>
            <span class="flex items-center gap-1 text-[#64748B]">
              <span>EUR/TRY</span>
              <strong class="font-mono tabular-nums text-[#0F172A]">{{ liveRates.rates.EUR_TRY.toFixed(2) }}</strong>
            </span>
            <span
              :class="[
                'px-1.5 py-0.5 rounded text-[10px] font-mono uppercase font-medium',
                liveRates.source === 'live'
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#FFFBEB] text-[#B45309]'
              ]"
            >
              {{ liveRates.source }}
            </span>
          </div>

          <!-- Hızlı Takip Kodu Arama -->
          <form @submit.prevent="handleQuickSearch" class="relative hidden md:block">
            <Search class="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" :stroke-width="1.75" />
            <input
              v-model="quickSearch"
              type="text"
              placeholder="Takip kodu ara (VK-2026-...)"
              class="w-56 pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#0F3D6E]"
            />
          </form>

          <!-- Kurumsal Hesap Profili -->
          <div class="flex items-center gap-2.5 pl-3 border-l border-[#E2E8F0]">
            <div class="w-8 h-8 rounded-md bg-[#0F3D6E]/10 text-[#0F3D6E] flex items-center justify-center text-xs font-semibold">
              EE
            </div>
            <div class="hidden sm:block leading-tight">
              <div class="text-xs font-semibold text-[#0F172A]">Ege Export A.Ş.</div>
              <div class="text-[11px] text-[#64748B]">Kurumsal İhracat</div>
            </div>
          </div>
        </div>
      </header>

      <!-- Sayfa İçeriği -->
      <main class="flex-1 p-6 max-w-[1440px] w-full mx-auto">
        <DashboardView
          v-if="activePage === 'dashboard'"
          @navigate="activePage = $event"
          @inspect-shipment="openShipmentFromSearch"
        />

        <QuoteBuilderView
          v-else-if="activePage === 'quote-builder'"
          @shipment-created="handleShipmentCreated"
          @open-console="activePage = 'soa-console'"
        />

        <ShipmentsView
          v-else-if="activePage === 'shipments'"
          :initial-search="shipmentSearchFilter"
          @clear-initial-search="shipmentSearchFilter = ''"
        />

        <CustomsLookupView
          v-else-if="activePage === 'customs-lookup'"
          @open-console="activePage = 'soa-console'"
        />

        <SoaConsoleView
          v-else-if="activePage === 'soa-console'"
        />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import {
  LayoutDashboard,
  FilePlus2,
  PackageSearch,
  Scale,
  Network,
  Search,
  DollarSign
} from 'lucide-vue-next';
import { fetchHealth, fetchLiveRates } from './api/client';
import DashboardView from './views/DashboardView.vue';
import QuoteBuilderView from './views/QuoteBuilderView.vue';
import ShipmentsView from './views/ShipmentsView.vue';
import CustomsLookupView from './views/CustomsLookupView.vue';
import SoaConsoleView from './views/SoaConsoleView.vue';

const activePage = ref('dashboard');
const liveRates = ref(null);
const systemStatus = ref('UP');
const quickSearch = ref('');
const shipmentSearchFilter = ref('');

const operationNav = [
  { id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'quote-builder', label: 'Teklif & Gönderi Oluştur', icon: FilePlus2 },
  { id: 'shipments', label: 'Gönderiler & Takip', icon: PackageSearch },
  { id: 'customs-lookup', label: 'Gümrük Tarife Sorgula', icon: Scale }
];

const pageTitles = {
  dashboard: 'Operasyon Genel Bakış',
  'quote-builder': 'Navlun Teklifi & Gönderi Oluştur',
  shipments: 'Gönderiler & Sevkiyat Takibi',
  'customs-lookup': 'Gümrük Tarife & GTİP Sorgulama',
  'soa-console': 'SOA & Entegrasyon Konsolu'
};

const currentPageTitle = computed(() => pageTitles[activePage.value] || 'Vektor Freight');

function handleQuickSearch() {
  if (!quickSearch.value.trim()) return;
  shipmentSearchFilter.value = quickSearch.value.trim();
  activePage.value = 'shipments';
}

function openShipmentFromSearch(trackingCode) {
  shipmentSearchFilter.value = trackingCode;
  activePage.value = 'shipments';
}

function handleShipmentCreated() {
  // Teklif onaylandıktan sonra gerekirse canlı veriler güncellenebilir
}

async function loadHeaderData() {
  try {
    const [ratesRes, healthRes] = await Promise.all([fetchLiveRates(), fetchHealth()]);
    liveRates.value = ratesRes.data;
    systemStatus.value = healthRes.status || 'UP';
  } catch {
    systemStatus.value = 'DEGRADED';
  }
}

onMounted(() => {
  loadHeaderData();
});
</script>
