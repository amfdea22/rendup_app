import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { FiiQuote, PriceTargetItem } from '../types/fii';
import {
  addFavorite,
  deletePriceTarget,
  fetchFavorites,
  fetchPriceTargets,
  formatBRL,
  formatDividend,
  formatPct,
  removeFavorite,
  savePriceTarget,
} from '../services/rendupApi';

interface FiiDetailModalProps {
  fii: FiiQuote | null;
  onClose: () => void;
  onChanged?: () => void;
}

const PRESET_INVESTMENTS = [1000, 5000, 10000, 50000];

export function FiiDetailModal({ fii, onClose, onChanged }: FiiDetailModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [investInput, setInvestInput] = useState('10000');

  const [isFavorite, setIsFavorite] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  const [targetObj, setTargetObj] = useState<PriceTargetItem | null>(null);
  const [targetInput, setTargetInput] = useState('');
  const [targetMsg, setTargetMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!fii) return;
    let alive = true;
    setTargetMsg(null);
    Promise.all([fetchFavorites(), fetchPriceTargets()]).then(([favs, targets]) => {
      if (!alive) return;
      setIsFavorite(favs.some((f) => f.ticker === fii.ticker));
      const found = targets.find((t) => t.ticker === fii.ticker) || null;
      setTargetObj(found);
      setTargetInput(found ? String(found.target_price) : '');
    });
    return () => {
      alive = false;
    };
  }, [fii]);

  const simulation = useMemo(() => {
    if (!fii || fii.price <= 0) {
      return { quotas: 0, invested: 0, monthlyIncome: 0, annualIncome: 0 };
    }
    const clean = investInput.replace(/[^\d.,]/g, '').replace(',', '.');
    const amount = Math.max(0, parseFloat(clean) || 0);
    const quotas = Math.floor(amount / fii.price);
    const invested = quotas * fii.price;
    const monthlyIncome = quotas * (fii.lastDividend || 0);
    const annualIncome = monthlyIncome * 12;
    return { quotas, invested, monthlyIncome, annualIncome };
  }, [fii, investInput]);

  if (!fii) return null;

  const isPositive = fii.changePct >= 0;
  const belowTarget =
    targetObj !== null && fii.price > 0 && fii.price <= targetObj.target_price;

  const handleToggleFav = async () => {
    if (favBusy) return;
    setFavBusy(true);
    try {
      if (isFavorite) {
        await removeFavorite(fii.ticker);
        setIsFavorite(false);
      } else {
        await addFavorite(fii.ticker, 'FIIs');
        setIsFavorite(true);
      }
      onChanged?.();
    } catch {
      // ignore offline error
    } finally {
      setFavBusy(false);
    }
  };

  const handleSaveTarget = async () => {
    const val = parseFloat(targetInput.replace(',', '.')) || 0;
    if (val <= 0) {
      setTargetMsg('Informe um preço-alvo válido.');
      return;
    }
    try {
      await savePriceTarget(fii.ticker, val);
      const list = await fetchPriceTargets();
      const found = list.find((t) => t.ticker === fii.ticker) || null;
      setTargetObj(found);
      setTargetMsg('Preço-alvo salvo e sincronizado!');
      onChanged?.();
    } catch (err) {
      setTargetMsg(err instanceof Error ? err.message : 'Erro ao salvar preço-alvo.');
    }
  };

  const handleRemoveTarget = async () => {
    if (!targetObj) return;
    try {
      await deletePriceTarget(targetObj.id);
      setTargetObj(null);
      setTargetInput('');
      setTargetMsg('Preço-alvo removido.');
      onChanged?.();
    } catch {
      // ignore
    }
  };

  return (
    <Modal
      visible={Boolean(fii)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <View style={styles.tickerRow}>
                <Text style={styles.ticker}>{fii.ticker}</Text>
                <View
                  style={[
                    styles.changeBadge,
                    { backgroundColor: isPositive ? colors.emeraldSoft : colors.redSoft },
                  ]}
                >
                  <Ionicons
                    name={isPositive ? 'trending-up' : 'trending-down'}
                    size={13}
                    color={isPositive ? colors.emerald : colors.red}
                  />
                  <Text
                    style={[
                      styles.changeText,
                      { color: isPositive ? colors.emerald : colors.red },
                    ]}
                  >
                    {formatPct(fii.changePct, true)}
                  </Text>
                </View>
                {belowTarget && (
                  <View style={styles.targetHitBadge}>
                    <Text style={styles.targetHitText}>Abaixo do Alvo</Text>
                  </View>
                )}
              </View>
              <Text style={styles.shortName} numberOfLines={1}>
                {fii.shortName}
              </Text>
            </View>

            <View style={styles.headerBtns}>
              <Pressable
                onPress={handleToggleFav}
                style={[styles.iconBtn, isFavorite && styles.favBtnActive]}
                accessibilityLabel={
                  isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'
                }
              >
                <Ionicons
                  name={isFavorite ? 'star' : 'star-outline'}
                  size={19}
                  color={isFavorite ? colors.gold : colors.textSecondary}
                />
              </Pressable>
              <Pressable
                onPress={onClose}
                style={styles.iconBtn}
                accessibilityLabel="Fechar detalhes"
              >
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Cotação Atual</Text>
                <Text style={styles.metricValue}>{formatBRL(fii.price)}</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Último Dividendo</Text>
                <Text style={[styles.metricValue, { color: colors.emerald }]}>
                  {formatDividend(fii.lastDividend)}
                </Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>DY Mensal</Text>
                <Text style={styles.metricValue}>
                  {fii.dyMonthly ? formatPct(fii.dyMonthly) : '--'}
                </Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>DY 12 Meses</Text>
                <Text style={[styles.metricValue, { color: colors.emerald }]}>
                  {fii.dy12m ? `${formatPct(fii.dy12m)} a.a.` : '--'}
                </Text>
              </View>
            </View>

            {/* Preço-Alvo */}
            <View style={styles.targetBox}>
              <View style={styles.simHeader}>
                <Ionicons name="disc-outline" size={16} color={colors.gold} />
                <Text style={styles.simTitle}>Meu Preço-Alvo (Teto)</Text>
              </View>
              <View style={styles.targetRow}>
                <TextInput
                  value={targetInput}
                  onChangeText={setTargetInput}
                  keyboardType="numeric"
                  placeholder={`Ex: ${(fii.price * 0.95).toFixed(2)}`}
                  placeholderTextColor={colors.textMuted}
                  style={styles.targetInput}
                />
                <Pressable onPress={handleSaveTarget} style={styles.targetSaveBtn}>
                  <Text style={styles.targetSaveText}>Salvar</Text>
                </Pressable>
                {targetObj && (
                  <Pressable
                    onPress={handleRemoveTarget}
                    style={styles.iconBtn}
                    accessibilityLabel="Remover preço-alvo"
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.red} />
                  </Pressable>
                )}
              </View>
              {targetMsg && <Text style={styles.targetMsg}>{targetMsg}</Text>}
            </View>

            {/* Simulação rápida */}
            <View style={styles.simBox}>
              <View style={styles.simHeader}>
                <Ionicons name="calculator-outline" size={16} color={colors.royalBright} />
                <Text style={styles.simTitle}>Simulação rápida de renda passiva</Text>
              </View>

              <Text style={styles.inputLabel}>Valor a investir (R$)</Text>
              <TextInput
                value={investInput}
                onChangeText={setInvestInput}
                keyboardType="numeric"
                placeholder="10000"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <View style={styles.presetRow}>
                {PRESET_INVESTMENTS.map((val) => {
                  const active = Number(investInput) === val;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => setInvestInput(String(val))}
                      style={[styles.presetChip, active && styles.presetChipActive]}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          active && styles.presetChipTextActive,
                        ]}
                      >
                        R$ {(val / 1000).toLocaleString('pt-BR')}k
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.simResults}>
                <View style={styles.simResultCol}>
                  <Text style={styles.simResultLabel}>Cotas inteiras</Text>
                  <Text style={styles.simResultValue}>{simulation.quotas}</Text>
                </View>
                <View style={styles.simResultCol}>
                  <Text style={styles.simResultLabel}>Renda mensal est.</Text>
                  <Text style={[styles.simResultValue, { color: colors.emerald }]}>
                    {formatBRL(simulation.monthlyIncome)}
                  </Text>
                </View>
                <View style={styles.simResultCol}>
                  <Text style={styles.simResultLabel}>Proventos/ano</Text>
                  <Text style={[styles.simResultValue, { color: colors.gold }]}>
                    {formatBRL(simulation.annualIncome)}
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.backdrop,
      justifyContent: 'flex-end',
      alignItems: 'center',
    },
    sheet: {
      width: '100%',
      maxWidth: 520,
      maxHeight: '88%',
      backgroundColor: colors.bgSurface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderTopWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 24,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginBottom: 14,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 14,
    },
    titleBlock: { flex: 1 },
    tickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    ticker: {
      fontSize: 22,
      fontFamily: fonts.titleExtraBold,
      color: colors.textPrimary,
      letterSpacing: -0.3,
    },
    changeBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    changeText: { fontSize: 12, fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
    targetHitBadge: {
      backgroundColor: colors.emeraldSoft,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    targetHitText: { fontSize: 10, fontFamily: fonts.extraBold, color: colors.emerald },
    shortName: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 3,
    },
    headerBtns: { flexDirection: 'row', gap: 8 },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.bgElevated,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    favBtnActive: {
      backgroundColor: colors.goldSoft,
      borderColor: 'rgba(250, 204, 21, 0.4)',
    },
    metricsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 12,
    },
    metricCard: {
      width: '48%',
      flexGrow: 1,
      backgroundColor: colors.bgElevated,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    metricLabel: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.textSecondary,
      marginBottom: 4,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    metricValue: {
      fontSize: 17,
      fontFamily: fonts.bold,
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    targetBox: {
      backgroundColor: colors.bgBase,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      marginBottom: 12,
    },
    targetRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    targetInput: {
      flex: 1,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 38,
      color: colors.textPrimary,
      fontSize: 14,
      fontFamily: fonts.bold,
      fontVariant: ['tabular-nums'],
    },
    targetSaveBtn: {
      backgroundColor: colors.royal,
      borderRadius: 10,
      paddingHorizontal: 14,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    targetSaveText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
    targetMsg: {
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.emerald,
      marginTop: 6,
    },
    simBox: {
      backgroundColor: colors.bgBase,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    simHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
    simTitle: { fontSize: 13, fontFamily: fonts.titleBold, color: colors.textPrimary },
    inputLabel: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.textPrimary,
      fontSize: 15,
      fontFamily: fonts.bold,
      fontVariant: ['tabular-nums'],
      marginBottom: 10,
    },
    presetRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    presetChip: {
      flex: 1,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: 'center',
    },
    presetChipActive: { backgroundColor: colors.royalSoft, borderColor: colors.royal },
    presetChipText: {
      fontSize: 12,
      fontFamily: fonts.semiBold,
      color: colors.textSecondary,
    },
    presetChipTextActive: { color: colors.royalBright },
    simResults: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 8,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    simResultCol: { flex: 1 },
    simResultLabel: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.textMuted,
      marginBottom: 2,
    },
    simResultValue: {
      fontSize: 14,
      fontFamily: fonts.extraBold,
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
  });
