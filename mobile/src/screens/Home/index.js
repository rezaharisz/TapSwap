import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Copy, LogOut, PenLine, PlusCircle, ScanLine, Sparkles } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Chip, Gap } from '../../components/atoms';
import { CoinGeckoCredit, EmptyState, TokenRow } from '../../components/molecules';
import { useHomeScreen } from '../../hooks/home/useHomeScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { shortAddress } from '../../utils/converter';
import constants from '../../utils/constants';
import styles from './styles';

const HomeScreen = () => {
  const { t } = useTranslation();
  const {
    account,
    featured,
    currency,
    refreshing,
    loadFailed,
    onRefresh,
    onCopyAddress,
    onToggleCurrency,
    onMakeOffer,
    onScanOffer,
    onDemoSwap,
    onDisconnect,
    showSigningTest,
    signingTestRole,
    onSigningTest,
  } = useHomeScreen();

  return (
    <ScreenTemplate refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.walletCard}>
        <View style={styles.walletTop}>
          <Text style={labelStyles.smallLightLabel400}>{account?.label ?? t('home.yourWallet')}</Text>
          <Pressable onPress={onDisconnect} hitSlop={Metrics.spacing.sm} accessibilityRole="button" accessibilityLabel={t('home.disconnect')}>
            <LogOut size={Metrics.icon.sm} color={variable.color.light} />
          </Pressable>
        </View>
        <Pressable style={styles.addressRow} onPress={onCopyAddress} accessibilityRole="button">
          <Text style={labelStyles.largeLightLabel700}>{shortAddress(account?.address)}</Text>
          <Copy size={Metrics.icon.sm} color={variable.color.light} style={styles.copyIcon} />
        </Pressable>
        <Text style={labelStyles.tinyLightLabel400}>{t('home.network')}</Text>
      </View>

      <Gap height={Metrics.spacing.md} />
      <View style={styles.actions}>
        <Button title={t('home.makeOffer')} iconName={PlusCircle} onPress={onMakeOffer} wrapperStyle={styles.action} />
        <Gap width={Metrics.spacing.sm} />
        <Button title={t('home.scanOffer')} iconName={ScanLine} variant="light" onPress={onScanOffer} wrapperStyle={styles.action} />
      </View>
      <Gap height={Metrics.spacing.sm} />
      <Button title={t('home.demoSwap')} iconName={Sparkles} variant="bordered" size="small" onPress={onDemoSwap} />

      {showSigningTest && (
        <>
          <Gap height={Metrics.spacing.md} />
          <Text style={labelStyles.smallDarkLabel500}>{t('signingTest.title')}</Text>
          <Gap height={Metrics.spacing.xs} />
          <View style={styles.actions}>
            {['maker', 'taker'].map((role, i) => (
              <React.Fragment key={role}>
                {i > 0 && <Gap width={Metrics.spacing.sm} />}
                <Button
                  title={t(`signingTest.${role}`)}
                  iconName={PenLine}
                  variant="bordered"
                  size="small"
                  onPress={() => onSigningTest(role)}
                  isActive={!signingTestRole}
                  showSpinner={signingTestRole === role}
                  wrapperStyle={styles.action}
                />
              </React.Fragment>
            ))}
          </View>
        </>
      )}

      <Gap height={Metrics.spacing.lg} />
      <View style={styles.sectionHeader}>
        <Text style={labelStyles.mediumDarkLabel700}>{t('home.tokens')}</Text>
        <View style={styles.currency}>
          <Chip label="USD" selected={currency === constants.currency.usd} onPress={onToggleCurrency} />
          <Gap width={Metrics.spacing.xs} />
          <Chip label="IDR" selected={currency === constants.currency.idr} onPress={onToggleCurrency} />
        </View>
      </View>
      {featured.length === 0 && loadFailed ? (
        <EmptyState title={t('home.pricesUnavailable')} description={t('home.pullToRetry')} />
      ) : (
        featured.map((token, i) => (
          <TokenRow
            key={token.mint}
            symbol={token.symbol}
            price={token.price}
            currency={currency}
            last={i === featured.length - 1}
          />
        ))
      )}
      <Gap height={Metrics.spacing.sm} />
      <CoinGeckoCredit />
    </ScreenTemplate>
  );
};

export default HomeScreen;
