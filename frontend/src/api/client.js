import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export async function fetchDashboardSummary() {
  const { data } = await api.get('/dashboard/summary');
  return data;
}

export async function calculateQuote(payload) {
  const { data } = await api.post('/quotes/calculate', payload);
  return data;
}

export async function createShipment(payload) {
  const { data } = await api.post('/shipments', payload);
  return data;
}

export async function fetchShipments(params = {}) {
  const { data } = await api.get('/shipments', { params });
  return data;
}

export async function fetchShipmentById(id) {
  const { data } = await api.get(`/shipments/${id}`);
  return data;
}

export async function updateShipmentStatus(id, status) {
  const { data } = await api.patch(`/shipments/${id}/status`, { status });
  return data;
}

export async function deleteShipment(id) {
  const { data } = await api.delete(`/shipments/${id}`);
  return data;
}

export async function lookupCustoms(payload) {
  const { data } = await api.post('/customs/lookup', payload);
  return data;
}

export async function fetchLiveRates() {
  const { data } = await api.get('/rates/live');
  return data;
}

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function fetchTelemetryTraces() {
  const { data } = await api.get('/telemetry/traces');
  return data;
}

export async function fetchContracts() {
  const { data } = await api.get('/contracts');
  return data;
}
