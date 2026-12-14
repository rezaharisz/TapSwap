import { useCallback, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as Clipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import api from '../../api';
import { chooseCurrency, fetchFeatured } from '../../redux/MarketReducer';
import { Routes } from '../../navigators/config/routes';
import { errorMessage, showError, showSuccess } from '../../utils/errors';
import { decodeOfferQr } from '../../utils/converter';
import constants from '../../utils/constants';
import { getEnvVars } from '../../Environment';
import { RESUMABLE, clearActiveOffer, getActiveOffer } from '../../utils/activeOffer';

export const useHomeScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const account = useSelector(state => state.wallet.account);
  const featured = useSelector(state => state.market.featured);
  const currency = useSelector(state => state.market.currency);
  const [balances, setBalances] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      dispatch(fetchFeatured());
      const { tokens } = await api.walletBalances(account.address);
      const { prices } = tokens.length ? await api.prices(tokens.map(x => x.mint)) : { prices: {} };
      setBalances(tokens.map(x => ({ ...x, price: prices[x.mint] ?? null })));
      setLoadFailed(false);
      return true;
    } catch (e) {
      setLoadFailed(true);
      return e;
    }
  }, [account.address, dispatch]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, constants.timing.pricePollMs);
      return () => clearInterval(timer);
    }, [load]),
  );

  const [pending, setPending] = useState(null);
  const checkPending = useCallback(async () => {
    const saved = await getActiveOffer();
    if (!saved || saved.maker !== account.address) {
      setPending(null);
      return;
    }
    try {
      const offer = await api.offer(saved.id, { key: saved.key });
      if (RESUMABLE.includes(offer.status)) {
        setPending({ offer, key: saved.key });
        return;
      }
    } catch (e) {
      if (e.status !== 404) return;
    }
    setPending(null);
    clearActiveOffer(saved.id);
  }, [account.address]);

  useFocusEffect(
    useCallback(() => {
      checkPending();
    }, [checkPending]),
  );

  const onResumeOffer = useCallback(() => {
    if (pending) navigation.navigate(Routes.ShowOfferScreen, pending);
  }, [navigation, pending]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    checkPending();
    const result = await load();
    setRefreshing(false);
    if (result !== true) showError(result);
  }, [checkPending, load]);

  const tokens = useMemo(() => {
    if (!balances) return null;
    return balances
      .map(b => {
        const f = featured.find(x => x.mint === b.mint || x.devnetMint === b.mint);
        const unit = b.price?.[currency];
        return {
          ...b,
          price: b.price ? { ...b.price, change24hPct: f?.price?.change24hPct ?? null } : null,
          value: unit != null ? unit * Number(b.amount) : null,
        };
      })
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  }, [balances, currency, featured]);
  const total = tokens?.reduce((sum, x) => sum + (x.value ?? 0), 0) ?? null;

  const onCopyAddress = useCallback(async () => {
    await Clipboard.setStringAsync(account.address);
    showSuccess(t('home.addressCopied'));
  }, [account, t]);

  const onToggleCurrency = useCallback(
    () => dispatch(chooseCurrency(currency === constants.currency.usd ? constants.currency.idr : constants.currency.usd)),
    [currency, dispatch],
  );

  const devnet = getEnvVars().cluster === 'devnet';
  const hasDemoTokens = tokens?.some(x => x.symbol?.startsWith('demo-')) ?? true;
  const [claiming, setClaiming] = useState(false);
  const onGetDemoTokens = useCallback(async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      const pack = await api.starterPack(account.address);
      showSuccess(t('home.demoTokensSent'), pack.sol ? t('home.demoTokensSol', { sol: pack.sol }) : undefined);
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setClaiming(false);
    }
  }, [account.address, claiming, load, t]);

  const [scanning, setScanning] = useState(false);
  const onMakeOffer = useCallback(() => navigation.navigate(Routes.MakeOfferScreen), [navigation]);
  const onDemoTrader = useCallback(() => navigation.navigate(Routes.DemoOffersScreen), [navigation]);

  const onScanned = useCallback(
    async text => {
      const code = decodeOfferQr(text);
      if (!code) return t('offer.notAnOffer');
      try {
        const offer = await api.offer(code.offerId, { nonce: code.nonce });
        if (offer.maker === account.address) return t('offerError.own');
        setScanning(false);
        navigation.navigate(Routes.ReviewOfferScreen, { id: code.offerId, nonce: code.nonce, offer });
        return null;
      } catch (e) {
        return errorMessage(e);
      }
    },
    [account, navigation, t],
  );

  return {
    demoPrices: devnet,
    showDemoTokens: devnet && !hasDemoTokens,
    showDemoTrader: devnet && tokens != null && hasDemoTokens,
    onDemoTrader,
    claiming,
    onGetDemoTokens,
    account,
    tokens,
    total,
    currency,
    refreshing,
    loadFailed,
    onRefresh,
    onCopyAddress,
    onToggleCurrency,
    onMakeOffer,
    pending: pending?.offer ?? null,
    onResumeOffer,
    onScanOffer: () => setScanning(true),
    scanning,
    onCloseScanner: () => setScanning(false),
    onScanned,
  };
};
