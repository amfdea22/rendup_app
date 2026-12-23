import { Platform } from 'react-native';
import {
  AuthMeData,
  FavoriteItem,
  FiiQuote,
  PortfolioData,
  PortfolioListItem,
  PortfolioPosition,
  PriceTargetItem,
} from '../types/fii';
import {
  localAddFavorite,
  localComputePortfolio,
  localCreateGoal,
  localCreateLancamento,
  localCreatePortfolio,
  localDeleteGoal,
  localDeleteLancamento,
  localDeletePortfolio,
  localDeletePriceTarget,
  localListFavorites,
  localListPortfolios,
  localListPriceTargets,
  localRemoveFavorite,
  localSavePriceTarget,
} from './localStore';

function isStaticRemoteWeb(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const envUrl = process.env.EXPO_PUBLIC_RENDUP_API_URL;
  if (envUrl && envUrl.trim().length > 0) return false;
  return window.location.protocol === 'https:';
}

export const FEATURED_TICKERS = [
  'MXRF11',
  'HGLG11',
  'XPML11',
  'BTLG11',
  'KNRI11',
  'VISC11',
  'KNCR11',
  'GARE11',
] as const;

export const EXPLORE_CATALOG: { ticker: string; segment: string }[] = [
  { ticker: 'MXRF11', segment: 'Papel (CRI)' },
  { ticker: 'KNCR11', segment: 'Papel (CRI)' },
  { ticker: 'CPTS11', segment: 'Papel (CRI)' },
  { ticker: 'IRDM11', segment: 'Papel (CRI)' },
  { ticker: 'HGLG11', segment: 'Logística' },
  { ticker: 'BTLG11', segment: 'Logística' },
  { ticker: 'XPLG11', segment: 'Logística' },
  { ticker: 'GARE11', segment: 'Híbrido' },
  { ticker: 'XPML11', segment: 'Shopping' },
  { ticker: 'VISC11', segment: 'Shopping' },
  { ticker: 'KNRI11', segment: 'Híbrido' },
  { ticker: 'HGRU11', segment: 'Renda Urbana' },
];

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_RENDUP_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8765';
  }
  return 'http://localhost:8765';
}

const FALLBACK_FIIS: Record<string, FiiQuote> = {
  MXRF11: {
    ticker: 'MXRF11',
    shortName: 'Maxi Renda FII',
    price: 9.72,
    changePct: 0.41,
    lastDividend: 0.1,
    dyMonthly: 1.03,
    dy12m: 12.14,
  },
  HGLG11: {
    ticker: 'HGLG11',
    shortName: 'CSHG Logística FII',
    price: 158.4,
    changePct: 0.25,
    lastDividend: 1.1,
    dyMonthly: 0.69,
    dy12m: 8.33,
  },
  XPML11: {
    ticker: 'XPML11',
    shortName: 'XP Malls FII',
    price: 104.85,
    changePct: -0.18,
    lastDividend: 0.92,
    dyMonthly: 0.88,
    dy12m: 10.52,
  },
  BTLG11: {
    ticker: 'BTLG11',
    shortName: 'BTG Pactual Logística',
    price: 98.2,
    changePct: 0.52,
    lastDividend: 0.78,
    dyMonthly: 0.79,
    dy12m: 9.48,
  },
  KNRI11: {
    ticker: 'KNRI11',
    shortName: 'Kinea Renda Imobiliária',
    price: 141.1,
    changePct: -0.12,
    lastDividend: 1.0,
    dyMonthly: 0.71,
    dy12m: 8.5,
  },
  VISC11: {
    ticker: 'VISC11',
    shortName: 'Vinci Shopping Centers',
    price: 106.5,
    changePct: 0.33,
    lastDividend: 0.81,
    dyMonthly: 0.76,
    dy12m: 9.12,
  },
  KNCR11: {
    ticker: 'KNCR11',
    shortName: 'Kinea Rendimentos Imob.',
    price: 103.9,
    changePct: 0.19,
    lastDividend: 1.05,
    dyMonthly: 1.01,
    dy12m: 11.86,
  },
  GARE11: {
    ticker: 'GARE11',
    shortName: 'Guardian Real Estate',
    price: 8.95,
    changePct: 0.67,
    lastDividend: 0.087,
    dyMonthly: 0.97,
    dy12m: 11.66,
  },
  CPTS11: {
    ticker: 'CPTS11',
    shortName: 'Capitânia Securities II',
    price: 7.42,
    changePct: 0.27,
    lastDividend: 0.075,
    dyMonthly: 1.01,
    dy12m: 11.9,
  },
  IRDM11: {
    ticker: 'IRDM11',
    shortName: 'Iridium Recebíveis Imob.',
    price: 68.5,
    changePct: -0.22,
    lastDividend: 0.72,
    dyMonthly: 1.05,
    dy12m: 12.4,
  },
  XPLG11: {
    ticker: 'XPLG11',
    shortName: 'XP Log FII',
    price: 96.8,
    changePct: 0.15,
    lastDividend: 0.78,
    dyMonthly: 0.81,
    dy12m: 9.65,
  },
  HGRU11: {
    ticker: 'HGRU11',
    shortName: 'CSHG Renda Urbana',
    price: 124.3,
    changePct: 0.31,
    lastDividend: 0.85,
    dyMonthly: 0.68,
    dy12m: 8.95,
  },
};

function normalizeQuote(raw: Record<string, unknown>, fallbackTicker: string): FiiQuote {
  return {
    ticker: String(raw.ticker || fallbackTicker).toUpperCase().replace('.SA', ''),
    shortName: String(raw.shortName || raw.longName || raw.ticker || fallbackTicker),
    price: Number(raw.price || 0),
    changePct: Number(raw.changePct || 0),
    lastDividend: Number(raw.lastDividend || 0),
    dyMonthly: Number(raw.dyMonthly || 0),
    dy12m: Number(raw.dy12m || 0),
    dividends12mSum:
      raw.dividends12mSum !== undefined ? Number(raw.dividends12mSum) : undefined,
    dividendCount12m:
      raw.dividendCount12m !== undefined ? Number(raw.dividendCount12m) : undefined,
    currency: String(raw.currency || 'BRL'),
    fetchedAt: raw.fetchedAt ? String(raw.fetchedAt) : undefined,
  };
}

export async function fetchFiiQuote(
  rawTicker: string,
  forceRefresh = false
): Promise<FiiQuote> {
  const ticker = rawTicker.trim().toUpperCase().replace('.SA', '');
  if (!ticker || !/^[A-Z0-9]{4,8}$/.test(ticker)) {
    throw new Error('Informe um ticker válido da B3 (ex: MXRF11, HGLG11).');
  }

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/api/fii?ticker=${encodeURIComponent(ticker)}&refresh=${forceRefresh ? '1' : '0'}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || `Ticker '${ticker}' não encontrado na B3.`);
    }
    return normalizeQuote(data, ticker);
  } catch (err) {
    if (FALLBACK_FIIS[ticker]) {
      return FALLBACK_FIIS[ticker];
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Tempo esgotado ao consultar a API local do RendUP.');
    }
    throw err instanceof Error
      ? err
      : new Error(`Não foi possível consultar ${ticker}.`);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchTickersList(
  tickers: readonly string[],
  forceRefresh = false
): Promise<{ quotes: FiiQuote[]; isLive: boolean }> {
  const baseUrl = getApiBaseUrl();
  const results = await Promise.all(
    tickers.map(async (ticker) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch(
          `${baseUrl}/api/fii?ticker=${encodeURIComponent(ticker)}&refresh=${forceRefresh ? '1' : '0'}`,
          { signal: controller.signal }
        );
        if (!res.ok) return null;
        const json = await res.json();
        return normalizeQuote(json, ticker);
      } catch {
        return null;
      } finally {
        clearTimeout(timeoutId);
      }
    })
  );

  const liveQuotes = results.filter((q): q is FiiQuote => q !== null);
  if (liveQuotes.length > 0) {
    return { quotes: liveQuotes, isLive: true };
  }

  return {
    quotes: tickers
      .map((t) => FALLBACK_FIIS[t])
      .filter((q): q is FiiQuote => Boolean(q)),
    isLive: false,
  };
}

export async function fetchFeaturedFiis(
  forceRefresh = false
): Promise<{ quotes: FiiQuote[]; isLive: boolean }> {
  return fetchTickersList(FEATURED_TICKERS, forceRefresh);
}

export async function fetchPortfoliosList(): Promise<PortfolioListItem[]> {
  if (isStaticRemoteWeb()) {
    return localListPortfolios();
  }
  const baseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${baseUrl}/api/portfolios?_ts=${Date.now()}`, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('offline');
    const data = await res.json();
    return Array.isArray(data) && data.length > 0
      ? data
      : localListPortfolios();
  } catch {
    return localListPortfolios();
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizePosition(it: Record<string, unknown>): PortfolioPosition {
  return {
    ticker: String(it.ticker || ''),
    shortName: String(it.shortName || it.ticker || ''),
    asset_class: String(it.asset_class || 'FIIs'),
    quantity: Number(it.quantity || 0),
    avg_price: Number(it.avg_price || 0),
    current_price: Number(it.current_price || 0),
    day_change_pct: Number(it.day_change_pct || 0),
    total_value: Number(it.total_value ?? it.current_value ?? 0),
    invested: Number(it.invested || 0),
    capital_gain: Number(it.capital_gain ?? it.profit ?? 0),
    proventos: Number(it.proventos || 0),
    variation_pct: Number(it.variation_pct || 0),
    profitability_pct: Number(it.profitability_pct ?? it.profit_pct ?? 0),
    portfolio_pct: Number(it.portfolio_pct || 0),
    note: Number(it.note || 10),
    ideal_pct: Number(it.ideal_pct || 10),
    should_buy: Boolean(it.should_buy),
  };
}

export async function fetchPortfolio(portfolioId = 1): Promise<PortfolioData> {
  if (isStaticRemoteWeb()) {
    return localComputePortfolio(portfolioId);
  }
  const baseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${baseUrl}/api/portfolio?id=${portfolioId}&_ts=${Date.now()}`, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Falha ao carregar carteira.');
    const data = await res.json();

    const rawItems: Record<string, unknown>[] = Array.isArray(data?.analise?.all_items)
      ? data.analise.all_items
      : [];
    const allItems = rawItems.map(normalizePosition);

    const classes = Array.isArray(data?.classes)
      ? data.classes.map((cls: Record<string, unknown>) => ({
          asset_class: String(cls.asset_class || ''),
          count: Number(cls.count || 0),
          total_value: Number(cls.total_value || 0),
          total_invested: Number(cls.total_invested || 0),
          variation_pct: Number(cls.variation_pct || 0),
          profitability_pct: Number(cls.profitability_pct || 0),
          portfolio_pct: Number(cls.portfolio_pct || 0),
          target_pct: Number(cls.target_pct || 0),
          proventos: Number(cls.proventos || 0),
          items: Array.isArray(cls.items)
            ? (cls.items as Record<string, unknown>[]).map(normalizePosition)
            : [],
        }))
      : [];

    return {
      portfolio: data.portfolio || { id: portfolioId, name: 'Principal' },
      summary: {
        patrimonio_total: Number(data?.summary?.patrimonio_total || 0),
        valor_investido: Number(data?.summary?.valor_investido || 0),
        variacao_pct: Number(data?.summary?.variacao_pct || 0),
        lucro_total: Number(data?.summary?.lucro_total || 0),
        ganho_capital: Number(data?.summary?.ganho_capital || 0),
        dividendos_recebidos: Number(data?.summary?.dividendos_recebidos || 0),
        proventos_12m: Number(data?.summary?.proventos_12m || 0),
        avg_proventos_12m: Number(data?.summary?.avg_proventos_12m || 0),
        rentabilidade_12m_pct: Number(data?.summary?.rentabilidade_12m_pct || 0),
        rentabilidade_total_pct: Number(data?.summary?.rentabilidade_total_pct || 0),
      },
      positions_meta: {
        best: data?.positions_meta?.best ? normalizePosition(data.positions_meta.best) : null,
        worst: data?.positions_meta?.worst ? normalizePosition(data.positions_meta.worst) : null,
        in_profit: Number(data?.positions_meta?.in_profit || 0),
        total: Number(data?.positions_meta?.total || allItems.length),
        opportunities_count: Number(data?.positions_meta?.opportunities_count || 0),
        opportunities: Array.isArray(data?.positions_meta?.opportunities)
          ? data.positions_meta.opportunities.map(normalizePosition)
          : [],
      },
      evolution: Array.isArray(data?.evolution) ? data.evolution : [],
      allocation: Array.isArray(data?.allocation) ? data.allocation : [],
      classes,
      proventos_analytics: {
        monthly_bars: Array.isArray(data?.proventos_analytics?.monthly_bars)
          ? data.proventos_analytics.monthly_bars
          : [],
        annual_bars: Array.isArray(data?.proventos_analytics?.annual_bars)
          ? data.proventos_analytics.annual_bars
          : [],
        distribution: Array.isArray(data?.proventos_analytics?.distribution)
          ? data.proventos_analytics.distribution
          : [],
        list: Array.isArray(data?.proventos_analytics?.list)
          ? data.proventos_analytics.list
          : [],
      },
      rentabilidade_analytics: {
        curve: Array.isArray(data?.rentabilidade_analytics?.curve)
          ? data.rentabilidade_analytics.curve
          : [],
        matrix: Array.isArray(data?.rentabilidade_analytics?.matrix)
          ? data.rentabilidade_analytics.matrix
          : [],
        cdi_total_pct: Number(data?.rentabilidade_analytics?.cdi_total_pct || 0),
      },
      analise: {
        overall: Number(data?.analise?.overall || 0),
        diversification: Number(data?.analise?.diversification || 0),
        quality: Number(data?.analise?.quality || 0),
        dividends: Number(data?.analise?.dividends || 0),
        profitability: Number(data?.analise?.profitability || 0),
        top_gainers: Array.isArray(data?.analise?.top_gainers)
          ? data.analise.top_gainers.map(normalizePosition)
          : [],
        top_losers: Array.isArray(data?.analise?.top_losers)
          ? data.analise.top_losers.map(normalizePosition)
          : [],
        all_items: allItems,
      },
      lancamentos: Array.isArray(data?.lancamentos) ? data.lancamentos : [],
      metas: Array.isArray(data?.metas) ? data.metas : [],
      isLive: true,
    };
  } catch {
    return localComputePortfolio(portfolioId);
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface SyncQuotesResult {
  ok: boolean;
  updated: number;
  source: string;
  synced_at: string;
}

export async function syncPortfolioQuotes(portfolioId = 1): Promise<SyncQuotesResult> {
  const baseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${baseUrl}/api/b3/sync-quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ portfolio_id: portfolioId }),
      signal: controller.signal,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Não foi possível sincronizar cotações da B3.');
    }
    return {
      ok: true,
      updated: Number(data.updated || 0),
      source: String(data.source || 'B3'),
      synced_at: String(data.synced_at || ''),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface CreateLancamentoInput {
  portfolio_id: number;
  asset_class: string;
  ticker: string;
  op_type: 'compra' | 'venda' | 'provento';
  op_date: string;
  quantity: number;
  unit_price: number;
  fees?: number;
}

export async function createLancamento(payload: CreateLancamentoInput): Promise<void> {
  if (isStaticRemoteWeb()) {
    localCreateLancamento({ ...payload, fees: payload.fees || 0 });
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/lancamentos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao salvar lançamento.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localCreateLancamento({ ...payload, fees: payload.fees || 0 });
      return;
    }
    throw err;
  }
}

export async function deleteLancamento(id: number): Promise<void> {
  if (isStaticRemoteWeb()) {
    localDeleteLancamento(id);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/lancamentos?id=${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao excluir lançamento.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localDeleteLancamento(id);
      return;
    }
    throw err;
  }
}

export async function createPortfolio(name: string): Promise<PortfolioListItem> {
  if (isStaticRemoteWeb()) {
    return localCreatePortfolio(name);
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/portfolios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao criar carteira.');
    }
    return { id: Number(data.id), name: String(data.name || name) };
  } catch (err) {
    if (err instanceof TypeError) {
      return localCreatePortfolio(name);
    }
    throw err;
  }
}

export async function deletePortfolio(id: number): Promise<void> {
  if (isStaticRemoteWeb()) {
    localDeletePortfolio(id);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(
      `${baseUrl}/api/portfolios?id=${encodeURIComponent(String(id))}`,
      { method: 'DELETE' }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao excluir carteira.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localDeletePortfolio(id);
      return;
    }
    throw err;
  }
}

export interface CreateGoalInput {
  portfolio_id: number;
  goal_type: 'patrimonio' | 'proventos';
  title: string;
  target_value: number;
  monthly_contribution?: number;
}

export async function createGoal(payload: CreateGoalInput): Promise<void> {
  if (isStaticRemoteWeb()) {
    localCreateGoal({
      portfolio_id: payload.portfolio_id,
      goal_type: payload.goal_type,
      title: payload.title,
      target_value: payload.target_value,
      monthly_contribution: payload.monthly_contribution || 0,
    });
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/metas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao criar meta.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localCreateGoal({
        portfolio_id: payload.portfolio_id,
        goal_type: payload.goal_type,
        title: payload.title,
        target_value: payload.target_value,
        monthly_contribution: payload.monthly_contribution || 0,
      });
      return;
    }
    throw err;
  }
}

export async function deleteGoal(id: number): Promise<void> {
  if (isStaticRemoteWeb()) {
    localDeleteGoal(id);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/metas?id=${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao excluir meta.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localDeleteGoal(id);
      return;
    }
    throw err;
  }
}

export async function fetchFavorites(): Promise<FavoriteItem[]> {
  if (isStaticRemoteWeb()) {
    return localListFavorites();
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/favorites?_ts=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return localListFavorites();
    const data = await res.json();
    return Array.isArray(data) ? data : localListFavorites();
  } catch {
    return localListFavorites();
  }
}

export async function addFavorite(ticker: string, assetClass = 'FIIs'): Promise<void> {
  if (isStaticRemoteWeb()) {
    localAddFavorite(ticker, assetClass);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/favorites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker: ticker.trim().toUpperCase(), asset_class: assetClass }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Erro ao favoritar ativo.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localAddFavorite(ticker, assetClass);
      return;
    }
    throw err;
  }
}

export async function removeFavorite(ticker: string): Promise<void> {
  if (isStaticRemoteWeb()) {
    localRemoveFavorite(ticker);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(
      `${baseUrl}/api/favorites?ticker=${encodeURIComponent(ticker.trim().toUpperCase())}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Erro ao remover favorito.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localRemoveFavorite(ticker);
      return;
    }
    throw err;
  }
}

export async function fetchPriceTargets(): Promise<PriceTargetItem[]> {
  if (isStaticRemoteWeb()) {
    return localListPriceTargets();
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/price-targets?_ts=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return localListPriceTargets();
    const data = await res.json();
    return Array.isArray(data) ? data : localListPriceTargets();
  } catch {
    return localListPriceTargets();
  }
}

export async function savePriceTarget(
  ticker: string,
  targetPrice: number,
  notes = ''
): Promise<void> {
  if (isStaticRemoteWeb()) {
    localSavePriceTarget(ticker, targetPrice, notes);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/price-targets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticker: ticker.trim().toUpperCase(),
        target_price: targetPrice,
        notes,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao salvar preço-alvo.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localSavePriceTarget(ticker, targetPrice, notes);
      return;
    }
    throw err;
  }
}

export async function deletePriceTarget(id: number): Promise<void> {
  if (isStaticRemoteWeb()) {
    localDeletePriceTarget(id);
    return;
  }
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetch(
      `${baseUrl}/api/price-targets?id=${encodeURIComponent(String(id))}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Erro ao remover preço-alvo.');
    }
  } catch (err) {
    if (err instanceof TypeError) {
      localDeletePriceTarget(id);
      return;
    }
    throw err;
  }
}

export async function loginWithEmail(email: string, password: string): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'E-mail ou senha incorretos.');
  }
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string
): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Erro ao criar conta.');
  }
}

export const DEFAULT_GOOGLE_CLIENT_ID =
  '936316767103-76ndf6sqnq71p2h80clm8o3vts1eiii5.apps.googleusercontent.com';

const LOCAL_GOOGLE_USER_KEY = 'rendup_app_google_user';

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split('.');
  if (parts.length < 2) throw new Error('Token Google inválido.');
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const decoded = atob(padded);
  const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
  const jsonStr = new TextDecoder().decode(bytes);
  return JSON.parse(jsonStr);
}

function readLocalGoogleUser(): AuthMeData['user'] {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_GOOGLE_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function loginWithGoogleCredential(credential: string): Promise<void> {
  if (!credential) {
    throw new Error('Credencial Google ausente.');
  }
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`${baseUrl}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && data?.user) {
          try {
            window.localStorage.setItem(LOCAL_GOOGLE_USER_KEY, JSON.stringify(data.user));
          } catch {
            // ignore
          }
        }
        return;
      }
      throw new Error(data?.error || 'Erro ao autenticar com Google.');
    } finally {
      clearTimeout(timeoutId);
    }
  } catch {
    // Fallback para GitHub Pages / modo offline: decodifica o ID Token do Google localmente
    const payload = decodeJwtPayload(credential);
    const email = String(payload.email || '').trim().toLowerCase();
    if (!email) {
      throw new Error('Conta Google sem e-mail válido.');
    }
    const localUser = {
      id: 1,
      name: String(payload.name || email.split('@')[0]),
      email,
      auth_provider: 'google',
      avatar_url: String(payload.picture || ''),
      referral_code: 'RENDUP-GOOGLE',
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCAL_GOOGLE_USER_KEY, JSON.stringify(localUser));
      } catch {
        // ignore
      }
    }
  }
}

export async function logoutAuth(): Promise<void> {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LOCAL_GOOGLE_USER_KEY);
    } catch {
      // ignore
    }
  }
  const baseUrl = getApiBaseUrl();
  await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {});
}

export async function fetchAuthMe(): Promise<AuthMeData> {
  const baseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${baseUrl}/api/auth/me?_ts=${Date.now()}`, {
      signal: controller.signal,
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('offline');
    const data = await res.json();
    if (data.authenticated && data.user) {
      return {
        authenticated: true,
        user: data.user,
        unread_notifications: Number(data.unread_notifications || 0),
        isLive: true,
      };
    }
    const localUser = readLocalGoogleUser();
    return {
      authenticated: Boolean(localUser),
      user: localUser,
      unread_notifications: Number(data.unread_notifications || 0),
      isLive: true,
    };
  } catch {
    const localUser = readLocalGoogleUser();
    return {
      authenticated: Boolean(localUser),
      user: localUser,
      unread_notifications: 0,
      isLive: false,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function formatBRL(value: number): string {
  return `R$ ${Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDividend(value: number): string {
  if (!value) return '--';
  return `R$ ${Number(value).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  })}`;
}

export function formatPct(value: number, signed = false): string {
  const num = Number(value || 0);
  const sign = signed && num > 0 ? '+' : '';
  return `${sign}${num.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}
