import axios from 'axios';

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const apiClient = axios.create({
  baseURL: API,
  timeout: 30000,
});

// Domain helpers
export const getCurrent = () => apiClient.get('/process/current').then(r => r.data);
export const getHistory = (minutes = 60) => apiClient.get(`/process/history?minutes=${minutes}`).then(r => r.data);
export const getForecast = () => apiClient.get('/process/forecast').then(r => r.data);
export const getAlertsActive = () => apiClient.get('/alerts/active').then(r => r.data);
export const getAlertsHistory = (limit = 50) => apiClient.get(`/alerts/history?limit=${limit}`).then(r => r.data);
export const analyzeIntelligence = () => apiClient.post('/intelligence/analyze', null, { timeout: 90000 }).then(r => r.data);
export const getIntelligenceLatest = () => apiClient.get('/intelligence/latest').then(r => r.data);
export const getShifts = () => apiClient.get('/shifts/comparison').then(r => r.data);
export const getSimState = () => apiClient.get('/simulator/state').then(r => r.data);
export const getAnomalies = () => apiClient.get('/simulator/anomalies').then(r => r.data);
export const injectAnomaly = (payload) => apiClient.post('/simulator/inject', payload).then(r => r.data);
export const resetSimulator = () => apiClient.post('/simulator/reset').then(r => r.data);
export const uploadCsv = (file) => {
  const fd = new FormData();
  fd.append('file', file);
  return apiClient.post('/csv/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' }}).then(r => r.data);
};
