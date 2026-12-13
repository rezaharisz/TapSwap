import React from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import variable from '../../../styles/variable';
import styles from './styles';

const LoadingScreen = ({ visible }) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    statusBarTranslucent
    navigationBarTranslucent
    onRequestClose={() => {}}>
    <View style={styles.overlay} accessibilityRole="progressbar" accessibilityLiveRegion="polite">
      <View style={styles.box}>
        <ActivityIndicator size="large" color={variable.color.primary} />
      </View>
    </View>
  </Modal>
);

export { LoadingScreen };
