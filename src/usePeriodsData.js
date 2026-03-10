import { useState, useEffect, useCallback } from "react";

// URL del backend — prioriza la variable de entorno de Vite; cae a localhost en dev
const BACKEND = import.meta.env?.VITE_BACKEND_URL || "http://localhost:3001";

/**
 * usePeriodsData — Hook para cargar automáticamente los períodos disponibles
 * desde el backend (que los obtiene de Supabase).
 *
 * Uso en App.jsx:
 *   const { periods, loadingPeriods, activePeriod, selectPeriod } = usePeriodsData();
 *
 * Retorna:
 *   periods        — array de { id, period_label, total_entities, global_pct, ... }
 *   loadingPeriods — boolean
 *   errorPeriods   — string | null
 *   activePeriod   — { id, period_label, processed_data, ... } | null
 *   loadingActive  — boolean
 *   selectPeriod   — (id: string) => void
 *   refresh        — () => void  (fuerza recarga de la lista)
 */
export function usePeriodsData() {
  const [periods,        setPeriods]        = useState([]);
  const [loadingPeriods, setLoadingPeriods] = useState(true);
  const [errorPeriods,   setErrorPeriods]   = useState(null);

  const [activePeriod,  setActivePeriod]  = useState(null);
  const [loadingActive, setLoadingActive] = useState(false);
  const [errorActive,   setErrorActive]   = useState(null);

  const [selectedId, setSelectedId] = useState(null); // null = cargar el latest al primer fetch
  const [refreshKey, setRefreshKey] = useState(0);    // Incrementar fuerza re-ejecución del efecto 1

  // ── Efecto 1: Cargar lista de períodos disponibles ────────────────────────
  // Se re-ejecuta solo cuando refreshKey cambia (llamada explícita a refresh()).
  // No depende de selectedId para evitar recargar la lista entera al cambiar período.
  // Si no hay período seleccionado manualmente (primera carga), elige el primero
  // del array — el backend devuelve periods_summary ordenado por fecha descendente,
  // por lo que list[0] es siempre el período más reciente.
  // El flag `cancelled` previene setState sobre un componente desmontado (race condition).
  // AbortSignal.timeout(10000) cancela la request si el backend no responde en 10 s.
  useEffect(() => {
    let cancelled = false;
    setLoadingPeriods(true);
    setErrorPeriods(null);

    fetch(`${BACKEND}/api/periods`, { signal: AbortSignal.timeout(10000) })
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(d => {
        if (cancelled) return;
        const list = d.periods || [];
        setPeriods(list);
        // Auto-selección solo si el usuario no eligió un período manualmente todavía
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].id); // list[0] = más reciente (orden desc desde el backend)
        }
      })
      .catch(err => {
        if (cancelled) return;
        setErrorPeriods(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingPeriods(false);
      });

    return () => { cancelled = true; }; // Cleanup: cancela el setState si el componente se desmonta
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // selectedId se omite de deps intencionalmente: la auto-selección solo debe ocurrir una vez

  // ── Efecto 2: Cargar datos completos del período seleccionado ─────────────
  // Se re-ejecuta cada vez que selectedId cambia (usuario cambia el filtro de período).
  // Timeout extendido a 15 s porque processed_data puede ser un JSON grande.
  // En error, resetea activePeriod a null para que App no muestre datos stale.
  useEffect(() => {
    if (!selectedId) return; // No hay período seleccionado aún — esperar al efecto 1
    let cancelled = false;

    setLoadingActive(true);
    setErrorActive(null);

    fetch(`${BACKEND}/api/periods/${selectedId}`, { signal: AbortSignal.timeout(15000) })
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(d => {
        if (cancelled) return;
        setActivePeriod(d.period || null);
      })
      .catch(err => {
        if (cancelled) return;
        setErrorActive(err.message);
        setActivePeriod(null); // Evita mostrar datos del período anterior en caso de error
      })
      .finally(() => {
        if (!cancelled) setLoadingActive(false);
      });

    return () => { cancelled = true; };
  }, [selectedId]);

  // Cambia el período activo — useCallback evita recrear la referencia en cada render
  const selectPeriod = useCallback((id) => {
    setSelectedId(id);
  }, []);

  // Fuerza recarga de la lista de períodos incrementando refreshKey
  const refresh = useCallback(() => {
    setRefreshKey(k => k + 1);
  }, []);

  return {
    periods,
    loadingPeriods,
    errorPeriods,
    activePeriod,        // { id, period_label, processed_data, ... }
    loadingActive,
    errorActive,
    selectedId,
    selectPeriod,
    refresh,
    // Atajo directo a processed_data — evita que App.jsx acceda a activePeriod?.processed_data en cada render
    dash: activePeriod?.processed_data ?? null,
  };
}