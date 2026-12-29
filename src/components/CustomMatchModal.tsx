import { useEffect, useState } from 'react';
import { Dices, X } from 'lucide-react';
import type { LeagueId, MatchItem, Sport } from '../types/sports';

interface CustomMatchModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (match: MatchItem) => void;
}

export function CustomMatchModal({ open, onClose, onCreate }: CustomMatchModalProps) {
  const [sport, setSport] = useState<Sport>('football');
  const [leagueName, setLeagueName] = useState('Liga Personalizada');
  const [homeTeam, setHomeTeam] = useState('');
  const [awayTeam, setAwayTeam] = useState('');
  const [homeOdds, setHomeOdds] = useState('2.10');
  const [drawOdds, setDrawOdds] = useState('3.40');
  const [awayOdds, setAwayOdds] = useState('3.50');
  // Football inputs
  const [homeXg, setHomeXg] = useState('1.85');
  const [awayXg, setAwayXg] = useState('1.45');
  const [homeElo, setHomeElo] = useState('1800');
  const [awayElo, setAwayElo] = useState('1730');
  // NBA inputs
  const [homeOff, setHomeOff] = useState('117.5');
  const [awayOff, setAwayOff] = useState('114.8');
  const [pace, setPace] = useState('99.5');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hName = homeTeam.trim();
    const aName = awayTeam.trim();
    if (!hName || !aName) return;

    const id = `custom-${Date.now()}`;
    const hO = Math.max(1.05, parseFloat(homeOdds) || 2.0);
    const dO = Math.max(1.1, parseFloat(drawOdds) || 3.4);
    const aO = Math.max(1.05, parseFloat(awayOdds) || 3.2);

    const newMatch: MatchItem = {
      id,
      sport,
      leagueId: (sport === 'nba' ? 'nba' : 'premier-league') as LeagueId,
      leagueName: leagueName.trim() || (sport === 'nba' ? 'NBA' : 'Fútbol'),
      country: 'Manual',
      homeTeam: hName,
      awayTeam: aName,
      kickoffIso: new Date().toISOString(),
      venue: 'Partido personalizado',
      dataSource: 'custom',
      footballStats:
        sport === 'football'
          ? {
              home: {
                attackXg: Math.max(0.4, parseFloat(homeXg) || 1.6),
                defenseXga: 1.05,
                cornersFor: 5.6,
                cornersAgainst: 4.3,
                form: ['W', 'D', 'W', 'W', 'L'],
                elo: parseFloat(homeElo) || 1750,
                injuriesImpact: 0.04,
              },
              away: {
                attackXg: Math.max(0.4, parseFloat(awayXg) || 1.3),
                defenseXga: 1.15,
                cornersFor: 5.0,
                cornersAgainst: 4.7,
                form: ['L', 'W', 'D', 'W', 'D'],
                elo: parseFloat(awayElo) || 1700,
                injuriesImpact: 0.04,
              },
            }
          : undefined,
      nbaStats:
        sport === 'nba'
          ? {
              home: {
                offRating: parseFloat(homeOff) || 116,
                defRating: 112.5,
                pace: parseFloat(pace) || 99.5,
                form: ['W', 'W', 'L', 'W', 'W'],
                restDays: 1,
                injuriesImpact: 0.03,
              },
              away: {
                offRating: parseFloat(awayOff) || 114,
                defRating: 113.5,
                pace: parseFloat(pace) || 99.5,
                form: ['W', 'L', 'W', 'L', 'W'],
                restDays: 1,
                injuriesImpact: 0.03,
              },
            }
          : undefined,
      markets:
        sport === 'football'
          ? [
              { id: `${id}-1`, category: 'main', market: '1X2', selection: hName, odds: hO, bookmaker: 'Manual', vigGroup: '1x2' },
              { id: `${id}-x`, category: 'main', market: '1X2', selection: 'Empate', odds: dO, bookmaker: 'Manual', vigGroup: '1x2' },
              { id: `${id}-2`, category: 'main', market: '1X2', selection: aName, odds: aO, bookmaker: 'Manual', vigGroup: '1x2' },
              { id: `${id}-o25`, category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.9, bookmaker: 'Manual' },
              { id: `${id}-btts`, category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.82, bookmaker: 'Manual' },
              { id: `${id}-c95`, category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.9, bookmaker: 'Manual' },
            ]
          : [
              { id: `${id}-ml1`, category: 'main', market: 'Moneyline', selection: hName, odds: hO, bookmaker: 'Manual', vigGroup: 'ml' },
              { id: `${id}-ml2`, category: 'main', market: 'Moneyline', selection: aName, odds: aO, bookmaker: 'Manual', vigGroup: 'ml' },
              { id: `${id}-tot`, category: 'goals', market: 'Total Puntos', selection: 'Más de 225.5', odds: 1.91, bookmaker: 'Manual' },
              { id: `${id}-spr`, category: 'handicap', market: 'Hándicap (Spread)', selection: `${hName} -3.5`, odds: 1.92, bookmaker: 'Manual' },
            ],
      playerProps: [],
      expertNotes: [
        {
          source: 'Modo Manual',
          tag: 'Táctica',
          lean: 'Parámetros ingresados por ti',
          summary: 'Puedes ajustar ataque, ritmo y ventaja local en los controles What-If del simulador.',
        },
      ],
      keyFactors: ['Partido creado manualmente para simulación instantánea', '10.000 corridas Monte Carlo + matriz Dixon-Coles'],
    };

    onCreate(newMatch);
    setHomeTeam('');
    setAwayTeam('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Simular cualquier partido">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 18 }}>Simular cualquier partido</h2>
            <p style={{ fontSize: 12.5, color: 'var(--fg-muted)' }}>
              Crea un partido de cualquier liga del mundo con tus propios datos y cuotas.
            </p>
          </div>
          <button className="btn-ghost" onClick={onClose} style={{ padding: 6 }} aria-label="Cerrar modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="two-col">
            <div className="field">
              <label>Deporte</label>
              <select className="select" value={sport} onChange={(e) => setSport(e.target.value as Sport)}>
                <option value="football">Fútbol</option>
                <option value="nba">NBA / Básquet</option>
              </select>
            </div>
            <div className="field">
              <label>Liga / Torneo</label>
              <input className="input" value={leagueName} onChange={(e) => setLeagueName(e.target.value)} />
            </div>
          </div>

          <div className="two-col">
            <div className="field">
              <label>Equipo Local</label>
              <input className="input" required placeholder="Ej: Junior" value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)} />
            </div>
            <div className="field">
              <label>Equipo Visitante</label>
              <input className="input" required placeholder="Ej: América de Cali" value={awayTeam} onChange={(e) => setAwayTeam(e.target.value)} />
            </div>
          </div>

          <div className="three-col">
            <div className="field">
              <label>Cuota Local</label>
              <input className="input mono" type="number" step="0.01" min="1.05" value={homeOdds} onChange={(e) => setHomeOdds(e.target.value)} />
            </div>
            {sport === 'football' && (
              <div className="field">
                <label>Cuota Empate</label>
                <input className="input mono" type="number" step="0.01" min="1.05" value={drawOdds} onChange={(e) => setDrawOdds(e.target.value)} />
              </div>
            )}
            <div className="field">
              <label>Cuota Visitante</label>
              <input className="input mono" type="number" step="0.01" min="1.05" value={awayOdds} onChange={(e) => setAwayOdds(e.target.value)} />
            </div>
          </div>

          {sport === 'football' ? (
            <div className="two-col">
              <div className="field">
                <label>xG ataque Local / Elo</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input className="input mono" type="number" step="0.05" value={homeXg} onChange={(e) => setHomeXg(e.target.value)} />
                  <input className="input mono" type="number" step="10" value={homeElo} onChange={(e) => setHomeElo(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label>xG ataque Visita / Elo</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input className="input mono" type="number" step="0.05" value={awayXg} onChange={(e) => setAwayXg(e.target.value)} />
                  <input className="input mono" type="number" step="10" value={awayElo} onChange={(e) => setAwayElo(e.target.value)} />
                </div>
              </div>
            </div>
          ) : (
            <div className="three-col">
              <div className="field">
                <label>Off. Rating Local</label>
                <input className="input mono" type="number" step="0.5" value={homeOff} onChange={(e) => setHomeOff(e.target.value)} />
              </div>
              <div className="field">
                <label>Off. Rating Visita</label>
                <input className="input mono" type="number" step="0.5" value={awayOff} onChange={(e) => setAwayOff(e.target.value)} />
              </div>
              <div className="field">
                <label>Pace (Ritmo)</label>
                <input className="input mono" type="number" step="0.5" value={pace} onChange={(e) => setPace(e.target.value)} />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              <Dices size={15} /> Simular ahora
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
