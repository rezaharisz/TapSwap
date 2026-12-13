import React, { useContext } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { ChevronLeft } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const ScreenTemplate = ({
  title,
  subtitle,
  children,
  footer,
  scroll = true,
  onBack,
  refreshing = false,
  onRefresh,
}) => {
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const insets = useSafeAreaInsets();
  const bottomInset = inTabs ? 0 : insets.bottom;
  const contentStyle = StyleSheet.flatten([styles.content, footer && styles.contentWithFooter]);
  const bottomPad = { paddingBottom: contentStyle.paddingBottom };

  const Body = scroll ? KeyboardAwareScrollView : View;
  const scrollProps = scroll
    ? {
        contentContainerStyle: { ...contentStyle, ...bottomPad },
        keyboardShouldPersistTaps: 'handled',
        enableOnAndroid: true,
        extraScrollHeight: Metrics.spacing.xlg * 2,
        showsVerticalScrollIndicator: false,
        refreshControl: onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[variable.color.primary]} />
        ) : undefined,
      }
    : {};

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {onBack ? (
        <View style={styles.header}>
          <Pressable
            onPress={onBack}
            style={styles.back}
            hitSlop={Metrics.spacing.sm}
            accessibilityRole="button"
            accessibilityLabel={title}>
            <ChevronLeft size={Metrics.icon.lg} color={variable.color.dark} />
            {title ? (
              <Text style={[labelStyles.largeDarkLabel700, styles.headerTitle]} numberOfLines={1}>
                {title}
              </Text>
            ) : null}
          </Pressable>
        </View>
      ) : null}
      <Body
        style={[styles.body, !scroll && contentStyle, !scroll && bottomPad]}
        {...scrollProps}>
        {title && !onBack ? <Text style={labelStyles.hugeDarkLabel700}>{title}</Text> : null}
        {subtitle ? <Text style={[labelStyles.smallGray15Label400, styles.subtitle]}>{subtitle}</Text> : null}
        {title && !onBack && !subtitle ? <View style={styles.titleGap} /> : null}
        {children}
      </Body>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Metrics.paddingVertical.outer }]}>{footer}</View>
      ) : null}
      {bottomInset ? <View style={[styles.navBar, { height: bottomInset }]} /> : null}
    </SafeAreaView>
  );
};

export { ScreenTemplate };
