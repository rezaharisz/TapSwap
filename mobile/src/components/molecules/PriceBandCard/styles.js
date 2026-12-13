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
  center: {
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  gap: {
    marginTop: Metrics.spacing.xs,
  },
  savings: {
    marginTop: Metrics.spacing.sm,
    paddingTop: Metrics.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: variable.color.gray2,
  },
});
