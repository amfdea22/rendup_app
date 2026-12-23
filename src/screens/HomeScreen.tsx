import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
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
  glassCardHoverStyle,
  glassCardPressedStyle,
  glassCardStyle,
  glassMenuHoverStyle,
  glassRowHoverStyle,
  InteractiveState,
} from '../theme/glass';
import { fonts } from '../theme/typography';
import { useTheme } from '../theme/ThemeContext';
import { usePrivacy } from '../theme/PrivacyContext';
import { useResponsive } from '../theme/responsive';
import { AuthMeData, FiiQuote, RankingCategory } from '../types/fii';
import {
  FEATURED_TICKERS,
  fetchFeaturedFiis,
  fetchFiiQuote,
  formatBRL,
  formatDividend,
  formatPct,
} from '../services/rendupApi';
import { FiiDetailModal } from '../components/FiiDetailModal';
import { RendupLogo } from '../components/RendupLogo';
import { SkeletonBox } from '../components/Skeleton';

const RANKING_TABS: { key: RankingCategory; label: string }[] = [
  { key: 'dy12m', label: 'Maiores DYs' },
  { key: 'populares', label: 'Populares' },
  { key: 'dyMonthly', label: 'DY Mensal' },
];

interface HomeScreenProps {
  user?: AuthMeData['user'];
  onOpenConta?: () => void;
}

export function HomeScreen({ user, onOpenConta }: HomeScreenProps = {}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { hideValues, togglePrivacy } = usePrivacy();
  const { isDesktop, isSmallMobile, contentMaxWidth, horizontalPadding } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [quotes, setQuotes] = useState<FiiQuote[]>([]);
  const [isLive, setIsLive] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [rankingTab, setRankingTab] = useState<RankingCategory>('dy12m');
  const [selectedFii, setSelectedFii] = useState<FiiQuote | null>(null);
  const marqueeAnim = useRef(new Animated.Value(0)).current;

  const loadMarket = useCallback(async (force = false) => {
    try {
      const res = await fetchFeaturedFiis(force);
      setQuotes(res.quotes);
      setIsLive(res.isLive);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMarket(false);
  }, [loadMarket]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof document === 'undefined') return;
      const styleId = 'rendup-b3-carousel-style';
      let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = `
        @keyframes rendupB3Marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        #rendup-b3-carousel-wrap {
          overflow: hidden;
          width: 100%;
          -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%);
        }
        #rendup-b3-marquee {
          display: flex;
          flex-direction: row;
          width: max-content;
          animation: rendupB3Marquee 26s linear infinite;
          will-change: transform;
        }
        #rendup-b3-carousel-wrap:hover #rendup-b3-marquee {
          animation-play-state: paused;
        }
      `;
      return;
    }

    if (!quotes.length) return;
    const singleWidth = quotes.length * 124;
    marqueeAnim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(marqueeAnim, {
        toValue: -singleWidth,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [marqueeAnim, quotes.length]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadMarket(true);
  }, [loadMarket]);

  const handleSearch = useCallback(
    async (overrideTicker?: string) => {
      const raw = (overrideTicker ?? searchQuery).trim().toUpperCase();
      if (!raw) {
        setSearchError('Digite um ticker da B3 (ex: MXRF11, HGLG11).');
        return;
      }
      setSearchError(null);
      setSearching(true);
      try {
        const result = await fetchFiiQuote(raw, false);
        setSelectedFii(result);
        setQuotes((prev) => {
          const exists = prev.some((q) => q.ticker === result.ticker);
          return exists
            ? prev.map((q) => (q.ticker === result.ticker ? result : q))
            : [result, ...prev];
        });
      } catch (err) {
        setSearchError(
          err instanceof Error ? err.message : 'Erro ao buscar ativo.'
        );
      } finally {
        setSearching(false);
      }
    },
    [searchQuery]
  );

  const rankedFiis = useMemo(() => {
    if (!quotes.length) return [];
    const copy = [...quotes];
    if (rankingTab === 'dy12m') {
      return copy.sort((a, b) => (b.dy12m || 0) - (a.dy12m || 0)).slice(0, 5);
    }
    if (rankingTab === 'dyMonthly') {
      return copy
        .sort((a, b) => (b.dyMonthly || 0) - (a.dyMonthly || 0))
        .slice(0, 5);
    }
    return copy.slice(0, 5);
  }, [quotes, rankingTab]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Cabeçalho Fixo / Estático */}
      <View style={[styles.fixedHeader, { paddingHorizontal: horizontalPadding }]}>
        <View style={[styles.fixedHeaderInner, { maxWidth: contentMaxWidth }]}>
          {isDesktop ? (
            <View>
              <Text style={styles.desktopHeaderTitle}>Início</Text>
              <Text style={styles.desktopHeaderSub}>
                Cotações ao vivo da B3, rankings e agenda de dividendos
              </Text>
            </View>
          ) : (
            <View style={styles.brandRow}>
              <RendupLogo size={isSmallMobile ? 30 : 36} />
              <View>
                <Text style={styles.brandName}>
                  Rend<Text style={styles.brandUp}>UP</Text>
                </Text>
                <Text style={styles.brandSub}>INVESTIMENTOS</Text>
              </View>
            </View>
          )}

          <View style={styles.topActions}>
            <View
              style={[
                styles.statusPill,
                isLive === false ? styles.statusOffline : styles.statusLive,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      isLive === false ? colors.gold : colors.emerald,
                  },
                ]}
              />
              <Text style={styles.statusText}>
                {isLive === null
                  ? 'Conectando...'
                  : isLive
                    ? 'B3 Ao Vivo'
                    : 'Modo Demo'}
              </Text>
            </View>

            <Pressable
              onPress={togglePrivacy}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={
                hideValues ? 'Mostrar valores' : 'Ocultar valores'
              }
            >
              <Ionicons
                name={hideValues ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={colors.textPrimary}
              />
            </Pressable>

            <Pressable
              onPress={toggleTheme}
              style={styles.iconBtn}
              accessibilityRole="button"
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

            <Pressable
              onPress={handleRefresh}
              style={styles.iconBtn}
              accessibilityLabel="Atualizar cotações"
            >
              <Ionicons
                name="refresh-outline"
                size={18}
                color={colors.textPrimary}
              />
            </Pressable>

            {onOpenConta && (
              <Pressable
                onPress={onOpenConta}
                style={(s: InteractiveState) => [
                  styles.navAvatarBtn,
                  (s.hovered || s.pressed) && styles.menuHover,
                ]}
                accessibilityLabel={
                  user ? `Conta de ${user.name}` : 'Acessar conta'
                }
              >
                {user?.avatar_url ? (
                  <Image
                    source={{ uri: user.avatar_url }}
                    style={styles.navAvatarImg}
                  />
                ) : (
                  <Ionicons
                    name="person-outline"
                    size={16}
                    color={colors.textPrimary}
                  />
                )}
                {isDesktop && (
                  <Text style={styles.navAvatarName} numberOfLines={1}>
                    {user ? user.name.split(' ')[0] : 'Entrar'}
                  </Text>
                )}
              </Pressable>
            )}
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

          {/* Hero & Search Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroBadge}>
              <Ionicons
                name="sparkles-outline"
                size={13}
                color={colors.royalBright}
              />
              <Text style={styles.heroBadgeText}>
                Inteligência em Dividendos B3
              </Text>
            </View>

            <Text style={styles.heroTitle}>
              Encontre os melhores FIIs e construa sua renda passiva
            </Text>
            <Text style={styles.heroSubtitle}>
              Consulte cotações ao vivo, dividend yield e simule seus proventos
              mensais em segundos.
            </Text>

            <View style={styles.searchRow}>
              <View style={styles.searchInputWrap}>
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={colors.textMuted}
                />
                <TextInput
                  value={searchQuery}
                  onChangeText={(txt) => {
                    setSearchQuery(txt.toUpperCase());
                    if (searchError) setSearchError(null);
                  }}
                  onSubmitEditing={() => handleSearch()}
                  placeholder="Buscar ticker (ex: MXRF11)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="search"
                  style={styles.searchInput}
                />
                {searchQuery.length > 0 && (
                  <Pressable onPress={() => setSearchQuery('')}>
                    <Ionicons
                      name="close-circle"
                      size={17}
                      color={colors.textMuted}
                    />
                  </Pressable>
                )}
              </View>

              <Pressable
                onPress={() => handleSearch()}
                disabled={searching}
                style={(s: InteractiveState) => [
                  styles.searchBtn,
                  s.hovered && styles.searchBtnHover,
                  s.pressed && styles.searchBtnPressed,
                ]}
              >
                {searching ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.searchBtnText}>Buscar</Text>
                )}
              </Pressable>
            </View>

            {searchError && (
              <Text style={styles.searchError}>{searchError}</Text>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickChipsRow}
            >
              {FEATURED_TICKERS.slice(0, 6).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => {
                    setSearchQuery(t);
                    handleSearch(t);
                  }}
                  style={(s: InteractiveState) => [
                    styles.quickChip,
                    (s.hovered || s.pressed) && styles.menuHover,
                  ]}
                >
                  <Text style={styles.quickChipText}>{t}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Live B3 Quotes Strip */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons
                name="pulse-outline"
                size={18}
                color={colors.emerald}
              />
              <Text style={styles.sectionTitle}>Cotações ao vivo da B3</Text>
            </View>
            <Text style={styles.sectionHint}>Toque para simular</Text>
          </View>

          {loading ? (
            <View style={styles.skeletonStrip}>
              <SkeletonBox width="100%" height={42} borderRadius={12} />
            </View>
          ) : (
            <View nativeID="rendup-b3-carousel-wrap" style={styles.carouselWrap}>
              <Animated.View
                nativeID="rendup-b3-marquee"
                style={[
                  styles.carouselTrack,
                  Platform.OS !== 'web' && {
                    transform: [{ translateX: marqueeAnim }],
                  },
                ]}
              >
                {[...quotes, ...quotes].map((q, idx) => {
                  const pos = q.changePct >= 0;
                  return (
                    <Pressable
                      key={`${q.ticker}-${idx}`}
                      onPress={() => setSelectedFii(q)}
                      style={(s: InteractiveState) => [
                        styles.stripItem,
                        (s.hovered || s.pressed) && styles.stripItemHover,
                      ]}
                    >
                      <Text style={styles.stripCode}>{q.ticker}</Text>
                      <Text style={styles.stripPrice}>{formatBRL(q.price)}</Text>
                      <Text
                        style={[
                          styles.stripChg,
                          { color: pos ? colors.emerald : colors.red },
                        ]}
                      >
                        {formatPct(q.changePct, true)}
                      </Text>
                    </Pressable>
                  );
                })}
              </Animated.View>
            </View>
          )}

          {/* Grid Responsivo: Rankings + Agenda lado a lado no Desktop */}
          <View style={isDesktop ? styles.desktopTwoCol : undefined}>
            <View style={isDesktop ? styles.desktopCol : undefined}>
              {/* Rankings de FIIs */}
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Ionicons name="trophy-outline" size={18} color={colors.gold} />
                  <Text style={styles.sectionTitle}>
                    Rankings de Fundos Imobiliários
                  </Text>
                </View>
              </View>

              <View style={styles.segmentControl}>
                {RANKING_TABS.map((tab) => {
                  const active = rankingTab === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => setRankingTab(tab.key)}
                      style={(s: InteractiveState) => [
                        styles.segmentBtn,
                        active && styles.segmentBtnActive,
                        !active && (s.hovered || s.pressed) && styles.menuHover,
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          active && styles.segmentTextActive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.cardList}>
                {rankedFiis.map((item, idx) => {
                  const highlightMetric =
                    rankingTab === 'dy12m'
                      ? `${formatPct(item.dy12m)} a.a.`
                      : rankingTab === 'dyMonthly'
                        ? `${formatPct(item.dyMonthly)} a.m.`
                        : `Div: ${formatDividend(item.lastDividend)}`;

                  return (
                    <Pressable
                      key={item.ticker}
                      onPress={() => setSelectedFii(item)}
                      style={(s: InteractiveState) => [
                        styles.rankRow,
                        idx < rankedFiis.length - 1 && styles.rankRowBorder,
                        (s.hovered || s.pressed) && styles.rowHover,
                      ]}
                    >
                      <View style={styles.rankLeft}>
                        <View
                          style={[
                            styles.rankBadge,
                            idx === 0 && styles.rankBadgeTop,
                          ]}
                        >
                          <Text
                            style={[
                              styles.rankBadgeText,
                              idx === 0 && styles.rankBadgeTextTop,
                            ]}
                          >
                            {idx + 1}
                          </Text>
                        </View>
                        <View style={styles.rankInfo}>
                          <Text style={styles.rankTicker}>{item.ticker}</Text>
                          <Text style={styles.rankName} numberOfLines={1}>
                            {item.shortName}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.rankRight}>
                        <Text style={styles.rankPrice}>
                          {formatBRL(item.price)}
                        </Text>
                        <Text style={styles.rankMetric}>{highlightMetric}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={isDesktop ? styles.desktopCol : undefined}>
              {/* Agenda de Dividendos B3 */}
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color={colors.royalBright}
                  />
                  <Text style={styles.sectionTitle}>Agenda de Dividendos B3</Text>
                </View>
              </View>

              <View style={styles.cardList}>
                {quotes.map((q, idx) => (
                  <Pressable
                    key={`agenda-${q.ticker}`}
                    onPress={() => setSelectedFii(q)}
                    style={(s: InteractiveState) => [
                      styles.agendaRow,
                      idx < quotes.length - 1 && styles.rankRowBorder,
                      (s.hovered || s.pressed) && styles.rowHover,
                    ]}
                  >
                    <View style={styles.agendaLeft}>
                      <Text style={styles.rankTicker}>{q.ticker}</Text>
                      <Text style={styles.rankName} numberOfLines={1}>
                        {q.shortName}
                      </Text>
                    </View>

                    <View style={styles.agendaMid}>
                      <Text style={styles.agendaLabel}>Últ. Div.</Text>
                      <Text style={styles.agendaValEmerald}>
                        {formatDividend(q.lastDividend)}
                      </Text>
                    </View>

                    <View style={styles.agendaRight}>
                      <Text style={styles.agendaLabel}>DY 12M</Text>
                      <Text style={styles.agendaVal}>
                        {q.dy12m ? formatPct(q.dy12m) : '--'}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={colors.textMuted}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <Text style={styles.footerNote}>
            RendUP App • Dados consultados via API RendUP B3
          </Text>
        </View>
      </ScrollView>

      <FiiDetailModal fii={selectedFii} onClose={() => setSelectedFii(null)} />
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
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    brandIconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: colors.royal,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandName: {
      fontSize: 20,
      fontFamily: fonts.titleExtraBold,
      color: colors.textPrimary,
      letterSpacing: -0.4,
      lineHeight: 22,
    },
    brandUp: { color: colors.royalBright },
    brandSub: {
      fontSize: 9,
      fontFamily: fonts.bold,
      color: colors.textSecondary,
      letterSpacing: 2.2,
    },
    topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
    },
    statusLive: {
      backgroundColor: colors.emeraldSoft,
      borderColor: 'rgba(34, 197, 94, 0.35)',
    },
    statusOffline: {
      backgroundColor: colors.goldSoft,
      borderColor: 'rgba(250, 204, 21, 0.35)',
    },
    statusDot: { width: 7, height: 7, borderRadius: 4 },
    statusText: { fontSize: 11, fontFamily: fonts.bold, color: colors.textPrimary },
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
    heroCard: {
      ...glassCardStyle(isDark),
      borderRadius: 16,
      padding: 18,
      marginBottom: 22,
    },
    heroBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      backgroundColor: colors.royalSoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      marginBottom: 10,
    },
    heroBadgeText: { fontSize: 11, fontFamily: fonts.bold, color: colors.royalBright },
    heroTitle: {
      fontSize: 21,
      fontFamily: fonts.titleExtraBold,
      color: colors.textPrimary,
      lineHeight: 27,
      marginBottom: 6,
    },
    heroSubtitle: {
      fontFamily: fonts.regular, fontSize: 13,
      color: colors.textSecondary,
      lineHeight: 19,
      marginBottom: 14,
    },
    searchRow: { flexDirection: 'row', gap: 8 },
    searchInputWrap: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.bgBase,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      height: 44,
    },
    searchInput: {
      flex: 1,
      color: colors.textPrimary,
      fontSize: 14,
      fontFamily: fonts.semiBold,
    },
    searchBtn: {
      backgroundColor: isDark
        ? 'rgba(37, 99, 235, 0.34)'
        : 'rgba(37, 99, 235, 0.84)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(147, 197, 253, 0.42)'
        : 'rgba(191, 219, 254, 0.65)',
      borderRadius: 10,
      paddingHorizontal: 16,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 78,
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
    searchBtnHover: glassBlueBtnHoverStyle(isDark),
    searchBtnPressed: {
      ...glassBlueBtnHoverStyle(isDark),
      transform: [{ scale: 0.98 }],
    },
    searchBtnText: {
      color: colors.white,
      fontSize: 14,
      fontFamily: fonts.extraBold,
    },
    searchError: {
      color: colors.red,
      fontSize: 12,
      marginTop: 8,
      fontFamily: fonts.semiBold,
    },
    quickChipsRow: { gap: 8, paddingTop: 12 },
    quickChip: {
      backgroundColor: colors.bgElevated,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    quickChipText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
      marginTop: 4,
    },
    sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sectionTitle: { fontSize: 15, fontFamily: fonts.titleExtraBold, color: colors.textPrimary },
    sectionHint: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
    loadingBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: colors.bgSurface,
      borderRadius: 12,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      marginBottom: 20,
    },
    loadingText: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13 },
    carouselWrap: {
      ...glassCardStyle(isDark),
      overflow: 'hidden',
      width: '100%',
      borderRadius: 12,
      paddingVertical: 10,
      marginBottom: 18,
    },
    carouselTrack: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 22,
    },
    stripItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    stripItemHover: glassMenuHoverStyle(isDark),
    stripCode: {
      fontSize: 13,
      fontFamily: fonts.extraBold,
      color: colors.textPrimary,
    },
    stripPrice: {
      fontSize: 13,
      fontFamily: fonts.bold,
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    stripChg: {
      fontSize: 12,
      fontFamily: fonts.bold,
      fontVariant: ['tabular-nums'],
    },
    tickerCard: {
      ...glassCardStyle(isDark),
      width: 116,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    cardHover: glassCardHoverStyle(isDark),
    cardPressed: glassCardPressedStyle(isDark),
    rowHover: glassRowHoverStyle(isDark),
    tickerCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 3,
    },
    tickerCardCode: { fontSize: 12, fontFamily: fonts.extraBold, color: colors.textPrimary },
    tickerCardChg: { fontSize: 10, fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
    tickerCardPrice: {
      fontSize: 14,
      fontFamily: fonts.extraBold,
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
      marginBottom: 2,
    },
    tickerCardDy: { fontSize: 10, color: colors.textSecondary, fontFamily: fonts.semiBold, fontVariant: ['tabular-nums'] },
    skeletonStrip: { flexDirection: 'row', gap: 8, paddingBottom: 14 },
    segmentControl: {
      flexDirection: 'row',
      backgroundColor: colors.bgSurface,
      borderRadius: 12,
      padding: 4,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      marginBottom: 12,
      gap: 4,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 9,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    menuHover: glassMenuHoverStyle(isDark),
    segmentBtnActive: { backgroundColor: colors.royal },
    segmentText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
    segmentTextActive: { color: colors.white },
    cardList: {
      ...glassCardStyle(isDark),
      borderRadius: 14,
      paddingHorizontal: 14,
      marginBottom: 22,
    },
    rankRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 13,
      gap: 10,
    },
    rankRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    rankLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    rankBadge: {
      width: 26,
      height: 26,
      borderRadius: 8,
      backgroundColor: colors.bgElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rankBadgeTop: { backgroundColor: colors.goldSoft },
    rankBadgeText: { fontSize: 12, fontFamily: fonts.extraBold, color: colors.textSecondary },
    rankBadgeTextTop: { color: colors.gold },
    rankInfo: { flex: 1 },
    rankTicker: { fontSize: 14, fontFamily: fonts.extraBold, color: colors.textPrimary },
    rankName: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
    rankRight: { alignItems: 'flex-end' },
    rankPrice: { fontSize: 14, fontFamily: fonts.bold, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
    rankMetric: {
      fontSize: 12,
      fontFamily: fonts.bold,
      color: colors.emerald,
      fontVariant: ['tabular-nums'],
      marginTop: 2,
    },
    agendaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      gap: 10,
    },
    agendaLeft: { flex: 1.3 },
    agendaMid: { flex: 0.9, alignItems: 'flex-end' },
    agendaRight: { flex: 0.85, alignItems: 'flex-end' },
    agendaLabel: { fontFamily: fonts.regular, fontSize: 10, color: colors.textMuted, textTransform: 'uppercase' },
    agendaVal: {
      fontSize: 13,
      fontFamily: fonts.bold,
      color: colors.textPrimary,
      marginTop: 1,
    },
    agendaValEmerald: {
      fontSize: 13,
      fontFamily: fonts.bold,
      color: colors.emerald,
      marginTop: 1,
    },
    footerNote: {
      textAlign: 'center',
      fontFamily: fonts.regular, fontSize: 11,
      color: colors.textMuted,
      marginTop: 4,
    },
    desktopHeaderTitle: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 20,
      color: colors.textPrimary,
    },
    desktopHeaderSub: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 1,
    },
    desktopTwoCol: {
      flexDirection: 'row',
      gap: 20,
      alignItems: 'flex-start',
    },
    desktopCol: {
      flex: 1,
      minWidth: 0,
    },
    navAvatarBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      height: 34,
      paddingHorizontal: 6,
      borderRadius: 999,
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    navAvatarImg: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.royalBright,
    },
    navAvatarName: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.textPrimary,
      maxWidth: 92,
      paddingRight: 4,
    },
  });
