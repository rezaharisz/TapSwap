import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as Clipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import { chooseCurrency, fetchFeatured } from '../../redux/MarketReducer';
import { disconnect, runSigningTest } from '../../redux/WalletReducer';
import { showError, showSuccess } from '../../utils/errors';
import { shortAddress } from '../../utils/converter';
import constants from '../../utils/constants';
import { getEnvVars } from '../../Environment';

export const useHomeScreen = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const account = useSelector(state => state.wallet.account);
  const featured = useSelector(state => state.market.featured);
  const currency = useSelector(state => state.market.currency);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    const result = await dispatch(fetchFeatured());
    setLoadFailed(fetchFeatured.rejected.match(result));
    return result;
  }, [dispatch]);

  // Prices on open, then every 30 s while Home is mounted (the server caches CoinGecko for 30 s).
  useEffect(() => {
    load();
    const timer = setInterval(load, constants.timing.pricePollMs);
    return () => clearInterval(timer);
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const result = await load();
    setRefreshing(false);
    if (fetchFeatured.rejected.match(result)) showError(result.payload);
  }, [load]);

  const onCopyAddress = useCallback(async () => {
    await Clipboard.setStringAsync(account.address);
    showSuccess(t('home.addressCopied'));
  }, [account, t]);

  const onToggleCurrency = useCallback(
    () => dispatch(chooseCurrency(currency === constants.currency.usd ? constants.currency.idr : constants.currency.usd)),
    [currency, dispatch],
  );

  // Offer screens come next (draft section 11, Thu 10 Dec).
  const onComingSoon = useCallback(() => showSuccess(t('appMessage.comingSoon')), [t]);

  const onDisconnect = useCallback(() => dispatch(disconnect()), [dispatch]);

  // Signing test (staging only, temporary)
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

  return {
    account,
    featured,
    currency,
    refreshing,
    loadFailed,
    onRefresh,
    onCopyAddress,
    onToggleCurrency,
    onMakeOffer: onComingSoon,
    onScanOffer: onComingSoon,
    onDemoSwap: onComingSoon,
    onDisconnect,
    showSigningTest: getEnvVars().name === 'staging',
    signingTestRole,
    onSigningTest,
  };
};
