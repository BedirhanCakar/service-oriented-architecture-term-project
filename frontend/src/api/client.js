import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export async function createQuote(payload) {
  const { data } = await api.post('/shipments/quote', payload);
  return data;
}

export async function fetchShipments() {
  const { data } = await api.get('/shipments');
  return data;
}

export async function deleteShipment(id) {
  const { data } = await api.delete(`/shipments/${id}`);
  return data;
}

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function fetchContracts() {
  const { data } = await api.get('/contracts');
  return data;
}
