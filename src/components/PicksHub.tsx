import { useMemo, useState } from 'react';
import { Layers, Plus, ShieldCheck, Target, Zap } from 'lucide-react';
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

type TierKey = 'safe' | 'balanced' | 'risky';

const TIER_META: Record<
  TierKey,
  { title: string; subtitle: string; icon: typeof ShieldCheck; accent: string }
> = {
  safe: {
    title: 'Alta Probabilidad (Conservadora)',
    subtitle: 'Selecciones ≥ 62% de probabilidad estadística para construir el talón base.',
    icon: ShieldCheck,
    accent: 'var(--success)',
  },
  balanced: {
    title: 'Valor Estadístico (+EV)',
    subtitle: 'Mayor ventaja matemática frente a la cuota publicada (EV ≥ +2%).',
    icon: Target,
    accent: 'var(--accent-text)',
  },
  risky: {
    title: 'Riesgosa con Potencial',
    subtitle: 'Cuotas altas (≥ 2.10) con respaldo estadístico y mayor retorno potencial.',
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
  const [tier, setTier] = useState<TierKey>('safe');

  const picks = useMemo(() => buildStatisticalPicks(enrichedMatches), [enrichedMatches]);
  const currentList: RecommendedPick[] = picks[tier];
  const meta = TIER_META[tier];
  const TierIcon = meta.icon;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Talón Estadístico Recomendado</h1>
          <p className="page-subtitle">
            Ranking automático de apuestas basado en datos reales de ESPN + simulación Monte Carlo. Ninguna apuesta es 100% segura.
          </p>
        </div>
      </div>

      <div className="metric-strip">
        {(['safe', 'balanced', 'risky'] as TierKey[]).map((key) => {
          const m = TIER_META[key];
          const Icon = m.icon;
          const active = tier === key;
          return (
            <button
              key={key}
              className="metric-cell"
              onClick={() => setTier(key)}
              style={{
                textAlign: 'left',
                background: active ? 'var(--accent-dim)' : 'transparent',
                borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: m.accent }}>
                <Icon size={14} />
                <span className="metric-label" style={{ color: active ? 'var(--fg)' : 'var(--fg-subtle)' }}>
                  {key === 'safe' ? 'Conservadora' : key === 'balanced' ? 'Valor +EV' : 'Riesgosa'}
                </span>
              </div>
              <div className="metric-val">{picks[key].length}</div>
              <div className="metric-meta">{m.subtitle}</div>
            </button>
          );
        })}
        <div className="metric-cell">
          <div className="metric-label">Gestión sugerida</div>
          <div className="metric-val accent">
            {kellyFraction === 1 ? 'Full' : `1/${Math.round(1 / kellyFraction)}`}
          </div>
          <div className="metric-meta">Criterio de Kelly sobre ${bankroll.toFixed(0)}</div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
        <TierIcon size={18} color={meta.accent} />
        <div>
          <strong style={{ fontSize: 14 }}>{meta.title}</strong>
          <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>{meta.subtitle}</div>
        </div>
      </div>

      {currentList.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 28, color: 'var(--fg-muted)' }}>
          No hay picks que cumplan este filtro con los partidos vigentes de hoy. Prueba otra categoría o actualiza datos.
        </div>
      ) : (
        <div className="ledger-wrap">
          <div className="ledger-head">
            <div>Liga</div>
            <div>Partido / Pick para talón</div>
            <div>Prob. Modelo</div>
            <div>Cuota / Justa</div>
            <div>Base Estadística</div>
            <div style={{ textAlign: 'right' }}>Acción</div>
          </div>
          {currentList.map((p) => {
            const stake = Math.max(5, Math.round((bankroll * (p.kellyPct || 1)) / 100));
            const badgeClass =
              p.evPct >= 3 ? 'badge-ev-pos' : p.evPct >= -1.5 ? 'badge-ev-neu' : 'badge-ev-neg';
            return (
              <div className="ledger-row" key={p.id}>
                <div className="ledger-time">
                  <span className="badge badge-sport">{p.leagueName}</span>
                  <span className={`badge ${badgeClass}`} style={{ marginTop: 3 }}>
                    {formatEv(p.evPct)}
                  </span>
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
                      className="prob-seg-home"
                      style={{
                        width: `${Math.min(100, p.modelProb * 100)}%`,
                        background:
                          tier === 'safe'
                            ? 'var(--success)'
                            : tier === 'balanced'
                            ? 'var(--accent)'
                            : 'var(--warn)',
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
