/**
 * Katman 5: Veri Erişim Katmanı (Data Access Layer)
 * Vektor Freight SQLite (sql.js) veritabanı başlatma ve 8 kurumsal seed gönderi kaydı.
 */

const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const config = require('../layer6-infrastructure/config');
const logger = require('../layer6-infrastructure/logger');

let SQL = null;
let db = null;

const SEED_SHIPMENTS = [
  {
    trackingCode: 'VK-2026-4912',
    correlationId: 'SOA-SEED4912',
    shipperName: 'Ege Export A.Ş.',
    consigneeName: 'Nordic Tech GmbH',
    originHub: 'IST',
    destinationHub: 'BER',
    hsCode: '8471.30',
    incoterm: 'DDP',
    serviceTier: 'express_priority',
    serviceName: 'Express Priority',
    carrierCode: 'VK-EXP',
    pieceCount: 4,
    weightKg: 38.5,
    chargeableWeightKg: 42.0,
    declaredValueUsd: 14200,
    freightCostUsd: 598.4,
    fuelSurchargeUsd: 95.74,
    insuranceUsd: 106.15,
    customsTaxUsd: 2753.0,
    totalUsd: 3553.29,
    totalTry: 125786.47,
    usdTryRate: 35.4,
    transitWindow: '1-2 iş günü',
    status: 'Transitte',
    clearanceStatus: 'APPROVED',
    delayRiskLevel: 'DÜŞÜK',
    createdAt: '2026-12-21T08:15:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4918',
    correlationId: 'SOA-SEED4918',
    shipperName: 'Anadolu Otomotiv Sanayi',
    consigneeName: 'EuroParts Logistics B.V.',
    originHub: 'IST',
    destinationHub: 'RTM',
    hsCode: '8708.99',
    incoterm: 'DDP',
    serviceTier: 'standard_air',
    serviceName: 'Standard Air',
    carrierCode: 'VK-AIR',
    pieceCount: 12,
    weightKg: 145.0,
    chargeableWeightKg: 152.0,
    declaredValueUsd: 18600,
    freightCostUsd: 972.2,
    fuelSurchargeUsd: 136.11,
    insuranceUsd: 120.9,
    customsTaxUsd: 3958.0,
    totalUsd: 5187.21,
    totalTry: 183627.23,
    usdTryRate: 35.4,
    transitWindow: '4-5 iş günü',
    status: 'Gümrükte',
    clearanceStatus: 'APPROVED',
    delayRiskLevel: 'ORTA',
    createdAt: '2026-12-22T10:40:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4924',
    correlationId: 'SOA-SEED4924',
    shipperName: 'İzmir Tekstil İhracat Ltd.',
    consigneeName: 'Thames Apparel UK Ltd.',
    originHub: 'ADB',
    destinationHub: 'LHR',
    hsCode: '6109.10',
    incoterm: 'CIF',
    serviceTier: 'standard_air',
    serviceName: 'Standard Air',
    carrierCode: 'VK-AIR',
    pieceCount: 18,
    weightKg: 210.0,
    chargeableWeightKg: 225.0,
    declaredValueUsd: 11400,
    freightCostUsd: 1555.5,
    fuelSurchargeUsd: 217.77,
    insuranceUsd: 74.1,
    customsTaxUsd: 3172.18,
    totalUsd: 5019.55,
    totalTry: 177692.07,
    usdTryRate: 35.4,
    transitWindow: '4-6 iş günü',
    status: 'Transitte',
    clearanceStatus: 'APPROVED',
    delayRiskLevel: 'ORTA',
    createdAt: '2026-12-22T15:20:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4931',
    correlationId: 'SOA-SEED4931',
    shipperName: 'Akdeniz Gıda & Tarım A.Ş.',
    consigneeName: 'Hudson Fine Foods Inc.',
    originHub: 'MER',
    destinationHub: 'JFK',
    hsCode: '1509.10',
    incoterm: 'DAP',
    serviceTier: 'economy',
    serviceName: 'Economy',
    carrierCode: 'VK-ECO',
    pieceCount: 24,
    weightKg: 320.0,
    chargeableWeightKg: 320.0,
    declaredValueUsd: 9800,
    freightCostUsd: 2656.68,
    fuelSurchargeUsd: 292.23,
    insuranceUsd: 57.33,
    customsTaxUsd: 1924.91,
    totalUsd: 4931.15,
    totalTry: 174562.71,
    usdTryRate: 35.4,
    transitWindow: '10-14 iş günü',
    status: 'Hazırlanıyor',
    clearanceStatus: 'APPROVED',
    delayRiskLevel: 'DÜŞÜK',
    createdAt: '2026-12-23T09:05:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4937',
    correlationId: 'SOA-SEED4937',
    shipperName: 'MedVektor Tıbbi Sistemler',
    consigneeName: 'Kanto Medical Corp.',
    originHub: 'IST',
    destinationHub: 'NRT',
    hsCode: '9018.90',
    incoterm: 'DDP',
    serviceTier: 'express_priority',
    serviceName: 'Express Priority',
    carrierCode: 'VK-EXP',
    pieceCount: 3,
    weightKg: 26.0,
    chargeableWeightKg: 31.5,
    declaredValueUsd: 22500,
    freightCostUsd: 646.46,
    fuelSurchargeUsd: 103.43,
    insuranceUsd: 168.19,
    customsTaxUsd: 2789.78,
    totalUsd: 3707.86,
    totalTry: 131258.24,
    usdTryRate: 35.4,
    transitWindow: '3-4 iş günü',
    status: 'Gümrükte',
    clearanceStatus: 'MANUAL_REVIEW',
    delayRiskLevel: 'DÜŞÜK',
    createdAt: '2026-12-23T14:50:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4942',
    correlationId: 'SOA-SEED4942',
    shipperName: 'Ege Kozmetik Laboratuvarı',
    consigneeName: 'Benelux Beauty Dist. B.V.',
    originHub: 'ADB',
    destinationHub: 'AMS',
    hsCode: '3304.99',
    incoterm: 'DDP',
    serviceTier: 'standard_air',
    serviceName: 'Standard Air',
    carrierCode: 'VK-AIR',
    pieceCount: 8,
    weightKg: 48.0,
    chargeableWeightKg: 54.0,
    declaredValueUsd: 6400,
    freightCostUsd: 379.8,
    fuelSurchargeUsd: 53.17,
    insuranceUsd: 41.6,
    customsTaxUsd: 1899.36,
    totalUsd: 2373.93,
    totalTry: 84037.12,
    usdTryRate: 35.4,
    transitWindow: '3-5 iş günü',
    status: 'Teslim Edildi',
    clearanceStatus: 'MANUAL_REVIEW',
    delayRiskLevel: 'DÜŞÜK',
    createdAt: '2026-12-24T11:10:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4949',
    correlationId: 'SOA-SEED4949',
    shipperName: 'Marmara Elektronik A.Ş.',
    consigneeName: 'Rheinland Automation GmbH',
    originHub: 'IST',
    destinationHub: 'BER',
    hsCode: '8471.30',
    incoterm: 'DAP',
    serviceTier: 'standard_air',
    serviceName: 'Standard Air',
    carrierCode: 'VK-AIR',
    pieceCount: 6,
    weightKg: 64.0,
    chargeableWeightKg: 72.0,
    declaredValueUsd: 16800,
    freightCostUsd: 459.6,
    fuelSurchargeUsd: 64.34,
    insuranceUsd: 109.2,
    customsTaxUsd: 3238.75,
    totalUsd: 3871.89,
    totalTry: 137064.91,
    usdTryRate: 35.4,
    transitWindow: '3-5 iş günü',
    status: 'Teslim Edildi',
    clearanceStatus: 'APPROVED',
    delayRiskLevel: 'DÜŞÜK',
    createdAt: '2026-12-24T16:30:00.000Z'
  },
  {
    trackingCode: 'VK-2026-4955',
    correlationId: 'SOA-SEED4955',
    shipperName: 'Çukurova Tekstil & İplik',
    consigneeName: 'Atlantic Garments LLC',
    originHub: 'MER',
    destinationHub: 'JFK',
    hsCode: '6109.10',
    incoterm: 'DDP',
    serviceTier: 'express_priority',
    serviceName: 'Express Priority',
    carrierCode: 'VK-EXP',
    pieceCount: 10,
    weightKg: 95.0,
    chargeableWeightKg: 110.0,
    declaredValueUsd: 13500,
    freightCostUsd: 1808.56,
    fuelSurchargeUsd: 289.37,
    insuranceUsd: 100.91,
    customsTaxUsd: 3249.49,
    totalUsd: 5448.33,
    totalTry: 192870.88,
    usdTryRate: 35.4,
    transitWindow: '2-3 iş günü',
    status: 'Transitte',
    clearanceStatus: 'APPROVED',
    delayRiskLevel: 'YÜKSEK',
    createdAt: '2026-12-25T13:15:00.000Z'
  }
];

function createSchema(database) {
  database.run(`
    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      tracking_code TEXT UNIQUE NOT NULL,
      correlation_id TEXT NOT NULL,
      shipper_name TEXT NOT NULL,
      consignee_name TEXT NOT NULL,
      origin_hub TEXT NOT NULL,
      destination_hub TEXT NOT NULL,
      hs_code TEXT NOT NULL,
      incoterm TEXT NOT NULL,
      service_tier TEXT NOT NULL,
      service_name TEXT NOT NULL,
      carrier_code TEXT NOT NULL,
      piece_count INTEGER NOT NULL,
      weight_kg REAL NOT NULL,
      chargeable_weight_kg REAL NOT NULL,
      declared_value_usd REAL NOT NULL,
      freight_cost_usd REAL NOT NULL,
      fuel_surcharge_usd REAL NOT NULL,
      insurance_usd REAL NOT NULL,
      customs_tax_usd REAL NOT NULL,
      total_usd REAL NOT NULL,
      total_try REAL NOT NULL,
      usd_try_rate REAL NOT NULL,
      transit_window TEXT NOT NULL,
      status TEXT NOT NULL,
      clearance_status TEXT NOT NULL,
      delay_risk_level TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function hasVektorSchema(database) {
  try {
    const stmt = database.prepare('PRAGMA table_info(shipments)');
    const cols = [];
    while (stmt.step()) {
      cols.push(stmt.getAsObject().name);
    }
    stmt.free();
    return cols.includes('tracking_code') && cols.includes('hs_code') && cols.includes('incoterm');
  } catch {
    return false;
  }
}

function seedIfEmpty(database) {
  const countStmt = database.prepare('SELECT COUNT(*) AS cnt FROM shipments');
  countStmt.step();
  const count = countStmt.getAsObject().cnt;
  countStmt.free();

  if (count > 0) return;

  const insertStmt = database.prepare(`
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

  for (const s of SEED_SHIPMENTS) {
    const timeline = [
      { step: 'Konşimento Oluşturuldu', time: s.createdAt, completed: true },
      { step: 'Çıkış Hub Kabulü', time: s.createdAt, completed: s.status !== 'Hazırlanıyor' },
      { step: 'İhracat Gümrükleme', time: s.createdAt, completed: ['Gümrükte', 'Transitte', 'Teslim Edildi'].includes(s.status) },
      { step: 'Uluslararası Taşıma', time: s.createdAt, completed: ['Transitte', 'Teslim Edildi'].includes(s.status) },
      { step: 'Varış Teslimatı', time: s.createdAt, completed: s.status === 'Teslim Edildi' }
    ];

    insertStmt.run([
      s.trackingCode,
      s.trackingCode,
      s.correlationId,
      s.shipperName,
      s.consigneeName,
      s.originHub,
      s.destinationHub,
      s.hsCode,
      s.incoterm,
      s.serviceTier,
      s.serviceName,
      s.carrierCode,
      s.pieceCount,
      s.weightKg,
      s.chargeableWeightKg,
      s.declaredValueUsd,
      s.freightCostUsd,
      s.fuelSurchargeUsd,
      s.insuranceUsd,
      s.customsTaxUsd,
      s.totalUsd,
      s.totalTry,
      s.usdTryRate,
      s.transitWindow,
      s.status,
      s.clearanceStatus,
      s.delayRiskLevel,
      JSON.stringify({ seeded: true, timeline }),
      s.createdAt
    ]);
  }

  insertStmt.free();
  logger.info('Seeded 8 initial corporate shipments into SQLite', { count: SEED_SHIPMENTS.length });
}

async function initDatabase() {
  if (db) return db;

  const dataDir = path.dirname(config.dbPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  SQL = await initSqlJs();

  if (fs.existsSync(config.dbPath)) {
    const fileBuffer = fs.readFileSync(config.dbPath);
    db = new SQL.Database(fileBuffer);
    if (!hasVektorSchema(db)) {
      logger.warn('Legacy schema detected; migrating shipments table to Vektor Freight v2 schema');
      db.run('DROP TABLE IF EXISTS shipments;');
      createSchema(db);
    }
  } else {
    db = new SQL.Database();
    createSchema(db);
  }

  seedIfEmpty(db);
  saveDatabase();
  return db;
}

function saveDatabase() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(config.dbPath, Buffer.from(data));
}

async function getDb() {
  if (!db) {
    await initDatabase();
  }
  return db;
}

async function ping() {
  const database = await getDb();
  const stmt = database.prepare('SELECT 1 AS ok');
  stmt.step();
  const row = stmt.getAsObject();
  stmt.free();
  return row.ok === 1;
}

module.exports = {
  initDatabase,
  getDb,
  saveDatabase,
  ping
};
