// ─── Domain config ────────────────────────────────────────────────────────────
export const DCFG = {
  CONTEXTO: { color: "#3B6CB7", light: "#EEF3FB", dark: "#1E3E7A", border: "#A8BDE0" },
  DATOS:    { color: "#3B8FA8", light: "#EAF4F8", dark: "#1A5970", border: "#8FCFE0" },
  IMPACTO:  { color: "#C0582A", light: "#FAF0EC", dark: "#7A2A0A", border: "#E0A888" },
  USO:      { color: "#5B7FA6", light: "#EDF1F7", dark: "#2C4A6E", border: "#A0BCDA" },
};
export const DOMAINS = ["CONTEXTO", "DATOS", "IMPACTO", "USO"];
export const CLR_OK   = "#4EB2AE";
export const CLR_MID  = "#4E7AB2";
export const CLR_WARN = "#F78614";
export const CLR_NA   = "#8FA0B0";

export const PORTAL_URL  = "https://datosabiertos.presidencia.gob.ec";
export const BACKEND_URL = "https://backenddashboard-rkgc.onrender.com";

// ─── Indicator descriptions ───────────────────────────────────────────────────
export const CODE_DESC = {
  "C-001": "Porcentaje de entidades de gobierno central que tienen nombrada formalmente el responsable y gestor de datos abiertos en cumplimiento con la guía y la política de datos abiertos vigente.",
  "C-002": "Porcentaje de entidades que realizaron procesos de formación y capacitación en datos abiertos dirigidos a funcionarios públicos durante el período evaluado.",
  "C-003": "Porcentaje de entidades que realizaron procesos participativos orientados a promover el uso de datos abiertos con actores externos.",
  "D-001": "Porcentaje de conjuntos de datos abiertos publicados durante el año en relación con los planificados en el portafolio general de datos.",
  "D-002": "Porcentaje de conjuntos de datos abiertos que cuentan con diccionario y metadatos completos publicados.",
  "D-003": "Porcentaje de conjuntos de datos abiertos georreferenciados o disponibles en formato GIS.",
  "D-004": "Porcentaje de conjuntos de datos con procedimientos de calidad validados por el ente rector previo a su publicación.",
  "D-005": "Porcentaje de conjuntos de datos abiertos sin registro de descargas dentro de un período determinado.",
  "D-006": "Porcentaje de conjuntos de datos abiertos actualizados según la periodicidad establecida en el metadato.",
  "U-001": "Número total de descargas de datos abiertos desde el portal institucional durante el período evaluado.",
  "U-002": "Número de peticiones atendidas a través del portal gubernamental de datos abiertos.",
  "U-003": "Porcentaje de actividades para la creación de aplicaciones o sistemas para el consumo de datos abiertos.",
  "U-004": "Porcentaje de entidades que realizaron evaluación de la usabilidad en sus plataformas virtuales.",
  "U-005": "Porcentaje de conjuntos de datos abiertos con API (Interfaz de Programación) publicada.",
  "I-001": "Número de iniciativas y proyectos con los que la institución colabora para el desarrollo de aplicaciones basadas en datos abiertos.",
  "I-002": "Número de estudios o publicaciones científicas y divulgativas generadas a partir del uso de datos abiertos.",
  "I-003": "Porcentaje de conjuntos de datos utilizados en proyectos de temas ambientales o cambio climático.",
  "I-004": "Número de quejas recibidas relacionadas con el uso de los conjuntos de datos abiertos publicados.",
};

export const CODE_SHORT = {
  "C-001":"Responsable y gestor DA","C-002":"Procesos de formación/capacitación","C-003":"Procesos participativos",
  "D-001":"Publicados vs. planificados","D-002":"Con diccionario y metadatos","D-003":"Conjuntos georreferenciados GIS",
  "D-004":"Con procedimientos de calidad","D-005":"Sin registro de descargas","D-006":"Actualizados según periodicidad",
  "U-001":"Descargas totales por portal","U-002":"Peticiones atendidas vía portal","U-003":"Iniciativas para apps/sistemas DA",
  "U-004":"Evaluación de usabilidad","U-005":"Conjuntos con API publicada",
  "I-001":"Iniciativas/proyectos colaborativos","I-002":"Estudios o publicaciones científicas",
  "I-003":"Conjuntos en proyectos ambientales","I-004":"Quejas sobre conjuntos de datos",
};

export const DOMAIN_CHART_LABELS = {
  "C-001": "Gestor y Responsable","C-002": "Capacitación Funcionarios","C-003": "Procesos Participativos",
  "D-001": "Publicación vs Planificación","D-002": "Diccionario y Metadatos","D-003": "Datos Georreferenciados",
  "D-004": "Criterios de Calidad","D-005": "Sin Registro Descargas","D-006": "Actualización Periódica",
  "U-001": "Descargas Totales","U-002": "Peticiones Atendidas","U-003": "Iniciativas Apps/Sistemas",
  "U-004": "Evaluación Usabilidad","U-005": "API Publicada",
  "I-001": "Proyectos Colaborativos","I-002": "Publicaciones Científicas",
  "I-003": "Proyectos Ambientales","I-004": "Quejas Recibidas",
};

export const CODE_PATTERNS = [
  { code: "C-001", keywords: ["responsable", "gestor de datos abiertos", "nombrada formalmente"] },
  { code: "C-002", keywords: ["procesos de formación", "capacitación en datos abiertos", "funcionarios públicos"] },
  { code: "C-003", keywords: ["procesos participativos", "promover el uso de datos abiertos"] },
  { code: "D-001", keywords: ["publicados durante el año", "planificados en el portafolio", "portafolio general"] },
  { code: "D-002", keywords: ["diccionario y metadatos", "metadatos completos"] },
  { code: "D-003", keywords: ["georreferenciados", "gis", "sistema de información geográfica"] },
  { code: "D-004", keywords: ["procedimientos de calidad", "ente rector", "previo a su publicación"] },
  { code: "D-005", keywords: ["sin registro de descargas", "registro cero", "descargas dentro de un período"] },
  { code: "D-006", keywords: ["actualizados según la periodicidad", "periodicidad establecida en el metadato"] },
  { code: "U-001", keywords: ["descargas totales", "portal institucional"] },
  { code: "U-002", keywords: ["peticiones atendidas", "portal gubernamental"] },
  { code: "U-003", keywords: ["creación de aplicaciones", "sistemas para consumo de datos abiertos", "actividades que la institución realiza"] },
  { code: "U-004", keywords: ["evaluación de la usabilidad", "plataformas virtuales", "usabilidad en las plataformas"] },
  { code: "U-005", keywords: ["api", "interfaz de programación"] },
  { code: "I-001", keywords: ["colabora para el desarrollo de aplicaciones", "proyectos con las que se colabora", "iniciativas, actividades y/o proyectos con las"] },
  { code: "I-002", keywords: ["publicaciones científicas", "publicaciones divulgativas", "estudios o publicaciones"] },
  { code: "I-003", keywords: ["proyectos en temas ambientales", "cambio climático"] },
  { code: "I-004", keywords: ["quejas", "uso de los conjuntos de datos abiertos publicado"] },
];

export const INST_LINKS = {
  "SENESCYT":"https://www.senescyt.gob.ec","SENAE":"https://www.aduana.gob.ec","SRI":"https://www.sri.gob.ec",
  "CNE":"https://www.cne.gob.ec","BCE":"https://www.bce.fin.ec","IESS":"https://www.iess.gob.ec",
  "MSP":"https://www.salud.gob.ec","MINEDUC":"https://educacion.gob.ec","MAG":"https://www.agricultura.gob.ec",
  "MAATE":"https://www.ambiente.gob.ec","MIES":"https://www.inclusion.gob.ec","MTI":"https://www.telecomunicaciones.gob.ec",
  "MDT":"https://www.trabajo.gob.ec","MCPE":"https://www.planificacion.gob.ec","MREMH":"https://www.cancilleria.gob.ec",
  "MDI":"https://www.ministeriodelinterior.gob.ec","MINFIN":"https://www.finanzas.gob.ec","MTOP":"https://www.obraspublicas.gob.ec",
  "ARCOTEL":"https://www.arcotel.gob.ec","ARCSA":"https://www.controlsanitario.gob.ec","SNAP":"https://www.snap.gob.ec",
  "SECAP":"https://www.secap.gob.ec","SEPS":"https://www.seps.gob.ec","DINARDAP":"https://www.dinardap.gob.ec",
  "MINTUR":"https://www.turismo.gob.ec","MIPRO":"https://www.produccion.gob.ec","INEN":"https://www.normalizacion.gob.ec",
};

// ─── Portal section links ─────────────────────────────────────────────────────
export const PORTAL_SECTION_LINKS = {
  stats:   PORTAL_URL,
  recent:  PORTAL_URL + "/dataset",
  groups:  PORTAL_URL + "/group",
  orgs:    PORTAL_URL + "/organization",
  popular: PORTAL_URL + "/dataset",
  geo:     PORTAL_URL + "/group/geograficos",
  env:     PORTAL_URL + "/group/ambiente-y-agua",
};