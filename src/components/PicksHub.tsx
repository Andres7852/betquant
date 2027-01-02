import { useMemo, useState } from 'react';
import { Layers, ListChecks, Plus, Search, ShieldCheck, Target, Zap } from 'lucide-react';
import type { MatchItem, ParlayLeg, SimResult } from '../types/sports';
import { buildStatisticalPicks, type RecommendedPick } from '../engine/marketEval';
import { fairOdds, formatEv, formatPct } from '../engine/probability';

interface PicksHubProps {
  enrichedMatches: Array<{ match: MatchItem; sim: SimResult }>;
  bankroll: number;
  kellyFraction: number;
  onAddBet: (payload: {
    matchLabel: string;
    leagueName: string;
    selection: string;
    odds: number;
    stake: number;
    modelProb: number;
  }) => void;
  onAddParlayLeg: (leg: ParlayLeg) => void;
  onOpenMatch: (matchId: string) => void;
}

type TierKey = 'byMatch' | 'safe' | 'balanced' | 'risky';

const TIER_META: Record<
  TierKey,
  { short: string; title: string; subtitle: string; icon: typeof ShieldCheck; accent: string }
> = {
  byMatch: {
    short: 'Todos los partidos',
    title: 'Talón Completo — Mejor pick de CADA partido',
    subtitle: 'Cubre el 100% de los partidos vigentes de hoy y próximos días con su mejor apuesta estadística.',
    icon: ListChecks,
    accent: 'var(--accent-text)',
  },
  safe: {
    short: 'Conservadora',
    title: 'Alta Probabilidad (Conservadora)',
    subtitle: 'Todos los mercados y props con ≥ 62% de probabilidad estadística.',
    icon: ShieldCheck,
    accent: 'var(--success)',
  },
  balanced: {
    short: 'Valor +EV',
    title: 'Valor Estadístico (+EV)',
    subtitle: 'Todas las selecciones con ventaja matemática frente a la cuota (EV ≥ +2%).',
    icon: Target,
    accent: 'var(--accent-text)',
  },
  risky: {
    short: 'Riesgosa',
    title: 'Riesgosa con Potencial',
    subtitle: 'Todas las cuotas altas (≥ 2.05) con probabilidad ≥ 22% ordenadas por valor.',
    icon: Zap,
    accent: 'var(--warn)',
  },
};

export function PicksHub({
  enrichedMatches,
  bankroll,
  kellyFraction,
  onAddBet,
  onAddParlayLeg,
  onOpenMatch,
}: PicksHubProps) {
  const [tier, setTier] = useState<TierKey>('byMatch');
  const [query, setQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'all' | 'football' | 'nba'>('all');

  const picks = useMemo(() => buildStatisticalPicks(enrichedMatches), [enrichedMatches]);

  const currentList: RecommendedPick[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    return picks[tier].filter((p) => {
      if (sportFilter !== 'all' && p.sport !== sportFilter) return false;
      if (q) {
        const hay = `${p.matchLabel} ${p.leagueName} ${p.market} ${p.selection}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [picks, tier, query, sportFilter]);

  const meta = TIER_META[tier];
  const TierIcon = meta.icon;

  return (
    <div className="picks-hub">
      <div className="page-header">
        <div>
          <h1 className="page-title">Talón Estadístico Completo</h1>
          <p className="page-subtitle">
            {enrichedMatches.length} partidos analizados · {picks.all.length} mercados evaluados en tiempo real. Ninguna apuesta es 100% segura.
          </p>
        </div>
        <span className="badge badge-sport mono">
          Kelly {kellyFraction === 1 ? 'Full' : `1/${Math.round(1 / kellyFraction)}`} · ${bankroll.toFixed(0)}
        </span>
      </div>

      <div className="metric-strip motion-stagger">
        {(['byMatch', 'safe', 'balanced', 'risky'] as TierKey[]).map((key) => {
          const m = TIER_META[key];
          const Icon = m.icon;
          const active = tier === key;
          return (
            <button
              key={key}
              className={`metric-cell tier-tab ${active ? 'active' : ''}`}
              onClick={() => setTier(key)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: m.accent }}>
                <Icon size={14} />
                <span className="metric-label" style={{ color: active ? 'var(--fg)' : 'var(--fg-subtle)' }}>
                  {m.short}
                </span>
              </div>
              <div className="metric-val">{picks[key].length}</div>
              <div className="metric-meta">{m.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className="search-row">
        <div className="search-box">
          <Search size={15} />
          <input
            className="input"
            placeholder="Filtrar partido, liga, jugador o mercado (ej: córners, tarjetas, NBA)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          className={`chip ${sportFilter === 'all' ? 'active' : ''}`}
          onClick={() => setSportFilter('all')}
        >
          Todos
        </button>
        <button
          className={`chip ${sportFilter === 'football' ? 'active' : ''}`}
          onClick={() => setSportFilter('football')}
        >
          Fútbol
        </button>
        <button
          className={`chip ${sportFilter === 'nba' ? 'active' : ''}`}
          onClick={() => setSportFilter('nba')}
        >
          NBA
        </button>
      </div>

      <div className="panel glass-panel" style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
        <TierIcon size={18} color={meta.accent} />
        <div>
          <strong style={{ fontSize: 14 }}>
            {meta.title} ({currentList.length})
          </strong>
          <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>{meta.subtitle}</div>
        </div>
      </div>

      {currentList.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 28, color: 'var(--fg-muted)' }}>
          Sin picks para ese filtro. Prueba cambiar de categoría o limpiar la búsqueda.
        </div>
      ) : (
        <div className="ledger-wrap glass-panel">
          <div className="ledger-head">
            <div>Liga / Nivel</div>
            <div>Partido / Pick para talón</div>
            <div>Prob. Modelo</div>
            <div>Cuota / Justa</div>
            <div>Base Estadística</div>
            <div style={{ textAlign: 'right' }}>Acción</div>
          </div>
          {currentList.map((p, idx) => {
            const stake = Math.max(5, Math.round((bankroll * (p.kellyPct || 1)) / 100));
            const badgeClass =
              p.evPct >= 3 ? 'badge-ev-pos' : p.evPct >= -1.5 ? 'badge-ev-neu' : 'badge-ev-neg';
            const tierColor =
              p.tier === 'safe'
                ? 'var(--success)'
                : p.tier === 'balanced'
                ? 'var(--accent)'
                : 'var(--warn)';
            const tierLabel =
              p.tier === 'safe' ? 'Segura' : p.tier === 'balanced' ? '+EV' : 'Riesgosa';

            return (
              <div
                className="ledger-row row-animate"
                key={`${tier}-${p.id}`}
                style={{ animationDelay: `${Math.min(idx * 22, 320)}ms` }}
              >
                <div className="ledger-time">
                  <span className="badge badge-sport">{p.leagueName}</span>
                  <div style={{ display: 'flex', gap: 4, marginTop: 3, flexWrap: 'wrap' }}>
                    <span
                      className="badge"
                      style={{
                        color: tierColor,
                        border: `1px solid ${tierColor}`,
                        background: 'transparent',
                        fontSize: 10,
                      }}
                    >
                      {tierLabel}
                    </span>
                    <span className={`badge ${badgeClass}`}>{formatEv(p.evPct)}</span>
                  </div>
                </div>

                <button
                  onClick={() => onOpenMatch(p.matchId)}
                  style={{ textAlign: 'left', padding: 0, minWidth: 0 }}
                >
                  <div style={{ fontWeight: 700, color: 'var(--fg)', fontSize: 13.5 }}>
                    {p.market}: {p.selection}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>
                    {p.matchLabel}
                  </div>
                </button>

                <div className="ledger-probs">
                  <div className="ledger-prob-nums">
                    <span style={{ color: 'var(--accent-text)', fontWeight: 700 }}>
                      {formatPct(p.modelProb)}
                    </span>
                    <span style={{ color: 'var(--fg-subtle)' }}>Stake ${stake}</span>
                  </div>
                  <div className="prob-bar">
                    <div
                      className="prob-seg-home bar-grow"
                      style={{
                        width: `${Math.min(100, p.modelProb * 100)}%`,
                        background: tierColor,
                      }}
                    />
                  </div>
                </div>

                <div className="ledger-odds">
                  <div className="odd-box">
                    <span>{p.bookmaker}</span>
                    {p.odds.toFixed(2)}
                  </div>
                  <div className="odd-box">
                    <span>Justa</span>
                    {fairOdds(p.modelProb)}
                  </div>
                </div>

                <div className="ledger-pick">
                  <span>{p.reason}</span>
                </div>

                <div className="ledger-ev" style={{ gap: 5 }}>
                  <button
                    className="btn-ghost"
                    style={{ padding: '5px 8px' }}
                    title="Agregar a combinada"
                    onClick={() =>
                      onAddParlayLeg({
                        id: p.id,
                        matchId: p.matchId,
                        matchLabel: p.matchLabel,
                        leagueName: p.leagueName,
                        selection: `${p.market}: ${p.selection}`,
                        odds: p.odds,
                        modelProb: p.modelProb,
                      })
                    }
                  >
                    <Layers size={13} />
                  </button>
                  <button
                    className="btn-primary"
                    style={{ padding: '5px 9px' }}
                    title="Anotar en banca"
                    onClick={() =>
                      onAddBet({
                        matchLabel: p.matchLabel,
                        leagueName: p.leagueName,
                        selection: `${p.market}: ${p.selection}`,
                        odds: p.odds,
                        stake,
                        modelProb: p.modelProb,
                      })
                    }
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
