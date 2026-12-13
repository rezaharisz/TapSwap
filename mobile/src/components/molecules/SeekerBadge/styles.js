import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Metrics.spacing.xs,
    marginTop: Metrics.spacing.xs,
    paddingHorizontal: Metrics.spacing.sm,
    paddingVertical: 2,
    borderRadius: Metrics.radius.circle,
    backgroundColor: variable.color.primarySoft,
  },
  center: {
    alignSelf: 'center',
  },
  label: {
    color: variable.color.primary,
  },
});
