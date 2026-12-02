const RENDER_API_URL = 'https://ai-expenses-tracker-ddrm.onrender.com/api';

const getDefaultApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/$/, '');
  }
  return RENDER_API_URL;
};

export const API_BASE_URL = getDefaultApiUrl();

export const requestApi = async (endpoint, options = {}, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `API request failed (${response.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
};

export const checkBackendHealth = async (timeoutMs = 15000) => {
  try {
    const res = await requestApi('/health', { method: 'GET' }, timeoutMs);
    return Boolean(res?.ok && res?.dbConnected);
  } catch {
    return false;
  }
};
