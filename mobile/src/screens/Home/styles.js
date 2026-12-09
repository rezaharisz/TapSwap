import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  walletCard: {
    backgroundColor: variable.color.primary,
    borderRadius: Metrics.radius.lg,
    padding: Metrics.padding.outer,
  },
  walletTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Metrics.spacing.xs,
  },
  copyIcon: {
    marginLeft: Metrics.spacing.sm,
  },
  actions: {
    flexDirection: 'row',
  },
  action: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currency: {
    flexDirection: 'row',
  },
});
