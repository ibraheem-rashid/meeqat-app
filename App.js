import React from 'react';
import { View, Platform, StyleSheet, LogBox } from 'react-native';

// DISABLE ALL LOGS ON PHONE
LogBox.ignoreAllLogs();
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrayerProvider } from './src/context/PrayerContext';
import HomeScreen from './src/screens/HomeScreen';
import AdminScreen from './src/screens/AdminScreen';
import { Home, Settings } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

const Tab = createBottomTabNavigator();

function NavStack() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          if (route.name === 'Prayers') {
            return <Home size={size} color={color} />;
          } else if (route.name === 'Settings') {
            return <Settings size={size} color={color} />;
          }
        },
        tabBarActiveTintColor: '#FFD700',
        tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.4)',
        tabBarStyle: {
          backgroundColor: '#121212',
          borderTopWidth: 1,
          borderTopColor: 'rgba(255, 255, 255, 0.05)',
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          paddingTop: 10,
          elevation: 0,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Prayers" component={HomeScreen} />
      <Tab.Screen name="Settings" component={AdminScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PrayerProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <NavStack />
        </NavigationContainer>
      </PrayerProvider>
    </SafeAreaProvider>
  );
}
