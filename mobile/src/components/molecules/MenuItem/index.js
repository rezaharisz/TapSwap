import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const MenuItem = ({ icon: Icon, title, subtitle, value, onPress, tone = 'default', chevron = true, last = false }) => {
  const iconColor =
    tone === 'danger' ? variable.color.warning : tone === 'warning' ? variable.color.orange : variable.color.primary;
  const iconBg =
    tone === 'danger' ? variable.color.warningSoft : tone === 'warning' ? variable.color.orangeSoft : variable.color.primarySoft;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}>
      {Icon ? (
        <View style={[styles.icon, { backgroundColor: iconBg }]}>
          <Icon size={Metrics.icon.md} color={iconColor} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={tone === 'danger' ? labelStyles.normalWarningLabel600 : labelStyles.normalDarkLabel600}>{title}</Text>
        {subtitle ? <Text style={labelStyles.smallGray15Label400}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={labelStyles.smallGray15Label500}>{value}</Text> : null}
      {chevron ? <ChevronRight size={Metrics.icon.md} color={variable.color.hint} /> : null}
    </Pressable>
  );
};

export { MenuItem };
