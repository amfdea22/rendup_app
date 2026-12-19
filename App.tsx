import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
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
import { useResponsive } from './src/theme/responsive';
import { AppTabKey, AuthMeData } from './src/types/fii';
import { fetchAuthMe } from './src/services/rendupApi';
import { SplashScreen } from './src/components/SplashScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ExplorarScreen } from './src/screens/ExplorarScreen';
import { SimuladorScreen } from './src/screens/SimuladorScreen';
import { CarteiraScreen } from './src/screens/CarteiraScreen';
import { ContaScreen } from './src/screens/ContaScreen';
import { BottomTabBar } from './src/components/BottomTabBar';
import { SideNavBar } from './src/components/SideNavBar';

const RENDUP_FAVICON_DATA_URI =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B2E78"/><stop offset="0.55" stop-color="#061539"/><stop offset="1" stop-color="#030A1C"/></linearGradient><linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7DD3FC" stop-opacity="0.9"/><stop offset="0.5" stop-color="#2563EB" stop-opacity="0.4"/><stop offset="1" stop-color="#38BDF8" stop-opacity="0.85"/></linearGradient><linearGradient id="ruArch" x1="0.1" y1="0.1" x2="0.95" y2="0.9"><stop offset="0" stop-color="#2563EB"/><stop offset="0.48" stop-color="#0EA5E9"/><stop offset="0.76" stop-color="#7DD3FC"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient><linearGradient id="ruArrow" x1="0.05" y1="0.95" x2="0.95" y2="0.1"><stop offset="0" stop-color="#1E40AF"/><stop offset="0.45" stop-color="#2563EB"/><stop offset="0.85" stop-color="#38BDF8"/><stop offset="1" stop-color="#BAE6FD"/></linearGradient></defs><rect x="1.5" y="1.5" width="61" height="61" rx="15" fill="url(#bg)" stroke="url(#rim)" stroke-width="2"/><g transform="translate(5.5 6) scale(0.82)"><path fill="url(#ruArch)" d="M13 22.8 16.4 14.6C17.9 11.2 21.1 9.5 25.5 9.5H41.6C52 9.5 58.6 15.5 58.6 24.3C58.6 31.5 53.7 36.9 45.9 38.5L56.6 53.5H42.8L29.2 38.1L36.8 29.5H41.3C45.3 29.5 47.8 27.4 47.8 24.2C47.8 21 45.3 19 41.3 19H21.4C17.7 19 14.8 20.4 13 22.8Z"/><path fill="url(#ruArrow)" d="M4.2 56.2 13.8 32.4C15.6 27.9 19.4 25.5 24.8 25.5H37.2L28.4 37.2L27.5 32.4L4.2 56.2Z"/></g></svg>'
  );

type AppStage = 'splash' | 'auth' | 'app';

function AppShell() {
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const [stage, setStage] = useState<AppStage>('splash');
  const [activeTab, setActiveTab] = useState<AppTabKey>('inicio');
  const [authUser, setAuthUser] = useState<AuthMeData['user']>(null);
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

  const refreshSession = useCallback(() => {
    return fetchAuthMe()
      .then((res) => {
        authCheckedRef.current = res.authenticated;
        setAuthUser(res.authenticated ? res.user : null);
      })
      .catch(() => {
        authCheckedRef.current = false;
        setAuthUser(null);
      });
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'RendUP • Dividendos e Carteira';
      document
        .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
        .forEach((el) => el.remove());
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = RENDUP_FAVICON_DATA_URI;
      document.head.appendChild(link);
    }

    refreshSession();
  }, [refreshSession]);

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
            refreshSession();
            setActiveTab('inicio');
            setStage('app');
          }}
          onContinueAsGuest={() => {
            refreshSession();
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
            onOpenAuthScreen={() => {
              refreshSession();
              setStage('auth');
            }}
          />
        );
      case 'inicio':
      default:
        return (
          <HomeScreen
            user={authUser}
            onOpenConta={() => setActiveTab('conta')}
          />
        );
    }
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View
        style={[
          styles.root,
          isDesktop && styles.rootDesktop,
          { backgroundColor: colors.bgBase },
        ]}
      >
        {isDesktop && (
          <SideNavBar
            activeTab={activeTab}
            onSelectTab={(t) => {
              setActiveTab(t);
              refreshSession();
            }}
            user={authUser}
          />
        )}
        <View style={styles.content}>{renderScreen()}</View>
        {!isDesktop && (
          <BottomTabBar
            activeTab={activeTab}
            onSelectTab={(t) => {
              setActiveTab(t);
              refreshSession();
            }}
            user={authUser}
          />
        )}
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
  rootDesktop: {
    flexDirection: 'row',
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
