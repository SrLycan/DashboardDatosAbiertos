import { useState, useCallback, useEffect } from "react";
import * as XLSX from "xlsx";
import { DOMAINS, DCFG, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";
import { processExcel, pctColor } from "./utils";
import { getStyles } from "./styles";
import { useCKANData } from "./portalCards";
import { PortalSection } from "./specialtyCards";
import { DiamondChart, RadarModal, DomainGaugeChart } from "./charts";
import { MainTable, EntityModal, IndicatorPanel } from "./tableComponents";

// ─── Period filter options ────────────────────────────────────────────────────
const PERIOD_OPTIONS = [
  { label: "01/01/2022 al 31/12/2022", start: "2022-01-01", end: "2022-12-31" },
  { label: "01/01/2023 al 31/12/2023", start: "2023-01-01", end: "2023-12-31" },
  { label: "03/01/2024 al 31/12/2024", start: "2024-01-03", end: "2024-12-31" },
  { label: "06/01/2025 al 31/12/2025", start: "2025-01-06", end: "2025-12-31" },
  { label: "06/01/2026 al 31/12/2026", start: "2026-01-06", end: "2026-12-31" },
];

// ─── Period Filter Bar — estilo inline como la leyenda ────────────────────────
// ─── Period Filter Bar ────────────────────────────────────────────────────────
function PeriodFilterBar({ selectedPeriod, onSelect, dark }) {
  const [open, setOpen] = useState(false);
  const selected = PERIOD_OPTIONS.find(p => p.label === selectedPeriod) || PERIOD_OPTIONS[PERIOD_OPTIONS.length - 1];

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "8px 18px",
      background: dark
        ? "linear-gradient(90deg,#162030,#1A2838)"
        : "linear-gradient(90deg,#2A4A7A,#3B6CB7)",
      borderRadius: 12,
      border: `1px solid ${dark ? "#1E3048" : "#2A5AA0"}`,
      boxShadow: dark
        ? "0 2px 12px rgba(0,0,0,0.3)"
        : "0 2px 12px rgba(42,90,160,0.25)",
      flexWrap: "wrap",
    }}>
      {/* Funnel icon */}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
        <path d="M3 6h18M7 12h10M11 18h2" stroke="rgba(255,255,255,0.85)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      <span style={{
        fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.85)",
        textTransform: "uppercase", letterSpacing: 0.8, flexShrink: 0,
        fontFamily: "'Outfit', sans-serif",
      }}>
        Filtrar por Periodos de reporte
      </span>

      {/* Custom dropdown */}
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
            fontFamily: "'JetBrains Mono', monospace",
            minWidth: 220,
          }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.22)"}
          onMouseLeave={e => !open && (e.currentTarget.style.background = "rgba(255,255,255,0.13)")}
        >
          <span style={{ flex: 1, textAlign: "left" }}>{selected.label}</span>
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d={open ? "M2 7L5 3L8 7" : "M2 3L5 7L8 3"} stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {open && (
          <div style={{
            position: "absolute", top: "calc(100% + 5px)", left: 0, zIndex: 200,
            background: dark ? "#131E2C" : "white",
            border: `1.5px solid ${dark ? "#253545" : "#C8D8EC"}`,
            borderRadius: 10,
            boxShadow: "0 10px 36px rgba(0,0,0,0.28)",
            minWidth: 240, overflow: "hidden",
          }}>
            {PERIOD_OPTIONS.map((opt, i) => {
              const isSelected = opt.label === selected.label;
              return (
                <div
                  key={i}
                  onClick={() => { onSelect(opt.label); setOpen(false); }}
                  style={{
                    padding: "9px 16px",
                    fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: isSelected ? 700 : 500,
                    color: isSelected ? (dark ? "#90BFDF" : "#1A4A8A") : (dark ? "#A0BDD0" : "#37474F"),
                    background: isSelected ? (dark ? "#1A2E44" : "#E8F2FD") : "transparent",
                    cursor: "pointer", transition: "background .12s",
                    borderBottom: i < PERIOD_OPTIONS.length - 1 ? `1px solid ${dark ? "#1E3048" : "#EEF2F8"}` : "none",
                    display: "flex", alignItems: "center", gap: 8,
                  }}
                  onMouseEnter={e => !isSelected && (e.currentTarget.style.background = dark ? "#1A2838" : "#F0F6FE")}
                  onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
                >
                  {isSelected && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ flexShrink: 0 }}>
                      <circle cx="5" cy="5" r="4" fill={dark ? "#3B6CB7" : "#2A5AA0"} />
                      <path d="M3 5L4.5 6.5L7.5 3.5" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {!isSelected && <span style={{ width: 10, flexShrink: 0 }} />}
                  {opt.label}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Overlay para cerrar */}
      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 199 }} onClick={() => setOpen(false)} />
      )}
    </div>
  );
}

// ─── Year picker modal shown when uploading Excel ─────────────────────────────
function YearPickerModal({ filename, onConfirm, onCancel, dark }) {
  const [selected, setSelected] = useState(PERIOD_OPTIONS[PERIOD_OPTIONS.length - 1].label);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 2000,
      background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: dark ? "#131E2C" : "white",
        borderRadius: 18, padding: "28px 32px",
        boxShadow: "0 20px 70px rgba(0,0,0,0.4)",
        border: `1.5px solid ${dark ? "#253545" : "#C8D8EC"}`,
        minWidth: 360, maxWidth: "90vw",
        display: "flex", flexDirection: "column", gap: 20,
      }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg,#2A5AA0,#3B6CB7)",
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="18" rx="3" stroke="white" strokeWidth="1.8" />
              <path d="M3 9h18" stroke="white" strokeWidth="1.8" />
              <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="8" cy="14" r="1.2" fill="white" />
              <circle cx="12" cy="14" r="1.2" fill="white" />
              <circle cx="16" cy="14" r="1.2" fill="white" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: dark ? "#C8DCF0" : "#1A2438" }}>
              Seleccionar Período de Reporte
            </div>
            <div style={{ fontSize: 11, color: dark ? "#5A7A9A" : "#7A9AB8", marginTop: 2, fontFamily: "'JetBrains Mono', monospace" }}>
              {filename}
            </div>
          </div>
        </div>

        {/* Description */}
        <div style={{
          fontSize: 12, color: dark ? "#7A9AB8" : "#546E7A",
          background: dark ? "#162030" : "#F0F6FF",
          borderRadius: 8, padding: "10px 14px",
          border: `1px solid ${dark ? "#1E3048" : "#D0E4F8"}`,
          lineHeight: 1.6,
        }}>
          Asigna este archivo al período de reporte correspondiente. Esto permite organizar y comparar datos históricos por fecha.
        </div>

        {/* Period options */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: dark ? "#8AAAC0" : "#455A64", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>
            Período de reporte
          </div>
          {PERIOD_OPTIONS.map((opt, i) => {
            const isSelected = opt.label === selected;
            return (
              <div
                key={i}
                onClick={() => setSelected(opt.label)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "10px 14px", borderRadius: 9,
                  border: `1.8px solid ${isSelected ? (dark ? "#3B6CB7" : "#2A5AA0") : (dark ? "#1E3048" : "#D0E4F8")}`,
                  background: isSelected ? (dark ? "#162848" : "#EBF3FD") : "transparent",
                  cursor: "pointer", transition: "all .15s",
                }}
                onMouseEnter={e => !isSelected && (e.currentTarget.style.background = dark ? "#1A2838" : "#F5F9FE")}
                onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: "50%",
                  border: `2px solid ${isSelected ? (dark ? "#3B6CB7" : "#2A5AA0") : (dark ? "#2A3E58" : "#B0C8E0")}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: isSelected ? (dark ? "#3B6CB7" : "#2A5AA0") : "transparent",
                  flexShrink: 0, transition: "all .15s",
                }}>
                  {isSelected && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "white" }} />}
                </div>
                <span style={{
                  fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: isSelected ? 700 : 500,
                  color: isSelected ? (dark ? "#90BFDF" : "#1A3E7A") : (dark ? "#7A9AB8" : "#546E7A"),
                }}>
                  {opt.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            style={{
              padding: "9px 20px", borderRadius: 9, border: `1.5px solid ${dark ? "#253545" : "#C8D8EC"}`,
              background: "transparent", color: dark ? "#7A9AB8" : "#546E7A",
              fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            onClick={() => onConfirm(selected)}
            style={{
              padding: "9px 22px", borderRadius: 9, border: "none",
              background: "linear-gradient(135deg,#2A5AA0,#3B6CB7)",
              color: "white", fontSize: 13, fontWeight: 700,
              cursor: "pointer", boxShadow: "0 4px 14px rgba(59,108,183,0.4)",
            }}
          >
            Cargar datos →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── AdminBar ─────────────────────────────────────────────────────────────────
function AdminBar({ onData, lastUpdate, totalEntities, dark, currentPeriod }) {
  const [drag,    setDrag]    = useState(false);
  const [err,     setErr]     = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingFile,   setPendingFile]   = useState(null);
  const [pendingRaw,    setPendingRaw]    = useState(null);
  const [pendingResult, setPendingResult] = useState(null);
  const [showYearPicker, setShowYearPicker] = useState(false);

  useEffect(() => {
    const t = document.createElement("script");
    t.async = true;
    t.src = "https://www.googletagmanager.com/gtag/js?id=G-983H1L4B69";
    document.head.appendChild(t);
    const s = document.createElement("script");
    s.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-983H1L4B69');`;
    document.head.appendChild(s);
  }, []);

  const processFile = useCallback(async (file) => {
    if (!file?.name.match(/\.xlsx?$/i)) { setErr("Solo .xlsx / .xls"); return; }
    setLoading(true); setErr("");
    try {
      const ab = await file.arrayBuffer();
      const wb = XLSX.read(ab, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
      const result = processExcel(raw);
      setPendingFile(file);
      setPendingRaw(raw);
      setPendingResult(result);
      setShowYearPicker(true);
    } catch (e) {
      setErr("Error: " + e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleYearConfirm = (period) => {
    onData(pendingResult, pendingFile.name, pendingRaw, period);
    setShowYearPicker(false);
    setPendingFile(null); setPendingRaw(null); setPendingResult(null);
  };

  const handleYearCancel = () => {
    setShowYearPicker(false);
    setPendingFile(null); setPendingRaw(null); setPendingResult(null);
  };

  return (
    <>
      <div className="db-admin">
        <div className="db-admin-inner">
          <span style={{ color: "#4DB6AC", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4DB6AC" }} /> Admin
          </span>
          <div className={`upload-zone ${drag ? "drag" : ""}`}
            onDragOver={e => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); processFile(e.dataTransfer.files[0]); }}
            onClick={() => document.getElementById("xlsx-inp").click()}>
            <input id="xlsx-inp" type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={e => processFile(e.target.files[0])} />
            {loading ? "⟳ Procesando..." : "📂 Arrastra o selecciona el Excel de indicadores"}
          </div>
          {lastUpdate && (
            <span style={{ color: "#7A8DA6", fontSize: 11, fontFamily: "'JetBrains Mono',monospace" }}>
              {lastUpdate} <span style={{ color: "#4DB6AC" }}>· {totalEntities} Entidades</span>
              {currentPeriod && <span style={{ color: "#F7A940", marginLeft: 6 }}>· {currentPeriod}</span>}
            </span>
          )}
          {err && <span style={{ color: "#EF5350", fontSize: 11 }}>{err}</span>}
        </div>
      </div>
      {showYearPicker && (
        <YearPickerModal
          filename={pendingFile?.name || ""}
          onConfirm={handleYearConfirm}
          onCancel={handleYearCancel}
          dark={dark}
        />
      )}
    </>
  );
}

// ─── DarkModeToggle ───────────────────────────────────────────────────────────
function DarkModeToggle({ dark, onToggle }) {
  return (
    <button className="dark-toggle-btn" onClick={onToggle} title={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
      {dark ? "☀️" : "🌙"}
    </button>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [dash,         setDash]         = useState(null);
  const [lastUpdate,   setLastUpdate]   = useState("");
  const [filename,     setFilename]     = useState("");
  const [rawData,      setRawData]      = useState(null);
  const [selEntity,    setSelEntity]    = useState(null);
  const [selIndicator, setSelIndicator] = useState(null);
  const [dark,         setDark]         = useState(false);
  const [radarOpen,    setRadarOpen]    = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(PERIOD_OPTIONS[PERIOD_OPTIONS.length - 1].label);
  const [allPeriodData,  setAllPeriodData]  = useState({});

  const ckan = useCKANData();

  const onData = useCallback((result, fname, raw, period) => {
    const p = period || selectedPeriod;
    setAllPeriodData(prev => ({ ...prev, [p]: { result, fname, raw } }));
    setDash(result);
    setFilename(fname);
    setRawData(raw);
    setSelectedPeriod(p);
    setLastUpdate(new Date().toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" }));
  }, [selectedPeriod]);

  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
    if (allPeriodData[period]) {
      const { result, fname, raw } = allPeriodData[period];
      setDash(result);
      setFilename(fname);
      setRawData(raw);
    } else {
      setDash(null);
      setRawData(null);
      setFilename("");
    }
  };

  const downloadExcel = () => {
    if (!rawData || !dash) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rawData), "Datos_Originales");
    const cr = [["DOMINIO", "INDICADOR", "CÓDIGO", "DENOMINADOR SISTEMA", "% CUMPLIMIENTO GLOBAL"]];
    for (const domain of DOMAINS) {
      for (const ind of (dash.domainIndGlobal[domain] || []))
        cr.push([domain, ind.indText, ind.code, ind.type === "pct100" ? 3800 : ind.type === "bool" ? dash.totalEntities : `${dash.totalEntities} × ${ind.meta}`, +(ind.globalPct?.toFixed(4) ?? "")]);
      cr.push(["", `PROMEDIO ${domain}`, "", "", +(dash.domainGlobal[domain]?.toFixed(4) ?? "")]);
      cr.push([]);
    }
    cr.push(["", "PROMEDIO GENERAL", "", "", +(dash.globalPct?.toFixed(4) ?? "")]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cr), "Cálculo_Indicadores");
    const sr = [["ENTIDAD", "% GLOBAL", ...DOMAINS.map(d => `% ${d}`)],
      ...dash.entities.map(e => [e.name, e.globalPct != null ? +(e.globalPct.toFixed(2)) : "", ...DOMAINS.map(d => e.domainPcts[d] != null ? +(e.domainPcts[d].toFixed(2)) : "")])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sr), "Resumen_Entidades");
    XLSX.writeFile(wb, (filename || "Reporte").replace(/\.xlsx?$/, "") + "_CALCULADO.xlsx");
  };

  return (
    <>
      <style>{getStyles(dark)}</style>
      <div className="db-root">
        <AdminBar
          onData={onData}
          lastUpdate={lastUpdate}
          totalEntities={dash?.totalEntities ?? 0}
          dark={dark}
          currentPeriod={dash ? selectedPeriod : null}
        />

        <main className="db-main">
          {!dash ? (
            <div className="db-empty">
              <h2 style={{ fontWeight: 700, color: dark ? "#7A9AB8" : "#37474F", fontSize: 22, margin: "8px 0" }}>Sin datos cargados</h2>
              <p style={{ color: dark ? "#4A6A80" : "#90A4AE", fontSize: 14, maxWidth: 400, lineHeight: 1.6 }}>
                Sube el archivo Excel de indicadores.<br />El sistema detectará automáticamente los indicadores y calculará los resultados.
              </p>

              {/* Períodos con datos cargados */}
              {Object.keys(allPeriodData).length > 0 && (
                <div style={{ marginTop: 12, padding: "10px 16px", background: dark ? "#162030" : "#EBF3FD", borderRadius: 10, border: `1px solid ${dark ? "#1E3048" : "#C8D8EC"}`, fontSize: 12, color: dark ? "#7A9AB8" : "#546E7A" }}>
                  Períodos con datos cargados: {Object.keys(allPeriodData).map(p => (
                    <button key={p} onClick={() => handlePeriodChange(p)}
                      style={{ marginLeft: 8, padding: "2px 8px", borderRadius: 5, border: `1px solid ${dark ? "#2A3E58" : "#C8D8EC"}`, background: dark ? "#1A2838" : "white", color: "#3B6CB7", fontSize: 11, cursor: "pointer", fontFamily: "'JetBrains Mono',monospace" }}>
                      {p}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 24, padding: "14px 20px", background: dark ? "#131E2C" : "#F7FAFE", borderRadius: 12, border: `1px solid ${dark ? "#1E3048" : "#D8E3F0"}`, maxWidth: 480, fontSize: 12, color: dark ? "#6A8AA0" : "#546E7A", textAlign: "left" }}>
                <div style={{ fontWeight: 600, color: dark ? "#9AAEC0" : "#37474F", marginBottom: 8 }}>Formato esperado:</div>
                <div>• Columna DOMINIO: CONTEXTO / DATOS / IMPACTO / USO</div>
                <div>• Columna INDICADOR: texto descriptivo</div>
                <div>• Columnas siguientes: nombre de entidad con valores (SI/NO o valor/meta)</div>
              </div>

              <div style={{ width: "100%", maxWidth: 1600, marginTop: 32 }}>
                <PortalSection dark={dark} ckan={ckan} />
              </div>
            </div>
          ) : (
            <>
              {/* ── Portal Datos Abiertos Ecuador ── */}
              <PortalSection dark={dark} ckan={ckan} />

              {/* ── Filtro de período — fuera del recuadro, como la leyenda ── */}
              <PeriodFilterBar
                selectedPeriod={selectedPeriod}
                onSelect={handlePeriodChange}
                dark={dark}
              />

              {/* ── Panel superior ── */}
              <div className="db-top-panel" style={{ flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>

                  {/* Columna izquierda: DiamondChart */}
                  <div className="db-radar-col">
                    <div style={{ fontSize: 11, color: dark ? "#5A7A9A" : "#78909C", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>Cumplimiento Global</div>
                    <div style={{ fontSize: 46, fontWeight: 800, color: dark ? "#C8DCF0" : "#1A2438", lineHeight: 1, fontFamily: "'JetBrains Mono',monospace" }}>
                      {dash.radarGlobalPct.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: 11, color: dark ? "#5A7A9A" : "#60676b", marginBottom: 4 }}>
                      {dash.radarCount} inst. con responsable · {dash.totalEntities} totales
                    </div>
                    <DiamondChart
                      domainData={dash.radarDomainGlobal}
                      size={220}
                      dark={dark}
                      onClick={() => setRadarOpen(true)}
                    />
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", justifyContent: "center", marginTop: 36 }}>
                      {DOMAINS.map(d => {
                        const pct = dash.radarDomainGlobal[d];
                        return (
                          <div key={d} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <div style={{ width: 9, height: 9, borderRadius: 2, background: DCFG[d].color, flexShrink: 0 }} />
                            <span style={{ fontSize: 10, color: dark ? "#7A9AB8" : "#5A6A7A", fontWeight: 500 }}>{d}</span>
                            <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, color: DCFG[d].color }}>
                              {pct != null ? `${pct.toFixed(1)}%` : "—"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="db-divider" />

                  {/* Columna derecha: 4 gauges */}
                  <div style={{ flex: 1, minWidth: 280 }}>
                    <div className="db-charts-grid">
                      {DOMAINS.map(d => <DomainGaugeChart key={d} domain={d} dash={dash} dark={dark} />)}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Leyenda + Filtro de período en la misma fila ── */}
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center", padding: "0 4px", justifyContent: "space-between" }}>
                {/* Leyenda de colores */}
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
                hasData={!!rawData}
                dark={dark}
              />
            </>
          )}
        </main>

        <EntityModal
          entity={selEntity}
          domainIndGlobal={dash?.domainIndGlobal}
          onClose={() => setSelEntity(null)}
          dark={dark}
        />

        {selIndicator && (
          <IndicatorPanel
            indicator={selIndicator}
            entities={dash?.entities ?? []}
            onClose={() => setSelIndicator(null)}
            dark={dark}
          />
        )}

        {radarOpen && dash && (
          <RadarModal
            indicatorData={dash.radarIndicatorGlobal}
            totalCount={dash.radarCount}
            dark={dark}
            onClose={() => setRadarOpen(false)}
          />
        )}

        <DarkModeToggle dark={dark} onToggle={() => setDark(d => !d)} />
      </div>
    </>
  );
}