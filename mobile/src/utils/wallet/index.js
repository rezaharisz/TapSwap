import { SeekerConnect, SeekerConnectError } from '@solana-mobile/seeker-connect-react-native';
import { Buffer } from 'buffer';
import bs58 from 'bs58';
import { keepAliveWhile } from '../../../modules/wallet-keep-alive';
import constants from '../constants';
import i18n from '../../i18n';
import { getEnvVars } from '../../Environment';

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

const withWalletOpen = task =>
  keepAliveWhile(task, {
    title: i18n.t('wallet.waitingTitle'),
    channelName: i18n.t('wallet.waitingChannel'),
  });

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

export const walletAvailability = async () => (await seeker()).walletAvailability();

export const restoreWallet = async () => {
  const authorization = await (await seeker()).restore();
  return authorization?.chain === getEnvVars().chain ? toAccount(authorization) : null;
};

export const connectWallet = async () => {
  const client = await seeker();
  return toAccount(await withWalletOpen(() => client.connect()));
};

export const disconnectWallet = async () => (await seeker()).disconnect();

const withReconnect = async task => {
  try {
    return await task();
  } catch (e) {
    if (walletErrorCode(e) !== 'authorization-declined') throw e;
    return task();
  }
};

export const signTransactions = async base64Transactions => {
  const client = await seeker();
  const signed = await withReconnect(() =>
    withWalletOpen(() =>
      client.signTransactions(base64Transactions.map(t => Buffer.from(t, 'base64'))),
    ),
  );
  return signed.map(bytes => Buffer.from(bytes).toString('base64'));
};

export const signAndSendTransactions = async base64Transactions => {
  const client = await seeker();
  const signatures = await withReconnect(() =>
    withWalletOpen(() =>
      client.signAndSendTransactions(base64Transactions.map(t => Buffer.from(t, 'base64'))),
    ),
  );
  return signatures.map(bytes => bs58.encode(bytes));
};

export const isUserCancel = error =>
  error instanceof SeekerConnectError &&
  ['cancelled', 'authorization-declined', 'request-declined'].includes(error.code);

export const walletErrorCode = error => (error instanceof SeekerConnectError ? error.code : null);
