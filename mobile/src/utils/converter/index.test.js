import {
  decodeOfferQr,
  encodeOfferQr,
  formatAmount,
  formatCountdown,
  formatMoney,
  formatPercent,
  formatRupiah,
  formatSol,
  formatUsd,
  shortAddress,
  toAmountString,
  tokenLabel,
} from '.';

describe('offer QR', () => {
  it('encodes and decodes the same offer', () => {
    expect(encodeOfferQr('31GF8pn4', 'aB3xYz')).toBe('ts:1:31GF8pn4:aB3xYz');
    expect(decodeOfferQr(encodeOfferQr('31GF8pn4', 'aB3xYz'))).toEqual({ offerId: '31GF8pn4', nonce: 'aB3xYz' });
  });

  it('ignores codes that are not TapSwap offers', () => {
    for (const text of ['', null, 'https://example.com', 'ts:2:a:b', 'ts:1:a', 'xx:1:a:b', 'ts:1:a:b:c']) {
      expect(decodeOfferQr(text)).toBeNull();
    }
  });
});

describe('toAmountString', () => {
  it('trims trailing zeros after the decimal point', () => {
    expect(toAmountString(18.23, 6)).toBe('18.23');
    expect(toAmountString(597, 6)).toBe('597');
    expect(toAmountString(100, 6)).toBe('100');
    expect(toAmountString(0.000001, 6)).toBe('0.000001');
  });

  it('keeps zeros of whole numbers when the token has no decimals', () => {
    expect(toAmountString(10, 0)).toBe('10');
    expect(toAmountString(1000, 0)).toBe('1000');
  });

  it('shows at most 6 decimals', () => {
    expect(toAmountString(0.123456789, 9)).toBe('0.123457');
  });

  it('is empty for zero, negative or invalid values', () => {
    expect(toAmountString(0, 6)).toBe('');
    expect(toAmountString(-1, 6)).toBe('');
    expect(toAmountString(NaN, 6)).toBe('');
    expect(toAmountString(Infinity, 6)).toBe('');
  });
});

describe('money', () => {
  it('formats dollars, with significant digits under $1', () => {
    expect(formatUsd(1234.5)).toBe('$1,234.50');
    expect(formatUsd(0)).toBe('$0.00');
    expect(formatUsd(0.008372035)).toBe('$0.008372');
    expect(formatUsd(null)).toBe('–');
    expect(formatUsd('abc')).toBe('–');
  });

  it('formats rupiah the Indonesian way', () => {
    expect(formatRupiah(18388.12)).toBe('Rp18.388');
    expect(formatRupiah(0.03349)).toBe('Rp0,03349');
    expect(formatRupiah(undefined)).toBe('–');
  });

  it('picks the currency', () => {
    expect(formatMoney(5, 'usd')).toBe('$5.00');
    expect(formatMoney(5000, 'idr')).toBe('Rp5.000');
  });

  it('formats the 24h change with a sign', () => {
    expect(formatPercent(1.1423)).toBe('+1.14%');
    expect(formatPercent(-2.364)).toBe('-2.36%');
    expect(formatPercent(0)).toBe('+0.00%');
    expect(formatPercent(null)).toBe('');
  });

  it('formats SOL from lamports', () => {
    expect(formatSol(50_000_000)).toBe('0.05');
    expect(formatSol(764_599)).toBe('0.000765');
  });
});

describe('labels', () => {
  it('formats token amounts with grouping', () => {
    expect(formatAmount('10000000')).toBe('10,000,000');
    expect(formatAmount('0.83')).toBe('0.83');
    expect(formatAmount('not a number')).toBe('not a number');
  });

  it('shortens addresses', () => {
    expect(shortAddress('EPx9GYhLiphFkb84xc3zA4qQ4fkVNHqPgEu4zGo2fQt7')).toBe('EPx9…fQt7');
    expect(shortAddress(null)).toBe('');
  });

  it('labels a token by symbol, or by a short mint', () => {
    expect(tokenLabel({ symbol: 'demo-SKR', mint: 'x' })).toBe('demo-SKR');
    expect(tokenLabel({ mint: 'AbCdEfGh' })).toBe('AbCd…');
    expect(tokenLabel(null)).toBe('');
  });

  it('formats the offer countdown', () => {
    expect(formatCountdown(61_000)).toBe('1:01');
    expect(formatCountdown(1)).toBe('0:01');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(-5_000)).toBe('0:00');
  });
});
