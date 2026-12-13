import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  walletCard: {
    borderWidth: 1,
    borderColor: variable.color.primarySoftBorder,
    backgroundColor: variable.color.primarySoft,
    borderRadius: Metrics.radius.lg,
    padding: Metrics.padding.outer,
    gap: Metrics.spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
  },
  avatar: {
    width: Metrics.icon.xxl,
    height: Metrics.icon.xxl,
    borderRadius: Metrics.radius.circle,
    backgroundColor: variable.color.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  address: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    backgroundColor: variable.color.light,
    borderRadius: Metrics.radius.md,
    paddingHorizontal: Metrics.padding.inner,
    paddingVertical: Metrics.spacing.sm,
  },
  section: {
    marginBottom: Metrics.spacing.sm,
    textTransform: 'uppercase',
  },
  group: {
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    borderRadius: Metrics.radius.lg,
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    minHeight: Metrics.touchTarget + Metrics.spacing.md,
    paddingHorizontal: Metrics.padding.inner,
    paddingVertical: Metrics.spacing.sm,
    borderRadius: Metrics.radius.md,
    marginBottom: Metrics.spacing.xs,
  },
  optionSelected: {
    backgroundColor: variable.color.primarySoft,
  },
  pressed: {
    opacity: 0.6,
  },
  flex: {
    flex: 1,
  },
  version: {
    textAlign: 'center',
  },
});
