# --- Этап 1: сборка TypeScript -> JavaScript ---
FROM node:22-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# --- Этап 2: production-образ ---
FROM node:22-slim AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY migrations ./migrations

# Директория для загружаемых сканов паспортов (будет примонтирована как volume)
RUN mkdir -p /app/uploads/passports

EXPOSE 3000

# Перед запуском сервера накатываем актуальные миграции БД
CMD ["sh", "-c", "npm run migrate up && npm run start:prod"]