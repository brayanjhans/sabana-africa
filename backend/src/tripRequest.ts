import {PERU_DESTINATIONS_META, validateTripForm} from './lib/peruTrip.ts';

export const TRAVEL_STYLES = ['sustainable', 'nature', 'adventure', 'family'] as const;
export const TRAVELER_OPTIONS = [1, 2, 4, 6, 8] as const;

const LIMITS = {fullName: 120, email: 254, notes: 1000, destinations: PERU_DESTINATIONS_META.length};

export type Lang = 'es' | 'en';

export interface TripRequest {
  fullName: string;
  email: string;
  travelDate: string;
  travelers: number;
  style: (typeof TRAVEL_STYLES)[number];
  selectedIds: string[];
  notes: string;
  lang: Lang;
}

export type FieldErrors = Partial<Record<keyof TripRequest | 'selectedIds', string>>;

export type ParseResult = {ok: true; data: TripRequest} | {ok: false; errors: FieldErrors};

const asString = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/**
 * Valida en el servidor todo lo que llega del formulario. Nunca confiar en la
 * validación del navegador: cualquiera puede enviar peticiones a mano.
 */
export function parseTripRequest(body: unknown): ParseResult {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const lang: Lang = input.lang === 'en' ? 'en' : 'es';
  const es = lang === 'es';

  const fullName = asString(input.fullName);
  const email = asString(input.email).toLowerCase();
  const travelDate = asString(input.travelDate);
  const notes = asString(input.notes);
  const travelers = Number(input.travelers);
  const style = asString(input.style);
  const selectedIds = Array.isArray(input.selectedIds)
    ? [...new Set(input.selectedIds.filter((id): id is string => typeof id === 'string'))]
    : [];

  const base = validateTripForm({fullName, email, travelDate, travelers, style, selectedIds, notes}, lang);
  const errors: FieldErrors = {...base.errors};

  if (!errors.fullName && fullName.length > LIMITS.fullName) {
    errors.fullName = es ? 'El nombre es demasiado largo.' : 'Name is too long.';
  }
  if (!errors.email && email.length > LIMITS.email) {
    errors.email = es ? 'El correo es demasiado largo.' : 'Email is too long.';
  }
  if (!errors.travelDate) {
    const parsed = new Date(`${travelDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== travelDate) {
      errors.travelDate = es ? 'La fecha no es válida.' : 'Invalid date.';
    }
  }
  if (!TRAVELER_OPTIONS.includes(travelers as (typeof TRAVELER_OPTIONS)[number])) {
    errors.travelers = es ? 'Número de viajeros no válido.' : 'Invalid number of travelers.';
  }
  if (!TRAVEL_STYLES.includes(style as (typeof TRAVEL_STYLES)[number])) {
    errors.style = es ? 'Estilo de viaje no válido.' : 'Invalid travel style.';
  }
  const known = new Set(PERU_DESTINATIONS_META.map((d) => d.id));
  if (!errors.selectedIds && (selectedIds.length > LIMITS.destinations || selectedIds.some((id) => !known.has(id)))) {
    errors.selectedIds = es ? 'Hay destinos no válidos en la ruta.' : 'The route contains invalid destinations.';
  }
  if (notes.length > LIMITS.notes) {
    errors.notes = es
      ? `Las notas no pueden superar ${LIMITS.notes} caracteres.`
      : `Notes cannot exceed ${LIMITS.notes} characters.`;
  }

  if (Object.keys(errors).length > 0) return {ok: false, errors};

  return {
    ok: true,
    data: {
      fullName,
      email,
      travelDate,
      travelers,
      style: style as TripRequest['style'],
      selectedIds,
      notes,
      lang,
    },
  };
}
