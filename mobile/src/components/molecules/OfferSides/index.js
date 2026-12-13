import React from 'react';
import { Text, View } from 'react-native';
import { ArrowDownUp } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import { formatAmount } from '../../../utils/converter';
import styles from './styles';

const OfferSides = ({ rows }) => (
  <View style={styles.card}>
    {rows.map((row, i) => (
      <React.Fragment key={row.label}>
        {i > 0 ? (
          <View style={styles.divider}>
            <View style={styles.line} />
            <View style={styles.arrow}>
              <ArrowDownUp size={Metrics.icon.sm} color={variable.color.primary} />
            </View>
            <View style={styles.line} />
          </View>
        ) : null}
        <Text style={labelStyles.smallGray15Label400}>{row.label}</Text>
        <View style={styles.amountRow}>
          <Text style={[labelStyles.extraLargeDarkLabel700, styles.amount]} numberOfLines={1} adjustsFontSizeToFit>
            {formatAmount(row.amount)}
          </Text>
          <Text style={labelStyles.mediumPrimaryLabel600}>{row.symbol}</Text>
        </View>
        {row.value ? <Text style={labelStyles.smallGray15Label400}>{row.value}</Text> : null}
      </React.Fragment>
    ))}
  </View>
);

export { OfferSides };
