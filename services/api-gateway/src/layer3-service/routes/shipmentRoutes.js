/**
 * Katman 3: Servis Katmanı — Vektor Freight REST API Rotaları
 */

const fs = require('fs');
const express = require('express');
const config = require('../../layer6-infrastructure/config');
const telemetryStore = require('../../layer6-infrastructure/telemetryStore');
const { checkSystemHealth } = require('../../layer6-infrastructure/healthChecker');
const externalApiClient = require('../clients/externalApiClient');
const orchestrator = require('../../layer2-orchestration/shipmentOrchestrator');
const shipmentRepository = require('../../layer5-data-access/shipmentRepository');

const router = express.Router();

const ALLOWED_STATUSES = ['Hazırlanıyor', 'Gümrükte', 'Transitte', 'Teslim Edildi'];

// GET /api/dashboard/summary — KPI'lar, aktif rotalar, hub hava durumları, son gönderiler
router.get('/dashboard/summary', async (req, res, next) => {
  try {
    const summary = await orchestrator.getDashboardSummary();
    res.json({
      success: true,
      correlationId: req.correlationId,
      data: summary
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/quotes/calculate — 3 gRPC tarife + SOAP gümrük + Kur + Hava durumu
router.post('/quotes/calculate', async (req, res, next) => {
  try {
    const quote = await orchestrator.calculateQuote(req.body, req.correlationId);
    res.json({
      success: true,
      correlationId: req.correlationId,
      data: quote
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/shipments — Seçilen tarifeyi VK-2026-XXXX takip koduyla kaydet
router.post('/shipments', async (req, res, next) => {
  try {
    const shipment = await orchestrator.confirmShipment(req.body, req.correlationId);
    res.status(201).json({
      success: true,
      correlationId: req.correlationId,
      data: shipment
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/shipments — Filtrelenebilir kurumsal gönderi listesi
router.get('/shipments', async (req, res, next) => {
  try {
    const shipments = await shipmentRepository.findAll({
      status: req.query.status,
      search: req.query.search
    });
    res.json({
      success: true,
      correlationId: req.correlationId,
      count: shipments.length,
      data: shipments
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/shipments/:id — Tekil gönderi detayı
router.get('/shipments/:id', async (req, res, next) => {
  try {
    const shipment = await shipmentRepository.findById(req.params.id);
    if (!shipment) {
      const err = new Error(`Gönderi bulunamadı: ${req.params.id}`);
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      return next(err);
    }
    res.json({
      success: true,
      correlationId: req.correlationId,
      data: shipment
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/shipments/:id/status — Gönderi durumunu güncelle
router.patch('/shipments/:id/status', async (req, res, next) => {
  try {
    const newStatus = String(req.body?.status || '').trim();
    if (!ALLOWED_STATUSES.includes(newStatus)) {
      const err = new Error(`Geçersiz durum. Desteklenenler: ${ALLOWED_STATUSES.join(', ')}`);
      err.statusCode = 400;
      err.code = 'INVALID_STATUS';
      return next(err);
    }

    const updated = await shipmentRepository.updateStatus(req.params.id, newStatus);
    if (!updated) {
      const err = new Error(`Gönderi bulunamadı: ${req.params.id}`);
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      return next(err);
    }

    res.json({
      success: true,
      correlationId: req.correlationId,
      data: updated
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/shipments/:id — Gönderiyi sil
router.delete('/shipments/:id', async (req, res, next) => {
  try {
    const deleted = await shipmentRepository.deleteById(req.params.id);
    if (!deleted) {
      const err = new Error(`Silinecek gönderi bulunamadı: ${req.params.id}`);
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      return next(err);
    }
    res.json({
      success: true,
      correlationId: req.correlationId,
      message: `${req.params.id} numaralı gönderi silindi.`
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/customs/lookup — Doğrudan SOAP Gümrük tarife simülatörü
router.post('/customs/lookup', async (req, res, next) => {
  try {
    const result = await orchestrator.lookupCustomsDirect(req.body, req.correlationId);
    res.json({
      success: true,
      correlationId: req.correlationId,
      data: result
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/rates/live — Frankfurter API canlı döviz kurları
router.get('/rates/live', async (req, res, next) => {
  try {
    const fx = await externalApiClient.getExchangeRates();
    res.json({
      success: true,
      correlationId: req.correlationId,
      data: fx
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/health — Tüm SOA servislerinin canlı sağlık kontrolü
router.get('/health', async (req, res, next) => {
  try {
    const health = await checkSystemHealth();
    res.json({
      success: true,
      correlationId: req.correlationId,
      ...health
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/telemetry/traces — Son 15 SOA işleminin protokol izleri
router.get('/telemetry/traces', (req, res) => {
  res.json({
    success: true,
    correlationId: req.correlationId,
    count: telemetryStore.getTraces().length,
    data: telemetryStore.getTraces()
  });
});

// GET /api/contracts — WSDL, Protobuf, Hublar, GTİP ve Incoterm referans verileri
router.get('/contracts', (req, res, next) => {
  try {
    const wsdl = fs.readFileSync(config.wsdlPath, 'utf8');
    const proto = fs.readFileSync(config.protoPath, 'utf8');
    res.json({
      success: true,
      correlationId: req.correlationId,
      data: {
        soapWsdlUrl: config.soapWsdlUrl,
        grpcAddress: config.grpcAddress,
        wsdl,
        proto,
        originHubs: Object.values(config.originHubs),
        destinationHubs: Object.values(config.destinationHubs),
        hsCodes: config.hsCodes,
        incoterms: config.incoterms
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
