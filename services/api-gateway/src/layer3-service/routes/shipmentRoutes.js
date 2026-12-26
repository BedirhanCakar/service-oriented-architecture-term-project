/**
 * Katman 3: Servis Katmanı — REST API Rotaları
 * Endpointler:
 *  - POST   /api/shipments/quote
 *  - GET    /api/shipments
 *  - GET    /api/shipments/:id
 *  - DELETE /api/shipments/:id
 *  - GET    /api/health
 *  - GET    /api/contracts
 */

const fs = require('fs');
const express = require('express');
const config = require('../../layer6-infrastructure/config');
const { checkSystemHealth } = require('../../layer6-infrastructure/healthChecker');
const { orchestrateShipmentQuote } = require('../../layer2-orchestration/shipmentOrchestrator');
const shipmentRepository = require('../../layer5-data-access/shipmentRepository');

const router = express.Router();

// POST /api/shipments/quote — Ana SOA Orkestrasyon Akışı
router.post('/shipments/quote', async (req, res, next) => {
  try {
    const result = await orchestrateShipmentQuote(req.body, req.correlationId);
    res.status(201).json({
      success: true,
      correlationId: req.correlationId,
      data: result
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/shipments — Tüm kayıtlı gönderi teklifleri
router.get('/shipments', async (req, res, next) => {
  try {
    const shipments = await shipmentRepository.findAll();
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

// DELETE /api/shipments/:id — Gönderi silme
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

// GET /api/contracts — WSDL ve Protobuf sözleşmelerini ve destinasyonları döner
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
        destinations: Object.values(config.destinations)
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
