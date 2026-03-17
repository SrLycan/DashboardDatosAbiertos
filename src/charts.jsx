import { useState } from "react";
import { DCFG, DOMAINS, CODE_DESC, DOMAIN_CHART_LABELS, CODE_SHORT } from "./constants";
import { pctColor, getInstLink, detectPortafolioRow } from "./utils";
import "./charts.css";

// ── Domain color helper (maps letter → CSS variable name) ──────────────────
const DOMAIN_LETTER_COLOR = {
  C: "var(--color-contexto)",
  D: "var(--color-datos)",
  I: "var(--color-impacto)",
  U: "var(--color-uso)",
};

function domainColor(codeOrKey) {
  // Accept full domain name ("CONTEXTO") or code letter ("C")
  if (codeOrKey.length > 1) {
    const map = { CONTEXTO: "var(--color-contexto)", DADOS: "var(--color-dados)", DATOS: "var(--color-datos)", IMPACTO: "var(--color-impacto)", USO: "var(--color-uso)" };
    return map[codeOrKey] || DCFG[codeOrKey]?.color || "#3B6CB7";
  }
  return DOMAIN_LETTER_COLOR[codeOrKey] || "#3B6CB7";
}

// ════════════════════════════════════════════════════════════════════════════════
//  sortCodesByOrder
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
    <div className="chart-diamond-wrap" onClick={onClick} title="Clic para ver detalle por indicador">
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
                fill={color} fontFamily="'Outfit',sans-serif">{d}</text>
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
              <rect x={bx + 2} y={by + 3} width={boxW} height={boxH} rx={7} fill="rgba(0,0,0,0.22)" />
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
              <rect x={bx} y={by} width={boxW} height={boxH} rx={7}
                fill="none" stroke={color} strokeWidth="1.3" opacity=".6" />
              <rect x={bx + 1} y={by} width={boxW - 2} height={4} rx={3} fill={color} opacity=".85" />
              <text x={bx + 10} y={by + 18} fontSize="9" fontWeight="800"
                fill={color} fontFamily="'Outfit',sans-serif" letterSpacing=".4">{hd}</text>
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
//  RadarChartSVG
// ════════════════════════════════════════════════════════════════════════════════
function RadarChartSVG({ indicatorData, totalCount, size = 300, dark, hoveredCode, setHoveredCode }) {
  const PAD = 80, svgW = size + PAD * 2, svgH = size + PAD * 2;
  const cx = svgW / 2, cy = svgH / 2, maxR = size / 2;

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
          points={angles.map(a => pt(a, maxR * lv)).map(([x, y]) => `${x},${y}`).join(" ")}
          fill={levelFills[li]} stroke={gridStroke} strokeWidth=".7" />
      ))}
      {angles.map((a, i) => {
        const [ex, ey] = pt(a, maxR);
        return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />;
      })}
      <polygon
        points={dpts.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="rgba(59,108,183,0.12)" stroke="#3B6CB7" strokeWidth="1.8"
        strokeLinejoin="round" strokeDasharray="5,3" />

      {codes.map((code, i) => {
        const [px, py] = dpts[i];
        const isH = hoveredCode === code;
        const color = DCFG[{ C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" }[code[0]]]?.color || "#3B6CB7";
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
                  x={anchor === "end" ? lx - 38 : anchor === "start" ? lx - 2 : lx - 20}
                  y={ly - 12} width={40} height={16} rx={4}
                  fill={color} opacity=".18" />
              )}
              <text x={lx} y={ly} textAnchor={anchor}
                fontSize={isH ? "9.5" : "8.5"} fontWeight={isH ? "900" : "700"}
                fill={isH ? color : (dark ? "#8AAAC0" : "#445566")}
                fontFamily="'JetBrains Mono',sans-serif">{code}</text>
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
        const color = DCFG[{ C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" }[hoveredCode[0]]]?.color || "#3B6CB7";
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
            <rect x={bx + 2} y={by + 3} width={TOOLTIP_W} height={actualH} rx={7} fill="rgba(0,0,0,0.28)" />
            <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
              fill={dark ? "rgba(6,14,24,0.97)" : "rgba(10,20,40,0.95)"} />
            <rect x={bx} y={by} width={TOOLTIP_W} height={actualH} rx={7}
              fill="none" stroke={color} strokeWidth="1.3" opacity=".55" />
            <rect x={bx + 1} y={by} width={TOOLTIP_W - 2} height={4} rx={3} fill={color} opacity=".85" />
            <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
              fill={color} opacity=".22" />
            <rect x={bx + 10} y={by + 8} width={hoveredCode.length * 8 + 10} height={15} rx={3}
              fill="none" stroke={color} strokeWidth=".9" opacity=".5" />
            <text x={bx + 15} y={by + 20} fontSize="10" fontWeight="800"
              fill={color} fontFamily="'JetBrains Mono',monospace">{hoveredCode}</text>
            <text x={bx + TOOLTIP_W - 10} y={by + 20} textAnchor="end" fontSize="11" fontWeight="900"
              fill={color} fontFamily="'JetBrains Mono',monospace">
              {pct != null ? `${pct.toFixed(1)}%` : "—"}
            </text>
            <line x1={bx + 10} y1={by + headerH} x2={bx + TOOLTIP_W - 10} y2={by + headerH}
              stroke={color} strokeWidth=".6" opacity=".28" />
            {lines.map((l, li) => (
              <text key={li} x={bx + 10} y={by + headerH + 11 + li * lineH}
                fontSize="9" fill="rgba(220,238,255,0.92)" fontFamily="'Outfit',sans-serif">{l}</text>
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
//  RadarLegend
// ════════════════════════════════════════════════════════════════════════════════
function RadarLegend({ indicatorData, dark, hoveredCode, setHoveredCode, horizontal = false }) {
  const domainOrder = ["C", "D", "I", "U"];
  const domainFullName = { C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" };
  const codes = Object.keys(indicatorData || {});

  const legendGroups = domainOrder.map(key => {
    const fullName = domainFullName[key];
    const color = DCFG[fullName]?.color || "#3B6CB7";
    const sorted = sortCodesByOrder(codes.filter(c => c[0] === key));
    return { key, color, sorted };
  }).filter(g => g.sorted.length > 0);

  return (
    <div className={horizontal ? "radar-legend radar-legend--horizontal" : "radar-legend"}>
      {legendGroups.map(group => (
        <div key={group.key}>
          <div
            className="radar-legend__domain-label"
            style={{ color: group.color, background: group.color + "18" }}
          >
            {domainFullName[group.key]}
          </div>
          {group.sorted.map(code => {
            const pct = indicatorData[code];
            const isHov = hoveredCode === code;
            const shortLabel = CODE_SHORT[code] || code;
            const maxLen = horizontal ? 22 : 18;
            const label = shortLabel.length > maxLen ? shortLabel.slice(0, maxLen) + "…" : shortLabel;
            return (
              <div
                key={code}
                className={`radar-legend__item${isHov ? " hovered" : ""}`}
                style={{
                  "--item-color": group.color,
                  background: isHov ? group.color + "18" : "transparent",
                }}
                onMouseEnter={() => setHoveredCode(code)}
                onMouseLeave={() => setHoveredCode(null)}
                onTouchStart={() => setHoveredCode(code)}
                onTouchEnd={() => setTimeout(() => setHoveredCode(null), 1200)}
              >
                <div className="radar-legend__dot" style={isHov ? { background: group.color } : {}} />
                <span className="radar-legend__code">{code}</span>
                <span className="radar-legend__name">{label}</span>
                <span className="radar-legend__pct">{pct != null ? `${pct.toFixed(1)}%` : "—"}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarChart
// ════════════════════════════════════════════════════════════════════════════════
export function RadarChart({ indicatorData, totalCount, size = 300, dark }) {
  const [hoveredCode, setHoveredCode] = useState(null);
  return (
    <>
      <div className="radar-desktop" style={{ display: "flex", alignItems: "flex-start", gap: 120, width: "100%" }}>
        <RadarLegend indicatorData={indicatorData} dark={dark} hoveredCode={hoveredCode} setHoveredCode={setHoveredCode} horizontal={false} />
        <RadarChartSVG indicatorData={indicatorData} totalCount={totalCount} size={size} dark={dark} hoveredCode={hoveredCode} setHoveredCode={setHoveredCode} />
      </div>
      <div className="radar-mobile" style={{ display: "none", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <RadarChartSVG indicatorData={indicatorData} totalCount={totalCount} size={Math.min(size, 280)} dark={dark} hoveredCode={hoveredCode} setHoveredCode={setHoveredCode} />
        <RadarLegend indicatorData={indicatorData} dark={dark} hoveredCode={hoveredCode} setHoveredCode={setHoveredCode} horizontal={true} />
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  RadarModal
// ════════════════════════════════════════════════════════════════════════════════
export function RadarModal({ indicatorData, totalCount, dark, onClose }) {
  return (
    <div className="chart-radar-modal-backdrop" onClick={onClose}>
      <div className="chart-radar-modal" onClick={e => e.stopPropagation()}>
        <div className="chart-radar-modal__header">
          <div className="chart-radar-modal__title">Detalle por Indicador</div>
          <button className="chart-radar-modal__close" onClick={onClose}>×</button>
        </div>
        <div className="chart-radar-modal__body">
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

function MiniBarChart({ code, domain, entities, indicators, dark, colorBar, portafolioEntities = null }) {
  const [page, setPage] = useState(0);
  const ind = indicators.find(i => i.code === code);
  if (!ind) return <div className="mini-bar__empty">Sin datos</div>;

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

  return (
    <div className="mini-bar">
      <div className="mini-bar__rows">
        {pageRows.map((row, i) => (
          <div key={row.name} className="mini-bar__row">
            <div className="mini-bar__rank">{page * PAGE_SIZE + i + 1}</div>
            <div className="mini-bar__name" title={row.name}>
              {row.name.length > 15 ? row.name.slice(0, 15) + "…" : row.name}
            </div>
            <div className="mini-bar__track">
              <div className="mini-bar__fill" style={{ width: `${(row.val / maxVal) * 100}%`, background: colorBar }} />
            </div>
            <div className="mini-bar__val">{row.val}</div>
          </div>
        ))}
        {!rows.length && <div className="mini-bar__empty">Sin datos numéricos</div>}
      </div>
      {totalPages > 1 && (
        <div className="chart-pagination">
          <button className="chart-pagination__btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>‹</button>
          <span className="chart-pagination__info">{page + 1}/{totalPages}</span>
          <button className="chart-pagination__btn" disabled={page === totalPages - 1} onClick={() => setPage(p => p + 1)}>›</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  MiniListChart
// ════════════════════════════════════════════════════════════════════════════════
function MiniListChart({ withPub, colorBar }) {
  const [page, setPage] = useState(0);
  const rows = withPub;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="mini-list">
      <div className="mini-list__rows">
        {pageRows.map((name, i) => (
          <div key={name} className="mini-list__row">
            <div className="mini-list__rank">{page * PAGE_SIZE + i + 1}</div>
            <div className="mini-list__dot" style={{ background: colorBar }} />
            <div className="mini-list__name" title={name}>
              {name.length > 22 ? name.slice(0, 22) + "…" : name}
            </div>
          </div>
        ))}
        {!rows.length && <div className="mini-list__empty">Sin datos</div>}
      </div>
      {totalPages > 1 && (
        <div className="chart-pagination">
          <button className="chart-pagination__btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>‹</button>
          <span className="chart-pagination__info">{page + 1}/{totalPages}</span>
          <button className="chart-pagination__btn" disabled={page === totalPages - 1} onClick={() => setPage(p => p + 1)}>›</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  SemiGaugeChart
// ════════════════════════════════════════════════════════════════════════════════
export function SemiGaugeChart({ title, total, valueSi, labelSi, labelNo, c1 = "#3B6CB7", c2 = "#F78614", siNames = null, dark, hidePopupList = false, inlineContent = null, pctOverride = null, extraStyle = {} }) {
  const [hovered, setHovered] = useState(null);
  const [popup, setPopup] = useState(false);
  const [showInline, setShowInline] = useState(false);

  const R = 62, sw = 16, cx = 110, cy = 84;
  const toRad = deg => (deg - 180) * Math.PI / 180;
  const arc = (s, e, r) => {
    if (Math.abs(e - s) < 0.01) return "";
    const ce = Math.min(e, 179.99);
    const sa = toRad(s), ea = toRad(ce);
    const x1 = cx + r * Math.cos(sa), y1 = cy + r * Math.sin(sa);
    const x2 = cx + r * Math.cos(ea), y2 = cy + r * Math.sin(ea);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${ce - s >= 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };

  const tot = total > 0 ? total : 1;
  const siPct = Math.round((valueSi / tot) * 100);
  const valueNo = total - valueSi;
  const dSi = (valueSi / tot) * 180;
  const dNo = (valueNo / tot) * 180;
  const OR = R + sw / 2 + 2;

  const yesNames = siNames?.siList || null;
  const canPopup = !inlineContent && !hidePopupList && siNames !== null && yesNames?.length > 0;

  const trackColor = dark ? "#1E3048" : "#C8DCF0";

  const isHovSi = hovered === "si", isHovNo = hovered === "no";
  const centerLabel = isHovSi ? labelSi : isHovNo ? labelNo : "Cumplido";
  const displayPct = pctOverride != null ? pctOverride : siPct;
  const displayNoPct = pctOverride != null ? (100 - pctOverride) : (100 - siPct);
  const centerValue = isHovSi
    ? `${pctOverride != null ? pctOverride.toFixed(1) : siPct}%`
    : isHovNo
      ? `${displayNoPct.toFixed ? displayNoPct.toFixed(1) : displayNoPct}%`
      : `${pctOverride != null ? pctOverride.toFixed(1) : siPct}%`;
  const centerColor = isHovNo ? c2 : c1;

  return (
    <div
      className="chart-card semi-gauge"
      style={{ cursor: (inlineContent || canPopup) ? "pointer" : "default", ...extraStyle }}
      onClick={() => { if (inlineContent) setShowInline(v => !v); else if (canPopup) setPopup(true); }}
    >
      <div className="chart-card-title semi-gauge__header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>{title}</span>
        {(inlineContent || canPopup) && (
          <span className="semi-gauge__detail-link">
            {inlineContent ? (showInline ? "← Volver" : "Ver detalle →") : "Ver lista →"}
          </span>
        )}
      </div>

      {!showInline && (
        <div className="semi-gauge__body">
          <svg width={220} height={100} viewBox="0 0 220 100" style={{ overflow: "visible" }}>
            <path d={arc(0, 180, OR)} fill="none" stroke={trackColor} strokeWidth={sw + 3} strokeLinecap="round" />
            <path d={arc(0, 180, OR)} fill="none" stroke={dark ? "#253A50" : "#D8E8F4"} strokeWidth={sw} strokeLinecap="round" />
            {dSi > 0 && <path d={arc(0, dSi, OR)} fill="none" stroke={c1} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e => { e.stopPropagation(); setHovered("si"); }} onMouseLeave={() => setHovered(null)} />}
            {dNo > 0 && <path d={arc(dSi, dSi + dNo, OR)} fill="none" stroke={c2} strokeWidth={sw} strokeLinecap="round"
              onMouseEnter={e => { e.stopPropagation(); setHovered("no"); }} onMouseLeave={() => setHovered(null)} />}
            <text x={cx} y={cy - 18} textAnchor="middle" fontSize="10.5"
              fill={dark ? "#8AAAC0" : "#5A6A7A"} fontFamily="'Outfit',sans-serif">{centerLabel}</text>
            <text x={cx} y={cy + 8} textAnchor="middle" fontSize="27" fontWeight="800"
              fill={centerColor} fontFamily="'JetBrains Mono',monospace">{centerValue}</text>
          </svg>
        </div>
      )}

      {showInline && inlineContent && (
        <div className="semi-gauge__inline-body" onClick={e => e.stopPropagation()}>
          {inlineContent}
        </div>
      )}

      {popup && canPopup && (
        <div className="semi-gauge__popup-backdrop" onClick={e => { e.stopPropagation(); setPopup(false); }}>
          <div className="semi-gauge__popup" style={{ border: `2px solid ${c1}` }} onClick={e => e.stopPropagation()}>
            <div className="semi-gauge__popup-header" style={{ background: c1 }}>
              <div>
                <div className="semi-gauge__popup-title">{title}</div>
                <div className="semi-gauge__popup-sub">{valueSi} de {total} · {siPct}%</div>
              </div>
              <button className="semi-gauge__popup-close" onClick={() => setPopup(false)}>×</button>
            </div>
            <div className="semi-gauge__popup-list">
              {yesNames?.map((name, i) => (
                <div key={i} className="semi-gauge__popup-item">
                  <div className="semi-gauge__popup-item-dot" style={{ background: c1 }} />
                  <a href={getInstLink(name)} target="_blank" rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}>{name}</a>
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
//  DomainGaugeChart
// ════════════════════════════════════════════════════════════════════════════════
const GAUGE_EXTRA = { minHeight: 250 };

export function DomainGaugeChart({ domain, dash, dark }) {
  const cfg = DCFG[domain];
  const { entities, indicators, radarIndicatorGlobal, indicatorGlobal } = dash;
  const domInds = indicators.filter(i => i.domain === domain);
  if (!domInds.length) return null;

  const bestInd = domInds.reduce((best, ind) =>
    (radarIndicatorGlobal[ind.code] ?? 0) > (radarIndicatorGlobal[best.code] ?? 0) ? ind : best, domInds[0]);

  let portafolioEntities;
  if (dash.rawData) {
    const rawData = dash.rawData;
    const header = rawData[0] || [];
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
    portafolioEntities = portRow !== -1
      ? entities.filter(e => {
          const raw = rawData[portRow]?.[e.col] ?? null;
          if (!raw) return false;
          const s = String(raw).trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return s === "SI";
        })
      : entities;
  } else {
    portafolioEntities = entities;
  }

  if (bestInd.code === "C-001") {
    let valueSi = 0;
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal === "SI") valueSi++;
    });
    return (
      <SemiGaugeChart
        title={DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short}
        total={entities.length} valueSi={valueSi}
        labelSi="Con responsable" labelNo="Sin responsable"
        c1="#3B6CB7" c2="#F78614"
        siNames={null} hidePopupList={true}
        dark={dark} extraStyle={GAUGE_EXTRA}
      />
    );
  }

  if (bestInd.code === "D-001") {
    const ind001 = indicators.find(i => i.code === "D-001");
    let sumReal001 = 0;
    if (ind001) {
      entities.forEach(e => {
        const c = e.cells[`DATOS_${ind001.row}`];
        if (c && !c.na && !c.isBool) sumReal001 += (c.real ?? 0);
      });
    }
    const portafolios001 = dash.portafoliosPlanificados || 1;
    const denom001 = portafolios001 * 100;
    const pctD001 = indicatorGlobal?.["D-001"] ?? (denom001 > 0 ? (sumReal001 / denom001) * 100 : 0);
    const withPub = portafolioEntities.filter(e => {
      const c = e.cells[`DATOS_${ind001?.row}`];
      return c && !c.na && !c.isBool && (c.pct ?? 0) > 0;
    });
    return (
      <SemiGaugeChart
        title={DOMAIN_CHART_LABELS[bestInd.code] || bestInd.short}
        total={denom001} valueSi={Math.round(sumReal001)}
        labelSi="Cumplimiento" labelNo="Sin cumplir"
        c1="#3B6CB7" c2="#F78614" siNames={null} hidePopupList={true}
        pctOverride={parseFloat(pctD001.toFixed(4))}
        inlineContent={<MiniListChart withPub={withPub.map(e => e.name)} colorBar="#3B6CB7" />}
        dark={dark} extraStyle={GAUGE_EXTRA}
      />
    );
  }

  if (bestInd.code === "I-002") {
    const ind002 = indicators.find(i => i.code === "I-002");
    let sumReal002 = 0;
    if (ind002) {
      entities.forEach(e => {
        const c = e.cells[`IMPACTO_${ind002.row}`];
        if (c && !c.na && !c.isBool) sumReal002 += (c.real ?? 0);
      });
    }
    const meta002 = ind002?.meta ?? 2;
    const portafolios002 = dash.portafoliosPlanificados || portafolioEntities.length || 1;
    const denom002 = portafolios002 * meta002;
    const pct002 = indicatorGlobal?.["I-002"] ?? (denom002 > 0 ? (sumReal002 / denom002) * 100 : 0);
    return (
      <SemiGaugeChart
        title="Publicaciones Divulgativas"
        total={denom002} valueSi={Math.round(sumReal002)}
        labelSi="Cumplimiento" labelNo="Sin cumplir"
        c1="#3B6CB7" c2="#F78614" siNames={null} hidePopupList={true}
        pctOverride={parseFloat(pct002.toFixed(4))}
        inlineContent={<MiniBarChart code="I-002" domain="IMPACTO" entities={entities} indicators={indicators} portafolioEntities={portafolioEntities} dark={dark} colorBar="#3B6CB7" unit="Publicaciones divulgativas" />}
        dark={dark} extraStyle={GAUGE_EXTRA}
      />
    );
  }

  if (bestInd.code === "U-003") {
    const c002 = indicators.find(i => i.code === "C-002");
    let valueSi = 0;
    if (c002) {
      portafolioEntities.forEach(e => {
        const c = e.cells[`CONTEXTO_${c002.row}`];
        if (!c || c.na) return;
        if (c.isBool && c.boolVal === "SI") valueSi++;
        else if (!c.isBool && (c.real ?? 0) > 0) valueSi++;
      });
    }
    return (
      <SemiGaugeChart
        title="Capacitaciones realizadas"
        total={portafolioEntities.length} valueSi={valueSi}
        labelSi="Con capacitaciones" labelNo="Sin capacitaciones"
        c1="#3B6CB7" c2="#F78614" siNames={null} hidePopupList={true}
        inlineContent={<MiniBarChart code="C-002" domain="CONTEXTO" entities={entities} indicators={indicators} portafolioEntities={portafolioEntities} dark={dark} colorBar="#3B6CB7" unit="Capacitaciones realizadas" />}
        dark={dark} extraStyle={GAUGE_EXTRA}
      />
    );
  }

  // ── Caso genérico ──
  let valueSi = 0;
  const siList = [], noList = [];
  if (bestInd.type === "bool") {
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal === "SI") { valueSi++; siList.push(e.name); }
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
    <SemiGaugeChart
      title={chartTitle} total={totalBase} valueSi={valueSi}
      labelSi={`Con ${chartTitle}`} labelNo={`Sin ${chartTitle}`}
      c1="#3B6CB7" c2="#F78614" siNames={{ siList, noList }}
      dark={dark} extraStyle={GAUGE_EXTRA}
    />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  NumericTotalCard
// ════════════════════════════════════════════════════════════════════════════════
export function NumericTotalCard({ title, code, domain, entities, indicators, dark, colorBar = "#3B6CB7", unit = "" }) {
  const ind = indicators.find(i => i.code === code);
  if (!ind) return null;

  let totalVal = 0, entitiesWithValue = 0;
  const rows = [];
  entities.forEach(e => {
    const c = e.cells[`${domain}_${ind.row}`];
    const val = (c && !c.na && !c.isBool) ? (c.real ?? 0) : 0;
    if (val > 0) { entitiesWithValue++; rows.push({ name: e.name, val }); }
    totalVal += val;
  });
  rows.sort((a, b) => b.val - a.val);
  const top5 = rows.slice(0, 5);
  const maxVal = top5[0]?.val || 1;

  return (
    <div className="numeric-card">
      <div className="numeric-card__dots" />
      <div className="numeric-card__title">{title}</div>
      <div className="numeric-card__total-row">
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 24, fontWeight: 800, color: colorBar, lineHeight: 1 }}>
          {totalVal.toLocaleString("es-EC")}
        </div>
        <div className="numeric-card__total-label">
          {unit}<br />
          <span className="numeric-card__total-sub">De {entitiesWithValue} Institutos.</span>
        </div>
      </div>
      <div className="numeric-card__bars">
        {!top5.length && <div className="numeric-card__empty">Sin datos numéricos</div>}
        {top5.map((row, i) => (
          <div key={row.name} className="numeric-card__bar-row">
            <div className="numeric-card__bar-name" title={row.name}>
              {row.name.length > 10 ? row.name.slice(0, 10) + "…" : row.name}
            </div>
            <div className="numeric-card__bar-track">
              <div className="numeric-card__bar-fill"
                style={{ width: `${(row.val / maxVal) * 100}%`, background: colorBar, opacity: 1 - i * 0.12 }} />
            </div>
            <div className="numeric-card__bar-val">{row.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BottomChartsSection() { return null; }