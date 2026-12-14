import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import SplashScreen from '../screens/Splash';
import ConnectScreen from '../screens/Connect';
import BottomTabNavigator from './BottomTabNavigator';
import MakeOfferScreen from '../screens/MakeOffer';
import ShowOfferScreen from '../screens/ShowOffer';
import ReviewOfferScreen from '../screens/ReviewOffer';
import ReceiptScreen from '../screens/Receipt';
import DemoOffersScreen from '../screens/DemoOffers';
import WebViewScreen from '../screens/WebView';
import { Routes, noHeader } from './config/routes';

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const isHydrated = useSelector(state => state.wallet.isHydrated);
  const isConnected = useSelector(state => Boolean(state.wallet.account));

  return (
    <Stack.Navigator screenOptions={noHeader}>
      {!isHydrated ? (
        <Stack.Screen name={Routes.SplashScreen} component={SplashScreen} />
      ) : !isConnected ? (
        <>
          <Stack.Screen name={Routes.ConnectScreen} component={ConnectScreen} />
          <Stack.Screen name={Routes.WebViewScreen} component={WebViewScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name={Routes.MainTabs} component={BottomTabNavigator} />
          <Stack.Screen name={Routes.MakeOfferScreen} component={MakeOfferScreen} />
          <Stack.Screen name={Routes.ShowOfferScreen} component={ShowOfferScreen} />
          <Stack.Screen name={Routes.ReviewOfferScreen} component={ReviewOfferScreen} />
          <Stack.Screen name={Routes.ReceiptScreen} component={ReceiptScreen} options={({ route }) => ({ gestureEnabled: Boolean(route.params?.history) })} />
          <Stack.Screen name={Routes.DemoOffersScreen} component={DemoOffersScreen} />
          <Stack.Screen name={Routes.WebViewScreen} component={WebViewScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
