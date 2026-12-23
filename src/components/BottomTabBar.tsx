import React, { useMemo } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { InteractiveState } from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { AppTabKey, AuthMeData } from '../types/fii';

interface BottomTabBarProps {
  activeTab: AppTabKey;
  onSelectTab: (tab: AppTabKey) => void;
  user?: AuthMeData['user'];
}

interface TabItemConfig {
  key: AppTabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const TABS: TabItemConfig[] = [
  { key: 'inicio', label: 'Início', icon: 'home-outline', activeIcon: 'home' },
  { key: 'explorar', label: 'Explorar', icon: 'compass-outline', activeIcon: 'compass' },
  { key: 'simulador', label: 'Simulador', icon: 'calculator-outline', activeIcon: 'calculator' },
  { key: 'carteira', label: 'Carteira', icon: 'wallet-outline', activeIcon: 'wallet' },
  { key: 'conta', label: 'Conta', icon: 'person-outline', activeIcon: 'person' },
];

export function BottomTabBar({
  activeTab,
  onSelectTab,
  user,
}: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeWrap}>
      <View style={styles.dockOuter}>
        <View style={styles.barInner}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => onSelectTab(tab.key)}
                style={(s: InteractiveState) => [
                  styles.tabBtn,
                  isActive && styles.tabBtnActive,
                  !isActive && s.hovered && styles.tabBtnHover,
                  s.pressed && styles.tabBtnPressed,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={tab.label}
              >
                {isActive && <View style={styles.activeTopIndicator} />}

                <View style={styles.iconWrap}>
                  {tab.key === 'conta' && user?.avatar_url ? (
                    <Image
                      source={{ uri: user.avatar_url }}
                      style={[
                        styles.tabAvatar,
                        isActive && styles.tabAvatarActive,
                      ]}
                    />
                  ) : (
                    <Ionicons
                      name={isActive ? tab.activeIcon : tab.icon}
                      size={20}
                      color={
                        isActive
                          ? isDark
                            ? '#93c5fd'
                            : colors.royal
                          : colors.textMuted
                      }
                    />
                  )}
                </View>

                <Text
                  style={[styles.tabLabel, isActive && styles.tabLabelActive]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safeWrap: {
      backgroundColor: colors.bgBase,
      paddingHorizontal: 10,
      paddingTop: 6,
      paddingBottom: 8,
    },
    dockOuter: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      borderRadius: 20,
      backgroundColor: isDark
        ? 'rgba(17, 24, 39, 0.78)'
        : 'rgba(255, 255, 255, 0.86)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.20)'
        : 'rgba(59, 130, 246, 0.22)',
      shadowColor: '#2563eb',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: isDark ? 0.24 : 0.1,
      shadowRadius: 20,
      elevation: 8,
      ...(Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(22px) saturate(170%)',
            WebkitBackdropFilter: 'blur(22px) saturate(170%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.12), 0 10px 30px rgba(5,10,25,0.55)'
              : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 24px rgba(37,99,235,0.12)',
          } as object)
        : {}),
    },
    barInner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingVertical: 6,
      paddingHorizontal: 6,
      gap: 4,
    },
    tabBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingVertical: 7,
      paddingHorizontal: 4,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: 'transparent',
      position: 'relative',
      ...(Platform.OS === 'web'
        ? ({
            transition: 'all 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
            cursor: 'pointer',
          } as object)
        : {}),
    },
    tabBtnActive: {
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.32)'
        : 'rgba(37, 99, 235, 0.14)',
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.48)'
        : 'rgba(37, 99, 235, 0.36)',
      ...(Platform.OS === 'web'
        ? ({
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 4px 16px rgba(37,99,235,0.32)'
              : 'inset 0 1px 0 rgba(255,255,255,0.75), 0 4px 12px rgba(37,99,235,0.14)',
          } as object)
        : {}),
    },
    tabBtnHover: {
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.22)'
        : 'rgba(191, 219, 254, 0.62)',
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.36)'
        : 'rgba(59, 130, 246, 0.34)',
      transform: [{ translateY: -1 }],
      ...(Platform.OS === 'web'
        ? ({
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.14), 0 4px 14px rgba(37,99,235,0.22)'
              : 'inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 12px rgba(37,99,235,0.12)',
          } as object)
        : {}),
    },
    tabBtnPressed: {
      transform: [{ scale: 0.95 }],
      backgroundColor: isDark
        ? 'rgba(59, 130, 246, 0.42)'
        : 'rgba(147, 197, 253, 0.72)',
      borderColor: isDark
        ? 'rgba(191, 219, 254, 0.72)'
        : 'rgba(37, 99, 235, 0.55)',
    },
    activeTopIndicator: {
      position: 'absolute',
      top: 0,
      width: 24,
      height: 2.5,
      borderRadius: 999,
      backgroundColor: isDark ? '#93c5fd' : colors.royal,
    },
    iconWrap: {
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabAvatar: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
    },
    tabAvatarActive: {
      borderColor: isDark ? '#93c5fd' : colors.royal,
    },
    tabLabel: {
      fontSize: 10.5,
      fontFamily: fonts.semiBold,
      color: colors.textMuted,
      letterSpacing: 0.1,
    },
    tabLabelActive: {
      color: isDark ? '#f8fafc' : colors.royal,
      fontFamily: fonts.extraBold,
    },
  });
