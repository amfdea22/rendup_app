import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { glassMenuHoverStyle, InteractiveState } from '../theme/glass';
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

export function SideNavBar({ activeTab, onSelectTab, user }: SideNavBarProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.sidebar}>
      <Pressable
        onPress={() => onSelectTab('inicio')}
        style={styles.brandBlock}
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
                !isActive && (s.hovered || s.pressed) && styles.navItemHover,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
            >
              <Ionicons
                name={isActive ? item.activeIcon : item.icon}
                size={19}
                color={isActive ? colors.royalBright : colors.textSecondary}
              />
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
          (s.hovered || s.pressed) && styles.navItemHover,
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
      </Pressable>
    </View>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    sidebar: {
      width: 224,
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
      paddingHorizontal: 6,
      paddingBottom: 18,
      marginBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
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
      paddingVertical: 11,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    navItemActive: {
      backgroundColor: colors.royalSoft,
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.35)'
        : 'rgba(37, 99, 235, 0.32)',
    },
    navItemHover: glassMenuHoverStyle(isDark),
    navLabel: {
      fontFamily: fonts.semiBold,
      fontSize: 13,
      color: colors.textSecondary,
    },
    navLabelActive: {
      fontFamily: fonts.bold,
      color: colors.textPrimary,
    },
    accountCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 10,
      borderRadius: 12,
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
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
