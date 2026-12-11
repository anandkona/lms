import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let csrfToken = '';

export async function initCsrf() {
  try {
    const { data } = await api.get('/auth/csrf');
    csrfToken = data?.csrf_token || '';
  } catch {
    csrfToken = '';
  }
}

api.interceptors.request.use((config) => {
  if (config.method && config.method.toLowerCase() !== 'get' && csrfToken) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

export default api;
