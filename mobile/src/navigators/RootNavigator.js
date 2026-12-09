import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import SplashScreen from '../screens/Splash';
import ConnectScreen from '../screens/Connect';
import HomeScreen from '../screens/Home';
import { Routes, noHeader } from './config/routes';

const Stack = createNativeStackNavigator();

// No wallet connected -> Connect. Connected -> the app.
const RootNavigator = () => {
  const isHydrated = useSelector(state => state.wallet.isHydrated);
  const isConnected = useSelector(state => Boolean(state.wallet.account));

  return (
    <Stack.Navigator screenOptions={noHeader}>
      {!isHydrated ? (
        <Stack.Screen name={Routes.SplashScreen} component={SplashScreen} />
      ) : !isConnected ? (
        <Stack.Screen name={Routes.ConnectScreen} component={ConnectScreen} />
      ) : (
        <Stack.Screen name={Routes.HomeScreen} component={HomeScreen} />
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
