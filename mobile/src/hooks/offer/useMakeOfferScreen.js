import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { fetchFeatured } from '../../redux/MarketReducer';
import { Routes } from '../../navigators/config/routes';
import { showError } from '../../utils/errors';
import { formatAmount, toAmountString, tokenLabel } from '../../utils/converter';
import { getEnvVars } from '../../Environment';

const QUOTE_DELAY_MS = 500;
const WSOL = 'So11111111111111111111111111111111111111112';

const cleanAmount = text => {
  const s = text.replace(',', '.').replace(/[^0-9.]/g, '');
  const [whole, ...rest] = s.split('.');
  return rest.length ? `${whole}.${rest.join('')}` : whole;
};
const positive = s => Number(s) > 0;

export const useMakeOfferScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const account = useSelector(state => state.wallet.account);
  const featured = useSelector(state => state.market.featured);

  const [balances, setBalances] = useState([]);
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [give, setGive] = useState(null);
  const [giveAmount, setGiveAmount] = useState('');
  const [get, setGet] = useState(null);
  const [getAmount, setGetAmount] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [picker, setPicker] = useState(null);
  const [query, setQuery] = useState('');
  const sheetRef = useRef(null);

  useEffect(() => {
    if (!featured.length) dispatch(fetchFeatured());
    api
      .walletBalances(account.address)
      .then(({ tokens }) => setBalances(tokens))
      .catch(showError)
      .finally(() => setBalancesLoading(false));
  }, [account.address, dispatch, featured.length]);

  const giveOptions = useMemo(
    () => balances.map(b => ({ ...b, label: tokenLabel(b), sub: formatAmount(b.amount) })),
    [balances],
  );
  const getOptions = useMemo(() => {
    const onDevnet = getEnvVars().cluster === 'devnet';
    const list = featured
      .map(f => {
        const mint = onDevnet ? f.devnetMint : f.mint;
        if (!mint) return null;
        return { mint, decimals: f.decimals, symbol: onDevnet && mint !== WSOL ? `demo-${f.symbol}` : f.symbol };
      })
      .filter(Boolean);
    for (const b of balances) if (!list.some(x => x.mint === b.mint)) list.push(b);
    return list.map(x => ({ ...x, label: tokenLabel(x) }));
  }, [balances, featured]);

  const options = picker === 'give' ? giveOptions : getOptions.filter(o => o.mint !== give?.mint);
  const filtered = query ? options.filter(o => o.label.toLowerCase().includes(query.toLowerCase())) : options;

  const openPicker = useCallback(which => {
    setPicker(which);
    setQuery('');
    sheetRef.current?.present();
  }, []);

  const onSelect = useCallback(
    item => {
      sheetRef.current?.dismiss();
      if (picker === 'give') {
        setGive(item);
        if (get?.mint === item.mint) setGet(null);
      } else {
        setGet(item);
      }
    },
    [get, picker],
  );

  useEffect(() => {
    setQuote(null);
    if (!give || !get || !positive(giveAmount) || !positive(getAmount)) return undefined;
    setQuoteLoading(true);
    const timer = setTimeout(() => {
      api
        .quote({ give: give.mint, giveAmount, get: get.mint, getAmount })
        .then(setQuote)
        .catch(() => setQuote(null))
        .finally(() => setQuoteLoading(false));
    }, QUOTE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [give, get, giveAmount, getAmount]);

  const onFairAmount = useCallback(async () => {
    if (!give || !get || !positive(giveAmount)) return;
    try {
      const { prices } = await api.prices([give.mint, get.mint]);
      const pg = prices[give.mint]?.usd;
      const pw = prices[get.mint]?.usd;
      if (pg && pw) setGetAmount(toAmountString((Number(giveAmount) * pg) / pw, get.decimals));
      else showError(t('band.unknown'));
    } catch (e) {
      showError(e);
    }
  }, [get, give, giveAmount, t]);

  const notEnough = give && positive(giveAmount) && Number(giveAmount) > Number(give.amount);
  const canCreate = Boolean(give && get && positive(giveAmount) && positive(getAmount) && !notEnough && give.mint !== get.mint);

  const onCreate = useCallback(async () => {
    setCreating(true);
    try {
      const offer = await api.createOffer({
        maker: account.address,
        give: { mint: give.mint, amount: giveAmount },
        get: { mint: get.mint, amount: getAmount },
      });
      navigation.replace(Routes.ShowOfferScreen, { offer, key: offer.key });
    } catch (e) {
      showError(e);
    } finally {
      setCreating(false);
    }
  }, [account.address, get, getAmount, give, giveAmount, navigation]);

  return {
    give,
    get,
    giveAmount,
    getAmount,
    onGiveAmount: text => setGiveAmount(cleanAmount(text)),
    onGetAmount: text => setGetAmount(cleanAmount(text)),
    onMax: () => give && setGiveAmount(give.amount),
    onFairAmount,
    canFair: Boolean(give && get && positive(giveAmount)),
    notEnough,
    quote,
    quoteLoading,
    canCreate,
    creating,
    onCreate,
    balancesLoading,
    sheetRef,
    picker,
    pickerItems: filtered,
    query,
    setQuery,
    openPicker,
    onSelect,
    onBack: () => navigation.goBack(),
  };
};
