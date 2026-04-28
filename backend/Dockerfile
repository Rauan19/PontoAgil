FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist
COPY scripts/start-dist.cjs ./scripts/start-dist.cjs
EXPOSE 3000
CMD ["sh", "-c", "npm run migration:run:prod && node scripts/start-dist.cjs"]
