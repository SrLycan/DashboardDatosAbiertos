import { CODE_PATTERNS, CODE_SHORT, INST_LINKS, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";

// ════════════════════════════════════════════════════════════════════════════════
//  matchCode — detecta el código de indicador (ej. "C-001") a partir del texto
//  del encabezado de una fila del Excel.
// ════════════════════════════════════════════════════════════════════════════════
export function matchCode(t) {
  const l = (t || "").toLowerCase();
  for (const p of CODE_PATTERNS) if (p.keywords.some(k => l.includes(k.toLowerCase()))) return p.code;
  return null;
}

// ════════════════════════════════════════════════════════════════════════════════
//  detectPortafolioRow — detecta si una fila corresponde a "Portafolios Planificados".
// ════════════════════════════════════════════════════════════════════════════════
export function detectPortafolioRow(t) {
  const l = (t || "").toLowerCase();
  return l.includes("portafolio");
}

// ════════════════════════════════════════════════════════════════════════════════
//  detectIndicatorType — infiere el tipo de indicador desde su texto descriptivo.
//
//  "bool"   → Indicadores de SI/NO. Denominador global = total de entidades (n_total).
//  "pct100" → Indicadores que el Excel expresa como porcentaje 0-100 (contiene "porcentaje").
//             Denominador global = portafoliosPlanificados × 100
//  "ratio"  → Indicadores numéricos de razón real/meta.
//             Denominador global = portafoliosPlanificados × meta
// ════════════════════════════════════════════════════════════════════════════════
export function detectIndicatorType(t) {
  const l = (t || "").toLowerCase();
  if (l.includes("responsable") || l.includes("gestor de datos") || l.includes("evaluación de la usabilidad") || l.includes("usabilidad en las plataformas")) return "bool";
  if (l.includes("porcentaje")) return "pct100";
  return "ratio";
}

// ════════════════════════════════════════════════════════════════════════════════
//  getSystemDenom — calcula el denominador del sistema para normalizar el
//  cumplimiento global de un indicador a escala 0-100.
//
//  FÓRMULAS (verificadas contra Excel 2022):
//  bool    → n_total de entidades          (C-001: 52/109 = 47.71%)
//  pct100  → portafoliosPlanificados × 100 (D-001: 3620.64/(43×100) = 84.20%)
//  ratio   → portafoliosPlanificados × meta (C-002: 10/(43×2) = 11.63%)
// ════════════════════════════════════════════════════════════════════════════════
export function getSystemDenom(type, meta, n, portafoliosPlanificados) {
  if (type === "bool")   return n;                                      // Total entidades
  if (type === "pct100") return (portafoliosPlanificados || 1) * 100;   // portafolios × 100
  return (portafoliosPlanificados || 1) * (meta || 1);                   // portafolios × meta
}

// ════════════════════════════════════════════════════════════════════════════════
//  parseCell — parsea el valor crudo de una celda del Excel.
// ════════════════════════════════════════════════════════════════════════════════
export function parseCell(raw, type) {
  if (raw === null || raw === undefined || raw === "") return { na: true };

  const s = String(raw).replace(/,/g, ".").trim();

  if (["-", "NAH", "N/A", "nan", "N.A.", "", "#N/A"].includes(s)) return { na: true };

  if (type === "bool") {
    const u = s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (u === "SI") return { na: false, isBool: true, boolVal: "SI", real: 1, meta: 1, cappedReal: 1, pct: 100 };
    if (u === "NO") return { na: false, isBool: true, boolVal: "NO", real: 0, meta: 1, cappedReal: 0, pct: 0 };
    return { na: true };
  }

  if (s.includes("/")) {
    const [rs, ms] = s.split("/");
    const real = parseFloat(rs), meta = parseFloat(ms);
    if (isNaN(meta) || meta === 0) return { na: true };
    const realVal = isNaN(real) ? 0 : real;
    const cr = Math.min(realVal, meta);
    return { na: false, isBool: false, real: realVal, meta, cappedReal: cr, pct: (cr / meta) * 100 };
  }

  const n = parseFloat(s);
  if (isNaN(n)) return { na: true };
  return { na: false, isBool: false, real: n, meta: n, cappedReal: n, pct: 100 };
}

// ════════════════════════════════════════════════════════════════════════════════
//  pctColor — color semántico por nivel de cumplimiento.
// ════════════════════════════════════════════════════════════════════════════════
export function pctColor(v) {
  if (v === null || v === undefined || isNaN(v)) return CLR_NA;
  if (v >= 80) return CLR_OK;
  if (v >= 50) return CLR_MID;
  return CLR_WARN;
}

// ════════════════════════════════════════════════════════════════════════════════
//  getInstLink — URL institucional por nombre de entidad.
// ════════════════════════════════════════════════════════════════════════════════
export function getInstLink(name) {
  const u = name.toUpperCase();
  for (const [k, url] of Object.entries(INST_LINKS)) if (u.includes(k)) return url;
  return `https://www.google.com/search?q=${encodeURIComponent(name + " Ecuador institución")}`;
}

// ════════════════════════════════════════════════════════════════════════════════
//  processExcel — función principal de procesamiento del Excel.
//
//  FÓRMULAS CORRECTAS (verificadas contra Excel 2022_Cálculos_COMO_DEBERIA_SER):
//
//  C-001 (bool):   PCT = Σ(SI) / n_total_entidades
//                  Ej: 52 / 109 = 47.71%
//
//  C-002/C-003 (ratio): PCT = Σ(real) / (portafolios × meta)
//                  Ej: 10 / (43 × 2) = 11.63%
//
//  D-001/D-003/D-004 (pct100): PCT = Σ(real_pct) / (portafolios × 100)
//                  Ej: 3620.64 / (43 × 100) = 84.20%
//                  NOTA: Las celdas del Excel guardan "real_pct/meta" donde meta puede
//                  ser 80 o 60, pero el denominador correcto es portafolios × 100.
//
//  Promedio de dominio = PROMEDIO simple de los indicadores del dominio con datos.
//                  Ej CONTEXTO: PROMEDIO(47.71%, 11.63%, 12.79%) = 24.04%
//
//  Promedio global = PROMEDIO de los 4 promedios de dominio.
//
//  INDICADORES BOOL (C-001, U-004):
//  - Su denominador es SIEMPRE n_total (todas las entidades), nunca el subconjunto portafolio.
//  - En radarIndicatorGlobal también se usa n_total como denominador para bools.
//  - Esto evita el bug donde C-001=100% porque todos los portafolios tienen SI.
// ════════════════════════════════════════════════════════════════════════════════
export function processExcel(rawData) {
  const header = rawData[0] || [];

  // ── Paso 1: detectar columnas DOMINIO e INDICADOR ─────────────────────────
  let domainCol = -1, indCol = -1;
  for (let c = 0; c < header.length; c++) {
    const v = String(header[c] || "").trim().toUpperCase();
    if (v === "DOMINIO")    domainCol = c;
    if (v === "INDICADOR")  indCol    = c;
  }
  if (domainCol === -1) domainCol = 0;
  if (indCol    === -1) indCol    = 1;

  // ── Paso 2: identificar columnas de entidades ─────────────────────────────
  const skipCols = new Set([domainCol, indCol]);
  const hkw = new Set([
    "dominio", "indicador", "formula de calculo", "meta",
    "sumatoria numerador de cada institucion", "sumatoria numerador",
    "% cumplimiento meta", "codigo", "código", "denominador",
  ]);
  const entityCols = [];
  for (let c = Math.max(domainCol, indCol) + 1; c < header.length; c++) {
    if (skipCols.has(c)) continue;
    const name = String(header[c] || "").trim();
    if (!name || hkw.has(name.toLowerCase())) continue;
    entityCols.push({ name, col: c });
  }
  const totalEntities = entityCols.length;

  // ── Paso 3: leer fila de "Portafolios Planificados" ───────────────────────
  let portafolioRow = -1;
  for (let r = 1; r < rawData.length; r++) {
    const row = rawData[r] || [];
    const domain  = String(row[domainCol] || "").trim();
    const indText = String(row[indCol]    || "").trim();
    if (!domain && detectPortafolioRow(indText)) {
      portafolioRow = r;
      break;
    }
  }

  let portafoliosPlanificados = 0;
  if (portafolioRow !== -1) {
    for (const { col } of entityCols) {
      const raw = rawData[portafolioRow]?.[col] ?? null;
      if (raw !== null && raw !== undefined) {
        const s = String(raw).trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (s === "SI") portafoliosPlanificados++;
      }
    }
  }

  // ── Paso 4: extraer indicadores ───────────────────────────────────────────
  const knownDomains = new Set(["CONTEXTO", "DATOS", "IMPACTO", "USO"]);
  const DOMAINS = ["CONTEXTO", "DATOS", "IMPACTO", "USO"];
  const indicators = [];

  for (let r = 1; r < rawData.length; r++) {
    const row    = rawData[r] || [];
    const domain  = String(row[domainCol] || "").trim().toUpperCase();
    const indText = String(row[indCol]    || "").trim();

    if (!knownDomains.has(domain) || !indText || indText.toLowerCase().includes("promedio")) continue;

    const code = matchCode(indText)
      || `${domain[0]}-${String(indicators.filter(x => x.domain === domain).length + 1).padStart(3, "0")}`;

    const type = detectIndicatorType(indText);

    let meta = 1;
    for (const { col } of entityCols) {
      const rv = rawData[r]?.[col];
      if (rv !== null && rv !== undefined && rv !== "") {
        const sv = String(rv).replace(/,/g, ".").trim();
        if (sv.includes("/")) {
          const m = parseFloat(sv.split("/")[1]);
          if (!isNaN(m) && m > 0) { meta = m; break; }
        } else break;
      }
    }

    indicators.push({
      row: r,
      domain, code, type, meta, indText,
      short: CODE_SHORT[code] || indText.substring(0, 55),
    });
  }

  // ── Paso 5: % de cumplimiento global por indicador ────────────────────────
  //
  //  FÓRMULA CORRECTA:
  //  bool    → Σ(cappedReal sobre TODAS las entidades) / totalEntities
  //  pct100  → Σ(real sin cap sobre TODAS las entidades) / (portafolios × 100)
  //  ratio   → Σ(real sin cap sobre TODAS las entidades) / (portafolios × meta)
  //
  //  Nota: para bool se suma sobre TODAS las entidades (no solo portafolios)
  //  porque el denominador es n_total. Esto da C-001 = 52/109 = 47.71%.
  const indicatorGlobal = {};
  for (const ind of indicators) {
    let sumNumerator = 0;
    for (const { col } of entityCols) {
      const p = parseCell(rawData[ind.row]?.[col] ?? null, ind.type);
      if (!p.na) {
        sumNumerator += ind.type === "bool" ? (p.cappedReal ?? 0) : (p.real ?? 0);
      }
    }
    const sd = getSystemDenom(ind.type, ind.meta, totalEntities, portafoliosPlanificados);
    indicatorGlobal[ind.code] = sd > 0 ? (sumNumerator / sd) * 100 : 0;
  }

  // ── Paso 6 y 7: promedios por dominio y global ────────────────────────────
  const domainGlobal = {}, domainIndGlobal = {};
  for (const domain of DOMAINS) {
    const di   = indicators.filter(i => i.domain === domain);
    const pcts = di.map(i => indicatorGlobal[i.code]).filter(v => !isNaN(v));
    domainGlobal[domain]    = pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
    domainIndGlobal[domain] = di.map(i => ({ ...i, globalPct: indicatorGlobal[i.code] }));
  }

  const vd        = DOMAINS.map(d => domainGlobal[d]).filter(v => v !== null && !isNaN(v));
  const globalPct = vd.length > 0 ? vd.reduce((a, b) => a + b, 0) / vd.length : 0;

  // ── Paso 8: construir entidades ───────────────────────────────────────────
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
    return {
      name, col, cells, domainPcts,
      globalPct: vdom.length > 0 ? vdom.reduce((a, b) => a + b, 0) / vdom.length : null,
    };
  });

  // ── Paso 9: cálculos radar (subconjunto portafolio=SI) ────────────────────
  //
  //  CORRECCIÓN CRÍTICA para indicadores bool (C-001, U-004):
  //  - Los bools usan SIEMPRE totalEntities como denominador, no radarCount.
  //  - La suma del numerador se calcula sobre TODAS las entidades, no solo radarEntities.
  //  - Esto evita que C-001 = 100% (porque todos los portafolios tienen C-001=SI,
  //    pero el denominador correcto es n_total=109, dando 47.71%).
  //
  //  Para indicadores no-bool (ratio, pct100):
  //  - Se mantiene la lógica del subconjunto: radarCount como base del denominador.
  let radarEntities;
  if (portafolioRow !== -1) {
    radarEntities = entities.filter(e => {
      const raw = rawData[portafolioRow]?.[e.col] ?? null;
      if (raw === null || raw === undefined) return false;
      const s = String(raw).trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return s === "SI";
    });
  } else {
    radarEntities = entities;
  }
  const radarCount = radarEntities.length;

  // ── radarIndicatorGlobal = indicatorGlobal para TODOS los tipos ─────────
  //
  //  CORRECCIÓN CRÍTICA: El numerador (Σ real) SIEMPRE debe sumar sobre TODAS
  //  las entidades (109), no solo sobre el subconjunto portafolio (43).
  //
  //  Razón: la fórmula del Excel es:
  //    PCT = Σ(real de TODAS las instituciones) / denominador_sistema
  //  independientemente de si tienen portafolio activo o no.
  //
  //  Ejemplo I-002: ENAMI EP y SNMLCF no tienen portafolio pero SÍ tienen
  //  publicaciones (contribuyen al numerador). Excluirlas da 49/86=56.98%
  //  en vez del correcto 54/86=62.79%.
  //
  //  Ejemplo D-001: usar conteo binario de entidades con pct>0 da 38/43=88.4%
  //  en vez del correcto Σreal/(portafolios×100) = 84.20%.
  //
  //  Por tanto radarIndicatorGlobal == indicatorGlobal para todos los tipos.
  //  El subconjunto radarEntities solo se usa para radarCount (mostrar en el título
  //  del spider: "X inst. c/ portafolio") y para radarDomainGlobal.
  const radarIndicatorGlobal = {};
  for (const ind of indicators) {
    radarIndicatorGlobal[ind.code] = indicatorGlobal[ind.code];
  }

  // Promedios de dominio del subconjunto radar
  const radarDomainGlobal = {};
  for (const domain of DOMAINS) {
    const di   = indicators.filter(i => i.domain === domain);
    const pcts = di.map(i => radarIndicatorGlobal[i.code]).filter(v => !isNaN(v));
    radarDomainGlobal[domain] = pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
  }

  const rv             = DOMAINS.map(d => radarDomainGlobal[d]).filter(v => v !== null && !isNaN(v));
  const radarGlobalPct = rv.length > 0 ? rv.reduce((a, b) => a + b, 0) / rv.length : 0;

  return {
    entities, globalPct, domainGlobal, domainIndGlobal, indicatorGlobal,
    totalEntities, portafoliosPlanificados, indicators, rawData,
    radarIndicatorGlobal, radarDomainGlobal, radarGlobalPct, radarCount,
  };
}