import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

// Leads
export const leadsService = {
  getAll: (params) => api.get('/leads', { params }),
  getById: (id) => api.get(`/leads/${id}`),
  create: (data) => api.post('/leads', data),
  update: (id, data) => api.put(`/leads/${id}`, data),
  delete: (id) => api.delete(`/leads/${id}`),
  scoreWithAI: (id) => api.post(`/leads/${id}/score`),
  matchProperties: (id) => api.post(`/leads/${id}/match-properties`),
  logContact: (id, contactType, notes) => api.post(`/leads/${id}/contact`, null, { params: { contact_type: contactType, notes } }),
  generateFollowup: (id, actionType, context) => api.post(`/leads/${id}/generate-followup`, null, { params: { action_type: actionType, context } }),
  getHotAlerts: (hours = 2) => api.get('/leads/alerts/hot', { params: { hours_threshold: hours } }),
};

// Inbox
export const inboxService = {
  processItem: (data) => api.post('/inbox/process', null, { params: data }),
  getItems: (params) => api.get('/inbox/items', { params }),
};

// Properties
export const propertiesService = {
  getAll: (params) => api.get('/properties', { params }),
  getById: (id) => api.get(`/properties/${id}`),
  create: (data) => api.post('/properties', data),
  update: (id, data) => api.put(`/properties/${id}`, data),
  delete: (id) => api.delete(`/properties/${id}`),
};

// Transactions
export const transactionsService = {
  getAll: (params) => api.get('/transactions', { params }),
  getById: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
};

// Communications
export const communicationsService = {
  getAll: (params) => api.get('/communications', { params }),
  create: (data) => api.post('/communications', data),
};

// Workflows
export const workflowsService = {
  getAll: () => api.get('/workflows'),
  create: (data) => api.post('/workflows', null, { params: data }),
  trigger: (workflowId, leadId) => api.post(`/workflows/${workflowId}/trigger/${leadId}`),
};

// Dashboard
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getRecentActivity: (limit = 10) => api.get('/dashboard/recent-activity', { params: { limit } }),
  getLeadDistribution: () => api.get('/dashboard/lead-distribution'),
};

// WebSocket connection
export const createWebSocket = (userId, onMessage) => {
  const wsUrl = API_URL.replace('https://', 'wss://').replace('http://', 'ws://');
  const ws = new WebSocket(`${wsUrl}/ws/${userId}`);
  
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage(data);
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
  
  return ws;
};

export default api;
