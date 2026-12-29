import { useState } from 'react';
import { RefreshCw, Save, Smartphone } from 'lucide-react';
import type { ApiKeysConfig } from '../types/sports';

interface SettingsViewProps {
  keys: ApiKeysConfig;
  mode: 'demo' | 'live';
  sourceNote: string;
  onSaveKeys: (keys: ApiKeysConfig) => void;
  onRefreshLive: () => void;
}

export function SettingsView({
  keys,
  mode,
  sourceNote,
  onSaveKeys,
  onRefreshLive,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<ApiKeysConfig>(keys);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKeys(draft);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">APIs Gratuitas y App Móvil</h1>
          <p className="page-subtitle">
            Conecta tus llaves gratuitas cuando las obtengas. Se guardan solo en tu navegador.
          </p>
        </div>
        <button className="btn-ghost" onClick={onRefreshLive}>
          <RefreshCw size={14} /> Probar conexión
        </button>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span className={`status-dot ${mode === 'live' ? 'live' : ''}`} />
          <strong>{mode === 'live' ? 'Modo API en vivo' : 'Modo Demo (sin API keys)'}</strong>
        </div>
        <p style={{ color: 'var(--fg-muted)', fontSize: 13 }}>{sourceNote}</p>
      </div>

      <form className="panel" style={{ marginBottom: 16 }} onSubmit={handleSave}>
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>Llaves gratuitas ($0)</h3>
        <div className="two-col" style={{ marginBottom: 14 }}>
          <div className="field">
            <label>The Odds API (cuotas · 500 req/mes gratis)</label>
            <input
              type="password"
              autoComplete="off"
              className="input mono"
              placeholder="Pega tu key de the-odds-api.com"
              value={draft.oddsApiKey}
              onChange={(e) => setDraft({ ...draft, oddsApiKey: e.target.value })}
            />
          </div>
          <div className="field">
            <label>football-data.org (Top 5 Europa + Brasil gratis)</label>
            <input
              type="password"
              autoComplete="off"
              className="input mono"
              placeholder="Pega tu key de football-data.org"
              value={draft.footballDataKey}
              onChange={(e) => setDraft({ ...draft, footballDataKey: e.target.value })}
            />
          </div>
          <div className="field">
            <label>API-Football (Colombia, Bélgica, córners · 100/día)</label>
            <input
              type="password"
              autoComplete="off"
              className="input mono"
              placeholder="Pega tu key de api-football.com"
              value={draft.apiFootballKey}
              onChange={(e) => setDraft({ ...draft, apiFootballKey: e.target.value })}
            />
          </div>
          <div className="field">
            <label>balldontlie (NBA gratis)</label>
            <input
              type="password"
              autoComplete="off"
              className="input mono"
              placeholder="Pega tu key de balldontlie.io"
              value={draft.ballDontLieKey}
              onChange={(e) => setDraft({ ...draft, ballDontLieKey: e.target.value })}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn-primary">
            <Save size={14} /> Guardar configuración
          </button>
          {savedToast && (
            <span style={{ color: 'var(--accent)', fontSize: 12.5 }}>
              Guardado. Recargando fuente de datos...
            </span>
          )}
        </div>
      </form>

      <div className="panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Smartphone size={18} color="var(--accent)" />
          <h3 style={{ fontSize: 15 }}>Instalar como app en celular y PC (24/7 gratis)</h3>
        </div>
        <div className="two-col" style={{ fontSize: 13, color: 'var(--fg-muted)' }}>
          <div>
            <strong style={{ color: 'var(--fg)' }}>En Android / Chrome / Edge:</strong>
            <p style={{ marginTop: 4 }}>
              Abre la URL publicada (Vercel / Cloudflare Pages / Firebase Hosting), toca el menú del navegador y selecciona <em>&quot;Instalar aplicación&quot;</em> o <em>&quot;Añadir a pantalla de inicio&quot;</em>.
            </p>
          </div>
          <div>
            <strong style={{ color: 'var(--fg)' }}>En iPhone (Safari):</strong>
            <p style={{ marginTop: 4 }}>
              Pulsa el botón <em>Compartir</em> → <em>&quot;Añadir a pantalla de inicio&quot;</em>. Funcionará en pantalla completa con icono propio como app nativa.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
