import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bot, Copy, Gift, PlusCircle, QrCode, ScanLine, Wallet } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Chip, Gap, Logo } from '../../components/atoms';
import { CoinGeckoCredit, EmptyState, MenuItem, TokenRow } from '../../components/molecules';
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
      <View style={styles.header}>
        <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel={t('common.appName')}>
          <Logo size={Metrics.icon.xl} />
          <Text style={[labelStyles.largeDarkLabel800, styles.wordmark]}>
            TapSwap <Text style={labelStyles.largePrimaryLabel800}>Coin</Text>
          </Text>
        </View>
      </View>
      <Gap height={Metrics.spacing.md} />
      <View style={styles.walletCard}>
        <Text style={labelStyles.smallLightLabel400}>{t('home.totalValue')}</Text>
        <Text style={labelStyles.extraHugeLightLabel700}>{h.total != null ? formatMoney(h.total, h.currency) : '–'}</Text>
        {h.demoPrices ? <Text style={[labelStyles.tinyLightLabel400, styles.demoNote]}>{t('home.demoPrices')}</Text> : null}
        <View style={styles.cardDivider} />
        <Pressable style={styles.addressRow} onPress={h.onCopyAddress} accessibilityRole="button" accessibilityLabel={t('home.addressCopied')}>
          <Text style={labelStyles.smallLightLabel500} numberOfLines={1}>
            {h.account?.label ?? t('home.yourWallet')} · {shortAddress(h.account?.address)}
          </Text>
          <Copy size={Metrics.icon.sm} color={variable.color.light} style={styles.copyIcon} />
        </Pressable>
      </View>

      <Gap height={Metrics.spacing.md} />
      <View style={styles.actions}>
        <Button title={t('home.makeOffer')} iconName={PlusCircle} iconSize={Metrics.icon.lg} iconPosition="top" onPress={h.onMakeOffer} wrapperStyle={styles.action} />
        <Gap width={Metrics.spacing.sm} />
        <Button title={t('home.scanOffer')} iconName={ScanLine} iconSize={Metrics.icon.lg} iconPosition="top" variant="light" onPress={h.onScanOffer} wrapperStyle={styles.action} />
      </View>

      {h.pending ? (
        <>
          <Gap height={Metrics.spacing.md} />
          <View style={styles.pendingCard}>
            <MenuItem
              icon={QrCode}
              tone="warning"
              title={t('home.offerInProgress')}
              subtitle={
                h.pending.status === 'awaiting_maker'
                  ? t('home.offerNeedsSign')
                  : t('home.offerSummary', {
                      give: `${formatAmount(h.pending.give.amount)} ${tokenLabel(h.pending.give)}`,
                      get: `${formatAmount(h.pending.get.amount)} ${tokenLabel(h.pending.get)}`,
                    })
              }
              value={t('home.showOffer')}
              onPress={h.onResumeOffer}
              last
            />
          </View>
        </>
      ) : null}

      {h.showDemoTokens ? (
        <>
          <Gap height={Metrics.spacing.md} />
          <View style={styles.pendingCard}>
            <MenuItem
              icon={Gift}
              title={t('home.getDemoTokens')}
              subtitle={t('home.getDemoTokensDesc')}
              value={h.claiming ? t('home.demoTokensSending') : null}
              chevron={!h.claiming}
              onPress={h.onGetDemoTokens}
              last
            />
          </View>
        </>
      ) : null}

      {h.showDemoTrader ? (
        <>
          <Gap height={Metrics.spacing.md} />
          <View style={styles.pendingCard}>
            <MenuItem icon={Bot} title={t('home.demoTrader')} subtitle={t('home.demoTraderDesc')} onPress={h.onDemoTrader} last />
          </View>
        </>
      ) : null}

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
