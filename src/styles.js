export function getStyles(dark) {
  return `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #root { width: 100%; min-height: 100vh; overflow-x: hidden; }
body {
  font-family: 'Outfit', system-ui, sans-serif;
  font-size: 14px;
  background: ${dark ? "#0F1923" : "#D6E8F5"};
  color: ${dark ? "#D0DCE8" : "#1A2438"};
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  transition: background .3s, color .3s;
}

::-webkit-scrollbar { width: 5px; height: 5px; }
::-webkit-scrollbar-track { background: ${dark ? "#1A2838" : "#E8EFF7"}; }
::-webkit-scrollbar-thumb { background: ${dark ? "#3A5070" : "#B0BEC5"}; border-radius: 3px; }

.db-root { width: 100%; min-height: 100vh; background: ${dark ? "#0F1923" : "#D6E8F5"}; }

.db-admin {
  width: 100%;
  background: ${dark ? "#0A1420" : "#1E2B3A"};
  border-bottom: 1px solid ${dark ? "#1E3048" : "#2D3E52"};
  padding: 8px 20px;
}
.db-admin-inner {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  max-width: 1600px; margin: 0 auto;
}

.db-main {
  max-width: 1600px; margin: 0 auto;
  padding: 24px;
  display: flex; flex-direction: column; gap: 20px;
}

/* ── Top panel ── */
.db-top-panel {
  background: ${dark ? "#131E2C" : "white"};
  border-radius: 16px;
  box-shadow: ${dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)"};
  padding: 28px;
  display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start;
  border: 1px solid ${dark ? "#1E3048" : "#D8E6F2"};
  overflow: visible;
  transition: background .3s, border-color .3s;
}
.db-radar-col {
  display: flex; flex-direction: column; align-items: center;
  gap: 8px; min-width: 240px; flex-shrink: 0;
}
.db-divider {
  width: 1px;
  background: linear-gradient(to bottom, transparent, ${dark ? "#2A3E56" : "#C8D8E8"}, transparent);
  align-self: stretch; flex-shrink: 0;
}
.db-charts-grid {
  flex: 1; min-width: 300px;
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px;
}

/* ── Chart cards ── */
.chart-card {
  background: ${dark ? "linear-gradient(145deg,#162030,#1A2A3C)" : "linear-gradient(145deg,#E8F1FB,#D4E6F4)"};
  border: 1.5px solid ${dark ? "#253545" : "#BDD0E8"};
  border-radius: 14px; padding: 16px 14px 14px;
  display: flex; flex-direction: column; gap: 6px;
  position: relative; overflow: hidden;
  transition: transform .2s, box-shadow .2s;
  min-height: 190px;
}
.chart-card::before {
  content: "";
  position: absolute; inset: 0;
  background-image: radial-gradient(circle, ${dark ? "#2A4060" : "#A8C4E0"}44 1.2px, transparent 1.2px);
  background-size: 16px 16px; pointer-events: none; opacity: .7;
}
.chart-card:hover {
  transform: translateY(-2px);
  box-shadow: ${dark ? "0 8px 24px rgba(0,0,0,.4)" : "0 8px 24px rgba(59,108,183,.13)"};
}
.chart-card-title {
  font-size: 12px; font-weight: 700;
  color: ${dark ? "#B0C8E0" : "#2A3A4E"};
  letter-spacing: .3px; position: relative; z-index: 1;
}

/* ── Table ── */
.db-table-wrap {
  background: ${dark ? "#131E2C" : "white"};
  border-radius: 16px;
  box-shadow: ${dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)"};
  overflow: hidden;
  border: 1px solid ${dark ? "#1E3048" : "#D8E6F2"};
  transition: background .3s;
}
.db-table-controls {
  padding: 14px 20px;
  border-bottom: 2px solid ${dark ? "#1E3048" : "#E8EEF7"};
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  background: ${dark ? "#0F1923" : "#F7FAFE"};
}
.db-table-scroll {
  overflow-x: auto; width: 100%;
  -webkit-overflow-scrolling: touch;
}
.db-table {
  border-collapse: collapse; width: 100%; font-size: 11px; white-space: nowrap;
}
.db-table th {
  border: 1px solid ${dark ? "#1E3048" : "#D0D8E4"}; padding: 6px 8px; vertical-align: middle;
}
.db-table td {
  border: 1px solid ${dark ? "#1A2E44" : "#D8E2EC"}; padding: 6px 8px; vertical-align: middle;
}
.db-table tbody tr:nth-child(odd) td  { background: ${dark ? "#131E2C" : "#FFFFFF"}; }
.db-table tbody tr:nth-child(even) td { background: ${dark ? "#0F1923" : "#F7FAFE"}; }
.db-table tbody tr:hover td { background: ${dark ? "#1A2E44" : "#EAF0F8"} !important; cursor: pointer; }

.db-entity-cell {
  position: sticky; left: 0; z-index: 5;
  background: ${dark ? "#131E2C" : "white"};
  border-right: 2px solid ${dark ? "#253D58" : "#C0CDD8"} !important;
  color: ${dark ? "#C0D4E8" : "#1A2438"};
  white-space: nowrap; min-width: 140px; max-width: 190px;
  overflow: hidden; text-overflow: ellipsis;
}
.db-table tbody tr:nth-child(even) .db-entity-cell { background: ${dark ? "#0F1923" : "#F7FAFE"}; }
.db-table tbody tr:hover .db-entity-cell { background: ${dark ? "#1A2E44" : "#EAF0F8"} !important; }

/* ── Code chips ── */
.code-chip {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 3px 7px; border-radius: 6px;
  font-size: 10px; font-weight: 700; cursor: pointer;
  font-family: 'JetBrains Mono', monospace;
  transition: opacity .15s, transform .15s;
  border: 1.5px solid transparent; letter-spacing: .3px;
}
.code-chip:hover { opacity: .85; transform: scale(1.1); }

/* ── Tooltips ── */
.tooltip-wrap { position: relative; display: inline-flex; align-items: center; }
.tooltip-box {
  position: absolute; top: calc(100% + 8px); left: 50%; transform: translateX(-50%);
  background: ${dark ? "#0A1420" : "#1E2B3A"}; color: ${dark ? "#C8DCF0" : "white"};
  font-size: 10px; font-family: 'Outfit', sans-serif;
  padding: 8px 11px; border-radius: 8px;
  width: 230px; white-space: normal; line-height: 1.55; z-index: 9999;
  pointer-events: none; box-shadow: 0 4px 16px rgba(0,0,0,.28);
  opacity: 0; transition: opacity .15s;
  border: 1px solid ${dark ? "#2A4060" : "transparent"};
}
.tooltip-wrap:hover .tooltip-box { opacity: 1; }

/* ── Modals ── */
.db-modal-backdrop {
  position: fixed; inset: 0; background: rgba(20,28,40,.55);
  backdrop-filter: blur(5px); z-index: 100;
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.db-modal {
  background: ${dark ? "#131E2C" : "white"};
  border-radius: 16px; box-shadow: 0 24px 64px rgba(20,28,40,.22);
  width: 100%; max-width: 740px; max-height: 90vh; overflow-y: auto;
}
.db-modal-header {
  padding: 18px 24px;
  border-bottom: 2px solid ${dark ? "#1E3048" : "#EEF2F8"};
  display: flex; justify-content: space-between; align-items: center;
  position: sticky; top: 0;
  background: ${dark ? "#131E2C" : "white"}; z-index: 10;
}
.ind-panel-backdrop {
  position: fixed; inset: 0; background: rgba(20,28,40,.5);
  backdrop-filter: blur(5px); z-index: 100;
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.ind-panel {
  background: ${dark ? "#131E2C" : "white"};
  border-radius: 16px; box-shadow: 0 24px 64px rgba(20,28,40,.22);
  width: 100%; max-width: 900px; max-height: 88vh;
  display: flex; flex-direction: column; overflow: hidden;
}
.ind-panel-header {
  padding: 18px 24px;
  border-bottom: 2px solid ${dark ? "#1E3048" : "#EEF2F8"};
  display: flex; justify-content: space-between; align-items: flex-start; flex-shrink: 0;
}
.ind-panel-body { overflow-y: auto; flex: 1; }

/* ── Form inputs ── */
input[type="text"], select {
  border: 1.5px solid ${dark ? "#2A3E56" : "#C8D8E8"};
  border-radius: 8px; padding: 6px 12px; font-size: 13px; outline: none;
  background: ${dark ? "#0F1923" : "white"};
  font-family: 'Outfit', sans-serif; color: ${dark ? "#C0D4E8" : "#1A2438"};
}
input:focus, select:focus { border-color: #3B6CB7; box-shadow: 0 0 0 3px rgba(59,108,183,.12); }
button { cursor: pointer; border: none; outline: none; }

/* ── Upload zone ── */
.upload-zone {
  flex: 1 1 200px; max-width: 420px;
  border: 2px dashed ${dark ? "#2A3E56" : "#3A4E64"};
  border-radius: 10px; padding: 6px 16px; text-align: center;
  cursor: pointer; color: ${dark ? "#5A7A9A" : "#7A8DA6"};
  font-size: 13px; transition: all .2s; font-family: 'Outfit', sans-serif;
}
.upload-zone:hover, .upload-zone.drag {
  border-color: #3B6CB7; color: #3B6CB7; background: rgba(59,108,183,.06);
}

/* ── Empty state ── */
.db-empty {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 80px 20px; text-align: center;
}

/* ── Dark mode toggle ── */
.dark-toggle-btn {
  position: fixed; bottom: 24px; right: 24px; z-index: 200;
  width: 44px; height: 44px; border-radius: 50%; border: none;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  font-size: 20px; box-shadow: 0 4px 16px rgba(0,0,0,.25); transition: all .25s;
  background: ${dark ? "#1E3048" : "#1E2B3A"};
}
.dark-toggle-btn:hover { transform: scale(1.12); box-shadow: 0 6px 24px rgba(0,0,0,.35); }

/* ── Animations ── */
@keyframes ckPulse { 0%,100%{opacity:.4} 50%{opacity:1} }
@keyframes livePing { 0%,100%{opacity:1} 50%{opacity:.3} }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }


/* ═══════════════════════════════════════════════════════
   PORTAL SECTION GRIDS
   ═══════════════════════════════════════════════════════ */
.portal-top-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  align-items: stretch;
}
.portal-bottom-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}


/* ═══════════════════════════════════════════════════════
   TABLET  ≤ 1024px
   ═══════════════════════════════════════════════════════ */
@media (max-width: 1024px) {
  .db-main { padding: 16px; gap: 16px; }

  .portal-top-grid { grid-template-columns: repeat(2, 1fr); }
  .portal-top-grid > *:last-child { grid-column: 1 / -1; }

  .portal-bottom-grid { grid-template-columns: repeat(2, 1fr); }

  .db-top-panel { padding: 20px 16px; gap: 16px; }
  .db-charts-grid { grid-template-columns: repeat(2, 1fr); }
}


/* ═══════════════════════════════════════════════════════
   MOBILE  ≤ 768px
   ═══════════════════════════════════════════════════════ */
@media (max-width: 768px) {
  .db-main { padding: 10px; gap: 12px; }

  /* Portal grids */
  .portal-top-grid { grid-template-columns: 1fr; }
  .portal-top-grid > *:last-child { grid-column: auto; }
  .portal-bottom-grid { grid-template-columns: repeat(2, 1fr); }

  /* Top panel apilado */
  .db-top-panel {
    flex-direction: column;
    padding: 14px 12px;
    gap: 14px;
  }
  .db-radar-col {
    width: 100%; min-width: unset; align-items: center;
  }
  /* Divider horizontal */
  .db-divider {
    width: 100%; height: 1px;
    background: linear-gradient(to right, transparent, ${dark ? "#2A3E56" : "#C8D8E8"}, transparent);
    align-self: auto;
  }
  /* Gauges 2 columnas */
  .db-charts-grid {
    min-width: unset; width: 100%;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  /* Chart cards */
  .chart-card { min-height: 155px; padding: 12px 10px; }
  .chart-card-title { font-size: 11px; }

  /* Table controls */
  .db-table-controls { padding: 10px 12px; gap: 8px; }

  /* Modal: sheet desde abajo */
  .db-modal-backdrop { padding: 0; align-items: flex-end; }
  .db-modal {
    max-width: 100%; border-radius: 16px 16px 0 0; max-height: 92vh;
  }
  .db-modal-header { padding: 14px 16px; }

  /* Ind panel */
  .ind-panel-backdrop { padding: 0; align-items: flex-end; }
  .ind-panel {
    max-width: 100%; border-radius: 16px 16px 0 0; max-height: 94vh;
  }
  .ind-panel-header { padding: 14px 16px; }

  /* Dark toggle */
  .dark-toggle-btn {
    width: 40px; height: 40px; font-size: 18px;
    bottom: 14px; right: 14px;
  }

  /* Tooltip */
  .tooltip-box { width: 200px; font-size: 9px; }
}


/* ═══════════════════════════════════════════════════════
   SMALL MOBILE  ≤ 480px
   ═══════════════════════════════════════════════════════ */
@media (max-width: 480px) {
  .db-main { padding: 8px; gap: 10px; }

  /* 1 columna para todo */
  .portal-top-grid,
  .portal-bottom-grid { grid-template-columns: 1fr; }

  /* Gauges en 1 columna */
  .db-charts-grid { grid-template-columns: 1fr; gap: 8px; }
  .chart-card { min-height: 130px; padding: 10px 8px; }

  /* Top panel: sin padding lateral */
  .db-top-panel { padding: 12px 8px; }

  /* Table */
  .db-table { font-size: 10px; }
  .db-table th, .db-table td { padding: 4px 5px; }
  .db-entity-cell { min-width: 95px; max-width: 120px; font-size: 10px; }

  /* Modal header apilado */
  .db-modal-header { flex-direction: column; gap: 8px; align-items: flex-start; }
  .db-modal-header > div:last-child { width: 100%; justify-content: space-between; }

  /* Dark toggle */
  .dark-toggle-btn {
    width: 36px; height: 36px; font-size: 16px;
    bottom: 10px; right: 10px;
  }
}


/* ═══════════════════════════════════════════════════════
   UTILIDADES RESPONSIVE EXTRAS
   ═══════════════════════════════════════════════════════ */

/* SVG del DiamondChart: nunca desborda */
@media (max-width: 768px) {
  .db-radar-col svg {
    max-width: 100%;
    height: auto;
  }
}

/* Touch: deshabilitar hover en chart-card para no quedar "pegado" */
@media (hover: none) {
  .chart-card:hover { transform: none; box-shadow: none; }
  .code-chip:hover { opacity: 1; transform: none; }
}
`;
}