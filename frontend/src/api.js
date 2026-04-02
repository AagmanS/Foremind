// API base
const BASE = 'http://127.0.0.1:5000/api';

export const apiStatus   = () => fetch(`${BASE}/status`).then(r => r.json());
export const apiMetrics  = () => fetch(`${BASE}/metrics`).then(r => r.json());

export const apiUploadAndTrain = (formData) =>
  fetch(`${BASE}/upload_and_train`, { method: 'POST', body: formData }).then(r => r.json());

export const apiForecast = (body) =>
  fetch(`${BASE}/forecast`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(r => r.json());
