import React from 'react';
import { ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { History } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { EmptyState, SwapRow } from '../../components/molecules';
import { useHistoryScreen } from '../../hooks/history/useHistoryScreen';
import variable from '../../styles/variable';
import { formatDateTime, shortAddress } from '../../utils/converter';
import styles from './styles';

const HistoryScreen = () => {
  const { t, i18n } = useTranslation();
  const h = useHistoryScreen();

  return (
    <ScreenTemplate title={t('history.title')} refreshing={h.refreshing} onRefresh={h.onRefresh}>
      {h.swaps == null ? (
        h.failed ? (
          <EmptyState title={t('history.unavailable')} description={t('home.pullToRetry')} />
        ) : (
          <ActivityIndicator style={styles.loading} color={variable.color.primary} />
        )
      ) : h.swaps.length === 0 ? (
        <EmptyState icon={History} title={t('history.empty')} description={t('history.emptyDesc')} fill />
      ) : (
        h.swaps.map((swap, i) => (
          <SwapRow
            key={swap.signature}
            gave={swap.gave}
            got={swap.got}
            title={t('history.with', { address: shortAddress(swap.other) })}
            subtitle={formatDateTime(swap.time, i18n.language)}
            onPress={() => h.onOpen(swap)}
            last={i === h.swaps.length - 1}
          />
        ))
      )}
    </ScreenTemplate>
  );
};

export default HistoryScreen;
