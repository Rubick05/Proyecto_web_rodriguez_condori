# Etapa 1: Compilar frontend Vite + TypeScript
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Etapa 2: Imagen ligera para ejecutar Frontend estático + API Express
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV SERVE_STATIC=true
ENV API_PORT=3001

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm install -g tsx

COPY --from=builder /app/dist ./dist
COPY server ./server
COPY db ./db
COPY scripts ./scripts

EXPOSE 3001
CMD ["tsx", "server/index.ts"]
