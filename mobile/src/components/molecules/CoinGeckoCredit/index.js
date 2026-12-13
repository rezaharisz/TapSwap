import React from 'react';
import { Pressable, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import labelStyles from '../../../styles/label-styles';
import constants from '../../../utils/constants';
import { Routes } from '../../../navigators/config/routes';
import styles from './styles';

const CoinGeckoCredit = ({ align = 'center' }) => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  return (
    <Pressable
      onPress={() => navigation.navigate(Routes.WebViewScreen, { url: constants.coingecko.url, title: 'CoinGecko' })}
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
