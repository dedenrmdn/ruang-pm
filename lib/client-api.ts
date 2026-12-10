'use client';

export interface ApiResult<T = any> {
  ok: boolean;
  data?: T;
  message?: string;
  errorCode?: string;
}

export async function apiRequest<T = any>(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: any;
  } = {}
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });
    const json = await res.json().catch(() => null);
    if (!json || typeof json.ok !== 'boolean') {
      return {
        ok: false,
        errorCode: 'INVALID_RESPONSE',
        message: 'Respons server tidak valid. Periksa koneksi internet Anda lalu coba kembali.',
      };
    }
    return json;
  } catch {
    return {
      ok: false,
      errorCode: 'NETWORK_ERROR',
      message: 'Koneksi terganggu. Draf lokal Anda tetap aman — silakan coba kirim kembali.',
    };
  }
}

export function loadLocalDraft(key: string): any {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`ruangpm_draft_${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalDraft(key: string, value: any): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`ruangpm_draft_${key}`, JSON.stringify(value));
  } catch {
    // Abaikan kuota penuh
  }
}

export function clearLocalDraft(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`ruangpm_draft_${key}`);
  } catch {
    // Abaikan
  }
}

export function formatTimerRemaining(timerEndAt: string | null | undefined, nowMs: number): { text: string; expired: boolean; seconds: number } | null {
  if (!timerEndAt) return null;
  const end = new Date(timerEndAt).getTime();
  if (Number.isNaN(end)) return null;
  const diffSec = Math.max(0, Math.floor((end - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return {
    text: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    expired: diffSec <= 0,
    seconds: diffSec,
  };
}
