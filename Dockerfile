FROM node:22-alpine AS base
WORKDIR /app

# Install deps
COPY package.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/server/package.json packages/server/
COPY packages/web/package.json packages/web/
RUN npm install

# Copy source
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/server packages/server
COPY packages/web packages/web

# Generate Prisma client
RUN cd packages/server && npx prisma generate

# Build web
RUN cd packages/web && npx vite build

# Production stage
FROM node:22-alpine
WORKDIR /app

COPY --from=base /app/package.json ./
COPY --from=base /app/packages/shared/package.json packages/shared/
COPY --from=base /app/packages/server/package.json packages/server/
COPY --from=base /app/packages/web/package.json packages/web/
COPY --from=base /app/node_modules node_modules
COPY --from=base /app/packages/shared packages/shared
COPY --from=base /app/packages/server packages/server
COPY --from=base /app/packages/web/dist packages/web/dist

EXPOSE 3000
CMD ["node", "--import", "tsx", "packages/server/src/index.ts"]
