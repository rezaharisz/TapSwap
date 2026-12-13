import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  centeredView: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: variable.color.overlay,
  },
  modalView: {
    width: '88%',
    alignItems: 'center',
    paddingHorizontal: Metrics.padding.outer,
    paddingVertical: Metrics.spacing.lg,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.light,
  },
  center: {
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
  },
  grayBorder: {
    borderColor: variable.color.gray2,
  },
});
