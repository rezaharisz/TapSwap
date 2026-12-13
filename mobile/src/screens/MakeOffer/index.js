import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown, QrCode } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Chip, Gap, TextField } from '../../components/atoms';
import { CoinGeckoCredit, PriceBandCard } from '../../components/molecules';
import { BottomSheetListing } from '../../components/organisms/BottomSheetListing';
import { useMakeOfferScreen } from '../../hooks/offer/useMakeOfferScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { formatAmount, tokenLabel } from '../../utils/converter';
import styles from './styles';

const TokenSelect = ({ token, placeholder, onPress }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [styles.select, pressed && styles.pressed]} accessibilityRole="button">
    <Text style={token ? labelStyles.normalDarkLabel600 : labelStyles.normalHintLabel400}>{token ? tokenLabel(token) : placeholder}</Text>
    <ChevronDown size={Metrics.icon.sm} color={variable.color.gray15} />
  </Pressable>
);

const MakeOfferScreen = () => {
  const { t } = useTranslation();
  const s = useMakeOfferScreen();

  return (
    <>
      <ScreenTemplate
        title={t('make.title')}
        onBack={s.onBack}
        footer={
          <Button title={t('make.showQr')} iconName={QrCode} onPress={s.onCreate} isActive={s.canCreate && !s.creating} showSpinner={s.creating} />
        }>
        <Text style={labelStyles.mediumDarkLabel700}>{t('offer.youGive')}</Text>
        <Gap height={Metrics.spacing.sm} />
        <TokenSelect token={s.give} placeholder={t('make.chooseGive')} onPress={() => s.openPicker('give')} />
        <Gap height={Metrics.spacing.sm} />
        <TextField
          placeholder={t('make.amount')}
          value={s.giveAmount}
          onChangeText={s.onGiveAmount}
          keyboardType="decimal-pad"
          error={s.notEnough ? t('make.notEnough', { amount: formatAmount(s.give.amount), symbol: tokenLabel(s.give) }) : null}
        />
        {s.give ? (
          <View style={styles.hintRow}>
            <Text style={labelStyles.smallGray15Label400}>{t('make.balance', { amount: `${formatAmount(s.give.amount)} ${tokenLabel(s.give)}` })}</Text>
            <Chip label={t('make.max')} onPress={s.onMax} />
          </View>
        ) : null}

        <Gap height={Metrics.spacing.lg} />
        <Text style={labelStyles.mediumDarkLabel700}>{t('offer.youGet')}</Text>
        <Gap height={Metrics.spacing.sm} />
        <TokenSelect token={s.get} placeholder={t('make.chooseGet')} onPress={() => s.openPicker('get')} />
        <Gap height={Metrics.spacing.sm} />
        <TextField placeholder={t('make.amount')} value={s.getAmount} onChangeText={s.onGetAmount} keyboardType="decimal-pad" />
        {s.canFair ? (
          <View style={styles.hintRow}>
            <View />
            <Chip label={t('make.fair')} onPress={s.onFairAmount} />
          </View>
        ) : null}

        <Gap height={Metrics.spacing.lg} />
        <PriceBandCard quote={s.quote} loading={s.quoteLoading} role="maker" />
        <Gap height={Metrics.spacing.sm} />
        <CoinGeckoCredit />
      </ScreenTemplate>

      <BottomSheetListing
        sheetRef={s.sheetRef}
        title={t('make.pickToken')}
        textQuery={s.query}
        onQueryTextChange={s.setQuery}
        listItem={s.pickerItems}
        itemKey={s.picker === 'give' ? ['label', 'sub'] : ['label']}
        onSelectItem={s.onSelect}
        selectedKey={s.picker === 'give' ? s.give && tokenLabel(s.give) : s.get && tokenLabel(s.get)}
        loading={s.picker === 'give' && s.balancesLoading}
        emptyText={s.picker === 'give' ? t('make.noTokens') : undefined}
      />
    </>
  );
};

export default MakeOfferScreen;
