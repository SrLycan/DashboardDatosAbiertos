// charts.jsx — RadarChart con layout responsive + correcciones 2022
//
// CORRECCIONES vs. versión anterior:
// 1. RadarChartSVG: indicadores ordenados secuencialmente por código (C-001, C-002...).
//    Se elimina el orden por % descendente que rompía la distribución visual.
// 2. DomainGaugeChart C-001: sin popup de lista (hidePopupList=true, siNames=null).
//    El gauge muestra solo el % sin permitir abrir el modal de "Ver lista".
// 3. DomainGaugeChart valores: ahora usa radarIndicatorGlobal que ya viene corregido
//    desde utils.js (C-001 usa n_total como denominador, no radarCount).
// 4. DiamondChart: usa domainData que viene de radarDomainGlobal corregido.

import { useState } from "react";
import { DCFG, DOMAINS, CODE_DESC, DOMAIN_CHART_LABELS, CODE_SHORT } from "./constants";
import { pctColor, getInstLink, detectPortafolioRow } from "./utils";

// ════════════════════════════════════════════════════════════════════════════════
//  sortCodesByOrder — ordena los códigos de indicadores secuencialmente.
//  Orden: primero por dominio (C→D→I→U), luego por número (001, 002, 003...).
//  Esto garantiza C-001, C-002, C-003, D-001, D-002... en el RadarChart.
// ════════════════════════════════════════════════════════════════════════════════
function sortCodesByOrder(codes) {
  const domainOrder = { C: 0, D: 1, I: 2, U: 3 };
  return [...codes].sort((a, b) => {
    const da = domainOrder[a[0]] ?? 9;
    const db = domainOrder[b[0]] ?? 9;
    if (da !== db) return da - db;
    const na = parseInt(a.replace(/\D/g, ""), 10) || 0;
    const nb = parseInt(b.replace(/\D/g, ""), 10) || 0;
    return na - nb;
  });
}

// ════════════════════════════════════════════════════════════════════════════════
//  DiamondChart
// ════════════════════════════════════════════════════════════════════════════════
export function DiamondChart({ domainData, size = 300, dark, onClick }) {
  const [hov, setHov] = useState(null);

  const PAD = 48;
  const svgW = size + PAD * 2;
  const svgH = size + PAD * 2;
  const cx = svgW / 2, cy = svgH / 2, maxR = size / 2;

  const domainKeys = ["CONTEXTO", "DATOS", "IMPACTO", "USO"];
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

  const levels = [1, 0.75, 0.5, 0.25];
  const gridStroke = dark ? "#253545" : "#C8D4E0";

  const levelFills = dark
    ? ["#1A2A3C", "#162030", "#121A28", "#0E1520"]
    : ["#E0E8F2", "#E8EEF8", "#EFF4FA", "#F5F8FC"];

  const dataPoints = domainKeys.map((d, i) => {
    const v = Math.min(Math.max((domainData[d] ?? 0) / 100, 0), 1);
    return pt(angles[i], maxR * v);
  });

  const allVals = domainKeys.map(d => domainData[d]).filter(v => v != null);
  const globalAvg = allVals.length > 0 ? allVals.reduce((a, b) => a + b, 0) / allVals.length : null;

  const hovTooltip = hov ? (() => {
    const idx = domainKeys.indexOf(hov);
    const [px, py] = dataPoints[idx];
    const pct = domainData[hov];
    const color = DCFG[hov].color;
    const boxW = 110, boxH = 44;
    const bx = 4;
    const by = Math.max(4, Math.min(py - boxH / 2, svgH - boxH - 4));
    return { hov, px, py, pct, color, bx, by, boxW, boxH };
  })() : null;

  return (
    <div
      onClick={onClick}
      style={{ cursor: "pointer", display: "inline-flex", flexDirection: "column", alignItems: "center" }}
      title="Clic para ver detalle por indicador"
    >
      <svg
        width={svgW} height={svgH}
        viewBox={`0 0 ${svgW} ${svgH}`}
        style={{ overflow: "visible", background: dark ? "#131E2C" : "white", borderRadius: 8 }}
      >
        {levels.map((lv, li) => (
          <polygon key={lv}
            points={angles.map(a => pt(a, maxR * lv)).map(([x, y]) => `${x},${y}`).join(" ")}
            fill={levelFills[li]} stroke={gridStroke} strokeWidth=".7" />
        ))}

        {angles.map((a, i) => {
          const [ex, ey] = pt(a, maxR);
          return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />;
        })}

        <polygon
          points={dataPoints.map(([x, y]) => `${x},${y}`).join(" ")}
          fill="rgba(59,108,183,0.18)" stroke="#3B6CB7" strokeWidth="2"
          strokeLinejoin="round" strokeDasharray="5,3" />

        {domainKeys.map((d, i) => {
          const labelR = maxR + 22;
          const [lx, ly] = pt(angles[i], labelR);
          let anchor = "middle";
          if (lx < cx - 8) anchor = "end";
          if (lx > cx + 8) anchor = "start";
          const color = DCFG[d].color;
          const pct = domainData[d];
          const isH = hov === d;
          return (
            <g key={d} onMouseEnter={() => setHov(d)} onMouseLeave={() => setHov(null)} style={{ cursor: "pointer" }}>
              {isH && (
                <rect
                  x={anchor === "end" ? lx - 66 : anchor === "start" ? lx - 4 : lx - 33}
                  y={ly - 18} width={68} height={36} rx={5}
                  fill={color} opacity=".13" />
              )}
              <text x={lx} y={ly} textAnchor={anchor}
                fontSize={isH ? "10" : "9"} fontWeight="800"
                fill={color} fontFamily="'Outfit',sans-serif">
                {d}
              </text>
              <text x={lx} y={ly + 14} textAnchor={anchor}
                fontSize="9" fontWeight="700"
                fill={dark ? "#8AAAC0" : "#445566"} fontFamily="'JetBrains Mono',monospace">
                {pct != null ? `${pct.toFixed(1)}%` : "—"}
              </text>
            </g>
          );
        })}

        {domainKeys.map((d, i) => {
          const [px, py] = dataPoints[i];
          const color = DCFG[d].color;
          const isH = hov === d;
          return (
            <circle key={`dot-${d}`} cx={px} cy={py} r={isH ? 8 : 6}
              fill={color} stroke="white" strokeWidth="2"
              style={{ cursor: "pointer", transition: "r .15s" }}
              onMouseEnter={() => setHov(d)} onMouseLeave={() => setHov(null)} />
          );
        })}

        {hovTooltip && (() => {
          const { hov: hd, px, py, pct, color, bx, by, boxW, boxH } = hovTooltip;
          return (
            <g style={{ pointerEvents: "none" }}>
              <line x1={px} y1={py} x2={bx + boxW} y2={by + boxH / 2}
                stroke={color} strokeWidth=".9" strokeDasharray="3,2" opacity=".45" />
              <rect x={bx + 2} y={by + 3} width={boxW} height={boxH} rx={7}
                fill="rgba(0,0,0,0.22)" />
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill="none" stroke={color} strokeWidth="1.3" opacity=".6" />
              <rect x={bx + 1} y={by} width={boxW - 2} height={4} rx={3}
                fill={color} opacity=".85" />
              <text x={bx + 10} y={by + 18} fontSize="9" fontWeight="800"
                fill={color} fontFamily="'Outfit',sans-serif" letterSpacing=".4">
                {hd}
              </text>
              <text x={bx + 10} y={by + 34} fontSize="13" fontWeight="900"
                fill="rgba(220,238,255,0.95)" fontFamily="'JetBrains Mono',monospace">
                {pct != null ? `${pct.toFixed(1)}%` : "—"}
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarChartSVG — spider chart SVG
//
//  CORRECCIÓN: Los códigos se ordenan secuencialmente (C-001, C-002, D-001...)
//  usando sortCodesByOrder() en lugar del orden de inserción del objeto.
// ════════════════════════════════════════════════════════════════════════════════
function RadarChartSVG({ indicatorData, totalCount, size = 300, dark, hoveredCode, setHoveredCode }) {
  const PAD = 80, svgW = size + PAD * 2, svgH = size + PAD * 2;
  const cx = svgW / 2, cy = svgH / 2, maxR = size / 2;

  // CORRECCIÓN: ordenar códigos secuencialmente
  const rawCodes = Object.keys(indicatorData || {});
  const codes = sortCodesByOrder(rawCodes);
  const n = codes.length;
  if (!n) return null;

  const angles = codes.map((_, i) => (i / n) * 2 * Math.PI - Math.PI / 2);

  const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const levels = [1, .75, .5, .25];
  const gridStroke = dark ? "#253545" : "#C8D4E0";
  const levelFills = dark
    ? ["#1A2A3C", "#162030", "#121A28", "#0E1520"]
    : ["#E0E8F2", "#E8EEF8", "#EFF4FA", "#F5F8FC"];

  const dc = { C: DCFG.CONTEXTO.color, D: DCFG.DATOS.color, I: DCFG.IMPACTO.color, U: DCFG.USO.color };

  const dpts = codes.map((code, i) => {
    const v = Math.min(Math.max((indicatorData[code] ?? 0) / 100, 0), 1);
    return pt(angles[i], maxR * v);
  });

  const hovDesc = hoveredCode ? CODE_DESC[hoveredCode] : null;
  const TOOLTIP_W = 220;

  const buildLines = (desc, maxChars = 34) => {
    if (!desc) return [];
    const words = desc.split(" ");
    const lines = [];
    let line = "";
    words.forEach(w => {
      const test = line ? line + " " + w : w;
      if (test.length > maxChars) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  };

  return (
    <svg
      width={svgW} height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      style={{ overflow: "visible", background: dark ? "#131E2C" : "white", borderRadius: 8, maxWidth: "100%", height: "auto" }}
    >
      {levels.map((lv, li) => (
        <polygon key={lv}
          points={angles.map(a => pt(a, maxR * lv)).map(([x,y]) => `${x},${y}`).join(" ")}
          fill={levelFills[li]} stroke={gridStroke} strokeWidth=".7" />
      ))}
      {angles.map((a, i) => {
        const [ex, ey] = pt(a, maxR);
        return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />;
      })}
      <polygon
        points={dpts.map(([x,y]) => `${x},${y}`).join(" ")}
        fill="rgba(59,108,183,0.12)" stroke="#3B6CB7" strokeWidth="1.8"
        strokeLinejoin="round" strokeDasharray="5,3" />

      {codes.map((code, i) => {
        const [px, py] = dpts[i];
        const isH = hoveredCode === code;
        const color = dc[code[0]] || "#3B6CB7";
        const lR = maxR + 20;
        const [lx, ly] = pt(angles[i], lR);
        let anchor = "middle";
        if (lx < cx - 8) anchor = "end";
        if (lx > cx + 8) anchor = "start";
        return (
          <g key={code}>
            <g style={{ cursor: "pointer" }}
              onMouseEnter={() => setHoveredCode(code)}
              onMouseLeave={() => setHoveredCode(null)}>
              {isH && (
                <rect
                  x={anchor==="end"?lx-38:anchor==="start"?lx-2:lx-20}
                  y={ly-12} width={40} height={16} rx={4}
                  fill={color} opacity=".18"/>
              )}
              <text x={lx} y={ly} textAnchor={anchor}
                fontSize={isH ? "9.5" : "8.5"} fontWeight={isH ? "900" : "700"}
                fill={isH ? color : (dark ? "#8AAAC0" : "#445566")}
                fontFamily="'JetBrains Mono',sans-serif">
                {code}
              </text>
            </g>
            <circle cx={px} cy={py} r={isH ? 6 : 4}
              fill={color} stroke="white" strokeWidth="1.5"
              style={{ cursor: "pointer", transition: "r .15s" }}
              onMouseEnter={() => setHoveredCode(code)}
              onMouseLeave={() => setHoveredCode(null)} />
          </g>
        );
      })}

      {hoveredCode && hovDesc && (() => {
        const idx = codes.indexOf(hoveredCode);
        const [px, py] = dpts[idx];
        const color = dc[hoveredCode[0]] || "#3B6CB7";
        const pct = indicatorData[hoveredCode];
        const lines = buildLines(hovDesc, 34);
        const lineH = 13;
        const headerH = 32;
        const actualH = headerH + lines.length * lineH + 12;
        const GAP = 10;
        let bx = px - TOOLTIP_W / 2;
        bx = Math.max(2, Math.min(bx, svgW - TOOLTIP_W - 2));
        const by = py + GAP;
        return (
          <g style={{ pointerEvents: "none" }}>
            <line x1={px} y1={py + 6} x2={px} y2={by}
              stroke={color} strokeWidth=".9" strokeDasharray="3,2" opacity=".5" />
            <rect x={bx + 2} y={by + 3} width={TOOLTIP_W} height={actualH} rx={7}
              fill="rgba(0,0,0,0.28)" />
            <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
              fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
            <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
              fill="none" stroke={color} strokeWidth="1.3" opacity=".55" />
            <rect x={bx + 1} y={by} width={TOOLTIP_W - 2} height={4} rx={3}
              fill={color} opacity=".85" />
            <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
              fill={color} opacity=".22" />
            <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
              fill="none" stroke={color} strokeWidth=".9" opacity=".5" />
            <text x={bx + 15} y={by + 20} fontSize="10" fontWeight="800"
              fill={color} fontFamily="'JetBrains Mono',monospace">{hoveredCode}</text>
            <text
              x={bx + TOOLTIP_W - 10} y={by + 20}
              textAnchor="end" fontSize="11" fontWeight="900"
              fill={color} fontFamily="'JetBrains Mono',monospace">
              {pct != null ? `${pct.toFixed(1)}%` : "—"}
            </text>
            <line x1={bx + 10} y1={by + headerH} x2={bx + TOOLTIP_W - 10} y2={by + headerH}
              stroke={color} strokeWidth=".6" opacity=".28" />
            {lines.map((l, li) => (
              <text key={li} x={bx + 10} y={by + headerH + 11 + li * lineH}
                fontSize="9" fill="rgba(220,238,255,0.92)"
                fontFamily="'Outfit',sans-serif">{l}</text>
            ))}
          </g>
        );
      })()}

      <text x={cx} y={14} textAnchor="middle" fontSize="11" fontWeight="600"
        fill={dark ? "#6A8AA0" : "#5A6A7A"} fontFamily="'Outfit',sans-serif">
        Indicadores ({totalCount} inst. c/ portafolio)
      </text>
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarLegend — leyenda separada del SVG
//  CORRECCIÓN: los códigos se ordenan secuencialmente dentro de cada dominio.
// ════════════════════════════════════════════════════════════════════════════════
function RadarLegend({ indicatorData, dark, hoveredCode, setHoveredCode, horizontal = false }) {
  const dc = { C: DCFG.CONTEXTO.color, D: DCFG.DATOS.color, I: DCFG.IMPACTO.color, U: DCFG.USO.color };
  const domainOrder = ["C", "D", "I", "U"];
  const domainFullName = { C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" };
  const codes = Object.keys(indicatorData || {});

  const legendGroups = domainOrder.map(key => {
    const domCodes = codes.filter(c => c[0] === key);
    // CORRECCIÓN: ordenar secuencialmente por número, no por porcentaje
    const sorted = sortCodesByOrder(domCodes);
    return { key, color: dc[key] || "#3B6CB7", sorted };
  }).filter(g => g.sorted.length > 0);

  if (horizontal) {
    return (
      <div style={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "repeat(2, 1fr)",
        gap: "10px 16px",
        padding: "12px 4px 4px",
      }}>
        {legendGroups.map(group => (
          <div key={group.key}>
            <div style={{
              fontSize: 10, fontWeight: 800, color: group.color,
              letterSpacing: .6, textTransform: "uppercase",
              background: group.color + "18",
              borderRadius: 4, padding: "3px 8px",
              marginBottom: 4,
              fontFamily: "'Outfit',sans-serif",
            }}>
              {domainFullName[group.key]}
            </div>
            {group.sorted.map(code => {
              const pct = indicatorData[code];
              const isHov = hoveredCode === code;
              const shortLabel = CODE_SHORT[code] || code;
              const label = shortLabel.length > 22 ? shortLabel.slice(0, 22) + "…" : shortLabel;
              return (
                <div key={code}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "3px 5px", borderRadius: 4,
                    background: isHov ? group.color + "18" : "transparent",
                    cursor: "pointer", transition: "background .12s",
                  }}
                  onMouseEnter={() => setHoveredCode(code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onTouchStart={() => setHoveredCode(code)}
                  onTouchEnd={() => setTimeout(() => setHoveredCode(null), 1200)}
                >
                  <circle style={{
                    width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
                    background: isHov ? group.color : (dark ? "#3A5878" : "#8AAAC0"),
                    display: "inline-block",
                  }} />
                  <span style={{
                    fontFamily: "'JetBrains Mono',monospace",
                    fontSize: 10, fontWeight: isHov ? 900 : 700,
                    color: dark ? "#C8DCF0" : "#1A2438",
                    minWidth: 36, flexShrink: 0,
                  }}>{code}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 500,
                    color: dark ? "#A0BDD0" : "#37474F",
                    fontFamily: "'Outfit',sans-serif",
                    flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>{label}</span>
                  <span style={{
                    fontFamily: "'JetBrains Mono',monospace",
                    fontSize: 10, fontWeight: 800,
                    color: dark ? "#C8DCF0" : "#1A2438",
                    flexShrink: 0,
                  }}>{pct != null ? `${pct.toFixed(1)}%` : "—"}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{
      width: 240, flexShrink: 0,
      display: "flex", flexDirection: "column", gap: 4,
    }}>
      {legendGroups.map(group => (
        <div key={group.key}>
          <div style={{
            fontSize: 11, fontWeight: 800, color: group.color,
            letterSpacing: .6, textTransform: "uppercase",
            background: group.color + "13",
            borderRadius: 4, padding: "3px 8px", marginBottom: 2,
            fontFamily: "'Outfit',sans-serif",
          }}>
            {domainFullName[group.key]}
          </div>
          {group.sorted.map(code => {
            const pct = indicatorData[code];
            const isHov = hoveredCode === code;
            const shortLabel = CODE_SHORT[code] || code;
            const label = shortLabel.length > 18 ? shortLabel.slice(0, 18) + "…" : shortLabel;
            return (
              <div key={code}
                style={{
                  display: "flex", alignItems: "center", gap: 5,
                  padding: "3px 6px", borderRadius: 3,
                  background: isHov ? group.color + "18" : "transparent",
                  cursor: "pointer", transition: "background .12s",
                }}
                onMouseEnter={() => setHoveredCode(code)}
                onMouseLeave={() => setHoveredCode(null)}>
                <div style={{
                  width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
                  background: isHov ? group.color : (dark ? "#3A5878" : "#8AAAC0"),
                }} />
                <span style={{
                  fontFamily: "'JetBrains Mono',monospace",
                  fontSize: 10.5, fontWeight: isHov ? 900 : 700,
                  color: dark ? "#C8DCF0" : "#1A2438",
                  minWidth: 36, flexShrink: 0,
                }}>{code}</span>
                <span style={{
                  fontSize: 10, color: dark ? "#A0BDD0" : "#37474F",
                  fontFamily: "'Outfit',sans-serif",
                  flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>{label}</span>
                <span style={{
                  fontFamily: "'JetBrains Mono',monospace",
                  fontSize: 10.5, fontWeight: 800,
                  color: dark ? "#C8DCF0" : "#1A2438", flexShrink: 0,
                }}>{pct != null ? `${pct.toFixed(1)}%` : "—"}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarChart — componente público responsive
// ════════════════════════════════════════════════════════════════════════════════
export function RadarChart({ indicatorData, totalCount, size = 300, dark }) {
  const [hoveredCode, setHoveredCode] = useState(null);

  return (
    <>
      <div className="radar-desktop" style={{ display: "flex", alignItems: "flex-start", gap: 120, width: "100%" }}>
        <RadarLegend
          indicatorData={indicatorData}
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
          horizontal={false}
        />
        <RadarChartSVG
          indicatorData={indicatorData}
          totalCount={totalCount}
          size={size}
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
        />
      </div>

      <div className="radar-mobile" style={{ display: "none", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <RadarChartSVG
          indicatorData={indicatorData}
          totalCount={totalCount}
          size={Math.min(size, 280)}
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
        />
        <RadarLegend
          indicatorData={indicatorData}
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
          horizontal={true}
        />
      </div>

      <style>{`
        @media (max-width: 768px) {
          .radar-desktop { display: none !important; }
          .radar-mobile  { display: flex !important; }
        }
      `}</style>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarModal
// ════════════════════════════════════════════════════════════════════════════════
export function RadarModal({ indicatorData, totalCount, dark, onClose }) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(3px)",
      }}
      onClick={onClose}>
      <div
        style={{
          background: dark ? "#131E2C" : "white",
          borderRadius: 18,
          padding: "20px 24px",
          boxShadow: "0 16px 60px rgba(0,0,0,.4)",
          border: `1px solid ${dark ? "#2A3E58" : "#D8E6F2"}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          maxWidth: "99vw",
          width: "min(1000px, 99vw)",
          maxHeight: "96vh",
          overflow: "auto",
        }}
        onClick={e => e.stopPropagation()}>
        <div style={{
          display: "flex", justifyContent: "space-between",
          alignItems: "center", width: "100%", flexShrink: 0,
        }}>
          <div style={{
            fontSize: 13, fontWeight: 700,
            color: dark ? "#B0C8E0" : "#2A3E4E",
            textTransform: "uppercase", letterSpacing: .8,
          }}>
            Detalle por Indicador
          </div>
          <button onClick={onClose}
            style={{
              width: 30, height: 30,
              background: dark ? "#1A2C40" : "#ECEFF1",
              borderRadius: "50%", fontSize: 18,
              color: dark ? "#7A9AB8" : "#546E7A",
              display: "flex", alignItems: "center", justifyContent: "center",
              border: "none", cursor: "pointer",
            }}>
            ×
          </button>
        </div>
        <div style={{
          overflowY: "auto", overflowX: "visible",
          width: "100%", display: "flex", justifyContent: "center",
        }}>
          <RadarChart indicatorData={indicatorData} totalCount={totalCount} size={320} dark={dark} />
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  MiniBarChart
// ════════════════════════════════════════════════════════════════════════════════
const PAGE_SIZE = 7;

function MiniBarChart({ code, domain, entities, indicators, dark, colorBar, unit, portafolioEntities = null }) {
  const [page, setPage] = useState(0);

  const ind = indicators.find(i => i.code === code);
  if (!ind) return <div style={{ padding:12, fontSize:11, color:dark?"#5A7A9A":"#90A4AE" }}>Sin datos</div>;

  const pool = portafolioEntities ?? entities;
  let totalVal = 0;
  const rows = [];

  pool.forEach(e => {
    const c = e.cells[`${domain}_${ind.row}`];
    const val = (c && !c.na && !c.isBool) ? (c.real ?? 0) : 0;
    if (val > 0) rows.push({ name: e.name, val });
    totalVal += val;
  });
  rows.sort((a, b) => b.val - a.val);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const maxVal = rows[0]?.val || 1;

  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";

  const navBtn = (dir) => { const n = page + dir; if (n >= 0 && n < totalPages) setPage(n); };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
      <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
        {pageRows.map((row, i) => (
          <div key={row.name} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div style={{ width:16, fontSize:10, color:dark?"#3A5878":"#9AAABB", textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace" }}>{page*PAGE_SIZE+i+1}</div>
            <div style={{ width:120, fontSize:11, color:lblClr, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flexShrink:0 }} title={row.name}>
              {row.name.length > 15 ? row.name.slice(0,15)+"…" : row.name}
            </div>
            <div style={{ flex:1, height:9, background:barBg, borderRadius:3, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${(row.val/maxVal)*100}%`, background:colorBar, borderRadius:3 }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:10, fontWeight:700, color:numClr, width:28, textAlign:"right", flexShrink:0 }}>{row.val}</div>
          </div>
        ))}
        {!rows.length && <div style={{ fontSize:11, color:lblClr, textAlign:"center", padding:"8px 0" }}>Sin datos numéricos</div>}
      </div>
      {totalPages > 1 && (
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginTop:2 }}>
          <button onClick={() => navBtn(-1)} disabled={page===0}
            style={{ width:22, height:22, borderRadius:"50%", background:page===0?(dark?"#1A2838":"#E0E8F0"):(dark?"#2A3E58":"#C8D8EC"), border:"none", cursor:page===0?"default":"pointer", color:page===0?(dark?"#3A5070":"#A0B0C0"):(dark?"#90B4D8":"#3B6CB7"), fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, lineHeight:1 }}>‹</button>
          <span style={{ fontSize:9, color:lblClr, fontFamily:"'JetBrains Mono',monospace" }}>{page+1}/{totalPages}</span>
          <button onClick={() => navBtn(1)} disabled={page===totalPages-1}
            style={{ width:22, height:22, borderRadius:"50%", background:page===totalPages-1?(dark?"#1A2838":"#E0E8F0"):(dark?"#2A3E58":"#C8D8EC"), border:"none", cursor:page===totalPages-1?"default":"pointer", color:page===totalPages-1?(dark?"#3A5070":"#A0B0C0"):(dark?"#90B4D8":"#3B6CB7"), fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, lineHeight:1 }}>›</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  MiniListChart
// ════════════════════════════════════════════════════════════════════════════════
function MiniListChart({ withPub, dark, colorBar }) {
  const [page, setPage] = useState(0);
  const rows = withPub;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const navBtn = (dir) => { const n = page + dir; if (n >= 0 && n < totalPages) setPage(n); };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
      <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
        {pageRows.map((name, i) => (
          <div key={name} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div style={{ width:16, fontSize:10, color:dark?"#3A5878":"#9AAABB", textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace" }}>{page*PAGE_SIZE+i+1}</div>
            <div style={{ width:8, height:8, borderRadius:"50%", background:colorBar, flexShrink:0 }} />
            <div style={{ flex:1, fontSize:11, color:dark?"#A0BDD0":"#37474F", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }} title={name}>
              {name.length > 22 ? name.slice(0,22)+"…" : name}
            </div>
          </div>
        ))}
        {!rows.length && <div style={{ fontSize:11, color:lblClr, textAlign:"center", padding:"6px 0" }}>Sin datos</div>}
      </div>
      {totalPages > 1 && (
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          <button onClick={() => navBtn(-1)} disabled={page===0}
            style={{ width:22, height:22, borderRadius:"50%", background:page===0?(dark?"#1A2838":"#E0E8F0"):(dark?"#2A3E58":"#C8D8EC"), border:"none", cursor:page===0?"default":"pointer", color:page===0?(dark?"#3A5070":"#A0B0C0"):(dark?"#90B4D8":"#3B6CB7"), fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, lineHeight:1 }}>‹</button>
          <span style={{ fontSize:9, color:lblClr, fontFamily:"'JetBrains Mono',monospace" }}>{page+1}/{totalPages}</span>
          <button onClick={() => navBtn(1)} disabled={page===totalPages-1}
            style={{ width:22, height:22, borderRadius:"50%", background:page===totalPages-1?(dark?"#1A2838":"#E0E8F0"):(dark?"#2A3E58":"#C8D8EC"), border:"none", cursor:page===totalPages-1?"default":"pointer", color:page===totalPages-1?(dark?"#3A5070":"#A0B0C0"):(dark?"#90B4D8":"#3B6CB7"), fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, lineHeight:1 }}>›</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  SemiGaugeChart — semicírculo de progreso
// ════════════════════════════════════════════════════════════════════════════════
// pctOverride: cuando se pasa, el texto central muestra ese valor exacto (con 1 decimal)
//   en lugar del siPct redondeado. El arco sigue usando valueSi/total para la proporción.
//   Usado en I-002 (y otros ratio indicators) para mostrar el % exacto del indicador
//   en vez del conteo binario de entidades con/sin publicaciones.
export function SemiGaugeChart({ title, total, valueSi, labelSi, labelNo, c1="#3B6CB7", c2="#F78614", siNames=null, dark, hidePopupList=false, inlineContent=null, totalLabel=null, totalValue=null, pctOverride=null, extraStyle={} }) {
  const [hovered,    setHovered]    = useState(null);
  const [popup,      setPopup]      = useState(false);
  const [showInline, setShowInline] = useState(false);

  const R=62, sw=16, cx=110, cy=84;
  const toRad = deg => (deg - 180) * Math.PI / 180;
  const arc = (s, e, r) => {
    if (Math.abs(e - s) < 0.01) return "";
    const ce = Math.min(e, 179.99);
    const sa=toRad(s), ea=toRad(ce);
    const x1=cx+r*Math.cos(sa), y1=cy+r*Math.sin(sa);
    const x2=cx+r*Math.cos(ea), y2=cy+r*Math.sin(ea);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${ce-s>=180?1:0} 1 ${x2} ${y2}`;
  };

  const tot = total > 0 ? total : 1;
  const siPct = Math.round((valueSi / tot) * 100), noPct = 100 - siPct;
  const valueNo = total - valueSi;
  const dSi = (valueSi / tot) * 180;
  const dNo = (valueNo / tot) * 180;
  const OR = R + sw / 2 + 2;

  const yesNames = siNames?.siList || null;
  const canPopup = !inlineContent && !hidePopupList && siNames !== null && yesNames?.length > 0;

  const trackColor = dark ? "#1E3048" : "#C8DCF0";
  const textColor  = dark ? "#8AAAC0" : "#5A6A7A";

  const isHovSi = hovered === "si", isHovNo = hovered === "no";
  const centerLabel = isHovSi ? labelSi : isHovNo ? labelNo : "Cumplido";
  // Si hay pctOverride, usarlo para el texto central (muestra % exacto del indicador)
  const displayPct = pctOverride != null ? pctOverride : siPct;
  const displayNoPct = pctOverride != null ? (100 - pctOverride) : noPct;
  const centerValue = isHovSi
    ? `${pctOverride != null ? pctOverride.toFixed(1) : siPct}%`
    : isHovNo
      ? `${pctOverride != null ? displayNoPct.toFixed(1) : noPct}%`
      : `${pctOverride != null ? pctOverride.toFixed(1) : siPct}%`;
  const centerColor = isHovNo ? c2 : c1;

  return (
    <div className="chart-card" style={{ position:"relative", cursor: (inlineContent || canPopup) ? "pointer" : "default", ...extraStyle }}
      onClick={() => {
        if (inlineContent) setShowInline(v => !v);
        else if (canPopup) setPopup(true);
      }}>
      <div className="chart-card-title" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span>{title}</span>
        {(inlineContent || canPopup) && (
          <span style={{ fontSize:10, color:dark?"#5A7A9A":"#363636", fontWeight:400 }}>
            {inlineContent ? (showInline ? "← Volver" : "Ver detalle →") : "Ver lista →"}
          </span>
        )}
      </div>

      {!showInline && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", position:"relative", zIndex:1 }}>
          <svg width={220} height={100} viewBox="0 0 220 100" style={{ overflow:"visible" }}>
            <path d={arc(0,180,OR)} fill="none" stroke={trackColor} strokeWidth={sw+3} strokeLinecap="round"/>
            <path d={arc(0,180,OR)} fill="none" stroke={dark?"#253A50":"#D8E8F4"} strokeWidth={sw} strokeLinecap="round"/>
            {dSi>0 && <path d={arc(0,dSi,OR)} fill="none" stroke={c1} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e=>{e.stopPropagation();setHovered("si");}} onMouseLeave={()=>setHovered(null)}/>}
            {dNo>0 && <path d={arc(dSi,dSi+dNo,OR)} fill="none" stroke={c2} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e=>{e.stopPropagation();setHovered("no");}} onMouseLeave={()=>setHovered(null)}/>}
            <text x={cx} y={cy-18} textAnchor="middle" fontSize="10.5" fill={textColor} fontFamily="'Outfit',sans-serif">
              {centerLabel}
            </text>
            <text x={cx} y={cy+8} textAnchor="middle" fontSize="27" fontWeight="800"
              fill={centerColor} fontFamily="'JetBrains Mono',monospace">
              {centerValue}
            </text>
          </svg>
        </div>
      )}

      {showInline && inlineContent && (
        <div style={{ flex:1, overflowY:"auto", paddingTop:4 }} onClick={e=>e.stopPropagation()}>
          {inlineContent}
        </div>
      )}

      {popup && canPopup && (
        <div
          style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(2px)" }}
          onClick={e=>{e.stopPropagation();setPopup(false);}}>
          <div
            style={{ background:dark?"#131E2C":"white", borderRadius:16, boxShadow:"0 16px 60px rgba(0,0,0,.35)", border:`2px solid ${c1}`, minWidth:320, maxWidth:"85vw", maxHeight:"75vh", display:"flex", flexDirection:"column", overflow:"hidden" }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ padding:"11px 15px", background:c1, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div>
                <div style={{color:"white",fontWeight:700,fontSize:12}}>{title}</div>
                <div style={{color:"rgba(255,255,255,.8)",fontSize:9.5}}>{valueSi} de {total} · {siPct}%</div>
              </div>
              <button onClick={()=>setPopup(false)}
                style={{background:"rgba(255,255,255,.2)",border:"none",borderRadius:"50%",width:24,height:24,color:"white",fontWeight:800,fontSize:15,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            <div style={{overflowY:"auto",flex:1}}>
              {yesNames?.map((name,i)=>(
                <div key={i} style={{padding:"6px 15px",fontSize:10,color:dark?"#A0C0D8":"#2A3A4E",borderBottom:`1px solid ${dark?"#1A2C40":"#F0F4FA"}`,display:"flex",alignItems:"center",gap:6}}>
                  <div style={{width:6,height:6,borderRadius:"50%",background:c1,flexShrink:0}}/>
                  <a href={getInstLink(name)} target="_blank" rel="noopener noreferrer"
                    style={{color:"#3B6CB7",textDecoration:"none"}} onClick={e=>e.stopPropagation()}>{name}</a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  DomainGaugeChart — gauge contextual por dominio
//
//  CORRECCIONES:
//  1. C-001: hidePopupList=true, siNames=null → solo muestra el gauge sin popup.
//     El % viene de indicatorGlobal (corregido en utils.js: 52/109 = 47.71%).
//  2. Todos los valores de gauge usan radarIndicatorGlobal que ya está corregido.
//  3. Los porcentajes del gauge coinciden con los que muestra la tabla al filtrar.
// ════════════════════════════════════════════════════════════════════════════════
const GAUGE_EXTRA = { minHeight: 250 };

export function DomainGaugeChart({ domain, dash, dark }) {
  const cfg = DCFG[domain];
  const { entities, indicators, radarIndicatorGlobal, indicatorGlobal } = dash;
  const domInds = indicators.filter(i => i.domain === domain);
  if (!domInds.length) return null;

  const bestInd = domInds.reduce((best, ind) =>
    (radarIndicatorGlobal[ind.code] ?? 0) > (radarIndicatorGlobal[best.code] ?? 0) ? ind : best, domInds[0]);

  // Filtrar entidades con portafolio activo
  let portafolioEntities;
  if (dash.rawData) {
    const rawData = dash.rawData;
    const header  = rawData[0] || [];
    let indCol = 1;
    for (let c = 0; c < header.length; c++) {
      if (String(header[c] || "").trim().toUpperCase() === "INDICADOR") { indCol = c; break; }
    }
    let portRow = -1;
    for (let r = 1; r < rawData.length; r++) {
      const row = rawData[r] || [];
      const domVal = String(row[0] || "").trim();
      const indTxt = String(row[indCol] || "").trim();
      if (!domVal && detectPortafolioRow(indTxt)) { portRow = r; break; }
    }
    if (portRow !== -1) {
      portafolioEntities = entities.filter(e => {
        const raw = rawData[portRow]?.[e.col] ?? null;
        if (!raw) return false;
        const s = String(raw).trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return s === "SI";
      });
    } else {
      portafolioEntities = entities;
    }
  } else {
    portafolioEntities = entities;
  }

  // ── C-001: gauge sin popup, % sobre todas las entidades ──────────────────
  //
  //  CORRECCIÓN: hidePopupList=true y siNames=null → no aparece "Ver lista →"
  //  El % mostrado = indicatorGlobal["C-001"] = 52/109 = 47.71% (corregido en utils.js)
  //  total = entities.length (todas), valueSi = conteo de SI en C-001
  if (bestInd.code === "C-001") {
    let valueSi = 0;
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal === "SI") valueSi++;
    });
    const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short;
    return (
      <SemiGaugeChart
        title={chartTitle}
        total={entities.length}
        valueSi={valueSi}
        labelSi="Con responsable"
        labelNo="Sin responsable"
        c1="#3B6CB7"
        c2="#F78614"
        siNames={null}          // Sin popup de lista
        hidePopupList={true}    // Sin "Ver lista →"
        dark={dark}
        extraStyle={GAUGE_EXTRA}
      />
    );
  }

  // ── D-001: datasets publicados ────────────────────────────────────────────
  //  CORRECCIÓN: usa Σreal(TODAS las entidades)/(portafolios×100) = 84.20%
  //  No el conteo binario (38/43=88%) de entidades con pct>0.
  //  pctOverride = indicatorGlobal[D-001] = valor exacto ya calculado en processExcel.
  //  Para el arco: total=portafoliosPlanificados×100, valueSi=Σreal(ALL entities).
  if (bestInd.code === "D-001") {
    const ind001 = indicators.find(i => i.code === "D-001");
    // Σ real sin cap sobre TODAS las entidades (igual que indicatorGlobal en processExcel)
    let sumReal001 = 0;
    if (ind001) {
      entities.forEach(e => {
        const c = e.cells[`DATOS_${ind001.row}`] || e.cells[`DATOS_${ind001.row}`];
        if (c && !c.na && !c.isBool) sumReal001 += (c.real ?? 0);
      });
    }
    const portafolios001 = dash.portafoliosPlanificados || 1;
    const denom001 = portafolios001 * 100;
    const pctD001 = indicatorGlobal?.["D-001"] ?? (denom001 > 0 ? (sumReal001 / denom001) * 100 : 0);
    // Lista de entidades portafolio con publicaciones (para el inline detail)
    const withPub = portafolioEntities.filter(e => {
      const c = e.cells[`DATOS_${ind001?.row}`] || e.cells[`DATOS_${ind001?.row}`];
      return c && !c.na && !c.isBool && (c.pct ?? 0) > 0;
    });
    const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short;
    const inlineContent = (<MiniListChart withPub={withPub.map(e => e.name)} dark={dark} colorBar="#3B6CB7" />);
    return (
      <SemiGaugeChart
        title={chartTitle}
        total={denom001} valueSi={Math.round(sumReal001)}
        labelSi="Cumplimiento" labelNo="Sin cumplir"
        c1="#3B6CB7" c2="#F78614" siNames={null} hidePopupList={true}
        pctOverride={parseFloat(pctD001.toFixed(4))}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── I-002: publicaciones divulgativas ─────────────────────────────────────
  //  CORRECCIÓN: muestra % real del indicador (62.79%), no conteo binario (35%).
  //  Fórmula: Σ real sin cap / (portafolios × meta). Ej: 54/(43×2) = 62.79%
  //  pctOverride garantiza que el centro muestre el valor exacto con decimales.
  if (bestInd.code === "I-002") {
    const ind002 = indicators.find(i => i.code === "I-002");
    let sumReal002 = 0;
    if (ind002) {
      // CORRECCIÓN: sumar TODAS las entidades (no solo portafolio)
      // porque la fórmula Excel usa Σreal de todas las 109 instituciones
      entities.forEach(e => {
        const c = e.cells[`IMPACTO_${ind002.row}`];
        if (c && !c.na && !c.isBool) sumReal002 += (c.real ?? 0);
      });
    }
    const meta002 = ind002?.meta ?? 2;
    // Denominador: portafoliosPlanificados (no portafolioEntities.length que puede variar)
    const portafolios002 = dash.portafoliosPlanificados || portafolioEntities.length || 1;
    const denom002 = portafolios002 * meta002;
    // Usar indicatorGlobal[I-002] si disponible (ya calculado con todas las entidades)
    const pct002 = indicatorGlobal?.['I-002'] ?? (denom002 > 0 ? (sumReal002 / denom002) * 100 : 0);
    const inlineContent = (
      <MiniBarChart
        code="I-002" domain="IMPACTO"
        entities={entities} indicators={indicators}
        portafolioEntities={portafolioEntities}
        dark={dark} colorBar="#3B6CB7"
        unit="Publicaciones divulgativas"
      />
    );
    return (
      <SemiGaugeChart
        title="Publicaciones Divulgativas"
        total={denom002} valueSi={Math.round(sumReal002)}
        labelSi="Cumplimiento" labelNo="Sin cumplir"
        c1="#3B6CB7" c2="#F78614" siNames={null} hidePopupList={true}
        pctOverride={parseFloat(pct002.toFixed(4))}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── U-003: capacitaciones ─────────────────────────────────────────────────
  if (bestInd.code === "U-003") {
    const c002 = indicators.find(i => i.code === "C-002");
    let valueSi = 0;
    if (c002) {
      portafolioEntities.forEach(e => {
        const c = e.cells[`CONTEXTO_${c002.row}`];
        if (!c || c.na) return;
        if (c.isBool && c.boolVal === "SI") { valueSi++; }
        else if (!c.isBool && (c.real ?? 0) > 0) { valueSi++; }
      });
    }
    const inlineContent = (
      <MiniBarChart
        code="C-002" domain="CONTEXTO"
        entities={entities} indicators={indicators}
        portafolioEntities={portafolioEntities}
        dark={dark} colorBar="#3B6CB7"
        unit="Capacitaciones realizadas"
      />
    );
    return (
      <SemiGaugeChart title="Capacitaciones realizadas" total={portafolioEntities.length} valueSi={valueSi}
        labelSi="Con capacitaciones" labelNo="Sin capacitaciones"
        c1="#3B6CB7" c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── Caso genérico ─────────────────────────────────────────────────────────
  let valueSi = 0;
  const siList = [], noList = [];
  if (bestInd.type === "bool") {
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal==="SI") { valueSi++; siList.push(e.name); }
      else noList.push(e.name);
    });
  } else {
    portafolioEntities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && !c.isBool) {
        if ((c.pct ?? 0) >= 50) siList.push(e.name); else noList.push(e.name);
      } else noList.push(e.name);
    });
    valueSi = siList.length;
  }
  const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || CODE_SHORT[bestInd.code] || bestInd.short;
  const totalBase = bestInd.type === "bool" ? entities.length : portafolioEntities.length;
  return (
    <SemiGaugeChart title={chartTitle} total={totalBase} valueSi={valueSi}
      labelSi={`Con ${chartTitle}`} labelNo={`Sin ${chartTitle}`}
      c1="#3B6CB7" c2="#F78614" siNames={{ siList, noList }} dark={dark} extraStyle={GAUGE_EXTRA} />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  NumericTotalCard
// ════════════════════════════════════════════════════════════════════════════════
export function NumericTotalCard({ title, code, domain, entities, indicators, dark, colorBar="#3B6CB7", unit="" }) {
  const ind = indicators.find(i => i.code === code);
  if (!ind) return null;

  let totalVal=0, entitiesWithValue=0;
  const rows=[];
  entities.forEach(e => {
    const c = e.cells[`${domain}_${ind.row}`];
    const val = (c && !c.na && !c.isBool) ? (c.real ?? 0) : 0;
    if (val > 0) { entitiesWithValue++; rows.push({ name:e.name, val }); }
    totalVal += val;
  });
  rows.sort((a,b)=>b.val-a.val);

  const top5=rows.slice(0,5);
  const maxVal=top5[0]?.val||1;

  const bg=dark?"linear-gradient(145deg,#162030,#1A2A3C)":"linear-gradient(145deg,#E8F1FB,#D4E6F4)";
  const bdr=dark?"#253545":"#BDD0E8", dot=dark?"#253545":"#A8C4E0";
  const lblClr=dark?"#7A9AB8":"#5A6A7A", numClr=dark?"#C8E0F4":"#1A2438";
  const barBg=dark?"#1E3048":"#D0E4F4", ttlClr=dark?"#B0C8E0":"#2A3A4E";

  return (
    <div style={{background:bg,border:`1.5px solid ${bdr}`,borderRadius:14,padding:"12px 14px",display:"flex",flexDirection:"column",gap:5,position:"relative",overflow:"hidden",minHeight:190}}>
      <div style={{position:"absolute",inset:0,backgroundImage:`radial-gradient(circle,${dot}44 1.2px,transparent 1.2px)`,backgroundSize:"16px 16px",pointerEvents:"none",opacity:.6}}/>
      <div style={{position:"relative",zIndex:1,fontSize:11,fontWeight:700,color:ttlClr}}>{title}</div>
      <div style={{position:"relative",zIndex:1,display:"flex",alignItems:"baseline",gap:7}}>
        <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:24,fontWeight:800,color:colorBar,lineHeight:1}}>{totalVal.toLocaleString("es-EC")}</div>
        <div style={{fontSize:9,color:lblClr,lineHeight:1.5}}>{unit}<br/><span style={{fontSize:8,color:dark?"#5A7A9A":"#90A4AE"}}>De {entitiesWithValue} Institutos.</span></div>
      </div>
      <div style={{position:"relative",zIndex:1,display:"flex",flexDirection:"column",gap:4,flex:1,justifyContent:"center"}}>
        {!top5.length&&<div style={{fontSize:9,color:lblClr,textAlign:"center"}}>Sin datos numéricos</div>}
        {top5.map((row,i)=>(
          <div key={row.name} style={{display:"flex",alignItems:"center",gap:5}}>
            <div style={{width:68,fontSize:8,color:lblClr,textAlign:"right",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flexShrink:0}} title={row.name}>
              {row.name.length>10?row.name.slice(0,10)+"…":row.name}
            </div>
            <div style={{flex:1,height:9,background:barBg,borderRadius:3,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${(row.val/maxVal)*100}%`,background:colorBar,borderRadius:3,opacity:1-i*0.12}}/>
            </div>
            <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:9,fontWeight:700,color:numClr,width:22,textAlign:"right",flexShrink:0}}>{row.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BottomChartsSection() { return null; }