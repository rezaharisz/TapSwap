import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowDownUp } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import { formatAmount } from '../../../utils/converter';
import styles from './styles';

const SwapRow = ({ gave, got, title, subtitle, onPress, last = false }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={({ pressed }) => [styles.row, !last && styles.divider, pressed && { opacity: variable.buttonOpacity }]}>
    <View style={styles.icon}>
      <ArrowDownUp size={Metrics.icon.md} color={variable.color.primary} />
    </View>
    <View style={styles.middle}>
      <Text style={labelStyles.normalDarkLabel600} numberOfLines={1}>
        {title}
      </Text>
      <Text style={labelStyles.tinyGray15Label400} numberOfLines={1}>
        {subtitle}
      </Text>
    </View>
    <View style={styles.right}>
      <Text style={labelStyles.smallGreenLabel600} numberOfLines={1}>
        +{formatAmount(got.amount)} {got.symbol}
      </Text>
      <Text style={labelStyles.tinyGray15Label400} numberOfLines={1}>
        −{formatAmount(gave.amount)} {gave.symbol}
      </Text>
    </View>
  </Pressable>
);

export { SwapRow };
