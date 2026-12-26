<template>
  <div class="space-y-6">
    <!-- 4 Kurumsal KPI Kartı -->
    <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div class="vf-card p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-[#64748B]">Aktif Gönderiler</span>
          <Package class="w-4 h-4 text-[#0F3D6E]" :stroke-width="1.75" />
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {{ summary ? summary.kpis.activeShipmentsCount : '—' }}
          </span>
          <span class="text-xs text-[#64748B]">
            / {{ summary ? summary.kpis.totalShipmentsCount : 0 }} toplam
          </span>
        </div>
        <div class="mt-1.5 text-[11px] text-[#64748B]">Hazırlanan, gümrükte ve transitteki sevkiyatlar</div>
      </div>

      <div class="vf-card p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-[#64748B]">Toplam Navlun Hacmi</span>
          <TrendingUp class="w-4 h-4 text-[#0F3D6E]" :stroke-width="1.75" />
        </div>
        <div class="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
          {{ summary ? formatUsd(summary.kpis.totalFreightUsd) : '—' }}
        </div>
        <div class="mt-1.5 text-xs font-mono tabular-nums text-[#64748B]">
          {{ summary ? formatTry(summary.kpis.totalFreightTry) : '—' }}
        </div>
      </div>

      <div class="vf-card p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-[#64748B]">Ortalama Gümrük Vergisi</span>
          <Landmark class="w-4 h-4 text-[#0F3D6E]" :stroke-width="1.75" />
        </div>
        <div class="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
          {{ summary ? formatUsd(summary.kpis.avgCustomsTaxUsd) : '—' }}
        </div>
        <div class="mt-1.5 text-[11px] text-[#64748B]">Gönderi başına vergi, KDV ve müşavirlik ort.</div>
      </div>

      <div class="vf-card p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-[#64748B]">Hava Kaynaklı Riskli Rotalar</span>
          <CloudRain class="w-4 h-4 text-[#B45309]" :stroke-width="1.75" />
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {{ summary ? summary.kpis.weatherRiskRoutesCount : '—' }}
          </span>
          <span
            class="px-2 py-0.5 text-[11px] font-medium rounded border bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
          >
            Canlı İzleme
          </span>
        </div>
        <div class="mt-1.5 text-[11px] text-[#64748B]">Varış hub'ları rüzgar ve yağış analizi</div>
      </div>
    </section>

    <!-- Orta 2 Kolon: %62 Harita + %38 Operasyon & Hava Riskleri -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Sol (%62 -> 7/12 veya 8/12) Leaflet Canlı Sevkiyat Koridoru Haritası -->
      <div class="lg:col-span-7 xl:col-span-8 vf-card overflow-hidden flex flex-col">
        <div class="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 class="text-sm font-semibold text-[#0F172A]">Canlı Sevkiyat Koridoru Haritası</h2>
            <p class="text-xs text-[#64748B]">
              Çıkış ve varış hub'ları arasındaki aktif rotalar — detay ve canlı hava durumu için rotaya tıklayın
            </p>
          </div>
          <button
            @click="$emit('navigate', 'quote-builder')"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-xs font-medium transition"
          >
            <Plus class="w-3.5 h-3.5" :stroke-width="1.75" />
            <span>Yeni Teklif</span>
          </button>
        </div>
        <div ref="mapContainer" class="w-full h-[380px]"></div>
      </div>

      <!-- Sağ (%38 -> 5/12 veya 4/12) Canlı Operasyon & Varış Hub Hava Durumu -->
      <div class="lg:col-span-5 xl:col-span-4 vf-card flex flex-col">
        <div class="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 class="text-sm font-semibold text-[#0F172A]">Varış Hub Hava &amp; Risk Durumu</h2>
            <p class="text-xs text-[#64748B]">Anlık meteorolojik gecikme değerlendirmesi</p>
          </div>
          <button
            @click="loadSummary"
            class="p-1.5 rounded-md border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B]"
            title="Yenile"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" :stroke-width="1.75" />
          </button>
        </div>

        <div class="divide-y divide-[#E2E8F0] overflow-y-auto max-h-[380px]">
          <div
            v-for="hub in summary?.hubWeatherFeed || []"
            :key="hub.hubCode"
            class="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC]"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs font-semibold text-[#0F3D6E]">{{ hub.hubCode }}</span>
                <span class="text-xs font-medium text-[#0F172A] truncate">{{ hub.city }}, {{ hub.country }}</span>
              </div>
              <div class="mt-0.5 text-[11px] text-[#64748B] truncate">
                {{ hub.condition }} · Rüzgar {{ hub.windSpeedKmh }} km/s
              </div>
            </div>
            <div class="text-right shrink-0">
              <div class="font-mono tabular-nums text-xs font-semibold text-[#0F172A]">
                {{ hub.temperatureC }}°C
              </div>
              <span
                :class="[
                  'inline-block mt-1 px-1.5 py-0.5 text-[10px] font-medium rounded border',
                  riskBadgeClass(hub.delayRisk.riskLevel)
                ]"
              >
                {{ hub.delayRisk.riskLevel }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Alt Tablo: Son 5 Gönderi -->
    <section class="vf-card overflow-hidden">
      <div class="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
        <div>
          <h2 class="text-sm font-semibold text-[#0F172A]">Son Sevkiyatlar</h2>
          <p class="text-xs text-[#64748B]">En son oluşturulan ve aktif takip edilen kurumsal gönderiler</p>
        </div>
        <button
          @click="$emit('navigate', 'shipments')"
          class="inline-flex items-center gap-1 text-xs font-medium text-[#0F3D6E] hover:underline"
        >
          <span>Tümünü Gör</span>
          <ArrowRight class="w-3.5 h-3.5" :stroke-width="1.75" />
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
              <th class="py-3 px-5">Takip Kodu</th>
              <th class="py-3 px-4">Gönderici / Alıcı</th>
              <th class="py-3 px-4">Rota</th>
              <th class="py-3 px-4">GTİP</th>
              <th class="py-3 px-4">Incoterm</th>
              <th class="py-3 px-4 text-right">Toplam Tutar</th>
              <th class="py-3 px-5 text-right">Durum</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E2E8F0] text-xs">
            <tr
              v-for="item in summary?.recentShipments || []"
              :key="item.trackingCode"
              @click="$emit('inspect-shipment', item.trackingCode)"
              class="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
            >
              <td class="py-3.5 px-5 font-mono font-semibold text-[#0F3D6E]">
                {{ item.trackingCode }}
              </td>
              <td class="py-3.5 px-4">
                <div class="font-medium text-[#0F172A]">{{ item.shipperName }}</div>
                <div class="text-[11px] text-[#64748B]">{{ item.consigneeName }}</div>
              </td>
              <td class="py-3.5 px-4 font-mono text-[#0F172A]">
                {{ item.originHub }} → {{ item.destinationHub }}
                <span class="block font-sans text-[11px] text-[#64748B]">{{ item.originCity }} – {{ item.destinationCity }}</span>
              </td>
              <td class="py-3.5 px-4 font-mono text-[#334155]">{{ item.hsCode }}</td>
              <td class="py-3.5 px-4">
                <span class="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] font-mono text-[11px] font-medium">
                  {{ item.incoterm }}
                </span>
              </td>
              <td class="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                {{ formatUsd(item.totalUsd) }}
              </td>
              <td class="py-3.5 px-5 text-right">
                <span
                  :class="[
                    'inline-flex px-2 py-0.5 rounded border text-[11px] font-medium',
                    shipmentStatusBadgeClass(item.status)
                  ]"
                >
                  {{ item.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Package,
  TrendingUp,
  Landmark,
  CloudRain,
  Plus,
  RefreshCw,
  ArrowRight
} from 'lucide-vue-next';
import { fetchDashboardSummary } from '../api/client';
import {
  formatUsd,
  formatTry,
  shipmentStatusBadgeClass,
  riskBadgeClass
} from '../utils/formatters';

defineEmits(['navigate', 'inspect-shipment']);

const summary = ref(null);
const loading = ref(false);
const mapContainer = ref(null);
let mapInstance = null;
let routeLayerGroup = null;

function initMap() {
  if (!mapContainer.value || mapInstance) return;
  mapInstance = L.map(mapContainer.value, {
    center: [44.5, 22.0],
    zoom: 3,
    minZoom: 2,
    zoomControl: true,
    attributionControl: true
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 18
  }).addTo(mapInstance);

  routeLayerGroup = L.layerGroup().addTo(mapInstance);
}

function renderCorridors() {
  if (!mapInstance || !routeLayerGroup || !summary.value) return;
  routeLayerGroup.clearLayers();

  const seenHubs = new Set();

  for (const corridor of summary.value.mapCorridors || []) {
    const start = [corridor.originCoords.lat, corridor.originCoords.lon];
    const end = [corridor.destinationCoords.lat, corridor.destinationCoords.lon];

    const isActive = corridor.status !== 'Teslim Edildi';
    const lineColor = isActive ? '#0F3D6E' : '#94A3B8';

    const weatherText = corridor.weather
      ? `${corridor.weather.temperatureC}°C · ${corridor.weather.condition} (Risk: ${corridor.weather.delayRisk.riskLevel})`
      : 'Hava verisi bekleniyor';

    const popupHtml = `
      <div style="font-size:12px; min-width:200px; color:#0F172A;">
        <div style="font-family:'JetBrains Mono',monospace; font-weight:700; color:#0F3D6E; margin-bottom:4px;">
          ${corridor.trackingCode} · ${corridor.carrierCode}
        </div>
        <div style="font-weight:600;">${corridor.originHub} (${corridor.originCity}) → ${corridor.destinationHub} (${corridor.destinationCity})</div>
        <div style="color:#64748B; margin-top:2px;">${corridor.shipperName} → ${corridor.consigneeName}</div>
        <div style="margin-top:6px; padding-top:6px; border-top:1px solid #E2E8F0;">
          <div><strong>Durum:</strong> ${corridor.status} · <strong>${formatUsd(corridor.totalUsd)}</strong></div>
          <div style="color:#475569; margin-top:2px;"><strong>Varış Hava:</strong> ${weatherText}</div>
        </div>
      </div>
    `;

    L.polyline([start, end], {
      color: lineColor,
      weight: isActive ? 2.2 : 1.4,
      opacity: isActive ? 0.85 : 0.45,
      dashArray: isActive ? null : '5, 6'
    })
      .bindPopup(popupHtml)
      .addTo(routeLayerGroup);

    if (!seenHubs.has(corridor.originHub)) {
      seenHubs.add(corridor.originHub);
      L.circleMarker(start, {
        radius: 5,
        fillColor: '#0F3D6E',
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 1
      })
        .bindTooltip(`${corridor.originHub} — ${corridor.originCity}`, { direction: 'top' })
        .addTo(routeLayerGroup);
    }

    if (!seenHubs.has(corridor.destinationHub)) {
      seenHubs.add(corridor.destinationHub);
      const risk = corridor.weather?.delayRisk?.riskLevel;
      const dotColor = risk === 'YÜKSEK' ? '#B91C1C' : risk === 'ORTA' ? '#B45309' : '#047857';
      L.circleMarker(end, {
        radius: 6,
        fillColor: dotColor,
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 1
      })
        .bindPopup(popupHtml)
        .bindTooltip(`${corridor.destinationHub} — ${corridor.destinationCity}`, { direction: 'top' })
        .addTo(routeLayerGroup);
    }
  }
}

async function loadSummary() {
  loading.value = true;
  try {
    const res = await fetchDashboardSummary();
    summary.value = res.data;
    await nextTick();
    initMap();
    renderCorridors();
  } catch (err) {
    console.error('Dashboard verisi yüklenemedi:', err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadSummary();
});

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }
});
</script>
