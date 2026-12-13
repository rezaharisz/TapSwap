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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  title: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  dot: {
    width: Metrics.spacing.sm,
    height: Metrics.spacing.sm,
    borderRadius: Metrics.radius.circle,
    marginHorizontal: Metrics.spacing.xs,
  },
  flex: {
    flex: 1,
  },
  gap: {
    marginTop: Metrics.spacing.sm,
  },
});
