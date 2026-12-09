import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native';
import { ShieldCheck, ScanLine, ArrowLeftRight } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Gap, Logo } from '../../components/atoms';
import { CoinGeckoCredit } from '../../components/molecules';
import { useConnectScreen } from '../../hooks/connect/useConnectScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const POINTS = [
  { icon: ScanLine, key: 'connect.point1' },
  { icon: ShieldCheck, key: 'connect.point2' },
  { icon: ArrowLeftRight, key: 'connect.point3' },
];

const ConnectScreen = () => {
  const { t } = useTranslation();
  const { isConnecting, noWallet, onConnect } = useConnectScreen();

  return (
    <ScreenTemplate
      footer={
        <View>
          {noWallet ? (
            <Text style={[labelStyles.smallWarningLabel500, styles.center]}>{t('wallet.noWallet')}</Text>
          ) : null}
          <Gap height={Metrics.spacing.sm} />
          {isConnecting ? (
            <ActivityIndicator style={styles.connectButton} color={variable.color.primary} />
          ) : (
            // The native "Connect with Seeker" button from Seeker Connect; it opens any MWA wallet.
            <SeekerConnectButton onPress={onConnect} style={styles.connectButton} theme="light" />
          )}
          <Gap height={Metrics.spacing.sm} />
          <CoinGeckoCredit />
        </View>
      }>
      <View style={styles.hero}>
        <Logo size={Metrics.logo.lg} />
        <Gap height={Metrics.spacing.md} />
        <Text style={labelStyles.extraHugePrimaryDarkLabel700}>{t('common.appName')}</Text>
        <Text style={[labelStyles.normalGray15Label400, styles.center]}>{t('common.tagline')}</Text>
      </View>
      <Gap height={Metrics.spacing.lg} />
      {POINTS.map(({ icon: Icon, key }) => (
        <View key={key} style={styles.point}>
          <Icon size={Metrics.icon.lg} color={variable.color.primary} />
          <Text style={[labelStyles.smallDarkLabel400, styles.pointText]}>{t(key)}</Text>
        </View>
      ))}
    </ScreenTemplate>
  );
};

export default ConnectScreen;
