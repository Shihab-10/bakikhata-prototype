import { Platform } from 'react-native';
import { getToken } from './auth';

const configuredApiUrl = (process.env.EXPO_PUBLIC_API_URL || '').trim();
const defaultHost =
  Platform.OS === 'web'
    ? 'http://127.0.0.1:8000'
    : Platform.OS === 'android'
      ? 'http://10.0.2.2:8000'
      : 'http://127.0.0.1:8000';

const API_URL = (
  configuredApiUrl || `${defaultHost}/api/v1`
).replace(/\/+$/, '');

type AuthResponse = {
  access_token: string;
  token_type: 'bearer';
  user: {
    id: string;
    name: string;
    phone: string;
  };
  shop: {
    id: string;
    name: string;
  };
};

function readableApiError(body: unknown, status: number): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const detail = (body as { detail?: unknown }).detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (item && typeof item === 'object' && 'msg' in item) {
            return String((item as { msg: unknown }).msg);
          }
          return String(item);
        })
        .join(' · ');
    }
  }
  return `API error ${status}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers || {}) as Record<string, string>),
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `সার্ভারে সংযোগ করা যাচ্ছে না। Backend চালু আছে কি না এবং API address ঠিক আছে কি না দেখুন: ${API_URL}`
    );
  }

  const rawBody = await response.text();
  let body: unknown = {};
  if (rawBody) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      body = { detail: rawBody };
    }
  }

  if (!response.ok) {
    throw new Error(readableApiError(body, response.status));
  }

  return body as T;
}

export async function apiLogin(
  phone: string,
  password: string
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  });
}

export async function apiRegister(payload: {
  shop_name: string;
  owner_name: string;
  phone: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiMe() {
  return apiRequest<{
    user: { id: string; name: string; phone: string; role: string };
    shop: { id: string; name: string };
  }>('/auth/me');
}

export function getApiBaseUrl() {
  return API_URL;
}
