import React from 'react';
import { Text, View } from 'react-native';
import labelStyles from '../../../styles/label-styles';
import styles from './styles';

const InfoRow = ({ label, value, mono = false, last = false, children }) => (
  <View style={[styles.row, last && styles.last]}>
    <Text style={labelStyles.smallGray15Label400}>{label}</Text>
    <Text style={[labelStyles.normalDarkLabel500, mono && labelStyles.monospace]} selectable>
      {value}
    </Text>
    {children}
  </View>
);

export { InfoRow };
