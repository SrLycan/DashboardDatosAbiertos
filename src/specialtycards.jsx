import { useState, useEffect, useRef } from "react";
import { PORTAL_URL, PORTAL_SECTION_LINKS } from "./constants";
import { SpecialtyCard, Skel, BAR_COLORS_WARM } from "./portalCards";

// ─── BigStat — shared stat display ────────────────────────────────────────────
export function BigStat({ value, label, sublabel, color, loading, dark }) {
  const lbl = dark ? "#8AACCB" : "#445566";
  const sub = dark ? "#5A7A9A" : "#7A9AB8";
  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: 64, height: 32, borderRadius: 6, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
      <div style={{ width: 90, height: 13, borderRadius: 4, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 34, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: lbl, lineHeight: 1.4 }}>{label}</div>
        {sublabel && <div style={{ fontSize: 10, color: sub }}>{sublabel}</div>}
      </div>
    </div>
  );
}

// ─── Mapeo de provincias (id del SVG) → región ────────────────────────────────
const PROVINCE_TO_REGION = {
  // COSTA
  "EC-E":  "costa",    // Esmeraldas
  "EC-G":  "costa",    // Guayas
  "EC-M":  "costa",    // Manabí
  "EC-O":  "costa",    // El Oro
  "EC-R":  "costa",    // Los Ríos
  "EC-SE": "costa",    // Santa Elena
  "EC-SD": "costa",    // Santo Domingo de los Tsáchilas
  // SIERRA
  "EC-A":  "sierra",   // Azuay
  "EC-B":  "sierra",   // Bolívar
  "EC-C":  "sierra",   // Carchi
  "EC-F":  "sierra",   // Cañar
  "EC-H":  "sierra",   // Chimborazo
  "EC-I":  "sierra",   // Imbabura
  "EC-L":  "sierra",   // Loja
  "EC-P":  "sierra",   // Pichincha
  "EC-T":  "sierra",   // Tungurahua
  "EC-X":  "sierra",   // Cotopaxi
  // AMAZONÍA
  "EC-D":  "amazonia", // Orellana
  "EC-N":  "amazonia", // Napo
  "EC-S":  "amazonia", // Morona-Santiago
  "EC-U":  "amazonia", // Sucumbíos
  "EC-Y":  "amazonia", // Pastaza
  "EC-Z":  "amazonia", // Zamora-Chinchipe
  // GALÁPAGOS
  "EC-W":  "galapagos",
};

// ─── Ecuador region map — carga ecuador.svg desde /public ────────────────────
// Coloca el archivo ecuador.svg en tu carpeta public/ (ej: public/ecuador.svg)
// y pasa svgUrl="/ecuador.svg" (o la ruta que corresponda en tu proyecto).
//
// El SVG original mide 792x307 px. El continente ocupa x:510-870, y:5-310.
// Galápagos está en x:97 (muy a la izquierda), así que se recorta el viewBox
// al continente y se reposiciona Galápagos como un inset en la esquina inferior-izquierda.
//
// viewBox continente: "510 5 365 308"  → aspect ~1.18
// Display: width=143, height=121 (proporcional)
// Galápagos transform: translate(423, 73) + scale(1.8) para hacerlas visibles
function EcuadorRegionMap({ svgUrl = "/ecuador.svg", geoCount, groups, loading, dark }) {
  const [svgDoc, setSvgDoc] = useState(null);   // parsed DOM
  const [hovRegion, setHovRegion] = useState(null);
  const containerRef = useRef(null);

  // Dimensiones del mapa
  const MAP_W = 162;
  const MAP_H = 135;
  // Reducir x del viewBox mueve el continente más a la derecha visualmente
  const VB = "435 2 368 310";
  // Galápagos fijas en esta posición
  const GAL_TRANSFORM = "translate(448.6 030.6) scale(0.55)";

  const regionData = {
    costa:     { label: "Costa",     color: "#3B8FA8", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("costa"))?.count    ?? Math.round((geoCount || 30) * 0.35) },
    sierra:    { label: "Sierra",    color: "#3B6CB7", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("sierra"))?.count   ?? Math.round((geoCount || 30) * 0.40) },
    amazonia:  { label: "Amazonía",  color: "#5B9A3B", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("amaz"))?.count     ?? Math.round((geoCount || 30) * 0.20) },
    galapagos: { label: "Galápagos", color: "#C0582A", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("gal"))?.count      ?? Math.round((geoCount || 30) * 0.05) },
  };

  const hov = hovRegion ? regionData[hovRegion] : null;

  // Cargar y parsear el SVG una sola vez
  useEffect(() => {
    fetch(svgUrl)
      .then(r => r.text())
      .then(text => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(text, "image/svg+xml");
        setSvgDoc(doc);
      })
      .catch(err => console.error("Error cargando ecuador.svg:", err));
  }, [svgUrl]);

  // Renderizar el SVG modificado en el contenedor
  useEffect(() => {
    if (!svgDoc || !containerRef.current) return;

    const oceanBg  = dark ? "#071520" : "#A8D8F0";
    const strokeClr = dark ? "#060f16" : "#ffffff";

    // Clonar para no mutar el doc original
    const svgEl = svgDoc.querySelector("svg").cloneNode(true);

    // Ajustar atributos del SVG raíz
    svgEl.setAttribute("width",   MAP_W);
    svgEl.setAttribute("height",  MAP_H);
    svgEl.setAttribute("viewBox", VB);
    svgEl.style.display      = "block";
    svgEl.style.borderRadius = "6px";
    svgEl.style.overflow     = "visible";

    // Fondo océano
    const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bgRect.setAttribute("x", "435"); bgRect.setAttribute("y", "3");
    bgRect.setAttribute("width", "368"); bgRect.setAttribute("height", "310");
    bgRect.setAttribute("fill", oceanBg); bgRect.setAttribute("rx", "8");
    svgEl.insertBefore(bgRect, svgEl.firstChild);

    // Colorear provincias y ajustar transform de Galápagos
    svgEl.querySelectorAll("path[id^='EC-']").forEach(path => {
      const id     = path.getAttribute("id");
      const region = PROVINCE_TO_REGION[id];

      // Galápagos: reposicionar con transform
      if (id === "EC-W") {
        path.setAttribute("transform", GAL_TRANSFORM);
      }

      if (!region) {
        path.setAttribute("fill", dark ? "#1A2A3A" : "#aaaaaa");
        path.setAttribute("stroke", strokeClr);
        path.setAttribute("stroke-width", "0.5");
        return;
      }

      const cfg   = regionData[region];
      const isHov = hovRegion === region;

      path.setAttribute("fill",           isHov ? cfg.color : cfg.color + (dark ? "CC" : "BB"));
      path.setAttribute("stroke",         strokeClr);
      path.setAttribute("stroke-width",   isHov ? "1.8" : "0.6");
      path.setAttribute("stroke-linejoin","round");
      path.style.opacity    = isHov ? "1" : "0.82";
      path.style.cursor     = "pointer";
      path.style.transition = "fill .18s, opacity .18s";

      path.onmouseenter = () => setHovRegion(region);
      path.onmouseleave = () => setHovRegion(null);
    });

    // Caja punteada — islas en x:522-595, y:232-267
    const galBox = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    galBox.setAttribute("x", "518");    galBox.setAttribute("y", "228");
    galBox.setAttribute("width", "82"); galBox.setAttribute("height", "44");
    galBox.setAttribute("fill", dark ? "rgba(7,21,32,0.5)" : "rgba(168,216,240,0.4)");
    galBox.setAttribute("stroke", dark ? "#1A3A5A" : "#90C8E0");
    galBox.setAttribute("stroke-width", "1");
    galBox.setAttribute("rx", "3");
    galBox.setAttribute("stroke-dasharray", "3,2");
    svgEl.appendChild(galBox);

    const galLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    galLabel.setAttribute("x", "521"); galLabel.setAttribute("y", "236");
    galLabel.setAttribute("text-anchor", "start");
    galLabel.setAttribute("font-size", "6");
    galLabel.setAttribute("fill", dark ? "#5A8AAA" : "#5A8AAA");
    galLabel.setAttribute("font-family", "sans-serif");
    galLabel.setAttribute("font-weight", "bold");
    galLabel.textContent = "GAL.";
    svgEl.appendChild(galLabel);

    // Limpiar contenedor y inyectar el SVG nuevo
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(svgEl);

  }, [svgDoc, hovRegion, dark]);

  return (
    <div style={{ display: "flex", gap: 16, alignItems: "stretch", width: "100%" }}>
      {/* Mapa */}
      <div style={{ position: "relative", flexShrink: 0, width: MAP_W, height: MAP_H }}>
        {svgDoc ? (
          <div ref={containerRef} style={{ width: MAP_W, height: MAP_H }} />
        ) : (
          <div style={{
            width: MAP_W, height: MAP_H, borderRadius: 6,
            background: dark ? "#1E3048" : "#D8E8F4",
            animation: "ckPulse 1.4s infinite",
          }} />
        )}

        {/* Tooltip */}
        {hov && (
          <div style={{
            position: "absolute", bottom: -26, left: "50%", transform: "translateX(-50%)",
            background: dark ? "#0A1420" : "#1E2B3A", color: "white",
            fontSize: 9, fontFamily: "'Outfit',sans-serif",
            padding: "3px 10px", borderRadius: 5, whiteSpace: "nowrap",
            zIndex: 10, pointerEvents: "none", boxShadow: "0 2px 8px rgba(0,0,0,.3)",
          }}>
            <strong style={{ color: hov.color }}>{hov.label}</strong>
            {!loading && ` · ${hov.datasets} datos`}
          </div>
        )}
      </div>

      {/* Leyenda de regiones */}
      <div style={{ display: "flex", flexDirection: "column", gap: 5, flex: 1, justifyContent: "center" }}>
        {Object.entries(regionData).map(([key, r]) => (
          <div key={key}
            style={{
              display: "flex", alignItems: "center", gap: 6, padding: "3px 7px",
              borderRadius: 6, cursor: "pointer",
              background: hovRegion === key ? (dark ? "rgba(59,108,183,.15)" : "rgba(59,108,183,.08)") : "transparent",
              border: `1px solid ${hovRegion === key ? r.color + "66" : "transparent"}`,
              transition: "all .15s",
            }}
            onMouseEnter={() => setHovRegion(key)}
            onMouseLeave={() => setHovRegion(null)}
          >
            <div style={{ width: 9, height: 9, borderRadius: 2, background: r.color, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: dark ? "#C0D4E8" : "#1A2438", lineHeight: 1.2 }}>{r.label}</div>
              {!loading && <div style={{ fontSize: 9, color: dark ? "#6A8AA0" : "#5a5f64", fontFamily: "'JetBrains Mono',monospace" }}>{r.datasets} datos</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── GeoDataCard ──────────────────────────────────────────────────────────────
export function GeoDataCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const color = "#f0850b";
  const lbl   = dark ? "#8AACCB" : "#445566";
  const allGroups = data?.groups || [];
  const geoGroup  = data?.geo_group || allGroups.find(g => g.name?.toLowerCase().includes("geogr") || g.name?.toLowerCase().includes("geo"));
  const geoCount  = geoGroup?.count ?? null;

  return (
    <SpecialtyCard dark={dark} color={color} title="Datos Geográficos" href={PORTAL_SECTION_LINKS.geo}>
      <BigStat value={loading?"…":error?"—":(geoCount??"—")} label="Datos Georeferenciados" color={color} loading={loading} dark={dark}/>
      <EcuadorRegionMap geoCount={geoCount} groups={allGroups} loading={loading} dark={dark}/>
      <div style={{ fontSize: 11, fontWeight: 600, color: lbl, marginTop: 4 }}>
        Conjuntos con cobertura GIS, cartografía y datos espaciales del Ecuador
      </div>
    </SpecialtyCard>
  );
}

// ─── GASpecialtyCard (placeholder) ───────────────────────────────────────────
export function GASpecialtyCard({ dark }) {
  const color = "#f0850b";
  const lbl   = dark ? "#8AACCB" : "#445566";
  const mockW = [38, 52, 44, 68, 58, 72, 50, 84, 66, 78, 55, 90];
  return (
    <SpecialtyCard dark={dark} color={color} title="Visitas Al Portal">
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 68, filter: "blur(2.5px)", opacity: .3, pointerEvents: "none" }}>
          {mockW.map((h, i) => <div key={i} style={{ flex: 1, height: `${h}%`, background: `linear-gradient(to top,${color},#3B8FA8)`, borderRadius: "2px 2px 0 0" }} />)}
        </div>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <div style={{ padding: "6px 14px", background: dark?"rgba(59,108,183,.15)":"rgba(59,108,183,.08)", borderRadius: 8, border: `1px solid ${dark?"#1E3048":"#C8DCF4"}` }}>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, fontWeight: 700, color, textAlign: "center" }}>G-983H1L4B69</div>
            <div style={{ fontSize: 10, fontWeight: 500, color: lbl, textAlign: "center", marginTop: 2 }}>GA4 Data API v1 requerida</div>
          </div>
        </div>
      </div>
    </SpecialtyCard>
  );
}

// ─── IsoEnvScene ──────────────────────────────────────────────────────────────
function IsoEnvScene({ dark }) {
  const treeGreen = dark?"#2A6A2A":"#4CAF50", treeGreen2 = dark?"#1E521E":"#388E3C", treeTrunk = dark?"#5A3A1A":"#8B5E3C";
  const autumnLeaf = dark?"#8B4A12":"#F59220", windmillGray = dark?"#4A6A5A":"#B0C4B8", deerBrown = dark?"#7A4A1A":"#C68642";
  const groundColor = dark?"#1A3A1A":"#5BC85B", groundDark = dark?"#142814":"#42A042";
  return (
    <svg viewBox="0 0 140 110" width="100%" height={100} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <radialGradient id="skyGradEnv" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor={dark?"#1A3A50":"#7DD8F0"}/><stop offset="100%" stopColor={dark?"#0D1E2C":"#3AABCC"}/>
        </radialGradient>
        <radialGradient id="globeGradEnv" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor={dark?"#2A5A3A":"#4EC87A"}/><stop offset="100%" stopColor={dark?"#0D2818":"#2A8850"}/>
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={140} height={110} fill="url(#skyGradEnv)" rx={8}/>
      <ellipse cx={70} cy={90} rx={58} ry={16} fill={dark?"#1A4030":"#2A8860"} opacity={0.9}/>
      <ellipse cx={70} cy={88} rx={56} ry={15} fill="url(#globeGradEnv)"/>
      <ellipse cx={70} cy={74} rx={46} ry={13} fill={groundColor} opacity={0.95}/>
      <ellipse cx={70} cy={73} rx={44} ry={12} fill={groundColor}/>
      <ellipse cx={70} cy={75} rx={44} ry={6}  fill={groundDark} opacity={0.35}/>
      <rect x={31} y={48} width={5} height={18} fill={treeTrunk} rx={1}/>
      <ellipse cx={33} cy={44} rx={11} ry={13} fill={treeGreen2}/><ellipse cx={33} cy={41} rx={9} ry={11} fill={treeGreen}/>
      <rect x={52} y={52} width={4} height={15} fill={treeTrunk} rx={1}/>
      <ellipse cx={54} cy={48} rx={9} ry={11} fill={treeGreen2}/><ellipse cx={54} cy={45} rx={7} ry={9} fill={treeGreen}/>
      <rect x={74} y={48} width={4} height={18} fill={treeTrunk} rx={1}/>
      <ellipse cx={76} cy={43} rx={10} ry={12} fill={dark?"#7A3A10":"#E8A030"}/><ellipse cx={76} cy={40} rx={8} ry={10} fill={autumnLeaf}/>
      <rect x={101} y={38} width={3} height={30} fill={windmillGray} rx={1}/>
      <circle cx={102.5} cy={40} r={3} fill={dark?"#607060":"#D0DDD5"}/>
      {[[102.5,40,102.5,20],[102.5,40,118,48],[102.5,40,87,48]].map(([x1,y1,x2,y2],i)=>(
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={windmillGray} strokeWidth={2.5} strokeLinecap="round"/>
      ))}
      <ellipse cx={72} cy={68} rx={10} ry={6} fill={deerBrown}/>
      <circle cx={82} cy={63} r={5} fill={deerBrown}/>
      <rect x={65} y={72} width={3} height={8} fill={deerBrown} rx={1}/>
      <rect x={70} y={72} width={3} height={8} fill={deerBrown} rx={1}/>
      <rect x={75} y={72} width={3} height={8} fill={deerBrown} rx={1}/>
      <rect x={80} y={72} width={3} height={7} fill={deerBrown} rx={1}/>
      <line x1={82} y1={59} x2={80} y2={52} stroke={dark?"#5A3010":"#7A4A1A"} strokeWidth={1.5}/>
      <line x1={80} y1={52} x2={77} y2={49} stroke={dark?"#5A3010":"#7A4A1A"} strokeWidth={1.2}/>
      <line x1={80} y1={52} x2={82} y2={48} stroke={dark?"#5A3010":"#7A4A1A"} strokeWidth={1.2}/>
    </svg>
  );
}

// ─── EnvDataCard ──────────────────────────────────────────────────────────────
export function EnvDataCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const color  = "#f0850b";
  const lbl    = dark ? "#8AACCB" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";

  const allGroups = data?.groups || [];
  const envGroup = data?.env_group || allGroups.find(g => {
    const n = (g.name || "").toLowerCase().replace(/\s+/g, "-");
    return n.includes("ambiente") || n.includes("agua") || n.includes("ambiental");
  });
  const envCount = envGroup?.count ?? null;

  const envSubGroups = allGroups.filter(g => {
    const n = (g.name || "").toLowerCase();
    return n.includes("ambiente") || n.includes("agua") || n.includes("energia") || n.includes("turism") || n.includes("viv");
  }).slice(0, 3);
  const subColors = ["#3B8FA8","#5B9A3B","#C0582A","#F0A020"];

  const [envDatasets, setEnvDatasets] = useState([]);
  const [envLoading,  setEnvLoading]  = useState(true);

  useState(() => {
    const fetchEnv = async () => {
      try {
        const res = await fetch(
          `${import.meta.env?.VITE_BACKEND_URL || "http://localhost:3001"}/api/portal/search?fq=groups:ambiente-y-agua&rows=3&sort=metadata_modified+desc`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!res.ok) throw new Error("no env");
        const json = await res.json();
        setEnvDatasets((json.results || []).map(d => ({
          title: d.title, org: d.org || "—", modified: d.modified, url: d.url || PORTAL_URL + "/dataset"
        })));
      } catch (_) {
        const recent = data?.recent || [];
        const envKw = ["ambiente","ambiental","agua","clima","energia","biodiversidad","forestal","residuo","río","cuenca"];
        setEnvDatasets(recent.filter(d => envKw.some(k => `${d.title} ${d.org}`.toLowerCase().includes(k))).slice(0, 3));
      } finally {
        setEnvLoading(false);
      }
    };
    if (!loading) fetchEnv();
  }, [loading, data]);

  return (
    <SpecialtyCard dark={dark} color={color} title="Datos Ambientales" href={PORTAL_SECTION_LINKS.env}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flex: 1 }}>
        <div style={{ width: 130, flexShrink: 0 }}>
          <IsoEnvScene dark={dark} />
          <BigStat
            value={loading ? "…" : error ? "—" : (envCount ?? "—")}
            label="Datos Ambientales"
            color={color} loading={loading} dark={dark}
          />
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: lbl, marginBottom: 2 }}>Temáticas</div>
            {loading ? [1,2,3].map(i => <Skel key={i} w="90%" h={9} dark={dark} />) :
              envSubGroups.length > 0 ? envSubGroups.map((g, i) => (
                <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 7, height: 7, borderRadius: 2, background: subColors[i % subColors.length], flexShrink: 0 }} />
                  <span style={{ fontSize: 10, fontWeight: 600, color: lbl, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                    {g.name.charAt(0).toUpperCase() + g.name.slice(1).replace(/-/g, " ")}
                  </span>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, fontWeight: 700, color: subColors[i % subColors.length], marginLeft: "auto", flexShrink: 0 }}>{g.count}</span>
                </div>
              )) : ["Agua y Cuencas","Biodiversidad","Cambio Climático"].map((n, i) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 7, height: 7, borderRadius: 2, background: subColors[i], flexShrink: 0 }} />
                  <span style={{ fontSize: 10, fontWeight: 600, color: lbl }}>{n}</span>
                </div>
              ))
            }
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: lbl }}>Últimas publicaciones</div>
            {(envLoading || loading) && [1,2,3].map(i => (
              <div key={i} style={{ padding: "5px 8px", borderRadius: 7, background: rowBg, border: `1px solid ${rowBdr}`, display: "flex", flexDirection: "column", gap: 3 }}>
                <Skel w="80%" h={9} dark={dark} /><Skel w="50%" h={7} dark={dark} />
              </div>
            ))}
            {!envLoading && !loading && envDatasets.length > 0 && envDatasets.map((d, i) => (
              <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
                style={{ padding: "5px 8px", borderRadius: 7, background: rowBg, border: `1px solid ${rowBdr}`, textDecoration: "none", display: "flex", flexDirection: "column", gap: 2, transition: "background .12s" }}
                onMouseEnter={e => e.currentTarget.style.background = dark ? "rgba(91,154,59,.15)" : "rgba(91,154,59,.08)"}
                onMouseLeave={e => e.currentTarget.style.background = rowBg}>
                <div style={{ fontSize: 10, fontWeight: 700, color: dark?"#C0D8F0":"#1A2438", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={d.title}>{d.title}</div>
                <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  <span style={{ fontSize: 9, color: lbl, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{d.org}</span>
                  <span style={{ fontSize: 8, color: dark?"#4A6A80":"#8AAAB8", flexShrink: 0 }}>{d.modified}</span>
                </div>
              </a>
            ))}
            {!envLoading && !loading && envDatasets.length === 0 && (
              <a href={PORTAL_SECTION_LINKS.env} target="_blank" rel="noopener noreferrer"
                style={{ padding: "6px 10px", borderRadius: 7, background: rowBg, border: `1px solid ${color}44`, textDecoration: "none", textAlign: "center", fontSize: 10, color, fontWeight: 600 }}>
                Ver Datos Ambientales →
              </a>
            )}
          </div>
        </div>
      </div>
    </SpecialtyCard>
  );
}

// ─── PortalSection ────────────────────────────────────────────────────────────
export function PortalSection({ dark, ckan }) {
  const bg  = dark ? "#131E2C" : "white";
  const bdr = dark ? "#1E3048" : "#D8E6F2";
  const ttl = dark ? "#5A7A9A" : "#78909C";
  const shd = dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)";

  const { CKANSiteStatsCard, CKANGroupsCard, CKANOrgsCard, CKANRecentCard } = require("./portalCards");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Row 1: 3 Specialty Cards */}
      <div style={{ background: bg, borderRadius: 16, boxShadow: shd, padding: "16px 24px", border: `1px solid ${bdr}` }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
          <GeoDataCard   ckan={ckan} dark={dark} />
          <GASpecialtyCard dark={dark} />
          <EnvDataCard   ckan={ckan} dark={dark} />
        </div>
      </div>
      {/* Row 2: 4 Portal Info Cards */}
      <div style={{ background: bg, borderRadius: 16, boxShadow: shd, padding: "16px 24px", border: `1px solid ${bdr}` }}>
        <div style={{ fontSize: 11, color: ttl, fontWeight: 700, textTransform: "uppercase", letterSpacing: .8, marginBottom: 12 }}>
          Portal Datos Abiertos Ecuador
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
          <CKANSiteStatsCard ckan={ckan} dark={dark} />
          <CKANGroupsCard    ckan={ckan} dark={dark} />
          <CKANOrgsCard      ckan={ckan} dark={dark} />
          <CKANRecentCard    ckan={ckan} dark={dark} />
        </div>
      </div>
    </div>
  );
}