import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { History, Home, Settings } from 'lucide-react-native';
import HomeScreen from '../screens/Home';
import HistoryScreen from '../screens/History';
import SettingsScreen from '../screens/Settings';
import { Routes, noHeader } from './config/routes';
import variable from '../styles/variable';
import { Metrics } from '../styles/metrics';
import labelStyles from '../styles/label-styles';

const Tab = createBottomTabNavigator();

const TABS = [
  { name: Routes.HomeScreen, component: HomeScreen, icon: Home, label: 'common.home' },
  { name: Routes.HistoryScreen, component: HistoryScreen, icon: History, label: 'common.history' },
  { name: Routes.SettingsScreen, component: SettingsScreen, icon: Settings, label: 'common.settings' },
];

const BottomTabNavigator = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Tab.Navigator
        safeAreaInsets={{ bottom: 0 }}
        screenOptions={{
          ...noHeader,
          tabBarActiveTintColor: variable.color.primary,
          tabBarInactiveTintColor: variable.color.hint,
          tabBarLabelStyle: labelStyles.miniDarkLabel500,
        }}>
        {TABS.map(tab => (
          <Tab.Screen
            key={tab.name}
            name={tab.name}
            component={tab.component}
            options={{
              title: t(tab.label),
              tabBarIcon: ({ color }) => React.createElement(tab.icon, { size: Metrics.icon.md, color }),
            }}
          />
        ))}
      </Tab.Navigator>
    {insets.bottom ? <View style={[styles.navBar, { height: insets.bottom }]} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  navBar: {
    backgroundColor: variable.color.dark,
  },
});

export default BottomTabNavigator;
