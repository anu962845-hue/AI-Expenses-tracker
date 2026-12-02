import { Platform } from 'react-native';

const getDefaultApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }
  if (Platform.OS === 'android') {
    // 10.0.2.2 maps to host localhost on Android Emulator
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
};

export const API_BASE_URL = getDefaultApiUrl();

export const requestApi = async (endpoint, options = {}, timeoutMs = 4000) => {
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

export const checkBackendHealth = async () => {
  try {
    const res = await requestApi('/health', { method: 'GET' }, 1800);
    return Boolean(res?.ok && res?.dbConnected);
  } catch {
    return false;
  }
};
