import { Layers, Plus, Trash2, X } from 'lucide-react';
import type { ParlayLeg } from '../types/sports';
import {
  expectedValuePct,
  formatEv,
  formatPct,
  kellyStakePct,
} from '../engine/probability';

interface ParlayDrawerProps {
  legs: ParlayLeg[];
  open: boolean;
  onToggleOpen: () => void;
  onRemoveLeg: (id: string) => void;
  onClear: () => void;
  bankroll: number;
  kellyFraction: number;
  onCommitParlay: (payload: {
    matchLabel: string;
    leagueName: string;
    selection: string;
    odds: number;
    stake: number;
    modelProb: number;
  }) => void;
}

export function ParlayDrawer({
  legs,
  open,
  onToggleOpen,
  onRemoveLeg,
  onClear,
  bankroll,
  kellyFraction,
  onCommitParlay,
}: ParlayDrawerProps) {
  if (legs.length === 0) return null;

  const combinedOdds = legs.reduce((acc, l) => acc * l.odds, 1);
  const combinedProb = legs.reduce((acc, l) => acc * l.modelProb, 1);
  const evPct = expectedValuePct(combinedProb, combinedOdds);
  const kPct = kellyStakePct(combinedProb, combinedOdds, kellyFraction, 4);
  const suggestedStake = Math.max(5, Math.round((bankroll * (kPct || 0.75)) / 100));

  const badgeClass =
    evPct >= 3 ? 'badge-ev-pos' : evPct >= -1.5 ? 'badge-ev-neu' : 'badge-ev-neg';

  const handleCommit = () => {
    onCommitParlay({
      matchLabel: `Combinada (${legs.length} selecciones)`,
      leagueName: 'Parlay Multi-Liga',
      selection: legs.map((l) => l.selection).join(' + '),
      odds: Number(combinedOdds.toFixed(2)),
      stake: suggestedStake,
      modelProb: combinedProb,
    });
    onClear();
  };

  return (
    <div className="parlay-anchor">
      {!open ? (
        <button className="parlay-fab" onClick={onToggleOpen}>
          <Layers size={16} />
          <span>Combinada ({legs.length})</span>
          <span className="mono" style={{ fontWeight: 700 }}>
            @{combinedOdds.toFixed(2)}
          </span>
        </button>
      ) : (
        <div className="parlay-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Layers size={16} color="var(--accent)" />
              <strong style={{ fontSize: 14 }}>Constructor de Combinada ({legs.length})</strong>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="btn-ghost" style={{ padding: '4px 7px' }} onClick={onClear} title="Vaciar">
                <Trash2 size={13} />
              </button>
              <button className="btn-ghost" style={{ padding: '4px 7px' }} onClick={onToggleOpen} title="Minimizar">
                <X size={13} />
              </button>
            </div>
          </div>

          <div className="parlay-legs">
            {legs.map((leg) => (
              <div className="parlay-leg" key={leg.id}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {leg.selection}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                    {leg.matchLabel} · Prob {formatPct(leg.modelProb)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                    @{leg.odds.toFixed(2)}
                  </span>
                  <button onClick={() => onRemoveLeg(leg.id)} style={{ color: 'var(--fg-subtle)', padding: 2 }}>
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="parlay-summary">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ color: 'var(--fg-muted)' }}>Cuota total</span>
              <strong className="mono">@{combinedOdds.toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ color: 'var(--fg-muted)' }}>Prob. conjunta real</span>
              <strong className="mono">{formatPct(combinedProb)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, alignItems: 'center' }}>
              <span style={{ color: 'var(--fg-muted)' }}>Valor Esperado (EV)</span>
              <span className={`badge ${badgeClass}`}>{formatEv(evPct)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--fg-muted)' }}>Stake Kelly sugerido</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>${suggestedStake}</span>
            </div>
            <p style={{ fontSize: 10.5, color: 'var(--fg-subtle)', lineHeight: 1.3 }}>
              Nota: asume eventos independientes. Evita combinar selecciones correlacionadas del mismo partido.
            </p>
            <button className="btn-primary" style={{ justifyContent: 'center', marginTop: 2 }} onClick={handleCommit}>
              <Plus size={14} /> Registrar combinada en banca
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
