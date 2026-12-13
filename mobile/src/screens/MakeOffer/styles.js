import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: Metrics.touchTarget,
    paddingHorizontal: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.fieldBackground,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Metrics.spacing.sm,
  },
});
