FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build -w @my-project/shared
RUN npm run build -w @my-project/worker
CMD ["node", "apps/worker/dist/index.js"]