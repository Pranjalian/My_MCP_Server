# Build stage
FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# Production stage
FROM node:20-slim
WORKDIR /app

# Security: non-root user
RUN groupadd -r mcpuser && useradd -r -g mcpuser mcpuser

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json ./

# No secrets in the image
# All config via environment variables or mounted volumes

USER mcpuser

CMD ["node", "dist/index.js"]
