import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Scale } from 'lucide-react-native';
import { Pill } from '../../atoms/Pill';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import { formatUsd } from '../../../utils/converter';
import styles from './styles';

const pct = n => `${n < 10 ? n.toFixed(1) : Math.round(n)}%`;
const cents = n => (n < 1 ? `$${n.toFixed(2)}` : formatUsd(n));

const PriceBandCard = ({ quote, loading, role }) => {
  const { t } = useTranslation();
  if (loading && !quote) {
    return (
      <View style={[styles.card, styles.center]}>
        <ActivityIndicator color={variable.color.primary} />
      </View>
    );
  }
  if (!quote) return null;

  const { band, savings, getUsd } = quote;
  const level = band?.level ?? 'unknown';
  const favour =
    band?.favours && band.favours !== 'even' && level !== 'green'
      ? t(band.favours === role ? 'band.favoursYou' : 'band.favoursThem')
      : null;
  const bandLabel = level === 'unknown' ? t('band.unknown') : t(`band.${level}`, { pct: pct(band.deviationPct) });

  const side = role === 'taker' ? savings?.buy : savings?.sell;
  let savingsText = null;
  if (savings && !savings.pool) savingsText = t('savings.noPool');
  else if (role === 'taker' && side?.tooSmall) savingsText = t('savings.poolTooSmall');
  else if (side?.poolUsd != null && getUsd != null) {
    savingsText = t(role === 'taker' ? 'savings.buy' : 'savings.sell', { pool: formatUsd(side.poolUsd), here: formatUsd(getUsd) });
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Scale size={Metrics.icon.sm} color={variable.color.primary} />
        <Pill tone={level === 'unknown' ? 'muted' : level} label={favour ? `${bandLabel}, ${favour}` : bandLabel} />
      </View>
      <Text style={[labelStyles.tinyGray15Label400, styles.gap]}>{t('band.basis')}</Text>
      {savingsText ? (
        <View style={styles.savings}>
          <Text style={labelStyles.smallDarkLabel500}>{savingsText}</Text>
          {side?.savedUsd > 0.005 ? (
            <Text style={[labelStyles.smallGreenLabel600, styles.gap]}>{t('savings.saved', { amount: cents(side.savedUsd) })}</Text>
          ) : null}
          {savings.pool ? (
            <Text style={[labelStyles.tinyGray15Label400, styles.gap]}>
              {t('savings.basis', { pool: savings.pool.name, liquidity: formatUsd(savings.pool.liquidityUsd) })}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

export { PriceBandCard };
