import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import api, { explorerAddressUrl } from '../../api';
import { chooseCurrency } from '../../redux/MarketReducer';
import { disconnect } from '../../redux/WalletReducer';
import { setLanguage } from '../../i18n';
import { showSuccess } from '../../utils/errors';
import { formatSol } from '../../utils/converter';
import constants from '../../utils/constants';
import { getEnvVars } from '../../Environment';
import { Routes } from '../../navigators/config/routes';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'id', label: 'Bahasa Indonesia' },
];

export const useSettingsScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { t, i18n } = useTranslation();
  const account = useSelector(state => state.wallet.account);
  const currency = useSelector(state => state.market.currency);
  const [solBalance, setSolBalance] = useState(null);
  const [picker, setPicker] = useState(null);
  const [askDisconnect, setAskDisconnect] = useState(false);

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

  const onConfirmDisconnect = useCallback(() => {
    setAskDisconnect(false);
    dispatch(disconnect());
  }, [dispatch]);

  const currencies = [
    { value: constants.currency.usd, label: 'USD', hint: t('settings.usd') },
    { value: constants.currency.idr, label: 'IDR', hint: t('settings.idr') },
  ];
  const pickers = {
    language: { title: t('settings.chooseLanguage'), options: LANGUAGES, selected: i18n.language, onSelect: setLanguage },
    currency: { title: t('settings.chooseCurrency'), options: currencies, selected: currency, onSelect: value => dispatch(chooseCurrency(value)) },
  };

  const onPick = value => {
    pickers[picker].onSelect(value);
    setPicker(null);
  };

  const env = getEnvVars();
  return {
    account,
    solBalance: solBalance != null ? t('settings.solForFees', { sol: formatSol(solBalance) }) : '–',
    languageLabel: LANGUAGES.find(l => l.value === i18n.language)?.label ?? i18n.language,
    currencyLabel: currencies.find(c => c.value === currency)?.label ?? currency,
    onCopyAddress,
    onOpenExplorer: () =>
      navigation.navigate(Routes.WebViewScreen, { url: explorerAddressUrl(account.address), title: t('web.solana') }),
    picker: picker ? pickers[picker] : null,
    onOpenLanguage: () => setPicker('language'),
    onOpenCurrency: () => setPicker('currency'),
    onPick,
    onClosePicker: () => setPicker(null),
    onDisconnect: () => setAskDisconnect(true),
    askDisconnect,
    onConfirmDisconnect,
    onKeepConnected: () => setAskDisconnect(false),
    version: `${Constants.expoConfig?.version ?? ''} · ${env.name} · ${env.cluster}`,
  };
};
