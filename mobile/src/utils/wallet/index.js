import { SeekerConnect, SeekerConnectError } from '@solana-mobile/seeker-connect-react-native';
import { Buffer } from 'buffer';
import bs58 from 'bs58';
import { keepAliveWhile } from '../../../modules/wallet-keep-alive';
import constants from '../constants';
import i18n from '../../i18n';
import { getEnvVars } from '../../Environment';

// The user's own wallet, reached through Mobile Wallet Adapter via Seeker Connect (taken from the
// Solana Mobile expo-kit-minimal template). The key never leaves the wallet app (on a Seeker: Seed
// Vault). The server builds every swap transaction; this file only asks the wallet to sign it.
//   maker: signTransactions        -> signs, does not send (the taker still has to sign)
//   taker: signAndSendTransactions -> adds the second signature and sends
// Transactions travel as base64 strings between the app and the server.

let configured = null;
const seeker = async () => {
  configured ??= SeekerConnect.configure({
    identity: constants.dappIdentity,
    chain: getEnvVars().chain,
  }).catch(e => {
    configured = null;
    throw e;
  });
  await configured;
  return SeekerConnect;
};

// While the wallet app is open, Android would freeze this app after about 10 seconds and the wallet's
// answer would wait until the user switches back. Every call that opens the wallet goes through this.
const withWalletOpen = task =>
  keepAliveWhile(task, {
    title: i18n.t('wallet.waitingTitle'),
    channelName: i18n.t('wallet.waitingChannel'),
  });

/** Plain account object for Redux. */
const toAccount = authorization => {
  const account = authorization?.accounts?.[0];
  if (!account) return null;
  const caps = authorization.capabilities ?? {};
  return {
    address: account.address,
    label: account.label ?? null,
    chain: authorization.chain,
    canSignAndSend: Boolean(caps.supportsSignAndSendTransactions),
    features: caps.features ?? [],
  };
};

/** 'certified' | 'other' | 'none': which wallet a connection would reach, without opening it. */
export const walletAvailability = async () => (await seeker()).walletAvailability();

/** The account from an earlier connection on this phone, without opening the wallet; or null. */
export const restoreWallet = async () => {
  const authorization = await (await seeker()).restore();
  return authorization?.chain === getEnvVars().chain ? toAccount(authorization) : null;
};

/** Opens the wallet to connect (or reuses the earlier connection). */
export const connectWallet = async () => {
  const client = await seeker();
  return toAccount(await withWalletOpen(() => client.connect()));
};

/** Forgets the connection without opening the wallet. */
export const disconnectWallet = async () => (await seeker()).disconnect();

const withReconnect = async task => {
  try {
    return await task();
  } catch (e) {
    if (walletErrorCode(e) !== 'authorization-declined') throw e;
    return task();
  }
};

/** Maker: signs without sending. Returns the signed transactions as base64. */
export const signTransactions = async base64Transactions => {
  const client = await seeker();
  const signed = await withReconnect(() =>
    withWalletOpen(() =>
      client.signTransactions(base64Transactions.map(t => Buffer.from(t, 'base64'))),
    ),
  );
  return signed.map(bytes => Buffer.from(bytes).toString('base64'));
};

/** Taker (and demo mode): signs and sends. Returns the transaction signatures (base58). */
export const signAndSendTransactions = async base64Transactions => {
  const client = await seeker();
  const signatures = await withReconnect(() =>
    withWalletOpen(() =>
      client.signAndSendTransactions(base64Transactions.map(t => Buffer.from(t, 'base64'))),
    ),
  );
  return signatures.map(bytes => bs58.encode(bytes));
};

/** True when the user closed or declined the wallet screen (not worth an error toast). */
export const isUserCancel = error =>
  error instanceof SeekerConnectError &&
  ['cancelled', 'authorization-declined', 'request-declined'].includes(error.code);

/** The SDK's error code (e.g. 'no-wallet-found'), or null for other errors. */
export const walletErrorCode = error => (error instanceof SeekerConnectError ? error.code : null);
