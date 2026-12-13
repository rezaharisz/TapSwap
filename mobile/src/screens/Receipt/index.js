import React from 'react';
import { Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { CircleCheck, ExternalLink } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Gap } from '../../components/atoms';
import { CoinGeckoCredit, InfoRow, OfferSides } from '../../components/molecules';
import { explorerTxUrl } from '../../api';
import { Routes } from '../../navigators/config/routes';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatUsd, shortAddress, tokenLabel } from '../../utils/converter';
import styles from './styles';

const ReceiptScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { offer, role } = useRoute().params;
  const maker = role === 'maker';
  const gave = maker ? offer.give : offer.get;
  const got = maker ? offer.get : offer.give;
  const gaveUsd = maker ? offer.receipt?.giveUsd : offer.receipt?.getUsd;
  const gotUsd = maker ? offer.receipt?.getUsd : offer.receipt?.giveUsd;
  const other = maker ? shortAddress(offer.taker) : offer.demo ? t('offer.demoCounterparty') : shortAddress(offer.maker);
  const worth = usd => (usd != null ? t('offer.worth', { value: formatUsd(usd) }) : null);

  return (
    <ScreenTemplate title={t('receipt.title')} footer={<Button title={t('receipt.done')} onPress={() => navigation.popToTop()} />}>
      <View style={styles.center}>
        <CircleCheck size={Metrics.icon.xxl} color={variable.color.green} />
      </View>
      <Gap height={Metrics.spacing.md} />
      <OfferSides
        rows={[
          { label: t('receipt.gave'), amount: gave.amount, symbol: tokenLabel(gave), value: worth(gaveUsd) },
          { label: t('receipt.got'), amount: got.amount, symbol: tokenLabel(got), value: worth(gotUsd) },
        ]}
      />
      {offer.receipt ? <Text style={[labelStyles.tinyGray15Label400, styles.note]}>{t('receipt.valueAtSwap')}</Text> : null}
      <Gap height={Metrics.spacing.md} />
      <InfoRow label={t('receipt.with')} value={other} />
      <InfoRow label={t('receipt.transaction')} value={shortAddress(offer.signature)} mono last />
      <Gap height={Metrics.spacing.sm} />
      <Button
        title={t('receipt.viewExplorer')}
        iconName={ExternalLink}
        variant="bordered"
        size="small"
        onPress={() => navigation.navigate(Routes.WebViewScreen, { url: explorerTxUrl(offer.signature), title: t('web.solana') })}
      />
      <Gap height={Metrics.spacing.md} />
      <CoinGeckoCredit />
    </ScreenTemplate>
  );
};

export default ReceiptScreen;
