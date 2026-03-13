import { useEffect } from "react";
import DatosAbiertos from './DatosAbiertos'

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
//Worker para evitar que backend se duerma en hosting gratuitos, haciendo ping cada 10 minutos
export default function App() {
  useEffect(() => {
    const ping = () => fetch(`${BACKEND}/health`).catch(() => {});
    
    ping();
    const interval = setInterval(ping, 10 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  return <DatosAbiertos />
}