import { useState, useCallback, useMemo, useEffect } from "react";
import * as XLSX from "xlsx";

const DCFG = {
  CONTEXTO: { color: "#3B6CB7", light: "#EEF3FB", dark: "#1E3E7A", border: "#A8BDE0" },
  DATOS:    { color: "#3B8FA8", light: "#EAF4F8", dark: "#1A5970",  border: "#8FCFE0" },
  IMPACTO:  { color: "#C0582A", light: "#FAF0EC", dark: "#7A2A0A",  border: "#E0A888" },
  USO:      { color: "#5B7FA6", light: "#EDF1F7", dark: "#2C4A6E",  border: "#A0BCDA" },
};
const DOMAINS = ["CONTEXTO", "DATOS", "IMPACTO", "USO"];
const CLR_OK   = "#4EB2AE";
const CLR_MID  = "#4E7AB2";
const CLR_WARN = "#F78614";
const CLR_NA   = "#8FA0B0";

const CODE_DESC = {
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

const CODE_PATTERNS = [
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

const CODE_SHORT = {
  "C-001":"Responsable y gestor DA","C-002":"Procesos de formación/capacitación","C-003":"Procesos participativos",
  "D-001":"Publicados vs. planificados","D-002":"Con diccionario y metadatos","D-003":"Conjuntos georreferenciados GIS",
  "D-004":"Con procedimientos de calidad","D-005":"Sin registro de descargas","D-006":"Actualizados según periodicidad",
  "U-001":"Descargas totales por portal","U-002":"Peticiones atendidas vía portal","U-003":"Iniciativas para apps/sistemas DA",
  "U-004":"Evaluación de usabilidad","U-005":"Conjuntos con API publicada",
  "I-001":"Iniciativas/proyectos colaborativos","I-002":"Estudios o publicaciones científicas",
  "I-003":"Conjuntos en proyectos ambientales","I-004":"Quejas sobre conjuntos de datos",
};

function matchCode(t) {
  const l = (t||"").toLowerCase();
  for (const p of CODE_PATTERNS) if (p.keywords.some(k=>l.includes(k.toLowerCase()))) return p.code;
  return null;
}
function detectIndicatorType(t) {
  const l = (t||"").toLowerCase();
  if (l.includes("responsable")||l.includes("gestor de datos")||l.includes("evaluación de la usabilidad")||l.includes("usabilidad en las plataformas")) return "bool";
  if (l.includes("porcentaje")) return "pct100";
  return "ratio";
}
function getSystemDenom(type, meta, n) {
  if (type==="bool") return n;
  if (type==="pct100") return 3800;
  return n*(meta||1);
}
function parseCell(raw, type) {
  if (raw===null||raw===undefined||raw==="") return {na:true};
  const s = String(raw).replace(/,/g,".").trim();
  if (["-","NAH","N/A","nan","N.A.",""].includes(s)) return {na:true};
  if (type==="bool") {
    const u = s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    if (u==="SI") return {na:false,isBool:true,boolVal:"SI",real:1,meta:1,cappedReal:1,pct:100};
    if (u==="NO") return {na:false,isBool:true,boolVal:"NO",real:0,meta:1,cappedReal:0,pct:0};
    return {na:true};
  }
  if (s.includes("/")) {
    const [rs,ms] = s.split("/"); const real=parseFloat(rs),meta=parseFloat(ms);
    if (isNaN(meta)||meta===0) return {na:true};
    const cr = Math.min(isNaN(real)?0:real,meta);
    return {na:false,isBool:false,real:isNaN(real)?0:real,meta,cappedReal:cr,pct:(cr/meta)*100};
  }
  const n = parseFloat(s);
  if (isNaN(n)) return {na:true};
  return {na:false,isBool:false,real:n,meta:n,cappedReal:n,pct:100};
}

function processExcel(rawData) {
  const header = rawData[0]||[];
  let domainCol=-1,indCol=-1;
  for (let c=0;c<header.length;c++) {
    const v = String(header[c]||"").trim().toUpperCase();
    if (v==="DOMINIO") domainCol=c;
    if (v==="INDICADOR") indCol=c;
  }
  if (domainCol===-1) domainCol=1;
  if (indCol===-1) indCol=2;
  const skipCols=new Set([domainCol,indCol]);
  const hkw=new Set(["dominio","indicador","formula de calculo","meta","sumatoria numerador","% cumplimiento meta","codigo","código"]);
  const entityCols=[];
  for (let c=Math.max(domainCol,indCol)+1;c<header.length;c++) {
    if (skipCols.has(c)) continue;
    const name=String(header[c]||"").trim();
    if (!name||hkw.has(name.toLowerCase())) continue;
    entityCols.push({name,col:c});
  }
  const totalEntities=entityCols.length;
  const knownDomains=new Set(["CONTEXTO","DATOS","IMPACTO","USO"]);
  const indicators=[];
  for (let r=1;r<rawData.length;r++) {
    const row=rawData[r]||[];
    const domain=String(row[domainCol]||"").trim().toUpperCase();
    const indText=String(row[indCol]||"").trim();
    if (!knownDomains.has(domain)||!indText||indText.toLowerCase().includes("promedio")) continue;
    const code=matchCode(indText)||`${domain[0]}-${String(indicators.filter(x=>x.domain===domain).length+1).padStart(3,"0")}`;
    const type=detectIndicatorType(indText);
    let meta=1;
    for (const {col} of entityCols) {
      const rv=row[col];
      if (rv!==null&&rv!==undefined&&rv!=="") {
        const sv=String(rv).replace(/,/g,".").trim();
        if (sv.includes("/")) { const m=parseFloat(sv.split("/")[1]); if (!isNaN(m)&&m>0) {meta=m;break;} }
        else break;
      }
    }
    indicators.push({row:r,domain,code,type,meta,indText,short:CODE_SHORT[code]||indText.substring(0,55)});
  }

  const indicatorGlobal={};
  for (const ind of indicators) {
    let sumCapped=0;
    for (const {col} of entityCols) { const p=parseCell(rawData[ind.row]?.[col]??null,ind.type); if (!p.na) sumCapped+=p.cappedReal??0; }
    const sd=getSystemDenom(ind.type,ind.meta,totalEntities);
    indicatorGlobal[ind.code]=sd>0?(sumCapped/sd)*100:0;
  }
  const domainGlobal={},domainIndGlobal={};
  for (const domain of DOMAINS) {
    const di=indicators.filter(i=>i.domain===domain);
    const pcts=di.map(i=>indicatorGlobal[i.code]).filter(v=>!isNaN(v));
    domainGlobal[domain]=pcts.length>0?pcts.reduce((a,b)=>a+b,0)/pcts.length:null;
    domainIndGlobal[domain]=di.map(i=>({...i,globalPct:indicatorGlobal[i.code]}));
  }
  const vd=DOMAINS.map(d=>domainGlobal[d]).filter(v=>v!==null&&!isNaN(v));
  const globalPct=vd.length>0?vd.reduce((a,b)=>a+b,0)/vd.length:0;

  const entities=entityCols.map(({name,col})=>{
    const cells={},domainPcts={};
    for (const domain of DOMAINS) {
      const di=indicators.filter(i=>i.domain===domain);
      const ip=[];
      for (const ind of di) {
        const p=parseCell(rawData[ind.row]?.[col]??null,ind.type);
        cells[`${domain}_${ind.row}`]={...p,indicator:ind};
        if (!p.na) ip.push(p.pct??0);
      }
      domainPcts[domain]=ip.length>0?ip.reduce((a,b)=>a+b,0)/ip.length:null;
    }
    const vdom=DOMAINS.map(d=>domainPcts[d]).filter(v=>v!==null);
    return {name,col,cells,domainPcts,globalPct:vdom.length>0?vdom.reduce((a,b)=>a+b,0)/vdom.length:null};
  });

  const c001=indicators.find(i=>i.code==="C-001");
  const radarEntities=c001?entities.filter(e=>{const cell=e.cells[`CONTEXTO_${c001.row}`];return cell&&!cell.na&&cell.isBool&&cell.boolVal==="SI";}):entities;
  const radarCount=radarEntities.length;

  const radarIndicatorGlobal={};
  for (const ind of indicators) {
    let sum=0;
    for (const ent of radarEntities) { const p=ent.cells[`${ind.domain}_${ind.row}`]; if (p&&!p.na) sum+=p.cappedReal??0; }
    if (ind.type==="bool") radarIndicatorGlobal[ind.code]=radarCount>0?(sum/radarCount)*100:0;
    else if (ind.type==="pct100") { const d=radarCount*100; radarIndicatorGlobal[ind.code]=d>0?(sum/d)*100:0; }
    else { const d=radarCount*(ind.meta||1); radarIndicatorGlobal[ind.code]=d>0?(sum/d)*100:0; }
  }
  const radarDomainGlobal={};
  for (const domain of DOMAINS) {
    const di=indicators.filter(i=>i.domain===domain);
    const pcts=di.map(i=>radarIndicatorGlobal[i.code]).filter(v=>!isNaN(v));
    radarDomainGlobal[domain]=pcts.length>0?pcts.reduce((a,b)=>a+b,0)/pcts.length:null;
  }
  const rv=DOMAINS.map(d=>radarDomainGlobal[d]).filter(v=>v!==null&&!isNaN(v));
  const radarGlobalPct=rv.length>0?rv.reduce((a,b)=>a+b,0)/rv.length:0;

  return {entities,globalPct,domainGlobal,domainIndGlobal,indicatorGlobal,totalEntities,indicators,radarIndicatorGlobal,radarDomainGlobal,radarGlobalPct,radarCount};
}

function pctColor(v) {
  if (v===null||v===undefined||isNaN(v)) return CLR_NA;
  if (v>=80) return CLR_OK;
  if (v>=50) return CLR_MID;
  return CLR_WARN;
}

const INST_LINKS={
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
function getInstLink(name) {
  const u=name.toUpperCase();
  for (const [k,url] of Object.entries(INST_LINKS)) if (u.includes(k)) return url;
  return `https://www.google.com/search?q=${encodeURIComponent(name+" Ecuador institución")}`;
}

// ─── DARK MODE STYLES ───────────────────────────────────────────────────────
function getStyles(dark) {
  return `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body,#root{width:100%;min-height:100vh;overflow-x:hidden}
body{font-family:'Outfit',system-ui,sans-serif;font-size:14px;background:${dark?"#0F1923":"#D6E8F5"};color:${dark?"#D0DCE8":"#1A2438"};-webkit-font-smoothing:antialiased;transition:background .3s,color .3s}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:${dark?"#1A2838":"#E8EFF7"}}
::-webkit-scrollbar-thumb{background:${dark?"#3A5070":"#B0BEC5"};border-radius:3px}
.db-root{width:100%;min-height:100vh;background:${dark?"#0F1923":"#D6E8F5"}}
.db-admin{width:100%;background:${dark?"#0A1420":"#1E2B3A"};border-bottom:1px solid ${dark?"#1E3048":"#2D3E52"};padding:8px 20px}
.db-admin-inner{display:flex;align-items:center;gap:12px;flex-wrap:wrap;max-width:1600px;margin:0 auto}
.db-main{max-width:1600px;margin:0 auto;padding:24px;display:flex;flex-direction:column;gap:20px}
.db-top-panel{background:${dark?"#131E2C":"white"};border-radius:16px;box-shadow:${dark?"0 2px 16px rgba(0,0,0,.3)":"0 2px 16px rgba(59,108,183,.08)"};padding:28px;display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start;border:1px solid ${dark?"#1E3048":"#D8E6F2"};overflow:visible;transition:background .3s,border-color .3s}
.db-radar-col{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:240px;flex-shrink:0}
.db-divider{width:1px;background:linear-gradient(to bottom,transparent,${dark?"#2A3E56":"#C8D8E8"},transparent);align-self:stretch;flex-shrink:0}
.db-charts-grid{flex:1;min-width:300px;display:grid;grid-template-columns:repeat(2,1fr);gap:14px}

.chart-card{background:${dark?"linear-gradient(145deg,#162030,#1A2A3C)":"linear-gradient(145deg,#E8F1FB,#D4E6F4)"};border:1.5px solid ${dark?"#253545":"#BDD0E8"};border-radius:14px;padding:16px 14px 14px;display:flex;flex-direction:column;gap:6px;position:relative;overflow:hidden;transition:transform .2s,box-shadow .2s;min-height:190px}
.chart-card::before{content:"";position:absolute;inset:0;background-image:radial-gradient(circle,${dark?"#2A4060":"#A8C4E0"}44 1.2px,transparent 1.2px);background-size:16px 16px;pointer-events:none;opacity:.7}
.chart-card:hover{transform:translateY(-2px);box-shadow:${dark?"0 8px 24px rgba(0,0,0,.4)":"0 8px 24px rgba(59,108,183,.13)"}}
.chart-card-title{font-size:12px;font-weight:700;color:${dark?"#B0C8E0":"#2A3A4E"};letter-spacing:.3px;position:relative;z-index:1}

.db-table-wrap{background:${dark?"#131E2C":"white"};border-radius:16px;box-shadow:${dark?"0 2px 16px rgba(0,0,0,.3)":"0 2px 16px rgba(59,108,183,.08)"};overflow:hidden;border:1px solid ${dark?"#1E3048":"#D8E6F2"};transition:background .3s}
.db-table-controls{padding:14px 20px;border-bottom:2px solid ${dark?"#1E3048":"#E8EEF7"};display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:${dark?"#0F1923":"#F7FAFE"}}
.db-table-scroll{overflow-x:auto;width:100%}
.db-table{border-collapse:collapse;width:100%;font-size:11px;white-space:nowrap}
.db-table th{border:1px solid ${dark?"#1E3048":"#D0D8E4"};padding:6px 8px;vertical-align:middle}
.db-table td{border:1px solid ${dark?"#1A2E44":"#D8E2EC"};padding:6px 8px;vertical-align:middle}
.db-table tbody tr:nth-child(odd) td{background:${dark?"#131E2C":"#FFFFFF"}}
.db-table tbody tr:nth-child(even) td{background:${dark?"#0F1923":"#F7FAFE"}}
.db-table tbody tr:hover td{background:${dark?"#1A2E44":"#EAF0F8"} !important;cursor:pointer}
.db-entity-cell{position:sticky;left:0;z-index:5;background:${dark?"#131E2C":"white"};border-right:2px solid ${dark?"#253D58":"#C0CDD8"} !important;color:${dark?"#C0D4E8":"#1A2438"};white-space:nowrap;min-width:140px;max-width:190px;overflow:hidden;text-overflow:ellipsis}
.db-table tbody tr:nth-child(even) .db-entity-cell{background:${dark?"#0F1923":"#F7FAFE"}}
.db-table tbody tr:hover .db-entity-cell{background:${dark?"#1A2E44":"#EAF0F8"} !important}
.code-chip{display:inline-flex;align-items:center;justify-content:center;padding:3px 7px;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;font-family:'JetBrains Mono',monospace;transition:opacity .15s,transform .15s;border:1.5px solid transparent;letter-spacing:.3px}
.code-chip:hover{opacity:.85;transform:scale(1.1)}
.tooltip-wrap{position:relative;display:inline-flex;align-items:center}
.tooltip-box{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);background:${dark?"#0A1420":"#1E2B3A"};color:${dark?"#C8DCF0":"white"};font-size:10px;font-family:'Outfit',sans-serif;padding:8px 11px;border-radius:8px;width:230px;white-space:normal;line-height:1.55;z-index:9999;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.28);opacity:0;transition:opacity .15s;border:1px solid ${dark?"#2A4060":"transparent"}}
.tooltip-wrap:hover .tooltip-box{opacity:1}
.db-modal-backdrop{position:fixed;inset:0;background:rgba(20,28,40,.55);backdrop-filter:blur(5px);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px}
.db-modal{background:${dark?"#131E2C":"white"};border-radius:16px;box-shadow:0 24px 64px rgba(20,28,40,.22);width:100%;max-width:740px;max-height:90vh;overflow-y:auto}
.db-modal-header{padding:18px 24px;border-bottom:2px solid ${dark?"#1E3048":"#EEF2F8"};display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;background:${dark?"#131E2C":"white"};z-index:10}
.ind-panel-backdrop{position:fixed;inset:0;background:rgba(20,28,40,.5);backdrop-filter:blur(5px);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px}
.ind-panel{background:${dark?"#131E2C":"white"};border-radius:16px;box-shadow:0 24px 64px rgba(20,28,40,.22);width:100%;max-width:900px;max-height:88vh;display:flex;flex-direction:column;overflow:hidden}
.ind-panel-header{padding:18px 24px;border-bottom:2px solid ${dark?"#1E3048":"#EEF2F8"};display:flex;justify-content:space-between;align-items:flex-start;flex-shrink:0}
.ind-panel-body{overflow-y:auto;flex:1}
input[type="text"],select{border:1.5px solid ${dark?"#2A3E56":"#C8D8E8"};border-radius:8px;padding:6px 12px;font-size:13px;outline:none;background:${dark?"#0F1923":"white"};font-family:'Outfit',sans-serif;color:${dark?"#C0D4E8":"#1A2438"}}
input:focus,select:focus{border-color:#3B6CB7;box-shadow:0 0 0 3px rgba(59,108,183,.12)}
button{cursor:pointer;border:none;outline:none}
.upload-zone{flex:1 1 200px;max-width:420px;border:2px dashed ${dark?"#2A3E56":"#3A4E64"};border-radius:10px;padding:6px 16px;text-align:center;cursor:pointer;color:${dark?"#5A7A9A":"#7A8DA6"};font-size:13px;transition:all .2s;font-family:'Outfit',sans-serif}
.upload-zone:hover,.upload-zone.drag{border-color:#3B6CB7;color:#3B6CB7;background:rgba(59,108,183,.06)}
.db-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px 20px;text-align:center}
@media(max-width:900px){.db-charts-grid{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.db-top-panel{flex-direction:column}.db-divider{width:100%;height:1px}.db-charts-grid{grid-template-columns:1fr}}
`;
}

function InfoTooltip({ code, dark }) {
  const desc = CODE_DESC[code];
  if (!desc) return null;
  return (
    <span className="tooltip-wrap" style={{ marginLeft:3 }}>
      <span style={{ width:14,height:14,borderRadius:"50%",background:"#3B6CB7",color:"white",fontSize:9,fontWeight:800,display:"inline-flex",alignItems:"center",justifyContent:"center",cursor:"help",flexShrink:0,lineHeight:1 }}>i</span>
      <span className="tooltip-box">{desc}</span>
    </span>
  );
}

// ─── RADAR CHART WITH TOOLTIPS ───────────────────────────────────────────────
function RadarChart({ indicatorData, totalCount, size=200, dark }) {
  const [hoveredCode, setHoveredCode] = useState(null);

  const PAD=70, svgW=size+PAD*2, svgH=size+PAD*2, cx=svgW/2, cy=svgH/2, maxR=size/2;
  const codes=Object.keys(indicatorData||[]);
  const n=codes.length;
  if (!n) return null;
  const angles=codes.map((_,i)=>(i/n)*2*Math.PI-Math.PI/2);
  const pt=(a,r)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
  const levels=[1,.75,.5,.25];
  const fills = dark
    ? ["#1A2A3C","#162030","#121A28","#0E1520"]
    : ["#E0E8F2","#E8EEF8","#EFF4FA","#F5F8FC"];
  const gridStroke = dark ? "#253545" : "#C8D4E0";
  const dc={C:DCFG.CONTEXTO.color,D:DCFG.DATOS.color,I:DCFG.IMPACTO.color,U:DCFG.USO.color};
  const dpts=codes.map((code,i)=>{ const v=Math.min(Math.max((indicatorData[code]??0)/100,0),1); return pt(angles[i],maxR*v); });

  const domainGroups={};
  codes.forEach((code,i)=>{
    const dom=code[0];
    if (!domainGroups[dom]) domainGroups[dom]=[];
    domainGroups[dom].push(i);
  });
  const domainLabelR = maxR + 52;
  const domainLabels = Object.entries(domainGroups).map(([key,idxs])=>{
    const midIdx = idxs[Math.floor(idxs.length/2)];
    const [lx,ly] = pt(angles[midIdx], domainLabelR);
    const fullName = {C:"CONTEXTO",D:"DATOS",I:"IMPACTO",U:"USO"}[key]||key;
    const lyAdjusted = key === "I" ? ly - 38 : ly;
    return { key, fullName, lx, ly: lyAdjusted };
  });

  const hoveredDesc = hoveredCode ? CODE_DESC[hoveredCode] : null;

  return (
    <div style={{ position:"relative", display:"inline-flex", flexDirection:"column", alignItems:"center" }}>
      <svg
        width={svgW} height={svgH}
        viewBox={`0 0 ${svgW} ${svgH}`}
        style={{ overflow:"visible", background: dark ? "#131E2C" : "white", borderRadius:8 }}
      >
        {levels.map((lv,i)=>(
          <polygon key={lv}
            points={angles.map(a=>pt(a,maxR*lv)).map(([x,y])=>`${x},${y}`).join(" ")}
            fill={fills[i]} stroke={gridStroke} strokeWidth=".7"
          />
        ))}
        {angles.map((a,i)=>{const[ex,ey]=pt(a,maxR);return<line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={gridStroke} strokeWidth=".7"/>;})}
        <polygon
          points={dpts.map(([x,y])=>`${x},${y}`).join(" ")}
          fill="rgba(59,108,183,0.07)" stroke="#3B6CB7" strokeWidth="1.6"
          strokeLinejoin="round" strokeDasharray="4 2"
        />
        {codes.map((code,i)=>{
          const[px,py]=dpts[i];
          const isHov = hoveredCode === code;
          return (
            <circle key={code} cx={px} cy={py} r={isHov ? 6 : 4}
              fill={dc[code[0]]||"#3B6CB7"} stroke="white" strokeWidth="1.5"
              style={{ cursor:"pointer", transition:"r .15s" }}
              onMouseEnter={() => setHoveredCode(code)}
              onMouseLeave={() => setHoveredCode(null)}
            />
          );
        })}
        {codes.map((code,i)=>{
          const lR=maxR+26,[lx,ly]=pt(angles[i],lR);
          let anchor="middle"; if(lx<cx-8)anchor="end"; if(lx>cx+8)anchor="start";
          const isHov = hoveredCode === code;
          return(
            <g key={code}
              style={{ cursor:"pointer" }}
              onMouseEnter={()=>setHoveredCode(code)}
              onMouseLeave={()=>setHoveredCode(null)}
            >
              {isHov && (
                <rect
                  x={anchor==="end"?lx-62:anchor==="start"?lx-2:lx-32}
                  y={ly-14} width={64} height={28} rx={4}
                  fill={dc[code[0]]||"#3B6CB7"} opacity=".15"
                />
              )}
              <text x={lx} y={ly-3} textAnchor={anchor} fontSize={isHov?"9":"8"} fontWeight="700"
                fill={dc[code[0]]||"#3B6CB7"} fontFamily="'Outfit',sans-serif">{code}</text>
              <text x={lx} y={ly+9} textAnchor={anchor} fontSize="9" fontWeight="600"
                fill={dark?"#8AAAC0":"#445566"} fontFamily="'JetBrains Mono',monospace">
                {indicatorData[code]!=null?`${indicatorData[code].toFixed(1)}%`:"—"}
              </text>
              {CODE_DESC[code] && (
                <g transform={`translate(${anchor==="end"?lx-54:anchor==="start"?lx+38:lx+22},${ly-8})`}>
                  <circle r="5" fill="#3B6CB7" opacity=".9"/>
                  <text textAnchor="middle" dominantBaseline="central" fontSize="7" fontWeight="800"
                    fill="white" fontFamily="'Outfit',sans-serif">i</text>
                </g>
              )}
            </g>
          );
        })}
        {domainLabels.map(({key,fullName,lx,ly})=>{
          const color=dc[key]||"#3B6CB7";
          let anchor="middle"; if(lx<cx-10)anchor="end"; if(lx>cx+10)anchor="start";
          return(
            <g key={key}>
              <rect x={anchor==="end"?lx-50:anchor==="start"?lx:lx-25} y={ly-11} width={50} height={14} rx={3} fill={color} opacity=".15"/>
              <text x={lx} y={ly} textAnchor={anchor} fontSize="8.5" fontWeight="800"
                fill={color} fontFamily="'Outfit',sans-serif" letterSpacing=".4">{fullName}</text>
            </g>
          );
        })}
        <text x={svgW/2} y={14} textAnchor="middle" fontSize="11" fontWeight="600"
          fill={dark?"#6A8AA0":"#5A6A7A"} fontFamily="'Outfit',sans-serif">
          Indicadores ({totalCount} inst.)
        </text>
      </svg>

      {hoveredCode && hoveredDesc && (
        <div style={{
          position:"absolute",
          bottom: -6,
          left: "50%",
          transform: "translateX(-50%) translateY(100%)",
          background: dark ? "#0A1420" : "#1E2B3A",
          color: dark ? "#C8DCF0" : "white",
          fontSize: 10,
          fontFamily: "'Outfit',sans-serif",
          padding: "8px 12px",
          borderRadius: 8,
          width: 240,
          lineHeight: 1.55,
          zIndex: 9999,
          pointerEvents: "none",
          boxShadow: "0 4px 20px rgba(0,0,0,.35)",
          border: `1px solid ${dark?"#2A4060":"rgba(255,255,255,.1)"}`,
          whiteSpace: "normal",
        }}>
          <div style={{ fontFamily:"'JetBrains Mono',monospace", fontWeight:700, fontSize:11, color: {C:DCFG.CONTEXTO.color,D:DCFG.DATOS.color,I:DCFG.IMPACTO.color,U:DCFG.USO.color}[hoveredCode[0]] || "#3B6CB7", marginBottom:4 }}>
            {hoveredCode}
          </div>
          {hoveredDesc}
        </div>
      )}
    </div>
  );
}

function SemiGaugeChart({ title, total, valueSi, labelSi, labelNo, c1="#3B6CB7", c2="#F78614", siNames=null, dark }) {
  const [hovered, setHovered] = useState(null);
  const [popup, setPopup] = useState(false);
  const R=54, sw=14, cx=90, cy=78;
  const toRad=deg=>(deg-180)*Math.PI/180;
  const arc=(s,e,r)=>{
    if (Math.abs(e-s)<0.01) return "";
    const clampedE = Math.min(e, 179.99);
    const sa=toRad(s),ea=toRad(clampedE),x1=cx+r*Math.cos(sa),y1=cy+r*Math.sin(sa),x2=cx+r*Math.cos(ea),y2=cy+r*Math.sin(ea);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${clampedE-s>=180?1:0} 1 ${x2} ${y2}`;
  };
  const tot = total > 0 ? total : 1;
  const siPct = Math.round((valueSi / tot) * 100);
  const noPct = 100 - siPct;
  const valueNo = total - valueSi;
  const dSi = (valueSi / tot) * 180;
  const dNo = (valueNo / tot) * 180;
  const OR = R + sw/2 + 2;
  const yesNames = siNames ? siNames.siList : null;
  const canClick = siNames !== null && yesNames && yesNames.length > 0;
  const trackColor = dark ? "#1E3048" : "#C8DCF0";
  const textColor = dark ? "#8AAAC0" : "#353535";
  const numColor = dark ? (hovered==="no"?c2:c1) : (hovered==="no"?c2:c1);

  return (
    <div className="chart-card"
      style={{ cursor:canClick?"pointer":"default", position:"relative" }}
      onClick={()=>canClick&&setPopup(true)}>
      <div className="chart-card-title" style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
        <span>{title}</span>
        {canClick && <span style={{ fontSize:8.5,color:dark?"#5A7A9A":"#363636",fontWeight:400 }}>Ver lista →</span>}
      </div>
      <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",position:"relative",zIndex:1 }}>
        <svg width={180} height={90} viewBox="0 0 180 90" style={{ overflow:"visible" }}>
          <path d={arc(0,180,OR)} fill="none" stroke={trackColor} strokeWidth={sw+3} strokeLinecap="round"/>
          <path d={arc(0,180,OR)} fill="none" stroke={dark?"#253A50":"#D8E8F4"} strokeWidth={sw} strokeLinecap="round"/>
          {dSi>0&&<path d={arc(0,dSi,OR)} fill="none" stroke={c1} strokeWidth={sw} strokeLinecap="round"
            onMouseEnter={e=>{e.stopPropagation();setHovered("si");}} onMouseLeave={()=>setHovered(null)}/>}
          {dNo>0&&<path d={arc(dSi,dSi+dNo,OR)} fill="none" stroke={c2} strokeWidth={sw} strokeLinecap="round"
            onMouseEnter={e=>{e.stopPropagation();setHovered("no");}} onMouseLeave={()=>setHovered(null)}/>}
          <text x={cx} y={cy-10} textAnchor="middle" fontSize="9" fill={textColor} fontFamily="'Outfit',sans-serif">
            {hovered==="si" ? labelSi : hovered==="no" ? labelNo : "Cumplen"}
          </text>
          <text x={cx} y={cy+12} textAnchor="middle" fontSize="24" fontWeight="800" fill={numColor} fontFamily="'JetBrains Mono',monospace">
            {hovered==="si" ? `${siPct}%` : hovered==="no" ? `${noPct}%` : valueSi}
          </text>
        </svg>
        <div style={{ display:"flex",gap:10,marginTop:4,flexWrap:"wrap",justifyContent:"center" }}>
          <div onMouseEnter={e=>{e.stopPropagation();setHovered("si");}} onMouseLeave={()=>setHovered(null)}
            style={{ display:"flex",alignItems:"center",gap:5 }}>
            <div style={{ width:8,height:8,borderRadius:"50%",background:c1,flexShrink:0 }}/>
            <span style={{ fontSize:9.5,color:dark?"#7A9AB8":"#5A6A7A",lineHeight:1.3 }}>{labelSi} <strong style={{color:c1}}>{siPct}%</strong></span>
          </div>
          <div onMouseEnter={e=>{e.stopPropagation();setHovered("no");}} onMouseLeave={()=>setHovered(null)}
            style={{ display:"flex",alignItems:"center",gap:5 }}>
            <div style={{ width:8,height:8,borderRadius:"50%",background:c2,flexShrink:0 }}/>
            <span style={{ fontSize:9.5,color:dark?"#7A9AB8":"#5A6A7A",lineHeight:1.3 }}>{labelNo} <strong style={{color:c2}}>{noPct}%</strong></span>
          </div>
        </div>
      </div>
      {popup && canClick && (
        <div style={{ position:"absolute",inset:0,background:dark?"#131E2C":"white",borderRadius:14,zIndex:30,display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:"0 8px 32px rgba(20,30,60,.18)",border:`2px solid ${c1}` }}
          onClick={e=>e.stopPropagation()}>
          <div style={{ padding:"10px 14px",background:c1,display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0 }}>
            <div>
              <div style={{ color:"white",fontWeight:700,fontSize:11 }}>✓ {labelSi}</div>
              <div style={{ color:"rgba(255,255,255,.8)",fontSize:9.5 }}>{valueSi} de {total} instituciones · {siPct}%</div>
            </div>
            <button onClick={()=>setPopup(false)} style={{ background:"rgba(255,255,255,.2)",border:"none",borderRadius:"50%",width:22,height:22,color:"white",fontWeight:800,fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}>×</button>
          </div>
          <div style={{ overflowY:"auto",flex:1,padding:"6px 0" }}>
            {yesNames.map((name,i)=>(
              <div key={i} style={{ padding:"5px 14px",fontSize:10,color:dark?"#A0C0D8":"#2A3A4E",borderBottom:`1px solid ${dark?"#1A2C40":"#F0F4FA"}`,display:"flex",alignItems:"center",gap:6 }}>
                <div style={{ width:6,height:6,borderRadius:"50%",background:c1,flexShrink:0 }}/>
                <a href={getInstLink(name)} target="_blank" rel="noopener noreferrer" style={{ color:"#3B6CB7",textDecoration:"none" }} onClick={e=>e.stopPropagation()}>{name}</a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const DOMAIN_CHART_LABELS = {
  "C-001": "Gestor y Responsable",
  "C-002": "Capacitación Funcionarios",
  "C-003": "Procesos Participativos",
  "D-001": "Publicación vs Planificación",
  "D-002": "Diccionario y Metadatos",
  "D-003": "Datos Georreferenciados",
  "D-004": "Criterios de Calidad",
  "D-005": "Sin Registro Descargas",
  "D-006": "Actualización Periódica",
  "U-001": "Descargas Totales",
  "U-002": "Peticiones Atendidas",
  "U-003": "Iniciativas Apps/Sistemas",
  "U-004": "Evaluación Usabilidad",
  "U-005": "API Publicada",
  "I-001": "Proyectos Colaborativos",
  "I-002": "Publicaciones Científicas",
  "I-003": "Proyectos Ambientales",
  "I-004": "Quejas Recibidas",
};

function DomainGaugeChart({ domain, dash, dark }) {
  const cfg = DCFG[domain];
  const { entities, indicators, radarIndicatorGlobal } = dash;
  const domInds = indicators.filter(i => i.domain === domain);
  if (domInds.length === 0) return null;

  const bestInd = domInds.reduce((best, ind) => {
    const pct = radarIndicatorGlobal[ind.code] ?? 0;
    return pct > (radarIndicatorGlobal[best.code] ?? 0) ? ind : best;
  }, domInds[0]);

  const total = entities.length;
  let valueSi = 0;
  const siList = [], noList = [];

  if (bestInd.type === "bool") {
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && c.isBool) {
        if (c.boolVal === "SI") { valueSi++; siList.push(e.name); }
        else noList.push(e.name);
      } else {
        noList.push(e.name);
      }
    });
  } else {
    let metaSum = 0, realSum = 0;
    entities.forEach(e => {
      const c = e.cells[`${domain}_${bestInd.row}`];
      if (c && !c.na && !c.isBool) {
        metaSum += c.meta ?? 0;
        realSum += c.cappedReal ?? 0;
        if ((c.pct ?? 0) >= 50) siList.push(e.name);
        else noList.push(e.name);
      } else {
        noList.push(e.name);
      }
    });
    valueSi = siList.length;
  }

  const chartTitle = DOMAIN_CHART_LABELS[bestInd.code] || CODE_SHORT[bestInd.code] || bestInd.short;
  const labelSi = `Con ${chartTitle}`;
  const labelNo = `Sin ${chartTitle}`;

  return (
    <SemiGaugeChart
      title={chartTitle}
      total={total}
      valueSi={valueSi}
      labelSi={labelSi}
      labelNo={labelNo}
      c1={cfg.color}
      c2="#F78614"
      siNames={{ siList, noList }}
      dark={dark}
    />
  );
}

function HorizontalGaugeChart({ title, total, valueSi, labelSi, labelNo, c1="#3B6CB7", c2="#F78614", dark }) {
  const [hovered, setHovered] = useState(null);
  const tot = total > 0 ? total : 1;
  const siPct = Math.round((valueSi / tot) * 100);
  const noPct = 100 - siPct;
  const valueNo = total - valueSi;
  return (
    <div style={{ background:dark?"linear-gradient(145deg,#162030,#1A2A3C)":"linear-gradient(145deg,#E8F1FB,#D4E6F4)", border:`1.5px solid ${dark?"#253545":"#BDD0E8"}`, borderRadius:14, padding:"14px 18px", display:"flex", flexDirection:"column", gap:8, position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute",inset:0,backgroundImage:`radial-gradient(circle,${dark?"#2A4060":"#A8C4E0"}44 1.2px,transparent 1.2px)`,backgroundSize:"16px 16px",pointerEvents:"none",opacity:.6 }}/>
      <div style={{ fontSize:12,fontWeight:700,color:dark?"#B0C8E0":"#2A3A4E",position:"relative",zIndex:1 }}>{title}</div>
      <div style={{ position:"relative",zIndex:1 }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5 }}>
          <span style={{ fontSize:10,color:dark?"#7A9AB8":"#5A6A7A" }}>
            {hovered==="si"
              ? <><strong style={{color:c1}}>{labelSi}</strong> — {valueSi} inst.</>
              : hovered==="no"
                ? <><strong style={{color:c2}}>{labelNo}</strong> — {valueNo} inst.</>
                : <span><strong style={{color:c1}}>{valueSi}</strong> de <strong style={{color:dark?"#C0D4E8":"#1A2438"}}>{total}</strong> instituciones</span>}
          </span>
          <span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:12,fontWeight:800,color:hovered==="si"?c1:hovered==="no"?c2:c1 }}>
            {hovered==="no" ? `${noPct}%` : `${siPct}%`}
          </span>
        </div>
        <div style={{ height:10,background:dark?"#1E3048":"#C8DCF0",borderRadius:5,overflow:"hidden",cursor:"pointer" }}>
          <div style={{ display:"flex",height:"100%" }}>
            <div style={{ width:`${siPct}%`,background:c1,transition:"width .5s ease",minWidth:siPct>0?2:0 }}
              onMouseEnter={()=>setHovered("si")} onMouseLeave={()=>setHovered(null)}/>
            <div style={{ flex:1,background:c2,opacity:.7,minWidth:noPct>0?2:0 }}
              onMouseEnter={()=>setHovered("no")} onMouseLeave={()=>setHovered(null)}/>
          </div>
        </div>
        <div style={{ display:"flex",justifyContent:"space-between",marginTop:5 }}>
          <div style={{ display:"flex",alignItems:"center",gap:4 }}>
            <div style={{ width:7,height:7,borderRadius:"50%",background:c1,flexShrink:0 }}/>
            <span style={{ fontSize:9,color:dark?"#7A9AB8":"#5A6A7A" }}>{labelSi} <strong style={{color:c1}}>{siPct}%</strong></span>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:4 }}>
            <div style={{ width:7,height:7,borderRadius:"50%",background:c2,flexShrink:0 }}/>
            <span style={{ fontSize:9,color:dark?"#7A9AB8":"#5A6A7A" }}>{labelNo} <strong style={{color:c2}}>{noPct}%</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// PORTAL DATOS ABIERTOS — live CKAN
// ════════════════════════════════════════════════════════════════════════════
const PORTAL_URL = "https://datosabiertos.presidencia.gob.ec";
const BACKEND_URL = "http://localhost:3001";

// ── Hook: fetch CKAN data ─────────────────────────────────────────────────────
function useCKANData() {
  const [state, setState] = useState({ loading:true, error:false, data:null });

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/portal/stats`, {
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) throw new Error(`Backend HTTP ${res.status}`);
        const json = await res.json();
        if (json.error) throw new Error(json.error);
        if (cancelled) return;

        // ── FIX #5: organizations count — do a second call to get the real total ──
        // The /stats endpoint only returns top 10 orgs (limit:10). 
        // We fetch org_total from a separate summary call.
        let orgs_total = json.summary?.organizations ?? null;
        try {
          const orgRes = await fetch(`${BACKEND_URL}/api/portal/organizations?limit=200`, {
            signal: AbortSignal.timeout(8000),
          });
          if (orgRes.ok) {
            const orgJson = await orgRes.json();
            const orgList = orgJson.organizations || [];
            if (orgList.length > 0) orgs_total = orgList.length;
          }
        } catch (_) {}

        const data = {
          total:        json.summary?.datasets    ?? null,
          orgs_total,
          groups_total: json.summary?.groups    ?? null,
          recent:   (json.recent_datasets || []).map(d => ({
            title:     d.title,
            org:       d.org || "—",
            modified:  d.modified,
            resources: d.resources || 0,
            url:       d.url || PORTAL_URL + "/dataset",
            format:    d.format || "—",
          })),
          groups:   (json.groups_chart || []).map(g => ({
            name:  g.name,
            count: g.count,
          })),
          orgs:     (json.top_orgs || []).map(o => ({
            name:  o.name,
            count: o.count,
          })),
          formats:  json.formats || [],
          activity: (json.recent_activity || []).map(a => ({
            type:      a.type,
            package:   a.package,
            timestamp: a.timestamp,
            url:       a.url,
          })),
          geo_group:  (json.groups_chart || []).find(g =>
            g.name?.toLowerCase().includes("geogr") ||
            g.name?.toLowerCase().includes("geo")
          ) ?? null,
          env_group:  (json.groups_chart || []).find(g =>
            g.name?.toLowerCase().includes("ambiente") ||
            g.name?.toLowerCase().includes("ambiental") ||
            g.name?.toLowerCase().includes("agua")
          ) ?? null,
        };
        setState({ loading:false, error:false, data });
      } catch (err) {
        if (cancelled) return;
        setState({ loading:false, error:true, data:null });
      }
    };
    run();
    return () => { cancelled = true; };
  }, []);

  return state;
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
function Skel({ w="100%", h=10, dark }) {
  return <div style={{ height:h, width:w, borderRadius:4,
    background:dark?"#1E3048":"#D8E8F4",
    animation:"ckPulse 1.4s ease-in-out infinite" }}/>;
}

// ── Card shell ────────────────────────────────────────────────────────────────
function PortalCard({ dark, children, title, badge }) {
  const bg  = dark ? "linear-gradient(145deg,#142030,#1A2A3E)" : "linear-gradient(145deg,#EDF4FD,#DAEBf8)";
  const bdr = dark ? "#2A3E58" : "#AACCE0";
  const dot = dark ? "#2A3E58" : "#A0C4DC";
  const ttl = dark ? "#D0E8F8" : "#0E1E30";
  return (
    <div style={{ background:bg, border:`1.5px solid ${bdr}`, borderRadius:14,
      padding:"14px 16px", display:"flex", flexDirection:"column", gap:8,
      position:"relative", overflow:"hidden", minHeight:200 }}>
      <style>{`@keyframes ckPulse{0%,100%{opacity:.4}50%{opacity:1}} @keyframes livePing{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
      <div style={{ position:"absolute",inset:0,
        backgroundImage:`radial-gradient(circle,${dot}33 1.2px,transparent 1.2px)`,
        backgroundSize:"16px 16px",pointerEvents:"none",opacity:.6 }}/>
      <div style={{ position:"relative",zIndex:1,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
        <div style={{ fontSize:12,fontWeight:800,color:ttl,letterSpacing:.1 }}>{title}</div>
        {badge}
      </div>
      <div style={{ position:"relative",zIndex:1,flex:1,display:"flex",flexDirection:"column",gap:6 }}>
        {children}
      </div>
    </div>
  );
}

// ── Card: Últimas publicaciones ────────────────────────────────────────────────
function CKANRecentCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";

  const rawRecent = data?.recent || [];
  const seenT = new Set();
  const recent = rawRecent.filter(d => {
    const key = (d.title || "").toLowerCase().trim();
    if (!key || seenT.has(key)) return false;
    seenT.add(key);
    return true;
  }).slice(0, 3);

  const LiveBadge = () => (
    <div style={{ display:"flex",alignItems:"center",gap:4,
      background:dark?"#0D2318":"#E6F9F0",borderRadius:20,padding:"2px 7px" }}>
      <div style={{ width:6,height:6,borderRadius:"50%",background:"#4EB2AE",
        boxShadow:"0 0 0 3px rgba(78,178,174,.2)",animation:"livePing 2s infinite" }}/>
    </div>
  );

  return (
    <PortalCard dark={dark} title="Últimas publicaciones" badge={<LiveBadge/>}>
      {loading && [1,2,3].map(i => (
        <div key={i} style={{ padding:"8px 10px",borderRadius:8,background:rowBg,
          border:`1px solid ${rowBdr}`,display:"flex",flexDirection:"column",gap:5 }}>
          <Skel w="78%" h={10} dark={dark}/>
          <Skel w="48%" h={8}  dark={dark}/>
        </div>
      ))}
      {error && (
        <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",
          justifyContent:"center",gap:5,textAlign:"center" }}>
          <div style={{ fontSize:11,fontWeight:600,color:lblClr,lineHeight:1.5 }}>
            Backend no disponible
          </div>
        </div>
      )}
      {!loading && !error && recent.map((d, i) => (
        <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
          style={{ padding:"7px 10px",borderRadius:8,background:rowBg,border:`1px solid ${rowBdr}`,
            textDecoration:"none",display:"flex",flexDirection:"column",gap:4,transition:"background .15s" }}
          onMouseEnter={e=>e.currentTarget.style.background=dark?"rgba(59,108,183,.12)":"rgba(59,108,183,.07)"}
          onMouseLeave={e=>e.currentTarget.style.background=rowBg}>
          <div style={{ fontSize:11,fontWeight:700,color:dark?"#C0D8F0":"#1A2438",
            overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",lineHeight:1.3 }}
            title={d.title}>{d.title}</div>
          <div style={{ display:"flex",gap:6,alignItems:"center" }}>
            <span style={{ fontSize:10,fontWeight:500,color:lblClr,overflow:"hidden",
              textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1 }}>{d.org}</span>
            <span style={{ fontSize:9,fontWeight:500,color:dark?"#4A6A80":"#8AAAB8",
              flexShrink:0 }}>{d.modified}</span>
            {d.format && d.format !== "—" && (
              <span style={{ fontSize:9,fontWeight:700,color:"#3B8FA8",
                background:dark?"#0D2030":"#E0F2F8",borderRadius:4,padding:"1px 5px",flexShrink:0 }}>
                {d.format}
              </span>
            )}
          </div>
        </a>
      ))}
      {!loading && !error && data?.total !== null && data?.total !== undefined && (
        <div style={{ fontSize:10,fontWeight:500,color:dark?"#3A5A70":"#8AAAB8",textAlign:"right",marginTop:"auto" }}>
          {data.total.toLocaleString("es-EC")} conjuntos totales
        </div>
      )}
    </PortalCard>
  );
}

// ── Card: Conjuntos por temática ──────────────────────────────────────────────
function CKANGroupsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const BAR_COLORS = ["#3B6CB7","#3B8FA8","#5B7FA6","#4EB2AE","#C0582A","#4E7AB2","#3B8FA8"];
  const [hov, setHov] = useState(null);

  const badge = <a href={PORTAL_URL+"/group"} target="_blank" rel="noopener noreferrer"
    style={{ fontSize:8,color:"#3B6CB7",background:dark?"#162848":"#E0EBF8",
      borderRadius:4,padding:"2px 6px",textDecoration:"none",fontFamily:"'JetBrains Mono',monospace" }}>
    ↗ grupos
  </a>;

  const groups = data?.groups || [];
  const maxC   = groups[0]?.count || 1;

  return (
    <PortalCard dark={dark} title="Conjuntos por temática" badge={badge}>
      {loading && [85,70,55,45,35,25,18].map((w,i) => (
        <div key={i} style={{ display:"flex",alignItems:"center",gap:5 }}>
          <Skel w="35%" h={8} dark={dark}/>
          <div style={{ flex:1,height:9,borderRadius:3,
            background:dark?"#1E3048":"#D8E8F4",
            animation:"ckPulse 1.4s ease-in-out infinite" }}/>
          <Skel w="14px" h={8} dark={dark}/>
        </div>
      ))}
      {error && (
        <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:6,textAlign:"center" }}>
          <div style={{ fontSize:22 }}>🔌</div>
          <div style={{ fontSize:10,color:lblClr,lineHeight:1.5 }}>API no disponible</div>
          <a href={PORTAL_URL+"/group"} target="_blank" rel="noopener noreferrer"
            style={{ fontSize:10,color:"#3B6CB7",textDecoration:"none",
              background:dark?"#162848":"#EAF2FC",borderRadius:6,padding:"4px 10px",
              border:`1px solid ${dark?"#253545":"#C8DDF4"}` }}>Ver grupos ↗</a>
        </div>
      )}
      {!loading && !error && groups.length > 0 && groups.map((g, i) => {
        const isH = hov === g.name;
        return (
          <div key={g.name} style={{ display:"flex",alignItems:"center",gap:5 }}
            onMouseEnter={()=>setHov(g.name)} onMouseLeave={()=>setHov(null)}>
            <div style={{ width:82,fontSize:8,color: isH ? BAR_COLORS[i%BAR_COLORS.length] : lblClr,
              textAlign:"right",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",
              flexShrink:0,fontWeight: isH?"600":"400",transition:"color .12s" }} title={g.name}>
              {g.name.length>13 ? g.name.slice(0,13)+"…" : g.name}
            </div>
            <div style={{ flex:1,height:9,background:barBg,borderRadius:3,overflow:"hidden" }}>
              <div style={{ height:"100%",width:`${(g.count/maxC)*100}%`,
                background:BAR_COLORS[i%BAR_COLORS.length],borderRadius:3,
                opacity: isH ? 1 : 0.75, transition:"opacity .12s,width .5s" }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:9,fontWeight:700,
              color: isH ? BAR_COLORS[i%BAR_COLORS.length] : numClr,
              width:24,textAlign:"right",flexShrink:0,transition:"color .12s" }}>{g.count}</div>
          </div>
        );
      })}
      {!loading && !error && groups.length === 0 && (
        <div style={{ fontSize:9,color:lblClr,textAlign:"center",marginTop:12 }}>Sin datos de temáticas</div>
      )}
    </PortalCard>
  );
}

// ── FIX #3: Top instituciones con nombre COMPLETO (sin abreviaturas) ──────────
function CKANOrgsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lblClr = dark ? "#A0C0D8" : "#445566";
  const numClr = dark ? "#C8E0F4" : "#1A2438";
  const barBg  = dark ? "#1E3048" : "#D0E4F4";
  const [hov, setHov] = useState(null);

  const orgs = data?.orgs || [];
  const maxC = orgs[0]?.count || 1;
  const BAR  = ["#3B6CB7","#4E7AB2","#5B7FA6","#6A8FB8","#4EB2AE","#3B8FA8"];

  return (
    <PortalCard dark={dark} title="Top instituciones publicadoras">
      {loading && [90,75,60,45,35,25].map((w,i) => (
        <div key={i} style={{ display:"flex",alignItems:"center",gap:5 }}>
          <Skel w="38%" h={9} dark={dark}/>
          <div style={{ flex:1,height:10,borderRadius:3,
            background:dark?"#1E3048":"#D8E8F4",animation:"ckPulse 1.4s infinite" }}/>
          <Skel w="22px" h={9} dark={dark}/>
        </div>
      ))}
      {error && (
        <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",
          justifyContent:"center",gap:5,textAlign:"center" }}>
          <div style={{ fontSize:11,fontWeight:600,color:lblClr }}>Backend no disponible</div>
        </div>
      )}
      {/* FIX: nombre completo truncado con tooltip, sin abreviaturas */}
      {!loading && !error && orgs.length > 0 && orgs.map((o, i) => {
        const isH   = hov === o.name;
        const barC  = BAR[i % BAR.length];
        // Truncar nombre a 22 chars para el label, pero mostrar completo en tooltip
        const displayName = o.name.length > 22 ? o.name.slice(0, 22) + "…" : o.name;
        return (
          <div key={o.name} style={{ display:"flex",alignItems:"center",gap:6 }}
            onMouseEnter={()=>setHov(o.name)} onMouseLeave={()=>setHov(null)}
            title={o.name}>
            <div style={{
              width:90, fontSize:9, fontWeight: isH ? 600 : 400,
              color: isH ? barC : lblClr,
              textAlign:"right", flexShrink:0, transition:"color .12s",
              overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
              fontFamily:"'Outfit',sans-serif",
            }}>
              {displayName}
            </div>
            <div style={{ flex:1,height:10,background:barBg,borderRadius:3,overflow:"hidden" }}>
              <div style={{ height:"100%",width:`${(o.count/maxC)*100}%`,
                background:barC,borderRadius:3,
                opacity: isH ? 1 : 0.75,
                transition:"opacity .12s,width .6s" }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:10,fontWeight:800,
              color: isH ? barC : numClr,
              width:28,textAlign:"right",flexShrink:0,transition:"color .12s" }}>
              {o.count}
            </div>
          </div>
        );
      })}
      {!loading && !error && orgs.length === 0 && (
        <div style={{ fontSize:10,fontWeight:500,color:lblClr,textAlign:"center",marginTop:12 }}>
          Sin datos de organizaciones
        </div>
      )}
    </PortalCard>
  );
}

// ── FIX #4: Más visitados (con fallback a temáticas) ──────────────────────────
function CKANPopularCard({ ckan, dark }) {
  const { loading: ckanLoading, error: ckanError, data: ckanData } = ckan;
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState("loading"); // "popular" | "groups" | "error"
  const [localLoading, setLocalLoading] = useState(true);

  const lblClr = dark ? "#A0C0D8" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";
  const BAR_COLORS = ["#3B6CB7","#3B8FA8","#5B7FA6","#4EB2AE","#C0582A","#4E7AB2"];

  useEffect(() => {
    if (ckanLoading) return;
    const tryPopular = async () => {
      try {
        // Try views_recent sort first
        const PROXY = "https://corsproxy.io/?";
        const url = PROXY + encodeURIComponent(
          `${PORTAL_URL}/api/3/action/package_search?rows=5&sort=views_recent+desc`
        );
        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        const json = await res.json();
        if (json?.success && json.result?.results?.length > 0) {
          const popular = json.result.results.map(d => ({
            title:    d.title || d.name,
            org:      d.organization?.display_name || d.organization?.name || "—",
            views:    d.tracking_summary?.recent ?? d.tracking_summary?.total ?? null,
            url:      `${PORTAL_URL}/dataset/${d.name}`,
            format:   d.resources?.[0]?.format || "—",
            count:    null,
          }));
          setItems(popular);
          setMode("popular");
        } else {
          throw new Error("no views data");
        }
      } catch (_) {
        // Fallback: use groups from already loaded ckan data
        const groups = ckanData?.groups || [];
        if (groups.length > 0) {
          setItems(groups.slice(0, 5).map(g => ({
            title: g.name, count: g.count, views: null, org: null, url: `${PORTAL_URL}/group`, format: null,
          })));
          setMode("groups");
        } else {
          setMode("error");
        }
      } finally {
        setLocalLoading(false);
      }
    };
    tryPopular();
  }, [ckanLoading, ckanData]);

  const loading = ckanLoading || localLoading;
  const maxC = items[0]?.count || 1;
  const maxV = items[0]?.views || 1;

  const LiveBadge = () => (
    <div style={{ display:"flex",alignItems:"center",gap:4,
      background:dark?"#0D2318":"#E6F9F0",borderRadius:20,padding:"2px 7px" }}>
    </div>
  );

  const titleText = mode === "popular"
    ? "Datos más visitados"
    : mode === "groups"
      ? "Datos por temática"
      : "Actividad del portal";

  return (
    <PortalCard dark={dark} title={titleText} badge={<LiveBadge/>}>
      {loading && [1,2,3,4,5].map(i => (
        <div key={i} style={{ padding:"6px 10px",borderRadius:8,background:rowBg,
          border:`1px solid ${rowBdr}`,display:"flex",gap:7,alignItems:"center" }}>
          <Skel w="75%" h={9} dark={dark}/>
          <Skel w="30px" h={9} dark={dark}/>
        </div>
      ))}

      {/* mode: popular — mostrar como lista de datasets */}
      {!loading && mode === "popular" && items.map((item, i) => (
        <a key={i} href={item.url} target="_blank" rel="noopener noreferrer"
          style={{ padding:"6px 10px",borderRadius:8,background:rowBg,border:`1px solid ${rowBdr}`,
            textDecoration:"none",display:"flex",flexDirection:"column",gap:3,transition:"background .12s" }}
          onMouseEnter={e=>e.currentTarget.style.background=dark?"rgba(59,108,183,.12)":"rgba(59,108,183,.07)"}
          onMouseLeave={e=>e.currentTarget.style.background=rowBg}>
          <div style={{ display:"flex",alignItems:"center",gap:6 }}>
            <span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:9,fontWeight:800,
              color:BAR_COLORS[i%BAR_COLORS.length],minWidth:14 }}>{i+1}</span>
            <span style={{ fontSize:10,fontWeight:700,color:dark?"#C0D8F0":"#1A2438",
              overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1 }}
              title={item.title}>
              {item.title.length > 40 ? item.title.slice(0,40)+"…" : item.title}
            </span>
            {item.views !== null && (
              <span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:9,fontWeight:700,
                color:BAR_COLORS[i%BAR_COLORS.length],flexShrink:0 }}>
                👁 {item.views}
              </span>
            )}
          </div>
          {item.org && (
            <div style={{ fontSize:9,color:lblClr,paddingLeft:20 }}>{item.org}</div>
          )}
        </a>
      ))}

      {/* mode: groups — fallback barras */}
      {!loading && mode === "groups" && items.map((item, i) => {
        const barC = BAR_COLORS[i % BAR_COLORS.length];
        return (
          <div key={item.title} style={{ display:"flex",alignItems:"center",gap:5 }}>
            <div style={{ width:80,fontSize:8,color:lblClr,textAlign:"right",
              overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flexShrink:0 }}
              title={item.title}>
              {item.title.length>12 ? item.title.slice(0,12)+"…" : item.title}
            </div>
            <div style={{ flex:1,height:9,background:dark?"#1E3048":"#D0E4F4",borderRadius:3,overflow:"hidden" }}>
              <div style={{ height:"100%",width:`${(item.count/maxC)*100}%`,background:barC,borderRadius:3,opacity:.8 }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:9,fontWeight:700,
              color:barC,width:24,textAlign:"right",flexShrink:0 }}>{item.count}</div>
          </div>
        );
      })}

      {!loading && mode === "error" && (
        <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",
          justifyContent:"center",gap:5,textAlign:"center" }}>
          <div style={{ fontSize:11,fontWeight:600,color:lblClr }}>Sin datos disponibles</div>
        </div>
      )}
    </PortalCard>
  );
}

// ── Specialty card shell ──────────────────────────────────────────────────────
function SpecialtyCard({ dark, color="#3B6CB7", title, badge, children }) {
  const bg  = dark ? `linear-gradient(145deg,#12202E,#1A2A3C)` : `linear-gradient(145deg,#EBF3FC,#D8EAF7)`;
  const bdr = dark ? color+"55" : color+"44";
  const dot = dark ? color+"18" : color+"12";
  const ttl = dark ? "#D0E4F8" : "#1A2438";
  return (
    <div style={{ background:bg, border:`1.5px solid ${bdr}`, borderRadius:14,
      padding:"16px 18px", display:"flex", flexDirection:"column", gap:10,
      position:"relative", overflow:"hidden", minHeight:260 }}>
      <div style={{ position:"absolute",inset:0,
        backgroundImage:`radial-gradient(circle,${dot} 1.2px,transparent 1.2px)`,
        backgroundSize:"18px 18px",pointerEvents:"none" }}/>
      <div style={{ position:"absolute",top:0,left:0,right:0,height:3,
        background:`linear-gradient(to right,${color},${color}66)`,borderRadius:"14px 14px 0 0" }}/>
      <div style={{ position:"relative",zIndex:1,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
        <div style={{ fontSize:13,fontWeight:800,color:ttl,letterSpacing:.2 }}>{title}</div>
        {badge}
      </div>
      <div style={{ position:"relative",zIndex:1,flex:1,display:"flex",flexDirection:"column",gap:6 }}>
        {children}
      </div>
    </div>
  );
}

function BigStat({ value, label, color, loading, dark }) {
  const lbl = dark ? "#8AACCB" : "#445566";
  if (loading) return (
    <div style={{ display:"flex",alignItems:"center",gap:10 }}>
      <div style={{ width:64,height:32,borderRadius:6,background:dark?"#1E3048":"#D8E8F4",animation:"ckPulse 1.4s infinite" }}/>
      <div style={{ width:90,height:13,borderRadius:4,background:dark?"#1E3048":"#D8E8F4",animation:"ckPulse 1.4s infinite" }}/>
    </div>
  );
  return (
    <div style={{ display:"flex",alignItems:"baseline",gap:8 }}>
      <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:34,fontWeight:900,color,lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:12,fontWeight:600,color:lbl,lineHeight:1.4 }}>{label}</div>
    </div>
  );
}

// ── FIX #1: Mapa Ecuador SVG realista con regiones Costa/Sierra/Amazonía/Galápagos ──
function EcuadorRegionMap({ geoCount, groups, loading, dark }) {
  const [hovRegion, setHovRegion] = useState(null);

  // Conteos aproximados por región (desde grupos CKAN o defaults visuales)
  const regionData = {
    costa:    { label:"Costa",    color:"#3B8FA8", dotColor:"#4EB2AE", datasets: groups?.find(g=>g.name?.toLowerCase().includes("costa"))?.count ?? Math.round((geoCount||30)*0.35) },
    sierra:   { label:"Sierra",   color:"#3B6CB7", dotColor:"#5B8FD0", datasets: groups?.find(g=>g.name?.toLowerCase().includes("sierra"))?.count ?? Math.round((geoCount||30)*0.40) },
    amazonia: { label:"Amazonía", color:"#5B9A3B", dotColor:"#7BC05B", datasets: groups?.find(g=>g.name?.toLowerCase().includes("amaz")||g.name?.toLowerCase().includes("oriente"))?.count ?? Math.round((geoCount||30)*0.20) },
    galapagos:{ label:"Galápagos",color:"#C0582A", dotColor:"#E07040", datasets: groups?.find(g=>g.name?.toLowerCase().includes("gal"))?.count ?? Math.round((geoCount||30)*0.05) },
  };

  const hov = hovRegion ? regionData[hovRegion] : null;

  return (
    <div style={{ display:"flex", gap:10, alignItems:"stretch", width:"100%" }}>
      {/* SVG Map */}
      <div style={{ position:"relative", flexShrink:0 }}>
        <svg
          viewBox="0 0 160 220"
          width={130}
          height={180}
          style={{ display:"block", overflow:"visible" }}
        >
          <defs>
            <radialGradient id="oceanGrad" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor={dark?"#0D2A3C":"#A8D8F0"}/>
              <stop offset="100%" stopColor={dark?"#071520":"#78B8DC"}/>
            </radialGradient>
          </defs>

          {/* Ocean background */}
          <rect x={0} y={0} width={160} height={220} fill="url(#oceanGrad)" rx={10}/>

          {/* ── GALÁPAGOS (archipiélago, noroeste) ── */}
          <g
            onMouseEnter={()=>setHovRegion("galapagos")}
            onMouseLeave={()=>setHovRegion(null)}
            style={{ cursor:"pointer" }}
          >
            {/* Isla Santa Cruz */}
            <ellipse cx={18} cy={60} rx={7} ry={5}
              fill={hovRegion==="galapagos"?regionData.galapagos.color:dark?"#1A3A28":"#5BC878"}
              stroke={regionData.galapagos.color} strokeWidth={hovRegion==="galapagos"?1.5:0.5}
              opacity={0.9}/>
            {/* Isla Isabela */}
            <path d="M 28 52 C 30 48, 33 47, 34 50 C 35 53, 33 58, 32 62 C 31 66, 28 68, 27 65 C 26 62, 26 56, 28 52 Z"
              fill={hovRegion==="galapagos"?regionData.galapagos.color:dark?"#1A3A28":"#5BC878"}
              stroke={regionData.galapagos.color} strokeWidth={hovRegion==="galapagos"?1.5:0.5}
              opacity={0.9}/>
            {/* Isla San Cristóbal */}
            <ellipse cx={22} cy={73} rx={5} ry={3.5}
              fill={hovRegion==="galapagos"?regionData.galapagos.color:dark?"#1A3A28":"#5BC878"}
              stroke={regionData.galapagos.color} strokeWidth={hovRegion==="galapagos"?1.5:0.5}
              opacity={0.8}/>
            {/* Isla Fernandina */}
            <ellipse cx={14} cy={72} rx={4} ry={4}
              fill={hovRegion==="galapagos"?regionData.galapagos.color:dark?"#1A3A28":"#5BC878"}
              stroke={regionData.galapagos.color} strokeWidth={hovRegion==="galapagos"?1.5:0.5}
              opacity={0.7}/>
            {/* Label Galápagos */}
            <text x={22} y={83} textAnchor="middle" fontSize="6" fontWeight="700"
              fill={regionData.galapagos.color} fontFamily="'Outfit',sans-serif">
              GALÁPAGOS
            </text>
          </g>

          {/* ── MAINLAND ECUADOR ── */}
          {/* 
            Ecuador continental:
            - Costa: franja occidental (aprox x 55–85, y 60–185)
            - Sierra (cordillera): franja central (aprox x 80–105, y 60–185)
            - Amazonía: franja oriental (aprox x 100–150, y 60–200)
          */}

          {/* COSTA — región occidental, verde-azulado */}
          <g
            onMouseEnter={()=>setHovRegion("costa")}
            onMouseLeave={()=>setHovRegion(null)}
            style={{ cursor:"pointer" }}
          >
            <path d={`
              M 55 58
              C 52 60, 48 65, 46 72
              C 44 80, 43 90, 42 100
              C 41 112, 42 122, 43 132
              C 44 142, 46 152, 50 160
              C 54 168, 58 174, 62 178
              C 66 180, 70 180, 74 178
              L 78 175
              C 80 170, 82 162, 82 152
              L 82 140
              C 82 128, 82 116, 82 104
              L 82 90
              C 82 78, 80 68, 78 62
              C 76 58, 72 56, 68 56
              C 63 56, 58 57, 55 58 Z
            `}
              fill={hovRegion==="costa" ? "#3B9AC0" : dark?"#1A4A5A":"#7BCCD8"}
              stroke={regionData.costa.color} strokeWidth={hovRegion==="costa"?1.8:0.8}
              opacity={0.9}
            />
            {/* Label */}
            <text x={62} y={122} textAnchor="middle" fontSize="7" fontWeight="800"
              fill={dark?"#A8E8F8":"#0A4A60"} fontFamily="'Outfit',sans-serif"
              transform="rotate(-90, 62, 122)">COSTA</text>
          </g>

          {/* SIERRA — franja central andina */}
          <g
            onMouseEnter={()=>setHovRegion("sierra")}
            onMouseLeave={()=>setHovRegion(null)}
            style={{ cursor:"pointer" }}
          >
            <path d={`
              M 78 58
              C 80 56, 84 55, 88 56
              C 92 57, 96 60, 98 65
              C 100 70, 100 78, 100 88
              L 100 104
              C 100 116, 100 128, 99 140
              C 98 152, 97 162, 95 170
              C 93 176, 90 180, 86 181
              C 82 182, 78 180, 76 178
              C 74 176, 74 172, 74 165
              L 74 152
              C 74 140, 74 128, 74 116
              L 74 102
              C 74 90, 74 78, 76 68
              C 77 63, 78 60, 78 58 Z
            `}
              fill={hovRegion==="sierra" ? "#4A80D0" : dark?"#1A2A5A":"#6890C8"}
              stroke={regionData.sierra.color} strokeWidth={hovRegion==="sierra"?1.8:0.8}
              opacity={0.9}
            />
            {/* Cordillera decorativa */}
            {[70,85,100,115,130,145,160].map((y,i)=>(
              <path key={y} d={`M ${83+Math.sin(i)*2} ${y} L ${89+Math.sin(i)*2} ${y-7} L ${95+Math.sin(i)*2} ${y}`}
                fill="none" stroke={dark?"#2A4A8A":"#3A60A8"} strokeWidth="0.5" opacity="0.4"/>
            ))}
            <text x={88} y={122} textAnchor="middle" fontSize="7" fontWeight="800"
              fill={dark?"#A8C8F8":"#0A2A70"} fontFamily="'Outfit',sans-serif"
              transform="rotate(-90, 88, 122)">SIERRA</text>
          </g>

          {/* AMAZONÍA — región oriental, verde */}
          <g
            onMouseEnter={()=>setHovRegion("amazonia")}
            onMouseLeave={()=>setHovRegion(null)}
            style={{ cursor:"pointer" }}
          >
            <path d={`
              M 98 58
              C 102 56, 108 55, 114 56
              C 122 58, 130 62, 136 68
              C 140 72, 142 78, 142 88
              C 142 100, 140 112, 138 124
              C 136 136, 134 148, 132 158
              C 130 166, 128 174, 124 180
              C 120 185, 115 188, 110 188
              C 105 188, 100 186, 96 183
              C 93 180, 92 175, 92 168
              C 92 158, 93 148, 94 138
              C 95 126, 96 114, 96 102
              L 96 88
              C 96 78, 96 68, 98 58 Z
            `}
              fill={hovRegion==="amazonia" ? "#5BB050" : dark?"#1A3A20":"#5AA858"}
              stroke={regionData.amazonia.color} strokeWidth={hovRegion==="amazonia"?1.8:0.8}
              opacity={0.9}
            />
            {/* Ríos decorativos */}
            <path d="M 100 80 C 108 90, 112 100, 115 115 C 118 128, 118 140, 115 155"
              fill="none" stroke={dark?"#2A6A3A":"#2A8A4A"} strokeWidth="0.8" opacity="0.5"/>
            <path d="M 110 90 C 118 98, 122 108, 124 122"
              fill="none" stroke={dark?"#2A6A3A":"#2A8A4A"} strokeWidth="0.6" opacity="0.4"/>
            <text x={118} y={125} textAnchor="middle" fontSize="7" fontWeight="800"
              fill={dark?"#A8F8C8":"#0A4A20"} fontFamily="'Outfit',sans-serif"
              transform="rotate(-90, 118, 125)">AMAZONÍA</text>
          </g>

          {/* ── Bordes norte (Carchi/Colombia) y sur (Loja/Perú) ── */}
          {/* Norte border line */}
          <path d="M 55 58 C 60 55, 68 53, 78 52 C 88 51, 96 53, 110 56 C 118 58, 126 62, 136 68"
            fill="none" stroke={dark?"#2A3A4A":"#3A5A6A"} strokeWidth="0.5" opacity="0.5" strokeDasharray="3,2"/>
          {/* Sur border line */}
          <path d="M 62 178 C 68 181, 76 182, 86 181 C 96 180, 104 185, 110 188 C 118 191, 126 190, 132 188"
            fill="none" stroke={dark?"#2A3A4A":"#3A5A6A"} strokeWidth="0.5" opacity="0.5" strokeDasharray="3,2"/>

          {/* ── Ciudades principales ── */}
          {[
            { name:"Quito",     x:88,  y:92,  r:2.5, c:"#FFD700" },
            { name:"Guayaquil", x:60,  y:142, r:2,   c:"#FFA040" },
            { name:"Cuenca",    x:82,  y:162, r:1.8, c:"#FF8080" },
          ].map(city=>(
            <g key={city.name}>
              <circle cx={city.x} cy={city.y} r={city.r+2} fill={city.c} opacity={0.2}/>
              <circle cx={city.x} cy={city.y} r={city.r} fill={city.c} opacity={0.9}/>
              <text x={city.x+4} y={city.y+3} fontSize="5.5" fill={dark?"#E0E8F0":"#1A2438"}
                fontFamily="'Outfit',sans-serif" fontWeight="600">{city.name}</text>
            </g>
          ))}

          {/* ── Compass rose ── */}
          <g transform="translate(144, 25)">
            <text x={0} y={-7} textAnchor="middle" fontSize="7" fontWeight="800"
              fill={dark?"#6A8AA0":"#3A5A70"} fontFamily="'Outfit',sans-serif">N</text>
            <line x1={0} y1={-5} x2={0} y2={5} stroke={dark?"#4A6A80":"#4A6A80"} strokeWidth="1"/>
            <line x1={-5} y1={0} x2={5} y2={0} stroke={dark?"#4A6A80":"#4A6A80"} strokeWidth="1"/>
          </g>
        </svg>

        {/* Hover tooltip sobre el mapa */}
        {hov && (
          <div style={{
            position:"absolute", bottom:-36, left:"50%", transform:"translateX(-50%)",
            background:dark?"#0A1420":"#1E2B3A", color:"white",
            fontSize:9, fontFamily:"'Outfit',sans-serif",
            padding:"4px 10px", borderRadius:6, whiteSpace:"nowrap",
            zIndex:10, pointerEvents:"none", boxShadow:"0 2px 8px rgba(0,0,0,.3)",
          }}>
            <strong style={{ color:hov.color }}>{hov.label}</strong>
            {!loading && ` · ${hov.datasets} Datos`}
          </div>
        )}
      </div>

      {/* Leyenda de regiones */}
      <div style={{ display:"flex", flexDirection:"column", gap:6, flex:1, justifyContent:"center" }}>
        {Object.entries(regionData).map(([key, r]) => (
          <div key={key}
            style={{
              display:"flex", alignItems:"center", gap:6, padding:"4px 8px",
              borderRadius:7, cursor:"pointer",
              background: hovRegion===key ? (dark?"rgba(59,108,183,.15)":"rgba(59,108,183,.08)") : "transparent",
              border: `1px solid ${hovRegion===key ? r.color+"66" : "transparent"}`,
              transition:"all .15s",
            }}
            onMouseEnter={()=>setHovRegion(key)}
            onMouseLeave={()=>setHovRegion(null)}
          >
            <div style={{ width:10, height:10, borderRadius:3, background:r.color, flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, fontWeight:700, color:dark?"#C0D4E8":"#1A2438", lineHeight:1.2 }}>
                {r.label}
              </div>
              {!loading && (
                <div style={{ fontSize:9, color:dark?"#6A8AA0":"#5a5f64", fontFamily:"'JetBrains Mono',monospace" }}>
                  {r.datasets} Datos
                </div>
              )}
            </div>
            {hovRegion===key && (
              <div style={{ width:6,height:6,borderRadius:"50%",background:r.color,flexShrink:0 }}/>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Card A1: Datos Geográficos (FIX #1) ──────────────────────────────────────
function GeoDataCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const color = "#4EB2AE";
  const lbl   = dark ? "#8AACCB" : "#445566";
  const allGroups = data?.groups || [];
  const geoGroup  = data?.geo_group || allGroups.find(g =>
    g.name?.toLowerCase().includes("geogr") || g.name?.toLowerCase().includes("geo"));
  const geoCount  = geoGroup?.count ?? null;

  return (
    <SpecialtyCard dark={dark} color={color} title="Datos Geográficos">
      <BigStat
        value={loading ? "…" : error ? "—" : (geoCount ?? "—")}
        label="Datos Georeferenciados"
        color={color} loading={loading} dark={dark}
      />
      <EcuadorRegionMap
        geoCount={geoCount}
        groups={allGroups}
        loading={loading}
        dark={dark}
      />
      <div style={{ fontSize:11,fontWeight:600,color:lbl,marginTop:4 }}>
        Conjuntos con cobertura GIS, cartografía y datos espaciales del Ecuador
      </div>
    </SpecialtyCard>
  );
}

// ── Card A2: Google Analytics (placeholder) ───────────────────────────────────
function GASpecialtyCard({ dark }) {
  const color = "#3B6CB7";
  const lbl   = dark ? "#8AACCB" : "#445566";
  const mockW = [38,52,44,68,58,72,50,84,66,78,55,90];

  const badge = (
    <div style={{ display:"flex",alignItems:"center",gap:4,
      background:dark?"#1A2838":"#FFF8E8"}}>
    </div>
  );

  return (
    <SpecialtyCard dark={dark} color={color} title="Visitas Al Portal" badge={badge}>
      <div style={{ position:"relative",flex:1,display:"flex",flexDirection:"column",gap:6 }}>
        <div style={{ display:"flex",alignItems:"flex-end",gap:2,height:68,
          filter:"blur(2.5px)",opacity:.3,pointerEvents:"none" }}>
          {mockW.map((h,i) => (
            <div key={i} style={{ flex:1,height:`${h}%`,
              background:`linear-gradient(to top,${color},#3B8FA8)`,
              borderRadius:"2px 2px 0 0" }}/>
          ))}
        </div>
        <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",
          alignItems:"center",justifyContent:"center",gap:8 }}>

          <div style={{ padding:"6px 14px",background:dark?"rgba(59,108,183,.15)":"rgba(59,108,183,.08)",
            borderRadius:8,border:`1px solid ${dark?"#1E3048":"#C8DCF4"}` }}>
            <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:12,fontWeight:700,color:color,textAlign:"center" }}>
              G-983H1L4B69
            </div>
            <div style={{ fontSize:10,fontWeight:500,color:lbl,textAlign:"center",marginTop:2 }}>
              GA4 Data API v1 requerida
            </div>
          </div>
        </div>
      </div>
    </SpecialtyCard>
  );
}

// ── FIX #2: Datos Ambientales — últimas 3 publicaciones env + imagen a la izquierda ──
function EnvDataCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const color = "#5B9A3B";
  const lbl   = dark ? "#8AACCB" : "#445566";
  const rowBg  = dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.7)";
  const rowBdr = dark ? "#253545" : "#C8D8EC";
  const allGroups = data?.groups || [];
  const envGroup  = data?.env_group || allGroups.find(g => {
    const n = g.name?.toLowerCase() || "";
    return n.includes("ambiente") || n.includes("agua") || n.includes("energia");
  });
  const envCount = envGroup?.count ?? null;

  // Últimas 3 publicaciones ambientales desde los datasets recientes
  const recentEnv = useMemo(() => {
    const recent = data?.recent || [];
    const envKeywords = ["ambiente","ambiental","agua","clima","energia","biodiversidad","forestal","residuo","reciclaje","río","cuenca","contaminaci"];
    return recent.filter(d => {
      const text = `${d.title} ${d.org}`.toLowerCase();
      return envKeywords.some(k => text.includes(k));
    }).slice(0, 3);
  }, [data]);

  // Sub-categories pulled from groups that match env keywords
  const envSubGroups = allGroups.filter(g => {
    const n = g.name?.toLowerCase() || "";
    return n.includes("ambiente") || n.includes("agua") || n.includes("energia") ||
           n.includes("turism") || n.includes("viv");
  }).slice(0, 3);
  const subColors = ["#3B8FA8","#5B9A3B","#C0582A","#F0A020"];

  return (
    <SpecialtyCard dark={dark} color={color} title="Datos Ambientales">
      {/* Layout: escena a la izquierda, datos a la derecha */}
      <div style={{ display:"flex", gap:12, alignItems:"flex-start", flex:1 }}>

        {/* IZQUIERDA: escena isométrica */}
        <div style={{ width:130, flexShrink:0 }}>
          <IsoEnvScene dark={dark}/>
          {/* Número grande debajo de la imagen */}
          <div style={{ textAlign:"center", marginTop:4 }}>
            <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:26, fontWeight:900,
              color:color, lineHeight:1 }}>
              {loading ? "…" : error ? "—" : (envCount ?? "—")}
            </div>
            <div style={{ fontSize:10, fontWeight:600, color:lbl }}>Datos Ambientales</div>
          </div>
        </div>

        {/* DERECHA: sub-grupos + últimas publicaciones */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8, minWidth:0 }}>
          {/* Sub-categorías */}
          <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
            <div style={{ fontSize:10, fontWeight:700, color:dark?"#8AACCB":"#445566", marginBottom:2 }}>
              Temáticas
            </div>
            {loading ? [1,2,3].map(i=><Skel key={i} w="90%" h={9} dark={dark}/>) :
              envSubGroups.length > 0 ? envSubGroups.map((g,i) => (
                <div key={g.name} style={{ display:"flex",alignItems:"center",gap:5 }}>
                  <div style={{ width:7,height:7,borderRadius:2,background:subColors[i%subColors.length],flexShrink:0 }}/>
                  <span style={{ fontSize:10,fontWeight:600,color:lbl,
                    overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1 }}>
                    {g.name.charAt(0).toUpperCase()+g.name.slice(1).replace(/-/g," ")}
                  </span>
                  <span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:10,fontWeight:700,
                    color:subColors[i%subColors.length],marginLeft:"auto",flexShrink:0 }}>
                    {g.count}
                  </span>
                </div>
              )) : (
                ["Agua y Cuencas","Biodiversidad","Cambio Climático"].map((n,i) => (
                  <div key={n} style={{ display:"flex",alignItems:"center",gap:5 }}>
                    <div style={{ width:7,height:7,borderRadius:2,background:subColors[i],flexShrink:0 }}/>
                    <span style={{ fontSize:10,fontWeight:600,color:lbl }}>{n}</span>
                  </div>
                ))
              )
            }
          </div>

          {/* Últimas 3 publicaciones ambientales */}
          <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
            <div style={{ fontSize:10, fontWeight:700, color:dark?"#8AACCB":"#445566" }}>
              Últimas publicaciones
            </div>
            {loading && [1,2,3].map(i=>(
              <div key={i} style={{ padding:"5px 8px",borderRadius:7,background:rowBg,
                border:`1px solid ${rowBdr}`,display:"flex",flexDirection:"column",gap:3 }}>
                <Skel w="80%" h={9} dark={dark}/>
                <Skel w="50%" h={7} dark={dark}/>
              </div>
            ))}
            {!loading && recentEnv.length > 0 && recentEnv.map((d, i) => (
              <a key={i} href={d.url} target="_blank" rel="noopener noreferrer"
                style={{ padding:"5px 8px",borderRadius:7,background:rowBg,border:`1px solid ${rowBdr}`,
                  textDecoration:"none",display:"flex",flexDirection:"column",gap:2,transition:"background .12s" }}
                onMouseEnter={e=>e.currentTarget.style.background=dark?"rgba(91,154,59,.15)":"rgba(91,154,59,.08)"}
                onMouseLeave={e=>e.currentTarget.style.background=rowBg}>
                <div style={{ fontSize:10,fontWeight:700,color:dark?"#C0D8F0":"#1A2438",
                  overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}
                  title={d.title}>{d.title}</div>
                <div style={{ display:"flex",gap:5,alignItems:"center" }}>
                  <span style={{ fontSize:9,color:lbl,overflow:"hidden",textOverflow:"ellipsis",
                    whiteSpace:"nowrap",flex:1 }}>{d.org}</span>
                  <span style={{ fontSize:8,color:dark?"#4A6A80":"#8AAAB8",flexShrink:0 }}>{d.modified}</span>
                </div>
              </a>
            ))}
            {!loading && recentEnv.length === 0 && (
              // Fallback: mostrar enlace al grupo ambiental
              <a href={`${PORTAL_URL}/group`} target="_blank" rel="noopener noreferrer"
                style={{ padding:"6px 10px",borderRadius:7,background:rowBg,border:`1px solid ${color}44`,
                  textDecoration:"none",textAlign:"center",fontSize:10,color:color,fontWeight:600 }}>
                Ver Datos Ambientales→
              </a>
            )}
          </div>
        </div>
      </div>
    </SpecialtyCard>
  );
}

// ── IsoEnvScene (unchanged) ───────────────────────────────────────────────────
function IsoEnvScene({ dark }) {
  const groundColor   = dark ? "#1A3A1A" : "#5BC85B";
  const groundDark    = dark ? "#142814" : "#42A042";
  const treeGreen     = dark ? "#2A6A2A" : "#4CAF50";
  const treeGreen2    = dark ? "#1E521E" : "#388E3C";
  const treeTrunk     = dark ? "#5A3A1A" : "#8B5E3C";
  const autumnLeaf    = dark ? "#8B4A12" : "#F59220";
  const windmillGray  = dark ? "#4A6A5A" : "#B0C4B8";
  const deerBrown     = dark ? "#7A4A1A" : "#C68642";
  const globeColor    = dark ? "#0D2820" : "#3BA87A";
  const globeEdge     = dark ? "#1A4030" : "#2A8A60";

  return (
    <svg viewBox="0 0 140 110" width="100%" height={100} style={{ display:"block", overflow:"visible" }}>
      <defs>
        <radialGradient id="skyGradEnv" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor={dark?"#1A3A50":"#7DD8F0"}/>
          <stop offset="100%" stopColor={dark?"#0D1E2C":"#3AABCC"}/>
        </radialGradient>
        <radialGradient id="globeGradEnv" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor={dark?"#2A5A3A":"#4EC87A"}/>
          <stop offset="100%" stopColor={dark?"#0D2818":"#2A8850"}/>
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={140} height={110} fill="url(#skyGradEnv)" rx={8}/>
      <ellipse cx={70} cy={90} rx={58} ry={16} fill={globeEdge} opacity={0.9}/>
      <ellipse cx={70} cy={88} rx={56} ry={15} fill="url(#globeGradEnv)"/>
      <ellipse cx={50} cy={86} rx={12} ry={5} fill={dark?"#1A4A28":"#3AB860"} opacity={0.7}/>
      <ellipse cx={88} cy={87} rx={8}  ry={3} fill={dark?"#1A4A28":"#3AB860"} opacity={0.7}/>
      <ellipse cx={70} cy={74} rx={46} ry={13} fill={groundColor} opacity={0.95}/>
      <ellipse cx={70} cy={73} rx={44} ry={12} fill={groundColor}/>
      <ellipse cx={70} cy={75} rx={44} ry={6}  fill={groundDark} opacity={0.35}/>
      <rect x={31} y={48} width={5} height={18} fill={treeTrunk} rx={1}/>
      <ellipse cx={33} cy={44} rx={11} ry={13} fill={treeGreen2}/>
      <ellipse cx={33} cy={41} rx={9}  ry={11} fill={treeGreen}/>
      <rect x={52} y={52} width={4} height={15} fill={treeTrunk} rx={1}/>
      <ellipse cx={54} cy={48} rx={9}  ry={11} fill={treeGreen2}/>
      <ellipse cx={54} cy={45} rx={7}  ry={9}  fill={treeGreen}/>
      <rect x={74} y={48} width={4} height={18} fill={treeTrunk} rx={1}/>
      <ellipse cx={76} cy={43} rx={10} ry={12} fill={dark?"#7A3A10":"#E8A030"}/>
      <ellipse cx={76} cy={40} rx={8}  ry={10} fill={autumnLeaf}/>
      <rect x={101} y={38} width={3} height={30} fill={windmillGray} rx={1}/>
      <circle cx={102.5} cy={40} r={3} fill={dark?"#607060":"#D0DDD5"}/>
      <line x1={102.5} y1={40} x2={102.5} y2={20} stroke={windmillGray} strokeWidth={2.5} strokeLinecap="round"/>
      <line x1={102.5} y1={40} x2={118}   y2={48} stroke={windmillGray} strokeWidth={2.5} strokeLinecap="round"/>
      <line x1={102.5} y1={40} x2={87}    y2={48} stroke={windmillGray} strokeWidth={2.5} strokeLinecap="round"/>
      <ellipse cx={72} cy={68} rx={10} ry={6} fill={deerBrown}/>
      <circle  cx={82} cy={63} r={5}   fill={deerBrown}/>
      <ellipse cx={86} cy={65} rx={3}  ry={2} fill={dark?"#5A3010":"#A0622A"}/>
      <ellipse cx={81} cy={59} rx={2}  ry={3} fill={deerBrown}/>
      <rect x={65} y={72} width={3} height={8} fill={deerBrown} rx={1}/>
      <rect x={70} y={72} width={3} height={8} fill={deerBrown} rx={1}/>
      <rect x={75} y={72} width={3} height={8} fill={deerBrown} rx={1}/>
      <rect x={80} y={72} width={3} height={7} fill={deerBrown} rx={1}/>
      <ellipse cx={63} cy={67} rx={3}  ry={2} fill={dark?"#6A3A18":"#C09050"}/>
      <line x1={82} y1={59} x2={80} y2={52} stroke={dark?"#5A3010":"#7A4A1A"} strokeWidth={1.5}/>
      <line x1={80} y1={52} x2={77} y2={49} stroke={dark?"#5A3010":"#7A4A1A"} strokeWidth={1.2}/>
      <line x1={80} y1={52} x2={82} y2={48} stroke={dark?"#5A3010":"#7A4A1A"} strokeWidth={1.2}/>
    </svg>
  );
}

// ── FIX #5: CKANSiteStatsCard — usar orgs_total correcto ─────────────────────
function CKANSiteStatsCard({ ckan, dark }) {
  const { loading, error, data } = ckan;
  const lbl = dark ? "#A0C0D8" : "#445566";

  const stats = [
    { label:"Conjuntos de datos", value: data?.total,
      color:"#3B6CB7", Icon: IconDatasets },
    // FIX: usar orgs_total que viene de la llamada extendida (200 orgs)
    { label:"Instituciones",     value: data?.orgs_total,
      color:"#3B8FA8", Icon: IconOrg },
    { label:"Grupos temáticos",   value: data?.groups_total ?? (data?.groups?.length || null),
      color:"#5B7FA6", Icon: IconTag },
  ];

  return (
    <PortalCard dark={dark} title="Estadísticas del Portal">
      {stats.map(s => (
        <div key={s.label} style={{ display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:4,height:40,borderRadius:2,background:s.color,flexShrink:0 }}/>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:22,fontWeight:900,
              color:s.color,lineHeight:1 }}>
              {loading
                ? <div style={{ width:56,height:20,borderRadius:3,background:dark?"#1E3048":"#D8E8F4",animation:"ckPulse 1.4s infinite" }}/>
                : error ? <span style={{ fontSize:16 }}>—</span>
                : <span>{s.value?.toLocaleString("es-EC") ?? "—"}</span>}
            </div>
            <div style={{ fontSize:11,fontWeight:600,color:lbl,marginTop:2 }}>{s.label}</div>
          </div>
          <s.Icon color={s.color} size={24}/>
        </div>
      ))}
      {!loading && !error && data?.total && (
        <div style={{ fontSize:10,fontWeight:500,color:dark?"#4A6A80":"#7A9AB8",textAlign:"center",
          marginTop:"auto",paddingTop:6,borderTop:`1px solid ${dark?"#1E3048":"#D8E8F4"}` }}>
          Actualizado: {new Date().toLocaleDateString("es-EC")}
        </div>
      )}
    </PortalCard>
  );
}

// ── SVG Icons ────────────────────────────────────────────────────────────────
function IconDatasets({ color, size=22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink:0 }}>
      <rect x={3}  y={3}  width={8} height={8} rx={1.5} fill={color} opacity={0.9}/>
      <rect x={13} y={3}  width={8} height={8} rx={1.5} fill={color} opacity={0.65}/>
      <rect x={3}  y={13} width={8} height={8} rx={1.5} fill={color} opacity={0.65}/>
      <rect x={13} y={13} width={8} height={8} rx={1.5} fill={color} opacity={0.4}/>
    </svg>
  );
}
function IconOrg({ color, size=22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink:0 }}>
      <rect x={2} y={10} width={20} height={12} rx={1.5} fill={color} opacity={0.3}/>
      <rect x={4} y={10} width={16} height={2} rx={1} fill={color} opacity={0.7}/>
      <rect x={9} y={4}  width={6}  height={6} rx={1.5} fill={color} opacity={0.9}/>
      <rect x={5} y={13} width={3}  height={4} rx={.5} fill={color} opacity={0.8}/>
      <rect x={10}y={13} width={4}  height={4} rx={.5} fill={color} opacity={0.8}/>
      <rect x={16}y={13} width={3}  height={4} rx={.5} fill={color} opacity={0.8}/>
    </svg>
  );
}
function IconTag({ color, size=22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink:0 }}>
      <path d="M3 3 L12 3 L21 12 L12 21 L3 12 Z" fill={color} opacity={0.25}/>
      <path d="M3 3 L12 3 L21 12 L12 21 L3 12 Z" stroke={color} strokeWidth={1.5} fill="none" opacity={0.8}/>
      <circle cx={8} cy={8} r={2} fill={color} opacity={0.9}/>
    </svg>
  );
}

// ── Portal Section wrapper ────────────────────────────────────────────────────
function PortalSection({ dark }) {
  const ckan = useCKANData();
  const bg   = dark ? "#131E2C" : "white";
  const bdr  = dark ? "#1E3048" : "#D8E6F2";
  const ttl  = dark ? "#5A7A9A" : "#78909C";
  const shd  = dark ? "0 2px 16px rgba(0,0,0,.3)" : "0 2px 16px rgba(59,108,183,.08)";

  return (
    <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
      {/* ── ROW 1: 3 Specialty Cards — más grandes ── */}
      <div style={{ background:bg, borderRadius:16, boxShadow:shd,
        padding:"16px 24px", border:`1px solid ${bdr}` }}>
        <div style={{ fontSize:11,color:ttl,fontWeight:700,textTransform:"uppercase",
          letterSpacing:.8,marginBottom:12 }}>
          Datos Especializados
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
          <GeoDataCard   ckan={ckan} dark={dark}/>
          <GASpecialtyCard dark={dark}/>
          <EnvDataCard   ckan={ckan} dark={dark}/>
        </div>
      </div>

      {/* ── ROW 2: 4 Portal Info Cards ── */}
      <div style={{ background:bg, borderRadius:16, boxShadow:shd,
        padding:"16px 24px", border:`1px solid ${bdr}` }}>
        <div style={{ fontSize:11,color:ttl,fontWeight:700,textTransform:"uppercase",
          letterSpacing:.8,marginBottom:12 }}>
          Portal Datos Abiertos Ecuador
        </div>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12 }}>
          <CKANSiteStatsCard ckan={ckan} dark={dark}/>
          {/* FIX #4: reemplaza CKANActivityCard por CKANPopularCard */}
          <CKANPopularCard   ckan={ckan} dark={dark}/>
          <CKANOrgsCard      ckan={ckan} dark={dark}/>
          <CKANRecentCard    ckan={ckan} dark={dark}/>
        </div>
      </div>
    </div>
  );
}

// ── Numeric total bar-chart card ──────────────────────────────────────────────
function NumericTotalCard({ title, code, domain, entities, indicators, dark, colorBar="#3B6CB7", unit="" }) {
  const ind = indicators.find(i => i.code === code);
  if (!ind) return null;

  let totalVal = 0;
  let entitiesWithValue = 0;
  const rows = [];
  entities.forEach(e => {
    const c = e.cells[`${domain}_${ind.row}`];
    const val = (c && !c.na && !c.isBool) ? (c.real ?? 0) : 0;
    if (val > 0) {
      entitiesWithValue++;
      rows.push({ name: e.name, val });
    }
    totalVal += val;
  });
  rows.sort((a, b) => b.val - a.val);
  const top5 = rows.slice(0, 5);
  const maxVal = top5[0]?.val || 1;

  const bg      = dark ? "linear-gradient(145deg,#162030,#1A2A3C)" : "linear-gradient(145deg,#E8F1FB,#D4E6F4)";
  const bdr     = dark ? "#253545" : "#BDD0E8";
  const dot     = dark ? "#253545" : "#A8C4E0";
  const lblClr  = dark ? "#7A9AB8" : "#5A6A7A";
  const numClr  = dark ? "#C8E0F4" : "#1A2438";
  const barBg   = dark ? "#1E3048" : "#D0E4F4";
  const ttlClr  = dark ? "#B0C8E0" : "#2A3A4E";

  return (
    <div style={{ background:bg,border:`1.5px solid ${bdr}`,borderRadius:14,
      padding:"12px 14px",display:"flex",flexDirection:"column",gap:5,
      position:"relative",overflow:"hidden",minHeight:190 }}>
      <div style={{ position:"absolute",inset:0,
        backgroundImage:`radial-gradient(circle,${dot}44 1.2px,transparent 1.2px)`,
        backgroundSize:"16px 16px",pointerEvents:"none",opacity:.6 }}/>
      <div style={{ position:"relative",zIndex:1,fontSize:11,fontWeight:700,color:ttlClr }}>{title}</div>
      <div style={{ position:"relative",zIndex:1,display:"flex",alignItems:"baseline",gap:7 }}>
        <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:24,fontWeight:800,
          color:colorBar,lineHeight:1 }}>{totalVal.toLocaleString("es-EC")}</div>
        <div style={{ fontSize:9,color:lblClr,lineHeight:1.5 }}>
          {unit}<br/>
          <span style={{ fontSize:8,color:dark?"#5A7A9A":"#90A4AE" }}>
            {entitiesWithValue} de {entities.length} inst.
          </span>
        </div>
      </div>
      <div style={{ position:"relative",zIndex:1,display:"flex",flexDirection:"column",gap:4,flex:1,justifyContent:"center" }}>
        {top5.length === 0 && (
          <div style={{ fontSize:9,color:lblClr,textAlign:"center" }}>Sin datos numéricos</div>
        )}
        {top5.map((row, i) => (
          <div key={row.name} style={{ display:"flex",alignItems:"center",gap:5 }}>
            <div style={{ width:68,fontSize:8,color:lblClr,textAlign:"right",
              overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flexShrink:0 }}
              title={row.name}>
              {row.name.length > 10 ? row.name.slice(0,10)+"…" : row.name}
            </div>
            <div style={{ flex:1,height:9,background:barBg,borderRadius:3,overflow:"hidden" }}>
              <div style={{ height:"100%",width:`${(row.val/maxVal)*100}%`,
                background:colorBar,borderRadius:3,
                opacity: 1 - i * 0.12 }}/>
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:9,fontWeight:700,
              color:numClr,width:22,textAlign:"right",flexShrink:0 }}>{row.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BottomChartsSection({ dash, dark }) {
  const { entities, indicators } = dash;
  return (
    <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12 }}>
      <NumericTotalCard title="Capacitaciones realizadas" code="C-002" domain="CONTEXTO"
        entities={entities} indicators={indicators} dark={dark} colorBar="#3B6CB7" unit="capacitaciones"/>
      <NumericTotalCard title="Publicaciones científicas" code="I-002" domain="IMPACTO"
        entities={entities} indicators={indicators} dark={dark} colorBar="#C0582A" unit="publicaciones"/>
      <NumericTotalCard title="Iniciativas colaborativas" code="I-001" domain="IMPACTO"
        entities={entities} indicators={indicators} dark={dark} colorBar="#3B8FA8" unit="iniciativas"/>
    </div>
  );
}

function AdminBar({ onData, lastUpdate, totalEntities, dark, onToggleDark }) {
  const [drag,setDrag]=useState(false);
  const [err,setErr]=useState("");
  const [loading,setLoading]=useState(false);
  useEffect(()=>{
    const t=document.createElement("script"); t.async=true; t.src="https://www.googletagmanager.com/gtag/js?id=G-983H1L4B69"; document.head.appendChild(t);
    const s=document.createElement("script"); s.textContent=`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-983H1L4B69');`; document.head.appendChild(s);
  },[]);
  const processFile=useCallback(async(file)=>{
    if (!file?.name.match(/\.xlsx?$/i)){setErr("Solo .xlsx / .xls");return;}
    setLoading(true);setErr("");
    try{const ab=await file.arrayBuffer();const wb=XLSX.read(ab,{type:"array"});const ws=wb.Sheets[wb.SheetNames[0]];const raw=XLSX.utils.sheet_to_json(ws,{header:1,defval:null});onData(processExcel(raw),file.name,raw);}
    catch(e){setErr("Error: "+e.message);}finally{setLoading(false);}
  },[onData]);
  return (
    <div className="db-admin">
      <div className="db-admin-inner">
        <span style={{ color:"#4DB6AC",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:1,display:"flex",alignItems:"center",gap:6 }}>
          <span style={{ width:7,height:7,borderRadius:"50%",background:"#4DB6AC" }}/> Admin
        </span>
        <div className={`upload-zone ${drag?"drag":""}`} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);processFile(e.dataTransfer.files[0]);}} onClick={()=>document.getElementById("xlsx-inp").click()}>
          <input id="xlsx-inp" type="file" accept=".xlsx,.xls" style={{ display:"none" }} onChange={e=>processFile(e.target.files[0])}/>
          {loading?"⟳ Procesando...":"📂 Arrastra o selecciona el Excel de indicadores"}
        </div>
        {lastUpdate&&<span style={{ color:"#7A8DA6",fontSize:11,fontFamily:"'JetBrains Mono',monospace" }}>{lastUpdate} <span style={{ color:"#4DB6AC" }}>· {totalEntities} Entidades</span></span>}
        {err&&<span style={{ color:"#EF5350",fontSize:11 }}>{err}</span>}
        <button onClick={onToggleDark} title={dark ? "Modo claro" : "Modo oscuro"}
          style={{ marginLeft:"auto",display:"flex",alignItems:"center",gap:7,background:dark?"#253545":"#2D3E52",border:`1.5px solid ${dark?"#3A5070":"#3D5068"}`,borderRadius:20,padding:"5px 12px",color:dark?"#B0D0E8":"#8AAAC4",fontSize:12,fontFamily:"'Outfit',sans-serif",fontWeight:600,transition:"all .25s" }}>
          <span style={{ fontSize:15 }}>{dark ? "☀️" : "🌙"}</span>
          <span>{dark ? "Modo Claro" : "Modo Oscuro"}</span>
          <div style={{ width:32,height:18,borderRadius:9,background:dark?"#3B6CB7":"#3A5068",position:"relative",transition:"background .25s",flexShrink:0 }}>
            <div style={{ position:"absolute",top:2,left:dark?16:2,width:14,height:14,borderRadius:"50%",background:"white",transition:"left .25s",boxShadow:"0 1px 4px rgba(0,0,0,.3)" }}/>
          </div>
        </button>
      </div>
    </div>
  );
}

function IndicatorPanel({ indicator, entities, onClose, dark }) {
  if (!indicator) return null;
  const rows=entities.map(e=>({name:e.name,cell:e.cells[`${indicator.domain}_${indicator.row}`]}))
    .sort((a,b)=>((!b.cell||b.cell.na)?-1:(b.cell.pct??0))-((!a.cell||a.cell.na)?-1:(a.cell.pct??0)));
  const bg = dark ? "#131E2C" : "white";
  const borderClr = dark ? "#1E3048" : "#EEF2F8";
  const txtClr = dark ? "#C0D4E8" : "#1A2438";
  const rowOdd = dark ? "#131E2C" : "white";
  const rowEven = dark ? "#0F1923" : "#F7FAFE";
  const rowBorder = dark ? "#1A2C40" : "#EEF2F8";
  return (
    <div className="ind-panel-backdrop" onClick={onClose}>
      <div className="ind-panel" onClick={e=>e.stopPropagation()} style={{ background:bg }}>
        <div className="ind-panel-header" style={{ background:dark?"#0F1923":"#F7FAFE",borderBottom:`2px solid ${borderClr}` }}>
          <div style={{ flex:1,minWidth:0 }}>
            <div style={{ display:"flex",alignItems:"center",gap:10,flexWrap:"wrap" }}>
              <span style={{ fontFamily:"'JetBrains Mono',monospace",fontWeight:900,fontSize:20,color:dark?"#6090C8":"#1E3E7A" }}>{indicator.code}</span>
              <span style={{ fontSize:13,color:pctColor(indicator.globalPct),fontFamily:"'JetBrains Mono',monospace",fontWeight:700 }}>{indicator.globalPct?.toFixed(1)??"N/A"}%</span>
              <span style={{ fontSize:11,color:dark?"#7A9AB8":"#78909C",background:dark?"#1A2C40":"#ECEFF1",borderRadius:4,padding:"2px 7px",fontWeight:600 }}>{indicator.type==="pct100"?"Porcentaje":indicator.type==="bool"?"Sí / No":"Número"}</span>
            </div>
            <div style={{ fontSize:13,color:dark?"#A0BDD0":"#37474F",marginTop:6,lineHeight:1.5,maxWidth:640 }}>{indicator.indText}</div>
          </div>
          <button onClick={onClose} style={{ width:34,height:34,background:dark?"#1A2C40":"#ECEFF1",borderRadius:"50%",fontSize:20,color:dark?"#7A9AB8":"#546E7A",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:12 }}>×</button>
        </div>
        <div className="ind-panel-body">
          <table style={{ width:"100%",borderCollapse:"collapse",fontSize:12 }}>
            <thead>
              <tr style={{ background:dark?"#0F1923":"#F7FAFE",position:"sticky",top:0,zIndex:1 }}>
                {["#","Entidad","Valor","Meta","% Cumplimiento"].map(h=>(
                  <th key={h} style={{ padding:"9px 14px",textAlign:h==="Entidad"?"left":"center",fontWeight:600,color:dark?"#8AAAC0":"#455A64",borderBottom:`2px solid ${dark?"#1E3048":"#D0D8E4"}`,fontSize:11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({name,cell},idx)=>(
                <tr key={name} style={{ background:idx%2===0?rowOdd:rowEven,borderBottom:`1px solid ${rowBorder}` }}>
                  <td style={{ padding:"7px 14px",color:dark?"#4A6A80":"#90A4AE",fontFamily:"'JetBrains Mono',monospace",fontSize:10 }}>{idx+1}</td>
                  <td style={{ padding:"7px 14px",color:txtClr }}>{name}</td>
                  <td style={{ padding:"7px 14px",textAlign:"center" }}>
                    {!cell||cell.na?<span style={{ color:dark?"#2A3E54":"#CFD8DC" }}>N/A</span>
                      :cell.isBool?<span style={{ color:txtClr,fontWeight:500 }}>{cell.boolVal}</span>
                      :<span style={{ fontFamily:"'JetBrains Mono',monospace" }}>{Number.isInteger(cell.real)?cell.real:cell.real.toFixed(2)}</span>}
                  </td>
                  <td style={{ padding:"7px 14px",textAlign:"center",color:dark?"#4A6A80":"#90A4AE",fontFamily:"'JetBrains Mono',monospace" }}>
                    {!cell||cell.na||cell.isBool?"—":cell.meta}
                  </td>
                  <td style={{ padding:"7px 14px",textAlign:"center",color:(!cell||cell.na)?dark?"#2A3E54":"#CFD8DC":pctColor(cell.pct),fontFamily:"'JetBrains Mono',monospace",fontWeight:600 }}>
                    {!cell||cell.na?"N/A":`${cell.pct.toFixed(1)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding:"9px 16px",borderTop:`1px solid ${borderClr}`,fontSize:11,color:dark?"#4A6A80":"#90A4AE",display:"flex",justifyContent:"space-between" }}>
          <span>{rows.filter(r=>r.cell&&!r.cell.na).length} de {rows.length} entidades con dato</span>
          <span>Cumplimiento global: <span style={{ color:pctColor(indicator.globalPct) }}>{indicator.globalPct?.toFixed(1)??"N/A"}%</span></span>
        </div>
      </div>
    </div>
  );
}

function MainTable({ entities, domainIndGlobal, domainGlobal, onSelectEntity, onDownload, hasData, dark }) {
  const [sortKey,setSortKey]=useState("global");
  const [activeInd,setActiveInd]=useState(null);
  const [checked,setChecked]=useState(new Set());
  const [entSearch,setEntSearch]=useState("");
  const [dropOpen,setDropOpen]=useState(false);
  const names=useMemo(()=>entities.map(e=>e.name).sort((a,b)=>a.localeCompare(b)),[entities]);
  const filtNames=useMemo(()=>entSearch?names.filter(n=>n.toLowerCase().includes(entSearch.toLowerCase())):names,[names,entSearch]);
  const toggle=name=>setChecked(prev=>{const n=new Set(prev);n.has(name)?n.delete(name):n.add(name);return n;});
  const toggleAll=()=>setChecked(prev=>prev.size>0?new Set():new Set(names));
  const filtered=useMemo(()=>{
    const as=checked.size>0?checked:null;
    let list=as?entities.filter(e=>as.has(e.name)):[...entities];
    if (activeInd) return list.sort((a,b)=>{const ca=a.cells[`${activeInd.domain}_${activeInd.row}`],cb=b.cells[`${activeInd.domain}_${activeInd.row}`];return((!cb||cb.na)?-1:(cb.pct??0))-((!ca||ca.na)?-1:(ca.pct??0));});
    if (sortKey==="name") list.sort((a,b)=>a.name.localeCompare(b.name));
    else if (sortKey==="global") list.sort((a,b)=>(b.globalPct??-1)-(a.globalPct??-1));
    else list.sort((a,b)=>(b.domainPcts[sortKey]??-1)-(a.domainPcts[sortKey]??-1));
    return list;
  },[entities,sortKey,activeInd,checked]);
  const domGroups=DOMAINS.map(d=>({d,inds:domainIndGlobal[d]||[]}));
  const handleCode=(ind,e)=>{e.stopPropagation();setActiveInd(activeInd?.code===ind.code?null:ind);};
  const pctSpan=v=>{
    if (v==null||isNaN(v)) return <span style={{ color:dark?"#2A3E54":"#C8D4DC",fontSize:9 }}>N/A</span>;
    return <span style={{ color:pctColor(v),fontFamily:"'JetBrains Mono',monospace",fontSize:11,fontWeight:600 }}>{v.toFixed(1)}%</span>;
  };

  const thBg = dark ? "#0F1923" : "#EEF2F7";
  const thColor = dark ? "#7A9AB8" : "#4A5A6A";
  const thBorderB = dark ? "#1E3048" : "#C0CDD8";
  const dropBg = dark ? "#131E2C" : "white";
  const dropBorder = dark ? "#1E3048" : "#C8D8E8";
  const dropHdr = dark ? "#0F1923" : "#F7FAFE";

  return (
    <div className="db-table-wrap" onClick={()=>dropOpen&&setDropOpen(false)}>
      <div className="db-table-controls">
        <h2 style={{ fontWeight:700,color:dark?"#B0C8E0":"#2A3A4E",fontSize:13,textTransform:"uppercase",letterSpacing:.8,flex:1,margin:0 }}>Detalle por Entidad e Indicador</h2>
        {hasData&&<button onClick={onDownload} style={{ background:"#3A5A7C",color:"white",borderRadius:8,padding:"7px 16px",fontSize:12,fontWeight:600,display:"flex",alignItems:"center",gap:5,boxShadow:"0 2px 6px rgba(30,50,80,.25)",whiteSpace:"nowrap" }}>⬇ Descargar Reporte Calculado</button>}
      </div>
      <div style={{ padding:"10px 20px",borderBottom:`1px solid ${dark?"#1E3048":"#E0EAF2"}`,background:dark?"#0F1923":"#F7FAFE",display:"flex",gap:10,alignItems:"center",flexWrap:"wrap" }} onClick={e=>e.stopPropagation()}>
        <div style={{ position:"relative" }}>
          <button onClick={e=>{e.stopPropagation();setDropOpen(v=>!v);}} style={{ display:"flex",alignItems:"center",gap:6,border:`1.5px solid ${dark?"#253545":"#C8D8E8"}`,borderRadius:8,padding:"6px 12px",background:checked.size>0?dark?"#162848":"#EBF3FD":dark?"#0F1923":"white",fontSize:13,color:dark?"#B0C8E0":"#1A2438",fontFamily:"'Outfit',sans-serif",cursor:"pointer",minWidth:210 }}>
            <span style={{ flex:1,textAlign:"left",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{checked.size===0?"Todas las instituciones":checked.size===1?[...checked][0]:`${checked.size} instituciones seleccionadas`}</span>
            <span style={{ fontSize:10,color:dark?"#5A7A9A":"#78909C",flexShrink:0 }}>{dropOpen?"▲":"▼"}</span>
          </button>
          {dropOpen&&(
            <div style={{ position:"absolute",top:"calc(100% + 4px)",left:0,zIndex:50,background:dropBg,border:`1.5px solid ${dropBorder}`,borderRadius:10,boxShadow:"0 8px 28px rgba(26,31,46,.12)",width:280,display:"flex",flexDirection:"column",overflow:"hidden" }} onClick={e=>e.stopPropagation()}>
              <div style={{ padding:"8px 10px",borderBottom:`1px solid ${dark?"#1E3048":"#EEF2F8"}` }}>
                <input type="text" value={entSearch} onChange={e=>setEntSearch(e.target.value)} placeholder="Buscar institución..." autoFocus style={{ width:"100%",border:`1.5px solid ${dark?"#253545":"#C8D8E8"}`,borderRadius:7,padding:"5px 10px",fontSize:12 }}/>
              </div>
              <div style={{ padding:"6px 12px",borderBottom:`1px solid ${dark?"#1E3048":"#EEF2F8"}`,display:"flex",alignItems:"center",gap:8,cursor:"pointer",background:dropHdr }} onClick={toggleAll}>
                <input type="checkbox" readOnly checked={checked.size===names.length&&names.length>0} style={{ accentColor:"#3B6CB7",cursor:"pointer",width:14,height:14 }}/>
                <span style={{ fontSize:12,fontWeight:600,color:dark?"#B0C8E0":"#1A2438" }}>{checked.size===0?"Todas":`Seleccionar todas (${names.length})`}</span>
              </div>
              <div style={{ maxHeight:280,overflowY:"auto" }}>
                {filtNames.length===0&&<div style={{ padding:"12px 14px",fontSize:12,color:dark?"#4A6A80":"#90A4AE",textAlign:"center" }}>Sin resultados</div>}
                {filtNames.map(name=>{const c=checked.has(name);return(
                  <div key={name} onClick={()=>toggle(name)} style={{ display:"flex",alignItems:"center",gap:9,padding:"6px 12px",cursor:"pointer",background:c?dark?"#162848":"#EBF3FD":"transparent",borderBottom:`1px solid ${dark?"#1A2838":"#F4F7FA"}` }}
                    onMouseEnter={e=>!c&&(e.currentTarget.style.background=dark?"#1A2838":"#F7FAFE")} onMouseLeave={e=>!c&&(e.currentTarget.style.background="transparent")}>
                    <input type="checkbox" readOnly checked={c} style={{ accentColor:"#3B6CB7",cursor:"pointer",width:14,height:14,flexShrink:0 }}/>
                    <span style={{ fontSize:12,color:dark?"#B0C8E0":"#1A2438",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{name}</span>
                  </div>
                );})}
              </div>
              <div style={{ padding:"7px 12px",borderTop:`1px solid ${dark?"#1E3048":"#EEF2F8"}`,display:"flex",justifyContent:"space-between",alignItems:"center",background:dropHdr }}>
                <span style={{ fontSize:11,color:dark?"#5A7A9A":"#78909C" }}>{checked.size>0?`${checked.size} seleccionadas`:"Todas"}</span>
                {checked.size>0&&<button onClick={e=>{e.stopPropagation();setChecked(new Set());setDropOpen(false);}} style={{ fontSize:11,fontWeight:600,color:"#B71C1C",background:dark?"#2A1020":"#FFEBEE",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer" }}>Limpiar</button>}
              </div>
            </div>
          )}
        </div>
        {!activeInd&&<select value={sortKey} onChange={e=>setSortKey(e.target.value)}><option value="global">% Cumplimiento Global ↓</option><option value="name">Nombre A-Z</option>{DOMAINS.map(d=><option key={d} value={d}>{d} ↓</option>)}</select>}
        {activeInd&&(
          <div style={{ display:"flex",alignItems:"center",gap:8,background:dark?"#162030":"#EEF3FB",border:`1.5px solid ${dark?"#253545":"#A8BDE0"}`,borderRadius:8,padding:"4px 12px",flexWrap:"wrap",flex:1 }}>
            <span style={{ fontFamily:"'JetBrains Mono',monospace",fontWeight:700,fontSize:12,color:dark?"#6090C8":"#1E3E7A" }}>{activeInd.code}</span>
            <span style={{ fontSize:11,color:dark?"#7A9AB8":"#455A64",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:300 }} title={activeInd.indText}>{activeInd.indText}</span>
            <span style={{ color:pctColor(activeInd.globalPct),fontFamily:"'JetBrains Mono',monospace",fontWeight:700,fontSize:11 }}>{activeInd.globalPct?.toFixed(1)??"N/A"}%</span>
            <button onClick={()=>setActiveInd(null)} style={{ background:"#3B6CB7",color:"white",borderRadius:6,padding:"2px 9px",fontSize:11,fontWeight:600,marginLeft:"auto" }}>✕ Limpiar</button>
          </div>
        )}
      </div>
      <div className="db-table-scroll">
        <table className="db-table">
          <thead>
            <tr>
              <th rowSpan={2} style={{ background:thBg,color:thColor,borderBottom:`2px solid ${thBorderB}`,borderRight:`2px solid ${thBorderB}`,position:"sticky",left:0,zIndex:11,minWidth:140 }}>
                {activeInd?<span style={{ fontSize:9,color:dark?"#5A7A9A":"#78909C" }}>Ranking · {activeInd.code}</span>:"Entidad"}
              </th>
              {domGroups.map(({d,inds})=>(
                <th key={d} colSpan={inds.length+1} style={{ background:dark?"#162030":"#F0F4F8",color:thColor,fontWeight:700,fontSize:10,textTransform:"uppercase",letterSpacing:.6,borderBottom:`2px solid ${dark?"#253545":"#B0BCC8"}`,borderLeft:`2px solid ${dark?"#253545":"#B0BCC8"}`,borderRight:`2px solid ${dark?"#253545":"#B0BCC8"}`,textAlign:"center",padding:"7px 6px" }}>{d}</th>
              ))}
              <th rowSpan={2} style={{ background:"#3B6CB7",color:"white",fontWeight:700,fontSize:10,textTransform:"uppercase",textAlign:"center",whiteSpace:"nowrap",padding:"6px 10px" }}>% Cumplimiento<br/>Global</th>
            </tr>
            <tr>
              {domGroups.map(({d,inds})=>[
                ...inds.map(ind=>{
                  const isActive=activeInd?.code===ind.code;
                  return(
                    <th key={ind.row} style={{ background:isActive?dark?"#1A2E44":"#D8E6F2":dark?"#0F1923":"#F7FAFE",fontSize:9,textAlign:"center",padding:"6px 5px",borderLeft:`1px solid ${dark?"#1E3048":"#D0D8E4"}`,borderRight:`1px solid ${dark?"#1E3048":"#D0D8E4"}` }}>
                      <div style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:2 }}>
                        <span className="code-chip" title={ind.indText}
                          style={{ background:isActive?"#3B6CB7":dark?"#162848":"#E8EFF8",color:isActive?"white":dark?"#7AAAD0":"#2A3A6E",border:`1px solid ${isActive?"#3B6CB7":dark?"#253D58":"#B8CCE4"}`,boxShadow:isActive?"0 0 0 2px #3B6CB744":"none" }}
                          onClick={e=>handleCode(ind,e)}>{ind.code}</span>
                        <InfoTooltip code={ind.code} dark={dark}/>
                      </div>
                    </th>
                  );
                }),
                <th key={d+"_s"} style={{ background:dark?"#162030":"#EEF2F7",color:dark?"#5A7A9A":"#5A6A7A",fontWeight:700,fontSize:8,textAlign:"center",padding:"4px 5px",borderLeft:`2px solid ${dark?"#253545":"#B0BCC8"}`,borderRight:`2px solid ${dark?"#253545":"#B0BCC8"}`,whiteSpace:"normal",lineHeight:1.3,maxWidth:58 }}>% Cumplimiento<br/>de {d.charAt(0)+d.slice(1).toLowerCase()}</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {filtered.map((ent,idx)=>(
              <tr key={ent.name} onClick={()=>onSelectEntity(ent)}>
                <td className="db-entity-cell">
                  {activeInd&&<span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:9,color:dark?"#4A6A80":"#90A4AE",marginRight:5 }}>{idx+1}.</span>}
                  <a href={getInstLink(ent.name)} target="_blank" rel="noopener noreferrer" style={{ color:"#3B6CB7",textDecoration:"none",fontWeight:500 }} onClick={e=>e.stopPropagation()} title={ent.name}>{ent.name}</a>
                </td>
                {domGroups.map(({d,inds})=>[
                  ...inds.map((ind,ii)=>{
                    const cell=ent.cells[`${d}_${ind.row}`];
                    const isAC=activeInd?.code===ind.code;
                    return(
                      <td key={ind.row} style={{ textAlign:"center",padding:"5px 4px",borderLeft:ii===0?`2px solid ${dark?"#253545":"#B0BCC8"}`:`1px solid ${dark?"#1A2E44":"#D8E2EC"}`,background:isAC?(idx%2===0?dark?"#1A2E44":"#EAF0F8":dark?"#1E3250":"#E0ECF8"):undefined }}>
                        {!cell||cell.na?<span style={{ color:dark?"#2A3E54":"#C8D4DC",fontSize:9 }}>N/A</span>
                          :cell.isBool?<span style={{ color:dark?"#C0D4E8":"#1A2438",fontSize:11 }}>{cell.boolVal}</span>
                          :pctSpan(cell.pct)}
                      </td>
                    );
                  }),
                  <td key={d+"_s"} style={{ textAlign:"center",borderLeft:`2px solid ${dark?"#253545":"#B0BCC8"}`,borderRight:`2px solid ${dark?"#253545":"#B0BCC8"}`,background:idx%2===1?dark?"#162030":"#F0F4F8":dark?"#1A2838":"#F7FAFE",padding:"5px 6px" }}>{pctSpan(ent.domainPcts[d])}</td>,
                ])}
                <td style={{ textAlign:"center",background:idx%2===1?dark?"#162030":"#E8EFF8":dark?"#1A2838":"#EEF4FB",padding:"5px 8px" }}>
                  <span style={{ color:pctColor(ent.globalPct),fontFamily:"'JetBrains Mono',monospace",fontSize:11,fontWeight:700 }}>{ent.globalPct!=null?`${ent.globalPct.toFixed(1)}%`:"N/A"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length===0&&<div style={{ padding:40,textAlign:"center",color:dark?"#3A5070":"#90A4AE" }}>Sin resultados</div>}
      </div>
      <div style={{ padding:"8px 18px",borderTop:`2px solid ${dark?"#1E3048":"#EEF2F8"}`,color:dark?"#5A7A9A":"#445566",fontSize:11,textAlign:"right",background:dark?"#0F1923":"#F7FAFE" }}>
        {filtered.length} de {entities.length} Entidades · Clic en fila = detalle · Clic en código = ranking inline
      </div>
    </div>
  );
}

function EntityModal({ entity, domainIndGlobal, onClose, dark }) {
  if (!entity) return null;
  const bg = dark ? "#131E2C" : "white";
  const borderClr = dark ? "#1E3048" : "#EEF2F8";
  const txtClr = dark ? "#C0D4E8" : "#1A2438";
  return (
    <div className="db-modal-backdrop" onClick={onClose}>
      <div className="db-modal" onClick={e=>e.stopPropagation()} style={{ background:bg }}>
        <div className="db-modal-header" style={{ borderBottom:`2px solid ${borderClr}`,background:bg }}>
          <div>
            <div style={{ fontWeight:700,fontSize:18,color:txtClr }}>{entity.name}</div>
            <div style={{ fontSize:12,color:dark?"#5A7A9A":"#90A4AE",marginTop:2 }}>Cumplimiento por dominio e indicador</div>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:10 }}>
            <span style={{ fontSize:13,color:dark?"#8AAAC0":"#5A6A7A",fontWeight:500 }}>% Obtenido de la Institución</span>
            <span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:15,fontWeight:700,color:pctColor(entity.globalPct) }}>{entity.globalPct!=null?`${entity.globalPct.toFixed(1)}%`:"N/A"}</span>
            <button onClick={onClose} style={{ width:32,height:32,background:dark?"#1A2C40":"#ECEFF1",borderRadius:"50%",fontSize:18,color:dark?"#7A9AB8":"#546E7A",display:"flex",alignItems:"center",justifyContent:"center" }}>×</button>
          </div>
        </div>
        <div style={{ padding:20,display:"flex",flexDirection:"column",gap:14 }}>
          {DOMAINS.map(domain=>{
            const domInds=domainIndGlobal?.[domain]||[];
            return(
              <div key={domain} style={{ border:`1px solid ${dark?"#1E3048":"#D0D8E4"}`,borderRadius:12,overflow:"hidden" }}>
                <div style={{ background:dark?"#162030":"#F0F4F8",borderBottom:`1px solid ${dark?"#1E3048":"#D0D8E4"}`,padding:"8px 16px" }}>
                  <span style={{ color:dark?"#8AAAC0":"#4A5A6A",fontWeight:700,fontSize:12,textTransform:"uppercase",letterSpacing:.8 }}>{domain}</span>
                </div>
                <table style={{ width:"100%",fontSize:12,borderCollapse:"collapse" }}>
                  <thead>
                    <tr style={{ background:dark?"#0F1923":"#F7FAFE",color:dark?"#7A9AB8":"#5A6A7A",borderBottom:`1px solid ${dark?"#1E3048":"#E0EAF2"}` }}>
                      {["Código","Indicador","Valor","Meta","% Entidad"].map(h=>(
                        <th key={h} style={{ padding:"5px 10px",textAlign:h==="Indicador"?"left":"center",fontWeight:600,fontSize:11,color:dark?"#7A9AB8":"#5A6A7A" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {domInds.map(ind=>{
                      const cell=entity.cells[`${domain}_${ind.row}`];
                      return(
                        <tr key={ind.row} style={{ borderTop:`1px solid ${dark?"#1A2C40":"#E8EEF4"}` }}>
                          <td style={{ padding:"7px 10px",color:"#3B6CB7",fontWeight:600,fontFamily:"'JetBrains Mono',monospace",textAlign:"center",fontSize:10 }}>{ind.code}</td>
                          <td style={{ padding:"7px 10px",color:dark?"#A0BDD0":"#37474F",fontSize:11,whiteSpace:"normal",lineHeight:1.5,maxWidth:280 }}>{ind.indText}</td>
                          <td style={{ padding:"7px 10px",textAlign:"center" }}>
                            {!cell||cell.na?<span style={{ color:dark?"#2A3E54":"#CFD8DC" }}>N/A</span>
                              :cell.isBool?<span style={{ color:txtClr,fontWeight:500 }}>{cell.boolVal}</span>
                              :<span style={{ fontFamily:"'JetBrains Mono',monospace" }}>{Number.isInteger(cell.real)?cell.real:cell.real.toFixed(2)}</span>}
                          </td>
                          <td style={{ padding:"7px 10px",textAlign:"center",color:dark?"#4A6A80":"#90A4AE",fontFamily:"'JetBrains Mono',monospace" }}>{!cell||cell.na||cell.isBool?"—":cell.meta}</td>
                          <td style={{ padding:"7px 10px",textAlign:"center",color:(!cell||cell.na)?dark?"#2A3E54":"#CFD8DC":pctColor(cell.pct),fontFamily:"'JetBrains Mono',monospace",fontWeight:600 }}>{!cell||cell.na?"N/A":`${cell.pct.toFixed(1)}%`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [dash,setDash]=useState(null);
  const [lastUpdate,setLastUpdate]=useState("");
  const [filename,setFilename]=useState("");
  const [rawData,setRawData]=useState(null);
  const [selEntity,setSelEntity]=useState(null);
  const [selIndicator,setSelIndicator]=useState(null);
  const [dark, setDark] = useState(false);

  const onData=useCallback((result,fname,raw)=>{setDash(result);setFilename(fname);setRawData(raw);setLastUpdate(new Date().toLocaleString("es-EC",{dateStyle:"short",timeStyle:"short"}));},[]);

  const downloadExcel=()=>{
    if (!rawData||!dash) return;
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rawData),"Datos_Originales");
    const cr=[["DOMINIO","INDICADOR","CÓDIGO","DENOMINADOR SISTEMA","% CUMPLIMIENTO GLOBAL"]];
    for (const domain of DOMAINS) {
      for (const ind of (dash.domainIndGlobal[domain]||[])) cr.push([domain,ind.indText,ind.code,ind.type==="pct100"?3800:ind.type==="bool"?dash.totalEntities:`${dash.totalEntities} × ${ind.meta}`,+(ind.globalPct?.toFixed(4)??"")]);
      cr.push(["",`PROMEDIO ${domain}`,"","",+(dash.domainGlobal[domain]?.toFixed(4)??"")]);
      cr.push([]);
    }
    cr.push(["","PROMEDIO GENERAL","","",+(dash.globalPct?.toFixed(4)??"")]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(cr),"Cálculo_Indicadores");
    const sr=[["ENTIDAD","% GLOBAL",...DOMAINS.map(d=>`% ${d}`)],
      ...dash.entities.map(e=>[e.name,e.globalPct!=null?+(e.globalPct.toFixed(2)):"",
        ...DOMAINS.map(d=>e.domainPcts[d]!=null?+(e.domainPcts[d].toFixed(2)):"")])];
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(sr),"Resumen_Entidades");
    XLSX.writeFile(wb,(filename||"Reporte").replace(/\.xlsx?$/,"")+"_CALCULADO.xlsx");
  };

  return (
    <>
      <style>{getStyles(dark)}</style>
      <div className="db-root">
        <AdminBar onData={onData} lastUpdate={lastUpdate} totalEntities={dash?.totalEntities??0} dark={dark} onToggleDark={()=>setDark(d=>!d)}/>
        <main className="db-main">
          {!dash?(
            <div className="db-empty">
              <h2 style={{ fontWeight:700,color:dark?"#7A9AB8":"#37474F",fontSize:22,margin:"8px 0" }}>Sin datos cargados</h2>
              <p style={{ color:dark?"#4A6A80":"#90A4AE",fontSize:14,maxWidth:400,lineHeight:1.6 }}>Sube el archivo Excel de indicadores.<br/>El sistema detectará automáticamente los indicadores y calculará los resultados.</p>
              <div style={{ marginTop:24,padding:"14px 20px",background:dark?"#131E2C":"#F7FAFE",borderRadius:12,border:`1px solid ${dark?"#1E3048":"#D8E3F0"}`,maxWidth:480,fontSize:12,color:dark?"#6A8AA0":"#546E7A",textAlign:"left" }}>
                <div style={{ fontWeight:600,color:dark?"#9AAEC0":"#37474F",marginBottom:8 }}>Formato esperado:</div>
                <div>• Columna DOMINIO: CONTEXTO / DATOS / IMPACTO / USO</div>
                <div>• Columna INDICADOR: texto descriptivo</div>
                <div>• Columnas siguientes: nombre de entidad con valores (SI/NO o valor/meta)</div>
              </div>
            </div>
          ):(
            <>
              <PortalSection dark={dark}/>

              <div className="db-top-panel" style={{ flexDirection:"column",gap:20 }}>
                <div style={{ display:"flex",gap:24,flexWrap:"wrap",alignItems:"flex-start" }}>
                  <div className="db-radar-col">
                    <div style={{ fontSize:11,color:dark?"#5A7A9A":"#78909C",fontWeight:600,textTransform:"uppercase",letterSpacing:1 }}>Cumplimiento Global</div>
                    <div style={{ fontSize:46,fontWeight:800,color:dark?"#C8DCF0":"#1A2438",lineHeight:1,fontFamily:"'JetBrains Mono',monospace" }}>{dash.radarGlobalPct.toFixed(1)}%</div>
                    <div style={{ fontSize:11,color:dark?"#5A7A9A":"#60676b",marginBottom:4 }}>{dash.radarCount} inst. con responsable · {dash.totalEntities} totales</div>
                    <RadarChart indicatorData={dash.radarIndicatorGlobal} totalCount={dash.radarCount} size={200} dark={dark}/>
                    <div style={{ display:"flex",flexWrap:"wrap",gap:"6px 14px",justifyContent:"center",marginTop:6 }}>
                      {DOMAINS.map(d=>{
                        const pct = dash.radarDomainGlobal[d];
                        return (
                          <div key={d} style={{ display:"flex",alignItems:"center",gap:5 }}>
                            <div style={{ width:9,height:9,borderRadius:2,background:DCFG[d].color,flexShrink:0 }}/>
                            <span style={{ fontSize:10,color:dark?"#7A9AB8":"#5A6A7A",fontWeight:500 }}>{d}</span>
                            <span style={{ fontSize:10,fontFamily:"'JetBrains Mono',monospace",fontWeight:700,color:DCFG[d].color }}>{pct!=null?`${pct.toFixed(1)}%`:"—"}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="db-divider"/>
                  <div style={{ flex:1,minWidth:280 }}>
                    <div className="db-charts-grid">
                      {DOMAINS.map(d => <DomainGaugeChart key={d} domain={d} dash={dash} dark={dark}/>)}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background:dark?"#131E2C":"white",borderRadius:16,boxShadow:dark?"0 2px 16px rgba(0,0,0,.3)":"0 2px 16px rgba(59,108,183,.08)",padding:"20px 24px",border:`1px solid ${dark?"#1E3048":"#D8E6F2"}` }}>
                <div style={{ fontSize:11,color:dark?"#5A7A9A":"#78909C",fontWeight:700,textTransform:"uppercase",letterSpacing:.8,marginBottom:14 }}>Indicadores Clave de Actividad</div>
                <BottomChartsSection dash={dash} dark={dark}/>
              </div>

              <div style={{ display:"flex",gap:16,flexWrap:"wrap",alignItems:"center",padding:"0 4px" }}>
                {[[CLR_OK,"Cumplido"],[CLR_MID,"Parcialmente cumplido"],[CLR_WARN,"Sin cumplir"],[CLR_NA,"N/A"]].map(([c,l])=>(
                  <div key={l} style={{ display:"flex",alignItems:"center",gap:6 }}>
                    <div style={{ width:12,height:12,borderRadius:"50%",background:c,flexShrink:0 }}/>
                    <span style={{ fontSize:11,color:dark?"#7A9AB8":"#5A6A7A" }}>{l}</span>
                  </div>
                ))}
              </div>

              <MainTable entities={dash.entities} domainIndGlobal={dash.domainIndGlobal} domainGlobal={dash.domainGlobal} onSelectEntity={setSelEntity} onDownload={downloadExcel} hasData={!!rawData} dark={dark}/>
            </>
          )}
        </main>
        <EntityModal entity={selEntity} domainIndGlobal={dash?.domainIndGlobal} onClose={()=>setSelEntity(null)} dark={dark}/>
        {selIndicator&&<IndicatorPanel indicator={selIndicator} entities={dash?.entities??[]} onClose={()=>setSelIndicator(null)} dark={dark}/>}
      </div>
    </>
  );
}