import React from 'react';
import { Linking, Pressable, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import labelStyles from '../../../styles/label-styles';
import constants from '../../../utils/constants';
import styles from './styles';

// CoinGecko attribution (draft ground rule): shown on every screen that shows CoinGecko data,
// linking to coingecko.com, per the CoinGecko attribution guide.
const CoinGeckoCredit = ({ align = 'center' }) => {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => Linking.openURL(constants.coingecko.url)}
      style={[styles.wrapper, { alignSelf: align === 'center' ? 'center' : 'flex-start' }]}
      accessibilityRole="link"
      hitSlop={8}>
      <Text style={labelStyles.tinyGray15Label400}>
        {t('market.dataBy')} <Text style={labelStyles.tinyPrimaryLabel600}>CoinGecko</Text>
      </Text>
    </Pressable>
  );
};

export { CoinGeckoCredit };
