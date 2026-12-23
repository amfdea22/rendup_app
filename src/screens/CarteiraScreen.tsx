import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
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
  glassGreenBtnHoverStyle,
  glassMenuHoverStyle,
  InteractiveState,
} from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { usePrivacy } from '../theme/PrivacyContext';
import { useResponsive } from '../theme/responsive';
import {
  CarteiraSubTab,
  PortfolioData,
  PortfolioListItem,
  PortfolioPosition,
} from '../types/fii';
import {
  createPortfolio,
  deleteGoal,
  deleteLancamento,
  deletePortfolio,
  fetchPortfolio,
  fetchPortfoliosList,
  formatBRL,
  formatDividend,
  formatPct,
  syncPortfolioQuotes,
} from '../services/rendupApi';
import {
  AllocationDonutChart,
  DualAreaLineChart,
  ScoreGaugeChart,
  VerticalBarChart,
} from '../components/PortfolioCharts';
import { AddLancamentoModal } from '../components/AddLancamentoModal';
import { AddGoalModal } from '../components/AddGoalModal';
import { SkeletonBox } from '../components/Skeleton';

const SUB_TABS: { key: CarteiraSubTab; label: string }[] = [
  { key: 'resumo', label: 'Resumo' },
  { key: 'posicoes', label: 'Posições' },
  { key: 'proventos', label: 'Proventos' },
  { key: 'patrimonio', label: 'Patrimônio' },
  { key: 'rentabilidade', label: 'Rentabilidade' },
  { key: 'analise', label: 'Análise' },
  { key: 'lancamentos', label: 'Lançamentos' },
  { key: 'metas', label: 'Metas' },
];

const ALLOC_PALETTE = ['#4169e1', '#22c55e', '#facc15', '#a855f7', '#06b6d4'];

function formatDateBr(iso: string): string {
  if (!iso || iso.length < 10) return iso || '--';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function CarteiraScreen() {
  const { colors, isDark } = useTheme();
  const { hideValues, togglePrivacy, maskValue } = usePrivacy();
  const { isDesktop, isTablet, contentMaxWidth, horizontalPadding } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const kpiWidthPct = isDesktop || isTablet ? '23.5%' : '48%';
  const money = useCallback((v: number) => maskValue(formatBRL(v)), [maskValue]);

  const [portfolios, setPortfolios] = useState<PortfolioListItem[]>([]);
  const [activePortfolioId, setActivePortfolioId] = useState<number>(1);
  const [activeSubTab, setActiveSubTab] = useState<CarteiraSubTab>('resumo');
  const [data, setData] = useState<PortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingB3, setSyncingB3] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showNewPortModal, setShowNewPortModal] = useState(false);
  const [showDeletePortModal, setShowDeletePortModal] = useState(false);
  const [deletingPort, setDeletingPort] = useState(false);
  const [newPortName, setNewPortName] = useState('');

  const loadAll = useCallback(async (pid: number) => {
    try {
      const [list, detail] = await Promise.all([
        fetchPortfoliosList(),
        fetchPortfolio(pid),
      ]);
      setPortfolios(list);
      setData(detail);
      if (detail.isLive) {
        const now = new Date();
        setLastSyncedAt(
          now.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(activePortfolioId);
  }, [activePortfolioId, loadAll]);

  // Auto-sync com o RendUP Web (ao voltar ao foco e a cada 15s)
  useEffect(() => {
    const interval = setInterval(() => {
      loadAll(activePortfolioId);
    }, 15000);

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        loadAll(activePortfolioId);
      }
    });

    const onWebFocus = () => loadAll(activePortfolioId);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('focus', onWebFocus);
    }

    return () => {
      clearInterval(interval);
      appSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('focus', onWebFocus);
      }
    };
  }, [activePortfolioId, loadAll]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadAll(activePortfolioId);
  }, [activePortfolioId, loadAll]);

  const handleSyncB3 = useCallback(async () => {
    setSyncingB3(true);
    setSyncMsg(null);
    try {
      const res = await syncPortfolioQuotes(activePortfolioId);
      await loadAll(activePortfolioId);
      setSyncMsg(
        `Sincronizado com a B3 (${res.source}) às ${res.synced_at || lastSyncedAt}: ${res.updated} ativo(s) atualizado(s).`
      );
    } catch (err) {
      setSyncMsg(
        err instanceof Error ? err.message : 'Erro ao sincronizar com a B3.'
      );
    } finally {
      setSyncingB3(false);
    }
  }, [activePortfolioId, lastSyncedAt, loadAll]);

  const handleDeleteTx = useCallback(
    async (txId: number) => {
      try {
        await deleteLancamento(txId);
        await loadAll(activePortfolioId);
        setSyncMsg('Lançamento removido e sincronizado com o RendUP Web.');
      } catch (err) {
        setSyncMsg(
          err instanceof Error ? err.message : 'Erro ao excluir lançamento.'
        );
      }
    },
    [activePortfolioId, loadAll]
  );

  const handleDeleteGoal = useCallback(
    async (goalId: number) => {
      try {
        await deleteGoal(goalId);
        await loadAll(activePortfolioId);
        setSyncMsg('Meta removida e sincronizada.');
      } catch (err) {
        setSyncMsg(err instanceof Error ? err.message : 'Erro ao excluir meta.');
      }
    },
    [activePortfolioId, loadAll]
  );

  const handleCreatePortfolio = useCallback(async () => {
    const clean = newPortName.trim();
    if (!clean) return;
    try {
      const created = await createPortfolio(clean);
      setNewPortName('');
      setShowNewPortModal(false);
      setActivePortfolioId(created.id);
      setSyncMsg(`Carteira "${created.name}" criada e sincronizada!`);
      await loadAll(created.id);
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Erro ao criar carteira.');
    }
  }, [loadAll, newPortName]);

  const handleDeletePortfolio = useCallback(async () => {
    if (portfolios.length <= 1) {
      setShowDeletePortModal(false);
      setSyncMsg('Você precisa manter pelo menos uma carteira.');
      return;
    }
    setDeletingPort(true);
    try {
      const currentName = data?.portfolio.name || 'Carteira';
      await deletePortfolio(activePortfolioId);
      const nextPort = portfolios.find((p) => p.id !== activePortfolioId);
      const nextId = nextPort ? nextPort.id : 1;
      setShowDeletePortModal(false);
      setActivePortfolioId(nextId);
      setSyncMsg(`Carteira "${currentName}" excluída com sucesso.`);
      await loadAll(nextId);
    } catch (err) {
      setShowDeletePortModal(false);
      setSyncMsg(err instanceof Error ? err.message : 'Erro ao excluir carteira.');
    } finally {
      setDeletingPort(false);
    }
  }, [activePortfolioId, data?.portfolio.name, loadAll, portfolios]);

  const s = data?.summary;

  const renderPositionRow = (pos: PortfolioPosition, showBorder: boolean) => {
    const isProfit = pos.profitability_pct >= 0;
    const isVarPos = pos.variation_pct >= 0;
    return (
      <View
        key={`${pos.asset_class}-${pos.ticker}`}
        style={[styles.posRow, showBorder && styles.rowBorder]}
      >
        <View style={styles.posMain}>
          <View style={styles.posTopLine}>
            <View style={styles.posTickerWrap}>
              <Text style={styles.posTicker}>{pos.ticker}</Text>
              <Text style={styles.posShare}>{formatPct(pos.portfolio_pct)}</Text>
              {pos.should_buy && (
                <View style={styles.buyBadge}>
                  <Text style={styles.buyBadgeText}>Comprar</Text>
                </View>
              )}
            </View>
            <Text style={styles.posVal}>{formatBRL(pos.total_value)}</Text>
          </View>

          <View style={styles.posMidLine}>
            <Text style={styles.posSub}>
              {pos.quantity} un. • PM {formatBRL(pos.avg_price)} • Atual{' '}
              {formatBRL(pos.current_price)}
            </Text>
            <Text
              style={[
                styles.posProfit,
                { color: isProfit ? colors.emerald : colors.red },
              ]}
            >
              {formatPct(pos.profitability_pct, true)}
            </Text>
          </View>

          <View style={styles.posBottomLine}>
            <Text style={styles.posMini}>
              Investido: {formatBRL(pos.invested)}
            </Text>
            <Text style={styles.posMini}>
              Var:{' '}
              <Text
                style={{ color: isVarPos ? colors.emerald : colors.red, fontFamily: fonts.bold }}
              >
                {formatPct(pos.variation_pct, true)}
              </Text>
            </Text>
            <Text style={styles.posMini}>
              Prov:{' '}
              <Text style={{ color: colors.gold, fontFamily: fonts.bold }}>
                {formatBRL(pos.proventos)}
              </Text>
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderResumo = () => {
    if (!data || !s) return null;
    return (
      <>
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Patrimônio Total</Text>
          <Text style={styles.heroValue}>{money(s.patrimonio_total)}</Text>
          <View style={styles.heroSubRow}>
            <Text style={styles.heroSubText}>
              Valor investido: {money(s.valor_investido)}
            </Text>
            <Text
              style={[
                styles.heroReturn,
                { color: s.rentabilidade_total_pct >= 0 ? colors.emerald : colors.red },
              ]}
            >
              {formatPct(s.rentabilidade_total_pct, true)}
            </Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, { width: kpiWidthPct }]}>
            <Text style={styles.kpiLabel}>Lucro Total</Text>
            <Text
              style={[
                styles.kpiValue,
                { color: s.lucro_total >= 0 ? colors.emerald : colors.red },
              ]}
            >
              {money(s.lucro_total)}
            </Text>
            <Text style={styles.kpiHint}>
              Capital: {money(s.ganho_capital)}
            </Text>
          </View>
          <View style={[styles.kpiCard, { width: kpiWidthPct }]}>
            <Text style={styles.kpiLabel}>Proventos 12M</Text>
            <Text style={[styles.kpiValue, { color: colors.gold }]}>
              {money(s.proventos_12m)}
            </Text>
            <Text style={styles.kpiHint}>
              Média: {money(s.avg_proventos_12m)}/mês
            </Text>
          </View>
          <View style={[styles.kpiCard, { width: kpiWidthPct }]}>
            <Text style={styles.kpiLabel}>Variação</Text>
            <Text
              style={[
                styles.kpiValue,
                { color: s.variacao_pct >= 0 ? colors.emerald : colors.red },
              ]}
            >
              {formatPct(s.variacao_pct, true)}
            </Text>
            <Text style={styles.kpiHint}>
              {data.positions_meta.in_profit}/{data.positions_meta.total} em lucro
            </Text>
          </View>
          <View style={[styles.kpiCard, { width: kpiWidthPct }]}>
            <Text style={styles.kpiLabel}>Dividendos Acum.</Text>
            <Text style={[styles.kpiValue, { color: colors.emerald }]}>
              {money(s.dividendos_recebidos)}
            </Text>
            <Text style={styles.kpiHint}>
              Score: {data.analise.overall}/100
            </Text>
          </View>
        </View>

        <View style={isDesktop ? styles.desktopTwoCol : undefined}>
          <View style={isDesktop ? styles.desktopCol : undefined}>
            {/* Alocação por Classe (Donut SVG) */}
            <Text style={styles.sectionTitle}>Alocação por Classe</Text>
            <View style={styles.card}>
              {data.allocation.length === 0 ? (
                <Text style={styles.emptyText}>Sem alocação registrada.</Text>
              ) : (
                <AllocationDonutChart
                  slices={data.allocation.map((al) => ({
                    label: al.asset_class,
                    value: al.value,
                    pct: al.pct,
                    formattedValue: money(al.value),
                  }))}
                  centerTitle={money(s.patrimonio_total)}
                  centerSubtitle="Patrimônio"
                />
              )}
            </View>
          </View>

          <View style={isDesktop ? styles.desktopCol : undefined}>
            {/* Evolução recente (Área + Linha SVG) */}
            {data.evolution.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Evolução do Patrimônio</Text>
                <View style={styles.card}>
                  <DualAreaLineChart
                    points={data.evolution.map((pt) => ({
                      label: pt.label,
                      primary: pt.total,
                      secondary: pt.applied,
                    }))}
                    primaryLabel="Patrimônio"
                    secondaryLabel="Aplicado"
                    primaryColor={colors.royal}
                    secondaryColor={colors.textMuted}
                    formatValue={formatBRL}
                    gradientId="evoGradResumo"
                  />
                </View>
              </>
            )}
          </View>
        </View>

        {/* Destaques */}
        {(data.positions_meta.best || data.positions_meta.worst) && (
          <>
            <Text style={styles.sectionTitle}>Destaques da Carteira</Text>
            <View style={styles.kpiGrid}>
              {data.positions_meta.best && (
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Melhor Desempenho</Text>
                  <Text style={styles.kpiValue}>{data.positions_meta.best.ticker}</Text>
                  <Text style={[styles.kpiHint, { color: colors.emerald }]}>
                    {formatPct(data.positions_meta.best.profitability_pct, true)}
                  </Text>
                </View>
              )}
              {data.positions_meta.worst && (
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Menor Desempenho</Text>
                  <Text style={styles.kpiValue}>{data.positions_meta.worst.ticker}</Text>
                  <Text style={styles.kpiHint}>
                    {formatPct(data.positions_meta.worst.profitability_pct, true)}
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
      </>
    );
  };

  const renderPosicoes = () => {
    if (!data) return null;
    const populated = data.classes.filter((c) => c.items.length > 0);
    return (
      <>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Total de Ativos</Text>
            <Text style={styles.kpiValue}>{data.positions_meta.total}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Em Lucro</Text>
            <Text style={[styles.kpiValue, { color: colors.emerald }]}>
              {data.positions_meta.in_profit}
            </Text>
          </View>
        </View>

        {populated.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Nenhuma posição cadastrada.</Text>
          </View>
        ) : (
          populated.map((cls) => (
            <View key={cls.asset_class} style={styles.groupWrap}>
              <View style={styles.groupHeader}>
                <View>
                  <Text style={styles.groupTitle}>
                    {cls.asset_class} ({cls.count})
                  </Text>
                  <Text style={styles.groupSub}>
                    Atual: {formatPct(cls.portfolio_pct)} • Meta: {formatPct(cls.target_pct)}
                  </Text>
                </View>
                <View style={styles.alignEnd}>
                  <Text style={styles.groupVal}>{formatBRL(cls.total_value)}</Text>
                  <Text style={styles.groupProv}>
                    Prov: {formatBRL(cls.proventos)}
                  </Text>
                </View>
              </View>
              <View style={styles.cardList}>
                {cls.items.map((it, idx) =>
                  renderPositionRow(it, idx < cls.items.length - 1)
                )}
              </View>
            </View>
          ))
        )}
      </>
    );
  };

  const renderProventos = () => {
    if (!data || !s) return null;
    const { monthly_bars, distribution, list } = data.proventos_analytics;
    return (
      <>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Proventos 12M</Text>
            <Text style={[styles.kpiValue, { color: colors.gold }]}>
              {formatBRL(s.proventos_12m)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Média Mensal</Text>
            <Text style={[styles.kpiValue, { color: colors.emerald }]}>
              {formatBRL(s.avg_proventos_12m)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recebimentos Mensais</Text>
        <View style={styles.card}>
          {monthly_bars.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum provento registrado.</Text>
          ) : (
            <VerticalBarChart
              bars={monthly_bars.map((b) => ({
                label: b.label,
                value: b.amount,
                formattedValue: formatBRL(b.amount),
              }))}
              barColor={colors.emerald}
            />
          )}
        </View>

        {distribution.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Distribuição por Ativo</Text>
            <View style={styles.card}>
              <AllocationDonutChart
                slices={distribution.map((d) => ({
                  label: d.ticker,
                  value: d.amount,
                  pct: d.pct,
                  formattedValue: formatBRL(d.amount),
                }))}
                centerTitle={formatBRL(s.proventos_12m)}
                centerSubtitle="Proventos"
              />
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>
          Histórico de Pagamentos ({list.length})
        </Text>
        <View style={styles.cardList}>
          {list.length === 0 ? (
            <Text style={styles.emptyText}>Sem pagamentos registrados.</Text>
          ) : (
            list.map((p, idx) => (
              <View
                key={`prov-${p.id}`}
                style={[styles.listRow, idx < list.length - 1 && styles.rowBorder]}
              >
                <View>
                  <Text style={styles.posTicker}>{p.ticker}</Text>
                  <Text style={styles.posSub}>
                    {formatDateBr(p.op_date)} • {p.quantity} un. ×{' '}
                    {formatDividend(p.unit_price)}
                  </Text>
                </View>
                <View style={styles.alignEnd}>
                  <Text style={[styles.posVal, { color: colors.emerald }]}>
                    {formatBRL(p.total)}
                  </Text>
                  <Text style={styles.statusTag}>{p.status}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </>
    );
  };

  const renderPatrimonio = () => {
    if (!data || !s) return null;
    return (
      <>
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Saldo Atual vs Aplicado</Text>
          <Text style={styles.heroValue}>{formatBRL(s.patrimonio_total)}</Text>
          <Text style={styles.heroSubText}>
            Aplicado: {formatBRL(s.valor_investido)} • Ganho de capital:{' '}
            {formatBRL(s.ganho_capital)}
          </Text>
        </View>

        {data.evolution.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Curva de Evolução Patrimonial</Text>
            <View style={styles.card}>
              <DualAreaLineChart
                points={data.evolution.map((pt) => ({
                  label: pt.label,
                  primary: pt.total,
                  secondary: pt.applied,
                }))}
                primaryLabel="Total"
                secondaryLabel="Aplicado"
                primaryColor={colors.royal}
                secondaryColor={colors.gold}
                formatValue={formatBRL}
                gradientId="evoGradPatrimonio"
              />
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>Metas de Alocação por Classe</Text>
        <View style={styles.cardList}>
          {data.classes.map((cls, idx) => (
            <View
              key={`pat-${cls.asset_class}`}
              style={[
                styles.listRow,
                idx < data.classes.length - 1 && styles.rowBorder,
              ]}
            >
              <View>
                <Text style={styles.posTicker}>{cls.asset_class}</Text>
                <Text style={styles.posSub}>
                  {cls.count} ativo(s) • Alvo: {formatPct(cls.target_pct)}
                </Text>
              </View>
              <View style={styles.alignEnd}>
                <Text style={styles.posVal}>{formatBRL(cls.total_value)}</Text>
                <Text style={styles.posSub}>Atual: {formatPct(cls.portfolio_pct)}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Histórico Mensal</Text>
        <View style={styles.cardList}>
          {data.evolution.map((e, idx) => (
            <View
              key={`evo-${e.ym}`}
              style={[
                styles.listRow,
                idx < data.evolution.length - 1 && styles.rowBorder,
              ]}
            >
              <Text style={styles.posTicker}>{e.label}</Text>
              <View style={styles.alignEnd}>
                <Text style={styles.posVal}>{formatBRL(e.total)}</Text>
                <Text style={styles.posSub}>
                  Aplicado: {formatBRL(e.applied)} • Ganho: {formatBRL(e.gain)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </>
    );
  };

  const renderRentabilidade = () => {
    if (!data || !s) return null;
    const { curve, cdi_total_pct, matrix } = data.rentabilidade_analytics;

    return (
      <>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Rentab. Carteira</Text>
            <Text
              style={[
                styles.kpiValue,
                { color: s.rentabilidade_total_pct >= 0 ? colors.emerald : colors.red },
              ]}
            >
              {formatPct(s.rentabilidade_total_pct, true)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>CDI no Período</Text>
            <Text style={[styles.kpiValue, { color: colors.royalBright }]}>
              {formatPct(cdi_total_pct, true)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Carteira vs CDI (Acumulado)</Text>
        <View style={styles.card}>
          {curve.length === 0 ? (
            <Text style={styles.emptyText}>Sem histórico de rentabilidade.</Text>
          ) : (
            <DualAreaLineChart
              points={curve.map((pt) => ({
                label: pt.label,
                primary: pt.portfolio_pct,
                secondary: pt.cdi_pct,
              }))}
              primaryLabel="Carteira"
              secondaryLabel="CDI"
              primaryColor={colors.emerald}
              secondaryColor={colors.royalBright}
              formatValue={(v) => formatPct(v, true)}
              gradientId="rentGradCdi"
            />
          )}
        </View>

        {matrix.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Resumo Anual</Text>
            <View style={styles.cardList}>
              {matrix.map((row, idx) => (
                <View
                  key={row.year}
                  style={[
                    styles.listRow,
                    idx < matrix.length - 1 && styles.rowBorder,
                  ]}
                >
                  <Text style={styles.posTicker}>{row.year}</Text>
                  <View style={styles.alignEnd}>
                    <Text style={[styles.posVal, { color: colors.emerald }]}>
                      Anual: {formatPct(row.annual, true)}
                    </Text>
                    <Text style={styles.posSub}>
                      Acumulado: {formatPct(row.accumulated, true)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </>
    );
  };

  const renderAnalise = () => {
    if (!data) return null;
    const a = data.analise;
    const scores = [
      { label: 'Diversificação', val: a.diversification, color: colors.royal },
      { label: 'Qualidade', val: a.quality, color: colors.emerald },
      { label: 'Dividendos', val: a.dividends, color: colors.gold },
      { label: 'Rentabilidade', val: a.profitability, color: colors.royalBright },
    ];
    return (
      <>
        <View style={[styles.heroCard, styles.scoreHeroRow]}>
          <ScoreGaugeChart score={a.overall} />
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>Score Geral da Carteira</Text>
            <Text style={[styles.sectionTitle, { marginTop: 6, marginBottom: 4 }]}>
              {a.overall >= 75
                ? 'Carteira Saudável'
                : a.overall >= 50
                  ? 'Em Evolução'
                  : 'Requer Atenção'}
            </Text>
            <Text style={styles.heroSubText}>
              Avaliação automática baseada em diversificação, qualidade, dividendos e retorno.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          {scores.map((sc) => (
            <View key={sc.label} style={styles.barBlock}>
              <View style={styles.barHeader}>
                <Text style={styles.barLabel}>{sc.label}</Text>
                <Text style={styles.barVal}>{sc.val}/100</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.min(100, sc.val)}%`, backgroundColor: sc.color },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Maiores Rentabilidades</Text>
        <View style={styles.cardList}>
          {a.top_gainers.map((g, idx) => (
            <View
              key={`gain-${g.ticker}`}
              style={[
                styles.listRow,
                idx < a.top_gainers.length - 1 && styles.rowBorder,
              ]}
            >
              <View>
                <Text style={styles.posTicker}>{g.ticker}</Text>
                <Text style={styles.posSub}>{g.asset_class}</Text>
              </View>
              <Text style={[styles.posVal, { color: colors.emerald }]}>
                {formatPct(g.profitability_pct, true)}
              </Text>
            </View>
          ))}
        </View>
      </>
    );
  };

  const renderLancamentos = () => {
    if (!data) return null;
    return (
      <>
        <Text style={styles.sectionTitle}>
          Todos os Lançamentos ({data.lancamentos.length})
        </Text>
        <View style={styles.cardList}>
          {data.lancamentos.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum lançamento registrado.</Text>
          ) : (
            data.lancamentos.map((tx, idx) => {
              const op = tx.op_type.toLowerCase();
              const badgeColor =
                op === 'compra'
                  ? colors.royal
                  : op === 'provento'
                    ? colors.emerald
                    : colors.red;
              const badgeBg =
                op === 'compra'
                  ? colors.royalSoft
                  : op === 'provento'
                    ? colors.emeraldSoft
                    : colors.redSoft;
              const total = tx.quantity * tx.unit_price + (tx.fees || 0);
              return (
                <View
                  key={`tx-${tx.id}`}
                  style={[
                    styles.listRow,
                    idx < data.lancamentos.length - 1 && styles.rowBorder,
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.posTickerWrap}>
                      <Text style={styles.posTicker}>{tx.ticker}</Text>
                      <View style={[styles.opBadge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.opBadgeText, { color: badgeColor }]}>
                          {tx.op_type.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.posSub}>
                      {formatDateBr(tx.op_date)} • {tx.asset_class} • {tx.quantity} ×{' '}
                      {formatBRL(tx.unit_price)}
                    </Text>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={styles.posVal}>{formatBRL(total)}</Text>
                    <Pressable
                      onPress={() => handleDeleteTx(tx.id)}
                      style={styles.delBtn}
                      accessibilityLabel={`Excluir lançamento ${tx.ticker}`}
                    >
                      <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </>
    );
  };

  const renderMetas = () => {
    if (!data) return null;
    return (
      <>
        <View style={styles.metasTopRow}>
          <Text style={styles.sectionTitle}>
            Metas Financeiras ({data.metas.length})
          </Text>
          <Pressable
            onPress={() => setShowGoalModal(true)}
            style={styles.smallAddBtn}
          >
            <Ionicons name="add" size={14} color={colors.white} />
            <Text style={styles.smallAddText}>Nova Meta</Text>
          </Pressable>
        </View>
        {data.metas.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Nenhuma meta cadastrada ainda.</Text>
          </View>
        ) : (
          data.metas.map((meta) => (
            <View key={`meta-${meta.id}`} style={styles.card}>
              <View style={styles.metaHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.posTicker}>{meta.title}</Text>
                  <Text style={styles.posSub}>
                    Tipo: {meta.goal_type === 'patrimonio' ? 'Patrimônio' : 'Proventos Mensais'}
                  </Text>
                </View>
                <View style={styles.txRight}>
                  <Text
                    style={[
                      styles.metaPct,
                      { color: meta.concluida ? colors.emerald : colors.royalBright },
                    ]}
                  >
                    {formatPct(meta.pct)}
                  </Text>
                  <Pressable
                    onPress={() => handleDeleteGoal(meta.id)}
                    style={styles.delBtn}
                    accessibilityLabel={`Excluir meta ${meta.title}`}
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>

              <View style={[styles.barTrack, { marginVertical: 10 }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.min(100, Math.max(2, meta.pct))}%`,
                      backgroundColor: meta.concluida ? colors.emerald : colors.royal,
                    },
                  ]}
                />
              </View>

              <View style={styles.metaGrid}>
                <View>
                  <Text style={styles.posMini}>Atual</Text>
                  <Text style={styles.posVal}>{money(meta.atual)}</Text>
                </View>
                <View style={styles.alignEnd}>
                  <Text style={styles.posMini}>Objetivo</Text>
                  <Text style={styles.posVal}>{money(meta.target_value)}</Text>
                </View>
              </View>

              <View style={[styles.metaGrid, { marginTop: 8 }]}>
                <Text style={styles.posSub}>Faltam: {money(meta.faltam)}</Text>
                <Text style={styles.posSub}>
                  Previsão: {meta.conclusao_estimada}
                </Text>
              </View>
            </View>
          ))
        )}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Cabeçalho Fixo / Estático */}
      <View style={[styles.fixedHeader, { paddingHorizontal: horizontalPadding }]}>
        <View style={[styles.fixedHeaderInner, { maxWidth: contentMaxWidth }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Minha Carteira</Text>
            <Text style={styles.pageSub}>
              {data
                ? `Carteira ${data.portfolio.name}${lastSyncedAt ? ` • Sync ${lastSyncedAt}` : ''}`
                : 'Sincronizando carteira...'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              onPress={togglePrivacy}
              style={styles.iconBtn}
              accessibilityLabel={
                hideValues ? 'Mostrar valores' : 'Ocultar valores'
              }
            >
              <Ionicons
                name={hideValues ? 'eye-off-outline' : 'eye-outline'}
                size={17}
                color={colors.textPrimary}
              />
            </Pressable>
            <Pressable
              onPress={handleRefresh}
              style={styles.iconBtn}
              accessibilityLabel="Atualizar carteira"
            >
              <Ionicons
                name="refresh-outline"
                size={17}
                color={colors.textPrimary}
              />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.emerald}
            colors={[colors.emerald]}
          />
        }
      >
        <View style={[styles.container, { maxWidth: contentMaxWidth }]}>

          {/* Barra de Ações: Sincronizar B3 + Novo Lançamento */}
          <View style={styles.actionsBar}>
            <Pressable
              onPress={handleSyncB3}
              disabled={syncingB3}
              style={(s: InteractiveState) => [
                styles.syncBtn,
                s.hovered && styles.syncBtnHover,
                s.pressed && styles.syncBtnPressed,
              ]}
            >
              {syncingB3 ? (
                <ActivityIndicator size="small" color={colors.royalBright} />
              ) : (
                <Ionicons name="cloud-download-outline" size={16} color={colors.royalBright} />
              )}
              <Text style={styles.syncBtnText}>
                {syncingB3 ? 'Sincronizando...' : 'Sincronizar B3'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShowAddModal(true)}
              style={(s: InteractiveState) => [
                styles.addBtn,
                s.hovered && styles.addBtnHover,
                s.pressed && styles.addBtnPressed,
              ]}
            >
              <Ionicons name="add" size={17} color={colors.white} />
              <Text style={styles.addBtnText}>Lançamento</Text>
            </Pressable>
          </View>

          {syncMsg && (
            <View style={styles.syncBanner}>
              <Ionicons name="checkmark-circle-outline" size={15} color={colors.emerald} />
              <Text style={styles.syncBannerText}>{syncMsg}</Text>
            </View>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.portfolioChips}
          >
            {portfolios.map((p) => {
              const active = p.id === activePortfolioId;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    setLoading(true);
                    setActivePortfolioId(p.id);
                  }}
                  style={(s: InteractiveState) => [
                    styles.portChip,
                    active && styles.portChipActive,
                    !active && (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  <Text
                    style={[
                      styles.portChipText,
                      active && styles.portChipTextActive,
                    ]}
                  >
                    {p.name}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setShowNewPortModal(true)}
              style={styles.portChipNew}
            >
              <Ionicons name="add" size={14} color={colors.royalBright} />
              <Text style={styles.portChipNewText}>Nova carteira</Text>
            </Pressable>
            {portfolios.length > 1 && (
              <Pressable
                onPress={() => setShowDeletePortModal(true)}
                style={styles.portChipDel}
                accessibilityLabel="Excluir carteira atual"
              >
                <Ionicons name="trash-outline" size={13} color={colors.red} />
                <Text style={styles.portChipDelText}>Excluir</Text>
              </Pressable>
            )}
          </ScrollView>

          {/* 8 Sub-abas da Carteira */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subTabsRow}
          >
            {SUB_TABS.map((tab) => {
              const active = activeSubTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveSubTab(tab.key)}
                  style={(s: InteractiveState) => [
                    styles.subTabBtn,
                    active && styles.subTabBtnActive,
                    !active && (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  <Text
                    style={[
                      styles.subTabText,
                      active && styles.subTabTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {loading || !data ? (
            <View style={{ gap: 12 }}>
              <SkeletonBox height={116} borderRadius={16} />
              <View style={styles.kpiGrid}>
                <SkeletonBox width="48%" height={84} borderRadius={14} />
                <SkeletonBox width="48%" height={84} borderRadius={14} />
              </View>
              <SkeletonBox height={190} borderRadius={14} />
            </View>
          ) : (
            <>
              {activeSubTab === 'resumo' && renderResumo()}
              {activeSubTab === 'posicoes' && renderPosicoes()}
              {activeSubTab === 'proventos' && renderProventos()}
              {activeSubTab === 'patrimonio' && renderPatrimonio()}
              {activeSubTab === 'rentabilidade' && renderRentabilidade()}
              {activeSubTab === 'analise' && renderAnalise()}
              {activeSubTab === 'lancamentos' && renderLancamentos()}
              {activeSubTab === 'metas' && renderMetas()}
            </>
          )}
        </View>
      </ScrollView>

      <AddLancamentoModal
        visible={showAddModal}
        portfolioId={activePortfolioId}
        portfolioName={data?.portfolio.name || 'Aposentadoria'}
        onClose={() => setShowAddModal(false)}
        onSaved={() => {
          setSyncMsg('Lançamento salvo e sincronizado com o RendUP Web!');
          loadAll(activePortfolioId);
        }}
      />

      <AddGoalModal
        visible={showGoalModal}
        portfolioId={activePortfolioId}
        onClose={() => setShowGoalModal(false)}
        onSaved={() => {
          setSyncMsg('Nova meta salva e sincronizada!');
          loadAll(activePortfolioId);
        }}
      />

      <Modal
        visible={showNewPortModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewPortModal(false)}
      >
        <View style={styles.miniBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowNewPortModal(false)}
          />
          <View style={styles.miniModal}>
            <Text style={styles.miniTitle}>Nova Carteira</Text>
            <TextInput
              value={newPortName}
              onChangeText={setNewPortName}
              onSubmitEditing={handleCreatePortfolio}
              placeholder="Ex: Renda Mensal, Reserva..."
              placeholderTextColor={colors.textMuted}
              style={styles.miniInput}
            />
            <View style={styles.miniRow}>
              <Pressable
                onPress={() => setShowNewPortModal(false)}
                style={styles.miniCancel}
              >
                <Text style={styles.miniCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable onPress={handleCreatePortfolio} style={styles.miniSave}>
                <Text style={styles.miniSaveText}>Criar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showDeletePortModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeletePortModal(false)}
      >
        <View style={styles.miniBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowDeletePortModal(false)}
          />
          <View style={styles.miniModal}>
            <Text style={styles.miniTitle}>Excluir Carteira</Text>
            <Text style={styles.miniDesc}>
              Tem certeza que deseja excluir a carteira{' '}
              <Text style={{ fontFamily: fonts.bold, color: colors.textPrimary }}>
                "{data?.portfolio.name}"
              </Text>
              ? Todos os lançamentos e metas desta carteira serão removidos.
            </Text>
            <View style={styles.miniRow}>
              <Pressable
                onPress={() => setShowDeletePortModal(false)}
                style={styles.miniCancel}
                disabled={deletingPort}
              >
                <Text style={styles.miniCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleDeletePortfolio}
                style={styles.miniDelete}
                disabled={deletingPort}
              >
                {deletingPort ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.miniDeleteText}>Excluir</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bgBase },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32 },
    container: { width: '100%', maxWidth: 520, alignSelf: 'center' },
    fixedHeader: {
      backgroundColor: colors.bgSurface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    fixedHeaderInner: {
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pageTitle: { fontSize: 20, fontFamily: fonts.titleExtraBold, color: colors.textPrimary },
    pageSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.bgSurface,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    badgeText: { fontSize: 11, fontFamily: fonts.bold, color: colors.textPrimary },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    portfolioChips: { gap: 8, paddingBottom: 10 },
    portChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    portChipActive: { backgroundColor: colors.royalSoft, borderColor: colors.royal },
    portChipText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    portChipTextActive: { color: colors.royalBright },
    subTabsRow: { gap: 8, paddingBottom: 14 },
    subTabBtn: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    subTabBtnActive: { backgroundColor: colors.royal, borderColor: colors.royal },
    menuHover: glassMenuHoverStyle(isDark),
    subTabText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    subTabTextActive: { color: colors.white },
    loadingBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: colors.bgSurface,
      borderRadius: 14,
      padding: 24,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    loadingText: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13 },
    heroCard: {
      ...glassCardStyle(isDark),
      borderRadius: 16,
      padding: 18,
      marginBottom: 12,
    },
    heroLabel: {
      fontFamily: fonts.regular, fontSize: 11,
      color: colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    heroValue: {
      fontSize: 28,
      fontFamily: fonts.titleExtraBold,
      color: colors.textPrimary,
      marginTop: 4,
      marginBottom: 8,
    },
    heroSubRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    heroSubText: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
    scoreHeroRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    heroReturn: { fontSize: 14, fontFamily: fonts.extraBold },
    kpiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 16,
    },
    kpiCard: {
      ...glassCardStyle(isDark),
      width: '48%',
      flexGrow: 1,
      borderRadius: 14,
      padding: 13,
    },
    kpiLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary, marginBottom: 4 },
    kpiValue: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.textPrimary },
    kpiHint: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 3 },
    sectionTitle: {
      fontSize: 15,
      fontFamily: fonts.titleExtraBold,
      color: colors.textPrimary,
      marginBottom: 10,
      marginTop: 2,
    },
    card: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      padding: 14,
      marginBottom: 16,
    },
    cardList: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      paddingHorizontal: 14,
      marginBottom: 16,
    },
    barBlock: { marginBottom: 12 },
    barHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 5,
    },
    dotLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    colorDot: { width: 9, height: 9, borderRadius: 5 },
    barLabel: { fontSize: 13, fontFamily: fonts.bold, color: colors.textPrimary },
    barVal: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    barTrack: {
      height: 8,
      borderRadius: 999,
      backgroundColor: colors.bgElevated,
      overflow: 'hidden',
    },
    barFill: { height: '100%', borderRadius: 999 },
    groupWrap: { marginBottom: 14 },
    groupHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
      paddingHorizontal: 2,
    },
    groupTitle: { fontSize: 15, fontFamily: fonts.titleExtraBold, color: colors.textPrimary },
    groupSub: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 1 },
    groupVal: { fontSize: 14, fontFamily: fonts.extraBold, color: colors.textPrimary },
    groupProv: { fontSize: 11, fontFamily: fonts.bold, color: colors.gold },
    alignEnd: { alignItems: 'flex-end' },
    posRow: { paddingVertical: 12 },
    listRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      gap: 10,
    },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
    posMain: { gap: 4 },
    posTopLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    posTickerWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    posTicker: { fontSize: 15, fontFamily: fonts.extraBold, color: colors.textPrimary },
    posShare: {
      fontSize: 11,
      fontFamily: fonts.bold,
      color: colors.royalBright,
      backgroundColor: colors.royalSoft,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    buyBadge: {
      backgroundColor: colors.emeraldSoft,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    buyBadgeText: { fontSize: 10, fontFamily: fonts.extraBold, color: colors.emerald },
    posVal: { fontSize: 14, fontFamily: fonts.extraBold, color: colors.textPrimary },
    posMidLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    posSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
    posProfit: { fontSize: 12, fontFamily: fonts.extraBold },
    posBottomLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 2,
    },
    posMini: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary },
    statusTag: { fontSize: 11, fontFamily: fonts.bold, color: colors.textMuted, marginTop: 2 },
    opBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
    opBadgeText: { fontSize: 10, fontFamily: fonts.extraBold },
    metaHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    metaPct: { fontSize: 16, fontFamily: fonts.extraBold },
    metaGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    emptyText: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, paddingVertical: 14 },
    actionsBar: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    syncBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.royalSoft,
      borderWidth: 1,
      borderColor: 'rgba(65, 105, 225, 0.35)',
    },
    syncBtnHover: glassBlueBtnHoverStyle(isDark),
    syncBtnPressed: {
      ...glassBlueBtnHoverStyle(isDark),
      transform: [{ scale: 0.98 }],
    },
    syncBtnText: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.royalBright,
    },
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 10,
      backgroundColor: isDark
        ? 'rgba(22, 163, 74, 0.34)'
        : 'rgba(22, 163, 74, 0.84)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(134, 239, 172, 0.45)'
        : 'rgba(187, 247, 208, 0.7)',
      shadowColor: '#22c55e',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.28 : 0.2,
      shadowRadius: 12,
      elevation: 3,
      ...(Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(18px) saturate(160%)',
            WebkitBackdropFilter: 'blur(18px) saturate(160%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 6px 18px rgba(34,197,94,0.22)'
              : 'inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 16px rgba(22,163,74,0.2)',
            transition: 'all 0.18s ease',
          } as object)
        : {}),
    },
    addBtnHover: glassGreenBtnHoverStyle(isDark),
    addBtnPressed: {
      ...glassGreenBtnHoverStyle(isDark),
      transform: [{ scale: 0.98 }],
    },
    addBtnText: {
      fontFamily: fonts.extraBold,
      fontSize: 12,
      color: colors.white,
    },
    syncBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.emeraldSoft,
      borderWidth: 1,
      borderColor: 'rgba(34, 197, 94, 0.35)',
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginBottom: 12,
    },
    syncBannerText: {
      flex: 1,
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.textPrimary,
    },
    txRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    delBtn: {
      width: 28,
      height: 28,
      borderRadius: 8,
      backgroundColor: colors.bgElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    portChipNew: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.royal,
      backgroundColor: colors.royalSoft,
    },
    portChipNewText: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.royalBright,
    },
    portChipDel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.45)',
      backgroundColor: colors.redSoft,
    },
    portChipDelText: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.red,
    },
    miniDesc: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textSecondary,
      lineHeight: 19,
      marginBottom: 16,
    },
    miniDelete: {
      flex: 1,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.red,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniDeleteText: {
      fontFamily: fonts.extraBold,
      fontSize: 13,
      color: colors.white,
    },
    metasTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    smallAddBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.royal,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 8,
    },
    smallAddText: { fontFamily: fonts.bold, fontSize: 11, color: colors.white },
    miniBackdrop: {
      flex: 1,
      backgroundColor: colors.backdrop,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    miniModal: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.bgSurface,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    miniTitle: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 17,
      color: colors.textPrimary,
      marginBottom: 12,
    },
    miniInput: {
      backgroundColor: colors.bgBase,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 42,
      color: colors.textPrimary,
      fontFamily: fonts.bold,
      fontSize: 14,
      marginBottom: 14,
    },
    miniRow: { flexDirection: 'row', gap: 10 },
    miniCancel: {
      flex: 1,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.bgElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniCancelText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.textSecondary,
    },
    miniSave: {
      flex: 1,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.emerald,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniSaveText: {
      fontFamily: fonts.extraBold,
      fontSize: 13,
      color: colors.emeraldOnSolid,
    },
    desktopTwoCol: { flexDirection: 'row', gap: 18, alignItems: 'flex-start' },
    desktopCol: { flex: 1, minWidth: 0 },
  });
