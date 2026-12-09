import React from 'react';
import { Pressable, Text, View } from 'react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { formatMoney, formatPercent } from '../../../utils/converter';
import styles from './styles';

// One token in a list: symbol, name, price in the chosen currency and the 24h change.
const TokenRow = ({ symbol, name, price, currency, onPress, last = false }) => {
  const change = price?.change24hPct;
  const changeColor = change == null ? variable.color.gray15 : change >= 0 ? variable.color.green : variable.color.red;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && { opacity: variable.buttonOpacity }]}>
      <View style={styles.badge}>
        <Text style={labelStyles.tinyPrimaryLabel700}>{symbol.slice(0, 4)}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={labelStyles.normalDarkLabel600}>{symbol}</Text>
        {name ? <Text style={labelStyles.tinyGray15Label400}>{name}</Text> : null}
      </View>
      <View style={styles.right}>
        <Text style={labelStyles.normalDarkLabel600}>{formatMoney(price?.[currency], currency)}</Text>
        <Text style={[labelStyles.tinyDarkLabel500, { color: changeColor }]}>{formatPercent(change)}</Text>
      </View>
    </Pressable>
  );
};

export { TokenRow };
