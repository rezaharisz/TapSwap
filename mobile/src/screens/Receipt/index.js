import React from 'react';
import { Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { CircleCheck, ExternalLink } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Gap, Pill } from '../../components/atoms';
import { CoinGeckoCredit, InfoRow, OfferSides, SeekerBadge } from '../../components/molecules';
import { explorerTxUrl } from '../../api';
import { Routes } from '../../navigators/config/routes';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatDateTime, formatSol, formatUsd, tokenLabel } from '../../utils/converter';
import styles from './styles';

const fromOffer = (offer, role) => {
  const maker = role === 'maker';
  return {
    gave: maker ? offer.give : offer.get,
    got: maker ? offer.get : offer.give,
    gaveUsd: maker ? offer.receipt?.giveUsd : offer.receipt?.getUsd,
    gotUsd: maker ? offer.receipt?.getUsd : offer.receipt?.giveUsd,
    other: maker ? offer.taker : offer.maker,
    otherDemo: !maker && Boolean(offer.demo),
    otherSeeker: offer.seeker?.[maker ? 'taker' : 'maker'],
    signature: offer.signature,
    hasValues: Boolean(offer.receipt),
  };
};

const fromHistory = swap => ({
  gave: swap.gave,
  got: swap.got,
  gaveUsd: swap.gave.usd,
  gotUsd: swap.got.usd,
  other: swap.other,
  otherSeeker: swap.counterpartySeeker,
  signature: swap.signature,
  hasValues: swap.gave.usd != null || swap.got.usd != null,
});

const ReceiptScreen = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { offer, role, history } = useRoute().params;
  const r = history ? fromHistory(history) : fromOffer(offer, role);
  const worth = usd => (usd != null ? t('offer.worth', { value: formatUsd(usd) }) : null);
  const openExplorer = () => navigation.navigate(Routes.WebViewScreen, { url: explorerTxUrl(r.signature), title: t('web.solana') });

  return (
    <ScreenTemplate
      title={history ? t('history.detailTitle') : t('receipt.title')}
      onBack={history ? () => navigation.goBack() : undefined}
      footer={history ? null : <Button title={t('receipt.done')} onPress={() => navigation.popToTop()} />}>
      {history ? null : (
        <>
          <View style={styles.center}>
            <CircleCheck size={Metrics.icon.xxl} color={variable.color.green} />
          </View>
          <Gap height={Metrics.spacing.md} />
        </>
      )}
      <OfferSides
        rows={[
          { label: t('receipt.gave'), amount: r.gave.amount, symbol: tokenLabel(r.gave), value: worth(r.gaveUsd) },
          { label: t('receipt.got'), amount: r.got.amount, symbol: tokenLabel(r.got), value: worth(r.gotUsd) },
        ]}
      />
      {r.hasValues ? <Text style={[labelStyles.tinyGray15Label400, styles.note]}>{t('receipt.valueAtSwap')}</Text> : null}
      <Gap height={Metrics.spacing.md} />
      {history ? (
        <>
          <InfoRow label={t('history.date')} value={formatDateTime(history.time, i18n.language)} />
          <InfoRow label={t('history.role')} value={t(`history.${history.role}`)} />
          <InfoRow
            label={t('history.fee')}
            value={history.feeLamports ? t('history.feeValue', { sol: formatSol(history.feeLamports) }) : t('history.noFee')}
          />
        </>
      ) : null}
      <InfoRow label={t('receipt.with')} value={r.other} mono>
        {r.otherDemo ? (
          <>
            <Gap height={Metrics.spacing.xs} />
            <Pill tone="info" label={t('demo.trader')} />
          </>
        ) : (
          <SeekerBadge verified={r.otherSeeker} />
        )}
      </InfoRow>
      <InfoRow label={t('receipt.transaction')} value={r.signature} mono last />
      <Gap height={Metrics.spacing.sm} />
      <Button title={t('receipt.viewExplorer')} iconName={ExternalLink} variant="bordered" size="small" onPress={openExplorer} />
      <Gap height={Metrics.spacing.md} />
      <CoinGeckoCredit />
    </ScreenTemplate>
  );
};

export default ReceiptScreen;
