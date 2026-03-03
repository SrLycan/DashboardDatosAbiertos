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

export function Skel({ w = "100%", h = 10, dark }) {
  return (
    <div style={{ height: h, width: w, borderRadius: 4, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s ease-in-out infinite" }} />
  );
}

/* ── Animated redirect arrow ── */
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
export const BAR_COLORS_WARM = ["#C0582A","#E07040","#3B6CB7","#3B8FA8","#4E7AB2","#C08030","#5B7FA6"];

/* ── Icon: stacked database layers that float upward ── */
export function IconDatasets({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      {/* Static bottom layer */}
      <ellipse cx="12" cy="19" rx="8" ry="2.8" fill={color} opacity="0.2"/>
      <ellipse cx="12" cy="19" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.5"/>
      <path d="M4,19 L4,21" stroke={color} strokeWidth="1.2" opacity="0.35"/>
      <path d="M20,19 L20,21" stroke={color} strokeWidth="1.2" opacity="0.35"/>
      {/* Mid layer floats */}
      <g>
        <animateTransform attributeName="transform" type="translate"
          values="0,0;0,-2;0,0" dur="2.2s" repeatCount="indefinite"
          calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
        <ellipse cx="12" cy="13" rx="8" ry="2.8" fill={color} opacity="0.4"/>
        <ellipse cx="12" cy="13" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.7"/>
        <path d="M4,13 L4,19" stroke={color} strokeWidth="1.2" opacity="0.3"/>
        <path d="M20,13 L20,19" stroke={color} strokeWidth="1.2" opacity="0.3"/>
      </g>
      {/* Top layer floats highest */}
      <g>
        <animateTransform attributeName="transform" type="translate"
          values="0,0;0,-4;0,0" dur="2.2s" repeatCount="indefinite"
          calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
        <ellipse cx="12" cy="7" rx="8" ry="2.8" fill={color} opacity="0.75"/>
        <ellipse cx="12" cy="7" rx="8" ry="2.8" stroke={color} strokeWidth="1.3" fill="none"/>
        {/* Dots on top face */}
        <circle cx="9" cy="7" r="0.9" fill="white" opacity="0.6"/>
        <circle cx="12" cy="7" r="0.9" fill="white" opacity="0.6"/>
        <circle cx="15" cy="7" r="0.9" fill="white" opacity="0.6"/>
      </g>
    </svg>
  );
}

/* ── Icon: building with blinking windows and waving flag ── */
export function IconOrg({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      {/* Building body */}
      <rect x="3" y="10" width="18" height="13" rx="1" fill={color} opacity="0.18"/>
      <rect x="3" y="10" width="18" height="13" rx="1" stroke={color} strokeWidth="1.3" fill="none" opacity="0.65"/>
      {/* Roof */}
      <path d="M1.5 11 L12 3.5 L22.5 11" stroke={color} strokeWidth="1.5"
        strokeLinejoin="round" fill={color} fillOpacity="0.12">
        <animate attributeName="fill-opacity" values="0.12;0.3;0.12" dur="2.8s" repeatCount="indefinite"/>
      </path>
      {/* Row 1 windows */}
      <rect x="5.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}>
        <animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0s" repeatCount="indefinite"/>
      </rect>
      <rect x="10.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}>
        <animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.1s" repeatCount="indefinite"/>
      </rect>
      <rect x="15.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}>
        <animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="2.2s" repeatCount="indefinite"/>
      </rect>
      {/* Row 2 windows */}
      <rect x="5.5" y="16.5" width="3" height="2.5" rx="0.5" fill={color}>
        <animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0.7s" repeatCount="indefinite"/>
      </rect>
      <rect x="15.5" y="16.5" width="3" height="2.5" rx="0.5" fill={color}>
        <animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.8s" repeatCount="indefinite"/>
      </rect>
      {/* Door */}
      <rect x="10.5" y="17.5" width="3" height="5.5" rx="0.5" fill={color} opacity="0.55"/>
      {/* Flag */}
      <line x1="12" y1="0.5" x2="12" y2="4" stroke={color} strokeWidth="1.1" opacity="0.85"/>
      <polygon points="12,0.8 16.5,2.2 12,3.6" fill={color}>
        <animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite"/>
        <animateTransform attributeName="transform" type="skewX"
          values="0;6;0;-6;0" dur="1.8s" repeatCount="indefinite"/>
      </polygon>
    </svg>
  );
}

/* ── Icon: tag with pulsing glow and animated dot ── */
export function IconTag({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      {/* Outer pulse ring */}
      <circle cx="12" cy="12" r="10.5" stroke={color} strokeWidth="0.7" fill="none">
        <animate attributeName="r" values="10.5;13;10.5" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.18;0;0.18" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      {/* Tag body */}
      <path d="M4 4 H12.5 L20.5 12 L12.5 20 L4 12 Z"
        fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.4" strokeLinejoin="round">
        <animate attributeName="fill-opacity" values="0.18;0.38;0.18" dur="2.6s" repeatCount="indefinite"/>
      </path>
      {/* Hole dot on tag */}
      <circle cx="8.5" cy="8.5" r="2" fill={color} opacity="0.9">
        <animate attributeName="r" values="2;2.7;2" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.9;0.5;0.9" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      {/* Slash lines suggesting categories */}
      <line x1="12.5" y1="10" x2="17.5" y2="15" stroke={color} strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>
      <line x1="10.5" y1="12" x2="14.5" y2="16" stroke={color} strokeWidth="1" strokeLinecap="round" opacity="0.35"/>
    </svg>
  );
}

export function CKANSiteStatsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lbl = dark ? "#A0C0D8" : "#445566";
  const stats = [
    { label: "Conjuntos de datos", value: data?.total,       color: "#f0850b", Icon: IconDatasets },
    { label: "Instituciones",      value: data?.orgs_total,  color: "#3b75cc", Icon: IconOrg },
    { label: "Grupos temáticos",   value: data?.groups_total ?? (data?.groups?.length || null), color: "#f0850b", Icon: IconTag },
  ];
  return (
    <PortalCard dark={dark} title="Estadísticas del Portal" href={PORTAL_SECTION_LINKS.stats}>
      {stats.map(s => (
        <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 4, height: 44, borderRadius: 2, background: s.color, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 22, fontWeight: 900, color: s.color, lineHeight: 1 }}>
              {loading
                ? <div style={{ width: 56, height: 20, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
                : error
                  ? <span style={{ fontSize: 16 }}>—</span>
                  : <span>{s.value?.toLocaleString("es-EC") ?? "—"}</span>
              }
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, color: lbl, marginTop: 2 }}>{s.label}</div>
          </div>
          <s.Icon color={s.color} size={28} />
        </div>
      ))}
      {!loading && !error && data?.total && (
        <div style={{ fontSize: 10, fontWeight: 500, color: dark ? "#4A6A80" : "#7A9AB8", textAlign: "center", marginTop: "auto", paddingTop: 6, borderTop: `1px solid ${dark ? "#1E3048" : "#D8E8F4"}` }}>
          Actualizado: {new Date().toLocaleDateString("es-EC")}
        </div>
      )}
    </PortalCard>
  );
}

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
      {error && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, textAlign: "center" }}>
          <div style={{ fontSize: 22 }}>🔌</div>
          <div style={{ fontSize: 10, color: lblClr, lineHeight: 1.5 }}>API no disponible</div>
          <a href={PORTAL_URL + "/group"} target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 10, color: "#3B6CB7", textDecoration: "none", background: dark ? "#162848" : "#EAF2FC", borderRadius: 6, padding: "4px 10px", border: `1px solid ${dark ? "#253545" : "#C8DDF4"}` }}>
            Ver grupos ↗
          </a>
        </div>
      )}
      {!loading && !error && (
        <>
          {groups.map((g, i) => {
            const isH  = hov === g.name;
            const barC = BAR_COLORS_MAIN[(page * PAGE_SIZE + i) % BAR_COLORS_MAIN.length];
            const displayName = g.name.length > 16 ? g.name.slice(0, 16) + "…" : g.name;
            return (
              <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 5 }}
                onMouseEnter={() => setHov(g.name)} onMouseLeave={() => setHov(null)} title={g.name}>
                <div style={{ width: 90, fontSize: 9, color: isH ? barC : lblClr, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0, fontWeight: isH ? 600 : 400, transition: "color .12s", fontFamily: "'Outfit',sans-serif" }}>
                  {displayName}
                </div>
                <div style={{ flex: 1, height: 9, background: barBg, borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(g.count / maxC) * 100}%`, background: barC, borderRadius: 3, opacity: isH ? 1 : 0.75, transition: "opacity .12s,width .5s" }}/>
                </div>
                <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, fontWeight: 700, color: isH ? barC : numClr, width: 24, textAlign: "right", flexShrink: 0, transition: "color .12s" }}>
                  {g.count}
                </div>
              </div>
            );
          })}

          {totalPages > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 5, borderTop: `1px solid ${dark ? "#1E3048" : "#D8E8F4"}` }}>
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                style={{ background: page === 0 ? "transparent" : (dark ? "rgba(74,154,202,.18)" : "rgba(26,74,138,.1)"), border: `1.5px solid ${page === 0 ? arrowDisabled : arrowActive}`, borderRadius: 6, padding: "3px 10px", cursor: page === 0 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                  <path d="M6 1.5 L2.5 4.5 L6 7.5" stroke={page === 0 ? arrowDisabled : arrowActive} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              <span style={{ fontSize: 9, fontWeight: 700, color: dark ? "#5A8AAA" : "#3A5A9A", fontFamily: "'JetBrains Mono',monospace" }}>
                {page + 1} / {totalPages}
              </span>

              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                style={{ background: page >= totalPages - 1 ? "transparent" : (dark ? "rgba(74,154,202,.18)" : "rgba(26,74,138,.1)"), border: `1.5px solid ${page >= totalPages - 1 ? arrowDisabled : arrowActive}`, borderRadius: 6, padding: "3px 10px", cursor: page >= totalPages - 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                  <path d="M3 1.5 L6.5 4.5 L3 7.5" stroke={page >= totalPages - 1 ? arrowDisabled : arrowActive} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          )}
        </>
      )}
    </PortalCard>
  );
}

export function CKANOrgsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const [hov, setHov] = useState(null);
  // Top 10
  const orgs = (data?.orgs || []).slice(0, 10);
  const maxC = orgs[0]?.count || 1;
  return (
    <PortalCard dark={dark} title="Top Instituciones Publicadoras" href={PORTAL_SECTION_LINKS.orgs}>
      {loading && [90,82,74,66,58,50,42,34,26,18].map((w, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Skel w="10px" h={9} dark={dark}/>
          <Skel w="34%" h={9} dark={dark}/>
          <div style={{ flex: 1, height: 10, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }}/>
          <Skel w="22px" h={9} dark={dark}/>
        </div>
      ))}
      {error && (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: lblClr }}>Backend no disponible</div>
        </div>
      )}
      {!loading && !error && orgs.map((o, i) => {
        const isH  = hov === o.name;
        const barC = BAR_COLORS_MAIN[i % BAR_COLORS_MAIN.length];
        const displayName = o.name.length > 20 ? o.name.slice(0, 20) + "…" : o.name;
        return (
          <div key={o.name} style={{ display: "flex", alignItems: "center", gap: 5 }}
            onMouseEnter={() => setHov(o.name)} onMouseLeave={() => setHov(null)} title={o.name}>
            {/* Ranking number */}
            <div style={{ width: 14, fontSize: 8, fontWeight: 800, color: isH ? barC : (dark ? "#3A5878" : "#9AAABB"), textAlign: "right", flexShrink: 0, fontFamily: "'JetBrains Mono',monospace", lineHeight: 1 }}>
              {i + 1}
            </div>
            <div style={{ width: 82, fontSize: 9, fontWeight: isH ? 600 : 400, color: isH ? barC : lblClr, textAlign: "right", flexShrink: 0, transition: "color .12s", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "'Outfit',sans-serif" }}>
              {displayName}
            </div>
            <div style={{ flex: 1, height: 10, background: barBg, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(o.count / maxC) * 100}%`, background: barC, borderRadius: 3, opacity: isH ? 1 : 0.75, transition: "opacity .12s,width .6s" }}/>
            </div>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, fontWeight: 800, color: isH ? barC : numClr, width: 28, textAlign: "right", flexShrink: 0, transition: "color .12s" }}>
              {o.count}
            </div>
          </div>
        );
      })}
    </PortalCard>
  );
}

export function CKANRecentCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";
  const seenT = new Set();
  const recent = (data?.recent || []).filter(d => {
    const key = (d.title || "").toLowerCase().trim();
    if (!key || seenT.has(key)) return false;
    seenT.add(key); return true;
  }).slice(0, 3);

  const LiveBadge = () => (
    <div style={{ display: "flex", alignItems: "center", gap: 4, background: dark ? "#0D2318" : "#E6F9F0", borderRadius: 20, padding: "2px 7px" }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#4EB2AE", boxShadow: "0 0 0 3px rgba(78,178,174,.2)", animation: "livePing 2s infinite" }} />
    </div>
  );

  return (
    <PortalCard dark={dark} title="Últimas publicaciones" badge={<LiveBadge />} href={PORTAL_SECTION_LINKS.recent}>
      {loading && [1,2,3].map(i => (
        <div key={i} style={{ padding: "8px 10px", borderRadius: 8, background: rowBg, border: `1px solid ${rowBdr}`, display: "flex", flexDirection: "column", gap: 5 }}>
          <Skel w="78%" h={10} dark={dark}/><Skel w="48%" h={8} dark={dark}/>
        </div>
      ))}
      {error && (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: lblClr }}>Backend no disponible</div>
        </div>
      )}
      {!loading && !error && recent.map((d, i) => (
        <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
          style={{ padding: "7px 10px", borderRadius: 8, background: rowBg, border: `1px solid ${rowBdr}`, textDecoration: "none", display: "flex", flexDirection: "column", gap: 4, transition: "background .15s" }}
          onMouseEnter={e => e.currentTarget.style.background = dark ? "rgba(59,108,183,.12)" : "rgba(59,108,183,.07)"}
          onMouseLeave={e => e.currentTarget.style.background = rowBg}>
          <div style={{ fontSize: 11, fontWeight: 700, color: dark ? "#C0D8F0" : "#1A2438", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", lineHeight: 1.3 }} title={d.title}>{d.title}</div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 10, fontWeight: 500, color: lblClr, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{d.org}</span>
            <span style={{ fontSize: 9, fontWeight: 500, color: dark ? "#4A6A80" : "#8AAAB8", flexShrink: 0 }}>{d.modified}</span>
            {d.format && d.format !== "—" && (
              <span style={{ fontSize: 9, fontWeight: 700, color: "#3B8FA8", background: dark ? "#0D2030" : "#E0F2F8", borderRadius: 4, padding: "1px 5px", flexShrink: 0 }}>{d.format}</span>
            )}
          </div>
        </a>
      ))}
      {!loading && !error && data?.total != null && (
        <div style={{ fontSize: 10, fontWeight: 500, color: dark ? "#3A5A70" : "#8AAAB8", textAlign: "right", marginTop: "auto" }}>
          {data.total.toLocaleString("es-EC")} conjuntos totales
        </div>
      )}
    </PortalCard>
  );
}