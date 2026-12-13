import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    borderRadius: Metrics.radius.lg,
    padding: Metrics.padding.outer,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  amount: {
    flexShrink: 1,
    marginRight: Metrics.spacing.sm,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Metrics.spacing.sm,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: variable.color.gray2,
  },
  arrow: {
    width: Metrics.icon.xl,
    height: Metrics.icon.xl,
    borderRadius: Metrics.radius.circle,
    backgroundColor: variable.color.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Metrics.spacing.sm,
  },
});
