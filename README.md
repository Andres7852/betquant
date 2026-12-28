# BetQuant — Probabilidades, Simulaciones y Valor (+EV)

App web responsiva e instalable (**PWA**) en modo oscuro para PC y celular, enfocada en **Fútbol** (Top 5 Europa, Portugal, Bélgica, Brasil y Colombia) y **NBA**.

## Qué incluye
- **Motor Monte Carlo (5.000 / 10.000 / 25.000 corridas)** + escenarios **Normal**, **Idóneo** y **Adverso**.
- **Controles What-If en vivo:** ajusta ataque local/visitante, ritmo/tempo y ventaja local y mira cómo cambian probabilidades, gráficas y EV% al instante.
- **Matriz Dixon-Coles (5×5 heatmap):** probabilidades de marcadores exactos en fútbol junto con proyección de córners, Over/Under, BTTS y Hándicap asiático.
- **NBA completo:** Moneyline, Spread/Hándicap, Total de puntos, distribución de márgenes y props por jugador (PTS, REB, AST, 3PM).
- **Constructor de Combinadas (Parlay Builder):** botón flotante que calcula cuota combinada, probabilidad conjunta real, EV% y stake sugerido de Kelly.
- **Buscador, filtros y ordenamiento:** busca por equipo, liga o jugador, filtra solo **+EV (≥3%)** y ordena por valor o probabilidad.
- **Creador de partidos manuales:** ingresa cualquier partido del mundo con sus cuotas y parámetros y simúlalo al instante.
- **Gestión de banca (Bankroll):** curva de rendimiento (equity chart), selector de fracción de Kelly (`1/8`, `1/4`, `1/2`, `Full`), ROI, acierto e historial persistente.
- **Sincronización diaria gratis (\$0) con GitHub Actions:** incluye `.github/workflows/sync-odds.yml` y `scripts/sync-data.mjs`.

## Ejecutar en local
```bash
npm install
npm run dev
```

## Publicar gratis 24/7 (sin encender tu PC)
1. Importa este repositorio en **Vercel** o **Cloudflare Pages** (plan gratuito).
2. Comando build: `npm run build` · Carpeta salida: `dist`.
3. (Opcional) Para cuotas reales diarias automáticas, agrega el secret `THE_ODDS_API_KEY` en **GitHub → Settings → Secrets and variables → Actions**.
4. Abre la URL en tu celular y pulsa **Instalar aplicación / Añadir a pantalla de inicio**.
