import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeSide, toBaseUnits, toPublicKey, toUiAmount } from '../src/swap.js';

test('toBaseUnits converts whole-token strings exactly', () => {
  assert.equal(toBaseUnits('12.5', 6), 12_500_000n);
  assert.equal(toBaseUnits('1', 0), 1n);
  assert.equal(toBaseUnits('0.000001', 6), 1n);
  assert.equal(toBaseUnits(' 10000000 ', 5), 1_000_000_000_000n);
  assert.equal(toBaseUnits('0.1', 9), 100_000_000n);
});

test('toBaseUnits has no floating-point error', () => {
  assert.equal(toBaseUnits('0.3', 18), 300_000_000_000_000_000n);
  assert.equal(toBaseUnits('123456789.123456', 6), 123_456_789_123_456n);
});

test('toBaseUnits accepts trailing zeros beyond the decimals', () => {
  assert.equal(toBaseUnits('1.5000000', 6), 1_500_000n);
});

test('toBaseUnits refuses bad amounts with status 400', () => {
  for (const bad of ['', 'abc', '-1', '1e5', '1.', '.5', '1,5', null, undefined]) {
    assert.throws(() => toBaseUnits(bad, 6), e => e.status === 400, String(bad));
  }
});

test('toBaseUnits refuses zero and too many decimals', () => {
  assert.throws(() => toBaseUnits('0', 6), /more than zero/);
  assert.throws(() => toBaseUnits('0.0000001', 6), /at most 6 decimals/);
  assert.throws(() => toBaseUnits('1.5', 0), /at most 0 decimals/);
});

test('toUiAmount turns base units back into a trimmed string', () => {
  assert.equal(toUiAmount(12_500_000n, 6), '12.5');
  assert.equal(toUiAmount(1n, 6), '0.000001');
  assert.equal(toUiAmount(1_000_000n, 6), '1');
  assert.equal(toUiAmount(42n, 0), '42');
  assert.equal(toUiAmount(0n, 6), '0');
});

test('toBaseUnits and toUiAmount round-trip', () => {
  for (const [amount, decimals] of [['597', 6], ['0.83', 6], ['10000000', 5], ['0.05', 9], ['18.23', 6]]) {
    assert.equal(toUiAmount(toBaseUnits(amount, decimals), decimals), amount);
  }
});

test('describeSide uses the symbol, or a short mint without one', () => {
  assert.equal(describeSide({ symbol: 'demo-SKR', decimals: 6, mint: 'x' }, 100_000_000n), '100 demo-SKR');
  assert.equal(describeSide({ symbol: null, decimals: 0, mint: 'AbCdEfGh' }, 5n), '5 AbCd…');
});

test('toPublicKey refuses an invalid address with status 400', () => {
  assert.equal(toPublicKey('So11111111111111111111111111111111111111112', 'token').toBase58(), 'So11111111111111111111111111111111111111112');
  assert.throws(() => toPublicKey('not-an-address', 'maker'), e => e.status === 400 && e.message === 'Invalid maker address');
});
