import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import api, { explorerAddressUrl } from '../../api';
import { chooseCurrency } from '../../redux/MarketReducer';
import { disconnect, runSigningTest } from '../../redux/WalletReducer';
import { setLanguage } from '../../i18n';
import { showSuccess } from '../../utils/errors';
import { formatSol, shortAddress } from '../../utils/converter';
import { getEnvVars } from '../../Environment';
import { Routes } from '../../navigators/config/routes';

export const useProfileScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { t, i18n } = useTranslation();
  const account = useSelector(state => state.wallet.account);
  const currency = useSelector(state => state.market.currency);
  const [solBalance, setSolBalance] = useState(null);

  useFocusEffect(
    useCallback(() => {
      api
        .walletBalances(account.address)
        .then(({ tokens }) => setSolBalance(tokens.find(x => x.symbol === 'SOL')?.raw ?? '0'))
        .catch(() => setSolBalance(null));
    }, [account.address]),
  );

  const onCopyAddress = useCallback(async () => {
    await Clipboard.setStringAsync(account.address);
    showSuccess(t('home.addressCopied'));
  }, [account, t]);

  const [askDisconnect, setAskDisconnect] = useState(false);
  const onConfirmDisconnect = useCallback(() => {
    setAskDisconnect(false);
    dispatch(disconnect());
  }, [dispatch]);

  const [signingTestRole, setSigningTestRole] = useState(null);
  const onSigningTest = useCallback(
    async role => {
      setSigningTestRole(role);
      const result = await dispatch(runSigningTest(role));
      setSigningTestRole(null);
      if (runSigningTest.fulfilled.match(result)) {
        const { signature, sentBy } = result.payload;
        const key = role === 'taker' && sentBy === 'server' ? 'takerOkServerSent' : `${role}Ok`;
        showSuccess(t(`signingTest.${key}`), shortAddress(signature));
      }
    },
    [dispatch, t],
  );

  const env = getEnvVars();
  return {
    account,
    solBalance: solBalance != null ? `${formatSol(solBalance)} SOL` : '–',
    language: i18n.language,
    onLanguage: code => setLanguage(code),
    currency,
    onCurrency: value => dispatch(chooseCurrency(value)),
    onCopyAddress,
    onOpenExplorer: () =>
      navigation.navigate(Routes.WebViewScreen, { url: explorerAddressUrl(account.address), title: t('web.solana') }),
    onDisconnect: () => setAskDisconnect(true),
    askDisconnect,
    onConfirmDisconnect,
    onKeepConnected: () => setAskDisconnect(false),
    showSigningTest: env.name === 'staging',
    signingTestRole,
    onSigningTest,
    version: `${Constants.expoConfig?.version ?? ''} · ${env.name} · ${env.cluster}`,
  };
};
