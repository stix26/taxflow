# ============================================================
# TaxFlow - Multi-stage Docker Build
# ============================================================

# ---- Stage 1: Build Client ----
FROM node:20-alpine AS client-build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ .
RUN npm run build

# ---- Stage 2: Build Server ----
FROM node:20-alpine AS server-build

WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ .
RUN npx tsc --outDir dist

# ---- Stage 3: Production Image ----
FROM node:20-alpine

RUN apk add --no-cache tini curl

WORKDIR /app

# Copy built server
COPY --from=server-build /app/server/dist ./server/dist
COPY --from=server-build /app/server/node_modules ./server/node_modules
COPY --from=server-build /app/server/package.json ./server/

# Copy built client
COPY --from=client-build /app/client/dist ./client/dist

# Create uploads directory
RUN mkdir -p /app/server/uploads

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1

# Use tini as init (handles signals properly)
ENTRYPOINT ["/sbin/tini", "--"]

# Start server and serve client static files
CMD ["node", "server/dist/index.js"]
