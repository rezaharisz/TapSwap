import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Gap } from '../../atoms';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const DialogModal = ({
  modalVisibility,
  numberOption = 1,
  title,
  desc,
  button1Text,
  button1Color = variable.color.primary,
  onPressButton1,
  isButton1Enabled = true,
  button1Loading = false,
  button2Text,
  onPressButton2,
  isCloseButton = true,
  closeText,
  onPressCloseBtn,
  onClose,
  disableOutsideClose = false,
}) => {
  const { t } = useTranslation();
  const canDismiss = !disableOutsideClose && !button1Loading;
  const dismiss = () => {
    if (canDismiss) onClose?.();
  };

  return (
    <Modal visible={modalVisibility} transparent statusBarTranslucent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.centeredView}>
        <Pressable style={styles.backdrop} onPress={dismiss} />
        <View testID="dialog" style={styles.modalView}>
          {title ? (
            <Text testID="dialog-title" style={[labelStyles.mediumDarkLabel700, styles.center]}>
              {title}
            </Text>
          ) : null}
          {desc ? (
            <>
              <Gap height={Metrics.spacing.sm} />
              <Text style={[labelStyles.normalGray15Label400, styles.center]}>{desc}</Text>
            </>
          ) : null}
          <Gap height={Metrics.spacing.lg} />

          {numberOption > 0 ? (
            <Button
              title={button1Text}
              backgroundColor={button1Color}
              onPress={onPressButton1}
              isActive={isButton1Enabled && !button1Loading}
              showSpinner={button1Loading}
              wrapperStyle={styles.button}
            />
          ) : null}
          {numberOption === 2 ? (
            <>
              <Gap height={Metrics.spacing.sm} />
              <Button
                title={button2Text}
                variant="bordered"
                onPress={onPressButton2}
                isActive={!button1Loading}
                wrapperStyle={styles.button}
              />
            </>
          ) : null}
          {isCloseButton ? (
            <>
              <Gap height={Metrics.spacing.sm} />
              <Button
                title={closeText ?? t('common.close')}
                variant="bordered"
                onPress={onPressCloseBtn || onClose}
                isActive={!button1Loading}
                labelStyle={labelStyles.normalDarkLabel600}
                wrapperStyle={[styles.button, styles.grayBorder]}
              />
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

export { DialogModal };
