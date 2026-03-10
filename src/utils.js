import { CODE_PATTERNS, CODE_SHORT, INST_LINKS, CLR_OK, CLR_MID, CLR_WARN, CLR_NA } from "./constants";

// ════════════════════════════════════════════════════════════════════════════════
//  matchCode — detecta el código de indicador (ej. "C-001") a partir del texto
//  del encabezado de una fila del Excel.
//  Recorre CODE_PATTERNS en orden y retorna el primer código cuyos keywords
//  aparezcan como substring del texto (case-insensitive).
//  Retorna null si ningún patrón hace match — processExcel genera entonces
//  un código automático tipo "C-001", "D-002", etc.
// ════════════════════════════════════════════════════════════════════════════════
export function matchCode(t) {
  const l = (t || "").toLowerCase();
  for (const p of CODE_PATTERNS) if (p.keywords.some(k => l.includes(k.toLowerCase()))) return p.code;
  return null;
}

// ════════════════════════════════════════════════════════════════════════════════
//  detectIndicatorType — infiere el tipo de indicador desde su texto descriptivo.
//  Hay tres tipos posibles, que determinan cómo se parsean y normalizan los valores:
//
//  "bool"    → Indicadores de SI/NO (responsable nombrado, usabilidad evaluada).
//              Los valores se mapean directamente a pct: SI=100, NO=0.
//
//  "pct100"  → Indicadores que el Excel ya expresa como porcentaje 0-100
//              (cualquier texto que incluya "porcentaje").
//              El denominador del sistema para el cálculo global es 3800
//              (38 entidades × 100 — ver getSystemDenom).
//
//  "ratio"   → Indicadores numéricos de razón real/meta (ej. "5/10").
//              El denominador se calcula como n_entidades × meta.
//              Es el tipo por defecto si no hay coincidencia con los anteriores.
// ════════════════════════════════════════════════════════════════════════════════
export function detectIndicatorType(t) {
  const l = (t || "").toLowerCase();
  // Bool: responsable/gestor de datos y usabilidad son los únicos indicadores SI/NO conocidos
  if (l.includes("responsable") || l.includes("gestor de datos") || l.includes("evaluación de la usabilidad") || l.includes("usabilidad en las plataformas")) return "bool";
  if (l.includes("porcentaje")) return "pct100";
  return "ratio"; // Fallback: valor numérico con meta explícita
}

// ════════════════════════════════════════════════════════════════════════════════
//  getSystemDenom — calcula el denominador del sistema para normalizar el
//  cumplimiento global de un indicador a escala 0-100.
//
//  La fórmula global es: (Σ cappedReal de todas las entidades / denominador) × 100
//
//  bool    → n entidades totales (cada entidad aporta máx. 1)
//  pct100  → 3800 = 38 entidades × 100 (cada entidad aporta máx. 100%)
//  ratio   → n × meta (cada entidad aporta máx. meta unidades)
//
//  Nota: 3800 asume exactamente 38 entidades. Si el número de entidades cambia
//  en futuros períodos, este valor deberá actualizarse o hacerse dinámico.
// ════════════════════════════════════════════════════════════════════════════════
export function getSystemDenom(type, meta, n) {
  if (type === "bool")   return n;
  if (type === "pct100") return 3800; // 38 entidades × 100 — hardcoded para el período actual
  return n * (meta || 1);             // ratio: fallback meta=1 si no se detectó meta en el Excel
}

// ════════════════════════════════════════════════════════════════════════════════
//  parseCell — parsea el valor crudo de una celda del Excel y devuelve un objeto
//  normalizado con todos los campos que necesitan PctDot y los cálculos globales.
//
//  Formato de retorno:
//  { na: true }  → celda vacía, inválida o marcada como N/A
//  {
//    na: false,
//    isBool: boolean,       — true para indicadores SI/NO
//    boolVal: "SI"|"NO",    — solo si isBool
//    real: number,          — valor numérico original (puede superar meta)
//    meta: number,          — denominador de la celda (1 para bool)
//    cappedReal: number,    — min(real, meta) — cap para evitar pct > 100%
//    pct: number,           — (cappedReal / meta) × 100, rango 0-100
//  }
//
//  Formatos de entrada aceptados:
//  - "SI" / "NO" (con/sin tilde, mayúsculas/minúsculas) → bool
//  - "real/meta" (ej. "5/10", "12/38")                  → ratio
//  - número simple (ej. "75", "0.83")                    → ratio con meta=real → pct=100
//  - "-", "N/A", "NAH", "nan", "N.A.", ""               → na:true
// ════════════════════════════════════════════════════════════════════════════════
export function parseCell(raw, type) {
  // Celda vacía o nula → N/A
  if (raw === null || raw === undefined || raw === "") return { na: true };

  // Normaliza: reemplaza coma decimal europea por punto, elimina espacios
  const s = String(raw).replace(/,/g, ".").trim();

  // Valores explícitamente inválidos → N/A
  if (["-", "NAH", "N/A", "nan", "N.A.", ""].includes(s)) return { na: true };

  // ── Indicadores booleanos (SI/NO) ─────────────────────────────────────────
  if (type === "bool") {
    // Normaliza tildes (Sí → SI) antes de comparar
    const u = s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (u === "SI") return { na: false, isBool: true, boolVal: "SI", real: 1, meta: 1, cappedReal: 1, pct: 100 };
    if (u === "NO") return { na: false, isBool: true, boolVal: "NO", real: 0, meta: 1, cappedReal: 0, pct: 0 };
    return { na: true }; // Valor bool no reconocido → N/A
  }

  // ── Formato "real/meta" ────────────────────────────────────────────────────
  if (s.includes("/")) {
    const [rs, ms] = s.split("/");
    const real = parseFloat(rs), meta = parseFloat(ms);
    if (isNaN(meta) || meta === 0) return { na: true }; // Meta inválida o cero → N/A
    const cr = Math.min(isNaN(real) ? 0 : real, meta);  // Cap: no puede superar la meta
    return { na: false, isBool: false, real: isNaN(real) ? 0 : real, meta, cappedReal: cr, pct: (cr / meta) * 100 };
  }

  // ── Número simple ──────────────────────────────────────────────────────────
  // Se trata como "real = meta" → pct siempre 100 (el valor ya es el resultado)
  const n = parseFloat(s);
  if (isNaN(n)) return { na: true };
  return { na: false, isBool: false, real: n, meta: n, cappedReal: n, pct: 100 };
}

// ════════════════════════════════════════════════════════════════════════════════
//  pctColor — devuelve el color semántico correspondiente al nivel de cumplimiento.
//  Mismos umbrales que pctFillColor en App.jsx, pero devuelve hex CSS directo
//  (con #) en lugar de ARGB para uso en JSX inline styles.
//  Umbrales: ≥80 → verde (CLR_OK), ≥50 → azul (CLR_MID), <50 → naranja (CLR_WARN)
// ════════════════════════════════════════════════════════════════════════════════
export function pctColor(v) {
  if (v === null || v === undefined || isNaN(v)) return CLR_NA;
  if (v >= 80) return CLR_OK;
  if (v >= 50) return CLR_MID;
  return CLR_WARN;
}

// ════════════════════════════════════════════════════════════════════════════════
//  getInstLink — devuelve la URL institucional de una entidad a partir de su nombre.
//  Busca substrings del nombre (en mayúsculas) contra las siglas del mapa INST_LINKS.
//  Si no hay match, genera una búsqueda de Google como fallback para que el
//  enlace de la tabla siempre sea funcional aunque la entidad no esté en el mapa.
// ════════════════════════════════════════════════════════════════════════════════
export function getInstLink(name) {
  const u = name.toUpperCase();
  for (const [k, url] of Object.entries(INST_LINKS)) if (u.includes(k)) return url;
  // Fallback: búsqueda en Google con el nombre completo + "Ecuador institución"
  return `https://www.google.com/search?q=${encodeURIComponent(name + " Ecuador institución")}`;
}

// ════════════════════════════════════════════════════════════════════════════════
//  processExcel — función principal de procesamiento del Excel cargado por el admin.
//  Transforma rawData (array 2D de SheetJS) en el objeto `dash` que consume App.jsx.
//
//  PIPELINE:
//  1. Detecta columnas de DOMINIO e INDICADOR (por encabezado o posición fallback)
//  2. Identifica columnas de entidades (descarta columnas de cálculo internas)
//  3. Extrae indicadores: código, tipo, meta, texto
//  4. Calcula indicatorGlobal: % de cumplimiento global por indicador (todas las entidades)
//  5. Calcula domainGlobal: promedio simple de los indicadores de cada dominio
//  6. Calcula globalPct: promedio de los 4 dominios
//  7. Construye entidades: celdas individuales + % por dominio + % global
//  8. Calcula radar*: mismos cálculos pero solo sobre entidades con C-001 = "SI"
//     (entidades que tienen responsable nombrado — subconjunto para el RadarChart)
//
//  Retorna:
//  {
//    entities,           — array de entidades con sus celdas y % calculados
//    globalPct,          — % promedio global (todos los dominios)
//    domainGlobal,       — { CONTEXTO: %, DATOS: %, ... }
//    domainIndGlobal,    — { CONTEXTO: [{ ...ind, globalPct }], ... }
//    indicatorGlobal,    — { "C-001": %, "D-001": %, ... }
//    totalEntities,      — número total de entidades en el Excel
//    indicators,         — array de objetos indicador con meta, tipo, etc.
//    radarIndicatorGlobal, — indicatorGlobal calculado solo sobre entidades C-001=SI
//    radarDomainGlobal,    — domainGlobal calculado solo sobre entidades C-001=SI
//    radarGlobalPct,       — globalPct calculado solo sobre entidades C-001=SI
//    radarCount,           — número de entidades con C-001=SI
//  }
// ════════════════════════════════════════════════════════════════════════════════
export function processExcel(rawData) {
  const header = rawData[0] || [];

  // ── Paso 1: detectar columnas DOMINIO e INDICADOR por encabezado ──────────
  let domainCol = -1, indCol = -1;
  for (let c = 0; c < header.length; c++) {
    const v = String(header[c] || "").trim().toUpperCase();
    if (v === "DOMINIO")    domainCol = c;
    if (v === "INDICADOR")  indCol    = c;
  }
  // Fallback de posición si los encabezados no se encontraron
  if (domainCol === -1) domainCol = 1;
  if (indCol    === -1) indCol    = 2;

  // ── Paso 2: identificar columnas de entidades ─────────────────────────────
  // Se excluyen DOMINIO, INDICADOR y columnas de cálculo internas del Excel
  // (fórmula, meta, sumatoria, etc.) que no corresponden a entidades reales.
  const skipCols = new Set([domainCol, indCol]);
  const hkw = new Set([
    "dominio", "indicador", "formula de calculo", "meta",
    "sumatoria numerador", "% cumplimiento meta", "codigo", "código",
  ]);
  const entityCols = [];
  for (let c = Math.max(domainCol, indCol) + 1; c < header.length; c++) {
    if (skipCols.has(c)) continue;
    const name = String(header[c] || "").trim();
    if (!name || hkw.has(name.toLowerCase())) continue;
    entityCols.push({ name, col: c });
  }
  const totalEntities = entityCols.length;

  // ── Paso 3: extraer indicadores fila a fila ───────────────────────────────
  const knownDomains = new Set(["CONTEXTO", "DATOS", "IMPACTO", "USO"]);
  const DOMAINS = ["CONTEXTO", "DATOS", "IMPACTO", "USO"];
  const indicators = [];

  for (let r = 1; r < rawData.length; r++) {
    const row    = rawData[r] || [];
    const domain  = String(row[domainCol] || "").trim().toUpperCase();
    const indText = String(row[indCol]    || "").trim();

    // Omite filas de resumen ("PROMEDIO..."), dominios no reconocidos y filas vacías
    if (!knownDomains.has(domain) || !indText || indText.toLowerCase().includes("promedio")) continue;

    // Código: matchCode por keywords → fallback secuencial por dominio
    const code = matchCode(indText)
      || `${domain[0]}-${String(indicators.filter(x => x.domain === domain).length + 1).padStart(3, "0")}`;

    const type = detectIndicatorType(indText);

    // Meta: se toma del primer valor "real/meta" encontrado en las columnas de entidades
    // Asume que la meta es uniforme para todas las entidades del mismo indicador
    let meta = 1;
    for (const { col } of entityCols) {
      const rv = row[col];
      if (rv !== null && rv !== undefined && rv !== "") {
        const sv = String(rv).replace(/,/g, ".").trim();
        if (sv.includes("/")) {
          const m = parseFloat(sv.split("/")[1]);
          if (!isNaN(m) && m > 0) { meta = m; break; }
        } else break; // Primer valor encontrado sin "/" → no hay meta explícita
      }
    }

    indicators.push({
      row: r,       // Índice de fila en rawData — clave para recuperar el valor de cada entidad
      domain, code, type, meta, indText,
      short: CODE_SHORT[code] || indText.substring(0, 55), // Etiqueta corta para leyendas
    });
  }

  // ── Paso 4: % de cumplimiento global por indicador (todas las entidades) ──
  // Σ cappedReal de todas las entidades / denominador del sistema × 100
  const indicatorGlobal = {};
  for (const ind of indicators) {
    let sumCapped = 0;
    for (const { col } of entityCols) {
      const p = parseCell(rawData[ind.row]?.[col] ?? null, ind.type);
      if (!p.na) sumCapped += p.cappedReal ?? 0;
    }
    const sd = getSystemDenom(ind.type, ind.meta, totalEntities);
    indicatorGlobal[ind.code] = sd > 0 ? (sumCapped / sd) * 100 : 0;
  }

  // ── Paso 5 y 6: promedios por dominio y global ────────────────────────────
  // Promedio simple de los indicadores de cada dominio (no ponderado por cantidad de entidades)
  const domainGlobal = {}, domainIndGlobal = {};
  for (const domain of DOMAINS) {
    const di   = indicators.filter(i => i.domain === domain);
    const pcts = di.map(i => indicatorGlobal[i.code]).filter(v => !isNaN(v));
    domainGlobal[domain]    = pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
    domainIndGlobal[domain] = di.map(i => ({ ...i, globalPct: indicatorGlobal[i.code] }));
  }

  // Promedio de los 4 dominios (solo los que tienen datos)
  const vd        = DOMAINS.map(d => domainGlobal[d]).filter(v => v !== null && !isNaN(v));
  const globalPct = vd.length > 0 ? vd.reduce((a, b) => a + b, 0) / vd.length : 0;

  // ── Paso 7: construir entidades con sus celdas y % individuales ───────────
  const entities = entityCols.map(({ name, col }) => {
    const cells = {}, domainPcts = {};

    for (const domain of DOMAINS) {
      const di = indicators.filter(i => i.domain === domain);
      const ip = []; // % de cada indicador de este dominio para esta entidad

      for (const ind of di) {
        const p = parseCell(rawData[ind.row]?.[col] ?? null, ind.type);
        // Clave compuesta "DOMINIO_fila" — permite lookup O(1) desde la tabla y el modal
        cells[`${domain}_${ind.row}`] = { ...p, indicator: ind };
        if (!p.na) ip.push(p.pct ?? 0);
      }

      // % del dominio para esta entidad: promedio simple de sus indicadores no-NA
      domainPcts[domain] = ip.length > 0 ? ip.reduce((a, b) => a + b, 0) / ip.length : null;
    }

    const vdom = DOMAINS.map(d => domainPcts[d]).filter(v => v !== null);
    return {
      name, col, cells, domainPcts,
      globalPct: vdom.length > 0 ? vdom.reduce((a, b) => a + b, 0) / vdom.length : null,
    };
  });

  // ── Paso 8: cálculos radar — subconjunto de entidades con C-001 = "SI" ────
  // El RadarChart y DiamondChart solo tienen sentido sobre entidades que ya
  // tienen un responsable nombrado (C-001 = SI), ya que son las que han
  // implementado formalmente la política de datos abiertos.
  // Si no existe C-001 en el Excel (período sin ese indicador), se usa todas.
  const c001 = indicators.find(i => i.code === "C-001");
  const radarEntities = c001
    ? entities.filter(e => {
        const cell = e.cells[`CONTEXTO_${c001.row}`];
        return cell && !cell.na && cell.isBool && cell.boolVal === "SI";
      })
    : entities; // Fallback: todas las entidades si no existe C-001
  const radarCount = radarEntities.length;

  // Mismo cálculo que indicatorGlobal pero restringido al subconjunto radar
  const radarIndicatorGlobal = {};
  for (const ind of indicators) {
    let sum = 0;
    for (const ent of radarEntities) {
      const p = ent.cells[`${ind.domain}_${ind.row}`];
      if (p && !p.na) sum += p.cappedReal ?? 0;
    }
    // Denominador ajustado al tamaño del subconjunto radar
    if (ind.type === "bool")   radarIndicatorGlobal[ind.code] = radarCount > 0 ? (sum / radarCount) * 100 : 0;
    else if (ind.type === "pct100") {
      const d = radarCount * 100;
      radarIndicatorGlobal[ind.code] = d > 0 ? (sum / d) * 100 : 0;
    } else {
      const d = radarCount * (ind.meta || 1);
      radarIndicatorGlobal[ind.code] = d > 0 ? (sum / d) * 100 : 0;
    }
  }

  // Promedios de dominio y global del subconjunto radar
  const radarDomainGlobal = {};
  for (const domain of DOMAINS) {
    const di   = indicators.filter(i => i.domain === domain);
    const pcts = di.map(i => radarIndicatorGlobal[i.code]).filter(v => !isNaN(v));
    radarDomainGlobal[domain] = pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
  }

  const rv           = DOMAINS.map(d => radarDomainGlobal[d]).filter(v => v !== null && !isNaN(v));
  const radarGlobalPct = rv.length > 0 ? rv.reduce((a, b) => a + b, 0) / rv.length : 0;

  return {
    entities, globalPct, domainGlobal, domainIndGlobal, indicatorGlobal,
    totalEntities, indicators,
    radarIndicatorGlobal, radarDomainGlobal, radarGlobalPct, radarCount,
  };
}