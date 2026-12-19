import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import {
  glassBlueBtnHoverStyle,
  glassCardStyle,
  glassMenuHoverStyle,
  InteractiveState,
} from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { RendupLogo } from '../components/RendupLogo';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { loginWithEmail, registerWithEmail } from '../services/rendupApi';

interface AuthScreenProps {
  onAuthenticated: () => void;
  onContinueAsGuest: () => void;
}

export function AuthScreen({
  onAuthenticated,
  onContinueAsGuest,
}: AuthScreenProps) {
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (mode === 'register' && name.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(name, email, password);
      } else {
        await loginWithEmail(email, password);
      }
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <View style={styles.topRow}>
              <View style={styles.pillBadge}>
                <Ionicons name="shield-checkmark-outline" size={13} color={colors.emerald} />
                <Text style={styles.pillBadgeText}>Acesso Seguro RendUP</Text>
              </View>
              <Pressable
                onPress={toggleTheme}
                style={styles.themeBtn}
                accessibilityLabel={
                  isDark ? 'Alternar para modo claro' : 'Alternar para modo escuro'
                }
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={isDark ? colors.gold : colors.royal}
                />
              </Pressable>
            </View>

            <View style={styles.brandBlock}>
              <View style={styles.logoWrap}>
                <RendupLogo size={54} />
              </View>
              <Text style={styles.brandName}>
                Rend<Text style={styles.brandUp}>UP</Text>
              </Text>
              <Text style={styles.brandSub}>INVESTIMENTOS</Text>
              <Text style={styles.welcomeSub}>
                {mode === 'login'
                  ? 'Entre para acompanhar sua carteira, proventos e metas sincronizadas.'
                  : 'Crie sua conta gratuita para simular e gerenciar sua renda passiva.'}
              </Text>
            </View>

            <View style={styles.card}>
              {/* Abas Entrar / Criar Conta */}
              <View style={styles.segment}>
                <Pressable
                  onPress={() => {
                    setMode('login');
                    setError(null);
                  }}
                  style={(s: InteractiveState) => [
                    styles.segBtn,
                    mode === 'login' && styles.segBtnActive,
                    mode !== 'login' && (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      mode === 'login' && styles.segTextActive,
                    ]}
                  >
                    Entrar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMode('register');
                    setError(null);
                  }}
                  style={(s: InteractiveState) => [
                    styles.segBtn,
                    mode === 'register' && styles.segBtnActive,
                    mode !== 'register' && (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      mode === 'register' && styles.segTextActive,
                    ]}
                  >
                    Criar Conta
                  </Text>
                </Pressable>
              </View>

              <GoogleSignInButton
                onSuccess={onAuthenticated}
                onError={(msg) => setError(msg)}
              />

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>ou continue com e-mail</Text>
                <View style={styles.dividerLine} />
              </View>

              {mode === 'register' && (
                <View style={styles.field}>
                  <Text style={styles.label}>Nome completo</Text>
                  <View style={styles.inputBox}>
                    <Ionicons
                      name="person-outline"
                      size={17}
                      color={colors.textMuted}
                    />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Ex: Andréa França"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                </View>
              )}

              <View style={styles.field}>
                <Text style={styles.label}>E-mail</Text>
                <View style={styles.inputBox}>
                  <Ionicons
                    name="mail-outline"
                    size={17}
                    color={colors.textMuted}
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="seu@email.com"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Senha</Text>
                <View style={styles.inputBox}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color={colors.textMuted}
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Mínimo de 6 caracteres"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showPassword}
                    onSubmitEditing={handleSubmit}
                    style={styles.input}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityLabel={
                      showPassword ? 'Ocultar senha' : 'Mostrar senha'
                    }
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>
              </View>

              {error && (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={15}
                    color={colors.red}
                  />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={submitting}
                style={(s: InteractiveState) => [
                  styles.submitBtn,
                  s.hovered && styles.submitBtnHover,
                  s.pressed && styles.submitBtnPressed,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.submitText}>
                    {mode === 'login' ? 'Entrar na RendUP' : 'Criar Conta Grátis'}
                  </Text>
                )}
              </Pressable>
            </View>

            <Pressable onPress={onContinueAsGuest} style={styles.guestBtn}>
              <Text style={styles.guestText}>
                Explorar sem conta (modo visitante)
              </Text>
              <Ionicons
                name="arrow-forward"
                size={15}
                color={colors.royalBright}
              />
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bgBase,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 18,
      paddingVertical: 20,
    },
    container: {
      width: '100%',
      maxWidth: 440,
      alignSelf: 'center',
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 18,
    },
    pillBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.emeraldSoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(34, 197, 94, 0.3)',
    },
    pillBadgeText: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: colors.textPrimary,
    },
    themeBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandBlock: {
      alignItems: 'center',
      marginBottom: 22,
    },
    logoWrap: {
      width: 82,
      height: 82,
      borderRadius: 22,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    brandName: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 28,
      color: colors.textPrimary,
      letterSpacing: -0.6,
      lineHeight: 32,
    },
    brandUp: {
      color: colors.royalBright,
    },
    brandSub: {
      fontFamily: fonts.bold,
      fontSize: 10,
      letterSpacing: 3,
      color: colors.textSecondary,
      marginTop: 2,
    },
    welcomeSub: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
      marginTop: 10,
      maxWidth: 340,
    },
    card: {
      ...glassCardStyle(isDark),
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
    },
    segment: {
      flexDirection: 'row',
      backgroundColor: colors.bgBase,
      borderRadius: 12,
      padding: 4,
      gap: 4,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      marginBottom: 16,
    },
    segBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 9,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    segBtnActive: {
      backgroundColor: colors.royal,
    },
    menuHover: glassMenuHoverStyle(isDark),
    segText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.textSecondary,
    },
    segTextActive: {
      color: colors.white,
    },
    field: {
      marginBottom: 12,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginVertical: 14,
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
    label: {
      fontFamily: fonts.semiBold,
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 6,
    },
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.bgBase,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      height: 46,
    },
    input: {
      flex: 1,
      color: colors.textPrimary,
      fontFamily: fonts.semiBold,
      fontSize: 14,
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      backgroundColor: colors.redSoft,
      borderRadius: 10,
      paddingHorizontal: 11,
      paddingVertical: 8,
      marginBottom: 10,
    },
    errorText: {
      flex: 1,
      fontFamily: fonts.semiBold,
      fontSize: 12,
      color: colors.red,
    },
    submitBtn: {
      marginTop: 8,
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.34)'
        : 'rgba(37, 99, 235, 0.84)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.42)'
        : 'rgba(191, 219, 254, 0.65)',
      borderRadius: 12,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.28 : 0.22,
      shadowRadius: 16,
      elevation: 4,
      ...(Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(18px) saturate(160%)',
            WebkitBackdropFilter: 'blur(18px) saturate(160%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 8px 24px rgba(37,99,235,0.24)'
              : 'inset 0 1px 0 rgba(255,255,255,0.28), 0 8px 20px rgba(37,99,235,0.22)',
            transition: 'all 0.18s ease',
          } as object)
        : {}),
    },
    submitBtnHover: glassBlueBtnHoverStyle(isDark),
    submitBtnPressed: {
      ...glassBlueBtnHoverStyle(isDark),
      transform: [{ scale: 0.99 }],
    },
    submitText: {
      fontFamily: fonts.extraBold,
      fontSize: 15,
      color: colors.white,
      letterSpacing: 0.2,
    },
    guestBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
    },
    guestText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.royalBright,
    },
  });
