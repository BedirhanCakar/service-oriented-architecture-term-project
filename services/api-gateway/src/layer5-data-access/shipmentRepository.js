/**
 * Katman 5: Veri Erişim Katmanı (Data Access Layer)
 * Vektor Freight Gönderi CRUD & Durum Güncelleme Repository.
 */

const config = require('../layer6-infrastructure/config');
const { getDb, saveDatabase } = require('./database');

function mapRow(row) {
  let details = null;
  try {
    details = row.payload_json ? JSON.parse(row.payload_json) : null;
  } catch {
    details = null;
  }

  const originInfo = config.originHubs[row.origin_hub] || { code: row.origin_hub, city: row.origin_hub, lat: 41.0, lon: 29.0 };
  const destInfo = config.destinationHubs[row.destination_hub] || { code: row.destination_hub, city: row.destination_hub, country: '', lat: 52.0, lon: 13.0 };

  return {
    id: row.id,
    trackingCode: row.tracking_code,
    correlationId: row.correlation_id,
    shipperName: row.shipper_name,
    consigneeName: row.consignee_name,
    originHub: row.origin_hub,
    originCity: originInfo.city,
    originCoords: { lat: originInfo.lat, lon: originInfo.lon },
    destinationHub: row.destination_hub,
    destinationCity: destInfo.city,
    destinationCountry: destInfo.country,
    destinationCountryCode: destInfo.countryCode,
    destinationCoords: { lat: destInfo.lat, lon: destInfo.lon },
    hsCode: row.hs_code,
    incoterm: row.incoterm,
    serviceTier: row.service_tier,
    serviceName: row.service_name,
    carrierCode: row.carrier_code,
    pieceCount: row.piece_count,
    weightKg: row.weight_kg,
    chargeableWeightKg: row.chargeable_weight_kg,
    declaredValueUsd: row.declared_value_usd,
    freightCostUsd: row.freight_cost_usd,
    fuelSurchargeUsd: row.fuel_surcharge_usd,
    insuranceUsd: row.insurance_usd,
    customsTaxUsd: row.customs_tax_usd,
    totalUsd: row.total_usd,
    totalTry: row.total_try,
    usdTryRate: row.usd_try_rate,
    transitWindow: row.transit_window,
    status: row.status,
    clearanceStatus: row.clearance_status,
    delayRiskLevel: row.delay_risk_level,
    createdAt: row.created_at,
    details
  };
}

async function createShipment(record) {
  const db = await getDb();
  const stmt = db.prepare(`
    INSERT INTO shipments (
      id, tracking_code, correlation_id, shipper_name, consignee_name,
      origin_hub, destination_hub, hs_code, incoterm, service_tier,
      service_name, carrier_code, piece_count, weight_kg, chargeable_weight_kg,
      declared_value_usd, freight_cost_usd, fuel_surcharge_usd, insurance_usd,
      customs_tax_usd, total_usd, total_try, usd_try_rate, transit_window,
      status, clearance_status, delay_risk_level, payload_json, created_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    )
  `);

  stmt.run([
    record.trackingCode,
    record.trackingCode,
    record.correlationId,
    record.shipperName,
    record.consigneeName,
    record.originHub,
    record.destinationHub,
    record.hsCode,
    record.incoterm,
    record.serviceTier,
    record.serviceName,
    record.carrierCode,
    record.pieceCount,
    record.weightKg,
    record.chargeableWeightKg,
    record.declaredValueUsd,
    record.freightCostUsd,
    record.fuelSurchargeUsd,
    record.insuranceUsd,
    record.customsTaxUsd,
    record.totalUsd,
    record.totalTry,
    record.usdTryRate,
    record.transitWindow,
    record.status || 'Hazırlanıyor',
    record.clearanceStatus,
    record.delayRiskLevel,
    JSON.stringify(record.details || {}),
    record.createdAt
  ]);
  stmt.free();

  saveDatabase();
  return findById(record.trackingCode);
}

async function findAll({ status, search } = {}) {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM shipments ORDER BY created_at DESC');
  let rows = [];
  while (stmt.step()) {
    rows.push(mapRow(stmt.getAsObject()));
  }
  stmt.free();

  if (status && status !== 'Tümü') {
    rows = rows.filter((r) => r.status === status);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.trackingCode.toLowerCase().includes(q) ||
        r.shipperName.toLowerCase().includes(q) ||
        r.consigneeName.toLowerCase().includes(q) ||
        r.destinationCity.toLowerCase().includes(q) ||
        r.hsCode.toLowerCase().includes(q)
    );
  }
  return rows;
}

async function findById(id) {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM shipments WHERE id = ? OR tracking_code = ?');
  stmt.bind([id, id]);
  let result = null;
  if (stmt.step()) {
    result = mapRow(stmt.getAsObject());
  }
  stmt.free();
  return result;
}

async function updateStatus(id, newStatus) {
  const db = await getDb();
  const existing = await findById(id);
  if (!existing) return null;

  const stmt = db.prepare('UPDATE shipments SET status = ? WHERE id = ?');
  stmt.run([newStatus, existing.id]);
  stmt.free();
  saveDatabase();
  return findById(existing.id);
}

async function deleteById(id) {
  const db = await getDb();
  const existing = await findById(id);
  if (!existing) return false;

  const stmt = db.prepare('DELETE FROM shipments WHERE id = ?');
  stmt.run([existing.id]);
  stmt.free();
  saveDatabase();
  return true;
}

module.exports = {
  createShipment,
  findAll,
  findById,
  updateStatus,
  deleteById
};
