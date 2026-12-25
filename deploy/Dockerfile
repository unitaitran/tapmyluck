FROM node:24-slim AS build
WORKDIR /w
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_SITE_URL
ENV VITE_SITE_URL=$VITE_SITE_URL
RUN npm run build && npx vite build --config deploy/vite.server.config.ts

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DIST=/app/dist DATA=/data PORT=8080
COPY --from=build /w/dist ./dist
COPY --from=build /w/dist-server ./
COPY migrations ./migrations
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
