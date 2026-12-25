import { useState, useEffect, useCallback, useRef, memo } from "react";
import * as XLSX from "xlsx";
import { processExcel } from "./utils";
import "./admin.css";

// Auth gestionada por el backend propio (JWT + PostgreSQL)
const TOKEN_KEY = "__adm_token";
const USER_KEY  = "__adm_user";

function saveAuth(token, user) {
  try { sessionStorage.setItem(TOKEN_KEY, token); sessionStorage.setItem(USER_KEY, JSON.stringify(user)); } catch {}
}
function loadAuth() {
  try {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const user  = JSON.parse(sessionStorage.getItem(USER_KEY) || "null");
    return token && user ? { token, user } : null;
  } catch { return null; }
}
function clearAuth() {
  try { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(USER_KEY); } catch {}
}

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

const MAX_ATTEMPTS  = 5;
const LOCKOUT_MS    = 5 * 60 * 1000;
const PW_MIN_LENGTH = 8;
const PW_MAX_LENGTH = 128;
const SESSION_TIMEOUT_MS = 15 * 60 * 1000;
const SESSION_WARNING_MS =  2 * 60 * 1000;

function getLockout() {
  try { const r = sessionStorage.getItem("__adm_lock"); return r ? JSON.parse(r) : null; }
  catch { return null; }
}
function saveLockout(data) { sessionStorage.setItem("__adm_lock", JSON.stringify(data)); }
function clearLockout()    { sessionStorage.removeItem("__adm_lock"); }

const DEFAULT_PERIODS = [
  { label: "01/01/2022 al 31/12/2022", start: "2022-01-01", end: "2022-12-31" },
  { label: "01/01/2023 al 31/12/2023", start: "2023-01-01", end: "2023-12-31" },
  { label: "01/01/2024 al 31/12/2024", start: "2024-01-01", end: "2024-12-31" },
  { label: "01/01/2025 al 31/12/2025", start: "2025-01-01", end: "2025-12-31" },
  { label: "01/01/2026 al 31/12/2026", start: "2026-01-01", end: "2026-12-31" },
];

async function apiFetch(path, options = {}, token) {
  const res = await fetch(`${BACKEND}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

// ── Design tokens (kept as JS constants for inline styles that need dynamic values) ──
const C = {
  bg:     "linear-gradient(135deg, #EEF5FD 0%, #D6E8F5 60%, #C8DCF0 100%)",
  card:   { background: "linear-gradient(145deg,#FFFFFF,#EEF5FD)", border: "1px solid #C8D8EE", borderRadius: 16, padding: "24px 28px", boxShadow: "0 4px 24px rgba(59,108,183,0.10)" },
  input:  { width: "100%", padding: "10px 14px", background: "white", border: "1.5px solid #C8D8E8", borderRadius: 9, color: "#1A2438", fontSize: 14, fontFamily: "'Outfit',sans-serif", outline: "none", boxSizing: "border-box", transition: "border-color .15s" },
  header: { width: "100%", background: "linear-gradient(90deg,#1E2B3A,#2A3E5A)", borderBottom: "1px solid #2D3E52", padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60, flexShrink: 0 },
  lbl:    "#5A6A7A",
  text:   "#1A2438",
  sub:    "#90A4AE",
};

function btn(variant = "primary") {
  const v = {
    primary: { background: "linear-gradient(135deg,#2A5AA0,#3B6CB7)", color: "white", border: "none", boxShadow: "0 4px 14px rgba(59,108,183,0.35)" },
    danger:  { background: "linear-gradient(135deg,#8B1A1A,#B22222)", color: "white", border: "none", boxShadow: "0 4px 14px rgba(178,34,34,0.35)" },
    ghost:   { background: "transparent", color: "#3B6CB7", border: "1.5px solid #3B6CB766" },
    success: { background: "linear-gradient(135deg,#1B5E20,#2E7D32)", color: "white", border: "none", boxShadow: "0 4px 14px rgba(46,125,50,0.35)" },
    warn:    { background: "linear-gradient(135deg,#E65100,#F4511E)", color: "white", border: "none", boxShadow: "0 4px 14px rgba(230,81,0,0.35)" },
  };
  return { ...v[variant], padding: "9px 20px", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Outfit',sans-serif", transition: "all .15s", display: "flex", alignItems: "center", gap: 7 };
}

const SESSION_EXPIRES_KEY = "__adm_expires_at";
function getStoredExpiry() {
  try { const v = sessionStorage.getItem(SESSION_EXPIRES_KEY); return v ? parseInt(v, 10) : null; } catch { return null; }
}
function saveExpiry(ts) { try { sessionStorage.setItem(SESSION_EXPIRES_KEY, String(ts)); } catch {} }
function clearExpiry()  { try { sessionStorage.removeItem(SESSION_EXPIRES_KEY); } catch {} }

function useSessionTimer(onExpire) {
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const stored = getStoredExpiry();
    if (stored) { const rem = Math.ceil((stored - Date.now()) / 1000); if (rem > 0) return rem; }
    return SESSION_TIMEOUT_MS / 1000;
  });
  const [showWarning, setShowWarning] = useState(false);
  const expiresAtRef = useRef(null);
  const tickRef      = useRef(null);
  const expireRef    = useRef(null);
  const onExpireRef  = useRef(onExpire);
  onExpireRef.current = onExpire;

  const stopAll = useCallback(() => { clearInterval(tickRef.current); clearTimeout(expireRef.current); }, []);

  const startTick = useCallback((expiresAt) => {
    stopAll();
    expiresAtRef.current = expiresAt;
    saveExpiry(expiresAt);
    tickRef.current = setInterval(() => {
      const rem = Math.ceil((expiresAtRef.current - Date.now()) / 1000);
      if (rem <= 0) { clearInterval(tickRef.current); clearExpiry(); setSecondsLeft(0); setShowWarning(false); onExpireRef.current(); return; }
      setSecondsLeft(rem);
      setShowWarning(rem <= SESSION_WARNING_MS / 1000);
    }, 1000);
    const msLeft = expiresAt - Date.now();
    expireRef.current = setTimeout(() => { stopAll(); clearExpiry(); setShowWarning(false); onExpireRef.current(); }, Math.max(msLeft, 0));
  }, [stopAll]);

  const resetTimer = useCallback(() => { const expiresAt = Date.now() + SESSION_TIMEOUT_MS; setShowWarning(false); startTick(expiresAt); }, [startTick]);

  useEffect(() => {
    const stored = getStoredExpiry(); const now = Date.now();
    if (stored && stored > now) { startTick(stored); }
    else if (stored && stored <= now) { clearExpiry(); onExpireRef.current(); }
    else { startTick(Date.now() + SESSION_TIMEOUT_MS); }
    return () => stopAll();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { secondsLeft, showWarning, resetTimer, fmt };
}

function SessionWarningBanner({ secondsLeft, fmt, onExtend, onLogout }) {
  return (
    <div className="adm-session-banner">
      <div className="adm-session-banner__left">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2"/><polyline points="12 6 12 12 16 14" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg>
        <span className="adm-session-banner__label">
          Sesión expira en{" "}
          <strong
            className={secondsLeft <= 30 ? "adm-session-banner__timer adm-session-banner__timer--critical" : "adm-session-banner__timer"}
          >
            {fmt(secondsLeft)}
          </strong>
        </span>
        <span className="adm-session-banner__sub"> — Cierre automático</span>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onLogout} className="adm-session-banner__btn">Cerrar ahora</button>
      </div>
    </div>
  );
}

function HeaderTimer({ secondsLeft, fmt }) {
  const total = SESSION_TIMEOUT_MS / 1000;
  const pct   = secondsLeft / total;
  const isLow = secondsLeft <= SESSION_WARNING_MS / 1000;
  const color = secondsLeft <= 60 ? "#EF5350" : isLow ? "#FFB300" : "rgba(255,255,255,0.55)";
  const r = 9; const circ = 2 * Math.PI * r;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 11px", background: "rgba(255,255,255,.07)", borderRadius: 8, border: `1px solid ${isLow ? "rgba(255,179,0,.35)" : "rgba(255,255,255,.12)"}` }}>
      <svg width="22" height="22" viewBox="0 0 22 22" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="11" cy="11" r={r} stroke="rgba(255,255,255,0.15)" strokeWidth="2.2" fill="none"/>
        <circle cx="11" cy="11" r={r} stroke={color} strokeWidth="2.2" fill="none" strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s linear, stroke .5s" }}/>
      </svg>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 13, fontWeight: 700, color, animation: secondsLeft <= 60 ? "timerPulse 1s infinite" : "none", minWidth: 38, letterSpacing: 0.5 }}>
        {fmt(secondsLeft)}
      </span>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);
  const [lockLeft, setLockLeft] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    const lock = getLockout();
    if (lock && Date.now() < lock.until) { setLocked(true); setAttempts(lock.attempts); startCountdown(lock.until); }
    else { clearLockout(); }
    return () => clearInterval(timerRef.current);
  }, []);

  const startCountdown = (until) => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const rem = Math.ceil((until - Date.now()) / 1000);
      if (rem <= 0) { clearInterval(timerRef.current); setLocked(false); setAttempts(0); setLockLeft(0); clearLockout(); }
      else setLockLeft(rem);
    }, 1000);
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const pwErr = password.length > 0 && password.length < PW_MIN_LENGTH
    ? `Mínimo ${PW_MIN_LENGTH} caracteres`
    : password.length > PW_MAX_LENGTH
      ? `Máximo ${PW_MAX_LENGTH} caracteres`
      : "";

  const handleLogin = async (e) => {
    e.preventDefault();
    if (locked || pwErr) return;
    setLoading(true); setError("");
    try {
      const res = await fetch(`${BACKEND}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Credenciales incorrectas");
      clearLockout(); setAttempts(0);
      onLogin({ token: data.token, user: data.user });
    } catch (err) {
      const na = attempts + 1; setAttempts(na);
      if (na >= MAX_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_MS;
        saveLockout({ attempts: na, until }); setLocked(true); startCountdown(until);
        setError(`Demasiados intentos fallidos. Acceso bloqueado por ${LOCKOUT_MS / 60000} minutos.`);
      } else {
        const rem = MAX_ATTEMPTS - na;
        setError(err.message === "Invalid login credentials"
          ? `Credenciales incorrectas. ${rem} intento${rem !== 1 ? "s" : ""} restante${rem !== 1 ? "s" : ""}.`
          : err.message);
      }
    } finally { setLoading(false); }
  };

  return (
    <div className="adm-login-root">
      <div className="adm-login-wrap">
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div className="adm-login-logo-box">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Logo" />
          </div>
          <h1 className="adm-login-heading">Panel de Administración</h1>
          <p className="adm-login-sub">Mintel · Indicadores Datos Abiertos</p>
        </div>

        <div style={C.card}>
          {attempts > 0 && !locked && (
            <div className="adm-attempt-warn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>
              {MAX_ATTEMPTS - attempts} intento{MAX_ATTEMPTS - attempts !== 1 ? "s" : ""} restante{MAX_ATTEMPTS - attempts !== 1 ? "s" : ""} antes del bloqueo
            </div>
          )}

          {locked && (
            <div className="adm-locked-box">
              <div className="adm-locked-box__title">Acceso bloqueado temporalmente</div>
              <div className="adm-locked-box__body">
                Demasiados intentos fallidos.<br/>
                Intenta de nuevo en <strong className="adm-locked-box__timer">{fmt(lockLeft)}</strong>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="adm-label">Email institucional</label>
              <input
                type="email" value={email} required autoFocus disabled={locked} maxLength={60}
                onChange={e => setEmail(e.target.value.slice(0, 60))}
                placeholder="admin@mintel.gob.ec"
                style={{ ...C.input, opacity: locked ? 0.5 : 1, borderColor: email.length >= 55 ? "#FFB300" : "#C8D8E8" }}
              />
              {email.length >= 55 && (
                <div className={`adm-char-counter ${email.length >= 60 ? "adm-char-counter--error" : "adm-char-counter--warn"}`}>
                  {email.length}/60 caracteres
                </div>
              )}
            </div>

            <div>
              <label className="adm-label">Contraseña</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"} value={password} required
                  disabled={locked} minLength={PW_MIN_LENGTH} maxLength={PW_MAX_LENGTH}
                  onChange={e => setPassword(e.target.value)} placeholder="Contraseña"
                  style={{ ...C.input, paddingRight: 44, opacity: locked ? 0.5 : 1, borderColor: pwErr ? "#EF5350" : "#C8D8E8" }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)} disabled={locked}
                  style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: C.lbl, display: "flex", padding: 0 }}>
                  {showPw
                    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/></svg>
                  }
                </button>
              </div>
              {pwErr && <div className="adm-pw-error">{pwErr}</div>}
            </div>

            {error && !locked && (
              <div className="adm-alert adm-alert--error">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/><line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="16" r="1" fill="currentColor"/></svg>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading || locked || !!pwErr}
              style={{ ...btn("primary"), justifyContent: "center", padding: "12px", marginTop: 4, opacity: (loading || locked || !!pwErr) ? 0.6 : 1 }}>
              {loading ? "Autenticando..." : locked ? `Bloqueado · ${fmt(lockLeft)}` : "Ingresar al panel"}
            </button>
          </form>
        </div>

        <p className="adm-login-footer">Acceso restringido · Solo personal autorizado · Mintel</p>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  AddPeriodModal — envuelto en memo() para evitar re-renders del timer del padre
// ════════════════════════════════════════════════════════════════════════════════
const AddPeriodModal = memo(function AddPeriodModal({ onAdd, onClose }) {
  const pad     = (v) => String(v).padStart(2, "0");
  const curYear = String(new Date().getFullYear());

  const [sd, setSd] = useState("01"); const [sm, setSm] = useState("01"); const [sy, setSy] = useState(curYear);
  const [ed, setEd] = useState("31"); const [em, setEm] = useState("12"); const [ey, setEy] = useState(curYear);
  const [error, setError] = useState("");

  const years  = Array.from({ length: 16 }, (_, i) => String(2020 + i));
  const months = [["01","Enero"],["02","Febrero"],["03","Marzo"],["04","Abril"],["05","Mayo"],["06","Junio"],["07","Julio"],["08","Agosto"],["09","Septiembre"],["10","Octubre"],["11","Noviembre"],["12","Diciembre"]];
  const days   = Array.from({ length: 31 }, (_, i) => pad(i + 1));
  const preview = `${pad(sd)}/${pad(sm)}/${sy} al ${pad(ed)}/${pad(em)}/${ey}`;

  const handleAdd = () => {
    const startDate = `${sy}-${pad(sm)}-${pad(sd)}`;
    const endDate   = `${ey}-${pad(em)}-${pad(ed)}`;
    if (new Date(startDate) > new Date(endDate)) { setError("La fecha inicio no puede ser posterior a la fecha fin."); return; }
    onAdd({ label: preview, start: startDate, end: endDate });
    onClose();
  };

  const DateRow = ({ label, d, setD, m, setM, y, setY }) => (
    <div>
      <label className="adm-label">{label}</label>
      <div style={{ display: "flex", gap: 8 }}>
        <select value={d} onChange={e => setD(e.target.value)} style={{ ...C.input, width: "28%", padding: "9px 10px", cursor: "pointer" }}>
          {days.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={m} onChange={e => setM(e.target.value)} style={{ ...C.input, width: "44%", padding: "9px 10px", cursor: "pointer" }}>
          {months.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <select value={y} onChange={e => setY(e.target.value)} style={{ ...C.input, width: "28%", padding: "9px 10px", cursor: "pointer" }}>
          {years.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>
    </div>
  );

  return (
    <div className="adm-modal-backdrop" onClick={onClose}>
      <div className="adm-modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: C.text, margin: "0 0 4px" }}>Agregar período personalizado</h3>
            <p style={{ fontSize: 12, color: C.lbl, margin: 0 }}>Define el rango de fechas del nuevo período de reporte</p>
          </div>
          <button onClick={onClose} className="adm-modal__close-btn">×</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <DateRow label="Fecha de inicio" d={sd} setD={setSd} m={sm} setM={setSm} y={sy} setY={setSy} />
          <DateRow label="Fecha de fin"    d={ed} setD={setEd} m={em} setM={setEm} y={ey} setY={setEy} />

          {error && <div className="adm-alert adm-alert--error">{error}</div>}

          <div className="adm-modal__preview">
            <div className="adm-modal__preview-label">Vista previa de etiqueta</div>
            <div className="adm-modal__preview-value">{preview}</div>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4 }}>
            <button onClick={onClose} style={{ ...btn("ghost"), padding: "9px 18px" }}>Cancelar</button>
            <button onClick={handleAdd} style={{ ...btn("success"), padding: "9px 22px" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><line x1="12" y1="5" x2="12" y2="19" stroke="white" strokeWidth="2.2" strokeLinecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke="white" strokeWidth="2.2" strokeLinecap="round"/></svg>
              Agregar período
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

function UploadSection({ token, onSuccess }) {
  const [drag, setDrag]                   = useState(false);
  const [file, setFile]                   = useState(null);
  const [periods, setPeriods]             = useState(DEFAULT_PERIODS);
  const [selected, setSelected]           = useState(DEFAULT_PERIODS[DEFAULT_PERIODS.length - 1]);
  const [processing, setProcessing]       = useState(false);
  const [uploading, setUploading]         = useState(false);
  const [preview, setPreview]             = useState(null);
  const [error, setError]                 = useState("");
  const [success, setSuccess]             = useState("");
  const [showAddPeriod, setShowAddPeriod] = useState(false);
  const [showConfig, setShowConfig]       = useState(false);
  const [downloadName, setDownloadName]   = useState("Reporte_Indicadores");
  const [reportTitle, setReportTitle]     = useState("Avance de Indicadores");
  const fileRef = useRef(null);

  const handleAddPeriod = useCallback((p) => {
    setPeriods(prev => {
      if (prev.find(x => x.label === p.label)) return prev;
      return [...prev, p].sort((a, b) => a.start.localeCompare(b.start));
    });
    setSelected(p);
  }, []);

  const handleCloseModal = useCallback(() => setShowAddPeriod(false), []);

  const processFile = useCallback(async (f) => {
    if (!f?.name.match(/\.xlsx?$/i)) { setError("Solo archivos .xlsx / .xls"); return; }
    setFile(f); setError(""); setPreview(null); setSuccess("");
    setProcessing(true);
    try {
      const ab  = await f.arrayBuffer();
      const wb  = XLSX.read(ab, { type: "array" });
      const ws  = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
      setPreview(processExcel(raw));
    } catch (e) { setError("Error al procesar el Excel: " + e.message); setFile(null); }
    finally { setProcessing(false); }
  }, []);

  const handleUpload = async () => {
    if (!preview || !file) return;
    setUploading(true); setError(""); setSuccess("");
    try {
      const dataToSave = { ...preview, reportConfig: { downloadName: downloadName.trim() || "Reporte_Indicadores", reportTitle: reportTitle.trim() || "Avance de Indicadores" } };
      await apiFetch("/api/admin/periods", { method: "POST", body: JSON.stringify({ period_label: selected.label, period_start: selected.start, period_end: selected.end, filename: file.name, processed_data: dataToSave }) }, token);
      setSuccess(`✓ Período "${selected.label}" guardado correctamente.`);
      setFile(null); setPreview(null);
      onSuccess();
    } catch (e) { setError("Error al guardar: " + e.message); }
    finally { setUploading(false); }
  };

  const safeFilename = (downloadName.trim() || "Reporte_Indicadores").replace(/\s+/g, "_");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>Cargar nuevo período</h3>

      {/* Period selector */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <label className="adm-label" style={{ marginBottom: 0 }}>Período de reporte</label>
          <button onClick={() => setShowAddPeriod(true)} style={{ ...btn("ghost"), padding: "5px 12px", fontSize: 11 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
            Agregar fecha
          </button>
        </div>
        <div className="adm-period-list">
          {periods.map((opt) => {
            const isSel    = opt.label === selected.label;
            const isCustom = !DEFAULT_PERIODS.find(p => p.label === opt.label);
            return (
              <div key={opt.label} className={`adm-period-item${isSel ? " selected" : ""}`} onClick={() => setSelected(opt)}>
                <div className="adm-period-item__radio">
                  {isSel && <div className="adm-period-item__dot" />}
                </div>
                <span className="adm-period-item__label">{opt.label}</span>
                {isCustom && <span className="adm-period-item__badge">NUEVO</span>}
              </div>
            );
          })}
        </div>
      </div>
      {/* ── Plantilla descargable ── */}
      <a
        href={`${import.meta.env.BASE_URL}FORMATO_PLANTILLA_INDICADORES.xlsx`}
        download="FORMATO_PLANTILLA_INDICADORES.xlsx"
        style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "11px 16px", borderRadius: 10, textDecoration: "none",
          background: "linear-gradient(135deg,#E8F5E9,#F1F8F1)",
          border: "1.5px solid #A5D6A7",
          transition: "opacity .15s",
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = "0.82"}
        onMouseLeave={e => e.currentTarget.style.opacity = "1"}
      >
        <div style={{
          width: 34, height: 34, borderRadius: 7, flexShrink: 0,
          background: "linear-gradient(135deg,#1B5E20,#2E7D32)",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 2px 8px rgba(46,125,50,0.35)",
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 3v13M7 11l5 5 5-5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M5 20h14" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
          </svg>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#1B5E20" }}>
            Descargar plantilla de ejemplo (.xlsx)
          </div>
          <div style={{ fontSize: 11, color: "#4A7A50", marginTop: 2 }}>
            Formato 2022 con 109 instituciones · incluye hoja «Guía de Llenado»
          </div>
        </div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, opacity: 0.5 }}>
          <path d="M12 3v13M7 11l5 5 5-5" stroke="#1B5E20" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M5 20h14" stroke="#1B5E20" strokeWidth="2.2" strokeLinecap="round"/>
        </svg>
      </a>
      {/* Drop zone */}
      <div
        className={`adm-dropzone${drag ? " dragging" : ""}`}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); processFile(e.dataTransfer.files[0]); }}
      >
        <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={e => processFile(e.target.files[0])} />
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" style={{ margin: "0 auto 10px", display: "block", color: "#2A5AA0" }}>
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
        <p className={`adm-dropzone__label adm-dropzone__label--${processing ? "loading" : file ? "success" : "default"}`}>
          {processing ? "⟳ Procesando..." : file ? `✓ ${file.name}` : "Arrastra el archivo Excel aquí o haz clic"}
        </p>
        <p className="adm-dropzone__hint">Formatos: .xlsx / .xls</p>
      </div>

      {/* Config section */}
      <div style={{ border: "1px solid #D0E4F8", borderRadius: 12, overflow: "hidden" }}>
        <button className="adm-config-toggle" onClick={() => setShowConfig(v => !v)}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="#3B6CB7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#3B6CB7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#1A3E7A" }}>Configuración del reporte de descarga</span>
          </div>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d={showConfig ? "M2 8L6 4L10 8" : "M2 4L6 8L10 4"} stroke="#3B6CB7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        {showConfig && (
          <div className="adm-config-body">
            <div>
              <label className="adm-label">Nombre del archivo descargable</label>
              <input value={downloadName} onChange={e => setDownloadName(e.target.value)} placeholder="Reporte_Indicadores" style={C.input} />
              <div style={{ fontSize: 10, color: C.sub, marginTop: 5 }}>
                Los usuarios verán: <strong style={{ fontFamily: "'JetBrains Mono',monospace", color: "#1A2438" }}>{safeFilename}.xlsx</strong>
              </div>
            </div>
            <div>
              <label className="adm-label">Título del avance / reporte</label>
              <input value={reportTitle} onChange={e => setReportTitle(e.target.value)} placeholder="Avance de Indicadores" style={C.input} />
              <div style={{ fontSize: 10, color: C.sub, marginTop: 5 }}>Aparecerá como encabezado en el archivo descargado</div>
            </div>
          </div>
        )}
      </div>

      {/* Preview result */}
      {preview && file && (
        <div className="adm-preview-box">
          <div className="adm-preview-box__title">✓ Excel procesado correctamente</div>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            {[{ label: "Archivo", value: file.name }, { label: "Entidades", value: preview.totalEntities ?? "?" }, { label: "Indicadores", value: preview.indicators?.length ?? "?" }].map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: "#7A9AB8", textTransform: "uppercase", letterSpacing: 0.6 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text, fontFamily: "'JetBrains Mono',monospace" }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error   && <div className="adm-alert adm-alert--error">{error}</div>}
      {success && <div className="adm-alert adm-alert--success">{success}</div>}



      <button onClick={handleUpload} disabled={!preview || uploading}
        style={{ ...btn("primary"), justifyContent: "center", padding: "12px", opacity: (!preview || uploading) ? 0.5 : 1 }}>
        {uploading ? "Guardando período..." : "Guardar período en la base de datos"}
      </button>

      {showAddPeriod && <AddPeriodModal onAdd={handleAddPeriod} onClose={handleCloseModal} />}
    </div>
  );
}

function PeriodsList({ token, refreshKey }) {
  const [periods, setPeriods]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [error, setError]       = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`${BACKEND}/api/periods`).then(r => r.json()).then(d => { setPeriods(d.periods || []); setLoading(false); }).catch(e => { setError(e.message); setLoading(false); });
  }, [refreshKey]);

  const handleDelete = async (id, label) => {
    if (!confirm(`¿Eliminar "${label}"? Esta acción no se puede deshacer.`)) return;
    setDeleting(id);
    try { await apiFetch(`/api/admin/periods/${id}`, { method: "DELETE" }, token); setPeriods(prev => prev.filter(p => p.id !== id)); }
    catch (e) { setError("Error al eliminar: " + e.message); }
    finally { setDeleting(null); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>
        Períodos registrados{" "}
        {!loading && <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 500, color: C.lbl }}>({periods.length})</span>}
      </h3>
      {error && <div className="adm-alert adm-alert--error">{error}</div>}
      {loading && [1,2,3].map(i => <div key={i} className="adm-skeleton" />)}
      {!loading && periods.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 20px", color: C.lbl, fontSize: 13 }}>
          No hay períodos cargados. Usa "Cargar Excel" para agregar el primero.
        </div>
      )}
      {!loading && periods.map((p) => (
        <div key={p.id} className="adm-period-row">
          <div style={{ flex: 1, minWidth: 180 }}>
            <div className="adm-period-row__label">{p.period_label}</div>
            <div className="adm-period-row__meta">{p.filename} · {p.total_entities ?? "?"} entidades</div>
            <div className="adm-period-row__date">Actualizado: {new Date(p.updated_at).toLocaleString("es-EC")} · {p.uploaded_by_email || "admin"}</div>
          </div>
          <button onClick={() => handleDelete(p.id, p.period_label)} disabled={deleting === p.id}
            style={{ ...btn("danger"), padding: "7px 12px", fontSize: 12, opacity: deleting === p.id ? 0.5 : 1 }}>
            {deleting === p.id
              ? "..."
              : <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="white" strokeWidth="2" strokeLinecap="round"/><path d="M19 6l-1 14H6L5 6" stroke="white" strokeWidth="2" strokeLinecap="round"/><path d="M10 11v6M14 11v6" stroke="white" strokeWidth="2" strokeLinecap="round"/><path d="M9 6V4h6v2" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg>
            }
          </button>
        </div>
      ))}
    </div>
  );
}

function AuditLog({ token }) {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  const actionColors = { upload: "#1B5E20", delete: "#B71C1C", login: "#0D47A1" };
  const actionBg     = { upload: "#E8F5E9", delete: "#FFEBEE", login: "#E3F2FD" };
  const actionLabels = { upload: "CARGA",   delete: "ELIMINACIÓN", login: "ACCESO" };
  const actionIcons  = { upload: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12", delete: "M3 6h18M19 6l-1 14H6L5 6M9 6V4h6v2", login: "M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" };

  useEffect(() => {
    if (!token) { setError("Sin token de sesión."); setLoading(false); return; }
    setLoading(true); setError("");
    fetch(`${BACKEND}/api/admin/audit`, { headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" } })
      .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j; })
      .then(d => setLogs(d.logs || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>Registro de actividad</h3>
        {!loading && logs.length > 0 && (
          <span style={{ fontSize: 11, color: C.lbl, background: "#EEF5FD", padding: "3px 10px", borderRadius: 20, border: "1px solid #C8D8EE" }}>
            Últimas {logs.length} acciones
          </span>
        )}
      </div>

      {error && (
        <div className="adm-audit-error-box">
          <div className="adm-audit-error-box__title">No se pudo cargar el registro</div>
          <div className="adm-audit-error-box__msg">{error}</div>
          <div className="adm-audit-error-box__hint">
            <strong>Solución:</strong> Verifica la conexión con el backend o contacta al administrador.
          </div>
        </div>
      )}

      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[1,2,3,4].map(i => <div key={i} style={{ height: 58, borderRadius: 10, background: "#D8E8F4", animation: "pulse 1.4s infinite" }} />)}
        </div>
      )}

      {!loading && !error && logs.length === 0 && (
        <div className="adm-audit-empty">
          <div className="adm-audit-empty__icon">📋</div>
          <div className="adm-audit-empty__title">Sin actividad registrada</div>
          <div className="adm-audit-empty__body">El registro se llenará automáticamente al cargar o eliminar períodos.</div>
        </div>
      )}

      {!loading && logs.map((log) => {
        const color = actionColors[log.action] || "#37474F";
        const bg    = actionBg[log.action]     || "#ECEFF1";
        const icon  = actionIcons[log.action]  || "M12 5v14M5 12h14";
        const label = actionLabels[log.action] || log.action?.toUpperCase();
        return (
          <div key={log.id} className="adm-audit-row">
            <div className="adm-audit-icon" style={{ background: bg }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d={icon} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: "white", background: color, padding: "2px 8px", borderRadius: 4, letterSpacing: 0.6 }}>{label}</span>
                {log.period && <span style={{ fontSize: 12, color: C.text, fontWeight: 600, fontFamily: "'JetBrains Mono',monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.period}</span>}
              </div>
              <div style={{ fontSize: 11, color: C.lbl }}>
                {log.filename && <span>{log.filename} &middot; </span>}
                {log.user_email || "admin"}
                {log.ip_address && <span style={{ color: "#B0BEC5" }}> &middot; {log.ip_address}</span>}
              </div>
            </div>
            <div style={{ fontSize: 10, color: C.sub, fontFamily: "'JetBrains Mono',monospace", flexShrink: 0, textAlign: "right", lineHeight: 1.6 }}>
              {new Date(log.created_at).toLocaleDateString("es-EC")}<br/>
              <strong>{new Date(log.created_at).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" })}</strong>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminPanel() {
  const [session,    setSession]    = useState(null);
  const [activeTab,  setActiveTab]  = useState("upload");
  const [refreshKey, setRefreshKey] = useState(0);
  const [checking,   setChecking]   = useState(true);

  const handleLogout = useCallback(async () => {
    clearAuth();
    setSession(null);
  }, []);

  const { secondsLeft, showWarning, resetTimer, fmt } = useSessionTimer(handleLogout);

  useEffect(() => {
    const stored = loadAuth();
    if (stored) {
      fetch(`${BACKEND}/api/auth/me`, {
        headers: { Authorization: `Bearer ${stored.token}` },
      }).then(r => {
        if (r.ok) { setSession(stored); }
        else { clearAuth(); }
      }).catch(() => clearAuth())
        .finally(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, []);

  const token = session?.token;
  const TABS = [
    { id: "upload",  label: "Cargar Excel", icon: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" },
    { id: "periods", label: "Períodos",     icon: "M3 6h18M7 12h10M11 18h2" },
    { id: "audit",   label: "Actividad",    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
  ];

  if (checking) {
    return (
      <div className="adm-loading-root">
        <div className="adm-spinner" />
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onLogin={s => { saveAuth(s.token, s.user); setSession(s); }} />;
  }

  return (
    <>
      {showWarning && <SessionWarningBanner secondsLeft={secondsLeft} fmt={fmt} onExtend={resetTimer} onLogout={handleLogout} />}

      <div className="adm-root" style={{ paddingTop: showWarning ? 44 : 0 }}>
        <header style={C.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="adm-header__logo-box">
              <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Logo" />
            </div>
            <div>
              <div className="adm-header__title">Administrador</div>
              <div className="adm-header__sub">Panel de Administración</div>
            </div>
          </div>
          <div className="adm-header__right">
            <span className="adm-header__session-label">Sesión expira en:</span>
            <HeaderTimer secondsLeft={secondsLeft} fmt={fmt} />
            <a href="/" className="adm-header__dashboard-link">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
              Dashboard
            </a>
            <button onClick={handleLogout} className="adm-header__logout-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Cerrar sesión
            </button>
          </div>
        </header>

        <div className="adm-content">
          <div className="adm-tabs">
            {TABS.map(tab => (
              <button
                key={tab.id}
                className={`adm-tab-btn${activeTab === tab.id ? " active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d={tab.icon} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                {tab.label}
              </button>
            ))}
          </div>

          <div style={C.card}>
            {activeTab === "upload"  && <UploadSection token={token} onSuccess={() => { setRefreshKey(k => k + 1); setActiveTab("periods"); }} />}
            {activeTab === "periods" && <PeriodsList   token={token} refreshKey={refreshKey} />}
            {activeTab === "audit"   && <AuditLog      token={token} />}
          </div>

          <div className="adm-footer">
            Sesión activa · Ministerio de Telecomunicaciones y de la Sociedad de la Información
          </div>
        </div>
      </div>
    </>
  );
}