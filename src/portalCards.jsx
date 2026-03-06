import { useState, useEffect } from "react";
import { PORTAL_URL, BACKEND_URL, PORTAL_SECTION_LINKS } from "./constants";

export function useCKANData() {
  const [state, setState] = useState({ loading: true, error: false, data: null });
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/portal/stats`, { signal: AbortSignal.timeout(12000) });
        if (!res.ok) throw new Error(`Backend HTTP ${res.status}`);
        const json = await res.json();
        if (json.error) throw new Error(json.error);
        if (cancelled) return;
        let orgs_total = json.summary?.organizations ?? null;
        try {
          const orgRes = await fetch(`${BACKEND_URL}/api/portal/organizations?limit=200`, { signal: AbortSignal.timeout(8000) });
          if (orgRes.ok) {
            const orgJson = await orgRes.json();
            const orgList = orgJson.organizations || [];
            if (orgList.length > 0) orgs_total = orgList.length;
          }
        } catch (_) {}
        const data = {
          total:        json.summary?.datasets ?? null,
          orgs_total,
          groups_total: json.summary?.groups ?? null,
          recent:   (json.recent_datasets || []).map(d => ({ title: d.title, org: d.org || "—", modified: d.modified, resources: d.resources || 0, url: d.url || PORTAL_URL + "/dataset", format: d.format || "—" })),
          groups:   (json.groups_chart || []).map(g => ({ name: g.name, count: g.count })),
          orgs:     (json.top_orgs || []).map(o => ({ name: o.name, count: o.count })),
          formats:  json.formats || [],
          activity: (json.recent_activity || []).map(a => ({ type: a.type, package: a.package, timestamp: a.timestamp, url: a.url })),
          geo_group: (json.groups_chart || []).find(g => g.name?.toLowerCase().includes("geogr") || g.name?.toLowerCase().includes("geo")) ?? null,
          env_group: (json.groups_chart || []).find(g => {
            const n = g.name?.toLowerCase() || "";
            return n.includes("ambiente") || n.includes("ambiental") || n.includes("agua") || n.includes("ambiente-y-agua");
          }) ?? null,
        };
        setState({ loading: false, error: false, data });
      } catch (err) {
        if (cancelled) return;
        setState({ loading: false, error: true, data: null });
      }
    };
    run();
    return () => { cancelled = true; };
  }, []);
  return state;
}

/* ─── Mapa de siglas/slugs → nombre completo de institución ─────────────── */
const ORG_NAMES = {
  // Siglas comunes
  "ieps":       "Instituto de Economía Popular y Solidaria",
  "mies":       "Ministerio de Inclusión Económica y Social",
  "mineduc":    "Ministerio de Educación",
  "msp":        "Ministerio de Salud Pública",
  "mrl":        "Ministerio de Relaciones Laborales",
  "mtop":       "Ministerio de Transporte y Obras Públicas",
  "mae":        "Ministerio del Ambiente",
  "magap":      "Ministerio de Agricultura",
  "mcpe":       "Ministerio Coordinador de la Política Económica",
  "mipro":      "Ministerio de Industrias y Productividad",
  "mrnnr":      "Ministerio de Recursos Naturales No Renovables",
  "senplades":  "Secretaría Nacional de Planificación",
  "senagua":    "Secretaría del Agua",
  "sercop":     "Servicio Nacional de Contratación Pública",
  "senae":      "Servicio Nacional de Aduana del Ecuador",
  "sri":        "Servicio de Rentas Internas",
  "iess":       "Instituto Ecuatoriano de Seguridad Social",
  "issfa":      "Instituto de Seguridad Social de las FF.AA.",
  "isspol":     "Instituto de Seguridad Social de la Policía",
  "bce":        "Banco Central del Ecuador",
  "bde":        "Banco del Estado",
  "cfe":        "Corporación Financiera Nacional",
  "cfn":        "Corporación Financiera Nacional",
  "bnf":        "BanEcuador",
  "inec":       "Instituto Nacional de Estadística y Censos",
  "inen":       "Instituto Nacional de Normalización",
  "iniap":      "Instituto Nacional de Investigaciones Agropecuarias",
  "inspi":      "Instituto Nacional de Salud Pública e Investigación",
  "inamhi":     "Instituto de Meteorología e Hidrología",
  "ige":        "Instituto Geográfico Militar",
  "igm":        "Instituto Geográfico Militar",
  "arcotel":    "Agencia de Regulación y Control de Telecomunicaciones",
  "arcom":      "Agencia de Regulación y Control Minero",
  "arch":       "Agencia de Regulación y Control Hidrocarburífero",
  "arcsa":      "Agencia de Regulación, Control y Vigilancia Sanitaria",
  "arca":       "Agencia de Regulación y Control del Agua",
  "cnelep":     "Corporación Nacional de Electricidad",
  "celec":      "Corporación Eléctrica del Ecuador",
  "ep-petroecuador": "EP Petroecuador",
  "petroecuador": "EP Petroecuador",
  "ep-petroamazonas": "EP Petroamazonas",
  "acess":      "Agencia de Aseguramiento de la Calidad de los Servicios de Salud",
  "acess-ec":   "Agencia de Aseguramiento de la Calidad de los Servicios de Salud",
  "ministerio-del-ambiente-ag": "Ministerio del Ambiente y Agua",
  "ministerio-del-ambiente":    "Ministerio del Ambiente y Agua",
  "empresa-publica-del-agua":   "Empresa Pública del Agua",
  "secretaria-del-agua":        "Secretaría del Agua",
  "municipio-de-quito":         "Municipio Metropolitano de Quito",
  "gad-pichincha":              "GAD Provincial de Pichincha",
  "prefectura-pichincha":       "Prefectura de Pichincha",
};

/**
 * Convierte un slug/sigla de org en nombre legible.
 * Si ya es un nombre largo lo deja tal cual.
 */
export function expandOrg(raw) {
  if (!raw || raw === "—") return raw;
  const key = raw.toLowerCase().trim();
  // Buscar match exacto
  if (ORG_NAMES[key]) return ORG_NAMES[key];
  // Buscar match parcial (el slug contiene la clave)
  for (const [k, v] of Object.entries(ORG_NAMES)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  // Si parece slug (solo minúsculas, guiones, sin espacios, <25 chars) → capitalizar palabras
  if (/^[a-z0-9\-\_]+$/.test(key) && key.length < 25) {
    return key.split(/[\-\_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  }
  return raw;
}

export function Skel({ w = "100%", h = 10, dark }) {
  return (
    <div style={{ height: h, width: w, borderRadius: 4, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s ease-in-out infinite" }} />
  );
}

function AnimArrow({ color }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", marginLeft: 5 }}>
      <svg width="7" height="7" viewBox="0 0 12 12" fill="none">
        <path d="M1.5 10.5 L10.5 1.5 M5.5 1.5 L10.5 1.5 L10.5 6.5"
          stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <animate attributeName="stroke-opacity" values="1;0.25;1" dur="1.6s" repeatCount="indefinite"/>
          <animateTransform attributeName="transform" type="translate"
            values="0,0;1.8,-1.8;0,0" dur="1.6s" repeatCount="indefinite"
            calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
        </path>
      </svg>
    </span>
  );
}

export function PortalCard({ dark, children, title, badge, href }) {
  const bg  = dark ? "linear-gradient(145deg,#142030,#1A2A3E)" : "linear-gradient(145deg,#EDF4FD,#DAEBf8)";
  const bdr = dark ? "#2A3E58" : "#AACCE0";
  const dot = dark ? "#2A3E58" : "#A0C4DC";
  const ttl = dark ? "#D0E8F8" : "#0E1E30";
  const arrowClr = dark ? "#4A9ACA" : "#0C2E82";
  return (
    <div style={{ background: bg, border: `1.5px solid ${bdr}`, borderRadius: 14, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8, position: "relative", overflow: "hidden", minHeight: 200 }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle,${dot}33 1.2px,transparent 1.2px)`, backgroundSize: "16px 16px", pointerEvents: "none", opacity: .6 }} />
      <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {href
          ? <a href={href} target="_blank" rel="noopener noreferrer"
              style={{ fontSize: 12, fontWeight: 800, color: ttl, textDecoration: "none", letterSpacing: .1, display: "flex", alignItems: "center" }}>
              {title}<AnimArrow color={arrowClr}/>
            </a>
          : <div style={{ fontSize: 12, fontWeight: 800, color: ttl, letterSpacing: .1 }}>{title}</div>
        }
        {badge}
      </div>
      <div style={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        {children}
      </div>
    </div>
  );
}

export function SpecialtyCard({ dark, color = "#3B6CB7", title, badge, children, href }) {
  const bg  = dark ? "linear-gradient(145deg,#12202E,#1A2A3C)" : "linear-gradient(145deg,#EBF3FC,#D8EAF7)";
  const bdr = dark ? color + "55" : color + "44";
  const ttl = dark ? "#D0E4F8" : "#1A2438";
  const arrowClr = dark ? "#4A9ACA" : "#0C2E82";
  return (
    <div style={{ background: bg, border: `1.5px solid ${bdr}`, borderRadius: 14, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10, position: "relative", overflow: "hidden", minHeight: 260 }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle,${color}12 1.2px,transparent 1.2px)`, backgroundSize: "18px 18px", pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(to right,${color},${color}66)`, borderRadius: "14px 14px 0 0" }} />
      <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {href
          ? <a href={href} target="_blank" rel="noopener noreferrer"
              style={{ fontSize: 13, fontWeight: 800, color: ttl, textDecoration: "none", display: "flex", alignItems: "center", letterSpacing: .2 }}>
              {title}<AnimArrow color={arrowClr}/>
            </a>
          : <div style={{ fontSize: 13, fontWeight: 800, color: ttl, letterSpacing: .2 }}>{title}</div>
        }
        {badge}
      </div>
      <div style={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        {children}
      </div>
    </div>
  );
}

export const BAR_COLORS_MAIN = ["#3B6CB7","#4E7AB2","#3B8FA8","#5B7FA6","#2A5A9A","#4EB2AE","#6A8FB8"];

/* ── Icons ── */
export function IconDatasets({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <ellipse cx="12" cy="19" rx="8" ry="2.8" fill={color} opacity="0.2"/>
      <ellipse cx="12" cy="19" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.5"/>
      <path d="M4,19 L4,21" stroke={color} strokeWidth="1.2" opacity="0.35"/>
      <path d="M20,19 L20,21" stroke={color} strokeWidth="1.2" opacity="0.35"/>
      <g><animateTransform attributeName="transform" type="translate" values="0,0;0,-2;0,0" dur="2.2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
        <ellipse cx="12" cy="13" rx="8" ry="2.8" fill={color} opacity="0.4"/>
        <ellipse cx="12" cy="13" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.7"/>
        <path d="M4,13 L4,19" stroke={color} strokeWidth="1.2" opacity="0.3"/>
        <path d="M20,13 L20,19" stroke={color} strokeWidth="1.2" opacity="0.3"/>
      </g>
      <g><animateTransform attributeName="transform" type="translate" values="0,0;0,-4;0,0" dur="2.2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
        <ellipse cx="12" cy="7" rx="8" ry="2.8" fill={color} opacity="0.75"/>
        <ellipse cx="12" cy="7" rx="8" ry="2.8" stroke={color} strokeWidth="1.3" fill="none"/>
        <circle cx="9" cy="7" r="0.9" fill="white" opacity="0.6"/>
        <circle cx="12" cy="7" r="0.9" fill="white" opacity="0.6"/>
        <circle cx="15" cy="7" r="0.9" fill="white" opacity="0.6"/>
      </g>
    </svg>
  );
}

export function IconOrg({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <rect x="3" y="10" width="18" height="13" rx="1" fill={color} opacity="0.18"/>
      <rect x="3" y="10" width="18" height="13" rx="1" stroke={color} strokeWidth="1.3" fill="none" opacity="0.65"/>
      <path d="M1.5 11 L12 3.5 L22.5 11" stroke={color} strokeWidth="1.5" strokeLinejoin="round" fill={color} fillOpacity="0.12">
        <animate attributeName="fill-opacity" values="0.12;0.3;0.12" dur="2.8s" repeatCount="indefinite"/>
      </path>
      <rect x="5.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0s" repeatCount="indefinite"/></rect>
      <rect x="10.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.1s" repeatCount="indefinite"/></rect>
      <rect x="15.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="2.2s" repeatCount="indefinite"/></rect>
      <rect x="5.5" y="16.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0.7s" repeatCount="indefinite"/></rect>
      <rect x="15.5" y="16.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.8s" repeatCount="indefinite"/></rect>
      <rect x="10.5" y="17.5" width="3" height="5.5" rx="0.5" fill={color} opacity="0.55"/>
      <line x1="12" y1="0.5" x2="12" y2="4" stroke={color} strokeWidth="1.1" opacity="0.85"/>
      <polygon points="12,0.8 16.5,2.2 12,3.6" fill={color}>
        <animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite"/>
        <animateTransform attributeName="transform" type="skewX" values="0;6;0;-6;0" dur="1.8s" repeatCount="indefinite"/>
      </polygon>
    </svg>
  );
}

export function IconTag({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="10.5" stroke={color} strokeWidth="0.7" fill="none">
        <animate attributeName="r" values="10.5;13;10.5" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.18;0;0.18" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      <path d="M4 4 H12.5 L20.5 12 L12.5 20 L4 12 Z" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.4" strokeLinejoin="round">
        <animate attributeName="fill-opacity" values="0.18;0.38;0.18" dur="2.6s" repeatCount="indefinite"/>
      </path>
      <circle cx="8.5" cy="8.5" r="2" fill={color} opacity="0.9">
        <animate attributeName="r" values="2;2.7;2" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      <line x1="12.5" y1="10" x2="17.5" y2="15" stroke={color} strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>
      <line x1="10.5" y1="12" x2="14.5" y2="16" stroke={color} strokeWidth="1" strokeLinecap="round" opacity="0.35"/>
    </svg>
  );
}

/* ── AnticorrupcionScene compacta ── */
function AnticorrupcionScene({ dark }) {
  const gold  = dark ? "#D4A820" : "#C89510";
  const goldL = dark ? "#F0C830" : "#E0B020";
  const red   = dark ? "#C0351A" : "#D04020";
  const blue  = dark ? "#3B6CB7" : "#2A5AA0";
  const blueL = dark ? "#5A8ACA" : "#4A7ABF";
  const bg    = dark ? "#0D1A28" : "#E8F2FC";
  const gray  = dark ? "#253545" : "#A8C4DC";
  const shield  = dark ? "#1A3058" : "#2A4A8A";
  const shieldL = dark ? "#253E6A" : "#3B6CB7";
  const green = dark ? "#3A8A4A" : "#2E7D32";

  return (
    <svg viewBox="0 0 100 80" width="100%" height="100%" style={{ display: "block", borderRadius: 5 }}>
      <defs>
        <linearGradient id="pcbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark ? "#111E2E" : "#EBF3FC"}/>
          <stop offset="100%" stopColor={bg}/>
        </linearGradient>
        <linearGradient id="pcsh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shieldL}/>
          <stop offset="100%" stopColor={shield}/>
        </linearGradient>
        <radialGradient id="pcglow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={goldL} stopOpacity="0.35"/>
          <stop offset="100%" stopColor={goldL} stopOpacity="0"/>
        </radialGradient>
        <clipPath id="pcClip"><rect width="100" height="80" rx="5"/></clipPath>
        <filter id="pcBlur"><feGaussianBlur stdDeviation="2.5"/></filter>
      </defs>
      <g clipPath="url(#pcClip)">
        <rect width="100" height="80" fill="url(#pcbg)"/>
        <circle cx="50" cy="36" r="26" fill="url(#pcglow)" filter="url(#pcBlur)">
          <animate attributeName="r" values="26;32;26" dur="3s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="1;0.5;1" dur="3s" repeatCount="indefinite"/>
        </circle>
        <path d="M50,8 L68,15 L68,38 Q68,54 50,62 Q32,54 32,38 L32,15 Z" fill="url(#pcsh)" stroke={blueL} strokeWidth="1.2">
          <animate attributeName="stroke-opacity" values="1;0.4;1" dur="2.5s" repeatCount="indefinite"/>
        </path>
        <path d="M50,12 L65,18 L65,37 Q65,51 50,58 Q35,51 35,37 L35,18 Z" fill="none" stroke={blueL} strokeWidth="0.6" opacity="0.3"/>
        <path d="M41,35 L47,42 L60,26" fill="none" stroke={goldL} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <animate attributeName="stroke-dasharray" values="0,50;50,0" dur="1.2s" fill="freeze" begin="0.2s"/>
          <animate attributeName="opacity" values="1;0.5;1" dur="2.8s" repeatCount="indefinite"/>
        </path>
        <g transform="translate(64,14)">
          <circle cx="0" cy="0" r="5" fill={gold} opacity="0.9"><animate attributeName="r" values="5;6;5" dur="2s" repeatCount="indefinite"/></circle>
          {[0,72,144,216,288].map((a,i)=>(
            <line key={i} x1={Math.cos(a*Math.PI/180)*3} y1={Math.sin(a*Math.PI/180)*3} x2={Math.cos(a*Math.PI/180)*5} y2={Math.sin(a*Math.PI/180)*5} stroke={goldL} strokeWidth="1" opacity="0.8"/>
          ))}
          <circle cx="0" cy="0" r="2" fill="white" opacity="0.9"/>
        </g>
        <line x1="50" y1="63" x2="50" y2="74" stroke={gray} strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="37" y1="66" x2="63" y2="66" stroke={gray} strokeWidth="1.2" strokeLinecap="round">
          <animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite"/>
        </line>
        <line x1="38" y1="66" x2="38" y2="72" stroke={gray} strokeWidth="0.8">
          <animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite"/>
        </line>
        <line x1="62" y1="66" x2="62" y2="72" stroke={gray} strokeWidth="0.8">
          <animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite"/>
        </line>
        <path d="M33,72 Q38,75 43,72" fill="none" stroke={gold} strokeWidth="1.1" strokeLinecap="round">
          <animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite"/>
        </path>
        <path d="M57,72 Q62,75 67,72" fill="none" stroke={gold} strokeWidth="1.1" strokeLinecap="round">
          <animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite"/>
        </path>
        <rect x="46" y="74" width="8" height="2" rx="1" fill={gray}/>
        <g transform="translate(14,14)" opacity="0.75">
          <circle cx="0" cy="0" r="7" fill={red} opacity="0.15" stroke={red} strokeWidth="0.9"/>
          <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke={red} strokeWidth="1.4" strokeLinecap="round"><animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/></line>
          <line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5" stroke={red} strokeWidth="1.4" strokeLinecap="round"><animate attributeName="opacity" values="1;0.3;1" dur="2s" begin="0.4s" repeatCount="indefinite"/></line>
        </g>
        <g transform="translate(84,58)">
          <rect x="-7" y="0" width="14" height="10" rx="1.5" fill={gold} opacity="0.85"><animate attributeName="opacity" values="0.85;0.5;0.85" dur="2.5s" repeatCount="indefinite"/></rect>
          <path d="M-4,-1 Q-4,-6 0,-6 Q4,-6 4,-1" fill="none" stroke={gold} strokeWidth="1.5" opacity="0.9"/>
          <circle cx="0" cy="5" r="1.8" fill={dark ? "#0D1A28" : "white"} opacity="0.8"/>
        </g>
        <g transform="translate(84,16)" opacity="0.7">
          <circle cx="0" cy="0" r="6" fill="none" stroke={blueL} strokeWidth="1.2"/>
          <line x1="4" y1="4" x2="7" y2="7" stroke={blueL} strokeWidth="1.5" strokeLinecap="round"/>
          <animate attributeName="opacity" values="0.7;1;0.7" dur="3s" repeatCount="indefinite"/>
        </g>
      </g>
    </svg>
  );
}

/* ─── AnticorrupcionCard ─────────────────────────────────────────────────── */
export function AnticorrupcionCard({ ckan, dark }) {
  const { loading: ckanLoading, data: ckanData } = ckan;
  const color  = "#3B6CB7";
  const lbl    = dark ? "#A0C0D8" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";
  const BU = import.meta.env?.VITE_BACKEND_URL || "http://localhost:3001";

  const [acCount,    setAcCount]    = useState(null);
  const [acDatasets, setAcDatasets] = useState([]);
  const [acLoading,  setAcLoading]  = useState(true);

  useEffect(() => {
    if (ckanLoading) return;
    let cancelled = false;
    const fetchAC = async () => {
      setAcLoading(true);
      try {
        const res = await fetch(`${BU}/api/portal/search?fq=groups:anticorrupcion&rows=4&sort=metadata_modified+desc`, { signal: AbortSignal.timeout(10000) });
        if (!res.ok) throw new Error("no ac");
        const json = await res.json();
        if (cancelled) return;
        setAcCount(json.total ?? null);
        setAcDatasets((json.results || []).map(d => ({ title: d.title, org: d.org || "—", modified: d.modified, url: d.url || "https://datosabiertos.presidencia.gob.ec/group/anticorrupcion", format: d.format || "—" })));
      } catch (_) {
        if (cancelled) return;
        const acGroup = (ckanData?.groups || []).find(g => (g.name || "").toLowerCase().includes("anticorrup"));
        setAcCount(acGroup?.count ?? null);
        setAcDatasets([]);
      } finally {
        if (!cancelled) setAcLoading(false);
      }
    };
    fetchAC();
    return () => { cancelled = true; };
  }, [ckanLoading, BU]);

  return (
    <PortalCard dark={dark} title="Datos Anticorrupción" href="https://datosabiertos.presidencia.gob.ec/group/anticorrupcion">
      {/* Stat arriba — igual que BigStat en EnvDataCard */}
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 28, fontWeight: 900, color, lineHeight: 1 }}>
          {acLoading
            ? <div style={{ width: 44, height: 24, borderRadius: 4, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
            : <span>{acCount != null ? acCount.toLocaleString("es-EC") : "—"}</span>}
        </div>
        <div style={{ fontSize: 13, fontWeight: 600, color: lbl }}>Datos Publicados</div>
      </div>

      {/* SVG izquierda + publicaciones derecha — idéntico a EnvDataCard */}
      <div style={{ display: "flex", gap: 8, alignItems: "stretch", flex: 1, marginTop: 4 }}>
        <div style={{ width: 95, flexShrink: 0 }}>
          <AnticorrupcionScene dark={dark} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: lbl, marginBottom: 1 }}>Últimas publicaciones</div>
          {(acLoading || ckanLoading) && [1, 2, 3].map(i => (
            <div key={i} style={{ padding: "5px 7px", borderRadius: 6, background: rowBg, border: `1px solid ${rowBdr}`, display: "flex", flexDirection: "column", gap: 3 }}>
              <Skel w="85%" h={9} dark={dark}/><Skel w="55%" h={7} dark={dark}/>
            </div>
          ))}
          {!acLoading && !ckanLoading && acDatasets.slice(0, 3).map((d, i) => (
            <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
              style={{ padding: "5px 7px", borderRadius: 6, background: rowBg, border: `1px solid ${rowBdr}`, textDecoration: "none", display: "flex", flexDirection: "column", gap: 2, transition: "background .12s" }}
              onMouseEnter={e => e.currentTarget.style.background = dark ? "rgba(59,108,183,.15)" : "rgba(59,108,183,.08)"}
              onMouseLeave={e => e.currentTarget.style.background = rowBg}>
              <div style={{ fontSize: 9, fontWeight: 700, color: dark ? "#C0D8F0" : "#1A2438", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={d.title}>{d.title}</div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <span style={{ fontSize: 8, color: lbl, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{expandOrg(d.org)}</span>
                <span style={{ fontSize: 7, color: dark ? "#4A6A80" : "#8AAAB8", flexShrink: 0 }}>{d.modified}</span>
              </div>
            </a>
          ))}
          {!acLoading && !ckanLoading && acDatasets.length === 0 && (
            <a href="https://datosabiertos.presidencia.gob.ec/group/anticorrupcion" target="_blank" rel="noopener noreferrer"
              style={{ padding: "6px 8px", borderRadius: 6, background: rowBg, border: `1px solid ${color}44`, textDecoration: "none", textAlign: "center", fontSize: 9, color, fontWeight: 600, flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              Ver Datos Anticorrupción →
            </a>
          )}
        </div>
      </div>
    </PortalCard>
  );
}

/* ─── CKANGroupsCard ─────────────────────────────────────────────────────── */
export function CKANGroupsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const [hov,  setHov]  = useState(null);
  const [page, setPage] = useState(0);
  const PAGE_SIZE  = 9;
  const allGroups  = data?.groups || [];
  const totalPages = Math.ceil(allGroups.length / PAGE_SIZE);
  const groups     = allGroups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const maxC       = allGroups[0]?.count || 1;
  useEffect(() => { setPage(0); }, [data]);
  const arrowActive   = dark ? "#4A9ACA" : "#1A4A8A";
  const arrowDisabled = dark ? "#2A3E58" : "#B0C8DC";
  return (
    <PortalCard dark={dark} title="Conjunto de Datos por Temática" href={PORTAL_SECTION_LINKS.groups}>
      {loading && [85,72,62,55,48,40,34,26,18].map((w, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Skel w="35%" h={8} dark={dark}/>
          <div style={{ flex: 1, height: 9, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s ease-in-out infinite" }}/>
          <Skel w="14px" h={8} dark={dark}/>
        </div>
      ))}
      {error && <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}><div style={{ fontSize:11, fontWeight:600, color:lblClr }}>API no disponible</div></div>}
      {!loading && !error && (
        <>
          {groups.map((g, i) => {
            const isH  = hov === g.name;
            const barC = BAR_COLORS_MAIN[(page * PAGE_SIZE + i) % BAR_COLORS_MAIN.length];
            const displayName = g.name.length > 16 ? g.name.slice(0, 16) + "…" : g.name;
            return (
              <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 5 }}
                onMouseEnter={() => setHov(g.name)} onMouseLeave={() => setHov(null)} title={g.name}>
                <div style={{ width: 90, fontSize: 9, color: isH ? barC : lblClr, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0, fontWeight: isH ? 600 : 400, transition: "color .12s", fontFamily: "'Outfit',sans-serif" }}>{displayName}</div>
                <div style={{ flex: 1, height: 9, background: barBg, borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(g.count / maxC) * 100}%`, background: barC, borderRadius: 3, opacity: isH ? 1 : 0.75, transition: "opacity .12s,width .5s" }}/>
                </div>
                <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, fontWeight: 700, color: isH ? barC : numClr, width: 24, textAlign: "right", flexShrink: 0, transition: "color .12s" }}>{g.count}</div>
              </div>
            );
          })}
          {totalPages > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 5, borderTop: `1px solid ${dark ? "#1E3048" : "#D8E8F4"}` }}>
              <button onClick={() => setPage(p => Math.max(0, p-1))} disabled={page===0}
                style={{ background: page===0?"transparent":(dark?"rgba(74,154,202,.18)":"rgba(26,74,138,.1)"), border:`1.5px solid ${page===0?arrowDisabled:arrowActive}`, borderRadius:6, padding:"3px 10px", cursor:page===0?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all .15s" }}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M6 1.5 L2.5 4.5 L6 7.5" stroke={page===0?arrowDisabled:arrowActive} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <span style={{ fontSize:9, fontWeight:700, color:dark?"#5A8AAA":"#3A5A9A", fontFamily:"'JetBrains Mono',monospace" }}>{page+1} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages-1, p+1))} disabled={page>=totalPages-1}
                style={{ background: page>=totalPages-1?"transparent":(dark?"rgba(74,154,202,.18)":"rgba(26,74,138,.1)"), border:`1.5px solid ${page>=totalPages-1?arrowDisabled:arrowActive}`, borderRadius:6, padding:"3px 10px", cursor:page>=totalPages-1?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all .15s" }}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M3 1.5 L6.5 4.5 L3 7.5" stroke={page>=totalPages-1?arrowDisabled:arrowActive} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          )}
        </>
      )}
    </PortalCard>
  );
}

/* ─── CKANOrgsCard ───────────────────────────────────────────────────────── */
export function CKANOrgsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const [hov, setHov] = useState(null);
  const orgs = (data?.orgs || []).slice(0, 10);
  const maxC = orgs[0]?.count || 1;
  return (
    <PortalCard dark={dark} title="Top Instituciones Publicadoras" href={PORTAL_SECTION_LINKS.orgs}>
      {loading && [90,82,74,66,58,50,42,34,26,18].map((w, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Skel w="10px" h={9} dark={dark}/><Skel w="34%" h={9} dark={dark}/>
          <div style={{ flex:1, height:10, borderRadius:3, background:dark?"#1E3048":"#D8E8F4", animation:"ckPulse 1.4s infinite" }}/>
          <Skel w="22px" h={9} dark={dark}/>
        </div>
      ))}
      {error && <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}><div style={{ fontSize:11, fontWeight:600, color:lblClr }}>API no disponible</div></div>}
      {!loading && !error && orgs.map((o, i) => {
        const isH  = hov === o.name;
        const barC = BAR_COLORS_MAIN[i % BAR_COLORS_MAIN.length];
        const displayName = o.name.length > 20 ? o.name.slice(0,20)+"…" : o.name;
        return (
          <div key={o.name} style={{ display:"flex", alignItems:"center", gap:5 }}
            onMouseEnter={() => setHov(o.name)} onMouseLeave={() => setHov(null)} title={o.name}>
            <div style={{ width:14, fontSize:8, fontWeight:800, color:isH?barC:(dark?"#3A5878":"#9AAABB"), textAlign:"right", flexShrink:0, fontFamily:"'JetBrains Mono',monospace", lineHeight:1 }}>{i+1}</div>
            <div style={{ width:82, fontSize:9, fontWeight:isH?600:400, color:isH?barC:lblClr, textAlign:"right", flexShrink:0, transition:"color .12s", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontFamily:"'Outfit',sans-serif" }}>{displayName}</div>
            <div style={{ flex:1, height:10, background:barBg, borderRadius:3, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${(o.count/maxC)*100}%`, background:barC, borderRadius:3, opacity:isH?1:0.75, transition:"opacity .12s,width .6s" }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:10, fontWeight:800, color:isH?barC:numClr, width:28, textAlign:"right", flexShrink:0, transition:"color .12s" }}>{o.count}</div>
          </div>
        );
      })}
    </PortalCard>
  );
}

/* ─── CKANRecentCard ─────────────────────────────────────────────────────── */
export function CKANRecentCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";
  const seenT = new Set();
  const recent = (data?.recent || []).filter(d => {
    const key = (d.title||"").toLowerCase().trim();
    if (!key || seenT.has(key)) return false;
    seenT.add(key); return true;
  }).slice(0, 3);
  const LiveBadge = () => (
    <div style={{ display:"flex", alignItems:"center", gap:4, background:dark?"#0D2318":"#E6F9F0", borderRadius:20, padding:"2px 7px" }}>
      <div style={{ width:6, height:6, borderRadius:"50%", background:"#4EB2AE", boxShadow:"0 0 0 3px rgba(78,178,174,.2)", animation:"livePing 2s infinite" }}/>
    </div>
  );
  return (
    <PortalCard dark={dark} title="Últimas publicaciones" badge={<LiveBadge/>} href={PORTAL_SECTION_LINKS.recent}>
      {loading && [1,2,3].map(i => (
        <div key={i} style={{ padding:"8px 10px", borderRadius:8, background:rowBg, border:`1px solid ${rowBdr}`, display:"flex", flexDirection:"column", gap:5 }}>
          <Skel w="78%" h={10} dark={dark}/><Skel w="48%" h={8} dark={dark}/>
        </div>
      ))}
      {error && <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}><div style={{ fontSize:11, fontWeight:600, color:lblClr }}>API no disponible</div></div>}
      {!loading && !error && recent.map((d, i) => (
        <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
          style={{ padding:"7px 10px", borderRadius:8, background:rowBg, border:`1px solid ${rowBdr}`, textDecoration:"none", display:"flex", flexDirection:"column", gap:4, transition:"background .15s" }}
          onMouseEnter={e => e.currentTarget.style.background = dark?"rgba(59,108,183,.12)":"rgba(59,108,183,.07)"}
          onMouseLeave={e => e.currentTarget.style.background = rowBg}>
          <div style={{ fontSize:11, fontWeight:700, color:dark?"#C0D8F0":"#1A2438", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", lineHeight:1.3 }} title={d.title}>{d.title}</div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            <span style={{ fontSize:10, fontWeight:500, color:lblClr, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flex:1 }}>{expandOrg(d.org)}</span>
            <span style={{ fontSize:9, fontWeight:500, color:dark?"#4A6A80":"#8AAAB8", flexShrink:0 }}>{d.modified}</span>
            {d.format && d.format!=="—" && <span style={{ fontSize:9, fontWeight:700, color:"#3B8FA8", background:dark?"#0D2030":"#E0F2F8", borderRadius:4, padding:"1px 5px", flexShrink:0 }}>{d.format}</span>}
          </div>
        </a>
      ))}
      {!loading && !error && data?.total != null && (
        <div style={{ fontSize:10, fontWeight:500, color:dark?"#3A5A70":"#8AAAB8", textAlign:"right", marginTop:"auto" }}>
          {data.total.toLocaleString("es-EC")} conjuntos totales
        </div>
      )}
    </PortalCard>
  );
}