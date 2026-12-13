import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Coins, Copy, ExternalLink, Languages, LogOut, Wallet } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Gap, Pill } from '../../components/atoms';
import { BottomSheet, MenuItem } from '../../components/molecules';
import { DialogModal } from '../../components/organisms';
import variable from '../../styles/variable';
import { useSettingsScreen } from '../../hooks/settings/useSettingsScreen';
import labelStyles from '../../styles/label-styles';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const Section = ({ title }) => <Text style={[labelStyles.smallGray15Label600, styles.section]}>{title}</Text>;

const SettingsScreen = () => {
  const { t } = useTranslation();
  const s = useSettingsScreen();

  return (
    <ScreenTemplate title={t('common.settings')}>
      <View style={styles.walletCard}>
        <View style={styles.cardTop}>
          <View style={styles.avatar}>
            <Wallet size={Metrics.icon.lg} color={variable.color.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={labelStyles.mediumDarkLabel700} numberOfLines={1}>
              {s.account.label ?? t('home.yourWallet')}
            </Text>
            <Text style={labelStyles.smallGray15Label400}>{s.solBalance}</Text>
          </View>
          <Pill tone="info" label={t('home.network')} />
        </View>
        <Pressable
          style={({ pressed }) => [styles.address, pressed && styles.pressed]}
          onPress={s.onCopyAddress}
          accessibilityRole="button"
          accessibilityLabel={t('settings.copyAddress')}>
          <Text style={[labelStyles.smallDarkLabel500, labelStyles.monospace, styles.flex]} numberOfLines={1} ellipsizeMode="middle">
            {s.account.address}
          </Text>
          <Copy size={Metrics.icon.sm} color={variable.color.primary} />
        </Pressable>
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Section title={t('settings.wallet')} />
      <View style={styles.group}>
        <MenuItem icon={ExternalLink} title={t('settings.openExplorer')} onPress={s.onOpenExplorer} last />
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Section title={t('settings.preferences')} />
      <View style={styles.group}>
        <MenuItem icon={Languages} title={t('settings.language')} value={s.languageLabel} onPress={s.onOpenLanguage} />
        <MenuItem icon={Coins} title={t('settings.currency')} value={s.currencyLabel} onPress={s.onOpenCurrency} last />
      </View>

      <Gap height={Metrics.spacing.lg} />
      <View style={styles.group}>
        <MenuItem icon={LogOut} title={t('settings.disconnect')} subtitle={t('settings.disconnectHint')} tone="danger" onPress={s.onDisconnect} chevron={false} last />
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Text style={[labelStyles.tinyHintLabel400, styles.version]}>{s.version}</Text>

      <BottomSheet visible={!!s.picker} title={s.picker?.title} onClose={s.onClosePicker}>
        <Gap height={Metrics.spacing.sm} />
        {s.picker?.options.map(option => {
          const selected = option.value === s.picker.selected;
          return (
            <Pressable
              key={option.value}
              style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
              onPress={() => s.onPick(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}>
              <View style={styles.flex}>
                <Text style={selected ? labelStyles.normalPrimaryLabel600 : labelStyles.normalDarkLabel500}>{option.label}</Text>
                {option.hint ? <Text style={labelStyles.smallGray15Label400}>{option.hint}</Text> : null}
              </View>
              {selected ? <Check size={Metrics.icon.md} color={variable.color.primary} /> : null}
            </Pressable>
          );
        })}
      </BottomSheet>

      <DialogModal
        modalVisibility={s.askDisconnect}
        title={t('settings.disconnectConfirm')}
        desc={t('settings.disconnectDesc')}
        button1Text={t('settings.disconnect')}
        button1Color={variable.color.red}
        onPressButton1={s.onConfirmDisconnect}
        closeText={t('common.cancel')}
        onClose={s.onKeepConnected}
      />
    </ScreenTemplate>
  );
};

export default SettingsScreen;
