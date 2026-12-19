import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/typography';
import { createGoal } from '../services/rendupApi';

interface AddGoalModalProps {
  visible: boolean;
  portfolioId: number;
  onClose: () => void;
  onSaved: () => void;
}

export function AddGoalModal({
  visible,
  portfolioId,
  onClose,
  onSaved,
}: AddGoalModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [goalType, setGoalType] = useState<'patrimonio' | 'proventos'>('patrimonio');
  const [title, setTitle] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    const cleanTitle =
      title.trim() ||
      (goalType === 'patrimonio' ? 'Meta de Patrimônio' : 'Meta de Proventos Mensais');
    const target = parseFloat(targetValue.replace(',', '.')) || 0;
    const monthly = parseFloat(monthlyContribution.replace(',', '.')) || 0;

    if (target <= 0) {
      setError('Informe um valor objetivo maior que zero.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await createGoal({
        portfolio_id: portfolioId,
        goal_type: goalType,
        title: cleanTitle,
        target_value: target,
        monthly_contribution: monthly,
      });
      setTitle('');
      setTargetValue('');
      setMonthlyContribution('');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar meta.');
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
            <Text style={styles.title}>Nova Meta Financeira</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.label}>Tipo de meta</Text>
          <View style={styles.row}>
            <Pressable
              onPress={() => setGoalType('patrimonio')}
              style={[styles.segBtn, goalType === 'patrimonio' && styles.segBtnActive]}
            >
              <Text
                style={[
                  styles.segText,
                  goalType === 'patrimonio' && styles.segTextActive,
                ]}
              >
                Patrimônio
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setGoalType('proventos')}
              style={[styles.segBtn, goalType === 'proventos' && styles.segBtnActive]}
            >
              <Text
                style={[
                  styles.segText,
                  goalType === 'proventos' && styles.segTextActive,
                ]}
              >
                Proventos Mensais
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Título da meta</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={
              goalType === 'patrimonio'
                ? 'Ex: Primeiro R$ 100.000'
                : 'Ex: R$ 1.000/mês em dividendos'
            }
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Valor objetivo (R$)</Text>
              <TextInput
                value={targetValue}
                onChangeText={setTargetValue}
                keyboardType="numeric"
                placeholder="10000"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Aporte mensal (R$)</Text>
              <TextInput
                value={monthlyContribution}
                onChangeText={setMonthlyContribution}
                keyboardType="numeric"
                placeholder="500"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable onPress={handleSave} disabled={saving} style={styles.submitBtn}>
            {saving ? (
              <ActivityIndicator size="small" color={colors.emeraldOnSolid} />
            ) : (
              <Text style={styles.submitText}>Salvar Meta</Text>
            )}
          </Pressable>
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
      backgroundColor: colors.bgSurface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderTopWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 26,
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
      alignItems: 'center',
      marginBottom: 12,
    },
    title: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 19,
      color: colors.textPrimary,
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
