import { Platform, ViewStyle } from 'react-native';

export type InteractiveState = { pressed: boolean; hovered?: boolean };

export function glassCardStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark
      ? 'rgba(30, 58, 138, 0.22)'
      : 'rgba(219, 234, 254, 0.62)',
    borderWidth: 1,
    borderColor: isDark
      ? 'rgba(147, 197, 253, 0.22)'
      : 'rgba(59, 130, 246, 0.26)',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.18 : 0.08,
    shadowRadius: 16,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(18px) saturate(150%)',
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.10), 0 8px 24px rgba(15,23,42,0.35)'
            : 'inset 0 1px 0 rgba(255,255,255,0.75), 0 6px 20px rgba(37,99,235,0.09)',
          transition:
            'background-color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, transform 0.15s ease',
        } as object)
      : {}),
  };
}

export function glassCardHoverStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark
      ? 'rgba(37, 99, 235, 0.34)'
      : 'rgba(191, 219, 254, 0.80)',
    borderColor: isDark
      ? 'rgba(147, 197, 253, 0.55)'
      : 'rgba(37, 99, 235, 0.52)',
    shadowOpacity: isDark ? 0.34 : 0.16,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(18px) saturate(165%)',
          WebkitBackdropFilter: 'blur(18px) saturate(165%)',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 8px 24px rgba(37,99,235,0.28)'
            : 'inset 0 1px 0 rgba(255,255,255,0.85), 0 8px 20px rgba(37,99,235,0.16)',
          cursor: 'pointer',
        } as object)
      : {}),
  };
}

export function glassCardPressedStyle(isDark: boolean): ViewStyle {
  return {
    ...glassCardHoverStyle(isDark),
    backgroundColor: isDark
      ? 'rgba(59, 130, 246, 0.44)'
      : 'rgba(147, 197, 253, 0.88)',
    borderColor: isDark
      ? 'rgba(191, 219, 254, 0.78)'
      : 'rgba(29, 78, 216, 0.68)',
    transform: [{ scale: 0.99 }],
  };
}

export function glassRowHoverStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark
      ? 'rgba(37, 99, 235, 0.24)'
      : 'rgba(191, 219, 254, 0.65)',
    borderRadius: 10,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
          boxShadow: isDark
            ? 'inset 0 0 0 1px rgba(147,197,253,0.36)'
            : 'inset 0 0 0 1px rgba(37,99,235,0.32)',
          transition: 'all 0.16s ease',
          cursor: 'pointer',
        } as object)
      : {}),
  };
}

export function glassBlueBtnHoverStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark
      ? 'rgba(59, 130, 246, 0.48)'
      : 'rgba(29, 78, 216, 0.92)',
    borderColor: 'rgba(191, 219, 254, 0.78)',
    shadowOpacity: 0.44,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.26), 0 8px 26px rgba(59,130,246,0.38)',
          cursor: 'pointer',
        } as object)
      : {}),
  };
}

export function glassGreenBtnHoverStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark
      ? 'rgba(34, 197, 94, 0.48)'
      : 'rgba(21, 128, 61, 0.92)',
    borderColor: 'rgba(187, 247, 208, 0.82)',
    shadowOpacity: 0.44,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.26), 0 8px 26px rgba(34,197,94,0.34)',
          cursor: 'pointer',
        } as object)
      : {}),
  };
}

export function glassMenuHoverStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark
      ? 'rgba(37, 99, 235, 0.30)'
      : 'rgba(191, 219, 254, 0.78)',
    borderColor: isDark
      ? 'rgba(147, 197, 253, 0.52)'
      : 'rgba(37, 99, 235, 0.48)',
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(16px) saturate(160%)',
          WebkitBackdropFilter: 'blur(16px) saturate(160%)',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 16px rgba(37,99,235,0.26)'
            : 'inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 14px rgba(37,99,235,0.16)',
          transition: 'all 0.16s ease',
          cursor: 'pointer',
        } as object)
      : {}),
  };
}
