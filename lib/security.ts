import crypto from 'crypto';
import type { SessionTokenPayload, UserRole } from './types';

export const APP_CONFIG = {
  APP_NAME: 'RUANG PM',
  APP_FULL_NAME: 'Ruang Belajar dan Penguatan Kapasitas Manajer Proyek Penabulu',
  TAGLINE: 'Dari Menjalankan Kegiatan Menuju Mengelola Proyek.',
  SUBTITLE: 'Ruang pembelajaran, refleksi, simulasi, dan penguatan praktik manajemen proyek Yayasan Penabulu.',
  ORG_NAME: 'Yayasan Penabulu',
  CONTENT_VERSION: '3.0.0',
  PRIVACY_NOTICE:
    'Data pengisian digunakan untuk mendukung proses pembelajaran dan pengembangan praktik manajemen proyek. Hasil yang ditampilkan kepada peserta lain merupakan hasil gabungan atau jawaban yang telah disetujui untuk dibagikan.',
  MAX_VOTES_PER_PARTICIPANT: 3,
  MAX_IDEAS_PER_PARTICIPANT: 15,
  MAX_CAP_ROWS: 12,
  CHALLENGE_CATEGORIES: [
    'Perencanaan',
    'Keuangan',
    'Pengelolaan tim',
    'Kemitraan',
    'Pengendalian proyek',
    'Pengelolaan risiko',
    'Kewenangan',
    'Koordinasi organisasi',
    'Lainnya',
  ],
  IDEA_CATEGORIES: [
    'Kebijakan dan prosedur',
    'Pembagian kewenangan',
    'Proses administrasi',
    'Pengelolaan tim',
    'Koordinasi antarunit',
    'Pengelolaan keuangan',
    'Sistem informasi',
    'Pengembangan kapasitas',
    'Lainnya',
  ],
  DEFAULT_ORG_PARTIES: [
    'Manajer Proyek',
    'Direktur Program',
    'Direktur Eksekutif',
    'Direktur Operasional',
    'Unit Keuangan',
    'Unit SDM',
    'Unit Pendukung Bisnis atau Operasional',
    'Unit MEAL & KM',
    'Focal Point Safeguarding',
    'Tim Proyek',
    'Mitra Pelaksana',
    'Donor',
    'Pihak lain',
    'Belum jelas',
  ],
  DEFAULT_RISK_THRESHOLDS: {
    lowMax: 4,
    mediumMax: 14,
    highMin: 15,
    note: 'Ambang kategori risiko ini merupakan ambang simulasi pembelajaran, bukan kebijakan risiko resmi Yayasan Penabulu.',
  },
};

export class AppError extends Error {
  errorCode: string;
  status: number;
  constructor(errorCode: string, message: string, status = 400) {
    super(message);
    this.errorCode = errorCode;
    this.status = status;
  }
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'ruang-pm-dev-fallback-secret-change-in-vercel';
}

export function sha256(input: string): string {
  return crypto.createHash('sha256').update(String(input), 'utf8').digest('hex');
}

export function hashWithSecret(domain: string, value: string): string {
  return sha256(`${getAuthSecret()}:${domain}:${value}`);
}

export function generateShortCode(prefix: string, length = 4): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return prefix ? `${prefix}-${code}` : code;
}

export function signSessionToken(payload: Omit<SessionTokenPayload, 'iat' | 'exp'>, ttlSeconds: number): { token: string; expiresAt: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const full: SessionTokenPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(body).digest('base64url');
  return {
    token: `${body}.${sig}`,
    expiresAt: new Date(full.exp * 1000).toISOString(),
  };
}

export function verifySessionToken(token: string | null | undefined, allowedRoles?: UserRole[]): SessionTokenPayload {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    throw new AppError('UNAUTHORIZED', 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.', 401);
  }
  const [body, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError('UNAUTHORIZED', 'Sesi tidak valid. Silakan masuk kembali.', 401);
  }
  let parsed: SessionTokenPayload;
  try {
    parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    throw new AppError('UNAUTHORIZED', 'Sesi tidak valid.', 401);
  }
  if (!parsed.exp || parsed.exp <= Math.floor(Date.now() / 1000)) {
    throw new AppError('TOKEN_EXPIRED', 'Masa berlaku sesi telah berakhir. Silakan masuk kembali.', 401);
  }
  if (allowedRoles && !allowedRoles.includes(parsed.role)) {
    throw new AppError('FORBIDDEN', 'Anda tidak memiliki hak akses untuk tindakan ini.', 403);
  }
  return parsed;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.get('authorization') || '';
  if (header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function sanitizeText(value: unknown, maxLength = 1500): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  s = s.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
  s = s.replace(/<\/?[a-z][^>]*>/gi, '');
  s = s.replace(/javascript\s*:/gi, '');
  s = s.replace(/on\w+\s*=/gi, '');
  s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  s = s.trim();
  return s.length > maxLength ? s.slice(0, maxLength) : s;
}

export function sanitizeDeep<T>(value: T, maxLength = 3000): T {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return sanitizeText(value, maxLength) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => sanitizeDeep(item, maxLength)) as unknown as T;
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = sanitizeDeep(v, maxLength);
    }
    return out as T;
  }
  return value;
}

/**
 * Mencegah CSV formula injection (karakter awal =, +, -, @, tab, CR) + quoting RFC 4180.
 */
export function sanitizeForCsv(value: unknown): string {
  if (value === null || value === undefined) return '""';
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  s = s.replace(/"/g, '""');
  return `"${s}"`;
}

export function formatRupiah(amount: number): string {
  const n = Number(amount);
  if (Number.isNaN(n)) return 'Rp0';
  const neg = n < 0;
  const formatted = Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-Rp' : 'Rp'}${formatted}`;
}

export function formatDateId(input: string | Date | null | undefined): string {
  if (!input) return '-';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return String(input);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}
