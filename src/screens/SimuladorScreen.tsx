import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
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
  glassBlueBtnHoverStyle,
  glassCardStyle,
  glassMenuHoverStyle,
  InteractiveState,
} from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../theme/responsive';
import { FiiQuote } from '../types/fii';
import {
  FEATURED_TICKERS,
  fetchFiiQuote,
  formatBRL,
  formatDividend,
  formatPct,
} from '../services/rendupApi';

export function SimuladorScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, contentMaxWidth, horizontalPadding } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [tickerInput, setTickerInput] = useState('MXRF11');
  const [fii, setFii] = useState<FiiQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [initialAmount, setInitialAmount] = useState('5000');
  const [monthlyContribution, setMonthlyContribution] = useState('500');
  const [months, setMonths] = useState('36');
  const [reinvest, setReinvest] = useState(true);

  const loadTicker = async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const q = await fetchFiiQuote(code, false);
      setFii(q);
      setTickerInput(q.ticker);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao consultar FII.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicker('MXRF11');
  }, []);

  const result = useMemo(() => {
    if (!fii || fii.price <= 0) {
      return {
        quotas: 0,
        totalInvested: 0,
        finalEquity: 0,
        monthlyIncome: 0,
        totalDividends: 0,
        magicNumber: 0,
      };
    }

    const initVal = Math.max(0, parseFloat(initialAmount.replace(',', '.')) || 0);
    const monthlyVal = Math.max(0, parseFloat(monthlyContribution.replace(',', '.')) || 0);
    const totalMonths = Math.min(360, Math.max(1, parseInt(months, 10) || 12));
    const divPerQuota = fii.lastDividend || 0;

    let cash = initVal;
    let quotas = Math.floor(cash / fii.price);
    cash -= quotas * fii.price;
    let totalInvested = initVal;
    let totalDividends = 0;

    for (let m = 1; m <= totalMonths; m++) {
      const monthDiv = quotas * divPerQuota;
      totalDividends += monthDiv;
      cash += monthlyVal + (reinvest ? monthDiv : 0);
      totalInvested += monthlyVal;

      const bought = Math.floor(cash / fii.price);
      if (bought > 0) {
        quotas += bought;
        cash -= bought * fii.price;
      }
    }

    const finalEquity = quotas * fii.price + cash;
    const monthlyIncome = quotas * divPerQuota;
    const magicNumber = divPerQuota > 0 ? Math.ceil(fii.price / divPerQuota) : 0;

    return {
      quotas,
      totalInvested,
      finalEquity,
      monthlyIncome,
      totalDividends,
      magicNumber,
    };
  }, [fii, initialAmount, monthlyContribution, months, reinvest]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={[styles.fixedHeader, { paddingHorizontal: horizontalPadding }]}>
        <View style={[styles.fixedHeaderInner, { maxWidth: contentMaxWidth }]}>
          <Text style={styles.pageTitle}>Simulador Bola de Neve</Text>
          <Text style={styles.pageSub}>
            Simule cotas inteiras, reinvestimento de dividendos e Número Mágico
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

          <View style={styles.card}>
            <Text style={styles.label}>Ativo (FII da B3)</Text>
            <View style={styles.tickerRow}>
              <TextInput
                value={tickerInput}
                onChangeText={(t) => setTickerInput(t.toUpperCase())}
                onSubmitEditing={() => loadTicker(tickerInput)}
                autoCapitalize="characters"
                placeholder="MXRF11"
                placeholderTextColor={colors.textMuted}
                style={styles.tickerInput}
              />
              <Pressable
                onPress={() => loadTicker(tickerInput)}
                style={(s: InteractiveState) => [
                  styles.loadBtn,
                  s.hovered && styles.loadBtnHover,
                  s.pressed && styles.loadBtnPressed,
                ]}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.loadBtnText}>Carregar</Text>
                )}
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {FEATURED_TICKERS.slice(0, 6).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => loadTicker(t)}
                  style={(s: InteractiveState) => [
                    styles.chip,
                    fii?.ticker === t && styles.chipActive,
                    fii?.ticker !== t && (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      fii?.ticker === t && styles.chipTextActive,
                    ]}
                  >
                    {t}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {error && <Text style={styles.errorText}>{error}</Text>}

            {fii && (
              <View style={styles.fiiSummary}>
                <View>
                  <Text style={styles.fiiTicker}>{fii.ticker}</Text>
                  <Text style={styles.fiiName}>{fii.shortName}</Text>
                </View>
                <View style={styles.fiiMetrics}>
                  <Text style={styles.fiiPrice}>{formatBRL(fii.price)}</Text>
                  <Text style={styles.fiiDiv}>
                    Div: {formatDividend(fii.lastDividend)} ({formatPct(fii.dyMonthly)}/mês)
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.inputsGrid}>
              <View style={styles.inputCol}>
                <Text style={styles.label}>Aporte inicial (R$)</Text>
                <TextInput
                  value={initialAmount}
                  onChangeText={setInitialAmount}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
              <View style={styles.inputCol}>
                <Text style={styles.label}>Aporte mensal (R$)</Text>
                <TextInput
                  value={monthlyContribution}
                  onChangeText={setMonthlyContribution}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.inputsGrid}>
              <View style={styles.inputCol}>
                <Text style={styles.label}>Prazo (meses)</Text>
                <TextInput
                  value={months}
                  onChangeText={setMonths}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
              <View style={[styles.inputCol, styles.switchCol]}>
                <Text style={styles.label}>Reinvestir dividendos</Text>
                <View style={styles.switchRow}>
                  <Switch
                    value={reinvest}
                    onValueChange={setReinvest}
                    trackColor={{ false: colors.bgElevated, true: colors.emerald }}
                    thumbColor={colors.white}
                  />
                  <Text style={styles.switchLabel}>
                    {reinvest ? 'Ativado' : 'Desativado'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          </View>

          <View style={isDesktop ? styles.desktopCol : undefined}>
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Ionicons name="sparkles-outline" size={18} color={colors.emerald} />
              <Text style={styles.resultTitle}>Projeção ao final de {months || 0} meses</Text>
            </View>

            <View style={styles.resultGrid}>
              <View style={styles.resBox}>
                <Text style={styles.resLabel}>Renda mensal estimada</Text>
                <Text style={[styles.resBig, { color: colors.emerald }]}>
                  {formatBRL(result.monthlyIncome)}
                </Text>
              </View>
              <View style={styles.resBox}>
                <Text style={styles.resLabel}>Patrimônio projetado</Text>
                <Text style={styles.resBig}>{formatBRL(result.finalEquity)}</Text>
              </View>
              <View style={styles.resBox}>
                <Text style={styles.resLabel}>Cotas acumuladas</Text>
                <Text style={styles.resVal}>{result.quotas} cotas</Text>
              </View>
              <View style={styles.resBox}>
                <Text style={styles.resLabel}>Dividendos recebidos</Text>
                <Text style={[styles.resVal, { color: colors.gold }]}>
                  {formatBRL(result.totalDividends)}
                </Text>
              </View>
            </View>

            {result.magicNumber > 0 && (
              <View style={styles.magicBox}>
                <Ionicons name="infinite-outline" size={18} color={colors.royalBright} />
                <Text style={styles.magicText}>
                  Número Mágico de <Text style={styles.bold}>{fii?.ticker}</Text>:{' '}
                  <Text style={styles.bold}>{result.magicNumber} cotas</Text> para
                  comprar 1 nova cota por mês só com dividendos.
                </Text>
              </View>
            )}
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
    pageSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    card: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      padding: 14,
      marginBottom: 14,
    },
    label: { fontSize: 12, fontFamily: fonts.semiBold, color: colors.textSecondary, marginBottom: 6 },
    tickerRow: { flexDirection: 'row', gap: 8 },
    tickerInput: {
      flex: 1,
      backgroundColor: colors.bgBase,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      height: 42,
      color: colors.textPrimary,
      fontFamily: fonts.bold,
    },
    loadBtn: {
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.34)'
        : 'rgba(37, 99, 235, 0.84)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.42)'
        : 'rgba(191, 219, 254, 0.65)',
      borderRadius: 10,
      paddingHorizontal: 16,
      height: 42,
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 92,
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.28 : 0.2,
      shadowRadius: 12,
      elevation: 3,
      ...(Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(18px) saturate(160%)',
            WebkitBackdropFilter: 'blur(18px) saturate(160%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 6px 18px rgba(37,99,235,0.22)'
              : 'inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 16px rgba(37,99,235,0.2)',
            transition: 'all 0.18s ease',
          } as object)
        : {}),
    },
    loadBtnHover: glassBlueBtnHoverStyle(isDark),
    loadBtnPressed: {
      ...glassBlueBtnHoverStyle(isDark),
      transform: [{ scale: 0.98 }],
    },
    loadBtnText: { color: colors.white, fontFamily: fonts.bold, fontSize: 13 },
    chipsRow: { gap: 8, paddingTop: 10 },
    chip: {
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    chipActive: { backgroundColor: colors.royalSoft, borderColor: colors.royal },
    menuHover: glassMenuHoverStyle(isDark),
    chipText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    chipTextActive: { color: colors.royalBright },
    errorText: { color: colors.red, fontFamily: fonts.regular, fontSize: 12, marginTop: 8 },
    fiiSummary: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    fiiTicker: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.textPrimary },
    fiiName: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
    fiiMetrics: { alignItems: 'flex-end' },
    fiiPrice: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.textPrimary },
    fiiDiv: { fontSize: 12, fontFamily: fonts.bold, color: colors.emerald },
    inputsGrid: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    inputCol: { flex: 1 },
    input: {
      backgroundColor: colors.bgBase,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      height: 42,
      color: colors.textPrimary,
      fontFamily: fonts.bold,
    },
    switchCol: { justifyContent: 'center' },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42 },
    switchLabel: { fontSize: 13, fontFamily: fonts.semiBold, color: colors.textPrimary },
    resultCard: {
      ...glassCardStyle(isDark),
      borderRadius: 16,
      padding: 16,
    },
    resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    resultTitle: { fontSize: 14, fontFamily: fonts.titleBold, color: colors.textPrimary },
    resultGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    resBox: {
      width: '48%',
      flexGrow: 1,
      backgroundColor: colors.bgElevated,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    resLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary, marginBottom: 4 },
    resBig: { fontSize: 18, fontFamily: fonts.extraBold, color: colors.textPrimary },
    resVal: { fontSize: 15, fontFamily: fonts.extraBold, color: colors.textPrimary },
    magicBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 12,
      padding: 12,
      borderRadius: 12,
      backgroundColor: colors.royalSoft,
      borderWidth: 1,
      borderColor: 'rgba(65, 105, 225, 0.35)',
    },
    magicText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.textPrimary, lineHeight: 17 },
    bold: { fontFamily: fonts.extraBold },
    desktopTwoCol: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
    desktopCol: { flex: 1, minWidth: 0 },
  });
