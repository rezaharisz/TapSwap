import { useCallback, useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { showError } from '../../utils/errors';

export const useDemoOffersScreen = () => {
  const navigation = useNavigation();
  const [offers, setOffers] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setOffers((await api.demoOffers()).offers);
    } catch (e) {
      setOffers([]);
      showError(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onPick = useCallback(offer => navigation.navigate(Routes.ReviewOfferScreen, { source: 'demo', offer }), [navigation]);

  return {
    offers,
    refreshing,
    onRefresh,
    onPick,
    onBack: () => navigation.goBack(),
  };
};
