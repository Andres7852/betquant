import { useMemo, useRef, useState } from 'react';
import { Check, Download, Plus, Trash2, TrendingUp, Upload, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BetEntry } from '../types/sports';
import { formatPct } from '../engine/probability';

interface BankrollViewProps {
  bankroll: number;
  setBankroll: (val: number) => void;
  kellyFraction: number;
  setKellyFraction: (val: number) => void;
  bets: BetEntry[];
  onAddManualBet: (bet: Omit<BetEntry, 'id' | 'date' | 'status'>) => void;
  onUpdateStatus: (id: string, status: BetEntry['status']) => void;
  onDeleteBet: (id: string) => void;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => void;
}

export function BankrollView({
  bankroll,
  setBankroll,
  kellyFraction,
  setKellyFraction,
  bets,
  onAddManualBet,
  onUpdateStatus,
  onDeleteBet,
  onExportBackup,
  onImportBackup,
}: BankrollViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [matchLabel, setMatchLabel] = useState('');
  const [leagueName, setLeagueName] = useState('Premier League');
  const [selection, setSelection] = useState('');
  const [odds, setOdds] = useState('1.90');
  const [stake, setStake] = useState('25');

  const settled = useMemo(
    () => bets.filter((b) => b.status === 'won' || b.status === 'lost'),
    [bets]
  );
  const wonCount = bets.filter((b) => b.status === 'won').length;
  const totalStaked = settled.reduce((acc, b) => acc + b.stake, 0);
  const netProfit = settled.reduce((acc, b) => {
    if (b.status === 'won') return acc + b.stake * (b.odds - 1);
    return acc - b.stake;
  }, 0);
  const roi = totalStaked > 0 ? (netProfit / totalStaked) * 100 : 0;
  const currentBank = bankroll + netProfit;

  const equityCurve = useMemo(() => {
    const chrono = [...settled].reverse();
    let running = bankroll;
    const pts = [{ label: 'Inicio', bank: Number(running.toFixed(2)) }];
    chrono.forEach((b, idx) => {
      running += b.status === 'won' ? b.stake * (b.odds - 1) : -b.stake;
      pts.push({ label: `#${idx + 1}`, bank: Number(running.toFixed(2)) });
    });
    return pts;
  }, [settled, bankroll]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchLabel.trim() || !selection.trim()) return;
    const numOdds = parseFloat(odds);
    const numStake = parseFloat(stake);
    if (!Number.isFinite(numOdds) || numOdds <= 1 || !Number.isFinite(numStake) || numStake <= 0) {
      return;
    }
    onAddManualBet({
      matchLabel: matchLabel.trim(),
      leagueName,
      selection: selection.trim(),
      odds: numOdds,
      stake: numStake,
      modelProb: Math.min(0.95, 1 / numOdds),
    });
    setMatchLabel('');
    setSelection('');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Banca (Bankroll)</h1>
          <p className="page-subtitle">
            Controla tu capital, curva de rendimiento y riesgo con criterio de Kelly configurable.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-muted)' }}>Kelly:</label>
            <select
              className="select mono"
              style={{ width: 92 }}
              value={kellyFraction}
              onChange={(e) => setKellyFraction(parseFloat(e.target.value))}
            >
              <option value={0.125}>1/8</option>
              <option value={0.25}>1/4</option>
              <option value={0.5}>1/2</option>
              <option value={1}>Full</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-muted)' }}>Inicial ($):</label>
            <input
              type="number"
              className="input mono"
              style={{ width: 108 }}
              min={10}
              value={bankroll}
              onChange={(e) => setBankroll(Math.max(10, Number(e.target.value) || 0))}
            />
          </div>
          {onExportBackup && (
            <button type="button" className="btn-ghost" onClick={onExportBackup} title="Exportar respaldo JSON">
              <Download size={14} /> Exportar
            </button>
          )}
          {onImportBackup && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void file.text().then((text) => onImportBackup(text));
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="btn-ghost"
                onClick={() => fileInputRef.current?.click()}
                title="Importar respaldo JSON"
              >
                <Upload size={14} /> Importar
              </button>
            </>
          )}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Banca actual</div>
          <div className="kpi-value accent">${currentBank.toFixed(0)}</div>
          <div className="kpi-sub">Inicial ${bankroll.toFixed(0)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Beneficio neto</div>
          <div
            className="kpi-value"
            style={{ color: netProfit >= 0 ? 'var(--accent)' : 'var(--danger)' }}
          >
            {netProfit >= 0 ? '+' : ''}${netProfit.toFixed(2)}
          </div>
          <div className="kpi-sub">{settled.length} apuestas cerradas</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">ROI</div>
          <div
            className="kpi-value"
            style={{ color: roi >= 0 ? 'var(--accent)' : 'var(--danger)' }}
          >
            {roi >= 0 ? '+' : ''}{roi.toFixed(1)}%
          </div>
          <div className="kpi-sub">Sobre ${totalStaked.toFixed(0)} apostados</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Tasa de acierto</div>
          <div className="kpi-value">
            {settled.length > 0 ? formatPct(wonCount / settled.length) : '—'}
          </div>
          <div className="kpi-sub">{wonCount} ganadas</div>
        </div>
      </div>

      {/* Curva de capital */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <TrendingUp size={16} color="var(--accent)" />
          <h3 style={{ fontSize: 15 }}>Evolución de la banca</h3>
        </div>
        {equityCurve.length < 2 ? (
          <p style={{ color: 'var(--fg-muted)', fontSize: 13, padding: '16px 0' }}>
            Marca al menos una apuesta como ganada o perdida para visualizar tu curva de rendimiento.
          </p>
        ) : (
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityCurve} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="bankFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" stroke="#9fb0c7" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#9fb0c7" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#141c2e',
                    border: '1px solid #27344e',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bank"
                  stroke="#3b82f6"
                  strokeWidth={2.2}
                  fill="url(#bankFill)"
                  name="Banca ($)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <form className="panel" style={{ marginBottom: 16 }} onSubmit={handleSubmit}>
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>Registrar apuesta manual</h3>
        <div className="three-col" style={{ marginBottom: 10 }}>
          <div className="field">
            <label>Partido</label>
            <input
              className="input"
              placeholder="Ej: Arsenal vs Liverpool"
              value={matchLabel}
              onChange={(e) => setMatchLabel(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Liga</label>
            <select
              className="select"
              value={leagueName}
              onChange={(e) => setLeagueName(e.target.value)}
            >
              <option>Premier League</option>
              <option>La Liga</option>
              <option>Serie A</option>
              <option>Bundesliga</option>
              <option>Ligue 1</option>
              <option>Primeira Liga</option>
              <option>Pro League</option>
              <option>Brasileirão</option>
              <option>Liga BetPlay</option>
              <option>NBA</option>
            </select>
          </div>
          <div className="field">
            <label>Selección</label>
            <input
              className="input"
              placeholder="Ej: Más de 2.5 goles"
              value={selection}
              onChange={(e) => setSelection(e.target.value)}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="field" style={{ width: 120 }}>
            <label>Cuota</label>
            <input
              className="input mono"
              type="number"
              step="0.01"
              min="1.01"
              value={odds}
              onChange={(e) => setOdds(e.target.value)}
            />
          </div>
          <div className="field" style={{ width: 130 }}>
            <label>Monto ($)</label>
            <input
              className="input mono"
              type="number"
              step="1"
              min="1"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary">
            <Plus size={15} /> Agregar
          </button>
        </div>
      </form>

      <div className="panel">
        <h3 style={{ fontSize: 15, marginBottom: 10 }}>Historial de apuestas ({bets.length})</h3>
        {bets.length === 0 ? (
          <p style={{ color: 'var(--fg-muted)', padding: '18px 0' }}>
            Aún no hay apuestas registradas. Anota cualquiera desde el analizador de partidos, props o el constructor de combinadas.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Partido / Liga</th>
                  <th>Selección</th>
                  <th>Cuota</th>
                  <th>Monto</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {bets.map((b) => (
                  <tr key={b.id}>
                    <td className="mono" style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
                      {b.date}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.matchLabel}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>{b.leagueName}</div>
                    </td>
                    <td>{b.selection}</td>
                    <td className="mono">{b.odds.toFixed(2)}</td>
                    <td className="mono">${b.stake.toFixed(0)}</td>
                    <td>
                      {b.status === 'pending' && <span className="badge badge-ev-neu">Pendiente</span>}
                      {b.status === 'won' && <span className="badge badge-ev-pos">Ganada</span>}
                      {b.status === 'lost' && <span className="badge badge-ev-neg">Perdida</span>}
                      {b.status === 'void' && <span className="badge badge-sport">Nula</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          className="btn-ghost"
                          style={{ padding: '4px 7px' }}
                          title="Marcar ganada"
                          onClick={() => onUpdateStatus(b.id, 'won')}
                        >
                          <Check size={13} color="var(--accent)" />
                        </button>
                        <button
                          className="btn-ghost"
                          style={{ padding: '4px 7px' }}
                          title="Marcar perdida"
                          onClick={() => onUpdateStatus(b.id, 'lost')}
                        >
                          <X size={13} color="var(--danger)" />
                        </button>
                        <button
                          className="btn-ghost"
                          style={{ padding: '4px 7px' }}
                          title="Eliminar"
                          onClick={() => onDeleteBet(b.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
