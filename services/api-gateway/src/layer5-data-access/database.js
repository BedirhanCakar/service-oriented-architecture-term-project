/**
 * Katman 5: Veri Erişim Katmanı (Data Access Layer)
 * Native C++ derlemesi gerektirmeyen saf JS/WASM tabanlı sql.js ile kalıcı SQLite veritabanı.
 */

const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const config = require('../layer6-infrastructure/config');
const logger = require('../layer6-infrastructure/logger');

let SQL = null;
let db = null;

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
    logger.info('Existing SQLite database loaded', { path: config.dbPath });
  } else {
    db = new SQL.Database();
    logger.info('New SQLite database initialized', { path: config.dbPath });
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      correlation_id TEXT NOT NULL,
      origin_city TEXT NOT NULL,
      destination_country TEXT NOT NULL,
      destination_city TEXT NOT NULL,
      category TEXT NOT NULL,
      declared_value_usd REAL NOT NULL,
      weight_kg REAL NOT NULL,
      length_cm REAL NOT NULL,
      width_cm REAL NOT NULL,
      height_cm REAL NOT NULL,
      shipping_type TEXT NOT NULL,
      volumetric_weight_desi REAL NOT NULL,
      shipping_cost_usd REAL NOT NULL,
      customs_tax_usd REAL NOT NULL,
      total_usd REAL NOT NULL,
      total_try REAL NOT NULL,
      usd_try_rate REAL NOT NULL,
      clearance_status TEXT NOT NULL,
      delay_risk_level TEXT NOT NULL,
      estimated_days INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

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
