import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BadgeCheck } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const SeekerBadge = ({ verified, center = false }) => {
  const { t } = useTranslation();
  if (verified !== true) return null;
  return (
    <View style={[styles.badge, center && styles.center]}>
      <BadgeCheck size={Metrics.icon.sm} color={variable.color.primary} />
      <Text style={[labelStyles.tinyDarkLabel600, styles.label]}>{t('seeker.verified')}</Text>
    </View>
  );
};

export { SeekerBadge };
