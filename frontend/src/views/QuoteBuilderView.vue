<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <!-- Sol Panel (%42 -> 5/12): Gerçekçi Kurumsal Lojistik Formu -->
    <section class="lg:col-span-5 vf-card p-6">
      <div class="flex items-center justify-between pb-4 mb-5 border-b border-[#E2E8F0]">
        <div>
          <h2 class="text-sm font-semibold text-[#0F172A]">Sevkiyat ve Yük Bilgileri</h2>
          <p class="text-xs text-[#64748B] mt-0.5">Navlun tarifeleri ve gümrük vergilerini anlık hesaplayın</p>
        </div>
        <span class="font-mono text-[11px] px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">
          Canlı Desi: {{ liveDesiPreview }} kg
        </span>
      </div>

      <form @submit.prevent="handleCalculate" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Gönderici Firma</label>
            <input v-model="form.shipperName" type="text" required class="vf-input" />
          </div>
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Alıcı Firma</label>
            <input v-model="form.consigneeName" type="text" required class="vf-input" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Çıkış Hub'ı</label>
            <select v-model="form.originHub" class="vf-input">
              <option value="IST">IST — İstanbul Havalimanı</option>
              <option value="ADB">ADB — İzmir Adnan Menderes</option>
              <option value="MER">MER — Mersin Uluslararası Hub</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Varış Hub'ı</label>
            <select v-model="form.destinationHub" class="vf-input">
              <option value="BER">BER — Berlin (Almanya)</option>
              <option value="RTM">RTM — Rotterdam (Hollanda)</option>
              <option value="LHR">LHR — Londra (İngiltere)</option>
              <option value="JFK">JFK — New York (ABD)</option>
              <option value="NRT">NRT — Tokyo (Japonya)</option>
              <option value="AMS">AMS — Amsterdam (Hollanda)</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">GTİP (HS Code) &amp; Eşya Tanımı</label>
          <select v-model="form.hsCode" class="vf-input">
            <option value="8471.30">8471.30 — Elektronik / Bilgisayar &amp; Bilişim</option>
            <option value="6109.10">6109.10 — Tekstil / Hazır Giyim</option>
            <option value="8708.99">8708.99 — Otomotiv Yedek Parça</option>
            <option value="3304.99">3304.99 — Kozmetik &amp; Kişisel Bakım</option>
            <option value="9018.90">9018.90 — Medikal Cihaz &amp; Ekipman</option>
            <option value="1509.10">1509.10 — Gıda / Zeytinyağı</option>
          </select>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Teslim Şekli (Incoterm)</label>
            <div class="grid grid-cols-3 gap-1.5">
              <button
                v-for="term in ['DDP', 'DAP', 'CIF']"
                :key="term"
                type="button"
                @click="form.incoterm = term"
                :class="[
                  'py-2 text-xs font-mono font-semibold rounded-md border transition',
                  form.incoterm === term
                    ? 'bg-[#0F3D6E] text-white border-[#0F3D6E]'
                    : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                ]"
              >
                {{ term }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-[#334155] mb-1">Fatura / Beyan Değeri (USD)</label>
            <input v-model.number="form.declaredValueUsd" type="number" min="1" step="1" required class="vf-input font-mono tabular-nums" />
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div>
            <label class="block text-[11px] font-medium text-[#334155] mb-1">Koli Adedi</label>
            <input v-model.number="form.pieceCount" type="number" min="1" required class="vf-input font-mono tabular-nums" />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-[#334155] mb-1">Ağırlık (kg)</label>
            <input v-model.number="form.weightKg" type="number" min="0.5" step="0.5" required class="vf-input font-mono tabular-nums" />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-[#334155] mb-1">En (cm)</label>
            <input v-model.number="form.lengthCm" type="number" min="1" required class="vf-input font-mono tabular-nums" />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-[#334155] mb-1">Boy (cm)</label>
            <input v-model.number="form.widthCm" type="number" min="1" required class="vf-input font-mono tabular-nums" />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-[#334155] mb-1">Yük. (cm)</label>
            <input v-model.number="form.heightCm" type="number" min="1" required class="vf-input font-mono tabular-nums" />
          </div>
        </div>

        <div v-if="errorMsg" class="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {{ errorMsg }}
        </div>

        <button
          type="submit"
          :disabled="calculating"
          class="w-full py-2.5 px-4 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-medium transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Loader2 v-if="calculating" class="w-4 h-4 animate-spin" :stroke-width="1.75" />
          <Calculator v-else class="w-4 h-4" :stroke-width="1.75" />
          <span>{{ calculating ? 'Tarifeler ve Gümrük Hesaplanıyor...' : 'Navlun & Gümrük Hesapla' }}</span>
        </button>
      </form>
    </section>

    <!-- Sağ Panel (%58 -> 7/12): Teklif Sonuçları & Tarife Karşılaştırma -->
    <section class="lg:col-span-7 space-y-5">
      <!-- İlk açılışta asla boş kesikli kutu değil: Hazır Koridor Rehberi & Hızlı Presetler -->
      <div v-if="!quote" class="space-y-4">
        <div class="vf-card p-6">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h3 class="text-sm font-semibold text-[#0F172A]">Uluslararası Navlun &amp; Gümrük Fiyatlandırma Rehberi</h3>
              <p class="text-xs text-[#64748B] mt-1 leading-relaxed">
                Soldaki formdan sevkiyat bilgilerini girerek Ekonomi, Standart Hava ve Ekspres Öncelikli
                taşıyıcı tarifelerini, A.TR / STA kapsamındaki gümrük vergilerini ve varış havalimanı hava riskini tek ekranda karşılaştırın.
              </p>
            </div>
            <Plane class="w-5 h-5 text-[#0F3D6E] shrink-0" :stroke-width="1.75" />
          </div>

          <div class="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="p-3.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
              <div class="text-xs font-semibold text-[#0F172A]">A.TR Gümrük Birliği</div>
              <p class="text-[11px] text-[#64748B] mt-1">
                Almanya (BER) ve Hollanda (RTM/AMS) rotalarında sanayi ürünlerinde %0 gümrük vergisi otomatik uygulanır.
              </p>
            </div>
            <div class="p-3.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
              <div class="text-xs font-semibold text-[#0F172A]">Hacimsel Ağırlık (Desi)</div>
              <p class="text-[11px] text-[#64748B] mt-1">
                Uluslararası IATA standardı `(En × Boy × Yükseklik / 5000)` ile gerçek ağırlık kıyaslanarak ücretlendirme yapılır.
              </p>
            </div>
            <div class="p-3.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
              <div class="text-xs font-semibold text-[#0F172A]">Canlı Kur &amp; Hava Analizi</div>
              <p class="text-[11px] text-[#64748B] mt-1">
                Tüm kalemler canlı TCMB/ECB kur referansıyla TRY'ye çevrilir ve varış pist hava durumu kontrol edilir.
              </p>
            </div>
          </div>
        </div>

        <div class="vf-card p-5">
          <div class="text-xs font-semibold text-[#0F172A] mb-3">Sık Kullanılan Kurumsal Rotalar (Hızlı Doldur)</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              v-for="preset in presets"
              :key="preset.label"
              @click="applyPreset(preset)"
              class="text-left p-3 rounded-md border border-[#E2E8F0] hover:border-[#0F3D6E] hover:bg-[#F8FAFC] transition"
            >
              <div class="font-mono text-xs font-semibold text-[#0F3D6E]">{{ preset.route }}</div>
              <div class="text-xs font-medium text-[#0F172A] mt-0.5">{{ preset.label }}</div>
              <div class="text-[11px] text-[#64748B] mt-1">GTİP {{ preset.hsCode }} · {{ preset.incoterm }}</div>
            </button>
          </div>
        </div>
      </div>

      <!-- Hesaplama Sonrası Görünüm -->
      <template v-else>
        <!-- Üst Özet + SOA İzini İncele Butonu -->
        <div class="vf-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 text-xs">
            <span class="font-mono font-semibold text-[#0F3D6E]">
              {{ quote.input.originHub }} → {{ quote.input.destinationHub }}
            </span>
            <span class="text-[#CBD5E1]">|</span>
            <span class="text-[#475569]">
              Mesafe: <strong class="font-mono tabular-nums text-[#0F172A]">{{ quote.pricingSummary.distanceKm }} km</strong>
            </span>
            <span class="text-[#CBD5E1]">|</span>
            <span class="text-[#475569]">
              Ücretlendirilebilir: <strong class="font-mono tabular-nums text-[#0F172A]">{{ quote.pricingSummary.chargeableWeightKg }} kg</strong>
            </span>
          </div>
          <button
            @click="traceDrawerOpen = true"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] transition"
          >
            <Activity class="w-3.5 h-3.5 text-[#0F3D6E]" :stroke-width="1.75" />
            <span>SOA İzini İncele</span>
          </button>
        </div>

        <!-- 3 Taşıyıcı Tarife Kartı -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            v-for="tier in quote.tiers"
            :key="tier.tierCode"
            type="button"
            @click="selectedTierCode = tier.tierCode"
            :class="[
              'text-left p-4 rounded-lg border transition relative bg-white',
              selectedTierCode === tier.tierCode
                ? 'border-[#0F3D6E] ring-2 ring-[#0F3D6E]/15'
                : 'border-[#E2E8F0] hover:border-[#94A3B8]'
            ]"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[11px] font-semibold text-[#0F3D6E]">{{ tier.carrierCode }}</span>
              <span
                v-if="tier.recommended"
                class="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
              >
                Önerilen
              </span>
            </div>
            <div class="text-sm font-semibold text-[#0F172A] mt-1">{{ tier.serviceName }}</div>
            <div class="text-xs text-[#64748B] mt-0.5 flex items-center gap-1">
              <Clock class="w-3 h-3" :stroke-width="1.75" />
              <span>{{ tier.transitWindow }}</span>
            </div>
            <div class="mt-3 pt-3 border-t border-[#E2E8F0]">
              <div class="text-[11px] text-[#64748B]">Toplam Maliyet (Navlun + Gümrük)</div>
              <div class="text-lg font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                {{ formatUsd(tier.grandTotalUsd) }}
              </div>
              <div class="text-[11px] font-mono tabular-nums text-[#64748B]">
                {{ formatTry(tier.grandTotalTry) }}
              </div>
            </div>
          </button>
        </div>

        <!-- Kalem Bazlı Maliyet Dökümü -->
        <div v-if="selectedTier" class="vf-card p-5">
          <div class="flex items-center justify-between pb-3 mb-3 border-b border-[#E2E8F0]">
            <h3 class="text-sm font-semibold text-[#0F172A]">
              Kalem Bazlı Maliyet Dökümü ({{ selectedTier.serviceName }} · {{ selectedTier.carrierCode }})
            </h3>
            <span class="text-xs font-mono text-[#64748B]">
              1 USD = {{ quote.exchange.rates.USD_TRY.toFixed(2) }} TRY ({{ quote.exchange.source }})
            </span>
          </div>

          <dl class="space-y-2 text-xs">
            <div class="flex justify-between">
              <dt class="text-[#475569]">Baz Navlun Bedeli</dt>
              <dd class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedTier.baseFreightUsd) }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-[#475569]">Yakıt Ek Ücreti (Fuel Surcharge)</dt>
              <dd class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedTier.fuelSurchargeUsd) }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-[#475569]">Emtia Nakliyat Sigortası</dt>
              <dd class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(selectedTier.insuranceUsd) }}</dd>
            </div>
            <div class="my-2 border-t border-dashed border-[#E2E8F0]"></div>
            <div class="flex justify-between">
              <dt class="text-[#475569]">Gümrük Vergisi (%{{ quote.customs.dutyRatePercent }})</dt>
              <dd class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(quote.customs.dutyAmountUsd) }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-[#475569]">İthalat KDV (%{{ quote.customs.vatRatePercent }})</dt>
              <dd class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(quote.customs.vatAmountUsd) }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-[#475569]">Gümrük Müşavirlik Harcı ({{ quote.input.incoterm }})</dt>
              <dd class="font-mono tabular-nums text-[#0F172A]">{{ formatUsd(quote.customs.brokerageFeeUsd) }}</dd>
            </div>
            <div class="pt-3 mt-3 border-t border-[#E2E8F0] flex items-center justify-between">
              <div>
                <div class="text-sm font-semibold text-[#0F172A]">Genel Toplam</div>
                <div class="text-[11px] text-[#64748B]">{{ quote.customs.taxPayer }}</div>
              </div>
              <div class="text-right">
                <div class="text-xl font-bold font-mono tabular-nums text-[#0F3D6E]">
                  {{ formatUsd(selectedTier.grandTotalUsd) }}
                </div>
                <div class="text-xs font-mono tabular-nums text-[#475569]">
                  {{ formatTry(selectedTier.grandTotalTry) }}
                </div>
              </div>
            </div>
          </dl>
        </div>

        <!-- Gümrük Evrakları & Varış Hava Durumu -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="vf-card p-5">
            <div class="flex items-center justify-between mb-2.5">
              <h4 class="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                <FileCheck2 class="w-4 h-4 text-[#0F3D6E]" :stroke-width="1.75" />
                <span>Gümrük Mevzuatı &amp; Gerekli Belgeler</span>
              </h4>
              <span
                :class="[
                  'px-2 py-0.5 text-[10px] font-semibold rounded border',
                  clearanceBadgeClass(quote.customs.clearanceStatus)
                ]"
              >
                {{ quote.customs.clearanceStatus }}
              </span>
            </div>
            <p class="text-[11px] text-[#475569] leading-relaxed mb-3">{{ quote.customs.notes }}</p>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="doc in quote.customs.requiredDocuments"
                :key="doc"
                class="px-2 py-1 text-[11px] rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155]"
              >
                {{ doc }}
              </span>
            </div>
          </div>

          <div class="vf-card p-5">
            <div class="flex items-center justify-between mb-2.5">
              <h4 class="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                <CloudSun class="w-4 h-4 text-[#0F3D6E]" :stroke-width="1.75" />
                <span>Varış Hub Hava Durumu ({{ quote.weather.hubCode }})</span>
              </h4>
              <span
                :class="[
                  'px-2 py-0.5 text-[10px] font-semibold rounded border',
                  riskBadgeClass(quote.weather.delayRisk.riskLevel)
                ]"
              >
                Risk: {{ quote.weather.delayRisk.riskLevel }}
              </span>
            </div>
            <div class="flex items-baseline gap-3">
              <span class="text-xl font-bold font-mono tabular-nums text-[#0F172A]">
                {{ quote.weather.temperatureC }}°C
              </span>
              <span class="text-xs text-[#475569]">
                {{ quote.weather.condition }} · Rüzgar {{ quote.weather.windSpeedKmh }} km/s
              </span>
            </div>
            <p class="text-[11px] text-[#64748B] mt-2 leading-relaxed">
              {{ quote.weather.delayRisk.reason }}
            </p>
          </div>
        </div>

        <!-- Onay & Konşimento Oluştur Butonu -->
        <div class="flex justify-end">
          <button
            @click="handleConfirmShipment"
            :disabled="confirming"
            class="px-5 py-2.5 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-medium transition inline-flex items-center gap-2 disabled:opacity-60"
          >
            <Loader2 v-if="confirming" class="w-4 h-4 animate-spin" :stroke-width="1.75" />
            <CheckCircle2 v-else class="w-4 h-4" :stroke-width="1.75" />
            <span>{{ confirming ? 'Kaydediliyor...' : 'Gönderiyi Onayla & Konşimento Oluştur' }}</span>
          </button>
        </div>
      </template>
    </section>

    <!-- Yazdırılabilir Konşimento / Proforma Özet Modalı -->
    <div
      v-if="confirmedShipment"
      class="fixed inset-0 z-50 bg-[#0F172A]/50 flex items-center justify-center p-4"
    >
      <div class="bg-white border border-[#E2E8F0] rounded-lg max-w-2xl w-full shadow-xl overflow-hidden">
        <div class="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
          <div>
            <div class="text-xs font-semibold text-[#047857] uppercase tracking-wider">Konşimento Onaylandı</div>
            <h3 class="text-base font-bold text-[#0F172A] font-mono mt-0.5">
              {{ confirmedShipment.trackingCode }}
            </h3>
          </div>
          <button @click="confirmedShipment = null" class="no-print p-1.5 rounded hover:bg-[#E2E8F0]/60 text-[#64748B]">
            <X class="w-4 h-4" :stroke-width="1.75" />
          </button>
        </div>

        <div class="p-6 space-y-5 text-xs">
          <div class="grid grid-cols-2 gap-4 pb-4 border-b border-[#E2E8F0]">
            <div>
              <div class="text-[#64748B] text-[11px]">GÖNDERİCİ (SHIPPER)</div>
              <div class="font-semibold text-[#0F172A] mt-0.5">{{ confirmedShipment.shipperName }}</div>
              <div class="text-[#475569]">{{ confirmedShipment.originHub }} — {{ confirmedShipment.originCity }}</div>
            </div>
            <div>
              <div class="text-[#64748B] text-[11px]">ALICI (CONSIGNEE)</div>
              <div class="font-semibold text-[#0F172A] mt-0.5">{{ confirmedShipment.consigneeName }}</div>
              <div class="text-[#475569]">{{ confirmedShipment.destinationHub }} — {{ confirmedShipment.destinationCity }}, {{ confirmedShipment.destinationCountry }}</div>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-3 bg-[#F8FAFC] p-3.5 rounded-md border border-[#E2E8F0]">
            <div>
              <div class="text-[10px] text-[#64748B]">TAŞIYICI</div>
              <div class="font-mono font-semibold text-[#0F172A]">{{ confirmedShipment.carrierCode }}</div>
            </div>
            <div>
              <div class="text-[10px] text-[#64748B]">GTİP / INCOTERM</div>
              <div class="font-mono font-semibold text-[#0F172A]">{{ confirmedShipment.hsCode }} · {{ confirmedShipment.incoterm }}</div>
            </div>
            <div>
              <div class="text-[10px] text-[#64748B]">AĞIRLIK / KOLİ</div>
              <div class="font-mono font-semibold text-[#0F172A]">{{ confirmedShipment.chargeableWeightKg }} kg · {{ confirmedShipment.pieceCount }} adet</div>
            </div>
            <div>
              <div class="text-[10px] text-[#64748B]">TAHMİNİ SÜRE</div>
              <div class="font-semibold text-[#0F172A]">{{ confirmedShipment.transitWindow }}</div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-2">
            <div>
              <div class="text-[11px] text-[#64748B]">Proforma Genel Toplam</div>
              <div class="font-mono text-lg font-bold text-[#0F3D6E]">
                {{ formatUsd(confirmedShipment.totalUsd) }}
                <span class="text-xs font-normal text-[#64748B]">({{ formatTry(confirmedShipment.totalTry) }})</span>
              </div>
            </div>
            <div class="no-print flex items-center gap-2">
              <button
                @click="printWaybill"
                class="px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] inline-flex items-center gap-1.5"
              >
                <Printer class="w-3.5 h-3.5" :stroke-width="1.75" />
                <span>Yazdır / PDF</span>
              </button>
              <button
                @click="confirmedShipment = null"
                class="px-4 py-2 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-xs font-medium"
              >
                Tamam
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- SOA İzini İncele Yan Çekmecesi (Slide-over Drawer) -->
    <div
      v-if="traceDrawerOpen && quote?.trace"
      class="fixed inset-0 z-50 bg-[#0F172A]/40 flex justify-end"
      @click.self="traceDrawerOpen = false"
    >
      <div class="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-[#E2E8F0] flex flex-col">
        <div class="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h3 class="text-sm font-semibold text-[#0F172A]">İşlem SOA Protokol İzi</h3>
            <div class="font-mono text-xs text-[#64748B] mt-0.5">
              X-Correlation-Id: {{ quote.trace.correlationId }} · {{ quote.trace.totalDurationMs }} ms
            </div>
          </div>
          <button @click="traceDrawerOpen = false" class="p-1.5 rounded hover:bg-[#F1F5F9] text-[#64748B]">
            <X class="w-4 h-4" :stroke-width="1.75" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-6 space-y-5">
          <!-- Katman Süreleri -->
          <div>
            <div class="text-xs font-semibold text-[#0F172A] mb-2.5">Katman Bazlı İcra Süreleri</div>
            <div class="space-y-2">
              <div
                v-for="st in quote.trace.steps"
                :key="st.step"
                class="p-3 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div class="font-medium text-[#0F172A]">{{ st.step }}. {{ st.layer }}</div>
                  <div class="text-[11px] text-[#64748B] mt-0.5">{{ st.summary }}</div>
                </div>
                <span class="font-mono tabular-nums font-semibold text-[#0F3D6E] shrink-0">{{ st.durationMs }} ms</span>
              </div>
            </div>
          </div>

          <!-- SOAP Ham XML -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold text-[#0F172A]">SOAP Request XML Zarfı</span>
              <a :href="quote.trace.soap.wsdlUrl" target="_blank" class="text-[11px] font-mono text-[#0F3D6E] hover:underline">
                {{ quote.trace.soap.wsdlUrl }}
              </a>
            </div>
            <pre class="vf-code">{{ formatXml(quote.trace.soap.rawRequestXml) }}</pre>
          </div>

          <div>
            <div class="text-xs font-semibold text-[#0F172A] mb-2">SOAP Response XML Zarfı</div>
            <pre class="vf-code">{{ formatXml(quote.trace.soap.rawResponseXml) }}</pre>
          </div>

          <!-- gRPC Yanıtı -->
          <div>
            <div class="text-xs font-semibold text-[#0F172A] mb-2">
              gRPC PricingService Yanıtı ({{ quote.trace.grpc.latencyMs }} ms)
            </div>
            <pre class="vf-code">{{ JSON.stringify(quote.trace.grpc.rawResponse, null, 2) }}</pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import {
  Calculator,
  Loader2,
  Plane,
  Activity,
  Clock,
  FileCheck2,
  CloudSun,
  CheckCircle2,
  X,
  Printer
} from 'lucide-vue-next';
import { calculateQuote, createShipment } from '../api/client';
import {
  formatUsd,
  formatTry,
  formatXml,
  clearanceBadgeClass,
  riskBadgeClass
} from '../utils/formatters';

const emit = defineEmits(['shipment-created', 'open-console']);

const form = reactive({
  shipperName: 'Ege Export A.Ş.',
  consigneeName: 'Nordic Tech GmbH',
  originHub: 'IST',
  destinationHub: 'BER',
  hsCode: '8471.30',
  incoterm: 'DDP',
  declaredValueUsd: 12500,
  pieceCount: 4,
  weightKg: 42,
  lengthCm: 50,
  widthCm: 40,
  heightCm: 35
});

const presets = [
  {
    route: 'IST → BER',
    label: 'Elektronik İhracatı (A.TR)',
    originHub: 'IST',
    destinationHub: 'BER',
    hsCode: '8471.30',
    incoterm: 'DDP',
    declaredValueUsd: 14200,
    pieceCount: 4,
    weightKg: 38,
    lengthCm: 50,
    widthCm: 40,
    heightCm: 35,
    consigneeName: 'Nordic Tech GmbH'
  },
  {
    route: 'ADB → LHR',
    label: 'Tekstil Hava Kargo',
    originHub: 'ADB',
    destinationHub: 'LHR',
    hsCode: '6109.10',
    incoterm: 'CIF',
    declaredValueUsd: 11400,
    pieceCount: 12,
    weightKg: 140,
    lengthCm: 60,
    widthCm: 40,
    heightCm: 40,
    consigneeName: 'Thames Apparel UK Ltd.'
  },
  {
    route: 'MER → JFK',
    label: 'Gıda / Zeytinyağı',
    originHub: 'MER',
    destinationHub: 'JFK',
    hsCode: '1509.10',
    incoterm: 'DAP',
    declaredValueUsd: 9800,
    pieceCount: 16,
    weightKg: 210,
    lengthCm: 45,
    widthCm: 35,
    heightCm: 30,
    consigneeName: 'Hudson Fine Foods Inc.'
  }
];

const calculating = ref(false);
const confirming = ref(false);
const errorMsg = ref('');
const quote = ref(null);
const selectedTierCode = ref('standard_air');
const confirmedShipment = ref(null);
const traceDrawerOpen = ref(false);

const liveDesiPreview = computed(() => {
  const desi = ((form.lengthCm * form.widthCm * form.heightCm) / 5000) * (form.pieceCount || 1);
  return Number.isFinite(desi) ? desi.toFixed(1) : '0.0';
});

const selectedTier = computed(() => {
  if (!quote.value) return null;
  return quote.value.tiers.find((t) => t.tierCode === selectedTierCode.value) || quote.value.tiers[0];
});

function applyPreset(p) {
  form.originHub = p.originHub;
  form.destinationHub = p.destinationHub;
  form.hsCode = p.hsCode;
  form.incoterm = p.incoterm;
  form.declaredValueUsd = p.declaredValueUsd;
  form.pieceCount = p.pieceCount;
  form.weightKg = p.weightKg;
  form.lengthCm = p.lengthCm;
  form.widthCm = p.widthCm;
  form.heightCm = p.heightCm;
  form.consigneeName = p.consigneeName;
  handleCalculate();
}

async function handleCalculate() {
  calculating.value = true;
  errorMsg.value = '';
  try {
    const res = await calculateQuote({ ...form });
    quote.value = res.data;
    selectedTierCode.value = 'standard_air';
  } catch (err) {
    const apiErr = err.response?.data?.error;
    errorMsg.value = apiErr
      ? `${apiErr.message}${apiErr.details ? ' — ' + apiErr.details.join(' ') : ''}`
      : 'Teklif servisine erişilemedi. Servislerin çalıştığından emin olun.';
  } finally {
    calculating.value = false;
  }
}

async function handleConfirmShipment() {
  if (!quote.value) return;
  confirming.value = true;
  try {
    const res = await createShipment({
      quote: quote.value,
      selectedTierCode: selectedTierCode.value
    });
    confirmedShipment.value = res.data;
    emit('shipment-created', res.data);
  } catch (err) {
    errorMsg.value = err.response?.data?.error?.message || 'Gönderi kaydedilemedi.';
  } finally {
    confirming.value = false;
  }
}

function printWaybill() {
  window.print();
}
</script>
