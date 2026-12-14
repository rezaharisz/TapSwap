import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAND_RULES, poolBuyCostUsd, poolSellProceedsUsd, priceBand } from '../src/pricing.js';

test('priceBand: equal sides are green and even', () => {
  assert.deepEqual(priceBand(100, 100), { level: 'green', deviationPct: 0, favours: 'even' });
});

test('priceBand: up to 3% is green', () => {
  const band = priceBand(100, 97);
  assert.equal(band.level, 'green');
  assert.equal(band.deviationPct, 3);
  assert.equal(band.favours, 'taker');
});

test('priceBand: 3 to 10% is yellow', () => {
  const band = priceBand(100, 95);
  assert.equal(band.level, 'yellow');
  assert.equal(band.favours, 'taker');
});

test('priceBand: over 10% is red', () => {
  const band = priceBand(100, 120);
  assert.equal(band.level, 'red');
  assert.equal(band.favours, 'maker');
  assert.ok(Math.abs(band.deviationPct - 16.6667) < 0.001);
});

test('priceBand: deviation is measured against the larger side', () => {
  assert.equal(priceBand(90, 100).deviationPct, 10);
  assert.equal(priceBand(100, 90).deviationPct, 10);
  assert.equal(priceBand(90, 100).level, 'yellow');
});

test('priceBand: missing or zero prices are unknown', () => {
  const unknown = { level: 'unknown', deviationPct: null, favours: null };
  assert.deepEqual(priceBand(null, 10), unknown);
  assert.deepEqual(priceBand(10, 0), unknown);
  assert.deepEqual(priceBand(undefined, undefined), unknown);
});

test('priceBand: custom rules', () => {
  assert.equal(priceBand(100, 98, { greenPct: 1, yellowPct: 5 }).level, 'yellow');
  assert.equal(BAND_RULES.greenPct, 3);
  assert.equal(BAND_RULES.yellowPct, 10);
});

test('poolBuyCostUsd: buying costs more than the value, more so in a thin pool', () => {
  const deep = poolBuyCostUsd(100, 1_000_000);
  const thin = poolBuyCostUsd(100, 10_000);
  assert.ok(deep > 100);
  assert.ok(thin > deep);
  assert.ok(Math.abs(deep - 100 / (1 - 0.0025)) < 0.05);
});

test('poolBuyCostUsd: no estimate for trades near the pool size or bad input', () => {
  assert.equal(poolBuyCostUsd(4_500, 10_000), null);
  assert.equal(poolBuyCostUsd(0, 10_000), null);
  assert.equal(poolBuyCostUsd(10, 0), null);
});

test('poolSellProceedsUsd: selling returns less than the value', () => {
  const proceeds = poolSellProceedsUsd(100, 1_000_000);
  assert.ok(proceeds < 100);
  assert.ok(proceeds > 99);
  assert.ok(poolSellProceedsUsd(100, 10_000) < proceeds);
  assert.equal(poolSellProceedsUsd(-1, 10_000), null);
});
