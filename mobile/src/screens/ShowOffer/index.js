import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';
import { PenLine, QrCode, RefreshCw, UserCheck, X } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Gap } from '../../components/atoms';
import { OfferSides, SeekerBadge } from '../../components/molecules';
import { DialogModal } from '../../components/organisms';
import { useShowOfferScreen } from '../../hooks/offer/useShowOfferScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatCountdown, shortAddress, tokenLabel } from '../../utils/converter';
import styles from './styles';

const Waiting = ({ text }) => (
  <View style={styles.center}>
    <ActivityIndicator size="large" color={variable.color.primary} />
    <Gap height={Metrics.spacing.sm} />
    <Text style={[labelStyles.normalDarkLabel500, styles.textCenter]}>{text}</Text>
  </View>
);

const ShowOfferScreen = () => {
  const { t } = useTranslation();
  const { offer, busy, openFor, signWithin, onSign, onRefresh, onNewQr, onCancel, onBack, askCancel, onConfirmCancel, onKeepOffer } =
    useShowOfferScreen();
  const taker = shortAddress(offer.taker);
  const status = offer.status;

  let body = null;
  let footer = null;
  if (status === 'open') {
    body = (
      <View style={styles.center}>
        <View style={styles.qrBox}>
          <QRCode value={offer.qr} size={Metrics.qr.lg} color={variable.color.dark} backgroundColor={variable.color.light} />
        </View>
        <Gap height={Metrics.spacing.md} />
        <Text style={[labelStyles.normalDarkLabel500, styles.textCenter]}>{t('show.scanMe')}</Text>
        {openFor != null ? <Text style={labelStyles.smallGray15Label400}>{t('show.openFor', { time: formatCountdown(openFor) })}</Text> : null}
      </View>
    );
    footer = <Button title={t('show.cancel')} iconName={X} variant="bordered" onPress={onCancel} showSpinner={busy === 'cancel'} />;
  } else if (status === 'awaiting_maker') {
    body = (
      <View style={styles.center}>
        <UserCheck size={Metrics.icon.xxl} color={variable.color.primary} />
        <Gap height={Metrics.spacing.sm} />
        <Text style={[labelStyles.mediumDarkLabel700, styles.textCenter]}>{t('show.takerJoined', { address: taker })}</Text>
        <SeekerBadge verified={offer.seeker?.taker} center />
        <Gap height={Metrics.spacing.xs} />
        <Text style={[labelStyles.smallGray15Label400, styles.textCenter]}>{t('show.signHint')}</Text>
        {signWithin != null ? (
          <Text style={labelStyles.smallOrangeLabel600}>{t('show.signWithin', { time: formatCountdown(signWithin) })}</Text>
        ) : null}
      </View>
    );
    footer = (
      <>
        <Button title={t('show.sign')} iconName={PenLine} onPress={onSign} isActive={!busy} showSpinner={busy === 'sign'} />
        <Gap height={Metrics.spacing.sm} />
        <Button title={t('show.newQr')} iconName={QrCode} variant="bordered" size="small" onPress={onNewQr} isActive={!busy} showSpinner={busy === 'reopen'} />
      </>
    );
  } else if (status === 'awaiting_taker') {
    body = <Waiting text={t('show.waitingTaker', { address: taker })} />;
  } else if (status === 'sending') {
    body = <Waiting text={t('show.sending')} />;
  } else if (status === 'needs_refresh') {
    body = (
      <View style={styles.center}>
        <RefreshCw size={Metrics.icon.xxl} color={variable.color.orange} />
        <Gap height={Metrics.spacing.sm} />
        <Text style={[labelStyles.normalDarkLabel600, styles.textCenter]}>{t('show.needsRefresh')}</Text>
      </View>
    );
    footer = (
      <>
        <Button title={t('show.refresh')} iconName={RefreshCw} onPress={onRefresh} isActive={!busy} showSpinner={busy === 'refresh'} />
        <Gap height={Metrics.spacing.sm} />
        <Button title={t('show.newQr')} iconName={QrCode} variant="bordered" size="small" onPress={onNewQr} isActive={!busy} showSpinner={busy === 'reopen'} />
      </>
    );
  } else if (status === 'cancelled' || status === 'expired') {
    body = (
      <View style={styles.center}>
        <Text style={[labelStyles.normalDarkLabel600, styles.textCenter]}>{t(status === 'cancelled' ? 'show.cancelled' : 'show.expired')}</Text>
      </View>
    );
    footer = <Button title={t('common.close')} onPress={onBack} />;
  }

  return (
    <ScreenTemplate title={t('show.title')} onBack={onBack} footer={footer}>
      {body}
      <Gap height={Metrics.spacing.lg} />
      <OfferSides
        rows={[
          { label: t('offer.youGive'), amount: offer.give.amount, symbol: tokenLabel(offer.give) },
          { label: t('offer.youGet'), amount: offer.get.amount, symbol: tokenLabel(offer.get) },
        ]}
      />
      <DialogModal
        modalVisibility={askCancel}
        title={t('show.cancelConfirm')}
        desc={t('show.cancelDesc')}
        button1Text={t('show.cancel')}
        button1Color={variable.color.red}
        onPressButton1={onConfirmCancel}
        button1Loading={busy === 'cancel'}
        closeText={t('show.keep')}
        onClose={onKeepOffer}
      />
    </ScreenTemplate>
  );
};

export default ShowOfferScreen;
