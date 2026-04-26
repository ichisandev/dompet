FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/server/package.json packages/server/
COPY packages/web/package.json packages/web/
RUN npm ci

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/server packages/server
COPY packages/web packages/web

RUN cd packages/server && npx prisma generate
RUN cd packages/web && npx vite build

FROM node:22-alpine
WORKDIR /app

COPY --from=base /app/package.json ./
COPY --from=base /app/packages/shared packages/shared
COPY --from=base /app/packages/server packages/server
COPY --from=base /app/packages/web/dist packages/web/dist
COPY --from=base /app/node_modules node_modules

EXPOSE 3000
VOLUME /app/data

ENV DATABASE_URL=file:/app/data/dompet.db
ENV PORT=3000

CMD ["sh", "-c", "cd packages/server && npx prisma migrate deploy && cd /app && node --import tsx packages/server/src/index.ts"]
