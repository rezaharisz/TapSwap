import Toast from 'react-native-toast-message';
import i18n from '../../i18n';
import { walletErrorCode } from '../wallet';

// Server error texts (English) -> translation keys in the `api` section.
const KNOWN = [
  ['Not found on CoinGecko', 'api.notOnCoinGecko'],
  ['Market data is unavailable', 'api.marketUnavailable'],
  ['Invalid token address', 'api.invalidToken'],
  ['Your wallet has no devnet SOL', 'signingTest.noSolUser'],
  ['The demo wallet has no devnet SOL', 'signingTest.noSolDemo'],
  ['The transaction never reached devnet', 'signingTest.notLanded'],
  ['timeout', 'api.timeout'],
  ['network', 'api.network'],
];

// Seeker Connect error codes -> translation keys in the `wallet` section.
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
