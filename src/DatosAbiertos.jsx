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

// ════════════════════════════════════════════════════════════════════════════════
//  PeriodFilterBar — selector desplegable de período de reporte
//  Muestra un dropdown con todos los períodos disponibles (cargados desde Supabase).
//  Durante la carga muestra un skeleton animado en lugar del botón.
//  Al seleccionar un período llama a onSelect(id) y cierra el dropdown.
//  El overlay transparente (z-index 199) cierra el dropdown al hacer clic fuera.
// ════════════════════════════════════════════════════════════════════════════════
function PeriodFilterBar({ periods, selectedId, onSelect, loading, dark }) {
  const [open, setOpen] = useState(false); // Controla visibilidad del dropdown

  const selected = periods.find(p => p.id === selectedId); // Período actualmente seleccionado

  // Estado de carga: muestra un skeleton en lugar del selector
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
      {/* Ícono de filtro */}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
        <path d="M3 6h18M7 12h10M11 18h2" stroke="rgba(255,255,255,0.85)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.85)", textTransform: "uppercase", letterSpacing: 0.8, flexShrink: 0, fontFamily: "'Outfit', sans-serif" }}>
        Filtrar por Período de reporte
      </span>

      {/* Si no hay períodos cargados muestra un mensaje en lugar del selector */}
      {periods.length === 0 ? (
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", fontFamily: "'JetBrains Mono',monospace" }}>
          Sin períodos cargados
        </span>
      ) : (
        <div style={{ position: "relative" }}>
          {/* Botón que muestra el período activo y el chevron de apertura */}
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
            {/* Chevron: apunta arriba si abierto, abajo si cerrado */}
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d={open ? "M2 7L5 3L8 7" : "M2 3L5 7L8 3"} stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {/* Lista de opciones del dropdown */}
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
                      // Separador entre items — omite el último
                      borderBottom: i < periods.length - 1 ? `1px solid ${dark ? "#1E3048" : "#EEF2F8"}` : "none",
                      display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 10,
                    }}
                    // Hover inline — solo para items no seleccionados
                    onMouseEnter={e => !isSel && (e.currentTarget.style.background = dark ? "#1A2838" : "#F0F6FE")}
                    onMouseLeave={e => !isSel && (e.currentTarget.style.background = "transparent")}>
                    <span>{p.period_label}</span>
                  </div>
                );
              })}
            </div>
          )}
          {/* Overlay invisible que cierra el dropdown al hacer clic fuera de él */}
          {open && <div style={{ position: "fixed", inset: 0, zIndex: 199 }} onClick={() => setOpen(false)} />}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  DarkModeToggle — botón flotante de cambio de tema claro/oscuro
//  Posición y estilos definidos en styles.js mediante la clase .dark-toggle-btn.
// ════════════════════════════════════════════════════════════════════════════════
function DarkModeToggle({ dark, onToggle }) {
  return (
    <button className="dark-toggle-btn" onClick={onToggle} title={dark ? "Modo claro" : "Modo oscuro"}>
      {dark ? "☀️" : "🌙"}
    </button>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  Helpers de color para el Excel exportado
//  SheetJS usa formato ARGB sin "#" (ej. "FF3B6CB7" = alpha FF + RGB 3B6CB7)
// ════════════════════════════════════════════════════════════════════════════════

// Devuelve el color de relleno ARGB según el % de cumplimiento
// Umbrales: ≥80 → verde, ≥50 → azul, <50 → naranja, null/NaN → gris
function pctFillColor(v) {
  if (v === null || v === undefined || isNaN(v)) return "FFB0BEC5"; // Gris — N/A
  if (v >= 80) return "FF4EB2AE";  // Verde-azulado — cumplido
  if (v >= 50) return "FF4E7AB2";  // Azul — cumplimiento parcial
  return "FFF78614";               // Naranja — sin cumplir
}

// Devuelve el color de fondo ARGB del dominio para cabeceras de columna
function domainFillColor(domain) {
  const map = {
    CONTEXTO: "FF3B6CB7",
    DATOS:    "FF3B8FA8",
    IMPACTO:  "FFC0582A",
    USO:      "FF5B7FA6",
  };
  return map[domain] || "FF3B6CB7"; // Fallback al color de CONTEXTO
}

// Construye un objeto de celda SheetJS con estilos opcionales (requiere xlsx-js-style
// o que SheetJS se invoque con { cellStyles: true } para que Excel respete los colores).
// Si no se pasan parámetros de estilo, devuelve una celda básica sin estilo.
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

// ════════════════════════════════════════════════════════════════════════════════
//  buildExcel — genera y descarga el archivo .xlsx con 3 hojas:
//
//  Hoja 1 — "Datos_Originales":  matriz entidad × indicador con valores crudos
//  Hoja 2 — "Cálculo_Indicadores": % de cumplimiento global por indicador y dominio
//  Hoja 3 — "Resumen_Entidades":   % global y por dominio de cada entidad
//
//  El nombre del archivo se resuelve con esta prioridad:
//  1. reportConfig.downloadName configurado por el admin en el panel
//  2. Año extraído de period_start o period_label → "Reporte_Avance_YYYY"
//  3. Fallback genérico "Reporte_Avance"
//
//  Los estilos (colores, negritas) se aplican mediante cell.s y requieren
//  que SheetJS se invoque con { cellStyles: true } en writeFile.
// ════════════════════════════════════════════════════════════════════════════════
function buildExcel(dash, activePeriod) {
  if (!dash) return;

  const wb = XLSX.utils.book_new();

  // ── Resolución del nombre del archivo de descarga ─────────────────────────
  const configuredName = dash?.reportConfig?.downloadName?.trim();
  let downloadName = configuredName ? configuredName.replace(/\s+/g, "_") : null;
  if (!downloadName) {
    // Extrae el año (20XX) de la fecha de inicio o de la etiqueta del período
    const yearSrc = activePeriod?.period_start || activePeriod?.period_label || "";
    const yearMatch = yearSrc.match(/\b(20\d{2})\b/);
    downloadName = yearMatch ? `Reporte_Avance_${yearMatch[1]}` : "Reporte_Avance";
  }

  // ══════════════════════════════════════════════════════════════════════════
  // HOJA 1 — Datos Originales
  // Reconstruye la matriz del Excel original a partir de processed_data.
  // Formato: [DOMINIO | INDICADOR | CÓDIGO | entidad1 | entidad2 | ...]
  // Cada valor de celda se reconstruye desde el objeto cell:
  //   - NA        → "N/A"
  //   - booleano  → "SI" / "NO"
  //   - numérico con meta distinto de real → "real/meta"
  //   - numérico simple → real
  // Se añade una fila vacía como separador entre dominios.
  // ══════════════════════════════════════════════════════════════════════════
  const { entities, indicators } = dash;

  const originalHeader = ["DOMINIO", "INDICADOR", "CÓDIGO", ...entities.map(e => e.name)];
  const originalRows = [originalHeader];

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
          // Si meta ≠ real muestra "real/meta" para reflejar el dato original
          if (cell.meta && cell.meta !== cell.real && !cell.isBool) {
            return `${cell.real}/${cell.meta}`;
          }
          return cell.real ?? "N/A";
        }),
      ];
      originalRows.push(row);
    }
    // Fila vacía entre dominios para facilitar la lectura en Excel
    originalRows.push(new Array(originalHeader.length).fill(""));
  }

  const wsOriginal = XLSX.utils.aoa_to_sheet(originalRows);

  // Aplica estilos celda a celda según su tipo (header, dominio, código, valor)
  const origRange = XLSX.utils.decode_range(wsOriginal["!ref"] || "A1");
  for (let R = origRange.s.r; R <= origRange.e.r; R++) {
    for (let C = origRange.s.c; C <= origRange.e.c; C++) {
      const cellAddr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = wsOriginal[cellAddr];
      if (!cell) continue;

      if (R === 0) {
        // Fila de encabezados — fondo azul oscuro, texto blanco en negrita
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
        // Columna DOMINIO — color propio del dominio, texto blanco
        const domColor = domainFillColor(cell.v);
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: domColor } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 1 && cell.v) {
        // Columna INDICADOR — fondo gris claro, texto oscuro alineado a la izquierda
        cell.s = {
          font: { bold: false, color: { rgb: "FF1A2438" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: "FFF0F4F8" } },
          alignment: { vertical: "center", horizontal: "left", wrapText: true },
        };
      } else if (C === 2 && cell.v) {
        // Columna CÓDIGO — color del dominio al que pertenece según la letra inicial
        const prefix = String(cell.v)[0];
        const codeColors = { C: "FF3B6CB7", D: "FF3B8FA8", I: "FFC0582A", U: "FF5B7FA6" };
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: codeColors[prefix] || "FF3B6CB7" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C >= 3) {
        // Celdas de valor por entidad — color según SI / NO / N/A / numérico
        const val = cell.v;
        let bgRgb = "FFFFFFFF";
        if (val === "SI")  bgRgb = "FFD4EFD4"; // Verde claro
        if (val === "NO")  bgRgb = "FFFDE8D8"; // Naranja claro
        if (val === "N/A") bgRgb = "FFF5F5F5"; // Gris muy claro
        cell.s = {
          font: { bold: false, color: { rgb: val === "N/A" ? "FFAAAAAA" : "FF1A2438" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      }
    }
  }

  // Anchos de columna: dominio estrecho, indicador ancho, código estrecho, entidades fijas
  wsOriginal["!cols"] = [
    { wch: 12 },  // DOMINIO
    { wch: 55 },  // INDICADOR
    { wch: 8  },  // CÓDIGO
    ...entities.map(() => ({ wch: 14 })),
  ];
  wsOriginal["!rows"] = [{ hpt: 28 }]; // Encabezado más alto

  XLSX.utils.book_append_sheet(wb, wsOriginal, "Datos_Originales");

  // ══════════════════════════════════════════════════════════════════════════
  // HOJA 2 — Cálculo de Indicadores
  // Muestra el % de cumplimiento global de cada indicador, subtotales por
  // dominio y un promedio general al final.
  // Los valores se guardan como números (0–100) con 4 decimales.
  // ══════════════════════════════════════════════════════════════════════════
  const calcRows = [["DOMINIO", "INDICADOR", "CÓDIGO", "% CUMPLIMIENTO GLOBAL"]];

  for (const domain of DOMAINS) {
    for (const ind of (dash.domainIndGlobal[domain] || [])) {
      calcRows.push([
        domain,
        ind.indText,
        ind.code,
        +(ind.globalPct?.toFixed(4) ?? ""), // Número con 4 decimales para precisión
      ]);
    }
    // Fila de subtotal del dominio
    calcRows.push(["", `PROMEDIO ${domain}`, "", +(dash.domainGlobal[domain]?.toFixed(4) ?? "")]);
    calcRows.push([]); // Separador visual entre dominios
  }
  // Fila de promedio general al final
  calcRows.push(["", "PROMEDIO GENERAL", "", +(dash.globalPct?.toFixed(4) ?? "")]);

  const wsCalc = XLSX.utils.aoa_to_sheet(calcRows);
  const calcRange = XLSX.utils.decode_range(wsCalc["!ref"] || "A1");

  for (let R = calcRange.s.r; R <= calcRange.e.r; R++) {
    for (let C = calcRange.s.c; C <= calcRange.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = wsCalc[addr];
      if (!cell) continue;

      if (R === 0) {
        // Encabezado
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: "FF1A2A4A" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 0 && cell.v && DOMAINS.includes(cell.v)) {
        // Celda de dominio
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: domainFillColor(cell.v) } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 2 && cell.v) {
        // Celda de código
        const prefix = String(cell.v)[0];
        const codeColors = { C: "FF3B6CB7", D: "FF3B8FA8", I: "FFC0582A", U: "FF5B7FA6" };
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: codeColors[prefix] || "FF3B6CB7" } },
          alignment: { vertical: "center", horizontal: "center" },
        };
      } else if (C === 3 && cell.t === "n") {
        // Celda de % — color según umbral de cumplimiento
        const bgRgb = pctFillColor(cell.v); // El valor ya está en escala 0–100
        cell.s = {
          font: { bold: false, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center" },
          numFmt: "0.00",
        };
      } else if (cell.v && String(cell.v).startsWith("PROMEDIO")) {
        // Filas de subtotal y total — fondo azul muy claro, texto oscuro en negrita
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
  // Una fila por entidad con su % global y % de cada dominio.
  // El encabezado de cada columna de dominio usa el color del dominio.
  // Las filas de datos alternan fondo blanco / azul muy claro para legibilidad.
  // Las celdas de % usan pctFillColor con texto blanco (contraste sobre color).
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
        // Encabezado: columnas de dominio con su color propio, resto azul oscuro
        let bgRgb = "FF1A2A4A";
        if (C >= 2) {
          bgRgb = domainFillColor(DOMAINS[C - 2]); // C=2 → DOMAINS[0], C=3 → DOMAINS[1]...
        }
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center", wrapText: false },
        };
      } else if (C === 0) {
        // Columna de nombre de entidad — filas alternadas blanco / azul muy claro
        const isEven = R % 2 === 0;
        cell.s = {
          font: { bold: false, color: { rgb: "FF1A2438" }, sz: 10 },
          fill: { patternType: "solid", fgColor: { rgb: isEven ? "FFF0F4FB" : "FFFFFFFF" } },
          alignment: { vertical: "center", horizontal: "left" },
        };
      } else if (C >= 1 && cell.t === "n") {
        // Celdas numéricas de % — coloreadas por nivel de cumplimiento
        // La columna % GLOBAL (C=1) se muestra en negrita para destacarla
        const bgRgb = pctFillColor(cell.v);
        cell.s = {
          font: { bold: C === 1, color: { rgb: "FFFFFFFF" }, sz: 11 },
          fill: { patternType: "solid", fgColor: { rgb: bgRgb } },
          alignment: { vertical: "center", horizontal: "center" },
          numFmt: "0.00",
        };
      } else if (cell.v === "") {
        // Celdas vacías (N/A) — fondo gris muy claro, texto gris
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
    ...DOMAINS.map(() => ({ wch: 16 })), // Una columna por dominio
  ];
  wsSummary["!rows"] = [{ hpt: 24 }]; // Encabezado más alto

  XLSX.utils.book_append_sheet(wb, wsSummary, "Resumen_Entidades");

  // Descarga el archivo — cellStyles: true activa los colores en Excel
  XLSX.writeFile(wb, `${downloadName}.xlsx`, { cellStyles: true });
}

// ════════════════════════════════════════════════════════════════════════════════
//  App — componente raíz del dashboard
//  Orquesta todos los bloques principales:
//  - useCKANData:    datos en tiempo real del portal de datos abiertos (CKAN)
//  - usePeriodsData: lista de períodos + datos del período activo (Supabase)
//  - PeriodFilterBar: selector de período
//  - DiamondChart + RadarModal: gráfico de dominio y modal detallado
//  - DomainGaugeChart ×4: un gauge por cada dominio
//  - MainTable: tabla completa de indicadores por entidad
//  - EntityModal: modal de detalle de una entidad al hacer clic en la tabla
//
//  Estados de la UI:
//  - loadingPeriods: carga inicial de la lista de períodos
//  - loadingActive:  carga del período seleccionado
//  - errorPeriods / errorActive: errores de red
//  - periods.length === 0: estado vacío (el admin no ha cargado nada todavía)
// ════════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [selEntity, setSelEntity] = useState(null);   // Entidad seleccionada para el modal de detalle
  const [dark,      setDark]      = useState(false);  // Tema claro/oscuro
  const [radarOpen, setRadarOpen] = useState(false);  // Visibilidad del RadarModal

  const ckan = useCKANData(); // Hook de datos CKAN (portal público)

  const {
    periods,        // Lista de todos los períodos disponibles
    loadingPeriods, // true mientras carga la lista inicial
    errorPeriods,   // Mensaje de error de la lista de períodos
    dash,           // Datos procesados del período activo (null si no hay)
    activePeriod,   // Objeto completo del período activo (para el nombre del Excel)
    loadingActive,  // true mientras carga el período seleccionado
    errorActive,    // Mensaje de error del período activo
    selectedId,     // ID del período actualmente seleccionado
    selectPeriod,   // Función para cambiar el período activo
  } = usePeriodsData();

  // useCallback evita recrear la función en cada render (dash y activePeriod son estables)
  const downloadExcel = useCallback(() => {
    buildExcel(dash, activePeriod);
  }, [dash, activePeriod]);

  return (
    <>
      {/* Estilos globales generados dinámicamente según el tema dark/light */}
      <style>{getStyles(dark)}</style>
      <div className="db-root">
        <main className="db-main">

          {/* ── Estado: cargando lista de períodos ── */}
          {loadingPeriods && (
            <div style={{ padding: "60px 20px", textAlign: "center", color: dark ? "#5A7A9A" : "#7A9AB8" }}>
              <div style={{ width: 62, height: 62, border: `3px solid ${dark ? "#1E3048" : "#C8D8EC"}`, borderTopColor: "#3B6CB7", borderRadius: "50%", margin: "0 auto 14px", animation: "spin 1s linear infinite" }} />
              Cargando datos...
            </div>
          )}

          {/* ── Estado: error al conectar con el backend ── */}
          {errorPeriods && !loadingPeriods && (
            <div style={{ padding: 20, background: dark ? "#2A0E0E" : "#FEF0F0", border: "1px solid #EF5350", borderRadius: 12, color: "#EF5350", fontSize: 13, textAlign: "center" }}>
              Error al conectar con el servidor: {errorPeriods}
            </div>
          )}

          {/* ── Estado: sin períodos cargados — muestra CTA al panel de admin ── */}
          {!loadingPeriods && !errorPeriods && periods.length === 0 && (
            <div className="db-empty">
              <h2 style={{ fontWeight: 700, color: dark ? "#7A9AB8" : "#37474F", fontSize: 22, margin: "8px 0" }}>
                Sin datos disponibles
              </h2>
              <p style={{ color: dark ? "#4A6A80" : "#90A4AE", fontSize: 14, maxWidth: 400, lineHeight: 1.6 }}>
                El administrador aún no ha cargado ningún período de reporte.
              </p>
              {/* Enlace directo al panel de administración */}
              <a href="/admin" target="_blank" rel="noopener noreferrer"
                style={{
                  marginTop: 20, display: "inline-flex", alignItems: "center", gap: 8,
                  background: "linear-gradient(135deg,#2A5AA0,#3B6CB7)", color: "white",
                  padding: "10px 24px", borderRadius: 10, textDecoration: "none",
                  fontSize: 14, fontWeight: 700, boxShadow: "0 4px 14px rgba(59,108,183,0.35)",
                }}>
                Ir al Panel de Administración →
              </a>
              {/* Aunque no haya datos de indicadores, muestra la sección del portal CKAN */}
              <div style={{ width: "100%", maxWidth: 1600, marginTop: 32 }}>
                <PortalSection dark={dark} ckan={ckan} />
              </div>
            </div>
          )}

          {/* ── Estado principal: hay períodos disponibles ── */}
          {!loadingPeriods && periods.length > 0 && (
            <>
              {/* Sección del portal CKAN siempre visible en la parte superior */}
              <PortalSection dark={dark} ckan={ckan} />

              {/* Selector de período de reporte */}
              <PeriodFilterBar
                periods={periods}
                selectedId={selectedId}
                onSelect={selectPeriod}
                loading={loadingPeriods}
                dark={dark}
              />

              {/* ── Cargando el período seleccionado ── */}
              {loadingActive && (
                <div style={{ padding: "40px 20px", textAlign: "center", color: dark ? "#5A7A9A" : "#7A9AB8" }}>
                  <div style={{ width: 42, height: 42, border: `3px solid ${dark ? "#1E3048" : "#C8D8EC"}`, borderTopColor: "#3B6CB7", borderRadius: "50%", margin: "0 auto 12px", animation: "spin 1s linear infinite" }} />
                  Cargando período...
                </div>
              )}

              {/* ── Error al cargar el período seleccionado ── */}
              {errorActive && !loadingActive && (
                <div style={{ padding: 16, background: dark ? "#2A0E0E" : "#FEF0F0", border: "1px solid #EF5350", borderRadius: 10, color: "#EF5350", fontSize: 13 }}>
                  Error al cargar el período: {errorActive}
                </div>
              )}

              {/* ── Datos del período listos: renderiza toda la visualización ── */}
              {dash && !loadingActive && (
                <>
                  {/* Panel superior: DiamondChart + leyenda de dominios + gauges ×4 */}
                  <div className="db-top-panel" style={{ flexDirection: "column", gap: 20 }}>
                    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start", width: "100%" }}>

                      {/* Columna izquierda: % global + DiamondChart + leyenda de dominios */}
                      <div className="db-radar-col" style={{ flexShrink: 0 }}>
                        <div style={{ fontSize: 14, color: dark ? "#5A7A9A" : "#2f3031", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>Cumplimiento Global</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: dark ? "#C8DCF0" : "#1A2438", lineHeight: 1, fontFamily: "'JetBrains Mono',monospace" }}>
                          {dash.radarGlobalPct.toFixed(1)}%
                        </div>
                        <div style={{ fontSize: 11, color: dark ? "#5A7A9A" : "#60676b", marginBottom: 4 }}>
                          {dash.radarCount} inst. con responsable · {dash.totalEntities} totales
                        </div>
                        {/* Clic en el diamante abre el RadarModal con detalle por indicador */}
                        <DiamondChart domainData={dash.radarDomainGlobal} size={280} dark={dark} onClick={() => setRadarOpen(true)} />
                        {/* Leyenda de dominios con % de cada uno debajo del diamante */}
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

                      {/* Divisor vertical entre diamante y gauges (oculto en mobile via CSS) */}
                      <div className="db-divider" />

                      {/* Columna derecha: grid 2×2 de gauges por dominio */}
                      <div style={{ flex: 1, minWidth: 280 }}>
                        <div className="db-charts-grid">
                          {DOMAINS.map(d => <DomainGaugeChart key={d} domain={d} dash={dash} dark={dark} />)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Leyenda de colores de cumplimiento para la tabla */}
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

                  {/* Tabla principal de indicadores — onDownload dispara buildExcel */}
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

        {/* Modal de detalle de entidad (null → cerrado) */}
        <EntityModal entity={selEntity} domainIndGlobal={dash?.domainIndGlobal} onClose={() => setSelEntity(null)} dark={dark} />

        {/* Modal del radar de indicadores — solo se monta cuando hay datos y está abierto */}
        {radarOpen && dash && (
          <RadarModal indicatorData={dash.radarIndicatorGlobal} totalCount={dash.radarCount} dark={dark} onClose={() => setRadarOpen(false)} />
        )}

        {/* Botón flotante de cambio de tema */}
        <DarkModeToggle dark={dark} onToggle={() => setDark(d => !d)} />

        {/* Keyframe de la animación del spinner — declarado aquí para garantizar disponibilidad global */}
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </>
  );
}