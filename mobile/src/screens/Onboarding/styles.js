import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

const ART_SIZE = Metrics.logo.lg * 1.6;
const DOT_SIZE = Metrics.spacing.sm;

export default StyleSheet.create({
  topBar: {
    minHeight: Metrics.touchTarget,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  list: {
    flex: 1,
  },
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Metrics.spacing.md,
  },
  art: {
    width: ART_SIZE,
    height: ART_SIZE,
    borderRadius: ART_SIZE / 2,
    backgroundColor: variable.color.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Metrics.spacing.sm,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: variable.color.primarySoftBorder,
  },
  dotActive: {
    width: DOT_SIZE * 3,
    backgroundColor: variable.color.primary,
  },
  buttons: {
    flexDirection: 'row',
    gap: Metrics.spacing.sm,
  },
  button: {
    flex: 1,
  },
});
