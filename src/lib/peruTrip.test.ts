import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERU_DESTINATIONS_META,
  filterDestinationsByRegion,
  computeTripSummary,
  validateTripForm,
  getHeroThemeForDestination,
} from './peruTrip';

test('filters 6 Peruvian destinations cleanly across Costa, Sierra, and Selva', () => {
  assert.equal(filterDestinationsByRegion(PERU_DESTINATIONS_META, 'all').length, 6);
  assert.equal(filterDestinationsByRegion(PERU_DESTINATIONS_META, 'costa').length, 2);
  assert.equal(filterDestinationsByRegion(PERU_DESTINATIONS_META, 'sierra').length, 2);
  assert.equal(filterDestinationsByRegion(PERU_DESTINATIONS_META, 'selva').length, 2);
});

test('computes multi-region itinerary summary with nights and altitude span', () => {
  const summary = computeTripSummary(['paracas', 'vinicunca', 'tambopata']);
  assert.equal(summary.count, 3);
  assert.equal(summary.totalNights, 7);
  assert.deepEqual(summary.regions, ['costa', 'sierra', 'selva']);
  assert.equal(summary.minAltitude, 12);
  assert.equal(summary.maxAltitude, 5036);
});

test('computes empty summary when no destinations selected', () => {
  const summary = computeTripSummary([]);
  assert.equal(summary.count, 0);
  assert.equal(summary.totalNights, 0);
  assert.deepEqual(summary.regions, []);
});

test('validates trip form and rejects missing or malformed inputs', () => {
  const bad = validateTripForm(
    {
      fullName: ' ',
      email: 'not-an-email',
      travelDate: '',
      travelers: 2,
      style: 'luxury',
      selectedIds: [],
    },
    'es'
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.fullName);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.travelDate);
  assert.ok(bad.errors.selectedIds);
});

test('accepts a complete valid trip inquiry', () => {
  const ok = validateTripForm(
    {
      fullName: 'Camila Mendoza',
      email: 'camila@example.com',
      travelDate: '2027-06-15',
      travelers: 2,
      style: 'nature',
      selectedIds: ['paracas', 'machupicchu', 'tambopata'],
    },
    'es'
  );
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});
});

test('maps every Peruvian destination to a distinct hero WebGL slat theme with fallback', () => {
  for (const d of PERU_DESTINATIONS_META) {
    const theme = getHeroThemeForDestination(d.id);
    assert.equal(theme.id, d.id);
    assert.ok(theme.wordmark.length >= 5);
    assert.match(theme.stageBg, /^#[0-9a-f]{6}$/i);
    assert.match(theme.overFill, /^#[0-9a-f]{6}$/i);
  }
  assert.equal(getHeroThemeForDestination('paracas').wordmark, 'PARACAS');
  assert.equal(getHeroThemeForDestination('machupicchu').wordmark, 'MACHU PICCHU');
  assert.equal(getHeroThemeForDestination('tambopata').wordmark, 'TAMBOPATA');
  assert.equal(getHeroThemeForDestination(null).wordmark, 'SAVARRA');
});

