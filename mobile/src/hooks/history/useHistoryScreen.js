import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';

export const useHistoryScreen = () => {
  const navigation = useNavigation();
  const address = useSelector(state => state.wallet.account.address);
  const [swaps, setSwaps] = useState(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { swaps: list } = await api.walletHistory(address);
      setSwaps(list);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [address]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return {
    swaps: swaps?.map(s => ({
      ...s,
      gave: s.role === 'maker' ? s.give : s.get,
      got: s.role === 'maker' ? s.get : s.give,
      other: s.role === 'maker' ? s.taker : s.maker,
    })),
    failed,
    refreshing,
    onRefresh,
    onOpen: swap => navigation.navigate(Routes.ReceiptScreen, { history: swap }),
  };
};
