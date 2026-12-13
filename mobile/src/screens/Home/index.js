import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Copy, PlusCircle, ScanLine, Sparkles, Wallet } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Chip, Gap } from '../../components/atoms';
import { CoinGeckoCredit, EmptyState, TokenRow } from '../../components/molecules';
import { QrScannerModal } from '../../components/organisms/QrScannerModal';
import { useHomeScreen } from '../../hooks/home/useHomeScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatAmount, formatMoney, shortAddress, tokenLabel } from '../../utils/converter';
import constants from '../../utils/constants';
import styles from './styles';

const HomeScreen = () => {
  const { t } = useTranslation();
  const h = useHomeScreen();

  return (
    <ScreenTemplate refreshing={h.refreshing} onRefresh={h.onRefresh}>
      <View style={styles.walletCard}>
        <Text style={labelStyles.smallLightLabel400}>{h.account?.label ?? t('home.yourWallet')}</Text>
        <Pressable style={styles.addressRow} onPress={h.onCopyAddress} accessibilityRole="button" accessibilityLabel={t('home.addressCopied')}>
          <Text style={labelStyles.normalLightLabel600}>{shortAddress(h.account?.address)}</Text>
          <Copy size={Metrics.icon.sm} color={variable.color.light} style={styles.copyIcon} />
        </Pressable>
        <Text style={labelStyles.extraHugeLightLabel700}>{h.total != null ? formatMoney(h.total, h.currency) : '–'}</Text>
        <Text style={labelStyles.tinyLightLabel400}>{t('home.network')}</Text>
      </View>

      <Gap height={Metrics.spacing.md} />
      <View style={styles.actions}>
        <Button title={t('home.makeOffer')} iconName={PlusCircle} onPress={h.onMakeOffer} wrapperStyle={styles.action} />
        <Gap width={Metrics.spacing.sm} />
        <Button title={t('home.scanOffer')} iconName={ScanLine} variant="light" onPress={h.onScanOffer} wrapperStyle={styles.action} />
      </View>
      <Gap height={Metrics.spacing.sm} />
      <Button title={t('home.demoSwap')} iconName={Sparkles} variant="bordered" size="small" onPress={h.onDemoSwap} />

      <Gap height={Metrics.spacing.lg} />
      <View style={styles.sectionHeader}>
        <Text style={labelStyles.mediumDarkLabel700}>{t('home.yourTokens')}</Text>
        <View style={styles.currency}>
          <Chip label="USD" selected={h.currency === constants.currency.usd} onPress={h.onToggleCurrency} />
          <Gap width={Metrics.spacing.xs} />
          <Chip label="IDR" selected={h.currency === constants.currency.idr} onPress={h.onToggleCurrency} />
        </View>
      </View>
      {h.tokens == null ? (
        h.loadFailed ? (
          <EmptyState title={t('home.pricesUnavailable')} description={t('home.pullToRetry')} />
        ) : (
          <ActivityIndicator style={styles.loading} color={variable.color.primary} />
        )
      ) : h.tokens.length === 0 ? (
        <EmptyState icon={Wallet} title={t('home.noTokens')} description={t('home.noTokensDesc')} />
      ) : (
        h.tokens.map((token, i) => (
          <TokenRow
            key={token.mint}
            symbol={tokenLabel(token)}
            name={formatAmount(token.amount)}
            price={token.price}
            value={token.value}
            currency={h.currency}
            last={i === h.tokens.length - 1}
          />
        ))
      )}
      <Gap height={Metrics.spacing.sm} />
      <CoinGeckoCredit />
      <QrScannerModal visible={h.scanning} onClose={h.onCloseScanner} onScanned={h.onScanned} title={t('home.scanOffer')} />
    </ScreenTemplate>
  );
};

export default HomeScreen;
