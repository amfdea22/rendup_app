import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import {
  glassCardStyle,
  glassMenuHoverStyle,
  InteractiveState,
} from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { usePrivacy } from '../theme/PrivacyContext';
import { useResponsive } from '../theme/responsive';
import { AuthMeData } from '../types/fii';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import {
  fetchAuthMe,
  getApiBaseUrl,
  loginWithEmail,
  logoutAuth,
  registerWithEmail,
} from '../services/rendupApi';

interface ContaScreenProps {
  onOpenAuthScreen?: () => void;
}

export function ContaScreen({ onOpenAuthScreen }: ContaScreenProps = {}) {
  const { colors, isDark, mode, setMode } = useTheme();
  const { hideValues, setHideValues } = usePrivacy();
  const { isDesktop, contentMaxWidth, horizontalPadding } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [auth, setAuth] = useState<AuthMeData | null>(null);
  const [loading, setLoading] = useState(true);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const loadAuth = useCallback(async () => {
    const res = await fetchAuthMe();
    setAuth(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAuth();
  }, [loadAuth]);

  const handleAuthSubmit = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      if (authMode === 'register') {
        await registerWithEmail(name, email, password);
        setFeedback({ text: 'Conta criada e conectada com sucesso!', ok: true });
      } else {
        await loginWithEmail(email, password);
        setFeedback({ text: 'Login realizado com sucesso!', ok: true });
      }
      setPassword('');
      await loadAuth();
    } catch (err) {
      setFeedback({
        text: err instanceof Error ? err.message : 'Erro ao autenticar.',
        ok: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await logoutAuth();
      await loadAuth();
      if (onOpenAuthScreen) {
        onOpenAuthScreen();
        return;
      }
      setFeedback({ text: 'Você saiu da sua conta.', ok: true });
    } finally {
      setSubmitting(false);
    }
  };

  const apiUrl = getApiBaseUrl();
  const avatarUrl = auth?.user?.avatar_url;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={[styles.fixedHeader, { paddingHorizontal: horizontalPadding }]}>
        <View style={[styles.fixedHeaderInner, { maxWidth: contentMaxWidth }]}>
          <Text style={styles.pageTitle}>Minha Conta</Text>
          <Text style={styles.pageSub}>
            Perfil RendUP, aparência, privacidade e status de conexão
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: contentMaxWidth }]}>
          <View style={isDesktop ? styles.desktopTwoCol : undefined}>
            <View style={isDesktop ? styles.desktopCol : undefined}>

          <View style={styles.profileCard}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={26} color={colors.white} />
              </View>
            )}
            {loading ? (
              <ActivityIndicator size="small" color={colors.royalBright} />
            ) : auth?.authenticated && auth.user ? (
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{auth.user.name}</Text>
                <Text style={styles.profileEmail}>
                  {auth.user.email} •{' '}
                  {auth.user.auth_provider === 'google' ? 'Google' : 'E-mail'}
                </Text>
              </View>
            ) : (
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>Visitante RendUP</Text>
                <Text style={styles.profileEmail}>
                  Entre ou crie sua conta abaixo para sincronizar
                </Text>
              </View>
            )}
          </View>

          {/* Login / Cadastro ou Botão Sair */}
          {!loading && auth?.authenticated ? (
            <Pressable
              onPress={handleLogout}
              disabled={submitting}
              style={styles.logoutBtn}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.red} />
              <Text style={styles.logoutText}>Sair da conta</Text>
            </Pressable>
          ) : (
            !loading && (
              <View style={styles.card}>
                <View style={styles.themeSegment}>
                  <Pressable
                    onPress={() => {
                      setAuthMode('login');
                      setFeedback(null);
                    }}
                    style={[
                      styles.themeOption,
                      authMode === 'login' && styles.themeOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.themeOptionText,
                        authMode === 'login' && styles.themeOptionTextActive,
                      ]}
                    >
                      Entrar
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setAuthMode('register');
                      setFeedback(null);
                    }}
                    style={[
                      styles.themeOption,
                      authMode === 'register' && styles.themeOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.themeOptionText,
                        authMode === 'register' && styles.themeOptionTextActive,
                      ]}
                    >
                      Criar Conta
                    </Text>
                  </Pressable>
                </View>

                <View style={{ marginTop: 12 }}>
                  <GoogleSignInButton
                    onSuccess={() => {
                      setFeedback({ text: 'Conectado com Google!', ok: true });
                      loadAuth();
                    }}
                    onError={(msg) => setFeedback({ text: msg, ok: false })}
                  />
                </View>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>ou com e-mail</Text>
                  <View style={styles.dividerLine} />
                </View>

                {authMode === 'register' && (
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Seu nome completo"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                )}
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="seu@email.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Senha (mín. 6 caracteres)"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  style={styles.input}
                />

                {feedback && (
                  <Text
                    style={[
                      styles.feedbackText,
                      { color: feedback.ok ? colors.emerald : colors.red },
                    ]}
                  >
                    {feedback.text}
                  </Text>
                )}

                <Pressable
                  onPress={handleAuthSubmit}
                  disabled={submitting}
                  style={styles.primaryBtn}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {authMode === 'login' ? 'Entrar na Conta' : 'Criar Conta RendUP'}
                    </Text>
                  )}
                </Pressable>

                {onOpenAuthScreen && (
                  <Pressable
                    onPress={onOpenAuthScreen}
                    style={styles.fullAuthLink}
                  >
                    <Text style={styles.fullAuthLinkText}>
                      Abrir tela completa de Login / Cadastro
                    </Text>
                  </Pressable>
                )}
              </View>
            )
          )}

          {/* Aparência do App */}
          </View>
          <View style={isDesktop ? styles.desktopCol : undefined}>
          <View style={styles.card}>
            <View style={styles.themeHeader}>
              <Ionicons
                name={mode === 'dark' ? 'moon-outline' : 'sunny-outline'}
                size={18}
                color={mode === 'dark' ? colors.royalBright : colors.gold}
              />
              <Text style={styles.themeTitle}>Aparência do App</Text>
            </View>
            <View style={styles.themeSegment}>
              <Pressable
                onPress={() => setMode('light')}
                style={(s: InteractiveState) => [
                  styles.themeOption,
                  mode === 'light' && styles.themeOptionActive,
                  mode !== 'light' && (s.hovered || s.pressed) && styles.menuHover,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === 'light' }}
              >
                <Ionicons
                  name="sunny-outline"
                  size={16}
                  color={mode === 'light' ? colors.white : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    mode === 'light' && styles.themeOptionTextActive,
                  ]}
                >
                  Modo Claro
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setMode('dark')}
                style={(s: InteractiveState) => [
                  styles.themeOption,
                  mode === 'dark' && styles.themeOptionActive,
                  mode !== 'dark' && (s.hovered || s.pressed) && styles.menuHover,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === 'dark' }}
              >
                <Ionicons
                  name="moon-outline"
                  size={16}
                  color={mode === 'dark' ? colors.white : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    mode === 'dark' && styles.themeOptionTextActive,
                  ]}
                >
                  Modo Escuro
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Modo Privacidade */}
          <View style={styles.card}>
            <View style={styles.privacyRow}>
              <View style={styles.privacyLeft}>
                <Ionicons
                  name={hideValues ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.royalBright}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.themeTitle}>Modo Privacidade</Text>
                  <Text style={styles.privacySub}>
                    Ocultar patrimônio, lucros e proventos na tela
                  </Text>
                </View>
              </View>
              <Switch
                value={hideValues}
                onValueChange={setHideValues}
                trackColor={{ false: colors.bgElevated, true: colors.emerald }}
                thumbColor={colors.white}
              />
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="server-outline" size={18} color={colors.royalBright} />
              <View style={styles.infoTextCol}>
                <Text style={styles.infoLabel}>Servidor API RendUP</Text>
                <Text style={styles.infoVal}>{apiUrl}</Text>
              </View>
            </View>
            <View style={[styles.infoRow, styles.infoBorder]}>
              <Ionicons
                name="radio-outline"
                size={18}
                color={auth?.isLive ? colors.emerald : colors.gold}
              />
              <View style={styles.infoTextCol}>
                <Text style={styles.infoLabel}>Status da Conexão</Text>
                <Text style={styles.infoVal}>
                  {auth?.isLive ? 'Conectado ao servidor RendUP' : 'Offline / Modo Demo'}
                </Text>
              </View>
            </View>
            <View style={[styles.infoRow, styles.infoBorder]}>
              <Ionicons name="notifications-outline" size={18} color={colors.gold} />
              <View style={styles.infoTextCol}>
                <Text style={styles.infoLabel}>Alertas não lidos</Text>
                <Text style={styles.infoVal}>
                  {auth?.unread_notifications ?? 0} notificação(ões)
                </Text>
              </View>
            </View>
          </View>
          </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bgBase },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 },
    container: { width: '100%', maxWidth: 520, alignSelf: 'center' },
    fixedHeader: {
      backgroundColor: colors.bgSurface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
      paddingHorizontal: 16,
      paddingVertical: 11,
    },
    fixedHeaderInner: {
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    pageTitle: { fontSize: 20, fontFamily: fonts.titleExtraBold, color: colors.textPrimary },
    pageSub: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    profileCard: {
      ...glassCardStyle(isDark),
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      borderRadius: 16,
      padding: 16,
      marginBottom: 14,
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.royal,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarImg: {
      width: 52,
      height: 52,
      borderRadius: 26,
      borderWidth: 2,
      borderColor: colors.royal,
    },
    profileInfo: { flex: 1 },
    profileName: { fontSize: 16, fontFamily: fonts.titleExtraBold, color: colors.textPrimary },
    profileEmail: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.redSoft,
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.35)',
      borderRadius: 12,
      height: 44,
      marginBottom: 14,
    },
    logoutText: { fontFamily: fonts.bold, fontSize: 13, color: colors.red },
    card: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      padding: 14,
      marginBottom: 14,
    },
    input: {
      backgroundColor: colors.bgBase,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 42,
      color: colors.textPrimary,
      fontFamily: fonts.semiBold,
      fontSize: 13,
      marginTop: 10,
    },
    feedbackText: {
      fontFamily: fonts.semiBold,
      fontSize: 12,
      marginTop: 10,
    },
    primaryBtn: {
      marginTop: 12,
      backgroundColor: colors.royal,
      borderRadius: 10,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
    fullAuthLink: {
      marginTop: 10,
      alignItems: 'center',
      paddingVertical: 4,
    },
    fullAuthLinkText: {
      fontFamily: fonts.semiBold,
      fontSize: 12,
      color: colors.royalBright,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 12,
      marginBottom: 2,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.borderSubtle,
    },
    dividerText: {
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.textMuted,
    },
    themeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },
    themeTitle: { fontSize: 14, fontFamily: fonts.titleBold, color: colors.textPrimary },
    themeSegment: {
      flexDirection: 'row',
      backgroundColor: colors.bgBase,
      borderRadius: 10,
      padding: 4,
      gap: 4,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    themeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 9,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    themeOptionActive: { backgroundColor: colors.royal },
    menuHover: glassMenuHoverStyle(isDark),
    themeOptionText: { fontSize: 13, fontFamily: fonts.bold, color: colors.textSecondary },
    themeOptionTextActive: { color: colors.white },
    privacyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    privacyLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    privacySub: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
    },
    infoCard: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      paddingHorizontal: 14,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
    },
    infoBorder: { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
    infoTextCol: { flex: 1 },
    infoLabel: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    infoVal: { fontSize: 13, fontFamily: fonts.bold, color: colors.textPrimary, marginTop: 2 },
    desktopTwoCol: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
    desktopCol: { flex: 1, minWidth: 0 },
  });
