import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  flex: {
    flex: 1,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    minHeight: Metrics.touchTarget,
  },
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    marginTop: Metrics.spacing.sm,
    minHeight: Metrics.touchTarget,
  },
  typeBox: {
    marginTop: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.levelRedSoft,
  },
});
