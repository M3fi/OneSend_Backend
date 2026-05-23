# ==========================================
# OMNICHANNEL MESSAGING SYSTEM - DOCKERFILE
# Multi-stage build: builder + runner
# ==========================================

# ---- Stage 1: Builder ----
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files and install ALL dependencies (including dev)
COPY package*.json ./
RUN npm ci

# Copy source code and configuration
COPY prisma/ ./prisma/
COPY tsconfig.json ./
COPY next.config.mjs ./
COPY postcss.config.mjs ./
COPY components.json ./

# Generate Prisma client
RUN npx prisma generate

# Copy application source
COPY src/ ./src/
COPY app/ ./app/
COPY public/ ./public/
COPY lib/ ./lib/
COPY components/ ./components/
COPY hooks/ ./hooks/
COPY styles/ ./styles/

# Build the Next.js application
RUN npm run build

# ---- Stage 2: Runner ----
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy production dependencies only
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy Prisma client (generated) and schema
COPY prisma/ ./prisma/
RUN npx prisma generate

# Copy built application from builder stage
COPY --from=builder /app/.next/ ./.next/
COPY --from=builder /app/public/ ./public/
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.mjs ./

# Expose port
EXPOSE 3000

# Start the application
CMD ["npm", "start"]
