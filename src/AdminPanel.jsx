import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import * as XLSX from "xlsx";
import { processExcel } from "./utils";

// ── Cliente Supabase (frontend) ───────────────────────────────────────────────
// Usa la anon_key (pública) — respeta las políticas RLS de Supabase
// La sesión se guarda en sessionStorage: se borra automáticamente al cerrar la pestaña
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      // Adaptador de storage personalizado: usa sessionStorage en vez de localStorage
      // Ventaja: la sesión no persiste entre pestañas ni tras cerrar el navegador
      storage: {
        getItem:    (key) => sessionStorage.getItem(key),
        setItem:    (key, value) => sessionStorage.setItem(key, value),
        removeItem: (key) => sessionStorage.removeItem(key),
      },
      persistSession:    true,  // Sí persiste, pero solo en sessionStorage (no localStorage)
      autoRefreshToken:  true,  // Renueva el JWT automáticamente antes de que expire
      detectSessionInUrl: false, // Desactiva el manejo del token en la URL (flujo magic link)
    },
  }
);

// URL base del backend Express (configurable por .env, fallback a localhost)
const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

// ── Constantes de seguridad para el login ────────────────────────────────────
const MAX_ATTEMPTS  = 5;           // Intentos fallidos antes de bloquear al usuario
const LOCKOUT_MS    = 5 * 60 * 1000; // Duración del bloqueo: 5 minutos
const PW_MIN_LENGTH = 8;           // Longitud mínima de contraseña
const PW_MAX_LENGTH = 128;         // Longitud máxima (evita ataques de payload largo)

// ── Constantes del timer de sesión ───────────────────────────────────────────
const SESSION_TIMEOUT_MS = 15 * 60 * 1000; // Cierre automático a los 15 minutos
const SESSION_WARNING_MS =  2 * 60 * 1000; // Banner de advertencia 2 minutos antes

// ── Helpers de lockout (bloqueo por intentos fallidos) ───────────────────────
// Se persisten en sessionStorage para sobrevivir recargas de página
function getLockout() {
  try { const r = sessionStorage.getItem("__adm_lock"); return r ? JSON.parse(r) : null; }
  catch { return null; }
}
function saveLockout(data) { sessionStorage.setItem("__adm_lock", JSON.stringify(data)); }
function clearLockout()    { sessionStorage.removeItem("__adm_lock"); }

// Períodos de reporte predefinidos. Cubren del 2022 al 2026.
// El admin puede agregar períodos personalizados desde la UI (no modifica este array).
const DEFAULT_PERIODS = [
  { label: "01/01/2022 al 31/12/2022", start: "2022-01-01", end: "2022-12-31" },
  { label: "01/01/2023 al 31/12/2023", start: "2023-01-01", end: "2023-12-31" },
  { label: "01/01/2024 al 31/12/2024", start: "2024-01-01", end: "2024-12-31" },
  { label: "01/01/2025 al 31/12/2025", start: "2025-01-01", end: "2025-12-31" },
  { label: "01/01/2026 al 31/12/2026", start: "2026-01-01", end: "2026-12-31" },
];

// Wrapper de fetch autenticado: añade el JWT en cada petición al backend
// Lanza un Error si la respuesta no es 2xx, con el mensaje que devuelve la API
async function apiFetch(path, options = {}, token) {
  const res = await fetch(`${BACKEND}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

// ── Design tokens centralizados ───────────────────────────────────────────────
// C = colores y estilos base reutilizables en toda la UI
const C = {
  bg:     "linear-gradient(135deg, #EEF5FD 0%, #D6E8F5 60%, #C8DCF0 100%)",
  card:   { background: "linear-gradient(145deg,#FFFFFF,#EEF5FD)", border: "1px solid #C8D8EE", borderRadius: 16, padding: "24px 28px", boxShadow: "0 4px 24px rgba(59,108,183,0.10)" },
  input:  { width: "100%", padding: "10px 14px", background: "white", border: "1.5px solid #C8D8E8", borderRadius: 9, color: "#1A2438", fontSize: 14, fontFamily: "'Outfit',sans-serif", outline: "none", boxSizing: "border-box", transition: "border-color .15s" },
  header: { width: "100%", background: "linear-gradient(90deg,#1E2B3A,#2A3E5A)", borderBottom: "1px solid #2D3E52", padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60, flexShrink: 0 },
  lbl:    "#5A6A7A",
  text:   "#1A2438",
  sub:    "#90A4AE",
};

// Generador de estilos para botones según variante
// Centraliza colores, sombras y padding para mantener consistencia visual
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

// CSS global inyectado como <style>: fuentes, reset, scrollbar y keyframes de animación
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { min-height: 100vh; }
  body { font-family: 'Outfit', system-ui, sans-serif; background: #D6E8F5; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: #E8EFF7; }
  ::-webkit-scrollbar-thumb { background: #B0BEC5; border-radius: 3px; }
  input:focus, select:focus { border-color: #3B6CB7 !important; box-shadow: 0 0 0 3px rgba(59,108,183,0.12) !important; outline: none; }
  @keyframes pulse    { 0%,100%{opacity:.4} 50%{opacity:1} }
  @keyframes spin     { to { transform: rotate(360deg); } }
  @keyframes fadeIn   { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  @keyframes slideDown{ from{opacity:0;transform:translateY(-12px)} to{opacity:1;transform:translateY(0)} }
  @keyframes timerPulse { 0%,100%{opacity:1} 50%{opacity:.6} }
`;

// ════════════════════════════════════════════════════════════════════════════════
//  HOOK: useSessionTimer
//  Countdown de sesión absoluto (no se reinicia por actividad del usuario).
//  - Persiste expiresAt en sessionStorage para sobrevivir navegaciones/recargas.
//  - Al volver a la página verifica si ya expiró y cierra la sesión de inmediato.
//  - Expone: secondsLeft, showWarning (≤2 min), resetTimer (botón "Mantener sesión"), fmt
// ════════════════════════════════════════════════════════════════════════════════
const SESSION_EXPIRES_KEY = "__adm_expires_at"; // Clave de sessionStorage para el timestamp de expiración

// Helpers de persistencia del timestamp de expiración
function getStoredExpiry() {
  try {
    const v = sessionStorage.getItem(SESSION_EXPIRES_KEY);
    return v ? parseInt(v, 10) : null;
  } catch { return null; }
}
function saveExpiry(ts) {
  try { sessionStorage.setItem(SESSION_EXPIRES_KEY, String(ts)); } catch {}
}
function clearExpiry() {
  try { sessionStorage.removeItem(SESSION_EXPIRES_KEY); } catch {}
}

function useSessionTimer(onExpire) {
  // Formatea segundos → "MM:SS"
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // Inicializa con el tiempo restante almacenado, o con el timeout completo si es la primera vez
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const stored = getStoredExpiry();
    if (stored) {
      const rem = Math.ceil((stored - Date.now()) / 1000);
      if (rem > 0) return rem;
    }
    return SESSION_TIMEOUT_MS / 1000;
  });
  const [showWarning, setShowWarning] = useState(false);

  const expiresAtRef = useRef(null); // Referencia mutable al timestamp de expiración (evita closures obsoletas)
  const tickRef      = useRef(null); // ID del setInterval del countdown
  const expireRef    = useRef(null); // ID del setTimeout de cierre definitivo
  const onExpireRef  = useRef(onExpire);
  onExpireRef.current = onExpire; // Siempre apunta a la versión más reciente del callback

  // Detiene tanto el interval como el timeout de expiración
  const stopAll = useCallback(() => {
    clearInterval(tickRef.current);
    clearTimeout(expireRef.current);
  }, []);

  // Arranca el countdown a partir de un timestamp de expiración absoluto
  // Usa dos mecanismos en paralelo: setInterval (UI) + setTimeout (cierre exacto)
  const startTick = useCallback((expiresAt) => {
    stopAll();
    expiresAtRef.current = expiresAt;
    saveExpiry(expiresAt); // Persiste para sobrevivir recargas

    // Tick cada 1 segundo: actualiza el contador y muestra advertencia si quedan ≤ 2 min
    tickRef.current = setInterval(() => {
      const rem = Math.ceil((expiresAtRef.current - Date.now()) / 1000);
      if (rem <= 0) {
        clearInterval(tickRef.current);
        clearExpiry();
        setSecondsLeft(0);
        setShowWarning(false);
        onExpireRef.current();
        return;
      }
      setSecondsLeft(rem);
      setShowWarning(rem <= SESSION_WARNING_MS / 1000);
    }, 1000);

    // Timeout de seguridad: garantiza el cierre exactamente cuando expira
    const msLeft = expiresAt - Date.now();
    expireRef.current = setTimeout(() => {
      stopAll();
      clearExpiry();
      setShowWarning(false);
      onExpireRef.current();
    }, Math.max(msLeft, 0));
  }, [stopAll]);

  // Extiende la sesión otros 15 minutos (solo disponible desde el banner de advertencia)
  const resetTimer = useCallback(() => {
    const expiresAt = Date.now() + SESSION_TIMEOUT_MS;
    setShowWarning(false);
    startTick(expiresAt);
  }, [startTick]);

  useEffect(() => {
    const stored = getStoredExpiry();
    const now    = Date.now();
    if (stored && stored > now) {
      startTick(stored);       // Retoma el countdown al volver de otra página
    } else if (stored && stored <= now) {
      clearExpiry();
      onExpireRef.current();   // Expiró mientras el usuario estaba fuera — cierra inmediatamente
    } else {
      startTick(Date.now() + SESSION_TIMEOUT_MS); // Primera carga: inicia el timer completo
    }
    return () => stopAll(); // Limpieza al desmontar el componente
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { secondsLeft, showWarning, resetTimer, fmt };
}

// ════════════════════════════════════════════════════════════════════════════════
//  BANNER: aviso de sesión próxima a expirar (aparece cuando quedan ≤ 2 minutos)
//  Se desliza desde arriba con animación slideDown.
//  El contador pulsa en amarillo cuando quedan ≤ 30 segundos.
// ════════════════════════════════════════════════════════════════════════════════
function SessionWarningBanner({ secondsLeft, fmt, onExtend, onLogout }) {
  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 2000,
      background: "linear-gradient(90deg,#B71C1C,#D32F2F)",
      padding: "10px 24px", display: "flex", alignItems: "center", justifyContent: "space-between",
      boxShadow: "0 4px 20px rgba(183,28,28,0.5)", animation: "slideDown .3s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, color: "white" }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2"/>
          <polyline points="12 6 12 12 16 14" stroke="white" strokeWidth="2" strokeLinecap="round"/>
        </svg>
        <span style={{ fontSize: 13, fontWeight: 700 }}>
          Sesión expira en{" "}
          <strong style={{
            fontFamily: "'JetBrains Mono',monospace", fontSize: 16,
            animation: secondsLeft <= 30 ? "timerPulse 1s infinite" : "none",
            color: secondsLeft <= 30 ? "#FFD54F" : "white", // Amarillo en los últimos 30 s
          }}>
            {fmt(secondsLeft)}
          </strong>
        </span>
        <span style={{ fontSize: 12, opacity: 0.85 }}> — Cierre automático</span>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onLogout}
          style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 7, padding: "5px 14px", color: "white", fontSize: 12, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>
          Cerrar ahora
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  HEADER TIMER: reloj en tiempo real visible siempre en el header
//  Muestra un mini arco SVG que se vacía conforme se acaba el tiempo.
//  Colores: blanco → amarillo (≤2 min) → rojo (≤60 s)
// ════════════════════════════════════════════════════════════════════════════════
function HeaderTimer({ secondsLeft, fmt }) {
  const total = SESSION_TIMEOUT_MS / 1000;
  const pct   = secondsLeft / total; // Fracción de tiempo restante (1.0 → 0.0)
  const isLow = secondsLeft <= SESSION_WARNING_MS / 1000;
  const color = secondsLeft <= 60 ? "#EF5350" : isLow ? "#FFB300" : "rgba(255,255,255,0.55)";

  // Cálculo del arco SVG: stroke-dashoffset vacía el círculo proporcionalmente
  const r = 9; const circ = 2 * Math.PI * r;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 11px", background: "rgba(255,255,255,.07)", borderRadius: 8, border: `1px solid ${isLow ? "rgba(255,179,0,.35)" : "rgba(255,255,255,.12)"}` }}>
      {/* Anillo de progreso animado — rota -90° para que comience en la parte superior */}
      <svg width="22" height="22" viewBox="0 0 22 22" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="11" cy="11" r={r} stroke="rgba(255,255,255,0.15)" strokeWidth="2.2" fill="none"/>
        <circle cx="11" cy="11" r={r} stroke={color} strokeWidth="2.2" fill="none"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)} // Se vacía de derecha a izquierda
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1s linear, stroke .5s" }}
        />
      </svg>
      <span style={{
        fontFamily: "'JetBrains Mono',monospace", fontSize: 13, fontWeight: 700, color,
        animation: secondsLeft <= 60 ? "timerPulse 1s infinite" : "none", // Pulsa en los últimos 60 s
        minWidth: 38, letterSpacing: 0.5,
      }}>
        {fmt(secondsLeft)}
      </span>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  LOGIN
//  Gestiona autenticación con Supabase Auth + protección ante fuerza bruta:
//  - Bloqueo temporal tras MAX_ATTEMPTS intentos fallidos (persiste en sessionStorage)
//  - Validación de longitud de contraseña en tiempo real
//  - Contador regresivo visible durante el bloqueo
// ════════════════════════════════════════════════════════════════════════════════
function LoginScreen({ onLogin }) {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [showPw,   setShowPw]   = useState(false); // Alternar visibilidad de contraseña
  const [attempts, setAttempts] = useState(0);
  const [locked,   setLocked]   = useState(false);
  const [lockLeft, setLockLeft] = useState(0);    // Segundos restantes del bloqueo
  const timerRef = useRef(null);

  // Al montar: revisa si hay un bloqueo activo y lo retoma
  useEffect(() => {
    const lock = getLockout();
    if (lock && Date.now() < lock.until) {
      setLocked(true);
      setAttempts(lock.attempts);
      startCountdown(lock.until);
    } else {
      clearLockout(); // Bloqueo expirado o inexistente — limpia
    }
    return () => clearInterval(timerRef.current);
  }, []);

  // Countdown del bloqueo: actualiza lockLeft cada segundo hasta llegar a 0
  const startCountdown = (until) => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const rem = Math.ceil((until - Date.now()) / 1000);
      if (rem <= 0) {
        clearInterval(timerRef.current);
        setLocked(false); setAttempts(0); setLockLeft(0); clearLockout();
      } else setLockLeft(rem);
    }, 1000);
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // Validación de longitud de contraseña en tiempo real (sin llamada al servidor)
  const pwErr = password.length > 0 && password.length < PW_MIN_LENGTH
    ? `Mínimo ${PW_MIN_LENGTH} caracteres`
    : password.length > PW_MAX_LENGTH ? `Máximo ${PW_MAX_LENGTH} caracteres` : "";

  const handleLogin = async (e) => {
    e.preventDefault();
    if (locked || pwErr) return; // Bloqueo activo o contraseña inválida → no continúa
    setLoading(true); setError("");
    try {
      const { data, error: ae } = await supabase.auth.signInWithPassword({ email, password });
      if (ae) throw ae;
      clearLockout(); setAttempts(0);
      onLogin(data.session); // Sube la sesión al componente padre
    } catch (err) {
      const na = attempts + 1;
      setAttempts(na);
      if (na >= MAX_ATTEMPTS) {
        // Límite alcanzado → bloquea y persiste el estado para sobrevivir recargas
        const until = Date.now() + LOCKOUT_MS;
        saveLockout({ attempts: na, until });
        setLocked(true);
        startCountdown(until);
        setError(`Demasiados intentos fallidos. Acceso bloqueado por ${LOCKOUT_MS / 60000} minutos.`);
      } else {
        const rem = MAX_ATTEMPTS - na;
        // Mensaje amigable para credenciales incorrectas vs otros errores de Supabase
        setError(err.message === "Invalid login credentials"
          ? `Credenciales incorrectas. ${rem} intento${rem !== 1 ? "s" : ""} restante${rem !== 1 ? "s" : ""}.`
          : err.message);
      }
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", justifyContent: "center", alignItems: "center", fontFamily: "'Outfit',sans-serif", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: 420, animation: "fadeIn .4s ease" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 170, height: 140, borderRadius: 22, margin: "0 auto 16px", background: "linear-gradient(135deg,#ccccff,#ffffff,#99ccff)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 32px rgba(66,74,87,0.45)" }}>
            <img src="/logo.svg" style={{ width: 120, height: 120, objectFit: "contain" }} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, margin: "0 0 4px" }}>Panel de Administración</h1>
          <p style={{ fontSize: 13, color: C.lbl }}>Mintel · Indicadores Datos Abiertos</p>
        </div>

        <div style={C.card}>
          {/* Aviso de intentos restantes (visible después del primer fallo, antes del bloqueo) */}
          {attempts > 0 && !locked && (
            <div style={{ marginBottom: 14, padding: "9px 13px", borderRadius: 8, background: "#FFF8E1", border: "1px solid #FFB300", fontSize: 12, color: "#E65100", display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>
              {MAX_ATTEMPTS - attempts} intento{MAX_ATTEMPTS - attempts !== 1 ? "s" : ""} restante{MAX_ATTEMPTS - attempts !== 1 ? "s" : ""} antes del bloqueo
            </div>
          )}
          {/* Pantalla de bloqueo con countdown regresivo */}
          {locked && (
            <div style={{ marginBottom: 14, padding: "16px", borderRadius: 10, background: "#FFEBEE", border: "1.5px solid #EF5350", textAlign: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#C62828", marginBottom: 4 }}>Acceso bloqueado temporalmente</div>
              <div style={{ fontSize: 13, color: "#E53935" }}>
                Demasiados intentos fallidos.<br/>
                Intenta de nuevo en <strong style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 16 }}>{fmt(lockLeft)}</strong>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: C.lbl, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.7 }}>Email institucional</label>
              <input type="email" value={email} required autoFocus disabled={locked}
                maxLength={60}
                onChange={e => setEmail(e.target.value.slice(0, 60))} placeholder="admin@mintel.gob.ec"
                style={{ ...C.input, opacity: locked ? 0.5 : 1, borderColor: email.length >= 55 ? "#FFB300" : "#C8D8E8" }} />
              {/* Contador de caracteres — aparece cuando el email se acerca al límite */}
              {email.length >= 55 && (
                <div style={{ fontSize: 10, color: email.length >= 60 ? "#EF5350" : "#E65100", marginTop: 4, textAlign: "right" }}>
                  {email.length}/60 caracteres
                </div>
              )}
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: C.lbl, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.7 }}>Contraseña</label>
              <div style={{ position: "relative" }}>
                <input type={showPw ? "text" : "password"} value={password} required
                  disabled={locked} minLength={PW_MIN_LENGTH} maxLength={PW_MAX_LENGTH}
                  onChange={e => setPassword(e.target.value)} placeholder="Contraseña"
                  style={{ ...C.input, paddingRight: 44, opacity: locked ? 0.5 : 1, borderColor: pwErr ? "#EF5350" : "#C8D8E8" }} />
                {/* Botón ojo: alterna entre mostrar/ocultar la contraseña */}
                <button type="button" onClick={() => setShowPw(v => !v)} disabled={locked}
                  style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: C.lbl, display: "flex", padding: 0 }}>
                  {showPw
                    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/></svg>
                  }
                </button>
              </div>
              {pwErr && <div style={{ fontSize: 11, color: "#EF5350", marginTop: 5 }}>{pwErr}</div>}
            </div>

            {/* Error de autenticación (no se muestra si ya está en modo bloqueado) */}
            {error && !locked && (
              <div style={{ background: "#FEF0F0", border: "1px solid #EF5350", borderRadius: 8, padding: "9px 13px", fontSize: 13, color: "#EF5350", display: "flex", alignItems: "center", gap: 8 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/><line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="16" r="1" fill="currentColor"/></svg>
                {error}
              </div>
            )}

            {/* Botón deshabilitado si: cargando, bloqueado o contraseña inválida */}
            <button type="submit" disabled={loading || locked || !!pwErr}
              style={{ ...btn("primary"), justifyContent: "center", padding: "12px", marginTop: 4, opacity: (loading || locked || !!pwErr) ? 0.6 : 1 }}>
              {loading ? "Autenticando..." : locked ? `Bloqueado · ${fmt(lockLeft)}` : "Ingresar al panel"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", fontSize: 11, color: "#A0B0C0", marginTop: 18 }}>
          Acceso restringido · Solo personal autorizado · Mintel
        </p>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  MODAL: Agregar período personalizado
//  Permite al admin definir un rango de fechas libre (día/mes/año por separado)
//  con validación de que la fecha inicio no supere la fecha fin.
//  Genera la etiqueta en formato "DD/MM/YYYY al DD/MM/YYYY" automáticamente.
// ════════════════════════════════════════════════════════════════════════════════
function AddPeriodModal({ onAdd, onClose }) {
  const pad     = (v) => String(v).padStart(2, "0");
  const curYear = String(new Date().getFullYear()); // Año actual como valor por defecto

  // Estado separado por componente de fecha (día, mes, año) para inicio y fin
  const [sd, setSd] = useState("01"); const [sm, setSm] = useState("01"); const [sy, setSy] = useState(curYear);
  const [ed, setEd] = useState("31"); const [em, setEm] = useState("12"); const [ey, setEy] = useState(curYear);
  const [error, setError] = useState("");

  const years  = Array.from({ length: 16 }, (_, i) => String(2020 + i)); // 2020–2035
  const months = [["01","Enero"],["02","Febrero"],["03","Marzo"],["04","Abril"],["05","Mayo"],["06","Junio"],["07","Julio"],["08","Agosto"],["09","Septiembre"],["10","Octubre"],["11","Noviembre"],["12","Diciembre"]];
  const days   = Array.from({ length: 31 }, (_, i) => pad(i + 1));

  // Vista previa de la etiqueta que se guardará en la base de datos
  const preview = `${pad(sd)}/${pad(sm)}/${sy} al ${pad(ed)}/${pad(em)}/${ey}`;

  const handleAdd = () => {
    const startDate = `${sy}-${pad(sm)}-${pad(sd)}`;
    const endDate   = `${ey}-${pad(em)}-${pad(ed)}`;
    if (new Date(startDate) > new Date(endDate)) {
      setError("La fecha inicio no puede ser posterior a la fecha fin.");
      return;
    }
    onAdd({ label: preview, start: startDate, end: endDate });
    onClose();
  };

  // Sub-componente interno: fila de selects día/mes/año reutilizable para inicio y fin
  const DateRow = ({ label, d, setD, m, setM, y, setY }) => (
    <div>
      <label style={{ fontSize: 11, fontWeight: 700, color: C.lbl, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.7 }}>{label}</label>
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
    // Overlay oscuro con blur — clic fuera cierra el modal
    <div style={{ position: "fixed", inset: 0, background: "rgba(10,20,40,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", padding: 20 }} onClick={onClose}>
      <div style={{ ...C.card, width: "100%", maxWidth: 460, animation: "fadeIn .2s ease" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: C.text, margin: "0 0 4px" }}>Agregar período personalizado</h3>
            <p style={{ fontSize: 12, color: C.lbl, margin: 0 }}>Define el rango de fechas del nuevo período de reporte</p>
          </div>
          <button onClick={onClose} style={{ background: "#ECEFF1", border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", color: "#546E7A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>×</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <DateRow label="Fecha de inicio" d={sd} setD={setSd} m={sm} setM={setSm} y={sy} setY={setSy} />
          <DateRow label="Fecha de fin"    d={ed} setD={setEd} m={em} setM={setEm} y={ey} setY={setEy} />
          {error && <div style={{ background: "#FEF0F0", border: "1px solid #EF5350", borderRadius: 8, padding: "8px 12px", fontSize: 12, color: "#EF5350" }}>{error}</div>}
          {/* Preview en tiempo real de la etiqueta que se guardará */}
          <div style={{ background: "#EBF3FD", border: "1px solid #C8D8EE", borderRadius: 8, padding: "10px 14px" }}>
            <div style={{ fontSize: 10, color: C.lbl, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>Vista previa de etiqueta</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#1A3E7A", fontFamily: "'JetBrains Mono',monospace" }}>{preview}</div>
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
}

// ════════════════════════════════════════════════════════════════════════════════
//  UPLOAD SECTION
//  Flujo completo de carga de un período:
//  1. Seleccionar período (predefinido o personalizado)
//  2. Arrastrar / seleccionar archivo Excel (.xlsx / .xls)
//  3. Procesar con XLSX.js + parseExcel() → preview con totales
//  4. (Opcional) Configurar nombre del archivo descargable y título del reporte
//  5. Guardar en el backend → Supabase via POST /api/admin/periods
// ════════════════════════════════════════════════════════════════════════════════
function UploadSection({ token, onSuccess }) {
  const [drag,          setDrag]          = useState(false);   // Zona de drop activa
  const [file,          setFile]          = useState(null);    // Archivo seleccionado
  const [periods,       setPeriods]       = useState(DEFAULT_PERIODS);
  const [selected,      setSelected]      = useState(DEFAULT_PERIODS[DEFAULT_PERIODS.length - 1]); // Por defecto el más reciente
  const [processing,    setProcessing]    = useState(false);   // Procesando Excel en cliente
  const [uploading,     setUploading]     = useState(false);   // Guardando en backend
  const [preview,       setPreview]       = useState(null);    // Resultado del parseo del Excel
  const [error,         setError]         = useState("");
  const [success,       setSuccess]       = useState("");
  const [showAddPeriod, setShowAddPeriod] = useState(false);   // Visibilidad del modal
  const [showConfig,    setShowConfig]    = useState(false);   // Desplegable de configuración
  const [downloadName,  setDownloadName]  = useState("Reporte_Indicadores");
  const [reportTitle,   setReportTitle]   = useState("Avance de Indicadores");
  const fileRef = useRef(null); // Referencia al <input type="file"> oculto

  // Agrega un período personalizado al listado local (sin duplicados), ordenado por fecha
  const handleAddPeriod = (p) => {
    if (periods.find(x => x.label === p.label)) return; // Evita duplicados
    const updated = [...periods, p].sort((a, b) => a.start.localeCompare(b.start));
    setPeriods(updated);
    setSelected(p); // Selecciona automáticamente el recién creado
  };

  // Lee el archivo Excel en memoria, lo convierte a JSON y llama a processExcel()
  // useCallback evita recrear la función en cada render (se pasa como prop a eventos)
  const processFile = useCallback(async (f) => {
    if (!f?.name.match(/\.xlsx?$/i)) { setError("Solo archivos .xlsx / .xls"); return; }
    setFile(f); setError(""); setPreview(null); setSuccess("");
    setProcessing(true);
    try {
      const ab  = await f.arrayBuffer();
      const wb  = XLSX.read(ab, { type: "array" });
      const ws  = wb.Sheets[wb.SheetNames[0]]; // Usa la primera hoja
      const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }); // Array de arrays
      setPreview(processExcel(raw)); // Transforma la matriz en la estructura que espera el backend
    } catch (e) { setError("Error al procesar el Excel: " + e.message); setFile(null); }
    finally { setProcessing(false); }
  }, []);

  // Envía el período procesado al backend; en éxito notifica al padre y resetea el formulario
  const handleUpload = async () => {
    if (!preview || !file) return;
    setUploading(true); setError(""); setSuccess("");
    try {
      const dataToSave = {
        ...preview,
        // Configuración adicional que el dashboard usará al generar el Excel descargable
        reportConfig: {
          downloadName: downloadName.trim() || "Reporte_Indicadores",
          reportTitle:  reportTitle.trim()  || "Avance de Indicadores",
        },
      };
      await apiFetch("/api/admin/periods", {
        method: "POST",
        body: JSON.stringify({
          period_label: selected.label,
          period_start: selected.start,
          period_end:   selected.end,
          filename:     file.name,
          processed_data: dataToSave,
        }),
      }, token);
      setSuccess(`✓ Período "${selected.label}" guardado correctamente.`);
      setFile(null); setPreview(null);
      onSuccess(); // Navega a la pestaña "Períodos" y fuerza un refresco de la lista
    } catch (e) { setError("Error al guardar: " + e.message); }
    finally { setUploading(false); }
  };

  // Nombre del archivo final con espacios convertidos en guiones bajos
  const safeFilename = (downloadName.trim() || "Reporte_Indicadores").replace(/\s+/g, "_");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>Cargar nuevo período</h3>

      {/* Selector de período: lista scrollable con radio-button visual */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.lbl, textTransform: "uppercase", letterSpacing: 0.7 }}>Período de reporte</label>
          <button onClick={() => setShowAddPeriod(true)} style={{ ...btn("ghost"), padding: "5px 12px", fontSize: 11 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
            Agregar fecha
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 270, overflowY: "auto", paddingRight: 2 }}>
          {periods.map((opt) => {
            const isSel    = opt.label === selected.label;
            const isCustom = !DEFAULT_PERIODS.find(p => p.label === opt.label); // Marca los períodos no predefinidos
            return (
              <div key={opt.label} onClick={() => setSelected(opt)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, cursor: "pointer", border: `1.5px solid ${isSel ? "#3B6CB7" : "#D0E4F8"}`, background: isSel ? "#EBF3FD" : "white", transition: "all .12s" }}>
                {/* Radio button visual (sin usar <input type="radio"> para mantener el estilo) */}
                <div style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, border: `2px solid ${isSel ? "#3B6CB7" : "#B0C8E0"}`, background: isSel ? "#3B6CB7" : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {isSel && <div style={{ width: 6, height: 6, borderRadius: "50%", background: "white" }} />}
                </div>
                <span style={{ fontSize: 12, fontFamily: "'JetBrains Mono',monospace", fontWeight: isSel ? 700 : 500, color: isSel ? "#1A3E7A" : C.lbl, flex: 1 }}>{opt.label}</span>
                {isCustom && <span style={{ fontSize: 9, background: "#E8F0FE", color: "#3B6CB7", padding: "2px 7px", borderRadius: 4, fontWeight: 700, letterSpacing: 0.4 }}>NUEVO</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Zona de drag-and-drop para el archivo Excel */}
      <div onClick={() => fileRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); processFile(e.dataTransfer.files[0]); }}
        style={{ border: `2px dashed ${drag ? "#3B6CB7" : "#A8C0DC"}`, borderRadius: 12, padding: "28px 20px", textAlign: "center", cursor: "pointer", transition: "all .2s", background: drag ? "rgba(59,108,183,.06)" : "#FAFCFF" }}>
        <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={e => processFile(e.target.files[0])} />
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" style={{ margin: "0 auto 10px", display: "block", color: "#2A5AA0" }}>
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
        {/* El texto cambia según el estado: procesando / archivo listo / sin archivo */}
        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: processing ? "#3B6CB7" : file ? "#2E7D32" : "#4A6A8A" }}>
          {processing ? "⟳ Procesando..." : file ? `✓ ${file.name}` : "Arrastra el archivo Excel aquí o haz clic"}
        </p>
        <p style={{ margin: "4px 0 0", fontSize: 11, color: C.sub }}>Formatos: .xlsx / .xls</p>
      </div>

      {/* Sección desplegable de configuración del reporte descargable */}
      <div style={{ border: "1px solid #D0E4F8", borderRadius: 12, overflow: "hidden" }}>
        <button onClick={() => setShowConfig(v => !v)}
          style={{ width: "100%", padding: "11px 16px", background: "#F0F6FF", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "'Outfit',sans-serif" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="#3B6CB7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#3B6CB7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#1A3E7A" }}>Configuración del reporte de descarga</span>
          </div>
          {/* Chevron: apunta arriba si abierto, abajo si cerrado */}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d={showConfig ? "M2 8L6 4L10 8" : "M2 4L6 8L10 4"} stroke="#3B6CB7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        {showConfig && (
          <div style={{ padding: "16px", background: "white", display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: C.lbl, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.6 }}>Nombre del archivo descargable</label>
              <input value={downloadName} onChange={e => setDownloadName(e.target.value)} placeholder="Reporte_Indicadores" style={C.input} />
              <div style={{ fontSize: 10, color: C.sub, marginTop: 5 }}>
                Los usuarios verán: <strong style={{ fontFamily: "'JetBrains Mono',monospace", color: "#1A2438" }}>{safeFilename}.xlsx</strong>
              </div>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: C.lbl, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.6 }}>Título del avance / reporte</label>
              <input value={reportTitle} onChange={e => setReportTitle(e.target.value)} placeholder="Avance de Indicadores" style={C.input} />
              <div style={{ fontSize: 10, color: C.sub, marginTop: 5 }}>Aparecerá como encabezado en el archivo descargado</div>
            </div>
          </div>
        )}
      </div>

      {/* Preview del Excel procesado: muestra totales antes de guardar */}
      {preview && file && (
        <div style={{ background: "#EBF5F0", border: "1.5px solid #A8D8C0", borderRadius: 10, padding: "14px 16px", animation: "fadeIn .3s ease" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#2E7D5A", marginBottom: 10 }}>✓ Excel procesado correctamente</div>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            {[
              { label: "Archivo",     value: file.name },
              { label: "Entidades",   value: preview.totalEntities ?? "?" },
              { label: "Indicadores", value: preview.indicators?.length ?? "?" },
            ].map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: "#7A9AB8", textTransform: "uppercase", letterSpacing: 0.6 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text, fontFamily: "'JetBrains Mono',monospace" }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error   && <div style={{ background: "#FEF0F0", border: "1px solid #EF5350", borderRadius: 8, padding: "9px 13px", fontSize: 13, color: "#EF5350" }}>{error}</div>}
      {success && <div style={{ background: "#E8F5E9", border: "1px solid #A5D6A7", borderRadius: 8, padding: "9px 13px", fontSize: 13, color: "#2E7D32" }}>{success}</div>}

      {/* Botón deshabilitado hasta que haya un preview válido */}
      <button onClick={handleUpload} disabled={!preview || uploading}
        style={{ ...btn("primary"), justifyContent: "center", padding: "12px", opacity: (!preview || uploading) ? 0.5 : 1 }}>
        {uploading ? "Guardando período..." : "Guardar período en la base de datos"}
      </button>

      {showAddPeriod && <AddPeriodModal onAdd={handleAddPeriod} onClose={() => setShowAddPeriod(false)} />}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  PERIODS LIST
//  Lista los períodos almacenados en la base de datos (GET /api/periods).
//  Permite eliminar cada uno con confirmación nativa + DELETE /api/admin/periods/:id.
//  Se recarga cada vez que refreshKey cambia (tras una carga exitosa).
// ════════════════════════════════════════════════════════════════════════════════
function PeriodsList({ token, refreshKey }) {
  const [periods,  setPeriods]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [deleting, setDeleting] = useState(null); // ID del período en proceso de borrado
  const [error,    setError]    = useState("");

  // Carga la lista cada vez que refreshKey cambia (permite forzar refresco desde el padre)
  useEffect(() => {
    setLoading(true);
    fetch(`${BACKEND}/api/periods`)
      .then(r => r.json())
      .then(d => { setPeriods(d.periods || []); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [refreshKey]);

  const handleDelete = async (id, label) => {
    if (!confirm(`¿Eliminar "${label}"? Esta acción no se puede deshacer.`)) return;
    setDeleting(id); // Deshabilita el botón del período que se está eliminando
    try {
      await apiFetch(`/api/admin/periods/${id}`, { method: "DELETE" }, token);
      setPeriods(prev => prev.filter(p => p.id !== id)); // Actualiza la lista localmente sin refetch
    } catch (e) { setError("Error al eliminar: " + e.message); }
    finally { setDeleting(null); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>
        Períodos registrados
        {/* Contador total — solo visible cuando la carga terminó */}
        {!loading && <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 500, color: C.lbl }}>({periods.length})</span>}
      </h3>
      {error && <div style={{ background: "#FEF0F0", border: "1px solid #EF5350", borderRadius: 8, padding: "9px 13px", fontSize: 13, color: "#EF5350" }}>{error}</div>}
      {/* Skeletons animados durante la carga */}
      {loading && [1,2,3].map(i => <div key={i} style={{ height: 76, borderRadius: 12, background: "#D8E8F4", animation: "pulse 1.4s infinite" }} />)}
      {!loading && periods.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 20px", color: C.lbl, fontSize: 13 }}>
          No hay períodos cargados. Usa "Cargar Excel" para agregar el primero.
        </div>
      )}
      {!loading && periods.map((p) => (
        <div key={p.id} style={{ background: "white", border: "1px solid #D8E8F0", borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", boxShadow: "0 1px 6px rgba(59,108,183,0.07)" }}>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text, fontFamily: "'JetBrains Mono',monospace" }}>{p.period_label}</div>
            <div style={{ fontSize: 11, color: C.lbl, marginTop: 3 }}>{p.filename} · {p.total_entities ?? "?"} entidades</div>
            <div style={{ fontSize: 10, color: C.sub, marginTop: 2 }}>
              Actualizado: {new Date(p.updated_at).toLocaleString("es-EC")} · {p.uploaded_by_email || "admin"}
            </div>
          </div>
          <button onClick={() => handleDelete(p.id, p.period_label)} disabled={deleting === p.id}
            style={{ ...btn("danger"), padding: "7px 12px", fontSize: 12, opacity: deleting === p.id ? 0.5 : 1 }}>
            {deleting === p.id ? "..." : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <polyline points="3 6 5 6 21 6" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                <path d="M19 6l-1 14H6L5 6" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                <path d="M10 11v6M14 11v6" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                <path d="M9 6V4h6v2" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            )}
          </button>
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  AUDIT LOG
//  Muestra el historial de acciones del usuario autenticado (GET /api/admin/audit).
//  Cada entrada incluye: tipo de acción (upload/delete/login), período, archivo,
//  email del autor, IP y timestamp. Usa iconos y colores distintos por tipo.
// ════════════════════════════════════════════════════════════════════════════════
function AuditLog({ token }) {
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  // Mapas de estilos por tipo de acción
  const actionColors = { upload: "#1B5E20", delete: "#B71C1C", login: "#0D47A1" };
  const actionBg     = { upload: "#E8F5E9", delete: "#FFEBEE", login: "#E3F2FD" };
  const actionLabels = { upload: "CARGA",   delete: "ELIMINACIÓN", login: "ACCESO" };
  // Paths SVG de los iconos por tipo
  const actionIcons  = {
    upload: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12",
    delete: "M3 6h18M19 6l-1 14H6L5 6M9 6V4h6v2",
    login:  "M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3",
  };

  useEffect(() => {
    if (!token) { setError("Sin token de sesión."); setLoading(false); return; }
    setLoading(true); setError("");
    fetch(`${BACKEND}/api/admin/audit`, {
      headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    })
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

      {/* Error con instrucción de solución (requiere ejecutar SQL en Supabase) */}
      {error && (
        <div style={{ background: "#FEF0F0", border: "1px solid #EF5350", borderRadius: 10, padding: "14px 16px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#C62828", marginBottom: 6 }}>No se pudo cargar el registro</div>
          <div style={{ fontSize: 12, color: "#EF5350", marginBottom: 10 }}>{error}</div>
          <div style={{ fontSize: 11, color: "#7A0000", background: "#FFF5F5", borderRadius: 8, padding: "10px 12px", lineHeight: 1.8 }}>
            <strong>Solución:</strong> Ejecuta el archivo <code>security_fixes.sql</code> en Supabase → SQL Editor.
          </div>
        </div>
      )}

      {/* Skeletons de carga */}
      {loading && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{[1,2,3,4].map(i => <div key={i} style={{ height: 58, borderRadius: 10, background: "#D8E8F4", animation: "pulse 1.4s infinite" }} />)}</div>}

      {/* Estado vacío: primera vez sin acciones registradas */}
      {!loading && !error && logs.length === 0 && (
        <div style={{ textAlign: "center", padding: "44px 20px" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>📋</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 6 }}>Sin actividad registrada</div>
          <div style={{ fontSize: 12, color: C.lbl, maxWidth: 320, margin: "0 auto", lineHeight: 1.6 }}>
            El registro se llenará automáticamente al cargar o eliminar períodos.
          </div>
        </div>
      )}

      {/* Lista de entradas del log */}
      {!loading && logs.map((log) => {
        const color = actionColors[log.action] || "#37474F";
        const bg    = actionBg[log.action]     || "#ECEFF1";
        const icon  = actionIcons[log.action]  || "M12 5v14M5 12h14"; // Fallback genérico
        const label = actionLabels[log.action] || log.action?.toUpperCase();
        return (
          <div key={log.id} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px", borderRadius: 10, background: "white", border: "1px solid #E0EAF4", boxShadow: "0 1px 4px rgba(59,108,183,0.06)", animation: "fadeIn .2s ease" }}>
            {/* Ícono de acción con fondo de color */}
            <div style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path d={icon} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                {/* Badge de tipo de acción */}
                <span style={{ fontSize: 10, fontWeight: 800, color: "white", background: color, padding: "2px 8px", borderRadius: 4, letterSpacing: 0.6 }}>{label}</span>
                {log.period && <span style={{ fontSize: 12, color: C.text, fontWeight: 600, fontFamily: "'JetBrains Mono',monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.period}</span>}
              </div>
              <div style={{ fontSize: 11, color: C.lbl }}>
                {log.filename && <span>{log.filename} &middot; </span>}
                {log.user_email || "admin"}
                {log.ip_address && <span style={{ color: "#B0BEC5" }}> &middot; {log.ip_address}</span>}
              </div>
            </div>
            {/* Fecha y hora del evento (formato local Ecuador) */}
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

// ════════════════════════════════════════════════════════════════════════════════
//  COMPONENTE PRINCIPAL: AdminPanel
//  Orquesta el flujo completo del panel:
//  - Verifica sesión activa al montar (getSession + onAuthStateChange)
//  - Muestra spinner mientras verifica, LoginScreen si no hay sesión
//  - Cuando autenticado: header + tabs (Cargar Excel / Períodos / Actividad)
//  - Gestiona el timer de sesión absoluto con cierre automático
// ════════════════════════════════════════════════════════════════════════════════
export default function AdminPanel() {
  const [session,    setSession]    = useState(null);
  const [activeTab,  setActiveTab]  = useState("upload");
  const [refreshKey, setRefreshKey] = useState(0);     // Incrementar fuerza refresco de PeriodsList
  const [checking,   setChecking]   = useState(true);  // true mientras verifica la sesión inicial

  // Cierra sesión: limpia sessionStorage (auth + timer) y cierra en Supabase
  const handleLogout = useCallback(async () => {
    try { sessionStorage.clear(); } catch {}
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  // Timer de sesión — solo activo cuando hay sesión, onExpire dispara el logout automático
  const { secondsLeft, showWarning, resetTimer, fmt } = useSessionTimer(handleLogout);

  useEffect(() => {
    // Verifica sesión existente al cargar la página (ej. tras recarga)
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setChecking(false);
    });
    // Escucha cambios de estado de autenticación (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe(); // Limpieza al desmontar
  }, []);

  const token = session?.access_token; // JWT para las llamadas autenticadas al backend

  // Definición de las pestañas con sus íconos SVG (path)
  const TABS = [
    { id: "upload",  label: "Cargar Excel", icon: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" },
    { id: "periods", label: "Períodos",     icon: "M3 6h18M7 12h10M11 18h2" },
    { id: "audit",   label: "Actividad",    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
  ];

  // Estado inicial: verificando sesión — muestra spinner centrado
  if (checking) {
    return (
      <>
        <style>{GLOBAL_CSS}</style>
        <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 32, height: 32, border: "3px solid #C8D8EC", borderTopColor: "#3B6CB7", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
        </div>
      </>
    );
  }

  // Sin sesión activa → pantalla de login
  if (!session) {
    return (
      <>
        <style>{GLOBAL_CSS}</style>
        <LoginScreen onLogin={s => setSession(s)} />
      </>
    );
  }

  // Sesión activa → panel completo
  return (
    <>
      <style>{GLOBAL_CSS}</style>

      {/* Banner rojo que aparece cuando quedan ≤ 2 minutos de sesión */}
      {showWarning && (
        <SessionWarningBanner
          secondsLeft={secondsLeft}
          fmt={fmt}
          onExtend={resetTimer}
          onLogout={handleLogout}
        />
      )}

      <div style={{
        minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column",
        alignItems: "center", fontFamily: "'Outfit',sans-serif", color: C.text,
        paddingTop: showWarning ? 44 : 0, // Desplaza el contenido para no quedar debajo del banner
        paddingBottom: 60, transition: "padding-top .3s",
      }}>
        <header style={C.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 70, height: 34, borderRadius: 9, background: "linear-gradient(135deg,#ccccff,#ffffff,#99ccff)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <img src="/logo.svg" style={{ width: 70, height: 26, objectFit: "contain" }} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "white", letterSpacing: 0.3 }}>Administrador</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)" }}>Panel de Administración</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{
              fontSize: 11,
              fontWeight: 600,
              color: "white",
              fontFamily: "'Outfit', sans-serif",
              letterSpacing: 0.5,
            }}>
              Sesión expira en:
            </span>
            {/* Reloj visual con arco SVG — siempre visible en el header */}
            <HeaderTimer secondsLeft={secondsLeft} fmt={fmt} />

            {/* Enlace de regreso al dashboard público */}
            <a href="/" style={{ fontSize: 12, color: "rgba(255,255,255,0.65)", textDecoration: "none", display: "flex", alignItems: "center", gap: 6, padding: "6px 13px", background: "rgba(255,255,255,.08)", borderRadius: 7, border: "1px solid rgba(255,255,255,.15)", transition: "background .15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,.16)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,.08)"}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
              Dashboard
            </a>
            {/* Botón de cierre de sesión manual */}
            <button onClick={handleLogout}
              style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", background: "transparent", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 7, padding: "6px 14px", cursor: "pointer", fontFamily: "'Outfit',sans-serif", display: "flex", alignItems: "center", gap: 6, transition: "background .15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,.1)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Cerrar sesión
            </button>
          </div>
        </header>

        <div style={{ width: "100%", maxWidth: 1000, padding: "32px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Barra de pestañas: resalta la activa con fondo blanco */}
          <div style={{ display: "flex", gap: 4, background: "#C8DCF0", borderRadius: 13, padding: 4 }}>
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "10px 12px", border: "none", borderRadius: 10, background: activeTab === tab.id ? "white" : "transparent", color: activeTab === tab.id ? C.text : "#5A7A9A", fontWeight: activeTab === tab.id ? 700 : 500, fontSize: 13, cursor: "pointer", transition: "all .15s", boxShadow: activeTab === tab.id ? "0 2px 10px rgba(0,0,0,.08)" : "none", fontFamily: "'Outfit',sans-serif" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d={tab.icon} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Contenido de la pestaña activa — renderizado condicional */}
          <div style={C.card}>
            {activeTab === "upload"  && <UploadSection token={token} onSuccess={() => { setRefreshKey(k => k + 1); setActiveTab("periods"); }} />}
            {activeTab === "periods" && <PeriodsList   token={token} refreshKey={refreshKey} />}
            {activeTab === "audit"   && <AuditLog      token={token} />}
          </div>

          <div style={{ textAlign: "center", fontSize: 11, color: "#A0B4C8" }}>
            Sesión activa · Ministerio de Telecomunicaciones y de la Sociedad de la Información
          </div>
        </div>
      </div>
    </>
  );
}