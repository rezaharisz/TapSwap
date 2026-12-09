import React from 'react';
import { Text, View } from 'react-native';
import variable from '../../../styles/variable';
import labelStyles from '../../../styles/label-styles';
import styles from './styles';

const TONES = {
  ok: [variable.color.primarySoft, variable.color.primary],
  info: [variable.color.blueSoft, variable.color.blue],
  warn: [variable.color.orangeSoft, variable.color.orange],
  muted: [variable.color.gray6, variable.color.gray15],
  done: [variable.color.primary, variable.color.light], // solid: final state
  // Safety card and price band levels (utils/constants level)
  green: [variable.color.levelGreenSoft, variable.color.levelGreen],
  yellow: [variable.color.levelYellowSoft, variable.color.levelYellow],
  red: [variable.color.levelRedSoft, variable.color.levelRed],
};

// Small status label. `color` overrides the tone.
const Pill = ({ label, tone = 'ok', color }) => {
  const [bg, fg] = color ? [variable.color.gray6, color] : TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[labelStyles.tinyDarkLabel600, { color: fg }]}>{label}</Text>
    </View>
  );
};

export { Pill };
