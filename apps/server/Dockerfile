FROM node:22-alpine
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.22.0 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/engine/package.json packages/engine/
COPY apps/server/package.json apps/server/

RUN pnpm install --frozen-lockfile

COPY packages/shared packages/shared
COPY packages/engine packages/engine
COPY apps/server apps/server

ENV HOST=0.0.0.0
ENV PORT=3001
EXPOSE 3001

CMD ["pnpm", "--filter", "@yugioh/server", "start"]
