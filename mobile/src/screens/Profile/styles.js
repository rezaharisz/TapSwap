import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  section: {
    marginBottom: Metrics.spacing.sm,
    textTransform: 'uppercase',
  },
  group: {
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    borderRadius: Metrics.radius.lg,
    paddingHorizontal: Metrics.padding.outer,
    paddingVertical: Metrics.spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Metrics.spacing.sm,
    marginTop: Metrics.spacing.sm,
  },
  row: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
  version: {
    textAlign: 'center',
  },
});
