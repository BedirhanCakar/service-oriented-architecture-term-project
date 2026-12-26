/**
 * Katman 6: Altyapı ve Yönetişim (Infrastructure & Governance Layer)
 * Son 15 SOA işleminin Correlation ID, katman süreleri (waterfall),
 * ham SOAP XML zarfları, gRPC payload ve harici API yanıtlarını bellekte tutar.
 */

const MAX_TRACES = 15;
const traces = [];

function recordTrace(traceRecord) {
  traces.unshift({
    ...traceRecord,
    recordedAt: traceRecord.recordedAt || new Date().toISOString()
  });
  if (traces.length > MAX_TRACES) {
    traces.length = MAX_TRACES;
  }
}

function getTraces() {
  return traces;
}

module.exports = {
  recordTrace,
  getTraces
};
