import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Dices,
  Flame,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type {
  ApiKeysConfig,
  BetEntry,
  LeagueId,
  MatchItem,
  ParlayLeg,
} from './types/sports';
import { LEAGUES } from './data/demoMatches';
import {
  loadApiKeys,
  loadMatchesWithFallback,
  saveApiKeys,
} from './services/apiAdapters';
import { runMatchSimulation } from './engine/monteCarlo';
import { evaluateAllProps, evaluateMatchMarkets } from './engine/marketEval';
import {
  buildBackupPayload,
  downloadBackupJson,
  parseBackupJson,
} from './services/cloudSync';
import { formatEv, formatPct } from './engine/probability';
import { formatKickoffLocal } from './utils/time';
import { MatchDetail } from './components/MatchDetail';
import { PropsExplorer } from './components/PropsExplorer';
import { BankrollView } from './components/BankrollView';
import { SettingsView } from './components/SettingsView';
import { ParlayDrawer } from './components/ParlayDrawer';
import { CustomMatchModal } from './components/CustomMatchModal';
import { PicksHub } from './components/PicksHub';

type NavTab = 'dashboard' | 'picks' | 'simulator' | 'props' | 'bankroll' | 'settings';

const BANKROLL_STORAGE = 'betquant_bankroll_v1';
const KELLY_STORAGE = 'betquant_kelly_v1';
const BETS_STORAGE = 'betquant_bets_v1';
const CUSTOM_MATCHES_STORAGE = 'betquant_custom_matches_v1';

export default function App() {
  const [tab, setTab] = useState<NavTab>('dashboard');
  const [selectedLeague, setSelectedLeague] = useState<LeagueId | 'all'>('all');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyValue, setOnlyValue] = useState(false);
  const [onlyLive, setOnlyLive] = useState(false);
  const [sortBy, setSortBy] = useState<'ev' | 'prob'>('ev');
  const [showCustomModal, setShowCustomModal] = useState(false);

  const [apiKeys, setApiKeys] = useState<ApiKeysConfig>(() => loadApiKeys());
  const [remoteMatches, setRemoteMatches] = useState<MatchItem[]>([]);
  const [customMatches, setCustomMatches] = useState<MatchItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_MATCHES_STORAGE);
      return raw ? (JSON.parse(raw) as MatchItem[]) : [];
    } catch {
      return [];
    }
  });
  const [dataMode, setDataMode] = useState<'demo' | 'live'>('live');
  const [sourceNote, setSourceNote] = useState('Obteniendo partidos reales en vivo...');
  const [refreshing, setRefreshing] = useState(false);

  const [bankroll, setBankroll] = useState<number>(() => {
    const saved = Number(localStorage.getItem(BANKROLL_STORAGE));
    return Number.isFinite(saved) && saved > 0 ? saved : 500;
  });

  const [kellyFraction, setKellyFraction] = useState<number>(() => {
    const saved = Number(localStorage.getItem(KELLY_STORAGE));
    return Number.isFinite(saved) && saved > 0 ? saved : 0.25;
  });

  const [bets, setBets] = useState<BetEntry[]>(() => {
    try {
      const raw = localStorage.getItem(BETS_STORAGE);
      return raw ? (JSON.parse(raw) as BetEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [parlayLegs, setParlayLegs] = useState<ParlayLeg[]>([]);
  const [parlayOpen, setParlayOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    localStorage.setItem(BANKROLL_STORAGE, String(bankroll));
  }, [bankroll]);

  useEffect(() => {
    localStorage.setItem(KELLY_STORAGE, String(kellyFraction));
  }, [kellyFraction]);

  useEffect(() => {
    localStorage.setItem(BETS_STORAGE, JSON.stringify(bets));
  }, [bets]);

  useEffect(() => {
    localStorage.setItem(CUSTOM_MATCHES_STORAGE, JSON.stringify(customMatches));
  }, [customMatches]);

  const refreshData = async (keysToUse: ApiKeysConfig, force = false) => {
    setRefreshing(true);
    try {
      const result = await loadMatchesWithFallback(keysToUse, force);
      setRemoteMatches(result.matches);
      setDataMode(result.mode);
      setSourceNote(result.note);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void refreshData(apiKeys);
    // Auto-actualización cada 60s para mantener marcadores en vivo y horarios al día
    const timer = window.setInterval(() => {
      void refreshData(apiKeys, true);
    }, 60_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const matches = useMemo(
    () => [...customMatches, ...remoteMatches],
    [customMatches, remoteMatches]
  );

  const enrichedMatches = useMemo(() => {
    return matches.map((match) => {
      const sim = runMatchSimulation(match, 'normal', 6000);
      const evals = evaluateMatchMarkets(match, sim);
      const best = [...evals].sort((a, b) => b.evPct - a.evPct)[0];
      const maxWinProb =
        sim.sport === 'football'
          ? Math.max(sim.homeWin, sim.draw, sim.awayWin)
          : Math.max(sim.homeWin, sim.awayWin);
      return { match, sim, best, maxWinProb };
    });
  }, [matches]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedMatches.filter(({ match, best }) => {
      if (selectedLeague !== 'all' && match.leagueId !== selectedLeague) return false;
      if (onlyLive && match.matchStatus !== 'live') return false;
      if (onlyValue && (!best || best.evPct < 3)) return false;
      if (q) {
        const hay = `${match.homeTeam} ${match.awayTeam} ${match.leagueName} ${match.country} ${match.playerProps
          .map((p) => p.name)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === 'ev'
        ? (b.best?.evPct ?? -999) - (a.best?.evPct ?? -999)
        : b.maxWinProb - a.maxWinProb
    );
  }, [enrichedMatches, selectedLeague, onlyLive, onlyValue, searchQuery, sortBy]);

  const topEvCount = useMemo(
    () => enrichedMatches.filter((m) => m.best && m.best.evPct >= 3).length,
    [enrichedMatches]
  );

  const topProp = useMemo(() => evaluateAllProps(matches)[0], [matches]);

  const activeMatch = useMemo(() => {
    if (selectedMatchId) {
      return matches.find((m) => m.id === selectedMatchId) ?? null;
    }
    return matches[0] ?? null;
  }, [matches, selectedMatchId]);

  const addBet = (payload: {
    matchLabel: string;
    leagueName: string;
    selection: string;
    odds: number;
    stake: number;
    modelProb: number;
  }) => {
    const entry: BetEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString().slice(0, 10),
      status: 'pending',
      ...payload,
    };
    setBets((prev) => [entry, ...prev]);
    showToast(`Anotada en banca: ${payload.selection}`);
  };

  const addParlayLeg = (leg: ParlayLeg) => {
    setParlayLegs((prev) => {
      if (prev.some((l) => l.id === leg.id)) {
        showToast('Ya está en la combinada');
        return prev;
      }
      showToast(`Sumada a combinada: ${leg.selection}`);
      return [...prev, leg];
    });
  };

  const openMatch = (matchId: string) => {
    setSelectedMatchId(matchId);
    setTab('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { id: NavTab; label: string; short: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Partidos & Valor', short: 'Inicio', icon: LayoutDashboard },
    { id: 'picks', label: 'Picks / Talón', short: 'Picks', icon: ShieldCheck },
    { id: 'simulator', label: 'Simulador', short: 'Simular', icon: Dices },
    { id: 'props', label: 'Rachas & Props', short: 'Props', icon: Flame },
    { id: 'bankroll', label: 'Banca (Kelly)', short: 'Banca', icon: Wallet },
    { id: 'settings', label: 'APIs Gratis', short: 'APIs', icon: Settings },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={18} />
          </div>
          <div>
            <div className="brand-title">BetQuant</div>
            <div className="brand-sub">Fútbol · NBA · Monte Carlo</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>
            <span className={`status-dot ${dataMode === 'live' ? 'live' : ''}`} />
            {dataMode === 'live' ? 'API en vivo' : 'Modo Demo ($0)'}
          </div>
          <p style={{ marginTop: 6, color: 'var(--fg-subtle)', lineHeight: 1.35 }}>
            Analítica probabilística. Apuesta con responsabilidad.
          </p>
        </div>
      </aside>

      <main className="main-area">
        {tab === 'dashboard' && (
          <div>
            <div className="page-header">
              <div>
                <h1 className="page-title">Radar de Probabilidades y Valor</h1>
                <p className="page-subtitle">
                  Grandes ligas de Europa, Portugal, Bélgica, Brasil, Colombia y NBA · {sourceNote}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="btn-ghost"
                  onClick={() => {
                    void refreshData(apiKeys, true);
                    showToast('Actualizando partidos y scores en vivo...');
                  }}
                >
                  <RefreshCw size={14} /> {refreshing ? 'Actualizando...' : 'Actualizar'}
                </button>
                <button className="btn-ghost" onClick={() => setShowCustomModal(true)}>
                  <Plus size={15} /> Partido manual
                </button>
                <button
                  className="btn-primary"
                  onClick={() => {
                    if (activeMatch) openMatch(activeMatch.id);
                  }}
                >
                  <Dices size={15} /> Simular partido
                </button>
              </div>
            </div>

            <div className="metric-strip">
              <div className="metric-cell">
                <div className="metric-label">Partidos vigentes</div>
                <div className="metric-val">{matches.length}</div>
                <div className="metric-meta">9 ligas fútbol + NBA</div>
              </div>
              <div className="metric-cell">
                <div className="metric-label">Señales +EV (≥3%)</div>
                <div className="metric-val accent">{topEvCount}</div>
                <div className="metric-meta">Cuota real vs. modelo</div>
              </div>
              <div className="metric-cell">
                <div className="metric-label">Top Player Prop</div>
                <div className="metric-val" style={{ fontSize: 15 }}>
                  {topProp ? topProp.playerName : '—'}
                </div>
                <div className="metric-meta mono" style={{ color: 'var(--accent-text)' }}>
                  {topProp ? `${formatEv(topProp.evPct)} · ${topProp.statLabel}` : 'Sin props hoy'}
                </div>
              </div>
              <div className="metric-cell">
                <div className="metric-label">Banca activa</div>
                <div className="metric-val">${bankroll.toFixed(0)}</div>
                <div className="metric-meta">
                  {bets.length} reg. · Kelly {kellyFraction === 1 ? 'Full' : `1/${Math.round(1 / kellyFraction)}`}
                </div>
              </div>
            </div>

            {/* Buscador + ordenamiento + filtro solo +EV */}
            <div className="search-row">
              <div className="search-box">
                <Search size={15} />
                <input
                  className="input"
                  placeholder="Buscar equipo, liga o jugador (ej: Nacional, NBA, Kane, Jokić)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                className={`btn-ghost ${onlyLive ? 'active' : ''}`}
                onClick={() => setOnlyLive((v) => !v)}
              >
                <span className="live-dot" /> Solo EN VIVO
              </button>
              <button
                className={`btn-ghost ${onlyValue ? 'active' : ''}`}
                onClick={() => setOnlyValue((v) => !v)}
              >
                Solo +EV (≥3%)
              </button>
              <select
                className="select"
                style={{ width: 170 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'ev' | 'prob')}
              >
                <option value="ev">Ordenar: Mayor EV%</option>
                <option value="prob">Ordenar: Mayor prob.</option>
              </select>
            </div>

            <div className="filter-bar">
              {LEAGUES.map((lg) => (
                <button
                  key={lg.id}
                  className={`chip ${selectedLeague === lg.id ? 'active' : ''}`}
                  onClick={() => setSelectedLeague(lg.id)}
                >
                  {lg.label}
                </button>
              ))}
            </div>

            {filteredMatches.length === 0 ? (
              <div className="panel" style={{ textAlign: 'center', padding: 32, color: 'var(--fg-muted)' }}>
                No se encontraron partidos con esos filtros. Prueba limpiar la búsqueda o crear un partido manual.
              </div>
            ) : (
              <div className="ledger-wrap">
                <div className="ledger-head">
                  <div>Hora / Liga</div>
                  <div>Partido</div>
                  <div>Prob. Modelo</div>
                  <div>Cuotas (1/X/2)</div>
                  <div>Mejor Pick</div>
                  <div style={{ textAlign: 'right' }}>Edge EV%</div>
                </div>
                {filteredMatches.map(({ match, sim, best }) => {
                  const badgeClass =
                    best && best.evPct >= 3
                      ? 'badge-ev-pos'
                      : best && best.evPct >= -1.5
                      ? 'badge-ev-neu'
                      : 'badge-ev-neg';
                  const mainMarkets = match.markets.filter((m) => m.vigGroup);

                  return (
                    <button
                      key={match.id}
                      className="ledger-row"
                      onClick={() => openMatch(match.id)}
                    >
                      <div className="ledger-time">
                        {match.matchStatus === 'live' ? (
                          <span className="live-pill">
                            <span className="live-dot" /> EN VIVO
                          </span>
                        ) : (
                          <span className="mono" style={{ fontSize: 12, color: 'var(--fg)' }}>
                            {formatKickoffLocal(match.kickoffIso)}
                          </span>
                        )}
                        <span className="ledger-league">{match.leagueName}</span>
                      </div>

                      <div className="ledger-match">
                        <div className="ledger-team-line">
                          <span>{match.homeTeam}</span>
                          {match.liveScore && (
                            <span className="ledger-score">{match.liveScore.home}</span>
                          )}
                        </div>
                        <div className="ledger-team-line" style={{ color: 'var(--fg-muted)', fontWeight: 500 }}>
                          <span>{match.awayTeam}</span>
                          {match.liveScore && (
                            <span className="ledger-score">{match.liveScore.away}</span>
                          )}
                        </div>
                      </div>

                      <div className="ledger-probs">
                        <div className="ledger-prob-nums">
                          <span style={{ color: 'var(--accent-text)' }}>{formatPct(sim.homeWin, 0)}</span>
                          {sim.sport === 'football' && <span>{formatPct(sim.draw, 0)}</span>}
                          <span style={{ color: 'var(--info)' }}>{formatPct(sim.awayWin, 0)}</span>
                        </div>
                        <div className="prob-bar">
                          <div className="prob-seg-home" style={{ width: `${sim.homeWin * 100}%` }} />
                          {sim.sport === 'football' && (
                            <div className="prob-seg-draw" style={{ width: `${sim.draw * 100}%` }} />
                          )}
                          <div className="prob-seg-away" style={{ width: `${sim.awayWin * 100}%` }} />
                        </div>
                      </div>

                      <div className="ledger-odds">
                        {mainMarkets.slice(0, 3).map((m, idx) => (
                          <div className="odd-box" key={m.id}>
                            <span>{idx === 0 ? '1' : mainMarkets.length === 3 && idx === 1 ? 'X' : '2'}</span>
                            {m.odds.toFixed(2)}
                          </div>
                        ))}
                      </div>

                      <div className="ledger-pick">
                        <strong>{best ? best.option.selection : 'Ver simulación'}</strong>
                        <span>
                          {best ? `${best.option.market} · @${best.option.odds.toFixed(2)}` : match.venue}
                        </span>
                      </div>

                      <div className="ledger-ev">
                        {best && (
                          <span className={`badge ${badgeClass}`}>{formatEv(best.evPct)}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'picks' && (
          <PicksHub
            enrichedMatches={enrichedMatches}
            bankroll={bankroll}
            kellyFraction={kellyFraction}
            onAddBet={addBet}
            onAddParlayLeg={addParlayLeg}
            onOpenMatch={openMatch}
          />
        )}

        {tab === 'simulator' && activeMatch && (
          <MatchDetail
            match={activeMatch}
            bankroll={bankroll}
            kellyFraction={kellyFraction}
            onBack={() => setTab('dashboard')}
            onAddBet={addBet}
            onAddParlayLeg={addParlayLeg}
          />
        )}

        {tab === 'props' && (
          <PropsExplorer
            matches={matches}
            bankroll={bankroll}
            onAddBet={addBet}
            onOpenMatch={openMatch}
          />
        )}

        {tab === 'bankroll' && (
          <BankrollView
            bankroll={bankroll}
            setBankroll={setBankroll}
            kellyFraction={kellyFraction}
            setKellyFraction={setKellyFraction}
            bets={bets}
            onAddManualBet={(bet) => addBet(bet)}
            onUpdateStatus={(id, status) =>
              setBets((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
            }
            onDeleteBet={(id) => setBets((prev) => prev.filter((b) => b.id !== id))}
            onExportBackup={() => {
              const payload = buildBackupPayload({
                bankroll,
                kellyFraction,
                bets,
                customMatches,
              });
              downloadBackupJson(payload);
              showToast('Respaldo JSON descargado');
            }}
            onImportBackup={(rawJson) => {
              try {
                const data = parseBackupJson(rawJson);
                setBankroll(data.bankroll);
                setKellyFraction(data.kellyFraction);
                setBets(data.bets);
                setCustomMatches(data.customMatches);
                showToast(`Respaldo cargado (${data.bets.length} apuestas)`);
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'No se pudo importar el archivo');
              }
            }}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            keys={apiKeys}
            mode={dataMode}
            sourceNote={sourceNote}
            onSaveKeys={(next) => {
              saveApiKeys(next);
              setApiKeys(next);
              void refreshData(next, true);
            }}
            onRefreshLive={() => {
              void refreshData(apiKeys, true);
              showToast('Actualizando datos...');
            }}
          />
        )}
      </main>

      <ParlayDrawer
        legs={parlayLegs}
        open={parlayOpen}
        onToggleOpen={() => setParlayOpen((o) => !o)}
        onRemoveLeg={(id) => setParlayLegs((prev) => prev.filter((l) => l.id !== id))}
        onClear={() => {
          setParlayLegs([]);
          setParlayOpen(false);
        }}
        bankroll={bankroll}
        kellyFraction={kellyFraction}
        onCommitParlay={addBet}
      />

      <CustomMatchModal
        open={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onCreate={(match) => {
          setCustomMatches((prev) => [match, ...prev]);
          openMatch(match.id);
          showToast(`Creado: ${match.homeTeam} vs ${match.awayTeam}`);
        }}
      />

      <nav className="bottom-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`bottom-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 84,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--surface-raised)',
            border: '1px solid oklch(78% 0.16 150 / 0.45)',
            color: 'var(--fg)',
            padding: '9px 15px',
            borderRadius: 999,
            fontSize: 12.5,
            zIndex: 80,
            whiteSpace: 'nowrap',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
