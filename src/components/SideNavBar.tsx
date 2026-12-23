import React, { useMemo } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { glassCardStyle, InteractiveState } from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { AppTabKey, AuthMeData } from '../types/fii';
import { RendupLogo } from './RendupLogo';

interface SideNavBarProps {
  activeTab: AppTabKey;
  onSelectTab: (tab: AppTabKey) => void;
  user?: AuthMeData['user'];
}

interface NavItem {
  key: AppTabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const ITEMS: NavItem[] = [
  { key: 'inicio', label: 'Início', icon: 'home-outline', activeIcon: 'home' },
  { key: 'explorar', label: 'Explorar FIIs', icon: 'compass-outline', activeIcon: 'compass' },
  { key: 'simulador', label: 'Simulador', icon: 'calculator-outline', activeIcon: 'calculator' },
  { key: 'carteira', label: 'Carteira', icon: 'wallet-outline', activeIcon: 'wallet' },
  { key: 'conta', label: 'Minha Conta', icon: 'person-outline', activeIcon: 'person' },
];

export function SideNavBar({
  activeTab,
  onSelectTab,
  user,
}: SideNavBarProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.sidebar}>
      <Pressable
        onPress={() => onSelectTab('inicio')}
        style={(s: InteractiveState) => [
          styles.brandBlock,
          s.hovered && styles.brandHover,
        ]}
        accessibilityLabel="Ir para o início"
      >
        <RendupLogo size={38} />
        <View>
          <Text style={styles.brandName}>
            Rend<Text style={styles.brandUp}>UP</Text>
          </Text>
          <Text style={styles.brandSub}>INVESTIMENTOS</Text>
        </View>
      </Pressable>

      <View style={styles.navList}>
        {ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelectTab(item.key)}
              style={(s: InteractiveState) => [
                styles.navItem,
                isActive && styles.navItemActive,
                !isActive && s.hovered && styles.navItemHover,
                s.pressed && styles.navItemPressed,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
            >
              {isActive && <View style={styles.activeLeftBar} />}
              <View style={[styles.navIconBox, isActive && styles.navIconBoxActive]}>
                <Ionicons
                  name={isActive ? item.activeIcon : item.icon}
                  size={18}
                  color={
                    isActive
                      ? isDark
                        ? '#93c5fd'
                        : colors.royal
                      : colors.textSecondary
                  }
                />
              </View>
              <Text
                style={[styles.navLabel, isActive && styles.navLabelActive]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => onSelectTab('conta')}
        style={(s: InteractiveState) => [
          styles.accountCard,
          activeTab === 'conta' && styles.navItemActive,
          s.hovered && styles.navItemHover,
          s.pressed && styles.navItemPressed,
        ]}
        accessibilityLabel="Acessar Minha Conta"
      >
        {user?.avatar_url ? (
          <Image source={{ uri: user.avatar_url }} style={styles.sideAvatarImg} />
        ) : (
          <View style={styles.sideAvatarFallback}>
            <Ionicons name="person" size={16} color={colors.white} />
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.accountName} numberOfLines={1}>
            {user ? user.name : 'Entrar na conta'}
          </Text>
          <Text style={styles.accountSub} numberOfLines={1}>
            {user ? user.email : 'Login ou Cadastro'}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={14}
          color={colors.textMuted}
        />
      </Pressable>
    </View>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    sidebar: {
      width: 234,
      backgroundColor: colors.bgSurface,
      borderRightWidth: 1,
      borderRightColor: colors.borderSubtle,
      paddingVertical: 18,
      paddingHorizontal: 14,
      justifyContent: 'space-between',
    },
    brandBlock: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 8,
      paddingBottom: 18,
      marginBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
      ...(Platform.OS === 'web'
        ? ({ cursor: 'pointer', transition: 'opacity 0.16s ease' } as object)
        : {}),
    },
    brandHover: {
      opacity: 0.88,
    },
    brandName: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 20,
      color: colors.textPrimary,
      letterSpacing: -0.4,
      lineHeight: 22,
    },
    brandUp: {
      color: colors.royalBright,
    },
    brandSub: {
      fontFamily: fonts.bold,
      fontSize: 9,
      letterSpacing: 2.2,
      color: colors.textSecondary,
    },
    navList: {
      flex: 1,
      gap: 6,
    },
    navItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 13,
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
    navItemActive: {
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.30)'
        : 'rgba(37, 99, 235, 0.14)',
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.46)'
        : 'rgba(37, 99, 235, 0.36)',
      ...(Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(16px) saturate(160%)',
            WebkitBackdropFilter: 'blur(16px) saturate(160%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 16px rgba(37,99,235,0.28)'
              : 'inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 14px rgba(37,99,235,0.14)',
          } as object)
        : {}),
    },
    navItemHover: {
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.22)'
        : 'rgba(191, 219, 254, 0.65)',
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.38)'
        : 'rgba(59, 130, 246, 0.36)',
      transform: [{ translateX: 2 }],
      ...(Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(16px) saturate(160%)',
            WebkitBackdropFilter: 'blur(16px) saturate(160%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.14), 0 4px 14px rgba(37,99,235,0.22)'
              : 'inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 12px rgba(37,99,235,0.12)',
          } as object)
        : {}),
    },
    navItemPressed: {
      transform: [{ scale: 0.98 }],
      backgroundColor: isDark
        ? 'rgba(59, 130, 246, 0.42)'
        : 'rgba(147, 197, 253, 0.78)',
      borderColor: isDark
        ? 'rgba(191, 219, 254, 0.72)'
        : 'rgba(37, 99, 235, 0.55)',
    },
    activeLeftBar: {
      position: 'absolute',
      left: 0,
      width: 3.5,
      height: 22,
      borderTopRightRadius: 4,
      borderBottomRightRadius: 4,
      backgroundColor: isDark ? '#93c5fd' : colors.royal,
    },
    navIconBox: {
      width: 30,
      height: 30,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    navIconBoxActive: {
      backgroundColor: isDark
        ? 'rgba(147, 197, 253, 0.14)'
        : 'rgba(37, 99, 235, 0.12)',
    },
    navLabel: {
      fontFamily: fonts.semiBold,
      fontSize: 13,
      color: colors.textSecondary,
    },
    navLabelActive: {
      fontFamily: fonts.extraBold,
      color: isDark ? '#f8fafc' : colors.royal,
    },
    accountCard: {
      ...glassCardStyle(isDark),
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 10,
      borderRadius: 14,
    },
    sideAvatarImg: {
      width: 34,
      height: 34,
      borderRadius: 17,
      borderWidth: 1.5,
      borderColor: colors.royalBright,
    },
    sideAvatarFallback: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.royal,
      alignItems: 'center',
      justifyContent: 'center',
    },
    accountName: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.textPrimary,
    },
    accountSub: {
      fontFamily: fonts.regular,
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 1,
    },
  });
