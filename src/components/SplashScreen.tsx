import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { ThemeColors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { RendupLogo } from './RendupLogo';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: false,
      }),
      Animated.timing(barAnim, {
        toValue: 1,
        duration: 1450,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();

    const timer = setTimeout(() => {
      onFinish();
    }, 1550);

    return () => clearTimeout(timer);
  }, [barAnim, fadeAnim, onFinish, scaleAnim]);

  const barWidth = barAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.root}>
      <Animated.View
        style={[
          styles.center,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.logoHalo}>
          <RendupLogo size={74} />
        </View>

        <Text style={styles.brandName}>
          Rend<Text style={styles.brandUp}>UP</Text>
        </Text>
        <Text style={styles.brandSub}>INVESTIMENTOS</Text>

        <Text style={styles.tagline}>
          Inteligência em Dividendos e Renda Passiva
        </Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: barWidth }]} />
        </View>
      </Animated.View>

      <Text style={styles.footer}>B3 • FIIs • Carteira Inteligente</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.bgBase,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 28,
    },
    center: {
      alignItems: 'center',
      width: '100%',
      maxWidth: 320,
    },
    logoHalo: {
      width: 112,
      height: 112,
      borderRadius: 30,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 22,
    },
    brandName: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 34,
      color: colors.textPrimary,
      letterSpacing: -0.8,
      lineHeight: 38,
    },
    brandUp: {
      color: colors.royalBright,
    },
    brandSub: {
      fontFamily: fonts.bold,
      fontSize: 11,
      letterSpacing: 3.4,
      color: colors.textSecondary,
      marginTop: 4,
    },
    tagline: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 14,
      marginBottom: 28,
    },
    progressTrack: {
      width: 180,
      height: 4,
      borderRadius: 999,
      backgroundColor: colors.bgElevated,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 999,
      backgroundColor: colors.royal,
    },
    footer: {
      position: 'absolute',
      bottom: 34,
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.textMuted,
      letterSpacing: 0.6,
    },
  });
