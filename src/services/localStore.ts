import { Platform } from 'react-native';
import {
  FavoriteItem,
  LancamentoItem,
  MetaItem,
  PortfolioClassGroup,
  PortfolioData,
  PortfolioListItem,
  PortfolioPosition,
  PriceTargetItem,
} from '../types/fii';

const DB_KEY = 'rendup_app_local_db_v1';

interface LocalGoalRecord {
  id: number;
  portfolio_id: number;
  goal_type: 'patrimonio' | 'proventos';
  title: string;
  target_value: number;
  monthly_contribution: number;
}

interface LocalDb {
  nextId: number;
  portfolios: PortfolioListItem[];
  lancamentos: LancamentoItem[];
  goals: LocalGoalRecord[];
  favorites: FavoriteItem[];
  priceTargets: PriceTargetItem[];
}

const ASSET_CLASSES = ['Ações', 'FIIs', 'Renda Fixa', 'ETFs', 'Tesouro Direto'];
const DEFAULT_TARGETS: Record<string, number> = {
  Ações: 10,
  FIIs: 40,
  'Renda Fixa': 20,
  ETFs: 10,
  'Tesouro Direto': 20,
};

const DEMO_PRICES: Record<string, number> = {
  MXRF11: 9.72,
  HGLG11: 158.4,
  XPML11: 104.85,
  BTLG11: 98.2,
  KNRI11: 141.1,
  VISC11: 106.5,
  KNCR11: 103.9,
  GARE11: 8.95,
};

let memoryDb: LocalDb | null = null;

function createSeedDb(): LocalDb {
  const today = new Date().toISOString().slice(0, 10);
  return {
    nextId: 100,
    portfolios: [{ id: 1, name: 'Aposentadoria', created_at: today }],
    lancamentos: [
      {
        id: 1,
        portfolio_id: 1,
        asset_class: 'FIIs',
        ticker: 'MXRF11',
        op_type: 'compra',
        op_date: '2026-10-10',
        quantity: 400,
        unit_price: 9.45,
        fees: 0,
      },
      {
        id: 2,
        portfolio_id: 1,
        asset_class: 'FIIs',
        ticker: 'HGLG11',
        op_type: 'compra',
        op_date: '2026-11-05',
        quantity: 30,
        unit_price: 152.0,
        fees: 0,
      },
      {
        id: 3,
        portfolio_id: 1,
        asset_class: 'FIIs',
        ticker: 'MXRF11',
        op_type: 'provento',
        op_date: '2026-11-15',
        quantity: 400,
        unit_price: 0.1,
        fees: 0,
      },
      {
        id: 4,
        portfolio_id: 1,
        asset_class: 'FIIs',
        ticker: 'HGLG11',
        op_type: 'provento',
        op_date: '2026-12-15',
        quantity: 30,
        unit_price: 1.1,
        fees: 0,
      },
    ],
    goals: [
      {
        id: 1,
        portfolio_id: 1,
        goal_type: 'patrimonio',
        title: 'Total de patrimônio',
        target_value: 20000,
        monthly_contribution: 500,
      },
      {
        id: 2,
        portfolio_id: 1,
        goal_type: 'proventos',
        title: 'Proventos Mensais',
        target_value: 500,
        monthly_contribution: 0,
      },
    ],
    favorites: [{ id: 1, ticker: 'MXRF11', asset_class: 'FIIs' }],
    priceTargets: [],
  };
}

function readDb(): LocalDb {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalDb;
        if (parsed && Array.isArray(parsed.portfolios) && parsed.portfolios.length > 0) {
          memoryDb = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  if (!memoryDb) {
    memoryDb = createSeedDb();
    writeDb(memoryDb);
  }
  return memoryDb;
}

function writeDb(db: LocalDb): void {
  memoryDb = db;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // ignore storage errors
    }
  }
}

export function localListPortfolios(): PortfolioListItem[] {
  return [...readDb().portfolios];
}

export function localCreatePortfolio(name: string): PortfolioListItem {
  const clean = name.trim();
  if (!clean) throw new Error('Nome da carteira é obrigatório.');
  const db = readDb();
  if (db.portfolios.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
    throw new Error('Já existe uma carteira com esse nome.');
  }
  const item: PortfolioListItem = {
    id: ++db.nextId,
    name: clean,
    created_at: new Date().toISOString().slice(0, 10),
  };
  db.portfolios.push(item);
  writeDb(db);
  return item;
}

export function localDeletePortfolio(id: number): void {
  const db = readDb();
  if (db.portfolios.length <= 1) {
    throw new Error('Você precisa manter pelo menos uma carteira.');
  }
  db.portfolios = db.portfolios.filter((p) => p.id !== id);
  db.lancamentos = db.lancamentos.filter((l) => l.portfolio_id !== id);
  db.goals = db.goals.filter((g) => g.portfolio_id !== id);
  writeDb(db);
}

export function localCreateLancamento(input: Omit<LancamentoItem, 'id'>): void {
  const db = readDb();
  db.lancamentos.push({
    ...input,
    id: ++db.nextId,
    ticker: input.ticker.trim().toUpperCase(),
  });
  writeDb(db);
}

export function localDeleteLancamento(id: number): void {
  const db = readDb();
  db.lancamentos = db.lancamentos.filter((l) => l.id !== id);
  writeDb(db);
}

export function localCreateGoal(input: Omit<LocalGoalRecord, 'id'>): void {
  const db = readDb();
  db.goals.push({ ...input, id: ++db.nextId });
  writeDb(db);
}

export function localDeleteGoal(id: number): void {
  const db = readDb();
  db.goals = db.goals.filter((g) => g.id !== id);
  writeDb(db);
}

export function localListFavorites(): FavoriteItem[] {
  return [...readDb().favorites];
}

export function localAddFavorite(ticker: string, assetClass = 'FIIs'): void {
  const clean = ticker.trim().toUpperCase();
  const db = readDb();
  if (!db.favorites.some((f) => f.ticker === clean)) {
    db.favorites.unshift({ id: ++db.nextId, ticker: clean, asset_class: assetClass });
    writeDb(db);
  }
}

export function localRemoveFavorite(ticker: string): void {
  const clean = ticker.trim().toUpperCase();
  const db = readDb();
  db.favorites = db.favorites.filter((f) => f.ticker !== clean);
  writeDb(db);
}

export function localListPriceTargets(): PriceTargetItem[] {
  return [...readDb().priceTargets];
}

export function localSavePriceTarget(ticker: string, targetPrice: number, notes = ''): void {
  const clean = ticker.trim().toUpperCase();
  const db = readDb();
  db.priceTargets = db.priceTargets.filter((t) => t.ticker !== clean);
  db.priceTargets.unshift({
    id: ++db.nextId,
    ticker: clean,
    target_price: targetPrice,
    notes,
  });
  writeDb(db);
}

export function localDeletePriceTarget(id: number): void {
  const db = readDb();
  db.priceTargets = db.priceTargets.filter((t) => t.id !== id);
  writeDb(db);
}

export function localComputePortfolio(portfolioId: number): PortfolioData {
  const db = readDb();
  const port =
    db.portfolios.find((p) => p.id === portfolioId) || db.portfolios[0];
  const txs = db.lancamentos.filter((l) => l.portfolio_id === port.id);

  type PosAgg = {
    ticker: string;
    asset_class: string;
    qty: number;
    cost: number;
    proventos: number;
    lastUnitPrice: number;
  };

  const posMap = new Map<string, PosAgg>();
  const provMonthlyMap = new Map<string, number>();
  const provTickerMap = new Map<string, number>();
  const provList: PortfolioData['proventos_analytics']['list'] = [];

  for (const tx of txs) {
    const key = `${tx.asset_class}::${tx.ticker}`;
    const cur = posMap.get(key) || {
      ticker: tx.ticker,
      asset_class: tx.asset_class,
      qty: 0,
      cost: 0,
      proventos: 0,
      lastUnitPrice: tx.unit_price,
    };

    if (tx.op_type === 'compra') {
      cur.qty += tx.quantity;
      cur.cost += tx.quantity * tx.unit_price + (tx.fees || 0);
      if (tx.unit_price > 0) cur.lastUnitPrice = tx.unit_price;
    } else if (tx.op_type === 'venda') {
      const avg = cur.qty > 0 ? cur.cost / cur.qty : 0;
      const sellQty = Math.min(cur.qty, tx.quantity);
      cur.qty -= sellQty;
      cur.cost = Math.max(0, cur.cost - sellQty * avg);
    } else if (tx.op_type === 'provento') {
      const amt = tx.quantity > 0 ? tx.quantity * tx.unit_price : tx.unit_price;
      cur.proventos += amt;
      const ym = (tx.op_date || '2026-12').slice(0, 7);
      provMonthlyMap.set(ym, (provMonthlyMap.get(ym) || 0) + amt);
      provTickerMap.set(tx.ticker, (provTickerMap.get(tx.ticker) || 0) + amt);
      provList.push({
        id: tx.id,
        ticker: tx.ticker,
        asset_class: tx.asset_class,
        status: 'Pago',
        op_type: 'Dividendos',
        op_date: tx.op_date,
        quantity: tx.quantity,
        unit_price: tx.unit_price,
        total: Number(amt.toFixed(2)),
      });
    }
    posMap.set(key, cur);
  }

  let totalPatrimonio = 0;
  let totalInvestido = 0;
  let totalProventos = 0;

  const rawPositions: PortfolioPosition[] = [];
  for (const agg of posMap.values()) {
    totalProventos += agg.proventos;
    if (agg.qty <= 0) continue;
    const avgPrice = agg.cost / agg.qty;
    const currentPrice = DEMO_PRICES[agg.ticker] || agg.lastUnitPrice || avgPrice;
    const totalVal = agg.qty * currentPrice;
    const capGain = totalVal - agg.cost;
    const varPct = agg.cost > 0 ? (capGain / agg.cost) * 100 : 0;
    const profPct = agg.cost > 0 ? ((capGain + agg.proventos) / agg.cost) * 100 : 0;

    totalPatrimonio += totalVal;
    totalInvestido += agg.cost;

    rawPositions.push({
      ticker: agg.ticker,
      shortName: agg.ticker,
      asset_class: agg.asset_class,
      quantity: Number(agg.qty.toFixed(4)),
      avg_price: Number(avgPrice.toFixed(2)),
      current_price: Number(currentPrice.toFixed(2)),
      day_change_pct: 0,
      total_value: Number(totalVal.toFixed(2)),
      invested: Number(agg.cost.toFixed(2)),
      capital_gain: Number(capGain.toFixed(2)),
      proventos: Number(agg.proventos.toFixed(2)),
      variation_pct: Number(varPct.toFixed(2)),
      profitability_pct: Number(profPct.toFixed(2)),
      portfolio_pct: 0,
      note: 10,
      ideal_pct: 10,
      should_buy: false,
    });
  }

  rawPositions.forEach((p) => {
    p.portfolio_pct =
      totalPatrimonio > 0 ? Number(((p.total_value / totalPatrimonio) * 100).toFixed(2)) : 0;
  });

  const classes: PortfolioClassGroup[] = ASSET_CLASSES.map((cls) => {
    const items = rawPositions.filter((p) => p.asset_class === cls);
    const tv = items.reduce((acc, i) => acc + i.total_value, 0);
    const ti = items.reduce((acc, i) => acc + i.invested, 0);
    const pr = items.reduce((acc, i) => acc + i.proventos, 0);
    return {
      asset_class: cls,
      count: items.length,
      total_value: Number(tv.toFixed(2)),
      total_invested: Number(ti.toFixed(2)),
      variation_pct: ti > 0 ? Number((((tv - ti) / ti) * 100).toFixed(2)) : 0,
      profitability_pct: ti > 0 ? Number((((tv - ti + pr) / ti) * 100).toFixed(2)) : 0,
      portfolio_pct:
        totalPatrimonio > 0 ? Number(((tv / totalPatrimonio) * 100).toFixed(2)) : 0,
      target_pct: DEFAULT_TARGETS[cls] || 0,
      proventos: Number(pr.toFixed(2)),
      items,
    };
  });

  const allocation = classes
    .filter((c) => c.total_value > 0)
    .map((c) => ({
      asset_class: c.asset_class,
      value: c.total_value,
      pct: c.portfolio_pct,
    }));

  const capitalGainTotal = totalPatrimonio - totalInvestido;
  const lucroTotal = capitalGainTotal + totalProventos;
  const varPctTotal = totalInvestido > 0 ? (capitalGainTotal / totalInvestido) * 100 : 0;
  const rentPctTotal = totalInvestido > 0 ? (lucroTotal / totalInvestido) * 100 : 0;
  const avgProv = totalProventos / 12;

  const sortedByProf = [...rawPositions].sort(
    (a, b) => b.profitability_pct - a.profitability_pct
  );
  const inProfit = rawPositions.filter((p) => p.profitability_pct >= 0).length;

  const monthlyBars = Array.from(provMonthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ym, amount]) => {
      const [y, m] = ym.split('-');
      return { ym, label: `${m}/${y}`, amount: Number(amount.toFixed(2)) };
    });

  const provDist = Array.from(provTickerMap.entries())
    .sort(([, a], [, b]) => b - a)
    .map(([ticker, amount]) => ({
      ticker,
      amount: Number(amount.toFixed(2)),
      pct: totalProventos > 0 ? Number(((amount / totalProventos) * 100).toFixed(2)) : 0,
    }));

  const goals: MetaItem[] = db.goals
    .filter((g) => g.portfolio_id === port.id)
    .map((g) => {
      const atual = g.goal_type === 'patrimonio' ? totalPatrimonio : avgProv;
      const pct = g.target_value > 0 ? Math.min(100, (atual / g.target_value) * 100) : 0;
      const faltam = Math.max(0, g.target_value - atual);
      return {
        id: g.id,
        goal_type: g.goal_type,
        title: g.title,
        target_value: g.target_value,
        monthly_contribution: g.monthly_contribution,
        atual: Number(atual.toFixed(2)),
        pct: Number(pct.toFixed(2)),
        faltam: Number(faltam.toFixed(2)),
        conclusao_estimada: faltam <= 0 ? 'Concluída' : '-',
        concluida: faltam <= 0,
      };
    });

  const evolution =
    totalPatrimonio > 0
      ? [
          {
            ym: '2026-10',
            label: '10/26',
            applied: Number((totalInvestido * 0.5).toFixed(2)),
            gain: Number((capitalGainTotal * 0.3).toFixed(2)),
            total: Number((totalPatrimonio * 0.5).toFixed(2)),
          },
          {
            ym: '2026-11',
            label: '11/26',
            applied: Number((totalInvestido * 0.8).toFixed(2)),
            gain: Number((capitalGainTotal * 0.65).toFixed(2)),
            total: Number((totalPatrimonio * 0.8).toFixed(2)),
          },
          {
            ym: '2026-12',
            label: '12/26',
            applied: Number(totalInvestido.toFixed(2)),
            gain: Number(capitalGainTotal.toFixed(2)),
            total: Number(totalPatrimonio.toFixed(2)),
          },
        ]
      : [];

  const curve =
    totalPatrimonio > 0
      ? [
          { label: '10/26', portfolio_pct: Number((rentPctTotal * 0.35).toFixed(2)), cdi_pct: 0.9 },
          { label: '11/26', portfolio_pct: Number((rentPctTotal * 0.7).toFixed(2)), cdi_pct: 1.8 },
          { label: '12/26', portfolio_pct: Number(rentPctTotal.toFixed(2)), cdi_pct: 2.7 },
        ]
      : [];

  return {
    portfolio: { id: port.id, name: port.name },
    summary: {
      patrimonio_total: Number(totalPatrimonio.toFixed(2)),
      valor_investido: Number(totalInvestido.toFixed(2)),
      variacao_pct: Number(varPctTotal.toFixed(2)),
      lucro_total: Number(lucroTotal.toFixed(2)),
      ganho_capital: Number(capitalGainTotal.toFixed(2)),
      dividendos_recebidos: Number(totalProventos.toFixed(2)),
      proventos_12m: Number(totalProventos.toFixed(2)),
      avg_proventos_12m: Number(avgProv.toFixed(2)),
      rentabilidade_12m_pct: Number(rentPctTotal.toFixed(2)),
      rentabilidade_total_pct: Number(rentPctTotal.toFixed(2)),
    },
    positions_meta: {
      best: sortedByProf[0] || null,
      worst: sortedByProf[sortedByProf.length - 1] || null,
      in_profit: inProfit,
      total: rawPositions.length,
      opportunities_count: 0,
      opportunities: [],
    },
    evolution,
    allocation,
    classes,
    proventos_analytics: {
      monthly_bars: monthlyBars,
      annual_bars: totalProventos > 0 ? [{ label: '2026', amount: Number(totalProventos.toFixed(2)) }] : [],
      distribution: provDist,
      list: [...provList].reverse(),
    },
    rentabilidade_analytics: {
      curve,
      matrix:
        totalPatrimonio > 0
          ? [{ year: '2026', months: [], annual: Number(rentPctTotal.toFixed(2)), accumulated: Number(rentPctTotal.toFixed(2)) }]
          : [],
      cdi_total_pct: 2.7,
    },
    analise: {
      overall: rawPositions.length > 0 ? 78 : 0,
      diversification: Math.min(100, rawPositions.length * 22),
      quality: rawPositions.length > 0 ? 90 : 0,
      dividends: totalProventos > 0 ? 80 : 40,
      profitability: rentPctTotal > 0 ? 78 : 50,
      top_gainers: sortedByProf.slice(0, 3),
      top_losers: [...sortedByProf].reverse().slice(0, 3),
      all_items: rawPositions,
    },
    lancamentos: [...txs].reverse(),
    metas: goals,
    isLive: false,
  };
}
