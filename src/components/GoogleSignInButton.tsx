import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { glassMenuHoverStyle, InteractiveState } from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import {
  DEFAULT_GOOGLE_CLIENT_ID,
  loginWithGoogleCredential,
} from '../services/rendupApi';

interface GoogleSignInButtonProps {
  onSuccess: () => void;
  onError?: (msg: string) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, unknown>
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({
  onSuccess,
  onError,
}: GoogleSignInButtonProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const reactId = useId();
  const mountId = `rendup-gsi-${reactId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [gsiReady, setGsiReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let cancelled = false;

    const initAndRender = () => {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      const host = document.getElementById(mountId);
      if (!gsi || !host) return;
      try {
        gsi.initialize({
          client_id: DEFAULT_GOOGLE_CLIENT_ID,
          callback: async (resp) => {
            if (!resp?.credential) return;
            setBusy(true);
            try {
              await loginWithGoogleCredential(resp.credential);
              onSuccessRef.current();
            } catch (err) {
              onErrorRef.current?.(
                err instanceof Error
                  ? err.message
                  : 'Erro ao autenticar com Google.'
              );
            } finally {
              setBusy(false);
            }
          },
        });
        host.innerHTML = '';
        const w = Math.min(360, Math.max(240, host.clientWidth || 320));
        gsi.renderButton(host, {
          theme: isDark ? 'filled_black' : 'outline',
          size: 'large',
          width: w,
          text: 'continue_with',
          locale: 'pt-BR',
          shape: 'rectangular',
        });
        setGsiReady(true);
      } catch {
        setGsiReady(false);
      }
    };

    if (window.google?.accounts?.id) {
      initAndRender();
      return () => {
        cancelled = true;
      };
    }

    const existing = document.getElementById(
      'rendup-gsi-script'
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', initAndRender);
      return () => {
        cancelled = true;
        existing.removeEventListener('load', initAndRender);
      };
    }

    const script = document.createElement('script');
    script.id = 'rendup-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initAndRender;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [isDark, mountId]);

  const handleFallbackPress = () => {
    if (Platform.OS === 'web' && window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
      return;
    }
    onError?.(
      'No celular, o login Google oficial requer build nativa ou acesso pela versão Web.'
    );
  };

  return (
    <View style={styles.wrap}>
      {Platform.OS === 'web' && (
        <View
          nativeID={mountId}
          style={[styles.gsiMount, !gsiReady && styles.hidden]}
        />
      )}
      {!gsiReady && (
        <Pressable
          onPress={handleFallbackPress}
          disabled={busy}
          style={(s: InteractiveState) => [
            styles.fallbackBtn,
            (s.hovered || s.pressed) && styles.fallbackBtnHover,
          ]}
        >
          <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
          <Text style={styles.fallbackText}>
            {busy ? 'Conectando com Google...' : 'Continuar com Google'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    wrap: {
      width: '100%',
      alignItems: 'center',
    },
    gsiMount: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 44,
    },
    hidden: {
      height: 0,
      minHeight: 0,
      overflow: 'hidden',
    },
    fallbackBtn: {
      width: '100%',
      height: 44,
      borderRadius: 11,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: colors.bgBase,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    fallbackBtnHover: glassMenuHoverStyle(isDark),
    fallbackText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.textPrimary,
    },
  });
