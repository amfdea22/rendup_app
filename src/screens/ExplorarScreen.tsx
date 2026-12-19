import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
  glassCardHoverStyle,
  glassCardPressedStyle,
  glassCardStyle,
  glassMenuHoverStyle,
  InteractiveState,
} from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../theme/responsive';
import { FiiQuote, PriceTargetItem } from '../types/fii';
import {
  addFavorite,
  EXPLORE_CATALOG,
  fetchFavorites,
  fetchPriceTargets,
  fetchTickersList,
  formatBRL,
  formatDividend,
  formatPct,
  removeFavorite,
} from '../services/rendupApi';
import { FiiDetailModal } from '../components/FiiDetailModal';
import { SkeletonBox } from '../components/Skeleton';

const SEGMENTS = [
  'Todos',
  'Favoritos',
  'Papel (CRI)',
  'Logística',
  'Shopping',
  'Híbrido',
  'Renda Urbana',
];

export function ExplorarScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet, contentMaxWidth, horizontalPadding } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const cardWidthPct = isDesktop ? '32%' : isTablet ? '48.8%' : '100%';

  const [quotes, setQuotes] = useState<FiiQuote[]>([]);
  const [favoriteSet, setFavoriteSet] = useState<Set<string>>(new Set());
  const [targetMap, setTargetMap] = useState<Record<string, PriceTargetItem>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState('Todos');
  const [filterText, setFilterText] = useState('');
  const [selectedFii, setSelectedFii] = useState<FiiQuote | null>(null);

  const segmentByTicker = useMemo(() => {
    const map: Record<string, string> = {};
    EXPLORE_CATALOG.forEach((item) => {
      map[item.ticker] = item.segment;
    });
    return map;
  }, []);

  const loadMeta = useCallback(async () => {
    const [favs, targets] = await Promise.all([
      fetchFavorites(),
      fetchPriceTargets(),
    ]);
    setFavoriteSet(new Set(favs.map((f) => f.ticker)));
    const tmap: Record<string, PriceTargetItem> = {};
    targets.forEach((t) => {
      tmap[t.ticker] = t;
    });
    setTargetMap(tmap);
  }, []);

  const loadCatalog = useCallback(
    async (force = false) => {
      try {
        const tickers = EXPLORE_CATALOG.map((c) => c.ticker);
        const [res] = await Promise.all([
          fetchTickersList(tickers, force),
          loadMeta(),
        ]);
        setQuotes(res.quotes);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [loadMeta]
  );

  useEffect(() => {
    loadCatalog(false);
  }, [loadCatalog]);

  const handleToggleFavorite = async (ticker: string) => {
    const wasFav = favoriteSet.has(ticker);
    setFavoriteSet((prev) => {
      const next = new Set(prev);
      if (wasFav) next.delete(ticker);
      else next.add(ticker);
      return next;
    });
    try {
      if (wasFav) await removeFavorite(ticker);
      else await addFavorite(ticker, 'FIIs');
    } catch {
      loadMeta();
    }
  };

  const filtered = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    return quotes.filter((q) => {
      const seg = segmentByTicker[q.ticker] || 'Outros';
      const matchesSeg =
        selectedSegment === 'Todos'
          ? true
          : selectedSegment === 'Favoritos'
            ? favoriteSet.has(q.ticker)
            : seg === selectedSegment;
      const matchesQuery =
        !query ||
        q.ticker.toLowerCase().includes(query) ||
        q.shortName.toLowerCase().includes(query) ||
        seg.toLowerCase().includes(query);
      return matchesSeg && matchesQuery;
    });
  }, [quotes, selectedSegment, filterText, segmentByTicker, favoriteSet]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={[styles.fixedHeader, { paddingHorizontal: horizontalPadding }]}>
        <View style={[styles.fixedHeaderInner, { maxWidth: contentMaxWidth }]}>
          <Text style={styles.pageTitle}>Explorar FIIs</Text>
          <Text style={styles.pageSub}>
            Catálogo B3 com Favoritos, Preço-Alvo e Dividend Yield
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadCatalog(true);
            }}
            tintColor={colors.emerald}
            colors={[colors.emerald]}
          />
        }
      >
        <View style={[styles.container, { maxWidth: contentMaxWidth }]}>

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={filterText}
              onChangeText={setFilterText}
              placeholder="Filtrar por ticker, nome ou segmento..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
            {filterText.length > 0 && (
              <Pressable onPress={() => setFilterText('')}>
                <Ionicons name="close-circle" size={17} color={colors.textMuted} />
              </Pressable>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.segmentsRow}
          >
            {SEGMENTS.map((seg) => {
              const active = selectedSegment === seg;
              const isFavChip = seg === 'Favoritos';
              return (
                <Pressable
                  key={seg}
                  onPress={() => setSelectedSegment(seg)}
                  style={(s: InteractiveState) => [
                    styles.segChip,
                    active && styles.segChipActive,
                    !active && (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  {isFavChip && (
                    <Ionicons
                      name="star"
                      size={12}
                      color={active ? colors.white : colors.gold}
                    />
                  )}
                  <Text style={[styles.segText, active && styles.segTextActive]}>
                    {isFavChip ? `Favoritos (${favoriteSet.size})` : seg}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {loading ? (
            <View style={styles.list}>
              <SkeletonBox height={110} borderRadius={14} />
              <SkeletonBox height={110} borderRadius={14} />
              <SkeletonBox height={110} borderRadius={14} />
              <SkeletonBox height={110} borderRadius={14} />
            </View>
          ) : (
            <View style={[styles.list, (isTablet || isDesktop) && styles.listGrid]}>
              {filtered.map((q) => {
                const pos = q.changePct >= 0;
                const seg = segmentByTicker[q.ticker] || 'FII';
                const isFav = favoriteSet.has(q.ticker);
                const target = targetMap[q.ticker];
                const belowTarget =
                  Boolean(target) && q.price > 0 && q.price <= target.target_price;

                return (
                  <Pressable
                    key={q.ticker}
                    onPress={() => setSelectedFii(q)}
                    style={(s: InteractiveState) => [
                      styles.card,
                      { width: cardWidthPct },
                      s.hovered && styles.cardHover,
                      s.pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.tickerRow}>
                          <Text style={styles.ticker}>{q.ticker}</Text>
                          <View style={styles.segBadge}>
                            <Text style={styles.segBadgeText}>{seg}</Text>
                          </View>
                          {belowTarget && (
                            <View style={styles.targetHitBadge}>
                              <Text style={styles.targetHitText}>Abaixo do Alvo</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.name} numberOfLines={1}>
                          {q.shortName}
                        </Text>
                        {target && (
                          <Text style={styles.targetNote}>
                            Alvo: {formatBRL(target.target_price)}
                          </Text>
                        )}
                      </View>
                      <View style={styles.rightCluster}>
                        <View style={styles.priceCol}>
                          <Text style={styles.price}>{formatBRL(q.price)}</Text>
                          <Text
                            style={[
                              styles.chg,
                              { color: pos ? colors.emerald : colors.red },
                            ]}
                          >
                            {formatPct(q.changePct, true)}
                          </Text>
                        </View>
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(q.ticker);
                          }}
                          style={[styles.starBtn, isFav && styles.starBtnActive]}
                          accessibilityLabel={
                            isFav ? `Desfavoritar ${q.ticker}` : `Favoritar ${q.ticker}`
                          }
                        >
                          <Ionicons
                            name={isFav ? 'star' : 'star-outline'}
                            size={16}
                            color={isFav ? colors.gold : colors.textMuted}
                          />
                        </Pressable>
                      </View>
                    </View>

                    <View style={styles.cardFooter}>
                      <View>
                        <Text style={styles.footLabel}>Últ. Div.</Text>
                        <Text style={styles.footValEmerald}>
                          {formatDividend(q.lastDividend)}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.footLabel}>DY Mensal</Text>
                        <Text style={styles.footVal}>
                          {q.dyMonthly ? formatPct(q.dyMonthly) : '--'}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.footLabel}>DY 12M</Text>
                        <Text style={styles.footValEmerald}>
                          {q.dy12m ? `${formatPct(q.dy12m)} a.a.` : '--'}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}

              {filtered.length === 0 && (
                <View style={styles.emptyBox}>
                  <Ionicons
                    name={selectedSegment === 'Favoritos' ? 'star-outline' : 'search-outline'}
                    size={28}
                    color={colors.textMuted}
                  />
                  <Text style={styles.emptyText}>
                    {selectedSegment === 'Favoritos'
                      ? 'Nenhum FII favoritado ainda. Toque na estrela para adicionar.'
                      : 'Nenhum FII encontrado para esse filtro.'}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <FiiDetailModal
        fii={selectedFii}
        onClose={() => setSelectedFii(null)}
        onChanged={loadMeta}
      />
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
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.bgSurface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      height: 44,
      marginBottom: 12,
    },
    searchInput: {
      fontFamily: fonts.regular,
      flex: 1,
      color: colors.textPrimary,
      fontSize: 14,
    },
    segmentsRow: { gap: 8, paddingBottom: 14 },
    segChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    segChipActive: { backgroundColor: colors.royal, borderColor: colors.royal },
    menuHover: glassMenuHoverStyle(isDark),
    segText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    segTextActive: { color: colors.white },
    list: { gap: 10 },
    listGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    card: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      padding: 14,
    },
    cardHover: glassCardHoverStyle(isDark),
    cardPressed: glassCardPressedStyle(isDark),
    cardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 12,
      gap: 10,
    },
    tickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    ticker: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.textPrimary },
    segBadge: {
      backgroundColor: colors.royalSoft,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 6,
    },
    segBadgeText: { fontSize: 10, fontFamily: fonts.bold, color: colors.royalBright },
    targetHitBadge: {
      backgroundColor: colors.emeraldSoft,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    targetHitText: { fontSize: 10, fontFamily: fonts.extraBold, color: colors.emerald },
    name: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    targetNote: {
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.gold,
      marginTop: 3,
      fontVariant: ['tabular-nums'],
    },
    rightCluster: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    priceCol: { alignItems: 'flex-end' },
    price: {
      fontSize: 16,
      fontFamily: fonts.extraBold,
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    chg: {
      fontSize: 12,
      fontFamily: fonts.bold,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    starBtn: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    starBtnActive: {
      backgroundColor: colors.goldSoft,
      borderColor: 'rgba(250, 204, 21, 0.4)',
    },
    cardFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    footLabel: {
      fontFamily: fonts.regular,
      fontSize: 10,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    footVal: {
      fontSize: 13,
      fontFamily: fonts.bold,
      color: colors.textPrimary,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    footValEmerald: {
      fontSize: 13,
      fontFamily: fonts.bold,
      color: colors.emerald,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    emptyBox: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 30,
      backgroundColor: colors.bgSurface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      gap: 8,
    },
    emptyText: {
      fontFamily: fonts.regular,
      color: colors.textSecondary,
      fontSize: 13,
      textAlign: 'center',
    },
  });
