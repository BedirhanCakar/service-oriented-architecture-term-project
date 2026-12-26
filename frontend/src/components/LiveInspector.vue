<template>
  <div class="space-y-6">
    <div
      v-if="!inspector"
      class="bg-slate-900/60 border border-dashed border-slate-700 rounded-2xl p-10 text-center"
    >
      <div class="text-3xl mb-3">🔍</div>
      <h3 class="text-base font-semibold text-white">Henüz İzlenecek Bir SOA İsteği Yok</h3>
      <p class="text-sm text-slate-400 mt-1 max-w-lg mx-auto">
        <strong>Kargo & Gümrük Hesaplama</strong> sekmesinden bir hesaplama başlattığınızda,
        X-Correlation-Id, 6 katmanlı geçiş süreleri, ham SOAP XML zarfları ve gRPC Protobuf yükleri burada canlı görünecektir.
      </p>
    </div>

    <template v-else>
      <!-- Üst Özet Çubuğu -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="text-xs text-slate-400">İstek Korelasyon Kimliği (Katman 6 Governance)</div>
          <div class="font-mono text-lg font-bold text-cyan-300">X-Correlation-Id: {{ inspector.correlationId }}</div>
        </div>
        <div class="flex items-center gap-6">
          <div class="text-right">
            <div class="text-xs text-slate-400">Toplam Orkestrasyon Süresi</div>
            <div class="font-mono text-xl font-bold text-emerald-300">{{ inspector.totalOrchestrationMs }} ms</div>
          </div>
          <a
            :href="inspector.soap.wsdlUrl"
            target="_blank"
            rel="noopener"
            class="px-3.5 py-2 rounded-lg bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-500/40 text-fuchsia-200 text-xs font-mono transition"
          >
            WSDL Aç: {{ inspector.soap.wsdlUrl }} ↗
          </a>
        </div>
      </div>

      <!-- 6 Katmanlı Akış Zaman Çizelgesi -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
        <h3 class="text-sm font-semibold text-white mb-4">6 Katmanlı SOA İstek İzleme (Execution Trace)</h3>
        <div class="space-y-2.5">
          <div
            v-for="item in inspector.trace"
            :key="item.step"
            class="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="flex items-start gap-3">
              <span class="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-mono text-xs flex items-center justify-center shrink-0 mt-0.5">
                {{ item.step }}
              </span>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-semibold text-white">{{ item.layer }}</span>
                  <span class="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">{{ item.protocol }}</span>
                  <span
                    :class="[
                      'px-2 py-0.5 rounded text-[10px] font-mono font-semibold',
                      item.status === 'OK' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    ]"
                  >
                    {{ item.status }}
                  </span>
                </div>
                <p class="text-xs text-slate-400 mt-1">{{ item.summary }}</p>
              </div>
            </div>
            <div class="font-mono text-xs text-cyan-300 shrink-0 sm:text-right">
              {{ item.durationMs }} ms
            </div>
          </div>
        </div>
      </div>

      <!-- Protokol Alt Sekmeleri -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
        <div class="flex flex-wrap gap-2 border-b border-slate-800 pb-4 mb-5">
          <button
            @click="activeProtoTab = 'soap'"
            :class="[
              'px-4 py-2 rounded-lg text-xs font-semibold transition',
              activeProtoTab === 'soap'
                ? 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/40'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
            ]"
          >
            SOAP (Ham XML Zarfları & WSDL)
          </button>
          <button
            @click="activeProtoTab = 'grpc'"
            :class="[
              'px-4 py-2 rounded-lg text-xs font-semibold transition',
              activeProtoTab === 'grpc'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
            ]"
          >
            gRPC (pricing.proto & Protobuf Payload)
          </button>
          <button
            @click="activeProtoTab = 'external'"
            :class="[
              'px-4 py-2 rounded-lg text-xs font-semibold transition',
              activeProtoTab === 'external'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
            ]"
          >
            Harici API'ler (Frankfurter & Open-Meteo JSON)
          </button>
        </div>

        <!-- SOAP Sekmesi -->
        <div v-if="activeProtoTab === 'soap'" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="text-slate-300">WSDL Sözleşme Adresi:</span>
            <a :href="inspector.soap.wsdlUrl" target="_blank" class="font-mono text-fuchsia-300 underline">
              {{ inspector.soap.wsdlUrl }}
            </a>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <div class="text-xs font-semibold text-fuchsia-300 mb-2">Giden SOAP Request XML Zarfı (lastRequest)</div>
              <pre class="code-block">{{ formatXml(inspector.soap.rawRequestXml) }}</pre>
            </div>
            <div>
              <div class="text-xs font-semibold text-emerald-300 mb-2">Gelen SOAP Response XML Zarfı (lastResponse)</div>
              <pre class="code-block">{{ formatXml(inspector.soap.rawResponseXml) }}</pre>
            </div>
          </div>
        </div>

        <!-- gRPC Sekmesi -->
        <div v-if="activeProtoTab === 'grpc'" class="space-y-4">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <div class="text-xs font-semibold text-cyan-300 mb-2">gRPC Request Payload ({{ inspector.grpc.endpoint }})</div>
              <pre class="code-block">{{ JSON.stringify(inspector.grpc.requestPayload, null, 2) }}</pre>
            </div>
            <div>
              <div class="text-xs font-semibold text-emerald-300 mb-2">gRPC Protobuf Response</div>
              <pre class="code-block">{{ JSON.stringify(inspector.grpc.rawResponse, null, 2) }}</pre>
            </div>
          </div>
          <div>
            <div class="text-xs font-semibold text-slate-300 mb-2">contracts/pricing.proto Sözleşmesi</div>
            <pre class="code-block">{{ inspector.grpc.protoContract }}</pre>
          </div>
        </div>

        <!-- Harici API Sekmesi -->
        <div v-if="activeProtoTab === 'external'" class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold text-emerald-300">Frankfurter API Ham JSON</span>
              <span class="text-[11px] font-mono text-slate-400">
                source: {{ inspector.externalApis.frankfurter.source }} · {{ inspector.externalApis.frankfurter.latencyMs }}ms
              </span>
            </div>
            <pre class="code-block">{{ JSON.stringify(inspector.externalApis.frankfurter.raw, null, 2) }}</pre>
          </div>
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold text-sky-300">Open-Meteo API Ham JSON</span>
              <span class="text-[11px] font-mono text-slate-400">
                source: {{ inspector.externalApis.openMeteo.source }} · {{ inspector.externalApis.openMeteo.latencyMs }}ms
              </span>
            </div>
            <pre class="code-block">{{ JSON.stringify(inspector.externalApis.openMeteo.raw, null, 2) }}</pre>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue';

defineProps({
  inspector: {
    type: Object,
    default: null
  }
});

const activeProtoTab = ref('soap');

function formatXml(xml) {
  if (!xml) return '<!-- XML verisi yakalanamadı -->';
  try {
    const formatted = xml.replace(/(>)(<)(\/*)/g, '$1\n$2$3');
    let indent = 0;
    return formatted
      .split('\n')
      .map((line) => {
        if (line.match(/^<\/\w/)) indent = Math.max(0, indent - 1);
        const padded = '  '.repeat(indent) + line;
        if (line.match(/^<\w[^>]*[^/]>.*$/) && !line.includes('</')) indent += 1;
        return padded;
      })
      .join('\n');
  } catch {
    return xml;
  }
}
</script>
