FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
RUN npm ci
COPY . .
RUN npm run build -w @my-project/api

FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
RUN npm ci --omit=dev
COPY --from=build /app/apps/api/dist apps/api/dist
COPY scripts scripts
COPY db db
CMD ["node", "apps/api/dist/index.js"]