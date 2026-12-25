// ═══════════════════════════════════════════════════════════════════════════════
//  main.jsx — Entry point con routing simple sin react-router-dom
//  El panel admin vive en /admin, el dashboard en /
//  No requiere react-router si usas Vite con la config de abajo.
// ═══════════════════════════════════════════════════════════════════════════════
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import AdminPanel from "./AdminPanel.jsx";

// Routing manual basado en pathname (sin react-router-dom)
const path = window.location.pathname;
const isAdmin = path === "/datos-abiertos/admin" || 
                path.startsWith("/datos-abiertos/admin/") ||
                path === "/admin" || 
                path.startsWith("/admin/");

                
createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isAdmin ? <AdminPanel /> : <App />}
  </StrictMode>
);


