/**
 * Katman 5: Veri Erişim Katmanı (Data Access Layer)
 * Shipment (Gönderi Teklifi) CRUD işlemleri için SQLite Repository.
 */

const { getDb, saveDatabase } = require('./database');

function mapRow(row) {
  let details = null;
  try {
    details = row.payload_json ? JSON.parse(row.payload_json) : null;
  } catch {
    details = null;
  }

  return {
    id: row.id,
    correlationId: row.correlation_id,
    originCity: row.origin_city,
    destinationCountry: row.destination_country,
    destinationCity: row.destination_city,
    category: row.category,
    declaredValueUsd: row.declared_value_usd,
    weightKg: row.weight_kg,
    dimensionsCm: {
      length: row.length_cm,
      width: row.width_cm,
      height: row.height_cm
    },
    shippingType: row.shipping_type,
    volumetricWeightDesi: row.volumetric_weight_desi,
    shippingCostUsd: row.shipping_cost_usd,
    customsTaxUsd: row.customs_tax_usd,
    totalUsd: row.total_usd,
    totalTry: row.total_try,
    usdTryRate: row.usd_try_rate,
    clearanceStatus: row.clearance_status,
    delayRiskLevel: row.delay_risk_level,
    estimatedDays: row.estimated_days,
    createdAt: row.created_at,
    details
  };
}

async function createShipment(record) {
  const db = await getDb();
  const stmt = db.prepare(`
    INSERT INTO shipments (
      id, correlation_id, origin_city, destination_country, destination_city,
      category, declared_value_usd, weight_kg, length_cm, width_cm, height_cm,
      shipping_type, volumetric_weight_desi, shipping_cost_usd, customs_tax_usd,
      total_usd, total_try, usd_try_rate, clearance_status, delay_risk_level,
      estimated_days, payload_json, created_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    )
  `);

  stmt.run([
    record.id,
    record.correlationId,
    record.originCity,
    record.destinationCountry,
    record.destinationCity,
    record.category,
    record.declaredValueUsd,
    record.weightKg,
    record.lengthCm,
    record.widthCm,
    record.heightCm,
    record.shippingType,
    record.volumetricWeightDesi,
    record.shippingCostUsd,
    record.customsTaxUsd,
    record.totalUsd,
    record.totalTry,
    record.usdTryRate,
    record.clearanceStatus,
    record.delayRiskLevel,
    record.estimatedDays,
    JSON.stringify(record.details),
    record.createdAt
  ]);
  stmt.free();

  saveDatabase();
  return findById(record.id);
}

async function findAll() {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM shipments ORDER BY created_at DESC');
  const rows = [];
  while (stmt.step()) {
    rows.push(mapRow(stmt.getAsObject()));
  }
  stmt.free();
  return rows;
}

async function findById(id) {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM shipments WHERE id = ?');
  stmt.bind([id]);
  let result = null;
  if (stmt.step()) {
    result = mapRow(stmt.getAsObject());
  }
  stmt.free();
  return result;
}

async function deleteById(id) {
  const db = await getDb();
  const existing = await findById(id);
  if (!existing) return false;

  const stmt = db.prepare('DELETE FROM shipments WHERE id = ?');
  stmt.run([id]);
  stmt.free();
  saveDatabase();
  return true;
}

module.exports = {
  createShipment,
  findAll,
  findById,
  deleteById
};
