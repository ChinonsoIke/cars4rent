const API = '/api';

function getToken() {
  return localStorage.getItem('c4r_token');
}

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export function saveSession(token, user) {
  localStorage.setItem('c4r_token', token);
  localStorage.setItem('c4r_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('c4r_token');
  localStorage.removeItem('c4r_user');
}

export function readUser() {
  try {
    return JSON.parse(localStorage.getItem('c4r_user') || 'null');
  } catch {
    return null;
  }
}
