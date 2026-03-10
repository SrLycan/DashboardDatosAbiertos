// charts.jsx — RadarChart con layout responsive (leyenda debajo en mobile)
// Solo se modificó RadarChart y RadarModal. Todo lo demás es idéntico al original.

import { useState } from "react";
import { DCFG, DOMAINS, CODE_DESC, DOMAIN_CHART_LABELS, CODE_SHORT } from "./constants";
import { pctColor, getInstLink } from "./utils";

// ════════════════════════════════════════════════════════════════════════════════
//  DiamondChart
//  Gráfico de diamante (radar de 4 ejes fijos): CONTEXTO, DATOS, IMPACTO, USO.
//  Cada eje apunta a una dirección cardinal (arriba, derecha, abajo, izquierda).
//  Al hacer hover sobre un dominio muestra un tooltip flotante con nombre y %.
//  Al hacer clic propaga el evento hacia arriba (onClick) para abrir el modal.
// ════════════════════════════════════════════════════════════════════════════════
export function DiamondChart({ domainData, size = 300, dark, onClick }) {
  const [hov, setHov] = useState(null); // Código del dominio actualmente en hover

  // Padding alrededor del SVG para que las etiquetas no queden recortadas
  const PAD = 48;
  const svgW = size + PAD * 2;
  const svgH = size + PAD * 2;
  const cx = svgW / 2, cy = svgH / 2, maxR = size / 2; // Centro y radio máximo del gráfico

  const domainKeys = ["CONTEXTO", "DATOS", "IMPACTO", "USO"];
  // Ángulos en radianes para cada eje: arriba (-90°), derecha (0°), abajo (90°), izquierda (180°)
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  // Convierte ángulo + radio a coordenadas [x, y] absolutas en el SVG
  const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

  // Niveles de la grilla concéntrica: 100%, 75%, 50%, 25%
  const levels = [1, 0.75, 0.5, 0.25];
  const gridStroke = dark ? "#253545" : "#C8D4E0";

  // Rellenos de los polígonos de fondo de la grilla (más oscuro = nivel exterior)
  const levelFills = dark
    ? ["#1A2A3C", "#162030", "#121A28", "#0E1520"]
    : ["#E0E8F2", "#E8EEF8", "#EFF4FA", "#F5F8FC"];

  // Calcula la posición de cada vértice de los datos reales (valor normalizado 0–1)
  const dataPoints = domainKeys.map((d, i) => {
    const v = Math.min(Math.max((domainData[d] ?? 0) / 100, 0), 1); // Clamp a [0, 1]
    return pt(angles[i], maxR * v);
  });

  // Promedio global de los 4 dominios (excluye nulls)
  const allVals = domainKeys.map(d => domainData[d]).filter(v => v != null);
  const globalAvg = allVals.length > 0 ? allVals.reduce((a, b) => a + b, 0) / allVals.length : null;

  // Calcula la posición y dimensiones del tooltip del dominio en hover
  const hovTooltip = hov ? (() => {
    const idx = domainKeys.indexOf(hov);
    const [px, py] = dataPoints[idx];
    const pct = domainData[hov];
    const color = DCFG[hov].color;
    const boxW = 110, boxH = 44;
    const bx = 4; // Siempre pegado al borde izquierdo
    // Centra verticalmente el tooltip respecto al punto, sin salirse del SVG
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
        {/* Polígonos concéntricos de la grilla de referencia (25%, 50%, 75%, 100%) */}
        {levels.map((lv, li) => (
          <polygon key={lv}
            points={angles.map(a => pt(a, maxR * lv)).map(([x, y]) => `${x},${y}`).join(" ")}
            fill={levelFills[li]} stroke={gridStroke} strokeWidth=".7" />
        ))}

        {/* Líneas radiales desde el centro hacia cada vértice */}
        {angles.map((a, i) => {
          const [ex, ey] = pt(a, maxR);
          return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />;
        })}

        {/* Polígono de datos reales con relleno semitransparente y borde azul punteado */}
        <polygon
          points={dataPoints.map(([x, y]) => `${x},${y}`).join(" ")}
          fill="rgba(59,108,183,0.18)" stroke="#3B6CB7" strokeWidth="2"
          strokeLinejoin="round" strokeDasharray="5,3" />

        {/* Etiquetas de cada dominio con nombre y porcentaje — interactivas (hover) */}
        {domainKeys.map((d, i) => {
          const labelR = maxR + 22; // Radio extra para posicionar la etiqueta fuera del gráfico
          const [lx, ly] = pt(angles[i], labelR);
          // Alineación del texto según posición horizontal relativa al centro
          let anchor = "middle";
          if (lx < cx - 8) anchor = "end";
          if (lx > cx + 8) anchor = "start";
          const color = DCFG[d].color;
          const pct = domainData[d];
          const isH = hov === d;
          return (
            <g key={d} onMouseEnter={() => setHov(d)} onMouseLeave={() => setHov(null)} style={{ cursor: "pointer" }}>
              {/* Fondo destacado cuando el dominio está en hover */}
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

        {/* Puntos de datos interactivos — se agrandan al hacer hover */}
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

        {/* Tooltip flotante con línea guía punteada hacia el punto activo */}
        {hovTooltip && (() => {
          const { hov: hd, px, py, pct, color, bx, by, boxW, boxH } = hovTooltip;
          return (
            <g style={{ pointerEvents: "none" }}>
              {/* Línea guía del punto al tooltip */}
              <line x1={px} y1={py} x2={bx + boxW} y2={by + boxH / 2}
                stroke={color} strokeWidth=".9" strokeDasharray="3,2" opacity=".45" />
              {/* Sombra del tooltip */}
              <rect x={bx + 2} y={by + 3} width={boxW} height={boxH} rx={7}
                fill="rgba(0,0,0,0.22)" />
              {/* Fondo del tooltip */}
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
              {/* Borde de color del tooltip */}
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill="none" stroke={color} strokeWidth="1.3" opacity=".6" />
              {/* Barra de color en la parte superior del tooltip */}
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
//  RadarChartSVG — solo el SVG del spider, sin leyenda
//  Componente interno (no exportado) usado por RadarChart y RadarModal.
//  Recibe hoveredCode / setHoveredCode como props para sincronizar el hover
//  con la leyenda externa (ambos comparten el mismo estado del padre).
//  El tooltip aparece debajo del punto activo con descripción completa del indicador.
// ════════════════════════════════════════════════════════════════════════════════
function RadarChartSVG({ indicatorData, totalCount, size = 300, dark, hoveredCode, setHoveredCode }) {
  const PAD = 80, svgW = size + PAD * 2, svgH = size + PAD * 2;
  const cx = svgW / 2, cy = svgH / 2, maxR = size / 2;

  const codes = Object.keys(indicatorData || {});
  const n = codes.length;
  if (!n) return null; // Nada que renderizar si no hay indicadores

  // Distribuye los ejes uniformemente en 360° comenzando desde arriba (-90°)
  const angles = codes.map((_, i) => (i / n) * 2 * Math.PI - Math.PI / 2);

  const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const levels = [1, .75, .5, .25];
  const gridStroke = dark ? "#253545" : "#C8D4E0";
  const levelFills = dark
    ? ["#1A2A3C", "#162030", "#121A28", "#0E1520"]
    : ["#E0E8F2", "#E8EEF8", "#EFF4FA", "#F5F8FC"];

  // Mapeo de letra inicial de código → color de dominio
  const dc = { C: DCFG.CONTEXTO.color, D: DCFG.DATOS.color, I: DCFG.IMPACTO.color, U: DCFG.USO.color };

  // Posición de cada indicador en el radar (valor normalizado 0–1)
  const dpts = codes.map((code, i) => {
    const v = Math.min(Math.max((indicatorData[code] ?? 0) / 100, 0), 1);
    return pt(angles[i], maxR * v);
  });

  const hovDesc = hoveredCode ? CODE_DESC[hoveredCode] : null;
  const TOOLTIP_W = 220;

  // Divide la descripción del indicador en líneas para caber en el tooltip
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
      {/* Grilla concéntrica de referencia */}
      {levels.map((lv, li) => (
        <polygon key={lv}
          points={angles.map(a => pt(a, maxR * lv)).map(([x,y]) => `${x},${y}`).join(" ")}
          fill={levelFills[li]} stroke={gridStroke} strokeWidth=".7" />
      ))}
      {/* Líneas radiales desde el centro */}
      {angles.map((a, i) => {
        const [ex, ey] = pt(a, maxR);
        return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />;
      })}
      {/* Polígono de datos con relleno azul semitransparente */}
      <polygon
        points={dpts.map(([x,y]) => `${x},${y}`).join(" ")}
        fill="rgba(59,108,183,0.12)" stroke="#3B6CB7" strokeWidth="1.8"
        strokeLinejoin="round" strokeDasharray="5,3" />

      {/* Etiquetas de código + punto de dato por cada indicador */}
      {codes.map((code, i) => {
        const [px, py] = dpts[i];
        const isH = hoveredCode === code;
        const color = dc[code[0]] || "#3B6CB7"; // Color según dominio (C/D/I/U)
        const lR = maxR + 20;
        const [lx, ly] = pt(angles[i], lR);
        // Alineación del texto según posición horizontal
        let anchor = "middle";
        if (lx < cx - 8) anchor = "end";
        if (lx > cx + 8) anchor = "start";
        return (
          <g key={code}>
            {/* Etiqueta interactiva del código — resalta en hover */}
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
            {/* Punto de dato — se agranda al hacer hover */}
            <circle cx={px} cy={py} r={isH ? 6 : 4}
              fill={color} stroke="white" strokeWidth="1.5"
              style={{ cursor: "pointer", transition: "r .15s" }}
              onMouseEnter={() => setHoveredCode(code)}
              onMouseLeave={() => setHoveredCode(null)} />
          </g>
        );
      })}

      {/* Tooltip del indicador en hover: muestra código, % y descripción completa */}
      {hoveredCode && hovDesc && (() => {
        const idx = codes.indexOf(hoveredCode);
        const [px, py] = dpts[idx];
        const color = dc[hoveredCode[0]] || "#3B6CB7";
        const pct = indicatorData[hoveredCode];
        const lines = buildLines(hovDesc, 34);
        const lineH = 13;
        const headerH = 32;
        const actualH = headerH + lines.length * lineH + 12; // Altura dinámica según descripción
        const GAP = 10; // Distancia entre el punto y el tooltip
        // Centra el tooltip horizontalmente, sin salirse del SVG
        let bx = px - TOOLTIP_W / 2;
        bx = Math.max(2, Math.min(bx, svgW - TOOLTIP_W - 2));
        const by = py + GAP; // Aparece debajo del punto
        return (
          <g style={{ pointerEvents: "none" }}>
            {/* Línea guía vertical desde el punto al tooltip */}
            <line x1={px} y1={py + 6} x2={px} y2={by}
              stroke={color} strokeWidth=".9" strokeDasharray="3,2" opacity=".5" />
            {/* Sombra */}
            <rect x={bx + 2} y={by + 3} width={TOOLTIP_W} height={actualH} rx={7}
              fill="rgba(0,0,0,0.28)" />
            {/* Fondo oscuro del tooltip */}
            <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
              fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
            {/* Borde de color */}
            <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
              fill="none" stroke={color} strokeWidth="1.3" opacity=".55" />
            {/* Barra superior de color */}
            <rect x={bx + 1} y={by} width={TOOLTIP_W - 2} height={4} rx={3}
              fill={color} opacity=".85" />
            {/* Badge del código del indicador con fondo semitransparente */}
            <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
              fill={color} opacity=".22" />
            <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
              fill="none" stroke={color} strokeWidth=".9" opacity=".5" />
            <text x={bx + 15} y={by + 20} fontSize="10" fontWeight="800"
              fill={color} fontFamily="'JetBrains Mono',monospace">{hoveredCode}</text>
            {/* Porcentaje alineado a la derecha */}
            <text
              x={bx + TOOLTIP_W - 10} y={by + 20}
              textAnchor="end" fontSize="11" fontWeight="900"
              fill={color} fontFamily="'JetBrains Mono',monospace">
              {pct != null ? `${pct.toFixed(1)}%` : "—"}
            </text>
            {/* Separador entre header y descripción */}
            <line x1={bx + 10} y1={by + headerH} x2={bx + TOOLTIP_W - 10} y2={by + headerH}
              stroke={color} strokeWidth=".6" opacity=".28" />
            {/* Líneas de texto de la descripción */}
            {lines.map((l, li) => (
              <text key={li} x={bx + 10} y={by + headerH + 11 + li * lineH}
                fontSize="9" fill="rgba(220,238,255,0.92)"
                fontFamily="'Outfit',sans-serif">{l}</text>
            ))}
          </g>
        );
      })()}

      {/* Título del SVG con el total de instituciones */}
      <text x={cx} y={14} textAnchor="middle" fontSize="11" fontWeight="600"
        fill={dark ? "#6A8AA0" : "#5A6A7A"} fontFamily="'Outfit',sans-serif">
        Indicadores ({totalCount} inst.)
      </text>
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarLegend — leyenda separada del SVG
//  Renderiza la lista de indicadores agrupados por dominio (C / D / I / U).
//  Soporta dos layouts según la prop `horizontal`:
//  - false (desktop): columna vertical de 240px a la izquierda del radar
//  - true  (mobile):  grid de 2 columnas debajo del radar
//  El hover sobre un item sincroniza con el punto del SVG (estado compartido).
// ════════════════════════════════════════════════════════════════════════════════
function RadarLegend({ indicatorData, dark, hoveredCode, setHoveredCode, horizontal = false }) {
  const dc = { C: DCFG.CONTEXTO.color, D: DCFG.DATOS.color, I: DCFG.IMPACTO.color, U: DCFG.USO.color };
  const domainOrder = ["C", "D", "I", "U"]; // Orden fijo de visualización
  const domainFullName = { C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" };
  const codes = Object.keys(indicatorData || {});

  // Agrupa los códigos por dominio y los ordena de mayor a menor porcentaje
  const legendGroups = domainOrder.map(key => {
    const domCodes = codes.filter(c => c[0] === key);
    const sorted = [...domCodes].sort((a, b) => (indicatorData[b] ?? 0) - (indicatorData[a] ?? 0));
    return { key, color: dc[key] || "#3B6CB7", sorted };
  }).filter(g => g.sorted.length > 0); // Omite dominios sin indicadores

  if (horizontal) {
    // ── Layout MOBILE: grid 2 columnas, etiquetas más largas (22 chars) ──────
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
            {/* Header de dominio con fondo de color semitransparente */}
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
            {/* Filas de indicadores con interacción hover + touch (mobile) */}
            {group.sorted.map(code => {
              const pct = indicatorData[code];
              const isHov = hoveredCode === code;
              const shortLabel = CODE_SHORT[code] || code;
              const label = shortLabel.length > 22 ? shortLabel.slice(0, 22) + "…" : shortLabel; // Trunca a 22 chars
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
                  // Touch: activa hover 1.2 s y luego lo limpia (para móviles sin hover nativo)
                  onTouchStart={() => setHoveredCode(code)}
                  onTouchEnd={() => setTimeout(() => setHoveredCode(null), 1200)}
                >
                  {/* Dot de color: color del dominio si hover, gris si no */}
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

  // ── Layout DESKTOP: columna vertical de 240px ────────────────────────────
  // Etiquetas truncadas a 18 chars (espacio más estrecho que mobile)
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
            const label = shortLabel.length > 18 ? shortLabel.slice(0, 18) + "…" : shortLabel; // Trunca a 18 chars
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
                {/* Dot de color */}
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
//  Renderiza dos layouts en paralelo controlados por media query CSS:
//  - .radar-desktop (≥769px): leyenda vertical izquierda + SVG derecha
//  - .radar-mobile  (≤768px): SVG arriba (tamaño reducido) + leyenda grid debajo
//  El estado hoveredCode es compartido entre la leyenda y el SVG para que
//  el hover en uno se refleje inmediatamente en el otro.
// ════════════════════════════════════════════════════════════════════════════════
export function RadarChart({ indicatorData, totalCount, size = 300, dark }) {
  const [hoveredCode, setHoveredCode] = useState(null); // Estado compartido entre leyenda y SVG

  return (
    <>
      {/* ── DESKTOP: leyenda izquierda + SVG derecha ── */}
      <div className="radar-desktop" style={{ display: "flex", alignItems: "flex-start", gap: 120, width: "100%" }}>
        <RadarLegend
          indicatorData={indicatorData}
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
          horizontal={false} // Layout vertical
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

      {/* ── MOBILE: SVG arriba (más pequeño) + leyenda horizontal debajo ── */}
      <div className="radar-mobile" style={{ display: "none", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <RadarChartSVG
          indicatorData={indicatorData}
          totalCount={totalCount}
          size={Math.min(size, 280)} // Limita el tamaño en pantallas pequeñas
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
        />
        <RadarLegend
          indicatorData={indicatorData}
          dark={dark}
          hoveredCode={hoveredCode}
          setHoveredCode={setHoveredCode}
          horizontal={true} // Layout grid 2 columnas
        />
      </div>

      {/* Media query: oculta el layout desktop en móvil y viceversa */}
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
//  RadarModal — modal de pantalla completa con el RadarChart ampliado
//  Se abre al hacer clic en el DiamondChart.
//  Clic en el overlay oscuro o en el botón × cierra el modal.
//  Internamente reutiliza RadarChart con size=320.
// ════════════════════════════════════════════════════════════════════════════════
export function RadarModal({ indicatorData, totalCount, dark, onClose }) {
  return (
    // Overlay con blur — clic fuera cierra el modal
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(3px)",
      }}
      onClick={onClose}>
      {/* Contenedor del modal — stopPropagation para no cerrar al hacer clic dentro */}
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
          width: "min(1000px, 99vw)", // Ocupa hasta 1000px, nunca más del 99% de la pantalla
          maxHeight: "96vh",
          overflow: "auto",
        }}
        onClick={e => e.stopPropagation()}>
        {/* Header del modal con título y botón de cierre */}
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
        {/* RadarChart completo dentro del modal con scroll si es necesario */}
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
//  MiniBarChart — gráfico de barras horizontales con paginación
//  Muestra el ranking de entidades por valor numérico de un indicador concreto.
//  - PAGE_SIZE = 7 filas por página
//  - Si se pasa c001Entities, filtra solo las entidades con portal (C-001 = SI)
//  - Las barras se escalan relativas al valor máximo de toda la lista (no de la página)
// ════════════════════════════════════════════════════════════════════════════════
const PAGE_SIZE = 7;

function MiniBarChart({ code, domain, entities, indicators, dark, colorBar, unit, c001Entities = null }) {
  const [page, setPage] = useState(0); // Página actual (0-indexed)

  const ind = indicators.find(i => i.code === code);
  if (!ind) return <div style={{ padding:12, fontSize:11, color:dark?"#5A7A9A":"#90A4AE" }}>Sin datos</div>;

  // Usa c001Entities si se pasa (entidades con portal), sino todas las entidades
  const pool = c001Entities ?? entities;
  let totalVal = 0;
  const rows = [];

  pool.forEach(e => {
    const c = e.cells[`${domain}_${ind.row}`];
    // Solo incluye valores numéricos positivos (excluye NA y booleanos)
    const val = (c && !c.na && !c.isBool) ? (c.real ?? 0) : 0;
    if (val > 0) rows.push({ name: e.name, val });
    totalVal += val;
  });
  rows.sort((a, b) => b.val - a.val); // Ordena de mayor a menor

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const maxVal = rows[0]?.val || 1; // Máximo global para escalar todas las barras igual

  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";

  // Navega entre páginas — no hace nada si ya está en el límite
  const navBtn = (dir) => { const n = page + dir; if (n >= 0 && n < totalPages) setPage(n); };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
      <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
        {pageRows.map((row, i) => (
          <div key={row.name} style={{ display:"flex", alignItems:"center", gap:6 }}>
            {/* Número de ranking global (no reinicia en cada página) */}
            <div style={{ width:16, fontSize:10, color:dark?"#3A5878":"#9AAABB", textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace" }}>{page*PAGE_SIZE+i+1}</div>
            {/* Nombre de la entidad truncado a 15 chars */}
            <div style={{ width:120, fontSize:11, color:lblClr, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flexShrink:0 }} title={row.name}>
              {row.name.length > 15 ? row.name.slice(0,15)+"…" : row.name}
            </div>
            {/* Barra horizontal escalada respecto al máximo global */}
            <div style={{ flex:1, height:9, background:barBg, borderRadius:3, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${(row.val/maxVal)*100}%`, background:colorBar, borderRadius:3 }}/>
            </div>
            {/* Valor numérico exacto */}
            <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:10, fontWeight:700, color:numClr, width:28, textAlign:"right", flexShrink:0 }}>{row.val}</div>
          </div>
        ))}
        {!rows.length && <div style={{ fontSize:11, color:lblClr, textAlign:"center", padding:"8px 0" }}>Sin datos numéricos</div>}
      </div>
      {/* Controles de paginación — solo se muestran si hay más de una página */}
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
//  MiniListChart — lista paginada de entidades (sin barras de valor)
//  Usada cuando el indicador es de tipo presencia/publicación (sin valor numérico).
//  Muestra solo el nombre de la entidad con un dot de color y paginación.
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
            {/* Número de posición global */}
            <div style={{ width:16, fontSize:10, color:dark?"#3A5878":"#9AAABB", textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace" }}>{page*PAGE_SIZE+i+1}</div>
            {/* Dot de color del dominio */}
            <div style={{ width:8, height:8, borderRadius:"50%", background:colorBar, flexShrink:0 }} />
            {/* Nombre truncado a 22 chars */}
            <div style={{ flex:1, fontSize:11, color:dark?"#A0BDD0":"#37474F", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }} title={name}>
              {name.length > 22 ? name.slice(0,22)+"…" : name}
            </div>
          </div>
        ))}
        {!rows.length && <div style={{ fontSize:11, color:lblClr, textAlign:"center", padding:"6px 0" }}>Sin datos</div>}
      </div>
      {/* Paginación */}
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
//  SemiGaugeChart — semicírculo de progreso (gauge de 180°)
//  Muestra la proporción SI/NO de un indicador sobre un arco SVG.
//  Comportamiento en hover: el arco correspondiente muestra su etiqueta y % en el centro.
//  Comportamiento en clic (configurable):
//  - inlineContent → alterna entre el gauge y el contenido inline (detalle)
//  - canPopup      → abre un modal con la lista de entidades que cumplen
//  Props principales:
//  - siNames: { siList, noList } para el popup | null para ocultar el popup
//  - hidePopupList: fuerza ocultar el popup aunque siNames tenga datos
//  - inlineContent: JSX a mostrar al hacer clic (reemplaza el gauge)
//  - totalLabel/totalValue: etiqueta y valor extras (actualmente no usados visualmente)
// ════════════════════════════════════════════════════════════════════════════════
export function SemiGaugeChart({ title, total, valueSi, labelSi, labelNo, c1="#3B6CB7", c2="#F78614", siNames=null, dark, hidePopupList=false, inlineContent=null, totalLabel=null, totalValue=null, extraStyle={} }) {
  const [hovered,    setHovered]    = useState(null);    // "si" | "no" | null
  const [popup,      setPopup]      = useState(false);   // Visibilidad del popup de lista
  const [showInline, setShowInline] = useState(false);   // Alterna gauge / contenido inline

  // Geometría del arco SVG: radio R, grosor sw, centro cx/cy
  const R=62, sw=16, cx=110, cy=84;

  // Convierte grados (escala 0–180°, desde la izquierda) a radianes centrados
  const toRad = deg => (deg - 180) * Math.PI / 180;

  // Genera el path de un arco de s a e grados a radio r
  // Maneja el caso de arco > 180° con el flag large-arc-flag del SVG
  const arc = (s, e, r) => {
    if (Math.abs(e - s) < 0.01) return ""; // Arco demasiado pequeño → no renderizar
    const ce = Math.min(e, 179.99); // Evita el bug del arco cerrado en 180° exactos
    const sa=toRad(s), ea=toRad(ce);
    const x1=cx+r*Math.cos(sa), y1=cy+r*Math.sin(sa);
    const x2=cx+r*Math.cos(ea), y2=cy+r*Math.sin(ea);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${ce-s>=180?1:0} 1 ${x2} ${y2}`;
  };

  const tot = total > 0 ? total : 1; // Evita división por cero
  const siPct = Math.round((valueSi / tot) * 100), noPct = 100 - siPct;
  const valueNo = total - valueSi;
  const dSi = (valueSi / tot) * 180; // Grados del arco SI
  const dNo = (valueNo / tot) * 180; // Grados del arco NO
  const OR = R + sw / 2 + 2;         // Radio exterior (centro del trazo)

  const yesNames = siNames?.siList || null;
  // El popup solo está disponible si hay contenido de lista Y no está explícitamente oculto
  const canPopup = !inlineContent && !hidePopupList && siNames !== null && yesNames?.length > 0;

  const trackColor = dark ? "#1E3048" : "#C8DCF0"; // Color del fondo del arco
  const textColor  = dark ? "#8AAAC0" : "#5A6A7A";

  // Texto central del gauge: cambia según hover o estado por defecto
  const isHovSi = hovered === "si", isHovNo = hovered === "no";
  const centerLabel = isHovSi ? labelSi : isHovNo ? labelNo : "Cumplido";
  const centerValue = isHovSi ? `${siPct}%` : isHovNo ? `${noPct}%` : `${siPct}%`;
  const centerColor = isHovNo ? c2 : c1; // Rojo/naranja para NO, azul para SI o default

  return (
    <div className="chart-card" style={{ position:"relative", cursor: (inlineContent || canPopup) ? "pointer" : "default", ...extraStyle }}
      onClick={() => {
        if (inlineContent) setShowInline(v => !v);  // Toggle inline
        else if (canPopup) setPopup(true);           // Abre popup de lista
      }}>
      {/* Header con título y hint de acción */}
      <div className="chart-card-title" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span>{title}</span>
        {(inlineContent || canPopup) && (
          <span style={{ fontSize:10, color:dark?"#5A7A9A":"#363636", fontWeight:400 }}>
            {inlineContent ? (showInline ? "← Volver" : "Ver detalle →") : "Ver lista →"}
          </span>
        )}
      </div>

      {/* Vista gauge (oculta cuando showInline está activo) */}
      {!showInline && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", position:"relative", zIndex:1 }}>
          <svg width={220} height={100} viewBox="0 0 220 100" style={{ overflow:"visible" }}>
            {/* Track de fondo del arco */}
            <path d={arc(0,180,OR)} fill="none" stroke={trackColor} strokeWidth={sw+3} strokeLinecap="round"/>
            <path d={arc(0,180,OR)} fill="none" stroke={dark?"#253A50":"#D8E8F4"} strokeWidth={sw} strokeLinecap="round"/>
            {/* Arco SI (color primario) */}
            {dSi>0 && <path d={arc(0,dSi,OR)} fill="none" stroke={c1} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e=>{e.stopPropagation();setHovered("si");}} onMouseLeave={()=>setHovered(null)}/>}
            {/* Arco NO (color secundario, naranja) */}
            {dNo>0 && <path d={arc(dSi,dSi+dNo,OR)} fill="none" stroke={c2} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e=>{e.stopPropagation();setHovered("no");}} onMouseLeave={()=>setHovered(null)}/>}
            {/* Etiqueta central pequeña */}
            <text x={cx} y={cy-18} textAnchor="middle" fontSize="10.5" fill={textColor} fontFamily="'Outfit',sans-serif">
              {centerLabel}
            </text>
            {/* Valor central grande */}
            <text x={cx} y={cy+8} textAnchor="middle" fontSize="27" fontWeight="800"
              fill={centerColor} fontFamily="'JetBrains Mono',monospace">
              {centerValue}
            </text>
          </svg>
        </div>
      )}

      {/* Contenido inline (sustituye al gauge al hacer clic) */}
      {showInline && inlineContent && (
        <div style={{ flex:1, overflowY:"auto", paddingTop:4 }} onClick={e=>e.stopPropagation()}>
          {inlineContent}
        </div>
      )}

      {/* Modal popup con la lista de entidades que cumplen el indicador */}
      {popup && canPopup && (
        <div
          style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(2px)" }}
          onClick={e=>{e.stopPropagation();setPopup(false);}}>
          <div
            style={{ background:dark?"#131E2C":"white", borderRadius:16, boxShadow:"0 16px 60px rgba(0,0,0,.35)", border:`2px solid ${c1}`, minWidth:320, maxWidth:"85vw", maxHeight:"75vh", display:"flex", flexDirection:"column", overflow:"hidden" }}
            onClick={e=>e.stopPropagation()}>
            {/* Header del popup con título, contador y botón de cierre */}
            <div style={{ padding:"11px 15px", background:c1, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div>
                <div style={{color:"white",fontWeight:700,fontSize:12}}>{title}</div>
                <div style={{color:"rgba(255,255,255,.8)",fontSize:9.5}}>{valueSi} de {total} · {siPct}%</div>
              </div>
              <button onClick={()=>setPopup(false)}
                style={{background:"rgba(255,255,255,.2)",border:"none",borderRadius:"50%",width:24,height:24,color:"white",fontWeight:800,fontSize:15,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            {/* Lista scrollable de entidades con enlace institucional */}
            <div style={{overflowY:"auto",flex:1}}>
              {yesNames?.map((name,i)=>(
                <div key={i} style={{padding:"6px 15px",fontSize:10,color:dark?"#A0C0D8":"#2A3A4E",borderBottom:`1px solid ${dark?"#1A2C40":"#F0F4FA"}`,display:"flex",alignItems:"center",gap:6}}>
                  <div style={{width:6,height:6,borderRadius:"50%",background:c1,flexShrink:0}}/>
                  {/* Enlace al portal de la institución (generado por getInstLink) */}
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
//  Selecciona automáticamente el indicador más representativo del dominio
//  (el de mayor % global según radarIndicatorGlobal) y elige el tipo de
//  visualización adecuada para ese indicador específico:
//
//  C-001 → gauge booleano simple (tiene portal / no tiene)
//  D-001 → gauge con lista inline de entidades con publicaciones (MiniListChart)
//  I-002 → gauge con barras de publicaciones divulgativas (MiniBarChart)
//  U-003 → gauge con barras de capacitaciones realizadas (MiniBarChart)
//  resto → gauge booleano o numérico genérico con popup de lista
//
//  Nota: para D-001, I-002 y U-003 se filtra por c001Entities (solo portales activos)
// ════════════════════════════════════════════════════════════════════════════════
const GAUGE_EXTRA = { minHeight: 250 }; // Altura mínima para todos los gauges de dominio

export function DomainGaugeChart({ domain, dash, dark }) {
  const cfg = DCFG[domain];
  const { entities, indicators, radarIndicatorGlobal } = dash;
  const domInds = indicators.filter(i => i.domain === domain);
  if (!domInds.length) return null;

  // Elige el indicador con mayor % global dentro del dominio
  const bestInd = domInds.reduce((best, ind) =>
    (radarIndicatorGlobal[ind.code] ?? 0) > (radarIndicatorGlobal[best.code] ?? 0) ? ind : best, domInds[0]);

  // Filtra las entidades que tienen portal activo (C-001 = SI)
  // Se usa como denominador en indicadores que solo aplican a entidades con portal
  const c001 = indicators.find(i => i.code === "C-001");
  const c001Entities = c001
    ? entities.filter(e => { const c = e.cells[`CONTEXTO_${c001.row}`]; return c && !c.na && c.isBool && c.boolVal === "SI"; })
    : entities; // Si no existe C-001, usa todas las entidades

  // ── Caso C-001: indicador de portal (gauge simple sin lista) ──────────────
  if (bestInd.code === "C-001") {
    let valueSi = 0;
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal === "SI") valueSi++;
    });
    const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short;
    return (
      <SemiGaugeChart title={chartTitle} total={entities.length} valueSi={valueSi}
        labelSi={`Con ${chartTitle}`} labelNo={`Sin ${chartTitle}`}
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── Caso D-001: datasets publicados (lista inline de entidades con publicaciones) ──
  if (bestInd.code === "D-001") {
    const withPub = c001Entities.filter(e => { const c = e.cells[`${domain}_${bestInd.row}`]; return c && !c.na && !c.isBool && (c.pct ?? 0) > 0; });
    const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short;
    const inlineContent = (<MiniListChart withPub={withPub.map(e => e.name)} dark={dark} colorBar={cfg.color} />);
    return (
      <SemiGaugeChart title={chartTitle} total={c001Entities.length} valueSi={withPub.length}
        labelSi="Con publicaciones" labelNo="Sin publicaciones"
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── Caso I-002: publicaciones divulgativas (barras de cantidad por entidad) ──
  if (bestInd.code === "I-002") {
    const withPub = c001Entities.filter(e => { const c = e.cells[`${domain}_${bestInd.row}`]; return c && !c.na && !c.isBool && (c.real ?? 0) > 0; });
    const ind = indicators.find(i => i.code === "I-002");
    let totalPub = 0;
    if (ind) c001Entities.forEach(e => { const c = e.cells[`${domain}_${ind.row}`]; if (c && !c.na && !c.isBool) totalPub += c.real ?? 0; });
    const inlineContent = (<MiniBarChart code="I-002" domain="IMPACTO" entities={entities} indicators={indicators} c001Entities={c001Entities} dark={dark} colorBar="#da7517" unit="Publicaciones divulgativas" />);
    return (
      <SemiGaugeChart title="Publicaciones Divulgativas" total={c001Entities.length} valueSi={withPub.length}
        labelSi="Con publicaciones" labelNo="Sin publicaciones"
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── Caso U-003: capacitaciones (barras por entidad, usando C-002 como fuente) ──
  if (bestInd.code === "U-003") {
    const c002 = indicators.find(i => i.code === "C-002");
    let valueSi = 0, totalCap = 0;
    if (c002) {
      c001Entities.forEach(e => {
        const c = e.cells[`CONTEXTO_${c002.row}`];
        if (!c || c.na) return;
        // C-002 puede ser booleano (tiene/no tiene) o numérico (cantidad)
        if (c.isBool && c.boolVal === "SI") { valueSi++; totalCap++; }
        else if (!c.isBool && (c.real ?? 0) > 0) { valueSi++; totalCap += c.real ?? 0; }
      });
    }
    const inlineContent = (<MiniBarChart code="C-002" domain="CONTEXTO" entities={entities} indicators={indicators} c001Entities={c001Entities} dark={dark} colorBar="#3b75cc" unit="Capacitaciones realizadas" />);
    return (
      <SemiGaugeChart title="Capacitaciones realizadas" total={c001Entities.length} valueSi={valueSi}
        labelSi="Con capacitaciones" labelNo="Sin capacitaciones"
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  // ── Caso genérico: cualquier otro indicador booleano o numérico ───────────
  let valueSi = 0;
  const siList = [], noList = [];
  if (bestInd.type === "bool") {
    // Indicador booleano: cuenta SI/NO directamente
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal==="SI") { valueSi++; siList.push(e.name); }
      else noList.push(e.name);
    });
  } else {
    // Indicador numérico: considera "cumplido" si pct >= 50%
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && !c.isBool) {
        if ((c.pct ?? 0) >= 50) siList.push(e.name); else noList.push(e.name);
      } else noList.push(e.name);
    });
    valueSi = siList.length;
  }
  const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || CODE_SHORT[bestInd.code] || bestInd.short;
  return (
    <SemiGaugeChart title={chartTitle} total={entities.length} valueSi={valueSi}
      labelSi={`Con ${chartTitle}`} labelNo={`Sin ${chartTitle}`}
      c1={cfg.color} c2="#F78614" siNames={{ siList, noList }} dark={dark} extraStyle={GAUGE_EXTRA} />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  NumericTotalCard — tarjeta de total numérico con mini ranking
//  Muestra el total acumulado de un indicador numérico entre todas las entidades,
//  seguido de un mini bar chart horizontal con el top 5 de entidades por valor.
//  El fondo tiene un patrón de puntos sutil (radial-gradient) para dar textura.
// ════════════════════════════════════════════════════════════════════════════════
export function NumericTotalCard({ title, code, domain, entities, indicators, dark, colorBar="#3B6CB7", unit="" }) {
  const ind = indicators.find(i => i.code === code);
  if (!ind) return null; // El indicador no existe en los datos → no renderiza

  let totalVal=0, entitiesWithValue=0;
  const rows=[];
  entities.forEach(e => {
    const c = e.cells[`${domain}_${ind.row}`];
    const val = (c && !c.na && !c.isBool) ? (c.real ?? 0) : 0; // Solo valores numéricos positivos
    if (val > 0) { entitiesWithValue++; rows.push({ name:e.name, val }); }
    totalVal += val;
  });
  rows.sort((a,b)=>b.val-a.val);

  const top5=rows.slice(0,5); // Solo los 5 primeros para el mini ranking
  const maxVal=top5[0]?.val||1; // Máximo del top 5 para escalar las barras

  // Estilos dependientes del modo oscuro/claro
  const bg=dark?"linear-gradient(145deg,#162030,#1A2A3C)":"linear-gradient(145deg,#E8F1FB,#D4E6F4)";
  const bdr=dark?"#253545":"#BDD0E8", dot=dark?"#253545":"#A8C4E0";
  const lblClr=dark?"#7A9AB8":"#5A6A7A", numClr=dark?"#C8E0F4":"#1A2438";
  const barBg=dark?"#1E3048":"#D0E4F4", ttlClr=dark?"#B0C8E0":"#2A3A4E";

  return (
    <div style={{background:bg,border:`1.5px solid ${bdr}`,borderRadius:14,padding:"12px 14px",display:"flex",flexDirection:"column",gap:5,position:"relative",overflow:"hidden",minHeight:190}}>
      {/* Patrón de fondo de puntos (decorativo, no interactivo) */}
      <div style={{position:"absolute",inset:0,backgroundImage:`radial-gradient(circle,${dot}44 1.2px,transparent 1.2px)`,backgroundSize:"16px 16px",pointerEvents:"none",opacity:.6}}/>
      <div style={{position:"relative",zIndex:1,fontSize:11,fontWeight:700,color:ttlClr}}>{title}</div>
      {/* Total acumulado con unidad */}
      <div style={{position:"relative",zIndex:1,display:"flex",alignItems:"baseline",gap:7}}>
        <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:24,fontWeight:800,color:colorBar,lineHeight:1}}>{totalVal.toLocaleString("es-EC")}</div>
        <div style={{fontSize:9,color:lblClr,lineHeight:1.5}}>{unit}<br/><span style={{fontSize:8,color:dark?"#5A7A9A":"#90A4AE"}}>De {entitiesWithValue} Institutos.</span></div>
      </div>
      {/* Mini ranking top 5 con barras proporcionales */}
      <div style={{position:"relative",zIndex:1,display:"flex",flexDirection:"column",gap:4,flex:1,justifyContent:"center"}}>
        {!top5.length&&<div style={{fontSize:9,color:lblClr,textAlign:"center"}}>Sin datos numéricos</div>}
        {top5.map((row,i)=>(
          <div key={row.name} style={{display:"flex",alignItems:"center",gap:5}}>
            {/* Nombre truncado a 10 chars */}
            <div style={{width:68,fontSize:8,color:lblClr,textAlign:"right",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flexShrink:0}} title={row.name}>
              {row.name.length>10?row.name.slice(0,10)+"…":row.name}
            </div>
            {/* Barra con opacidad decreciente según posición (1er puesto = 100%, 5to = ~50%) */}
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

// Componente placeholder — reservado de antigua sección de gráficos en la parte inferior
export function BottomChartsSection() { return null; }