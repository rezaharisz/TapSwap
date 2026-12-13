import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, ShieldCheck } from 'lucide-react-native';
import { Pill } from '../../atoms/Pill';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import { formatUsd } from '../../../utils/converter';
import styles from './styles';

const DOT = {
  green: variable.color.levelGreen,
  yellow: variable.color.levelYellow,
  red: variable.color.levelRed,
  info: variable.color.blue,
};

const authority = (t, id, value, level) =>
  level === 'info' ? t(`safety.${id}Issuer`) : t(`safety.${id}${value === true ? 'On' : value === false ? 'Off' : 'Unknown'}`);

const checkText = (t, { id, level, value }) => {
  switch (id) {
    case 'honeypot':
      return t('safety.honeypot');
    case 'mintAuthority':
    case 'freezeAuthority':
      return authority(t, id, value, level);
    case 'top10':
      return value == null ? t('safety.top10Unknown') : t('safety.top10', { pct: `${Number(value).toFixed(1)}%` });
    case 'liquidity':
      return value > 0 ? t('safety.liquidity', { amount: formatUsd(value) }) : t('safety.noLiquidity');
    case 'poolAge':
      return value == null ? t('safety.poolAgeUnknown') : t('safety.poolAge', { days: Math.floor(value).toLocaleString('en-US') });
    default:
      return id;
  }
};

const SafetyCard = ({ symbol, data, loading, failed }) => {
  const { t } = useTranslation();
  const safety = data?.safety;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ShieldCheck size={Metrics.icon.sm} color={variable.color.primary} />
        <Text style={[labelStyles.normalDarkLabel600, styles.title]} numberOfLines={1}>
          {t('safety.title', { symbol })}
        </Text>
        {safety ? <Pill tone={safety.level} label={t(`safety.${safety.level}`)} /> : null}
      </View>
      {loading && !safety ? <ActivityIndicator style={styles.gap} color={variable.color.primary} /> : null}
      {failed && !safety ? <Text style={[labelStyles.smallGray15Label400, styles.gap]}>{t('safety.unavailable')}</Text> : null}
      {safety?.listed ? (
        <View style={[styles.row, styles.gap]}>
          <BadgeCheck size={Metrics.icon.sm} color={variable.color.blue} />
          <Text style={labelStyles.smallDarkLabel500}>{t('safety.listed')}</Text>
        </View>
      ) : null}
      {safety?.checks.map(check => (
        <View key={check.id} style={[styles.row, styles.gap]}>
          <View style={[styles.dot, { backgroundColor: DOT[check.level] ?? variable.color.gray14 }]} />
          <Text style={[labelStyles.smallDarkLabel400, styles.flex]}>{checkText(t, check)}</Text>
        </View>
      ))}
    </View>
  );
};

export { SafetyCard };
