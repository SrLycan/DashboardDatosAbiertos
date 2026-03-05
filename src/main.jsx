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
const isAdmin = path === "/admin" || path.startsWith("/admin/");

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isAdmin ? <AdminPanel /> : <App />}
  </StrictMode>
);


// ═══════════════════════════════════════════════════════════════════════════════
//  vite.config.js — Asegura que /admin funcione en desarrollo
// ═══════════════════════════════════════════════════════════════════════════════
/*
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Redirige todas las rutas al index.html (SPA mode)
    // Esto permite que /admin funcione en desarrollo
    historyApiFallback: true,   // solo si usas vite-plugin-history o similar
  },
});

// ALTERNATIVA más simple: en vite.config.js usa:
// server: { open: true }
// Y en el servidor de producción configura las rutas para servir index.html
// en cualquier path (en nginx, vercel.json, netlify.toml, etc.)
*/


// ═══════════════════════════════════════════════════════════════════════════════
//  vercel.json — Si despliegas en Vercel (frontend + backend separados)
// ═══════════════════════════════════════════════════════════════════════════════
/*
{
  "rewrites": [
    { "source": "/admin", "destination": "/index.html" },
    { "source": "/(.*)",  "destination": "/index.html" }
  ]
}
*/


// ═══════════════════════════════════════════════════════════════════════════════
//  netlify.toml — Si despliegas en Netlify
// ═══════════════════════════════════════════════════════════════════════════════
/*
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
*/


// ═══════════════════════════════════════════════════════════════════════════════
//  nginx.conf — Si usas nginx en producción
// ═══════════════════════════════════════════════════════════════════════════════
/*
location / {
    try_files $uri $uri/ /index.html;
}
*/