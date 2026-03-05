import { useState, useCallback } from "react";
import * as XLSX from "xlsx";
import { DOMAINS, DCFG, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";
import { pctColor } from "./utils";
import { getStyles } from "./styles";
import { useCKANData } from "./portalCards";
import { usePeriodsData } from "./usePeriodsData";   // ← NUEVO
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
              minWidth: 260, overflow: "hidden",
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
                      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                    }}
                    onMouseEnter={e => !isSel && (e.currentTarget.style.background = dark ? "#1A2838" : "#F0F6FE")}
                    onMouseLeave={e => !isSel && (e.currentTarget.style.background = "transparent")}>
                    <span>{p.period_label}</span>
                    {p.global_pct != null && (
                      <span style={{ fontSize: 11, fontWeight: 800, color: p.global_pct >= 80 ? "#4DB6AC" : p.global_pct >= 50 ? "#3B6CB7" : "#F78614" }}>
                        {p.global_pct}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {open && <div style={{ position: "fixed", inset: 0, zIndex: 199 }} onClick={() => setOpen(false)} />}
        </div>
      )}

      {/* Enlace al panel admin */}
      <a href="/admin" target="_blank" rel="noopener noreferrer"
        style={{
          marginLeft: "auto", fontSize: 11, color: "rgba(255,255,255,0.6)",
          textDecoration: "none", display: "flex", alignItems: "center", gap: 5,
          background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 7, padding: "4px 10px", transition: "all .15s",
        }}
        onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
        onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2"/>
          <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
        Admin
      </a>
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

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [selEntity, setSelEntity] = useState(null);
  const [dark,      setDark]      = useState(false);
  const [radarOpen, setRadarOpen] = useState(false);

  const ckan = useCKANData();

  // ── Datos desde Supabase (via backend) ────────────────────────────────────
  const {
    periods,
    loadingPeriods,
    errorPeriods,
    dash,               // processed_data del período activo
    activePeriod,
    loadingActive,
    errorActive,
    selectedId,
    selectPeriod,
  } = usePeriodsData();

  // ── Descarga del Excel recalculado ────────────────────────────────────────
  const downloadExcel = useCallback(() => {
    if (!dash) return;
    const wb = XLSX.utils.book_new();
    const cr = [["DOMINIO", "INDICADOR", "CÓDIGO", "% CUMPLIMIENTO GLOBAL"]];
    for (const domain of DOMAINS) {
      for (const ind of (dash.domainIndGlobal[domain] || []))
        cr.push([domain, ind.indText, ind.code, +(ind.globalPct?.toFixed(4) ?? "")]);
      cr.push(["", `PROMEDIO ${domain}`, "", +(dash.domainGlobal[domain]?.toFixed(4) ?? "")]);
      cr.push([]);
    }
    cr.push(["", "PROMEDIO GENERAL", "", +(dash.globalPct?.toFixed(4) ?? "")]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cr), "Cálculo_Indicadores");

    const sr = [
      ["ENTIDAD", "% GLOBAL", ...DOMAINS.map(d => `% ${d}`)],
      ...dash.entities.map(e => [
        e.name,
        e.globalPct != null ? +(e.globalPct.toFixed(2)) : "",
        ...DOMAINS.map(d => e.domainPcts[d] != null ? +(e.domainPcts[d].toFixed(2)) : ""),
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sr), "Resumen_Entidades");
    XLSX.writeFile(wb, `${activePeriod?.period_label || "Reporte"}_CALCULADO.xlsx`);
  }, [dash, activePeriod]);

  return (
    <>
      <style>{getStyles(dark)}</style>
      <div className="db-root">
        {/* Sin AdminBar visible — el admin tiene su propio panel en /admin */}
        <main className="db-main">
          {/* ── Estado de carga / error de períodos ── */}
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

          {/* ── Sin datos ── */}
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

          {/* ── Dashboard completo ── */}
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

              {/* Estado de carga del período activo */}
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
                  {/* ── Panel superior — rombo + 4 gauges ── */}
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

                  {/* ── Leyenda ── */}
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