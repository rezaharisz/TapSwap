import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.COINGECKO_API_KEY ??= 'test';
const { parseQr } = await import('../src/offers.js');

test('parseQr reads a TapSwap offer code', () => {
  assert.deepEqual(parseQr('ts:1:31GF8pn4:aB3xYz'), { id: '31GF8pn4', nonce: 'aB3xYz' });
  assert.deepEqual(parseQr('  ts:1:31GF8pn4:aB3xYz\n'), { id: '31GF8pn4', nonce: 'aB3xYz' });
});

test('parseQr refuses anything else', () => {
  for (const bad of ['', 'https://example.com', 'ts:2:31GF8pn4:aB3xYz', 'ts:1:31GF8pn4', 'ts:1:0OIl:aB3xYz', 'ts:1:31GF8pn4:aB3xYz:extra', null]) {
    assert.throws(() => parseQr(bad), e => e.status === 400, String(bad));
  }
});
