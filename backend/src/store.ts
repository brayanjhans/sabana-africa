import {randomInt, randomUUID} from 'node:crypto';
import {appendFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {config} from './config.ts';
import type {TripRequest} from './tripRequest.ts';

const FILE = path.join(config.dataDir, 'solicitudes.jsonl');

export interface StoredTripRequest extends TripRequest {
  id: string;
  ref: string;
  createdAt: string;
}

/** Referencia legible para el cliente, generada en el servidor. */
function makeRef(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += alphabet[randomInt(alphabet.length)];
  return `PERU-${out}`;
}

/**
 * Guarda cada solicitud como una línea JSON. La carpeta de datos está fuera
 * de cualquier ruta pública y excluida de git porque contiene datos personales.
 */
export async function saveTripRequest(request: TripRequest): Promise<StoredTripRequest> {
  const record: StoredTripRequest = {
    id: randomUUID(),
    ref: makeRef(),
    createdAt: new Date().toISOString(),
    ...request,
  };
  await mkdir(config.dataDir, {recursive: true});
  await appendFile(FILE, JSON.stringify(record) + '\n', {encoding: 'utf8', mode: 0o600});
  return record;
}
