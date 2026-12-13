import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export const sheetEdge = {
  borderWidth: 1,
  borderBottomWidth: 0,
  borderColor: variable.color.borderCard,
  boxShadow: '0px -6px 20px 0px rgba(13, 13, 13, 0.14)',
};

export default StyleSheet.create({
  flex: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: variable.color.overlay,
  },
  sheet: {
    maxHeight: '85%',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
    borderTopLeftRadius: Metrics.radius.lg,
    borderTopRightRadius: Metrics.radius.lg,
    backgroundColor: variable.color.light,
    ...sheetEdge,
  },
  handle: {
    alignSelf: 'center',
    width: Metrics.spacing.xlg,
    height: 4,
    borderRadius: Metrics.radius.circle,
    backgroundColor: variable.color.gray2,
  },
  body: {
    flexGrow: 0,
  },
});
