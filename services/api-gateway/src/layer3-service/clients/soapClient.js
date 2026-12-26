/**
 * Katman 3: Servis İstemcisi — SOAP Gümrük İstemcisi
 * WSDL üzerinden gerçek SOAP çağrısı yapar, sonucu ve ham XML zarflarını (lastRequest/lastResponse) döner.
 */

const soap = require('soap');
const config = require('../../layer6-infrastructure/config');

async function calculateCustoms({ countryCode, category, declaredValueUsd, weightKg }) {
  const startedAt = Date.now();
  const client = await soap.createClientAsync(config.soapWsdlUrl);

  const requestArgs = {
    countryCode,
    category,
    declaredValueUsd: Number(declaredValueUsd),
    weightKg: Number(weightKg)
  };

  const [result, rawResponse, _soapHeader, rawRequest] = await client.CalculateCustomsAsync(requestArgs);
  const latencyMs = Date.now() - startedAt;

  const normalized = {
    countryCode: result.countryCode,
    countryName: result.countryName,
    category: result.category,
    dutyRatePercent: Number(result.dutyRatePercent),
    vatRatePercent: Number(result.vatRatePercent),
    dutyAmountUsd: Number(result.dutyAmountUsd),
    vatAmountUsd: Number(result.vatAmountUsd),
    totalTaxUsd: Number(result.totalTaxUsd),
    clearanceStatus: result.clearanceStatus,
    isProhibited: result.isProhibited === true || result.isProhibited === 'true',
    notes: result.notes || ''
  };

  return {
    data: normalized,
    latencyMs,
    wsdlUrl: config.soapWsdlUrl,
    requestPayload: requestArgs,
    lastRequest: client.lastRequest || rawRequest || '',
    lastResponse: client.lastResponse || rawResponse || ''
  };
}

module.exports = {
  calculateCustoms
};
