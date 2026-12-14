import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bot, ChevronRight } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Gap, Pill } from '../../components/atoms';
import { CoinGeckoCredit, EmptyState } from '../../components/molecules';
import { useDemoOffersScreen } from '../../hooks/offer/useDemoOffersScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatAmount, tokenLabel } from '../../utils/converter';
import styles from './styles';

const DemoOffersScreen = () => {
  const { t } = useTranslation();
  const d = useDemoOffersScreen();

  return (
    <ScreenTemplate title={t('demo.title')} onBack={d.onBack} refreshing={d.refreshing} onRefresh={d.onRefresh}>
      <Pill tone="info" label={t('demo.trader')} />
      <Gap height={Metrics.spacing.sm} />
      <Text style={labelStyles.smallGray15Label400}>{t('demo.intro')}</Text>
      <Gap height={Metrics.spacing.md} />
      {d.offers == null ? <ActivityIndicator color={variable.color.primary} /> : null}
      {d.offers?.length === 0 ? <EmptyState icon={Bot} title={t('demo.empty')} description={t('demo.emptyDesc')} /> : null}
      {d.offers?.map(o => (
        <Pressable
          key={o.id}
          onPress={() => d.onPick(o)}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          accessibilityRole="button">
          <View style={styles.flex}>
            <Text style={labelStyles.tinyGray15Label400}>{t('demo.youGet')}</Text>
            <Text style={labelStyles.normalDarkLabel700}>{`${formatAmount(o.give.amount)} ${tokenLabel(o.give)}`}</Text>
            <Gap height={Metrics.spacing.xs} />
            <Text style={labelStyles.tinyGray15Label400}>{t('demo.youPay')}</Text>
            <Text style={labelStyles.normalDarkLabel500}>{`${formatAmount(o.get.amount)} ${tokenLabel(o.get)}`}</Text>
          </View>
          <ChevronRight size={Metrics.icon.md} color={variable.color.gray15} />
        </Pressable>
      ))}
      <Gap height={Metrics.spacing.sm} />
      <Text style={labelStyles.tinyGray15Label400}>{t('demo.realSwap')}</Text>
      <Gap height={Metrics.spacing.sm} />
      <CoinGeckoCredit />
    </ScreenTemplate>
  );
};

export default DemoOffersScreen;
