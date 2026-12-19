export interface FiiQuote {
  ticker: string;
  shortName: string;
  price: number;
  changePct: number;
  lastDividend: number;
  dyMonthly: number;
  dy12m: number;
  dividends12mSum?: number;
  dividendCount12m?: number;
  currency?: string;
  fetchedAt?: string;
}

export type RankingCategory = 'dy12m' | 'populares' | 'dyMonthly';

export type AppTabKey = 'inicio' | 'explorar' | 'simulador' | 'carteira' | 'conta';

export type CarteiraSubTab =
  | 'resumo'
  | 'posicoes'
  | 'proventos'
  | 'patrimonio'
  | 'rentabilidade'
  | 'analise'
  | 'lancamentos'
  | 'metas';

export interface PortfolioListItem {
  id: number;
  name: string;
  created_at?: string;
}

export interface PortfolioPosition {
  ticker: string;
  shortName: string;
  asset_class: string;
  quantity: number;
  avg_price: number;
  current_price: number;
  day_change_pct: number;
  total_value: number;
  invested: number;
  capital_gain: number;
  proventos: number;
  variation_pct: number;
  profitability_pct: number;
  portfolio_pct: number;
  note: number;
  ideal_pct: number;
  should_buy: boolean;
}

export interface PortfolioClassGroup {
  asset_class: string;
  count: number;
  total_value: number;
  total_invested: number;
  variation_pct: number;
  profitability_pct: number;
  portfolio_pct: number;
  target_pct: number;
  proventos: number;
  items: PortfolioPosition[];
}

export interface PortfolioEvolutionPoint {
  ym: string;
  label: string;
  applied: number;
  gain: number;
  total: number;
}

export interface PortfolioAllocationItem {
  asset_class: string;
  value: number;
  pct: number;
}

export interface ProventoBar {
  ym?: string;
  label: string;
  amount: number;
}

export interface ProventoDistribution {
  ticker: string;
  amount: number;
  pct: number;
}

export interface ProventoListItem {
  id: number;
  ticker: string;
  asset_class: string;
  status: string;
  op_type: string;
  op_date: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface RentabilidadePoint {
  label: string;
  portfolio_pct: number;
  cdi_pct: number;
}

export interface RentabilidadeMatrixRow {
  year: string;
  months: (number | null)[];
  annual: number;
  accumulated: number;
}

export interface LancamentoItem {
  id: number;
  portfolio_id: number;
  asset_class: string;
  ticker: string;
  op_type: 'compra' | 'venda' | 'provento' | string;
  op_date: string;
  quantity: number;
  unit_price: number;
  fees: number;
  created_at?: string;
}

export interface MetaItem {
  id: number;
  goal_type: 'patrimonio' | 'proventos' | string;
  title: string;
  target_value: number;
  monthly_contribution: number;
  atual: number;
  pct: number;
  faltam: number;
  conclusao_estimada: string;
  concluida: boolean;
}

export interface PortfolioData {
  portfolio: {
    id: number;
    name: string;
  };
  summary: {
    patrimonio_total: number;
    valor_investido: number;
    variacao_pct: number;
    lucro_total: number;
    ganho_capital: number;
    dividendos_recebidos: number;
    proventos_12m: number;
    avg_proventos_12m: number;
    rentabilidade_12m_pct: number;
    rentabilidade_total_pct: number;
  };
  positions_meta: {
    best: PortfolioPosition | null;
    worst: PortfolioPosition | null;
    in_profit: number;
    total: number;
    opportunities_count: number;
    opportunities: PortfolioPosition[];
  };
  evolution: PortfolioEvolutionPoint[];
  allocation: PortfolioAllocationItem[];
  classes: PortfolioClassGroup[];
  proventos_analytics: {
    monthly_bars: ProventoBar[];
    annual_bars: ProventoBar[];
    distribution: ProventoDistribution[];
    list: ProventoListItem[];
  };
  rentabilidade_analytics: {
    curve: RentabilidadePoint[];
    matrix: RentabilidadeMatrixRow[];
    cdi_total_pct: number;
  };
  analise: {
    overall: number;
    diversification: number;
    quality: number;
    dividends: number;
    profitability: number;
    top_gainers: PortfolioPosition[];
    top_losers: PortfolioPosition[];
    all_items: PortfolioPosition[];
  };
  lancamentos: LancamentoItem[];
  metas: MetaItem[];
  isLive: boolean;
}

export interface AuthMeData {
  authenticated: boolean;
  user: {
    id: number;
    name: string;
    email: string;
    auth_provider: string;
    avatar_url?: string;
    referral_code?: string;
  } | null;
  unread_notifications: number;
  isLive: boolean;
}

export interface FavoriteItem {
  id?: number;
  ticker: string;
  asset_class: string;
  created_at?: string;
}

export interface PriceTargetItem {
  id: number;
  ticker: string;
  target_price: number;
  notes?: string;
  created_at?: string;
}
