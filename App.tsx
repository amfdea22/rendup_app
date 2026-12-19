import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
} from '@expo-google-fonts/montserrat';
import {
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { PrivacyProvider } from './src/theme/PrivacyContext';
import { AppTabKey } from './src/types/fii';
import { fetchAuthMe } from './src/services/rendupApi';
import { SplashScreen } from './src/components/SplashScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ExplorarScreen } from './src/screens/ExplorarScreen';
import { SimuladorScreen } from './src/screens/SimuladorScreen';
import { CarteiraScreen } from './src/screens/CarteiraScreen';
import { ContaScreen } from './src/screens/ContaScreen';
import { BottomTabBar } from './src/components/BottomTabBar';

type AppStage = 'splash' | 'auth' | 'app';

function AppShell() {
  const { colors, isDark } = useTheme();
  const [stage, setStage] = useState<AppStage>('splash');
  const [activeTab, setActiveTab] = useState<AppTabKey>('inicio');
  const authCheckedRef = useRef<boolean | null>(null);

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    fetchAuthMe()
      .then((res) => {
        authCheckedRef.current = res.authenticated;
      })
      .catch(() => {
        authCheckedRef.current = false;
      });
  }, []);

  const handleSplashFinish = useCallback(() => {
    if (authCheckedRef.current === true) {
      setStage('app');
    } else {
      setStage('auth');
    }
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.bgBase }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="small" color={colors.royalBright} />
      </View>
    );
  }

  if (stage === 'splash') {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <SplashScreen onFinish={handleSplashFinish} />
      </>
    );
  }

  if (stage === 'auth') {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <AuthScreen
          onAuthenticated={() => {
            setActiveTab('inicio');
            setStage('app');
          }}
          onContinueAsGuest={() => {
            setActiveTab('inicio');
            setStage('app');
          }}
        />
      </>
    );
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'explorar':
        return <ExplorarScreen />;
      case 'simulador':
        return <SimuladorScreen />;
      case 'carteira':
        return <CarteiraScreen />;
      case 'conta':
        return (
          <ContaScreen
            onOpenAuthScreen={() => setStage('auth')}
          />
        );
      case 'inicio':
      default:
        return <HomeScreen />;
    }
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.root, { backgroundColor: colors.bgBase }]}>
        <View style={styles.content}>{renderScreen()}</View>
        <BottomTabBar activeTab={activeTab} onSelectTab={setActiveTab} />
      </View>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PrivacyProvider>
          <AppShell />
        </PrivacyProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
