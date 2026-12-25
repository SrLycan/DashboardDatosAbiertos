import { useState, useEffect, useRef } from "react";
import { PORTAL_URL, PORTAL_SECTION_LINKS } from "./constants";
import {
  SpecialtyCard, Skel,
  AnticorrupcionCard, CKANGroupsCard, CKANOrgsCard, CKANRecentCard,
} from "./portalCards";

// ════════════════════════════════════════════════════════════════════════════════
//  BigStat — estadística grande con número destacado, etiqueta y sublabel opcional.
//  Si loading=true muestra dos skeletons que preservan el layout del card padre.
//  Si tooltip está presente muestra un badge "i" que al hover despliega un popover
//  con position:absolute (no crea portal DOM externo; requiere overflow:visible
//  en el contenedor padre para que el popover no quede cortado).
// ════════════════════════════════════════════════════════════════════════════════
export function BigStat({ value, label, sublabel, color, loading, dark, tooltip }) {
  const lbl = dark ? "#8AACCB" : "#445566";
  const sub = dark ? "#5A7A9A" : "#7A9AB8";
  const [showTip, setShowTip] = useState(false);

  // Estado de carga: dos skeletons para preservar el layout del card
  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: 64, height: 32, borderRadius: 6, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
      <div style={{ width: 90, height: 13, borderRadius: 4, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
    </div>
  );

  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      {/* Número principal en JetBrains Mono tamaño 34 para máximo impacto visual */}
      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 34, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 4 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: lbl, lineHeight: 1.4 }}>{label}</div>
          {/* Badge "i" — solo se renderiza si se pasa la prop tooltip */}
          {tooltip && (
            <span onMouseEnter={() => setShowTip(true)} onMouseLeave={() => setShowTip(false)}
              style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", width:14, height:14, borderRadius:"50%", background:dark?"#1E3048":"#D8E8F4", color:dark?"#6A9AB8":"#5A7A9A", fontSize:9, fontWeight:800, cursor:"default", flexShrink:0, lineHeight:1 }}>
              i
            </span>
          )}
          {/* Popover del tooltip — visible solo al hacer hover en el badge "i" */}
          {tooltip && showTip && (
            <div style={{ position:"absolute", top:"calc(100% + 6px)", left:0, zIndex:50, background:dark?"#0A1420":"#1E2B3A", color:"white", fontSize:10, fontFamily:"'Outfit',sans-serif", padding:"6px 10px", borderRadius:7, whiteSpace:"nowrap", pointerEvents:"none", boxShadow:"0 4px 16px rgba(0,0,0,.35)", border:`1px solid ${dark?"#2A3E58":"#253545"}` }}>
              {tooltip}
            </div>
          )}
        </div>
        {/* Sublabel opcional debajo del label principal */}
        {sublabel && <div style={{ fontSize: 10, color: sub }}>{sublabel}</div>}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  Íconos locales de CKANSiteStatsCard / StatRow.
//  Versiones compactas sin elementos extra (sin postes en IconDatasets, sin
//  fila inferior de ventanas ni bandera en IconOrg, sin onda en IconTag).
//  No se exportan — solo para uso interno en StatRow.
// ════════════════════════════════════════════════════════════════════════════════
function IconDatasets({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      {/* Disco base — estático */}
      <ellipse cx="12" cy="19" rx="8" ry="2.8" fill={color} opacity="0.2"/>
      <ellipse cx="12" cy="19" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.5"/>
      {/* Disco medio — flota 2px */}
      <g><animateTransform attributeName="transform" type="translate" values="0,0;0,-2;0,0" dur="2.2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
        <ellipse cx="12" cy="13" rx="8" ry="2.8" fill={color} opacity="0.4"/>
        <ellipse cx="12" cy="13" rx="8" ry="2.8" stroke={color} strokeWidth="1.2" fill="none" opacity="0.7"/>
      </g>
      {/* Disco superior — flota 4px, con puntos de datos */}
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

function IconOrg({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <rect x="3" y="10" width="18" height="13" rx="1" fill={color} opacity="0.18"/>
      <rect x="3" y="10" width="18" height="13" rx="1" stroke={color} strokeWidth="1.3" fill="none" opacity="0.65"/>
      {/* Techo — pulsa fillOpacity */}
      <path d="M1.5 11 L12 3.5 L22.5 11" stroke={color} strokeWidth="1.5" strokeLinejoin="round" fill={color} fillOpacity="0.12">
        <animate attributeName="fill-opacity" values="0.12;0.3;0.12" dur="2.8s" repeatCount="indefinite"/>
      </path>
      {/* 3 ventanas con parpadeo escalonado */}
      <rect x="5.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="0s" repeatCount="indefinite"/></rect>
      <rect x="10.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="1.1s" repeatCount="indefinite"/></rect>
      <rect x="15.5" y="12.5" width="3" height="2.5" rx="0.5" fill={color}><animate attributeName="opacity" values="0.9;0.15;0.9" dur="3.4s" begin="2.2s" repeatCount="indefinite"/></rect>
      {/* Puerta central */}
      <rect x="10.5" y="17.5" width="3" height="5.5" rx="0.5" fill={color} opacity="0.55"/>
    </svg>
  );
}

function IconTag({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      {/* Cuerpo de la etiqueta — pulsa fillOpacity */}
      <path d="M4 4 H12.5 L20.5 12 L12.5 20 L4 12 Z" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.4" strokeLinejoin="round">
        <animate attributeName="fill-opacity" values="0.18;0.38;0.18" dur="2.6s" repeatCount="indefinite"/>
      </path>
      {/* Punto de la etiqueta — crece y se encoge */}
      <circle cx="8.5" cy="8.5" r="2" fill={color} opacity="0.9">
        <animate attributeName="r" values="2;2.7;2" dur="2.2s" repeatCount="indefinite"/>
      </circle>
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  CKANSiteStatsCard — card de estadísticas globales del portal CKAN.
//  Muestra 3 métricas (datasets, instituciones, grupos) con íconos animados.
//
//  Las stats ocupan todo el ancho del card (sin gráfico lateral).
//  El contenedor flex tiene justifyContent:"center" para centrar verticalmente
//  las 3 filas dentro del espacio disponible del SpecialtyCard.
//
//  groups_total: usa el campo precalculado de stats; si no existe, cuenta la
//  longitud del array de grupos como fallback.
//  Footer con fecha: solo visible cuando los datos están cargados sin error.
// ════════════════════════════════════════════════════════════════════════════════
export function CKANSiteStatsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lbl = dark ? "#A0C0D8" : "#445566";

  const stats = [
    { label: "Conjuntos de datos", value: data?.total,       color: "#f0850b", Icon: IconDatasets },
    { label: "Instituciones",      value: data?.orgs_total,  color: "#3b75cc", Icon: IconOrg },
    // groups_total: preferir campo precalculado; fallback a longitud del array
    { label: "Grupos temáticos",   value: data?.groups_total ?? (data?.groups?.length || null), color: "#f0850b", Icon: IconTag },
  ];

  return (
    <SpecialtyCard dark={dark} color="#f0850b" title="Estadísticas del Portal" href={PORTAL_SECTION_LINKS.stats}>
      {/* Las stats ocupan todo el ancho — sin gráfico lateral */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
        {stats.map(s => (
          <StatRow key={s.label} s={s} loading={loading} error={error} dark={dark} lbl={lbl} />
        ))}
      </div>

      {/* Footer con fecha de actualización — solo con datos cargados */}
      {!loading && !error && data?.total && (
        <div style={{ fontSize: 10, fontWeight: 500, color: dark ? "#4A6A80" : "#7A9AB8", paddingTop: 6, borderTop: `1px solid ${dark ? "#1E3048" : "#D8E8F4"}` }}>
          Actualizado: {new Date().toLocaleDateString("es-EC")}
        </div>
      )}
    </SpecialtyCard>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  StatRow — fila de un stat individual dentro de CKANSiteStatsCard.
//  En hover: gradiente de fondo + borde de acento con el color del stat +
//  número más brillante (textShadow glow) + barra vertical de acento al 100%.
//  El número usa toLocaleString("es-EC") para separadores de miles con punto.
// ════════════════════════════════════════════════════════════════════════════════
function StatRow({ s, loading, error, dark, lbl }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "5px 7px", borderRadius: 8,
        background: hov
          ? dark ? `linear-gradient(90deg, ${s.color}18 0%, ${s.color}08 100%)` : `linear-gradient(90deg, ${s.color}14 0%, ${s.color}05 100%)`
          : "transparent",
        border: `1px solid ${hov ? s.color + "44" : "transparent"}`,
        transition: "background 0.2s, border-color 0.2s",
        cursor: "default",
      }}
    >
      {/* Barra vertical de acento — color pleno en hover */}
      <div style={{ width: 3, height: 36, borderRadius: 2, background: hov ? s.color : s.color + "88", flexShrink: 0, transition: "background 0.2s" }} />
      <div style={{ flex: 1 }}>
        {/* Número grande con glow en hover */}
        <div style={{
          fontFamily: "'JetBrains Mono',monospace", fontSize: 22, fontWeight: 900,
          color: hov ? s.color : s.color + "CC",
          lineHeight: 1, transition: "color 0.2s",
          textShadow: hov ? `0 0 18px ${s.color}55` : "none",
        }}>
          {loading
            ? <div style={{ width: 52, height: 20, borderRadius: 3, background: dark ? "#1E3048" : "#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
            : error ? <span style={{ fontSize: 16 }}>—</span>
            : <span>{s.value?.toLocaleString("es-EC") ?? "—"}</span>}
        </div>
        <div style={{ fontSize: 14, fontWeight: hov ? 700 : 600, color: hov ? (dark ? "#C0D8F0" : "#1A2438") : lbl, marginTop: 2, transition: "color 0.2s, font-weight 0.1s" }}>{s.label}</div>
      </div>
      {/* Ícono — opacidad reducida sin hover */}
      <s.Icon color={hov ? s.color : s.color + "99"} size={22} />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  PROVINCE_TO_REGION — mapa de códigos ISO 3166-2 de provincias ecuatorianas
//  a sus regiones geográficas. Los paths del SVG del mapa tienen id="EC-XX"
//  donde XX es el código de la provincia, usado para colorear por región.
// ════════════════════════════════════════════════════════════════════════════════
const PROVINCE_TO_REGION = {
  "EC-E":"costa","EC-G":"costa","EC-M":"costa","EC-O":"costa","EC-R":"costa","EC-SE":"costa","EC-SD":"costa",
  "EC-A":"sierra","EC-B":"sierra","EC-C":"sierra","EC-F":"sierra","EC-H":"sierra","EC-I":"sierra","EC-L":"sierra","EC-P":"sierra","EC-T":"sierra","EC-X":"sierra",
  "EC-D":"amazonia","EC-N":"amazonia","EC-S":"amazonia","EC-U":"amazonia","EC-Y":"amazonia","EC-Z":"amazonia",
  "EC-W":"galapagos",
};

// ════════════════════════════════════════════════════════════════════════════════
//  EcuadorRegionMap — mapa SVG interactivo de Ecuador coloreado por región.
//
//  Por qué DOM directo en lugar de JSX:
//  El SVG del mapa (/ecuador.svg) tiene ~100 paths que deben colorearse según
//  la región y el estado hover. Usar DOMParser + cloneNode es más eficiente
//  que intentar mapear todo a JSX con estado de React.
//
//  Flujo:
//  1. useEffect([svgUrl]): carga /ecuador.svg una vez y lo parsea con DOMParser.
//  2. useEffect([svgDoc, hovRegion, dark]): re-aplica colores y eventos al clonar
//     el nodo SVG cada vez que cambia la región hovereada o el tema.
//
//  Galápagos (EC-W): recibe GAL_TRANSFORM para reposicionarlo dentro del cuadro
//  del mapa continental (en el SVG original está fuera del viewBox recortado).
//
//  regionData: intenta primero encontrar el grupo CKAN correspondiente por nombre;
//  si no lo encuentra, usa estimados proporcionales a geoCount.
// ════════════════════════════════════════════════════════════════════════════════
function EcuadorRegionMap({ svgUrl = `${import.meta.env.BASE_URL}ecuador.svg`, geoCount, groups, loading, dark }) {
  const [svgDoc, setSvgDoc] = useState(null);   // SVG parseado — solo se carga una vez
  const [hovRegion, setHovRegion] = useState(null);
  const containerRef = useRef(null);

  const MAP_W = 220, MAP_H = 185;
  const VB = "435 2 368 310";                         // ViewBox recortado al Ecuador continental
  const GAL_TRANSFORM = "translate(448.6 030.6) scale(0.55)"; // Reposiciona Galápagos

  // Configuración de cada región: color, etiqueta y conteo de datasets
  const regionData = {
    costa:     { label: "Costa",     color: "#3B8FA8", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("costa"))?.count    ?? Math.round((geoCount||30)*0.35) },
    sierra:    { label: "Sierra",    color: "#3B6CB7", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("sierra"))?.count   ?? Math.round((geoCount||30)*0.40) },
    amazonia:  { label: "Amazonía",  color: "#5B9A3B", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("amaz"))?.count     ?? Math.round((geoCount||30)*0.20) },
    galapagos: { label: "Galápagos", color: "#C0582A", datasets: groups?.find(g => (g.name||"").toLowerCase().includes("gal"))?.count      ?? Math.round((geoCount||30)*0.05) },
  };

  // Carga el SVG una sola vez al montar
  useEffect(() => {
    fetch(svgUrl).then(r => r.text()).then(text => {
      setSvgDoc(new DOMParser().parseFromString(text, "image/svg+xml"));
    }).catch(err => console.error("Error cargando ecuador.svg:", err));
  }, [svgUrl]);

  // Re-aplica colores y eventos cuando cambia el SVG, la región hovereada o el tema
  useEffect(() => {
    if (!svgDoc || !containerRef.current) return;
    const oceanBg   = dark ? "#071520" : "#A8D8F0"; // Fondo del océano
    const strokeClr = dark ? "#060f16" : "#ffffff";  // Bordes entre provincias
    const svgEl = svgDoc.querySelector("svg").cloneNode(true); // Clona para no mutar el original
    svgEl.setAttribute("width", MAP_W); svgEl.setAttribute("height", MAP_H);
    svgEl.setAttribute("viewBox", VB);
    svgEl.style.display = "block"; svgEl.style.borderRadius = "6px"; svgEl.style.overflow = "visible";

    // Fondo del océano — se inserta antes de todos los paths de provincias
    const bgRect = document.createElementNS("http://www.w3.org/2000/svg","rect");
    bgRect.setAttribute("x","435"); bgRect.setAttribute("y","3"); bgRect.setAttribute("width","368"); bgRect.setAttribute("height","310");
    bgRect.setAttribute("fill", oceanBg); bgRect.setAttribute("rx","8");
    svgEl.insertBefore(bgRect, svgEl.firstChild);

    // Colorea cada provincia según su región y el estado hover
    svgEl.querySelectorAll("path[id^='EC-']").forEach(path => {
      const id = path.getAttribute("id");
      const region = PROVINCE_TO_REGION[id];
      if (id === "EC-W") path.setAttribute("transform", GAL_TRANSFORM); // Reposiciona Galápagos
      if (!region) { path.setAttribute("fill", dark?"#1A2A3A":"#aaaaaa"); path.setAttribute("stroke", strokeClr); path.setAttribute("stroke-width","0.5"); return; }
      const cfg = regionData[region];
      const isHov = hovRegion === region;
      // Color semitransparente sin hover; color pleno en hover
      path.setAttribute("fill", isHov ? cfg.color : cfg.color+(dark?"CC":"BB"));
      path.setAttribute("stroke", strokeClr); path.setAttribute("stroke-width", isHov?"1.8":"0.6");
      path.setAttribute("stroke-linejoin","round");
      path.style.opacity = isHov?"1":"0.82"; path.style.cursor = "pointer"; path.style.transition = "fill .18s, opacity .18s";
      path.onmouseenter = () => setHovRegion(region); path.onmouseleave = () => setHovRegion(null);
    });

    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(svgEl);
  }, [svgDoc, hovRegion, dark]);

  return (
    <div style={{ display: "flex", gap: 10, alignItems: "stretch", width: "100%" }}>
      {/* Mapa SVG o skeleton mientras carga */}
      <div style={{ position: "relative", flexShrink: 0, width: MAP_W, height: MAP_H }}>
        {svgDoc
          ? <div ref={containerRef} style={{ width: MAP_W, height: MAP_H }} />
          : <div style={{ width: MAP_W, height: MAP_H, borderRadius: 6, background: dark?"#1E3048":"#D8E8F4", animation: "ckPulse 1.4s infinite" }} />
        }
      </div>
      {/* Leyenda de regiones — el hover en la leyenda también activa el mapa */}
      <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, justifyContent: "center", alignItems: "flex-end" }}>
        {Object.entries(regionData).map(([key, r]) => (
          <div key={key}
            style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 8px", borderRadius:6, cursor:"pointer", width:"100%", background:hovRegion===key?(dark?"rgba(59,108,183,.15)":"rgba(59,108,183,.08)"):"transparent", border:`1px solid ${hovRegion===key?r.color+"66":"transparent"}`, transition:"all .15s" }}
            onMouseEnter={() => setHovRegion(key)} onMouseLeave={() => setHovRegion(null)}>
            <div style={{ width:9, height:9, borderRadius:2, background:r.color, flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, fontWeight:700, color:dark?"#C0D4E8":"#1A2438", lineHeight:1.2 }}>{r.label}</div>
              {/* Conteo solo visible cuando los datos están listos */}
              {!loading && <div style={{ fontSize:9, color:dark?"#6A8AA0":"#5a5f64", fontFamily:"'JetBrains Mono',monospace" }}>{r.datasets} datos</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  GeoDataCard — card de datos georreferenciados.
//  Usa data.geo_group (preseleccionado por useCKANData) como primera opción;
//  fallback a búsqueda en data.groups por nombre si no existe.
//  Si no encuentra el grupo muestra "—" sin crashear.
// ════════════════════════════════════════════════════════════════════════════════
export function GeoDataCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const color = "#f0850b";
  const allGroups = data?.groups || [];
  // geo_group preseleccionado por useCKANData; fallback por nombre si no existe
  const geoGroup  = data?.geo_group || allGroups.find(g => g.name?.toLowerCase().includes("geogr") || g.name?.toLowerCase().includes("geo"));
  const geoCount  = geoGroup?.count ?? null;
  return (
    <SpecialtyCard dark={dark} color={color} title="Datos Geográficos" href={PORTAL_SECTION_LINKS.geo}>
      <BigStat value={loading?"…":error?"—":(geoCount??"—")} label="Datos Georeferenciados" color={color} loading={loading} dark={dark}
        tooltip={<>Conjuntos con cobertura GIS, cartografía<br/>y datos espaciales del Ecuador</>}/>
      <EcuadorRegionMap geoCount={geoCount} groups={allGroups} loading={loading} dark={dark}/>
    </SpecialtyCard>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  EnvScene — ilustración SVG ambiental animada para EnvDataCard.
//  Escena completa con: cielo gradiente, sol con glow y rayos, dos nubes flotantes
//  a velocidades distintas, pájaros migratorios, montañas nevadas, terreno ondulado,
//  lago con ondas animadas y reflejo del sol, árboles en capas, arbustos, nenúfar,
//  gotas de lluvia con salpicadura al aterrizar, pato nadando de lado a lado,
//  pradera con hierba ondeando con viento (13 tallos con oscilación alterna),
//  flores de colores pulsantes, mariposa en trayectoria parabólica y rana saltando.
//  Todos los colores adaptan al tema dark/light. Animaciones SVG SMIL declarativas.
// ════════════════════════════════════════════════════════════════════════════════
function EnvScene({ dark }) {
  const sky1=dark?"#071828":"#D4F0FA",sky2=dark?"#0D2438":"#EBF8FD";
  const wat1=dark?"#083850":"#1AA8D8",wat2=dark?"#0A5070":"#4ECBEE",wat3=dark?"#0C6080":"#7ADAF5";
  const land=dark?"#163018":"#52B85E",land2=dark?"#0E2010":"#3A9648",hill=dark?"#1A3820":"#62C870";
  const leaf1=dark?"#1C4A22":"#43A847",leaf2=dark?"#122E16":"#2E7D32",leaf3=dark?"#245E2C":"#66BB6A";
  const trunk=dark?"#3E2608":"#6D4020",sun=dark?"#D4900A":"#FFD600",sunG=dark?"#D4900A22":"#FFD60022";
  const mtn1=dark?"#1A2E3A":"#7BB8C8",mtn2=dark?"#243848":"#9DCCD8",bird=dark?"#8AACCB":"#2A7A9A";
  return (
    <svg viewBox="0 0 140 190" width="100%" height="100%" style={{ display:"block", borderRadius:8 }}>
      <defs>
        <linearGradient id="esky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky2}/><stop offset="100%" stopColor={sky1}/></linearGradient>
        <linearGradient id="ewat" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={wat3}/><stop offset="55%" stopColor={wat2}/><stop offset="100%" stopColor={wat1}/></linearGradient>
        <linearGradient id="eland" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={land}/><stop offset="100%" stopColor={land2}/></linearGradient>
        <radialGradient id="esun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={sun} stopOpacity="1"/><stop offset="100%" stopColor={sunG} stopOpacity="0"/></radialGradient>
        <clipPath id="eClip"><rect width="140" height="190" rx="8"/></clipPath>
        <filter id="eBlur"><feGaussianBlur stdDeviation="2"/></filter>
      </defs>
      <g clipPath="url(#eClip)">
        <rect width="140" height="190" fill="url(#esky)"/>
        {/* Sol con glow pulsante + rayos */}
        <circle cx="112" cy="24" r="20" fill={sunG} filter="url(#eBlur)"><animate attributeName="r" values="20;26;20" dur="4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0.5;1" dur="4s" repeatCount="indefinite"/></circle>
        <circle cx="112" cy="24" r="9" fill="url(#esun)"><animate attributeName="opacity" values="1;0.85;1" dur="4s" repeatCount="indefinite"/></circle>
        {[0,30,60,90,120,150].map((a,i)=><line key={i} x1={112+Math.cos(a*Math.PI/180)*12} y1={24+Math.sin(a*Math.PI/180)*12} x2={112+Math.cos(a*Math.PI/180)*16} y2={24+Math.sin(a*Math.PI/180)*16} stroke={sun} strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>)}
        {/* Nube principal (más lenta) */}
        <g opacity={dark?"0.2":"0.92"}><ellipse cx="38" cy="18" rx="16" ry="7.5" fill="white"/><ellipse cx="25" cy="20" rx="11" ry="6.5" fill="white"/><ellipse cx="52" cy="20" rx="11" ry="5.5" fill="white"/><animateTransform attributeName="transform" type="translate" values="0,0;5,0;0,0" dur="11s" repeatCount="indefinite"/></g>
        {/* Nube secundaria (más rápida, más tenue) */}
        <g opacity={dark?"0.12":"0.6"}><ellipse cx="80" cy="12" rx="10" ry="5" fill="white"/><ellipse cx="70" cy="13" rx="7" ry="4" fill="white"/><ellipse cx="90" cy="13" rx="7" ry="4" fill="white"/><animateTransform attributeName="transform" type="translate" values="0,0;-4,0;0,0" dur="15s" repeatCount="indefinite"/></g>
        {/* Pájaros migratorios con trayectoria diagonal */}
        <g fill="none" stroke={bird} strokeWidth="1" strokeLinecap="round" opacity="0.65">{[{x:55,y:32,b:"0s"},{x:62,y:29,b:"0.3s"},{x:50,y:35,b:"0.6s"}].map((p,i)=><path key={i} d={`M${p.x},${p.y} Q${p.x+2},${p.y-2} ${p.x+4},${p.y}`}><animateTransform attributeName="transform" type="translate" values="0,0;8,-2;16,0;8,-2;0,0" dur="6s" begin={p.b} repeatCount="indefinite"/></path>)}</g>
        {/* Montañas nevadas de fondo */}
        <polygon points="55,72 82,38 109,72" fill={mtn1} opacity="0.65"/><polygon points="72,72 100,44 128,72" fill={mtn2} opacity="0.48"/>
        <polygon points="80,40 82,38 84,40 83,44 81,44" fill="white" opacity={dark?"0.4":"0.85"}/><polygon points="98,46 100,44 102,46 101,50 99,50" fill="white" opacity={dark?"0.3":"0.65"}/>
        {/* Colina suave de fondo */}
        <ellipse cx="70" cy="80" rx="78" ry="22" fill={hill} opacity="0.5"/>
        {/* Terreno principal ondulado */}
        <path d="M0,78 Q28,70 58,74 Q88,78 118,72 Q132,69 140,71 L140,190 L0,190 Z" fill="url(#eland)"/>
        {/* Lago con ondas animadas */}
        <path d="M10,87 Q35,82 60,85 Q85,88 110,83 Q125,80 140,82 L140,110 Q125,113 110,110 Q85,107 60,110 Q35,113 10,109 Q4,108 0,109 L0,87 Z" fill="url(#ewat)" opacity="0.94"/>
        {/* Dos paths de ondas que se desplazan hacia la izquierda */}
        <g opacity="0.28"><path d="M0,90 C18,87 36,93 54,90 C72,87 90,93 108,90 C122,88 132,90 140,90" fill="none" stroke={wat3} strokeWidth="1.8"><animateTransform attributeName="transform" type="translate" values="0,0;-54,0;-108,0" dur="3.2s" repeatCount="indefinite"/></path><path d="M54,90 C72,87 90,93 108,90 C122,88 132,90 194,90" fill="none" stroke={wat3} strokeWidth="1.8"><animateTransform attributeName="transform" type="translate" values="0,0;-54,0;-108,0" dur="3.2s" repeatCount="indefinite"/></path></g>
        {/* Reflejo del sol en el lago */}
        <ellipse cx="108" cy="95" rx="13" ry="2.5" fill={sun} opacity="0.22"><animate attributeName="rx" values="13;18;13" dur="3.5s" repeatCount="indefinite"/></ellipse>
        {/* Árbol izquierdo grande (3 capas de follaje) */}
        <rect x="12" y="56" width="6" height="26" fill={trunk} rx="2"/><ellipse cx="15" cy="48" rx="15" ry="17" fill={leaf2}/><ellipse cx="15" cy="43" rx="12" ry="14" fill={leaf1}/><ellipse cx="15" cy="38" rx="9" ry="10" fill={leaf3}/>
        {/* Árbol derecho pequeño */}
        <rect x="46" y="60" width="5" height="20" fill={trunk} rx="1.5"/><ellipse cx="48.5" cy="52" rx="12" ry="14" fill={leaf2}/><ellipse cx="48.5" cy="47" rx="9.5" ry="11" fill={leaf1}/><ellipse cx="48.5" cy="43" rx="7" ry="8" fill={leaf3}/>
        {/* Arbustos */}
        <ellipse cx="30" cy="82" rx="9" ry="5.5" fill={leaf1} opacity="0.85"/><ellipse cx="39" cy="81" rx="7" ry="4.5" fill={leaf2} opacity="0.75"/>
        {/* Nenúfar en el lago */}
        <g transform="translate(74,98)"><ellipse cx="0" cy="0" rx="5.5" ry="2.5" fill={dark?"#C0582A":"#E91E63"} opacity="0.85"><animate attributeName="ry" values="2.5;3.2;2.5" dur="3s" repeatCount="indefinite"/></ellipse><ellipse cx="0" cy="-1.2" rx="3.5" ry="2.2" fill={dark?"#D47050":"#F48FB1"} opacity="0.95"/></g>
        {/* Gotas de lluvia — caída + salpicadura al aterrizar */}
        {[{x:86,dur:"2.3s",del:"0s"},{x:96,dur:"2.3s",del:"0.85s"},{x:106,dur:"2.6s",del:"0.42s"}].map((g,i)=>(
          <g key={i}>
            <ellipse cx={g.x} cy="20" rx="2" ry="3.2" fill={wat2} opacity="0.9"><animate attributeName="cy" values="20;83;20" dur={g.dur} begin={g.del} repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0 0 1 1"/><animate attributeName="opacity" values="0.9;0.55;0" dur={g.dur} begin={g.del} repeatCount="indefinite"/></ellipse>
            {/* Salpicadura — se expande y desvanece al aterrizar */}
            <ellipse cx={g.x} cy="87" rx="3" ry="1" fill={wat3} opacity="0"><animate attributeName="opacity" values="0;0;0.75;0" dur={g.dur} begin={g.del} repeatCount="indefinite" keyTimes="0;0.74;0.85;1"/><animate attributeName="rx" values="2;2;7;2" dur={g.dur} begin={g.del} repeatCount="indefinite" keyTimes="0;0.74;0.9;1"/></ellipse>
          </g>
        ))}
        {/* Pato nadando de lado a lado */}
        <g opacity="0.72"><ellipse cx="32" cy="98" rx="5.5" ry="2.8" fill={dark?"#0A6080":"#0288D1"}><animateTransform attributeName="transform" type="translate" values="0,0;22,2;44,0;22,2;0,0" dur="9s" repeatCount="indefinite"/></ellipse><path d="M26,98 L22,95.5 L22,100.5 Z" fill={dark?"#0A6080":"#0288D1"}><animateTransform attributeName="transform" type="translate" values="0,0;22,2;44,0;22,2;0,0" dur="9s" repeatCount="indefinite"/></path></g>
        {/* Pradera inferior */}
        <rect x="0" y="116" width="140" height="74" fill={land2}/>
        {/* Borde ondulado de la pradera */}
        <path d="M0,116 Q10,112 20,116 Q30,112 40,116 Q50,112 60,116 Q70,112 80,116 Q90,112 100,116 Q110,112 120,116 Q130,112 140,116" fill="none" stroke={land} strokeWidth="2.8" opacity="0.85"/>
        {/* 13 tallos de hierba con oscilación alterna (i%2 determina dirección) */}
        {[6,16,26,36,46,56,66,76,86,96,106,116,128].map((x,i)=>(
          <g key={i} transform={`translate(${x},116)`}>
            <path d={`M0,0 Q${i%2===0?-2.5:2.5},-9 0,-15`} fill="none" stroke={leaf3} strokeWidth="1.8" strokeLinecap="round" opacity="0.9"><animateTransform attributeName="transform" type="rotate" values={`0 0 0;${i%2===0?2.5:-2.5} 0 0;0 0 0`} dur={`${2.2+(i%5)*0.4}s`} repeatCount="indefinite"/></path>
            <path d={`M2,0 Q${i%2===0?3:-1},-6 2,-10`} fill="none" stroke={leaf2} strokeWidth="1.4" strokeLinecap="round" opacity="0.7"><animateTransform attributeName="transform" type="rotate" values={`0 2 0;${i%2===0?-2:2} 2 0;0 2 0`} dur={`${1.8+(i%4)*0.35}s`} repeatCount="indefinite"/></path>
          </g>
        ))}
        {/* Flores de colores pulsantes */}
        {[18,48,78,110,132].map((x,i)=>(
          <g key={i} transform={`translate(${x},118)`}>
            <circle cx="0" cy="-5" r="2.8" fill={["#FF6B6B","#FFD700","#FF8C42","#E91E63","#AB47BC"][i]} opacity="0.9"><animate attributeName="r" values="2.8;3.4;2.8" dur={`${2+i*0.4}s`} repeatCount="indefinite"/></circle>
            <line x1="0" y1="-2" x2="0" y2="2" stroke={leaf2} strokeWidth="1.3"/>
          </g>
        ))}
        {/* Mariposa en trayectoria parabólica */}
        <g opacity="0.85"><path d="M28,132 Q24,126 20,129 Q24,133 28,132" fill={dark?"#D4900A":"#FFB300"}><animateTransform attributeName="transform" type="translate" values="0,0;20,-12;40,0;20,-12;0,0" dur="7s" repeatCount="indefinite"/></path><path d="M28,132 Q32,126 36,129 Q32,133 28,132" fill={dark?"#B87800":"#FFA000"}><animateTransform attributeName="transform" type="translate" values="0,0;20,-12;40,0;20,-12;0,0" dur="7s" repeatCount="indefinite"/></path></g>
        {/* Rana saltando — sube 2px y vuelve periódicamente */}
        <g transform="translate(58,114)" opacity="0.8"><ellipse cx="0" cy="0" rx="5" ry="3.5" fill={dark?"#1A5020":"#4CAF50"}/><circle cx="-2.5" cy="-2.5" r="2" fill={dark?"#1A5020":"#4CAF50"}/><circle cx="2.5" cy="-2.5" r="2" fill={dark?"#1A5020":"#4CAF50"}/><animate attributeName="transform" values="translate(58,114);translate(58,112);translate(58,114)" dur="2.5s" repeatCount="indefinite"/></g>
      </g>
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  EnvDataCard — card de datos ambientales (grupo "ambiente-y-agua" de CKAN).
//  Hace su propio fetch a /api/portal/search?fq=groups:ambiente-y-agua para los
//  datasets más recientes del grupo ambiental.
//  Espera a loading=false del hook padre para evitar race conditions.
//
//  Fallback si el fetch falla: filtra data.recent por keywords ambientales
//  (ambiente, agua, clima, etc.) para mostrar algo relevante sin el endpoint.
//
//  envGroup: busca primero en data.env_group (preseleccionado por useCKANData),
//  luego en data.groups con múltiples variantes de nombre del grupo ambiental.
// ════════════════════════════════════════════════════════════════════════════════
export function EnvDataCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const color  = "#f0850b";
  const lbl    = dark ? "#8AACCB" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";
  const BU = import.meta.env?.VITE_BACKEND_URL || "http://localhost:3001";
  const allGroups = data?.groups || [];
  // Búsqueda del grupo con múltiples variantes de nombre
  const envGroup = data?.env_group || allGroups.find(g => {
    const n = (g.name||"").toLowerCase().replace(/\s+/g,"-");
    return n.includes("ambiente")||n.includes("agua")||n.includes("ambiental");
  });
  const envCount = envGroup?.count ?? null;
  const [envDatasets, setEnvDatasets] = useState([]);
  const [envLoading,  setEnvLoading]  = useState(true);

  useEffect(() => {
    if (loading) return; // Espera al hook padre
    let cancelled = false;
    const fetchEnv = async () => {
      setEnvLoading(true);
      try {
        const res = await fetch(`${BU}/api/portal/search?fq=groups:ambiente-y-agua&rows=4&sort=metadata_modified+desc`, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error("no env");
        const json = await res.json();
        if (cancelled) return;
        setEnvDatasets((json.results||[]).map(d => ({ title:d.title, org:d.org||"—", modified:d.modified, url:d.url||PORTAL_URL+"/dataset", format:d.format||"—" })));
      } catch (_) {
        // Fallback: filtrar data.recent por keywords ambientales
        if (cancelled) return;
        const envKw = ["ambiente","ambiental","agua","clima","energia","biodiversidad","forestal","residuo","río","cuenca"];
        setEnvDatasets((data?.recent||[]).filter(d => envKw.some(k => `${d.title} ${d.org}`.toLowerCase().includes(k))).slice(0,4));
      } finally { if (!cancelled) setEnvLoading(false); }
    };
    fetchEnv();
    return () => { cancelled = true; };
  }, [loading, BU]);

  return (
    <SpecialtyCard dark={dark} color={color} title="Datos Ambientales" href={PORTAL_SECTION_LINKS.env}>
      <BigStat value={loading?"…":error?"—":(envCount??"—")} label="Datos de Ambiente y Agua" color={color} loading={loading} dark={dark}/>
      <div style={{ display:"flex", gap:12, alignItems:"stretch", flex:1, marginTop:8 }}>
        {/* Escena ambiental animada — ancho fijo 128px */}
        <div style={{ width:128, flexShrink:0 }}><EnvScene dark={dark}/></div>
        <div style={{ flex:1, display:"flex", flexDirection:"column", gap:4, minWidth:0 }}>
          <div style={{ fontSize:10, fontWeight:700, color:lbl, marginBottom:2 }}>Últimas publicaciones</div>
          {(envLoading||loading) && [1,2,3,4].map(i => (
            <div key={i} style={{ padding:"5px 8px", borderRadius:7, background:rowBg, border:`1px solid ${rowBdr}`, display:"flex", flexDirection:"column", gap:3, flex:1 }}>
              <Skel w="80%" h={9} dark={dark}/><Skel w="50%" h={7} dark={dark}/>
            </div>
          ))}
          {!envLoading && !loading && envDatasets.map((d,i) => (
            <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
              style={{ padding:"5px 8px", borderRadius:7, background:rowBg, border:`1px solid ${rowBdr}`, textDecoration:"none", display:"flex", flexDirection:"column", gap:2, transition:"background .12s", flex:1 }}
              onMouseEnter={e => e.currentTarget.style.background = dark?"rgba(91,154,59,.15)":"rgba(91,154,59,.08)"}
              onMouseLeave={e => e.currentTarget.style.background = rowBg}>
              <div style={{ fontSize:10, fontWeight:700, color:dark?"#C0D8F0":"#1A2438", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }} title={d.title}>{d.title}</div>
              <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                <span style={{ fontSize:9, color:lbl, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flex:1 }}>{d.org}</span>
                <span style={{ fontSize:8, color:dark?"#4A6A80":"#8AAAB8", flexShrink:0 }}>{d.modified}</span>
              </div>
            </a>
          ))}
          {/* CTA si no hay datasets disponibles */}
          {!envLoading && !loading && envDatasets.length === 0 && (
            <a href={PORTAL_SECTION_LINKS.env} target="_blank" rel="noopener noreferrer"
              style={{ padding:"6px 10px", borderRadius:7, background:rowBg, border:`1px solid ${color}44`, textDecoration:"none", textAlign:"center", fontSize:10, color, fontWeight:600 }}>
              Ver Datos Ambientales →
            </a>
          )}
        </div>
      </div>
    </SpecialtyCard>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  PortalSection — sección completa del portal CKAN en el dashboard.
//  Estructura de dos filas separadas por un divisor horizontal:
//
//  Fila superior (portal-top-grid): CKANSiteStatsCard | GeoDataCard | EnvDataCard
//  Fila inferior (portal-bottom-grid): AnticorrupcionCard | CKANGroupsCard |
//                                      CKANOrgsCard | CKANRecentCard
//
//  Las clases CSS portal-top-grid y portal-bottom-grid están definidas en
//  styles.js y manejan el responsive: desktop = grid de columnas, mobile = columna.
// ════════════════════════════════════════════════════════════════════════════════
export function PortalSection({ dark, ckan }) {
  const bg  = dark ? "#131E2C" : "white";
  const bdr = dark ? "#1E3048" : "#D8E6F2";
  const shd = dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)";
  return (
    <div style={{ background:bg, borderRadius:16, boxShadow:shd, padding:"20px 24px", border:`1px solid ${bdr}`, display:"flex", flexDirection:"column", gap:20 }}>
      <div>
        <div style={{ fontSize:13, color:dark?"#ffffff":"#413e3e", fontWeight:700, textTransform:"uppercase", letterSpacing:.8, marginBottom:12 }}>
          Datos Globales
        </div>
        {/* Clase CSS responsive definida en styles.js */}
        <div className="portal-top-grid">
          <CKANSiteStatsCard ckan={ckan} dark={dark}/>
          <GeoDataCard       ckan={ckan} dark={dark}/>
          <EnvDataCard       ckan={ckan} dark={dark}/>
        </div>
      </div>
      {/* Separador horizontal */}
      <div style={{ height:1, background:bdr, opacity:0.6 }}/>
      <div>
        {/* Clase CSS responsive definida en styles.js */}
        <div className="portal-bottom-grid">
          <AnticorrupcionCard ckan={ckan} dark={dark}/>
          <CKANGroupsCard     ckan={ckan} dark={dark}/>
          <CKANOrgsCard       ckan={ckan} dark={dark}/>
          <CKANRecentCard     ckan={ckan} dark={dark}/>
        </div>
      </div>
    </div>
  );
}