import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { isUserCancel, signTransactions } from '../../utils/wallet';
import { checkSwap } from '../../utils/swapCheck';
import { showError, showSuccess } from '../../utils/errors';
import { RESUMABLE, clearActiveOffer } from '../../utils/activeOffer';

const POLL_MS = 2000;
const ACTIVE = ['open', 'awaiting_maker', 'awaiting_taker', 'needs_refresh'];

export const useShowOfferScreen = () => {
  const navigation = useNavigation();
  const { params } = useRoute();
  const { t } = useTranslation();
  const { key } = params;
  const [offer, setOffer] = useState(params.offer);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(null);
  const statusRef = useRef(offer.status);
  const leaving = useRef(false);
  statusRef.current = offer.status;

  useEffect(() => {
    let alive = true;
    const poll = setInterval(async () => {
      try {
        const latest = await api.offer(offer.id, { key });
        if (alive) setOffer(latest);
      } catch (e) {
        if (alive && e.status === 404) setOffer(prev => ({ ...prev, status: 'expired' }));
      }
    }, POLL_MS);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      alive = false;
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [offer.id, key]);

  useEffect(() => {
    if (!RESUMABLE.includes(offer.status)) clearActiveOffer(offer.id);
  }, [offer.id, offer.status]);

  useEffect(() => {
    if (offer.status === 'filled' && !leaving.current) {
      leaving.current = true;
      navigation.replace(Routes.ReceiptScreen, { offer, role: 'maker' });
    }
  }, [navigation, offer]);

  const run = useCallback(async (name, task) => {
    setBusy(name);
    try {
      await task();
    } catch (e) {
      console.warn(`Offer ${name} failed:`, e?.code ?? '', e?.message, e?.stack?.split('\n').slice(0, 4).join(' | '));
      if (!isUserCancel(e)) showError(e);
    } finally {
      setBusy(null);
    }
  }, []);

  const onSign = useCallback(
    () =>
      run('sign', async () => {
        const problems = checkSwap(offer.transaction, offer);
        if (problems.length) {
          console.warn('Swap check failed', problems);
          showError(t('offer.checkFailed'));
          return;
        }
        const [signed] = await signTransactions([offer.transaction]);
        setOffer(await api.makerSignature(offer.id, key, signed));
      }),
    [key, offer, run, t],
  );

  const onRefresh = useCallback(() => run('refresh', async () => setOffer(await api.refreshOffer(offer.id, key))), [key, offer.id, run]);
  const onNewQr = useCallback(() => run('reopen', async () => setOffer(await api.refreshOffer(offer.id, key, true))), [key, offer.id, run]);

  const [askCancel, setAskCancel] = useState(false);
  const afterCancel = useRef(null);
  const confirmCancel = useCallback(after => {
    afterCancel.current = after;
    setAskCancel(true);
  }, []);
  const onConfirmCancel = useCallback(
    () =>
      run('cancel', async () => {
        await api.cancelOffer(offer.id, key).catch(() => {});
        await clearActiveOffer(offer.id);
        leaving.current = true;
        setAskCancel(false);
        showSuccess(t('show.cancelled'));
        afterCancel.current?.();
      }),
    [key, offer.id, run, t],
  );

  useEffect(
    () =>
      navigation.addListener('beforeRemove', e => {
        if (leaving.current) return;
        if (statusRef.current === 'sending') {
          e.preventDefault();
          return;
        }
        if (!ACTIVE.includes(statusRef.current)) return;
        e.preventDefault();
        confirmCancel(() => navigation.dispatch(e.data.action));
      }),
    [confirmCancel, navigation],
  );

  const msLeft = until => (until ? Math.max(0, until - now) : null);

  return {
    offer,
    busy,
    openFor: msLeft(offer.expiresAt),
    signWithin: msLeft(offer.txExpiresAt),
    onSign,
    onRefresh,
    onNewQr,
    onCancel: () => confirmCancel(() => navigation.goBack()),
    askCancel,
    onConfirmCancel,
    onKeepOffer: () => setAskCancel(false),
    onBack: () => navigation.goBack(),
  };
};
