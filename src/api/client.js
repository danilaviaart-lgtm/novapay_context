const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    throw new Error('Sesión expirada');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Error ${res.status}`);
  }

  return res.json();
}

export const api = {
  login: (username, password) =>
    request('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username, password }),
    }),

  getTransactions: (params = {}) => {
    const q = new URLSearchParams();
    if (params.es_fraude !== undefined) q.set('es_fraude', params.es_fraude);
    if (params.revisado) q.set('revisado', params.revisado);
    if (params.analista) q.set('analista', params.analista);
    if (params.q) q.set('q', params.q);
    if (params.limite) q.set('limite', params.limite);
    if (params.offset) q.set('offset', params.offset);
    return request(`/trans/?${q}`);
  },

  getTransaction: (id) => request(`/trans/${id}`),

  getClientTransactions: (userId) => request(`/trans/cliente/${userId}`),

  updateTransaction: (id, data) =>
    request(`/trans/update/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getClients: (params = {}) => {
    const q = new URLSearchParams();
    if (params.q) q.set('q', params.q);
    if (params.bloqueado !== undefined) q.set('bloqueado', params.bloqueado);
    return request(`/clientes/lista?${q}`);
  },

  getClient: (id) => request(`/clientes/${id}`),

  updateClient: (id, data) =>
    request(`/clientes/update/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};
