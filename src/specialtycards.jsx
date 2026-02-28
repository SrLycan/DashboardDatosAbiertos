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
  "EC-E":  "costa", "EC-G":  "costa", "EC-M":  "costa", "EC-O":  "costa",
  "EC-R":  "costa", "EC-SE": "costa", "EC-SD": "costa",
  "EC-A":  "sierra", "EC-B":  "sierra", "EC-C":  "sierra", "EC-F":  "sierra",
  "EC-H":  "sierra", "EC-I":  "sierra", "EC-L":  "sierra", "EC-P":  "sierra",
  "EC-T":  "sierra", "EC-X":  "sierra",
  "EC-D":  "amazonia", "EC-N":  "amazonia", "EC-S":  "amazonia",
  "EC-U":  "amazonia", "EC-Y":  "amazonia", "EC-Z":  "amazonia",
  "EC-W":  "galapagos",
};

// ─── Ecuador region map — INTACTO del documento enviado ───────────────────────
function EcuadorRegionMap({ svgUrl = "/ecuador.svg", geoCount, groups, loading, dark }) {
  const [svgDoc, setSvgDoc] = useState(null);
  const [hovRegion, setHovRegion] = useState(null);
  const containerRef = useRef(null);

  const MAP_W = 162;
  const MAP_H = 135;
  const VB = "435 2 368 310";
  const GAL_TRANSFORM = "translate(448.6 030.6) scale(0.55)";

  const regionData = {
    costa:     { label: "Costa",     color: "#3B8FA8", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("costa"))?.count    ?? Math.round((geoCount || 30) * 0.35) },
    sierra:    { label: "Sierra",    color: "#3B6CB7", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("sierra"))?.count   ?? Math.round((geoCount || 30) * 0.40) },
    amazonia:  { label: "Amazonía",  color: "#5B9A3B", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("amaz"))?.count     ?? Math.round((geoCount || 30) * 0.20) },
    galapagos: { label: "Galápagos", color: "#C0582A", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("gal"))?.count      ?? Math.round((geoCount || 30) * 0.05) },
  };

  const hov = hovRegion ? regionData[hovRegion] : null;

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

  useEffect(() => {
    if (!svgDoc || !containerRef.current) return;

    const oceanBg   = dark ? "#071520" : "#A8D8F0";
    const strokeClr = dark ? "#060f16" : "#ffffff";

    const svgEl = svgDoc.querySelector("svg").cloneNode(true);
    svgEl.setAttribute("width",   MAP_W);
    svgEl.setAttribute("height",  MAP_H);
    svgEl.setAttribute("viewBox", VB);
    svgEl.style.display      = "block";
    svgEl.style.borderRadius = "6px";
    svgEl.style.overflow     = "visible";

    const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bgRect.setAttribute("x", "435"); bgRect.setAttribute("y", "3");
    bgRect.setAttribute("width", "368"); bgRect.setAttribute("height", "310");
    bgRect.setAttribute("fill", oceanBg); bgRect.setAttribute("rx", "8");
    svgEl.insertBefore(bgRect, svgEl.firstChild);

    svgEl.querySelectorAll("path[id^='EC-']").forEach(path => {
      const id     = path.getAttribute("id");
      const region = PROVINCE_TO_REGION[id];

      if (id === "EC-W") path.setAttribute("transform", GAL_TRANSFORM);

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

    // ── galBox y galLabel ELIMINADOS ──

    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(svgEl);
  }, [svgDoc, hovRegion, dark]);

  return (
    <div style={{ display: "flex", gap: 16, alignItems: "stretch", width: "100%" }}>
      <div style={{ position: "relative", flexShrink: 0, width: MAP_W, height: MAP_H }}>
        {svgDoc ? (
          <div ref={containerRef} style={{ width: MAP_W, height: MAP_H }} />
        ) : (
          <div style={{ width: MAP_W, height: MAP_H, borderRadius: 6, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
        )}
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

// ─── GeoDataCard — INTACTO del documento enviado ──────────────────────────────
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

// ─── GASpecialtyCard — INTACTO del documento enviado ─────────────────────────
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

// ─── EnvScene — ilustración animada nueva ─────────────────────────────────────
function EnvScene({ dark }) {
  const sky1 = dark ? "#071828" : "#D4F0FA";
  const sky2 = dark ? "#0D2438" : "#EBF8FD";
  const wat1 = dark ? "#083850" : "#1AA8D8";
  const wat2 = dark ? "#0A5070" : "#4ECBEE";
  const wat3 = dark ? "#0C6080" : "#7ADAF5";
  const land = dark ? "#163018" : "#52B85E";
  const land2= dark ? "#0E2010" : "#3A9648";
  const hill = dark ? "#1A3820" : "#62C870";
  const leaf1= dark ? "#1C4A22" : "#43A847";
  const leaf2= dark ? "#122E16" : "#2E7D32";
  const leaf3= dark ? "#245E2C" : "#66BB6A";
  const trunk= dark ? "#3E2608" : "#6D4020";
  const sun  = dark ? "#D4900A" : "#FFD600";
  const sunG = dark ? "#D4900A22" : "#FFD60022";
  const mtn1 = dark ? "#1A2E3A" : "#7BB8C8";
  const mtn2 = dark ? "#243848" : "#9DCCD8";
  const bird = dark ? "#8AACCB" : "#2A7A9A";

  return (
    <svg viewBox="0 0 140 190" width="100%" height="100%"
      style={{ display: "block", borderRadius: 8 }}>
      <defs>
        <linearGradient id="esky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky2}/><stop offset="100%" stopColor={sky1}/>
        </linearGradient>
        <linearGradient id="ewat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={wat3}/><stop offset="55%" stopColor={wat2}/><stop offset="100%" stopColor={wat1}/>
        </linearGradient>
        <linearGradient id="eland" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={land}/><stop offset="100%" stopColor={land2}/>
        </linearGradient>
        <radialGradient id="esun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={sun} stopOpacity="1"/>
          <stop offset="100%" stopColor={sunG} stopOpacity="0"/>
        </radialGradient>
        <clipPath id="eClip"><rect width="140" height="190" rx="8"/></clipPath>
        <filter id="eBlur"><feGaussianBlur stdDeviation="2"/></filter>
      </defs>

      <g clipPath="url(#eClip)">
        {/* Cielo */}
        <rect width="140" height="190" fill="url(#esky)"/>

        {/* Halo + Sol */}
        <circle cx="112" cy="24" r="20" fill={sunG} filter="url(#eBlur)">
          <animate attributeName="r" values="20;26;20" dur="4s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="1;0.5;1" dur="4s" repeatCount="indefinite"/>
        </circle>
        <circle cx="112" cy="24" r="9" fill="url(#esun)">
          <animate attributeName="opacity" values="1;0.85;1" dur="4s" repeatCount="indefinite"/>
        </circle>
        {[0,30,60,90,120,150].map((a,i) => (
          <line key={i}
            x1={112+Math.cos(a*Math.PI/180)*12} y1={24+Math.sin(a*Math.PI/180)*12}
            x2={112+Math.cos(a*Math.PI/180)*16} y2={24+Math.sin(a*Math.PI/180)*16}
            stroke={sun} strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>
        ))}

        {/* Nube grande */}
        <g opacity={dark?"0.2":"0.92"}>
          <ellipse cx="38" cy="18" rx="16" ry="7.5" fill="white"/>
          <ellipse cx="25" cy="20" rx="11"  ry="6.5" fill="white"/>
          <ellipse cx="52" cy="20" rx="11"  ry="5.5" fill="white"/>
          <animateTransform attributeName="transform" type="translate" values="0,0;5,0;0,0" dur="11s" repeatCount="indefinite"/>
        </g>
        {/* Nube pequeña */}
        <g opacity={dark?"0.12":"0.6"}>
          <ellipse cx="80" cy="12" rx="10" ry="5" fill="white"/>
          <ellipse cx="70" cy="13" rx="7"  ry="4" fill="white"/>
          <ellipse cx="90" cy="13" rx="7"  ry="4" fill="white"/>
          <animateTransform attributeName="transform" type="translate" values="0,0;-4,0;0,0" dur="15s" repeatCount="indefinite"/>
        </g>

        {/* Pájaros */}
        <g fill="none" stroke={bird} strokeWidth="1" strokeLinecap="round" opacity="0.65">
          {[{x:55,y:32,b:"0s"},{x:62,y:29,b:"0.3s"},{x:50,y:35,b:"0.6s"}].map((p,i)=>(
            <path key={i} d={`M${p.x},${p.y} Q${p.x+2},${p.y-2} ${p.x+4},${p.y}`}>
              <animateTransform attributeName="transform" type="translate" values="0,0;8,-2;16,0;8,-2;0,0" dur="6s" begin={p.b} repeatCount="indefinite"/>
            </path>
          ))}
        </g>

        {/* Montañas */}
        <polygon points="55,72 82,38 109,72" fill={mtn1} opacity="0.65"/>
        <polygon points="72,72 100,44 128,72" fill={mtn2} opacity="0.48"/>
        <polygon points="80,40 82,38 84,40 83,44 81,44" fill="white" opacity={dark?"0.4":"0.85"}/>
        <polygon points="98,46 100,44 102,46 101,50 99,50" fill="white" opacity={dark?"0.3":"0.65"}/>

        {/* Colina */}
        <ellipse cx="70" cy="80" rx="78" ry="22" fill={hill} opacity="0.5"/>

        {/* Tierra */}
        <path d="M0,78 Q28,70 58,74 Q88,78 118,72 Q132,69 140,71 L140,190 L0,190 Z" fill="url(#eland)"/>

        {/* Río */}
        <path d="M10,87 Q35,82 60,85 Q85,88 110,83 Q125,80 140,82 L140,110 Q125,113 110,110 Q85,107 60,110 Q35,113 10,109 Q4,108 0,109 L0,87 Z"
          fill="url(#ewat)" opacity="0.94"/>

        {/* Olas capa 1 */}
        <g opacity="0.28">
          <path d="M0,90 C18,87 36,93 54,90 C72,87 90,93 108,90 C122,88 132,90 140,90" fill="none" stroke={wat3} strokeWidth="1.8">
            <animateTransform attributeName="transform" type="translate" values="0,0;-54,0;-108,0" dur="3.2s" repeatCount="indefinite"/>
          </path>
          <path d="M54,90 C72,87 90,93 108,90 C122,88 132,90 194,90" fill="none" stroke={wat3} strokeWidth="1.8">
            <animateTransform attributeName="transform" type="translate" values="0,0;-54,0;-108,0" dur="3.2s" repeatCount="indefinite"/>
          </path>
        </g>
        {/* Olas capa 2 */}
        <g opacity="0.18">
          <path d="M0,99 C24,96 48,102 72,99 C96,96 120,102 144,99" fill="none" stroke="white" strokeWidth="1.2">
            <animateTransform attributeName="transform" type="translate" values="0,0;72,0;0,0" dur="5.5s" repeatCount="indefinite"/>
          </path>
        </g>

        {/* Reflejo sol */}
        <ellipse cx="108" cy="95" rx="13" ry="2.5" fill={sun} opacity="0.22">
          <animate attributeName="rx" values="13;18;13" dur="3.5s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.22;0.1;0.22" dur="3.5s" repeatCount="indefinite"/>
        </ellipse>

        {/* Árbol grande izq */}
        <rect x="12" y="56" width="6" height="26" fill={trunk} rx="2"/>
        <ellipse cx="15" cy="48" rx="15" ry="17" fill={leaf2}/>
        <ellipse cx="15" cy="43" rx="12" ry="14" fill={leaf1}/>
        <ellipse cx="15" cy="38" rx="9"  ry="10" fill={leaf3}/>

        {/* Árbol mediano */}
        <rect x="46" y="60" width="5" height="20" fill={trunk} rx="1.5"/>
        <ellipse cx="48.5" cy="52" rx="12" ry="14" fill={leaf2}/>
        <ellipse cx="48.5" cy="47" rx="9.5" ry="11" fill={leaf1}/>
        <ellipse cx="48.5" cy="43" rx="7"   ry="8"  fill={leaf3}/>

        {/* Arbusto orilla */}
        <ellipse cx="30" cy="82" rx="9"  ry="5.5" fill={leaf1} opacity="0.85"/>
        <ellipse cx="39" cy="81" rx="7"  ry="4.5" fill={leaf2} opacity="0.75"/>

        {/* Plantas acuáticas */}
        <ellipse cx="68" cy="100" rx="8"  ry="3"   fill={leaf1} opacity="0.65"/>
        <ellipse cx="83" cy="102" rx="6" ry="2.5" fill={leaf1} opacity="0.55"/>

        {/* Lirio animado */}
        <g transform="translate(74,98)">
          <ellipse cx="0" cy="0" rx="5.5" ry="2.5" fill={dark?"#C0582A":"#E91E63"} opacity="0.85">
            <animate attributeName="ry" values="2.5;3.2;2.5" dur="3s" repeatCount="indefinite"/>
          </ellipse>
          <ellipse cx="0" cy="-1.2" rx="3.5" ry="2.2" fill={dark?"#D47050":"#F48FB1"} opacity="0.95"/>
        </g>

        {/* 3 gotas con splash */}
        {[{x:86,dur:"2.3s",del:"0s"},{x:96,dur:"2.3s",del:"0.85s"},{x:106,dur:"2.6s",del:"0.42s"}].map((g,i) => (
          <g key={i}>
            <ellipse cx={g.x} cy="20" rx="2" ry="3.2" fill={wat2} opacity="0.9">
              <animate attributeName="cy" values="20;83;20" dur={g.dur} begin={g.del} repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0 0 1 1"/>
              <animate attributeName="opacity" values="0.9;0.55;0" dur={g.dur} begin={g.del} repeatCount="indefinite"/>
              <animate attributeName="ry" values="3.2;2;3.2" dur={g.dur} begin={g.del} repeatCount="indefinite"/>
            </ellipse>
            <ellipse cx={g.x} cy="87" rx="3" ry="1" fill={wat3} opacity="0">
              <animate attributeName="opacity" values="0;0;0.75;0" dur={g.dur} begin={g.del} repeatCount="indefinite" keyTimes="0;0.74;0.85;1"/>
              <animate attributeName="rx" values="2;2;7;2" dur={g.dur} begin={g.del} repeatCount="indefinite" keyTimes="0;0.74;0.9;1"/>
            </ellipse>
          </g>
        ))}

        {/* Pez 1 izq→der */}
        <g opacity="0.72">
          <ellipse cx="32" cy="98" rx="5.5" ry="2.8" fill={dark?"#0A6080":"#0288D1"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;22,2;44,0;22,2;0,0" dur="9s" repeatCount="indefinite"/>
          </ellipse>
          <path d="M26,98 L22,95.5 L22,100.5 Z" fill={dark?"#0A6080":"#0288D1"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;22,2;44,0;22,2;0,0" dur="9s" repeatCount="indefinite"/>
          </path>
        </g>

        {/* Pez 2 der→izq */}
        <g opacity="0.5">
          <ellipse cx="110" cy="103" rx="4" ry="2" fill={dark?"#0C5068":"#039BE5"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;-18,1;-36,0;-18,1;0,0" dur="11s" repeatCount="indefinite"/>
          </ellipse>
          <path d="M114,103 L118,101 L118,105 Z" fill={dark?"#0C5068":"#039BE5"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;-18,1;-36,0;-18,1;0,0" dur="11s" repeatCount="indefinite"/>
          </path>
        </g>

        {/* Tierra delantera */}
        <rect x="0" y="116" width="140" height="74" fill={land2}/>
        <path d="M0,116 Q10,112 20,116 Q30,112 40,116 Q50,112 60,116 Q70,112 80,116 Q90,112 100,116 Q110,112 120,116 Q130,112 140,116"
          fill="none" stroke={land} strokeWidth="2.8" opacity="0.85"/>

        {/* Hierba animada */}
        {[6,16,26,36,46,56,66,76,86,96,106,116,128].map((x,i) => (
          <g key={i} transform={`translate(${x},116)`}>
            <path d={`M0,0 Q${i%2===0?-2.5:2.5},-9 0,-15`} fill="none" stroke={leaf3} strokeWidth="1.8" strokeLinecap="round" opacity="0.9">
              <animateTransform attributeName="transform" type="rotate"
                values={`0 0 0;${i%2===0?2.5:-2.5} 0 0;0 0 0`}
                dur={`${2.2+(i%5)*0.4}s`} repeatCount="indefinite"/>
            </path>
            <path d={`M2,0 Q${i%2===0?3:-1},-6 2,-10`} fill="none" stroke={leaf2} strokeWidth="1.4" strokeLinecap="round" opacity="0.7">
              <animateTransform attributeName="transform" type="rotate"
                values={`0 2 0;${i%2===0?-2:2} 2 0;0 2 0`}
                dur={`${1.8+(i%4)*0.35}s`} repeatCount="indefinite"/>
            </path>
          </g>
        ))}

        {/* Flores */}
        {[18,48,78,110,132].map((x,i) => (
          <g key={i} transform={`translate(${x},118)`}>
            <circle cx="0" cy="-5" r="2.8" fill={["#FF6B6B","#FFD700","#FF8C42","#E91E63","#AB47BC"][i]} opacity="0.9">
              <animate attributeName="r" values="2.8;3.4;2.8" dur={`${2+i*0.4}s`} repeatCount="indefinite"/>
            </circle>
            <line x1="0" y1="-2" x2="0" y2="2" stroke={leaf2} strokeWidth="1.3"/>
          </g>
        ))}

        {/* Mariposa animada */}
        <g opacity="0.85">
          <path d="M28,132 Q24,126 20,129 Q24,133 28,132" fill={dark?"#D4900A":"#FFB300"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;20,-12;40,0;20,-12;0,0" dur="7s" repeatCount="indefinite"/>
          </path>
          <path d="M28,132 Q32,126 36,129 Q32,133 28,132" fill={dark?"#B87800":"#FFA000"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;20,-12;40,0;20,-12;0,0" dur="7s" repeatCount="indefinite"/>
          </path>
        </g>

        {/* Segunda mariposa con delay */}
        <g opacity="0.6">
          <path d="M90,148 Q87,143 84,146 Q87,149 90,148" fill={dark?"#7B3A9A":"#CE93D8"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;-16,-8;-32,0;-16,-8;0,0" dur="9s" begin="3s" repeatCount="indefinite"/>
          </path>
          <path d="M90,148 Q93,143 96,146 Q93,149 90,148" fill={dark?"#5A2A7A":"#BA68C8"}>
            <animateTransform attributeName="transform" type="translate" values="0,0;-16,-8;-32,0;-16,-8;0,0" dur="9s" begin="3s" repeatCount="indefinite"/>
          </path>
        </g>

        {/* Rana en la orilla */}
        <g transform="translate(58,114)" opacity="0.8">
          <ellipse cx="0" cy="0" rx="5" ry="3.5" fill={dark?"#1A5020":"#4CAF50"}/>
          <circle cx="-2.5" cy="-2.5" r="2" fill={dark?"#1A5020":"#4CAF50"}/>
          <circle cx="2.5"  cy="-2.5" r="2" fill={dark?"#1A5020":"#4CAF50"}/>
          <circle cx="-3"   cy="-3"   r="0.9" fill={dark?"#8AACCB":"white"} opacity="0.9"/>
          <circle cx="3"    cy="-3"   r="0.9" fill={dark?"#8AACCB":"white"} opacity="0.9"/>
          <animate attributeName="transform" values="translate(58,114);translate(58,112);translate(58,114)" dur="2.5s" repeatCount="indefinite"/>
        </g>
      </g>
    </svg>
  );
}

// ─── EnvDataCard — BigStat arriba, ilustración izq, columna der ───────────────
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
      {/* BigStat arriba igual que GeoDataCard */}
      <BigStat
        value={loading ? "…" : error ? "—" : (envCount ?? "—")}
        label="Datos Ambientales"
        color={color} loading={loading} dark={dark}
      />

      {/* Ilustración izq + columna der, ambas se estiran al mismo alto */}
      <div style={{ display: "flex", gap: 12, alignItems: "stretch", flex: 1, marginTop: 8 }}>

        {/* Ilustración — toma todo el alto de la columna derecha */}
        <div style={{ width: 128, flexShrink: 0 }}>
          <EnvScene dark={dark} />
        </div>

        {/* Columna derecha */}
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

// ─── PortalSection — INTACTO del documento enviado, cards más altos ───────────
export function PortalSection({ dark, ckan }) {
  const bg  = dark ? "#131E2C" : "white";
  const bdr = dark ? "#1E3048" : "#D8E6F2";
  const ttl = dark ? "#5A7A9A" : "#78909C";
  const shd = dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)";

  const { CKANSiteStatsCard, CKANGroupsCard, CKANOrgsCard, CKANRecentCard } = require("./portalCards");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Row 1: 3 Specialty Cards — minHeight aumentado para que sean más grandes */}
      <div style={{ background: bg, borderRadius: 16, boxShadow: shd, padding: "20px 24px", border: `1px solid ${bdr}` }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, alignItems: "stretch" }}>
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