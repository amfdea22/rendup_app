import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Platform } from 'react-native';

interface PrivacyContextValue {
  hideValues: boolean;
  togglePrivacy: () => void;
  setHideValues: (next: boolean) => void;
  maskValue: (formatted: string) => string;
}

const STORAGE_KEY = 'rendup_app_hide_values';

function readInitialPrivacy(): boolean {
  if (Platform.OS === 'web') {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }
  return false;
}

const PrivacyContext = createContext<PrivacyContextValue>({
  hideValues: false,
  togglePrivacy: () => {},
  setHideValues: () => {},
  maskValue: (v) => v,
});

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [hideValues, setHideValuesState] = useState<boolean>(readInitialPrivacy);

  const persist = useCallback((next: boolean) => {
    setHideValuesState(next);
    if (Platform.OS === 'web') {
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const togglePrivacy = useCallback(() => {
    persist(!hideValues);
  }, [hideValues, persist]);

  const maskValue = useCallback(
    (formatted: string) => (hideValues ? 'R$ •••••' : formatted),
    [hideValues]
  );

  const value = useMemo<PrivacyContextValue>(
    () => ({
      hideValues,
      togglePrivacy,
      setHideValues: persist,
      maskValue,
    }),
    [hideValues, togglePrivacy, persist, maskValue]
  );

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy(): PrivacyContextValue {
  return useContext(PrivacyContext);
}
