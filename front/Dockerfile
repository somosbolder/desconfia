FROM node:24.15.0-alpine AS prune
WORKDIR /app
COPY package.json package-lock.json turbo.json ./
COPY front/package.json ./front/
COPY back/package.json ./back/
RUN npm ci && npx turbo prune front --docker

FROM node:24.15.0-alpine AS deps
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node --from=prune /app/package.json ./package.json
COPY --chown=node:node --from=prune /app/package-lock.json ./package-lock.json
COPY --chown=node:node --from=prune /app/turbo.json ./turbo.json
COPY --chown=node:node --from=prune /app/front/package.json ./front/package.json
COPY --chown=node:node --from=prune /app/back/package.json ./back/package.json
RUN --mount=type=cache,target=/home/node/.npm,uid=1000,gid=1000 \
    npm ci && mkdir -p node_modules front/node_modules

FROM node:24.15.0-alpine AS build
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node --from=deps /app/ ./
COPY --chown=node:node --from=prune /app/out/full/ ./
COPY --chown=node:node front/tsconfig.json ./front/
COPY --chown=node:node front/next.config.ts ./front/
COPY --chown=node:node front/src ./front/src
COPY --chown=node:node front/public ./front/public
ARG NEXT_PUBLIC_ENV=production
ENV NEXT_PUBLIC_ENV=${NEXT_PUBLIC_ENV}
ARG NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_KEY=${NEXT_PUBLIC_POSTHOG_KEY}
ARG NEXT_PUBLIC_POSTHOG_HOST
ENV NEXT_PUBLIC_POSTHOG_HOST=${NEXT_PUBLIC_POSTHOG_HOST}
ARG RESPONSIVEVOICE_API_KEY
ENV RESPONSIVEVOICE_API_KEY=${RESPONSIVEVOICE_API_KEY}
RUN npm run build -- --filter=front

FROM node:24.15.0-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HUSKY=0

COPY --from=build /app/front/.next/standalone ./
COPY --from=build /app/front/.next/static ./front/.next/static
COPY --from=build /app/front/public ./front/public
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/package-lock.json ./package-lock.json

RUN --mount=type=cache,target=/root/.npm \
    npm pkg delete scripts.prepare && npm ci --omit=dev

ARG FRONTEND_PORT=3000
EXPOSE ${FRONTEND_PORT}
CMD ["node", "front/server.js"]
