FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

FROM node:24-bookworm-slim AS builder
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends qpdf \
  && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app ./
RUN npx playwright install --with-deps chromium
EXPOSE 3000
CMD ["npm", "run", "start"]
