import { useState, useCallback } from "react";
import * as XLSX from "xlsx";
import { DOMAINS, DCFG, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";
import { pctColor } from "./utils";
import { getStyles } from "./styles";
import { useCKANData } from "./portalCards";
import { usePeriodsData } from "./usePeriodsData";
import { PortalSection } from "./specialtyCards";
import { DiamondChart, RadarModal, DomainGaugeChart } from "./charts";
import { MainTable, EntityModal } from "./tableComponents";

// ─── Period Filter Bar ────────────────────────────────────────────────────────
function PeriodFilterBar({ periods, selectedId, onSelect, loading, dark }) {
  const [open, setOpen] = useState(false);
  const selected = periods.find(p => p.id === selectedId);

  if (loading) {
    return (
      <div style={{
        padding: "10px 18px",
        background: dark ? "linear-gradient(90deg,#162030,#1A2838)" : "linear-gradient(90deg,#2A4A7A,#3B6CB7)",
        borderRadius: 12, border: `1px solid ${dark ? "#1E3048" : "#2A5AA0"}`,
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <div style={{ width: 160, height: 18, borderRadius: 4, background: "rgba(255,255,255,0.15)", animation: "ckPulse 1.4s infinite" }} />
      </div>
    );
  }

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "8px 18px",
      background: dark ? "linear-gradient(90deg,#162030,#1A2838)" : "linear-gradient(90deg,#2A4A7A,#3B6CB7)",
      borderRadius: 12, border: `1px solid ${dark ? "#1E3048" : "#2A5AA0"}`,
      boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.3)" : "0 2px 12px rgba(42,90,160,0.25)",
      flexWrap: "wrap",
    }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
        <path d="M3 6h18M7 12h10M11 18h2" stroke="rgba(255,255,255,0.85)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.85)", textTransform: "uppercase", letterSpacing: 0.8, flexShrink: 0, fontFamily: "'Outfit', sans-serif" }}>
        Filtrar por Período de reporte
      </span>

      {periods.length === 0 ? (
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", fontFamily: "'JetBrains Mono',monospace" }}>
          Sin períodos cargados
        </span>
      ) : (
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setOpen(v => !v)}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              background: open ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.13)",
              border: "1.5px solid rgba(255,255,255,0.35)",
              borderRadius: 7, padding: "5px 12px",
              color: "white", fontSize: 12, fontWeight: 600,
              cursor: "pointer", transition: "all .15s",
              fontFamily: "'JetBrains Mono', monospace", minWidth: 220,
            }}>
            <span style={{ flex: 1, textAlign: "left" }}>{selected?.period_label || "Seleccionar..."}</span>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d={open ? "M2 7L5 3L8 7" : "M2 3L5 7L8 3"} stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {open && (
            <div style={{
              position: "absolute", top: "calc(100% + 5px)", left: 0, zIndex: 200,
              background: dark ? "#131E2C" : "white",
              border: `1.5px solid ${dark ? "#253545" : "#C8D8EC"}`,
              borderRadius: 10, boxShadow: "0 10px 36px rgba(0,0,0,0.28)",
              minWidth: "auto", overflow: "hidden",
            }}>
              {periods.map((p, i) => {
                const isSel = p.id === selectedId;
                return (
                  <div key={p.id} onClick={() => { onSelect(p.id); setOpen(false); }}
                    style={{
                      padding: "9px 16px", fontSize: 12,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: isSel ? 700 : 500,
                      color: isSel ? (dark ? "#90BFDF" : "#1A4A8A") : (dark ? "#A0BDD0" : "#37474F"),
                      background: isSel ? (dark ? "#1A2E44" : "#E8F2FD") : "transparent",
                      cursor: "pointer", transition: "background .12s",
                      borderBottom: i < periods.length - 1 ? `1px solid ${dark ? "#1E3048" : "#EEF2F8"}` : "none",
                      display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 10,
                    }}
                    onMouseEnter={e => !isSel && (e.currentTarget.style.background = dark ? "#1A2838" : "#F0F6FE")}
                    onMouseLeave={e => !isSel && (e.currentTarget.style.background = "transparent")}>
                    <span>{p.period_label}</span>
                  </div>
                );
              })}
            </div>
          )}
          {open && <div style={{ position: "fixed", inset: 0, zIndex: 199 }} onClick={() => setOpen(false)} />}
        </div>
      )}
    </div>
  );
}

// ─── DarkModeToggle ───────────────────────────────────────────────────────────
function DarkModeToggle({ dark, onToggle }) {
  return (
    <button className="dark-toggle-btn" onClick={onToggle} title={dark ? "Modo claro" : "Modo oscuro"}>
      {dark ? "☀️" : "🌙"}
    </button>
  );
}

// ─── Color helpers for Excel ──────────────────────────────────────────────────
// Returns ARGB hex string (no #) for xlsx fill
function pctFillColor(v) {
  if (v === null || v === undefined || isNaN(v)) return "FFB0BEC5"; // grey — N/A
  if (v >= 80) return "FF4EB2AE";  // teal — cumplido
  if (v >= 50) return "FF4E7AB2";  // blue — parcial
  return "FFF78614";               // orange — sin cumplir
}

function domainFillColor(domain) {
  const map = {
    CONTEXTO: "FF3B6CB7",
    DATOS:    "FF3B8FA8",
    IMPACTO:  "FFC0582A",
    USO:      "FF5B7FA6",
  };
  return map[domain] || "FF3B6CB7";
}

// Build a cell style object for xlsx-js-style (used via SheetJS write)
// We use plain SheetJS (no js-style), so we apply styles via cell.s if using xlsx-js-style.
// Since we're using standard SheetJS, we'll use conditional formatting via sheet-level approach.
// We'll use the "!" keys and manual cell objects with style hints stored via the
// standard SheetJS cell format — note: full color support requires xlsx-js-style or similar.
// We include the styles anyway; they will render if the user opens in Excel.

function makeCell(value, type = "s", bold = false, bgArgb = null, fontArgb = null, fontSize = 11) {
  const cell = { v: value, t: type };
  if (bold || bgArgb || fontArgb) {
    cell.s = {
      font: {
        bold: !!bold,
        color: fontArgb ? { rgb: fontArgb } : { rgb: "FF000000" },
        sz: fontSize,
      },
      fill: bgArgb
        ? { patternType: "solid", fgColor: { rgb: bgArgb } }
        : undefined,
      alignment: { vertical: "center", horizontal: "center", wrapText: false },
    };
  }
  return cell;
}

// ─── Excel generation ─────────────────────────────────────────────────────────
function buildExcel(dash, activePeriod) {
  if (!dash) return;

  const wb = XLSX.utils.book_new();

  // ── Resolve download filename ──────────────────────────────────────────────
  // Priority: explicit download_name set by admin → year extracted from
  // period_start / period_label → generic fallback
  // 1. Admin-configured name stored in processed_data.reportConfig.downloadName
  // 2. Year extracted from period_start or period_label → "Reporte_Avance_YYYY"
  // 3. Generic fallback
  const configuredName = dash?.reportConfig?.downloadName?.trim();
  let downloadName = configuredName ? configuredName.replace(/\s+/g, "_") : null;
  if (!downloadName) {
    const yearSrc = activePeriod?.period_start || activePeriod?.period_label || "";
    const yearMatch = yearSrc.match(/\b(20\d{2})\b/);
    downloadName = yearMatch ? `Reporte_Avance_${yearMatch[1]}` : "Reporte_Avance";
  }

  // ══════════════════════════════════════════════════════════════════════════
  // HOJA 1 — Datos Originales (reconstruidos desde processed_data)
  // ══════════════════════════════════════════════════════════════════════════
  const { entities, indicators } = dash;

  // Build header row: DOMINIO | INDICADOR | CÓDIGO | ...entity names...
  const originalHeader = ["DOMINIO", "INDICADOR", "CÓDIGO", ...entities.map(e => e.name)];
  const originalRows = [originalHeader];

  // Group indicators by domain, add rows
  for (const domain of DOMAINS) {
    const domInds = indicators.filter(i => i.domain === domain);
    for (const ind of domInds) {
      const row = [
        domain,
        ind.indText,
        ind.code,
        ...entities.map(e => {
          const cell = e.cells[`${domain}_${ind.row}`];
          if (!cell || cell.na) return "N/A";
          if (cell.isBool) return cell.boolVal;
          // Reconstruct original value: if meta != real, show as "real/meta"
          if (cell.meta && cell.meta !== cell.real && !cell.isBool) {
            return `${cell.real}/${cell.meta}`;
          }
          return cell.real ?? "N/A";
        }),
      ];
      originalRows.push(row);
    }
    // Spacer row between domains
    originalRows.push(new Array(originalHeader.length).fill(""));
  }

  const wsOriginal = XLSX.utils.aoa_to_sheet(originalRows);

  // Apply styles to original sheet
  const origRange = XLSX.utils.decode_range(wsOriginal["!ref"] || "A1");
  for (let R = origRange.s.r; R <= origRange.e.r; R++) {
    for (let C = origRange.s.c; C <= origRange.e.c; C++) {
      const cellAddr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = wsOriginal[cellAddr];
      if (!cell) continue;

      if (R === 0) {
        // Header row — dark blue bg, white bold text
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: "FF1A2A4A" } },
          alignment: { vertical: "center", horizontal: "center", wrapText: true },
          border: {
            bottom: { style: "thin", color: { rgb: "FF90A4AE" } },
            right:  { style: "thin", color: { rgb: "FF90A4AE" } },
          },
        };
      } else if (C === 0 && cell.v && cell.v !== "") {
        // Domain column — domain color
        const domColor = domainFillColor(cell.v);
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: domColor } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 1 && cell.v) {
        // Indicator text column — light grey bg
        cell.s = {
          font: { bold: false, color: { rgb: "FF1A2438" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: "FFF0F4F8" } },
          alignment: { vertical: "center", horizontal: "left", wrapText: true },
        };
      } else if (C === 2 && cell.v) {
        // Code column — code color per domain prefix
        const prefix = String(cell.v)[0];
        const codeColors = { C: "FF3B6CB7", D: "FF3B8FA8", I: "FFC0582A", U: "FF5B7FA6" };
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: codeColors[prefix] || "FF3B6CB7" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C >= 3) {
        // Entity value cells — color based on value type
        const val = cell.v;
        let bgRgb = "FFFFFFFF";
        if (val === "SI")  bgRgb = "FFD4EFD4"; // light green
        if (val === "NO")  bgRgb = "FFFDE8D8"; // light orange
        if (val === "N/A") bgRgb = "FFF5F5F5"; // light grey
        cell.s = {
          font: { bold: false, color: { rgb: val === "N/A" ? "FFAAAAAA" : "FF1A2438" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      }
    }
  }

  // Column widths for original sheet
  wsOriginal["!cols"] = [
    { wch: 12 },  // DOMINIO
    { wch: 55 },  // INDICADOR
    { wch: 8  },  // CÓDIGO
    ...entities.map(() => ({ wch: 14 })),
  ];
  wsOriginal["!rows"] = [{ hpt: 28 }]; // taller header

  XLSX.utils.book_append_sheet(wb, wsOriginal, "Datos_Originales");

  // ══════════════════════════════════════════════════════════════════════════
  // HOJA 2 — Cálculo de Indicadores (global pcts)
  // ══════════════════════════════════════════════════════════════════════════
  const calcRows = [["DOMINIO", "INDICADOR", "CÓDIGO", "% CUMPLIMIENTO GLOBAL"]];

  for (const domain of DOMAINS) {
    for (const ind of (dash.domainIndGlobal[domain] || [])) {
      calcRows.push([
        domain,
        ind.indText,
        ind.code,
        +(ind.globalPct?.toFixed(4) ?? ""),
      ]);
    }
    calcRows.push(["", `PROMEDIO ${domain}`, "", +(dash.domainGlobal[domain]?.toFixed(4) ?? "")]);
    calcRows.push([]);
  }
  calcRows.push(["", "PROMEDIO GENERAL", "", +(dash.globalPct?.toFixed(4) ?? "")]);

  const wsCalc = XLSX.utils.aoa_to_sheet(calcRows);
  const calcRange = XLSX.utils.decode_range(wsCalc["!ref"] || "A1");

  for (let R = calcRange.s.r; R <= calcRange.e.r; R++) {
    for (let C = calcRange.s.c; C <= calcRange.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = wsCalc[addr];
      if (!cell) continue;

      if (R === 0) {
        // Header
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: "FF1A2A4A" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 0 && cell.v && DOMAINS.includes(cell.v)) {
        // Domain cell
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: domainFillColor(cell.v) } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 2 && cell.v) {
        // Code cell
        const prefix = String(cell.v)[0];
        const codeColors = { C: "FF3B6CB7", D: "FF3B8FA8", I: "FFC0582A", U: "FF5B7FA6" };
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: codeColors[prefix] || "FF3B6CB7" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 3 && cell.t === "n") {
        // % value cell — color by threshold
        const pct = cell.v * 100; // stored as decimal 0–1? no, toFixed(4) gives 0–100 range
        const bgRgb = pctFillColor(cell.v); // value is 0–100
        cell.s = {
          font: { bold: false, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center" },
          numFmt: "0.00",
        };
      } else if (cell.v && String(cell.v).startsWith("PROMEDIO")) {
        // Subtotal rows
        cell.s = {
          font: { bold: true, color: { rgb: "FF1A2438" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: "FFE8EFF8" } },
          alignment: { vertical: "center", horizontal: "left" },
        };
      }
    }
  }

  wsCalc["!cols"] = [
    { wch: 12 }, // DOMINIO
    { wch: 55 }, // INDICADOR
    { wch: 8  }, // CÓDIGO
    { wch: 22 }, // % CUMPLIMIENTO GLOBAL
  ];

  XLSX.utils.book_append_sheet(wb, wsCalc, "Cálculo_Indicadores");

  // ══════════════════════════════════════════════════════════════════════════
  // HOJA 3 — Resumen por Entidad
  // ══════════════════════════════════════════════════════════════════════════
  const summaryHeader = ["ENTIDAD", "% GLOBAL", ...DOMAINS.map(d => `% ${d}`)];
  const summaryRows = [
    summaryHeader,
    ...dash.entities.map(e => [
      e.name,
      e.globalPct != null ? +(e.globalPct.toFixed(2)) : "",
      ...DOMAINS.map(d => e.domainPcts[d] != null ? +(e.domainPcts[d].toFixed(2)) : ""),
    ]),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  const sumRange = XLSX.utils.decode_range(wsSummary["!ref"] || "A1");

  for (let R = sumRange.s.r; R <= sumRange.e.r; R++) {
    for (let C = sumRange.s.c; C <= sumRange.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = wsSummary[addr];
      if (!cell) continue;

      if (R === 0) {
        // Header row — per domain color for domain cols, dark for others
        let bgRgb = "FF1A2A4A";
        if (C >= 2) {
          bgRgb = domainFillColor(DOMAINS[C - 2]);
        }
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center", wrapText: false },
        };
      } else if (C === 0) {
        // Entity name — alternating rows
        const isEven = R % 2 === 0;
        cell.s = {
          font: { bold: false, color: { rgb: "FF1A2438" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: isEven ? "FFF0F4FB" : "FFFFFFFF" } },
          alignment: { vertical: "center", horizontal: "left" },
        };
      } else if (C >= 1 && cell.t === "n") {
        // % value cells
        const bgRgb = pctFillColor(cell.v);
        cell.s = {
          font: { bold: C === 1, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center" },
          numFmt: "0.00",
        };
      } else if (cell.v === "") {
        // Empty N/A cells
        cell.s = {
          font: { color: { rgb: "FFAAAAAA" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: "FFF5F5F5" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      }
    }
  }

  wsSummary["!cols"] = [
    { wch: 36 }, // ENTIDAD
    { wch: 12 }, // % GLOBAL
    ...DOMAINS.map(() => ({ wch: 16 })),
  ];
  wsSummary["!rows"] = [{ hpt: 24 }]; // taller header

  XLSX.utils.book_append_sheet(wb, wsSummary, "Resumen_Entidades");

  // ── Write file ─────────────────────────────────────────────────────────────
  // Use cellStyles: true to enable color rendering in Excel
  XLSX.writeFile(wb, `${downloadName}.xlsx`, { cellStyles: true });
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [selEntity, setSelEntity] = useState(null);
  const [dark,      setDark]      = useState(false);
  const [radarOpen, setRadarOpen] = useState(false);

  const ckan = useCKANData();

  const {
    periods,
    loadingPeriods,
    errorPeriods,
    dash,
    activePeriod,
    loadingActive,
    errorActive,
    selectedId,
    selectPeriod,
  } = usePeriodsData();

  const downloadExcel = useCallback(() => {
    buildExcel(dash, activePeriod);
  }, [dash, activePeriod]);

  return (
    <>
      <style>{getStyles(dark)}</style>
      <div className="db-root">
        <main className="db-main">
          {loadingPeriods && (
            <div style={{ padding: "60px 20px", textAlign: "center", color: dark ? "#5A7A9A" : "#7A9AB8" }}>
              <div style={{ width: 40, height: 40, border: `3px solid ${dark ? "#1E3048" : "#C8D8EC"}`, borderTopColor: "#3B6CB7", borderRadius: "50%", margin: "0 auto 14px", animation: "spin 1s linear infinite" }} />
              Cargando datos...
            </div>
          )}

          {errorPeriods && !loadingPeriods && (
            <div style={{ padding: 20, background: dark ? "#2A0E0E" : "#FEF0F0", border: "1px solid #EF5350", borderRadius: 12, color: "#EF5350", fontSize: 13, textAlign: "center" }}>
              Error al conectar con el servidor: {errorPeriods}
            </div>
          )}

          {!loadingPeriods && !errorPeriods && periods.length === 0 && (
            <div className="db-empty">
              <h2 style={{ fontWeight: 700, color: dark ? "#7A9AB8" : "#37474F", fontSize: 22, margin: "8px 0" }}>
                Sin datos disponibles
              </h2>
              <p style={{ color: dark ? "#4A6A80" : "#90A4AE", fontSize: 14, maxWidth: 400, lineHeight: 1.6 }}>
                El administrador aún no ha cargado ningún período de reporte.
              </p>
              <a href="/admin" target="_blank" rel="noopener noreferrer"
                style={{
                  marginTop: 20, display: "inline-flex", alignItems: "center", gap: 8,
                  background: "linear-gradient(135deg,#2A5AA0,#3B6CB7)", color: "white",
                  padding: "10px 24px", borderRadius: 10, textDecoration: "none",
                  fontSize: 14, fontWeight: 700, boxShadow: "0 4px 14px rgba(59,108,183,0.35)",
                }}>
                Ir al Panel de Administración →
              </a>
              <div style={{ width: "100%", maxWidth: 1600, marginTop: 32 }}>
                <PortalSection dark={dark} ckan={ckan} />
              </div>
            </div>
          )}

          {!loadingPeriods && periods.length > 0 && (
            <>
              <PortalSection dark={dark} ckan={ckan} />

              <PeriodFilterBar
                periods={periods}
                selectedId={selectedId}
                onSelect={selectPeriod}
                loading={loadingPeriods}
                dark={dark}
              />

              {loadingActive && (
                <div style={{ padding: "40px 20px", textAlign: "center", color: dark ? "#5A7A9A" : "#7A9AB8" }}>
                  <div style={{ width: 32, height: 32, border: `3px solid ${dark ? "#1E3048" : "#C8D8EC"}`, borderTopColor: "#3B6CB7", borderRadius: "50%", margin: "0 auto 12px", animation: "spin 1s linear infinite" }} />
                  Cargando período...
                </div>
              )}

              {errorActive && !loadingActive && (
                <div style={{ padding: 16, background: dark ? "#2A0E0E" : "#FEF0F0", border: "1px solid #EF5350", borderRadius: 10, color: "#EF5350", fontSize: 13 }}>
                  Error al cargar el período: {errorActive}
                </div>
              )}

              {dash && !loadingActive && (
                <>
                  <div className="db-top-panel" style={{ flexDirection: "column", gap: 20 }}>
                    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start", width: "100%" }}>
                      <div className="db-radar-col" style={{ flexShrink: 0 }}>
                        <div style={{ fontSize: 14, color: dark ? "#5A7A9A" : "#2f3031", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>Cumplimiento Global</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: dark ? "#C8DCF0" : "#1A2438", lineHeight: 1, fontFamily: "'JetBrains Mono',monospace" }}>
                          {dash.radarGlobalPct.toFixed(1)}%
                        </div>
                        <div style={{ fontSize: 11, color: dark ? "#5A7A9A" : "#60676b", marginBottom: 4 }}>
                          {dash.radarCount} inst. con responsable · {dash.totalEntities} totales
                        </div>
                        <DiamondChart domainData={dash.radarDomainGlobal} size={280} dark={dark} onClick={() => setRadarOpen(true)} />
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", justifyContent: "center", marginTop: 12 }}>
                          {DOMAINS.map(d => (
                            <div key={d} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                              <div style={{ width: 9, height: 9, borderRadius: 2, background: DCFG[d].color, flexShrink: 0 }} />
                              <span style={{ fontSize: 10, color: dark ? "#7A9AB8" : "#5A6A7A", fontWeight: 500 }}>{d}</span>
                              <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, color: DCFG[d].color }}>
                                {dash.radarDomainGlobal[d] != null ? `${dash.radarDomainGlobal[d].toFixed(1)}%` : "—"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="db-divider" />

                      <div style={{ flex: 1, minWidth: 280 }}>
                        <div className="db-charts-grid">
                          {DOMAINS.map(d => <DomainGaugeChart key={d} domain={d} dash={dash} dark={dark} />)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center", padding: "0 4px" }}>
                    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                      {[[CLR_OK, "Cumplido"], [CLR_MID, "Parcialmente cumplido"], [CLR_WARN, "Sin cumplir"], [CLR_NA, "N/A"]].map(([c, l]) => (
                        <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ width: 12, height: 12, borderRadius: "50%", background: c, flexShrink: 0 }} />
                          <span style={{ fontSize: 11, color: dark ? "#7A9AB8" : "#5A6A7A" }}>{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <MainTable
                    entities={dash.entities}
                    domainIndGlobal={dash.domainIndGlobal}
                    domainGlobal={dash.domainGlobal}
                    onSelectEntity={setSelEntity}
                    onDownload={downloadExcel}
                    hasData={true}
                    dark={dark}
                  />
                </>
              )}
            </>
          )}
        </main>

        <EntityModal entity={selEntity} domainIndGlobal={dash?.domainIndGlobal} onClose={() => setSelEntity(null)} dark={dark} />

        {radarOpen && dash && (
          <RadarModal indicatorData={dash.radarIndicatorGlobal} totalCount={dash.radarCount} dark={dark} onClose={() => setRadarOpen(false)} />
        )}

        <DarkModeToggle dark={dark} onToggle={() => setDark(d => !d)} />

        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </>
  );
}