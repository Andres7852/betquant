import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Dices,
  Flame,
  Layers,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  MatchItem,
  ParlayLeg,
  ScenarioMode,
  SimulationOverrides,
} from '../types/sports';
import { DEFAULT_OVERRIDES } from '../types/sports';
import { runMatchSimulation } from '../engine/monteCarlo';
import { evaluateMatchMarkets } from '../engine/marketEval';
import {
  expectedValuePct,
  fairOdds,
  formatEv,
  formatPct,
  propOverProbability,
} from '../engine/probability';
import { formatKickoffLocal } from '../utils/time';

interface MatchDetailProps {
  match: MatchItem;
  bankroll: number;
  kellyFraction: number;
  onBack: () => void;
  onAddBet: (payload: {
    matchLabel: string;
    leagueName: string;
    selection: string;
    odds: number;
    stake: number;
    modelProb: number;
  }) => void;
  onAddParlayLeg: (leg: ParlayLeg) => void;
}

const SCENARIO_LABELS: Record<ScenarioMode, { label: string; desc: string }> = {
  normal: {
    label: 'Normal',
    desc: 'Condiciones estándar según xG / Net Rating reciente y bajas actuales.',
  },
  ideal: {
    label: 'Idóneo',
    desc: 'Ritmo alto, plantillas a pleno rendimiento y mayor producción ofensiva.',
  },
  adverse: {
    label: 'Adverso',
    desc: 'Partido trabado, mayor impacto de bajas y menor eficiencia ofensiva.',
  },
};

export function MatchDetail({
  match,
  bankroll,
  onBack,
  onAddBet,
  onAddParlayLeg,
}: MatchDetailProps) {
  const [scenario, setScenario] = useState<ScenarioMode>('normal');
  const [runs, setRuns] = useState<number>(10000);
  const [seedOffset, setSeedOffset] = useState(0);
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [overrides, setOverrides] = useState<SimulationOverrides>(DEFAULT_OVERRIDES);

  const sim = useMemo(
    () => runMatchSimulation(match, scenario, runs, seedOffset, overrides),
    [match, scenario, runs, seedOffset, overrides]
  );

  const evaluated = useMemo(
    () => evaluateMatchMarkets(match, sim),
    [match, sim]
  );

  const matchLabel = `${match.homeTeam} vs ${match.awayTeam}`;

  const chartData =
    sim.sport === 'football'
      ? sim.totalGoalsDist.map((b) => ({
          name: `${b.label} g`,
          pct: Number((b.probability * 100).toFixed(1)),
        }))
      : sim.totalPtsDist.map((b) => ({
          name: b.label,
          pct: Number((b.probability * 100).toFixed(1)),
        }));

  const isModified =
    overrides.homeAttackMult !== 1 ||
    overrides.awayAttackMult !== 1 ||
    overrides.tempoMult !== 1 ||
    overrides.homeEdgeMult !== 1;

  // Escala de color para el heatmap Dixon-Coles
  const maxMatrixVal =
    sim.sport === 'football'
      ? Math.max(...sim.scoreMatrix.flat(), 0.01)
      : 0.01;

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            className="btn-ghost"
            onClick={onBack}
            style={{ marginBottom: 10 }}
          >
            <ArrowLeft size={14} /> Volver a partidos
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span className="badge badge-sport">{match.leagueName}</span>
            {match.matchStatus === 'live' ? (
              <span className="live-pill">
                <span className="live-dot" /> EN VIVO
              </span>
            ) : (
              <span className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>
                {formatKickoffLocal(match.kickoffIso)}
              </span>
            )}
            <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
              {match.venue} · {match.country}
            </span>
            {match.dataSource === 'custom' && (
              <span className="badge badge-ev-neu">Manual</span>
            )}
          </div>
          <h1 className="page-title">{matchLabel}</h1>
          <p className="page-subtitle">{SCENARIO_LABELS[scenario].desc}</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <div className="scenario-tabs" role="tablist">
            {(['normal', 'ideal', 'adverse'] as ScenarioMode[]).map((mode) => (
              <button
                key={mode}
                className={`scenario-tab ${scenario === mode ? 'active' : ''}`}
                onClick={() => setScenario(mode)}
              >
                {SCENARIO_LABELS[mode].label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              className={`btn-ghost ${showWhatIf || isModified ? 'active' : ''}`}
              onClick={() => setShowWhatIf((v) => !v)}
            >
              <SlidersHorizontal size={14} /> What-If {isModified ? '•' : ''}
            </button>
            <select
              className="select mono"
              style={{ width: 108, padding: '6px 8px', fontSize: 12 }}
              value={runs}
              onChange={(e) => setRuns(Number(e.target.value))}
            >
              <option value={5000}>5k sim.</option>
              <option value={10000}>10k sim.</option>
              <option value={25000}>25k sim.</option>
              <option value={50000}>50k sim.</option>
              <option value={100000}>100k sim.</option>
            </select>
            <button
              className="btn-ghost"
              onClick={() => setSeedOffset((s) => s + 1)}
            >
              <Dices size={14} /> Re-simular
            </button>
          </div>
        </div>
      </div>

      {/* Panel What-If interactivo */}
      {showWhatIf && (
        <div className="panel" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <strong style={{ fontSize: 14 }}>
              Ajustes en vivo (What-If) — recalcula probabilidades y EV al instante
            </strong>
            <button
              className="btn-ghost"
              onClick={() => setOverrides(DEFAULT_OVERRIDES)}
            >
              <RotateCcw size={13} /> Resetear
            </button>
          </div>
          <div className="four-col">
            <div className="slider-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--fg-muted)' }}>Ataque {match.homeTeam}</span>
                <span className="mono">{Math.round(overrides.homeAttackMult * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.35"
                step="0.01"
                value={overrides.homeAttackMult}
                onChange={(e) =>
                  setOverrides({ ...overrides, homeAttackMult: parseFloat(e.target.value) })
                }
              />
            </div>
            <div className="slider-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--fg-muted)' }}>Ataque {match.awayTeam}</span>
                <span className="mono">{Math.round(overrides.awayAttackMult * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.35"
                step="0.01"
                value={overrides.awayAttackMult}
                onChange={(e) =>
                  setOverrides({ ...overrides, awayAttackMult: parseFloat(e.target.value) })
                }
              />
            </div>
            <div className="slider-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--fg-muted)' }}>Ritmo / Tempo</span>
                <span className="mono">{Math.round(overrides.tempoMult * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.25"
                step="0.01"
                value={overrides.tempoMult}
                onChange={(e) =>
                  setOverrides({ ...overrides, tempoMult: parseFloat(e.target.value) })
                }
              />
            </div>
            <div className="slider-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--fg-muted)' }}>Ventaja local</span>
                <span className="mono">{Math.round(overrides.homeEdgeMult * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.85"
                max="1.2"
                step="0.01"
                value={overrides.homeEdgeMult}
                onChange={(e) =>
                  setOverrides({ ...overrides, homeEdgeMult: parseFloat(e.target.value) })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Marcador en vivo si el partido está en curso */}
      {match.liveScore && (
        <div className="scoreboard-banner">
          <div style={{ fontWeight: 700, fontSize: 16 }}>{match.homeTeam}</div>
          <div style={{ textAlign: 'center' }}>
            <span className="live-pill" style={{ marginBottom: 4 }}>
              <span className="live-dot" /> {match.liveScore.clock ?? 'EN VIVO'}
            </span>
            <div className="scoreboard-score">
              {match.liveScore.home} - {match.liveScore.away}
            </div>
          </div>
          <div style={{ fontWeight: 700, fontSize: 16, textAlign: 'right' }}>{match.awayTeam}</div>
        </div>
      )}

      {/* KPIs principales de la simulación */}
      {sim.sport === 'football' ? (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Victoria {match.homeTeam}</div>
            <div className="kpi-value accent">{formatPct(sim.homeWin)}</div>
            <div className="kpi-sub mono">xG sim: {sim.avgHomeGoals.toFixed(2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Empate</div>
            <div className="kpi-value">{formatPct(sim.draw)}</div>
            <div className="kpi-sub mono">Cuota justa: {fairOdds(sim.draw)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Victoria {match.awayTeam}</div>
            <div className="kpi-value" style={{ color: 'var(--info)' }}>
              {formatPct(sim.awayWin)}
            </div>
            <div className="kpi-sub mono">xG sim: {sim.avgAwayGoals.toFixed(2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Córners / Tarj. / Faltas</div>
            <div className="kpi-value">{sim.avgTotalCorners.toFixed(1)}</div>
            <div className="kpi-sub mono">
              Amar.: {sim.avgTotalCards.toFixed(1)} · Faltas: {sim.avgTotalFouls.toFixed(1)}
            </div>
          </div>
        </div>
      ) : (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Victoria {match.homeTeam}</div>
            <div className="kpi-value accent">{formatPct(sim.homeWin)}</div>
            <div className="kpi-sub mono">Pts sim: {sim.avgHomePts.toFixed(1)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Victoria {match.awayTeam}</div>
            <div className="kpi-value" style={{ color: 'var(--info)' }}>
              {formatPct(sim.awayWin)}
            </div>
            <div className="kpi-sub mono">Pts sim: {sim.avgAwayPts.toFixed(1)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Puntos Sim.</div>
            <div className="kpi-value">{sim.avgTotalPts.toFixed(1)}</div>
            <div className="kpi-sub mono">
              Over {sim.totalLine}: {formatPct(sim.overLineProb)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Margen Proyectado</div>
            <div className="kpi-value">
              {sim.spreadHome >= 0 ? '+' : ''}
              {sim.spreadHome.toFixed(1)}
            </div>
            <div className="kpi-sub mono">
              Cubre {sim.spreadLine}: {formatPct(sim.homeCoverProb)}
            </div>
          </div>
        </div>
      )}

      {/* Gráfica de simulación + Marcadores / Heatmap Dixon-Coles */}
      <div className="detail-grid">
        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 15 }}>
                {sim.sport === 'football'
                  ? `Distribución de goles (${runs.toLocaleString()} sim.)`
                  : `Distribución de puntos (${runs.toLocaleString()} sim.)`}
              </h3>
            </div>
            <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
              {SCENARIO_LABELS[scenario].label}
            </span>
          </div>
          <div style={{ width: '100%', height: 225 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#7b8798" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#7b8798" fontSize={11} tickLine={false} axisLine={false} unit="%" />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    background: '#171d26',
                    border: '1px solid #2b3444',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="pct" fill="#3b82f6" radius={[5, 5, 0, 0]} name="Probabilidad (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} color="var(--accent)" />
            <h3 style={{ fontSize: 15 }}>
              {sim.sport === 'football'
                ? 'Matriz Dixon-Coles (Local × Visita)'
                : 'Rango de diferencia (margen)'}
            </h3>
          </div>

          {sim.sport === 'football' ? (
            <div className="heatmap-wrap">
              <div className="heatmap-grid">
                <div className="hm-corner">L\V</div>
                {[0, 1, 2, 3, 4].map((a) => (
                  <div className="hm-head mono" key={`h-${a}`}>{a}</div>
                ))}
                {sim.scoreMatrix.map((row, h) => (
                  <>
                    <div className="hm-head mono" key={`r-${h}`}>{h}</div>
                    {row.map((prob, a) => {
                      const intensity = Math.min(1, prob / maxMatrixVal);
                      return (
                        <div
                          className="hm-cell mono"
                          key={`${h}-${a}`}
                          title={`${match.homeTeam} ${h}-${a} ${match.awayTeam}: ${formatPct(prob)}`}
                          style={{
                            background: `rgba(59, 130, 246, ${(0.08 + intensity * 0.62).toFixed(2)})`,
                            color: intensity > 0.55 ? '#ffffff' : 'var(--fg)',
                          }}
                        >
                          {(prob * 100).toFixed(1)}%
                        </div>
                      );
                    })}
                  </>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 10 }}>
                <div className="note-card" style={{ padding: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>Over 1.5</span>
                  <strong className="mono">{formatPct(sim.over15)}</strong>
                </div>
                <div className="note-card" style={{ padding: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>Over 2.5</span>
                  <strong className="mono">{formatPct(sim.over25)}</strong>
                </div>
                <div className="note-card" style={{ padding: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>Ambos Anotan</span>
                  <strong className="mono">{formatPct(sim.btts)}</strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="score-pill-grid">
              {sim.marginDist.map((b) => (
                <div className="score-pill" key={b.label}>
                  <span className="mono" style={{ fontWeight: 700 }}>{b.label}</span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>
                    {formatPct(b.probability)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {match.footballStats && (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 'auto', fontSize: 12 }}>
              <div>
                <div style={{ color: 'var(--fg-muted)', marginBottom: 4 }}>{match.homeTeam}</div>
                <div className="form-dots">
                  {match.footballStats.home.form.map((f, i) => (
                    <span key={i} className={`form-dot ${f}`}>{f}</span>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: 'var(--fg-muted)', marginBottom: 4 }}>{match.awayTeam}</div>
                <div className="form-dots">
                  {match.footballStats.away.form.map((f, i) => (
                    <span key={i} className={`form-dot ${f}`}>{f}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabla completa de mercados */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, marginBottom: 10 }}>
          Evaluación de mercados y valor esperado (EV%)
        </h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mercado</th>
                <th>Selección</th>
                <th>Cuota</th>
                <th>Prob. Modelo</th>
                <th>Casa (sin vig)</th>
                <th>EV%</th>
                <th>Kelly</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {evaluated.map((ev) => {
                const stake = Math.max(10, Math.round((bankroll * (ev.kellyPct || 1)) / 100));
                const badgeClass =
                  ev.rating === 'value'
                    ? 'badge-ev-pos'
                    : ev.rating === 'fair'
                    ? 'badge-ev-neu'
                    : 'badge-ev-neg';
                return (
                  <tr key={ev.option.id}>
                    <td style={{ color: 'var(--fg-muted)' }}>{ev.option.market}</td>
                    <td style={{ fontWeight: 600 }}>{ev.option.selection}</td>
                    <td>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {ev.option.odds.toFixed(2)}
                      </span>{' '}
                      <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                        {ev.option.bookmaker}
                      </span>
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {formatPct(ev.modelProb)}
                    </td>
                    <td className="mono" style={{ color: 'var(--fg-muted)' }}>
                      {formatPct(ev.impliedProbNoVig)}
                    </td>
                    <td>
                      <span className={`badge ${badgeClass}`}>{formatEv(ev.evPct)}</span>
                    </td>
                    <td className="mono" style={{ color: 'var(--fg-muted)' }}>
                      {ev.kellyPct > 0 ? `${ev.kellyPct.toFixed(1)}% ($${stake})` : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          className="btn-ghost"
                          style={{ padding: '5px 8px' }}
                          title="Sumar a combinada"
                          onClick={() =>
                            onAddParlayLeg({
                              id: ev.option.id,
                              matchId: match.id,
                              matchLabel,
                              leagueName: match.leagueName,
                              selection: `${ev.option.market}: ${ev.option.selection}`,
                              odds: ev.option.odds,
                              modelProb: ev.modelProb,
                            })
                          }
                        >
                          <Layers size={13} />
                        </button>
                        <button
                          className="btn-ghost"
                          style={{ padding: '5px 9px' }}
                          onClick={() =>
                            onAddBet({
                              matchLabel,
                              leagueName: match.leagueName,
                              selection: `${ev.option.market}: ${ev.option.selection}`,
                              odds: ev.option.odds,
                              stake,
                              modelProb: ev.modelProb,
                            })
                          }
                        >
                          <Plus size={13} /> Anotar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Props de jugadores + Análisis táctico/expertos */}
      <div className="two-col">
        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Flame size={16} color="var(--accent)" />
            <h3 style={{ fontSize: 15 }}>Rachas y props destacados</h3>
          </div>
          {match.playerProps.length === 0 ? (
            <p style={{ color: 'var(--fg-muted)', fontSize: 13 }}>
              Sin props individuales cargados para este partido.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {match.playerProps.map((p) => {
                const prob = propOverProbability(
                  p.average,
                  p.stdDev,
                  p.line,
                  p.hitRateLast10,
                  match.sport
                );
                const evPct = expectedValuePct(prob, p.oddsOver);
                return (
                  <div className="note-card" key={p.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>
                        {p.name}{' '}
                        <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                          {p.teamName}
                        </span>
                      </strong>
                      <span
                        className={`badge ${
                          evPct >= 3 ? 'badge-ev-pos' : evPct >= -1.5 ? 'badge-ev-neu' : 'badge-ev-neg'
                        }`}
                      >
                        {formatEv(evPct)}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5 }}>{p.statLabel}</div>
                    <div style={{ fontSize: 12, color: 'var(--accent)' }}>{p.streakText}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--fg-muted)', marginTop: 4 }}>
                      <span className="mono">
                        Prob: {formatPct(prob)} · @{p.oddsOver.toFixed(2)}
                      </span>
                      <button
                        className="btn-ghost"
                        style={{ padding: '4px 8px', fontSize: 11.5 }}
                        onClick={() =>
                          onAddParlayLeg({
                            id: p.id,
                            matchId: match.id,
                            matchLabel,
                            leagueName: match.leagueName,
                            selection: `${p.name} · ${p.statLabel}`,
                            odds: p.oddsOver,
                            modelProb: prob,
                          })
                        }
                      >
                        <Layers size={12} /> Combinada
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel">
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Factores clave y consenso</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            {match.keyFactors.map((f, i) => (
              <div
                key={i}
                style={{
                  fontSize: 13,
                  color: 'var(--fg-muted)',
                  paddingLeft: 10,
                  borderLeft: '2px solid var(--accent)',
                }}
              >
                {f}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {match.expertNotes.map((n, i) => (
              <div className="note-card" key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                  <span style={{ color: 'var(--fg-muted)' }}>{n.source}</span>
                  <span className="badge badge-sport">{n.tag}</span>
                </div>
                <strong style={{ fontSize: 13 }}>{n.lean}</strong>
                <p style={{ fontSize: 12.5, color: 'var(--fg-muted)' }}>{n.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
