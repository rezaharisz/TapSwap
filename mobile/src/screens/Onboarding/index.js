import React from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Scale, ShieldCheck } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates';
import { Button, Gap, Logo } from '../../components/atoms';
import { useOnboardingScreen } from '../../hooks/onboarding/useOnboardingScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const PAGES = [
  { key: 'page1', icon: null },
  { key: 'page2', icon: Scale },
  { key: 'page3', icon: ShieldCheck },
  { key: 'page4', icon: ArrowLeftRight },
];

const OnboardingScreen = () => {
  const { t } = useTranslation();
  const { listRef, index, pageWidth, isFirst, isLast, onNext, onBack, onFinish, onLayout, onScrollEnd } =
    useOnboardingScreen(PAGES.length);

  const renderPage = ({ item }) => {
    const Icon = item.icon;
    return (
      <View style={[styles.page, { width: pageWidth }]}>
        <View style={styles.art}>
          {Icon ? (
            <Icon size={Metrics.logo.md} color={variable.color.primary} />
          ) : (
            <Logo size={Metrics.logo.lg} />
          )}
        </View>
        <Gap height={Metrics.spacing.lg} />
        <Text style={[labelStyles.hugeDarkLabel700, styles.center]}>{t(`onboarding.${item.key}.title`)}</Text>
        <Gap height={Metrics.spacing.sm} />
        <Text style={[labelStyles.normalGray15Label400, styles.center]}>{t(`onboarding.${item.key}.body`)}</Text>
      </View>
    );
  };

  return (
    <ScreenTemplate
      scroll={false}
      footer={
        <View>
          <View style={styles.dots}>
            {PAGES.map((p, i) => (
              <View key={p.key} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>
          <Gap height={Metrics.spacing.md} />
          <View style={styles.buttons}>
            {isFirst ? null : (
              <Button
                title={t('onboarding.back')}
                variant="bordered"
                iconName={ChevronLeft}
                onPress={onBack}
                wrapperStyle={styles.button}
              />
            )}
            <Button
              title={isLast ? t('onboarding.start') : t('onboarding.next')}
              iconName={isLast ? null : ChevronRight}
              iconPosition="right"
              onPress={onNext}
              wrapperStyle={styles.button}
            />
          </View>
        </View>
      }>
      <View style={styles.topBar}>
        {isLast ? null : (
          <Pressable onPress={onFinish} hitSlop={Metrics.spacing.sm} accessibilityRole="button">
            <Text style={labelStyles.smallPrimaryLabel600}>{t('onboarding.skip')}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.list} onLayout={onLayout}>
        {pageWidth ? (
          <FlatList
            ref={listRef}
            data={PAGES}
            keyExtractor={p => p.key}
            renderItem={renderPage}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
            getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
          />
        ) : null}
      </View>
    </ScreenTemplate>
  );
};

export default OnboardingScreen;
