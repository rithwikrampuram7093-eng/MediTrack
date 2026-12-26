import { authStorage } from '../utils/storage';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = authStorage.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the MediTrack server. Please make sure the backend is running at http://localhost:5000.',
      0
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && data.message) || `Request failed with status ${response.status}.`;

    if (auth && response.status === 401 && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler(message);
    }

    throw new ApiError(message, response.status);
  }

  return data;
}

export const authApi = {
  register(payload) {
    return request('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload) {
    return request('/api/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  getCurrentUser() {
    return request('/api/auth/me', { auth: true });
  },

  updateProfile(payload) {
    return request('/api/auth/me', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  changePassword(payload) {
    return request('/api/auth/password', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },
};

export const patientApi = {
  getAll() {
    return request('/api/patients', { auth: true });
  },

  getById(id) {
    return request(`/api/patients/${encodeURIComponent(id)}`, { auth: true });
  },

  create(payload) {
    return request('/api/patients', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  update(id, payload) {
    return request(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      auth: true,
    });
  },

  remove(id) {
    return request(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
