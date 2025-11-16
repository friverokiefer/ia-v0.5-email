# --- Build stage ---
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# Vite tomará VITE_* en build time
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# --- Runtime stage ---
FROM nginx:1.27-alpine
# Borramos default y usamos nuestra conf SPA
RUN rm /etc/nginx/conf.d/default.conf

# Dist estático generado por Vite
COPY --from=build /app/dist /usr/share/nginx/html
# Config SPA + cache
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Cloud Run usa $PORT. Escuchamos 8080 por defecto y lo parcheamos al arrancar.
ENV PORT=8080
EXPOSE 8080

CMD sh -c "sed -i 's/8080/'\"$PORT\"'/g' /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"
