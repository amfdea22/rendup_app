import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { glassMenuHoverStyle, InteractiveState } from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { AppTabKey } from '../types/fii';

interface BottomTabBarProps {
  activeTab: AppTabKey;
  onSelectTab: (tab: AppTabKey) => void;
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

export function BottomTabBar({ activeTab, onSelectTab }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeWrap}>
      <View style={styles.barInner}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              style={(s: InteractiveState) => [
                styles.tabBtn,
                (s.hovered || s.pressed) && styles.tabBtnHover,
                s.pressed && styles.tabBtnPressed,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
            >
              <View style={[styles.iconPill, isActive && styles.iconPillActive]}>
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={20}
                  color={isActive ? colors.royalBright : colors.textMuted}
                />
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
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safeWrap: {
      backgroundColor: colors.bgSurface,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    barInner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      paddingTop: 6,
      paddingBottom: 6,
      paddingHorizontal: 6,
      gap: 4,
    },
    tabBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingVertical: 5,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    tabBtnHover: glassMenuHoverStyle(isDark),
    tabBtnPressed: {
      transform: [{ scale: 0.97 }],
    },
    iconPill: {
      width: 44,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconPillActive: {
      backgroundColor: colors.royalSoft,
    },
    tabLabel: {
      fontSize: 11,
      fontFamily: fonts.semiBold,
      color: colors.textMuted,
    },
    tabLabelActive: {
      color: colors.textPrimary,
      fontFamily: fonts.bold,
    },
  });
