import { useState, useEffect } from "react";
import { PORTAL_URL, BACKEND_URL, PORTAL_SECTION_LINKS } from "./constants";
import "./portalCards.css";

// ════════════════════════════════════════════════════════════════════════════════
//  useCKANData
// ════════════════════════════════════════════════════════════════════════════════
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
          total: json.summary?.datasets ?? null,
          orgs_total,
          groups_total: json.summary?.groups ?? null,
          recent: (json.recent_datasets || []).map(d => ({ title: d.title, org: d.org || "—", modified: d.modified, resources: d.resources || 0, url: d.url || PORTAL_URL + "/dataset", format: d.format || "—" })),
          groups: (json.groups_chart || []).map(g => ({ name: g.name, count: g.count })),
          orgs: (json.top_orgs || []).map(o => ({ name: o.name, count: o.count })),
          formats: json.formats || [],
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

// ════════════════════════════════════════════════════════════════════════════════
//  Skel
// ════════════════════════════════════════════════════════════════════════════════
export function Skel({ w = "100%", h = 10 }) {
  return <div className="skel" style={{ height: h, width: w }} />;
}

// ════════════════════════════════════════════════════════════════════════════════
//  AnimArrow
// ════════════════════════════════════════════════════════════════════════════════
function AnimArrow({ color }) {
  return (
    <span className="anim-arrow">
      <svg width="7" height="7" viewBox="0 0 12 12" fill="none">
        <path d="M1.5 10.5 L10.5 1.5 M5.5 1.5 L10.5 1.5 L10.5 6.5"
          stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <animate attributeName="stroke-opacity" values="1;0.25;1" dur="1.6s" repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate"
            values="0,0;1.8,-1.8;0,0" dur="1.6s" repeatCount="indefinite"
            calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" />
        </path>
      </svg>
    </span>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  PortalCard
// ════════════════════════════════════════════════════════════════════════════════
export function PortalCard({ dark, children, title, badge, href }) {
  const arrowClr = dark ? "#4A9ACA" : "#0C2E82";
  return (
    <div className="portal-card">
      <div className="portal-card__dots" />
      <div className="portal-card__header">
        {href
          ? <a href={href} target="_blank" rel="noopener noreferrer" className="portal-card__title">
              {title}<AnimArrow color={arrowClr} />
            </a>
          : <div className="portal-card__title">{title}</div>
        }
        {badge}
      </div>
      <div className="portal-card__body">{children}</div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  SpecialtyCard
// ════════════════════════════════════════════════════════════════════════════════
export function SpecialtyCard({ dark, color = "#3B6CB7", title, badge, children, href }) {
  const arrowClr = dark ? "#4A9ACA" : "#0C2E82";
  return (
    <div className="specialty-card" style={{ border: `1.5px solid ${color}44` }}>
      <div className="specialty-card__dots"
        style={{ backgroundImage: `radial-gradient(circle,${color}12 1.2px,transparent 1.2px)` }} />
      <div className="specialty-card__accent-bar"
        style={{ background: `linear-gradient(to right,${color},${color}66)` }} />
      <div className="specialty-card__header">
        {href
          ? <a href={href} target="_blank" rel="noopener noreferrer" className="specialty-card__title">
              {title}<AnimArrow color={arrowClr} />
            </a>
          : <div className="specialty-card__title">{title}</div>
        }
        {badge}
      </div>
      <div className="specialty-card__body">{children}</div>
    </div>
  );
}

export const BAR_COLORS_MAIN = ["#3B6CB7", "#4E7AB2", "#3B8FA8", "#5B7FA6", "#2A5A9A", "#4EB2AE", "#6A8FB8"];

// ════════════════════════════════════════════════════════════════════════════════
//  Icon components (SVG animated — kept as-is, no CSS needed for SVG internals)
// ════════════════════════════════════════════════════════════════════════════════
export function IconDatasets({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <ellipse cx="12" cy="19" rx="8" ry="2.8" fill={color} opacity="0.2" />
      <ellipse cx="12" cy="19" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.5" />
      <path d="M4,19 L4,21" stroke={color} strokeWidth="1.2" opacity="0.35" />
      <path d="M20,19 L20,21" stroke={color} strokeWidth="1.2" opacity="0.35" />
      <g><animateTransform attributeName="transform" type="translate" values="0,0;0,-2;0,0" dur="2.2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" />
        <ellipse cx="12" cy="13" rx="8" ry="2.8" fill={color} opacity="0.4" />
        <ellipse cx="12" cy="13" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.7" />
        <path d="M4,13 L4,19" stroke={color} strokeWidth="1.2" opacity="0.3" />
        <path d="M20,13 L20,19" stroke={color} strokeWidth="1.2" opacity="0.3" />
      </g>
      <g><animateTransform attributeName="transform" type="translate" values="0,0;0,-4;0,0" dur="2.2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" />
        <ellipse cx="12" cy="7" rx="8" ry="2.8" fill={color} opacity="0.75" />
        <ellipse cx="12" cy="7" rx="8" ry="2.8" stroke={color} strokeWidth="1.3" fill="none" />
        <circle cx="9" cy="7" r="0.9" fill="white" opacity="0.6" />
        <circle cx="12" cy="7" r="0.9" fill="white" opacity="0.6" />
        <circle cx="15" cy="7" r="0.9" fill="white" opacity="0.6" />
      </g>
    </svg>
  );
}

export function IconOrg({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <rect x="3" y="10" width="18" height="13" rx="1" fill={color} opacity="0.18" />
      <rect x="3" y="10" width="18" height="13" rx="1" stroke={color} strokeWidth="1.3" fill="none" opacity="0.65" />
      <path d="M1.5 11 L12 3.5 L22.5 11" stroke={color} strokeWidth="1.5" strokeLinejoin="round" fill={color} fillOpacity="0.12">
        <animate attributeName="fill-opacity" values="0.12;0.3;0.12" dur="2.8s" repeatCount="indefinite" />
      </path>
      <rect x="5.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0s" repeatCount="indefinite" /></rect>
      <rect x="10.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.1s" repeatCount="indefinite" /></rect>
      <rect x="15.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="2.2s" repeatCount="indefinite" /></rect>
      <rect x="5.5" y="16.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0.7s" repeatCount="indefinite" /></rect>
      <rect x="15.5" y="16.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.8s" repeatCount="indefinite" /></rect>
      <rect x="10.5" y="17.5" width="3" height="5.5" rx="0.5" fill={color} opacity="0.55" />
      <line x1="12" y1="0.5" x2="12" y2="4" stroke={color} strokeWidth="1.1" opacity="0.85" />
      <polygon points="12,0.8 16.5,2.2 12,3.6" fill={color}>
        <animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="skewX" values="0;6;0;-6;0" dur="1.8s" repeatCount="indefinite" />
      </polygon>
    </svg>
  );
}

export function IconTag({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="10.5" stroke={color} strokeWidth="0.7" fill="none">
        <animate attributeName="r" values="10.5;13;10.5" dur="2.2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.18;0;0.18" dur="2.2s" repeatCount="indefinite" />
      </circle>
      <path d="M4 4 H12.5 L20.5 12 L12.5 20 L4 12 Z" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.4" strokeLinejoin="round">
        <animate attributeName="fill-opacity" values="0.18;0.38;0.18" dur="2.6s" repeatCount="indefinite" />
      </path>
      <circle cx="8.5" cy="8.5" r="2" fill={color} opacity="0.9">
        <animate attributeName="r" values="2;2.7;2" dur="2.2s" repeatCount="indefinite" />
      </circle>
      <line x1="12.5" y1="10" x2="17.5" y2="15" stroke={color} strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
      <line x1="10.5" y1="12" x2="14.5" y2="16" stroke={color} strokeWidth="1" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  AnticorrupcionCard
// ════════════════════════════════════════════════════════════════════════════════
function AnticorrupcionScene({ dark }) {
  // (SVG scene unchanged — pure SVG drawing, no CSS needed)
  const gold = dark ? "#D4A820" : "#C89510";
  const goldL = dark ? "#F0C830" : "#E0B020";
  const red = dark ? "#C0351A" : "#D04020";
  const blue = dark ? "#3B6CB7" : "#2A5AA0";
  const blueL = dark ? "#5A8ACA" : "#4A7ABF";
  const bg = dark ? "#0D1A28" : "#E8F2FC";
  const gray = dark ? "#253545" : "#A8C4DC";
  const shield = dark ? "#1A3058" : "#2A4A8A";
  const shieldL = dark ? "#253E6A" : "#3B6CB7";
  return (
    <svg viewBox="0 0 100 80" width="100%" height="100%" style={{ display: "block", borderRadius: 5 }}>
      <defs>
        <linearGradient id="pcbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark ? "#111E2E" : "#EBF3FC"} /><stop offset="100%" stopColor={bg} />
        </linearGradient>
        <linearGradient id="pcsh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shieldL} /><stop offset="100%" stopColor={shield} />
        </linearGradient>
        <radialGradient id="pcglow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={goldL} stopOpacity="0.35" /><stop offset="100%" stopColor={goldL} stopOpacity="0" />
        </radialGradient>
        <clipPath id="pcClip"><rect width="100" height="80" rx="5" /></clipPath>
        <filter id="pcBlur"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <g clipPath="url(#pcClip)">
        <rect width="100" height="80" fill="url(#pcbg)" />
        <circle cx="50" cy="36" r="26" fill="url(#pcglow)" filter="url(#pcBlur)">
          <animate attributeName="r" values="26;32;26" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.5;1" dur="3s" repeatCount="indefinite" />
        </circle>
        <path d="M50,8 L68,15 L68,38 Q68,54 50,62 Q32,54 32,38 L32,15 Z" fill="url(#pcsh)" stroke={blueL} strokeWidth="1.2">
          <animate attributeName="stroke-opacity" values="1;0.4;1" dur="2.5s" repeatCount="indefinite" />
        </path>
        <path d="M50,12 L65,18 L65,37 Q65,51 50,58 Q35,51 35,37 L35,18 Z" fill="none" stroke={blueL} strokeWidth="0.6" opacity="0.3" />
        <path d="M41,35 L47,42 L60,26" fill="none" stroke={goldL} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <animate attributeName="stroke-dasharray" values="0,50;50,0" dur="1.2s" fill="freeze" begin="0.2s" />
          <animate attributeName="opacity" values="1;0.5;1" dur="2.8s" repeatCount="indefinite" />
        </path>
        <g transform="translate(64,14)">
          <circle cx="0" cy="0" r="5" fill={gold} opacity="0.9"><animate attributeName="r" values="5;6;5" dur="2s" repeatCount="indefinite" /></circle>
          {[0, 72, 144, 216, 288].map((a, i) => (
            <line key={i} x1={Math.cos(a * Math.PI / 180) * 3} y1={Math.sin(a * Math.PI / 180) * 3} x2={Math.cos(a * Math.PI / 180) * 5} y2={Math.sin(a * Math.PI / 180) * 5} stroke={goldL} strokeWidth="1" opacity="0.8" />
          ))}
          <circle cx="0" cy="0" r="2" fill="white" opacity="0.9" />
        </g>
        <line x1="50" y1="63" x2="50" y2="74" stroke={gray} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="37" y1="66" x2="63" y2="66" stroke={gray} strokeWidth="1.2" strokeLinecap="round">
          <animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite" />
        </line>
        <line x1="38" y1="66" x2="38" y2="72" stroke={gray} strokeWidth="0.8"><animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite" /></line>
        <line x1="62" y1="66" x2="62" y2="72" stroke={gray} strokeWidth="0.8"><animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite" /></line>
        <path d="M33,72 Q38,75 43,72" fill="none" stroke={gold} strokeWidth="1.1" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite" /></path>
        <path d="M57,72 Q62,75 67,72" fill="none" stroke={gold} strokeWidth="1.1" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" values="0 50 66;2.5 50 66;0 50 66;-2.5 50 66;0 50 66" dur="4s" repeatCount="indefinite" /></path>
        <rect x="46" y="74" width="8" height="2" rx="1" fill={gray} />
        <g transform="translate(14,14)" opacity="0.75">
          <circle cx="0" cy="0" r="7" fill={red} opacity="0.15" stroke={red} strokeWidth="0.9" />
          <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke={red} strokeWidth="1.4" strokeLinecap="round"><animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" /></line>
          <line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5" stroke={red} strokeWidth="1.4" strokeLinecap="round"><animate attributeName="opacity" values="1;0.3;1" dur="2s" begin="0.4s" repeatCount="indefinite" /></line>
        </g>
        <g transform="translate(84,58)">
          <rect x="-7" y="0" width="14" height="10" rx="1.5" fill={gold} opacity="0.85"><animate attributeName="opacity" values="0.85;0.5;0.85" dur="2.5s" repeatCount="indefinite" /></rect>
          <path d="M-4,-1 Q-4,-6 0,-6 Q4,-6 4,-1" fill="none" stroke={gold} strokeWidth="1.5" opacity="0.9" />
          <circle cx="0" cy="5" r="1.8" fill={dark ? "#0D1A28" : "white"} opacity="0.8" />
        </g>
        <g transform="translate(84,16)" opacity="0.7">
          <circle cx="0" cy="0" r="6" fill="none" stroke={blueL} strokeWidth="1.2" />
          <line x1="4" y1="4" x2="7" y2="7" stroke={blueL} strokeWidth="1.5" strokeLinecap="round" />
          <animate attributeName="opacity" values="0.7;1;0.7" dur="3s" repeatCount="indefinite" />
        </g>
      </g>
    </svg>
  );
}

export function AnticorrupcionCard({ ckan, dark }) {
  const { loading: ckanLoading, data: ckanData } = ckan;
  const BU = import.meta.env?.VITE_BACKEND_URL || "http://localhost:3001";
  const [acCount, setAcCount] = useState(null);
  const [acDatasets, setAcDatasets] = useState([]);
  const [acLoading, setAcLoading] = useState(true);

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
      } finally { if (!cancelled) setAcLoading(false); }
    };
    fetchAC();
    return () => { cancelled = true; };
  }, [ckanLoading, BU]);

  return (
    <PortalCard dark={dark} title="Datos Anticorrupción" href="https://datosabiertos.presidencia.gob.ec/group/anticorrupcion">
      <div className="ac-card__count-row">
        <div className="ac-card__count">
          {acLoading ? <Skel w={44} h={24} /> : <span>{acCount != null ? acCount.toLocaleString("es-EC") : "—"}</span>}
        </div>
        <div className="ac-card__count-label">Datos Publicados</div>
      </div>
      <div className="ac-card__body">
        <div className="ac-card__scene"><AnticorrupcionScene dark={dark} /></div>
        <div className="ac-card__list">
          <div className="ac-card__list-title">Últimas publicaciones</div>
          {(acLoading || ckanLoading) && [1, 2, 3].map(i => (
            <div key={i} style={{ padding: "5px 7px", borderRadius: 6, background: dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)", border: `1px solid ${dark ? "#253545" : "#C8D8EC"}`, display: "flex", flexDirection: "column", gap: 3 }}>
              <Skel w="85%" h={9} /><Skel w="55%" h={7} />
            </div>
          ))}
          {!acLoading && !ckanLoading && acDatasets.slice(0, 3).map((d, i) => (
            <a key={i} href={d.url} target="_blank" rel="noopener noreferrer" className="ac-card__dataset-link">
              <div className="ac-card__dataset-title" title={d.title}>{d.title}</div>
              <div className="ac-card__dataset-meta">
                <span className="ac-card__dataset-org" title={d.org}>{d.org}</span>
                <span className="ac-card__dataset-date">{d.modified}</span>
              </div>
            </a>
          ))}
          {!acLoading && !ckanLoading && acDatasets.length === 0 && (
            <a href="https://datosabiertos.presidencia.gob.ec/group/anticorrupcion" target="_blank" rel="noopener noreferrer" className="ac-card__cta">
              Ver Datos Anticorrupción →
            </a>
          )}
        </div>
      </div>
    </PortalCard>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  CKANGroupsCard
// ════════════════════════════════════════════════════════════════════════════════
export function CKANGroupsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const [hov, setHov] = useState(null);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 9;
  const allGroups = data?.groups || [];
  const totalPages = Math.ceil(allGroups.length / PAGE_SIZE);
  const groups = allGroups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const maxC = allGroups[0]?.count || 1;
  useEffect(() => { setPage(0); }, [data]);

  return (
    <PortalCard dark={dark} title="Conjunto de Datos por Temática" href={PORTAL_SECTION_LINKS.groups}>
      {loading && [85, 72, 62, 55, 48, 40, 34, 26, 18].map((w, i) => (
        <div key={i} className="ckan-groups__row">
          <Skel w="35%" h={8} /><div style={{ flex: 1, height: 9, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s ease-in-out infinite" }} /><Skel w="14px" h={8} />
        </div>
      ))}
      {error && <div className="ckan-unavailable"><div className="ckan-unavailable__msg">API no disponible</div></div>}
      {!loading && !error && (
        <>
          {groups.map((g, i) => {
            const isH = hov === g.name;
            const barC = BAR_COLORS_MAIN[(page * PAGE_SIZE + i) % BAR_COLORS_MAIN.length];
            const displayName = g.name.length > 16 ? g.name.slice(0, 16) + "…" : g.name;
            return (
              <div key={g.name} className="ckan-groups__row"
                onMouseEnter={() => setHov(g.name)} onMouseLeave={() => setHov(null)} title={g.name}>
                <div className="ckan-groups__name" style={{ color: isH ? barC : undefined, fontWeight: isH ? 600 : 400 }}>{displayName}</div>
                <div className="ckan-groups__track">
                  <div className="ckan-groups__fill" style={{ width: `${(g.count / maxC) * 100}%`, background: barC, opacity: isH ? 1 : 0.75 }} />
                </div>
                <div className="ckan-groups__count" style={{ color: isH ? barC : undefined }}>{g.count}</div>
              </div>
            );
          })}
          {totalPages > 1 && (
            <div className="ckan-groups__pagination">
              <button className="ckan-groups__page-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M6 1.5 L2.5 4.5 L6 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <span className="ckan-groups__page-info">{page + 1} / {totalPages}</span>
              <button className="ckan-groups__page-btn" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M3 1.5 L6.5 4.5 L3 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
          )}
        </>
      )}
    </PortalCard>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  CKANOrgsCard
// ════════════════════════════════════════════════════════════════════════════════
export function CKANOrgsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const [hov, setHov] = useState(null);
  const orgs = (data?.orgs || []).slice(0, 10);
  const maxC = orgs[0]?.count || 1;

  return (
    <PortalCard dark={dark} title="Top Instituciones Publicadoras" href={PORTAL_SECTION_LINKS.orgs}>
      {loading && [90, 82, 74, 66, 58, 50, 42, 34, 26, 18].map((w, i) => (
        <div key={i} className="ckan-orgs__row">
          <Skel w="10px" h={9} /><Skel w="34%" h={9} />
          <div style={{ flex: 1, height: 10, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
          <Skel w="22px" h={9} />
        </div>
      ))}
      {error && <div className="ckan-unavailable"><div className="ckan-unavailable__msg">API no disponible</div></div>}
      {!loading && !error && orgs.map((o, i) => {
        const isH = hov === o.name;
        const barC = BAR_COLORS_MAIN[i % BAR_COLORS_MAIN.length];
        const displayName = o.name.length > 32 ? o.name.slice(0, 32) + "…" : o.name;
        return (
          <div key={o.name} className="ckan-orgs__row"
            onMouseEnter={() => setHov(o.name)} onMouseLeave={() => setHov(null)} title={o.name}>
            <div className="ckan-orgs__rank" style={{ color: isH ? barC : undefined }}>{i + 1}</div>
            <div className="ckan-orgs__name" style={{ color: isH ? barC : undefined, fontWeight: isH ? 600 : 400 }}>{displayName}</div>
            <div className="ckan-orgs__track">
              <div className="ckan-orgs__fill" style={{ width: `${(o.count / maxC) * 100}%`, background: barC, opacity: isH ? 1 : 0.75 }} />
            </div>
            <div className="ckan-orgs__count" style={{ color: isH ? barC : undefined }}>{o.count}</div>
          </div>
        );
      })}
    </PortalCard>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  CKANRecentCard
// ════════════════════════════════════════════════════════════════════════════════
export function CKANRecentCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const seenT = new Set();
  const recent = (data?.recent || []).filter(d => {
    const key = (d.title || "").toLowerCase().trim();
    if (!key || seenT.has(key)) return false;
    seenT.add(key); return true;
  }).slice(0, 3);

  const LiveBadge = () => (
    <div className="live-badge">
      <div className="live-badge__dot" />
    </div>
  );

  return (
    <PortalCard dark={dark} title="Últimas publicaciones" badge={<LiveBadge />} href={PORTAL_SECTION_LINKS.recent}>
      {loading && [1, 2, 3].map(i => (
        <div key={i} style={{ padding: "8px 10px", borderRadius: 8, background: dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)", border: `1px solid ${dark ? "#253545" : "#C8D8EC"}`, display: "flex", flexDirection: "column", gap: 5 }}>
          <Skel w="78%" h={10} /><Skel w="48%" h={8} />
        </div>
      ))}
      {error && <div className="ckan-unavailable"><div className="ckan-unavailable__msg">API no disponible</div></div>}
      {!loading && !error && recent.map((d, i) => (
        <a key={i} href={d.url} target="_blank" rel="noopener noreferrer" className="ckan-recent__item">
          <div className="ckan-recent__title" title={d.title}>{d.title}</div>
          <div className="ckan-recent__meta">
            <span className="ckan-recent__org">{d.org}</span>
            <span className="ckan-recent__date">{d.modified}</span>
            {d.format && d.format !== "—" && <span className="ckan-recent__format">{d.format}</span>}
          </div>
        </a>
      ))}
      {!loading && !error && data?.total != null && (
        <div className="ckan-recent__total">{data.total.toLocaleString("es-EC")} conjuntos totales</div>
      )}
    </PortalCard>
  );
}