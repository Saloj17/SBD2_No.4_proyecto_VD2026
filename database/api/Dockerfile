FROM node:22-bookworm-slim AS build
WORKDIR /app/database/api
COPY api/package.json api/package-lock.json ./
RUN npm ci
COPY api/tsconfig.json ./
COPY api/src ./src
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app/database/api
ENV NODE_ENV=production
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/database/api/dist ./dist
COPY neo4j /app/database/neo4j
USER node
EXPOSE 3000
CMD ["npm", "start"]
