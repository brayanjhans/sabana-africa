import path from 'node:path';
import dotenv from 'dotenv';

const backendRoot = path.resolve(import.meta.dirname, '..');
dotenv.config({path: path.join(backendRoot, '.env'), quiet: true});

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`La variable ${name} debe ser un entero positivo (valor actual: "${raw}").`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';

export const config = {
  backendRoot,
  isProduction: nodeEnv === 'production',
  host: process.env.HOST || '127.0.0.1',
  port: readInt('PORT', 4000),
  appUrl: process.env.APP_URL || 'http://127.0.0.1:3000',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || process.env.APP_URL || 'http://127.0.0.1:3000')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  dataDir: path.resolve(backendRoot, process.env.DATA_DIR || './data'),
  rateLimitWindowMs: readInt('RATE_LIMIT_WINDOW_MINUTES', 15) * 60_000,
  rateLimitMax: readInt('RATE_LIMIT_MAX', 10),
  serveFrontend: process.env.SERVE_FRONTEND === 'true',
  frontendDist: path.resolve(backendRoot, '..', 'frontend', 'dist'),
  trustProxy: process.env.TRUST_PROXY || 'loopback',
} as const;
