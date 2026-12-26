/**
 * Katman 3: Servis İstemcisi — SOAP Gümrük & Tarife İstemcisi
 * Gerçek WSDL üzerinden SOAP çağrısı yapar ve lastRequest/lastResponse XML zarflarını yakalar.
 */

const soap = require('soap');
const config = require('../../layer6-infrastructure/config');

async function calculateCustoms({ countryCode, hsCode, incoterm, declaredValueUsd, weightKg }) {
  const startedAt = Date.now();
  const client = await soap.createClientAsync(config.soapWsdlUrl);

  const requestArgs = {
    countryCode,
    hsCode,
    incoterm,
    declaredValueUsd: Number(declaredValueUsd),
    weightKg: Number(weightKg)
  };

  const [result, rawResponse, _soapHeader, rawRequest] = await client.CalculateCustomsAsync(requestArgs);
  const latencyMs = Date.now() - startedAt;

  const docs = String(result.requiredDocumentsCsv || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const normalized = {
    countryCode: result.countryCode,
    countryName: result.countryName,
    hsCode: result.hsCode,
    hsDescription: result.hsDescription,
    incoterm: result.incoterm,
    dutyRatePercent: Number(result.dutyRatePercent),
    vatRatePercent: Number(result.vatRatePercent),
    dutyAmountUsd: Number(result.dutyAmountUsd),
    vatAmountUsd: Number(result.vatAmountUsd),
    brokerageFeeUsd: Number(result.brokerageFeeUsd),
    totalTaxUsd: Number(result.totalTaxUsd),
    taxPayer: result.taxPayer || '',
    requiredDocuments: docs,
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
