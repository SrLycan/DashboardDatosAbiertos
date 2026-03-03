import { useState, useMemo, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import { DOMAINS, DCFG, CODE_DESC } from "./constants";
import { pctColor, getInstLink } from "./utils";
import { CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";

// ─── Color dot helper ─────────────────────────────────────────────────────────
function PctDot({ v, dark }) {
  if (v === null || v === undefined || isNaN(v)) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: CLR_NA, flexShrink: 0 }} />
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, color: dark ? "#2A3E54" : "#B0BEC5" }}>N/A</span>
      </div>
    );
  }
  const color = pctColor(v);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0, boxShadow: `0 0 4px ${color}66` }} />
      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, fontWeight: 600, color: dark ? "#C0D4E8" : "#2A3848" }}>{v.toFixed(1)}%</span>
    </div>
  );
}

// ─── Code Chip Tooltip ────────────────────────────────────────────────────────
function CodeChipWithTooltip({ code, isActive, desc, onClick, dark }) {
  const [show, setShow] = useState(false);
  const [pos,  setPos]  = useState({ top: 0, left: 0, dir: "down" });
  const chipRef = useRef(null);

  const handleMouseEnter = () => {
    if (!chipRef.current) return;
    const rect = chipRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dir = spaceBelow < 140 ? "up" : "down";
    setPos({
      top:  dir === "down" ? rect.bottom + 6 : rect.top - 6,
      left: rect.left + rect.width / 2,
      dir,
    });
    setShow(true);
  };

  const domainColors = { C: "#3B6CB7", D: "#3B8FA8", I: "#C0582A", U: "#5B7FA6" };
  const domColor = domainColors[code?.[0]] || "#3B6CB7";

  return (
    <>
      <span
        ref={chipRef}
        className="code-chip"
        style={{
          background: isActive ? "#3B6CB7" : (dark ? "#162848" : "#E8EFF8"),
          color: isActive ? "white" : (dark ? "#7AAAD0" : "#2A3A6E"),
          border: `1px solid ${isActive ? "#3B6CB7" : (dark ? "#253D58" : "#B8CCE4")}`,
          boxShadow: isActive ? "0 0 0 2px #3B6CB744" : "none",
          cursor: "pointer",
          position: "relative",
        }}
        onClick={onClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setShow(false)}
      >
        {code}
      </span>

      {show && desc && (
        <div
          style={{
            position: "fixed",
            top: pos.dir === "down" ? pos.top : "auto",
            bottom: pos.dir === "up" ? (window.innerHeight - pos.top) + 6 : "auto",
            left: Math.min(Math.max(pos.left - 150, 8), window.innerWidth - 316),
            zIndex: 9999,
            width: 300,
            pointerEvents: "none",
          }}
        >
          {/* Arrow */}
          <div style={{
            position: "absolute",
            [pos.dir === "down" ? "top" : "bottom"]: -6,
            left: Math.min(
              Math.max(pos.left - Math.min(Math.max(pos.left - 150, 8), window.innerWidth - 316) - 8, 12),
              280
            ),
            width: 0, height: 0,
            borderLeft: "7px solid transparent",
            borderRight: "7px solid transparent",
            [pos.dir === "down" ? "borderBottom" : "borderTop"]: `7px solid ${dark ? "rgba(6,14,24,0.97)" : "rgba(15,25,45,0.95)"}`,
          }} />

          <div style={{
            background: dark ? "rgba(6,14,24,0.97)" : "rgba(15,25,45,0.95)",
            borderRadius: 10,
            border: `1px solid ${domColor}55`,
            boxShadow: `0 8px 28px rgba(0,0,0,0.45), 0 0 0 1px ${domColor}22`,
            overflow: "hidden",
          }}>
            {/* Top accent bar */}
            <div style={{ height: 3, background: `linear-gradient(90deg, ${domColor}, ${domColor}88)` }} />
            <div style={{ padding: "10px 13px 13px" }}>
              {/* Code badge + domain */}
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
                <div style={{
                  background: domColor + "22",
                  border: `1px solid ${domColor}55`,
                  borderRadius: 5, padding: "2px 8px",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10, fontWeight: 800, color: domColor,
                }}>
                  {code}
                </div>
                <div style={{ width: 1, height: 14, background: "rgba(255,255,255,0.12)" }} />
                <div style={{ fontSize: 9, color: "rgba(180,210,240,0.6)", fontFamily: "'Outfit', sans-serif" }}>
                  {{ C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" }[code?.[0]] || ""}
                </div>
              </div>
              {/* Full description — readable, no truncation */}
              <div style={{
                fontSize: 11.5,
                lineHeight: 1.65,
                color: "rgba(220,235,255,0.95)",
                fontFamily: "'Outfit', sans-serif",
                whiteSpace: "normal",
                wordBreak: "break-word",
              }}>
                {desc}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── EntityModal ──────────────────────────────────────────────────────────────
export function EntityModal({ entity, domainIndGlobal, onClose, dark }) {
  if (!entity) return null;
  const bg = dark ? "#131E2C" : "white";
  const borderClr = dark ? "#1E3048" : "#EEF2F8";
  const txtClr = dark ? "#C0D4E8" : "#1A2438";
  return (
    <div className="db-modal-backdrop" onClick={onClose}>
      <div className="db-modal" onClick={e => e.stopPropagation()} style={{ background: bg }}>
        <div className="db-modal-header" style={{ borderBottom: `2px solid ${borderClr}`, background: bg }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: txtClr }}>{entity.name}</div>
            <div style={{ fontSize: 12, color: dark ? "#5A7A9A" : "#90A4AE", marginTop: 2 }}>Cumplimiento por dominio e indicador</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 13, color: dark ? "#8AAAC0" : "#5A6A7A", fontWeight: 500 }}>% Obtenido de la Institución</span>
            <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 15, fontWeight: 700, color: pctColor(entity.globalPct) }}>{entity.globalPct != null ? `${entity.globalPct.toFixed(1)}%` : "N/A"}</span>
            <button onClick={onClose} style={{ width: 32, height: 32, background: dark ? "#1A2C40" : "#ECEFF1", borderRadius: "50%", fontSize: 18, color: dark ? "#7A9AB8" : "#546E7A", display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer" }}>×</button>
          </div>
        </div>
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {DOMAINS.map(domain => {
            const domInds = domainIndGlobal?.[domain] || [];
            return (
              <div key={domain} style={{ border: `1px solid ${dark ? "#1E3048" : "#D0D8E4"}`, borderRadius: 12, overflow: "hidden" }}>
                <div style={{ background: dark ? "#162030" : "#F0F4F8", borderBottom: `1px solid ${dark ? "#1E3048" : "#D0D8E4"}`, padding: "8px 16px" }}>
                  <span style={{ color: dark ? "#8AAAC0" : "#4A5A6A", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: .8 }}>{domain}</span>
                </div>
                <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: dark ? "#0F1923" : "#F7FAFE", color: dark ? "#7A9AB8" : "#5A6A7A", borderBottom: `1px solid ${dark ? "#1E3048" : "#E0EAF2"}` }}>
                      {["Código", "Indicador", "Valor", "Meta", "% Entidad"].map(h => (
                        <th key={h} style={{ padding: "5px 10px", textAlign: h === "Indicador" ? "left" : "center", fontWeight: 600, fontSize: 11, color: dark ? "#7A9AB8" : "#5A6A7A" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {domInds.map(ind => {
                      const cell = entity.cells[`${domain}_${ind.row}`];
                      return (
                        <tr key={ind.row} style={{ borderTop: `1px solid ${dark ? "#1A2C40" : "#E8EEF4"}` }}>
                          <td style={{ padding: "7px 10px", color: "#3B6CB7", fontWeight: 600, fontFamily: "'JetBrains Mono',monospace", textAlign: "center", fontSize: 10 }}>{ind.code}</td>
                          <td style={{ padding: "7px 10px", color: dark ? "#A0BDD0" : "#37474F", fontSize: 11, whiteSpace: "normal", lineHeight: 1.5, maxWidth: 280 }}>{ind.indText}</td>
                          <td style={{ padding: "7px 10px", textAlign: "center" }}>
                            {!cell || cell.na ? <span style={{ color: dark ? "#2A3E54" : "#CFD8DC" }}>N/A</span>
                              : cell.isBool ? <span style={{ color: txtClr, fontWeight: 500 }}>{cell.boolVal}</span>
                                : <span style={{ fontFamily: "'JetBrains Mono',monospace" }}>{Number.isInteger(cell.real) ? cell.real : cell.real.toFixed(2)}</span>}
                          </td>
                          <td style={{ padding: "7px 10px", textAlign: "center", color: dark ? "#4A6A80" : "#90A4AE", fontFamily: "'JetBrains Mono',monospace" }}>{!cell || cell.na || cell.isBool ? "—" : cell.meta}</td>
                          <td style={{ padding: "7px 10px", textAlign: "center" }}>
                            {!cell || cell.na ? <PctDot v={null} dark={dark} /> : <PctDot v={cell.pct} dark={dark} />}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── IndicatorPanel ───────────────────────────────────────────────────────────
export function IndicatorPanel({ indicator, entities, onClose, dark }) {
  if (!indicator) return null;
  const rows = entities.map(e => ({ name: e.name, cell: e.cells[`${indicator.domain}_${indicator.row}`] }))
    .sort((a, b) => ((!b.cell || b.cell.na) ? -1 : (b.cell.pct ?? 0)) - ((!a.cell || a.cell.na) ? -1 : (a.cell.pct ?? 0)));
  const bg = dark ? "#131E2C" : "white";
  const borderClr = dark ? "#1E3048" : "#EEF2F8";
  const txtClr = dark ? "#C0D4E8" : "#1A2438";
  return (
    <div className="ind-panel-backdrop" onClick={onClose}>
      <div className="ind-panel" onClick={e => e.stopPropagation()} style={{ background: bg }}>
        <div className="ind-panel-header" style={{ background: dark ? "#0F1923" : "#F7FAFE", borderBottom: `2px solid ${borderClr}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontWeight: 900, fontSize: 20, color: dark ? "#6090C8" : "#1E3E7A" }}>{indicator.code}</span>
              <span style={{ fontSize: 13, color: pctColor(indicator.globalPct), fontFamily: "'JetBrains Mono',monospace", fontWeight: 700 }}>{indicator.globalPct?.toFixed(1) ?? "N/A"}%</span>
              <span style={{ fontSize: 11, color: dark ? "#7A9AB8" : "#78909C", background: dark ? "#1A2C40" : "#ECEFF1", borderRadius: 4, padding: "2px 7px", fontWeight: 600 }}>{indicator.type === "pct100" ? "Porcentaje" : indicator.type === "bool" ? "Sí / No" : "Número"}</span>
            </div>
            <div style={{ fontSize: 13, color: dark ? "#A0BDD0" : "#37474F", marginTop: 6, lineHeight: 1.5, maxWidth: 640 }}>{indicator.indText}</div>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, background: dark ? "#1A2C40" : "#ECEFF1", borderRadius: "50%", fontSize: 20, color: dark ? "#7A9AB8" : "#546E7A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginLeft: 12, border: "none", cursor: "pointer" }}>×</button>
        </div>
        <div className="ind-panel-body">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: dark ? "#0F1923" : "#F7FAFE", position: "sticky", top: 0, zIndex: 1 }}>
                {["#", "Entidad", "Valor", "Meta", "% Cumplimiento"].map(h => (
                  <th key={h} style={{ padding: "9px 14px", textAlign: h === "Entidad" ? "left" : "center", fontWeight: 600, color: dark ? "#8AAAC0" : "#455A64", borderBottom: `2px solid ${dark ? "#1E3048" : "#D0D8E4"}`, fontSize: 11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, cell }, idx) => (
                <tr key={name} style={{ background: idx % 2 === 0 ? (dark ? "#131E2C" : "white") : (dark ? "#0F1923" : "#F7FAFE"), borderBottom: `1px solid ${dark ? "#1A2C40" : "#EEF2F8"}` }}>
                  <td style={{ padding: "7px 14px", color: dark ? "#4A6A80" : "#90A4AE", fontFamily: "'JetBrains Mono',monospace", fontSize: 10 }}>{idx + 1}</td>
                  <td style={{ padding: "7px 14px", color: txtClr }}>{name}</td>
                  <td style={{ padding: "7px 14px", textAlign: "center" }}>
                    {!cell || cell.na ? <span style={{ color: dark ? "#2A3E54" : "#CFD8DC" }}>N/A</span>
                      : cell.isBool ? <span style={{ color: txtClr, fontWeight: 500 }}>{cell.boolVal}</span>
                        : <span style={{ fontFamily: "'JetBrains Mono',monospace" }}>{Number.isInteger(cell.real) ? cell.real : cell.real.toFixed(2)}</span>}
                  </td>
                  <td style={{ padding: "7px 14px", textAlign: "center", color: dark ? "#4A6A80" : "#90A4AE", fontFamily: "'JetBrains Mono',monospace" }}>{!cell || cell.na || cell.isBool ? "—" : cell.meta}</td>
                  <td style={{ padding: "7px 14px", textAlign: "center" }}>
                    {!cell || cell.na ? <PctDot v={null} dark={dark} /> : <PctDot v={cell.pct} dark={dark} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "9px 16px", borderTop: `1px solid ${borderClr}`, fontSize: 11, color: dark ? "#4A6A80" : "#90A4AE", display: "flex", justifyContent: "space-between" }}>
          <span>{rows.filter(r => r.cell && !r.cell.na).length} de {rows.length} entidades con dato</span>
          <span>Cumplimiento global: <span style={{ color: pctColor(indicator.globalPct) }}>{indicator.globalPct?.toFixed(1) ?? "N/A"}%</span></span>
        </div>
      </div>
    </div>
  );
}

// ─── MainTable ────────────────────────────────────────────────────────────────
export function MainTable({ entities, domainIndGlobal, domainGlobal, onSelectEntity, onDownload, hasData, dark }) {
  const [sortKey,   setSortKey]   = useState("global");
  const [activeInd, setActiveInd] = useState(null);
  const [checked,   setChecked]   = useState(new Set());
  const [entSearch, setEntSearch] = useState("");
  const [dropOpen,  setDropOpen]  = useState(false);

  const names     = useMemo(() => entities.map(e => e.name).sort((a, b) => a.localeCompare(b)), [entities]);
  const filtNames = useMemo(() => entSearch ? names.filter(n => n.toLowerCase().includes(entSearch.toLowerCase())) : names, [names, entSearch]);
  const toggle    = name => setChecked(prev => { const n = new Set(prev); n.has(name) ? n.delete(name) : n.add(name); return n; });
  const toggleAll = () => setChecked(prev => prev.size > 0 ? new Set() : new Set(names));

  const filtered = useMemo(() => {
    const as = checked.size > 0 ? checked : null;
    let list = as ? entities.filter(e => as.has(e.name)) : [...entities];
    if (activeInd) return list.sort((a, b) => {
      const ca = a.cells[`${activeInd.domain}_${activeInd.row}`], cb = b.cells[`${activeInd.domain}_${activeInd.row}`];
      return ((!cb || cb.na) ? -1 : (cb.pct ?? 0)) - ((!ca || ca.na) ? -1 : (ca.pct ?? 0));
    });
    if (sortKey === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortKey === "global") list.sort((a, b) => (b.globalPct ?? -1) - (a.globalPct ?? -1));
    else list.sort((a, b) => (b.domainPcts[sortKey] ?? -1) - (a.domainPcts[sortKey] ?? -1));
    return list;
  }, [entities, sortKey, activeInd, checked]);

  const domGroups = DOMAINS.map(d => ({ d, inds: domainIndGlobal[d] || [] }));
  const handleCode = (ind, e) => { e.stopPropagation(); setActiveInd(activeInd?.code === ind.code ? null : ind); };

  const thBg      = dark ? "#0F1923" : "#EEF2F7";
  const thColor   = dark ? "#7A9AB8" : "#4A5A6A";
  const thBorderB = dark ? "#1E3048" : "#C0CDD8";

  return (
    <div className="db-table-wrap" onClick={() => dropOpen && setDropOpen(false)}>
      {/* ── Título + botón descarga ── */}
      <div className="db-table-controls">
        <h2 style={{ fontWeight: 700, color: dark ? "#B0C8E0" : "#2A3A4E", fontSize: 13, textTransform: "uppercase", letterSpacing: .8, flex: 1, margin: 0 }}>
          Detalle por Entidad e Indicador
        </h2>
        {hasData && (
          <button onClick={onDownload}
            style={{ background: "linear-gradient(135deg,#2A5AA0,#3B6CB7)", color: "white", borderRadius: 8, padding: "7px 16px", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6, boxShadow: "0 2px 8px rgba(42,90,160,.3)", whiteSpace: "nowrap", border: "none", cursor: "pointer" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path d="M12 3v13M7 11l5 5 5-5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5 20h14" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            Descargar Reporte Calculado
          </button>
        )}
      </div>

      {/* ── Barra de filtros rediseñada ── */}
      <div style={{
        padding: "12px 20px",
        borderBottom: `1px solid ${dark ? "#1E3048" : "#E0EAF2"}`,
        background: dark
          ? "linear-gradient(90deg,#0F1923,#131E2C)"
          : "linear-gradient(90deg,#F0F6FF,#EAF2FD)",
        display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap",
      }} onClick={e => e.stopPropagation()}>

        {/* ── Dropdown instituciones ── */}
        <div style={{ position: "relative" }}>
          <button
            onClick={e => { e.stopPropagation(); setDropOpen(v => !v); }}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              border: `1.5px solid ${checked.size > 0 ? (dark ? "#3B6CB7" : "#2A5AA0") : (dark ? "#253545" : "#B8CCE8")}`,
              borderRadius: 9, padding: "7px 13px",
              background: checked.size > 0 ? (dark ? "#162848" : "#EBF3FD") : (dark ? "#162030" : "white"),
              fontSize: 12, color: dark ? "#B0C8E0" : "#1A2438",
              fontFamily: "'Outfit',sans-serif", cursor: "pointer",
              minWidth: 220, transition: "all .15s",
              boxShadow: checked.size > 0 ? `0 0 0 2px ${dark ? "#3B6CB744" : "#2A5AA022"}` : "none",
            }}>
            {/* Icono filtro */}
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
              <path d="M3 6h18M7 12h10M11 18h2"
                stroke={checked.size > 0 ? (dark ? "#90B4D8" : "#2A5AA0") : (dark ? "#5A7A9A" : "#78909C")}
                strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <span style={{
              flex: 1, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              fontWeight: checked.size > 0 ? 600 : 400,
              color: checked.size > 0 ? (dark ? "#90B4D8" : "#1A4A8A") : (dark ? "#8AAAC0" : "#455A64"),
            }}>
              {checked.size === 0
                ? "Todas las instituciones"
                : checked.size === 1
                  ? [...checked][0]
                  : `${checked.size} instituciones`}
            </span>
            {checked.size > 0 && (
              <span style={{
                background: dark ? "#3B6CB7" : "#2A5AA0", color: "white",
                borderRadius: 10, padding: "1px 6px", fontSize: 10, fontWeight: 700, flexShrink: 0,
              }}>{checked.size}</span>
            )}
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ flexShrink: 0 }}>
              <path d={dropOpen ? "M2 7L5 3L8 7" : "M2 3L5 7L8 3"}
                stroke={dark ? "#5A7A9A" : "#78909C"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {dropOpen && (
            <div style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 50,
              background: dark ? "#131E2C" : "white",
              border: `1.5px solid ${dark ? "#1E3048" : "#C8D8E8"}`,
              borderRadius: 12, boxShadow: "0 10px 36px rgba(26,31,46,.18)",
              width: 295, display: "flex", flexDirection: "column", overflow: "hidden",
            }} onClick={e => e.stopPropagation()}>

              {/* Search */}
              <div style={{ padding: "10px 12px", borderBottom: `1px solid ${dark ? "#1E3048" : "#EEF2F8"}`, background: dark ? "#0F1923" : "#F7FAFE" }}>
                <div style={{ position: "relative" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                    style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                    <circle cx="11" cy="11" r="7" stroke={dark ? "#4A6A80" : "#90A4AE"} strokeWidth="2" />
                    <path d="M16.5 16.5L21 21" stroke={dark ? "#4A6A80" : "#90A4AE"} strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <input
                    type="text" value={entSearch}
                    onChange={e => setEntSearch(e.target.value)}
                    placeholder="Buscar institución..." autoFocus
                    style={{
                      width: "100%", paddingLeft: 30, paddingRight: 10, paddingTop: 7, paddingBottom: 7,
                      background: dark ? "#162030" : "white",
                      border: `1.5px solid ${dark ? "#253545" : "#D0DCE8"}`,
                      borderRadius: 7, fontSize: 12,
                      color: dark ? "#C0D4E8" : "#1A2438",
                      outline: "none", fontFamily: "'Outfit',sans-serif",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {/* Select all */}
              <div style={{
                padding: "8px 14px", borderBottom: `1px solid ${dark ? "#1E3048" : "#EEF2F8"}`,
                display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
                background: dark ? "#162030" : "#F0F6FE", transition: "background .12s",
              }}
                onClick={toggleAll}
                onMouseEnter={e => e.currentTarget.style.background = dark ? "#1A2838" : "#E8F2FF"}
                onMouseLeave={e => e.currentTarget.style.background = dark ? "#162030" : "#F0F6FE"}>
                <div style={{
                  width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                  border: `2px solid ${checked.size === names.length && names.length > 0 ? "#3B6CB7" : (dark ? "#2A3E58" : "#B0C8E0")}`,
                  background: checked.size === names.length && names.length > 0 ? "#3B6CB7" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center", transition: "all .1s",
                }}>
                  {checked.size === names.length && names.length > 0 && (
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <path d="M1.5 4.5L3.5 6.5L7.5 2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: dark ? "#B0C8E0" : "#1A2438" }}>
                  {checked.size === 0 ? "Seleccionar todas" : `Todas (${names.length})`}
                </span>
                {checked.size > 0 && checked.size < names.length && (
                  <span style={{ fontSize: 10, color: dark ? "#5A7A9A" : "#78909C", marginLeft: "auto" }}>
                    {checked.size} selec.
                  </span>
                )}
              </div>

              {/* List */}
              <div style={{ maxHeight: 260, overflowY: "auto" }}>
                {filtNames.length === 0 && (
                  <div style={{ padding: "16px 14px", fontSize: 12, color: dark ? "#4A6A80" : "#90A4AE", textAlign: "center" }}>
                    Sin resultados
                  </div>
                )}
                {filtNames.map(name => {
                  const c = checked.has(name);
                  return (
                    <div key={name} onClick={() => toggle(name)}
                      style={{
                        display: "flex", alignItems: "center", gap: 10,
                        padding: "7px 14px", cursor: "pointer",
                        background: c ? (dark ? "#162848" : "#EBF3FD") : "transparent",
                        borderBottom: `1px solid ${dark ? "#1A2838" : "#F4F7FA"}`,
                        transition: "background .1s",
                      }}
                      onMouseEnter={e => !c && (e.currentTarget.style.background = dark ? "#1A2838" : "#F7FAFE")}
                      onMouseLeave={e => !c && (e.currentTarget.style.background = "transparent")}>
                      <div style={{
                        width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                        border: `2px solid ${c ? "#3B6CB7" : (dark ? "#2A3E58" : "#B0C8E0")}`,
                        background: c ? "#3B6CB7" : "transparent",
                        display: "flex", alignItems: "center", justifyContent: "center", transition: "all .1s",
                      }}>
                        {c && (
                          <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                            <path d="M1.5 4.5L3.5 6.5L7.5 2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                      <span style={{ fontSize: 12, color: dark ? "#B0C8E0" : "#1A2438", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: c ? 600 : 400 }}>
                        {name}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div style={{
                padding: "8px 14px", borderTop: `1px solid ${dark ? "#1E3048" : "#EEF2F8"}`,
                display: "flex", justifyContent: "space-between", alignItems: "center",
                background: dark ? "#0F1923" : "#F7FAFE",
              }}>
                <span style={{ fontSize: 11, color: dark ? "#5A7A9A" : "#78909C" }}>
                  {checked.size > 0 ? `${checked.size} de ${names.length}` : `${names.length} total`}
                </span>
                {checked.size > 0 && (
                  <button
                    onClick={e => { e.stopPropagation(); setChecked(new Set()); setDropOpen(false); }}
                    style={{
                      fontSize: 11, fontWeight: 700, color: "white",
                      background: "linear-gradient(135deg,#B71C1C,#C62828)",
                      border: "none", borderRadius: 6, padding: "4px 10px", cursor: "pointer",
                      boxShadow: "0 2px 6px rgba(183,28,28,.3)",
                    }}>
                    Limpiar filtro
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Sort selector ── */}
        {!activeInd && (
          <div style={{ position: "relative" }}>
            <select value={sortKey} onChange={e => setSortKey(e.target.value)}
              style={{
                appearance: "none", WebkitAppearance: "none",
                padding: "7px 34px 7px 13px",
                border: `1.5px solid ${dark ? "#253545" : "#B8CCE8"}`,
                borderRadius: 9, fontSize: 12, fontWeight: 500,
                color: dark ? "#B0C8E0" : "#2A3848",
                background: dark ? "#162030" : "white",
                cursor: "pointer", outline: "none",
                fontFamily: "'Outfit',sans-serif",
                minWidth: 200,
              }}>
              <option value="global">↓ % Cumplimiento Global</option>
              <option value="name">A–Z Nombre</option>
              {DOMAINS.map(d => <option key={d} value={d}>↓ {d}</option>)}
            </select>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
              style={{ position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <path d="M2 3L5 7L8 3" stroke={dark ? "#5A7A9A" : "#78909C"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}

        {/* ── Indicador activo pill ── */}
        {activeInd && (
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            background: dark ? "#162030" : "#EEF3FB",
            border: `1.5px solid ${dark ? "#253545" : "#A8BDE0"}`,
            borderRadius: 9, padding: "6px 13px",
            flexWrap: "wrap", flex: 1,
          }}>
            <div style={{
              background: "#3B6CB722", border: "1px solid #3B6CB755",
              borderRadius: 5, padding: "2px 8px",
              fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, fontSize: 11,
              color: dark ? "#6090C8" : "#1E3E7A",
            }}>{activeInd.code}</div>
            <span style={{ fontSize: 11, color: dark ? "#7A9AB8" : "#455A64", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 300 }} title={activeInd.indText}>
              {activeInd.indText}
            </span>
            <span style={{ color: pctColor(activeInd.globalPct), fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, fontSize: 11, marginLeft: "auto" }}>
              {activeInd.globalPct?.toFixed(1) ?? "N/A"}%
            </span>
            <button onClick={() => setActiveInd(null)}
              style={{
                background: "linear-gradient(135deg,#3B6CB7,#2A5AA0)", color: "white",
                borderRadius: 6, padding: "3px 10px", fontSize: 11, fontWeight: 700,
                border: "none", cursor: "pointer", boxShadow: "0 2px 6px rgba(59,108,183,.35)",
                display: "flex", alignItems: "center", gap: 4,
              }}>
              ✕ Limpiar
            </button>
          </div>
        )}
      </div>

      {/* ── Tabla ── */}
      <div className="db-table-scroll">
        <table className="db-table">
          <thead>
            <tr>
              <th rowSpan={2} style={{ background: thBg, color: thColor, borderBottom: `2px solid ${thBorderB}`, borderRight: `2px solid ${thBorderB}`, position: "sticky", left: 0, zIndex: 11, minWidth: 140 }}>
                {activeInd ? <span style={{ fontSize: 9, color: dark ? "#5A7A9A" : "#78909C" }}>Ranking · {activeInd.code}</span> : "Entidad"}
              </th>
              {domGroups.map(({ d, inds }) => (
                <th key={d} colSpan={inds.length + 1}
                  style={{ background: dark ? "#162030" : "#F0F4F8", color: thColor, fontWeight: 700, fontSize: 10, textTransform: "uppercase", letterSpacing: .6, borderBottom: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, borderLeft: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, borderRight: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, textAlign: "center", padding: "7px 6px" }}>
                  {d}
                </th>
              ))}
              <th rowSpan={2} style={{ background: "#3B6CB7", color: "white", fontWeight: 700, fontSize: 10, textTransform: "uppercase", textAlign: "center", whiteSpace: "nowrap", padding: "6px 10px" }}>
                % Cumplimiento<br />Global
              </th>
            </tr>
            <tr>
              {domGroups.map(({ d, inds }) => [
                ...inds.map(ind => {
                  const isActive = activeInd?.code === ind.code;
                  const desc = CODE_DESC[ind.code] || ind.indText;
                  return (
                    <th key={ind.row}
                      style={{ background: isActive ? (dark ? "#1A2E44" : "#D8E6F2") : (dark ? "#0F1923" : "#F7FAFE"), fontSize: 9, textAlign: "center", padding: "6px 5px", borderLeft: `1px solid ${dark ? "#1E3048" : "#D0D8E4"}`, borderRight: `1px solid ${dark ? "#1E3048" : "#D0D8E4"}` }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <CodeChipWithTooltip
                          code={ind.code}
                          isActive={isActive}
                          desc={desc}
                          dark={dark}
                          onClick={e => handleCode(ind, e)}
                        />
                      </div>
                    </th>
                  );
                }),
                <th key={d + "_s"}
                  style={{ background: dark ? "#162030" : "#EEF2F7", color: dark ? "#5A7A9A" : "#5A6A7A", fontWeight: 700, fontSize: 8, textAlign: "center", padding: "4px 5px", borderLeft: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, borderRight: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, whiteSpace: "normal", lineHeight: 1.3, maxWidth: 58 }}>
                  % Cumplimiento<br />de {d.charAt(0) + d.slice(1).toLowerCase()}
                </th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {filtered.map((ent, idx) => (
              <tr key={ent.name} onClick={() => onSelectEntity(ent)}>
                <td className="db-entity-cell">
                  {activeInd && <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, color: dark ? "#4A6A80" : "#90A4AE", marginRight: 5 }}>{idx + 1}.</span>}
                  <a href={getInstLink(ent.name)} target="_blank" rel="noopener noreferrer"
                    style={{ color: "#3B6CB7", textDecoration: "none", fontWeight: 500 }}
                    onClick={e => e.stopPropagation()} title={ent.name}>
                    {ent.name}
                  </a>
                </td>
                {domGroups.map(({ d, inds }) => [
                  ...inds.map((ind, ii) => {
                    const cell = ent.cells[`${d}_${ind.row}`];
                    const isAC = activeInd?.code === ind.code;
                    return (
                      <td key={ind.row}
                        style={{ textAlign: "center", padding: "5px 4px", borderLeft: ii === 0 ? `2px solid ${dark ? "#253545" : "#B0BCC8"}` : `1px solid ${dark ? "#1A2E44" : "#D8E2EC"}`, background: isAC ? (idx % 2 === 0 ? (dark ? "#1A2E44" : "#EAF0F8") : (dark ? "#1E3250" : "#E0ECF8")) : undefined }}>
                        {!cell || cell.na
                          ? <PctDot v={null} dark={dark} />
                          : cell.isBool
                            ? <span style={{ color: dark ? "#C0D4E8" : "#1A2438", fontSize: 11 }}>{cell.boolVal}</span>
                            : <PctDot v={cell.pct} dark={dark} />
                        }
                      </td>
                    );
                  }),
                  <td key={d + "_s"}
                    style={{ textAlign: "center", borderLeft: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, borderRight: `2px solid ${dark ? "#253545" : "#B0BCC8"}`, background: idx % 2 === 1 ? (dark ? "#162030" : "#F0F4F8") : (dark ? "#1A2838" : "#F7FAFE"), padding: "5px 6px" }}>
                    <PctDot v={ent.domainPcts[d]} dark={dark} />
                  </td>,
                ])}
                <td style={{ textAlign: "center", background: idx % 2 === 1 ? (dark ? "#162030" : "#E8EFF8") : (dark ? "#1A2838" : "#EEF4FB"), padding: "5px 8px" }}>
                  <PctDot v={ent.globalPct} dark={dark} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <div style={{ padding: 40, textAlign: "center", color: dark ? "#3A5070" : "#90A4AE" }}>Sin resultados</div>
        )}
      </div>

      <div style={{ padding: "8px 18px", borderTop: `2px solid ${dark ? "#1E3048" : "#EEF2F8"}`, color: dark ? "#5A7A9A" : "#445566", fontSize: 11, textAlign: "right", background: dark ? "#0F1923" : "#F7FAFE" }}>
        {filtered.length} de {entities.length} Entidades · Clic en fila = detalle · Clic en código = ranking inline
      </div>
    </div>
  );
}