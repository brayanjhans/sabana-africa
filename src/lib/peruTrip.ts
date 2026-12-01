/**
 * Pure domain logic for the Peru 3-Region (Costa, Sierra, Selva) itinerary planner,
 * destination filtering, elevation/night calculation, and trip form validation.
 */

export type PeruRegion = 'costa' | 'sierra' | 'selva';

export interface PeruDestinationMeta {
  id: string;
  region: PeruRegion;
  altitudeMeters: number;
  recommendedNights: number;
}

export interface TripSummary {
  count: number;
  totalNights: number;
  regions: PeruRegion[];
  minAltitude: number;
  maxAltitude: number;
}

export interface TripFormInput {
  fullName: string;
  email: string;
  travelDate: string;
  travelers: number;
  style: string;
  selectedIds: string[];
  notes?: string;
}

export interface TripValidationResult {
  valid: boolean;
  errors: Partial<Record<'fullName' | 'email' | 'travelDate' | 'selectedIds', string>>;
}

export const PERU_DESTINATIONS_META: PeruDestinationMeta[] = [
  { id: 'paracas', region: 'costa', altitudeMeters: 12, recommendedNights: 2 },
  { id: 'huacachina', region: 'costa', altitudeMeters: 406, recommendedNights: 1 },
  { id: 'machupicchu', region: 'sierra', altitudeMeters: 2430, recommendedNights: 3 },
  { id: 'vinicunca', region: 'sierra', altitudeMeters: 5036, recommendedNights: 2 },
  { id: 'tambopata', region: 'selva', altitudeMeters: 200, recommendedNights: 3 },
  { id: 'gocta', region: 'selva', altitudeMeters: 1800, recommendedNights: 2 },
];

export function filterDestinationsByRegion<T extends { region: PeruRegion }>(
  items: T[],
  region: PeruRegion | 'all'
): T[] {
  if (region === 'all') return items;
  return items.filter((d) => d.region === region);
}

export function computeTripSummary(
  selectedIds: string[],
  catalog: PeruDestinationMeta[] = PERU_DESTINATIONS_META
): TripSummary {
  const picked = catalog.filter((d) => selectedIds.includes(d.id));
  if (picked.length === 0) {
    return {
      count: 0,
      totalNights: 0,
      regions: [],
      minAltitude: 0,
      maxAltitude: 0,
    };
  }
  const regionOrder: PeruRegion[] = ['costa', 'sierra', 'selva'];
  const regions = regionOrder.filter((r) => picked.some((d) => d.region === r));
  const totalNights = picked.reduce((acc, d) => acc + d.recommendedNights, 0);
  const altitudes = picked.map((d) => d.altitudeMeters);
  return {
    count: picked.length,
    totalNights,
    regions,
    minAltitude: Math.min(...altitudes),
    maxAltitude: Math.max(...altitudes),
  };
}

export function validateTripForm(input: TripFormInput, lang: 'es' | 'en' = 'es'): TripValidationResult {
  const errors: TripValidationResult['errors'] = {};
  const name = (input.fullName || '').trim();
  const email = (input.email || '').trim();
  const date = (input.travelDate || '').trim();

  if (name.length < 2) {
    errors.fullName =
      lang === 'es' ? 'Ingresa tu nombre completo.' : 'Please enter your full name.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    errors.email =
      lang === 'es' ? 'Ingresa un correo electrónico válido.' : 'Please enter a valid email address.';
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.travelDate =
      lang === 'es' ? 'Selecciona una fecha estimada de viaje.' : 'Please choose an estimated departure date.';
  }

  if (!Array.isArray(input.selectedIds) || input.selectedIds.length === 0) {
    errors.selectedIds =
      lang === 'es'
        ? 'Elige al menos un destino de Costa, Sierra o Selva.'
        : 'Select at least one destination across Coast, Highlands, or Jungle.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface HeroDestinationTheme {
  id: string;
  wordmark: string;
  stageBg: string;
  overFill: string;
  bgFill: string;
  accent: string;
}

export const HERO_DESTINATION_THEMES: Record<string, HeroDestinationTheme> = {
  paracas: {
    id: 'paracas',
    wordmark: 'PARACAS',
    stageBg: '#c48e6f',
    overFill: '#0f2433',
    bgFill: '#185c73',
    accent: '#185c73',
  },
  huacachina: {
    id: 'huacachina',
    wordmark: 'HUACACHINA',
    stageBg: '#1e263b',
    overFill: '#dba26b',
    bgFill: '#9e6b43',
    accent: '#c48e6f',
  },
  machupicchu: {
    id: 'machupicchu',
    wordmark: 'MACHU PICCHU',
    stageBg: '#c5cfd6',
    overFill: '#141e26',
    bgFill: '#2b473c',
    accent: '#2b473c',
  },
  vinicunca: {
    id: 'vinicunca',
    wordmark: 'VINICUNCA',
    stageBg: '#c99b82',
    overFill: '#24181b',
    bgFill: '#2f6a75',
    accent: '#b85c3c',
  },
  tambopata: {
    id: 'tambopata',
    wordmark: 'TAMBOPATA',
    stageBg: '#10291f',
    overFill: '#c8ded1',
    bgFill: '#2a6149',
    accent: '#1a4734',
  },
  gocta: {
    id: 'gocta',
    wordmark: 'GOCTA',
    stageBg: '#182b2a',
    overFill: '#d9e6e4',
    bgFill: '#3b645e',
    accent: '#2c5e57',
  },
};

export function getHeroThemeForDestination(id: string | null | undefined): HeroDestinationTheme {
  if (id && HERO_DESTINATION_THEMES[id]) {
    return HERO_DESTINATION_THEMES[id];
  }
  return {
    id: 'default',
    wordmark: 'SAVARRA',
    stageBg: '#c48e6f',
    overFill: '#0f2433',
    bgFill: '#185c73',
    accent: '#b85c3c',
  };
}

