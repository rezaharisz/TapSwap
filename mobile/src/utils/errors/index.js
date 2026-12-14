import Toast from 'react-native-toast-message';
import i18n from '../../i18n';
import { walletErrorCode } from '../wallet';

const KNOWN = [
  ['Not found on CoinGecko', 'api.notOnCoinGecko'],
  ['Market data is unavailable', 'api.marketUnavailable'],
  ['Invalid token address', 'api.invalidToken'],
  ['This offer has already been used', 'offerError.used'],
  ['This offer was cancelled', 'review.cancelled'],
  ['This offer has expired', 'offerError.offerExpired'],
  ['This QR code is out of date', 'offerError.outdated'],
  ['already taking this offer', 'offerError.taken'],
  ['Offer not found', 'offerError.notFound'],
  ['cannot take your own offer', 'offerError.own'],
  ['expired before', 'offerError.expired'],
  ['changed the swap while signing', 'offerError.walletChanged'],
  ['The price has moved', 'offerError.priceMoved'],
  ['already got demo tokens', 'home.demoTokensAlready'],
  ['Demo tokens are out', 'home.demoTokensOut'],
  ['timeout', 'api.timeout'],
  ['network', 'api.network'],
];

const WALLET_ERRORS = {
  'no-wallet-found': 'wallet.noWallet',
  'association-failed': 'wallet.couldNotOpen',
  'session-closed': 'wallet.couldNotOpen',
  'no-activity': 'wallet.couldNotOpen',
  'wallet-error': 'wallet.walletError',
};

export const errorMessage = error => {
  const walletKey = WALLET_ERRORS[walletErrorCode(error)];
  if (walletKey) return i18n.t(walletKey);
  const text = String(error?.message ?? error ?? '');
  const match = KNOWN.find(([needle]) => text.includes(needle));
  return match ? i18n.t(match[1]) : text || i18n.t('appMessage.errorDesc');
};

export const showError = error =>
  Toast.show({ type: 'error', text1: i18n.t('appMessage.errorTitle'), text2: errorMessage(error) });

export const showSuccess = (text1, text2) => Toast.show({ type: 'success', text1, text2 });
