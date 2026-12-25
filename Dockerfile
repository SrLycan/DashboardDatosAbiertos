# ─────────────────────────────────────────────────────────────────────────────
#  Dockerfile — Dashboard Datos Abiertos (Frontend Vite + React 19)
#  Etapa 1: build con Node 20
#  Etapa 2: servir con nginx:alpine (imagen liviana ~25 MB)
# ─────────────────────────────────────────────────────────────────────────────

# ── Etapa 1: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Instalar dependencias primero (capa cacheada si package.json no cambia)
COPY package*.json ./
RUN npm ci

# Copiar el resto del código fuente
COPY . .

# Construir para producción
# Las variables VITE_* se inyectan en build-time desde el .env que se copia arriba
RUN npm run build

# ── Etapa 2: Servir con nginx ─────────────────────────────────────────────────
FROM nginx:alpine

# Eliminar config default de nginx
RUN rm -rf /etc/nginx/conf.d

# Copiar nuestra config de nginx
COPY nginx/ /etc/nginx/

# Copiar el build generado por Vite
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
