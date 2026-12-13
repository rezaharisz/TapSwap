import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  wordmark: {
    letterSpacing: -0.5,
  },
  walletCard: {
    backgroundColor: variable.color.primary,
    borderRadius: Metrics.radius.lg,
    padding: Metrics.padding.outer,
  },
  loading: {
    marginVertical: Metrics.spacing.lg,
  },
  demoNote: {
    opacity: 0.8,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: variable.color.light,
    opacity: 0.4,
    marginVertical: Metrics.spacing.sm,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  pendingCard: {
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    borderRadius: Metrics.radius.lg,
    paddingHorizontal: Metrics.padding.outer,
  },
});
