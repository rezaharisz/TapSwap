import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CircleX, PenLine, RotateCcw, Square, SquareCheck } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Gap, Pill, TextField } from '../../components/atoms';
import { CoinGeckoCredit, InfoRow, OfferSides, PriceBandCard, SafetyCard, SeekerBadge } from '../../components/molecules';
import { useReviewOfferScreen } from '../../hooks/offer/useReviewOfferScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatSol, formatUsd, tokenLabel } from '../../utils/converter';
import styles from './styles';

const PROGRESS = ['joining', 'waitingMaker', 'signing', 'sending', 'makerMustRefresh'];

const ReviewOfferScreen = () => {
  const { t } = useTranslation();
  const s = useReviewOfferScreen();
  const { shown, quote, step } = s;
  const pct = s.deviationPct != null ? `${s.deviationPct.toFixed(1)}%` : '';

  let footer;
  if (step === 'review') {
    footer = <Button title={t('review.sign')} iconName={PenLine} onPress={s.onAccept} isActive={s.canAccept} />;
  } else if (step === 'closed') {
    footer = (
      <>
        <View style={styles.progress}>
          <CircleX size={Metrics.icon.md} color={variable.color.red} />
          <Text style={[labelStyles.normalDarkLabel500, styles.flex]}>{s.closedReason}</Text>
        </View>
        <Gap height={Metrics.spacing.sm} />
        <Button title={t('review.back')} iconName={ArrowLeft} variant="bordered" onPress={s.onBack} />
      </>
    );
  } else if (step === 'retry') {
    footer = <Button title={t('review.retry')} iconName={RotateCcw} onPress={s.onRetry} />;
  } else {
    footer = (
      <View style={styles.progress}>
        {step === 'makerMustRefresh' ? null : <ActivityIndicator color={variable.color.primary} />}
        <Text style={[labelStyles.normalDarkLabel500, styles.flex]}>{t(`review.${step}`)}</Text>
      </View>
    );
  }

  return (
    <ScreenTemplate title={t('review.title')} onBack={s.onBack} footer={footer}>
      <InfoRow label={t('review.fromLabel')} value={shown.maker} mono last>
        {s.demo ? (
          <>
            <Gap height={Metrics.spacing.xs} />
            <Pill tone="info" label={t('demo.trader')} />
          </>
        ) : (
          <SeekerBadge verified={shown.seeker?.maker} />
        )}
      </InfoRow>
      <Gap height={Metrics.spacing.sm} />
      <OfferSides
        rows={[
          { label: t('offer.youGet'), amount: shown.give.amount, symbol: tokenLabel(shown.give), value: quote?.giveUsd != null ? t('offer.worth', { value: formatUsd(quote.giveUsd) }) : null },
          { label: t('offer.youPay'), amount: shown.get.amount, symbol: tokenLabel(shown.get), value: quote?.getUsd != null ? t('offer.worth', { value: formatUsd(quote.getUsd) }) : null },
        ]}
      />

      <Gap height={Metrics.spacing.md} />
      <PriceBandCard quote={quote} loading={s.quoteLoading} role="taker" />

      {step === 'review' && s.confirmMode === 'tick' ? (
        <Pressable onPress={s.onToggleConfirmed} style={styles.tick} accessibilityRole="checkbox" accessibilityState={{ checked: s.confirmed }}>
          {s.confirmed ? <SquareCheck size={Metrics.icon.md} color={variable.color.primary} /> : <Square size={Metrics.icon.md} color={variable.color.gray15} />}
          <Text style={[labelStyles.smallDarkLabel500, styles.flex]}>
            {s.deviationPct != null ? t('review.confirmYellow', { pct }) : t('band.unknown')}
          </Text>
        </Pressable>
      ) : null}
      {step === 'review' && s.confirmMode === 'type' ? (
        <View style={styles.typeBox}>
          <Text style={labelStyles.smallRedLabel600}>{t('review.confirmRed', { pct, amount: `${shown.get.amount} ${tokenLabel(shown.get)}` })}</Text>
          <Gap height={Metrics.spacing.sm} />
          <TextField placeholder={t('review.typeAmount')} value={s.typedAmount} onChangeText={s.setTypedAmount} keyboardType="decimal-pad" />
        </View>
      ) : null}

      <Gap height={Metrics.spacing.md} />
      <SafetyCard symbol={tokenLabel(shown.give)} data={s.token} loading={!s.token && !s.tokenFailed} failed={s.tokenFailed} />

      {s.offer?.fee && PROGRESS.concat('retry').includes(step) ? (
        <>
          <Gap height={Metrics.spacing.md} />
          <InfoRow
            label={t('offer.networkFee')}
            value={t(s.offer.fee.rentLamports ? 'offer.feeWithAccount' : 'offer.fee', {
              sol: formatSol(s.offer.fee.feeLamports + s.offer.fee.rentLamports),
            })}
            last
          />
        </>
      ) : null}

      <Gap height={Metrics.spacing.sm} />
      <CoinGeckoCredit />
    </ScreenTemplate>
  );
};

export default ReviewOfferScreen;
