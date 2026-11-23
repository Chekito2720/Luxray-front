# ── LuxRay Frontend (PWA Angular) ───────────────────────────────────────────
# Build 1: compila la PWA con la URL del API (default: "/api", relativa).
#          El Nginx del contenedor hace de proxy "/api" -> api-gateway:8080,
#          así el MISMO image sirve en cualquier IP/WiFi/universidad sin
#          recompilar. Para producción (Vercel) se inyecta la URL absoluta.
# Build 2: sirve los estáticos con nginx en el puerto 80.
#
# La image conecta API y S3 a través del mismo puerto (4200), por lo que la
# red de la universidad (que intercepta el 8080) no afecta al uso móvil.

FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# URL del API Gateway (se inyecta en environment.prod.ts vía set-env.js).
# "/api" (relativa) = mismo origen del sitio; el Nginx proxifica a la gateway.
ARG API_URL=/api
ENV API_URL=$API_URL
RUN npm run build:prod

FROM nginx:alpine
COPY --from=build /app/dist/frontend-web/browser /usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
