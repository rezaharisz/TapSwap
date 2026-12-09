import constants from '../constants';

export const shortAddress = address => (address ? `${address.slice(0, 4)}…${address.slice(-4)}` : '');

/** Price or value in USD. Small prices (long-tail tokens) keep enough significant digits. */
export const formatUsd = amount => {
  if (amount == null || !Number.isFinite(Number(amount))) return '–';
  const n = Number(amount);
  if (n !== 0 && Math.abs(n) < 1) {
    return `$${n.toLocaleString('en-US', { maximumSignificantDigits: 4 })}`;
  }
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatRupiah = amount => {
  if (amount == null || !Number.isFinite(Number(amount))) return '–';
  const n = Number(amount);
  return `Rp${n.toLocaleString('id-ID', n !== 0 && Math.abs(n) < 100 ? { maximumSignificantDigits: 4 } : { maximumFractionDigits: 0 })}`;
};

export const formatMoney = (amount, currency) =>
  currency === constants.currency.idr ? formatRupiah(amount) : formatUsd(amount);

/** "+4.33%" / "-1.20%" */
export const formatPercent = pct =>
  pct == null || !Number.isFinite(Number(pct)) ? '' : `${pct >= 0 ? '+' : ''}${Number(pct).toFixed(2)}%`;

export const encodeOfferQr = (offerId, nonce) => [constants.qr.prefix, constants.qr.version, offerId, nonce].join(':');

/** Returns { offerId, nonce }, or null when the text is not a TapSwap Coin offer. */
export const decodeOfferQr = text => {
  const parts = String(text ?? '').split(':');
  if (parts.length !== 4 || parts[0] !== constants.qr.prefix || parts[1] !== constants.qr.version) return null;
  return { offerId: parts[2], nonce: parts[3] };
};
