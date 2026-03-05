import { useState, useEffect, useCallback } from "react";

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
  const [periods,       setPeriods]       = useState([]);
  const [loadingPeriods, setLoadingPeriods] = useState(true);
  const [errorPeriods,  setErrorPeriods]  = useState(null);

  const [activePeriod,  setActivePeriod]  = useState(null);
  const [loadingActive, setLoadingActive] = useState(false);
  const [errorActive,   setErrorActive]   = useState(null);

  const [selectedId, setSelectedId] = useState(null); // null = cargar el latest
  const [refreshKey, setRefreshKey] = useState(0);

  // ── 1. Cargar lista de períodos disponibles ───────────────────────────────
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
        // Si no hay un período seleccionado manualmente, seleccionar el más reciente
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].id); // periods_summary ya viene ordenado por fecha desc
        }
      })
      .catch(err => {
        if (cancelled) return;
        setErrorPeriods(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingPeriods(false);
      });

    return () => { cancelled = true; };
  }, [refreshKey]);

  // ── 2. Cargar datos completos del período seleccionado ────────────────────
  useEffect(() => {
    if (!selectedId) return;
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
        setActivePeriod(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingActive(false);
      });

    return () => { cancelled = true; };
  }, [selectedId]);

  const selectPeriod = useCallback((id) => {
    setSelectedId(id);
  }, []);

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
    // Acceso directo a processed_data (lo que antes venía del Excel)
    dash: activePeriod?.processed_data ?? null,
  };
}