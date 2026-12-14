import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessToken, isListed, trustedPools } from '../src/safety.js';

const MINT = 'Token1111111111111111111111111111111111111';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SOL = 'So11111111111111111111111111111111111111112';
const SCAM = 'Scam11111111111111111111111111111111111111';
const daysAgo = n => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();

const cleanInfo = (extra = {}) => ({
  address: MINT,
  coinId: null,
  gtVerified: false,
  isHoneypot: 'no',
  mintAuthority: 'no',
  freezeAuthority: 'no',
  top10Pct: 20,
  ...extra,
});
const goodPool = { baseMint: MINT, quoteMint: USDC, liquidityUsd: 50_000, createdAt: daysAgo(30) };
const levelOf = (result, id) => result.checks.find(c => c.id === id)?.level;

test('trustedPools keeps only pools against SOL, USDC or USDT', () => {
  const pools = [
    { baseMint: MINT, quoteMint: USDC },
    { baseMint: SOL, quoteMint: MINT },
    { baseMint: MINT, quoteMint: SCAM },
  ];
  assert.equal(trustedPools(MINT, pools).length, 2);
});

test('isListed needs a coin page and verification', () => {
  assert.equal(isListed({ coinId: 'usd-coin', gtVerified: true }), true);
  assert.equal(isListed({ coinId: 'usd-coin', gtVerified: false }), false);
  assert.equal(isListed({ coinId: null, gtVerified: true }), false);
});

test('a clean token with a deep, old pool is green', () => {
  const result = assessToken(cleanInfo(), [goodPool]);
  assert.equal(result.level, 'green');
  assert.equal(result.liquidityUsd, 50_000);
  assert.ok(result.oldestPoolDays >= 29);
});

test('a honeypot is red', () => {
  const result = assessToken(cleanInfo({ isHoneypot: 'yes' }), [goodPool]);
  assert.equal(result.level, 'red');
  assert.equal(levelOf(result, 'honeypot'), 'red');
});

test('an active mint or freeze authority is red for an unlisted token', () => {
  assert.equal(assessToken(cleanInfo({ mintAuthority: 'yes' }), [goodPool]).level, 'red');
  assert.equal(assessToken(cleanInfo({ freezeAuthority: 'yes' }), [goodPool]).level, 'red');
});

test('an active authority is only a note for a listed token', () => {
  const result = assessToken(cleanInfo({ coinId: 'usd-coin', gtVerified: true, freezeAuthority: 'yes', mintAuthority: 'yes' }), [goodPool]);
  assert.equal(levelOf(result, 'freezeAuthority'), 'info');
  assert.equal(levelOf(result, 'mintAuthority'), 'info');
  assert.equal(result.level, 'green');
  assert.equal(result.listed, true);
});

test('an unknown authority is yellow', () => {
  const result = assessToken(cleanInfo({ mintAuthority: 'unknown' }), [goodPool]);
  assert.equal(levelOf(result, 'mintAuthority'), 'yellow');
  assert.equal(result.level, 'yellow');
});

test('concentrated holders: red when unlisted, yellow when listed, yellow when unknown', () => {
  assert.equal(levelOf(assessToken(cleanInfo({ top10Pct: 80 }), [goodPool]), 'top10'), 'red');
  assert.equal(levelOf(assessToken(cleanInfo({ top10Pct: 80, coinId: 'x', gtVerified: true }), [goodPool]), 'top10'), 'yellow');
  assert.equal(levelOf(assessToken(cleanInfo({ top10Pct: null }), [goodPool]), 'top10'), 'yellow');
});

test('liquidity in a pool against an unknown token does not count', () => {
  const fake = { baseMint: MINT, quoteMint: SCAM, liquidityUsd: 50_000_000, createdAt: daysAgo(400) };
  const result = assessToken(cleanInfo(), [fake]);
  assert.equal(result.liquidityUsd, 0);
  assert.equal(levelOf(result, 'liquidity'), 'yellow');
  assert.equal(levelOf(result, 'poolAge'), 'yellow');
  assert.equal(result.oldestPoolDays, null);
});

test('thin liquidity and a young pool are yellow', () => {
  const result = assessToken(cleanInfo(), [{ ...goodPool, liquidityUsd: 2_000, createdAt: daysAgo(2) }]);
  assert.equal(levelOf(result, 'liquidity'), 'yellow');
  assert.equal(levelOf(result, 'poolAge'), 'yellow');
  assert.equal(result.level, 'yellow');
});

test('the oldest trusted pool sets the pool age', () => {
  const result = assessToken(cleanInfo(), [
    { ...goodPool, createdAt: daysAgo(3) },
    { ...goodPool, quoteMint: SOL, createdAt: daysAgo(90) },
  ]);
  assert.ok(result.oldestPoolDays >= 89);
  assert.equal(result.liquidityUsd, 100_000);
});
