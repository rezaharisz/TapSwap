import constants from '../constants';

export const shortAddress = address => (address ? `${address.slice(0, 4)}…${address.slice(-4)}` : '');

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

export const formatPercent = pct =>
  pct == null || !Number.isFinite(Number(pct)) ? '' : `${pct >= 0 ? '+' : ''}${Number(pct).toFixed(2)}%`;

export const formatAmount = amount => {
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount ?? '');
  return n.toLocaleString('en-US', { maximumFractionDigits: 6 });
};

export const tokenLabel = token => token?.symbol ?? (token?.mint ? `${token.mint.slice(0, 4)}…` : '');

export const formatCountdown = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const formatDateTime = (ms, language) =>
  new Date(ms).toLocaleString(language === 'id' ? 'id-ID' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

export const formatSol = lamports => (Number(lamports) / 1e9).toLocaleString('en-US', { maximumSignificantDigits: 3 });

export const toAmountString = (value, decimals) => {
  if (!Number.isFinite(value) || value <= 0) return '';
  const fixed = value.toFixed(Math.min(decimals, 6));
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
};

export const encodeOfferQr =(offerId, nonce) => [constants.qr.prefix, constants.qr.version, offerId, nonce].join(':');

export const decodeOfferQr = text => {
  const parts = String(text ?? '').split(':');
  if (parts.length !== 4 || parts[0] !== constants.qr.prefix || parts[1] !== constants.qr.version) return null;
  return { offerId: parts[2], nonce: parts[3] };
};
