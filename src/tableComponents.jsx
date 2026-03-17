import { useState, useMemo, useRef } from "react";
import { DOMAINS, CODE_DESC } from "./constants";
import { pctColor, getInstLink } from "./utils";
import { CLR_NA } from "./constants";
import "./tableComponents.css";

// ════════════════════════════════════════════════════════════════════════════════
//  PctDot
// ════════════════════════════════════════════════════════════════════════════════
function PctDot({ v, dark }) {
  if (v === null || v === undefined || isNaN(v)) {
    return (
      <div className="pct-dot">
        <div className="pct-dot__circle" style={{ background: CLR_NA }} />
        <span className="pct-dot__na">N/A</span>
      </div>
    );
  }
  const color = pctColor(v);
  return (
    <div className="pct-dot">
      <div className="pct-dot__circle" style={{ background: color, boxShadow: `0 0 4px ${color}66` }} />
      <span className="pct-dot__text">{v.toFixed(1)}%</span>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  CodeChipWithTooltip
// ════════════════════════════════════════════════════════════════════════════════
function CodeChipWithTooltip({ code, isActive, desc, onClick, dark }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, dir: "down" });
  const chipRef = useRef(null);

  const handleMouseEnter = () => {
    if (!chipRef.current) return;
    const rect = chipRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dir = spaceBelow < 140 ? "up" : "down";
    setPos({ top: dir === "down" ? rect.bottom + 6 : rect.top - 6, left: rect.left + rect.width / 2, dir });
    setShow(true);
  };

  const domainColors = { C: "#3B6CB7", D: "#3B8FA8", I: "#C0582A", U: "#5B7FA6" };
  const domColor = domainColors[code?.[0]] || "#3B6CB7";

  return (
    <>
      <span
        ref={chipRef}
        className={`code-chip${isActive ? " active" : ""}`}
        onClick={onClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setShow(false)}
      >
        {code}
      </span>

      {show && desc && (
        <div style={{
          position: "fixed",
          top: pos.dir === "down" ? pos.top : "auto",
          bottom: pos.dir === "up" ? (window.innerHeight - pos.top) + 6 : "auto",
          left: Math.min(Math.max(pos.left - 150, 8), window.innerWidth - 316),
          zIndex: 9999,
          width: 300,
          pointerEvents: "none",
        }}>
          {/* Arrow */}
          <div style={{
            position: "absolute",
            [pos.dir === "down" ? "top" : "bottom"]: -6,
            left: Math.min(Math.max(pos.left - Math.min(Math.max(pos.left - 150, 8), window.innerWidth - 316) - 8, 12), 280),
            width: 0, height: 0,
            borderLeft: "7px solid transparent",
            borderRight: "7px solid transparent",
            [pos.dir === "down" ? "borderBottom" : "borderTop"]: `7px solid ${dark ? "rgba(6,14,24,0.97)" : "rgba(15,25,45,0.95)"}`,
          }} />
          <div className="code-chip-tooltip__body" style={{
            background: dark ? "rgba(6,14,24,0.97)" : "rgba(15,25,45,0.95)",
            border: `1px solid ${domColor}55`,
            boxShadow: `0 8px 28px rgba(0,0,0,0.45), 0 0 0 1px ${domColor}22`,
          }}>
            <div className="code-chip-tooltip__accent-bar" style={{ background: `linear-gradient(90deg, ${domColor}, ${domColor}88)` }} />
            <div className="code-chip-tooltip__inner">
              <div className="code-chip-tooltip__badge-row">
                <div className="code-chip-tooltip__badge" style={{ background: domColor + "22", border: `1px solid ${domColor}55`, color: domColor }}>
                  {code}
                </div>
                <div className="code-chip-tooltip__divider" />
                <div className="code-chip-tooltip__domain-name">
                  {{ C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" }[code?.[0]] || ""}
                </div>
              </div>
              <div className="code-chip-tooltip__desc">{desc}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  EntityModal
// ════════════════════════════════════════════════════════════════════════════════
export function EntityModal({ entity, domainIndGlobal, onClose, dark }) {
  if (!entity) return null;

  return (
    <div className="db-modal-backdrop" onClick={onClose}>
      <div className="db-modal" onClick={e => e.stopPropagation()}>
        <div className="db-modal-header">
          <div>
            <div className="entity-modal__name">{entity.name}</div>
            <div className="entity-modal__subtitle">Cumplimiento por dominio e indicador</div>
          </div>
          <div className="entity-modal__header-right">
            <span className="entity-modal__pct-label">% Obtenido de la Institución</span>
            <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 15, fontWeight: 700, color: pctColor(entity.globalPct) }}>
              {entity.globalPct != null ? `${entity.globalPct.toFixed(1)}%` : "N/A"}
            </span>
            <button onClick={onClose} className="entity-modal__close">×</button>
          </div>
        </div>

        <div className="entity-modal__body">
          {DOMAINS.map(domain => {
            const domInds = domainIndGlobal?.[domain] || [];
            return (
              <div key={domain} className="entity-modal__domain-block">
                <div className="entity-modal__domain-head">
                  <span className="entity-modal__domain-label">{domain}</span>
                </div>
                <table className="entity-modal__table">
                  <thead>
                    <tr>
                      {["Código", "Indicador", "Valor", "Meta", "% Entidad"].map((h, i) => (
                        <th key={h} className={`entity-modal__th ${i === 1 ? "entity-modal__th--left" : "entity-modal__th--center"}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {domInds.map(ind => {
                      const cell = entity.cells[`${domain}_${ind.row}`];
                      return (
                        <tr key={ind.row}>
                          <td className="entity-modal__td entity-modal__td--code">{ind.code}</td>
                          <td className="entity-modal__td entity-modal__td--ind">{ind.indText}</td>
                          <td className="entity-modal__td entity-modal__td--center">
                            {!cell || cell.na
                              ? <span className="entity-modal__na">N/A</span>
                              : cell.isBool
                                ? <span className="entity-modal__val">{cell.boolVal}</span>
                                : <span className="entity-modal__val" style={{ fontFamily: "'JetBrains Mono',monospace" }}>
                                    {Number.isInteger(cell.real) ? cell.real : cell.real.toFixed(2)}
                                  </span>
                            }
                          </td>
                          <td className="entity-modal__td entity-modal__td--center">
                            <span className="entity-modal__dash">
                              {!cell || cell.na || cell.isBool ? "—" : cell.meta}
                            </span>
                          </td>
                          <td className="entity-modal__td entity-modal__td--center">
                            <PctDot v={!cell || cell.na ? null : cell.pct} dark={dark} />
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

// ════════════════════════════════════════════════════════════════════════════════
//  MainTable
// ════════════════════════════════════════════════════════════════════════════════
export function MainTable({ entities, domainIndGlobal, domainGlobal, onSelectEntity, onDownload, hasData, dark }) {
  const [sortKey, setSortKey] = useState("global");
  const [activeInd, setActiveInd] = useState(null);
  const [checked, setChecked] = useState(new Set());
  const [entSearch, setEntSearch] = useState("");
  const [dropOpen, setDropOpen] = useState(false);

  const names = useMemo(() => entities.map(e => e.name).sort((a, b) => a.localeCompare(b)), [entities]);
  const filtNames = useMemo(() => entSearch ? names.filter(n => n.toLowerCase().includes(entSearch.toLowerCase())) : names, [names, entSearch]);

  const toggle = name => setChecked(prev => { const n = new Set(prev); n.has(name) ? n.delete(name) : n.add(name); return n; });
  const toggleAll = () => setChecked(prev => prev.size > 0 ? new Set() : new Set(names));

  const filtered = useMemo(() => {
    const as = checked.size > 0 ? checked : null;
    let list = as ? entities.filter(e => as.has(e.name)) : [...entities];
    if (activeInd) return list.sort((a, b) => {
      const ca = a.cells[`${activeInd.domain}_${activeInd.row}`];
      const cb = b.cells[`${activeInd.domain}_${activeInd.row}`];
      return ((!cb || cb.na) ? -1 : (cb.pct ?? 0)) - ((!ca || ca.na) ? -1 : (ca.pct ?? 0));
    });
    if (sortKey === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortKey === "global") list.sort((a, b) => (b.globalPct ?? -1) - (a.globalPct ?? -1));
    else list.sort((a, b) => (b.domainPcts[sortKey] ?? -1) - (a.domainPcts[sortKey] ?? -1));
    return list;
  }, [entities, sortKey, activeInd, checked]);

  const domGroups = DOMAINS.map(d => ({ d, inds: domainIndGlobal[d] || [] }));
  const handleCode = (ind, e) => { e.stopPropagation(); setActiveInd(activeInd?.code === ind.code ? null : ind); };

  return (
    <div className="db-table-wrap" onClick={() => dropOpen && setDropOpen(false)}>

      {/* Controls bar */}
      <div className="db-table-controls">
        <h2 style={{ fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: .8, flex: 1, margin: 0, color: dark ? "#B0C8E0" : "#2A3A4E" }}>
          Detalle por Entidad e Indicador
        </h2>
        {hasData && (
          <button onClick={onDownload} className="db-download-btn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path d="M12 3v13M7 11l5 5 5-5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5 20h14" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            Descargar Reporte Calculado
          </button>
        )}
      </div>

      {/* Filter bar */}
      <div className="table-filter-bar" onClick={e => e.stopPropagation()}>

        {/* Institution dropdown */}
        <div style={{ position: "relative" }}>
          <button className={`table-drop-btn${checked.size > 0 ? " active" : ""}`} onClick={e => { e.stopPropagation(); setDropOpen(v => !v); }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
              <path d="M3 6h18M7 12h10M11 18h2" stroke={checked.size > 0 ? (dark ? "#90B4D8" : "#2A5AA0") : (dark ? "#5A7A9A" : "#78909C")} strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <span className="table-drop-btn__text">
              {checked.size === 0 ? "Todas las instituciones" : checked.size === 1 ? [...checked][0] : `${checked.size} instituciones`}
            </span>
            {checked.size > 0 && <span className="table-drop-btn__badge">{checked.size}</span>}
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d={dropOpen ? "M2 7L5 3L8 7" : "M2 3L5 7L8 3"} stroke={dark ? "#5A7A9A" : "#78909C"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {dropOpen && (
            <div className="table-drop-panel" onClick={e => e.stopPropagation()}>
              <div className="table-drop-search">
                <div className="table-drop-search__input-wrap">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                    style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                    <circle cx="11" cy="11" r="7" stroke={dark ? "#4A6A80" : "#90A4AE"} strokeWidth="2" />
                    <path d="M16.5 16.5L21 21" stroke={dark ? "#4A6A80" : "#90A4AE"} strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <input type="text" value={entSearch} onChange={e => setEntSearch(e.target.value)}
                    placeholder="Buscar institución..." autoFocus className="table-drop-search__input" />
                </div>
              </div>

              <div className="table-drop-all" onClick={toggleAll}>
                <div className={`table-checkbox${checked.size === names.length && names.length > 0 ? " checked" : ""}`}>
                  {checked.size === names.length && names.length > 0 && (
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <path d="M1.5 4.5L3.5 6.5L7.5 2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span className="table-drop-all__label">
                  {checked.size === 0 ? "Seleccionar todas" : `Todas (${names.length})`}
                </span>
                {checked.size > 0 && checked.size < names.length && (
                  <span className="table-drop-all__count">{checked.size} selec.</span>
                )}
              </div>

              <div className="table-drop-list">
                {filtNames.length === 0 && <div className="table-drop-no-results">Sin resultados</div>}
                {filtNames.map(name => {
                  const c = checked.has(name);
                  return (
                    <div key={name} className={`table-drop-item${c ? " selected" : ""}`} onClick={() => toggle(name)}>
                      <div className={`table-checkbox${c ? " checked" : ""}`}>
                        {c && (
                          <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                            <path d="M1.5 4.5L3.5 6.5L7.5 2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                      <span className="table-drop-item__name">{name}</span>
                    </div>
                  );
                })}
              </div>

              <div className="table-drop-footer">
                <span className="table-drop-footer__count">
                  {checked.size > 0 ? `${checked.size} de ${names.length}` : `${names.length} total`}
                </span>
                {checked.size > 0 && (
                  <button className="table-drop-footer__clear"
                    onClick={e => { e.stopPropagation(); setChecked(new Set()); setDropOpen(false); }}>
                    Limpiar filtro
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sort select */}
        {!activeInd && (
          <div className="table-sort-wrap">
            <select value={sortKey} onChange={e => setSortKey(e.target.value)} className="table-sort-select">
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

        {/* Active indicator pill */}
        {activeInd && (
          <div className="table-ind-pill">
            <div className="table-ind-pill__code">{activeInd.code}</div>
            <span className="table-ind-pill__text" title={activeInd.indText}>{activeInd.indText}</span>
            <span style={{ color: pctColor(activeInd.globalPct), fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, fontSize: 11, marginLeft: "auto" }}>
              {activeInd.globalPct?.toFixed(1) ?? "N/A"}%
            </span>
            <button className="table-ind-pill__clear" onClick={() => setActiveInd(null)}>✕ Limpiar</button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="db-table-scroll">
        <table className="db-table">
          <thead>
            <tr>
              <th rowSpan={2} className="db-th-entity">
                {activeInd ? <span style={{ fontSize: 9, color: dark ? "#5A7A9A" : "#78909C" }}>Ranking · {activeInd.code}</span> : "Entidad"}
              </th>
              {domGroups.map(({ d, inds }) => (
                <th key={d} colSpan={inds.length + 1} className="db-th-domain">{d}</th>
              ))}
              <th rowSpan={2} className="db-th-global">% Cumplimiento<br />Global</th>
            </tr>
            <tr>
              {domGroups.map(({ d, inds }) => [
                ...inds.map(ind => (
                  <th key={ind.row} className={`db-th-ind${activeInd?.code === ind.code ? " active" : ""}`}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <CodeChipWithTooltip
                        code={ind.code}
                        isActive={activeInd?.code === ind.code}
                        desc={CODE_DESC[ind.code] || ind.indText}
                        dark={dark}
                        onClick={e => handleCode(ind, e)}
                      />
                    </div>
                  </th>
                )),
                <th key={d + "_s"} className="db-th-domain-sub">
                  % Cumplimiento<br />de {d.charAt(0) + d.slice(1).toLowerCase()}
                </th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {filtered.map((ent, idx) => (
              <tr key={ent.name} onClick={() => onSelectEntity(ent)}>
                <td className="db-entity-cell">
                  {activeInd && (
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, color: dark ? "#4A6A80" : "#90A4AE", marginRight: 5 }}>
                      {idx + 1}.
                    </span>
                  )}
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
                      <td key={ind.row} className="db-td-ind"
                        style={{
                          borderLeft: ii === 0 ? `2px solid ${dark ? "#253545" : "#B0BCC8"}` : `1px solid ${dark ? "#1A2E44" : "#D8E2EC"}`,
                          background: isAC ? (idx % 2 === 0 ? (dark ? "#1A2E44" : "#EAF0F8") : (dark ? "#1E3250" : "#E0ECF8")) : undefined,
                        }}>
                        {!cell || cell.na
                          ? <PctDot v={null} dark={dark} />
                          : cell.isBool
                            ? <span style={{ color: dark ? "#C0D4E8" : "#1A2438", fontSize: 11 }}>{cell.boolVal}</span>
                            : <PctDot v={cell.pct} dark={dark} />
                        }
                      </td>
                    );
                  }),
                  <td key={d + "_s"} className={idx % 2 === 1 ? "db-td-domain-sub-odd" : "db-td-domain-sub-even"}>
                    <PctDot v={ent.domainPcts[d]} dark={dark} />
                  </td>,
                ])}
                <td className={idx % 2 === 1 ? "db-td-global-odd" : "db-td-global-even"}>
                  <PctDot v={ent.globalPct} dark={dark} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <div className="db-table-empty">Sin resultados</div>}
      </div>

      <div className="db-table-footer">
        {filtered.length} de {entities.length} Entidades · Clic en fila = detalle · Clic en código = ranking inline
      </div>
    </div>
  );
}