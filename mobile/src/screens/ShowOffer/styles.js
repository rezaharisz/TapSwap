import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  center: {
    alignItems: 'center',
    paddingVertical: Metrics.spacing.md,
  },
  textCenter: {
    textAlign: 'center',
  },
  qrBox: {
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.light,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
  },
});
