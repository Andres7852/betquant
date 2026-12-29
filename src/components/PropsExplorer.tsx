import { useMemo, useState } from 'react';
import { Flame, Plus, TrendingUp } from 'lucide-react';
import type { MatchItem, Sport } from '../types/sports';
import { evaluateAllProps } from '../engine/marketEval';
import { fairOdds, formatEv, formatPct } from '../engine/probability';

interface PropsExplorerProps {
  matches: MatchItem[];
  bankroll: number;
  onAddBet: (payload: {
    matchLabel: string;
    leagueName: string;
    selection: string;
    odds: number;
    stake: number;
    modelProb: number;
  }) => void;
  onOpenMatch: (matchId: string) => void;
}

export function PropsExplorer({
  matches,
  bankroll,
  onAddBet,
  onOpenMatch,
}: PropsExplorerProps) {
  const [sportFilter, setSportFilter] = useState<'all' | Sport>('all');
  const [sortBy, setSortBy] = useState<'ev' | 'hitRate'>('ev');

  const allProps = useMemo(() => evaluateAllProps(matches), [matches]);

  const rows = useMemo(() => {
    const filtered =
      sportFilter === 'all' ? allProps : allProps.filter((r) => r.sport === sportFilter);
    return [...filtered].sort((a, b) =>
      sortBy === 'ev' ? b.evPct - a.evPct : b.hitRateLast10 - a.hitRateLast10
    );
  }, [allProps, sportFilter, sortBy]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Rachas y Props de Jugadores</h1>
          <p className="page-subtitle">
            Goleadores, tiros a puerta, puntos, rebotes, asistencias y triples con probabilidad estadística.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn-ghost ${sortBy === 'ev' ? 'active' : ''}`}
            onClick={() => setSortBy('ev')}
          >
            <TrendingUp size={14} /> Mejor EV%
          </button>
          <button
            className={`btn-ghost ${sortBy === 'hitRate' ? 'active' : ''}`}
            onClick={() => setSortBy('hitRate')}
          >
            <Flame size={14} /> Mayor racha
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <button
          className={`chip ${sportFilter === 'all' ? 'active' : ''}`}
          onClick={() => setSportFilter('all')}
        >
          Todos ({allProps.length})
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

      <div className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Jugador / Partido</th>
                <th>Mercado y Racha</th>
                <th>Media</th>
                <th>Acierto L10</th>
                <th>Prob. Modelo</th>
                <th>Cuota</th>
                <th>EV%</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const stake = Math.max(10, Math.round((bankroll * (r.kellyPct || 1)) / 100));
                const badgeClass =
                  r.evPct >= 3 ? 'badge-ev-pos' : r.evPct >= -1.5 ? 'badge-ev-neu' : 'badge-ev-neg';
                return (
                  <tr key={`${r.matchId}-${r.playerName}-${r.statLabel}`}>
                    <td>
                      <button
                        onClick={() => onOpenMatch(r.matchId)}
                        style={{ textAlign: 'left', padding: 0 }}
                      >
                        <div style={{ fontWeight: 600, color: 'var(--fg)' }}>
                          {r.playerName}{' '}
                          <span style={{ color: 'var(--fg-subtle)', fontSize: 11 }}>
                            {r.position}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
                          {r.matchLabel} · {r.leagueName}
                        </div>
                      </button>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{r.statLabel}</div>
                      <div style={{ fontSize: 12, color: 'var(--accent)' }}>{r.streakText}</div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                        {r.confidenceNote}
                      </div>
                    </td>
                    <td className="mono">{r.average.toFixed(2)}</td>
                    <td>
                      <span className="mono">{Math.round(r.hitRateLast10 * 100)}%</span>
                    </td>
                    <td>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {formatPct(r.modelProb)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }} className="mono">
                        justa {fairOdds(r.modelProb)}
                      </div>
                    </td>
                    <td>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {r.oddsOver.toFixed(2)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{r.bookmaker}</div>
                    </td>
                    <td>
                      <span className={`badge ${badgeClass}`}>{formatEv(r.evPct)}</span>
                    </td>
                    <td>
                      <button
                        className="btn-ghost"
                        title="Agregar a banca"
                        onClick={() =>
                          onAddBet({
                            matchLabel: r.matchLabel,
                            leagueName: r.leagueName,
                            selection: `${r.playerName} · ${r.statLabel}`,
                            odds: r.oddsOver,
                            stake,
                            modelProb: r.modelProb,
                          })
                        }
                      >
                        <Plus size={14} /> Anotar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
