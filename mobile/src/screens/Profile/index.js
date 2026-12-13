import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Copy, ExternalLink, LogOut, PenLine } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Chip, Gap } from '../../components/atoms';
import { InfoRow, MenuItem } from '../../components/molecules';
import { DialogModal } from '../../components/organisms';
import variable from '../../styles/variable';
import { useProfileScreen } from '../../hooks/profile/useProfileScreen';
import labelStyles from '../../styles/label-styles';
import { Metrics } from '../../styles/metrics';
import constants from '../../utils/constants';
import styles from './styles';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'id', label: 'Bahasa Indonesia' },
];

const Section = ({ title }) => <Text style={[labelStyles.smallGray15Label600, styles.section]}>{title}</Text>;

const ProfileScreen = () => {
  const { t } = useTranslation();
  const p = useProfileScreen();

  return (
    <ScreenTemplate title={t('common.profile')}>
      <Section title={t('profile.wallet')} />
      <View style={styles.group}>
        <InfoRow label={t('profile.walletName')} value={p.account.label ?? t('home.yourWallet')} />
        <InfoRow label={t('profile.address')} value={p.account.address} mono />
        <InfoRow label={t('profile.network')} value={t('home.network')} />
        <InfoRow label={t('profile.solBalance')} value={p.solBalance} last />
      </View>
      <Gap height={Metrics.spacing.sm} />
      <View style={styles.group}>
        <MenuItem icon={Copy} title={t('profile.copyAddress')} onPress={p.onCopyAddress} chevron={false} />
        <MenuItem icon={ExternalLink} title={t('profile.openExplorer')} onPress={p.onOpenExplorer} chevron={false} last />
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Section title={t('profile.settings')} />
      <View style={styles.group}>
        <Text style={labelStyles.normalDarkLabel600}>{t('profile.language')}</Text>
        <View style={styles.chips}>
          {LANGUAGES.map(l => (
            <Chip key={l.code} label={l.label} selected={p.language === l.code} onPress={() => p.onLanguage(l.code)} />
          ))}
        </View>
        <Gap height={Metrics.spacing.md} />
        <Text style={labelStyles.normalDarkLabel600}>{t('profile.currency')}</Text>
        <View style={styles.chips}>
          <Chip label="USD" selected={p.currency === constants.currency.usd} onPress={() => p.onCurrency(constants.currency.usd)} />
          <Chip label="IDR" selected={p.currency === constants.currency.idr} onPress={() => p.onCurrency(constants.currency.idr)} />
        </View>
      </View>

      {p.showSigningTest ? (
        <>
          <Gap height={Metrics.spacing.lg} />
          <Section title={t('signingTest.title')} />
          <View style={styles.row}>
            {['maker', 'taker'].map((role, i) => (
              <React.Fragment key={role}>
                {i > 0 ? <Gap width={Metrics.spacing.sm} /> : null}
                <Button
                  title={t(`signingTest.${role}`)}
                  iconName={PenLine}
                  variant="bordered"
                  size="small"
                  onPress={() => p.onSigningTest(role)}
                  isActive={!p.signingTestRole}
                  showSpinner={p.signingTestRole === role}
                  wrapperStyle={styles.flex}
                />
              </React.Fragment>
            ))}
          </View>
        </>
      ) : null}

      <Gap height={Metrics.spacing.lg} />
      <View style={styles.group}>
        <MenuItem icon={LogOut} title={t('profile.disconnect')} subtitle={t('profile.disconnectHint')} tone="danger" onPress={p.onDisconnect} chevron={false} last />
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Text style={[labelStyles.tinyHintLabel400, styles.version]}>{p.version}</Text>

      <DialogModal
        modalVisibility={p.askDisconnect}
        title={t('profile.disconnectConfirm')}
        desc={t('profile.disconnectDesc')}
        button1Text={t('profile.disconnect')}
        button1Color={variable.color.red}
        onPressButton1={p.onConfirmDisconnect}
        closeText={t('common.cancel')}
        onClose={p.onKeepConnected}
      />
    </ScreenTemplate>
  );
};

export default ProfileScreen;
