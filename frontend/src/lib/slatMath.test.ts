import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeededRng,
  evaluateSlatBar,
  designRectToViewportPercent,
  computeWhyCardOffsets,
  computeBandStripWave,
  computePosterCrop,
} from './slatMath';

test('seeded LCG produces deterministic values in (0, 1)', () => {
  const r1 = createSeededRng(7);
  const r2 = createSeededRng(7);
  for (let i = 0; i < 20; i++) {
    const a = r1();
    const b = r2();
    assert.equal(a, b);
    assert.ok(a >= 0 && a < 1);
  }
});

test('slat shader maps dark tones to wide bars and bright tones to thin bars', () => {
  const dark = evaluateSlatBar({
    r: 0.1, g: 0.1, b: 0.1, alpha: 1,
    gamma: 1, blackPoint: 0, whitePoint: 255, threshold: 255,
    minSquareWidth: -0.02, maxSquareWidth: 1.02,
  });
  const bright = evaluateSlatBar({
    r: 0.9, g: 0.9, b: 0.9, alpha: 1,
    gamma: 1, blackPoint: 0, whitePoint: 255, threshold: 255,
    minSquareWidth: -0.02, maxSquareWidth: 1.02,
  });
  assert.ok(dark.barWidth > 0.85, `expected wide dark bar, got ${dark.barWidth}`);
  assert.ok(bright.barWidth < 0.15, `expected thin bright bar, got ${bright.barWidth}`);
});

test('slat shader inverted levels turn white on black into wide bars', () => {
  const whiteSubject = evaluateSlatBar({
    r: 0.9, g: 0.9, b: 0.9, alpha: 1,
    gamma: 1, blackPoint: 255, whitePoint: 0, threshold: 255,
    minSquareWidth: -0.02, maxSquareWidth: 1.02,
  });
  assert.ok(whiteSubject.barWidth > 0.85);
});

test('slat shader draw-in start (BP 256 / WP 255 and BP 256 / WP 255.5) draws nothing', () => {
  const hiddenA = evaluateSlatBar({
    r: 0.5, g: 0.5, b: 0.5, alpha: 1,
    gamma: 1, blackPoint: 256, whitePoint: 255, threshold: 255,
    minSquareWidth: -0.02, maxSquareWidth: 1.02,
  });
  const hiddenB = evaluateSlatBar({
    r: 0.85, g: 0.85, b: 0.85, alpha: 1,
    gamma: 1, blackPoint: 256, whitePoint: 255.5, threshold: 255,
    minSquareWidth: -0.02, maxSquareWidth: 1.02,
  });
  assert.equal(hiddenA.paintBgOnly, true);
  assert.equal(hiddenB.paintBgOnly, true);
});

test('designRectToViewportPercent maps 1440x900 exactly at native resolution', () => {
  const egrets = designRectToViewportPercent([130, 102, 317, 316], 1440, 900);
  assert.ok(Math.abs(egrets.xNum - (130 / 1440) * 100) < 1e-6);
  assert.ok(Math.abs(egrets.wNum - (317 / 1440) * 100) < 1e-6);
});

test('why section card offsets are deterministic and alternating vertical bias', () => {
  const cards = computeWhyCardOffsets(3, 3);
  assert.equal(cards.length, 3);
  assert.ok(cards[0].yPercent >= 85 && cards[0].yPercent <= 95);
  assert.ok(cards[1].yPercent >= 55 && cards[1].yPercent <= 65);
  assert.ok(cards[2].yPercent >= 85 && cards[2].yPercent <= 95);
});

test('band strip wave stays cleanly within (0.05, 0.95)', () => {
  for (let i = 0; i < 600; i += 25) {
    const w = computeBandStripWave(i, 600, 0.5);
    assert.ok(w > 0.05 && w < 0.95, `wave height out of range: ${w}`);
  }
});

test('hero poster crop preserves 16:9 frame-0 alignment', () => {
  const crop = computePosterCrop(2048, 2048);
  assert.equal(crop.sy, 40);
  assert.equal(crop.sh, 1152);
  assert.ok(Math.abs(crop.sw / crop.sh - 16 / 9) < 1e-6);
});
