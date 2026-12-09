FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build -w @my-project/shared
RUN npm run build -w @my-project/api
CMD ["node", "apps/api/dist/index.js"]