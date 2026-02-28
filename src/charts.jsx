import { useState } from "react";
import { DCFG, DOMAINS, CODE_DESC, DOMAIN_CHART_LABELS, CODE_SHORT } from "./constants";
import { pctColor, getInstLink } from "./utils";

// ─── InfoTooltip ──────────────────────────────────────────────────────────────
export function InfoTooltip({ code }) {
  const desc = CODE_DESC[code];
  if (!desc) return null;
  return (
    <span className="tooltip-wrap" style={{ marginLeft: 3 }}>
      <span style={{ width: 14, height: 14, borderRadius: "50%", background: "#3B6CB7", color: "white", fontSize: 9, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "help", flexShrink: 0, lineHeight: 1 }}>i</span>
      <span className="tooltip-box">{desc}</span>
    </span>
  );
}

// ─── RadarChart ───────────────────────────────────────────────────────────────
export function RadarChart({ indicatorData, totalCount, size = 200, dark }) {
  const [hoveredCode, setHoveredCode] = useState(null);
  const PAD = 70, svgW = size + PAD * 2, svgH = size + PAD * 2, cx = svgW / 2, cy = svgH / 2, maxR = size / 2;
  const codes = Object.keys(indicatorData || []);
  const n = codes.length;
  if (!n) return null;
  const angles = codes.map((_, i) => (i / n) * 2 * Math.PI - Math.PI / 2);
  const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const levels = [1, .75, .5, .25];
  const fills = dark ? ["#1A2A3C","#162030","#121A28","#0E1520"] : ["#E0E8F2","#E8EEF8","#EFF4FA","#F5F8FC"];
  const gridStroke = dark ? "#253545" : "#C8D4E0";
  const dc = { C: DCFG.CONTEXTO.color, D: DCFG.DATOS.color, I: DCFG.IMPACTO.color, U: DCFG.USO.color };
  const dpts = codes.map((code, i) => { const v = Math.min(Math.max((indicatorData[code] ?? 0) / 100, 0), 1); return pt(angles[i], maxR * v); });

  const domainGroups = {};
  codes.forEach((code, i) => { const dom = code[0]; if (!domainGroups[dom]) domainGroups[dom] = []; domainGroups[dom].push(i); });
  const domainLabelR = maxR + 52;
  const domainLabels = Object.entries(domainGroups).map(([key, idxs]) => {
    const midIdx = idxs[Math.floor(idxs.length / 2)];
    const [lx, ly] = pt(angles[midIdx], domainLabelR);
    const fullName = { C: "CONTEXTO", D: "DATOS", I: "IMPACTO", U: "USO" }[key] || key;
    return { key, fullName, lx, ly: key === "I" ? ly - 38 : ly };
  });
  const hoveredDesc = hoveredCode ? CODE_DESC[hoveredCode] : null;

  return (
    <div style={{ position: "relative", display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
      <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} style={{ overflow: "visible", background: dark ? "#131E2C" : "white", borderRadius: 8 }}>
        {levels.map((lv, i) => (
          <polygon key={lv} points={angles.map(a => pt(a, maxR * lv)).map(([x, y]) => `${x},${y}`).join(" ")} fill={fills[i]} stroke={gridStroke} strokeWidth=".7" />
        ))}
        {angles.map((a, i) => { const [ex, ey] = pt(a, maxR); return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7" />; })}
        <polygon points={dpts.map(([x, y]) => `${x},${y}`).join(" ")} fill="rgba(59,108,183,0.07)" stroke="#3B6CB7" strokeWidth="1.6" strokeLinejoin="round" strokeDasharray="4 2" />
        {codes.map((code, i) => {
          const [px, py] = dpts[i];
          return (
            <circle key={code} cx={px} cy={py} r={hoveredCode === code ? 6 : 4} fill={dc[code[0]] || "#3B6CB7"} stroke="white" strokeWidth="1.5"
              style={{ cursor: "pointer", transition: "r .15s" }} onMouseEnter={() => setHoveredCode(code)} onMouseLeave={() => setHoveredCode(null)} />
          );
        })}
        {codes.map((code, i) => {
          const lR = maxR + 26, [lx, ly] = pt(angles[i], lR);
          let anchor = "middle"; if (lx < cx - 8) anchor = "end"; if (lx > cx + 8) anchor = "start";
          const isHov = hoveredCode === code;
          return (
            <g key={code} style={{ cursor: "pointer" }} onMouseEnter={() => setHoveredCode(code)} onMouseLeave={() => setHoveredCode(null)}>
              {isHov && <rect x={anchor==="end"?lx-62:anchor==="start"?lx-2:lx-32} y={ly-14} width={64} height={28} rx={4} fill={dc[code[0]]||"#3B6CB7"} opacity=".15"/>}
              <text x={lx} y={ly-3} textAnchor={anchor} fontSize={isHov?"9":"8"} fontWeight="700" fill={dc[code[0]]||"#3B6CB7"} fontFamily="'Outfit',sans-serif">{code}</text>
              <text x={lx} y={ly+9} textAnchor={anchor} fontSize="9" fontWeight="600" fill={dark?"#8AAAC0":"#445566"} fontFamily="'JetBrains Mono',monospace">
                {indicatorData[code] != null ? `${indicatorData[code].toFixed(1)}%` : "—"}
              </text>
              {CODE_DESC[code] && (
                <g transform={`translate(${anchor==="end"?lx-54:anchor==="start"?lx+38:lx+22},${ly-8})`}>
                  <circle r="5" fill="#3B6CB7" opacity=".9"/><text textAnchor="middle" dominantBaseline="central" fontSize="7" fontWeight="800" fill="white" fontFamily="'Outfit',sans-serif">i</text>
                </g>
              )}
            </g>
          );
        })}
        {domainLabels.map(({ key, fullName, lx, ly }) => {
          const color = dc[key] || "#3B6CB7";
          let anchor = "middle"; if (lx < cx - 10) anchor = "end"; if (lx > cx + 10) anchor = "start";
          return (
            <g key={key}>
              <rect x={anchor==="end"?lx-50:anchor==="start"?lx:lx-25} y={ly-11} width={50} height={14} rx={3} fill={color} opacity=".15"/>
              <text x={lx} y={ly} textAnchor={anchor} fontSize="8.5" fontWeight="800" fill={color} fontFamily="'Outfit',sans-serif" letterSpacing=".4">{fullName}</text>
            </g>
          );
        })}
        <text x={svgW / 2} y={14} textAnchor="middle" fontSize="11" fontWeight="600" fill={dark?"#6A8AA0":"#5A6A7A"} fontFamily="'Outfit',sans-serif">Indicadores ({totalCount} inst.)</text>
      </svg>
      {hoveredCode && hoveredDesc && (
        <div style={{ position: "absolute", bottom: -6, left: "50%", transform: "translateX(-50%) translateY(100%)", background: dark?"#0A1420":"#1E2B3A", color: dark?"#C8DCF0":"white", fontSize: 10, fontFamily: "'Outfit',sans-serif", padding: "8px 12px", borderRadius: 8, width: 240, lineHeight: 1.55, zIndex: 9999, pointerEvents: "none", boxShadow: "0 4px 20px rgba(0,0,0,.35)", border: `1px solid ${dark?"#2A4060":"rgba(255,255,255,.1)"}`, whiteSpace: "normal" }}>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, fontSize: 11, color: { C:DCFG.CONTEXTO.color,D:DCFG.DATOS.color,I:DCFG.IMPACTO.color,U:DCFG.USO.color }[hoveredCode[0]] || "#3B6CB7", marginBottom: 4 }}>{hoveredCode}</div>
          {hoveredDesc}
        </div>
      )}
    </div>
  );
}

// ─── SemiGaugeChart ───────────────────────────────────────────────────────────
export function SemiGaugeChart({ title, total, valueSi, labelSi, labelNo, c1 = "#3B6CB7", c2 = "#F78614", siNames = null, dark }) {
  const [hovered, setHovered] = useState(null);
  const [popup,   setPopup]   = useState(false);
  const R = 54, sw = 14, cx = 90, cy = 78;
  const toRad = deg => (deg - 180) * Math.PI / 180;
  const arc = (s, e, r) => {
    if (Math.abs(e - s) < 0.01) return "";
    const ce = Math.min(e, 179.99);
    const sa = toRad(s), ea = toRad(ce), x1 = cx + r * Math.cos(sa), y1 = cy + r * Math.sin(sa), x2 = cx + r * Math.cos(ea), y2 = cy + r * Math.sin(ea);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${ce - s >= 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  const tot = total > 0 ? total : 1;
  const siPct = Math.round((valueSi / tot) * 100), noPct = 100 - siPct;
  const valueNo = total - valueSi;
  const dSi = (valueSi / tot) * 180, dNo = (valueNo / tot) * 180;
  const OR = R + sw / 2 + 2;
  const yesNames = siNames?.siList || null;
  const canClick = siNames !== null && yesNames?.length > 0;
  const trackColor = dark ? "#1E3048" : "#C8DCF0";
  const textColor  = dark ? "#8AAAC0" : "#353535";

  return (
    <div className="chart-card" style={{ cursor: canClick ? "pointer" : "default", position: "relative" }} onClick={() => canClick && setPopup(true)}>
      <div className="chart-card-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>{title}</span>
        {canClick && <span style={{ fontSize: 8.5, color: dark?"#5A7A9A":"#363636", fontWeight: 400 }}>Ver lista →</span>}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative", zIndex: 1 }}>
        <svg width={180} height={90} viewBox="0 0 180 90" style={{ overflow: "visible" }}>
          <path d={arc(0, 180, OR)} fill="none" stroke={trackColor} strokeWidth={sw + 3} strokeLinecap="round" />
          <path d={arc(0, 180, OR)} fill="none" stroke={dark?"#253A50":"#D8E8F4"} strokeWidth={sw} strokeLinecap="round" />
          {dSi > 0 && <path d={arc(0, dSi, OR)} fill="none" stroke={c1} strokeWidth={sw} strokeLinecap="round" onMouseEnter={e => { e.stopPropagation(); setHovered("si"); }} onMouseLeave={() => setHovered(null)} />}
          {dNo > 0 && <path d={arc(dSi, dSi + dNo, OR)} fill="none" stroke={c2} strokeWidth={sw} strokeLinecap="round" onMouseEnter={e => { e.stopPropagation(); setHovered("no"); }} onMouseLeave={() => setHovered(null)} />}
          <text x={cx} y={cy - 14} textAnchor="middle" fontSize="9" fill={textColor} fontFamily="'Outfit',sans-serif">{hovered==="si"?labelSi:hovered==="no"?labelNo:"Cumplen"}</text>
          <text x={cx} y={cy + 10} textAnchor="middle" fontSize="24" fontWeight="800" fill={hovered==="no"?c2:c1} fontFamily="'JetBrains Mono',monospace">
            {hovered==="si"?`${siPct}%`:hovered==="no"?`${noPct}%`:valueSi}
          </text>
        </svg>
        <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap", justifyContent: "center" }}>
          {[{seg:"si",c:c1,l:labelSi,p:siPct},{seg:"no",c:c2,l:labelNo,p:noPct}].map(({seg,c,l,p}) => (
            <div key={seg} onMouseEnter={e=>{e.stopPropagation();setHovered(seg);}} onMouseLeave={()=>setHovered(null)} style={{display:"flex",alignItems:"center",gap:5}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:c,flexShrink:0}}/>
              <span style={{fontSize:9.5,color:dark?"#7A9AB8":"#5A6A7A",lineHeight:1.3}}>{l} <strong style={{color:c}}>{p}%</strong></span>
            </div>
          ))}
        </div>
      </div>
      {popup && canClick && (
        <div style={{ position: "absolute", inset: 0, background: dark?"#131E2C":"white", borderRadius: 14, zIndex: 30, display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 8px 32px rgba(20,30,60,.18)", border: `2px solid ${c1}` }} onClick={e => e.stopPropagation()}>
          <div style={{ padding: "10px 14px", background: c1, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
            <div>
              <div style={{ color: "white", fontWeight: 700, fontSize: 11 }}>✓ {labelSi}</div>
              <div style={{ color: "rgba(255,255,255,.8)", fontSize: 9.5 }}>{valueSi} de {total} instituciones · {siPct}%</div>
            </div>
            <button onClick={() => setPopup(false)} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "50%", width: 22, height: 22, color: "white", fontWeight: 800, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
          </div>
          <div style={{ overflowY: "auto", flex: 1, padding: "6px 0" }}>
            {yesNames.map((name, i) => (
              <div key={i} style={{ padding: "5px 14px", fontSize: 10, color: dark?"#A0C0D8":"#2A3A4E", borderBottom: `1px solid ${dark?"#1A2C40":"#F0F4FA"}`, display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: c1, flexShrink: 0 }} />
                <a href={getInstLink(name)} target="_blank" rel="noopener noreferrer" style={{ color: "#3B6CB7", textDecoration: "none" }} onClick={e => e.stopPropagation()}>{name}</a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DomainGaugeChart ─────────────────────────────────────────────────────────
export function DomainGaugeChart({ domain, dash, dark }) {
  const cfg = DCFG[domain];
  const { entities, indicators, radarIndicatorGlobal } = dash;
  const domInds = indicators.filter(i => i.domain === domain);
  if (!domInds.length) return null;

  const bestInd = domInds.reduce((best, ind) =>
    (radarIndicatorGlobal[ind.code] ?? 0) > (radarIndicatorGlobal[best.code] ?? 0) ? ind : best, domInds[0]);

  let valueSi = 0;
  const siList = [], noList = [];
  if (bestInd.type === "bool") {
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool && c.boolVal === "SI") { valueSi++; siList.push(e.name); }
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
  return <SemiGaugeChart title={chartTitle} total={entities.length} valueSi={valueSi} labelSi={`Con ${chartTitle}`} labelNo={`Sin ${chartTitle}`} c1={cfg.color} c2="#F78614" siNames={{ siList, noList }} dark={dark} />;
}

// ─── NumericTotalCard ─────────────────────────────────────────────────────────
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

  const bg     = dark ? "linear-gradient(145deg,#162030,#1A2A3C)" : "linear-gradient(145deg,#E8F1FB,#D4E6F4)";
  const bdr    = dark ? "#253545" : "#BDD0E8";
  const dot    = dark ? "#253545" : "#A8C4E0";
  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const ttlClr = dark ? "#B0C8E0" : "#2A3A4E";

  // Darker tone for the activity section
  const darkerBar = colorBar.replace("#", "").length === 6
    ? "#" + colorBar.slice(1).match(/../g).map(c => Math.max(0, parseInt(c, 16) - 32).toString(16).padStart(2,"0")).join("")
    : colorBar;

  return (
    <div style={{ background: bg, border: `1.5px solid ${bdr}`, borderRadius: 14, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 5, position: "relative", overflow: "hidden", minHeight: 190 }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle,${dot}44 1.2px,transparent 1.2px)`, backgroundSize: "16px 16px", pointerEvents: "none", opacity: .6 }} />
      <div style={{ position: "relative", zIndex: 1, fontSize: 11, fontWeight: 700, color: ttlClr }}>{title}</div>
      <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "baseline", gap: 7 }}>
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 24, fontWeight: 800, color: darkerBar, lineHeight: 1 }}>{totalVal.toLocaleString("es-EC")}</div>
        <div style={{ fontSize: 9, color: lblClr, lineHeight: 1.5 }}>
          {unit}<br /><span style={{ fontSize: 8, color: dark?"#5A7A9A":"#90A4AE" }}>De {entitiesWithValue} Institutos.</span>
        </div>
      </div>
      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 4, flex: 1, justifyContent: "center" }}>
        {!top5.length && <div style={{ fontSize: 9, color: lblClr, textAlign: "center" }}>Sin datos numéricos</div>}
        {top5.map((row, i) => (
          <div key={row.name} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <div style={{ width: 68, fontSize: 8, color: lblClr, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0 }} title={row.name}>
              {row.name.length > 10 ? row.name.slice(0, 10) + "…" : row.name}
            </div>
            <div style={{ flex: 1, height: 9, background: barBg, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(row.val / maxVal) * 100}%`, background: darkerBar, borderRadius: 3, opacity: 1 - i * 0.12 }} />
            </div>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, fontWeight: 700, color: numClr, width: 22, textAlign: "right", flexShrink: 0 }}>{row.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── BottomChartsSection ──────────────────────────────────────────────────────
export function BottomChartsSection({ dash, dark }) {
  const { entities, indicators } = dash;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
      <NumericTotalCard title="Capacitaciones realizadas" code="C-002" domain="CONTEXTO" entities={entities} indicators={indicators} dark={dark} colorBar="#3b75cc" unit="Capacitaciones"/>
      <NumericTotalCard title="Publicaciones científicas"  code="I-002" domain="IMPACTO"  entities={entities} indicators={indicators} dark={dark} colorBar="#da7517" unit="Publicaciones"/>
      <NumericTotalCard title="Iniciativas colaborativas"  code="I-001" domain="IMPACTO"  entities={entities} indicators={indicators} dark={dark} colorBar="#3b75cc" unit="Iniciativas"/>
    </div>
  );
}