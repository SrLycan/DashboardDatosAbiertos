import { useState, useEffect, useMemo } from "react";
import { PORTAL_URL, BACKEND_URL, PORTAL_SECTION_LINKS } from "./constants";

// ─── useCKANData hook ─────────────────────────────────────────────────────────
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

// ─── Shared UI primitives ─────────────────────────────────────────────────────
export function Skel({ w = "100%", h = 10, dark }) {
  return <div style={{ height: h, width: w, borderRadius: 4, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s ease-in-out infinite" }} />;
}

export function PortalCard({ dark, children, title, badge, href }) {
  const bg  = dark ? "linear-gradient(145deg,#142030,#1A2A3E)" : "linear-gradient(145deg,#EDF4FD,#DAEBf8)";
  const bdr = dark ? "#2A3E58" : "#AACCE0";
  const dot = dark ? "#2A3E58" : "#A0C4DC";
  const ttl = dark ? "#D0E8F8" : "#0E1E30";
  return (
    <div style={{ background: bg, border: `1.5px solid ${bdr}`, borderRadius: 14, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8, position: "relative", overflow: "hidden", minHeight: 200 }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle,${dot}33 1.2px,transparent 1.2px)`, backgroundSize: "16px 16px", pointerEvents: "none", opacity: .6 }} />
      <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {href
          ? <a href={href} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, fontWeight: 800, color: ttl, textDecoration: "none", letterSpacing: .1, display: "flex", alignItems: "center", gap: 5 }}>
              {title} <span style={{ fontSize: 9, opacity: .6 }}>↗</span>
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
  const bg  = dark ? `linear-gradient(145deg,#12202E,#1A2A3C)` : `linear-gradient(145deg,#EBF3FC,#D8EAF7)`;
  const bdr = dark ? color + "55" : color + "44";
  const ttl = dark ? "#D0E4F8" : "#1A2438";
  return (
    <div style={{ background: bg, border: `1.5px solid ${bdr}`, borderRadius: 14, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10, position: "relative", overflow: "hidden", minHeight: 260 }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle,${color}12 1.2px,transparent 1.2px)`, backgroundSize: "18px 18px", pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(to right,${color},${color}66)`, borderRadius: "14px 14px 0 0" }} />
      <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {href
          ? <a href={href} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, fontWeight: 800, color: ttl, textDecoration: "none", display: "flex", alignItems: "center", gap: 5, letterSpacing: .2 }}>
              {title} <span style={{ fontSize: 9, opacity: .55 }}>↗</span>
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

// ─── BAR_COLORS palette (azules-tomates coordinados) ──────────────────────────
export const BAR_COLORS_MAIN  = ["#3B6CB7","#4E7AB2","#3B8FA8","#5B7FA6","#2A5A9A","#4EB2AE","#6A8FB8"];
export const BAR_COLORS_WARM  = ["#C0582A","#E07040","#3B6CB7","#3B8FA8","#4E7AB2","#C08030","#5B7FA6"];

// ─── SVG Icons ─────────────────────────────────────────────────────────────────
export function IconDatasets({ color, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <rect x={3}  y={3}  width={8} height={8} rx={1.5} fill={color} opacity={0.9}/>
      <rect x={13} y={3}  width={8} height={8} rx={1.5} fill={color} opacity={0.65}/>
      <rect x={3}  y={13} width={8} height={8} rx={1.5} fill={color} opacity={0.65}/>
      <rect x={13} y={13} width={8} height={8} rx={1.5} fill={color} opacity={0.4}/>
    </svg>
  );
}
export function IconOrg({ color, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <rect x={2} y={10} width={20} height={12} rx={1.5} fill={color} opacity={0.3}/>
      <rect x={4} y={10} width={16} height={2} rx={1} fill={color} opacity={0.7}/>
      <rect x={9} y={4}  width={6}  height={6} rx={1.5} fill={color} opacity={0.9}/>
      <rect x={5} y={13} width={3}  height={4} rx={.5} fill={color} opacity={0.8}/>
      <rect x={10}y={13} width={4}  height={4} rx={.5} fill={color} opacity={0.8}/>
      <rect x={16}y={13} width={3}  height={4} rx={.5} fill={color} opacity={0.8}/>
    </svg>
  );
}
export function IconTag({ color, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <path d="M3 3 L12 3 L21 12 L12 21 L3 12 Z" fill={color} opacity={0.25}/>
      <path d="M3 3 L12 3 L21 12 L12 21 L3 12 Z" stroke={color} strokeWidth={1.5} fill="none" opacity={0.8}/>
      <circle cx={8} cy={8} r={2} fill={color} opacity={0.9}/>
    </svg>
  );
}

// ─── CKANSiteStatsCard ────────────────────────────────────────────────────────
export function CKANSiteStatsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lbl = dark ? "#A0C0D8" : "#445566";
  const stats = [
    { label: "Conjuntos de datos", value: data?.total,       color: "#3B6CB7", Icon: IconDatasets },
    { label: "Instituciones",      value: data?.orgs_total,  color: "#3B8FA8", Icon: IconOrg },
    { label: "Grupos temáticos",   value: data?.groups_total ?? (data?.groups?.length || null), color: "#5B7FA6", Icon: IconTag },
  ];
  return (
    <PortalCard dark={dark} title="Estadísticas del Portal" href={PORTAL_SECTION_LINKS.stats}>
      {stats.map(s => (
        <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 4, height: 40, borderRadius: 2, background: s.color, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 22, fontWeight: 900, color: s.color, lineHeight: 1 }}>
              {loading
                ? <div style={{ width: 56, height: 20, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
                : error ? <span style={{ fontSize: 16 }}>—</span>
                : <span>{s.value?.toLocaleString("es-EC") ?? "—"}</span>}
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, color: lbl, marginTop: 2 }}>{s.label}</div>
          </div>
          <s.Icon color={s.color} size={24} />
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

// ─── CKANGroupsCard ───────────────────────────────────────────────────────────
// Groups loaded directly — no popular-views fallback
export function CKANGroupsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const [hov, setHov] = useState(null);

  const groups = (data?.groups || []).slice(0, 8);
  const maxC   = groups[0]?.count || 1;

  return (
    <PortalCard dark={dark} title="Grupos de Datos por Temática" href={PORTAL_SECTION_LINKS.groups}>
      {loading && [85, 70, 55, 45, 35, 25, 18, 12].map((w, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Skel w="35%" h={8} dark={dark} />
          <div style={{ flex: 1, height: 9, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s ease-in-out infinite" }} />
          <Skel w="14px" h={8} dark={dark} />
        </div>
      ))}
      {error && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, textAlign: "center" }}>
          <div style={{ fontSize: 22 }}>🔌</div>
          <div style={{ fontSize: 10, color: lblClr, lineHeight: 1.5 }}>API no disponible</div>
          <a href={PORTAL_URL + "/group"} target="_blank" rel="noopener noreferrer" style={{ fontSize: 10, color: "#3B6CB7", textDecoration: "none", background: dark ? "#162848" : "#EAF2FC", borderRadius: 6, padding: "4px 10px", border: `1px solid ${dark ? "#253545" : "#C8DDF4"}` }}>Ver grupos ↗</a>
        </div>
      )}
      {!loading && !error && groups.map((g, i) => {
        const isH  = hov === g.name;
        const barC = BAR_COLORS_MAIN[i % BAR_COLORS_MAIN.length];
        const displayName = g.name.length > 16 ? g.name.slice(0, 16) + "…" : g.name;
        return (
          <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 5 }}
            onMouseEnter={() => setHov(g.name)} onMouseLeave={() => setHov(null)} title={g.name}>
            <div style={{ width: 90, fontSize: 9, color: isH ? barC : lblClr, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0, fontWeight: isH ? 600 : 400, transition: "color .12s", fontFamily: "'Outfit',sans-serif" }}>
              {displayName}
            </div>
            <div style={{ flex: 1, height: 9, background: barBg, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(g.count / maxC) * 100}%`, background: barC, borderRadius: 3, opacity: isH ? 1 : 0.75, transition: "opacity .12s,width .5s" }} />
            </div>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, fontWeight: 700, color: isH ? barC : numClr, width: 24, textAlign: "right", flexShrink: 0, transition: "color .12s" }}>{g.count}</div>
          </div>
        );
      })}
    </PortalCard>
  );
}

// ─── CKANOrgsCard ─────────────────────────────────────────────────────────────
export function CKANOrgsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const [hov, setHov] = useState(null);

  const orgs = data?.orgs || [];
  const maxC = orgs[0]?.count || 1;

  return (
    <PortalCard dark={dark} title="Top Instituciones Publicadoras" href={PORTAL_SECTION_LINKS.orgs}>
      {loading && [90, 75, 60, 45, 35, 25].map((w, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Skel w="38%" h={9} dark={dark} />
          <div style={{ flex: 1, height: 10, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
          <Skel w="22px" h={9} dark={dark} />
        </div>
      ))}
      {error && <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ fontSize: 11, fontWeight: 600, color: lblClr }}>Backend no disponible</div></div>}
      {!loading && !error && orgs.map((o, i) => {
        const isH  = hov === o.name;
        const barC = BAR_COLORS_MAIN[i % BAR_COLORS_MAIN.length];
        const displayName = o.name.length > 22 ? o.name.slice(0, 22) + "…" : o.name;
        return (
          <div key={o.name} style={{ display: "flex", alignItems: "center", gap: 6 }}
            onMouseEnter={() => setHov(o.name)} onMouseLeave={() => setHov(null)} title={o.name}>
            <div style={{ width: 90, fontSize: 9, fontWeight: isH ? 600 : 400, color: isH ? barC : lblClr, textAlign: "right", flexShrink: 0, transition: "color .12s", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "'Outfit',sans-serif" }}>
              {displayName}
            </div>
            <div style={{ flex: 1, height: 10, background: barBg, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(o.count / maxC) * 100}%`, background: barC, borderRadius: 3, opacity: isH ? 1 : 0.75, transition: "opacity .12s,width .6s" }} />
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

// ─── CKANRecentCard ───────────────────────────────────────────────────────────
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
      {loading && [1, 2, 3].map(i => (
        <div key={i} style={{ padding: "8px 10px", borderRadius: 8, background: rowBg, border: `1px solid ${rowBdr}`, display: "flex", flexDirection: "column", gap: 5 }}>
          <Skel w="78%" h={10} dark={dark} /><Skel w="48%" h={8} dark={dark} />
        </div>
      ))}
      {error && <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ fontSize: 11, fontWeight: 600, color: lblClr }}>Backend no disponible</div></div>}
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