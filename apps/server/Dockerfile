FROM node:22-alpine
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.34.10 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/engine ./packages/engine
COPY apps/server ./apps/server

RUN pnpm install --frozen-lockfile --filter @yugioh/server...

ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0
EXPOSE 3001

CMD ["pnpm", "--filter", "@yugioh/server", "start"]
