import { useState, useCallback, useEffect } from "react";
import * as XLSX from "xlsx";
import { DOMAINS, DCFG, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";
import { processExcel, pctColor } from "./utils";
import { getStyles } from "./styles";
import { useCKANData } from "./portalCards";
import { GeoDataCard, GASpecialtyCard, EnvDataCard } from "./specialtyCards";
import { CKANSiteStatsCard, CKANGroupsCard, CKANOrgsCard, CKANRecentCard } from "./portalCards";
import { RadarChart, DomainGaugeChart, BottomChartsSection } from "./charts";
import { MainTable, EntityModal, IndicatorPanel } from "./tableComponents";

// ─── AdminBar (without dark toggle — moved to floating button) ────────────────
function AdminBar({ onData, lastUpdate, totalEntities, dark }) {
  const [drag,    setDrag]    = useState(false);
  const [err,     setErr]     = useState("");
  const [loading, setLoading] = useState(false);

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
      onData(processExcel(raw), file.name, raw);
    } catch (e) {
      setErr("Error: " + e.message);
    } finally {
      setLoading(false);
    }
  }, [onData]);

  return (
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
          </span>
        )}
        {err && <span style={{ color: "#EF5350", fontSize: 11 }}>{err}</span>}
      </div>
    </div>
  );
}

// ─── DarkModeToggle floating button ──────────────────────────────────────────
function DarkModeToggle({ dark, onToggle }) {
  return (
    <button className="dark-toggle-btn" onClick={onToggle} title={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
      {dark ? "☀️" : "🌙"}
    </button>
  );
}

// ─── PortalSection ─────────────────────────────────────────────────────────────
function PortalSection({ dark, ckan }) {
  const bg  = dark ? "#131E2C" : "white";
  const bdr = dark ? "#1E3048" : "#D8E6F2";
  const ttl = dark ? "#5A7A9A" : "#78909C";
  const shd = dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Row 1: 3 Specialty Cards */}
      <div style={{ background: bg, borderRadius: 16, boxShadow: shd, padding: "16px 24px", border: `1px solid ${bdr}` }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
          <GeoDataCard      ckan={ckan} dark={dark} />
          <GASpecialtyCard  dark={dark} />
          <EnvDataCard      ckan={ckan} dark={dark} />
        </div>
      </div>
      {/* Row 2: 4 Portal Info Cards */}
      <div style={{ background: bg, borderRadius: 16, boxShadow: shd, padding: "16px 24px", border: `1px solid ${bdr}` }}>
        <div style={{ fontSize: 11, color: ttl, fontWeight: 700, textTransform: "uppercase", letterSpacing: .8, marginBottom: 12 }}>
          Portal Datos Abiertos Ecuador
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
          <CKANSiteStatsCard ckan={ckan} dark={dark} />
          <CKANGroupsCard    ckan={ckan} dark={dark} />
          <CKANOrgsCard      ckan={ckan} dark={dark} />
          <CKANRecentCard    ckan={ckan} dark={dark} />
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [dash,        setDash]        = useState(null);
  const [lastUpdate,  setLastUpdate]  = useState("");
  const [filename,    setFilename]    = useState("");
  const [rawData,     setRawData]     = useState(null);
  const [selEntity,   setSelEntity]   = useState(null);
  const [selIndicator,setSelIndicator]= useState(null);
  const [dark,        setDark]        = useState(false);

  const ckan = useCKANData();

  const onData = useCallback((result, fname, raw) => {
    setDash(result); setFilename(fname); setRawData(raw);
    setLastUpdate(new Date().toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" }));
  }, []);

  const downloadExcel = () => {
    if (!rawData || !dash) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rawData), "Datos_Originales");

    const cr = [["DOMINIO","INDICADOR","CÓDIGO","DENOMINADOR SISTEMA","% CUMPLIMIENTO GLOBAL"]];
    for (const domain of DOMAINS) {
      for (const ind of (dash.domainIndGlobal[domain] || []))
        cr.push([domain, ind.indText, ind.code, ind.type==="pct100"?3800:ind.type==="bool"?dash.totalEntities:`${dash.totalEntities} × ${ind.meta}`, +(ind.globalPct?.toFixed(4) ?? "")]);
      cr.push(["", `PROMEDIO ${domain}`, "", "", +(dash.domainGlobal[domain]?.toFixed(4) ?? "")]);
      cr.push([]);
    }
    cr.push(["","PROMEDIO GENERAL","","",+(dash.globalPct?.toFixed(4) ?? "")]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cr), "Cálculo_Indicadores");

    const sr = [["ENTIDAD","% GLOBAL",...DOMAINS.map(d=>`% ${d}`)],
      ...dash.entities.map(e=>[e.name, e.globalPct!=null?+(e.globalPct.toFixed(2)):"", ...DOMAINS.map(d=>e.domainPcts[d]!=null?+(e.domainPcts[d].toFixed(2)):"")])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sr), "Resumen_Entidades");
    XLSX.writeFile(wb, (filename || "Reporte").replace(/\.xlsx?$/, "") + "_CALCULADO.xlsx");
  };

  return (
    <>
      <style>{getStyles(dark)}</style>
      <div className="db-root">
        <AdminBar onData={onData} lastUpdate={lastUpdate} totalEntities={dash?.totalEntities ?? 0} dark={dark} />
        <main className="db-main">
          {!dash ? (
            <div className="db-empty">
              <h2 style={{ fontWeight: 700, color: dark?"#7A9AB8":"#37474F", fontSize: 22, margin: "8px 0" }}>Sin datos cargados</h2>
              <p style={{ color: dark?"#4A6A80":"#90A4AE", fontSize: 14, maxWidth: 400, lineHeight: 1.6 }}>
                Sube el archivo Excel de indicadores.<br />El sistema detectará automáticamente los indicadores y calculará los resultados.
              </p>
              <div style={{ marginTop: 24, padding: "14px 20px", background: dark?"#131E2C":"#F7FAFE", borderRadius: 12, border: `1px solid ${dark?"#1E3048":"#D8E3F0"}`, maxWidth: 480, fontSize: 12, color: dark?"#6A8AA0":"#546E7A", textAlign: "left" }}>
                <div style={{ fontWeight: 600, color: dark?"#9AAEC0":"#37474F", marginBottom: 8 }}>Formato esperado:</div>
                <div>• Columna DOMINIO: CONTEXTO / DATOS / IMPACTO / USO</div>
                <div>• Columna INDICADOR: texto descriptivo</div>
                <div>• Columnas siguientes: nombre de entidad con valores (SI/NO o valor/meta)</div>
              </div>
              {/* Show portal section even without data */}
              <div style={{ width: "100%", maxWidth: 1600, marginTop: 32 }}>
                <PortalSection dark={dark} ckan={ckan} />
              </div>
            </div>
          ) : (
            <>
              <PortalSection dark={dark} ckan={ckan} />

              {/* Top: Radar + Domain Gauges */}
              <div className="db-top-panel" style={{ flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
                  <div className="db-radar-col">
                    <div style={{ fontSize: 11, color: dark?"#5A7A9A":"#78909C", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>Cumplimiento Global</div>
                    <div style={{ fontSize: 46, fontWeight: 800, color: dark?"#C8DCF0":"#1A2438", lineHeight: 1, fontFamily: "'JetBrains Mono',monospace" }}>{dash.radarGlobalPct.toFixed(1)}%</div>
                    <div style={{ fontSize: 11, color: dark?"#5A7A9A":"#60676b", marginBottom: 4 }}>{dash.radarCount} inst. con responsable · {dash.totalEntities} totales</div>
                    <RadarChart indicatorData={dash.radarIndicatorGlobal} totalCount={dash.radarCount} size={200} dark={dark} />
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", justifyContent: "center", marginTop: 6 }}>
                      {DOMAINS.map(d => {
                        const pct = dash.radarDomainGlobal[d];
                        return (
                          <div key={d} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <div style={{ width: 9, height: 9, borderRadius: 2, background: DCFG[d].color, flexShrink: 0 }} />
                            <span style={{ fontSize: 10, color: dark?"#7A9AB8":"#5A6A7A", fontWeight: 500 }}>{d}</span>
                            <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, color: DCFG[d].color }}>{pct != null ? `${pct.toFixed(1)}%` : "—"}</span>
                          </div>
                        );
                      })}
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

              {/* Activity indicators */}
              <div style={{ background: dark?"#131E2C":"white", borderRadius: 16, boxShadow: dark?"0 2px 16px rgba(0,0,0,.3)":"0 2px 16px rgba(59,108,183,.08)", padding: "20px 24px", border: `1px solid ${dark?"#1E3048":"#D8E6F2"}` }}>
                <div style={{ fontSize: 11, color: dark?"#5A7A9A":"#78909C", fontWeight: 700, textTransform: "uppercase", letterSpacing: .8, marginBottom: 14 }}>Indicadores Clave de Actividad</div>
                <BottomChartsSection dash={dash} dark={dark} />
              </div>

              {/* Legend */}
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", padding: "0 4px" }}>
                {[[CLR_OK,"Cumplido"],[CLR_MID,"Parcialmente cumplido"],[CLR_WARN,"Sin cumplir"],[CLR_NA,"N/A"]].map(([c, l]) => (
                  <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 12, height: 12, borderRadius: "50%", background: c, flexShrink: 0 }} />
                    <span style={{ fontSize: 11, color: dark?"#7A9AB8":"#5A6A7A" }}>{l}</span>
                  </div>
                ))}
              </div>

              {/* Data table */}
              <MainTable entities={dash.entities} domainIndGlobal={dash.domainIndGlobal} domainGlobal={dash.domainGlobal} onSelectEntity={setSelEntity} onDownload={downloadExcel} hasData={!!rawData} dark={dark} />
            </>
          )}
        </main>

        {/* Modals */}
        <EntityModal   entity={selEntity}      domainIndGlobal={dash?.domainIndGlobal} onClose={() => setSelEntity(null)}    dark={dark} />
        {selIndicator && <IndicatorPanel indicator={selIndicator} entities={dash?.entities ?? []} onClose={() => setSelIndicator(null)} dark={dark} />}

        {/* Floating dark mode toggle */}
        <DarkModeToggle dark={dark} onToggle={() => setDark(d => !d)} />
      </div>
    </>
  );
}