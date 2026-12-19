import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/typography';
import { createLancamento } from '../services/rendupApi';

interface AddLancamentoModalProps {
  visible: boolean;
  portfolioId: number;
  portfolioName: string;
  onClose: () => void;
  onSaved: () => void;
}

const ASSET_CLASSES = ['FIIs', 'Ações', 'Renda Fixa', 'ETFs', 'Tesouro Direto'];
const OP_TYPES: { key: 'compra' | 'venda' | 'provento'; label: string }[] = [
  { key: 'compra', label: 'Compra' },
  { key: 'venda', label: 'Venda' },
  { key: 'provento', label: 'Provento' },
];

export function AddLancamentoModal({
  visible,
  portfolioId,
  portfolioName,
  onClose,
  onSaved,
}: AddLancamentoModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [opType, setOpType] = useState<'compra' | 'venda' | 'provento'>('compra');
  const [assetClass, setAssetClass] = useState('FIIs');
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [opDate, setOpDate] = useState(todayIso);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const cleanTicker = ticker.trim().toUpperCase();
    const qty = parseFloat(quantity.replace(',', '.')) || 0;
    const price = parseFloat(unitPrice.replace(',', '.')) || 0;

    if (!cleanTicker) {
      setError('Informe o ticker ou nome do ativo (ex: MXRF11).');
      return;
    }
    if (qty <= 0 || price < 0) {
      setError('Informe quantidade maior que zero e preço válido.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await createLancamento({
        portfolio_id: portfolioId,
        asset_class: assetClass,
        ticker: cleanTicker,
        op_type: opType,
        op_date: opDate.trim() || todayIso,
        quantity: qty,
        unit_price: price,
        fees: 0,
      });
      setTicker('');
      setUnitPrice('');
      setQuantity('1');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar lançamento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Novo Lançamento</Text>
              <Text style={styles.sub}>
                Sincronizado com {portfolioName} (Web e App)
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Tipo de operação</Text>
            <View style={styles.row}>
              {OP_TYPES.map((op) => {
                const active = opType === op.key;
                return (
                  <Pressable
                    key={op.key}
                    onPress={() => setOpType(op.key)}
                    style={[styles.segBtn, active && styles.segBtnActive]}
                  >
                    <Text style={[styles.segText, active && styles.segTextActive]}>
                      {op.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Classe de ativo</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {ASSET_CLASSES.map((cls) => {
                const active = assetClass === cls;
                return (
                  <Pressable
                    key={cls}
                    onPress={() => setAssetClass(cls)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cls}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Ticker / Ativo</Text>
            <TextInput
              value={ticker}
              onChangeText={(t) => setTicker(t.toUpperCase())}
              placeholder="Ex: MXRF11, HGLG11, PETR4"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              style={styles.input}
            />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Quantidade</Text>
                <TextInput
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="numeric"
                  placeholder="10"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>
                  {opType === 'provento' ? 'Valor por cota (R$)' : 'Preço unit. (R$)'}
                </Text>
                <TextInput
                  value={unitPrice}
                  onChangeText={setUnitPrice}
                  keyboardType="numeric"
                  placeholder="9.75"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.label}>Data (AAAA-MM-DD)</Text>
            <TextInput
              value={opDate}
              onChangeText={setOpDate}
              placeholder={todayIso}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              style={styles.submitBtn}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.emeraldOnSolid} />
              ) : (
                <Text style={styles.submitText}>Salvar e Sincronizar</Text>
              )}
            </Pressable>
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
      maxHeight: '86%',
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
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 14,
    },
    title: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 19,
      color: colors.textPrimary,
    },
    sub: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.bgElevated,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    label: {
      fontFamily: fonts.semiBold,
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 6,
      marginTop: 8,
    },
    row: { flexDirection: 'row', gap: 8 },
    segBtn: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor: colors.bgBase,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: 'center',
    },
    segBtnActive: { backgroundColor: colors.royal, borderColor: colors.royal },
    segText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textSecondary },
    segTextActive: { color: colors.white },
    chipsRow: { gap: 8, paddingBottom: 4 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: colors.bgBase,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    chipActive: { backgroundColor: colors.royalSoft, borderColor: colors.royal },
    chipText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textSecondary },
    chipTextActive: { color: colors.royalBright },
    input: {
      backgroundColor: colors.bgBase,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      height: 42,
      color: colors.textPrimary,
      fontFamily: fonts.bold,
      fontSize: 14,
    },
    error: {
      fontFamily: fonts.semiBold,
      fontSize: 12,
      color: colors.red,
      marginTop: 10,
    },
    submitBtn: {
      marginTop: 16,
      backgroundColor: colors.emerald,
      borderRadius: 12,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitText: {
      fontFamily: fonts.extraBold,
      fontSize: 14,
      color: colors.emeraldOnSolid,
    },
  });
