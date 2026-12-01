# --- Этап 1: сборка Quasar SPA ---
FROM node:22-slim AS builder

WORKDIR /app

COPY app/ ./
RUN --mount=type=cache,target=/root/.npm npm ci

ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN npx quasar build

# --- Этап 2: раздача статики через Nginx ---
FROM nginx:1.27-alpine AS production

COPY containers/app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/spa /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]