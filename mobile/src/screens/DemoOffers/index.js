import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Sparkles } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Gap, Pill } from '../../components/atoms';
import { CoinGeckoCredit, EmptyState } from '../../components/molecules';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { showError } from '../../utils/errors';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatAmount, tokenLabel } from '../../utils/converter';
import styles from './styles';

const DemoOffersScreen = () => {
  const { t } = useTranslation();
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

  return (
    <ScreenTemplate title={t('demo.title')} onBack={() => navigation.goBack()} refreshing={refreshing} onRefresh={onRefresh}>
      <Pill tone="info" label={t('offer.demoCounterparty')} />
      <Gap height={Metrics.spacing.sm} />
      <Text style={labelStyles.smallGray15Label400}>{t('demo.intro')}</Text>
      <Gap height={Metrics.spacing.md} />
      {offers == null ? <ActivityIndicator color={variable.color.primary} /> : null}
      {offers?.length === 0 ? <EmptyState icon={Sparkles} title={t('demo.empty')} description={t('demo.emptyDesc')} /> : null}
      {offers?.map(o => (
        <Pressable
          key={o.id}
          onPress={() => navigation.navigate(Routes.ReviewOfferScreen, { source: 'demo', demo: o })}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          accessibilityRole="button">
          <View style={styles.flex}>
            <Text style={labelStyles.tinyGray15Label400}>{t('demo.gives')}</Text>
            <Text style={labelStyles.normalDarkLabel700}>{`${formatAmount(o.give.amount)} ${tokenLabel(o.give)}`}</Text>
            <Gap height={Metrics.spacing.xs} />
            <Text style={labelStyles.tinyGray15Label400}>{t('demo.wants')}</Text>
            <Text style={labelStyles.normalDarkLabel500}>{`${formatAmount(o.get.amount)} ${tokenLabel(o.get)}`}</Text>
          </View>
          <ChevronRight size={Metrics.icon.md} color={variable.color.gray15} />
        </Pressable>
      ))}
      <Gap height={Metrics.spacing.sm} />
      <CoinGeckoCredit />
    </ScreenTemplate>
  );
};

export default DemoOffersScreen;
