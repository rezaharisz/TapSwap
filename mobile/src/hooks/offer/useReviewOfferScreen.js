import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { isUserCancel, signAndSendTransactions } from '../../utils/wallet';
import { checkSwap } from '../../utils/swapCheck';
import { showError } from '../../utils/errors';
import constants from '../../utils/constants';

const POLL_MS = 1500;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const sameSide = (a, b) => a.mint === b.mint && Number(a.amount) === Number(b.amount);

export const useReviewOfferScreen = () => {
  const navigation = useNavigation();
  const { params } = useRoute();
  const { t } = useTranslation();
  const me = useSelector(state => state.wallet.account.address);
  const shown = params.source === 'demo' ? params.demo : params.offer;

  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [tokenFailed, setTokenFailed] = useState(false);
  const [step, setStep] = useState('review');
  const [confirmed, setConfirmed] = useState(false);
  const [typedAmount, setTypedAmount] = useState('');
  const [offer, setOffer] = useState(null);
  const keyRef = useRef(null);
  const alive = useRef(true);
  useEffect(() => () => (alive.current = false), []);

  useEffect(() => {
    api
      .quote({ give: shown.give.mint, giveAmount: shown.give.amount, get: shown.get.mint, getAmount: shown.get.amount })
      .then(setQuote)
      .catch(() => setQuote(null))
      .finally(() => setQuoteLoading(false));
    api
      .token(shown.give.mint)
      .then(setToken)
      .catch(() => setTokenFailed(true));
  }, [shown]);

  const band = quote?.band;
  const against = band?.favours === 'maker';
  const level = quoteLoading ? null : (band?.level ?? constants.level.unknown);
  const confirmMode = level === constants.level.red && against ? 'type' : (level === constants.level.yellow && against) || level === constants.level.unknown ? 'tick' : null;
  const confirmOk = confirmMode === 'type' ? Number(typedAmount.replace(',', '.')) === Number(shown.get.amount) : confirmMode === 'tick' ? confirmed : true;

  const waitForMaker = useCallback(async current => {
    let latest = current;
    while (alive.current && latest.status !== 'awaiting_taker') {
      if (latest.status === 'cancelled' || latest.status === 'expired') throw new Error(t('review.cancelled'));
      if (latest.status === 'needs_refresh') {
        if (latest.demo) latest = await api.refreshOffer(latest.id, keyRef.current);
        else setStep('makerMustRefresh');
      } else {
        setStep('waitingMaker');
      }
      if (latest.status === 'awaiting_taker') break;
      await sleep(POLL_MS);
      latest = await api.offer(latest.id, { key: keyRef.current });
      setOffer(latest);
    }
    return latest;
  }, [t]);

  const signAndSend = useCallback(
    async current => {
      try {
        const ready = await waitForMaker(current);
        if (!alive.current) return;
        setOffer(ready);
        const problems = checkSwap(ready.transaction, { maker: ready.maker, taker: me, give: ready.give, get: ready.get });
        if (problems.length) {
          console.warn('Swap check failed', problems);
          showError(t('offer.checkFailed'));
          setStep('retry');
          return;
        }
        setStep('signing');
        const [signature] = await signAndSendTransactions([ready.transaction]);
        setStep('sending');
        const done = await api.takerSignature(ready.id, keyRef.current, signature);
        if (alive.current) navigation.replace(Routes.ReceiptScreen, { offer: done, role: 'taker' });
      } catch (e) {
        if (!alive.current) return;
        if (!isUserCancel(e)) showError(e);
        setStep('retry');
      }
    },
    [me, navigation, t, waitForMaker],
  );

  const onAccept = useCallback(async () => {
    setStep('joining');
    let joined;
    try {
      joined =
        params.source === 'demo'
          ? await api.takeDemoOffer(shown.id, { taker: me, getAmount: shown.get.amount })
          : await api.acceptOffer(shown.id, { nonce: params.nonce, taker: me });
    } catch (e) {
      showError(e);
      setStep('review');
      return;
    }
    keyRef.current = joined.key;
    setOffer(joined);
    if (!sameSide(joined.give, shown.give) || !sameSide(joined.get, shown.get)) {
      showError(t('offer.checkFailed'));
      setStep('retry');
      return;
    }
    await signAndSend(joined);
  }, [me, params, shown, signAndSend, t]);

  const onRetry = useCallback(async () => {
    try {
      const latest = await api.offer(offer.id, { key: keyRef.current });
      setOffer(latest);
      await signAndSend(latest);
    } catch (e) {
      showError(e);
    }
  }, [offer, signAndSend]);

  return {
    shown,
    demo: params.source === 'demo',
    quote,
    quoteLoading,
    token,
    tokenFailed,
    step,
    offer,
    confirmMode,
    confirmed,
    onToggleConfirmed: () => setConfirmed(v => !v),
    typedAmount,
    setTypedAmount,
    canAccept: step === 'review' && !quoteLoading && confirmOk,
    deviationPct: band?.deviationPct,
    onAccept,
    onRetry,
    onBack: () => navigation.goBack(),
  };
};
