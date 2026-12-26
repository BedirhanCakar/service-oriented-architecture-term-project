<template>
  <div class="space-y-5">
    <!-- Filtre & Arama Çubuğu -->
    <div class="vf-card p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="st in statuses"
          :key="st"
          @click="statusFilter = st; loadShipments()"
          :class="[
            'px-3 py-1.5 rounded-md text-xs font-medium transition border',
            statusFilter === st
              ? 'bg-[#0F3D6E] text-white border-[#0F3D6E]'
              : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
          ]"
        >
          {{ st }}
        </button>
      </div>

      <div class="flex items-center gap-2">
        <div class="relative">
          <Search class="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" :stroke-width="1.75" />
          <input
            v-model="searchQuery"
            @input="loadShipments"
            type="text"
            placeholder="Takip kodu, firma veya GTİP..."
            class="pl-8 pr-3 py-1.5 w-64 text-xs bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0F3D6E]"
          />
        </div>
        <button
          @click="loadShipments"
          class="p-1.5 rounded-md border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B]"
          title="Listeyi Yenile"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" :stroke-width="1.75" />
        </button>
      </div>
    </div>

    <!-- Kurumsal Gönderi Tablosu -->
    <div class="vf-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
              <th class="py-3 px-5 cursor-pointer select-none" @click="toggleSort('trackingCode')">
                <span class="inline-flex items-center gap-1">
                  Takip Kodu
                  <ArrowUpDown class="w-3 h-3" :stroke-width="1.75" />
                </span>
              </th>
              <th class="py-3 px-4">Gönderici / Alıcı</th>
              <th class="py-3 px-4">Rota &amp; Taşıyıcı</th>
              <th class="py-3 px-4">GTİP / Incoterm</th>
              <th class="py-3 px-4 text-right cursor-pointer select-none" @click="toggleSort('totalUsd')">
                <span class="inline-flex items-center gap-1">
                  Toplam Tutar
                  <ArrowUpDown class="w-3 h-3" :stroke-width="1.75" />
                </span>
              </th>
              <th class="py-3 px-4">Durum</th>
              <th class="py-3 px-5 text-right cursor-pointer select-none" @click="toggleSort('createdAt')">
                <span class="inline-flex items-center gap-1">
                  Tarih
                  <ArrowUpDown class="w-3 h-3" :stroke-width="1.75" />
                </span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E2E8F0] text-xs">
            <tr v-if="sortedShipments.length === 0">
              <td colspan="7" class="py-10 text-center text-[#64748B]">
                Seçili filtre kriterlerine uygun gönderi kaydı bulunamadı.
              </td>
            </tr>
            <tr
              v-for="item in sortedShipments"
              :key="item.trackingCode"
              @click="selectedShipment = item"
              class="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
            >
              <td class="py-3.5 px-5 font-mono font-semibold text-[#0F3D6E]">
                {{ item.trackingCode }}
              </td>
              <td class="py-3.5 px-4">
                <div class="font-medium text-[#0F172A]">{{ item.shipperName }}</div>
                <div class="text-[11px] text-[#64748B]">{{ item.consigneeName }}</div>
              </td>
              <td class="py-3.5 px-4">
                <div class="font-mono text-[#0F172A]">
                  {{ item.originHub }} → {{ item.destinationHub }}
                  <span class="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">{{ item.carrierCode }}</span>
                </div>
                <div class="text-[11px] text-[#64748B]">{{ item.originCity }} – {{ item.destinationCity }}</div>
              </td>
              <td class="py-3.5 px-4 font-mono">
                <span class="text-[#0F172A]">{{ item.hsCode }}</span>
                <span class="ml-1.5 text-[11px] text-[#64748B]">{{ item.incoterm }}</span>
              </td>
              <td class="py-3.5 px-4 text-right font-mono tabular-nums">
                <div class="font-semibold text-[#0F172A]">{{ formatUsd(item.totalUsd) }}</div>
                <div class="text-[11px] text-[#64748B]">{{ formatTry(item.totalTry) }}</div>
              </td>
              <td class="py-3.5 px-4">
                <span
                  :class="[
                    'inline-flex px-2 py-0.5 rounded border text-[11px] font-medium',
                    shipmentStatusBadgeClass(item.status)
                  ]"
                >
                  {{ item.status }}
                </span>
              </td>
              <td class="py-3.5 px-5 text-right text-[11px] text-[#64748B] tabular-nums">
                {{ formatDateTime(item.createdAt) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Sağdan Açılan Gönderi Detay Çekmecesi (Slide-over Drawer) -->
    <div
      v-if="selectedShipment"
      class="fixed inset-0 z-50 bg-[#0F172A]/40 flex justify-end"
      @click.self="selectedShipment = null"
    >
      <div class="bg-white w-full max-w-lg h-full shadow-2xl border-l border-[#E2E8F0] flex flex-col">
        <div class="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-mono text-base font-bold text-[#0F3D6E]">{{ selectedShipment.trackingCode }}</span>
              <span
                :class="[
                  'px-2 py-0.5 rounded border text-[11px] font-medium',
                  shipmentStatusBadgeClass(selectedShipment.status)
                ]"
              >
                {{ selectedShipment.status }}
              </span>
            </div>
            <div class="text-xs text-[#64748B] mt-0.5">
              {{ selectedShipment.originHub }} ({{ selectedShipment.originCity }}) → {{ selectedShipment.destinationHub }} ({{ selectedShipment.destinationCity }})
            </div>
          </div>
          <button @click="selectedShipment = null" class="p-1.5 rounded hover:bg-[#F1F5F9] text-[#64748B]">
            <X class="w-4 h-4" :stroke-width="1.75" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          <!-- Durum Güncelleme (PATCH) -->
          <div class="p-4 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
            <div class="font-semibold text-[#0F172A] mb-2">Operasyon Durumunu Güncelle</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                v-for="st in ['Hazırlanıyor', 'Gümrükte', 'Transitte', 'Teslim Edildi']"
                :key="st"
                @click="handleStatusUpdate(selectedShipment.trackingCode, st)"
                :disabled="updatingStatus"
                :class="[
                  'py-1.5 px-2 rounded text-[11px] font-medium border transition',
                  selectedShipment.status === st
                    ? 'bg-[#0F3D6E] text-white border-[#0F3D6E]'
                    : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                ]"
              >
                {{ st }}
              </button>
            </div>
          </div>

          <!-- Sevkiyat Zaman Çizelgesi -->
          <div>
            <div class="font-semibold text-[#0F172A] mb-3">Sevkiyat Zaman Çizelgesi</div>
            <ol class="space-y-3 border-l-2 border-[#E2E8F0] ml-2 pl-4">
              <li
                v-for="(step, idx) in computedTimeline"
                :key="idx"
                class="relative"
              >
                <span
                  :class="[
                    'w-2.5 h-2.5 rounded-full absolute -left-[21px] top-1 border-2 border-white',
                    step.done ? 'bg-[#0F3D6E]' : 'bg-[#CBD5E1]'
                  ]"
                ></span>
                <div :class="step.done ? 'font-medium text-[#0F172A]' : 'text-[#94A3B8]'">
                  {{ step.label }}
                </div>
                <div class="text-[11px] text-[#64748B]">{{ step.desc }}</div>
              </li>
            </ol>
          </div>

          <!-- Taraflar & Yük Bilgileri -->
          <div class="grid grid-cols-2 gap-3 p-4 rounded-md border border-[#E2E8F0]">
            <div>
              <div class="text-[10px] text-[#64748B] uppercase">Gönderici</div>
              <div class="font-medium text-[#0F172A] mt-0.5">{{ selectedShipment.shipperName }}</div>
            </div>
            <div>
              <div class="text-[10px] text-[#64748B] uppercase">Alıcı</div>
              <div class="font-medium text-[#0F172A] mt-0.5">{{ selectedShipment.consigneeName }}</div>
            </div>
            <div>
              <div class="text-[10px] text-[#64748B] uppercase">GTİP / Incoterm</div>
              <div class="font-mono text-[#0F172A] mt-0.5">{{ selectedShipment.hsCode }} · {{ selectedShipment.incoterm }}</div>
            </div>
            <div>
              <div class="text-[10px] text-[#64748B] uppercase">Ağırlık / Koli</div>
              <div class="font-mono text-[#0F172A] mt-0.5">{{ selectedShipment.chargeableWeightKg }} kg · {{ selectedShipment.pieceCount }} adet</div>
            </div>
          </div>

          <!-- Maliyet Kırılımı -->
          <div class="p-4 rounded-md border border-[#E2E8F0] space-y-2">
            <div class="font-semibold text-[#0F172A] pb-2 border-b border-[#E2E8F0]">Maliyet Kırılımı</div>
            <div class="flex justify-between">
              <span class="text-[#64748B]">Baz Navlun ({{ selectedShipment.serviceName }})</span>
              <span class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedShipment.freightCostUsd) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#64748B]">Yakıt Ek Ücreti</span>
              <span class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedShipment.fuelSurchargeUsd) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#64748B]">Sigorta</span>
              <span class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedShipment.insuranceUsd) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#64748B]">Gümrük Vergisi, KDV &amp; Müşavirlik</span>
              <span class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedShipment.customsTaxUsd) }}</span>
            </div>
            <div class="flex justify-between pt-2 border-t border-[#E2E8F0] font-semibold text-sm">
              <span class="text-[#0F172A]">Genel Toplam</span>
              <span class="font-mono tabular-nums text-[#0F3D6E]">{{ formatUsd(selectedShipment.totalUsd) }}</span>
            </div>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
          <span class="font-mono text-[11px] text-[#64748B]">{{ selectedShipment.correlationId }}</span>
          <button
            @click="handleDelete(selectedShipment.trackingCode)"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-medium transition"
          >
            <Trash2 class="w-3.5 h-3.5" :stroke-width="1.75" />
            <span>Kaydı Sil</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { Search, RefreshCw, ArrowUpDown, X, Trash2 } from 'lucide-vue-next';
import { deleteShipment, fetchShipments, updateShipmentStatus } from '../api/client';
import {
  formatUsd,
  formatTry,
  formatDateTime,
  shipmentStatusBadgeClass
} from '../utils/formatters';

const props = defineProps({
  initialSearch: { type: String, default: '' }
});

const emit = defineEmits(['clear-initial-search']);

const statuses = ['Tümü', 'Hazırlanıyor', 'Gümrükte', 'Transitte', 'Teslim Edildi'];
const statusFilter = ref('Tümü');
const searchQuery = ref(props.initialSearch || '');
const shipments = ref([]);
const loading = ref(false);
const selectedShipment = ref(null);
const updatingStatus = ref(false);
const sortField = ref('createdAt');
const sortDir = ref('desc');

watch(
  () => props.initialSearch,
  (val) => {
    if (val) {
      searchQuery.value = val;
      loadShipments();
      emit('clear-initial-search');
    }
  }
);

const sortedShipments = computed(() => {
  const list = [...shipments.value];
  list.sort((a, b) => {
    let va = a[sortField.value];
    let vb = b[sortField.value];
    if (typeof va === 'number' && typeof vb === 'number') {
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    return sortDir.value === 'asc'
      ? String(va).localeCompare(String(vb))
      : String(vb).localeCompare(String(va));
  });
  return list;
});

const computedTimeline = computed(() => {
  if (!selectedShipment.value) return [];
  const st = selectedShipment.value.status;
  const order = ['Hazırlanıyor', 'Gümrükte', 'Transitte', 'Teslim Edildi'];
  const idx = order.indexOf(st);
  return [
    { label: 'Konşimento ve Rezervasyon Onaylandı', desc: formatDateTime(selectedShipment.value.createdAt), done: true },
    { label: `Çıkış Hub Kabulü (${selectedShipment.value.originHub})`, desc: 'Ağırlık ve hacim doğrulandı', done: idx >= 1 },
    { label: 'Gümrük Beyannamesi & Vergi İşlemleri', desc: `GTİP ${selectedShipment.value.hsCode} · ${selectedShipment.value.incoterm}`, done: idx >= 1 },
    { label: `Uluslararası Taşıma (${selectedShipment.value.carrierCode})`, desc: `${selectedShipment.value.originHub} → ${selectedShipment.value.destinationHub}`, done: idx >= 2 },
    { label: `Alıcı Teslimatı (${selectedShipment.value.destinationCity})`, desc: selectedShipment.value.consigneeName, done: idx >= 3 }
  ];
});

function toggleSort(field) {
  if (sortField.value === field) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortField.value = field;
    sortDir.value = 'desc';
  }
}

async function loadShipments() {
  loading.value = true;
  try {
    const res = await fetchShipments({
      status: statusFilter.value,
      search: searchQuery.value
    });
    shipments.value = res.data || [];
    if (searchQuery.value && shipments.value.length === 1) {
      selectedShipment.value = shipments.value[0];
    }
  } catch (err) {
    console.error('Gönderiler yüklenemedi:', err);
  } finally {
    loading.value = false;
  }
}

async function handleStatusUpdate(trackingCode, newStatus) {
  updatingStatus.value = true;
  try {
    const res = await updateShipmentStatus(trackingCode, newStatus);
    selectedShipment.value = res.data;
    const i = shipments.value.findIndex((s) => s.trackingCode === trackingCode);
    if (i !== -1) shipments.value[i] = res.data;
  } catch (err) {
    console.error('Durum güncellenemedi:', err);
  } finally {
    updatingStatus.value = false;
  }
}

async function handleDelete(trackingCode) {
  try {
    await deleteShipment(trackingCode);
    shipments.value = shipments.value.filter((s) => s.trackingCode !== trackingCode);
    selectedShipment.value = null;
  } catch (err) {
    console.error('Silme hatası:', err);
  }
}

onMounted(() => {
  loadShipments();
});
</script>
