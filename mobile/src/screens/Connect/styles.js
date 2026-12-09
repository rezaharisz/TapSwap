import { StyleSheet } from 'react-native';
import { Metrics } from '../../styles/metrics';

// Seeker Connect's native button cannot be measured by React Native: it needs an explicit height
// (its design height is 56).
const SEEKER_BUTTON_HEIGHT = 56;

export default StyleSheet.create({
  hero: {
    alignItems: 'center',
    marginTop: Metrics.spacing.xlg,
  },
  center: {
    textAlign: 'center',
  },
  point: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Metrics.spacing.sm,
  },
  pointText: {
    flex: 1,
    marginLeft: Metrics.spacing.md,
  },
  connectButton: {
    height: SEEKER_BUTTON_HEIGHT,
    alignSelf: 'stretch',
  },
});
