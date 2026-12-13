import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    borderRadius: Metrics.radius.lg,
    padding: Metrics.padding.outer,
    marginBottom: Metrics.spacing.sm,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  flex: {
    flex: 1,
  },
});
