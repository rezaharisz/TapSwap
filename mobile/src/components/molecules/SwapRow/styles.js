import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Metrics.paddingVertical.outer,
    minHeight: Metrics.touchTarget,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: variable.color.gray2,
  },
  icon: {
    width: Metrics.icon.xxl,
    height: Metrics.icon.xxl,
    borderRadius: Metrics.radius.circle,
    backgroundColor: variable.color.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    marginHorizontal: Metrics.spacing.sm,
  },
  right: {
    alignItems: 'flex-end',
    maxWidth: '45%',
  },
});
