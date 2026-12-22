import {supabase} from '@/infrastructure/supabase/client';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');
const TENANT_STORAGE_KEY = 'lush.active-tenant-slug';
const DEFAULT_TENANT_SLUG = import.meta.env.VITE_TENANT_SLUG || 'lush-beauty-salon';
export const PUBLIC_DATA_REFRESH_MS = 3000;

export function getActiveTenantSlug() {
  if (typeof window === 'undefined') return DEFAULT_TENANT_SLUG;
  const requestedSlug = new URLSearchParams(window.location.search).get('salon');
  if (requestedSlug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requestedSlug)) {
    window.localStorage.setItem(TENANT_STORAGE_KEY, requestedSlug);
    return requestedSlug;
  }
  return window.localStorage.getItem(TENANT_STORAGE_KEY) || DEFAULT_TENANT_SLUG;
}

export function getSalonWebsiteUrl(slug = getActiveTenantSlug()) {
  if (typeof window === 'undefined') return `/?salon=${encodeURIComponent(slug)}`;
  const url = new URL('/', window.location.origin);
  url.searchParams.set('salon', slug);
  return url.toString();
}

export function setActiveTenantSlug(slug: string) {
  if (typeof window !== 'undefined') window.localStorage.setItem(TENANT_STORAGE_KEY, slug);
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = typeof window === 'undefined' ? null : (await supabase.auth.getSession()).data.session;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-salon-slug': getActiveTenantSlug(),
      ...(session?.access_token ? {Authorization: `Bearer ${session.access_token}`} : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || `API request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
