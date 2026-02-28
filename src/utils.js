import { CODE_PATTERNS, CODE_SHORT, INST_LINKS, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";

// ─── Indicator matching ───────────────────────────────────────────────────────
export function matchCode(t) {
  const l = (t || "").toLowerCase();
  for (const p of CODE_PATTERNS) if (p.keywords.some(k => l.includes(k.toLowerCase()))) return p.code;
  return null;
}

export function detectIndicatorType(t) {
  const l = (t || "").toLowerCase();
  if (l.includes("responsable") || l.includes("gestor de datos") || l.includes("evaluación de la usabilidad") || l.includes("usabilidad en las plataformas")) return "bool";
  if (l.includes("porcentaje")) return "pct100";
  return "ratio";
}

export function getSystemDenom(type, meta, n) {
  if (type === "bool") return n;
  if (type === "pct100") return 3800;
  return n * (meta || 1);
}

// ─── Cell parsing ─────────────────────────────────────────────────────────────
export function parseCell(raw, type) {
  if (raw === null || raw === undefined || raw === "") return { na: true };
  const s = String(raw).replace(/,/g, ".").trim();
  if (["-", "NAH", "N/A", "nan", "N.A.", ""].includes(s)) return { na: true };
  if (type === "bool") {
    const u = s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (u === "SI") return { na: false, isBool: true, boolVal: "SI", real: 1, meta: 1, cappedReal: 1, pct: 100 };
    if (u === "NO") return { na: false, isBool: true, boolVal: "NO", real: 0, meta: 1, cappedReal: 0, pct: 0 };
    return { na: true };
  }
  if (s.includes("/")) {
    const [rs, ms] = s.split("/"); const real = parseFloat(rs), meta = parseFloat(ms);
    if (isNaN(meta) || meta === 0) return { na: true };
    const cr = Math.min(isNaN(real) ? 0 : real, meta);
    return { na: false, isBool: false, real: isNaN(real) ? 0 : real, meta, cappedReal: cr, pct: (cr / meta) * 100 };
  }
  const n = parseFloat(s);
  if (isNaN(n)) return { na: true };
  return { na: false, isBool: false, real: n, meta: n, cappedReal: n, pct: 100 };
}

// ─── Color helpers ────────────────────────────────────────────────────────────
export function pctColor(v) {
  if (v === null || v === undefined || isNaN(v)) return CLR_NA;
  if (v >= 80) return CLR_OK;
  if (v >= 50) return CLR_MID;
  return CLR_WARN;
}

// ─── Institution links ────────────────────────────────────────────────────────
export function getInstLink(name) {
  const u = name.toUpperCase();
  for (const [k, url] of Object.entries(INST_LINKS)) if (u.includes(k)) return url;
  return `https://www.google.com/search?q=${encodeURIComponent(name + " Ecuador institución")}`;
}

// ─── Excel processing ─────────────────────────────────────────────────────────
export function processExcel(rawData) {
  const header = rawData[0] || [];
  let domainCol = -1, indCol = -1;
  for (let c = 0; c < header.length; c++) {
    const v = String(header[c] || "").trim().toUpperCase();
    if (v === "DOMINIO") domainCol = c;
    if (v === "INDICADOR") indCol = c;
  }
  if (domainCol === -1) domainCol = 1;
  if (indCol === -1) indCol = 2;

  const skipCols = new Set([domainCol, indCol]);
  const hkw = new Set(["dominio","indicador","formula de calculo","meta","sumatoria numerador","% cumplimiento meta","codigo","código"]);
  const entityCols = [];
  for (let c = Math.max(domainCol, indCol) + 1; c < header.length; c++) {
    if (skipCols.has(c)) continue;
    const name = String(header[c] || "").trim();
    if (!name || hkw.has(name.toLowerCase())) continue;
    entityCols.push({ name, col: c });
  }
  const totalEntities = entityCols.length;
  const knownDomains = new Set(["CONTEXTO","DATOS","IMPACTO","USO"]);
  const DOMAINS = ["CONTEXTO","DATOS","IMPACTO","USO"];
  const indicators = [];

  for (let r = 1; r < rawData.length; r++) {
    const row = rawData[r] || [];
    const domain = String(row[domainCol] || "").trim().toUpperCase();
    const indText = String(row[indCol] || "").trim();
    if (!knownDomains.has(domain) || !indText || indText.toLowerCase().includes("promedio")) continue;
    const code = matchCode(indText) || `${domain[0]}-${String(indicators.filter(x => x.domain === domain).length + 1).padStart(3, "0")}`;
    const type = detectIndicatorType(indText);
    let meta = 1;
    for (const { col } of entityCols) {
      const rv = row[col];
      if (rv !== null && rv !== undefined && rv !== "") {
        const sv = String(rv).replace(/,/g, ".").trim();
        if (sv.includes("/")) { const m = parseFloat(sv.split("/")[1]); if (!isNaN(m) && m > 0) { meta = m; break; } }
        else break;
      }
    }
    indicators.push({ row: r, domain, code, type, meta, indText, short: CODE_SHORT[code] || indText.substring(0, 55) });
  }

  const indicatorGlobal = {};
  for (const ind of indicators) {
    let sumCapped = 0;
    for (const { col } of entityCols) { const p = parseCell(rawData[ind.row]?.[col] ?? null, ind.type); if (!p.na) sumCapped += p.cappedReal ?? 0; }
    const sd = getSystemDenom(ind.type, ind.meta, totalEntities);
    indicatorGlobal[ind.code] = sd > 0 ? (sumCapped / sd) * 100 : 0;
  }

  const domainGlobal = {}, domainIndGlobal = {};
  for (const domain of DOMAINS) {
    const di = indicators.filter(i => i.domain === domain);
    const pcts = di.map(i => indicatorGlobal[i.code]).filter(v => !isNaN(v));
    domainGlobal[domain] = pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
    domainIndGlobal[domain] = di.map(i => ({ ...i, globalPct: indicatorGlobal[i.code] }));
  }

  const vd = DOMAINS.map(d => domainGlobal[d]).filter(v => v !== null && !isNaN(v));
  const globalPct = vd.length > 0 ? vd.reduce((a, b) => a + b, 0) / vd.length : 0;

  const entities = entityCols.map(({ name, col }) => {
    const cells = {}, domainPcts = {};
    for (const domain of DOMAINS) {
      const di = indicators.filter(i => i.domain === domain);
      const ip = [];
      for (const ind of di) {
        const p = parseCell(rawData[ind.row]?.[col] ?? null, ind.type);
        cells[`${domain}_${ind.row}`] = { ...p, indicator: ind };
        if (!p.na) ip.push(p.pct ?? 0);
      }
      domainPcts[domain] = ip.length > 0 ? ip.reduce((a, b) => a + b, 0) / ip.length : null;
    }
    const vdom = DOMAINS.map(d => domainPcts[d]).filter(v => v !== null);
    return { name, col, cells, domainPcts, globalPct: vdom.length > 0 ? vdom.reduce((a, b) => a + b, 0) / vdom.length : null };
  });

  const c001 = indicators.find(i => i.code === "C-001");
  const radarEntities = c001 ? entities.filter(e => { const cell = e.cells[`CONTEXTO_${c001.row}`]; return cell && !cell.na && cell.isBool && cell.boolVal === "SI"; }) : entities;
  const radarCount = radarEntities.length;

  const radarIndicatorGlobal = {};
  for (const ind of indicators) {
    let sum = 0;
    for (const ent of radarEntities) { const p = ent.cells[`${ind.domain}_${ind.row}`]; if (p && !p.na) sum += p.cappedReal ?? 0; }
    if (ind.type === "bool") radarIndicatorGlobal[ind.code] = radarCount > 0 ? (sum / radarCount) * 100 : 0;
    else if (ind.type === "pct100") { const d = radarCount * 100; radarIndicatorGlobal[ind.code] = d > 0 ? (sum / d) * 100 : 0; }
    else { const d = radarCount * (ind.meta || 1); radarIndicatorGlobal[ind.code] = d > 0 ? (sum / d) * 100 : 0; }
  }

  const radarDomainGlobal = {};
  for (const domain of DOMAINS) {
    const di = indicators.filter(i => i.domain === domain);
    const pcts = di.map(i => radarIndicatorGlobal[i.code]).filter(v => !isNaN(v));
    radarDomainGlobal[domain] = pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
  }

  const rv = DOMAINS.map(d => radarDomainGlobal[d]).filter(v => v !== null && !isNaN(v));
  const radarGlobalPct = rv.length > 0 ? rv.reduce((a, b) => a + b, 0) / rv.length : 0;

  return { entities, globalPct, domainGlobal, domainIndGlobal, indicatorGlobal, totalEntities, indicators, radarIndicatorGlobal, radarDomainGlobal, radarGlobalPct, radarCount };
}