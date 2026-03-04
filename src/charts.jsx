import { useState } from "react";
import { DCFG, DOMAINS, CODE_DESC, DOMAIN_CHART_LABELS, CODE_SHORT } from "./constants";
import { pctColor, getInstLink } from "./utils";

// ─── DiamondChart ─────────────────────────────────────────────────────────────
export function DiamondChart({ domainData, size = 300, dark, onClick }) {
  const [hov, setHov] = useState(null);
  // Increased default size from 240→300 and adjusted padding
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

  // Tooltip for hovered domain — shown on the LEFT side of chart
  const hovTooltip = hov ? (() => {
    const idx = domainKeys.indexOf(hov);
    const [px, py] = dataPoints[idx];
    const pct = domainData[hov];
    const color = DCFG[hov].color;
    const boxW = 110, boxH = 44;
    // Always show to the LEFT of the chart area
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

        {/* Domain labels around diamond — CONTEXTO / DATOS / IMPACTO / USO */}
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

        {/* Dots rendered on top of labels */}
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

        {/* Center % removed intentionally */}

        {/* Hover tooltip — fixed to LEFT side of SVG */}
        {hovTooltip && (() => {
          const { hov: hd, px, py, pct, color, bx, by, boxW, boxH } = hovTooltip;
          return (
            <g style={{ pointerEvents: "none" }}>
              {/* Connector line */}
              <line x1={px} y1={py} x2={bx + boxW} y2={by + boxH / 2}
                stroke={color} strokeWidth=".9" strokeDasharray="3,2" opacity=".45" />
              {/* Shadow */}
              <rect x={bx + 2} y={by + 3} width={boxW} height={boxH} rx={7}
                fill="rgba(0,0,0,0.22)" />
              {/* Background */}
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
              {/* Border */}
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill="none" stroke={color} strokeWidth="1.3" opacity=".6" />
              {/* Top accent bar */}
              <rect x={bx + 1} y={by} width={boxW - 2} height={4} rx={3}
                fill={color} opacity=".85" />
              {/* Domain name */}
              <text x={bx + 10} y={by + 18} fontSize="9" fontWeight="800"
                fill={color} fontFamily="'Outfit',sans-serif" letterSpacing=".4">
                {hd}
              </text>
              {/* Percentage */}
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

// ─── RadarChart ───────────────────────────────────────────────────────────────
export function RadarChart({ indicatorData, totalCount, size = 300, dark }) {
  const [hoveredCode, setHoveredCode] = useState(null);

  const PAD = 80, svgW = size + PAD * 2, svgH = size + PAD * 2;
  const SHIFT_X = 80;
  const cx = svgW / 2 + SHIFT_X, cy = svgH / 2, maxR = size / 2;
  // Shift the whole content right so legend+spider are centered in the wider modal window
  const CONTENT_SHIFT = 120;
  // Expand total SVG width to avoid clipping the spider on the right
  const totalSvgW = svgW + CONTENT_SHIFT;
  const codes = Object.keys(indicatorData || {});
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

  const domainGroups = {};
  codes.forEach((code, i) => {
    const dom = code[0];
    if (!domainGroups[dom]) domainGroups[dom] = [];
    domainGroups[dom].push(i);
  });
  const domainLabelR = maxR + 58;
  const domainLabels = Object.entries(domainGroups).map(([key, idxs]) => {
    const midIdx = idxs[Math.floor(idxs.length / 2)];
    const [lx, ly] = pt(angles[midIdx], domainLabelR);
    const fullName = { C:"CONTEXTO", D:"DATOS", I:"IMPACTO", U:"USO" }[key] || key;
    return { key, fullName, lx, ly: key === "I" ? ly - 38 : ly };
  });

  const domainOrder = ["C", "D", "I", "U"];
  const domainFullName = { C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" };

  // ── Left legend panel: sorted descending by pct ───────────────────────────
  // Each domain group sorted desc, then all stacked
  const LEGEND_W = 240;
  const LEGEND_X = -LEGEND_W - 16;
  const LEGEND_ROW_H = 22;
  const LEGEND_HEADER_H = 20;
  const LEGEND_GAP = 12;

  // Build sorted legend rows per domain
  const legendGroups = domainOrder.map(key => {
    const domCodes = codes.filter(c => c[0] === key);
    const sorted = [...domCodes].sort((a, b) => (indicatorData[b] ?? 0) - (indicatorData[a] ?? 0));
    return { key, color: dc[key] || "#3B6CB7", sorted };
  }).filter(g => g.sorted.length > 0);

  // Compute total legend height to vertically center it
  let totalLegendH = 0;
  legendGroups.forEach(g => { totalLegendH += LEGEND_HEADER_H + g.sorted.length * LEGEND_ROW_H + LEGEND_GAP; });
  const legendStartY = Math.max(8, cy - totalLegendH / 2);

  // ── Tooltip: shown just below the hovered point ───────────────────────────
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

  const hovDesc = hoveredCode ? CODE_DESC[hoveredCode] : null;
  const TOOLTIP_W = 220;

  const panelH = 0; // no bottom panel needed (legend is on the left now)
  const totalSvgH = svgH;

  return (
    <div style={{ position: "relative", display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
      <svg
        width={totalSvgW} height={totalSvgH}
        viewBox={`0 0 ${totalSvgW} ${totalSvgH}`}
        style={{ overflow: "visible", background: dark ? "#131E2C" : "white", borderRadius: 8 }}
      >
        <g transform={`translate(${CONTENT_SHIFT}, 0)`}>
        {/* Grid */}
        {levels.map((lv, li) => (
          <polygon key={lv}
            points={angles.map(a => pt(a, maxR * lv)).map(([x,y]) => `${x},${y}`).join(" ")}
            fill={levelFills[li]} stroke={gridStroke} strokeWidth=".7" />
        ))}
        {angles.map((a, i) => {
          const [ex, ey] = pt(a, maxR);
          return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />;
        })}

        {/* Data polygon */}
        <polygon
          points={dpts.map(([x,y]) => `${x},${y}`).join(" ")}
          fill="rgba(59,108,183,0.12)" stroke="#3B6CB7" strokeWidth="1.8"
          strokeLinejoin="round" strokeDasharray="5,3" />

        {/* Data points + code labels around them */}
        {codes.map((code, i) => {
          const [px, py] = dpts[i];
          const isH = hoveredCode === code;
          const color = dc[code[0]] || "#3B6CB7";
          // Label position: a bit further out than the point
          const lR = maxR + 20;
          const [lx, ly] = pt(angles[i], lR);
          let anchor = "middle";
          if (lx < cx - 8) anchor = "end";
          if (lx > cx + 8) anchor = "start";
          return (
            <g key={code}>
              {/* Code label */}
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
              {/* Dot on top */}
              <circle cx={px} cy={py} r={isH ? 6 : 4}
                fill={color} stroke="white" strokeWidth="1.5"
                style={{ cursor: "pointer", transition: "r .15s" }}
                onMouseEnter={() => setHoveredCode(code)}
                onMouseLeave={() => setHoveredCode(null)} />
            </g>
          );
        })}

        {/* ── Tooltip: just below the hovered point, never overlapping it ── */}
        {hoveredCode && hovDesc && (() => {
          const idx = codes.indexOf(hoveredCode);
          const [px, py] = dpts[idx];
          const color = dc[hoveredCode[0]] || "#3B6CB7";
          const pct = indicatorData[hoveredCode];
          const lines = buildLines(hovDesc, 34);
          const lineH = 13;
          const headerH = 32;
          const actualH = headerH + lines.length * lineH + 12;
          const GAP = 10; // gap below the point

          // Center tooltip horizontally on the point, clamp within SVG
          let bx = px - TOOLTIP_W / 2;
          bx = Math.max(2, Math.min(bx, svgW - TOOLTIP_W - 2));
          // Place below the point
          const by = py + GAP;

          return (
            <g style={{ pointerEvents: "none" }}>
              {/* Vertical stem from point down to box */}
              <line x1={px} y1={py + 6} x2={px} y2={by}
                stroke={color} strokeWidth=".9" strokeDasharray="3,2" opacity=".5" />
              {/* Shadow */}
              <rect x={bx + 2} y={by + 3} width={TOOLTIP_W} height={actualH} rx={7}
                fill="rgba(0,0,0,0.28)" />
              {/* Background */}
              <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
                fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
              {/* Border */}
              <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
                fill="none" stroke={color} strokeWidth="1.3" opacity=".55" />
              {/* Top accent bar */}
              <rect x={bx + 1} y={by} width={TOOLTIP_W - 2} height={4} rx={3}
                fill={color} opacity=".85" />

              {/* Code badge */}
              <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
                fill={color} opacity=".22" />
              <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
                fill="none" stroke={color} strokeWidth=".9" opacity=".5" />
              <text x={bx + 15} y={by + 20} fontSize="10" fontWeight="800"
                fill={color} fontFamily="'JetBrains Mono',monospace">{hoveredCode}</text>

              {/* Percentage of this indicator */}
              <text
                x={bx + TOOLTIP_W - 10} y={by + 20}
                textAnchor="end" fontSize="11" fontWeight="900"
                fill={color} fontFamily="'JetBrains Mono',monospace">
                {pct != null ? `${pct.toFixed(1)}%` : "—"}
              </text>

              {/* Separator */}
              <line x1={bx + 10} y1={by + headerH} x2={bx + TOOLTIP_W - 10} y2={by + headerH}
                stroke={color} strokeWidth=".6" opacity=".28" />

              {/* Description lines */}
              {lines.map((l, li) => (
                <text key={li} x={bx + 10} y={by + headerH + 11 + li * lineH}
                  fontSize="9" fill="rgba(220,238,255,0.92)"
                  fontFamily="'Outfit',sans-serif">{l}</text>
              ))}
            </g>
          );
        })()}

        {/* Domain group labels intentionally removed — shown in left legend instead */}

        <text x={cx} y={14} textAnchor="middle" fontSize="11" fontWeight="600"
          fill={dark ? "#6A8AA0" : "#5A6A7A"} fontFamily="'Outfit',sans-serif">
          Indicadores ({totalCount} inst.)
        </text>

        {/* ── LEFT legend panel: sorted descending per domain ── */}
        {(() => {
          let curY = legendStartY;
          return legendGroups.map((group) => {
            const groupStartY = curY;
            curY += LEGEND_HEADER_H + group.sorted.length * LEGEND_ROW_H + LEGEND_GAP;
            return (
              <g key={group.key}>
                {/* Domain header */}
                <rect x={LEGEND_X} y={groupStartY - 1} width={LEGEND_W} height={LEGEND_HEADER_H - 2} rx={4}
                  fill={group.color} opacity=".13" />
                <text x={LEGEND_X + 8} y={groupStartY + 13} fontSize="11" fontWeight="800"
                  fill={group.color} fontFamily="'Outfit',sans-serif" letterSpacing=".6">
                  {domainFullName[group.key]}
                </text>

                {group.sorted.map((code, ri) => {
                  const ry = groupStartY + LEGEND_HEADER_H + ri * LEGEND_ROW_H;
                  const pct = indicatorData[code];
                  const isHov = hoveredCode === code;
                  const shortLabel = CODE_SHORT[code] || code;
                  const maxLabelLen = 18;
                  const label = shortLabel.length > maxLabelLen ? shortLabel.slice(0, maxLabelLen) + "…" : shortLabel;
                  return (
                    <g key={code} style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoveredCode(code)}
                      onMouseLeave={() => setHoveredCode(null)}>
                      {isHov && (
                        <rect x={LEGEND_X} y={ry - 1} width={LEGEND_W} height={LEGEND_ROW_H - 1} rx={3}
                          fill={group.color} opacity=".15" />
                      )}
                      <circle cx={LEGEND_X + 9} cy={ry + 9} r={4}
                        fill={isHov ? group.color : (dark ? "#3A5878" : "#8AAAC0")} />
                      <text x={LEGEND_X + 19} y={ry + 14} fontSize="10.5" fontWeight={isHov ? "900" : "700"}
                        fill={dark ? "#C8DCF0" : "#1A2438"}
                        fontFamily="'JetBrains Mono',monospace">
                        {code}
                      </text>
                      <text x={LEGEND_X + 52} y={ry + 14} fontSize="10" fontWeight="500"
                        fill={dark ? "#A0BDD0" : "#37474F"}
                        fontFamily="'Outfit',sans-serif">
                        {label}
                      </text>
                      <text x={LEGEND_X + LEGEND_W - 4} y={ry + 14} textAnchor="end"
                        fontSize="10.5" fontWeight="800"
                        fill={dark ? "#C8DCF0" : "#1A2438"}
                        fontFamily="'JetBrains Mono',monospace">
                        {pct != null ? `${pct.toFixed(1)}%` : "—"}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          });
        })()}

        </g>{/* end CONTENT_SHIFT group */}
      </svg>
    </div>
  );
}

// ─── RadarModal ───────────────────────────────────────────────────────────────
export function RadarModal({ indicatorData, totalCount, dark, onClose }) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(3px)"
      }}
      onClick={onClose}>
      <div
        style={{
          background: dark ? "#131E2C" : "white",
          borderRadius: 18,
          padding: "28px 36px",
          boxShadow: "0 16px 60px rgba(0,0,0,.4)",
          border: `1px solid ${dark ? "#2A3E58" : "#D8E6F2"}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          // Wide enough for chart + left legend panel
          maxWidth: "99vw",
          width: "min(1000px, 99vw)",
          maxHeight: "96vh",
          overflow: "visible",
        }}
        onClick={e => e.stopPropagation()}>
        <div style={{
          display: "flex", justifyContent: "space-between",
          alignItems: "center", width: "100%", flexShrink: 0
        }}>
          <div style={{
            fontSize: 13, fontWeight: 700,
            color: dark ? "#B0C8E0" : "#2A3A4E",
            textTransform: "uppercase", letterSpacing: .8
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
              border: "none", cursor: "pointer"
            }}>
            ×
          </button>
        </div>
        {/* Overflow visible so tooltip can escape */}
        <div style={{
          overflowY: "auto", overflowX: "visible",
          width: "100%", display: "flex", justifyContent: "center"
        }}>
          <RadarChart indicatorData={indicatorData} totalCount={totalCount} size={320} dark={dark} />
        </div>
      </div>
    </div>
  );
}

// ─── MiniBarChart ─────────────────────────────────────────────────────────────
const PAGE_SIZE = 7;

function MiniBarChart({ code, domain, entities, indicators, dark, colorBar, unit, c001Entities = null }) {
  const [page, setPage] = useState(0);
  const ind = indicators.find(i => i.code === code);
  if (!ind) return <div style={{ padding:12, fontSize:11, color:dark?"#5A7A9A":"#90A4AE" }}>Sin datos</div>;

  const pool = c001Entities ?? entities;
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
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      <div style={{ display:"flex", alignItems:"baseline", gap:6 }}>
        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:28, fontWeight:900, color:colorBar, lineHeight:1 }}>
          {totalVal.toLocaleString("es-EC")}
        </span>
        <span style={{ fontSize:10, color:lblClr }}>{unit}</span>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
        {pageRows.map((row, i) => (
          <div key={row.name} style={{ display:"flex", alignItems:"center", gap:5 }}>
            <div style={{ width:14, fontSize:8, color:dark?"#3A5878":"#9AAABB", textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace" }}>{page*PAGE_SIZE+i+1}</div>
            <div style={{ width:110, fontSize:9, color:lblClr, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flexShrink:0 }} title={row.name}>
              {row.name.length > 15 ? row.name.slice(0,15)+"…" : row.name}
            </div>
            <div style={{ flex:1, height:8, background:barBg, borderRadius:3, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${(row.val/maxVal)*100}%`, background:colorBar, borderRadius:3 }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:9, fontWeight:700, color:numClr, width:26, textAlign:"right", flexShrink:0 }}>{row.val}</div>
          </div>
        ))}
        {!rows.length && <div style={{ fontSize:10, color:lblClr, textAlign:"center", padding:"8px 0" }}>Sin datos numéricos</div>}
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

// ─── MiniListChart ────────────────────────────────────────────────────────────
function MiniListChart({ withPub, withoutPub, dark, colorBar }) {
  const [page, setPage] = useState(0);
  const [tab, setTab]   = useState(false);
  const rows = tab ? withoutPub : withPub;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const accentColor = tab ? "#F78614" : colorBar;
  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const navBtn = (dir) => { const n = page + dir; if (n >= 0 && n < totalPages) setPage(n); };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
      <div style={{ display:"flex", alignItems:"baseline", gap:6 }}>
        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:28, fontWeight:900, color:accentColor, lineHeight:1 }}>
          {rows.length}
        </span>
        <span style={{ fontSize:10, color:lblClr }}>instituciones</span>
      </div>
      <div style={{ display:"flex", gap:5 }}>
        {[{ label:`Con pub. (${withPub.length})`, val:false, color:colorBar },
          { label:`Sin pub. (${withoutPub.length})`, val:true, color:"#F78614" }].map(t => (
          <button key={String(t.val)} onClick={() => { setTab(t.val); setPage(0); }}
            style={{
              flex:1, padding:"3px 0", fontSize:9, fontWeight:700, borderRadius:5,
              border:`1.5px solid ${t.val===tab ? t.color : (dark?"#253545":"#C8D4E0")}`,
              background:t.val===tab?(dark?"#1A2C40":"#EBF3FD"):"transparent",
              color:t.val===tab?t.color:(dark?"#5A7A9A":"#8A9AAA"),
              cursor:"pointer", transition:"all .15s", outline:"none",
            }}>
            {t.label}
          </button>
        ))}
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
        {pageRows.map((name, i) => (
          <div key={name} style={{ display:"flex", alignItems:"center", gap:5 }}>
            <div style={{ width:14, fontSize:8, color:dark?"#3A5878":"#9AAABB", textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace" }}>{page*PAGE_SIZE+i+1}</div>
            <div style={{ width:7, height:7, borderRadius:"50%", background:accentColor, flexShrink:0 }} />
            <div style={{ flex:1, fontSize:9, color:dark?"#A0BDD0":"#37474F", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }} title={name}>
              {name.length > 22 ? name.slice(0,22)+"…" : name}
            </div>
          </div>
        ))}
        {!rows.length && <div style={{ fontSize:10, color:lblClr, textAlign:"center", padding:"6px 0" }}>Sin datos</div>}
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

// ─── SemiGaugeChart ───────────────────────────────────────────────────────────
export function SemiGaugeChart({ title, total, valueSi, labelSi, labelNo, c1="#3B6CB7", c2="#F78614", siNames=null, dark, hidePopupList=false, inlineContent=null, totalLabel=null, totalValue=null, extraStyle={} }) {
  const [hovered,    setHovered]    = useState(null);
  const [popup,      setPopup]      = useState(false);
  const [showInline, setShowInline] = useState(false);

  const R=50, sw=13, cx=90, cy=68;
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
  const dSi = (valueSi / tot) * 180, dNo = (valueNo / tot) * 180;
  const OR = R + sw / 2 + 2;
  const yesNames = siNames?.siList || null;
  const canPopup = !inlineContent && !hidePopupList && siNames !== null && yesNames?.length > 0;
  const trackColor = dark ? "#1E3048" : "#C8DCF0";
  const textColor  = dark ? "#8AAAC0" : "#5A6A7A";

  const isHovSi = hovered === "si", isHovNo = hovered === "no";
  const centerLabel = isHovSi ? labelSi : isHovNo ? labelNo : (totalLabel || "Cumplen");
  const centerValue = isHovSi ? `${siPct}%` : isHovNo ? `${noPct}%`
    : (totalValue != null ? totalValue.toLocaleString("es-EC") : valueSi);
  const centerColor = isHovNo ? c2 : c1;
  const showSubLabel = !hovered && totalLabel != null;

  return (
    <div className="chart-card" style={{ position:"relative", cursor: (inlineContent || canPopup) ? "pointer" : "default", ...extraStyle }}
      onClick={() => {
        if (inlineContent) setShowInline(v => !v);
        else if (canPopup) setPopup(true);
      }}>
      <div className="chart-card-title" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span>{title}</span>
        {(inlineContent || canPopup) && (
          <span style={{ fontSize:8.5, color:dark?"#5A7A9A":"#363636", fontWeight:400 }}>
            {inlineContent ? (showInline ? "← Volver" : "Ver detalle →") : "Ver lista →"}
          </span>
        )}
      </div>

      {!showInline && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", position:"relative", zIndex:1 }}>
          <svg width={180} height={80} viewBox="0 0 180 80" style={{ overflow:"visible" }}>
            <path d={arc(0,180,OR)} fill="none" stroke={trackColor} strokeWidth={sw+3} strokeLinecap="round"/>
            <path d={arc(0,180,OR)} fill="none" stroke={dark?"#253A50":"#D8E8F4"} strokeWidth={sw} strokeLinecap="round"/>
            {dSi>0 && <path d={arc(0,dSi,OR)} fill="none" stroke={c1} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e=>{e.stopPropagation();setHovered("si");}} onMouseLeave={()=>setHovered(null)}/>}
            {dNo>0 && <path d={arc(dSi,dSi+dNo,OR)} fill="none" stroke={c2} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e=>{e.stopPropagation();setHovered("no");}} onMouseLeave={()=>setHovered(null)}/>}
            <text x={cx} y={cy-14} textAnchor="middle" fontSize="8.5" fill={textColor} fontFamily="'Outfit',sans-serif">
              {centerLabel}
            </text>
            <text x={cx} y={cy+5} textAnchor="middle" fontSize="21" fontWeight="800"
              fill={centerColor} fontFamily="'JetBrains Mono',monospace">
              {centerValue}
            </text>
            {showSubLabel && (
              <text x={cx} y={cy+17} textAnchor="middle" fontSize="7.5" fill={textColor} fontFamily="'Outfit',sans-serif">
                de {valueSi} inst.
              </text>
            )}
          </svg>
          <div style={{ display:"flex", gap:8, marginTop:8, flexWrap:"wrap", justifyContent:"center" }}>
            {[{seg:"si",c:c1,l:labelSi,p:siPct},{seg:"no",c:c2,l:labelNo,p:noPct}].map(({seg,c,l,p})=>(
              <div key={seg}
                onMouseEnter={e=>{e.stopPropagation();setHovered(seg);}}
                onMouseLeave={()=>setHovered(null)}
                style={{ display:"flex", alignItems:"center", gap:4 }}>
                <div style={{ width:7, height:7, borderRadius:"50%", background:c, flexShrink:0 }}/>
                <span style={{ fontSize:9, color:dark?"#7A9AB8":"#5A6A7A", lineHeight:1.3, whiteSpace:"nowrap" }}>
                  {l} <strong style={{ color:c }}>{p}%</strong>
                </span>
              </div>
            ))}
          </div>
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

// ─── DomainGaugeChart ─────────────────────────────────────────────────────────
const GAUGE_EXTRA = { minHeight: 210 };

export function DomainGaugeChart({ domain, dash, dark }) {
  const cfg = DCFG[domain];
  const { entities, indicators, radarIndicatorGlobal } = dash;
  const domInds = indicators.filter(i => i.domain === domain);
  if (!domInds.length) return null;

  const bestInd = domInds.reduce((best, ind) =>
    (radarIndicatorGlobal[ind.code] ?? 0) > (radarIndicatorGlobal[best.code] ?? 0) ? ind : best, domInds[0]);

  const c001 = indicators.find(i => i.code === "C-001");
  const c001Entities = c001
    ? entities.filter(e => { const c = e.cells[`CONTEXTO_${c001.row}`]; return c && !c.na && c.isBool && c.boolVal === "SI"; })
    : entities;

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

  if (bestInd.code === "D-001") {
    const withPub = c001Entities.filter(e => { const c = e.cells[`${domain}_${bestInd.row}`]; return c && !c.na && !c.isBool && (c.pct ?? 0) > 0; });
    const withoutPub = c001Entities.filter(e => { const c = e.cells[`${domain}_${bestInd.row}`]; return !c || c.na || c.isBool || (c.pct ?? 0) === 0; });
    const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short;
    const inlineContent = (<MiniListChart withPub={withPub.map(e => e.name)} withoutPub={withoutPub.map(e => e.name)} dark={dark} colorBar={cfg.color} />);
    return (
      <SemiGaugeChart title={chartTitle} total={c001Entities.length} valueSi={withPub.length}
        labelSi="Con publicaciones" labelNo="Sin publicaciones"
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  if (bestInd.code === "I-002") {
    const withPub = c001Entities.filter(e => { const c = e.cells[`${domain}_${bestInd.row}`]; return c && !c.na && !c.isBool && (c.real ?? 0) > 0; });
    const ind = indicators.find(i => i.code === "I-002");
    let totalPub = 0;
    if (ind) c001Entities.forEach(e => { const c = e.cells[`${domain}_${ind.row}`]; if (c && !c.na && !c.isBool) totalPub += c.real ?? 0; });
    const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short;
    const inlineContent = (<MiniBarChart code="I-002" domain="IMPACTO" entities={entities} indicators={indicators} c001Entities={c001Entities} dark={dark} colorBar="#da7517" unit="Publicaciones científicas" />);
    return (
      <SemiGaugeChart title={chartTitle} total={c001Entities.length} valueSi={withPub.length}
        labelSi="Con publicaciones" labelNo="Sin publicaciones"
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} totalLabel="Publicaciones" totalValue={totalPub} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  if (bestInd.code === "U-003") {
    const c002 = indicators.find(i => i.code === "C-002");
    let valueSi = 0, totalCap = 0;
    if (c002) {
      c001Entities.forEach(e => {
        const c = e.cells[`CONTEXTO_${c002.row}`];
        if (!c || c.na) return;
        if (c.isBool && c.boolVal === "SI") { valueSi++; totalCap++; }
        else if (!c.isBool && (c.real ?? 0) > 0) { valueSi++; totalCap += c.real ?? 0; }
      });
    }
    const inlineContent = (<MiniBarChart code="C-002" domain="CONTEXTO" entities={entities} indicators={indicators} c001Entities={c001Entities} dark={dark} colorBar="#3b75cc" unit="Capacitaciones realizadas" />);
    return (
      <SemiGaugeChart title="Capacitaciones realizadas" total={c001Entities.length} valueSi={valueSi}
        labelSi="Con capacitaciones" labelNo="Sin capacitaciones"
        c1={cfg.color} c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={inlineContent} totalLabel="Capacitaciones" totalValue={totalCap} dark={dark} extraStyle={GAUGE_EXTRA} />
    );
  }

  let valueSi = 0;
  const siList = [], noList = [];
  if (bestInd.type === "bool") {
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal==="SI") { valueSi++; siList.push(e.name); }
      else noList.push(e.name);
    });
  } else {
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

// ─── NumericTotalCard ─────────────────────────────────────────────────────────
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
  const top5=rows.slice(0,5), maxVal=top5[0]?.val||1;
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